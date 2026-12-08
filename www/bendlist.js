/* ---------- Bend checklist on a task (Kyle, Dec 8 2026) ----------
   A task can carry the parts to bend: a.parts = [{job_no, part_no, b:"B6", note:"bend 1, check vs stock first"}].
   Its task screen (Today, task sheet, job card) then shows a count-sheet style list instead of plain steps:
   flat pattern drawn from the DXF that was cut, part no, name, material, qty, one box per piece bent.
   Tap a box = that many bent - saves at once to gvc_job_parts.bent_qty (+ a gvc_part_tasks history row), the same
   numbers "Mark bent" in Parts & drawings uses. Tap the picture = big flat view with the boxes + "Bend drawing".
   When a part is fully bent its matching "What needs doing" line (starts with its B#) is ticked too.
   window.gvcBendList.html(jobId, task) -> "" when the task has no parts. */
(()=>{
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const css=document.createElement("style");
css.textContent=`
.gbl{margin-top:12px}.gbl .gbh{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#9aa0a8)}
.gbl .gbh b{color:#e9ebee;letter-spacing:0;text-transform:none;font-size:13px}.gbl .gbh b.full{color:#3ad06b}
.gbl .gbbar{height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;margin:6px 0 4px}.gbl .gbbar i{display:block;height:100%;background:#3ad06b}
.gbl .gbi{display:grid;grid-template-columns:96px 1fr;gap:10px;border:1px solid var(--line,#3a3e45);border-left:4px solid var(--c,#5a5f68);border-radius:12px;padding:8px;margin-top:8px;background:rgba(0,0,0,.25)}
.gbl .gbi.part{--c:#f5b041}.gbl .gbi.full{--c:#3ad06b}
.gbl .gbt{width:96px;height:70px;background:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#888;font-size:10.5px;text-align:center;cursor:zoom-in;border:0;padding:0}
.gbl .gbt svg{width:100%;height:100%;display:block;padding:3px;box-sizing:border-box}.gbl .gbt img{max-width:100%;max-height:100%;object-fit:contain}
.gbl .gbn{display:flex;justify-content:space-between;gap:8px;font:700 15px Arial,sans-serif;word-break:break-word}
.gbl .gbn .q{white-space:nowrap;font-size:15px}.gbl .gbn .q.full{color:#3ad06b}
.gbl .gbb{display:inline-block;font:800 12px Arial,sans-serif;color:#d0453a;margin-right:6px}
.gbl .gbm{font-size:12.5px;color:var(--muted,#9aa0a8);margin-top:2px}
.gbl .gbmat{display:inline-block;font:600 11.5px Arial,sans-serif;letter-spacing:.03em;padding:1px 6px;border-radius:5px;background:#f5b041;color:#1a1204;text-transform:uppercase;margin-right:6px}
.gbl .gbmat.al{background:#9fd3ff;color:#06223a}
.gbl .gbno{font-size:12.5px;color:#ffb0a6;font-weight:600;margin-top:4px}
.gbl .gbx{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;align-items:center}
.gbl .gbx button.pc{width:38px;height:38px;border-radius:8px;border:1.5px solid #5a5f68;background:transparent;color:transparent;font:900 19px Arial,sans-serif;cursor:pointer;padding:0}
.gbl .gbx button.pc.on{background:#3ad06b;border-color:#3ad06b;color:#0d1a10}
.gbl .gbx .dw{min-height:38px;border-radius:8px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;font:600 13px Arial,sans-serif;padding:0 10px;cursor:pointer;margin-left:auto}
.gbl .gbtools{display:flex;gap:10px;align-items:center;margin:8px 0 2px}.gbl .gbscan{min-height:44px;border-radius:10px;border:1px solid #ff8a2a;background:#ff8a2a;color:#1b0f05;font:700 15px Arial,sans-serif;padding:0 14px;cursor:pointer;flex:none}
.gbcount{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:56px;margin-top:10px;padding:10px 14px;border-radius:12px;border:1px solid #f5b041;background:rgba(245,176,65,.12);color:inherit;font:700 16px Arial,sans-serif;text-align:left;cursor:pointer}
.gbcount small{font:400 12.5px Arial,sans-serif;color:var(--muted,#9aa0a8)}
.gbl .gbby{font-size:11.5px;color:var(--muted,#9aa0a8);margin-top:3px}
body.light .gbl .gbi{background:#f7f8f9}body.light .gbl .gbh b{color:#14161a}
@media (max-width:520px){ .gbl .gbi{grid-template-columns:72px 1fr} .gbl .gbt{width:72px;height:54px} }`;
document.head.appendChild(css);

const ROWS={};      // "job|part" -> gvc_job_parts row
const FL={};        // dxf path -> {x} flat drawn by flat.js
const URLS={};
const key=(j,p)=>j+"|"+p;
const me=()=>(window.ME&&ME.name)||"";
const preview=()=>!!(window.ME&&ME.preview);
const can=()=>!["viewer","parts"].includes(window.ME&&ME.role);
// crew can only change tasks assigned to them (Kyle, Dec 8) - everyone else's list is look-only
const mine=a=>!(window.ME&&ME.role==="crew")||String(a&&a.who||"").split(",").map(x=>x.trim()).includes(ME.name);
const canA=a=>can()&&mine(a);
const toast=m=>{ if(typeof todoToast==="function"){ todoToast(m,null); const u=document.getElementById("toastUndo"); if(u) u.style.display="none"; } else alert(m); };
const findTask=(jid,tid)=>{ const J=(typeof jobs!=="undefined"&&Array.isArray(jobs))?jobs:[]; const j=J.find(x=>x.id===jid); return j&&(j.assemblies||[]).find(x=>x.id===tid); };
const bent=r=>Math.min(r&&r.bent_qty||0, r&&r.qty||0);

async function load(list){
  const need=list.filter(p=>!ROWS[key(p.job_no,p.part_no)]);
  const jobsN=[...new Set(need.map(p=>p.job_no))];
  for(const jn of jobsN){
    const pn=need.filter(p=>p.job_no===jn).map(p=>p.part_no);
    const r=await sb.from("gvc_job_parts").select("id,job_no,part_no,name,material,thickness,qty,bends,bent_qty,bent_at,bent_by,dxf_path,pdf_path,thumb_path,flat_w,flat_h").eq("job_no",jn).in("part_no",pn);
    (r.data||[]).forEach(x=>{ ROWS[key(x.job_no,x.part_no)]=x; });
  }
  const paths=[...new Set(list.map(p=>ROWS[key(p.job_no,p.part_no)]).filter(Boolean).flatMap(x=>[x.dxf_path,x.pdf_path,x.thumb_path]).filter(p=>p&&!URLS[p]))];
  for(let i=0;i<paths.length;i+=100){ const s=await sb.storage.from("gvc-parts").createSignedUrls(paths.slice(i,i+100),60*60*12); (s.data||[]).forEach(u=>{ if(u.signedUrl) URLS[u.path]=u.signedUrl; }); }
}
async function flat(r){
  if(!r||!r.dxf_path||!window.gvcFlat) return null; if(FL[r.dxf_path]) return FL[r.dxf_path];
  try{ const t=await (await fetch(URLS[r.dxf_path])).text(); const x=window.gvcFlat.fromDxf(t); if(x) FL[r.dxf_path]={x}; }catch(e){}
  return FL[r.dxf_path]||null;
}
function row(p,i,a){
  const r=ROWS[key(p.job_no,p.part_no)];
  if(!r) return `<div class="gbi"><div class="gbt">no data</div><div><div class="gbn"><span>${p.b?`<span class="gbb">${E(p.b)}</span>`:""}${E(p.part_no)}</span></div><div class="gbno">Not in ${E(p.job_no)}'s parts list</div></div></div>`;
  const q=r.qty||0, g=bent(r), full=q>0&&g>=q, F=r.dxf_path&&FL[r.dxf_path];
  const al=/alum|5052|6061/i.test(r.material||"");
  const pic=F?F.x.thumb:(r.thumb_path&&URLS[r.thumb_path]?`<img src="${E(URLS[r.thumb_path])}" alt="">`:"loading…");
  return `<div class="gbi ${full?"full":g?"part":""}" data-i="${i}">
    <button type="button" class="gbt" data-fv="${i}" aria-label="Flat pattern ${E(r.part_no)}">${pic}</button>
    <div><div class="gbn"><span>${p.b?`<span class="gbb">${E(p.b)}</span>`:""}${E(r.part_no)}</span><span class="q ${full?"full":""}">${g} of ${q}${full?" ✓":""}</span></div>
      <div class="gbm"><span class="gbmat ${al?"al":""}">${E(r.material||"")}</span>${E(r.name&&r.name!==r.part_no?r.name:"")}${r.bends?` · ${r.bends} bend${r.bends>1?"s":""}`:""}${r.flat_w&&r.flat_h&&window.gvcFlat?` · ${window.gvcFlat.inch(Math.max(+r.flat_w,+r.flat_h))} × ${window.gvcFlat.inch(Math.min(+r.flat_w,+r.flat_h))} flat`:""}</div>
      ${p.note?`<div class="gbno">${E(p.note)}</div>`:""}
      <div class="gbx">${q<=24?Array.from({length:q},(_,k)=>`<button type="button" class="pc ${k<g?"on":""}" data-pc="${i}|${k}" ${canA(a)?"":"disabled"} aria-label="Piece ${k+1} bent">✓</button>`).join(""):(canA(a)?`<button type="button" class="dw" data-pm="${i}|-1">−</button><button type="button" class="dw" data-pm="${i}|1">+ 1 bent</button>`:"")}
        ${r.pdf_path?`<button type="button" class="dw" data-pdf="${i}">Bend drawing</button>`:""}</div>
      ${g&&r.bent_by?`<div class="gbby">Last: ${E(r.bent_by)} ${r.bent_at?E(new Date(r.bent_at).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})):""}</div>`:""}
    </div></div>`;
}
function inner(a){
  const L=a.parts||[]; const R=L.map(p=>ROWS[key(p.job_no,p.part_no)]).filter(Boolean);
  const pcs=R.reduce((s,r)=>s+(r.qty||0),0), got=R.reduce((s,r)=>s+bent(r),0), parts=R.filter(r=>bent(r)>=(r.qty||0)&&r.qty).length;
  const full=pcs>0&&got>=pcs;
  return `<div class="gbh"><span>Bend list · ${parts} of ${L.length} parts</span><b class="${full?"full":""}">${got} of ${pcs} pcs bent${full?" ✓":""}</b></div>
    <div class="gbbar"><i style="width:${pcs?Math.round(got/pcs*100):0}%"></i></div>
    <div class="gbtools">${window.gvcScan&&canA(a)?`<button type="button" class="gbscan" data-scan="1">📷 Scan a part</button>`:""}<span class="gbm">${canA(a)?"Tap a box for each piece you bend. Tap the picture for the flat pattern.":"Look only - this task is assigned to "+E(a.who||"someone else")+"."}</span></div>
    ${L.map((p,i)=>row(p,i,a)).join("")}`;
}
function boxes(jid,tid){ return [...document.querySelectorAll(`.gbl[data-gj="${CSS.escape(jid)}"][data-gt="${CSS.escape(tid)}"]`)]; }
function redraw(jid,tid,a){ boxes(jid,tid).forEach(b=>{ b.__a=a; b.innerHTML=inner(a); }); }
async function hydrate(){
  const els=[...document.querySelectorAll(".gbl:not([data-h])")]; if(!els.length) return;
  for(const el of els){
    el.setAttribute("data-h","1");
    const jid=el.dataset.gj, tid=el.dataset.gt, a=findTask(jid,tid)||el.__a; if(!a) continue; el.__a=a;
    await load(a.parts||[]); redraw(jid,tid,a);
    for(const p of a.parts||[]){ const r=ROWS[key(p.job_no,p.part_no)]; if(r&&r.dxf_path&&!FL[r.dxf_path]){ await flat(r); redraw(jid,tid,a); } }
  }
}
let hT=null, busy=false;
const soon=()=>{ clearTimeout(hT); hT=setTimeout(run,30); };
async function run(){ if(busy){ soon(); return; } busy=true; try{ await hydrate(); }catch(e){ console.warn("bend list",e); } finally{ busy=false; }
  // anything still showing "Loading" (drawn while a load was running) gets another go
  const stale=[...document.querySelectorAll(".gbl[data-h]")].filter(el=>el.isConnected&&!el.querySelector(".gbh")); if(stale.length){ stale.forEach(el=>el.removeAttribute("data-h")); setTimeout(run,400); } }
