/* ---------- Robin's order tracker (Kyle, 2026-11-06) ----------
   Her own orders, separate from Kyle's job suppliers. Table gvc_porders (admin + parts only).
   Stages: Asked for quotes -> Comparing quotes -> On order -> On its way -> Ready to pick up -> Delivered -> Received (counted).
   Quotes come from email: "Read a quote from email" lists quote-looking emails (Robin's mailbox once connected - until then
   only what she forwarded to Kyle), Claude reads the one she taps (body + PDF/photo attachments) into lines, each matched to
   the order's items. Compare = items x vendors, cheapest green - worked out here, no second Claude call.
   Edge function gvc-quotes actions: rfq_mail, rfq_read, rfq_box, rfq_connect. Robin's mailbox = gvc_ms id 'robin'. */
(()=>{
const role=()=>window.ME&&ME.role;
const office=()=>role()==="admin"||role()==="parts"||!role();
const me=()=>(window.ME&&ME.name)||"Kyle";
const pv=()=>!!(window.ME&&ME.preview);
const PV="Preview - nothing is saved. Exit the preview to do that for real.";
const E=s=>esc(s==null?"":String(s));
const say=m=>{ if(typeof todoToast==="function"){ todoToast(m,null); const u=document.getElementById("toastUndo"); if(u) u.style.display="none"; } };
const ago=t=>{ if(!t) return ""; const s=(Date.now()-new Date(t))/1e3; if(s<90) return "just now"; if(s<3600) return Math.round(s/60)+" min ago"; if(s<86400) return Math.round(s/3600)+"h ago";
  const d=Math.round(s/86400); return d===1?"yesterday":d<7?d+" days ago":new Date(t).toLocaleDateString([], {month:"short",day:"numeric"}); };
const day=t=>t?new Date(t.length===10?t+"T12:00":t).toLocaleDateString([], {month:"short",day:"numeric"}):"";
const $$=n=>n==null||n===""||isNaN(n)?"":"$"+(+n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});

const ST=[["rfq","Asked for quotes","#9b7bff"],["compare","Comparing quotes","#22c3e6"],["ordered","On order","#ff8a2a"],["shipped","On its way","#f5b041"],["ready","Ready to pick up","#3ad06b"],["delivered","Delivered","#2f8ff0"],["received","Received ✓","#7d8794"]];
const SL=Object.fromEntries(ST.map(([k,t,c])=>[k,{t,c}]));
let PO=[], loaded=false, tab="active", poId=null, ch=null, BOX=null;
/* practice orders (Kyle made PO-1004..1007 on Nov 8 so Robin could try the screens - "Not her real order") stay out of
   every count, board and reminder; they're listed apart, marked Practice. A real `sample` flag would be better (review, Nov 14). */
const isPractice=o=>o.sample===true||/^\s*PREVIEW for Robin|not her real order|\bpractice order\b/i.test(o.notes||"");
const PR=()=>PO.filter(o=>!isPractice(o));
{ const st=document.createElement("style"); st.textContent=`.pract summary{list-style:none;cursor:pointer}.pract summary::-webkit-details-marker{display:none}
.card.practice{opacity:.75}.card.practice::before{content:"Practice - not a real order";display:block;font:600 11px var(--font-ui);color:var(--amber);margin-bottom:4px}
.pracban{border:1px solid rgba(245,176,65,.5);background:rgba(245,176,65,.1);color:#ffd28a;border-radius:10px;padding:10px 12px;margin:0 0 10px;font-size:13px;font-weight:600}`; document.head.appendChild(st); }
function practiceHTML(){ const L=PO.filter(isPractice); if(!L.length) return "";
  return `<details class="list closed pract" style="margin-top:14px"><summary class="listhead"><h3>Practice orders <span class="n">${L.length} · not real, not counted</span></h3></summary>
    <div class="pogrid">${L.map(o=>boardCard(o).replace('class="','class="practice ')).join("")}</div></details>`; }
window.pordersAttn=()=>PR().filter(o=>["compare","ready","delivered"].includes(o.status)).length;
window.pordersOpen=()=>PR().filter(o=>!["received","cancelled"].includes(o.status)).length;
window.pordersBy=k=>PR().filter(o=>o.status===k).length;

async function load(){
  const r=await sb.from("gvc_porders").select("*").order("created_at",{ascending:false});
  if(!r.error) PO=r.data||[]; loaded=true;
  if(typeof cur!=="undefined"&&(cur==="porders"||cur==="home")) render();
}
let started=false;
setInterval(()=>{ if(!started&&typeof sb!=="undefined"&&sb&&window.ME&&office()&&role()!=="crew"){ started=true; load();
  try{ ch=sb.channel("gvc_porders").on("postgres_changes",{event:"*",schema:"public",table:"gvc_porders"},()=>load()).subscribe(); }catch(e){} } },1500);

async function call(body){ const r=await sb.functions.invoke("gvc-quotes",{body}); if(r.error){ let m=r.error.message; try{ const t=await r.error.context.text(); try{ m=JSON.parse(t).error||t||m; }catch(e2){ m=t||m; } }catch(e){} throw new Error(m); } return r.data; }
async function save(o,patch,note){
  if(pv()){ say(PV); return false; }
  const log=[...(o.log||[]),...(note?[{at:new Date().toISOString(),who:me(),t:note}]:[])].slice(-60);
  const r=await sb.from("gvc_porders").update({...patch,log,updated_at:new Date().toISOString()}).eq("id",o.id);
  if(r.error){ say("Couldn't save: "+r.error.message); return false; }
  Object.assign(o,patch,{log}); render(); return true;
}

const css=document.createElement("style");
css.textContent=`
.pov{max-width:1000px;margin-top:6px}
.pov h2{font-family:var(--font-display);letter-spacing:.05em;margin:0}
.pov .lbl{font-size:12.5px;color:var(--muted)}
.pov .stg{display:flex;gap:6px;overflow-x:auto;margin:10px 0 4px;padding-bottom:4px}
.pov .stg button{flex:none}
.pov .grp{margin-top:14px}
.pov .grp>h4{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:12px;letter-spacing:.12em;color:var(--muted)}
.pov .grp>h4 i{width:10px;height:10px;border-radius:50%;background:var(--c)}
.poc{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:var(--panel,#1d2025);border:1px solid var(--line);border-left:4px solid var(--c);border-radius:12px;padding:10px 12px;margin-bottom:8px;cursor:pointer}
.poc b{font-size:15px}
.potabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.potabs .tab{font-size:14px;padding:6px 12px}
.poboard{margin-top:12px}.poboard .card .sups,.pogrid .card .sups{display:flex}
.pogrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin-top:12px}
#poAll .trk{grid-template-columns:minmax(150px,280px) minmax(0,1fr) 150px}
#poAll .cell[style*='--cc']{background:var(--cc)!important}#poAll .cell.past{opacity:.4}
@media (max-width:760px){ .potabs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.potabs .tab{flex:0 0 auto;font-size:12.5px;padding:5px 10px} #poAll .trk{grid-template-columns:1fr} #poAll .where{margin-bottom:8px} }
.pno{font:600 20px/1.1 var(--font-display);letter-spacing:.04em;color:var(--c,#2f8ff0);margin-bottom:2px}.pno.big{font-size:28px;--c:#2f8ff0}
.pno small{display:block;font-family:system-ui,sans-serif;font-size:12.5px;font-weight:500;line-height:1.3;letter-spacing:0;color:var(--muted);margin-top:2px}.poc .m{font-size:12.5px;color:var(--muted);margin-top:3px}
.pod .psec{margin-top:16px}
.pod .psec>h3{font-family:var(--font-display);letter-spacing:.08em;font-size:14px;margin:0 0 8px;display:flex;align-items:center;gap:8px}
.pod .steps{display:flex;gap:5px;flex-wrap:wrap}
.pod .steps button{border-radius:999px}
.pod .steps button.on{background:var(--c);border-color:var(--c);color:#fff}
.pod .steps button.past{opacity:.55}
.pod .it{display:grid;grid-template-columns:52px 1fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}
.pod .it .q{font-weight:700;text-align:right}
.pod .qc{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}
.pod .qc.pick{border-color:#3ad06b;box-shadow:0 0 0 1px #3ad06b inset}
.pod .qc .m{font-size:12.5px;color:var(--muted);margin-top:2px}
.pod .qc details{margin-top:6px;font-size:13px}
.pod .qc table{width:100%;border-collapse:collapse;margin-top:4px}
.pod .qc td{padding:3px 4px;border-bottom:1px solid var(--line);vertical-align:top}
.pod .cmpw{overflow-x:auto;border:1px solid var(--line);border-radius:12px}
.pod table.cmp{border-collapse:collapse;width:100%;font-size:13px;min-width:520px}
.pod .cmp th,.pod .cmp td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}
.pod .cmp th:first-child,.pod .cmp td:first-child{text-align:left;white-space:normal;min-width:160px}
.pod .cmp td.low{background:rgba(58,208,107,.16);color:#3ad06b;font-weight:700}
.pod .cmp td.na{color:var(--muted);font-style:italic}
.pod .cmp td small{display:block;font-weight:400;color:var(--muted)}
.pod .cmp tfoot td{font-weight:700}
.pod .sum{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
.pod .sum div{border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:12.5px}
.pod .sum b{display:block;font-size:15px}
.pod .lg{font-size:12px;color:var(--muted);margin:2px 0}
.pom .ml{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin-bottom:6px;cursor:pointer}
.pom .ml .m{font-size:12px;color:var(--muted)}
.pom .ml.used{opacity:.5}
body.girly .poc,body.girly .pod .qc{background:#fffafd}
.pod .plbar{position:sticky;top:0;z-index:3;background:var(--bg);padding:6px 0 8px;border-bottom:1px solid var(--line)}
.pod .plbar input,.pod .plbar select{font:inherit;font-size:14px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);color:var(--text)}
.pod .plc{font:inherit;font-size:13px;padding:4px 11px;border-radius:99px;border:1px solid var(--line);background:var(--panel2);color:var(--text);cursor:pointer}
.pod .plc[aria-pressed="true"]{background:#2f8ff0;border-color:#2f8ff0;color:#fff}
.pod .pltot{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}
.pod .plt{border:1px solid var(--line);border-radius:10px;padding:7px 10px;background:var(--panel)}.pod .plt b{display:block;font:600 22px var(--font-display)}.pod .plt span{display:block;font-size:11.5px;color:var(--muted);line-height:1.35}
.pod .plt.low{border-color:#3ad06b}.pod .plt.low b{color:#3ad06b}.pod .plt.ord{box-shadow:0 0 0 2px #3ad06b inset}
.pod .pll{display:grid;gap:6px;margin-top:8px}
.pod .plr{display:grid;grid-template-columns:56px minmax(0,1fr) 70px 130px auto;gap:6px 12px;align-items:center;background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--line);border-radius:10px;padding:8px 10px;cursor:pointer}
.pod .plr.win{border-left-color:#3ad06b}.pod .plr.miss{border-left-color:#e5483b}
.pod .plth{width:56px;height:46px;border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#888;font:600 15px var(--font-display)}
.pod .plth .hwpic{width:46px;height:46px;background:none;border:0}.pod .plth .hwpic svg{width:100%;height:100%}
.pod .pln{font-weight:600;font-size:14px;line-height:1.3;word-break:break-word}
.pod .plm{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12px;color:var(--muted);margin-top:2px}
.pod .plp{display:grid;grid-template-columns:repeat(var(--n),minmax(70px,auto));gap:2px 12px;text-align:right;font-variant-numeric:tabular-nums}
.pod .plp i{display:block;font-style:normal;font-size:10.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.pod .plp b{font-size:14px}.pod .plp small{display:block;font-size:11px;color:var(--muted)}.pod .plp em{color:var(--muted)}
.pod .plp .lo b{color:#3ad06b}
.pod .plq{text-align:center;line-height:1.05}.pod .plq b{display:block;font:600 24px var(--font-display)}.pod .plq small,.pod .plb small{display:block;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.pod .plb{line-height:1.15;border-left:1px solid var(--line);padding-left:10px;min-height:34px}.pod .plb b{display:block;font:600 16px var(--font-display);color:#3ad06b;letter-spacing:.03em}.pod .plb small{text-transform:none;letter-spacing:0;color:#3ad06b;font-size:12px}
.pod .plx{grid-column:1/-1;font-size:13px;border-top:1px dashed var(--line);padding-top:6px;line-height:1.45}
.pod .srcq>summary{cursor:pointer;list-style:none}.pod .srcq>summary::-webkit-details-marker{display:none}
@media (max-width:640px){ .pod .plr{grid-template-columns:48px minmax(0,1fr) 54px} .pod .plq b{font-size:20px} .pod .plb{grid-column:1/-1;border:0;padding:0;min-height:0;display:flex;gap:8px;align-items:baseline} .pod .plb:empty{display:none} .pod .plth{width:48px;height:40px} .pod .plp{grid-column:1/-1;grid-template-columns:repeat(var(--n),1fr);text-align:left;border-top:1px solid var(--line);padding-top:6px} }
`;
document.head.appendChild(css);

const items=o=>Array.isArray(o.items)?o.items:[];
const quotes=o=>Array.isArray(o.quotes)?o.quotes:[];
const itemTxt=it=>[it.qty!=null&&it.qty!==""?it.qty+(it.unit?" "+it.unit:"")+" ×":"",it.desc].filter(Boolean).join(" ");
// "10 x 1/2-13 bolt", "1/2-13 bolt x 10", "24' 2x2x1/8 HSS" -> {qty, desc}
function parseLine(s){ if(s&&typeof s==="object") return s.desc?{qty:s.qty??null,unit:s.unit||null,desc:String(s.desc)}:null;
  s=String(s||"").trim(); if(!s) return null; let m=s.match(/^(\d+(?:\.\d+)?)\s*(?:pcs?|ea|qty|@|-)\s+(.+)$/i); if(m) return {qty:+m[1],desc:m[2].trim()};
  m=s.match(/^(\d+)\s*(?:x|×)\s+(\D.*)$/i); if(m&&!/\s(x|×)\s/i.test(m[2])) return {qty:+m[1],desc:m[2].trim()};   // "10 x bolt" - but "4 x 4 x .125 HSS" is a size
  m=s.match(/^(.+?)\s*\(?\s*qty:?\s*(\d+(?:\.\d+)?)\s*(?:pcs?|ea)?\s*\)?$/i); if(m) return {qty:+m[2],desc:m[1].trim()};
  m=s.match(/^(.+?)\s+(?:×|x)\s*(\d+)\s*(?:pcs?|ea)$/i); if(m) return {qty:+m[2],desc:m[1].trim()}; return {qty:null,desc:s}; }
const cheapest=o=>{ const t=quotes(o).map(q=>+q.total).filter(n=>n>0); return t.length?Math.min(...t):null; };

// the phone app scrolls an inner container, not the window - jump whatever is scrolled back to the top of the board
const toTop=()=>{ const B=$("#board"); try{ window.scrollTo(0,0); let e=B; while(e){ if(e.scrollTop) e.scrollTop=0; e=e.parentElement; } B.scrollIntoView({block:"start"}); }catch(x){} };

/* ---- board like Kyle's Orders board: a column per stage, a card per order, every vendor on it with where they're at ---- */
const BOARD_ST=ST.filter(([k])=>k!=="received");
function needsYou(o){ return (o.status==="compare")||(o.status==="ready")||(o.status==="delivered"); }
function vendorLines(o){
  const Q=quotes(o), lo=cheapest(o), N=nums(o), ord=!["rfq","compare"].includes(o.status);
  const names=[...new Set([...(o.asked||[]),...Q.map(q=>q.vendor),o.vendor].filter(Boolean))];
  const same=(a,b)=>a&&b&&(a.toLowerCase().includes(vshort(b).toLowerCase())||b.toLowerCase().includes(vshort(a).toLowerCase()));
  return names.filter((v,i)=>names.findIndex(x=>same(x,v))===i).map(v=>{
    const q=Q.find(x=>same(x.vendor,v)); const won=o.vendor&&same(o.vendor,v);
    const price=q&&+q.total>0?$$(q.total):"";
    let c="#6c727a", t;
    if(won&&ord){ c="#3ad06b"; t=`PO issued${N.po?" · "+N.po:""}${price?" · "+price:""}${q&&+q.total===lo&&Q.length>1?" · cheapest":""}`; }
    else if(q){ const best=Q.length>1&&+q.total===lo; c=ord?"#6c727a":best?"#3ad06b":"#22c3e6"; t=`${ord?"Quoted":"Quote in"}${price?" · "+price:""}${best?" · cheapest":""}${ord?" · not chosen":""}`; }
    else { const d=Math.floor((Date.now()-new Date(o.created_at||Date.now()))/864e5); c=ord?"#6c727a":"#9b7bff"; t=ord?"Asked · no quote":`Asked · waiting${d>=1?" "+d+"d":""}`; }
    return `<div class="sup"><span class="dot" style="background:${c}"></span><span class="who">${E(v)}</span><span class="st">${E(t)}</span></div>`;
  }).join("");
}
function boardCard(o){
  const s=SL[o.status]||{t:o.status,c:"#9aa1aa"}, N=nums(o), Q=quotes(o), I=items(o);
  const flag=o.status==="compare"&&Q.length?`<span class="flag you">${Q.length} quote${Q.length>1?"s":""} in - pick one</span>`:o.status==="rfq"&&!Q.length&&(o.asked||[]).length&&Date.now()-new Date(o.created_at)>2*864e5?`<span class="flag late">No quotes back yet</span>`:o.status==="ready"?`<span class="flag go">Pick up${o.vendor?" at "+E(vshort(o.vendor)):""}</span>`:"";
  return `<button class="card" type="button" style="--c:${s.c}" data-po="${o.id}">
    <div class="nm">${N.big?`<span class="jnum">${E(N.big)}</span>`:""}<span class="jname">${E(N.name)}</span></div>
    ${N.sub?`<div class="offtag">${E(N.sub)}</div>`:""}
    <div class="tx">${E([o.job?"Job "+o.job:"",`${I.length} item${I.length===1?"":"s"}`,o.eta&&!["delivered","received"].includes(o.status)?"ETA "+o.eta:""].filter(Boolean).join(" · "))}</div>
    ${vendorLines(o)?`<div class="sups">${vendorLines(o)}</div>`:""}
    ${flag}${["ready","delivered","shipped"].includes(o.status)?`<span class="cntb" role="button" tabindex="0" data-cnt="${o.id}">☑ Count it in</span>`:""}</button>`;
}
function boardHTML(act){
  if(!act.length) return `<div class="empty" style="text-align:left;margin-top:12px">${loaded?"No open orders. Tap + New order to start one.":"Loading…"}</div>`;   // Nov 28 review: no screen of empty stages
  return `<div class="board poboard" style="grid-template-columns:repeat(${BOARD_ST.length},minmax(0,1fr))">${BOARD_ST.map(([k,t,c])=>{ const L=act.filter(o=>o.status===k);
    return `<section class="col ${L.length?"":"emptycol"}" style="--c:${c}"><div class="colhead"><h2>${t}</h2><span class="none">none</span><div class="n">${L.length||""}</div></div><div class="cards">${L.map(boardCard).join("")}</div></section>`; }).join("")}</div>
    ${!act.length?`<div class="empty" style="text-align:left;margin-top:12px">${loaded?"No open orders. Tap + New order to start one - or read a quote from email straight into a new order.":"Loading…"}</div>`:""}`;
}
let allOpen=true; try{ allOpen=localStorage.getItem("gvc_allorders")!=="0"; }catch(e){}
function allOrdersHTML(){
  const recent=o=>o.status!=="received"||Date.now()-new Date(o.updated_at||0)<14*864e5;
  const L=PR().filter(o=>o.status!=="cancelled"&&recent(o)).sort((a,b)=>ST.findIndex(x=>x[0]===a.status)-ST.findIndex(x=>x[0]===b.status)||String(b.updated_at).localeCompare(String(a.updated_at)));
  const short={"Asked for quotes":"Asked","Comparing quotes":"Comparing","Ready to pick up":"Pick up","Received ✓":"Received"};
  return `<section class="list ${allOpen?"":"closed"}" id="poAll"><div class="listhead" id="poAllH" role="button" tabindex="0"><h3><span class="caret">▾</span> All orders <span class="n">${L.length}${PR().filter(needsYou).length?` · ${PR().filter(needsYou).length} need attention`:""}</span></h3></div>
    <div class="trk"><div class="hdr"></div><div class="cells lbl" style="--n:${ST.length}">${ST.map(([k,t])=>`<div>${E(short[t]||t)}</div>`).join("")}</div><div class="hdr"></div>
    ${L.map(o=>{ const i=ST.findIndex(x=>x[0]===o.status), N=nums(o); return `<button class="jn" type="button" data-po="${o.id}" title="${E(N.name)}">${N.big?`<b style="color:${SL[o.status].c}">${E(N.big)}</b> - `:""}${E(N.name)}</button>
      <div class="cells" style="--n:${ST.length}">${ST.map(([k,t,c],xi)=>`<div class="cell ${xi<i?"past":xi===i?"now":""}" title="${E(t)}" style="${xi<=i?`background:${c};--cc:${c}`:""}"></div>`).join("")}</div>
      <div class="where">${E(SL[o.status].t)}${o.vendor&&i>=2?" · "+E(vshort(o.vendor)):""}</div>`; }).join("")}</div></section>`;
}
/* ================= list ================= */
function renderList(B){
  const act=PR().filter(o=>!["received","cancelled"].includes(o.status));
  const tabs=[["active","Open",act.length],...ST.map(([k,t])=>[k,t,PR().filter(o=>o.status===k).length]).filter(([k,t,n])=>n||tab===k)];
  const list=tab==="active"?act:PR().filter(o=>o.status===tab);
  const box=BOX?`<div class="lbl" style="margin-top:6px">${BOX.box==="robin"?`📧 Reading quotes from ${E(BOX.email||"Robin's email")}`:`<details style="display:inline"><summary style="display:inline;cursor:pointer">📧 Email not connected</summary> - for now it reads the quote emails ${role()==="parts"?"you forward":"Robin forwards"} to Kyle. <button class="btn sm" type="button" id="poCon" style="margin-left:4px">Connect Robin's email</button></details>`}</div>`:"";
  B.innerHTML=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h2>${role()==="parts"?"My orders":"Robin's orders"}</h2><span class="lbl">${act.length} open${PR().filter(needsYou).length?` · ${PR().filter(needsYou).length} need attention`:""}</span><span style="flex:1"></span><button class="btn primary" type="button" id="poNew">+ New order</button></div>${box}
    <div class="stg potabs">${tabs.map(([k,t,n])=>`<button class="tab ${tab===k?"on":""}" style="--c:${k==="active"?"#ff8a2a":SL[k].c}" type="button" data-pot="${k}">${t}${n?`<span class="ct">${n}</span>`:""}</button>`).join("")}</div>
    ${tab==="active"?boardHTML(act):`<div class="pogrid">${list.map(boardCard).join("")}</div>`}
    ${!list.length&&tab!=="active"?`<div class="empty" style="text-align:left;margin-top:12px">${loaded?"Nothing here.":"Loading…"}</div>`:""}
    ${PR().length?allOrdersHTML():""}${practiceHTML()}`;
  B.querySelectorAll("[data-cnt]").forEach(el=>el.onclick=e=>{ e.stopPropagation(); const o=PO.find(x=>x.id===el.dataset.cnt); if(o) countSheet(o); });
  B.querySelector("#poNew").onclick=newOrder;
  { const H=B.querySelector("#poAllH"); if(H) H.onclick=()=>{ allOpen=!allOpen; try{localStorage.setItem("gvc_allorders",allOpen?"1":"0")}catch(e){} B.querySelector("#poAll").classList.toggle("closed",!allOpen); }; }
  B.querySelectorAll("[data-pot]").forEach(b=>b.onclick=()=>{ tab=b.dataset.pot; render(); });
  B.querySelectorAll("[data-po]").forEach(b=>b.onclick=()=>{ poId=b.dataset.po; render(); toTop(); });
  { const d=B.querySelector("details.pract"); if(d) d.ontoggle=()=>d.classList.toggle("closed",!d.open); }
  const cn=B.querySelector("#poCon"); if(cn) cn.onclick=connect;
}
/* the number that matters: RFQ while asking/comparing, PO once ordered (RFQ shown under it) */
function nums(o){
  const m=String(o.title||"").match(/^\s*(RFQ-\d+)\s*[·\-:]\s*/i);
  const rfq=o.rfq||(m?m[1].toUpperCase():"");
  const name=m?String(o.title).slice(m[0].length):String(o.title||"");
  const po=o.po?(/^PO-/i.test(o.po)?o.po:"PO "+o.po):"";
  const ordered=!["rfq","compare"].includes(o.status);
  const big=ordered&&po?po:rfq||(ordered?"":"");
  const sub=ordered&&po?(rfq?`from ${rfq}`+(quotes(o).length>1?` · compared ${quotes(o).map(q=>vshort(q.vendor)).join(", ")}`:""):""):(po?po:"");
  return {rfq,po,name,big,sub,ordered};
}
function card(o){
  const s=SL[o.status]||{t:o.status,c:"#9aa1aa"}; const Q=quotes(o), lo=cheapest(o);
  const bits=[o.job?"Job "+o.job:"",`${items(o).length} item${items(o).length===1?"":"s"}`,
    Q.length?`${Q.length} quote${Q.length>1?"s":""}${lo&&!o.vendor?" · lowest "+$$(lo):""}`:(o.asked||[]).length?"asked "+o.asked.join(", "):"no quotes yet",
    o.vendor?"from "+o.vendor:"",o.eta&&!["delivered","received"].includes(o.status)?"ETA "+o.eta:""].filter(Boolean);
  const N=nums(o);
  return `<button class="poc" type="button" data-po="${o.id}" style="--c:${s.c}">${N.big?`<div class="pno">${E(N.big)}${N.sub?`<small>${E(N.sub)}</small>`:""}</div>`:""}<b>${E(N.name)}</b>${tab!=="active"?` <span class="lbl">· ${E(s.t)}</span>`:""}
    <div class="m">${bits.map(E).join(" · ")}</div><div class="m">${E(s.t)} · updated ${ago(o.updated_at)}</div></button>`;
}

/* ================= one order ================= */
function renderOrder(B,o){
  const s=SL[o.status]||{t:o.status,c:"#9aa1aa"}; const I=items(o), Q=quotes(o);
  const si=ST.findIndex(x=>x[0]===o.status);
  B.innerHTML=`<div class="pod">
    <button class="btn sm" type="button" id="poBack">‹ All orders</button>
    <div style="display:flex;gap:8px;align-items:flex-start;margin-top:10px;flex-wrap:wrap"><div style="flex:1;min-width:200px">${(N=>N.big?`<div class="pno big">${E(N.big)}${N.sub?`<small>${E(N.sub)}</small>`:""}</div>`:"")(nums(o))}<h2 style="font-family:var(--font-display);letter-spacing:.04em;margin:0">${E(nums(o).name)}</h2>
      <div class="lbl">${[o.job?"Job "+o.job:"","started "+day(o.created_at)+(o.created_by?" by "+o.created_by:"")].filter(Boolean).map(E).join(" · ")}</div></div>
      <button class="btn sm" type="button" id="poEd">✎ Edit</button></div>
    <div class="psec"><div class="steps">${ST.map(([k,t,c],i)=>`<button class="btn sm ${k===o.status?"on":i<si?"past":""}" type="button" data-pst="${k}" style="--c:${c}">${t}</button>`).join("")}</div>
      ${nextHint(o)}</div>
    <div class="psec"><div class="sum">${o.vendor?`<div style="border-color:#3ad06b">Ordered from<b>${E(o.vendor)}</b></div>`:""}${o.eta?`<div>ETA<b>${E(o.eta)}</b></div>`:""}${(o.asked||[]).length&&!o.vendor?`<div>Asked<b>${E(o.asked.join(", "))}</b></div>`:""}</div>
      ${o.notes?`<div class="lbl" style="white-space:pre-wrap">${E(o.notes)}</div>`:""}
      <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" type="button" id="poInfo">✎ Vendor, PO, ETA, notes</button>${["delivered","ready","shipped","ordered"].includes(o.status)?`<button class="btn sm primary" type="button" id="poCount">Count it in</button>`:""}</div></div>
    <div class="psec"><h3>PRICES <span class="lbl" style="font-family:inherit;letter-spacing:0">${I.length} item${I.length===1?"":"s"} · ${Q.length} quote${Q.length===1?"":"s"}</span><span style="flex:1"></span><button class="btn sm" type="button" id="poAddI">+ Items</button><button class="btn sm primary" type="button" id="poRead">📧 Read a quote</button></h3>
      ${I.length?priceListShell(o):`<div class="lbl">No items yet - add them, or read a quote from email and the items come from it.</div>`}</div>
    <div class="psec"><details class="srcq"><summary><h3 style="display:inline-flex;margin:0">SOURCE QUOTES <span class="lbl" style="font-family:inherit;letter-spacing:0;margin-left:6px">${Q.length} - the emails these prices came from</span></h3></summary>
      <div style="margin-top:8px">${Q.map((q,i)=>quoteCard(o,q,i)).join("")||`<div class="lbl">No quotes yet.</div>`}</div></details></div>
    <div class="psec"><h3>History</h3>${(o.log||[]).slice().reverse().slice(0,12).map(l=>`<div class="lg">${day(l.at)} · ${E(l.who)}: ${E(l.t)}</div>`).join("")||`<div class="lg">-</div>`}
      <div style="margin-top:12px"><button class="btn sm" type="button" id="poDel" style="color:#e5483b">Delete order</button></div></div>
  </div>`;
  if(I.length) wirePriceList(B,o);
  B.querySelector("#poBack").onclick=()=>{ poId=null; render(); toTop(); };
  B.querySelector("#poEd").onclick=()=>editOrder(o);
  B.querySelector("#poAddI").onclick=()=>addItems(o);
  B.querySelector("#poRead").onclick=()=>mailPicker(o);
  B.querySelector("#poInfo").onclick=()=>infoSheet(o);
  const cnt=B.querySelector("#poCount"); if(cnt) cnt.onclick=()=>countSheet(o);
  B.querySelector("#poDel").onclick=async()=>{ if(pv()){ say(PV); return; } if(!confirm(`Delete "${o.title}"? This can't be undone.`)) return;
    const r=await sb.from("gvc_porders").delete().eq("id",o.id); if(r.error){ say("Couldn't delete: "+r.error.message); return; } PO=PO.filter(x=>x.id!==o.id); poId=null; render(); };
  B.querySelectorAll("[data-pst]").forEach(b=>b.onclick=()=>setStage(o,b.dataset.pst));
  B.querySelectorAll("[data-pix]").forEach(b=>b.onclick=()=>{ const i=+b.dataset.pix; const it=I[i]; if(!confirm(`Remove "${it.desc}"?`)) return;
    const n=I.filter((_,j)=>j!==i); const q=Q.map(x=>({...x,lines:(x.lines||[]).map(l=>({...l,match:l.match===i?-1:l.match>i?l.match-1:l.match}))}));
    save(o,{items:n,quotes:q},"removed "+it.desc); });
  B.querySelectorAll("[data-pq]").forEach(b=>b.onclick=()=>pickVendor(o,Q[+b.dataset.pq]));
  B.querySelectorAll("[data-pqx]").forEach(b=>b.onclick=()=>{ const q=Q[+b.dataset.pqx]; if(!confirm(`Remove ${q.vendor}'s quote?`)) return; save(o,{quotes:Q.filter(x=>x!==q)},"removed "+q.vendor+" quote"); });
}
function nextHint(o){
  const h={rfq:"Waiting on quotes. When they come in, tap 📧 Read a quote from email.",compare:"Look over the prices, then tap Order from … on the one you want.",
    ordered:"Ordered. Move it along when the vendor says it's shipped or ready.",shipped:"On its way. Tap Delivered when it shows up.",ready:"Ready to pick up. Tap Delivered once it's here.",
    delivered:"It's here - tap Count it in to check it against the order.",received:"Counted in. Done."}[o.status];
  return h?`<div class="lbl" style="margin-top:6px">${h}</div>`:"";
}
async function setStage(o,k){
  if(k===o.status) return;
  if(k==="received"){ countSheet(o); return; }
  const patch={status:k}; if(k==="ordered"&&!o.vendor){ infoSheet(o,k); return; }
  save(o,patch,"→ "+SL[k].t);
}


