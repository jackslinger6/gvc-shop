/* ---------- Saw station: count, plan and cut, one screen at a time (Kyle Nov 30 / Dec 1 2026) ----------
   Spec: project doc claude/gvc-saw-cut-plan-spec.md.  Review + this rebuild: claude/gvc-saw-app-review-2026-12-01.md.
   Math: nest.js (gvcNest).  End views: profiles.js (gvcProfile).

   One full-screen view with its own pages, opened from Parts & drawings → Saw cut & prep → "Saw station":
     Materials  →  Count (one material)  →  Plan  →  Cut (one step at a time)  →  All cut
   ← Back (top left), the phone's Back button and Esc all go back ONE page; Back on Materials closes the station.
   (Before: the cut screen sat on top of the Stock check sheet, a11y.js didn't know it was there, so the cut screen
   was frozen (inert) and Back closed the hidden sheet underneath. The station is registered as a layer in a11y.js.)

   Plans are saved in gvc_cut_plans after every step so the phone at the saw and the PC agree.
   Done -> the part's cut count goes up (same as Mark cut) + a history row. Undo puts the last step back (plan, cut
   count and rack). Cut wrong -> trim / use as is / recut, then everything not cut yet is planned again.
   Crops have tags (C1, C2…) written on them with a paint marker, kept in gvc_meta "saw_crop_tags" next to the
   lengths in gvc_structural_stock.offcuts. */
(()=>{
const css=document.createElement("style");
css.textContent=`
.spv{position:fixed;inset:0;z-index:10010;background:#0d0f12;color:#e9ebee;display:flex;flex-direction:column;font-size:15px}
.spv .sph{display:flex;gap:10px;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;border-bottom:1px solid #2a2e35;flex:none}
.spv .sph .gvcprof{background:rgba(255,255,255,.04);border:1px solid #2a2e35;border-radius:8px;flex:none}
.spv .spbk{min-height:48px;min-width:48px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;font:700 16px Arial,sans-serif;padding:0 12px;cursor:pointer;flex:none}
.spv .spt{flex:1;min-width:0}.spv .spt b{display:block;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.spv .spt span{color:#9aa0a8;font-size:12.5px}
.spv .spb{flex:1;overflow:auto;padding:14px 14px calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;max-width:760px;width:100%;margin:0 auto;box-sizing:border-box}
.spv .spf{flex:none;border-top:1px solid #2a2e35;padding:10px 14px calc(10px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;max-width:760px;width:100%;margin:0 auto;box-sizing:border-box}
.spv .stk2{border:1px solid #2a2e35;border-radius:12px;padding:10px 12px;color:#9aa0a8;font-size:13.5px}.spv .stk2 b{color:#e9ebee}
.spv .bar{height:8px;border-radius:4px;background:#22262c;overflow:hidden}.spv .bar i{display:block;height:100%;background:#ff8a2a}
.spv .card{border:1px solid #3a3e45;border-radius:16px;padding:16px;background:#15181c}
.spv .big{font:700 60px/1.05 Arial,sans-serif;letter-spacing:-.01em}.spv .bigs{font-size:20px;color:#9aa0a8;font-weight:600;margin-top:2px}
.spv .pn{font-size:18px;font-weight:700;margin-top:6px}.spv .ends{font-size:16px;margin-top:4px;color:#ffb14a}
.spv .drw{margin-top:10px;background:#fff;border-radius:10px;display:block;width:100%;max-height:34vh;object-fit:contain;cursor:zoom-in}
.spv .nodrw{margin-top:10px;padding:10px;border:1px dashed #ff8a7a;border-radius:10px;color:#ff8a7a}
.spv .acts{display:flex;flex-direction:column;gap:8px}
.spv button.b{min-height:54px;border-radius:14px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#e9ebee;font:700 17px Arial,sans-serif;cursor:pointer;padding:0 14px}
.spv button.b:disabled{opacity:.45;cursor:default}
.spv button.go{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05;min-height:66px;font-size:20px}
.spv button.warn{border-color:#ff8a7a;color:#ffb0a6}
.spv .row3{display:flex;gap:8px}.spv .row3 button{flex:1;min-height:46px;font-size:14px;font-weight:600}
.spv .nx{color:#9aa0a8;font-size:13.5px}
.spv .kv{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;color:#9aa0a8}.spv .kv b{color:#e9ebee}
.spv input.len{width:100%;box-sizing:border-box;min-height:56px;border-radius:12px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:700 24px Arial,sans-serif;padding:0 12px}
.spv .ml{display:flex;gap:12px;align-items:center;width:100%;text-align:left;border:1px solid #2a2e35;border-radius:14px;padding:10px 12px;background:#15181c;color:inherit;cursor:pointer;font:inherit}
.spv .ml .mn{flex:1;min-width:0}.spv .ml .mn b{display:block;font-size:15.5px}.spv .ml .mn span{display:block;color:#9aa0a8;font-size:13px;margin-top:2px}
.spv .chip{display:inline-flex;align-items:center;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:700;border:1px solid currentColor;white-space:nowrap}
.spv .c-ok{color:#3ad06b}.spv .c-bad{color:#ffb14a}.spv .c-cut{color:#ff8a2a}.spv .c-new{color:#9aa0a8}.spv .c-done{color:#3ad06b}
.spv .jchips{display:flex;flex-wrap:wrap;gap:8px}.spv .jchips button{min-height:44px;border-radius:999px;border:1px solid #3a3e45;background:transparent;color:inherit;padding:0 16px;font:700 15px Arial,sans-serif;cursor:pointer}
.spv .jchips button.on{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05}
.spv .cnt{display:flex;align-items:center;justify-content:space-between;gap:10px}
.spv .cnt .pm{display:flex;align-items:center;gap:12px}.spv .cnt .pm button{width:58px;height:58px;border-radius:14px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;font:700 28px Arial,sans-serif;cursor:pointer}
.spv .cnt output{font:700 34px Arial,sans-serif;min-width:56px;text-align:center}
.spv .crops{display:flex;flex-wrap:wrap;gap:8px}.spv .crop{display:inline-flex;align-items:center;gap:6px;border:1px solid #3a3e45;border-radius:12px;padding:6px 6px 6px 12px;font-size:16px}
.spv .crop b{color:#ffb14a}.spv .crop button{min-width:38px;min-height:38px;border-radius:10px;border:0;background:rgba(255,255,255,.08);color:inherit;font-size:16px;cursor:pointer}
.spv .addc{display:flex;gap:8px}.spv .addc input{flex:1;min-height:52px;border-radius:12px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:700 20px Arial,sans-serif;padding:0 12px;min-width:0}
.spv select,.spv .set input{min-height:44px;border-radius:10px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:16px Arial,sans-serif;padding:0 8px}
.spv details.set summary{cursor:pointer;color:#9aa0a8;font-size:14px;padding:6px 0}.spv details.set label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;font-size:14px}
.spv .zbox{flex:1;overflow:auto;background:#fff;border-radius:10px;touch-action:pan-x pan-y;min-height:50vh}
.spv .hdr{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#7d838c;font-weight:700;margin:4px 2px -4px}
.spv .ok{color:#3ad06b}.spv .bad{color:#ffb14a}
.bcf .spopt{border:1px solid #3a3e45;border-radius:12px;padding:12px;text-align:left;background:rgba(255,255,255,.04);color:inherit;cursor:pointer;min-height:auto!important;font-weight:400!important}
.bcf .spopt b{display:block;font-size:16px;margin-bottom:3px}.bcf .spopt span{display:block;color:#9aa0a8;font-size:13.5px;line-height:1.35}
.bcf .ok{color:#3ad06b}.bcf .bad{color:#ffb14a}
.bcf input.len{width:100%;box-sizing:border-box;min-height:56px;border-radius:12px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:700 24px Arial,sans-serif;padding:0 12px;margin-top:10px}
body.light .spv{background:#f4f5f7;color:#14161a} body.light .spv .card,body.light .spv .ml{background:#fff;border-color:#d6d9de}
body.light .spv button.b,body.light .spv .spbk,body.light .spv .cnt .pm button{color:#14161a;border-color:#cfd3d8;background:#fff}
body.light .spv button.go{background:#b84d00;border-color:#b84d00;color:#fff} body.light .spv input.len,body.light .spv .addc input,body.light .spv select,body.light .spv .set input,body.light .bcf input.len{background:#fff;color:#14161a;border-color:#cfd3d8}
body.light .spv .stk2 b,body.light .spv .kv b{color:#14161a}`;
document.head.appendChild(css);

const N=()=>window.gvcNest, PF=()=>window.gvcProfile;
// the phone app's own recorder plugin (index.html), null in a browser
const NAT=()=>{ try{ return (typeof Native!=="undefined"&&Native&&Native.recStart)?Native:null; }catch(e){ return null; } };
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>(window.ME&&ME.name)||"";
const readOnly=()=>!!(window.ME&&(ME.preview||ME.role==="viewer"));
const canCut=()=>!!(window.ME&&ME.role==="admin"&&!ME.preview);   // cutting screens: Kyle only until he says otherwise
const toast=t=>{ if(typeof todoToast==="function") todoToast(t,null); else alert(t); };
const clone=x=>JSON.parse(JSON.stringify(x));
const nat=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true});
const urls={};
async function sign(paths){ const need=[...new Set(paths.filter(p=>p&&!urls[p]))]; if(!need.length) return;
  try{ const r=await sb.storage.from("gvc-parts").createSignedUrls(need,60*60*12); (r.data||[]).forEach(u=>{ if(u.signedUrl) urls[u.path]=u.signedUrl; }); }catch(e){} }

