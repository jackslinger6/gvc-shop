/* ---------- Week planner (Crew tab → Week) ----------
   Plan lives in Supabase table gvc_plan (row "main"):
   { sched:{person:{"YYYY-MM-DD":[taskKey,...]}}, off:{person:[dates]}, extra:{id:{name,job,h,who,done,at,errand}},
     hours:{taskKey:h}, needs:{taskKey:[taskKey]}, start:8 }
   Job tasks are "j:<jobId>:<taskId>" (who/status stay on the job); planner-only tasks are "x:<id>". */
(()=>{
const PCOL=window.JOB_COLORS||["#2f8ff0","#ff8a2a","#3ad06b","#e04fa0","#9b4dff","#22c3e6","#e5483b","#c9a46a"];
const ERR_C="#f5b041";
const BLANK=()=>({sched:{},off:{},extra:{},hours:{},needs:{},start:8});
let plan=BLANK(), planLoaded=false, planLoading=false, planCh=null;
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let view=lsGet("gvc_crew_view")||"week", wk=0, weeks=+(lsGet("gvc_wk_n")||1), weekend=lsGet("gvc_wk_we")==="1", sel=null, msg="";

const css=document.createElement("style");
css.textContent=`
#crewBar{display:flex;gap:6px;margin-top:12px}
.wkv .pdid{margin-top:6px;padding:6px 7px;border-radius:8px;border:1px dashed rgba(58,208,107,.45);background:rgba(58,208,107,.06);font-size:12px;line-height:1.35}
.wkv .pdid.none{border-color:var(--line);background:none;color:var(--dim);font-style:italic}
.wkv .pdid .pdh{font-weight:700;color:#7fe3a1;font-size:11px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:2px}
.wkv .pdid .pdr{margin-top:3px}.wkv .pdid .pdr span{color:var(--muted)}.wkv .pdid .pdr small{display:block;color:var(--dim)}.wkv .pdid .pdr i{display:block;color:#cfd5dc}
.wkv .pdid .pdm{margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,.06);color:var(--muted)}
#crewBar button.on{border-color:var(--orange);color:#fff}
.wkv{margin-top:10px;user-select:none;-webkit-user-select:none;position:relative}
.wkv .pbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0;font-size:13px}
.wkv .pbar input[type=text]{flex:1;min-width:150px;width:auto}
.wkv .pbar select{width:auto}
.wkv .pbar.hid{display:none}
/* phone: the week controls sit on one quiet row that scrolls sideways, not three rows of big buttons (Kyle, Nov 9) */
@media (max-width:700px){ .wkv .pbar.ptop{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:5px;padding-bottom:2px}
  .wkv .pbar.ptop::-webkit-scrollbar{display:none}
  .wkv .pbar.ptop .btn{padding:5px 9px;font-size:12.5px;white-space:nowrap;flex:none;min-height:0}
  .wkv .pbar.ptop .prng{white-space:nowrap;font-size:12.5px;margin:0 4px!important}
  .wkv .pbar.ptop>span[style*="flex:1"]{display:none}
  .wkv .pbar.ptop .lbl{white-space:nowrap;font-size:12px;color:var(--muted)} .wkv .pbar.ptop select{flex:none;padding:4px 6px} }
.wkv .pbar input,.wkv .pbar select{font:inherit;font-size:13px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 8px}
.wkv .lbl{font-size:12px;color:var(--muted)}
.wkv .plbl{width:84px;font-size:12px;color:var(--muted)}
.wkv .pmsg{font-size:12.5px;color:#ffd28a;min-height:18px;margin:4px 0}
.wkv .palert{border:1px solid #5c2a26;background:#2a1513;color:#ffb3ab;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:13px}
.wkv .palert .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.wkv .ppool{display:flex;flex-wrap:wrap;gap:6px;padding:8px;border-radius:8px;background:rgba(0,0,0,.3);border:1px solid var(--line);min-height:42px}
.wkv .ppool{flex-direction:column;align-items:stretch}
.wkv .ppool .pblk{margin:0;max-width:240px}
.wkv .pgrp{border-bottom:1px solid rgba(255,255,255,.06);padding-bottom:6px}
.wkv .pgrp:last-child{border-bottom:0;padding-bottom:0}
.wkv .pgh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px;margin-bottom:5px}
.wkv .pgh .dot{width:9px;height:9px;border-radius:2px;display:inline-block}
.wkv .pgl{display:flex;flex-wrap:wrap;gap:6px}
.wkv .pblk.nr{opacity:.5;border-left-style:dotted}
.wkv .pwrap{overflow-x:auto;margin-top:8px}
.wkv table.pg{width:100%;min-width:640px;border-collapse:separate;border-spacing:4px;table-layout:fixed}
.wkv table.pg th{font-family:var(--font-display);font-weight:500;letter-spacing:.04em;font-size:13px;color:var(--muted);text-align:left;padding:2px 4px}
.wkv table.pg th.day{font-family:Inter,sans-serif;font-size:12px;vertical-align:top;padding-top:8px;width:80px}
.wkv table.pg th.day.today{color:#ffd28a}
.wkv table.pg td{vertical-align:top;background:rgba(0,0,0,.28);border:1px solid var(--line);border-radius:8px;padding:4px;height:86px}
.wkv table.pg td.off{background:repeating-linear-gradient(45deg,rgba(0,0,0,.25) 0 6px,rgba(255,255,255,.04) 6px 12px)}
.wkv table.pg td.hot,.wkv .ppool.hot{outline:2px dashed var(--orange)}
.wkv .ld{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted);margin-bottom:3px}
.wkv .ld.over{color:#ff9b91}
.wkv .pest{display:inline-block;font-size:11.5px;font-weight:600;color:#f5b041;border:1px dashed rgba(245,176,65,.6);border-radius:5px;padding:0 4px;margin-left:4px;line-height:1.5;vertical-align:1px}
.wkv .ld button{background:none;border:0;color:var(--dim);cursor:pointer;font-size:11px;padding:0 2px}
.wkv .ld button:hover{color:var(--text)}
.wkv .pblk{background:rgba(255,255,255,.06);border-radius:5px;padding:3px 6px;margin-bottom:3px;line-height:1.25;overflow:hidden;font-size:12.5px;cursor:grab;touch-action:none;background:color-mix(in srgb,var(--c) 18%,transparent);border-left:3px solid var(--c);color:var(--text)}
.wkv .pblk small{display:block;color:var(--muted);font-size:12px;line-height:1.3}
.wkv .pblk small.pleft{color:#ffd28a}
.wkv .pnsh{margin:12px 0 6px}.wkv .pnsh b{font-size:14px}.wkv .pnsh .lbl{display:block;font-size:12.5px;line-height:1.4;margin-top:2px;max-width:760px}
.wkv .pleftn{font-size:12px;color:#ffd28a;border:1px solid rgba(245,176,65,.5);border-radius:999px;padding:1px 8px;margin-left:6px}
.wkv .pblk.sel{outline:1.5px solid #fff}
.wkv .pblk.bad{box-shadow:inset 0 0 0 1.5px #e5483b}
.wkv .pblk.done{opacity:.55;filter:grayscale(1);background:#3a3f47!important;color:#c9ced6;text-decoration:line-through;text-decoration-color:rgba(255,255,255,.35)}
.wkv .pblk.fx{border-left-style:dashed}
.wkv .pind{height:3px;background:var(--orange);border-radius:2px;margin:1px 0 3px}
.wkv .pghost{position:absolute;pointer-events:none;opacity:.9;z-index:20;width:150px}
.wkv .psplit{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:12px;align-items:start;margin-top:8px}
.wkv .psplit .pwrap{margin-top:0}
.wkv .ppanel{position:sticky;top:10px;border:1px solid var(--line);border-radius:10px;background:rgba(0,0,0,.3);padding:10px 12px;font-size:13px}
.wkv .pph{font-family:var(--font-display);letter-spacing:.06em;text-transform:uppercase;font-size:13px;color:var(--muted);margin-bottom:6px}
.wkv .pjob{border-radius:6px;padding:5px 7px;margin-bottom:3px;line-height:1.25;font-size:12px;cursor:grab;touch-action:none;background:color-mix(in srgb,var(--c) 22%,transparent);border-left:4px solid var(--c);color:var(--text)}
.wkv .pjob .pjh{display:flex;justify-content:space-between;gap:6px;font-weight:600}
.wkv .pjob .pjn{font-family:var(--font-display);font-weight:500;letter-spacing:.04em;color:#fff;background:var(--c);border-radius:4px;padding:0 4px;font-size:11px}
.wkv .pjob .pjc{color:var(--muted)}
.wkv .pjob small{display:block;color:var(--muted);font-size:10.5px;margin-top:2px}
.wkv .pjob.sel{outline:1.5px solid #fff}.wkv .pjob.bad{box-shadow:inset 0 0 0 1.5px #e5483b}.wkv .pjob.done{opacity:.6;filter:grayscale(1)}
.wkv .pjsub{margin:-1px 0 5px 6px;padding-left:5px;border-left:1px dashed var(--line)}
.wkv .pjrow{display:flex;gap:4px;align-items:flex-start}
.wkv .pjrow .pblk{flex:1;min-width:0}
.wkv .pblk.psub{font-size:11.5px;padding:3px 6px}
.wkv .pck{flex:none;width:20px;height:20px;margin-top:2px;border-radius:5px;border:1.5px solid #5a5f68;background:transparent;color:transparent;font-size:12px;line-height:16px;padding:0;cursor:pointer}
.wkv .pck.on{background:#3ad06b;border-color:#3ad06b;color:#0d1a10}
@media (max-width:1000px){ .wkv .psplit{grid-template-columns:1fr} .wkv .ppanel{position:static} }
.wkv .ppanel .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:7px}
.wkv .ppanel select{font:inherit;font-size:12.5px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 6px;max-width:100%}
.wkv .ppanel b{font-weight:600;min-width:30px;text-align:center}
@media (max-width:600px){
 /* phone (Nov 28 review): keep each person's column readable (~110px) and scroll sideways, with the day column pinned;
    role descriptions are hidden here (tap/hover the name shows it) so names don't overlap */
 .wkv table.pg{min-width:calc(46px + var(--ncrew,6) * 112px);border-spacing:3px}
 .wkv table.pg th.day{width:46px;font-size:11.5px;position:sticky;left:0;z-index:2;background:var(--bg,#0b0c0e)}
 .wkv table.pg th .prole{display:none}
 .wkv table.pg td{padding:3px;height:74px}
 .wkv .pblk{font-size:12px;padding:3px 5px}
 .wkv .pblk small{font-size:11px}
 .wkv .ld{font-size:11.5px}
 .wkv .ppool .pblk{max-width:100%}
}
`;
document.head.appendChild(css);

/* ---------- dates & data ---------- */
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dnum=s=>{const [y,m,d]=s.split("-").map(Number);return Math.round(Date.UTC(y,m-1,d)/86400000);};
const fromIso=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d);};
const dlabel=s=>fromIso(s).toLocaleDateString("en-CA",{weekday:"short",month:"short",day:"numeric"});
function monday(off){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7)+off*7);return d;}
// On Sat/Sun "This week" means the week coming up.
function planMonday(off){const w=new Date().getDay();return monday(off+((w===0||w===6)?1:0));}
function weekDays(){const s=planMonday(wk),o=[];for(let i=0;i<weeks*7;i++){const d=new Date(s);d.setDate(s.getDate()+i);const w=d.getDay();if(!weekend&&(w===0||w===6))continue;o.push(iso(d));}return o;}
const DS=()=>Number(plan.start)||8;
const H=t=>t.h==null?2:Number(t.h);
const nowH=()=>{const n=new Date();return n.getHours()+n.getMinutes()/60-DS();};
function clock(a){let t=DS()+(a%100),h=Math.floor(t+1e-9),m=Math.round((t-h)*60);if(m===60){h++;m=0;}const hh=h>12?h-12:h;return `${hh}:${String(m).padStart(2,"0")}`;}
const fh=x=>`${+Number(x).toFixed(1)}h`;
const isOff=(p,d)=>((plan.off||{})[p]||[]).includes(d);
const jobColor=window.jobColor||(jid=>{const ids=jobs.map(j=>j.id).sort();return PCOL[Math.max(0,ids.indexOf(jid))%PCOL.length];});   // defined in index.html; shared with the To do suggestion cards