/* ---- price list: one card per item with each vendor's price, filter bar on top (like the Russel vs Wave parts page) ---- */
const PLS={};   // per order: {q, sort, show, open:Set}
const vshort=v=>String(v||"?").replace(/\(.*?\)/g,"").replace(/\b(LP|Ltd|Inc|Distributors|Steel|Metals|Fabrication|Services|Supply)\b\.?/gi,"").trim().split(/\s+/)[0]||v;
function plRows(o){
  const I=items(o), Q=quotes(o);
  return I.map((it,i)=>{
    const c=Q.map(q=>{ const L=(q.lines||[]).filter(l=>l.match===i); if(!L.length) return null; const t=L.reduce((a,l)=>a+(+l.line_total||0),0);
      return {t:t>0?t:null,u:L.length===1&&L[0].unit_price?+L[0].unit_price:null,uu:L.length===1?(L[0].unit||"ea"):"ea",txt:L.map(l=>l.item).join(" + "),note:L.map(l=>l.note).filter(Boolean).join("; ")}; });
    const ps=c.map(x=>x&&x.t).filter(n=>n>0); const lo=ps.length?Math.min(...ps):null, hi=ps.length?Math.max(...ps):null;
    return {it,i,c,lo,hi,best:lo!=null?c.findIndex(x=>x&&x.t===lo):-1,every:Q.length>0&&c.every(x=>x&&x.t>0),n:ps.length};
  });
}
function priceListShell(o){
  const st=PLS[o.id]=PLS[o.id]||{q:"",sort:"item",show:"all",open:new Set()}; const Q=quotes(o);
  return `<div class="plbar"><div class="row" style="gap:6px;flex-wrap:wrap"><input type="search" id="plQ" placeholder="Search items" value="${E(st.q)}" style="flex:1 1 180px">
      <select id="plS">${[["item","Item order"],["save","Biggest saving"],["price","Highest price"],["qty","Quantity"]].map(([k,t])=>`<option value="${k}" ${st.sort===k?"selected":""}>${t}</option>`).join("")}</select></div>
    ${Q.length?`<div class="row" id="plF" style="gap:6px;flex-wrap:wrap;margin-top:6px"><span class="lbl">Show</span>${[["all","All"],...(Q.length>1?[["every","Everyone priced"],["missing","Missing a price"]]:[]),...(Q.length>1?Q.map((q,k)=>["best:"+k,"Cheapest at "+vshort(q.vendor)]):[])].map(([k,t])=>`<button type="button" class="plc" data-plf="${E(k)}" aria-pressed="${st.show===k}">${E(t)}</button>`).join("")}</div>`:""}
    </div><div class="pltot" id="plT"></div><div id="plL" class="pll"></div>`;
}
function wirePriceList(B,o){
  const st=PLS[o.id]; const R=plRows(o), Q=quotes(o);
  const draw=()=>{
    // totals: each vendor on the items everyone priced (fair), how many it's cheapest on, its whole quote; cheapest mix
    const every=R.filter(r=>r.every);
    const T=Q.map((q,k)=>({q,k,common:every.reduce((a,r)=>a+r.c[k].t,0),wins:R.filter(r=>r.best===k).length,priced:R.filter(r=>r.c[k]&&r.c[k].t>0).length}));
    const lo=every.length&&Q.length>1?Math.min(...T.map(t=>t.common)):null;
    const mix=R.reduce((a,r)=>a+(r.lo||0),0);
    B.querySelector("#plT").innerHTML=T.map(t=>`<div class="plt ${o.vendor&&t.q.vendor===o.vendor?"ord":""} ${lo!=null&&t.common===lo?"low":""}"><span>${E(vshort(t.q.vendor))}${o.vendor&&t.q.vendor===o.vendor?" · ORDERED":""}</span>
        <b>${Q.length>1&&every.length?$$(t.common):$$(t.q.total)}</b><span>${Q.length>1&&every.length?`on the ${every.length} items everyone priced · `:""}${t.priced} of ${R.length} priced${Q.length>1?` · cheapest on ${t.wins}`:""}</span>
        ${Q.length>1?`<span>whole quote ${$$(t.q.total)}</span>`:""}</div>`).join("")+(Q.length>1?`<div class="plt"><span>Cheapest mix</span><b>${$$(mix)}</b><span>each item from whoever is lowest</span></div>`:"");
    // filter + sort
    const q=st.q.trim().toLowerCase();
    let L=R.filter(r=>!q||(r.it.desc+" "+r.c.map(x=>x?x.txt:"").join(" ")).toLowerCase().includes(q));
    if(st.show==="every") L=L.filter(r=>r.every); else if(st.show==="missing") L=L.filter(r=>!r.every); else if(st.show.startsWith("best:")){ const k=+st.show.slice(5); L=L.filter(r=>r.best===k); }
    if(st.sort==="save") L.sort((a,b)=>((b.hi||0)-(b.lo||0))-((a.hi||0)-(a.lo||0))); else if(st.sort==="price") L.sort((a,b)=>(b.hi||0)-(a.hi||0)); else if(st.sort==="qty") L.sort((a,b)=>(+b.it.qty||0)-(+a.it.qty||0));
    const box=B.querySelector("#plL");
    box.innerHTML=(L.length?"":`<div class="lbl" style="padding:10px 0">Nothing matches.</div>`)+L.map(r=>{ const pic=window.hwPic?window.hwPic({description:r.it.desc},"plpic"):""; const open=st.open.has(r.i);
      const cls=Q.length>1&&!r.every?"miss":r.best>=0&&Q.length>1?"win":"";
      return `<div class="plr ${cls} ${open?"open":""}" data-pr="${r.i}" style="--bc:${r.best>=0?"#3ad06b":"#e5483b"}">
        <div class="plth">${pic||`<span>${r.i+1}</span>`}</div>
        <div class="plin"><div class="pln">${E(r.it.desc)}</div><div class="plm">${Q.length>1&&!r.every?`<span style="color:#e5483b">${Q.filter((_,k)=>!(r.c[k]&&r.c[k].t>0)).map(q=>vshort(q.vendor)).join(", ")} didn't price it</span>`:""}${r.c.some(x=>x&&x.note)?`<span style="color:#f5b041">⚠ note</span>`:""}</div></div>
        <div class="plq">${r.it.qty!=null&&r.it.qty!==""?`<b>${E(r.it.qty)}</b><small>${E(r.it.unit||"qty")}</small>`:`<small>qty ?</small>`}</div>
        <div class="plb">${Q.length>1&&r.best>=0&&r.hi>r.lo?`<b>${E(vshort(Q[r.best].vendor))}</b><small>saves ${$$(r.hi-r.lo)} · ${Math.round((1-r.lo/r.hi)*100)}%</small>`:Q.length>1&&r.best>=0&&r.n>1?`<small>same price</small>`:""}</div>
        <div class="plp" style="--n:${Q.length}">${Q.map((qq,k)=>{ const x=r.c[k]; return `<div class="${x&&x.t===r.lo&&Q.length>1?"lo":""}"><i>${E(vshort(qq.vendor))}</i>${x&&x.t>0?`<b>${$$(x.t)}</b>${x.u&&Math.abs(x.u-x.t)>0.005?`<small>${$$(x.u)}/${E(x.uu)}</small>`:""}`:`<em>—</em>`}</div>`; }).join("")}</div>
        ${open?`<div class="plx">${Q.map((qq,k)=>{ const x=r.c[k]; return `<div><b>${E(qq.vendor)}</b>: ${x?E(x.txt):"<em>not quoted</em>"}${x&&x.note?` <span style="color:#f5b041">· ${E(x.note)}</span>`:""}</div>`; }).join("")}
          <div style="margin-top:6px"><button class="btn sm" type="button" data-pix="${r.i}">Remove this item</button></div></div>`:""}</div>`; }).join("");
    box.querySelectorAll("[data-pr]").forEach(el=>el.onclick=e=>{ if(e.target.closest("[data-pix]")) return; const i=+el.dataset.pr; st.open.has(i)?st.open.delete(i):st.open.add(i); draw(); });
    box.querySelectorAll("[data-pix]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const i=+b.dataset.pix; const I=items(o), Qs=quotes(o); const it=I[i]; if(!confirm(`Remove "${it.desc}"?`)) return;
      const n=I.filter((_,j)=>j!==i); const q=Qs.map(x=>({...x,lines:(x.lines||[]).map(l=>({...l,match:l.match===i?-1:l.match>i?l.match-1:l.match}))})); st.open.clear(); save(o,{items:n,quotes:q},"removed "+it.desc); });
  };
  const qi=B.querySelector("#plQ"); qi.oninput=()=>{ st.q=qi.value; draw(); };
  B.querySelector("#plS").onchange=e=>{ st.sort=e.target.value; draw(); };
  B.querySelectorAll("[data-plf]").forEach(b=>b.onclick=()=>{ st.show=b.dataset.plf; B.querySelectorAll("[data-plf]").forEach(x=>x.setAttribute("aria-pressed",x===b)); draw(); });
  draw();
}
function quoteCard(o,q,i){
  const L=q.lines||[]; const pick=o.vendor&&q.vendor&&o.vendor===q.vendor;
  return `<div class="qc ${pick?"pick":""}"><div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b>${E(q.vendor||"?")}</b>${q.quote_no?` <span class="lbl">#${E(q.quote_no)}</span>`:""}${pick?` <span class="lbl" style="color:#3ad06b">· ORDERED</span>`:""}
      <div class="m">${[q.date?day(q.date):"",q.total?$$(q.total)+" before tax":"",q.lead,q.valid?"good for "+q.valid:""].filter(Boolean).map(E).join(" · ")}</div>
      ${q.terms?`<div class="m">${E(q.terms)}</div>`:""}${q.note?`<div class="m" style="color:#f5b041">${E(q.note)}</div>`:""}</div>
      <div style="display:flex;gap:6px">${!pick?`<button class="btn sm primary" type="button" data-pq="${i}">Order from ${E(String(q.vendor||"them").split(/\s/)[0])}</button>`:""}<button class="btn sm" type="button" data-pqx="${i}" aria-label="Remove quote">×</button></div></div>
    <details><summary>${L.length} line${L.length===1?"":"s"}${q.src?` · from email "${E(q.src.subject||"")}" ${q.src.at?day(q.src.at):""}`:""}</summary>
      <table>${L.map(l=>`<tr><td>${E(l.item)}${l.note?`<div class="lbl">${E(l.note)}</div>`:""}</td><td style="text-align:right">${l.qty!=null?E(l.qty)+(l.unit?" "+E(l.unit):""):""}</td><td style="text-align:right">${l.unit_price?$$(l.unit_price)+" / "+E(l.unit||"ea"):""}</td><td style="text-align:right;font-weight:700">${$$(l.line_total)}</td></tr>`).join("")}</table></details></div>`;
}
// items x vendors: each vendor's price for each of our items (lines matched by the reader), cheapest green
function compareTable(o){
  const I=items(o), Q=quotes(o); if(!Q.length) return "";
  const cell=(q,i)=>{ const L=(q.lines||[]).filter(l=>l.match===i); if(!L.length) return null; const t=L.reduce((a,l)=>a+(+l.line_total||0),0);
    return {t:t||null,u:L.length===1&&L[0].unit_price?L[0].unit_price:null,uu:L.length===1?(L[0].unit||"ea"):"ea",note:L.map(l=>l.note).filter(Boolean).join("; ")}; };
  const rows=I.map((it,i)=>{ const c=Q.map(q=>cell(q,i)); const ps=c.map(x=>x&&x.t).filter(n=>n>0); return {it,c,lo:ps.length>1?Math.min(...ps):null,hi:ps.length>1?Math.max(...ps):null}; });
  const all=rows.filter(r=>r.c.every(x=>x&&x.t>0)); const tot=Q.map((q,qi)=>all.reduce((a,r)=>a+r.c[qi].t,0));
  const cnt=Q.map((q,qi)=>rows.filter(r=>r.c[qi]&&r.c[qi].t>0).length);
  const extra=Q.map(q=>(q.lines||[]).filter(l=>l.match==null||l.match<0));
  const mix=rows.reduce((a,r)=>{ const ps=r.c.map(x=>x&&x.t).filter(n=>n>0); return a+(ps.length?Math.min(...ps):0); },0);
  const loT=all.length&&Q.length>1?Math.min(...tot):null;
  const sums=Q.length>1&&I.length?`<div class="sum">${Q.map((q,qi)=>`<div style="${loT!=null&&tot[qi]===loT?"border-color:#3ad06b":""}">${E(q.vendor)}<b>${all.length?$$(tot[qi]):"-"}</b><span class="lbl">${cnt[qi]} of ${I.length} items priced</span></div>`).join("")}
      <div>Cheapest mix<b>${$$(mix)}</b><span class="lbl">each item from whoever is lowest</span></div></div>
      <div class="lbl">${all.length?`Totals above are on the ${all.length} item${all.length>1?"s":""} every vendor priced, so they compare fairly.`:"No item was priced by every vendor yet - compare row by row."}</div>`:"";
  if(!I.length) return "";
  return `${sums}<div class="cmpw" style="margin:8px 0 10px"><table class="cmp"><thead><tr><th>Item</th>${Q.map(q=>`<th>${E(q.vendor)}</th>`).join("")}</tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${E(itemTxt(r.it))}${r.lo&&r.hi>r.lo?`<small>${$$(r.hi-r.lo)} spread (${Math.round((r.hi/r.lo-1)*100)}%)</small>`:""}</td>${r.c.map(x=>!x?`<td class="na">not quoted</td>`:!(x.t>0)?`<td class="na">no price${x.note?`<small>${E(x.note)}</small>`:""}</td>`
      :`<td class="${r.lo!=null&&x.t===r.lo?"low":""}">${$$(x.t)}${x.u&&Math.abs(x.u-x.t)>0.005?`<small>${$$(x.u)} / ${E(x.uu)}</small>`:""}${x.note?`<small>${E(x.note)}</small>`:""}</td>`).join("")}</tr>`).join("")}
    ${extra.some(x=>x.length)?`<tr><td>Other lines (freight, extras, not on our list)</td>${extra.map(x=>`<td>${x.length?$$(x.reduce((a,l)=>a+(+l.line_total||0),0))+`<small>${x.length} line${x.length>1?"s":""}</small>`:""}</td>`).join("")}</tr>`:""}
    </tbody><tfoot><tr><td>Quote total (before tax)</td>${Q.map(q=>`<td>${$$(q.total)}</td>`).join("")}</tr></tfoot></table></div>`;
}

/* ================= sheets ================= */
function sheetUI(html,onReady,cls=""){
  const ov=document.createElement("div"); ov.className="shov"; ov.innerHTML=`<div class="shsheet ${cls}" role="dialog" aria-modal="true" style="max-height:88vh;overflow:auto">${html}</div>`;
  document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add("on"));
  const close=()=>{ ov.classList.remove("on"); setTimeout(()=>ov.remove(),260); };
  ov.onclick=e=>{ if(e.target===ov) close(); };
  onReady(ov.querySelector(".shsheet"),close); return close;
}
const jobNames=()=>(typeof jobs!=="undefined"?jobs:[]).filter(j=>j.stage!=="done"&&!j.archived).map(j=>j.name);
function newOrder(pre={}){
  if(pv()){ say(PV); return; }
  sheetUI(`<h3>New order</h3>
    <label>What's it for<input id="noT" value="${E(pre.title||"")}" placeholder="e.g. Steel for 1086 / 1087, Grade 8 bolt restock"></label>
    <label>Job (optional)<input id="noJ" list="noJL" placeholder="e.g. 1086WT"><datalist id="noJL">${jobNames().map(n=>`<option value="${E(n)}">`).join("")}</datalist></label>
    <label>Items - one per line (optional - they can come from the first quote)<textarea id="noI" rows="5" placeholder="10 pcs 1/2-13 x 1-1/2 Gr 8 bolt&#10;2x2x1/8 HSS 24' (qty 2)"></textarea></label>
    <label>Who you asked for quotes (optional)<input id="noA" placeholder="e.g. Fastenal, Gregg's, RPSI"></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" type="button" id="noX">Cancel</button><button class="btn primary" type="button" id="noGo" style="min-height:44px">Create</button></div>`,(el,close)=>{
    el.querySelector("#noX").onclick=close;
    el.querySelector("#noGo").onclick=async()=>{ const t=el.querySelector("#noT").value.trim(); if(!t){ el.querySelector("#noT").focus(); return; }
      const it=el.querySelector("#noI").value.split("\n").map(parseLine).filter(Boolean);
      const asked=el.querySelector("#noA").value.split(/[,;]/).map(x=>x.trim()).filter(Boolean);
      const r=await sb.from("gvc_porders").insert({title:t,job:el.querySelector("#noJ").value.trim()||null,items:it,asked,created_by:me(),log:[{at:new Date().toISOString(),who:me(),t:"started"+(asked.length?", asked "+asked.join(", "):"")}]}).select().single();
      if(r.error){ say("Couldn't save: "+r.error.message); return; } close(); PO.unshift(r.data); poId=r.data.id; if(cur!=="porders") shellGo("porders"); else render(); };
  });
}
function editOrder(o){
  sheetUI(`<h3>Edit order</h3><label>What's it for<input id="eoT" value="${E(nums(o).name)}"></label>
    <label>Job (optional)<input id="eoJ" list="eoJL" value="${E(o.job||"")}"><datalist id="eoJL">${jobNames().map(n=>`<option value="${E(n)}">`).join("")}</datalist></label>
    <label>Who you asked for quotes<input id="eoA" value="${E((o.asked||[]).join(", "))}"></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" type="button" id="eoX">Cancel</button><button class="btn primary" type="button" id="eoGo">Save</button></div>`,(el,close)=>{
    el.querySelector("#eoX").onclick=close;
    el.querySelector("#eoGo").onclick=async()=>{ const n0=nums(o), t0=el.querySelector("#eoT").value.trim(); const t=t0?(n0.rfq&&!o.rfq&&!/^RFQ-/i.test(t0)?n0.rfq+" · "+t0:t0):o.title;
      if(await save(o,{title:t,job:el.querySelector("#eoJ").value.trim()||null,asked:el.querySelector("#eoA").value.split(/[,;]/).map(x=>x.trim()).filter(Boolean)},"edited")) close(); };
  });
}
function addItems(o){
  sheetUI(`<h3>Add items</h3><label>One per line<textarea id="aiI" rows="6" placeholder="10 pcs 1/2-13 x 1-1/2 Gr 8 bolt"></textarea><div class="lbl">Quantity first with pcs (10 pcs …) or at the end (… qty 10).</div></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" type="button" id="aiX">Cancel</button><button class="btn primary" type="button" id="aiGo">Add</button></div>`,(el,close)=>{
    el.querySelector("#aiX").onclick=close;
    el.querySelector("#aiGo").onclick=async()=>{ const n=el.querySelector("#aiI").value.split("\n").map(parseLine).filter(Boolean); if(!n.length){ close(); return; }
      if(await save(o,{items:[...items(o),...n]},`added ${n.length} item${n.length>1?"s":""}`)) close(); };
  });
}
function infoSheet(o,toStage,def={}){
  if(pv()){ say(PV); return; }
  const vs=[...new Set([...quotes(o).map(q=>q.vendor),...(o.asked||[])].filter(Boolean))];
  const V=k=>def[k]!=null?def[k]:(o[k]||"");
  sheetUI(`<h3>${toStage==="ordered"?"ORDERED":"ORDER DETAILS"}</h3>
    <label>Vendor<input id="oiV" list="oiVL" value="${E(V("vendor"))}" placeholder="who it's ordered from"><datalist id="oiVL">${vs.map(v=>`<option value="${E(v)}">`).join("")}</datalist></label>
    <label>PO / order # (optional)<input id="oiP" value="${E(V("po"))}"></label>
    <label>ETA (optional)<input id="oiE" value="${E(V("eta"))}" placeholder="e.g. Tuesday, back-ordered 2 weeks, pick up Fri pm"></label>
    <label>Notes<textarea id="oiN" rows="3">${E(V("notes"))}</textarea></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" type="button" id="oiX">Cancel</button><button class="btn primary" type="button" id="oiGo" style="min-height:44px">Save</button></div>`,(el,close)=>{
    el.querySelector("#oiX").onclick=close;
    el.querySelector("#oiGo").onclick=async()=>{ const v=el.querySelector("#oiV").value.trim(); const patch={vendor:v||null,po:el.querySelector("#oiP").value.trim()||null,eta:el.querySelector("#oiE").value.trim()||null,notes:el.querySelector("#oiN").value.trim()||null};
      if(toStage) patch.status=toStage;
      if(await save(o,patch,def.log||(toStage?`→ ${SL[toStage].t}${v?" from "+v:""}`:"updated order details"))) close(); };
  });
}
function pickVendor(o,q){ infoSheet(o,"ordered",{vendor:q.vendor,po:o.po||q.quote_no||"",log:`ordered from ${q.vendor}${q.quote_no?" (quote "+q.quote_no+")":""}`}); }
function countSheet(o){
  if(pv()){ say(PV); return; }
  const I=items(o);
  sheetUI(`<h3>Count it in</h3><div class="tnote" style="margin:-4px 0 8px">${E(o.title)}${o.vendor?" · "+E(o.vendor):""} - put in what actually came. Leave it as is if it all came.</div>
    ${I.map((it,i)=>`<div class="it" style="display:grid;grid-template-columns:1fr 80px;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)"><div>${E(it.desc)}${it.qty!=null?` <span class="lbl">ordered ${E(it.qty)}</span>`:""}</div>
      <input type="number" inputmode="decimal" min="0" data-cg="${i}" value="${E(it.got!=null?it.got:(it.qty!=null?it.qty:""))}" style="font-size:16px;text-align:right"></div>`).join("")||`<div class="lbl">No item list on this order - it'll just be marked received.</div>`}
    <label style="margin-top:8px">Note (back-ordered, damaged, wrong part…)<input id="cgN" placeholder="optional"></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" type="button" id="cgX">Cancel</button><button class="btn primary" type="button" id="cgGo" style="min-height:44px">Received ✓</button></div>`,(el,close)=>{
    el.querySelector("#cgX").onclick=close;
    el.querySelector("#cgGo").onclick=async()=>{ const n=I.map((it,i)=>{ const v=el.querySelector(`[data-cg="${i}"]`).value; return {...it,got:v===""?null:+v}; });
      const short=n.filter(it=>it.qty!=null&&it.got!=null&&+it.got<+it.qty); const note=el.querySelector("#cgN").value.trim();
      const notes=[o.notes,note?`${day(new Date().toISOString())}: ${note}`:""].filter(Boolean).join("\n")||null;
      if(await save(o,{items:n,status:"received",notes},`received${short.length?` - short ${short.length} item${short.length>1?"s":""}: `+short.map(s=>`${s.desc} (${s.got}/${s.qty})`).join(", "):", all there"}${note?" · "+note:""}`)) close(); };
  });
}

/* ---------- read a quote from email ---------- */
function mailPicker(o){
  if(pv()){ say(PV); return; }
  const used=new Set(PO.flatMap(x=>quotes(x).map(q=>q.src&&q.src.msg)).filter(Boolean));
  let q="", all=false;
  sheetUI(`<div class="pom"><h3>Read a quote from email</h3>
    <div class="tnote" style="margin:-4px 0 8px">Tap the supplier's quote email. Claude reads the prices (from the email and any PDF) and lines them up with this order's items.</div>
    <div class="row" style="gap:6px"><input id="pmQ" type="search" placeholder="Search: Fastenal, steel, quote #…" style="flex:1"><button class="btn sm" type="button" id="pmGo">Search</button></div>
    <label style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:13px"><input type="checkbox" id="pmAll" style="width:auto"> Show all emails, not just ones that look like quotes</label>
    <div id="pmL" style="margin-top:10px"><div class="lbl">Loading…</div></div></div>`,(el,close)=>{
    const L=el.querySelector("#pmL");
    const list=async()=>{ L.innerHTML=`<div class="lbl">Loading…</div>`;
      try{ const r=await call({action:"rfq_mail",q,all}); BOX={box:r.box,email:r.email};
        L.innerHTML=(r.msgs||[]).map(m=>`<button class="ml ${used.has(m.id)?"used":""}" type="button" data-pm="${E(m.id)}"><b>${E(m.subject)}</b>${m.att?" 📎":""}<div class="m">${E(m.from)} · ${day(m.at)}${used.has(m.id)?" · already read":""}</div><div class="m">${E(m.preview)}</div></button>`).join("")
          ||`<div class="lbl">No ${all?"":"quote-looking "}emails found${q?` for "${E(q)}"`:" in the last 60 days"}.${r.box==="main"?" (Robin's email isn't connected yet, so only emails she forwarded to Kyle show here.)":""}</div>`;
        L.querySelectorAll("[data-pm]").forEach(b=>b.onclick=()=>read(b.dataset.pm,b));
      }catch(e){ L.innerHTML=`<div class="lbl" style="color:#e5483b">${E(e.message)}</div>`; } };
    const read=async(id,b)=>{ if(pv()){ say(PV); return; }
      L.querySelectorAll("button").forEach(x=>x.disabled=true); b.insertAdjacentHTML("beforeend",`<div class="m" style="color:#22c3e6">Reading the quote… (about 20-40 seconds)</div>`);
      try{ const x=await call({action:"rfq_read",msg:id,items:items(o).map(itemTxt)}); close(); await addQuote(o,x); }
      catch(e){ L.querySelectorAll("button").forEach(x=>x.disabled=false); say("Couldn't read it: "+e.message); } };
    el.querySelector("#pmGo").onclick=()=>{ q=el.querySelector("#pmQ").value.trim(); list(); };
    el.querySelector("#pmQ").onkeydown=e=>{ if(e.key==="Enter"){ q=e.target.value.trim(); list(); } };
    el.querySelector("#pmAll").onchange=e=>{ all=e.target.checked; list(); };
    list();
  });
}
async function addQuote(o,x){
  let I=items(o), lines=(x.lines||[]).map(l=>({item:l.item,qty:l.qty??null,unit:l.unit||null,unit_price:l.unit_price??null,line_total:l.line_total??null,note:l.note||null,match:Number.isInteger(l.match)?l.match:-1}));
  let seeded="";
  if(!I.length){   // first quote on an order with no item list: use what was asked for (if the request is in the thread), else the quote's own lines
    if((x.requested||[]).length){ I=x.requested.map(parseLine).filter(Boolean); seeded=`items from the original request (${I.length})`; }
    else { I=lines.filter(l=>!/freight|shipping|delivery|cut(ting)? charge|fuel|surcharge|environmental/i.test(l.item)).map(l=>({qty:l.qty,unit:l.unit,desc:l.item}));
      let k=0; lines=lines.map(l=>/freight|shipping|delivery|cut(ting)? charge|fuel|surcharge|environmental/i.test(l.item)?{...l,match:-1}:{...l,match:k++}); seeded=`items from ${x.vendor}'s quote (${I.length})`; }
  }
  lines=lines.map(l=>({...l,match:l.match>=0&&l.match<I.length?l.match:-1}));
  const q={vendor:x.vendor||"?",contact:x.contact||null,quote_no:x.quote_no||null,date:x.date||null,total:x.total??null,valid:x.valid||null,lead:x.lead||null,terms:x.terms||null,note:x.note||null,lines,src:x.src||null,read_at:new Date().toISOString()};
  const Q=quotes(o).filter(z=>!(z.src&&q.src&&z.src.msg===q.src.msg));   // reading the same email again replaces it
  const patch={items:I,quotes:[...Q,q]}; if(o.status==="rfq") patch.status="compare";
  const asked=new Set(o.asked||[]); if(q.vendor&&![...asked].some(a=>q.vendor.toLowerCase().includes(a.toLowerCase().split(/\W/)[0]))) patch.asked=[...asked,q.vendor];
  if(await save(o,patch,`read ${q.vendor} quote${q.quote_no?" #"+q.quote_no:""}${q.total?" - "+$$(q.total):""}${seeded?"; "+seeded:""}`)){
    const m=lines.filter(l=>l.match>=0).length; say(`${q.vendor}: ${lines.length} line${lines.length===1?"":"s"}${I.length?`, ${m} matched to your items`:""}`); }
}
async function connect(){
  if(pv()){ say(PV); return; }
  try{ const r=await call({action:"rfq_connect"}); if(!r.url) throw new Error("no sign-in link");
    if(confirm("This opens Microsoft sign-in. Robin signs in with robin.gvc@hotmail.com and allows read access. The app only reads quotes - it never sends anything. Go?")) window.open(r.url,"_blank"); }
  catch(e){ say("Couldn't start: "+e.message); }
}

/* ================= view + hooks ================= */
let boxAsked=false;
function renderPorders(){
  const B=$("#board"); B.className="pov"; B.style.gridTemplateColumns="";
  if(!BOX&&!boxAsked&&!pv()){ boxAsked=true; BOX={box:"?"}; call({action:"rfq_box"}).then(r=>{ BOX=r||null; if(r&&cur==="porders"&&!poId) render(); }).catch(()=>{ BOX=null; }); }   // ask once - an empty answer re-rendered and asked again forever (Dec 8)
  const o=poId&&PO.find(x=>x.id===poId);
  if(o){ renderOrder(B,o); if(isPractice(o)) B.insertAdjacentHTML("afterbegin",`<div class="pracban">Practice order - made so Robin could try the screens. Not a real order; it isn't counted anywhere.</div>`); } else { poId=null; renderList(B); }
}
window.extraViews=Object.assign(window.extraViews||{},{porders:renderPorders});
window.pordersGo=k=>{ tab=k||"active"; poId=null; shellGo("porders"); };
window.pordersAll=()=>({list:PO,loaded,isPractice,SL});   // Purchasing view - read only
window.pordersOpenId=id=>{ tab="active"; poId=id; shellGo("porders"); };
// Back on one of Robin's orders goes to her order list (a "back" hook - see back.js)
GVC.on("back",()=>{ try{ const sh=[...document.querySelectorAll(".shov.on")].length; if(!sh&&typeof cur!=="undefined"&&cur==="porders"&&poId&&!document.querySelector("#scrim.on")){ poId=null; render(); return true; } }catch(e){} return false; },{order:70});

/* Robin's Home: only what needs her right now, as Next up cards like Kyle's (Kyle, Nov 8).
   Stock numbers live on the Inventory tab, order counts on the Orders tab - not repeated here. */
/* for the home-screen widget: Robin's list and the receiving count sheet by order id */
window.robinNextList=()=>robinNext();
window.robinCountOrder=id=>{ const o=PO.find(x=>x.id===id); if(!o) return false; countSheet(o); return true; };
function robinNext(){
  const out=[], now=Date.now(), dd=t=>Math.floor((now-new Date(t||now))/864e5);
  const open=o=>()=>{ tab="active"; poId=o.id; shellGo("porders"); toTop(); };
  PR().forEach(o=>{ const N=nums(o), Q=quotes(o), nm=(N.big?N.big+" · ":"")+N.name;
    if(o.status==="ready") out.push({r:1,link:{po:o.id,count:1},tag:"PICK UP",c:"#3ad06b",text:`Ready at ${o.vendor||"the vendor"}`,sub:nm,act:{t:"PICKED UP - COUNT IT",fn:()=>countSheet(o)},act2:{t:"OPEN",fn:open(o)}});
    else if(o.status==="delivered") out.push({r:2,link:{po:o.id,count:1},tag:"COUNT IT IN",c:"#2f8ff0",text:N.name,sub:[N.big,o.vendor].filter(Boolean).join(" · "),act:{t:"COUNT IT IN",fn:()=>countSheet(o)},act2:{t:"OPEN",fn:open(o)}});
    else if(o.status==="compare"&&Q.length) out.push({r:3,link:{po:o.id},tag:"PICK A VENDOR",c:"#22c3e6",text:`Compare quotes: ${N.name}`,sub:`${N.big?N.big+" · ":""}${Q.length} quote${Q.length>1?"s":""} in${cheapest(o)?" · lowest "+$$(cheapest(o)):""}`,act:{t:"COMPARE QUOTES",fn:open(o)}});
    else if(o.status==="rfq"&&!Q.length&&dd(o.created_at)>=2) out.push({r:5,link:{po:o.id},tag:"NO REPLY",c:"#e5483b",text:`No quotes back: ${N.name}`,sub:`${N.big?N.big+" · ":""}asked ${(o.asked||[]).join(", ")||"vendors"} ${dd(o.created_at)} days ago`,act:{t:"OPEN",fn:open(o)}});
    else if(o.status==="shipped"&&o.eta&&/today/i.test(o.eta)) out.push({r:6,link:{po:o.id},tag:"COMING TODAY",c:"#f5b041",text:`${N.name} should show up today`,sub:nm,act:{t:"OPEN",fn:open(o)}});
  });
  /* job orders (RFQ/PO documents and job supplier lines) waiting at the vendor or in the shop - the same rows and
     wording as Purchasing, so Today and Purchasing can't disagree (Nov 19, RFQ-1004 was missing here) */
  (window.purchasingRows?window.purchasingRows():[]).filter(r=>(r.kind==="job"||r.kind==="line")&&r.b==="recv").forEach(r=>{
    const pick=(r.lineSt||[]).includes("ready")||/pick up/i.test(r.lab), one=(r.lineRefs||[]).length===1?r.lineRefs[0]:null;
    const jn=(r.jobs||[]).map(j=>window.jobNum?jobNum(j.name):j.name).filter(Boolean).join(", ");
    const sub=[r.no,jn,r.title].filter(Boolean).join(" · ");
    const count=one&&window.openCount?{t:pick?"PICKED UP - COUNT IT":"COUNT IT IN",fn:()=>openCount(one[0],one[1])}:null;
    out.push(pick?{r:1,link:one?{count:one}:{v:"purchasing"},tag:"PICK UP",c:"#3ad06b",text:`Ready at ${r.vendor||"the vendor"}`,sub,act:count||{t:"OPEN",fn:r.open},act2:count?{t:"OPEN",fn:r.open}:null}
      :{r:2,link:one?{count:one}:{v:"purchasing"},tag:"COUNT IT IN",c:"#2f8ff0",text:`${r.title||r.no||"Delivery"}`,sub:[r.no,jn,r.vendor].filter(Boolean).join(" · "),act:count||{t:"OPEN",fn:r.open},act2:count?{t:"OPEN",fn:r.open}:null});
  });
  // supply requests Kyle approved - she orders them
  (window.reqList?window.reqList():[]).filter(r=>r.status==="approved").forEach(r=>out.push({r:4,link:{req:"approved"},tag:"TO ORDER",c:"#ff8a2a",text:`Order ${window.reqLine(r)}`,sub:[r.how==="out"?"OUT":"",r.who?r.who+" asked":"",r.note||""].filter(Boolean).join(" · ")||"On the order list",act:{t:"OPEN",fn:()=>window.reqGo("approved")}}));
  const hw=window.hwLowCount?window.hwLowCount():0, cl=window.invMode&&window.invMode.low?window.invMode.low():0;
  if(hw) out.push({r:7,link:{inv:"hw"},tag:"LOW STOCK",c:"#e5483b",text:`${hw} hardware item${hw>1?"s":""} running low`,sub:"Hardware · bolts, lights, electrical",act:{t:"SEE THEM",fn:()=>{ window.invMode.set("hw"); shellGo("inv"); }}});
  if(cl) out.push({r:7,link:{inv:"cons"},tag:"LOW STOCK",c:"#e5483b",text:`${cl} consumable${cl>1?"s":""} running low`,sub:"Wire, gas, discs",act:{t:"SEE THEM",fn:()=>{ window.invMode.set("cons"); shellGo("inv"); }}});
  // her own to-dos
  (typeof liveMine==="function"?liveMine():[]).forEach(t=>out.push({r:8,link:t.job_id?{job:t.job_id}:{v:"home"},tag:"TO DO",c:"#ffd28a",text:t.text,sub:t.from_name||"Your to-do",
    act:{t:"DONE",fn:()=>{ if(typeof setTodo==="function"){ setTodo(t.id,true); if(typeof todoToast==="function") todoToast("Done: "+t.text,()=>setTodo(t.id,false)); } }},later:{id:t.id,text:t.text}}));
  return out.sort((a,b)=>a.r-b.r);
}
/* Robin's Today (usability review, Nov 15): every action visible in one ordered list - no carousel, long text wraps,
   the main action of each item first; for her own to-dos "Mark done" is a quiet secondary button next to Open/Later.
   "Coming later" features moved off Today into More -> Coming later. */
const RT_CSS=document.createElement("style"); RT_CSS.textContent=`
.rtd{max-width:860px;display:flex;flex-direction:column;gap:14px}
.rtd h2.rtt{margin:0;font:700 22px var(--font-ui);text-transform:none;letter-spacing:0;background:none;border:0;padding:0}
.rtd .rts{color:var(--muted);font-size:14px;margin-top:2px}
.rtd .rtl{display:flex;flex-direction:column;gap:8px}
.rtd .rti{display:grid;grid-template-columns:4px minmax(0,1fr);gap:12px;padding:12px 12px 12px 0;border:1px solid var(--line);border-radius:12px;background:var(--panel2);overflow:hidden}
.rtd .rti .cb{background:var(--c)}
.rtd .rtg{display:inline-block;font:700 12px var(--font-ui);color:var(--c);border:1px solid var(--c);border-radius:999px;padding:2px 9px;line-height:1.4}
.rtd .rtx{font:600 16px/1.35 var(--font-ui);margin:6px 0 2px;word-break:break-word;white-space:normal}
.rtd .rtsub{font-size:13.5px;color:var(--muted);word-break:break-word}
.rtd .rta{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.rtd .rta .btn{min-height:44px}
.rtd .qk{display:flex;gap:8px;flex-wrap:wrap}.rtd .qk .btn{min-height:44px;flex:1 1 140px}
.rtd .rtempty{padding:16px;border:1px solid var(--line);border-radius:12px;color:var(--muted);font-size:14px}
`; document.head.appendChild(RT_CSS);
const sc2=t=>{ t=String(t||"").toLowerCase(); return t.charAt(0).toUpperCase()+t.slice(1); };
window.partsHome=B=>{
  const items=robinNext();
  const todo=it=>it.tag==="TO DO";
  B.innerHTML=`<div class="rtd shanim">
    <div><h2 class="rtt">Today</h2><div class="rts">${items.length?`${items.length} thing${items.length>1?"s":""} for you, most urgent first`:"Nothing needs you right now."}</div></div>
    <div class="rtl" role="list">${items.map((t,i)=>`<article class="rti" role="listitem" style="--c:${t.c}"><span class="cb"></span><div>
      <span class="rtg">${E(sc2(t.tag))}</span><div class="rtx">${E(t.text)}</div>${t.sub?`<div class="rtsub">${E(t.sub)}</div>`:""}
      <div class="rta">${todo(t)
        ?`${t.later?`<button class="btn" type="button" data-rtl="${i}">Later</button>`:""}<button class="btn ghost" type="button" data-rta="${i}" aria-label="Mark done: ${E(t.text)}">Mark done</button>`
        :`${t.act?`<button class="btn primary" type="button" data-rta="${i}">${E(sc2(t.act.t))}</button>`:""}${t.act2?`<button class="btn" type="button" data-rtb="${i}">${E(sc2(t.act2.t))}</button>`:""}`}</div>
    </div></article>`).join("")||`<div class="rtempty">You're all caught up - no quotes to compare, nothing to order, pick up or count.</div>`}</div>
    <div class="qk"><button class="btn" type="button" id="poHN">+ New order</button><button class="btn" type="button" id="poHA">My orders</button><button class="btn" type="button" id="poHI">Inventory</button></div>
  </div>`;
  if(PR().length){ B.insertAdjacentHTML("beforeend",allOrdersHTML());
    const H=B.querySelector("#poAllH"); if(H) H.onclick=()=>{ allOpen=!allOpen; try{localStorage.setItem("gvc_allorders",allOpen?"1":"0")}catch(e){} B.querySelector("#poAll").classList.toggle("closed",!allOpen); };
    B.querySelectorAll("#poAll [data-po]").forEach(b=>b.onclick=()=>{ tab="active"; poId=b.dataset.po; shellGo("porders"); toTop(); }); }
  B.querySelectorAll("[data-rta]").forEach(b=>b.onclick=()=>{ const t=items[+b.dataset.rta]; if(b.disabled||!t||!t.act) return; b.disabled=true; t.act.fn(); });
  B.querySelectorAll("[data-rtb]").forEach(b=>b.onclick=()=>{ const t=items[+b.dataset.rtb]; t&&t.act2&&t.act2.fn(); });
  B.querySelectorAll("[data-rtl]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const t=items[+b.dataset.rtl]; if(t&&t.later&&typeof laterMenu==="function") laterMenu(b,t.later); });
  B.querySelector("#poHN").onclick=()=>newOrder();
  B.querySelector("#poHA").onclick=()=>window.pordersGo("active");
  B.querySelector("#poHI").onclick=()=>shellGo("inv");
};
/* the "coming later" features, now in More -> Coming later (not on Today) */
window.comingLater=()=>{ if(!window.gvcSheet) return;
  window.gvcSheet(`<h3>Coming later</h3><div class="tnote" style="margin:-2px 0 10px">Planned for the app - not working yet.</div>
    <button class="add" type="button" data-pg="staging" style="text-align:left;display:block;width:100%;min-height:52px"><b>Staging kits</b><span style="display:block;color:var(--muted);font-size:13px">Parts for upcoming jobs, pulled and ready before the build starts.</span></button>
    <div class="add" style="text-align:left;margin-top:6px"><b>Hardware price comparison</b><span style="display:block;color:var(--muted);font-size:13px">The same bolt at Fastenal, Resource and Gregg's side by side, with price history.</span></div>
    <div class="add" style="text-align:left;margin-top:6px"><b>Time &amp; payroll</b><span style="display:block;color:var(--muted);font-size:13px">Everyone's punched hours by pay period, approved and exported for QuickBooks.</span></div>`,
    (el,close)=>{ el.querySelectorAll("[data-pg]").forEach(b=>b.onclick=()=>{ close(); shellGo(b.dataset.pg); }); }); };
})();