new MutationObserver(()=>{ if(document.querySelector(".gbl:not([data-h])")) soon(); }).observe(document.body,{childList:true,subtree:true});

async function setBent(jid,tid,a,p,n){
  const r=ROWS[key(p.job_no,p.part_no)]; if(!r) return;
  if(preview()){ toast("Preview - nothing is saved."); return; }
  if(!canA(a)){ toast("Only "+(a.who||"the person on it")+" or Kyle can change this one."); return; }
  const q=r.qty||0; n=Math.max(0,Math.min(q,n)); const before={bent_qty:r.bent_qty,bent_at:r.bent_at,bent_by:r.bent_by};
  const at=new Date().toISOString(), who=me();
  const patch=n>0?{bent_qty:n,bent_at:at,bent_by:who}:{bent_qty:null,bent_at:null,bent_by:null};
  Object.assign(r,patch); redraw(jid,tid,a);
  const u=await sb.from("gvc_job_parts").update(patch).eq("id",r.id);
  if(u.error){ Object.assign(r,before); redraw(jid,tid,a); toast("Couldn't save: "+u.error.message); return; }
  sb.from("gvc_part_tasks").insert({part_id:r.id,job_no:r.job_no,part_no:r.part_no,task:"bent",qty:n,done_by:who,done_at:at,undone:n===0,logged_by:who||null,note:n===0?"set back":"bend list on task"}).then(()=>{});
  // tick / untick the task's matching "What needs doing" line (the one starting with this part's B#)
  if(p.b&&window.gvcTaskSteps){ const st=window.gvcTaskSteps.list(a).find(s=>s.startsWith(p.b+" ")); if(st){ const was=!!(a.steps_done||[]).find(x=>x.s===st), want=n>=q;
    if(was!==want){ const rr=await sb.rpc("gvc_board_step",{p_job:jid,p_task:tid,p_step:st,p_done:want}); if(!rr.error&&rr.data&&rr.data.steps_done) a.steps_done=rr.data.steps_done; } } }
}
document.addEventListener("click",async e=>{
  const t=e.target.closest&&e.target.closest(".gbl [data-pc],.gbl [data-pm],.gbl [data-fv],.gbl [data-pdf],.gbl [data-scan]"); if(!t||t.disabled) return;
  const box=t.closest(".gbl"); const jid=box.dataset.gj, tid=box.dataset.gt, a=findTask(jid,tid)||box.__a; if(!a) return;
  e.preventDefault(); e.stopPropagation();
  if(t.dataset.scan){   // same camera scanner as the count sheet: read the engraved part number, +1 bent
    const L=a.parts.map((p,i)=>({p,i,r:ROWS[key(p.job_no,p.part_no)]})).filter(x=>x.r);
    window.gvcScan({title:"Scan a part you bent",
      items:L.map(({p,i})=>({id:String(i),keys:[p.part_no],label:p.part_no})),
      info:id=>{ const p=a.parts[+id], r=ROWS[key(p.job_no,p.part_no)], F=r.dxf_path&&FL[r.dxf_path];
        return {label:(p.b?p.b+" · ":"")+p.part_no,sub:[r.name&&r.name!==r.part_no?r.name:"",r.material,p.note].filter(Boolean).join(" · "),got:bent(r),qty:r.qty||0,img:F?"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(F.x.thumb):(URLS[r.thumb_path]||"")}; },
      act:(id,op)=>{ const p=a.parts[+id], r=ROWS[key(p.job_no,p.part_no)]; const g=bent(r); setBent(jid,tid,a,p,op==="all"?(r.qty||0):g+(op==="-1"?-1:1)); },
      onClose:()=>redraw(jid,tid,a)});
    return; }
  if(t.dataset.pc){ const [i,k]=t.dataset.pc.split("|").map(Number); const p=a.parts[i], r=ROWS[key(p.job_no,p.part_no)]; const g=bent(r);
    await setBent(jid,tid,a,p,g>=k+1?k:k+1); return; }
  if(t.dataset.pm){ const [i,d]=t.dataset.pm.split("|").map(Number); const p=a.parts[i], r=ROWS[key(p.job_no,p.part_no)]; await setBent(jid,tid,a,p,bent(r)+d); return; }
  const i=+(t.dataset.fv??t.dataset.pdf); const p=a.parts[i], r=ROWS[key(p.job_no,p.part_no)]; if(!r) return;
  const openPdf=()=>{ if(!r.pdf_path) return; front(); if(typeof viewDrawing==="function") viewDrawing(URLS[r.thumb_path]||"data:image/gif;base64,R0lGODlhAQABAAAAACw=","Bend drawing - "+r.part_no,false,URLS[r.pdf_path]); else window.open(URLS[r.pdf_path],"_blank"); };
  if(t.dataset.pdf!=null){ openPdf(); return; }
  const F=await flat(r);
  if(!F||!window.gvcFlat){ openPdf(); return; }
  window.gvcFlat.view({title:(p.b?p.b+" · ":"")+r.part_no,sub:[r.name&&r.name!==r.part_no?r.name:"",p.note||""].filter(Boolean).join(" · "),mat:r.material,svg:F.x.svg,W:F.x.W,H:F.x.H,z:10095,
    count:canA(a)?{qty:r.qty||0,got:()=>bent(r),set:n=>{ setBent(jid,tid,a,p,n); }}:null,
    actions:r.pdf_path?[{label:"Bend drawing",cls:"re",why:"draw"}]:null,
    onClose:why=>{ if(why==="draw") openPdf(); redraw(jid,tid,a); }});
},true);

/* a.count = [{job_id, sup_id, label}] -> "Count the parts" buttons that open the order's count sheet (counts.js, same sheet Kyle uses) */
const countBtns=a=>(Array.isArray(a&&a.count)&&canA(a)?a.count:[]).map((c,i)=>`<button type="button" class="gbcount" data-gcount="${E(c.job_id)}|${E(c.sup_id)}">📦 ${E(c.label||"Count the parts")}<small>Same count sheet as the office - tick or scan each piece as you find it</small></button>`).join("");
const listHtml=(jid,a)=>a&&Array.isArray(a.parts)&&a.parts.length?`<div class="gbl" data-gj="${E(jid)}" data-gt="${E(a.id)}"><div class="gbm">Loading the bend list…</div></div>`:"";
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-gcount]"); if(!b) return; e.preventDefault(); e.stopPropagation();
  const [jid,sid]=b.dataset.gcount.split("|");
  // close what's on top (task sheet / board card / board) so the count sheet is in front
  document.querySelectorAll(".shov,.bcf.sbdlg").forEach(x=>x.remove());
  const bv=document.querySelector(".sbv"); if(bv&&bv.__back) bv.__back(); else if(bv) bv.remove();
  if(typeof openCount==="function") openCount(jid,sid); else toast("Counting isn't loaded - restart the app."); },true);
/* the drawing viewer (#scrim/#dlg) sits under the shop board and its task card - lift it in front while it's open */
function front(){ const sc=document.getElementById("scrim"); if(!sc||!document.querySelector(".sbv,.bcf.sbdlg,.shov")) return;
  sc.style.zIndex="10090"; const mo=new MutationObserver(()=>{ if(!sc.classList.contains("on")){ sc.style.zIndex=""; mo.disconnect(); } }); mo.observe(sc,{attributes:true,attributeFilter:["class"]}); }
window.gvcBendList={ html:(jid,a)=>listHtml(jid,a), extras:(jid,a)=>{ const c=countBtns(a), l=listHtml(jid,a); return c||l?`<div class="gbx2">${c}${l}</div>`:""; },
  mine, has:a=>!!(a&&((Array.isArray(a.parts)&&a.parts.length)||(Array.isArray(a.count)&&a.count.length))),
  refresh:()=>{ Object.keys(ROWS).forEach(k=>delete ROWS[k]); document.querySelectorAll(".gbl[data-h]").forEach(el=>el.removeAttribute("data-h")); soon(); } };
})();
