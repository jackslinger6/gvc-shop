/* ---------- Pre-paint inspection on the 3D truck (Kyle, Nov 29) ----------
   Walks the job one assembly at a time. Each assembly lights up orange on the whole-truck 3D, with its part list
   underneath. "All good" moves on; "Something's wrong" lets you mark parts Missing / Problem, tick what failed and
   write what's wrong. The end shows everything that was missed, then Finish.
   Groups come from the parts list (assembly), or - for parts with only a material as their assembly - from the
   top assembly they sit in on the 3D. Saved per step in gvc_inspections (rpc gvc_insp_step merges one step, so two
   people can inspect different assemblies at the same time). Previews and look-only logins never save. */
(()=>{
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const who=()=>(window.ME&&ME.name)||"Kyle";
const noSave=()=>!!(window.ME&&(ME.preview||ME.role==="viewer"));
const day=t=>{ try{ return new Date(t).toLocaleDateString("en-CA",{month:"short",day:"numeric"}); }catch(e){ return ""; } };
/* the checks every assembly gets before paint */
const CHECKS=[["parts","Every part is on, in the right place"],["welds","All welds done - none missed, none cracked"],["clean","Spatter, slag and sharp edges cleaned up"],["holes","Holes, slots and threads clear"]];
const clean=n=>String(n||"").replace(/\s*-\s*[A-Z][a-z]{2}\s+\d{1,2}\s+\d{4}.*$/i,"").replace(/\s*#\d+$/,"").replace(/\b\d{4}W[T]?\b\s*-?\s*/gi,"").replace(/\s+/g," ").trim()||"Other parts";

async function latest(jobNo){ const r=await sb.from("gvc_inspections").select("*").eq("job_no",jobNo).eq("kind","prepaint").order("started_at",{ascending:false}).limit(1);
  return (r.data||[])[0]||null; }

window.gvcInspect=async function(jobNo){
  const D=await window.gvcAsmData(jobNo);
  if(!D.path){ alert(`There's no whole-truck 3D for ${jobNo} yet, so the inspection can't show the parts.`); return; }
  const su=await sb.storage.from("gvc-parts").createSignedUrl(D.path,3600); if(!su.data){ alert("Couldn't open the 3D model"); return; }
  const rec=await latest(jobNo);   // open one: carry on; finished one: show its results first, with "Start a new inspection"
  openAsm3D(su.data.signedUrl,`${jobNo} · Pre-paint inspection`,Object.assign({up:"y",onReady:api=>run(api,jobNo,D,rec)},D.opts));
};

function run(api,jobNo,D,rec){
  /* ---- steps ---- */
  const rows=(D.rows||[]).filter(p=>!p.not_ordered);
  const by=new Map();
  rows.forEach(p=>{ const g=D.realAsm(p.assembly)?clean(p.assembly):clean(api.rootOf(p.part_no)||"Other parts"); const k=g.toLowerCase();
    if(!by.has(k)) by.set(k,{key:"a:"+k,name:g,parts:[]}); by.get(k).parts.push(p); });
  const steps=[...by.values()].sort((a,b)=>(a.name==="Other parts")-(b.name==="Other parts")||a.name.localeCompare(b.name,undefined,{numeric:true}));
  steps.forEach(s=>s.parts.sort((a,b)=>String(a.part_no).localeCompare(String(b.part_no),undefined,{numeric:true})));
  steps.push({key:"other",name:"Anything else on the truck",parts:[],free:true});
  let R=Object.assign({},rec&&rec.results||{}), id=rec&&rec.id, i=Math.max(0,steps.findIndex(s=>!R[s.key])), mode="walk", draft=null;
  if(i<0||i>=steps.length) i=0;
  let finished=!!(rec&&rec.status==="done"); if(finished) mode="sum";

  const css=document.createElement("style"); css.textContent=`
  #v3d .insp{position:absolute;z-index:20;right:10px;top:58px;bottom:10px;width:390px;max-width:calc(100% - 20px);display:flex;flex-direction:column;background:rgba(22,25,29,.97);border:1px solid #3a4048;border-radius:14px;color:#eef1f4;font:15px/1.4 var(--font-ui,Inter,sans-serif);box-shadow:0 10px 30px rgba(0,0,0,.4)}
  #v3d .insp .ih{padding:12px 14px 8px;border-bottom:1px solid #30353c}#v3d .insp .ik{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#aab2bb;display:flex;gap:8px;align-items:center}
  #v3d .insp .ik span{flex:1}#v3d .insp .in{font-size:20px;font-weight:800;margin-top:4px;line-height:1.2}#v3d .insp .is{color:#aab2bb;font-size:13.5px;margin-top:2px}
  #v3d .insp .ibar{height:4px;background:#30353c;border-radius:2px;margin-top:8px;overflow:hidden}#v3d .insp .ibar div{height:100%;background:#ff8a2a}
  #v3d .insp .ib{flex:1;overflow:auto;padding:8px 14px}#v3d .insp .if{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #30353c;flex-wrap:wrap}
  #v3d .insp button{font:inherit;color:inherit;cursor:pointer}
  #v3d .insp .ibt{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #444b54;background:#262b31;font-weight:600}
  #v3d .insp .ibt.pri{background:#ff8a2a;border-color:#ff8a2a;color:#1a1200;font-weight:800;flex:1}#v3d .insp .ibt.bad{border-color:#e06c5a;color:#ffb3a6}
  #v3d .insp .ibt.sm{min-height:34px;padding:0 10px;font-size:13.5px}#v3d .insp .ix{all:unset;cursor:pointer;padding:4px 8px;border-radius:6px;color:#aab2bb}
  #v3d .insp .ipr{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #2c3137}
  #v3d .insp .ipr .pn{all:unset;cursor:pointer;overflow-wrap:anywhere}#v3d .insp .ipr .pn small{display:block;color:#aab2bb;font-size:12.5px}
  #v3d .insp .ipr .q{color:#aab2bb;font-variant-numeric:tabular-nums}
  #v3d .insp .seg{display:flex;border:1px solid #444b54;border-radius:8px;overflow:hidden}#v3d .insp .seg button{all:unset;cursor:pointer;padding:6px 9px;font-size:13px;color:#cfd5dc}
  #v3d .insp .seg button.on[data-v=ok]{background:#2f6b3a;color:#fff}#v3d .insp .seg button.on[data-v=missing]{background:#8a5a12;color:#fff}#v3d .insp .seg button.on[data-v=problem]{background:#8e2f25;color:#fff}
  #v3d .insp .ichk{display:flex;gap:10px;align-items:flex-start;padding:7px 0;cursor:pointer}#v3d .insp .ichk input{width:20px;height:20px;margin-top:1px;accent-color:#e06c5a}
  #v3d .insp textarea{width:100%;box-sizing:border-box;min-height:70px;background:#1b1f24;color:#eef1f4;border:1px solid #444b54;border-radius:8px;padding:8px;font:inherit;margin-top:6px}
  #v3d .insp .ilbl{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#aab2bb;margin:12px 0 4px}
  #v3d .insp .ist{display:grid;grid-template-columns:24px 1fr auto;gap:8px;align-items:center;width:100%;text-align:left;padding:9px 0;border:0;border-bottom:1px solid #2c3137;background:none}
  #v3d .insp .dot{width:12px;height:12px;border-radius:50%;background:#444b54;justify-self:center}#v3d .insp .dot.ok{background:#4caf6a}#v3d .insp .dot.problem{background:#e06c5a}#v3d .insp .dot.cur{outline:2px solid #ff8a2a;outline-offset:2px}
  #v3d .insp .iprob{border:1px solid #5a3530;background:#2a1d1b;border-radius:10px;padding:10px 12px;margin:8px 0}#v3d .insp .iprob b{display:block}#v3d .insp .iprob div{color:#e7c9c3;font-size:14px;margin-top:3px}
  #v3d .insp .iok{color:#8fd19e;font-weight:700}#v3d .insp .ipv{background:#3b3420;color:#ffd98a;border-radius:8px;padding:6px 10px;font-size:13px;margin-top:8px}
  #v3d .insp.mini .ib,#v3d .insp.mini .if{display:none}#v3d .insp.mini{bottom:auto}
  @media (max-width:760px){ #v3d .insp{left:6px;right:6px;width:auto;top:auto;bottom:6px;height:52%} #v3d .insp.mini{height:auto} }`;
  api.W.appendChild(css);
  const C=document.createElement("div"); C.className="insp"; C.setAttribute("role","region"); C.setAttribute("aria-label","Pre-paint inspection"); api.W.appendChild(C);
  /* the viewer's own bottom card would sit under ours on a phone */
  /* make room: the Assemblies tree closes while inspecting (the toolbar button still opens it) */
  const pan=api.W.querySelector("#a3panel"), ba=api.W.querySelector("#a3asm"); if(pan&&!pan.hidden&&ba) ba.click();
  const foot=api.W.querySelector("#a3foot"); if(foot&&innerWidth<=760) foot.style.display="none";

  const doneN=()=>steps.filter(s=>R[s.key]).length, probs=()=>steps.filter(s=>R[s.key]&&R[s.key].res==="problem");
  const pcs=s=>s.parts.reduce((a,p)=>a+(p.qty||1),0);
  async function save(key,val){
    if(val) R[key]=val; else delete R[key];
    if(noSave()) return;
    try{
      if(!id){ const q=await sb.from("gvc_inspections").insert({job_no:jobNo,kind:"prepaint",started_by:who(),results:R}).select("id").single(); if(q.error) throw q.error; id=q.data.id; return; }
      const r=await sb.rpc("gvc_insp_step",{p_id:id,p_key:key,p_val:val||null}); if(r.error) throw r.error; if(r.data) R=Object.assign({},r.data);
    }catch(e){ alert("Couldn't save this step: "+(e.message||e)); }
  }
  function show(k){ i=k; mode="walk"; draft=null; const s=steps[i]; if(s.parts.length) api.focus(s.parts.map(p=>p.part_no)); else api.clear(); draw(); }

  function head(sub){ const n=doneN();
    return `<div class="ih"><div class="ik"><span>Pre-paint inspection · ${E(jobNo)}</span><button class="ix" type="button" data-a="list" aria-label="All steps">${n} of ${steps.length} done ☰</button><button class="ix" type="button" data-a="mini" aria-label="Shrink the card">▾</button></div>
      ${sub}<div class="ibar"><div style="width:${Math.round(n/steps.length*100)}%"></div></div>${noSave()?`<div class="ipv">Preview - nothing is saved.</div>`:""}</div>`; }

  function draw(){
    const s=steps[i], r=R[s.key];
    if(mode==="list"){ C.innerHTML=head(`<div class="in">All assemblies</div><div class="is">Tap one to go to it.</div>`)+
      `<div class="ib">${steps.map((x,k)=>{ const v=R[x.key]; return `<button class="ist" type="button" data-go="${k}"><span class="dot ${v?v.res:""} ${k===i?"cur":""}"></span><span>${E(x.name)}${x.parts.length?`<small style="display:block;color:#aab2bb;font-size:12.5px">${x.parts.length} parts · ${pcs(x)} pcs</small>`:""}</span><span style="color:#aab2bb;font-size:13px">${v?(v.res==="ok"?"Good":"Problem"):""}</span></button>`; }).join("")}</div>
      <div class="if"><button class="ibt" type="button" data-a="back">‹ Back</button><button class="ibt pri" type="button" data-a="sum">See what's missed</button></div>`; return wire(); }
    if(mode==="sum"){ const P=probs(), left=steps.filter(x=>!R[x.key]);
      C.innerHTML=head(`${finished?`<div class="is">Finished ${E(day(rec.finished_at))} by ${E(rec.finished_by||"")}</div>`:""}<div class="in">${P.length?`${P.length} assembl${P.length===1?"y has":"ies have"} a problem`:left.length?"No problems so far":"Everything passed"}</div><div class="is">${left.length?`${left.length} not checked yet`:"Every assembly checked"}</div>`)+
      `<div class="ib">${P.map(x=>{ const v=R[x.key]; const bad=Object.entries(v.parts||{}).filter(([,st])=>st!=="ok");
          return `<div class="iprob"><b>${E(x.name)}</b>${bad.map(([pn,st])=>`<div>${st==="missing"?"Missing":"Problem"}: ${E(pn)}</div>`).join("")}${(v.fails||[]).map(f=>`<div>${E((CHECKS.find(c=>c[0]===f)||[f,f])[1])} - no</div>`).join("")}${v.note?`<div>“${E(v.note)}”</div>`:""}<div style="color:#aab2bb;font-size:12.5px">${E(v.by||"")} · ${E(day(v.at))}</div></div>`; }).join("")}
        ${left.length?`<div class="ilbl">Not checked yet</div>${left.map(x=>`<button class="ist" type="button" data-go="${steps.indexOf(x)}"><span class="dot"></span><span>${E(x.name)}</span><span></span></button>`).join("")}`:""}
        ${!P.length&&!left.length?`<p class="iok">Ready for paint.</p>`:""}</div>
      ${finished?`<div class="if"><button class="ibt pri" type="button" data-a="fresh">Start a new inspection</button></div>`
        :`<div class="if"><button class="ibt" type="button" data-a="list">‹ Steps</button><button class="ibt pri" type="button" data-a="finish" ${left.length?"disabled title='Check every assembly first'":""}>Finish inspection</button></div>`}`; return wire(); }
    if(mode==="bad"){ const d=draft;
      C.innerHTML=head(`<div class="is">${i+1} of ${steps.length}</div><div class="in">${E(s.name)}</div><div class="is">What's wrong?</div>`)+
      `<div class="ib">${s.parts.length?`<div class="ilbl">Parts</div>${s.parts.map(p=>{ const st=d.parts[p.part_no]||"ok"; return `<div class="ipr"><button class="pn" type="button" data-pn="${E(p.part_no)}">${E(p.part_no)} <span class="q">× ${p.qty||1}</span></button>
          <div class="seg" role="group" aria-label="${E(p.part_no)}">${[["ok","Here"],["missing","Missing"],["problem","Problem"]].map(([v,l])=>`<button type="button" data-ps="${E(p.part_no)}" data-v="${v}" class="${st===v?"on":""}" aria-pressed="${st===v}">${l}</button>`).join("")}</div></div>`; }).join("")}`:""}
        <div class="ilbl">Didn't pass</div>${CHECKS.map(([k,l])=>`<label class="ichk"><input type="checkbox" data-ck="${k}" ${d.fails.includes(k)?"checked":""}><span>${E(l)}</span></label>`).join("")}
        <div class="ilbl">What's wrong (required)</div><textarea id="inote" placeholder="e.g. driver side gusset not welded on the inside">${E(d.note)}</textarea></div>
      <div class="if"><button class="ibt" type="button" data-a="cancel">Cancel</button><button class="ibt pri" type="button" data-a="savebad">Save problem →</button></div>`; return wire(); }
    // walk
    C.innerHTML=head(`<div class="is">${i+1} of ${steps.length}${r?` · <b style="color:${r.res==="ok"?"#8fd19e":"#ffb3a6"}">${r.res==="ok"?"Checked good":"Problem saved"}</b> by ${E(r.by)}`:""}</div><div class="in">${E(s.name)}</div>
      <div class="is">${s.free?"Hardware, lights, brackets, anything not in the parts list":`${s.parts.length} parts · ${pcs(s)} pcs - in orange`}</div>`)+
      `<div class="ib">${s.free?`<p style="color:#cfd5dc">Walk around the truck: lights, hinges, latches, fittings, hoses, mud flaps, anything bolted on. Anything wrong? Tap <b>Something's wrong</b> and write it down.</p>`
        :`<div class="ilbl">Check</div>${CHECKS.map(([,l])=>`<div style="padding:3px 0;color:#cfd5dc">· ${E(l)}</div>`).join("")}
        <div class="ilbl">Parts <span style="text-transform:none;letter-spacing:0">(tap one to see it alone)</span></div>${s.parts.map(p=>`<div class="ipr"><button class="pn" type="button" data-pn="${E(p.part_no)}">${E(p.part_no)}${p.name&&p.name!==p.part_no&&clean(p.name).toLowerCase()!==s.name.toLowerCase()?`<small>${E(p.name)}</small>`:""}</button><span class="q">× ${p.qty||1}${!api.has(p.part_no)?` <small title="Not in the 3D">· not in 3D</small>`:""}</span></div>`).join("")}`}
        ${r&&r.res==="problem"?`<div class="iprob"><b>Problem saved</b>${r.note?`<div>“${E(r.note)}”</div>`:""}</div>`:""}</div>
      <div class="if"><button class="ibt" type="button" data-a="prev" ${i?"":"disabled"} aria-label="Previous assembly">‹</button><button class="ibt bad" type="button" data-a="bad">Something's wrong</button><button class="ibt pri" type="button" data-a="ok">${s.free?"Nothing else":"All good"} →</button></div>`;
    wire();
  }
  function wire(){
    C.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>show(+b.dataset.go));
    C.querySelectorAll("[data-pn]").forEach(b=>b.onclick=()=>api.focus([b.dataset.pn]));
    C.querySelectorAll("[data-ps]").forEach(b=>b.onclick=()=>{ draft.note=(C.querySelector("#inote")||{}).value||draft.note; draft.parts[b.dataset.ps]=b.dataset.v; draw(); });
    C.querySelectorAll("[data-ck]").forEach(b=>b.onchange=()=>{ const k=b.dataset.ck; draft.fails=b.checked?[...new Set([...draft.fails,k])]:draft.fails.filter(x=>x!==k); });
    C.querySelectorAll("[data-a]").forEach(b=>b.onclick=async()=>{ const a=b.dataset.a, s=steps[i];
      if(a==="fresh"){ finished=false; R={}; id=null; return show(0); }
      if(a==="mini"){ C.classList.toggle("mini"); b.textContent=C.classList.contains("mini")?"▴":"▾"; return; }
      if(a==="list"){ mode="list"; return draw(); }
      if(a==="back"||a==="cancel") return show(i);
      if(a==="sum"){ mode="sum"; api.clear(); return draw(); }
      if(a==="prev") return show(Math.max(0,i-1));
      if(a==="ok"){ b.disabled=true; await save(s.key,{res:"ok",by:who(),at:new Date().toISOString()}); return next(); }
      if(a==="bad"){ const o=R[s.key]||{}; draft={parts:Object.assign({},o.parts||{}),fails:[...(o.fails||[])],note:o.note||""}; mode="bad"; return draw(); }
      if(a==="savebad"){ const note=C.querySelector("#inote").value.trim(); draft.note=note;
        if(!note){ C.querySelector("#inote").focus(); C.querySelector("#inote").placeholder="Write what's wrong so it can be fixed"; return; }
        const parts={}; Object.entries(draft.parts).forEach(([k,v])=>{ if(v!=="ok") parts[k]=v; });
        b.disabled=true; await save(s.key,{res:"problem",parts,fails:draft.fails,note,by:who(),at:new Date().toISOString()}); return next(); }
      if(a==="finish"){ if(!noSave()&&id){ const r=await sb.from("gvc_inspections").update({status:"done",finished_by:who(),finished_at:new Date().toISOString()}).eq("id",id); if(r.error){ alert("Couldn't finish: "+r.error.message); return; } }
        C.innerHTML=head(`<div class="in">Inspection finished</div><div class="is">${probs().length?`${probs().length} problem${probs().length>1?"s":""} - Kyle sees them on the job`:"Everything passed - ready for paint"}</div>`)+`<div class="if"><button class="ibt pri" type="button" data-a="close">Close</button></div>`;
        C.querySelector("[data-a=close]").onclick=()=>{ const x=api.W.querySelector("#v3x"); if(x) x.click(); }; }
    });
  }
  function next(){ const k=steps.findIndex((s,n)=>n>i&&!R[s.key]); if(k>=0) return show(k); const k2=steps.findIndex(s=>!R[s.key]); if(k2>=0) return show(k2); mode="sum"; api.clear(); draw(); }
  if(finished){ api.clear(); draw(); } else show(i);
}

/* ---- button + latest result on the job card ---- */
GVC.on("drawDlg:after",async()=>{
  const j=typeof job==="function"&&job(); if(!j||!window.jobNum) return; const no=jobNum(j.name); if(!no||!window.gvcAsmPath) return;
  const D=document.querySelector("#dlg"); const q2=D&&D.querySelector("#jQuick"); if(!q2||q2.querySelector("#inspBtn")) return;
  if(!(await gvcAsmPath(no))) return;
  const b=document.createElement("button"); b.className="btn sm"; b.type="button"; b.id="inspBtn"; b.textContent="Pre-paint inspection";
  b.onclick=()=>gvcInspect(no); if(!q2.isConnected||q2.querySelector("#inspBtn")) return; q2.appendChild(b);
  try{ const r=await latest(no); if(!r) return; const P=Object.values(r.results||{}).filter(v=>v&&v.res==="problem").length, n=Object.keys(r.results||{}).length;
    b.textContent=r.status==="open"?`Continue pre-paint inspection (${n} checked${P?` · ${P} problem${P>1?"s":""}`:""})`:`Pre-paint inspection - done ${day(r.finished_at)}${P?` · ${P} problem${P>1?"s":""}`:" · all good"}`; }catch(e){}
});
})();
