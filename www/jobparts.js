/* ---------- Parts & drawings per job ----------
   Table gvc_job_parts (one row per laser/bent part on a job), files in storage bucket gvc-parts
   under jobs/<job_no>/dxf|pdf|thumb/. Opened from the job dialog ("Parts & drawings").
   Import: a zip made by the bend-drawing generator (manifest.json + dxf/ + pdf/ + thumb/). */
(()=>{
const css=document.createElement("style");
css.textContent=`
.jp .top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.jp .jpev svg{display:block;background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:8px}
.jp .jpbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
.jp .jpgb{display:flex!important;flex-direction:row!important;gap:6px;align-items:center;font-size:12.5px;color:var(--muted);margin:0!important;white-space:nowrap}
.jp .jpgb select{font:inherit;font-size:13.5px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-height:36px}
.jp .jpmore{position:relative}.jp .jpmore summary{list-style:none;cursor:pointer}.jp .jpmore summary::-webkit-details-marker{display:none}
.jp .jpmm{position:absolute;right:0;top:calc(100% + 4px);z-index:20;min-width:180px;background:var(--panel);border:1px solid var(--line2);border-radius:var(--r-md);box-shadow:var(--shadow-2);padding:4px;display:flex;flex-direction:column}
.jp .jpmm button{background:none;border:0;color:var(--text);font:inherit;font-size:14px;text-align:left;padding:10px 12px;border-radius:8px;cursor:pointer;min-height:40px}
.jp .jpmm button:hover{background:var(--panel2)}
.jp .jpfs{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;padding:6px 6px 6px 12px;border:1px solid var(--accent-line);background:var(--accent-soft);border-radius:var(--r-pill);font-size:13px;font-weight:600}
.jp .jpfs .jpfn{font-weight:400;color:var(--muted);margin-right:auto}
.jpfov .jpfh{font:600 11.5px var(--font-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin:14px 2px 6px}
.jpfov .chip small{color:var(--muted);font-size:11px;margin-left:2px}
.jpfov .chip.on small{color:inherit;opacity:.75}
.jp input[type=search]#jpQ{flex:1 1 220px}
.jp input[type=search]{font:inherit;font-size:14px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:8px 10px;flex:1;min-width:180px}
.jp .chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.jp .list{display:grid;gap:6px;margin-top:8px}
.jp .pt{display:grid;grid-template-columns:96px 1fr;gap:10px;border:1px solid var(--line);border-radius:10px;padding:8px;background:rgba(0,0,0,.25);align-items:center}
.jp .pt .th{width:96px;height:64px;background:#fff;border-radius:6px;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#888;font-size:11px;cursor:pointer}
.jp .pt .th img{max-width:100%;max-height:100%;object-fit:contain}
.jp .pt .nm{font-weight:600;font-size:14px;word-break:break-word}
.jp .pt .mt{font-size:12px;color:var(--muted);margin-top:2px}
.jp .pt .bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.jp .sum{font-size:12px;color:var(--muted);margin-top:6px}
.jp .imp{border:1px dashed var(--line);border-radius:10px;padding:10px;margin-top:10px;font-size:13px}
.jp .prog{height:6px;background:rgba(255,255,255,.08);border-radius:4px;overflow:hidden;margin-top:8px}
.jp .prog div{height:100%;background:var(--blue,#4ea1ff)}
.jp .grp{border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.02);overflow:hidden}
.jp .gh{display:grid;grid-template-columns:22px 1fr auto;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;color:var(--text);font:inherit;padding:8px 10px;cursor:pointer}
.jp .gh .ar{font-size:14px;color:var(--muted);transition:transform .15s}
.jp .grp.open .gh .ar{transform:rotate(90deg)}
.jp .gh .gt{width:56px;height:38px;background:#fff;border-radius:5px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.jp .gh .gt img{max-width:100%;max-height:100%;object-fit:contain}
.jp .gh .gn{font-weight:700;font-size:14.5px;letter-spacing:.02em;word-break:break-word}
.jp .gh .gs{font-size:12px;color:var(--muted);margin-top:2px}
.jp .gh .gc{font:600 13px var(--font-display);background:rgba(0,0,0,.35);border:1px solid var(--line);border-radius:8px;padding:3px 8px}
.jp .gb{display:grid;gap:6px;padding:0 8px 8px}
.jp .grp:not(.open) .gb{display:none}

@media (max-width:600px){ .jp .pt{grid-template-columns:72px 1fr} .jp .pt .th{width:72px;height:52px} }
/* part card v2 (Nov 28 review, Kyle's spec): part no + rev, description, material · qty · status; next action + Bend drawing + More.
   Everything else (flat size, bends, order refs, notes, revisions, history, PDF/DXF/3D/Show on truck) is under More. */
.jp .pt.p2{display:block;padding:10px 12px;background:var(--panel2);border-color:var(--line)}
.jp .p2 .ptop{display:flex;gap:12px;align-items:flex-start}
.jp .p2 .pid{flex:1;min-width:0}
.jp .p2 .pn{font-weight:700;font-size:16px;line-height:1.25;letter-spacing:.01em;word-break:break-word}
.jp .p2 .rv{display:inline-block;font-weight:600;font-size:12px;line-height:1;color:var(--muted);border:1px solid var(--line);border-radius:5px;padding:3px 5px;margin-left:6px;vertical-align:2px}
.jp .p2 .pd{font-size:14px;color:var(--text);opacity:.85;margin-top:2px}
.jp .p2 .pm{font-size:13.5px;color:var(--muted);margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}
.jp .p2 .th{flex:none;width:72px;height:50px}
/* flat pattern on the left (Kyle, Nov 28): what the guy is actually picking - tap to enlarge, engraving shown in blue */
.jp .p2 .ptop{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:12px;align-items:center}
.jp .p2 .fth{width:104px;height:72px;background:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:zoom-in;padding:4px;border:1px solid var(--line)}
.jp .p2 .fth svg{width:100%;height:100%}
.jp .p2 .fth span{color:#888;font-size:11px}
.jp .p2 .pact{display:flex;flex-direction:column;gap:6px;align-items:stretch}
.jp .p2 .pact .btn{min-height:44px;white-space:nowrap}
.jp .sawpt2 .ptop{grid-template-columns:auto minmax(0,1fr)}
@media (max-width:520px){ .jp .p2 .ptop{grid-template-columns:76px minmax(0,1fr) auto;gap:8px} .jp .p2 .fth{width:76px;height:56px} .jp .p2 .pact .btn{padding:0 10px} }
.jp .jsb{display:inline-block;width:auto;flex:none;font-weight:700;font-size:12px;line-height:1;letter-spacing:.03em;padding:4px 7px;border-radius:6px;border:1px solid currentColor;background:transparent;margin:0}
.jp .jsb.flat{color:#ffb14a}.jp .jsb.ok{color:var(--ok,#3ad06b)}.jp .jsb.part{color:#ffb14a}.jp .jsb.wait{color:#8fb3ff}.jp .jsb.no{color:#ff8a7a}.jp .jsb.none{color:var(--muted);border-style:dashed}
.jp .p2 .bt{margin-top:8px}
.jp .p2 .bt .btn{min-height:38px}
.jp .p2 .pmore{display:none;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);font-size:13px;color:var(--muted)}
.jp .p2.mo .pmore{display:block}
.jp .p2 .pmore .kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px}
.jp .p2 .pmore .kv b{color:var(--text);font-weight:600}
.jp .p2 .pmore .bt{margin-top:8px}
.jp .sawlen2{font-weight:700;font-size:20px;line-height:1;color:var(--text);white-space:nowrap}

body.light .jp .jsb.flat,body.light .jp .jsb.part{color:#a35a00} body.light .jp .jsb.ok{color:#137a3a} body.light .jp .jsb.wait{color:#2456b3} body.light .jp .jsb.no{color:#b42318}
`;
document.head.appendChild(css);

const cache={};          // job_no -> rows
const urls={};           // storage path -> signed url
let q="", flt="all", mk="", th="", ordf="", station="laser", grouped="asm", openG=new Set(), origin=null, scrollTo=null;   // stage 8: material kind + thickness filters, Assembly by default

async function load(jobNo,force){
  if(!force&&cache[jobNo]) return cache[jobNo];
  if(typeof sb==="undefined") return [];
  const r=await sb.from("gvc_job_parts").select("*").eq("job_no",jobNo).order("assembly").order("part_no");
  const rows=r.data||[];
  try{ const v=await sb.from("gvc_part_revs").select("part_no,rev,at,what,source,status").eq("job_no",jobNo).order("rev",{ascending:false}); const by={}; (v.data||[]).forEach(x=>{ (by[x.part_no]=by[x.part_no]||[]).push(x); }); rows.forEach(p=>{ p.revs=by[p.part_no]||[]; }); }catch(e){}
  try{ if(!POSMAP){ const o=await sb.from("gvc_pos").select("no,kind,status"); POSMAP={}; (o.data||[]).forEach(x=>{ POSMAP[x.no]=x; }); } }catch(e){ POSMAP=POSMAP||{}; }
  try{ const t=await sb.from("gvc_part_tasks").select("*").eq("job_no",jobNo).order("done_at",{ascending:false}); const by={}; (t.data||[]).forEach(x=>{ (by[x.part_id]=by[x.part_id]||[]).push(x); }); rows.forEach(p=>{ p.tasks=by[p.id]||[]; }); }catch(e){ rows.forEach(p=>{ p.tasks=p.tasks||[]; }); }
  cache[jobNo]=rows; return cache[jobNo];
}
async function sign(paths){
  const need=[...new Set(paths.filter(p=>p&&!urls[p]))]; if(!need.length) return;
  for(let i=0;i<need.length;i+=100){
    const r=await sb.storage.from("gvc-parts").createSignedUrls(need.slice(i,i+100),60*60*12);
    (r.data||[]).forEach(u=>{ if(u.signedUrl) urls[u.path]=u.signedUrl; });
  }
}
const n3=x=>x==null?"":(+x).toFixed(3).replace(/\.?0+$/,"");
/* one name per material, however the generator wrote it ("0.125 ALUMINUM" and '1/8" (0.125") Aluminum' are the same sheet) - Kyle, Nov 9 */
const FR={1:"1/16",2:"1/8",3:"3/16",4:"1/4",5:"5/16",6:"3/8",7:"7/16",8:"1/2",9:"9/16",10:"5/8",11:"11/16",12:"3/4",13:"13/16",14:"7/8",15:"15/16"};
function thick(t,m){
  const ga=String(m||"").match(/(\d+)\s*ga\b/i); if(ga) return ga[1]+" ga";
  if(!(t>0)){ const x=String(m||"").match(/(\d*\.\d+|\d+\/\d+)/); if(!x) return ""; t=x[1].includes("/")?x[1].split("/")[0]/x[1].split("/")[1]:+x[1]; }
  const s16=Math.round(t*16); if(s16>0&&Math.abs(t-s16/16)<=0.004){ const w=Math.floor(s16/16), r=s16%16; return (w?w+(r?"-":""):"")+(r?FR[r]:"")+'"'; }
  return n3(t)+'"';
}
function matKind(m){ m=String(m||"");
  if(/qt\s*100/i.test(m)) return "QT100";
  if(/alum/i.test(m)) return "Aluminum";
  if(/\bss\b|stainless|\b30[34]\b|\b316\b/i.test(m)) return /316/.test(m)?"316 SS":"304 SS";
  if(/steel|\bms\b|p&o|\bhr\b|\bcr\b/i.test(m)) return "Mild steel";
  if(/galv/i.test(m)) return "Galvanized";
  if(/hrpo|p\s*&\s*o/i.test(m)) return "Mild steel";
  return "Other / not recognized"; }   // stage 8 review: never show a part number (e.g. RECUT.1) as a material
function matText(p){ const k=matKind(p.material); if(k==="Other / not recognized") return k; return [thick(+p.thickness,p.material),k].filter(Boolean).join(" "); }
function matSort(a,b){ const ka=a.split(" ").slice(-1)[0], kb=b.split(" ").slice(-1)[0]; return ka.localeCompare(kb)||thVal(a)-thVal(b); }
function thVal(l){ const g=l.match(/^(\d+) ga/); if(g) return [0,0,0,0,0,0,0,0,.1644,.1495,.1345,.1196,.1046,.0897,.0747,.0673,.0598,.0538,.0478][+g[1]]||0;
  const f=l.match(/^(?:(\d+)-)?(\d+)\/(\d+)"/); if(f) return (+f[1]||0)+f[2]/f[3]; return parseFloat(l)||0; }
/* assembly = the part number's prefix: 1086_7.CHAINBASKET.5 -> CHAINBASKET, RA.KENWORTH.3 -> RA.KENWORTH,
   "Upper box Driver side body Body2" -> UPPER BOX DRIVER SIDE BODY. Groups of one go under Other parts. */
const GNAME={BB:"BELLY BOX (BB)"};
function grpKey(p){
  let s=String(p.part_no||"").trim().replace(/^\d{3,5}(?:_\d+)?[A-Z]{0,2}\s*[.\-]\s*/i,"");
  if(/\s/.test(s)||!s.includes(".")) return s.replace(/\s*(?:_\d+_\s*)?Body\s*\d+$/i,"").replace(/\.\d+$/,"").replace(/\s+/g," ").trim().toUpperCase()||"?";
  const t=s.split("."); return (t[0].length<=2&&t[1]&&/^[A-Z]+$/i.test(t[1])?t[0]+"."+t[1]:t[0]).toUpperCase();
}
const natural=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true});

window.openJobParts=async function(jobNo, jobName, from){
  origin=from||null; openId=null; const D=$("#dlg"); $("#scrim").classList.add("on");
  D.innerHTML=`<div class="jp"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(jobNo)} · Parts & drawings</h3><button class="btn ghost" type="button" id="jpBack">${origin?"Close":"Back to job"}</button></div><div class="tnote">Loading…</div></div>`;
  $("#jpBack").onclick=()=>backOut(jobNo);
  const rows=await load(jobNo);
  await sign(rows.map(r=>r.thumb_path));
  draw(jobNo,jobName,rows);
  if(scrollTo!=null){ const D=$("#dlg"), y=scrollTo; scrollTo=null; requestAnimationFrame(()=>{ D.scrollTop=y; }); }
};
function backOut(jobNo){
  if(origin){ closeDlg(); return; }
  const j=jobs.find(x=>jobNum(x.name)===jobNo)||archivedJobs.find(x=>jobNum(x.name)===jobNo); if(j) openJob(j.id); else closeDlg();
}

const isBent=p=>stepDone(p,"bent");
/* is the part in the shop yet? (Nov 28 review, 1086's RFQ-1008 parts showed STILL FLAT while still on a quote request)
   A part on an open RFQ, or on a PO that hasn't arrived, is "Not here yet" - it isn't counted as still to bend. */
let POSMAP=null;
const HERE_PO=["arrived","received"];
function here(p){ const r=p.order_ref&&POSMAP&&POSMAP[p.order_ref]; if(!r) return true;
  if(r.kind==="rfq") return r.status!=="open"; return HERE_PO.includes(r.status); }
function orderWord(p){ const r=p.order_ref&&POSMAP&&POSMAP[p.order_ref]; if(!r) return p.order_ref?`On ${p.order_ref}`:"";
  return r.kind==="rfq"?(r.status==="open"?`Quote requested (${r.no})`:`${r.no} - ${r.status}`):`${r.no} - ${r.status}`; }
/* bend filters (Nov 28 retest): Still to bend = every unfinished bend part; Ready to bend = here + not bent;
   Awaiting arrival = not here + not bent; Bent = done */
const unbent=p=>p.bends>0&&!p.not_ordered&&!isBent(p);
const toBend=p=>unbent(p)&&here(p);            // ready to bend now
const awaiting=p=>unbent(p)&&!here(p);
function partStatus(p){
  if(p.not_ordered) return `<span class="jsb no">Not ordered</span>`;
  if(!(p.bends>0)) return `<span class="jsb none">Flat - no bending</span>`;
  if(!here(p)&&!stepQty(p,"bent")) return `<span class="jsb wait">Awaiting arrival</span>`;
  const q=p.qty||1, n=stepQty(p,"bent"), i=stepInfo(p,"bent");
  if(n>=q) return `<span class="jsb ok">Bent${q>1?` ${q}/${q}`:""}</span>${i.by&&!/before/i.test(i.by)?` <span>${esc(i.by)} ${esc(fmtD(i.at))}</span>`:""}`;
  if(n>0) return `<span class="jsb part">Bent ${n} of ${q}</span>`;
  return `<span class="jsb flat">Still flat</span>`; }
function partRow(p){
  const desc=(p.name&&p.name!==p.part_no?p.name:"")||(realAsm(p.assembly)?p.assembly:"");
  const canBend=p.bends>0&&!p.not_ordered;
  const primary=canBend&&here(p)?`<button class="btn sm${isBent(p)?"":" primary"}" type="button" data-bend="${p.id}">${isBent(p)?"Change / undo":"Mark bent"}</button>`:"";
  const kv=[[p.bends>0?"Bends":"",p.bends>0?String(p.bends):""],["Flat size",p.flat_w?`${n3(p.flat_w)} × ${n3(p.flat_h)}`:""],["Order",p.not_ordered?"Not ordered yet":orderWord(p)],
    ["Group",grouped!=="asm"&&realAsm(p.assembly)&&p.assembly!==desc?p.assembly:""],["Notes",p.notes||""]].filter(x=>x[0]&&x[1]);
  return `<div class="pt p2 jgrad" data-id="${p.id}">
    <div class="ptop">${p.dxf_path?`<div class="fth" data-flt="${p.id}" role="button" tabindex="0" aria-label="Enlarge the flat pattern of ${esc(p.part_no)}">${FLT[p.part_no]?FLT[p.part_no].thumb:"<span>…</span>"}</div>`:`<div class="fth" aria-hidden="true"><span>no DXF</span></div>`}<div class="pid">
      <div class="pn">${esc(p.part_no)}${p.rev?`<span class="rv">R${p.rev}</span>`:""}${(p.revs||[]).some(v=>v.status==="pending")?` <span class="jsb part" style="vertical-align:2px">New rev waiting</span>`:""}</div>
      ${desc?`<div class="pd">${esc(desc)}</div>`:""}
      <div class="pm"><span>${esc(matText(p))}</span><span>· Qty ${p.qty||1}</span>${partStatus(p)}</div></div>
      <div class="pact">${primary}</div></div>
    <div class="bt">${p.pdf_path?`<button class="btn sm" type="button" data-jv="${p.id}">${p.bends>0?"Bend drawing":"Drawing"}</button>`:""}<button class="btn sm ghost" type="button" data-more="${p.id}" aria-expanded="false">More ▾</button></div>
    <div class="pmore">${kv.length?`<div class="kv">${kv.map(([k,v])=>`<span>${k}</span><b>${esc(v)}</b>`).join("")}</div>`:""}
      ${(p.revs||[]).length?`<details class="jprevs"><summary>Revisions (${p.revs.length})</summary>${p.revs.map(v=>`<div>R${v.rev} · ${esc(String(v.at).slice(0,10))} · ${esc(v.what)}${v.source?` (${esc(v.source)})`:""}${v.status==="pending"?" · <b>waiting for Kyle</b>":""}</div>`).join("")}</details>`:""}
      ${stepHist(p)}
      <div class="bt">${canBend&&!here(p)?`<button class="btn sm" type="button" data-bend="${p.id}">Mark bent anyway</button>`:""}${p.pdf_path?`<button class="btn sm" type="button" data-jo="${esc(p.pdf_path)}" data-jn="${esc(p.part_no)}.pdf">PDF</button>`:""}${p.dxf_path?`<button class="btn sm" type="button" data-jo="${esc(p.dxf_path)}" data-jn="${esc(p.part_no)}.dxf" data-dl="1">DXF</button>`:""}${p.model_path?`<button class="btn sm" type="button" data-j3="${p.id}">3D</button>`:""}<button class="btn sm jpot" type="button" data-ot="${esc(p.part_no)}" hidden>Show on truck</button></div></div>
  </div>`;
}
/* Shop step confirm (Kyle Nov 28): Mark bent / Mark cut / Bevel & deburr. Nothing saves until Confirm (no misclicks).
   Multiples: pick how many (0..qty); 0 = set back. Who did it defaults to the logged-in person (Kyle can log it for Cooper),
   date defaults to today. Every confirm also writes a history row to gvc_part_tasks: "Cut by Cooper Nov 27". */
const STEP={bent:{verb:"bent",title:"Confirm bent",col:"bent",done:"BENT",not:"STILL FLAT",undo:"STILL FLAT"},
  cut:{verb:"cut",title:"Confirm cut",col:"cut",done:"CUT",not:"NOT CUT",undo:"NOT CUT"},
  bevel_deburr:{verb:"beveled & deburred",title:"Confirm bevel & deburr",col:null,done:"BEVELED",not:"NOT BEVELED",undo:"NOT BEVELED"}};
const TASKNAME={bent:"Bent",cut:"Cut",bevel_deburr:"Bevel & deburr"};
const fmtD=d=>{ try{ return new Date(d).toLocaleDateString("en-CA",{month:"short",day:"numeric"}); }catch(e){ return ""; } };
const lastTask=(p,k)=>(p.tasks||[]).find(t=>t.task===k)||null;
function stepQty(p,k){ const S=STEP[k]; if(S.col) return p[S.col+"_qty"]||0; const t=lastTask(p,k); return t&&!t.undone?(t.qty||0):0; }
function stepInfo(p,k){ const S=STEP[k]; if(S.col) return {by:p[S.col+"_by"],at:p[S.col+"_at"]}; const t=lastTask(p,k); return t&&!t.undone?{by:t.done_by,at:t.done_at}:{}; }
const stepDone=(p,k)=>{ const n=stepQty(p,k); return n>0&&n>=(p.qty||1); };
function stepLabel(p,k){ const S=STEP[k], q=p.qty||1, n=stepQty(p,k), i=stepInfo(p,k);
  const who=i.by?` <span style="color:var(--muted)">(${esc(i.by)}${i.at&&!/before/i.test(i.by)?" "+esc(fmtD(i.at)):""})</span>`:"";
  if(n>=q) return `<b class="jpok">${S.done}${q>1?` ${q} of ${q}`:""}</b>${who}`;
  if(n>0) return `<b class="jpno">${S.done} ${n} of ${q}</b>${who}`;
  return `<b class="jpno">${S.not}</b>`; }
function stepHist(p){ const L=(p.tasks||[]).slice(0,6); if(!L.length) return "";
  return `<div class="mt" style="color:var(--muted)">History: ${L.map(t=>`${t.undone?"Set back ("+esc(TASKNAME[t.task]||t.task)+")":esc(TASKNAME[t.task]||t.task)+(t.qty&&(p.qty||1)>1?" "+t.qty:"")} by ${esc(t.done_by||"?")} ${esc(fmtD(t.done_at))}`).join(" · ")}</div>`; }
function bcfCss(){
  if(!document.getElementById("bcfCss")){ const st=document.createElement("style"); st.id="bcfCss"; st.textContent=`
.bcf{position:fixed;inset:0;background:rgba(5,6,8,.6);display:flex;align-items:flex-end;justify-content:center;z-index:9999}
.bcfb{width:min(520px,100%);max-height:96vh;overflow:auto;background:#17191d;border:1px solid #2a2e35;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));color:#e9ebee;font-size:14px}
.bcfb .t{font-size:17px;font-weight:700} .bcfb .s{color:#9aa0a8;margin-top:2px}
.bcfb img{max-width:100%;max-height:20vh;display:block;margin:10px auto;background:#fff;border-radius:8px}
.bcfn{display:flex;align-items:center;justify-content:center;gap:14px;margin:12px 0 4px}
.bcfn button{width:56px;height:56px;border-radius:14px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#e9ebee;font:700 26px inherit;cursor:pointer}
.bcfn output{font:700 30px inherit;min-width:110px;text-align:center}
.bcfw{display:flex;gap:8px;margin-top:10px} .bcfw label{flex:1;display:flex;flex-direction:column;gap:3px;color:#9aa0a8;font-size:12px}
.bcfw select,.bcfw input{min-height:42px;border-radius:10px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;padding:0 8px;font:15px inherit}
.bcfa{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.bcfa button{min-height:50px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#e9ebee;font:600 15px inherit;cursor:pointer}
.bcfa .go{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05}
.bcfa .go.flat{background:#b42318;border-color:#b42318;color:#fff}
body.light .bcfb{background:#fff;color:#14161a;border-color:#d6d9de} body.light .bcfn button,body.light .bcfa button,body.light .bcfw select,body.light .bcfw input{background:#f2f3f5;color:#14161a;border-color:#cfd3d8} .bcfb.wide{width:min(760px,100%)} .stk{border:1px solid #2a2e35;border-radius:12px;padding:10px;margin-top:10px} .stk .r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px} .stk input.off{flex:1;min-width:160px;min-height:40px;border-radius:10px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;padding:0 8px;font:15px inherit} .stk .res{margin-top:6px;font-weight:700} .stk .res.ok{color:#3ad06b} .stk .res.bad{color:#ffb14a} .bcfj{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} .bcfj button{min-height:36px;border-radius:18px;border:1px solid #3a3e45;background:transparent;color:inherit;padding:0 12px} .bcfj button.on{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05} body.light .stk input.off{background:#f2f3f5;color:#14161a} body.light .bcfa .go{background:#b84d00;border-color:#b84d00;color:#fff} .stk .stktalk{min-height:44px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;padding:0 12px;font:600 14px inherit;cursor:pointer} .stk .stkgo{min-height:48px;border-radius:12px;border:1px solid #ff8a2a;background:#ff8a2a;color:#1b0f05;padding:0 16px;font:700 15px inherit;cursor:pointer} .stk input.kp{min-height:36px;border-radius:8px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;padding:0 6px;font:14px inherit} body.light .stk input.kp{background:#f2f3f5;color:#14161a} body.light .stk .stkgo{background:#b84d00;border-color:#b84d00;color:#fff}`; document.head.appendChild(st); }
}
function stepConfirm(p,k,after){
  bcfCss();
  const S=STEP[k], q=p.qty||1, cur=stepQty(p,k), full=cur>=q&&cur>0;
  let n=full?0:q;
  const me=(window.ME&&ME.name)||"";
  const crew=[...new Set([me].concat(typeof CREW!=="undefined"?CREW:["Kyle","Colton","Mike","Aaron","Cooper","Rex"]).filter(Boolean))];
  const today=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const th=p.thumb_path&&urls[p.thumb_path];
  const box=document.createElement("div"); box.className="bcf";
  box.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="${full?"Change "+TASKNAME[k].toLowerCase():S.title}">
    <div class="t">${full?"Change":S.title} · ${esc(p.part_no)}</div>
    <div class="s">${k==="bent"?`${p.bends} bend${p.bends>1?"s":""} · `:p.cut_len?`${frac16(p.cut_len)} · ${esc(p.profile||"")} · `:""}qty ${q} · now: ${full?S.done.toLowerCase():cur?`${cur} of ${q} ${S.verb}`:S.not.toLowerCase()}</div>
    ${th?`<img src="${th}" alt="">`:""}
    ${q>1?`<div class="s" style="text-align:center;margin-top:8px">How many are ${S.verb}?</div><div class="bcfn"><button type="button" data-m>−</button><output>${n} of ${q}</output><button type="button" data-p>+</button></div>`:""}
    <div class="bcfw"><label>Done by<select data-who>${crew.map(c=>`<option${c===me?" selected":""}>${esc(c)}</option>`).join("")}</select></label><label>Date<input type="date" data-day value="${today}" max="${today}"></label></div>
    <div class="bcfa"><button type="button" class="go" data-ok></button>${q>1?`<button type="button" data-all>All ${q} ${S.verb}</button>`:""}<button type="button" data-x>Cancel</button></div></div>`;
  document.body.appendChild(box);
  const ok=box.querySelector("[data-ok]"), out=box.querySelector("output");
  const paint=()=>{ if(out) out.textContent=`${n} of ${q}`; ok.classList.toggle("flat",n===0);
    ok.textContent=n===0?(cur?`Confirm: set back to ${S.undo}`:`Nothing ${S.verb} - pick how many`):q>1?`Confirm ${n} of ${q} ${S.verb}`:`Confirm - it's ${S.verb}`; ok.disabled=n===0&&!cur; };
  paint();
  const close=()=>{ box.remove(); document.removeEventListener("keydown",key); };
  const key=e=>{ if(e.key==="Escape") close(); };
  document.addEventListener("keydown",key);
  box.onclick=e=>{ if(e.target===box) close(); };
  box.querySelector("[data-x]").onclick=close;
  const m=box.querySelector("[data-m]"), pl=box.querySelector("[data-p]"), all=box.querySelector("[data-all]");
  if(m) m.onclick=()=>{ n=Math.max(0,n-1); paint(); }; if(pl) pl.onclick=()=>{ n=Math.min(q,n+1); paint(); }; if(all) all.onclick=()=>{ n=q; paint(); };
  ok.onclick=async()=>{
    if(window.ME&&ME.preview){ if(typeof todoToast==="function") todoToast("Preview - nothing is saved.",null); close(); return; }
    const who=box.querySelector("[data-who]").value||me, day=box.querySelector("[data-day]").value;
    const at=day===today?new Date().toISOString():new Date(day+"T12:00:00").toISOString();
    ok.disabled=true; ok.textContent="Saving…";
    if(S.col){ const patch=n>0?{[S.col+"_qty"]:n,[S.col+"_at"]:at,[S.col+"_by"]:who}:{[S.col+"_qty"]:null,[S.col+"_at"]:null,[S.col+"_by"]:null};
      const r=await sb.from("gvc_job_parts").update(patch).eq("id",p.id);
      if(r.error){ ok.disabled=false; paint(); alert("Couldn't save: "+r.error.message); return; } Object.assign(p,patch); }
    const log={part_id:p.id,job_no:p.job_no,part_no:p.part_no,task:k,qty:n,done_by:who,done_at:at,undone:n===0,logged_by:me||null,note:n===0?"set back":null};
    const t=await sb.from("gvc_part_tasks").insert(log).select().single();
    if(t.error&&!S.col){ ok.disabled=false; paint(); alert("Couldn't save: "+t.error.message); return; }
    if(t.data) p.tasks=[t.data].concat(p.tasks||[]);
    close(); after&&after(); };
}
/* Print cut list for several jobs at once (Kyle Nov 28: we often cut structural for 2-4 trucks together).
   Pick the jobs, same cuts are merged into one line (total qty, each job's part no + qty), already-cut ones show who/when. */
async function pickPrintSaw(jobNo){
  bcfCss();
  const jr=await sb.from("gvc_job_parts").select("job_no").eq("process","saw");
  const jobsList=[...new Set((jr.data||[]).map(x=>x.job_no))].sort(natural);
  const pick=new Set([jobNo]);
  const box=document.createElement("div"); box.className="bcf";
  box.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Print cut list"><div class="t">Print saw cut list</div>
    <div class="s">Pick the jobs you're cutting for. Same cuts are put together on one line.</div>
    <div class="bcfj">${jobsList.map(j=>`<button type="button" data-j="${esc(j)}">${esc(j)}</button>`).join("")}</div>
    <label class="s" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" data-left> Only what's still to cut</label>
    <div class="bcfa"><button type="button" class="go" data-ok>🖨 Print</button><button type="button" data-x>Cancel</button></div></div>`;
  document.body.appendChild(box);
  const paint=()=>{ box.querySelectorAll("[data-j]").forEach(b=>b.classList.toggle("on",pick.has(b.dataset.j))); const ok=box.querySelector("[data-ok]"); ok.disabled=!pick.size; ok.textContent=pick.size?`🖨 Print - ${[...pick].sort(natural).join(" + ")}`:"Pick a job"; };
  box.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{ pick.has(b.dataset.j)?pick.delete(b.dataset.j):pick.add(b.dataset.j); paint(); });
  box.querySelector("[data-x]").onclick=()=>box.remove();
  box.querySelector("[data-ok]").onclick=async()=>{ const jobs=[...pick].sort(natural), onlyLeft=box.querySelector("[data-left]").checked;
    const rows=[]; for(const j of jobs){ const r=await load(j); rows.push(...r.filter(p=>p.process==="saw")); }
    box.remove(); printSaw(jobs,rows,onlyLeft); };
  paint();
}
/* Printable saw cut & prep list (Kyle Nov 28): paper copy for the saw; boxes to tick; what's already cut shows who/when.
   Opens the phone/PC print screen - pick the shop's Wi-Fi printer there. */
function printSaw(jobs,rows,onlyLeft){
  const jl=jobs.join(" + ");
  // merge identical cuts across jobs: profile + length + ends + holes
  const M={}; rows.forEach(p=>{ const k=[p.profile||p.name,(+p.cut_len||0).toFixed(3),p.end_cuts||"square",p.holes||""].join("|"); (M[k]=M[k]||{k,profile:p.profile||p.name||"?",alu:/^alum/i.test(p.material||""),len:+p.cut_len||0,ends:p.end_cuts||"square",holes:p.holes||"",ps:[]}).ps.push(p); });
  let L=Object.values(M).map(m=>({...m,qty:m.ps.reduce((a,p)=>a+(p.qty||1),0),cut:m.ps.reduce((a,p)=>a+Math.min(p.qty||1,stepQty(p,"cut")),0),bev:m.ps.every(p=>stepDone(p,"bevel_deburr"))}));
  if(onlyLeft) L=L.filter(m=>m.cut<m.qty);
  const by={}; L.forEach(m=>{ const k=m.profile+(m.alu?" · aluminum":""); (by[k]=by[k]||[]).push(m); });
  const box=on=>`<span class="bx">${on?"✓":""}</span>`;
  const left=L.reduce((a,m)=>a+(m.qty-m.cut),0), pcs=L.reduce((a,m)=>a+m.qty,0);
  const who=p=>{ const c=stepInfo(p,"cut"); return c.by?` ${esc(c.by)} ${esc(fmtD(c.at))}`:""; };
  const stat=m=>[m.cut>=m.qty?`<b>ALREADY CUT</b>`:m.cut?`<b>${m.cut} of ${m.qty} cut - cut ${m.qty-m.cut} more</b>`:"",
      ...m.ps.filter(p=>stepQty(p,"cut")>0).map(p=>`${esc(p.part_no)}: cut${who(p)}`),
      m.bev?"beveled":"", ...m.ps.filter(p=>stepQty(p,"cut")<=0&&(p.not_ordered||p.order_ref)).map(p=>p.not_ordered?`${esc(p.part_no)}: NOT ORDERED`:`stock: ${esc(p.order_ref)}`).filter((x,i,a)=>a.indexOf(x)===i),
      m.ps.some(p=>/SHORT:/.test(p.notes||""))?"<b>SHORT STOCK</b>":"",m.ps.some(p=>/check before cutting/.test(p.notes||""))?"<b>CHECK WALL</b>":""].filter(Boolean).join("<br>");
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Saw cut list - ${esc(jl)}</title><style>
    body{font:12px Arial,sans-serif;margin:14px;color:#000} h1{font-size:18px;margin:0} .meta{color:#333;font-size:11px}
    .top{display:flex;justify-content:space-between;gap:10px;border-bottom:2px solid #000;padding-bottom:6px}
    h2{font-size:13px;background:#e6e6e6;padding:4px 6px;margin:12px 0 0;break-after:avoid}
    table{width:100%;border-collapse:collapse} th,td{border:1px solid #999;padding:4px 5px;text-align:left;vertical-align:top} th{font-size:10px;background:#f4f4f4}
    td.len{font-size:15px;font-weight:bold;white-space:nowrap} td.q{font-size:14px;font-weight:bold;text-align:center} tr{break-inside:avoid}
    tr.done td{color:#777;background:#f3f3f3} tr.done td.len,tr.done td.q{text-decoration:line-through}
    .bx{display:inline-block;width:16px;height:16px;border:1.5px solid #000;text-align:center;line-height:16px;font-weight:bold}
    .sign{display:flex;gap:30px;margin-top:16px}.sign span{flex:1;border-top:1px solid #000;padding-top:4px}
    .ev{display:flex;gap:10px;align-items:center;margin:6px 0;break-inside:avoid}.ev svg{border:1px solid #bbb;border-radius:6px}
    @media print{ body{margin:8mm} }</style></head><body>
    <div class="top"><div><h1>Saw cut &amp; prep - ${esc(jl)}</h1><div class="meta">${L.length} cuts · ${pcs} pcs · ${left?`<b>${left} pcs still to cut</b>`:"all cut"}${onlyLeft?" · only what's left to cut":""}</div></div>
    <div class="meta">Printed ${new Date().toLocaleString("en-CA",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}<br>Grey + crossed out = already cut in the app. Don't cut again.<br>Tick as you go, then Mark cut in the app (part no. → drawing).</div></div>
    ${Object.keys(by).sort(natural).map(k=>{ const G=by[k].sort((a,b)=>b.len-a.len); const ft=G.reduce((a,m)=>a+m.len*(m.qty-m.cut),0)/12;
      const pi=window.gvcProfile?gvcProfile.info(G[0].profile):null;
      return `<h2>${esc(k)} · ${G.reduce((a,m)=>a+m.qty-m.cut,0)} pcs to cut · ${ft.toFixed(1)} ft</h2>${pi?`<div class="ev">${gvcProfile.svg(G[0].profile,90)}<div><b>${esc(pi.label)}</b><br>${esc(pi.dims.join(" · "))}${pi.grade?" · "+esc(pi.grade):""}<br><span class="meta">Check the end of the stick matches before cutting.</span></div></div>`:""}<table><tr><th>Cut</th><th>Bev/<br>deburr</th><th>Length</th><th>Qty</th><th>Parts (job: qty)</th><th>Ends</th><th>Drill</th><th>Status</th></tr>
      ${G.map(m=>`<tr class="${m.cut>=m.qty?"done":""}"><td>${box(m.cut>=m.qty)}</td><td>${box(m.bev)}</td><td class="len">${frac16(m.len)}</td><td class="q">${m.qty}</td><td>${m.ps.map(p=>`<b>${esc(p.part_no)}</b> ×${p.qty||1}`).join("<br>")}<br><span class="meta">${esc(m.ps[0].assembly||"")}</span></td><td>${esc(m.ends)}</td><td>${esc(m.holes)}</td><td>${stat(m)}</td></tr>`).join("")}</table>`; }).join("")}
    <div class="sign"><span>Cut by</span><span>Date</span><span>Notes</span></div>
    <script>window.onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`;
  const w=window.open("","_blank");
  if(w){ w.document.open(); w.document.write(html); w.document.close(); return; }
  const f=document.createElement("iframe"); f.style.cssText="position:fixed;width:0;height:0;border:0"; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(html.replace(/<script>[\s\S]*?<\/script>/,"")); f.contentDocument.close(); setTimeout(()=>{ try{ f.contentWindow.print(); }catch(e){ alert("Printing isn't available here - open the app on the PC to print."); } setTimeout(()=>f.remove(),60000); },600);
}
/* Stock check & order (Kyle Nov 28): count what structural is in the shop (full sticks + usable offcuts, per profile),
   then it plans the uncut pieces of the picked jobs onto offcuts first, then full sticks, and says how many new sticks to order.
   Counts are shop-wide (gvc_structural_stock) - last count is kept with who/when. Stick lengths from Russel acks:
   HSS/HSR 24 ft, pipe 21 ft, flat/round/angle/channel/aluminum 20 ft. Kerf 1/8". */
const stickFt=prof=>/HSS|HSR/i.test(prof)&&!/RD CRN|6061/i.test(prof)?24:/SCH\s*\d+/i.test(prof)?21:20;
function planCuts(pieces,sticks,offcuts,stickIn){
  const K=0.125; const P=pieces.slice().sort((a,b)=>b-a);
  const bins=offcuts.map(x=>({left:x,src:"off"})).concat(Array.from({length:sticks},()=>({left:stickIn,src:"stick"})));
  let newSticks=0, tooLong=0, usedSt=0, usedOff=0; const used=new Set();
  for(const L of P){ if(L>stickIn){ tooLong++; continue; }
    let best=-1; bins.forEach((b,i)=>{ if(b.left>=L&&(best<0||b.left<bins[best].left)) best=i; });
    if(best<0){ bins.push({left:stickIn,src:"new"}); best=bins.length-1; newSticks++; }
    bins[best].left-=L+K; used.add(best); }
  used.forEach(i=>{ if(bins[i].src==="stick") usedSt++; else if(bins[i].src==="off") usedOff++; });
  return {newSticks,tooLong,usedSt,usedOff};
}
async function stockCheck(jobNo){
  /* Nov 30: end view per material (so anyone can check it's the right stuff), Talk per material, crops/keep length,
     plan from gvcNest (same math as the saw screen), and Start/Continue cutting -> sawplan.js (Kyle only for now). */
  bcfCss();
  const me=(window.ME&&ME.name)||"";
  const canCut=!!(window.gvcSawStart&&window.ME&&ME.role==="admin"&&!ME.preview);
  const jr=await sb.from("gvc_job_parts").select("id,job_no,part_no,profile,material,qty,cut_qty,cut_len,not_ordered,end_cuts,thumb_path,pdf_path").eq("process","saw");
  const all=(jr.data||[]).filter(p=>p.profile&&+p.cut_len>0);
  const jobsList=[...new Set(all.map(p=>p.job_no))].sort(natural);
  const pick=new Set([jobNo]);
  const st=await sb.from("gvc_structural_stock").select("*"); const S={}; (st.data||[]).forEach(x=>{ S[x.profile]=x; });
  let RUS=new Set(); try{ const rm=await sb.from("gvc_russel_materials").select("profile"); RUS=new Set((rm.data||[]).map(x=>x.profile)); }catch(e){}
  let ACT={}; const loadAct=async()=>{ ACT={}; if(window.gvcSawActive) (await gvcSawActive()).forEach(x=>{ ACT[x.profile]=x; }); }; await loadAct();
  const box=document.createElement("div"); box.className="bcf";
  box.innerHTML=`<div class="bcfb wide" role="alertdialog" aria-label="Stock check"><div class="t">Stock check &amp; order</div>
    <div class="s">Count what's in the shop for each material - tap 🎤 Talk and say it ("3 full sticks at 24 feet and a 61 inch crop"), or type it. Crops: usable lengths in inches, comma between. It plans the cuts and says what to order.</div>
    <div class="s" style="margin-top:8px">Jobs to cut for:</div><div class="bcfj">${jobsList.map(j=>`<button type="button" data-j="${esc(j)}">${esc(j)}</button>`).join("")}</div>
    <div id="stkL"></div><div class="stk" id="stkSum"></div>
    <div class="bcfa"><button type="button" class="go" data-save>Save counts</button><button type="button" data-copy>Copy order list</button><button type="button" data-x>Close</button></div></div>`;
  document.body.appendChild(box);
  const N=window.gvcNest;
  const parseIn=t=>String(t||"").split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean).map(x=>N?N.parseIn(x):NaN).filter(x=>x>0);
  const cnt={};   // profile -> {sticks, ft, off:"text", keep}
  const parts=pf=>all.filter(p=>pick.has(p.job_no)&&p.profile===pf&&!p.not_ordered);
  const need=()=>{ const by={}; all.filter(p=>pick.has(p.job_no)&&!p.not_ordered).forEach(p=>{ const left=Math.max(0,(p.qty||1)-(p.cut_qty||0)); if(!left) return; (by[p.profile]=by[p.profile]||[]); for(let i=0;i<left;i++) by[p.profile].push({id:p.id+":"+i,part_no:p.part_no,len:+p.cut_len,ends:p.end_cuts||""}); }); return by; };
  let order=[];
  const draw=()=>{
    box.querySelectorAll("[data-j]").forEach(b=>b.classList.toggle("on",pick.has(b.dataset.j)));
    const by=need(); const profs=Object.keys(by).sort(natural); order=[];
    box.querySelector("#stkL").innerHTML=profs.length?profs.map(pf=>{ const c=cnt[pf]||(cnt[pf]={sticks:S[pf]?S[pf].sticks:0,ft:S[pf]?+S[pf].stick_ft:stickFt(pf),off:S[pf]?(S[pf].offcuts||[]).map(x=>N?N.inch(x).replace(/"$/,""):x).join(", "):"",keep:S[pf]&&S[pf].keep_in!=null?+S[pf].keep_in:12});
      const pcs=by[pf], tot=pcs.reduce((a,x)=>a+x.len,0), crops=parseIn(c.off);
      const r=N?N.plan(pcs,{crops:crops.map((x,i)=>({key:"c"+i,len:x})),sticks:c.sticks,stickLen:c.ft*12},{keep:c.keep}):null;
      const usedSt=r?r.bins.filter(b=>b.kind==="stick").length:0, usedOff=r?r.bins.filter(b=>b.kind==="crop").length:0, newSt=r?r.order:0, tooLong=r?r.tooLong.length:0;
      if(newSt) order.push({pf,n:newSt,ft:c.ft});
      const last=S[pf]?`last count ${esc(S[pf].counted_by||"?")} ${esc(fmtD(S[pf].counted_at))}`:"not counted yet";
      const act=ACT[pf], as=act&&window.gvcSawSummary?gvcSawSummary(act.plan):null;
      const noDraw=parts(pf).filter(p=>!p.thumb_path).length;
      return `<div class="stk" data-pf="${esc(pf)}">${window.gvcProfile?gvcProfile.card(pf,96):`<b>${esc(pf)}</b>`}<div style="font-weight:700;margin-top:2px">${esc(pf)}${RUS.size&&!RUS.has(pf)?` <span class="s" style="font-weight:400">· not on Russel's list yet</span>`:""}</div>
        <div class="s">Need ${pcs.length} pcs · ${(tot/12).toFixed(1)} ft · longest ${frac16(Math.max(...pcs.map(x=>x.len)))} · ${last}${noDraw?` · <b style="color:#ff8a7a">${noDraw} part${noDraw>1?"s":""} without a drawing</b>`:""}</div>
        <div class="r"><button type="button" class="stktalk" data-talk>🎤 Talk</button><span>Full sticks</span><div class="bcfn" style="margin:0"><button type="button" data-sm>−</button><output style="min-width:50px;font-size:24px">${c.sticks}</output><button type="button" data-sp>+</button></div>
        <label class="s">Stick <select data-ft>${[20,21,24,40].map(f=>`<option${f===c.ft?" selected":""}>${f}</option>`).join("")}</select> ft</label></div>
        <div class="r"><input class="off" data-offcuts placeholder="Crops in inches, e.g. 36, 48 1/2" value="${esc(c.off)}"><label class="s">Keep crops over <input class="kp" data-keep inputmode="decimal" value="${c.keep}" style="width:52px"> "</label></div>
        <div class="res ${newSt||tooLong?"bad":"ok"}">${tooLong?`${tooLong} piece${tooLong>1?"s are":" is"} longer than a ${c.ft} ft stick · `:""}${newSt?`ORDER ${newSt} × ${c.ft} ft`:"Enough in the shop"} <span class="s" style="font-weight:400">(uses ${usedOff} of ${crops.length} crop${crops.length===1?"":"s"} + ${usedSt} of ${c.sticks} stick${c.sticks===1?"":"s"}${r?` · scrap ${frac16(r.scrap)}`:""})${String(c.off).trim()&&crops.length<String(c.off).split(/[,;\n]+/).filter(x=>x.trim()).length?` · <b style="color:#ff8a7a">couldn't read some crops - use inches like 36 or 48 1/2</b>`:""}</span></div>
        ${canCut?`<div class="r">${as?`<button type="button" class="stkgo" data-cont>✂ Continue cutting (${as.cutsDone} of ${as.cutsDone+as.cutsLeft} cut)</button><button type="button" class="stktalk" data-start>Start over</button>`:`<button type="button" class="stkgo" data-start>✂ Start cutting</button>`}</div>`:""}</div>`; }).join("")
      :`<div class="stk">Nothing left to cut for the picked jobs.</div>`;
    box.querySelector("#stkSum").innerHTML=order.length?`<b>To order (Russel)</b>${order.map(o=>`<div>${o.n} × ${o.ft} ft · ${esc(o.pf)}</div>`).join("")}<div class="s">Pieces already marked cut are left out. Stock already on order but not here yet isn't counted - add it as sticks if it's coming.</div>`:"<b>Nothing to order</b> - the shop stock covers it.";
    box.querySelectorAll(".stk[data-pf]").forEach(el=>{ const pf=el.dataset.pf, c=cnt[pf];
      el.querySelector("[data-sm]").onclick=()=>{ c.sticks=Math.max(0,c.sticks-1); draw(); };
      el.querySelector("[data-sp]").onclick=()=>{ c.sticks++; draw(); };
      el.querySelector("[data-ft]").onchange=e=>{ c.ft=+e.target.value; draw(); };
      const kp=el.querySelector("[data-keep]"); kp.onchange=()=>{ const v=N?N.parseIn(kp.value):+kp.value; if(v>0){ c.keep=v; } draw(); };
      const oi=el.querySelector("[data-offcuts]");   // kept as you type (a later redraw never wipes it); worked out on leave / Enter
      oi.oninput=e=>{ c.off=e.target.value; }; oi.onchange=oi.onblur=()=>{ if(oi.dataset.done===c.off) return; oi.dataset.done=c.off; draw(); };
      oi.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); c.off=oi.value; draw(); } };
      el.querySelector("[data-talk]").onclick=async()=>{ if(!window.gvcDictate||!N) return;
        const said=await gvcDictate(pf); if(said==null) return;
        const h=N.parseStockSpeech(said);
        const parts2=[h.sticks!=null?`${h.sticks} full stick${h.sticks===1?"":"s"}${h.stickFt?` at ${h.stickFt} ft`:""}`:"",h.crops.length?`crop${h.crops.length>1?"s":""} ${h.crops.map(x=>frac16(x)).join(", ")}`:""].filter(Boolean);
        const cf=document.createElement("div"); cf.className="bcf"; cf.style.zIndex=10070;
        cf.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Check what was heard"><div class="t">${esc(pf)}</div>
          <div class="s" style="margin-top:6px">You said: “${esc(said)}”</div>
          <div style="font-size:17px;font-weight:700;margin-top:10px">${parts2.length?"Heard: "+esc(parts2.join(" · ")):"Couldn't pick out any sticks or lengths - try again or type it."}</div>
          ${parts2.length?`<div class="s">This replaces the count for ${esc(pf)}${h.sticks==null?" (sticks stay "+c.sticks+")":""}${!h.crops.length?" (crops stay as they are)":""}.</div>`:""}
          <div class="bcfa">${parts2.length?`<button type="button" class="go" data-ok>Use this</button>`:""}<button type="button" data-again>🎤 Say it again</button><button type="button" data-x>Cancel</button></div></div>`;
        document.body.appendChild(cf);
        cf.querySelector("[data-x]").onclick=()=>cf.remove();
        cf.querySelector("[data-again]").onclick=()=>{ cf.remove(); el.querySelector("[data-talk]").click(); };
        const okb=cf.querySelector("[data-ok]"); if(okb) okb.onclick=()=>{ if(h.sticks!=null) c.sticks=h.sticks; if(h.stickFt&&[20,21,24,40].includes(h.stickFt)) c.ft=h.stickFt; if(h.crops.length) c.off=h.crops.map(x=>N.inch(x).replace(/"$/,"")).join(", "); cf.remove(); draw(); }; };
      const cont=el.querySelector("[data-cont]"); if(cont) cont.onclick=()=>window.gvcSawOpen(pf,async()=>{ await loadAct(); draw(); });
      const stb=el.querySelector("[data-start]"); if(stb) stb.onclick=async()=>{ await saveCounts(); window.gvcSawStart({profile:pf,parts:parts(pf),sticks:c.sticks,stickFt:c.ft,crops:parseIn(c.off),keep:c.keep,jobs:[...pick].sort(natural),
        onClose:async()=>{ const s2=await sb.from("gvc_structural_stock").select("*"); (s2.data||[]).forEach(x=>{ S[x.profile]=x; }); delete cnt[pf]; const j2=await sb.from("gvc_job_parts").select("id,cut_qty").eq("process","saw"); const m=new Map((j2.data||[]).map(x=>[x.id,x.cut_qty])); all.forEach(p=>{ if(m.has(p.id)) p.cut_qty=m.get(p.id); }); await loadAct(); draw(); }}); }; });
  };
  box.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{ pick.has(b.dataset.j)?pick.delete(b.dataset.j):pick.add(b.dataset.j); draw(); });
  const close=()=>box.remove();
  box.querySelector("[data-x]").onclick=close;
  box.querySelector("[data-copy]").onclick=async()=>{ const t=order.length?order.map(o=>`${o.n} x ${o.ft}' ${o.pf}`).join("\n"):"Nothing to order"; try{ await navigator.clipboard.writeText(t); box.querySelector("[data-copy]").textContent="Copied ✓"; }catch(e){ prompt("Copy this:",t); } };
  const saveCounts=async()=>{ if(window.ME&&ME.preview) return false;
    const rows=Object.entries(cnt).map(([pf,c])=>({profile:pf,sticks:c.sticks,stick_ft:c.ft,offcuts:parseIn(c.off),keep_in:c.keep,counted_by:me||null,counted_at:new Date().toISOString()}));
    if(!rows.length) return true; const r=await sb.from("gvc_structural_stock").upsert(rows,{onConflict:"profile"});
    if(r.error){ alert("Couldn't save: "+r.error.message); return false; } rows.forEach(x=>{ S[x.profile]=x; }); return true; };
  box.querySelector("[data-save]").onclick=async e=>{
    if(window.ME&&ME.preview){ if(typeof todoToast==="function") todoToast("Preview - nothing is saved.",null); return; }
    e.target.disabled=true; const ok=await saveCounts(); e.target.disabled=false;
    if(ok){ e.target.textContent="Saved ✓"; draw(); } };
  draw();
}
/* flat-pattern thumbnails from the laser DXF (flat.js draws them) - lazy, cached per part number */
const FLT={}, fltQ=new Map();
async function flatOf(p){ if(FLT[p.part_no]) return FLT[p.part_no]; if(!p.dxf_path||!window.gvcFlat) return null;
  if(fltQ.has(p.part_no)) return fltQ.get(p.part_no);
  const job=(async()=>{ try{ await sign([p.dxf_path]); const u=urls[p.dxf_path]; if(!u) return null; const t=await (await fetch(u)).text();
      const x=window.gvcFlat.fromDxf(t); if(x){ x.warn=window.gvcFlat.check(x,p.flat_w,p.flat_h); FLT[p.part_no]=x; } return x||null; }catch(e){ return null; } finally{ fltQ.delete(p.part_no); } })();
  fltQ.set(p.part_no,job); return job; }
let fltIO=null;
function wireFlats(D,rows){
  const els=[...D.querySelectorAll("[data-flt]")]; if(!els.length) return;
  const fill=async el=>{ const p=rows.find(x=>x.id===el.dataset.flt); if(!p) return; const x=await flatOf(p); if(el.isConnected) el.innerHTML=x?x.thumb:"<span>no flat</span>"; };
  if(fltIO) fltIO.disconnect();
  fltIO="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ fltIO.unobserve(e.target); fill(e.target); } }),{rootMargin:"300px"}):null;
  els.forEach(el=>{ const p=rows.find(x=>x.id===el.dataset.flt); if(p&&FLT[p.part_no]) return; if(fltIO) fltIO.observe(el); else fill(el); });
  const open=async el=>{ const p=rows.find(x=>x.id===el.dataset.flt); if(!p) return; const x=await flatOf(p); if(!x){ alert("Couldn't draw the flat pattern for "+p.part_no); return; }
    window.gvcFlat.view({title:p.part_no+(p.rev?" · R"+p.rev:""),mat:matText(p),sub:[(p.name&&p.name!==p.part_no?p.name:"")||(realAsm(p.assembly)?p.assembly:""),`Qty ${p.qty||1}`,p.bends>0?`${p.bends} bend${p.bends>1?"s":""} after cutting`:"no bending"].filter(Boolean).join(" · "),
      svg:x.svg,W:x.W,H:x.H,vw:x.vw,vh:x.vh,warn:x.warn||"",z:10050,
      actions:p.pdf_path?[{label:p.bends>0?"Bend drawing":"Drawing",cls:"re",why:"draw"}]:null,
      onClose:why=>{ if(why==="draw"){ const b=D.querySelector(`[data-jv="${CSS.escape(p.id)}"]`); if(b) b.click(); } } }); };
  els.forEach(el=>{ el.onclick=e=>{ e.stopPropagation(); open(el); }; el.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(el); } }; });
}
const realAsm=a=>!!a&&!/^\s*[\d.\/]+\s*"?\s*(?:\(|ga\b|alum|steel|ss\b|qt|stain)/i.test(a);   // flat parts come in with the material as their "assembly"
const asmName=a=>String(a).replace(/^\d{3,5}(?:_\d+)?[A-Z]{0,2}\s*-\s*/i,"").replace(/\s*\(\d+\)$/,"").replace(/\s*_\d+_*\s*Body\s*\d+$/i,"").replace(/\s+/g," ").trim().toUpperCase();
function groups(list,all){
  let key;
  if(grouped==="mat"){
    const by={}; list.forEach(p=>{ const k=matText(p)||"￿NONE"; (by[k]=by[k]||[]).push(p); });
    return Object.keys(by).sort((a,b)=>a==="￿NONE"?1:b==="￿NONE"?-1:matSort(a,b)).map(k=>({k,name:k==="￿NONE"?"NO MATERIAL GIVEN":k,parts:by[k].sort((x,y)=>natural(x.part_no,y.part_no))}));
  }
  if(grouped==="asm"){
    // assembly from the model; a part without one goes where its same-named parts are (CHAINBASKET.4 flat -> with CHAINBASKET.1's assembly)
    const vote={}; all.forEach(p=>{ if(!realAsm(p.assembly)) return; const k=grpKey(p), a=asmName(p.assembly); (vote[k]=vote[k]||{})[a]=(vote[k][a]||0)+1; });
    const best=k=>{ const v=vote[k]; if(!v) return null; return Object.keys(v).sort((x,y)=>v[y]-v[x]||natural(x,y))[0]; };
    key=p=>realAsm(p.assembly)?asmName(p.assembly):(best(grpKey(p))||"￿NONE");
  } else {
    const s1={}; all.forEach(p=>{ const k=grpKey(p); s1[k]=(s1[k]||0)+1; });
    // a part with no siblings by name falls back to its assembly from the model
    key=p=>{ const k=grpKey(p); return s1[k]<2&&realAsm(p.assembly)?asmName(p.assembly):k; };
  }
  const size={}; all.forEach(p=>{ const k=key(p); size[k]=(size[k]||0)+1; });
  const by={}; list.forEach(p=>{ let k=key(p); if(grouped!=="asm"&&size[k]<2) k="￿OTHER"; (by[k]=by[k]||[]).push(p); });
  return Object.keys(by).sort(natural).map(k=>({k,name:k==="￿OTHER"?"OTHER PARTS":k==="￿NONE"?"NOT IN AN ASSEMBLY":(GNAME[k]||k),parts:by[k].sort((x,y)=>natural(x.part_no,y.part_no))}));
}
const frac16=x=>{ x=+x; let w=Math.floor(x+1e-9), f=Math.round((x-w)*16); if(f===16){ w++; f=0; } if(!f) return w+'"'; let n=f,d=16; while(n%2===0){ n/=2; d/=2; } return (w?w+"-":"")+n+"/"+d+'"'; };
/* Saw cut & prep station: structural parts (process='saw') grouped by stock profile, longest first (Kyle Nov 28) */
function sawBody(list){
  const by={}; list.forEach(p=>{ const k=(p.profile||p.name||"?")+(/^alum/i.test(p.material||"")?" · aluminum":""); (by[k]=by[k]||[]).push(p); });
  return Object.keys(by).sort(natural).map(k=>{ const L=by[k].sort((a,b)=>(+b.cut_len||0)-(+a.cut_len||0)); const tot=L.reduce((a,p)=>a+(+p.cut_len||0)*(p.qty||1),0), pcs=L.reduce((a,p)=>a+(p.qty||0),0);
    const open=true;
    return `<div class="grp open"><div class="gh" style="cursor:default;grid-template-columns:auto 1fr auto">${window.gvcProfile&&gvcProfile.info(L[0].profile)?`<span class="jpev" title="${esc(gvcProfile.info(L[0].profile).label+" - "+gvcProfile.info(L[0].profile).dims.join(", "))}">${gvcProfile.svg(L[0].profile,72)}</span>`:"<span></span>"}<span><div class="gn">${esc(k)}</div><div class="gs">${(()=>{ /* same rule as the cards (review Nov 28): not ordered -> not ready; on an order not here yet -> waiting */
      const lq=p=>Math.max(0,(p.qty||1)-Math.min(p.qty||1,stepQty(p,"cut")));
      const lf=L.reduce((a,p)=>a+lq(p),0), ln=L.filter(p=>p.not_ordered).reduce((a,p)=>a+lq(p),0), lw=L.filter(p=>!p.not_ordered&&!here(p)).reduce((a,p)=>a+lq(p),0), lr=lf-ln-lw;
      return lf?[lr?`<b style="color:#ffb14a">${lr} pcs ready to cut</b>`:"",lw?`${lw} pcs waiting on material`:"",ln?`${ln} pcs not ordered`:""].filter(Boolean).join(" · ")+` · ${pcs} total · ${(tot/12).toFixed(1)} ft`:`all ${pcs} pcs cut`; })()}</div></span></div>
      <div class="gb">${L.map(sawRow).join("")}</div></div>`; }).join("");
}
/* saw card v2 (Nov 28 review): cut length big, qty left, part, ends/drill (needed at the saw), cut + prep status;
   Mark cut / Bevel & deburr / Drawing / More. Order ref, history and Show on truck are under More. */
function sawStatus(p){ const q=p.qty||1, c=stepQty(p,"cut"), b=stepQty(p,"bevel_deburr"), ci=stepInfo(p,"cut");
  if(p.not_ordered) return `<span class="jsb no">Not ordered</span>`;
  const cut=c>=q?`<span class="jsb ok">Cut</span>${ci.by?` <span>${esc(ci.by)} ${esc(fmtD(ci.at))}</span>`:""}`:c>0?`<span class="jsb part">Cut ${c} of ${q}</span>`:here(p)?`<span class="jsb flat">Ready to cut</span>`:`<span class="jsb wait">Waiting on material</span>`;
  const bev=b>=q?` <span class="jsb ok">Beveled</span>`:b>0?` <span class="jsb part">Beveled ${b} of ${q}</span>`:"";
  return cut+bev; }
function sawRow(p){ const q=p.qty||1, left=Math.max(0,q-Math.min(q,stepQty(p,"cut")));
  const warn=[/SHORT:/.test(p.notes||"")?"Only 1 of 3 in stock - order ~10 ft more":"",/check before cutting/.test(p.notes||"")?"Sch 40 came - check wall first":"",/CHECK/.test(p.notes||"")&&!/check before cutting/.test(p.notes||"")?"Check size":""].filter(Boolean);
  const kv=[["Order",p.not_ordered?"Not ordered yet":p.order_ref?`Stock on ${p.order_ref}`:""],["Assembly",realAsm(p.assembly)?p.assembly:""],["Notes",(p.notes||"").replace(/ ?\| ?CUT - done[^|]*/,"")]].filter(x=>x[1]);
  return `<div class="pt p2 sawpt2 jgrad" data-id="${p.id}">
    <div class="ptop"><div class="sawlen2">${frac16(p.cut_len)}<div style="font-weight:600;font-size:13px;color:var(--muted);margin-top:4px">× ${q}${left&&left<q?` · ${left} left`:""}</div></div>
      <div class="pid"><div class="pn" style="font-size:15px">${esc(p.part_no)}</div>
        <div class="pm" style="margin-top:2px"><span>${p.end_cuts&&p.end_cuts!=="square"?"Ends: "+esc(p.end_cuts):"Square ends"}</span>${p.holes?`<span>· Drill ${esc(p.holes)}</span>`:""}</div>
        <div class="pm">${sawStatus(p)}</div>
        ${warn.map(w=>`<div class="pm"><span class="jsb no">${esc(w)}</span></div>`).join("")}</div></div>
    <div class="bt">${p.not_ordered?"":stepDone(p,"cut")?(stepDone(p,"bevel_deburr")?"":`<button class="btn sm primary" type="button" data-step="bevel_deburr" data-sid="${p.id}">Bevel &amp; deburr</button>`):`<button class="btn sm primary" type="button" data-step="cut" data-sid="${p.id}">Mark cut</button>`}${p.pdf_path?`<button class="btn sm" type="button" data-jv="${p.id}">Drawing</button>`:""}<button class="btn sm ghost" type="button" data-more="${p.id}" aria-expanded="false">More ▾</button></div>
    <div class="pmore">${kv.length?`<div class="kv">${kv.map(([k,v])=>`<span>${k}</span><b>${esc(v)}</b>`).join("")}</div>`:""}${stepHist(p)}
      <div class="bt">${p.not_ordered?"":`${stepDone(p,"cut")?`<button class="btn sm" type="button" data-step="cut" data-sid="${p.id}">Change / undo cut</button>`:""}${stepDone(p,"bevel_deburr")?`<button class="btn sm" type="button" data-step="bevel_deburr" data-sid="${p.id}">Change / undo bevel</button>`:!stepDone(p,"cut")?`<button class="btn sm" type="button" data-step="bevel_deburr" data-sid="${p.id}">Bevel &amp; deburr</button>`:""}`}<button class="btn sm jpot" type="button" data-ot="${esc(p.part_no)}" hidden>Show on truck</button></div></div>
  </div>`;
}
function draw(jobNo,jobName,allRows){
  const nSaw=allRows.filter(p=>p.process==="saw").length; if(!nSaw) station="laser";
  const rows=allRows.filter(p=>(p.process||"laser")===station);
  const D=$("#dlg"); const words=q.toLowerCase().split(/\s+/).filter(Boolean);
  const kinds=[...new Set(rows.map(p=>matKind(p.material)).filter(Boolean))];
  if(mk&&!kinds.includes(mk)){ mk=""; th=""; }
  const pass=(p,f)=>{ f=f||{flt,mk,th,ordf};
    if(f.ordf==="yes"&&p.not_ordered) return false; if(f.ordf==="no"&&!p.not_ordered) return false;
    if(f.flt==="bent"&&!(p.bends>0)) return false; if(f.flt==="flat"&&p.bends>0) return false;
    if(f.flt==="tobend"&&!unbent(p)) return false; if(f.flt==="ready"&&!toBend(p)) return false; if(f.flt==="wait"&&!awaiting(p)) return false; if(f.flt==="done"&&!(p.bends>0&&isBent(p))) return false;
    if(f.mk&&matKind(p.material)!==f.mk) return false; if(f.th&&thick(+p.thickness,p.material)!==f.th) return false;
    return true; };
  const list=rows.filter(p=>{ if(!pass(p)) return false;
    const hay=[p.part_no,p.name,p.assembly,grpKey(p),matText(p),p.material,p.notes].join(" ").toLowerCase();
    return words.every(w=>hay.includes(w)); });
  const bent=rows.filter(p=>p.bends>0).length;
  const nF=(mk?1:0)+(th?1:0)+(flt!=="all"?1:0)+(ordf?1:0); const nNo=rows.filter(p=>p.not_ordered).length;
  const nTb=rows.filter(toBend).length, nWait=rows.filter(awaiting).length;
  const narrowed=!!(words.length||nF);   // searching or filtering opens every group that still has a match
  let body="";
  if(!list.length) body=`<div class="empty" style="text-align:left">${rows.length?"Nothing matches.":"No parts loaded for this job yet. Use More → Import ZIP with a package from the bend-drawing generator."}</div>`;
  else if(station==="saw") body=sawBody(list);
  else body=groups(list,rows).map(g=>{ const open=narrowed||openG.has(g.k); const pcs=g.parts.reduce((a,p)=>a+(p.qty||0),0), gb=g.parts.filter(p=>p.bends>0).length;
    const th0=g.parts.find(p=>p.thumb_path&&urls[p.thumb_path]);
    return `<div class="grp ${open?"open":""}"><button class="gh" type="button" data-g="${esc(g.k)}" aria-expanded="${open}"><span class="ar">▶</span>
      <span><div class="gn">${esc(g.name)}</div><div class="gs">${(()=>{ const tb=g.parts.filter(toBend).length, w=g.parts.filter(p=>p.bends>0&&!p.not_ordered&&!here(p)&&!isBent(p)).length; const ob=g.parts.filter(p=>p.bends>0&&!p.not_ordered).length; return tb?`<b style="color:#ffb14a">${tb} ready to bend</b>${w?` · ${w} awaiting arrival`:""}`:w?`${w} awaiting arrival`:ob?"all bent":gb?"bend parts not ordered yet":"no bending"; })()}</div></span><span class="gc">${g.parts.length}</span></button>
      <div class="gb">${open?g.parts.map(partRow).join(""):""}</div></div>`; }).join("");
  const fsum=[ordf==="no"?"Not ordered yet":ordf==="yes"?"Ordered":"",mk,th,flt==="bent"?"Has bends":flt==="flat"?"Flat parts":flt==="tobend"?"Still to bend":flt==="ready"?"Ready to bend":flt==="wait"?"Awaiting arrival":flt==="done"?"Bent":""].filter(Boolean);
  const jcol=(()=>{ const jj=(typeof jobs!=="undefined"?jobs:[]).concat(typeof archivedJobs!=="undefined"?archivedJobs:[]).find(x=>window.jobNum&&jobNum(x.name)===jobNo); return jj&&window.jobColor?jobColor(jj.id):"#6c727a"; })();
  D.innerHTML=`<div class="jp" style="--jc:${jcol}">
    <div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(jobNo)} · Parts & drawings</h3><button class="btn ghost" type="button" id="jpBack">${origin?"Close":"Back to job"}</button></div>
    <div class="sum">${station==="saw"?`${(()=>{ const un=rows.filter(p=>!p.not_ordered&&!stepDone(p,"cut")), r=un.filter(here).length, w=un.length-r;
      return (r?`<b>${r} ready to cut</b>`:un.length?"<b>Nothing here to cut yet</b>":"<b>Everything ordered is cut</b>")+(w?` · ${w} waiting on material`:""); })()}${nNo?` · ${nNo} not ordered yet`:""}<br><button class="btn sm" type="button" id="jpSawMaster" style="margin-left:6px">Master cut list</button><button class="btn sm primary" type="button" id="jpSawPrint" style="margin-left:6px">🖨 Print cut list</button><button class="btn sm" type="button" id="jpStock" style="margin-left:6px">📋 Stock check &amp; cut plan</button>`:""}${station==="saw"?"":`${nTb?`<button type="button" class="linkb" id="jpTb"><b>${nTb} ready to bend</b></button>`:rows.some(p=>p.bends>0&&!p.not_ordered&&here(p))?`<b>All received parts bent</b>`:nWait?"<b>Nothing here to bend yet</b>":"No parts to bend"}${nWait?` · <button type="button" class="linkb" id="jpAw">${nWait} awaiting arrival</button>`:""}
      <details class="jpcnt" style="display:inline"><summary style="display:inline;cursor:pointer;margin-left:6px;text-decoration:underline">all counts</summary> · ${rows.length-nNo} parts (${rows.filter(p=>!p.not_ordered).reduce((a,p)=>a+(p.qty||0),0)} pcs) · ${bent} with bends · ${rows.length-nNo-bent} flat${nNo?` · <button type="button" class="linkb" id="jpNo">${nNo} in the model, not ordered</button>`:""}</details>`}</div>
    ${nSaw?`<div class="jptabs"><button type="button" class="btn sm${station==="laser"?" primary":""}" data-st="laser">Laser &amp; bend</button><button type="button" class="btn sm${station==="saw"?" primary":""}" data-st="saw">Saw cut &amp; prep (${nSaw})</button></div>`:""}
    <div class="jpbar"><input id="jpQ" type="search" placeholder="Search part number, name, assembly, material…" value="${esc(q)}">
      <button class="btn sm${nF?" primary":""}" type="button" id="jpF" aria-haspopup="dialog">Filter${nF?` · ${nF}`:""}</button>
      <label class="jpgb">Group by<select id="jpG">${[["asm","Assembly"],["mat","Material"],["name","Name"]].map(([k,t])=>`<option value="${k}" ${grouped===k?"selected":""}>${t}</option>`).join("")}</select></label>
      <button class="btn sm" type="button" id="jpAsm" hidden>3D assembly</button>
      <details class="jpmore"><summary class="btn sm">More ▾</summary><div class="jpmm">
        <button type="button" id="jpImp">Import ZIP</button><button type="button" id="jpImp3">Add 3D models</button><button type="button" id="jpRefresh">Refresh</button>
        ${!narrowed?`<button type="button" data-jx="1">${openG.size?"Collapse all":"Expand all"}</button>`:""}</div></details></div>
    ${fsum.length?`<div class="jpfs"><span>${fsum.map(esc).join(" · ")}</span><span class="jpfn">${list.length} of ${rows.length} parts</span><button class="btn sm ghost" type="button" id="jpClr">Clear</button></div>`:""}
    <div id="jpImpBox"></div>
    <div class="list">${body}</div></div>`;
  /* Filter sheet: Material -> Thickness (only the thicknesses that material has), Bending. Nothing changes until Apply. */
  const filterSheet=()=>{ let f={flt,mk,th,ordf};
    const ov=document.createElement("div"); ov.className="shov jpfov"; document.body.appendChild(ov);
    const close=()=>{ ov.classList.remove("on"); setTimeout(()=>ov.remove(),260); };
    const paint=()=>{ const ths=f.mk?[...new Set(rows.filter(p=>matKind(p.material)===f.mk).map(p=>thick(+p.thickness,p.material)).filter(Boolean))].sort((a,b)=>thVal(a)-thVal(b)):[];
      if(f.th&&!ths.includes(f.th)) f.th="";
      const n=rows.filter(p=>pass(p,f)).length, cnt=(k,v)=>rows.filter(p=>pass(p,{...f,[k]:v})).length;
      const chip=(k,v,t)=>`<button type="button" class="chip${f[k]===v?" on":""}" data-fk="${k}" data-fv="${esc(v)}" aria-pressed="${f[k]===v}">${esc(t)} <small>${cnt(k,v)}</small></button>`;
      ov.innerHTML=`<div class="shsheet" role="dialog" aria-modal="true" aria-label="Filter parts"><button type="button" class="shx" aria-label="Close">✕</button><h3>Filter parts</h3>
        <div class="jpfh">Material</div><div class="chips">${chip("mk","","Any")}${kinds.sort().map(k=>chip("mk",k,k)).join("")}</div>
        <div class="jpfh">Thickness</div>${f.mk?`<div class="chips">${chip("th","","Any")}${ths.map(t=>chip("th",t,t)).join("")}</div>`:`<div class="tnote">Pick a material first.</div>`}
        ${nNo?`<div class="jpfh">Ordering</div><div class="chips">${chip("ordf","","All")}${chip("ordf","yes","Ordered")}${chip("ordf","no","Not ordered yet")}</div>`:""}
        <div class="jpfh">Bending</div><div class="chips">${chip("flt","all","All")}${chip("flt","tobend","Still to bend")}${chip("flt","ready","Ready to bend")}${chip("flt","wait","Awaiting arrival")}${chip("flt","done","Bent")}${chip("flt","bent","Has bends")}${chip("flt","flat","Flat parts")}</div>
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" type="button" id="jpfClr">Clear</button><button class="btn primary" type="button" id="jpfGo" style="min-height:44px">Show ${n} part${n===1?"":"s"}</button></div></div>`;
      if(!ov.classList.contains("on")) requestAnimationFrame(()=>ov.classList.add("on"));
      ov.querySelector(".shsheet").style.transform="none";
      ov.querySelector(".shx").onclick=close;
      ov.querySelectorAll("[data-fk]").forEach(b=>b.onclick=()=>{ f={...f,[b.dataset.fk]:b.dataset.fv}; if(b.dataset.fk==="mk") f.th=""; paint(); });
      ov.querySelector("#jpfClr").onclick=()=>{ f={flt:"all",mk:"",th:"",ordf:""}; paint(); };
      ov.querySelector("#jpfGo").onclick=()=>{ flt=f.flt; mk=f.mk; th=f.th; ordf=f.ordf; close(); redraw(); }; };
    ov.onclick=e=>{ if(e.target===ov) close(); };
    paint(); };
  const redraw=()=>{ const y=D.scrollTop; draw(jobNo,jobName,allRows); D.scrollTop=y; };
  $("#jpBack").onclick=()=>backOut(jobNo);
  const qi=$("#jpQ"); qi.oninput=()=>{ q=qi.value; const pos=qi.selectionStart; draw(jobNo,jobName,allRows); const n=$("#jpQ"); n.focus(); n.setSelectionRange(pos,pos); };
  $("#jpF").onclick=filterSheet;
  D.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{ station=b.dataset.st; flt="all"; openG.clear(); redraw(); });
  const clr=$("#jpClr"); if(clr) clr.onclick=()=>{ flt="all"; mk=""; th=""; ordf=""; redraw(); };
  const jno=$("#jpNo"); if(jno) jno.onclick=()=>{ ordf="no"; redraw(); };
  const jtb=$("#jpTb"); if(jtb) jtb.onclick=()=>{ flt="ready"; redraw(); };
  const jaw=$("#jpAw"); if(jaw) jaw.onclick=()=>{ flt="wait"; redraw(); };
  wireFlats(D,allRows);
  D.querySelectorAll("[data-more]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const c=b.closest(".p2"); const on=!c.classList.contains("mo"); c.classList.toggle("mo",on); b.setAttribute("aria-expanded",on); b.textContent=on?"Less ▴":"More ▾"; });
  D.querySelectorAll("[data-step]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const p=allRows.find(x=>x.id===b.dataset.sid); if(p) stepConfirm(p,b.dataset.step,redraw); });
  D.querySelectorAll("[data-bend]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const p=allRows.find(x=>x.id===b.dataset.bend); if(p) stepConfirm(p,"bent",redraw); });
  $("#jpG").onchange=e=>{ grouped=e.target.value; openG.clear(); try{localStorage.setItem("gvc_jp_group2",grouped)}catch(x){} redraw(); };
  D.querySelectorAll(".jpmm button").forEach(b=>b.addEventListener("click",()=>{ const d=b.closest("details"); if(d) d.open=false; }));
  D.querySelectorAll("[data-jx]").forEach(b=>b.onclick=()=>{ if(openG.size) openG.clear(); else groups(list,rows).forEach(g=>openG.add(g.k)); redraw(); });
  D.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{ if(narrowed) return; const k=b.dataset.g; openG.has(k)?openG.delete(k):openG.add(k); redraw(); });
  $("#jpRefresh").onclick=async()=>{ const r=await load(jobNo,true); await sign(r.map(x=>x.thumb_path)); draw(jobNo,jobName,r); };
  D.querySelectorAll("[data-jv]").forEach(el=>el.onclick=async()=>{ const p=rows.find(x=>x.id===el.dataset.jv); if(!p||!p.thumb_path) return;
    await sign([p.thumb_path].concat(p.pdf_path?[p.pdf_path]:[]));
    scrollTo=D.scrollTop;   // Back from the drawing lands on the same spot in the list, same groups open
    viewDrawing(urls[p.thumb_path]||"data:image/gif;base64,R0lGODlhAQABAAAAACw=",(p.process==="saw"?"Saw drawing - ":"Bend drawing - ")+p.part_no,false,p.pdf_path?urls[p.pdf_path]:null); });   // the PDF is drawn sharp; the picture shows until it's ready
  D.querySelectorAll("[data-jo]").forEach(el=>el.onclick=async()=>{ el.disabled=true;
    const r=await sb.storage.from("gvc-parts").createSignedUrl(el.dataset.jo,60*30,el.dataset.dl?{download:el.dataset.jn}:undefined); el.disabled=false;
    if(r.data&&r.data.signedUrl) window.open(r.data.signedUrl,"_blank"); });
  $("#jpImp").onclick=()=>importBox(jobNo,jobName);
  $("#jpImp3").onclick=()=>import3dBox(jobNo,jobName,rows);
  const sk=$("#jpStock"); if(sk) sk.onclick=()=>stockCheck(jobNo);
  const sp=$("#jpSawPrint"); if(sp) sp.onclick=()=>pickPrintSaw(jobNo);
  const sm=$("#jpSawMaster"); if(sm) sm.onclick=async()=>{ const r=await sb.storage.from("gvc-parts").createSignedUrl(`jobs/${jobNo}/pdf/_SAW-MASTER.pdf`,3600); if(!r.data||!r.data.signedUrl){ alert("No master saw cut list for "+jobNo+" yet."); return; } viewDrawing("data:image/gif;base64,R0lGODlhAQABAAAAACw=",jobNo+" · master saw cut list",false,r.data.signedUrl); };
  const openPart3D=async pn=>{ const p=rows.find(x=>x.part_no===pn); if(!p||!p.model_path){ alert("No 3D model for "+pn+" yet"); return; }
    const r=await sb.storage.from("gvc-parts").createSignedUrl(p.model_path,60*60); if(r.data&&r.data.signedUrl) open3D(r.data.signedUrl,p.part_no+" · 3D",{part:p}); };
  asmPath(jobNo).then(path=>{ if(path) D.querySelectorAll("[data-ot]").forEach(el=>{ el.hidden=false; el.onclick=e=>{ e.stopPropagation(); window.gvcShowOnTruck(jobNo,[el.dataset.ot],el.dataset.ot); }; }); });
  asmPath(jobNo).then(path=>{ const b=$("#jpAsm"); if(!b||!path) return; b.hidden=false;
    b.onclick=async()=>{ b.disabled=true; const r=await sb.storage.from("gvc-parts").createSignedUrl(path,60*60); b.disabled=false;
      if(r.data&&r.data.signedUrl) openAsm3D(r.data.signedUrl,jobNo+" · whole assembly",Object.assign({up:"y"},asmOpts(jobNo,rows))); }; });
  D.querySelectorAll("[data-j3]").forEach(el=>el.onclick=async()=>{ const p=rows.find(x=>x.id===el.dataset.j3); if(!p||!p.model_path) return;
    el.disabled=true; const r=await sb.storage.from("gvc-parts").createSignedUrl(p.model_path,60*60); el.disabled=false;
    if(!r.data||!r.data.signedUrl){ alert("Couldn't open the 3D model"); return; }
    open3D(r.data.signedUrl, p.part_no+" · 3D", {part:p}); });
}
/* whole-job assembly: jobs/<job>/model/_assembly.glb (Draco GLB made from the Fusion model) */
const asmCache={};
async function asmPath(jobNo){
  if(jobNo in asmCache) return asmCache[jobNo];
  try{ const r=await sb.storage.from("gvc-parts").list(`jobs/${jobNo}/model`,{search:"_assembly"}); const f=(r.data||[]).find(x=>/^_assembly.*\.glb$/i.test(x.name));
    return asmCache[jobNo]=f?`jobs/${jobNo}/model/${f.name}`:null; }catch(e){ return null; }
}
/* what the whole-truck 3D needs from the parts list: drawing (all pages), a one-line summary, exact 3D */
function asmOpts(jobNo,rows){
  const fmt=v=>{ const w=Math.floor(v+1e-9), f=Math.round((v-w)*16); if(f===16) return (w+1)+'"'; if(!f) return w+'"'; let n=f,d=16; while(n%2===0){n/=2;d/=2;} return (w?w+"-":"")+n+"/"+d+'"'; };
  return {
    partInfo:pn=>{ const p=rows.find(x=>x.part_no===pn); if(!p) return null;
      const ci=stepInfo(p,"cut"); const st=stepDone(p,"cut")?("CUT"+(ci.by?" by "+ci.by+" "+fmtD(ci.at):"")+(stepDone(p,"bevel_deburr")?" · beveled":"")):stepQty(p,"cut")>0?`cut ${stepQty(p,"cut")} of ${p.qty||1}`:p.not_ordered?"not ordered":p.order_ref?("stock: "+p.order_ref):"";
      const line=p.process==="saw"?[p.profile,`${p.qty||"?"} pcs @ ${p.cut_len?fmt(+p.cut_len):"?"}`,p.end_cuts&&p.end_cuts!=="square"?p.end_cuts:"",p.holes?"drill "+p.holes:"",st].filter(Boolean).join(" · ")
        :[p.material,p.qty?`qty ${p.qty}`:"",p.bends>0?`${p.bends} bend${p.bends>1?"s":""}`:"flat",p.flat_w?`flat ${(+p.flat_w).toFixed(2)} × ${(+p.flat_h).toFixed(2)}`:"",st].filter(Boolean).join(" · ");
      return {title:(p.name&&p.name!==p.part_no?p.name:p.assembly)||pn, line}; },
    drawingFor:(pn,check)=>{ const p=rows.find(x=>x.part_no===pn&&(x.pdf_path||x.thumb_path)); if(check) return !!p; if(!p) return null;
      return sign([p.thumb_path,p.pdf_path].filter(Boolean)).then(()=>({url:urls[p.thumb_path]||"",pdf:p.pdf_path?urls[p.pdf_path]:null,title:(p.process==="saw"?"Saw drawing - ":"Drawing - ")+p.part_no})); },
    onPart:pn=>{ const p=rows.find(x=>x.part_no===pn); if(p&&p.model_path){ sb.storage.from("gvc-parts").createSignedUrl(p.model_path,3600).then(r=>{ if(r.data&&r.data.signedUrl) open3D(r.data.signedUrl,p.part_no+" · 3D",{part:p}); }); } else alert("No 3D model for "+pn+" yet"); }
  };
}
/* "Show on truck" (Nov 28): open the job's whole-assembly 3D with these part numbers (or [path,body] pairs) in orange.
   Used by the parts list and by to-dos that carry info.show = {job, pns, bodies, label}. */
window.gvcShowOnTruck=async function(jobNo,pns,label,bodies){
  const path=await asmPath(jobNo); if(!path){ alert("There's no whole-truck 3D for "+jobNo+" yet."); return; }
  const r=await sb.storage.from("gvc-parts").createSignedUrl(path,60*60); if(!r.data||!r.data.signedUrl){ alert("Couldn't open the 3D model"); return; }
  let rows=[]; try{ rows=await load(jobNo); }catch(e){}
  openAsm3D(r.data.signedUrl,jobNo+" · "+(label||"whole truck"),Object.assign({up:"y",focus:{pns:pns||[],bodies:bodies||[],label:label||""}},asmOpts(jobNo,rows||[])));
};
/* for the pre-paint inspection (inspect.js): the job's whole-truck file + parts list + the drawing hooks */
window.gvcAsmPath=jobNo=>asmPath(jobNo);
window.gvcStockCheck=jobNo=>stockCheck(jobNo);   // also opened from the saw screen tests
window.gvcAsmData=async jobNo=>{ const path=await asmPath(jobNo); let rows=[]; try{ rows=await load(jobNo); }catch(e){}
  return {path,rows,opts:asmOpts(jobNo,rows||[]),realAsm}; };
/* ---- 3D models: STEP files named <part number>.step (folded, from Fusion) -> jobs/<job>/model/, sets model_path ---- */
function import3dBox(jobNo,jobName,rows){
  const box=$("#jpImpBox");
  box.innerHTML=`<div class="imp">Pick STEP files (folded parts from Fusion) named with the part number, e.g. <b>PULLOUTLIGHT.1.step</b>, or a zip of them. Each one goes on the part with that number; a part that already has a model gets the new one. A <b>.glb</b> file becomes the job's whole-assembly 3D.
    <div class="row" style="margin-top:8px;align-items:center"><input type="file" id="jp3Files" multiple accept=".step,.stp,.STEP,.STP,.zip,.glb"><button class="btn primary sm" type="button" id="jp3Go">Upload to ${esc(jobNo)}</button><button class="btn sm" type="button" id="jp3Cancel">Cancel</button></div>
    <div id="jp3Msg" class="tnote" style="margin-top:6px"></div></div>`;
  $("#jp3Cancel").onclick=()=>{ box.innerHTML=""; };
  $("#jp3Go").onclick=async()=>{
    const fs=[...$("#jp3Files").files], msg=$("#jp3Msg"); if(!fs.length){ msg.textContent="Choose STEP files first."; return; }
    $("#jp3Go").disabled=true; const safe=s=>String(s).replace(/[^A-Za-z0-9._-]+/g,"_").toLowerCase(); const done=[], miss=[];
    try{
      const list=[];
      for(const f of fs){
        if(/\.zip$/i.test(f.name)){ msg.textContent=`Reading ${f.name}…`; for(const e of await unzip(await f.arrayBuffer())) if(/\.(step|stp)$/i.test(e.name)) list.push(new File([await e.data()],e.name.split("/").pop())); }
        else if(/\.glb$/i.test(f.name)){ msg.textContent="Uploading the assembly…"; const up=await sb.storage.from("gvc-parts").upload(`jobs/${jobNo}/model/_assembly.glb`,f,{upsert:true,contentType:"model/gltf-binary"}); if(up.error) throw up.error; delete asmCache[jobNo]; done.push("whole assembly"); }
        else list.push(f);
      }
      let n=0;
      for(const f of list){
        n++; const stem=f.name.replace(/\.(step|stp)$/i,""); const p=rows.find(r=>r.part_no===stem)||rows.find(r=>safe(r.part_no)===safe(stem));
        if(!p){ miss.push(f.name); continue; }
        msg.textContent=`Uploading ${n} of ${list.length}: ${p.part_no}…`;
        const path=`jobs/${jobNo}/model/${p.part_no.replace(/[^A-Za-z0-9._-]+/g,"_")}.step`;
        const up=await sb.storage.from("gvc-parts").upload(path,f,{upsert:true,contentType:"application/octet-stream"}); if(up.error) throw up.error;
        const r=await sb.from("gvc_job_parts").update({model_path:path,updated_at:new Date().toISOString()}).eq("id",p.id); if(r.error) throw r.error;
        done.push(p.part_no);
      }
      msg.textContent=`Done: ${done.length} model${done.length===1?"":"s"}${done.length?" ("+done.join(", ")+")":""}.${miss.length?" No part number match for: "+miss.join(", "):""}`;
      const fresh=await load(jobNo,true); await sign(fresh.map(x=>x.thumb_path)); draw(jobNo,jobName,fresh);
      const m=$("#jpImpBox"); if(m) m.innerHTML=`<div class="imp">${esc(msg.textContent)}</div>`;
    }catch(e){ msg.textContent="Upload failed: "+(e.message||e); $("#jp3Go").disabled=false; }
  };
}
try{ const g=localStorage.getItem("gvc_jp_group2"); if(["name","asm","mat"].includes(g)) grouped=g; }catch(e){}
window.jpCount=async()=>{ if(typeof sb==="undefined") return {}; const r=await sb.from("gvc_job_parts").select("job_no,bends").eq("not_ordered",false); const o={};
  (r.data||[]).forEach(x=>{ const c=o[x.job_no]=o[x.job_no]||{n:0,bent:0}; c.n++; if(x.bends>0) c.bent++; }); return o; };
window.jpFresh=()=>{ q=""; flt="all"; mk=""; th=""; ordf=""; openG.clear(); scrollTo=null; };
window.jpGroups=(l,mode)=>{ grouped=mode; return groups(l,l); }; window.jpThick=thick; window.jpMatText=matText; window.jpGrpKey=grpKey;

/* ---- import a generator zip: manifest.json + dxf/*.dxf + pdf/*.pdf + thumb/*.png ---- */
function importBox(jobNo,jobName){
  const box=$("#jpImpBox");
  box.innerHTML=`<div class="imp">Pick the zip from the bend-drawing generator (it holds manifest.json, dxf/, pdf/ and thumb/). Existing parts with the same number are replaced.
    <div class="row" style="margin-top:8px;align-items:center"><input type="file" id="jpZip" accept=".zip,application/zip"><button class="btn primary sm" type="button" id="jpGo">Upload to ${esc(jobNo)}</button><button class="btn sm" type="button" id="jpCancel">Cancel</button></div>
    <div id="jpMsg" class="tnote" style="margin-top:6px"></div><div class="prog" id="jpProg" hidden><div style="width:0%"></div></div></div>`;
  $("#jpCancel").onclick=()=>{ box.innerHTML=""; };
  $("#jpGo").onclick=async()=>{
    const f=$("#jpZip").files[0]; if(!f){ $("#jpMsg").textContent="Choose a zip first."; return; }
    $("#jpGo").disabled=true; const msg=$("#jpMsg"), prog=$("#jpProg"); prog.hidden=false;
    try{
      msg.textContent="Reading zip…"; const entries=await unzip(await f.arrayBuffer());
      const man=entries.find(e=>/(^|\/)manifest\.json$/.test(e.name)); if(!man) throw new Error("No manifest.json in the zip");
      const manifest=JSON.parse(new TextDecoder().decode(await man.data()));
      const parts=manifest.parts||[]; const base=man.name.replace(/manifest\.json$/,"");
      const byName={}; entries.forEach(e=>byName[e.name]=e);
      let n=0, total=parts.reduce((a,p)=>a+["dxf","pdf","thumb"].filter(k=>p[k]).length,0);
      const rows=[];
      for(const p of parts){
        const row={job_no:jobNo, part_no:p.part_no, name:p.name||null, assembly:p.assembly||null, material:p.material||null, thickness:p.thickness??null, qty:p.qty??null,
          flat_w:p.flat_w??null, flat_h:p.flat_h??null, bends:p.bends||0, source:manifest.source||null, notes:p.notes||null, updated_at:new Date().toISOString()};
        for(const k of ["dxf","pdf","thumb"]){
          if(!p[k]) continue; const e=byName[base+p[k]]||byName[p[k]]; if(!e){ msg.textContent=`Missing in zip: ${p[k]}`; continue; }
          const safe=p.part_no.replace(/[^A-Za-z0-9._-]+/g,"_"); const ext=p[k].split(".").pop().toLowerCase();
          const path=`jobs/${jobNo}/${k}/${safe}.${ext}`;
          const type=ext==="pdf"?"application/pdf":ext==="png"?"image/png":ext==="svg"?"image/svg+xml":"application/octet-stream";
          const blob=new Blob([await e.data()],{type});
          const up=await sb.storage.from("gvc-parts").upload(path,blob,{upsert:true,contentType:type}); if(up.error) throw up.error;
          row[k+"_path"]=path; n++; prog.firstElementChild.style.width=Math.round(n/Math.max(1,total)*100)+"%"; msg.textContent=`Uploading ${n} of ${total} files… (${p.part_no})`;
        }
        rows.push(row);
      }
      msg.textContent="Saving part list…";
      for(let i=0;i<rows.length;i+=200){ const r=await sb.from("gvc_job_parts").upsert(rows.slice(i,i+200),{onConflict:"job_no,part_no"}); if(r.error) throw r.error; }
      msg.textContent=`Done: ${rows.length} parts, ${n} files.`;
      const fresh=await load(jobNo,true); await sign(fresh.map(x=>x.thumb_path)); draw(jobNo,jobName,fresh);
    }catch(e){ msg.textContent="Import failed: "+(e.message||e); $("#jpGo").disabled=false; }
  };
}
/* minimal zip reader (stored + deflate) using DecompressionStream */
async function unzip(buf){
  const dv=new DataView(buf), u8=new Uint8Array(buf); const out=[];
  let eocd=buf.byteLength-22; while(eocd>=0&&dv.getUint32(eocd,true)!==0x06054b50) eocd--;
  if(eocd<0) throw new Error("Not a zip file");
  const count=dv.getUint16(eocd+10,true); let off=dv.getUint32(eocd+16,true);
  for(let i=0;i<count;i++){
    if(dv.getUint32(off,true)!==0x02014b50) break;
    const method=dv.getUint16(off+10,true), csize=dv.getUint32(off+20,true), nlen=dv.getUint16(off+28,true), elen=dv.getUint16(off+30,true), clen=dv.getUint16(off+32,true), loc=dv.getUint32(off+42,true);
    const name=new TextDecoder().decode(u8.subarray(off+46,off+46+nlen));
    out.push({name,method,csize,loc,data:async()=>{
      const ln=dv.getUint16(loc+26,true), le=dv.getUint16(loc+28,true); const start=loc+30+ln+le; const chunk=u8.subarray(start,start+csize);
      if(method===0) return chunk;
      if(method!==8) throw new Error("Unsupported zip compression");
      const ds=new DecompressionStream("deflate-raw"); const w=ds.writable.getWriter(); w.write(chunk); w.close();
      return new Uint8Array(await new Response(ds.readable).arrayBuffer());
    }});
    off+=46+nlen+elen+clen;
  }
  return out.filter(e=>!e.name.endsWith("/"));
}

/* ---- button in the job dialog ---- */
GVC.on("drawDlg:after",()=>{
  const j=job(); if(!j) return; const D=$("#dlg"); const no=jobNum(j.name); if(!no) return;
  const bar=D.querySelector(".stagebar"); if(!bar) return;
  const b=document.createElement("button"); b.className="btn sm"; b.type="button"; b.id="jpBtn"; b.textContent="Parts & drawings";
  const cnt=cache[no]; if(cnt) b.textContent=`Parts & drawings (${cnt.length})`;
  else if(typeof sb!=="undefined") sb.from("gvc_job_parts").select("id",{count:"exact",head:true}).eq("job_no",no).eq("not_ordered",false).then(r=>{ if(r.count) b.textContent=`Parts & drawings (${r.count})`; });
  b.onclick=()=>{ q=""; flt="all"; mk=""; th=""; ordf=""; openG.clear(); scrollTo=null; openJobParts(no,j.name); };
  const q2=D.querySelector("#jQuick"); if(q2){ q2.appendChild(b); return; }   // job card Overview (stage 4)
  const row=document.createElement("div"); row.className="row"; row.style.marginTop="8px"; row.appendChild(b); bar.after(row);
});
})();
