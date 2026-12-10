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
.gbl .gbqw{position:relative;flex:1;min-width:0}.gbl .gbq{width:100%;box-sizing:border-box;min-height:44px;border-radius:10px;border:1px solid #3a3e45;background:rgba(0,0,0,.3);color:inherit;font:600 16px Arial,sans-serif;padding:0 38px 0 12px}
.gbl .gbqx{position:absolute;right:4px;top:4px;width:36px;height:36px;border:0;background:transparent;color:inherit;font-size:16px;cursor:pointer}
.gbl .gbchips{display:flex;gap:6px;margin:8px 0 2px;flex-wrap:wrap;align-items:center}.gbl .gbchips button{min-height:38px;border-radius:999px;border:1px solid #3a3e45;background:transparent;color:inherit;font:600 14px Arial,sans-serif;padding:0 13px;cursor:pointer}
.gbl .gbchips button.on{background:#eef0f3;color:#0b0d10;border-color:#eef0f3}.gbl .gbchips small{opacity:.7}.gbl .gbsep{width:1px;height:24px;background:#3a3e45;margin:0 2px}
.gbl .gbplus{color:var(--muted,#9aa0a8);font-weight:400}.gbl .gbsplit{font-size:12.5px;color:#9fd3ff;margin-top:3px}.gbl .gbsplit b{color:#e9ebee}.gbl .gbsplit b.ok{color:#3ad06b}
.gbl .gbempty{margin-top:12px;padding:14px;border-radius:10px;border:1px dashed #3a3e45;text-align:center;color:var(--muted,#9aa0a8);font-weight:600}.gbl .gblink{background:none;border:0;color:#ff8a2a;font:inherit;text-decoration:underline;cursor:pointer;padding:0}
body.light .gbl .gbq{background:#fff}body.light .gbl .gbsplit b{color:#14161a}
.gbl .gbx2b{margin-top:6px}.gbl .gbx2b .dw{margin-left:0}.gbl .gbx2b .dw.pr{border-color:#7a4a1a;color:#ffb36b}.gbl .gbprob{font:700 12px Arial,sans-serif;color:#ffb36b}
.gbpov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10250;display:flex;align-items:flex-end;justify-content:center}
.gbpbox{background:#1b1f24;color:#e9ebee;width:min(560px,100%);border-radius:14px 14px 0 0;padding:14px;box-sizing:border-box}
.gbph{display:flex;justify-content:space-between;align-items:center;font-size:17px}.gbpp{font:700 16px Arial,sans-serif;margin:8px 0}.gbpp small{display:block;font-weight:400;color:#9aa0a8;font-size:12.5px}
.gbpq{display:flex;flex-wrap:wrap;gap:6px}.gbpq button{min-height:40px;border-radius:999px;border:1px solid #3a3e45;background:transparent;color:inherit;font:600 13.5px Arial,sans-serif;padding:0 12px;cursor:pointer}.gbpq button.on{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05}
.gbpbox textarea{width:100%;box-sizing:border-box;margin-top:10px;border-radius:10px;border:1px solid #3a3e45;background:rgba(0,0,0,.3);color:inherit;font:16px Arial,sans-serif;padding:10px}
.gbpf{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:10px}.gbpm{flex:1;color:#ffd28a;font-size:13px}
body.light .gbpbox{background:#fff;color:#14161a}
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
/* ---------- Filter + one line per part (Kyle, Dec 9) ----------
   Aaron bends straight off this list: search box, To bend / Done / All, material chips, scan or type a number - no trip to Drawings.
   The same part on both trucks (87.HR.1.19 + 88.HR.1.19: same number after the job, same material, flat size and bends) is ONE line
   with the combined total ("0 of 8"). Ticking a box adds to the first truck still short, un-ticking takes off the last truck first;
   each job's own bent_qty still saves on its own row, and the line shows the split (1087WT 4/4 · 1088WT 0/4). */
const FS={}, STICK={};
const fs=a=>FS[a.id]||(FS[a.id]={q:"",show:"todo",mat:""});
const sfx=pn=>String(pn||"").replace(/^\d+[A-Z]*\s*\./i,"");
const r05=x=>x?Math.round(+x*20)/20:0;
const cn=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
/* one name per stock we actually buy (Kyle, Dec 9): the models call the same sheet "1/8 mild", "12 ga", "11 ga (0.120)", "10 ga",
   "11 ga P&O"... - all mild steel from .100" to .135" is the 11 ga P&O Russel cuts, so it's one "11 ga" button. Everything else is
   thickness + family, so "1/4\" (0.250\") Mild steel" and "1/4\" Mild steel" are one "1/4 MS". */
const FRAC={0.0598:"16 ga",0.0625:"1/16",0.0747:"14 ga",0.078:"5/64",0.1:".100",0.125:"1/8",0.1875:"3/16",0.25:"1/4",0.3125:"5/16",0.375:"3/8",0.5:"1/2",0.625:"5/8",0.75:"3/4",1:"1"};
function matLabel(r){
  const s=String(r&&r.material||""); let t=+(r&&r.thickness); if(!t){ const m=s.match(/\((\d*\.\d+)"?\)/)||s.match(/^(\d*\.\d+)"/); t=m?+m[1]:0; }
  if(!t){ const g=s.match(/\b(\d{1,2}) ?ga\b/i); if(g&&!/alum|stainless|#8/i.test(s)) return +g[1]>=10&&+g[1]<=12?"11 ga":g[1]+" ga"; }
  if(!t||/check material/i.test(s)) return s;
  const fam=/alum|5052|6061/i.test(s)?"alum":/stainless|#8|\bss\b/i.test(s)?"#8 SS":/qt ?100/i.test(s)?"QT100":/300w|350w|44w/i.test(s)?"300W":/tread/i.test(s)?"tread":"MS";
  if(fam==="MS"&&t>=0.0995&&t<=0.1355) return "11 ga";
  const k=Object.keys(FRAC).map(Number).filter(x=>Math.abs(x-t)<0.004).sort((x,y)=>Math.abs(x-t)-Math.abs(y-t))[0], f=k!=null?FRAC[k]:t.toFixed(3).replace(/^0/,"");
  return /ga$/.test(f)&&fam==="MS"?f:f+" "+fam;
}
function groups(a){
  const out=[], by={};
  (a.parts||[]).forEach((p,i)=>{ const r=ROWS[key(p.job_no,p.part_no)];
    const k=r?[sfx(r.part_no).toUpperCase(),matLabel(r).toUpperCase(),[r05(r.flat_w),r05(r.flat_h)].sort((x,y)=>x-y).join("x"),r.bends||0].join("|"):"x"+i;
    if(by[k]&&!by[k].m.some(x=>x.p.job_no===p.job_no)) by[k].m.push({p,i,r}); else if(by[k]) out.push({k:k+"#"+i,m:[{p,i,r}]}); else { by[k]={k,m:[{p,i,r}]}; out.push(by[k]); } });
  out.forEach(g=>{ g.m.sort((x,y)=>String(x.p.job_no).localeCompare(String(y.p.job_no))); g.r=g.m[0].r;
    g.q=g.m.reduce((s,x)=>s+(x.r&&x.r.qty||0),0); g.g=g.m.reduce((s,x)=>s+bent(x.r),0); g.full=g.q>0&&g.g>=g.q; });
  return out;
}
const hay=g=>cn(g.m.map(x=>[x.p.part_no,sfx(x.p.part_no),x.p.b,x.p.note,x.r&&x.r.name,x.r&&x.r.material,x.r&&matLabel(x.r)].join(" ")).join(" "));
const matOf=g=>g.r?matLabel(g.r):"";
/* ---------- See in model + Report a problem on each part (Kyle, Dec 9) ----------
   See in model: the job's whole-truck 3D (jobparts.js gvcShowOnTruck) with this part in orange.
   Report a problem: a small sheet with quick picks ("No gauge dimension from an edge"...) and a note; saved as an NCR on the
   part's job (type Design / drawing, fix Deciding) with the part number filled in, so it shows in the office's NCR log. */
const jobByNo=no=>jobsArr().find(j=>window.jobNum&&window.jobNum(j.name)===no);
const probFor=m=>{ const out=[]; m.forEach(x=>{ const j=jobByNo(x.p.job_no); ((j&&j.ncrs)||[]).forEach(n=>{ if(!n.closed&&String(n.part||"").split(/[ ,]+/).includes(x.p.part_no)) out.push(n); }); }); return out; };
const QUICK=["No gauge dimension from an edge","Dimension doesn't match the part","Bend direction looks wrong","Drawing missing / won't open","Part doesn't fit","Part missing or short"];
function problemSheet(g,a){
  const pns=g.m.map(x=>x.p.part_no), r=g.r||{};
  const ov=document.createElement("div"); ov.className="gbpov";
  ov.innerHTML=`<div class="gbpbox" role="dialog" aria-label="Report a problem"><div class="gbph"><b>⚠ Report a problem</b><button type="button" class="dw" data-px>✕</button></div>
    <div class="gbpp">${E(pns.join(" + "))}<small>${E([r.name&&r.name!==r.part_no?r.name:"",r.material].filter(Boolean).join(" · "))}</small></div>
    <div class="gbpq">${QUICK.map(q=>`<button type="button" data-pq="${E(q)}">${E(q)}</button>`).join("")}</div>
    <textarea id="gbpTxt" rows="3" placeholder="What's wrong? e.g. no dims from the end for B2"></textarea>
    <div class="gbpf"><span class="gbpm" aria-live="polite"></span><button type="button" class="dw" data-px>Cancel</button><button type="button" class="gbscan" data-psend>Send</button></div></div>`;
  document.body.appendChild(ov);
  const ta=ov.querySelector("#gbpTxt"), msg=ov.querySelector(".gbpm");
  // keep every tap inside the report sheet (Dec 10: tapping the text box also hit Done on the task sheet behind it)
  ["pointerdown","pointerup","mousedown","mouseup","touchstart","touchend"].forEach(t=>ov.addEventListener(t,e=>e.stopPropagation()));
  ov.addEventListener("click",async e=>{ e.stopPropagation(); const b=e.target.closest("button"); if(e.target===ov||(b&&b.hasAttribute("data-px"))){ ov.remove(); return; }
    if(b&&b.dataset.pq){ b.classList.toggle("on"); return; }
    if(b&&b.hasAttribute("data-psend")){
      const picks=[...ov.querySelectorAll("[data-pq].on")].map(x=>x.dataset.pq), note=ta.value.trim();
      if(!picks.length&&!note){ msg.textContent="Pick one or type what's wrong."; return; }
      if(preview()){ msg.textContent="Preview - nothing is saved."; return; }
      const byJob={}; g.m.forEach(x=>{ (byJob[x.p.job_no]=byJob[x.p.job_no]||[]).push(x.p.part_no); });
      b.disabled=true; b.textContent="Sending…"; let ok=true;
      for(const [jno,list] of Object.entries(byJob)){ const j=jobByNo(jno); if(!j||typeof window.mutateJob!=="function"){ ok=false; continue; }
        const n=jobsArr().reduce((mx,jj)=>Math.max(mx,...(jj.ncrs||[]).map(x=>x.n||0)),0)+1;
        const what=(picks[0]||note).slice(0,90)+" - "+list.join(", ");
        const details=[picks.join("; "),note,`Reported by ${me()||"shop"} from the bend list${a&&a.name?" (task: "+a.name+")":""}.`].filter(Boolean).join("\n");
        const r_=await window.mutateJob(j.id,d=>{ d.ncrs=d.ncrs||[]; d.ncrs.push({n,what,part:list.join(", "),details,type:"Design / drawing",fix:"Deciding",mat:0,photos:[],closed:false,at:new Date().toISOString(),by:me()||""}); },`NCR-${n} reported from the bend list: ${what}`);
        if(!r_) ok=false; }
      if(ok){ ov.remove(); toast("Sent - Kyle will see it in the NCR log."); const box=document.querySelector(".gbl:not(.gcb)"); if(box&&box.__a) redraw(box.dataset.gj,box.dataset.gt,box.__a); }
      else { b.disabled=false; b.textContent="Send"; msg.textContent="Couldn't save - try again."; } } });
  setTimeout(()=>ta.focus(),50);
}
function row(g,gi,a){
  const m=g.m, r=g.r, p0=m[0].p;
  if(!r) return `<div class="gbi"><div class="gbt">no data</div><div><div class="gbn"><span>${p0.b?`<span class="gbb">${E(p0.b)}</span>`:""}${E(p0.part_no)}</span></div><div class="gbno">Not in ${E(p0.job_no)}'s parts list</div></div></div>`;
  const q=g.q, gg=g.g, full=g.full, F=r.dxf_path&&FL[r.dxf_path];
  const al=/alum|5052|6061/i.test(r.material||"");
  const pic=F?F.x.thumb:(r.thumb_path&&URLS[r.thumb_path]?`<img src="${E(URLS[r.thumb_path])}" alt="">`:"loading…");
  const bs=[...new Set(m.map(x=>x.p.b).filter(Boolean))], notes=[...new Set(m.map(x=>x.p.note).filter(Boolean))];
  const pns=m.map(x=>E(x.r.part_no)).join(`<span class="gbplus"> + </span>`);
  const last=m.map(x=>x.r).filter(x=>bent(x)&&x.bent_by).sort((x,y)=>String(y.bent_at||"").localeCompare(String(x.bent_at||"")))[0];
  const pdf=m.find(x=>x.r.pdf_path);
  return `<div class="gbi ${full?"full":gg?"part":""}" data-i="${gi}">
    <button type="button" class="gbt" data-fv="${gi}" aria-label="Flat pattern ${E(r.part_no)}">${pic}</button>
    <div><div class="gbn"><span>${bs.map(b=>`<span class="gbb">${E(b)}</span>`).join("")}${pns}</span><span class="q ${full?"full":""}">${gg} of ${q}${full?" ✓":""}</span></div>
      <div class="gbm"><span class="gbmat ${al?"al":""}">${E(matLabel(r))}</span>${E(r.name&&r.name!==r.part_no?r.name:"")}${r.bends?` · ${r.bends} bend${r.bends>1?"s":""}`:""}${r.flat_w&&r.flat_h&&window.gvcFlat?` · ${window.gvcFlat.inch(Math.max(+r.flat_w,+r.flat_h))} × ${window.gvcFlat.inch(Math.min(+r.flat_w,+r.flat_h))} flat`:""}</div>
      ${m.length>1?`<div class="gbsplit">Same part on ${m.length} trucks: ${m.map(x=>`${E(x.r.job_no)} <b class="${bent(x.r)>=(x.r.qty||0)?"ok":""}">${bent(x.r)}/${x.r.qty||0}</b>`).join(" · ")}</div>`:""}
      ${notes.map(n=>`<div class="gbno">${E(n)}</div>`).join("")}
      <div class="gbx">${q<=24?Array.from({length:q},(_,k)=>`<button type="button" class="pc ${k<gg?"on":""}" data-pc="${gi}|${k}" ${canA(a)?"":"disabled"} aria-label="Piece ${k+1} bent">✓</button>`).join(""):(canA(a)?`<button type="button" class="dw" data-pm="${gi}|-1">−</button><button type="button" class="dw" data-pm="${gi}|1">+ 1 bent</button>`:"")}
        ${pdf?`<button type="button" class="dw" data-pdf="${gi}">Bend drawing</button>`:""}</div>
      <div class="gbx gbx2b"><button type="button" class="dw ml" data-s3d="${gi}">🧊 See in model</button><button type="button" class="dw pr" data-prob="${gi}">⚠ Report a problem</button>${probFor(m).length?`<span class="gbprob">⚠ ${probFor(m).length} open problem${probFor(m).length>1?"s":""} reported</span>`:""}</div>
      ${last?`<div class="gbby">Last: ${E(last.bent_by)} ${last.bent_at?E(new Date(last.bent_at).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})):""}</div>`:""}
    </div></div>`;
}
function head(a,G){
  const pcs=G.reduce((s,g)=>s+g.q,0), got=G.reduce((s,g)=>s+g.g,0), parts=G.filter(g=>g.full).length, full=pcs>0&&got>=pcs;
  return `<div class="gbh"><span>Bend list · ${parts} of ${G.length} parts</span><b class="${full?"full":""}">${got} of ${pcs} pcs bent${full?" ✓":""}</b></div>
    <div class="gbbar"><i style="width:${pcs?Math.round(got/pcs*100):0}%"></i></div>`;
}
function chips(a,G){
  const f=fs(a), mats=[...new Set(G.map(matOf).filter(Boolean))].sort();
  const c=(attr,v,t,n,on)=>`<button type="button" class="${on?"on":""}" ${attr}="${E(v)}">${E(t)}${n!=null?` <small>${n}</small>`:""}</button>`;
  return c("data-fs","todo","To bend",G.filter(g=>!g.full).length,f.show==="todo")+c("data-fs","done","Done",G.filter(g=>g.full).length,f.show==="done")+c("data-fs","all","All",G.length,f.show==="all")
    +(mats.length>1?`<span class="gbsep"></span>`+c("data-fm","","Any material",null,!f.mat)+mats.map(x=>c("data-fm",x,x,G.filter(g=>matOf(g)===x&&(f.show==="all"||(f.show==="done")===g.full)).length,f.mat===x)).join(""):"");
}
function listOnly(a,G){
  const f=fs(a), q=cn(f.q), st=STICK[a.id]||new Set();
  const vis=G.map((g,gi)=>({g,gi})).filter(({g})=>(f.show==="all"||(f.show==="todo"?(!g.full||st.has(g.k)):g.full))&&(!f.mat||matOf(g)===f.mat)&&(!q||hay(g).includes(q)));
  if(vis.length) return vis.map(({g,gi})=>row(g,gi,a)).join("");
  const why=f.q?`Nothing matches "${E(f.q)}"`:f.show==="todo"?"Everything here is bent ✓":f.show==="done"?"Nothing bent yet":"No parts";
  return `<div class="gbempty">${why}${f.q||f.mat||f.show!=="all"?` - <button type="button" class="gblink" data-fclr="1">show everything</button>`:""}</div>`;
}
function inner(a){
  const G=groups(a), f=fs(a);
  return `<div class="gbhd">${head(a,G)}</div>
    <div class="gbtools">${window.gvcScan&&canA(a)?`<button type="button" class="gbscan" data-scan="1">📷 Scan / type</button>`:""}<div class="gbqw"><input type="search" class="gbq" placeholder="Find a part - e.g. HR.1.19" value="${E(f.q)}" autocomplete="off" enterkeyhint="search"><button type="button" class="gbqx" data-fclr="q" aria-label="Clear search" ${f.q?"":"hidden"}>✕</button></div></div>
    <div class="gbchips">${chips(a,G)}</div>
    <div class="gbm gbhint">${canA(a)?"Tap a box for each piece you bend. Same part on both trucks = one line with the total. Tap the picture for the flat pattern.":"Look only - this task is assigned to "+E(a.who||"someone else")+"."}</div>
    <div class="gbls">${listOnly(a,G)}</div>`;
}
function boxes(jid,tid){ return [...document.querySelectorAll(`.gbl:not(.gcb)[data-gj="${CSS.escape(jid)}"][data-gt="${CSS.escape(tid)}"]`)]; }
// keep the search box (and the keyboard) where it is - only the numbers, chips and list are redrawn
function redraw(jid,tid,a){ const G=groups(a), f=fs(a); boxes(jid,tid).forEach(b=>{ b.__a=a;
  if(!b.querySelector(".gbls")){ b.innerHTML=inner(a); return; }
  b.querySelector(".gbhd").innerHTML=head(a,G); b.querySelector(".gbchips").innerHTML=chips(a,G); b.querySelector(".gbls").innerHTML=listOnly(a,G);
  const i=b.querySelector(".gbq"); if(i&&document.activeElement!==i&&i.value!==f.q) i.value=f.q; const x=b.querySelector(".gbqx"); if(x) x.hidden=!f.q; }); }
async function hydrate(){
  const els=[...document.querySelectorAll(".gbl:not([data-h]):not(.gcb)")]; if(!els.length) return;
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
  const stale=[...document.querySelectorAll(".gbl[data-h]:not(.gcb)")].filter(el=>el.isConnected&&!el.querySelector(".gbh")); if(stale.length){ stale.forEach(el=>el.removeAttribute("data-h")); setTimeout(run,400); } }
new MutationObserver(()=>{ if(document.querySelector(".gbl:not([data-h]):not(.gcb)")) soon(); }).observe(document.body,{childList:true,subtree:true});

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
/* set a whole line (one part, maybe on both trucks) to n bent: add to the first truck still short, take off the last truck first */
async function setGroup(jid,tid,a,gi,n){
  const g=groups(a)[gi]; if(!g) return;
  if(preview()){ toast("Preview - nothing is saved."); return; }
  if(!canA(a)){ toast("Only "+(a.who||"the person on it")+" or Kyle can change this one."); return; }
  n=Math.max(0,Math.min(g.q,n)); let d=n-g.g; if(!d) return;
  if(n>=g.q&&fs(a).show==="todo") (STICK[a.id]||(STICK[a.id]=new Set())).add(g.k);   // stays on "To bend" until the filter changes, so it doesn't jump away under his thumb
  if(d>0){ for(const x of g.m){ if(!x.r||d<=0) continue; const b=bent(x.r), add=Math.min((x.r.qty||0)-b,d); if(add>0){ await setBent(jid,tid,a,x.p,b+add); d-=add; } } }
  else { for(const x of [...g.m].reverse()){ if(!x.r||d>=0) continue; const b=bent(x.r), take=Math.min(b,-d); if(take>0){ await setBent(jid,tid,a,x.p,b-take); d+=take; } } }
  redraw(jid,tid,a);
}
const boxOf=t=>{ const box=t.closest(".gbl"); const jid=box.dataset.gj, tid=box.dataset.gt, a=findTask(jid,tid)||box.__a; return {box,jid,tid,a}; };
document.addEventListener("input",e=>{ const i=e.target; if(!i.classList||!i.classList.contains("gbq")||!i.closest(".gbl:not(.gcb)")) return;
  const {jid,tid,a}=boxOf(i); if(!a) return; fs(a).q=i.value; delete STICK[a.id]; redraw(jid,tid,a); },true);
document.addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("gbq")){ e.preventDefault(); e.target.blur(); } },true);   // Enter = hide the keyboard so the list shows
document.addEventListener("click",async e=>{
  const t=e.target.closest&&e.target.closest(".gbl:not(.gcb) [data-pc],.gbl:not(.gcb) [data-pm],.gbl:not(.gcb) [data-fv],.gbl:not(.gcb) [data-pdf],.gbl:not(.gcb) [data-scan],.gbl:not(.gcb) [data-fs],.gbl:not(.gcb) [data-fm],.gbl:not(.gcb) [data-fclr],.gbl:not(.gcb) [data-s3d],.gbl:not(.gcb) [data-prob]"); if(!t||t.disabled) return;
  const {box,jid,tid,a}=boxOf(t); if(!a) return;
  e.preventDefault(); e.stopPropagation();
  if(t.dataset.fs){ fs(a).show=t.dataset.fs; delete STICK[a.id]; redraw(jid,tid,a); return; }
  if(t.dataset.fm!=null){ fs(a).mat=t.dataset.fm; delete STICK[a.id]; redraw(jid,tid,a); return; }
  if(t.dataset.fclr){ const f=fs(a); f.q=""; if(t.dataset.fclr!=="q"){ f.show="all"; f.mat=""; } delete STICK[a.id]; box.querySelectorAll(".gbq").forEach(i=>i.value=""); redraw(jid,tid,a); return; }
  const G=groups(a);
  if(t.dataset.s3d!=null){ const g=G[+t.dataset.s3d]; if(!g) return; const x=g.m[0];
    if(window.gvcShowOnTruck) window.gvcShowOnTruck(x.p.job_no,g.m.filter(y=>y.p.job_no===x.p.job_no).map(y=>y.p.part_no),x.p.part_no); else toast("The 3D viewer isn't loaded - restart the app.");
    return; }
  if(t.dataset.prob!=null){ const g=G[+t.dataset.prob]; if(g) problemSheet(g,a); return; }
  if(t.dataset.scan){   // same camera scanner as the count sheet (it has "⌨ Type it" for numbers it can't read): +1 bent on that line
    const L=G.map((g,gi)=>({g,gi})).filter(x=>x.g.r);
    window.gvcScan({title:"Scan a part you bent",
      items:L.map(({g,gi})=>({id:String(gi),keys:g.m.map(x=>x.p.part_no),label:g.m.map(x=>x.p.part_no).join(" + ")})),
      info:id=>{ const g=groups(a)[+id], r=g.r, F=r.dxf_path&&FL[r.dxf_path];
        return {label:[...new Set(g.m.map(x=>x.p.b).filter(Boolean))].map(b=>b+" · ").join("")+g.m.map(x=>x.p.part_no).join(" + "),
          sub:[r.name&&r.name!==r.part_no?r.name:"",r.material,g.m.length>1?g.m.map(x=>x.r.job_no+" "+bent(x.r)+"/"+(x.r.qty||0)).join(" · "):"",...g.m.map(x=>x.p.note)].filter(Boolean).join(" · "),
          got:g.g,qty:g.q,img:F?"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(F.x.thumb):(URLS[r.thumb_path]||"")}; },
      act:(id,op)=>{ const g=groups(a)[+id]; setGroup(jid,tid,a,+id,op==="all"?g.q:g.g+(op==="-1"?-1:1)); },
      onClose:()=>redraw(jid,tid,a)});
    return; }
  if(t.dataset.pc){ const [gi,k]=t.dataset.pc.split("|").map(Number); const g=G[gi]; if(!g) return; await setGroup(jid,tid,a,gi,g.g>=k+1?k:k+1); return; }
  if(t.dataset.pm){ const [gi,d]=t.dataset.pm.split("|").map(Number); const g=G[gi]; if(!g) return; await setGroup(jid,tid,a,gi,g.g+d); return; }
  const gi=+(t.dataset.fv??t.dataset.pdf); const g=G[gi]; if(!g||!g.r) return; const r=g.r, pr=(g.m.find(x=>x.r&&x.r.pdf_path)||g.m[0]).r;
  const openPdf=()=>{ if(!pr.pdf_path) return; if(typeof viewDrawing==="function"){ document.body.classList.add("dlgtop"); viewDrawing(URLS[pr.thumb_path]||"data:image/gif;base64,R0lGODlhAQABAAAAACw=","Bend drawing - "+pr.part_no,false,URLS[pr.pdf_path]); } else window.open(URLS[pr.pdf_path],"_blank"); };
  if(t.dataset.pdf!=null){ openPdf(); return; }
  const F=await flat(r);
  if(!F||!window.gvcFlat){ openPdf(); return; }
  const bs=[...new Set(g.m.map(x=>x.p.b).filter(Boolean))];
  window.gvcFlat.view({title:bs.map(b=>b+" · ").join("")+g.m.map(x=>x.r.part_no).join(" + "),sub:[r.name&&r.name!==r.part_no?r.name:"",...g.m.map(x=>x.p.note)].filter(Boolean).join(" · "),mat:r.material,svg:F.x.svg,W:F.x.W,H:F.x.H,z:10120,
    count:canA(a)?{qty:g.q,got:()=>(groups(a)[gi]||g).g,set:n=>{ setGroup(jid,tid,a,gi,n); }}:null,
    actions:pr.pdf_path?[{label:"Bend drawing",cls:"re",why:"draw"}]:null,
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
/* ---------- Count & bend in one list (Kyle, Dec 8) ----------
   Aaron had to count the Grandview parts on one screen (the order's count sheet) and bend on another (this task's bend list);
   switching between them was a pain and nothing got counted. A task with both a.count and a.parts now shows ONE list of
   everything on the order: the parts to bend first (B1, B2…) with a COUNT row and a BENT row of boxes, then the flat parts
   with just COUNT. Counts save to the same gvc_counts row Kyle's count sheet uses (confirmed by whoever ticked), bends to
   gvc_job_parts.bent_qty like before. Kyle still marks the order received from his count sheet. */
const CS={};        // "job_id|sup_id" -> {row, items}
const ck=(j,s)=>j+"|"+s;
const jobsArr=()=>(typeof jobs!=="undefined"&&Array.isArray(jobs))?jobs:[];
const jobNoOf=jid=>{ const j=jobsArr().find(x=>x.id===jid); return j&&window.jobNum?window.jobNum(j.name):""; };
let cbF={};          // per task: "" all | "bend" | "flat"
async function loadCounts(a){
  for(const c of a.count||[]){ const r=await sb.from("gvc_counts").select("*").eq("job_id",c.job_id).eq("sup_id",c.sup_id).maybeSingle(); CS[ck(c.job_id,c.sup_id)]={row:r.data||null,items:(r.data&&r.data.items)||[]}; } }
/* one row per piece of the order; the bend list's parts first */
function cbRows(a){
  const out=[], seen=new Set();
  const sets=(a.count||[]).map(c=>({c,S:CS[ck(c.job_id,c.sup_id)],jn:jobNoOf(c.job_id)}));
  const findIt=(jn,pn)=>{ for(const x of sets){ if(x.jn===jn&&x.S){ const it=x.S.items.find(i=>i.part_no===pn&&!i.skip); if(it) return {set:x,it}; } } return null; };
  (a.parts||[]).forEach((p,i)=>{ const f=findIt(p.job_no,p.part_no); out.push({p,i,bend:true,set:f&&f.set,it:f&&f.it}); if(f) seen.add(f.set.c.sup_id+"|"+f.it.k); });
  sets.forEach(x=>{ if(!x.S) return; x.S.items.forEach(it=>{ if(it.skip||seen.has(x.c.sup_id+"|"+it.k)) return; out.push({p:{job_no:x.jn,part_no:it.part_no||it.name},bend:false,set:x,it}); }); });
  return out;
}
const cgot=it=>Math.min(it&&it.got||0,it&&it.qty||0);
// what to show as counted: what was counted, or what's bent if that's more (a bent piece is here)
const cshow=R=>{ const r=ROWS[key(R.p.job_no,R.p.part_no)]; return Math.min(Math.max(cgot(R.it),R.bend&&r?bent(r):0),R.it?R.it.qty||0:0); };
function cbRow(R,k,a){
  const r=ROWS[key(R.p.job_no,R.p.part_no)], it=R.it, q=it?it.qty||0:(r&&r.qty)||0, c=it?cshow(R):0, g=bent(r), F=r&&r.dxf_path&&FL[r.dxf_path];
  const cDone=it&&q>0&&c>=q, bDone=!R.bend||(q>0&&g>=(r&&r.qty||q));
  const al=/alum|5052|6061/i.test((r&&r.material)||(it&&it.mat)||"");
  const pic=F?F.x.thumb:(r&&r.thumb_path&&URLS[r.thumb_path]?`<img src="${E(URLS[r.thumb_path])}" alt="">`:"…");
  const boxes=(kind,n,max)=>max<=24?Array.from({length:max},(_,b)=>`<button type="button" class="pc ${kind} ${b<n?"on":""}" data-cb="${kind}|${k}|${b}" ${canA(a)?"":"disabled"} aria-label="${kind==="c"?"Counted":"Bent"} piece ${b+1}">✓</button>`).join("")
    :(canA(a)?`<button type="button" class="dw" data-cm="${kind}|${k}|-1">−</button><b class="gcbn">${n} / ${max}</b><button type="button" class="dw" data-cm="${kind}|${k}|1">+ 1</button>`:`<b class="gcbn">${n} / ${max}</b>`);
  return `<div class="gbi gcbi ${cDone&&bDone?"full":c||g?"part":""}">
    <button type="button" class="gbt" data-cfv="${k}" aria-label="Flat pattern ${E(R.p.part_no)}">${pic}</button>
    <div><div class="gbn"><span>${R.p.b?`<span class="gbb">${E(R.p.b)}</span>`:""}${E(R.p.part_no)}</span><span class="q">× ${q}</span></div>
      <div class="gbm"><span class="gbmat ${al?"al":""}">${E((r&&r.material)||(it&&it.mat)||"")}</span>${E((r&&r.name&&r.name!==r.part_no?r.name:"")||(it&&it.name)||"")}${R.bend&&r&&r.bends?` · ${r.bends} bend${r.bends>1?"s":""}`:R.bend||!(a.parts||[]).length?"":" · flat"}</div>
      ${R.p.note?`<div class="gbno">${E(R.p.note)}</div>`:""}
      ${it?`<div class="gcbl"><span class="gcbk ${cDone?"ok":""}">COUNT ${c}/${q}</span><span class="gbx">${boxes("c",c,q)}</span></div>`:`<div class="gbno">Not on the order's count sheet</div>`}
      ${R.bend&&r?`<div class="gcbl"><span class="gcbk b ${g>=(r.qty||0)&&r.qty?"ok":""}">BENT ${g}/${r.qty||0}</span><span class="gbx">${boxes("b",g,r.qty||0)}${r.pdf_path?`<button type="button" class="dw" data-cpdf="${k}">Bend drawing</button>`:""}</span></div>`:""}
    </div></div>`;
}
function cbInner(jid,a){
  const L=cbRows(a), f=cbF[a.id]||"";
  const cnt=L.filter(R=>R.it), pcs=cnt.reduce((s,R)=>s+(R.it.qty||0),0), got=cnt.reduce((s,R)=>s+cshow(R),0);
  const bl=L.filter(R=>R.bend).map(R=>ROWS[key(R.p.job_no,R.p.part_no)]).filter(Boolean), bp=bl.reduce((s,r)=>s+(r.qty||0),0), bg=bl.reduce((s,r)=>s+bent(r),0);
  const vis=L.map((R,k)=>({R,k})).filter(({R})=>!f||(f==="bend"?R.bend:!R.bend));
  const allC=pcs>0&&got>=pcs;
  const sv=SAVE[a.id]||{};
  const status=bp&&bg>=bp&&!allC?`Bending done · ${pcs-got} pcs left to count`:allC&&(!bp||bg>=bp)?"":pcs-got?`${pcs-got} pcs left to count${bp&&bg<bp?` · ${bp-bg} left to bend`:""}`:bp&&bg<bp?`${bp-bg} pcs left to bend`:"";
  return `${status?`<div class="gcbst">${status}</div>`:""}<div class="gcbsv ${sv.s||""}">${sv.s==="saving"?"Saving…":sv.s==="saved"?"✓ Saved":sv.s==="failed"?"⚠ Couldn't save"+(sv.m?" - "+E(sv.m):""):""}</div>
    <div class="gcbhd"><div><span>Counted</span><b class="${allC?"ok":""}">${got} of ${pcs} pcs</b><div class="gbbar"><i style="width:${pcs?Math.round(got/pcs*100):0}%;background:#f5b041"></i></div></div>
      ${bp?`<div><span>Bent</span><b class="${bg>=bp?"ok":""}">${bg} of ${bp} pcs</b><div class="gbbar"><i style="width:${Math.round(bg/bp*100)}%"></i></div></div>`:""}</div>
    ${(a.parts||[]).length?`<div class="gcbf">${[["","Everything",L.length],["bend","To bend",L.filter(R=>R.bend).length],["flat","Count only",L.filter(R=>!R.bend).length]].map(([v,t,n])=>`<button type="button" class="${f===v?"on":""}" data-cbf="${v}">${t} <small>${n}</small></button>`).join("")}</div>`:""}
    <div class="gbtools">${window.gvcScan&&canA(a)?`<button type="button" class="gbscan" data-cscan="1">📷 Scan to count</button>`:""}${canA(a)?"":`<span class="gbm">Look only - this task is assigned to ${E(a.who||"someone else")}.</span>`}</div>
    ${allC?`<div class="gcbok">✓ Everything on the order is counted - Kyle marks it received.</div>`:""}
    ${vis.map(({R,k})=>cbRow(R,k,a)).join("")}`;
}
function cbBoxes(jid,tid){ return [...document.querySelectorAll(`.gcb[data-gj="${CSS.escape(jid)}"][data-gt="${CSS.escape(tid)}"]`)]; }
function cbRedraw(jid,tid,a){ cbBoxes(jid,tid).forEach(b=>{ b.__a=a; b.innerHTML=cbInner(jid,a); }); }
async function cbHydrate(){
  for(const el of [...document.querySelectorAll(".gcb:not([data-h])")]){
    el.setAttribute("data-h","1");
    const jid=el.dataset.gj, tid=el.dataset.gt, a=findTask(jid,tid)||el.__a; if(!a) continue; el.__a=a;
    try{ await loadCounts(a);
      if(!(a.parts||[]).length&&!(a.count||[]).some(c=>{ const S=CS[ck(c.job_id,c.sup_id)]; return S&&S.items.length; })){ el.innerHTML=countBtns(a)||`<div class="gbno">Nothing to count against yet - ask Kyle.</div>`; continue; }
      const L=cbRows(a); await load(L.map(R=>R.p).filter(p=>p.job_no&&p.part_no)); cbRedraw(jid,tid,a);
      for(const R of L){ const r=ROWS[key(R.p.job_no,R.p.part_no)]; if(r&&r.dxf_path&&!FL[r.dxf_path]){ await flat(r); } } cbRedraw(jid,tid,a);
    }catch(e){ console.warn("count & bend",e); el.innerHTML=`<div class="gbno">Couldn't load the parts - close and open the task again.</div>`; }
  }
}
let cbT=null; new MutationObserver(()=>{ if(document.querySelector(".gcb:not([data-h])")){ clearTimeout(cbT); cbT=setTimeout(cbHydrate,30); } }).observe(document.body,{childList:true,subtree:true});
/* save one count: same row + version check as the count sheet; if someone else saved first, take theirs and put this part's count on top */
/* save state shown in the list header: Saving… / Saved / Couldn't save (ChatGPT review, Dec 8) */
const SAVE={};   // task id -> {s:"saving"|"saved"|"failed", m}
function saveSt(a,st,m){ SAVE[a.id]={s:st,m:m||""}; document.querySelectorAll(`.gcb[data-gt="${CSS.escape(a.id)}"] .gcbsv`).forEach(el=>{ el.className="gcbsv "+st; el.textContent=st==="saving"?"Saving…":st==="saved"?"✓ Saved":"⚠ Couldn't save"+(m?" - "+m:""); }); }
/* save one count: same row + version check as the count sheet. If someone else saved first and changed THIS part,
   their count stays and you're told - your number is never written over theirs (ChatGPT review, Dec 8).
   If they changed other parts, yours is put on top of their copy and saved. */
async function setCount(jid,tid,a,R,n){
  { const r=ROWS[key(R.p.job_no,R.p.part_no)]; if(R.bend&&r&&n<bent(r)){ toast(`${bent(r)} already bent - the count can't go below that.`); n=bent(r); } }
  if(preview()){ toast("Preview - nothing is saved."); return; }
  if(!canA(a)){ toast("Only "+(a.who||"the person on it")+" or Kyle can change this one."); return; }
  const S=R.set.S, it=R.it, q=it.qty||0; n=Math.max(0,Math.min(q,n));
  const conf={n,by:me(),at:new Date().toISOString(),from:"task"}; const was={got:it.got||0,conf:it.conf};
  it.got=n; it.conf=conf; cbRedraw(jid,tid,a); saveSt(a,"saving");
  for(let t=0;t<4;t++){
    const now=new Date().toISOString();
    const u=S.row&&S.row.updated_at?await sb.from("gvc_counts").update({items:S.items,updated_at:now}).eq("job_id",R.set.c.job_id).eq("sup_id",R.set.c.sup_id).eq("updated_at",S.row.updated_at).select().maybeSingle()
      :await sb.from("gvc_counts").insert({job_id:R.set.c.job_id,sup_id:R.set.c.sup_id,items:S.items,updated_at:now}).select().maybeSingle();
    if(!u.error&&u.data){ S.row=u.data; saveSt(a,"saved"); return; }
    if(u.error&&!/duplicate key/i.test(u.error.message||"")){ it.got=was.got; it.conf=was.conf; cbRedraw(jid,tid,a); saveSt(a,"failed",u.error.message); return; }
    const cur=await sb.from("gvc_counts").select("*").eq("job_id",R.set.c.job_id).eq("sup_id",R.set.c.sup_id).maybeSingle();
    if(cur.error){ it.got=was.got; it.conf=was.conf; cbRedraw(jid,tid,a); saveSt(a,"failed",cur.error.message); return; }
    S.row=cur.data; S.items=(cur.data&&cur.data.items)||S.items;
    const theirs=S.items.find(i=>i.k===it.k);
    if(theirs&&(theirs.got||0)!==was.got){   // someone else counted this same part meanwhile: keep theirs, tell this person
      R.it=theirs; cbRedraw(jid,tid,a); saveSt(a,"failed","someone else counted it");
      toast(`${(theirs.conf&&theirs.conf.by)||"Someone else"} just counted ${R.p.part_no}: ${theirs.got||0} of ${theirs.qty||0}. Yours wasn't saved - tap again if it's different.`); return; }
    if(theirs){ theirs.got=n; theirs.conf=conf; R.it=theirs; }
  }
  saveSt(a,"failed","the count kept changing - try again");
}
document.addEventListener("click",async e=>{
  const t=e.target.closest&&e.target.closest(".gcb [data-cb],.gcb [data-cm],.gcb [data-cbf],.gcb [data-cfv],.gcb [data-cpdf],.gcb [data-cscan]"); if(!t||t.disabled) return;
  const box=t.closest(".gcb"); const jid=box.dataset.gj, tid=box.dataset.gt, a=findTask(jid,tid)||box.__a; if(!a) return;
  e.preventDefault(); e.stopPropagation();
  const L=cbRows(a);
  if(t.dataset.cbf!=null){ cbF[a.id]=t.dataset.cbf; cbRedraw(jid,tid,a); return; }
  const setB=async(R,n)=>{ if(R.p.b==null&&!R.bend) return; await setBent(jid,tid,a,R.p,n);
    // a bent piece is obviously here - count it too (Kyle, Dec 8)
    const r=ROWS[key(R.p.job_no,R.p.part_no)]; if(R.it&&r&&bent(r)>cgot(R.it)) await setCount(jid,tid,a,R,bent(r));
    cbRedraw(jid,tid,a); };
  if(t.dataset.cb){ const [kind,k,b]=t.dataset.cb.split("|"); const R=L[+k]; if(!R) return; const bi=+b;
    if(kind==="c"){ const c=cshow(R); await setCount(jid,tid,a,R,c>=bi+1?bi:bi+1); }
    else { const r=ROWS[key(R.p.job_no,R.p.part_no)]; const g=bent(r); await setB(R,g>=bi+1?bi:bi+1); }
    return; }
  if(t.dataset.cm){ const [kind,k,d]=t.dataset.cm.split("|"); const R=L[+k]; if(!R) return;
    if(kind==="c") await setCount(jid,tid,a,R,cshow(R)+(+d)); else await setB(R,bent(ROWS[key(R.p.job_no,R.p.part_no)])+(+d)); return; }
  if(t.dataset.cscan){
    const C=L.map((R,k)=>({R,k})).filter(x=>x.R.it);
    window.gvcScan({title:"Scan a part to count it",
      items:C.map(({R,k})=>({id:String(k),keys:[R.p.part_no],label:R.p.part_no})),
      info:id=>{ const R=L[+id], r=ROWS[key(R.p.job_no,R.p.part_no)], F=r&&r.dxf_path&&FL[r.dxf_path];
        return {label:(R.p.b?R.p.b+" · ":"")+R.p.part_no,sub:[(r&&r.name)||R.it.name,(r&&r.material)||R.it.mat,R.bend?"bend this one":"",R.p.note].filter(Boolean).join(" · "),got:cgot(R.it),qty:R.it.qty||0,img:F?"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(F.x.thumb):((r&&URLS[r.thumb_path])||"")}; },
      act:(id,op)=>{ const R=L[+id]; setCount(jid,tid,a,R,op==="all"?(R.it.qty||0):cgot(R.it)+(op==="-1"?-1:1)); },
      onClose:()=>cbRedraw(jid,tid,a)});
    return; }
  const R=L[+(t.dataset.cfv??t.dataset.cpdf)]; if(!R) return; const r=ROWS[key(R.p.job_no,R.p.part_no)];
  const openPdf=()=>{ if(!r||!r.pdf_path) return; if(typeof viewDrawing==="function"){ document.body.classList.add("dlgtop"); viewDrawing(URLS[r.thumb_path]||"data:image/gif;base64,R0lGODlhAQABAAAAACw=","Bend drawing - "+r.part_no,false,URLS[r.pdf_path]); } else window.open(URLS[r.pdf_path],"_blank"); };
  if(t.dataset.cpdf!=null){ openPdf(); return; }
  const F=r&&await flat(r); if(!F||!window.gvcFlat){ openPdf(); return; }
  // the big flat view counts the part (bend parts: the bend boxes stay on the list)
  window.gvcFlat.view({title:(R.p.b?R.p.b+" · ":"")+r.part_no,sub:[r.name&&r.name!==r.part_no?r.name:"",R.bend?"bend this one":"flat",R.p.note||""].filter(Boolean).join(" · "),mat:r.material,svg:F.x.svg,W:F.x.W,H:F.x.H,z:10120,
    count:R.it&&canA(a)?{qty:R.it.qty||0,got:()=>cgot(R.it),set:n=>{ setCount(jid,tid,a,R,n); }}:null,
    actions:r.pdf_path?[{label:"Bend drawing",cls:"re",why:"draw"}]:null,
    onClose:why=>{ if(why==="draw") openPdf(); cbRedraw(jid,tid,a); }});
},true);
const cbCss=document.createElement("style"); cbCss.textContent=`
.gcb{margin-top:12px}.gcb .gcbhd{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}
.gcb .gcbhd span{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#9aa0a8)}.gcb .gcbhd b{font-size:16px}.gcb .gcbhd b.ok{color:#3ad06b}
.gcb .gcbf{display:flex;gap:6px;margin:10px 0 2px;flex-wrap:wrap}.gcb .gcbf button{min-height:40px;border-radius:999px;border:1px solid #3a3e45;background:transparent;color:inherit;font:600 14px Arial,sans-serif;padding:0 14px;cursor:pointer}
.gcb .gcbf button.on{background:#eef0f3;color:#0b0d10;border-color:#eef0f3}.gcb .gcbf small{opacity:.7}
.gcb .gcbl{display:flex;align-items:center;gap:8px;margin-top:7px;flex-wrap:wrap}.gcb .gcbl .gbx{margin-top:0;flex:1}
.gcb .gcbk{flex:0 0 86px;font:800 12px Arial,sans-serif;letter-spacing:.04em;color:#f5b041}.gcb .gcbk.b{color:#9fd3ff}.gcb .gcbk.ok{color:#3ad06b}
.gcb .gbx button.pc.c.on{background:#f5b041;border-color:#f5b041;color:#1a1204}
.gcb .gcbn{font:700 15px Arial,sans-serif;min-width:54px;text-align:center}
.gcb .gcbok{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(58,208,107,.5);background:rgba(58,208,107,.1);color:#7ff0a8;font-weight:700}
.gcb .gcbst{font:700 15px Arial,sans-serif;color:#ffd28a;margin-bottom:6px}
.gcb .gcbsv{font:600 12.5px Arial,sans-serif;min-height:16px;color:var(--muted,#9aa0a8)}.gcb .gcbsv.saved{color:#3ad06b}.gcb .gcbsv.failed{color:#ff6b5e}
@media (max-width:520px){ .gcb .gcbk{flex-basis:100%} }`; document.head.appendChild(cbCss);
const cbHtml=(jid,a)=>`<div class="gbl gcb" data-gj="${E(jid)}" data-gt="${E(a.id)}" data-h-skip="1"><div class="gbm">Loading the parts…</div></div>`;
window.gvcBendList={ html:(jid,a)=>listHtml(jid,a), extras:(jid,a)=>{ if(Array.isArray(a&&a.count)&&a.count.length) return cbHtml(jid,a);   // count (+ bend): one list in the task   // count + bend: one list (Dec 8)
    const c=countBtns(a), l=listHtml(jid,a); return c||l?`<div class="gbx2">${c}${l}</div>`:""; },
  mine, has:a=>!!(a&&((Array.isArray(a.parts)&&a.parts.length)||(Array.isArray(a.count)&&a.count.length))),
  refresh:()=>{ Object.keys(ROWS).forEach(k=>delete ROWS[k]); document.querySelectorAll(".gbl[data-h]").forEach(el=>el.removeAttribute("data-h")); soon(); cbHydrate(); } };
})();

/* a bend drawing opened from a board task (Kyle, Dec 8): it opened behind the task. Lift the drawing pop-up over the task while it's open. */
(()=>{ const st=document.createElement("style"); st.textContent=`body.dlgtop #scrim{z-index:10150!important}`; document.head.appendChild(st);
  const sc=document.getElementById("scrim"); if(sc) new MutationObserver(()=>{ if(!sc.classList.contains("on")) document.body.classList.remove("dlgtop"); }).observe(sc,{attributes:true,attributeFilter:["class"]}); })();