/* in-app sheet (instead of the browser's confirm): resolves true / false */
function ask(title,text,yes,no){
  return new Promise(res=>{ const sh=document.createElement("div"); sh.className="bcf"; sh.style.zIndex=10040;
    sh.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="${E(title)}"><div class="t">${E(title)}</div><div class="s" style="margin-top:6px">${text}</div>
      <div class="bcfa"><button type="button" class="go" data-ok>${E(yes||"Yes")}</button><button type="button" data-x>${E(no||"Cancel")}</button></div></div>`;
    document.body.appendChild(sh);
    sh.querySelector("[data-ok]").onclick=()=>{ sh.remove(); res(true); };
    sh.querySelector("[data-x]").onclick=()=>{ sh.remove(); res(false); }; });
}

/* ---------- talk: record, transcribe (same Whisper route as the chat mic), give back the text ---------- */
window.gvcDictate=function(title){
  return new Promise(resolve=>{
    const ov=document.createElement("div"); ov.className="bcf"; ov.style.zIndex=10200;
    ov.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Talk"><div class="t">🎤 ${E(title||"Talk")}</div><div class="s" data-st>Starting the mic…</div>
      <div class="bcfa"><button type="button" class="go" data-stop disabled>Done talking</button><button type="button" data-x>Cancel</button></div></div>`;
    document.body.appendChild(ov);
    const st=ov.querySelector("[data-st]"), stop=ov.querySelector("[data-stop]"); let mrec=null, stream=null, cancelled=false, chunks=[], nat=false, finished=false;
    const end=v=>{ if(finished) return; finished=true; try{ stream&&stream.getTracks().forEach(t=>t.stop()); }catch(e){} if(nat&&v===null){ try{ NAT().recStop().catch(()=>{}); }catch(e){} } ov.remove(); resolve(v); };
    // mic failed: say why and turn "Done talking" into Close so the sheet never gets stuck (Kyle, Dec 1 - phone froze here)
    const fail=msg=>{ st.textContent=msg; stop.textContent="Close"; stop.disabled=false; stop.onclick=()=>end(null); };
    ov.querySelector("[data-x]").onclick=()=>{ cancelled=true; try{ mrec&&mrec.state!=="inactive"&&mrec.stop(); }catch(e){} end(null); };
    const stt=async(b64,mime)=>{ st.textContent="Listening back…"; stop.disabled=true;
      const { data, error }=await sb.functions.invoke("gvc-ai",{body:{action:"stt",audio:b64,mime}});
      if(error||data?.error){ fail("Couldn't hear that: "+(data?.error||error.message)); return; }
      end(String(data.text||"").trim()); };
    (async()=>{
      // phone app: the web mic inside the app gets "Permission denied", so use the app's own recorder
      if(NAT()){
        try{ await NAT().recStart(); nat=true; }
        catch(e){ fail("No microphone access: "+(e.message||e)+". Allow the microphone for GVC Vault in the phone's Settings → Apps → GVC Vault → Permissions, then try again."); return; }
        if(cancelled||finished){ try{ await NAT().recStop(); }catch(e){} return; }
        st.textContent="Listening - say it, then tap Done talking."; stop.disabled=false;
        stop.onclick=async()=>{ stop.disabled=true; let r; try{ r=await NAT().recStop(); nat=false; }catch(e){ nat=false; fail("Couldn't stop the recording: "+(e.message||e)); return; }
          if(!cancelled) await stt(r.base64,"audio/mp4"); };
        return;
      }
      try{ stream=await navigator.mediaDevices.getUserMedia({audio:true}); }catch(e){ fail("No microphone access: "+(e.message||e)+". Allow the microphone for this site, then try again."); return; }
      mrec=new MediaRecorder(stream); mrec.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
      mrec.onstop=async()=>{ if(cancelled) return; st.textContent="Listening back…"; stop.disabled=true;
        const blob=new Blob(chunks,{type:mrec.mimeType||"audio/webm"});
        const b64=await new Promise(r=>{ const f=new FileReader(); f.onload=()=>r(String(f.result).split(",")[1]); f.readAsDataURL(blob); });
        await stt(b64,blob.type); };
      mrec.start(); st.textContent="Listening - say it, then tap Done talking."; stop.disabled=false; stop.onclick=()=>{ try{ mrec.stop(); }catch(e){} };
    })();
  });
};

/* ---------- plan helpers ---------- */
const cons=(c,o)=>(c.actual!=null?c.actual:c.len)+(c.miter?o.miter:0)+o.kerf+(c.trimWaste||0);
const remnant=(b,o)=>Math.max(0,b.len-(b.trimDone?b.trim:0)-(b.cuts||[]).filter(c=>c.done).reduce((a,c)=>a+cons(c,o),0)-(b.waste||0));
function curStep(P){
  const bi=P.bins.findIndex(b=>!b.closed); if(bi<0) return null;
  const b=P.bins[bi];
  if(b.trim>0&&!b.trimDone&&!b.skipped) return {bi,b,kind:"trim"};
  const ci=b.cuts.findIndex(c=>!c.done); if(ci>=0) return {bi,b,kind:"cut",ci,c:b.cuts[ci]};
  return {bi,b,kind:"leftover"};
}
const isTag=k=>/^C\d+$/.test(String(k||""));
const binName=(b,stickLen)=>b.kind==="crop"?(b.bad?`Short piece ${N().inch(b.len)} (was ${E(b.bad)})`:`Crop ${isTag(b.key)?b.key+" · ":""}${N().inch(b.len)} from the rack`):b.kind==="new"?`New ${Math.round(stickLen/12)} ft stick - not in the count`:b.kind==="current"?`Rest of this stick (${N().inch(b.len)})`:`Full ${Math.round(stickLen/12)} ft stick`;