let planVer=null, reloadWanted=false;
const sameVer=(a,b)=>!!a&&!!b&&(a===b||new Date(a).getTime()===new Date(b).getTime());
// Typing into a plan/time field? Don't swap the plan out from under it - reload once the field is left.
const typing=()=>{ const a=document.activeElement; return !!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.closest("#board")); };
document.addEventListener("focusout",()=>{ if(reloadWanted) setTimeout(()=>{ if(reloadWanted&&!typing()) loadPlan(); },50); });
async function loadPlan(force){
  if(!db||(planLoading&&!force)) return;
  if(typing()&&!force){ reloadWanted=true; return; }
  reloadWanted=false; planLoading=true;
  try{
    const {data,error}=await sb.from("gvc_plan").select("data,updated_at").eq("id","main").maybeSingle();
    if(error||!data){ return; }   // failed load: stay "not loaded" so nothing can save a blank plan over the real one
    plan=Object.assign(BLANK(),data.data||{}); planVer=data.updated_at; mc=null;
    planLoaded=true;
    if(!planCh) planCh=sb.channel("gvc_plan").on("postgres_changes",{event:"*",schema:"public",table:"gvc_plan"},p=>{
      // our own save comes back as an event too - skip it, otherwise it would reload over edits made since
      if(p&&p.new&&sameVer(p.new.updated_at,planVer)) return;
      if(!drag&&!saving) loadPlan(); }).subscribe();
  }finally{ planLoading=false; }
  if(cur==="crew"||cur==="todo"||cur==="time") render();
}
setInterval(()=>{ if(db&&!planLoaded) loadPlan(); },800);
// Phone apps lose their live connection in the background - always pick up the latest plan when the app comes back.
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible"&&db&&planLoaded) loadPlan(); });
window.addEventListener("focus",()=>{ if(db&&planLoaded&&!saving) loadPlan(); });
let lastSaveAt=0, saving=false, saveChain=Promise.resolve();
// Saves only if nobody else changed the plan since we loaded it; otherwise reload instead of overwriting their change.
function savePlan(){ if(window.ME&&ME.role==="crew") return Promise.resolve();   /* crew never writes the plan */ saveChain=saveChain.then(doSave,doSave); return saveChain; }
async function doSave(){
  if(!planLoaded||!planVer){ await loadPlan(true); say("Couldn't save yet - the plan hadn't loaded. Loaded it now; redo your last change."); return false; }
  saving=true; lastSaveAt=Date.now();
  try{
    const nv=new Date().toISOString();
    let q=sb.from("gvc_plan").update({data:plan,updated_at:nv}).eq("id","main");
    if(planVer) q=q.eq("updated_at",planVer);
    const {data,error}=await q.select("updated_at");
    if(error){ say("Couldn't save the plan: "+error.message); return false; }
    if(!data||!data.length){ saving=false; await loadPlan(true); say("The plan was changed somewhere else (another device, or Claude). I loaded the latest copy - redo your last change if it's missing."); return false; }
    planVer=data[0].updated_at; mc=null; return true;
  } finally { saving=false; }
}
/* ---------- model ---------- */
// model()+compute() get asked for many times per render (to-dos, planner, My time, chat context). Work it out once
// and reuse it until something changes (any render, plan load/save, or commit clears it).
let mc=null;
/* Dec 8: the hour-by-hour schedule isn't used any more - nothing is "placed" on a day or a time slot, so no screen
   (Today, the phone widget, crew rail, timesheet) shows planned times or assumed 2-hour tasks. Tasks still carry their info. */
function MC(){ if(!mc){ const M=spill(model()); Object.keys(M.S||{}).forEach(p=>{ M.S[p]={}; }); mc={M,R:compute(M)}; } return mc; }
/* What you SEE is spilled: a person's day holds 8 h; the part of a task that doesn't fit carries over to the start of
   their next work day ("k#1", "k#2"... view-only pieces, base = real task). Overtime = drag things off or shorten.
   Saved plan never contains the pieces - edits always start from model(). Shared (2+ people) and fixed-time tasks
   don't split. (Kyle, 2026-11-04) */
const DAYH=8;
function spill(M){
  CREW.forEach(p=>{ const S=M.S[p]; const days=Object.keys(S).sort(); let n=0;
    for(let i=0;i<days.length;i++){ const d=days[i], l=S[d]; let used=0;
      for(let j=0;j<l.length;j++){ const k=l[j], t=M.T[k]; if(!t) continue;
        // a task ticked done still took its time slot (compute() lays it out there), so it still fills the day -
        // counting it as 0 h ran the next task past 4:00 instead of carrying it over (Colton's rack "12:00-8:00", Nov 10)
        if(t.at!=null){ used+=H(t); continue; }
        if(t.who.length>1){ used+=H(t)/t.who.length; continue; }
        if(t.done){ used+=H(t); continue; }
        const h=H(t); if(used+h<=DAYH+1e-6){ used+=h; continue; }
        const nd=nextWorkDay(p,d); if(!nd) { used+=h; continue; }
        const fit=Math.max(0,DAYH-used), rest=h-fit, base=t.base||k, od=t.od||d, vk=base+"#"+(++n);
        M.T[vk]={...t,key:vk,base,od,h:rest,needs:[],cont:true,full:t.full??h};
        if(fit<0.05){ l.splice(j,1); j--; if(!t.cont) M.T[k]={...t,moved:true}; }
        else { M.T[k]={...t,h:fit,full:t.full??h,split:true}; used=DAYH; }
        (S[nd]=S[nd]||[]).unshift(vk);
        if(!days.includes(nd)){ days.push(nd); days.sort(); } } } });
  return M;
}
const baseK=k=>String(k||"").split("#")[0];
/* What counts as "scheduled" (Nov 19 review: "Everything is scheduled" while Lanes showed open tasks): only a task on
   someone's day TODAY OR LATER. An open task left on a past day isn't scheduled any more - it comes back to Not scheduled
   marked "left on <day>" so it can be put on a new day (dragging it moves it off the old one). */
function schedState(M){ const today=iso(new Date()), now=new Set(), left={};
  CREW.forEach(p=>{ for(const d in M.S[p]) M.S[p][d].forEach(k=>{ const b=baseK(k); if(d>=today) now.add(b); else if(!left[b]||d>left[b]) left[b]=d; }); });
  const pool=Object.values(M.T).filter(t=>!t.done&&!t.cont&&!now.has(t.key)).map(t=>left[t.key]?Object.assign(t,{left:left[t.key]}):t);
  const open=Object.values(M.T).filter(t=>!t.done&&!t.cont);
  return {now,pool,open}; }
