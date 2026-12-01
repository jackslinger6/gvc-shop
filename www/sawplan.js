/* ---------- Saw cut plan: step-by-step at the saw (Kyle Nov 30 2026) ----------
   Spec: project doc claude/gvc-saw-cut-plan-spec.md.  Math: nest.js (gvcNest).  End views: profiles.js (gvcProfile).
   Started from "Stock check & order" (jobparts.js): one plan per material (Russel name), saved in gvc_cut_plans
   after every step so the phone at the saw and the PC agree. One step on screen at a time: square the end, cut, leftover.
   Done -> the part's cut count goes up (same as Mark cut) + a history row. Cut wrong -> trim / use as is / recut,
   then everything not cut yet is planned again. A finished stick updates the rack (gvc_structural_stock). */
(()=>{
const css=document.createElement("style");
css.textContent=`
.spv{position:fixed;inset:0;z-index:10010;background:#0d0f12;color:#e9ebee;display:flex;flex-direction:column;font-size:15px}
.spv .sph{display:flex;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid #2a2e35}
.spv .sph .gvcprof{background:rgba(255,255,255,.04);border:1px solid #2a2e35;border-radius:8px;flex:none}
.spv .spt{flex:1;min-width:0}.spv .spt b{display:block;font-size:15px}.spv .spt span{color:#9aa0a8;font-size:12.5px}
.spv .spx{min-height:44px;min-width:44px;border-radius:12px;border:1px solid #3a3e45;background:transparent;color:inherit;font-size:14px;padding:0 12px}
.spv .spb{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:12px;max-width:760px;width:100%;margin:0 auto;box-sizing:border-box}
.spv .stk2{border:1px solid #2a2e35;border-radius:12px;padding:10px 12px;color:#9aa0a8;font-size:13.5px}.spv .stk2 b{color:#e9ebee}
.spv .bar{height:8px;border-radius:4px;background:#22262c;overflow:hidden}.spv .bar i{display:block;height:100%;background:#ff8a2a}
.spv .card{border:1px solid #3a3e45;border-radius:16px;padding:16px;background:#15181c}
.spv .big{font:700 60px/1.05 Arial,sans-serif;letter-spacing:-.01em}.spv .bigs{font-size:20px;color:#9aa0a8;font-weight:600;margin-top:2px}
.spv .pn{font-size:18px;font-weight:700;margin-top:6px}.spv .ends{font-size:16px;margin-top:4px;color:#ffb14a}
.spv .drw{margin-top:10px;background:#fff;border-radius:10px;display:block;width:100%;max-height:34vh;object-fit:contain;cursor:zoom-in}
.spv .nodrw{margin-top:10px;padding:10px;border:1px dashed #ff8a7a;border-radius:10px;color:#ff8a7a}
.spv .acts{display:flex;flex-direction:column;gap:8px}
.spv .acts button{min-height:56px;border-radius:14px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#e9ebee;font:700 17px Arial,sans-serif;cursor:pointer}
.spv .acts .go{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05;min-height:68px;font-size:20px}
.spv .acts .warn{border-color:#ff8a7a;color:#ffb0a6}
.spv .row3{display:flex;gap:8px}.spv .row3 button{flex:1;min-height:46px;font-size:14px;font-weight:600}
.spv .nx{color:#9aa0a8;font-size:13.5px}
.spv .kv{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13.5px;color:#9aa0a8}.spv .kv b{color:#e9ebee}
.spv input.len{width:100%;box-sizing:border-box;min-height:60px;border-radius:12px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:700 28px Arial,sans-serif;padding:0 12px}
.bcf .spopt{border:1px solid #3a3e45;border-radius:12px;padding:12px;text-align:left;background:rgba(255,255,255,.04);color:inherit;cursor:pointer;min-height:auto!important;font-weight:400!important}
.bcf .spopt b{display:block;font-size:16px;margin-bottom:3px}.bcf .spopt span{display:block;color:#9aa0a8;font-size:13.5px;line-height:1.35}
.bcf .ok{color:#3ad06b}.bcf .bad{color:#ffb14a}
.spv .ok{color:#3ad06b}.spv .bad{color:#ffb14a}
body.light .spv{background:#f4f5f7;color:#14161a} body.light .spv .card{background:#fff;border-color:#d6d9de} body.light .spv .acts button,body.light .spv .spx{color:#14161a;border-color:#cfd3d8;background:#fff}
body.light .spv .acts .go{background:#b84d00;border-color:#b84d00;color:#fff} body.light .spv input.len{background:#fff;color:#14161a;border-color:#cfd3d8}`;
document.head.appendChild(css);

const N=()=>window.gvcNest, PF=()=>window.gvcProfile;
// the phone app's own recorder plugin (index.html), null in a browser
const NAT=()=>{ try{ return (typeof Native!=="undefined"&&Native&&Native.recStart)?Native:null; }catch(e){ return null; } };
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>(window.ME&&ME.name)||"";
const readOnly=()=>!!(window.ME&&(ME.preview||ME.role==="viewer"));
const toast=t=>{ if(typeof todoToast==="function") todoToast(t,null); else alert(t); };
const clone=x=>JSON.parse(JSON.stringify(x));
const urls={};
async function sign(paths){ const need=[...new Set(paths.filter(p=>p&&!urls[p]))]; if(!need.length) return;
  const r=await sb.storage.from("gvc-parts").createSignedUrls(need,60*60*12); (r.data||[]).forEach(u=>{ if(u.signedUrl) urls[u.path]=u.signedUrl; }); }

/* ---------- talk: record, transcribe (same Whisper route as the chat mic), give back the text ---------- */
window.gvcDictate=function(title){
  return new Promise(resolve=>{
    const ov=document.createElement("div"); ov.className="bcf"; ov.style.zIndex=10060;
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
      // (same one as the Record button - it asks Android for the microphone itself)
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
const binName=(b,stickLen)=>b.kind==="crop"?(b.bad?`Short piece ${N().inch(b.len)} (was ${E(b.bad)})`:`Crop ${N().inch(b.len)} from the rack`):b.kind==="new"?`New ${Math.round(stickLen/12)} ft stick - not in the count`:b.kind==="current"?`Rest of this stick (${N().inch(b.len)})`:`Full ${Math.round(stickLen/12)} ft stick`;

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
const summary=P=>{ const o=P.opt, todo=P.bins.filter(b=>!b.closed);
  return {cutsLeft:todo.reduce((a,b)=>a+b.cuts.filter(c=>!c.done).length,0),cutsDone:P.bins.reduce((a,b)=>a+b.cuts.filter(c=>c.done).length,0),
    sticks:todo.filter(b=>b.kind==="stick").length,crops:todo.filter(b=>b.kind==="crop").length,order:todo.filter(b=>b.kind==="new").length}; };

/* ---------- database ---------- */
async function save(row){ if(readOnly()) return true; const r=await sb.from("gvc_cut_plans").update({plan:row.plan,state:row.state,status:row.status}).eq("id",row.id); if(r.error){ toast("Couldn't save the plan: "+r.error.message); return false; } return true; }
const log=(row,text)=>{ row.state=row.state||{}; (row.state.log=row.state.log||[]).push({at:new Date().toISOString(),by:me(),text}); };
async function markCut(c,note){
  if(readOnly()){ toast("Preview - nothing is saved."); return true; }
  const r=await sb.from("gvc_job_parts").select("qty,cut_qty").eq("id",c.part_id).single(); if(r.error){ toast("Couldn't save: "+r.error.message); return false; }
  const q=r.data.qty||1, n=Math.min(q,(r.data.cut_qty||0)+1), at=new Date().toISOString();
  const u=await sb.from("gvc_job_parts").update({cut_qty:n,cut_at:at,cut_by:me()}).eq("id",c.part_id); if(u.error){ toast("Couldn't save: "+u.error.message); return false; }
  await sb.from("gvc_part_tasks").insert({part_id:c.part_id,job_no:c.job_no,part_no:c.part_no,task:"cut",qty:n,done_by:me(),done_at:at,undone:false,logged_by:me(),note:note||"saw plan"});
  return true; }
async function rackUpdate(P,b,rem){
  if(readOnly()) return;
  const r=await sb.from("gvc_structural_stock").select("*").eq("profile",P.profile).maybeSingle();
  const row=r.data||{profile:P.profile,sticks:0,stick_ft:P.stickLen/12,offcuts:[],keep_in:P.opt.keep};
  let off=(row.offcuts||[]).map(Number);
  if(b.kind==="stick"||b.kind==="new") row.sticks=Math.max(0,(row.sticks||0)-1);
  else if(b.kind==="crop"&&!b.bad&&off.length){ let k=0; off.forEach((x,i)=>{ if(Math.abs(x-b.len)<Math.abs(off[k]-b.len)) k=i; }); off.splice(k,1); }
  if(rem>=P.opt.keep) off.push(Math.round(rem*16)/16);
  const w=await sb.from("gvc_structural_stock").upsert({profile:P.profile,sticks:row.sticks||0,stick_ft:row.stick_ft||P.stickLen/12,offcuts:off.sort((a,b)=>a-b),keep_in:row.keep_in||P.opt.keep,counted_by:me()||null,counted_at:new Date().toISOString()},{onConflict:"profile"});
  if(w.error) toast("Couldn't update the rack: "+w.error.message);
}

/* ---------- start a plan (from Stock check) ---------- */
window.gvcSawStart=async function({profile,parts,sticks,stickFt,crops,keep,jobs,onClose}){
  if(readOnly()){ toast("Preview - nothing is saved."); return; }
  const pieces=[]; parts.forEach(p=>{ const left=Math.max(0,(p.qty||1)-(p.cut_qty||0)); if(p.not_ordered) return;
    for(let k=0;k<left;k++) pieces.push({id:p.id+":"+k,part_id:p.id,part_no:p.part_no,job_no:p.job_no,len:+p.cut_len,ends:p.end_cuts||"",thumb:p.thumb_path||null,pdf:p.pdf_path||null}); });
  if(!pieces.length){ toast("Nothing left to cut in "+profile); return; }
  const opt=Object.assign({},N().DEF,{keep:keep||12}), stickLen=stickFt*12;
  const pl=N().plan(pieces,{crops:crops.map((c,i)=>({key:"rack"+(i+1),len:c})),sticks,stickLen},opt);
  const P={profile,stickLen,opt,tooLong:pl.tooLong,rack:{sticks,crops:crops.map((c,i)=>({key:"rack"+(i+1),len:c}))},bins:pl.bins.map(b=>({key:b.key,kind:b.kind,len:b.len,trim:b.trim,trimDone:false,cuts:b.cuts.map(c=>Object.assign({},c,{done:false}))}))};
  const old=await sb.from("gvc_cut_plans").select("id").eq("profile",profile).eq("status","active");
  if((old.data||[]).length&&!confirm(`There's already a plan being cut for ${profile}. Replace it with a new one?`)) return;
  if((old.data||[]).length) await sb.from("gvc_cut_plans").update({status:"cancelled"}).in("id",old.data.map(x=>x.id));
  const ins=await sb.from("gvc_cut_plans").insert({profile,jobs,plan:P,state:{log:[{at:new Date().toISOString(),by:me(),text:"Plan made"}]},created_by:me()}).select().single();
  if(ins.error){ toast("Couldn't save the plan: "+ins.error.message); return; }
  open(ins.data,onClose);
};
window.gvcSawOpen=async function(profile,onClose){
  const r=await sb.from("gvc_cut_plans").select("*").eq("profile",profile).eq("status","active").order("created_at",{ascending:false}).limit(1);
  if(r.data&&r.data[0]) open(r.data[0],onClose); else toast("No plan being cut for "+profile);
};
window.gvcSawActive=async()=>{ const r=await sb.from("gvc_cut_plans").select("id,profile,plan,updated_at").eq("status","active"); return r.data||[]; };
window.gvcSawSummary=P=>summary(P);
window.__gvcSawTest={replan,curStep,remnant,summary,cons};

/* ---------- the saw screen ---------- */
function open(row,onClose){
  const ov=document.createElement("div"); ov.className="spv"; document.body.appendChild(ov);
  const P=()=>row.plan;
  const close=()=>{ ov.remove(); document.removeEventListener("keydown",key); onClose&&onClose(); };
  const key=e=>{ if(e.key==="Escape"&&!document.querySelector(".bcf")) close(); };
  document.addEventListener("keydown",key);
  let busy=false;
  const act=async f=>{ if(busy) return; busy=true; try{ await f(); }finally{ busy=false; } draw(); };
  const head=()=>{ const s=summary(P()), tot=s.cutsDone+s.cutsLeft;
    return `<div class="sph">${PF()?PF().svg(P().profile,64):""}<div class="spt"><b>${E(P().profile)}</b><span>${(row.jobs||[]).map(E).join(" + ")} · ${s.cutsDone} of ${tot} cut${s.order?` · <span class="bad">${s.order} more stick${s.order>1?"s":""} to order</span>`:""}</span></div><button type="button" class="spx" data-close>Pause</button></div>`; };
  async function draw(){
    const s=curStep(P()), o=P().opt, I=N().inch, F=N().ftin;
    if(!s){ // all done
      const left=P().bins.filter(b=>!b.skipped).map(b=>remnant(b,o)), toRack=left.filter(x=>x>=o.keep), scrap=left.filter(x=>x<o.keep).reduce((a,x)=>a+x,0);
      if(row.status!=="done"){ row.status="done"; log(row,"All cut"); await save(row); }
      ov.innerHTML=head()+`<div class="spb"><div class="card"><div class="big ok" style="font-size:44px">All cut ✓</div>
        <div class="kv" style="margin-top:10px"><span>Cut <b>${summary(P()).cutsDone} pieces</b></span><span>On the rack <b>${toRack.length?toRack.map(I).join(", "):"none"}</b></span><span>Scrap <b>${I(scrap)}</b></span></div>
        ${(P().tooLong||[]).length?`<div class="bad" style="margin-top:10px">Longer than a stick - not planned: ${P().tooLong.map(c=>E(c.part_no)+" "+I(c.len)).join(", ")}</div>`:""}</div>
        <div class="acts"><button type="button" class="go" data-close>Close</button></div></div>`;
      ov.querySelectorAll("[data-close]").forEach(b=>b.onclick=close); return; }
    const b=s.b, bins=P().bins, bn=bins.indexOf(b)+1, nBins=bins.length;
    const pct=Math.round(100*summary(P()).cutsDone/Math.max(1,summary(P()).cutsDone+summary(P()).cutsLeft));
    const where=`<div class="stk2"><b>${bn} of ${nBins} · ${binName(b,P().stickLen)}</b>${b.kind==="new"?` <span class="bad">- grab one if it's here, or stop and order</span>`:""}<div class="bar" style="margin-top:8px"><i style="width:${pct}%"></i></div></div>`;
    let body="";
    if(s.kind==="trim") body=`<div class="card"><div class="big" style="font-size:40px">Square one end</div><div class="nx" style="margin-top:6px">Take about 1/4" off the mill end of the new stick so the first cut measures from a square end.</div></div>
      <div class="acts"><button type="button" class="go" data-trim>Done - end is square</button><div class="row3"><button type="button" data-skip>Skip this stick</button></div></div>`;
    else if(s.kind==="cut"){ const c=s.c; await sign([c.thumb,c.pdf]);
      const nxt=b.cuts.slice(s.ci+1).find(x=>!x.done);
      body=`<div class="card"><div class="big">${I(c.len)}</div>${c.len>=24?`<div class="bigs">${F(c.len)}</div>`:""}
        <div class="pn">${E(c.part_no)} <span style="color:#9aa0a8;font-weight:600">· ${E(c.job_no)}</span></div>
        <div class="ends">${E(c.ends||"square both ends")}${c.miter?" · measured to the long point":""}</div>
        ${c.thumb&&urls[c.thumb]?`<img class="drw" data-drw src="${urls[c.thumb]}" alt="Drawing ${E(c.part_no)}">`:`<div class="nodrw">No drawing for ${E(c.part_no)} - check the angles with Kyle before cutting.</div>`}</div>
        <div class="acts"><button type="button" class="go" data-done>✓ Cut - next</button><button type="button" class="warn" data-wrong>Cut wrong…</button>
        <div class="row3"><button type="button" data-skip>Skip this stick</button></div></div>
        <div class="nx">${nxt?`Next on this stick: ${I(nxt.len)} · ${E(nxt.part_no)}`:`Last cut on this stick - then the leftover.`}</div>`; }
    else { const rem=remnant(b,o), keep=rem>=o.keep;
      body=`<div class="card"><div class="nx">Left of this ${b.kind==="crop"?"piece":"stick"}</div><div class="big ${keep?"ok":""}">${I(rem)}</div>
        <div class="pn">${b.cuts.length?"":"Nothing to cut from it now. "}${keep?"Put it on the rack":rem>0?`Scrap (under ${I(o.keep)})`:"Nothing left"}</div>
        ${keep?`<div class="nx">It's saved as a crop of ${E(P().profile)} for the next plan.</div>`:""}</div>
        <div class="acts"><button type="button" class="go" data-left>${keep?"Done - it's on the rack":"Done"}</button></div>`; }
    ov.innerHTML=head()+`<div class="spb">${where}${body}</div>`;
    ov.querySelectorAll("[data-close]").forEach(x=>x.onclick=close);
    const q=sel=>ov.querySelector(sel);
    if(q("[data-trim]")) q("[data-trim]").onclick=()=>act(async()=>{ b.trimDone=true; log(row,`Squared end, ${b.key}`); await save(row); });
    if(q("[data-drw]")) q("[data-drw]").onclick=()=>{ const c=s.c; if(typeof viewDrawing==="function"){ const back=ov.style.display; ov.style.display="none";
        viewDrawing(urls[c.thumb],"Saw drawing - "+c.part_no,false,c.pdf?urls[c.pdf]:null);
        const sc=document.getElementById("scrim"); const watch=setInterval(()=>{ if(!sc||!sc.classList.contains("on")){ clearInterval(watch); ov.style.display=back; } },300); } };
    if(q("[data-done]")) q("[data-done]").onclick=()=>act(async()=>{ const c=s.c; if(!await markCut(c)) return; c.done=true; c.actual=c.len; log(row,`Cut ${c.part_no} ${I(c.len)}`); await save(row); });
    if(q("[data-wrong]")) q("[data-wrong]").onclick=()=>wrong(s);
    if(q("[data-skip]")) q("[data-skip]").onclick=()=>skip(s);
    if(q("[data-left]")) q("[data-left]").onclick=()=>act(async()=>{ const rem=remnant(b,o); await rackUpdate(P(),b,rem); b.closed=true; log(row,`${b.key} finished, ${rem>=o.keep?"crop "+I(rem)+" to the rack":"scrap "+I(rem)}`); await save(row); });
  }
  /* cut wrong: how long is it really? -> within tolerance / trim / use as is / recut */
  function wrong(s){
    const c=s.c, o=P().opt, I=N().inch, tol=c.tol!=null?c.tol:0.125;
    const sh=document.createElement("div"); sh.className="bcf"; sh.style.zIndex=10030;
    sh.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Cut wrong"><div class="t">Cut wrong · ${E(c.part_no)}</div>
      <div class="s">Should be ${I(c.len)} (+0 / −${I(tol)}). How long is it?</div>
      <div class="spv" style="position:static;background:none"><input class="len" data-l inputmode="decimal" placeholder='e.g. 35 7/8' autocomplete="off"></div>
      <div data-res></div><div class="bcfa"><button type="button" data-x>Cancel</button></div></div>`;
    document.body.appendChild(sh);
    const inp=sh.querySelector("[data-l]"), res=sh.querySelector("[data-res]"); setTimeout(()=>inp.focus(),50);
    const closeSh=()=>sh.remove(); sh.querySelector("[data-x]").onclick=closeSh;
    const show=()=>{ const a=N().parseIn(inp.value); if(!(a>0)){ res.innerHTML=inp.value.trim()?`<div class="s bad" style="margin-top:8px">Can't read that - use inches like 35 7/8 or 35.875</div>`:""; return; }
      const d=a-c.len;
      if(d<=1e-9&&d>=-tol-1e-9){ res.innerHTML=`<div class="bcfa"><div class="s ok">${I(a)} is inside the tolerance - it's a good part.</div><button type="button" class="go" data-good>Mark it cut</button></div>`;
        res.querySelector("[data-good]").onclick=()=>{ closeSh(); act(async()=>{ if(!await markCut(c,`cut ${I(a)} (inside tolerance)`)) return; c.done=true; c.actual=a; log(row,`Cut ${c.part_no} ${I(a)}`); replan(P()); await save(row); }); }; return; }
      if(d>0){ res.innerHTML=`<div class="bcfa"><div class="s">It's ${I(d)} long. Trim it to ${I(c.len)}.</div><button type="button" class="go" data-trimmed>Trimmed - mark it cut</button></div>`;
        res.querySelector("[data-trimmed]").onclick=()=>{ closeSh(); act(async()=>{ if(!await markCut(c,`cut ${I(d)} long, trimmed`)) return; c.done=true; c.actual=c.len; c.trimWaste=d+o.kerf; log(row,`Cut ${c.part_no} ${I(d)} long, trimmed`); replan(P()); await save(row); }); }; return; }
      // short: Kyle decides case by case -> use as is (flag him) or recut. Show what a recut takes first.
      const keep=a>=o.keep;
      const what=clone(P()); const ws=curStep(what); const wc=ws.b.cuts[ws.ci];
      ws.b.waste=(ws.b.waste||0)+a+o.kerf; const badKey="short-"+Date.now();
      if(keep) what.bins.splice(ws.bi+1,0,{key:badKey,kind:"crop",len:a,trim:0,trimDone:true,cuts:[],bad:wc.part_no});
      replan(what); const after=summary(what), before=summary(P());
      const from=(()=>{ const hit=what.bins.find(bb=>!bb.closed&&bb.cuts.some(x=>x.part_id===c.part_id&&!x.done)); return hit?binName(hit,what.stickLen):"?"; })();
      const more=after.order-before.order;
      res.innerHTML=`<div class="bcfa"><div class="s bad">${I(-d)} short (${I(a)} instead of ${I(c.len)}).</div>
        <button type="button" class="spopt" data-asis><b>Use as is</b><span>Keep it for ${E(c.part_no)}, marked ${I(-d)} short. Kyle gets a to-do to sign off.</span></button>
        <button type="button" class="spopt" data-recut><b>Recut</b><span>New ${E(c.part_no)} comes from: ${E(from)}.${more>0?` <b class="bad">Needs ${more} more stick${more>1?"s":""} ordered.</b>`:" No extra stick needed."} The short piece ${keep?"is kept as a crop and planned into the other cuts":`goes to scrap (under ${I(o.keep)})`}.</span></button></div>`;
      res.querySelector("[data-asis]").onclick=()=>{ closeSh(); act(async()=>{ if(!await markCut(c,`cut ${I(-d)} short (${I(a)}) - used as is, Kyle to sign off`)) return;
          c.done=true; c.actual=a; c.short=-d; log(row,`Cut ${c.part_no} ${I(-d)} short, used as is`); replan(P()); await save(row);
          if(!readOnly()){ const jid=(typeof jobs!=="undefined"?jobs:[]).concat(typeof archivedJobs!=="undefined"?archivedJobs:[]).find(j=>window.jobNum&&jobNum(j.name)===c.job_no);
            await sb.from("gvc_todos").insert({text:`Sign off: ${c.part_no} (${c.job_no}) was cut ${I(-d)} short - ${I(a)} instead of ${I(c.len)}, used as is (${me()})`,job_id:jid?jid.id:null,source:"crew",from_name:me()}); } }); };
      res.querySelector("[data-recut]").onclick=()=>{ closeSh(); act(async()=>{ const cs=curStep(P());
          cs.b.waste=(cs.b.waste||0)+a+o.kerf;
          if(keep) P().bins.splice(cs.bi+1,0,{key:badKey,kind:"crop",len:a,trim:0,trimDone:true,cuts:[],bad:c.part_no});
          log(row,`${c.part_no} cut ${I(-d)} short (${I(a)}) - recut, ${keep?"piece kept as a crop":"piece scrapped"}`);
          replan(P()); await save(row); }); };
    };
    inp.oninput=show; inp.onkeydown=e=>{ if(e.key==="Enter") show(); };
  }
  /* bad end, bent, wrong size: how much of it is usable? 0 = none */
  function skip(s){
    const b=s.b, I=N().inch, o=P().opt;
    const sh=document.createElement("div"); sh.className="bcf"; sh.style.zIndex=10030;
    sh.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="Skip this stick"><div class="t">Skip this ${b.kind==="crop"?"piece":"stick"}</div>
      <div class="s">Bad end, bent, wrong size? How much of what's left is usable? Leave empty or 0 if none - it's planned around.</div>
      <div class="spv" style="position:static;background:none"><input class="len" data-l inputmode="decimal" placeholder="usable inches, e.g. 200" autocomplete="off"></div>
      <div class="bcfa"><button type="button" class="go" data-ok>Plan around it</button><button type="button" data-x>Cancel</button></div></div>`;
    document.body.appendChild(sh);
    const inp=sh.querySelector("[data-l]"); setTimeout(()=>inp.focus(),50);
    sh.querySelector("[data-x]").onclick=()=>sh.remove();
    sh.querySelector("[data-ok]").onclick=()=>{ const v=N().parseIn(inp.value)||0; sh.remove(); act(async()=>{
      const rem=remnant(b,o);
      if(v>0&&v<rem){ b.waste=(b.waste||0)+(rem-v); log(row,`${b.key}: only ${I(v)} usable`); }
      else if(!(v>0)){ b.skipped=true; b.waste=(b.waste||0)+rem; log(row,`${b.key} skipped - not usable`); }
      replan(P());
      if(b.skipped){ b.closed=true; if(!readOnly()) await rackUpdate(P(),b,0); }
      await save(row); }); };
  }
  draw();
}
})();