/* plan everything not cut yet again: the stick in hand first, then crops (incl. a short piece), then rack sticks, then new */
function replan(P){
  const o=P.opt, s=curStep(P); if(!s) return P;
  const cur=s.b, later=P.bins.slice(s.bi+1).filter(b=>!b.closed), started=P.bins.slice(0,s.bi+1);
  const pieces=[...cur.cuts.filter(c=>!c.done),...later.flatMap(b=>b.cuts.filter(c=>!c.done))].map(c=>Object.assign({},c,{done:false,actual:undefined,short:undefined,trimWaste:undefined}));
  // everything on the rack that hasn't been started yet: counted sticks, rack crops, short pieces from bad cuts
  const R=P.rack||{sticks:later.filter(b=>b.kind==="stick").length,crops:[]};
  const startedKeys=new Set(started.map(b=>b.key));
  const sticks=Math.max(0,R.sticks-started.filter(b=>b.kind==="stick").length);
  const crops=R.crops.filter(c=>!startedKeys.has(c.key)).map(c=>({key:c.key,len:c.len}))
    .concat(later.filter(b=>b.kind==="crop"&&b.bad).map(b=>({key:b.key,len:b.len,bad:b.bad})));
  const curLen=cur.skipped?0:remnant(cur,o)-(cur.trim>0&&!cur.trimDone?cur.trim:0);
  const pl=N().plan(pieces,{current:curLen>0?{key:cur.key,len:curLen}:null,crops,sticks,stickLen:P.stickLen},o);
  const fresh=pl.bins.filter(b=>b.kind!=="current");
  const curNew=pl.bins.find(b=>b.kind==="current");
  cur.cuts=cur.cuts.filter(c=>c.done).concat(curNew?curNew.cuts.map(c=>Object.assign({},c,{done:false})):[]);
  const usedCrop=new Set(fresh.map(b=>b.key));
  const taken=started.filter(b=>b.kind==="stick").length; let ns=0, nn=0;
  const nb=fresh.map(b=>({key:b.kind==="stick"?"stick"+(taken+(++ns)):b.kind==="new"?"new"+(++nn):b.key,kind:b.kind,len:b.len,trim:b.trim,trimDone:false,cuts:b.cuts.map(c=>Object.assign({},c,{done:false})),bad:(crops.find(c=>c.key===b.key)||{}).bad||null}));
  // a short piece that no longer gets used still has to go somewhere: its own step, "put it on the rack" / scrap
  crops.filter(c=>c.bad&&!usedCrop.has(c.key)).forEach(c=>nb.push({key:c.key,kind:"crop",len:c.len,trim:0,trimDone:true,cuts:[],bad:c.bad}));
  P.bins=P.bins.slice(0,s.bi+1).concat(nb);
  P.tooLong=(P.tooLong||[]).concat(pl.tooLong);
  return P;
}
const summary=P=>{ const todo=P.bins.filter(b=>!b.closed);
  return {cutsLeft:todo.reduce((a,b)=>a+b.cuts.filter(c=>!c.done).length,0),cutsDone:P.bins.reduce((a,b)=>a+b.cuts.filter(c=>c.done).length,0),
    sticks:todo.filter(b=>b.kind==="stick").length,crops:todo.filter(b=>b.kind==="crop").length,order:todo.filter(b=>b.kind==="new").length}; };

/* ---------- crop tags: gvc_meta "saw_crop_tags" = {profile:{list:[{t,len}], next}} kept in step with offcuts ---------- */
let TAGS=null;
async function loadTags(){ try{ const r=await sb.from("gvc_meta").select("value").eq("key","saw_crop_tags").maybeSingle(); TAGS=(r.data&&r.data.value)||{}; }catch(e){ TAGS={}; } return TAGS; }
async function saveTags(){ if(readOnly()) return; try{ await sb.from("gvc_meta").upsert({key:"saw_crop_tags",value:TAGS,updated_at:new Date().toISOString()},{onConflict:"key"}); }catch(e){} }
/* the lengths on the rack -> [{t,len}]: a length keeps its tag, a new length gets the next tag */
function tagged(pf,lens){ const T=TAGS[pf]=TAGS[pf]||{list:[],next:1}; const pool=T.list.slice(), out=[];
  lens.map(Number).filter(x=>x>0).sort((a,b)=>a-b).forEach(len=>{ const i=pool.findIndex(x=>Math.abs(x.len-len)<1/32);
    if(i>=0){ out.push({t:pool[i].t,len}); pool.splice(i,1); } else out.push({t:"C"+(T.next++),len}); });
  T.list=out; return out; }
const nextTag=pf=>{ const T=TAGS&&TAGS[pf]; return "C"+(T?T.next:1); };

/* ---------- database ---------- */
async function save(row){ if(readOnly()) return true; const r=await sb.from("gvc_cut_plans").update({plan:row.plan,state:row.state,status:row.status}).eq("id",row.id); if(r.error){ toast("Couldn't save the plan: "+r.error.message); return false; } return true; }
const log=(row,text)=>{ row.state=row.state||{}; (row.state.log=row.state.log||[]).push({at:new Date().toISOString(),by:me(),text}); };
/* returns {task id} so Undo can take it back; null when it failed */
async function markCut(c,note){
  if(readOnly()){ toast("Preview - nothing is saved."); return {}; }
  const r=await sb.from("gvc_job_parts").select("qty,cut_qty").eq("id",c.part_id).single(); if(r.error){ toast("Couldn't save: "+r.error.message); return null; }
  const q=r.data.qty||1, n=Math.min(q,(r.data.cut_qty||0)+1), at=new Date().toISOString();
  const u=await sb.from("gvc_job_parts").update({cut_qty:n,cut_at:at,cut_by:me()}).eq("id",c.part_id); if(u.error){ toast("Couldn't save: "+u.error.message); return null; }
  const t=await sb.from("gvc_part_tasks").insert({part_id:c.part_id,job_no:c.job_no,part_no:c.part_no,task:"cut",qty:n,done_by:me(),done_at:at,undone:false,logged_by:me(),note:note||"saw plan"}).select("id").maybeSingle();
  return {part:c.part_id,before:r.data.cut_qty||0,task:t&&t.data?t.data.id:null}; }
async function stockRow(pf){ const r=await sb.from("gvc_structural_stock").select("*").eq("profile",pf).maybeSingle(); return r.data||null; }
async function rackUpdate(P,b,rem,tag){
  if(readOnly()) return null;
  const before=await stockRow(P.profile);
  const row=before?clone(before):{profile:P.profile,sticks:0,stick_ft:P.stickLen/12,offcuts:[],keep_in:P.opt.keep};
  let off=(row.offcuts||[]).map(Number);
  if(!TAGS) await loadTags();
  const T=TAGS[P.profile]=TAGS[P.profile]||{list:[],next:1};
  if(b.kind==="stick"||b.kind==="new") row.sticks=Math.max(0,(row.sticks||0)-1);
  else if(b.kind==="crop"&&!b.bad&&off.length){
    let k=-1; if(isTag(b.key)){ const tg=T.list.find(x=>x.t===b.key); if(tg) k=off.findIndex(x=>Math.abs(x-tg.len)<1/32); }
    if(k<0){ k=0; off.forEach((x,i)=>{ if(Math.abs(x-b.len)<Math.abs(off[k]-b.len)) k=i; }); }
    const gone=off.splice(k,1)[0]; const ti=T.list.findIndex(x=>x.t===b.key||Math.abs(x.len-gone)<1/32); if(ti>=0) T.list.splice(ti,1); }
  if(rem>=P.opt.keep){ const len=Math.round(rem*16)/16; off.push(len); const t=tag||("C"+T.next); T.list.push({t,len}); T.next=Math.max(T.next,+t.slice(1)+1); }
  const w=await sb.from("gvc_structural_stock").upsert({profile:P.profile,sticks:row.sticks||0,stick_ft:row.stick_ft||P.stickLen/12,offcuts:off.sort((a,b)=>a-b),keep_in:row.keep_in||P.opt.keep,counted_by:me()||null,counted_at:new Date().toISOString()},{onConflict:"profile"});
  if(w.error) toast("Couldn't update the rack: "+w.error.message);
  await saveTags();
  return {stock:before};
}
/* put the database back the way it was before a step (Undo) */
async function undoDb(u){
  if(readOnly()||!u) return;
  if(u.cut){ await sb.from("gvc_job_parts").update({cut_qty:u.cut.before}).eq("id",u.cut.part);
    if(u.cut.task) await sb.from("gvc_part_tasks").update({undone:true}).eq("id",u.cut.task); }
  if(u.rack){ const s=u.rack.stock;
    if(s) await sb.from("gvc_structural_stock").upsert({profile:s.profile,sticks:s.sticks,stick_ft:s.stick_ft,offcuts:s.offcuts,keep_in:s.keep_in,counted_by:s.counted_by,counted_at:s.counted_at},{onConflict:"profile"});
    await loadTags(); const s2=s||{offcuts:[]}; if(u.rack.pf){ const T=TAGS[u.rack.pf]; if(T) T.list=T.list.filter(x=>(s2.offcuts||[]).some(o=>Math.abs(o-x.len)<1/32)); await saveTags(); } }
}