function model(){
  const T={};
  // Finished jobs (Done, or archived) keep their tasks on the days they were scheduled, shown as done, so the
  // week still shows what everyone worked on. They never go back in the pool. (Kyle, 2026-11-04)
  const placedKeys=new Set(); Object.values(plan.sched||{}).forEach(pd=>Object.values(pd||{}).forEach(l=>(l||[]).forEach(k=>placedKeys.add(k))));
  const arch=(typeof archivedJobs!=="undefined"&&Array.isArray(archivedJobs))?archivedJobs.filter(a=>!jobs.some(j=>j.id===a.id)):[];
  [...jobs,...arch].forEach(j=>{ const fin=j.stage==="done"||!!j.archived; (j.assemblies||[]).forEach(a=>{ if(!a.id) return; const key="j:"+j.id+":"+a.id;
    if(fin&&!placedKeys.has(key)) return;
    const sx=SIDX[j.stage]??0, stg=STAGES[sx];
    const why=a.status==="bend"?"Waiting on bending":finalLocked(j,a)?"Waits for the other tasks":(stg&&!j.ongoing&&stg.board!=="build"&&!["arrived","recv"].includes(j.stage))?`Parts not in yet (${stg.t})`:"";
    T[key]={key,jid:j.id,aid:a.id,job:j.name,stageIdx:sx,why,name:a.name,ncr:a.ncr||null,h:plan.hours[key]??null,who:whoList(a),needs:(plan.needs[key]||[]).slice(),done:fin||a.status==="done",fin,color:jobColor(j.id)}; }); });
  Object.entries(plan.extra||{}).forEach(([id,x])=>{ const key="x:"+id;
    T[key]={key,xid:id,job:x.job||"Other",name:x.name,h:x.h??null,who:(x.who||[]).slice(),needs:(plan.needs[key]||[]).slice(),done:!!x.done,at:x.at??null,errand:!!x.errand,color:x.errand?ERR_C:"#8e96a3"}; });
  const S={}; CREW.forEach(p=>{ S[p]={}; const src=(plan.sched||{})[p]||{}; for(const d in src){ const l=(src[d]||[]).filter(k=>T[k]&&T[k].who.includes(p)); if(l.length) S[p][d]=l; } });
  return {T,S};
}
const L=(M,p,d)=>(M.S[p][d]=M.S[p][d]||[]);
const dayOf=(M,p,k)=>{for(const d in M.S[p]) if(M.S[p][d].includes(k)) return d; return null;};
const rmK=(M,p,d,k)=>{if(d!=null&&M.S[p][d]) M.S[p][d]=M.S[p][d].filter(x=>x!==k);};
const cloneM=M=>({T:structuredClone(M.T),S:structuredClone(M.S)});

function fixedOf(M,p,d){ return (M.S[p][d]||[]).map(k=>M.T[k]).filter(t=>t.at!=null).map(t=>({k:t.key,s:dnum(d)*100+Number(t.at),e:dnum(d)*100+Number(t.at)+H(t)})).sort((a,b)=>a.s-b.s); }
function advance(s,w,fx){let t=s;for(const f of fx){if(f.e<=t)continue;if(f.s>=t+w)break;if(f.s<=t){t=f.e;continue;}w-=f.s-t;t=f.e;}return t+w;}
function skip(s,fx){fx.forEach(f=>{if(f.s<=s&&s<f.e)s=f.e;});return s;}
function worked(s,F,fx){let w=Math.max(0,F-s);fx.forEach(f=>{const a=Math.max(s,f.s),b=Math.min(F,f.e);if(b>a)w-=b-a;});return Math.max(0,w);}
function compute(M){
  const F={}; let R;
  for(let pass=0;pass<12;pass++){
    R={}; const st={};
    CREW.forEach(p=>{ R[p]={}; for(const d in M.S[p]){ const fx=fixedOf(M,p,d); let c=dnum(d)*100;
      fx.forEach(f=>R[p][f.k]={s:f.s,e:f.e,w:f.e-f.s});
      M.S[p][d].forEach(k=>{ const t=M.T[k]; if(t.at!=null) return; const s=skip(c,fx); let e;
        if(t.who.length<=1) e=advance(s,H(t),fx);
        else { e=F[k]!=null?Math.max(s,F[k]):advance(s,H(t)/t.who.length,fx); (st[k]=st[k]||[]).push({s,fx}); }
        R[p][k]={s,e,w:worked(s,e,fx)}; c=e; }); } });
    let ch=false;
    for(const k in st){ const arr=st[k],h=H(M.T[k]); let lo=Math.min(...arr.map(x=>x.s)),hi=lo+h+60;
      for(let i=0;i<40;i++){const mid=(lo+hi)/2;const w=arr.reduce((a,x)=>a+worked(x.s,mid,x.fx),0);if(w>=h)hi=mid;else lo=mid;}
      if(F[k]==null||Math.abs(F[k]-hi)>1e-4){F[k]=hi;ch=true;} }
    if(!ch) break;
  }
  return R;
}
function conflicts(M,R){
  const out=[];
  for(const k in M.T){ const t=M.T[k]; if(!t.who.length||t.done) continue;
    const placed=t.who.filter(w=>R[w]&&R[w][k]); if(!placed.length) continue;
    t.needs.forEach(pk=>{ const p=M.T[pk]; if(!p||p.done) return;
      const ds=Math.min(...placed.map(w=>R[w][k].s));
      const pp=p.who.filter(w=>R[w]&&R[w][pk]);
      if(!pp.length){ out.push({id:k,pid:pk,ds,pe:null}); return; }
      const pe=Math.max(...pp.map(w=>R[w][pk].e)); if(ds<pe-1e-6) out.push({id:k,pid:pk,ds,pe}); }); }
  return out;
}
function give(M,pk,q,dk){ const p=M.T[pk],dep=M.T[dk]; const d=dayOf(M,dep.who.find(w=>dayOf(M,w,dk)!=null),dk); if(d==null) return;
  p.who.forEach(w=>rmK(M,w,dayOf(M,w,pk),pk)); p.who=[q]; p.at=null; const l=L(M,q,d); if(dep.who.includes(q)) l.splice(l.indexOf(dk),0,pk); else l.push(pk); }
function pushLater(M,dk){ M.T[dk].who.forEach(w=>{ const d=dayOf(M,w,dk); if(d==null) return; const l=M.S[w][d]; l.splice(l.indexOf(dk),1); l.push(dk); }); }
function fixes(M,c){
  const opts=[]; const dep=M.T[c.id]; const d=dayOf(M,dep.who.find(w=>dayOf(M,w,c.id)!=null),c.id);
  const ok=(label,fn)=>{ const M2=cloneM(M); fn(M2); const R2=compute(M2); if(!conflicts(M2,R2).some(x=>x.id===c.id&&x.pid===c.pid)) opts.push({label,fn}); };
  CREW.forEach(q=>{ const p=M.T[c.pid]; if(p.who.length===1&&p.who[0]===q) return; if(isOff(q,d)) return;
    ok(dep.who.includes(q)?`${q} does it first`:`Give it to ${q}`,M2=>give(M2,c.pid,q,c.id)); });
  ok(`Push ${dep.name} later`,M2=>pushLater(M2,c.id));
  return opts;
}

/* ---------- saving ---------- */
async function commit(M2,label,undoable=true){
  const M1=model();
  const byJob={};
  for(const k in M2.T){ const a=M2.T[k],b=M1.T[k]; if(!b||!k.startsWith("j:")) continue;
    if(a.who.join(",")!==b.who.join(",")||a.done!==b.done) (byJob[a.jid]=byJob[a.jid]||[]).push(a); }
  const np=structuredClone(plan); np.sched={}; np.hours={}; np.needs={}; np.extra=np.extra||{};
  CREW.forEach(p=>{ np.sched[p]={}; for(const d in M2.S[p]) if(M2.S[p][d].length) np.sched[p][d]=M2.S[p][d].slice(); });
  for(const k in M2.T){ const t=M2.T[k]; if(t.needs.length) np.needs[k]=t.needs.slice();
    if(k.startsWith("j:")){ if(t.h!=null) np.hours[k]=t.h; }
    else np.extra[t.xid]={name:t.name,job:t.job,h:t.h,who:t.who,done:t.done,at:t.at,errand:t.errand}; }
  Object.keys(np.extra).forEach(id=>{ if(!M2.T["x:"+id]) delete np.extra[id]; });
  for(const k in plan.hours||{}) if(!M2.T[k]&&!(k in np.hours)) np.hours[k]=plan.hours[k];
  plan=np; mc=null; render();
  for(const jid in byJob){ const j0=jobs.find(x=>x.id===jid); if(!j0) continue; const j=structuredClone(j0);
    byJob[jid].forEach(t=>{ const a=(j.assemblies||[]).find(x=>x.id===t.aid); if(!a) return; a.who=t.who.join(", ");
      if(t.done!==(a.status==="done")) a.status=t.done?"done":"ready"; });
    j.log=[...(j.log||[]),{at:new Date().toISOString(),text:"Planner: "+label}];
    const {id,...data}=j; try{ await saveJob(id,data); }catch(e){ say("Couldn't save "+j.name+": "+(e.message||e)); } }
  await savePlan();
  if(undoable) todoToast(label,()=>commit(M1,"Undid: "+label,false));
}
function say(s){ msg=s; const el=document.querySelector(".wkv .pmsg"); if(el) el.textContent=s; }

/* ---------- auto-place new assignments (Nov 2) ----------
   As soon as someone is put on a task (job card, Assignment panel, Ask Claude, another phone), the task drops into
   that person's calendar as their next thing: first work day from today (not off, under 8h) after what they already
   have. Shared tasks go on the same day as whoever already has it. Tasks waiting on something stay in the pool. */