/* ---------- start / find plans ---------- */
async function startPlan({profile,parts,sticks,stickFt,crops,keep,jobs}){
  const pieces=[]; parts.forEach(p=>{ const left=Math.max(0,(p.qty||1)-(p.cut_qty||0)); if(p.not_ordered) return;
    for(let k=0;k<left;k++) pieces.push({id:p.id+":"+k,part_id:p.id,part_no:p.part_no,job_no:p.job_no,len:+p.cut_len,ends:p.end_cuts||"",thumb:p.thumb_path||null,pdf:p.pdf_path||null}); });
  if(!pieces.length){ toast("Nothing left to cut in "+profile); return null; }
  const opt=Object.assign({},N().DEF,{keep:keep||12}), stickLen=stickFt*12;
  const rc=crops.map(c=>({key:c.t,len:c.len}));
  const pl=N().plan(pieces,{crops:rc,sticks,stickLen},opt);
  const P={profile,stickLen,opt,tooLong:pl.tooLong,rack:{sticks,crops:rc},bins:pl.bins.map(b=>({key:b.key,kind:b.kind,len:b.len,trim:b.trim,trimDone:false,cuts:b.cuts.map(c=>Object.assign({},c,{done:false}))}))};
  const old=await sb.from("gvc_cut_plans").select("id").eq("profile",profile).eq("status","active");
  if((old.data||[]).length) await sb.from("gvc_cut_plans").update({status:"cancelled"}).in("id",old.data.map(x=>x.id));
  const ins=await sb.from("gvc_cut_plans").insert({profile,jobs,plan:P,state:{log:[{at:new Date().toISOString(),by:me(),text:"Plan made"}]},created_by:me()}).select().single();
  if(ins.error){ toast("Couldn't save the plan: "+ins.error.message); return null; }
  return ins.data;
}
window.gvcSawActive=async()=>{ const r=await sb.from("gvc_cut_plans").select("*").eq("status","active"); return r.data||[]; };
window.gvcSawSummary=P=>summary(P);
window.__gvcSawTest={replan,curStep,remnant,summary,cons,tagged,setTags:t=>{ TAGS=t; }};

/* ================= the station ================= */
window.gvcSawStation=async function(jobNo){
  const ov=document.createElement("div"); ov.className="spv"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-label","Saw station");
  ov.innerHTML=`<div class="spb"><div class="nx">Loading…</div></div>`; document.body.appendChild(ov);
  const pages=[{k:"list"}];
  let busy=false;
  const top=()=>pages[pages.length-1];
  const go=p=>{ pages.push(p); draw(); };
  const close=()=>{ ov.remove(); if(typeof window.gvcSawClosed==="function") window.gvcSawClosed(); };
  const back=()=>{ const b=document.querySelector(".bcf"); if(b&&ov.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING){ const x=[...document.querySelectorAll(".bcf")].pop().querySelector("[data-x]"); if(x){ x.click(); return true; } }
    if(pages.length>1){ pages.pop(); draw(); } else close(); return true; };
  ov.__back=back;   // a11y.js: phone Back / Esc go here

  /* ---------- data ---------- */
  let all=[], S={}, RUS=new Set(), ACT={};
  const pick=new Set([jobNo]);
  const cnt={};   // profile -> {sticks, ft, crops:[{t,len}], keep}
  async function load(){
    const [jr,st,rm]=await Promise.all([
      sb.from("gvc_job_parts").select("id,job_no,part_no,profile,material,qty,cut_qty,cut_len,not_ordered,end_cuts,thumb_path,pdf_path").eq("process","saw"),
      sb.from("gvc_structural_stock").select("*"),
      sb.from("gvc_russel_materials").select("profile").then(x=>x,()=>({data:[]}))]);
    all=(jr.data||[]).filter(p=>p.profile&&+p.cut_len>0);
    S={}; (st.data||[]).forEach(x=>{ S[x.profile]=x; });
    RUS=new Set(((rm&&rm.data)||[]).map(x=>x.profile));
    await loadTags(); await loadAct();
  }
  async function loadAct(){ ACT={}; (await window.gvcSawActive()).forEach(x=>{ ACT[x.profile]=x; }); }
  const stickFt=pf=>/HSS|HSR/i.test(pf)&&!/RD CRN|6061/i.test(pf)?24:/SCH\s*\d+/i.test(pf)?21:20;
  const jobsList=()=>[...new Set(all.map(p=>p.job_no))].sort(nat);
  const partsOf=pf=>all.filter(p=>pick.has(p.job_no)&&p.profile===pf&&!p.not_ordered);
  const pieces=pf=>{ const out=[]; partsOf(pf).forEach(p=>{ const left=Math.max(0,(p.qty||1)-(p.cut_qty||0)); for(let i=0;i<left;i++) out.push({id:p.id+":"+i,part_no:p.part_no,len:+p.cut_len,ends:p.end_cuts||""}); }); return out; };
  const C=pf=>cnt[pf]||(cnt[pf]={sticks:S[pf]?S[pf].sticks:0,ft:S[pf]?+S[pf].stick_ft:stickFt(pf),crops:tagged(pf,S[pf]?S[pf].offcuts||[]:[]),keep:S[pf]&&S[pf].keep_in!=null?+S[pf].keep_in:12});
  const planOf=pf=>{ const c=C(pf); return N().plan(pieces(pf),{crops:c.crops.map(x=>({key:x.t,len:x.len})),sticks:c.sticks,stickLen:c.ft*12},{keep:c.keep}); };
  async function saveCount(pf){ if(readOnly()) return true; const c=C(pf);
    const r=await sb.from("gvc_structural_stock").upsert({profile:pf,sticks:c.sticks,stick_ft:c.ft,offcuts:c.crops.map(x=>x.len),keep_in:c.keep,counted_by:me()||null,counted_at:new Date().toISOString()},{onConflict:"profile"});
    if(r.error){ toast("Couldn't save the count: "+r.error.message); return false; }
    S[pf]=Object.assign({},S[pf]||{},{profile:pf,sticks:c.sticks,stick_ft:c.ft,offcuts:c.crops.map(x=>x.len),keep_in:c.keep,counted_by:me(),counted_at:new Date().toISOString()});
    TAGS[pf]=TAGS[pf]||{list:[],next:1}; TAGS[pf].list=c.crops.slice(); await saveTags(); return true; }

  /* ---------- shell ---------- */
  const head=(title,sub,pf,backTxt)=>`<div class="sph"><button type="button" class="spbk" data-back aria-label="${E(backTxt||"Back")}">${pages.length>1?"← "+E(backTxt||"Back"):"✕ Close"}</button>${pf&&PF()?PF().svg(pf,52):""}<div class="spt"><b>${E(title)}</b>${sub?`<span>${sub}</span>`:""}</div></div>`;
  const wireShell=()=>{ ov.querySelectorAll("[data-back]").forEach(b=>b.onclick=back); };
  const act=async f=>{ if(busy) return; busy=true; try{ await f(); }catch(e){ toast(e.message||String(e)); } finally{ busy=false; } draw(); };
  let drawing=0;
  async function draw(){ const my=++drawing; const p=top();
    if(p.k==="list") return listPage();
    if(p.k==="count") return countPage(p.pf);
    if(p.k==="plan") return planPage(p.pf);
    if(p.k==="cut") return cutPage(p, my);
    if(p.k==="drw") return drwPage(p);
  }

  /* ---------- 1. materials ---------- */
  function status(pf){
    const a=ACT[pf]; if(a){ const s=summary(a.plan); return s.cutsLeft?{c:"c-cut",t:`Cutting · ${s.cutsDone} of ${s.cutsDone+s.cutsLeft}`}:{c:"c-done",t:"All cut"}; }
    if(!S[pf]||!S[pf].counted_at) return {c:"c-new",t:"Count it"};
    const r=planOf(pf); if(r.order) return {c:"c-bad",t:`Order ${r.order} stick${r.order>1?"s":""}`};
    return {c:"c-ok",t:"Ready to cut"};
  }
  function listPage(){
    const profs=[...new Set(all.filter(p=>pick.has(p.job_no)&&!p.not_ordered).map(p=>p.profile))].filter(pf=>pieces(pf).length||ACT[pf]).sort(nat);
    const order=[]; profs.forEach(pf=>{ if(ACT[pf]||!S[pf]) return; const r=planOf(pf); if(r.order) order.push(`${r.order} x ${C(pf).ft}' ${pf}`); });
    const notCounted=profs.filter(pf=>!ACT[pf]&&!S[pf]).length;
    ov.innerHTML=head("Saw station",`${[...pick].sort(nat).map(E).join(" + ")} · ${profs.length} material${profs.length===1?"":"s"}`)+`<div class="spb">
      <div class="hdr">Cutting for</div><div class="jchips">${jobsList().map(j=>`<button type="button" data-j="${E(j)}" class="${pick.has(j)?"on":""}" aria-pressed="${pick.has(j)}">${E(j)}</button>`).join("")}</div>
      <div class="hdr">Materials · tap one</div>
      ${profs.length?profs.map(pf=>{ const st=status(pf), pc=pieces(pf), nd=partsOf(pf).filter(p=>!p.thumb_path).length;
        return `<button type="button" class="ml" data-pf="${E(pf)}">${PF()?PF().svg(pf,56):""}<span class="mn"><b>${E(pf)}</b><span>${pc.length} pcs to cut${pc.length?` · longest ${N().inch(Math.max(...pc.map(x=>x.len)))}`:""}${nd?` · <b class="bad" style="display:inline">${nd} without a drawing</b>`:""}</span></span><span class="chip ${st.c}">${E(st.t)}</span></button>`; }).join("")
        :`<div class="card">Nothing left to cut for ${[...pick].map(E).join(" + ")}.</div>`}
      ${order.length||notCounted?`<div class="card"><b>To order from Russel</b>${order.length?order.map(x=>`<div class="nx" style="margin-top:4px">${E(x)}</div>`).join(""):`<div class="nx">Nothing so far.</div>`}${notCounted?`<div class="nx" style="margin-top:6px">${notCounted} material${notCounted>1?"s":""} not counted yet - count them to know what to order.</div>`:""}
        ${order.length?`<button type="button" class="b" data-copy style="margin-top:10px;width:100%">Copy order list</button>`:""}</div>`:""}
    </div>`;
    wireShell();
    ov.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{ const j=b.dataset.j; if(pick.has(j)&&pick.size>1) pick.delete(j); else pick.add(j); draw(); });
    ov.querySelectorAll("[data-pf]").forEach(b=>b.onclick=()=>{ const pf=b.dataset.pf, a=ACT[pf];
      if(a&&canCut()) go({k:"cut",pf,row:a}); else go({k:"count",pf}); });
    const cp=ov.querySelector("[data-copy]"); if(cp) cp.onclick=async()=>{ const t=order.join("\n"); try{ await navigator.clipboard.writeText(t); cp.textContent="Copied ✓"; }catch(e){ prompt("Copy this:",t); } };
  }

  /* ---------- 2. count ---------- */
  function countPage(pf){
    const c=C(pf), I=N().inch, last=S[pf]&&S[pf].counted_at?`Last count: ${E(S[pf].counted_by||"?")}, ${new Date(S[pf].counted_at).toLocaleDateString("en-CA",{month:"short",day:"numeric"})}`:"Not counted yet";
    ov.innerHTML=head("Count",E(pf),pf)+`<div class="spb">
      ${PF()?`<div class="card">${PF().card(pf,110)}${RUS.size&&!RUS.has(pf)?`<div class="nx">Not on Russel's list yet</div>`:""}</div>`:""}
      <div class="nx">Go to the rack and count ${E(pf)}. ${last}.</div>
      <button type="button" class="b" data-talk>🎤 Say it: "3 full sticks and a 61 inch crop"</button>
      <div class="card"><div class="cnt"><div><b style="font-size:17px">Full sticks</b><div class="nx"><select data-ft aria-label="Stick length">${[20,21,24,40].map(f=>`<option value="${f}"${f===c.ft?" selected":""}>${f} ft</option>`).join("")}</select></div></div>
        <div class="pm"><button type="button" data-sm aria-label="One less">−</button><output aria-live="polite">${c.sticks}</output><button type="button" data-sp aria-label="One more">+</button></div></div></div>
      <div class="card"><b style="font-size:17px">Crops on the rack</b><div class="nx" style="margin:2px 0 10px">Usable pieces. Each has a tag - write it on the piece with a paint marker.</div>
        <div class="crops">${c.crops.length?c.crops.map((x,i)=>`<span class="crop"><b>${E(x.t)}</b> ${I(x.len)}<button type="button" data-rm="${i}" aria-label="Remove crop ${E(x.t)}">✕</button></span>`).join(""):`<span class="nx">None</span>`}</div>
        <div class="addc" style="margin-top:10px"><input data-add inputmode="decimal" placeholder='Add a crop, e.g. 48 1/2' autocomplete="off" aria-label="Crop length in inches"><button type="button" class="b" data-addb>Add</button></div>
        <div class="nx bad" data-addmsg></div></div>
      <details class="set card"><summary>Settings for ${E(pf)}</summary><label>Keep crops longer than (inches)<input data-keep inputmode="decimal" value="${c.keep}" style="width:80px"></label><div class="nx" style="margin-top:6px">Anything shorter is scrap.</div></details>
    </div><div class="spf"><button type="button" class="b go" data-next>Next: see the plan →</button></div>`;
    wireShell();
    const q=s=>ov.querySelector(s);
    q("[data-sm]").onclick=()=>{ c.sticks=Math.max(0,c.sticks-1); draw(); };
    q("[data-sp]").onclick=()=>{ c.sticks++; draw(); };
    q("[data-ft]").onchange=e=>{ c.ft=+e.target.value; };
    q("[data-keep]").onchange=e=>{ const v=N().parseIn(e.target.value); if(v>0) c.keep=v; };
    ov.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{ c.crops.splice(+b.dataset.rm,1); draw(); });
    const add=()=>{ const inp=q("[data-add]"), v=N().parseIn(inp.value); if(!(v>0)){ q("[data-addmsg]").textContent=inp.value.trim()?"Can't read that - use inches like 36 or 48 1/2":""; return; }
      const T=TAGS[pf]=TAGS[pf]||{list:[],next:1}; c.crops.push({t:"C"+(T.next++),len:Math.round(v*16)/16}); c.crops.sort((a,b)=>a.len-b.len); draw(); setTimeout(()=>{ const i=ov.querySelector("[data-add]"); if(i) i.focus(); },30); };
    q("[data-addb]").onclick=add; q("[data-add]").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } };
    q("[data-talk]").onclick=async()=>{ const said=await window.gvcDictate(pf); if(said==null) return;
      const h=N().parseStockSpeech(said);
      const bits=[h.sticks!=null?`${h.sticks} full stick${h.sticks===1?"":"s"}${h.stickFt?` at ${h.stickFt} ft`:""}`:"",h.crops.length?`crop${h.crops.length>1?"s":""} ${h.crops.map(x=>I(x)).join(", ")}`:""].filter(Boolean);
      if(!bits.length){ await ask("Didn't catch it",`You said: “${E(said)}”. Couldn't pick out any sticks or lengths - try again or use the buttons.`,"OK","Close"); return; }
      const ok=await ask("Is this right?",`You said: “${E(said)}”<br><b style="font-size:17px">${E(bits.join(" · "))}</b>${h.sticks==null?`<br>Sticks stay at ${c.sticks}.`:""}${!h.crops.length?"<br>Crops stay as they are.":"<br>This replaces the crops."}`,"Use this","Cancel");
      if(!ok) return;
      if(h.sticks!=null) c.sticks=h.sticks; if(h.stickFt&&[20,21,24,40].includes(h.stickFt)) c.ft=h.stickFt;
      if(h.crops.length) c.crops=tagged(pf,h.crops);
      draw(); };
    q("[data-next]").onclick=()=>act(async()=>{ if(await saveCount(pf)) pages.push({k:"plan",pf}); });
  }

  /* ---------- 3. plan ---------- */
  function planPage(pf){
    const c=C(pf), r=planOf(pf), I=N().inch, pc=pieces(pf);
    const usedCrops=r.bins.filter(b=>b.kind==="crop"), usedSt=r.bins.filter(b=>b.kind==="stick").length;
    const noDraw=partsOf(pf).filter(p=>!p.thumb_path&&(p.qty||1)>(p.cut_qty||0));
    const toRack=r.bins.filter(b=>b.leftKind==="crop").map(b=>I(b.left));
    ov.innerHTML=head("Plan",E(pf),pf)+`<div class="spb">
      <div class="card"><div class="kv" style="font-size:16px;gap:8px 18px"><span>Pieces <b>${pc.length}</b></span><span>Crops <b>${usedCrops.length?usedCrops.map(b=>`${E(b.key)} (${I(b.len)})`).join(", "):"none"}</b></span><span>Full sticks <b>${usedSt} of ${c.sticks}</b></span><span>Scrap <b>${I(r.scrap)}</b></span>${toRack.length?`<span>Back on the rack <b>${toRack.join(", ")}</b></span>`:""}</div>
        ${r.order?`<div class="bad" style="font-size:18px;font-weight:700;margin-top:10px">Short ${r.order} × ${c.ft} ft stick${r.order>1?"s":""} - order from Russel, or start and cut what's here</div>`:`<div class="ok" style="font-size:18px;font-weight:700;margin-top:10px">Enough in the shop ✓</div>`}
        ${r.tooLong.length?`<div class="bad" style="margin-top:6px">Longer than a ${c.ft} ft stick (not planned): ${r.tooLong.map(x=>E(x.part_no)+" "+I(x.len)).join(", ")}</div>`:""}</div>
      <div class="hdr">Stick by stick</div>
      ${r.bins.map((b,i)=>`<div class="stk2"><b>${i+1}. ${binName(b,c.ft*12)}</b><div style="margin-top:4px">${b.cuts.map(x=>`${I(x.len)} ${E(x.part_no)}`).join(" · ")}</div><div style="margin-top:2px">${b.leftKind==="crop"?`Leftover ${I(b.left)} → rack`:b.leftKind==="scrap"?`Scrap ${I(b.left)}`:"No leftover"}</div></div>`).join("")}
      ${noDraw.length?`<div class="card" style="border-color:#ff8a7a"><b class="bad">No drawing yet: ${noDraw.map(p=>E(p.part_no)).join(", ")}</b><div class="nx" style="margin-top:4px">Every saw part needs a drawing showing the angles and where the length is measured. Add it in Parts &amp; drawings first.</div></div>`:""}
    </div><div class="spf">${canCut()?(noDraw.length?`<button type="button" class="b go" disabled>✂ Start cutting</button><button type="button" class="b" data-start>I've checked the angles - start anyway</button>`:`<button type="button" class="b go" data-start>✂ Start cutting</button>`):`<div class="nx">Cutting from the app is on Kyle's login for now.</div>`}</div>`;
    wireShell();
    const st=ov.querySelector("[data-start]"); if(st) st.onclick=()=>act(async()=>{
      if(ACT[pf]&&!(await ask("Start over?",`There's already a plan being cut for ${E(pf)}. Throw it away and start this one?`,"Start over","Keep the old one"))) return;
      const row=await startPlan({profile:pf,parts:partsOf(pf),sticks:c.sticks,stickFt:c.ft,crops:c.crops,keep:c.keep,jobs:[...pick].sort(nat)});
      if(!row) return; ACT[pf]=row; pages.length=1; pages.push({k:"cut",pf,row}); });
  }

  /* ---------- 4. cut, one step at a time ---------- */
  function cutPage(pg,my){
    const row=pg.row, P=row.plan, o=P.opt, I=N().inch, F=N().ftin, s=curStep(P);
    const sm=summary(P), tot=sm.cutsDone+sm.cutsLeft;
    const hist=(row.state&&row.state.hist)||[];
    const undoBtn=hist.length?`<button type="button" class="b" data-undo>↶ Undo: ${E(hist[hist.length-1].label)}</button>`:"";
    const sub=`${(row.jobs||[]).map(E).join(" + ")}${sm.order?` · <span class="bad">${sm.order} stick${sm.order>1?"s":""} to order</span>`:""}`;
    if(!s){
      const left=P.bins.filter(b=>!b.skipped).map(b=>remnant(b,o)), toRack=left.filter(x=>x>=o.keep), scrap=left.filter(x=>x<o.keep).reduce((a,x)=>a+x,0);
      ov.innerHTML=head(P.profile,sub,P.profile,"Materials")+`<div class="spb"><div class="card"><div class="big ok" style="font-size:44px">All cut ✓</div>
        <div class="kv" style="margin-top:10px"><span>Cut <b>${sm.cutsDone} pieces</b></span><span>On the rack <b>${toRack.length?toRack.map(I).join(", "):"none"}</b></span><span>Scrap <b>${I(scrap)}</b></span></div>
        ${(P.tooLong||[]).length?`<div class="bad" style="margin-top:10px">Longer than a stick - not planned: ${P.tooLong.map(c=>E(c.part_no)+" "+I(c.len)).join(", ")}</div>`:""}</div>${undoBtn}</div>
        <div class="spf"><button type="button" class="b go" data-fin>Done</button></div>`;
      wireShell(); wireUndo(row);
      ov.querySelector("[data-fin]").onclick=()=>act(async()=>{ if(row.status!=="done"){ row.status="done"; log(row,"All cut"); await save(row); } delete ACT[P.profile]; await load(); pages.length=1; });
      return; }
    const b=s.b, bn=P.bins.indexOf(b)+1, nBins=P.bins.length;
    const pct=Math.round(100*sm.cutsDone/Math.max(1,tot));
    const where=`<div class="stk2"><b>Cut ${Math.min(tot,sm.cutsDone+1)} of ${tot} · ${b.kind==="crop"&&!b.bad?"piece":"stick"} ${bn} of ${nBins}</b><div style="margin-top:3px">${binName(b,P.stickLen)}${b.kind==="new"?` <span class="bad">- grab one if it's here, or stop and order</span>`:""}</div><div class="bar" style="margin-top:8px"><i style="width:${pct}%"></i></div></div>`;
    let body="", foot="";
    const skipLbl=`Skip this ${b.kind==="crop"?"piece":"stick"}`;
    if(s.kind==="trim"){ body=`<div class="card"><div class="big" style="font-size:40px">Square one end</div><div class="nx" style="margin-top:6px">Take about 1/4" off the mill end of the new stick so the first cut measures from a square end.</div></div>${undoBtn}`;
      foot=`<button type="button" class="b go" data-trim>Done - end is square</button><div class="row3"><button type="button" class="b" data-skip>${skipLbl}</button></div>`; }
    else if(s.kind==="cut"){ const c=s.c;
      const nxt=b.cuts.slice(s.ci+1).find(x=>!x.done);
      body=`<div class="card"><div class="big">${I(c.len)}</div>${c.len>=24?`<div class="bigs">${F(c.len)}</div>`:""}
        <div class="pn">${E(c.part_no)} <span style="color:#9aa0a8;font-weight:600">· ${E(c.job_no)}</span></div>
        <div class="ends">${E(c.ends||"square both ends")}${c.miter?" · measured to the long point":""}</div>
        <div data-drwslot>${c.thumb?`<div class="nx" style="margin-top:10px">Loading drawing…</div>`:`<div class="nodrw">No drawing for ${E(c.part_no)} - check the angles with Kyle before cutting.</div>`}</div></div>
        <div class="nx">${nxt?`Next on this ${b.kind==="crop"?"piece":"stick"}: ${I(nxt.len)} · ${E(nxt.part_no)}`:`Last cut on this ${b.kind==="crop"?"piece":"stick"} - then the leftover.`}</div>${undoBtn}`;
      foot=`<button type="button" class="b go" data-done>✓ Cut - next</button><div class="row3"><button type="button" class="b warn" data-wrong>Cut wrong…</button><button type="button" class="b" data-skip>${skipLbl}</button></div>`; }
    else { const rem=remnant(b,o), keep=rem>=o.keep, tg=keep?nextTag(P.profile):"";
      body=`<div class="card"><div class="nx">Left of this ${b.kind==="crop"?"piece":"stick"}</div><div class="big ${keep?"ok":""}">${I(rem)}</div>
        <div class="pn">${b.cuts.length?"":"Nothing to cut from it now. "}${keep?`Write <span class="bad">${E(tg)} · ${I(rem)}</span> on it and put it on the rack`:rem>0?`Scrap (under ${I(o.keep)})`:"Nothing left"}</div>
        ${keep?`<div class="nx">It's saved as crop ${E(tg)} of ${E(P.profile)} for the next plan.</div>`:""}</div>${undoBtn}`;
      foot=`<button type="button" class="b go" data-left>${keep?"Done - it's on the rack":"Done"}</button>`; }
    ov.innerHTML=head(P.profile,sub,P.profile,"Materials")+`<div class="spb">${where}${body}</div><div class="spf">${foot}</div>`;
    wireShell(); wireUndo(row);
    const q=sel=>ov.querySelector(sel);
    if(s.kind==="cut"&&s.c.thumb){ const c=s.c; sign([c.thumb,c.pdf]).then(()=>{ if(my!==drawing) return; const slot=q("[data-drwslot]"); if(!slot) return;
      slot.innerHTML=urls[c.thumb]?`<img class="drw" data-drw src="${urls[c.thumb]}" alt="Drawing ${E(c.part_no)} - tap to enlarge">`:`<div class="nodrw">Couldn't load the drawing for ${E(c.part_no)}.</div>`;
      const im=slot.querySelector("[data-drw]"); if(im) im.onclick=()=>go({k:"drw",title:c.part_no,img:urls[c.thumb],pdf:c.pdf?urls[c.pdf]:null}); }); }
    // every step: remember the plan before it, plus what to put back in the database, so Undo can take it back
    const step=(label,f)=>act(async()=>{ const before=clone(P); const u=await f(); if(u===false) return;
      row.state=row.state||{}; const H=row.state.hist=(row.state.hist||[]); H.push({label,plan:before,db:u||null}); if(H.length>10) H.shift();
      await save(row); });
    if(q("[data-trim]")) q("[data-trim]").onclick=()=>step("squared end",async()=>{ b.trimDone=true; log(row,`Squared end, ${b.key}`); });
    if(q("[data-done]")) q("[data-done]").onclick=()=>step(`cut ${s.c.part_no} ${I(s.c.len)}`,async()=>{ const c=s.c; const m=await markCut(c); if(!m) return false; c.done=true; c.actual=c.len; log(row,`Cut ${c.part_no} ${I(c.len)}`); return {cut:m}; });
    if(q("[data-wrong]")) q("[data-wrong]").onclick=()=>wrong(row,s,step);
    if(q("[data-skip]")) q("[data-skip]").onclick=()=>skip(row,s,step);
    if(q("[data-left]")) q("[data-left]").onclick=()=>step(`${b.kind==="crop"?"piece":"stick"} finished`,async()=>{ const rem=remnant(b,o), tg=rem>=o.keep?nextTag(P.profile):null; const r=await rackUpdate(P,b,rem,tg); b.closed=true; log(row,`${b.key} finished, ${tg?"crop "+tg+" "+I(rem)+" to the rack":"scrap "+I(rem)}`); return r?{rack:Object.assign(r,{pf:P.profile})}:null; });
  }
  function wireUndo(row){ const u=ov.querySelector("[data-undo]"); if(!u) return;
    u.onclick=()=>act(async()=>{ const H=row.state.hist||[]; const h=H.pop(); if(!h) return;
      await undoDb(h.db); row.plan=h.plan; row.status="active"; log(row,"Undo: "+h.label); await save(row); ACT[row.profile]=row;
      const pg=top(); if(pg.k==="cut") pg.row=row; }); }

  /* cut wrong: how long is it really? -> within tolerance / trim / use as is / recut */
  function wrong(row,s,step){
    const P=row.plan, c=s.c, o=P.opt, I=N().inch, tol=c.tol!=null?c.tol:0.125;
    const sh=document.createElement("div"); sh.className="bcf"; sh.style.zIndex=10030;
    sh.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Cut wrong"><div class="t">Cut wrong · ${E(c.part_no)}</div>
      <div class="s">Should be ${I(c.len)} (+0 / −${I(tol)}). How long is it?</div>
      <input class="len" data-l inputmode="decimal" placeholder='e.g. 35 7/8' autocomplete="off" aria-label="Actual length in inches">
      <div data-res></div><div class="bcfa"><button type="button" data-x>Cancel</button></div></div>`;
    document.body.appendChild(sh);
    const inp=sh.querySelector("[data-l]"), res=sh.querySelector("[data-res]"); setTimeout(()=>inp.focus(),80);
    const closeSh=()=>sh.remove(); sh.querySelector("[data-x]").onclick=closeSh;
    const show=()=>{ const a=N().parseIn(inp.value); if(!(a>0)){ res.innerHTML=inp.value.trim()?`<div class="s bad" style="margin-top:8px">Can't read that - use inches like 35 7/8 or 35.875</div>`:""; return; }
      const d=a-c.len;
      if(d<=1e-9&&d>=-tol-1e-9){ res.innerHTML=`<div class="bcfa"><div class="s ok">${I(a)} is inside the tolerance - it's a good part.</div><button type="button" class="go" data-good>Mark it cut</button></div>`;
        res.querySelector("[data-good]").onclick=()=>{ closeSh(); step(`cut ${c.part_no} ${I(a)}`,async()=>{ const m=await markCut(c,`cut ${I(a)} (inside tolerance)`); if(!m) return false; c.done=true; c.actual=a; log(row,`Cut ${c.part_no} ${I(a)}`); replan(P); return {cut:m}; }); }; return; }
      if(d>0){ res.innerHTML=`<div class="bcfa"><div class="s">It's ${I(d)} long. Trim it to ${I(c.len)}.</div><button type="button" class="go" data-trimmed>Trimmed - mark it cut</button></div>`;
        res.querySelector("[data-trimmed]").onclick=()=>{ closeSh(); step(`cut ${c.part_no} (trimmed)`,async()=>{ const m=await markCut(c,`cut ${I(d)} long, trimmed`); if(!m) return false; c.done=true; c.actual=c.len; c.trimWaste=d+o.kerf; log(row,`Cut ${c.part_no} ${I(d)} long, trimmed`); replan(P); return {cut:m}; }); }; return; }
      // short: Kyle decides case by case -> use as is (flag him) or recut. Show what a recut takes first.
      const keep=a>=o.keep;
      const what=clone(P); const ws=curStep(what); const wc=ws.b.cuts[ws.ci];
      ws.b.waste=(ws.b.waste||0)+a+o.kerf; const badKey="short-"+Date.now();
      if(keep) what.bins.splice(ws.bi+1,0,{key:badKey,kind:"crop",len:a,trim:0,trimDone:true,cuts:[],bad:wc.part_no});
      replan(what); const after=summary(what), before=summary(P);
      const from=(()=>{ const hit=what.bins.find(bb=>!bb.closed&&bb.cuts.some(x=>x.part_id===c.part_id&&!x.done)); return hit?binName(hit,what.stickLen):"?"; })();
      const more=after.order-before.order;
      res.innerHTML=`<div class="bcfa"><div class="s bad">${I(-d)} short (${I(a)} instead of ${I(c.len)}).</div>
        <button type="button" class="spopt" data-asis><b>Use as is</b><span>Keep it for ${E(c.part_no)}, marked ${I(-d)} short. Kyle gets a to-do to sign off.</span></button>
        <button type="button" class="spopt" data-recut><b>Recut</b><span>New ${E(c.part_no)} comes from: ${E(from)}.${more>0?` <b class="bad">Needs ${more} more stick${more>1?"s":""} ordered.</b>`:" No extra stick needed."} The short piece ${keep?"is kept as a crop and planned into the other cuts":`goes to scrap (under ${I(o.keep)})`}.</span></button></div>`;
      res.querySelector("[data-asis]").onclick=()=>{ closeSh(); step(`${c.part_no} used ${I(-d)} short`,async()=>{ const m=await markCut(c,`cut ${I(-d)} short (${I(a)}) - used as is, Kyle to sign off`); if(!m) return false;
          c.done=true; c.actual=a; c.short=-d; log(row,`Cut ${c.part_no} ${I(-d)} short, used as is`); replan(P);
          if(!readOnly()){ const jid=(typeof jobs!=="undefined"?jobs:[]).concat(typeof archivedJobs!=="undefined"?archivedJobs:[]).find(j=>window.jobNum&&jobNum(j.name)===c.job_no);
            await sb.from("gvc_todos").insert({text:`Sign off: ${c.part_no} (${c.job_no}) was cut ${I(-d)} short - ${I(a)} instead of ${I(c.len)}, used as is (${me()})`,job_id:jid?jid.id:null,source:"crew",from_name:me()}); }
          return {cut:m}; }); };
      res.querySelector("[data-recut]").onclick=()=>{ closeSh(); step(`${c.part_no} recut`,async()=>{ const cs=curStep(P);
          cs.b.waste=(cs.b.waste||0)+a+o.kerf;
          if(keep) P.bins.splice(cs.bi+1,0,{key:badKey,kind:"crop",len:a,trim:0,trimDone:true,cuts:[],bad:c.part_no});
          log(row,`${c.part_no} cut ${I(-d)} short (${I(a)}) - recut, ${keep?"piece kept as a crop":"piece scrapped"}`);
          replan(P); }); };
    };
    inp.oninput=show; inp.onkeydown=e=>{ if(e.key==="Enter") show(); };
  }
  /* bad end, bent, wrong size: how much of it is usable? 0 = none */
  function skip(row,s,step){
    const P=row.plan, b=s.b, I=N().inch, o=P.opt, what=b.kind==="crop"?"piece":"stick";
    const sh=document.createElement("div"); sh.className="bcf"; sh.style.zIndex=10030;
    sh.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Skip this ${what}"><div class="t">Skip this ${what}</div>
      <div class="s">Bad end, bent, wrong size? How much of what's left is usable? Leave empty or 0 if none - it's planned around.</div>
      <input class="len" data-l inputmode="decimal" placeholder="usable inches, e.g. 200" autocomplete="off" aria-label="Usable inches">
      <div class="bcfa"><button type="button" class="go" data-ok>Plan around it</button><button type="button" data-x>Cancel</button></div></div>`;
    document.body.appendChild(sh);
    const inp=sh.querySelector("[data-l]"); setTimeout(()=>inp.focus(),80);
    sh.querySelector("[data-x]").onclick=()=>sh.remove();
    sh.querySelector("[data-ok]").onclick=()=>{ const v=N().parseIn(inp.value)||0; sh.remove(); step(`skipped ${what}`,async()=>{
      const rem=remnant(b,o); let u=null;
      if(v>0&&v<rem){ b.waste=(b.waste||0)+(rem-v); log(row,`${b.key}: only ${I(v)} usable`); }
      else if(!(v>0)){ b.skipped=true; b.waste=(b.waste||0)+rem; log(row,`${b.key} skipped - not usable`); }
      replan(P);
      if(b.skipped){ b.closed=true; const r=await rackUpdate(P,b,0); if(r) u={rack:Object.assign(r,{pf:P.profile})}; }
      return u; }); };
  }

  /* ---------- drawing, inside the station (Back returns to the same cut) ---------- */
  function drwPage(p){
    ov.innerHTML=head("Drawing · "+p.title,"Pinch or + / − to zoom",null,"Back to the cut")+`<div class="spb" style="max-width:none"><div class="zbox" data-zb><img data-zi src="${E(p.img)}" alt="Drawing ${E(p.title)}" style="width:100%;display:block"></div></div>
      <div class="spf"><div class="row3"><button type="button" class="b" data-zo aria-label="Zoom out">−</button><button type="button" class="b" data-zin aria-label="Zoom in">+</button></div></div>`;
    wireShell();
    let z=1, page=null, rN=0; const box=ov.querySelector("[data-zb]"), el=()=>ov.querySelector("[data-zi]");
    const render=async()=>{ if(!page||!box.isConnected) return; const my=++rN; const cssW=box.clientWidth*z, dpr=Math.min(3,window.devicePixelRatio||1), base=page.getViewport({scale:1});
      const vp=page.getViewport({scale:Math.min(cssW*dpr,7000)/base.width}); const cv=document.createElement("canvas"); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
      await page.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise; if(my!==rN||!box.isConnected) return;
      cv.dataset.zi="1"; cv.style.cssText="width:"+(z*100)+"%;display:block"; const old=el(); if(old) old.replaceWith(cv); };
    let rT=0; const size=n=>{ z=Math.max(1,Math.min(5,n)); const e=el(); if(e) e.style.width=(z*100)+"%"; clearTimeout(rT); rT=setTimeout(render,250); };
    ov.querySelector("[data-zin]").onclick=()=>size(z+0.75); ov.querySelector("[data-zo]").onclick=()=>size(z-0.75);
    if(typeof gvcPinch==="function") try{ gvcPinch(box,el,()=>z,size); }catch(e){}
    if(p.pdf&&typeof loadPdfJs==="function") loadPdfJs().then(lib=>lib.getDocument(p.pdf).promise).then(d=>d.getPage(1)).then(pg=>{ page=pg; render(); }).catch(()=>{});
  }

  try{ await load(); }catch(e){ ov.innerHTML=head("Saw station","")+`<div class="spb"><div class="card bad">Couldn't load: ${E(e.message||e)}</div></div>`; wireShell(); return; }
  draw();
};
})();