let assignSnap=null;
function nextSlot(M,p,t){
  const share=H(t)/Math.max(1,t.who.length);
  let x=new Date(); x.setHours(0,0,0,0);
  for(let i=0;i<40;i++,x.setDate(x.getDate()+1)){
    const w=x.getDay(), d=iso(x);
    if((w===0||w===6)&&!weekend) continue; if(isOff(p,d)) continue;
    const used=(M.S[p][d]||[]).reduce((a,k)=>{ const o=M.T[k]; return a+(o&&!o.done?H(o)/Math.max(1,o.who.length):0); },0);
    if(used+share<=8.01||used===0) return d;
  }
  return null;
}
function syncAssign(){
  if(!planLoaded||saving||!jobs.length) return;
  const M=model(); const cur={};
  for(const k in M.T){ const t=M.T[k]; if(!t.jid||t.done) continue; cur[k]={who:t.who.slice(),ready:!t.why}; }
  if(!assignSnap){ assignSnap=cur; return; }
  const placed=[];
  for(const k in cur){ const t=M.T[k], was=assignSnap[k]; if(!cur[k].ready) continue;
    t.who.forEach(p=>{ if(!CREW.includes(p)||dayOf(M,p,k)!=null) return;
      const isNew=!was||!was.who.includes(p)||!was.ready; if(!isNew) return;
      const mate=t.who.find(w=>w!==p&&dayOf(M,w,k)!=null); let d=mate?dayOf(M,mate,k):null;
      if(d&&isOff(p,d)) d=null; if(!d) d=nextSlot(M,p,t); if(!d) return;
      L(M,p,d).push(k); placed.push(`${t.name} → ${p}, ${dlabel(d)}`); }); }
  assignSnap=cur;
  if(placed.length){ commit(M,placed.length===1?placed[0]:`Added ${placed.length} tasks to the calendar`,true); say(placed.length===1?`On the calendar: ${placed[0]}`:`On the calendar: ${placed.join("; ")}`); }
}
/* ---------- actions ---------- */
function doMove(k,fp,fd,tp,td,idx){
  k=baseK(k); if(idx&&typeof idx==="object") idx={before:baseK(idx.before)}; const M=model(); const t=M.T[k]; if(!t) return;
  if(tp==null){ if(!fp) return; rmK(M,fp,dayOf(M,fp,k),k); t.who=t.who.filter(w=>w!==fp); t.at=null; commit(M,`${t.name} back to the pool`); return; }
  if(isOff(tp,td)){ say(`${tp} is off ${dlabel(td)}.`); return; }
  const note=moveIn(M,k,fp,fd,tp,td,idx);
  commit(M,`${t.name} → ${tp}, ${dlabel(td)}${note}`);
}
/* Drag a whole job block (several tasks for one person-day) to another day/person, or back to the pool. (Kyle, 2026-11-04) */
function doMoveMany(ks,fp,fd,tp,td,idx){ if(idx&&typeof idx==="object") idx={before:baseK(idx.before)};
  const M=model(); ks=[...new Set(ks.map(baseK))]; const ts=ks.map(k=>M.T[k]).filter(Boolean); if(!ts.length) return; const nm=ts[0].job;
  if(tp==null){ if(!fp) return; ts.forEach(t=>{ rmK(M,fp,dayOf(M,fp,t.key),t.key); t.who=t.who.filter(w=>w!==fp); t.at=null; }); commit(M,`${nm} back to the pool`); return; }
  if(isOff(tp,td)){ say(`${tp} is off ${dlabel(td)}.`); return; }
  let note="", before=idx;
  ts.slice().reverse().forEach(t=>{ note=moveIn(M,t.key,fp,fd,tp,td,before)||note; before={before:t.key}; });
  commit(M,`${nm} (${ts.length} tasks) → ${tp}, ${dlabel(td)}${note}`);
}
function moveIn(M,k,fp,fd,tp,td,idx){ const t=M.T[k]; if(fp) fd=dayOf(M,fp,k);
  if(fp){ rmK(M,fp,fd,k); if(fp!==tp) t.who=t.who.filter(w=>w!==fp); }
  else if(!t.who.includes(tp)) t.who=[];
  if(fp!==tp&&t.who.includes(tp)) rmK(M,tp,dayOf(M,tp,k),k);
  if(!t.who.includes(tp)) t.who.push(tp);
  t.at=null;
  const l=L(M,tp,td); const at=idx&&typeof idx==="object"?(l.indexOf(idx.before)<0?l.length:l.indexOf(idx.before)):Math.min(idx,l.length); l.splice(at,0,k);
  let note="";
  t.who.forEach(w=>{ if(w===tp) return; const dw=dayOf(M,w,k); if(dw!==td){ rmK(M,w,dw,k); if(isOff(w,td)){ t.who=t.who.filter(x=>x!==w); note=` (${w} is off that day, so they came off it)`; } else L(M,w,td).push(k); } });
  return note;
}
function nextWorkDay(p,d){ let x=fromIso(d); for(let i=0;i<21;i++){ x.setDate(x.getDate()+1); const w=x.getDay(); const s=iso(x); if((w===0||w===6)&&!weekend) continue; if(!isOff(p,s)) return s; } return null; }
function toggleOff(p,d){
  const M=model(); const offL=(plan.off[p]||[]).slice(); const was=offL.includes(d);
  plan.off[p]=was?offL.filter(x=>x!==d):[...offL,d];
  const moved=(M.S[p][d]||[]).slice();
  if(!was&&moved.length){ const nd=nextWorkDay(p,d); M.S[p][d]=[]; if(nd){ const l=L(M,p,nd); l.unshift(...moved.filter(k=>M.T[k].at==null)); moved.filter(k=>M.T[k].at!=null).forEach(k=>{ M.T[k].who=M.T[k].who.filter(w=>w!==p); }); } }
  commit(M,was?`${p} working ${dlabel(d)}`:`${p} off ${dlabel(d)}${moved.length?" (tasks moved to the next work day)":""}`);
}
function sendNow(p,what,h){
  const today=iso(new Date());
  if(isOff(p,today)){ say(`${p} is off today.`); return; }
  const M=model(); const id=uid(); const key="x:"+id; const at=Math.max(0,+nowH().toFixed(2));
  M.T[key]={key,xid:id,job:"Errand",name:what,h,who:[p],needs:[],done:false,at,errand:true,color:ERR_C};
  L(M,p,today).push(key);
  const R0=compute(model()); const curK=(model().S[p][today]||[]).find(k=>R0[p][k]&&R0[p][k].s<at&&R0[p][k].e>at);
  commit(M,`${p}: ${what} at ${clock(at)}`).then(()=>{ if(curK){ const M3=model(),R3=compute(M3); const r=R3[p][curK]; if(r) say(`${p} pauses ${M3.T[curK].name} for ${fh(h)}; it now finishes at ${clock(r.e)}.`); } });
}
async function quickAdd(name,h,jid){
  if(jid){ const j0=jobs.find(x=>x.id===jid); const j=structuredClone(j0); const aid=uid();
    j.assemblies=[...(j.assemblies||[]),{id:aid,name,meta:"",status:"ready",who:"",final:false}];
    plan.hours["j:"+jid+":"+aid]=h; await put(j,`Added ${name} to ${j.name}`); await savePlan(); }
  else { const id=uid(); plan.extra[id]={name,job:"Other",h,who:[],done:false,at:null}; await savePlan(); render(); }
  say(`Added "${name}" to the pool. Drag it onto someone's day.`);
}

/* ---------- render ---------- */
let lastM=null, lastFix=[], openRow="";
const openG=new Set();   // expanded job blocks "person|day|job"
function blk(M,t,p,d,r,bad){
  const share=r?r.w:H(t); const others=p?t.who.filter(w=>w!==p):(t.who.length>1?t.who:[]); const solo=!p&&t.who.length===1?t.who[0]:"";
  const after=t.needs.map(n=>M.T[n]&&M.T[n].name).filter(Boolean);
  const today=iso(new Date()); const past=r&&(d<today||(d===today&&r.e<=nowH()+1e-6));
  const pauses=r&&t.at==null&&(r.e-r.s)>r.w+1e-6;
  if(!p&&t.why) return `<div class="pblk nr ${sel===(t.base||t.key)?"sel":""}" style="--c:${t.color}" data-k="${esc(t.key)}">${esc(t.name)} · ${t.h==null?"~":""}${fh(H(t))}${t.h==null?`<span class="pest" title="No time estimate - counted as 2h for now">estimate needed</span>`:""}<small>${esc(t.why)}${t.who.length?" · "+t.who.join(", "):""}</small></div>`;
  if(r&&p&&others.length&&r.w<0.05) return `<div class="pblk ${sel===(t.base||t.key)?"sel":""}" style="--c:${t.color};opacity:.5" data-k="${esc(t.key)}" data-p="${p}" data-d="${d}">🔗 ${esc(t.name)} <small>${others.join(", ")} finish${others.length>1?"":"es"} it before ${p} gets there</small></div>`;
  return `<div class="pblk ${sel===(t.base||t.key)?"sel":""} ${bad?"bad":""} ${t.done?"done":""} ${t.at!=null?"fx":""}" style="--c:${t.color};${p?`min-height:${Math.max(24,share*9)}px`:""}${past&&!t.done?";opacity:.65":""}" data-k="${esc(t.key)}" ${p?`data-p="${p}" data-d="${d}"`:""}>
   ${t.done?"✓ ":""}${others.length?"🔗 ":""}${after.length?"🔒 ":""}${t.cont?"↳ ":""}${esc(t.name)} · ${t.h==null&&!t.cont?"~":""}${fh(share)}${t.h==null&&!t.cont?`<span class="pest" title="No time estimate - counted as 2h for now">estimate needed</span>`:""}${t.split?` <span style="opacity:.7">of ${fh(t.full)} →</span>`:t.cont?` <span style="opacity:.7">(${fh(t.full)} total, cont'd)</span>`:""}
   <small>${t.ncr?`<b style="color:#ff9b91">NCR-${String(t.ncr).padStart(3,"0")}</b> · `:""}${r?`${clock(r.s)}–${clock(r.e)}${pauses?" (paused)":""} · `:""}${p?esc(t.job):""}${solo?(p?" · ":"")+solo:""}${others.length?(p?" · with ":"")+others.join(", "):""}${after.length?" · after "+esc(after.join(", ")):""}</small></div>`;
}
/* A person's day shows one block per JOB (height = hours), not every task. Tap it to see and tick off the tasks.
   Fixed-time errands stay as their own blocks. */
function dayCell(M,R,p,d,ids,bad){
  const groups=[]; const byJob={};
  ids.forEach(k=>{ const t=M.T[k]; if(!t) return;
    if(t.at!=null){ groups.push({solo:k}); return; }
    const g=t.jid||("x:"+t.job);
    if(!byJob[g]){ byJob[g]={g,keys:[],t}; groups.push(byJob[g]); }
    byJob[g].keys.push(k); });
  return groups.map(G=>{
    if(G.solo) return blk(M,M.T[G.solo],p,d,R[p][G.solo],bad.has(G.solo));
    if(G.keys.length===1&&!openG.has(`${p}|${d}|${G.g}`)) return blk(M,M.T[G.keys[0]],p,d,R[p][G.keys[0]],bad.has(G.keys[0]));
    const rs=G.keys.map(k=>R[p][k]).filter(Boolean);
    const hrs=rs.reduce((a,r)=>a+r.w,0), s0=Math.min(...rs.map(r=>r.s)), e0=Math.max(...rs.map(r=>r.e));
    const done=G.keys.filter(k=>M.T[k].done).length, anyBad=G.keys.some(k=>bad.has(k)), anySel=G.keys.some(k=>baseK(k)===sel);
    const key=`${p}|${d}|${G.g}`, open=openG.has(key);
    const allDay=hrs>=7.5&&ids.length===G.keys.length;
    const nm=String(G.t.job).replace(/^\s*\S+\s*[-–:]\s*/,"")||G.t.job, num=window.jobNum?window.jobNum(G.t.job):"";
    return `<div class="pjob ${anyBad?"bad":""} ${anySel?"sel":""} ${done===G.keys.length?"done":""}" style="--c:${G.t.color};${open?"":`min-height:${Math.max(30,hrs*9)}px`}" data-g="${esc(key)}" data-ks="${esc(G.keys.join(","))}" data-k="${esc(G.keys[0])}" data-p="${p}" data-d="${d}">
      <div class="pjh"><span>${num?`<b class="pjn">${esc(num)}</b> `:""}${esc(nm)}</span><span class="pjc">${open?"▾":"▸"}</span></div>
      <small>${allDay?"All day":`${clock(s0)}–${clock(e0)}`} · ${fh(hrs)} · ${done?`${done} of ${G.keys.length} done`:`${G.keys.length} tasks`}${anyBad?" · ⚠ clash":""}</small></div>`
      +(open?`<div class="pjsub">${G.keys.map(k=>{ const t=M.T[k], r=R[p][k]; const oth=t.who.filter(w=>w!==p);
        return `<div class="pjrow"><button class="pck ${t.done?"on":""}" type="button" data-pck="${esc(k)}" title="${t.done?"Not done":"Done"}">✓</button><div class="pblk psub ${sel===baseK(k)?"sel":""} ${bad.has(k)?"bad":""} ${t.done?"done":""}" style="--c:${t.color}" data-k="${esc(k)}" data-p="${p}" data-d="${d}">${oth.length?"🔗 ":""}${t.needs.length?"🔒 ":""}${esc(t.name)} · ${t.h==null?"~":""}${fh(r?r.w:H(t))}${t.h==null?`<span class="pest" title="No time estimate - counted as 2h for now">estimate needed</span>`:""}${oth.length?`<small>with ${esc(oth.join(", "))}</small>`:""}</div></div>`; }).join("")}</div>`:"");
  }).join("");
}
/* What people actually did (Kyle, Dec 8): under each person's plan for today and past days - their punches (task, hours,
   what they said they did) and the board moves (given a task, finished, put back) from the job logs. Read-only. */
let DID={}, didRange="", didBusy=false, didAt=0, didErr="";
const dayOfTs=t=>iso(new Date(t));
async function loadDid(D){
  const today=iso(new Date()); const past=D.filter(d=>d<=today); const rng=past.length?past[0]+"|"+past[past.length-1]:"";
  if(!rng||didBusy||(rng===didRange&&Date.now()-didAt<60e3)) return; didBusy=true;   // refresh at most once a minute (ChatGPT review: it went stale)
  try{
    const a=fromIso(past[0]), b=fromIso(past[past.length-1]); b.setDate(b.getDate()+1);
    const r=await sb.from("gvc_punches").select("who,job_name,task_name,start_at,end_at,note,step,cat").gte("start_at",a.toISOString()).lt("start_at",b.toISOString()).order("start_at");
    if(r.error) throw new Error(r.error.message);
    const out={};
    (r.data||[]).forEach(x=>{ const k=x.who+"|"+dayOfTs(x.start_at); const L=out[k]=out[k]||{work:{},moves:[]};
      // by job + kind of work (Dec 8); the task names stay visible under it
      const cl=window.gvcCat&&x.cat?gvcCat.label(x.cat):"", nm=cl||x.task_name||x.step||"Whole job", id=(x.job_name||"")+"|"+nm, w=L.work[id]=L.work[id]||{job:x.job_name||"",name:nm,ms:0,notes:[],tasks:[],open:false};
      if(cl&&x.task_name&&!w.tasks.includes(x.task_name)) w.tasks.push(x.task_name);
      w.ms+=window.paidMs?window.paidMs(x.start_at,x.end_at):(+new Date(x.end_at||Date.now())-+new Date(x.start_at)); if(!x.end_at) w.open=true;
      if(x.note&&!w.notes.includes(x.note)) w.notes.push(x.note); });
    // board moves from the job logs: "<who> took ...", "<who> finished ...", "... put back"
    const jl=[...(typeof jobs!=="undefined"?jobs:[]),...(typeof archivedJobs!=="undefined"?archivedJobs:[])];
    jl.forEach(j=>(j.log||[]).forEach(l=>{ const t=String(l.text||""); if(!l.at||!/\(shop board\)|punched in on/.test(t)) return; const d=dayOfTs(l.at); if(d<past[0]||d>past[past.length-1]) return;
      const m=t.match(/^(\S+) (took|given|finished|punched in on) "?(.+?)"?( - to check)? \(shop board\)$/)||t.match(/^(\S+) (punched in on) (.+)$/); if(!m) return;
      const who=m[1], verb=m[2]==="took"||m[2]==="given"?"Given":m[2]==="finished"?"Finished":null; if(!verb) return;
      const L=out[who+"|"+d]=out[who+"|"+d]||{work:{},moves:[]}; L.moves.push(`${verb}: ${m[3]}`); }));
    DID=out; didRange=rng; didAt=Date.now(); didErr="";
  }catch(e){ console.warn("did",e); didErr=String(e&&e.message||e); didRange=rng; didAt=Date.now(); }
  finally{ didBusy=false; }
  if(typeof cur!=="undefined"&&cur==="crew") render();
}
function didHtml(p,d){ const today=iso(new Date()); if(d>today) return ""; if(didErr) return `<div class="pdid none">Couldn't load what was done</div>`; if(!didAt) return `<div class="pdid none">Loading…</div>`; const L=DID[p+"|"+d]; if(!L) return d<today?`<div class="pdid none">Nothing punched</div>`:"";
  const W=Object.values(L.work).sort((a,b)=>b.ms-a.ms), tot=W.reduce((s,w)=>s+w.ms,0);
  return `<div class="pdid"><div class="pdh">${d===today?"Done so far":"Did"} · ${fh(tot/36e5)}</div>${W.map(w=>`<div class="pdr"><b>${esc(w.name)}</b> <span>${fh(w.ms/36e5)}${w.open?" · on it":""}</span>${w.job?`<small>${esc(window.jobNum&&jobNum(w.job)||w.job)}${(w.tasks||[]).length?" · "+esc(w.tasks.join(", ")):""}</small>`:""}${w.notes.map(n=>`<i>"${esc(n)}"</i>`).join("")}</div>`).join("")}
    ${L.moves.length?`<div class="pdm">${L.moves.map(esc).join("<br>")}</div>`:""}</div>`; }
/* Week = the shop board (who is on what right now) + what each person actually did each day (Kyle, Dec 8).
   Assigning happens on the shop board only, so it isn't kept in two places. The old hour-by-hour schedule
   (renderSched below) is no longer shown; days off still live here. */
function boardNow(p){ const out=[]; (typeof jobs!=="undefined"?jobs:[]).forEach(j=>(j.assemblies||[]).forEach(t=>{
  if(!t.board||t.status==="done") return; const W=String(t.who||"").split(/\s*,\s*/).filter(Boolean); if(!W.includes(p)) return;
  out.push({j,t,with:W.filter(w=>w!==p)}); })); return out; }
function renderWeek(){
  const B=$("#board"); B.className="wkv"; B.style.gridTemplateColumns="";
  if(!planLoaded){ B.innerHTML=`<div class="lbl" style="padding:20px">Loading…</div>`; return; }
  const D=weekDays(), today=iso(new Date()); loadDid(D);
  const ws=fromIso(D[0]), we=fromIso(D[D.length-1]);
  const rng=`${ws.toLocaleDateString("en-CA",{month:"short",day:"numeric"})} – ${we.toLocaleDateString("en-CA",{month:"short",day:"numeric"})}`;
  const stl=t=>t.status==="qc"?" · to check":t.status==="prog"?" · on it":"";
  const jn=j=>(window.jobNum&&jobNum(j.name))||j.name;
  let h=`<div class="pbar ptop"><button class="btn sm" data-wk="-1" aria-label="Previous week">‹</button><button class="btn sm" data-wk="0">This week</button><button class="btn sm" data-wk="1" aria-label="Next week">›</button>
     <span class="prng" style="font-weight:600;margin:0 6px">${rng}</span><button class="btn sm ${weekend?"primary":""}" id="pWe">Sat/Sun</button>
     <span style="flex:1"></span><button class="btn sm" id="pBoard">Open the shop board</button></div>
   <div class="lbl" style="margin:2px 0 8px">Who's on what comes from the shop board. Each day shows what people punched in on, their notes, and what they were given or finished.</div>
   <div class="pwrap"><table class="pg" style="--ncrew:${CREW.length}"><thead><tr><th class="day"></th>${CREW.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>`;
  if(wk===0) h+=`<tr><th class="day today">On the<br>board now</th>${CREW.map(p=>{ const L=boardNow(p);
    return `<td>${L.length?L.map(x=>`<div class="pdr" style="margin:3px 0"><b>${esc(x.t.name)}</b><small style="display:block;color:var(--muted)">${esc(jn(x.j))}${window.gvcCat?" · "+esc(gvcCat.label(gvcCat.of(x.t,x.j))):""}${stl(x.t)}${x.with.length?" · with "+esc(x.with.join(", ")):""}</small></div>`).join(""):`<span class="lbl">Nothing on the board</span>`}</td>`; }).join("")}</tr>`;
  D.forEach(d=>{ h+=`<tr><th class="day ${d===today?"today":""}">${dlabel(d).replace(", ","<br>")}${d===today?"<br>today":""}</th>`+CREW.map(p=>{
    if(isOff(p,d)) return `<td class="off"><div class="ld"><span>Day off</span><button data-off="${p}|${d}" title="Working this day">undo</button></div></td>`;
    return `<td><div class="ld"><span></span><button data-off="${p}|${d}" title="Mark ${p} off ${dlabel(d)}">off</button></div>${didHtml(p,d)||(d>today?`<span class="lbl">–</span>`:"")}</td>`; }).join("")+`</tr>`; });
  h+=`</tbody></table></div>`;
  B.innerHTML=h;
  B.querySelectorAll("[data-wk]").forEach(b=>b.onclick=()=>{ const v=+b.dataset.wk; wk=v===0?0:wk+v; render(); });
  $("#pWe").onclick=()=>{ weekend=!weekend; lsSet("gvc_wk_we",weekend?"1":"0"); render(); };
  $("#pBoard").onclick=()=>{ cur="sboard"; try{history.replaceState(null,"","#sboard")}catch(e){} render(); window.scrollTo({top:0}); };
  B.querySelectorAll("[data-off]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const [p,d]=b.dataset.off.split("|"); toggleOff(p,d); });
}
function renderSched(){
  const B=$("#board"); B.className="wkv"; B.style.gridTemplateColumns="";
  if(!planLoaded){ B.innerHTML=`<div class="lbl" style="padding:20px">Loading the plan…</div>`; return; }
  loadDid(weekDays());
  const {M,R}=MC(), C=conflicts(M,R), D=weekDays(), today=iso(new Date());
  lastM=M; const bad=new Set(C.map(c=>c.id));
  const SS=schedState(M), pool=SS.pool, leftN=pool.filter(t=>t.left).length;
  const groups={}; pool.forEach(t=>{ const g=groups[t.jid||("x:"+t.job)]=groups[t.jid||("x:"+t.job)]||{job:t.job,color:t.color,stageIdx:t.jid?t.stageIdx:-1,list:[]}; g.list.push(t); });
  const gl=Object.values(groups).sort((a,b)=>{ const ar=a.list.some(t=>!t.why), br=b.list.some(t=>!t.why); return (br-ar)||(b.stageIdx-a.stageIdx)||a.job.localeCompare(b.job); });
  gl.forEach(g=>g.list.sort((a,b)=>(!!a.why-!!b.why)));
  lastFix=C.map(c=>({c,opts:fixes(M,c)}));
  const ws=fromIso(D[0]||iso(planMonday(wk))), we=fromIso(D[D.length-1]||iso(planMonday(wk)));
  const rng=`${ws.toLocaleDateString("en-CA",{month:"short",day:"numeric"})} – ${we.toLocaleDateString("en-CA",{month:"short",day:"numeric"})}`;
  const jobOpts=jobs.filter(j=>j.stage!=="done").map(j=>`<option value="${esc(j.id)}">${esc(j.name)}</option>`).join("");
  let h=`<div class="pbar ptop"><button class="btn sm" data-wk="-1" aria-label="Previous week">‹</button><button class="btn sm" data-wk="0">This week</button><button class="btn sm" data-wk="1" aria-label="Next week">›</button>
     <span class="prng" style="font-weight:600;margin:0 6px">${rng}</span>
     <button class="btn sm ${weeks===1?"primary":""}" data-wn="1">1 wk</button><button class="btn sm ${weeks===2?"primary":""}" data-wn="2">2 wk</button>
     <button class="btn sm ${weekend?"primary":""}" id="pWe">Sat/Sun</button><span style="flex:1"></span>
     <button class="btn sm" id="pTA">+ Task</button><button class="btn sm" id="pTS">Send now</button><span class="lbl">Starts</span><select id="pStart">${[6,6.5,7,7.5,8,8.5,9].map(x=>`<option value="${x}" ${DS()===x?"selected":""}>${clock(x-DS())}</option>`).join("")}</select></div>
   <div class="pbar ${openRow==="add"?"":"hid"}"><span class="plbl">Add a task</span><input type="text" id="pQn" placeholder="e.g. Grind welds on tailgate"><select id="pQh">${[0.5,1,2,3,4,6,8].map(x=>`<option ${x===2?"selected":""}>${x}</option>`).join("")}</select><span class="lbl">h</span><select id="pQj"><option value="">No job (other)</option>${jobOpts}</select><button class="btn sm" id="pQa">Add</button></div>
   <div class="pbar ${openRow==="send"?"":"hid"}"><span class="plbl">Send now</span><select id="pIp">${CREW.map(c=>`<option ${c==="Cooper"?"selected":""}>${c}</option>`).join("")}</select><input type="text" id="pIw" value="Pick up parts at paint"><select id="pIh">${[0.5,1,1.5,2,3,4].map(x=>`<option ${x===1?"selected":""}>${x}</option>`).join("")}</select><span class="lbl">h</span><button class="btn sm primary" id="pIg">Send</button></div>
   <div class="pmsg">${esc(msg)}</div>`;
  h+=lastFix.map((f,i)=>{ const t=M.T[f.c.id],p=M.T[f.c.pid];
    return `<div class="palert">⚠ <b>${esc(t.name)}</b> (${t.who.join(", ")}, ${dlabel(Object.keys(M.S[t.who[0]]||{}).find(d=>M.S[t.who[0]][d].includes(t.key))||today)} ${clock(f.c.ds)}) needs <b>${esc(p.name)}</b> first, but ${f.c.pe==null?"that isn't scheduled yet.":`${p.who.join(" + ")} won't finish it until ${clock(f.c.pe)}.`}
      <div class="row">${f.opts.length?f.opts.map((o,j)=>`<button class="btn sm" data-fx="${i}:${j}">${esc(o.label)}</button>`).join(""):"<span>No quick fix - drag things around.</span>"}</div></div>`; }).join("");
  h+=`<div class="pnsh crewhide"><b>Not scheduled (${pool.length})</b>${leftN?` <span class="pleftn">${leftN} left on a past day</span>`:""}
     <details class="lbl"><summary style="cursor:pointer">${SS.open.length} open tasks not on anyone's day · how this works</summary>Open tasks on jobs that aren't finished, plus tasks added here, that aren't on anyone's day from today on. A task left on a past day without being ticked done comes back here. Drag onto someone's day; drag back here to unschedule.</details></div>
   <div class="ppool crewhide">${pool.length?gl.map(g=>{ const st=g.stageIdx>=0?STAGES[g.stageIdx]:null; return `<div class="pgrp"><div class="pgh"><span class="dot" style="background:${g.color}"></span><b>${esc(g.job)}</b>${st?`<span class="lbl">${st.bt} · ${st.t}</span>`:""}<span class="lbl">${g.list.filter(t=>!t.why).length} ready${g.list.some(t=>t.why)?`, ${g.list.filter(t=>t.why).length} not ready`:""}</span></div><div class="pgl">${g.list.map(t=>{ const b=blk(M,t); return t.left?b.replace(/<\/div>$/,`<small class="pleft">Left on ${esc(dlabel(t.left))} - not ticked done</small></div>`):b; }).join("")}</div></div>`; }).join(""):`<span class="lbl">Every open task (${SS.open.length}) is on someone's day from today on.</span>`}</div>`;
  h+=`<div class="psplit"><div class="pwrap"><table class="pg" style="--ncrew:${CREW.length}"><thead><tr><th class="day"></th>${CREW.map(c=>`<th title="${window.CREW_ROLE&&CREW_ROLE[c]?esc(c+" - "+CREW_ROLE[c]):esc(c)}">${c}${window.CREW_ROLE&&CREW_ROLE[c]?`<div class="prole" style="font-weight:400;font-size:11px;color:var(--muted);text-transform:none;letter-spacing:0">${CREW_ROLE[c]}</div>`:""}</th>`).join("")}</tr></thead><tbody>`;
  D.forEach(d=>{ h+=`<tr><th class="day ${d===today?"today":""}">${dlabel(d).replace(", ","<br>")}${d===today?"<br>today":""}</th>`+CREW.map(p=>{
    if(isOff(p,d)) return `<td class="off" data-p="${p}" data-d="${d}"><div class="ld"><span>Day off</span><button data-off="${p}|${d}" title="Working this day">undo</button></div></td>`;
    const ids=M.S[p][d]||[]; const used=ids.reduce((a,k)=>a+(R[p][k]?R[p][k].w:0),0);
    // UX audit 20: hours from tasks with no estimate are assumed (2h each) - say so instead of a firm total
    const guess=ids.filter(k=>{ const t=M.T[k]; return t&&t.h==null&&!t.cont; }).length;
    return `<td data-p="${p}" data-d="${d}"><div class="ld ${used>8.01?"over":""}"><span>${used?(guess?"~":"")+fh(used)+" / 8h"+(guess?` <span class="pest" title="${guess} task${guess>1?"s have":" has"} no estimate - counted as 2h each">${guess} assumed</span>`:""):"Open"}</span><button data-off="${p}|${d}" title="Mark ${p} off ${dlabel(d)}">off</button></div>${dayCell(M,R,p,d,ids,bad)}${didHtml(p,d)}</td>`; }).join("")+`</tr>`; });
  h+=`</tbody></table></div><div class="ppanel" id="pPanel"></div></div>`;
  B.innerHTML=h;
  panel(M);
  B.querySelectorAll("[data-wk]").forEach(b=>b.onclick=()=>{ const v=+b.dataset.wk; wk=v===0?0:wk+v; render(); });
  B.querySelectorAll("[data-wn]").forEach(b=>b.onclick=()=>{ weeks=+b.dataset.wn; lsSet("gvc_wk_n",weeks); render(); });
  $("#pWe").onclick=()=>{ weekend=!weekend; lsSet("gvc_wk_we",weekend?"1":"0"); render(); };
  $("#pStart").onchange=e=>{ plan.start=+e.target.value; savePlan(); render(); };
  $("#pTA").onclick=()=>{ openRow=openRow==="add"?"":"add"; render(); if(openRow) $("#pQn").focus(); };
  $("#pTS").onclick=()=>{ openRow=openRow==="send"?"":"send"; render(); };
  $("#pQa").onclick=()=>{ const n=$("#pQn").value.trim(); if(!n){ say("Type a task name first."); return; } quickAdd(n,+$("#pQh").value,$("#pQj").value); };
  $("#pQn").onkeydown=e=>{ if(e.key==="Enter") $("#pQa").click(); };
  $("#pIg").onclick=()=>sendNow($("#pIp").value,$("#pIw").value.trim()||"Errand",+$("#pIh").value);
  B.querySelectorAll("[data-fx]").forEach(b=>b.onclick=()=>{ const [i,j]=b.dataset.fx.split(":").map(Number); const o=lastFix[i].opts[j]; const M2=model(); o.fn(M2); commit(M2,o.label); say(o.label+"."); });
  B.querySelectorAll("[data-off]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const [p,d]=b.dataset.off.split("|"); toggleOff(p,d); });
  B.querySelectorAll("[data-pck]").forEach(b=>{ b.onpointerdown=e=>e.stopPropagation(); b.onclick=e=>{ e.stopPropagation(); const k=baseK(b.dataset.pck); const M2=model(); const t2=M2.T[k]; if(!t2) return; t2.done=!t2.done; commit(M2,`${t2.name}: ${t2.done?"done":"not done"}`); }; });
}
function panel(M){
  const el=$("#pPanel"); const t=M.T[sel];
  if(!t){ el.innerHTML=`<div class="pph">Assignment</div><span class="lbl">Tap a task to set who's on it and how long it takes.</span><details style="margin-top:4px"><summary class="lbl" style="cursor:pointer">How it works</summary><span class="lbl">Tap a task - in Not scheduled, or inside a job block on someone's day - to set who's on it, how long it takes and what it waits for. Tap a job block to open its task list; tick tasks off there.<br><br>🔗 shared (crew-hours split so everyone finishes together) · 🔒 waits on another task · dashed = fixed-time errand · "?" = no estimate yet (counted as 2h).</span></details>`; return; }
  const others=Object.values(M.T).filter(x=>x.key!==t.key&&!x.done).sort((a,b)=>a.job.localeCompare(b.job));
  el.innerHTML=`<div class="pph">Assignment</div><div><span style="color:${t.color}">${esc(t.job)}${(()=>{ const gj=(typeof jobs!=='undefined'?jobs:[]).find(y=>y.id===t.jid); const ga=gj&&(gj.assemblies||[]).find(y=>y.id===t.aid); const n=gj&&ga&&window.taskGroupName?window.taskGroupName(gj,ga):''; return n?' · '+esc(n):''; })()}</span> · <b style="font-weight:600">${esc(t.name)}</b>${t.jid?` <button class="btn sm ghost" id="pOpen">Open job</button>`:""}</div>
   <div class="row"><span class="lbl">${t.who.length>1?"Crew-hours":"Hours"}</span><button class="btn sm" data-ph="-0.5">−</button><b>${t.h==null?"?":(t.full??t.h)}</b><button class="btn sm" data-ph="0.5">+</button>${[1,2,4,8].map(x=>`<button class="btn sm ${(t.full??t.h)===x?"primary":""}" data-phs="${x}">${x}h</button>`).join("")}</div>
   <div class="row"><span class="lbl">On it</span>${CREW.map(c=>`<button class="wc ${t.who.includes(c)?"on":""}" data-pw="${c}">${c}</button>`).join("")}</div>
   <div class="row"><span class="lbl">Has to wait for</span><select id="pNd"><option value="">Nothing</option>${others.map(o=>`<option value="${esc(o.key)}" ${t.needs.includes(o.key)?"selected":""}>${esc(o.job)} · ${esc(o.name)}</option>`).join("")}</select></div>
   <div class="row"><button class="btn sm" id="pDone">${t.done?"Not done":"✓ Done"}</button>${t.who.length?`<button class="btn sm" id="pPool">Back to pool</button>`:""}${t.xid?`<button class="btn sm danger" id="pDel">Delete</button>`:""}<span style="flex:1"></span><button class="btn sm ghost" id="pX">Close</button></div>`;
  const edit=(fn,label)=>{ const M2=model(); const t2=M2.T[t.key]; if(!t2) return; if(fn(M2,t2)===false) return; commit(M2,label); };
  el.querySelectorAll("[data-ph]").forEach(b=>b.onclick=()=>edit((M2,t2)=>{ t2.h=Math.max(0.5,H(t2)+ +b.dataset.ph); },`${t.name}: hours`));
  el.querySelectorAll("[data-phs]").forEach(b=>b.onclick=()=>edit((M2,t2)=>{ t2.h=+b.dataset.phs; },`${t.name}: ${b.dataset.phs}h`));
  $("#pNd").onchange=e=>edit((M2,t2)=>{ t2.needs=e.target.value?[e.target.value]:[]; },e.target.value?`${t.name} waits for ${M.T[e.target.value].name}`:`${t.name} waits for nothing`);
  el.querySelectorAll("[data-pw]").forEach(b=>b.onclick=()=>{ const q=b.dataset.pw;
    edit((M2,t2)=>{ if(t2.who.includes(q)){ rmK(M2,q,dayOf(M2,q,t2.key),t2.key); t2.who=t2.who.filter(w=>w!==q); return; }
      const w0=t2.who.find(w=>dayOf(M2,w,t2.key)!=null); if(!w0){ t2.who.push(q); return; }
      const d=dayOf(M2,w0,t2.key); if(isOff(q,d)){ say(`${q} is off ${dlabel(d)}.`); return false; } t2.who.push(q); L(M2,q,d).push(t2.key); },
      `${t.name}: ${t.who.includes(q)?"took off":"added"} ${q}`); });
  $("#pDone").onclick=()=>edit((M2,t2)=>{ t2.done=!t2.done; },`${t.name}: ${t.done?"not done":"done"}`);
  const bp=$("#pPool"); if(bp) bp.onclick=()=>edit((M2,t2)=>{ t2.who.forEach(w=>rmK(M2,w,dayOf(M2,w,t2.key),t2.key)); t2.who=[]; t2.at=null; },`${t.name} back to the pool`);
  const bd=$("#pDel"); if(bd) bd.onclick=()=>{ edit((M2,t2)=>{ CREW.forEach(w=>rmK(M2,w,dayOf(M2,w,t2.key),t2.key)); delete M2.T[t2.key]; },`Deleted ${t.name}`); sel=null; };
  const bo=$("#pOpen"); if(bo) bo.onclick=()=>window.openJobTask?window.openJobTask(t.jid,t.aid):openJob(t.jid,"tasks");
  $("#pX").onclick=()=>{ sel=null; render(); };
}

/* ---------- drag (mouse + touch) ---------- */
let drag=null;
function target(x,y){ const el=document.elementFromPoint(x,y); if(!el) return null; const td=el.closest(".wkv td[data-p]"); if(td) return {td}; if(el.closest(".wkv .ppool")) return {pool:true}; return null; }
function idxIn(td,y){ const bs=[...td.querySelectorAll(".pblk,.pjob")].filter(b=>!b.classList.contains("fx")&&!b.classList.contains("psub")&&!(drag.el&&drag.el.contains(b))&&!(b.dataset.k===drag.k&&b.dataset.p===drag.fp&&b.dataset.d===drag.fd));
  let i=bs.findIndex(b=>{const r=b.getBoundingClientRect();return y<r.top+r.height/2;}); return {i:i<0?bs.length:i,bs}; }
document.addEventListener("pointerdown",e=>{ if(cur!=="crew"||view!=="week") return; if(window.ME&&ME.role==="crew") return;   // crew: look only (Nov 5)
  const b=e.target.closest(".wkv .pblk");
  const g=!b&&e.target.closest(".wkv .pjob"); if(g){ drag={grp:g.dataset.g,ks:(g.dataset.ks||"").split(",").filter(Boolean),fp:g.dataset.p,fd:g.dataset.d,x0:e.clientX,y0:e.clientY,moved:false,el:g}; return; }
  if(!b) return;
  drag={k:b.dataset.k,fp:b.dataset.p||null,fd:b.dataset.d||null,x0:e.clientX,y0:e.clientY,el:b,moved:false}; });
document.addEventListener("pointermove",e=>{ if(!drag) return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<7) return;
  const W=document.querySelector(".wkv"); if(!W){ drag=null; return; }
  if(!drag.moved){ drag.moved=true; drag.g=drag.el.cloneNode(true); drag.g.classList.add("pghost"); W.appendChild(drag.g); drag.el.style.opacity=".3"; }
  e.preventDefault();
  const wr=W.getBoundingClientRect(); drag.g.style.left=(e.clientX-wr.left-24)+"px"; drag.g.style.top=(e.clientY-wr.top-14)+"px";
  W.querySelectorAll(".pind").forEach(n=>n.remove()); W.querySelectorAll(".hot").forEach(n=>n.classList.remove("hot"));
  const tg=target(e.clientX,e.clientY); if(!tg) return;
  if(tg.pool){ W.querySelector(".ppool").classList.add("hot"); return; }
  tg.td.classList.add("hot"); if(tg.td.classList.contains("off")) return;
  const {i,bs}=idxIn(tg.td,e.clientY); const ind=document.createElement("div"); ind.className="pind"; if(bs[i]) bs[i].before(ind); else tg.td.appendChild(ind);
},{passive:false});
function endDrag(e,cancel){ if(!drag) return; const d=drag; drag=null;
  if(d.g) d.g.remove();
  if(d.grp){
    if(!d.moved){ if(!cancel){ if(openG.has(d.grp)) openG.delete(d.grp); else openG.add(d.grp); render(); } return; }
    const tg=cancel?null:target(e.clientX,e.clientY);
    if(tg&&tg.pool) doMoveMany(d.ks,d.fp,d.fd,null);
    else if(tg&&tg.td&&!(tg.td.dataset.p===d.fp&&tg.td.dataset.d===d.fd)){ drag={el:d.el}; const {i,bs}=idxIn(tg.td,e.clientY); drag=null; doMoveMany(d.ks,d.fp,d.fd,tg.td.dataset.p,tg.td.dataset.d,bs[i]?{before:bs[i].dataset.k}:9999); }
    else render();
    return; }
  if(!d.moved){ if(!cancel){ const bk=baseK(d.k); sel=sel===bk?null:bk; render(); } return; }
  const tg=cancel?null:target(e.clientX,e.clientY);
  if(tg&&tg.pool) doMove(d.k,d.fp,d.fd,null);
  else if(tg&&tg.td){ const dd={k:d.k,fp:d.fp,fd:d.fd}; drag=dd; const {i,bs}=idxIn(tg.td,e.clientY); drag=null; doMove(d.k,d.fp,d.fd,tg.td.dataset.p,tg.td.dataset.d,bs[i]?{before:bs[i].dataset.k}:9999); }
  else render();
}
document.addEventListener("pointerup",e=>endDrag(e,false));
document.addEventListener("pointercancel",e=>endDrag(e,true));

/* ---------- hooks into the app ---------- */
const bar=document.createElement("div"); bar.id="crewBar"; bar.style.display="none";
bar.innerHTML=`<button class="btn sm" data-cv="week">Week plan</button><button class="btn sm" data-cv="lanes">Lanes</button>`;
const board=document.getElementById("board"); board.parentNode.insertBefore(bar,board);
bar.querySelectorAll("[data-cv]").forEach(b=>b.onclick=()=>{ view=b.dataset.cv; lsSet("gvc_crew_view",view); render(); });
/* Dec 8: the old schedule is gone from view - no Lanes (it repeated the board), no auto-placing tasks into hours, no
   "schedule clash" to-dos. The Week page is the board + what people did (renderWeek). */
view="week";
GVC.on("renderCrew",()=>{ renderWeek(); return true; });
GVC.on("render:before",()=>{ mc=null; });
GVC.on("render:after",()=>{ bar.style.display="none"; bar.querySelectorAll("[data-cv]").forEach(b=>b.classList.toggle("on",b.dataset.cv===view)); },{core:true});
GVC.on("autoTodos",out=>{ return out;   // no schedule-clash to-dos (Dec 8)
  if(!planLoaded) return out;
  try{ const {M,R}=MC(),today=iso(new Date()),lim=iso(new Date(Date.now()+2*86400000));
    const hidden=new Set(todos.filter(t=>t.source==="auto").map(t=>t.text));
    conflicts(M,R).forEach(c=>{ const t=M.T[c.id],p=M.T[c.pid]; const d=dayOf(M,t.who[0],c.id); if(!d||d<today||d>lim) return;
      const text=`Schedule clash ${dlabel(d)}: ${t.name} (${t.who.join(", ")} ${clock(c.ds)}) needs ${p.name} first`;
      if(!hidden.has(text)) out.unshift({text,c:"var(--red)",view:"crew"}); });
  }catch(e){}
  return out; });
window.planLines=function(){ if(!planLoaded) return [];
  try{ const {M,R}=MC(),today=iso(new Date()),out=[];
    weekDays().filter(d=>d>=today).forEach(d=>CREW.forEach(p=>{ if(isOff(p,d)){ out.push(`[crew schedule] ${dlabel(d)} · ${p}: day off`); return; }
      const ids=M.S[p][d]||[]; if(!ids.length) return;
      out.push(`[crew schedule] ${dlabel(d)} · ${p}: `+ids.map(k=>{const r=R[p][k],t=M.T[k];return `${clock(r.s)}-${clock(r.e)} ${t.name} (${t.job}${t.who.length>1?", with "+t.who.filter(w=>w!==p).join("+"):""}${t.done?", done":""})`;}).join("; ")); }));
    conflicts(M,R).forEach(c=>out.push(`[crew schedule clash] ${M.T[c.id].name} needs ${M.T[c.pid].name} done first but it isn't`));
    const un=schedState(M).pool; if(un.length) out.push(`[crew schedule] not scheduled yet: `+un.map(t=>`${t.name} (${t.job}, ${fh(H(t))})`).join("; "));
    return out; }catch(e){ return []; } };
/* "Colton · done Mon end of day" for a job card: people on its open tasks and when the last scheduled one finishes. */
window.jobEta=function(jid){
  return null;   // the hour-by-hour schedule is no longer kept (Dec 8) - no finish time made from it
  if(!planLoaded) return null;
  try{
    const {M,R}=MC(); const today=iso(new Date()), tn=dnum(today);
    const ts=Object.values(M.T).filter(t=>t.jid===jid);
    if(!ts.length) return null;
    const open=ts.filter(t=>!t.done);
    if(!open.length) return {kind:"done",text:"All tasks done"};
    const who=[...new Set(open.flatMap(t=>t.who))];
    let end=null, unsched=0, late=false;
    open.forEach(t=>{ const ends=t.who.map(w=>R[w]&&R[w][t.key]?R[w][t.key].e:null).filter(x=>x!=null); if(!ends.length){ unsched++; return; } const e=Math.max(...ends); if(end==null||e>end) end=e; });
    if(!who.length) return {kind:"none",text:`Not assigned · ${open.length} task${open.length>1?"s":""} open`};
    const names=who.join(", ");
    if(end==null) return {kind:"unsched",text:`${names} · not on the week plan yet`};
    const d=Math.floor(end/100), h=end%100; const dd=fromIso(today); dd.setDate(dd.getDate()+(d-tn)); const di=iso(dd);
    const when=d===tn?"today":d===tn+1?"tomorrow":(d-tn)<6?dd.toLocaleDateString("en-CA",{weekday:"short"}):dlabel(di);
    if(d<tn) late=true;
    const tod=h>=7.9?"end of day":h<=0.1?"first thing":"~"+clock(h);
    const txt=late?`${names} · plan ran past ${dlabel(di)} - reschedule`:`${names} · done ${when} ${tod}`+(unsched?` · ${unsched} not scheduled`:"");
    return {kind:late?"late":"ok",text:txt};
  }catch(e){ return null; }
};
window.gvcPlan={get:()=>plan,loaded:()=>planLoaded,save:savePlan,model,compute,mc:MC,dirty:()=>{mc=null;},isOff,iso,dlabel,fromIso,monday,clock,fh,H};
if(db) loadPlan();
/* the Did record follows punches as they happen (another phone punching in/out) */
{ let started=false; setInterval(()=>{ if(started||typeof sb==="undefined"||!sb||!window.ME) return; started=true;
  try{ sb.channel("gvc_did_"+Math.random().toString(36).slice(2,8)).on("postgres_changes",{event:"*",schema:"public",table:"gvc_punches"},()=>{ didAt=0; if(typeof cur!=="undefined"&&cur==="crew") loadDid(weekDays()); }).subscribe(); }catch(e){} },2000); }
})();

