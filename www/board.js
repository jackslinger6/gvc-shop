/* ---------- Shop task board + photo tasks (Kyle, Dec 1 2026) ----------
   1. Photo task: Kyle walks the truck and adds the little jobs - "grind here", "drill a hole here", "weld this" -
      with photos and a spoken description (🎤 Talk). Each one is a normal task on the job (job.assemblies) with
      .photos (paths in the private gvc-photos bucket) and .meta (the description). The form keeps a draft on the
      phone (GVCDraft) so the camera can't lose it.
   2. Shop board: one screen for the shop TV / office PC - TODAY only. Columns: Available (nobody on it), one per
      person, Check (done, waiting for Kyle to check). Drag a card onto your name to take it (mouse or touch), or tap
      it and press your name. Taking a task punches that person in on it; Done → Check (punches them out); Kyle checks
      it off from Check. Tap a card to see its photos and what needs doing.
      Signed in as the shop login (role 'board' - supabase/shop-board.sql) the app shows ONLY this board.
      Kyle opens it from More → Shop board.
   Changes go through gvc_board_task() in the database (one change at a time, nothing overwritten); before that SQL
   is run they fall back to editing the job directly (works on Kyle's login). */
(()=>{
/* the shared pop-up sheet look (.bcf) - same as jobparts.js bcfCss(), here too because the board, the photo task
   form and the saw station can open before anything in jobparts.js has added it */
if(!document.getElementById("bcfBase")){ const b=document.createElement("style"); b.id="bcfBase"; b.textContent=`.bcf{position:fixed;inset:0;background:rgba(5,6,8,.6);display:flex;align-items:flex-end;justify-content:center;z-index:9999}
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
body.light .bcfb{background:#fff;color:#14161a;border-color:#d6d9de} body.light .bcfn button,body.light .bcfa button,body.light .bcfw select,body.light .bcfw input{background:#f2f3f5;color:#14161a;border-color:#cfd3d8} .bcfb.wide{width:min(760px,100%)} .stk{border:1px solid #2a2e35;border-radius:12px;padding:10px;margin-top:10px} .stk .r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px} .stk input.off{flex:1;min-width:160px;min-height:40px;border-radius:10px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;padding:0 8px;font:15px inherit} .stk .res{margin-top:6px;font-weight:700} .stk .res.ok{color:#3ad06b} .stk .res.bad{color:#ffb14a} .bcfj{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} .bcfj button{min-height:36px;border-radius:18px;border:1px solid #3a3e45;background:transparent;color:inherit;padding:0 12px} .bcfj button.on{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05} body.light .stk input.off{background:#f2f3f5;color:#14161a} body.light .bcfa .go{background:#b84d00;border-color:#b84d00;color:#fff} .stk .stktalk{min-height:44px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;padding:0 12px;font:600 14px inherit;cursor:pointer} .stk .stkgo{min-height:48px;border-radius:12px;border:1px solid #ff8a2a;background:#ff8a2a;color:#1b0f05;padding:0 16px;font:700 15px inherit;cursor:pointer} .stk input.kp{min-height:36px;border-radius:8px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;padding:0 6px;font:14px inherit} body.light .stk input.kp{background:#f2f3f5;color:#14161a} body.light .stk .stkgo{background:#b84d00;border-color:#b84d00;color:#fff}`; document.head.appendChild(b); }
const css=document.createElement("style");
css.textContent=`
.sbv{position:fixed;inset:0;z-index:10005;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;background:#0b0d10;color:#eef0f3;display:flex;flex-direction:column;font-family:Arial,sans-serif}
.sbv .sbh{display:flex;align-items:center;gap:14px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;border-bottom:1px solid #262a31;flex:none;flex-wrap:wrap}
.sbv .sbh h1{margin:0;font-size:22px;letter-spacing:.06em}.sbv .sbh .dt{font-size:20px;color:#c9ced6;font-weight:700}.sbv .sbh .ck{font-size:20px;color:#9aa0a8;font-variant-numeric:tabular-nums}
.sbv .sbh .sp{flex:1}
.sbv .sbmain{flex:1;display:flex;flex-direction:column;min-height:0;position:relative}
.sbv .sbh button{min-height:46px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;font:700 15px Arial,sans-serif;padding:0 14px;cursor:pointer}
.sbv .sbh button.go{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05}
.sbv .jf{display:flex;gap:6px;flex-wrap:wrap}.sbv .jf button{min-height:40px;border-radius:999px;font-size:14px;padding:0 14px}.sbv .jf button.on{background:#eef0f3;color:#0b0d10;border-color:#eef0f3}
.sbv .sbg{flex:1;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(165px,1fr);gap:10px;padding:10px;overflow-x:auto;overflow-y:hidden;min-height:0}
.sbv .col{display:flex;flex-direction:column;min-height:0;background:#13161a;border:1px solid #262a31;border-radius:14px;transition:background .12s,border-color .12s}
.sbv .col.av{grid-column:span 2;min-width:340px}
body.boardmode .sbv .sbg{grid-auto-columns:minmax(150px,1fr)}   /* shop screen: only the people columns */
.sbv .col.hot{background:#1d2a1f;border-color:#3ad06b}
.sbv .col.off{opacity:.55}
.sbv .ch{padding:10px 12px;border-bottom:1px solid #262a31;flex:none}.sbv .ch b{font-size:19px;display:block}.sbv .ch span{font-size:13px;color:#9aa0a8}
.sbv .ch .n{float:right;font-size:18px;font-weight:700;color:#c9ced6}
.sbv .cb{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:8px;min-height:60px}
.sbv .col.av .cb{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));align-content:start}
.sbv .emp{color:#6c727b;font-size:14px;text-align:center;padding:16px 6px}
.sbc{position:relative;background:#1b1f25;border:1px solid #30353d;border-left:6px solid var(--jc,#666);border-radius:12px;padding:9px 10px;cursor:grab;touch-action:pan-x pan-y;user-select:none;-webkit-user-select:none}
.sbc:hover{border-color:#5a616b}.sbc .sj{font-size:12.5px;color:#9aa0a8;font-weight:700;letter-spacing:.02em}.sbc .sn{font-size:17px;font-weight:700;margin-top:2px;line-height:1.2}
.sbc img{display:block;width:100%;height:110px;object-fit:cover;border-radius:8px;margin-top:7px;background:#222;pointer-events:none}
.sbc .sm{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:12.5px;color:#9aa0a8}.sbc .sm .sbt{border:1px solid currentColor;border-radius:999px;padding:1px 8px;height:auto;overflow:visible;display:inline-block;line-height:1.4}
.sbc .sm .bend{color:#e04fa0}.sbc .sm .prog{color:#ff8a2a}.sbc .sm .qc{color:#b98cff}
.sbc.ghost{position:fixed;z-index:10090;pointer-events:none;opacity:.92;box-shadow:0 12px 40px rgba(0,0,0,.6);transform:rotate(2deg);width:220px}
.sbc.lift{opacity:.35}
.bcf.sbdlg{align-items:center}.bcf.sbdlg .bcfb{width:min(860px,96vw);border-radius:18px;max-height:94vh}
.sbdlg .djob{font-size:14px;color:#9aa0a8;font-weight:700}.sbdlg .dname{font-size:26px;font-weight:700;margin-top:2px}
.sbdlg .dph{display:flex;gap:8px;overflow-x:auto;margin-top:12px}.sbdlg .dph img{height:min(46vh,380px);max-height:none;max-width:100%;border-radius:10px;background:#222;cursor:zoom-in;object-fit:contain;margin:0}
.sbdlg .dph img.full{position:fixed;inset:0;height:100vh;width:100vw;max-width:none;z-index:10100;background:#000;cursor:zoom-out;border-radius:0}
.sbdlg .ddesc{font-size:18px;line-height:1.4;margin-top:12px;white-space:pre-wrap}
.sbdlg .dwho{margin-top:12px;font-size:15px;color:#c9ced6}
.sbdlg .pp{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.sbdlg .pp button{min-height:56px;min-width:110px;border-radius:14px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#eef0f3;font:700 18px Arial,sans-serif;cursor:pointer;padding:0 16px}
.sbdlg .pp button.me{background:#ff8a2a;border-color:#ff8a2a;color:#1b0f05}
.sbdlg .lbl{font-size:13px;color:#9aa0a8;font-weight:700;margin-top:14px;text-transform:uppercase;letter-spacing:.06em}
/* photo task form */
.ptf label.l{display:block;font-size:12.5px;color:#9aa0a8;font-weight:700;margin:12px 0 4px}
.ptf select,.ptf input,.ptf textarea{width:100%;box-sizing:border-box;min-height:46px;border-radius:10px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:16px Arial,sans-serif;padding:8px 10px}
.ptf textarea{min-height:120px;resize:vertical}
.ptf .rw{display:flex;gap:8px;margin-top:8px}.ptf .rw button{flex:1;min-height:50px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#e9ebee;font:700 15px Arial,sans-serif;cursor:pointer}
.ptf .who{display:flex;flex-wrap:wrap;gap:6px}.ptf .who button{min-height:40px;border-radius:999px;border:1px solid #3a3e45;background:transparent;color:#e9ebee;font:600 14px Arial,sans-serif;padding:0 12px;cursor:pointer}.ptf .who button.on{background:#e9ebee;color:#111}
.ptf .hd{background:none;border:0;color:#9aa0a8;font:600 12.5px Arial,sans-serif;padding:4px 0;cursor:pointer}.ptf .hdt{font-size:13px;color:#9aa0a8;font-style:italic;padding:2px 0 4px}
.ptf .msg{color:#ffb14a;font-size:13.5px;margin-top:6px}
/* task rows in the job card */
.tphs{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}.tphs img{width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:zoom-in;background:#222}
body.light .sbc{background:#fff;border-color:#d6d9de;color:#14161a} body.light .ptf select,body.light .ptf input,body.light .ptf textarea{background:#fff;color:#14161a;border-color:#cfd3d8}
body.light .ptf .rw button,body.light .ptf .who button{color:#14161a;border-color:#cfd3d8;background:#f2f3f5} body.light .ptf .who button.on{background:#14161a;color:#fff}
/* delete button on a board card */
.sbdlg .dstp{margin:10px 0}.sbdlg .dstp .stp{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;min-height:54px;padding:10px 12px;margin:6px 0;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.04);color:inherit;font:600 17px Arial,sans-serif;cursor:pointer}
.sbdlg .dstp .stp .bx{flex:0 0 30px;height:30px;border-radius:8px;border:2px solid #9aa0a8;display:flex;align-items:center;justify-content:center;font:900 20px Arial,sans-serif;color:#0b0d10}
.sbdlg .dstp .stp.on .bx{background:#3ad06b;border-color:#3ad06b}.sbdlg .dstp .stp.on .tx{text-decoration:line-through;opacity:.6}
.sbdlg .dstp .stp .tw i{display:block;font:400 12.5px Arial,sans-serif;color:#9aa0a8;text-decoration:none;font-style:normal;margin-top:2px}
.sbdlg .dstp .stp:disabled{cursor:default}
.sbc .sps{color:#c9ced6}.sbc .sps.all{color:#3ad06b;font-weight:700}
.sbdlg .dasm{margin:10px 0;padding:8px 10px;border:1px solid #30353d;border-radius:10px;font-size:14px;line-height:1.7}.sbdlg .dasm .lbl{margin:0 0 2px}.sbdlg .dasm .cur{font-weight:700}.sbdlg .dasm .dn{opacity:.55}.sbdlg .dasm i{color:#9aa0a8;font-style:normal;font-size:12.5px}
#toast.toast{z-index:10300}   /* toasts + Undo show over the board and its pop-ups (they sat under it) */
.sbdlg .bcfa button.del{color:#ff6b5e;border-color:rgba(255,107,94,.45)}
body.light .sbdlg .pp button{color:#14161a;background:#f2f3f5;border-color:#cfd3d8}
/* crew Home = the board (Dec 8): it sits under the bottom bar / beside the side rail, under the app's own pop-ups */
.sbv.sbhome{z-index:5}
body.crew:not(.parts) #chatFab{display:none!important}   /* crew: no Ask Claude (Dec 8 simplify) */
body.crew:not(.parts) .pclk{display:none!important}
body.crew:not(.parts) .shtop .ib{display:none!important}   /* crew: no + wheel, talk or chat in the top bar - Report sits in More */   /* crew: the clock is on the board's own strip and on the task - the floating bar sat over the board and drawings */
@media (max-width:899px){ .sbv.sbhome{bottom:calc(72px + env(safe-area-inset-bottom))} .sbv.sbhome .sbg{grid-auto-columns:minmax(78vw,1fr);scroll-snap-type:x mandatory} .sbv.sbhome .col{scroll-snap-align:start} .sbv.sbhome .col.av{grid-column:span 1;min-width:0} .sbv.sbhome .col.av .cb{display:flex} }
@media (min-width:900px){ .sbv.sbhome{left:96px} }
.sbv.sbhome .sbh h1{font-size:19px}.sbv.sbhome .sbh .dt{font-size:15px}.sbv.sbhome .sbh .ck{font-size:15px}
.sbv .sbcrew{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:14px;min-height:0}
.sbv .sbcrew .clk{display:flex;align-items:center;gap:12px;border:1px solid #2a2e35;border-radius:14px;padding:12px 14px;background:#13161a}
.sbv .sbcrew .clk.on{border-color:rgba(58,208,107,.6);background:linear-gradient(180deg,rgba(58,208,107,.13),rgba(58,208,107,.03))}
.sbv .sbcrew .clk .ct{flex:1;min-width:0}.sbv .sbcrew .clk .cl{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9aa0a8}
.sbv .sbcrew .clk.on .cl{color:#7fe3a1}.sbv .sbcrew .clk .cn{font-size:16px;font-weight:700;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sbv .sbcrew .clk .tm{font-size:26px;font-weight:700;color:#7ff0a8;font-variant-numeric:tabular-nums}
.sbv .sbcrew .clk button{min-height:46px;border-radius:12px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:inherit;font:700 15px Arial,sans-serif;padding:0 14px;cursor:pointer}
.sbv .sbcrew h2{margin:0 0 8px;font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:#c9ced6;display:flex;justify-content:space-between;align-items:baseline}
.sbv .sbcrew h2 span{font-size:13px;color:#9aa0a8;letter-spacing:0;text-transform:none;font-weight:400}
.sbv .sbcrew .mine{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.sbv .sbcrew .mine .sbc{cursor:pointer;padding:12px 12px 12px 14px}.sbv .sbcrew .mine .sbc .sn{font-size:19px}
.sbv .sbcrew .sbc.onclk{border-color:#3ad06b;box-shadow:0 0 0 1px #3ad06b inset}
.sbv .sbcrew details.wait{margin-top:12px}.sbv .sbcrew details.wait>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:#9aa0a8;font:700 14px Arial,sans-serif}
.sbv .sbcrew details.wait .sbc{opacity:.7}
.sbv .sbcrew .none{border:1px dashed #3a3e45;border-radius:14px;padding:18px;color:#9aa0a8;font-size:15px;text-align:center}
.sbv .sbcrew .else{width:100%;min-height:50px;border-radius:12px;border:1px solid #3a3e45;background:transparent;color:#cfd3d8;font:600 15px Arial,sans-serif;cursor:pointer;margin-top:10px}
.sbc .sm .sbw{color:#9fd3ff;font-weight:700}
.sbv .sbcrew .rest .sbg{padding:0;overflow-x:auto;grid-auto-columns:minmax(200px,1fr)}.sbv .sbcrew .rest .col{max-height:420px}
.sbv .sbcrew .rest .sbc{cursor:pointer;opacity:.9}
/* the task, for the person on it: timer + drawings first */
.sbdlg .crt{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:12px}
.sbdlg .crt button{min-height:58px;border-radius:14px;border:1px solid #3a3e45;background:rgba(255,255,255,.06);color:#eef0f3;font:700 17px Arial,sans-serif;cursor:pointer;padding:6px 12px}
.sbdlg .crt button small{display:block;font:400 12.5px Arial,sans-serif;color:#9aa0a8;margin-top:2px}
.sbdlg .crt .start{background:linear-gradient(180deg,#5be38a,#2fae5b);border-color:#2fae5b;color:#0b1a10}.sbdlg .crt .start small{color:#174a2a}
.sbdlg .crt .stop{border-color:rgba(58,208,107,.6);color:#7ff0a8}
.sbdlg .crt .tm{font-variant-numeric:tabular-nums}`;
document.head.appendChild(css);

const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>(window.ME&&ME.name)||"";
const isAdmin=()=>!!(window.ME&&ME.role==="admin"&&!ME.preview);
const isKiosk=()=>!!(window.ME&&ME.role==="board");
const toast=t=>{ if(typeof todoToast==="function") todoToast(t,null); else alert(t); };
const people=()=>(typeof CREW!=="undefined"&&CREW.length?CREW:["Kyle","Colton","Mike","Aaron","Cooper","Rex"]);
const roleOf=n=>(typeof CREW_ROLE!=="undefined"&&CREW_ROLE[n])||"";
const jnum=n=>window.jobNum?(jobNum(n)||""):(String(n||"").match(/^\s*(\d{3,5}[A-Z]{0,3})/)||[])[1]||"";
const jrest=n=>{ const k=jnum(n); return k?String(n).replace(/^\s*\S+\s*[-–:]?\s*/,"").trim()||n:n; };
const wl=a=>String(a.who||"").split(",").map(x=>x.trim()).filter(Boolean);
const uid=()=>Math.random().toString(36).slice(2,10);
const today=()=>{ const d=new Date(); return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10); };
const FAB=()=>(typeof FAB_STAGES!=="undefined"?FAB_STAGES:["bending","fab","paint","assembly"]);
const live=j=>j&&!j.archived&&!j.sample&&j.id!=="inventory"&&j.stage!=="done";
/* jobs on the board: on the shop floor, or any live job with a photo task still open */
const onBoard=j=>live(j)&&(FAB().includes(j.stage)||(j.assemblies||[]).some(a=>a.status!=="done"&&((a.photos||[]).length||a.board)));

/* photos: private bucket gvc-photos, signed links (12 h); a board left on all day re-signs every 6 h */
const purl={}; let signedAt=Date.now();
async function signPh(paths){ if(Date.now()-signedAt>6*3600e3){ for(const k in purl) delete purl[k]; signedAt=Date.now(); }
  const need=[...new Set(paths.filter(p=>p&&!purl[p]))]; if(!need.length) return;
  try{ const r=await sb.storage.from("gvc-photos").createSignedUrls(need,60*60*12); (r.data||[]).forEach(u=>{ if(u.signedUrl) purl[u.path]=u.signedUrl; }); }catch(e){} }
async function uploadPh(jid,blob){ const p=`tasks/${jid}/${Date.now()}-${Math.random().toString(36).slice(2,6)}.jpg`;
  const {error}=await sb.storage.from("gvc-photos").upload(p,blob,{contentType:"image/jpeg"}); if(error) throw error; return p; }

/* ---------- jobs: the board keeps its own copy (the shop login doesn't run the rest of the app) ---------- */
let JOBS=[], PLAN=null;
async function loadJobs(){
  const r=await sb.from("gvc_jobs").select("id,data,updated_at"); if(r.error) throw r.error;
  JOBS=(r.data||[]).map(x=>Object.assign({},x.data,{id:x.id,_v:x.updated_at}));
  try{ const p=await sb.from("gvc_plan").select("*").eq("id","main").maybeSingle(); PLAN=p.data?(p.data.data||p.data.plan||null):null; }catch(e){ PLAN=null; }
  return JOBS;
}
const colorOf=jid=>{ const C=window.JOB_COLORS||["#2f8ff0","#ff8a2a","#3ad06b","#e04fa0","#9b4dff","#22c3e6","#e5483b","#c9a46a"];
  if(window.jobColor&&typeof jobs!=="undefined"&&jobs.length) try{ return window.jobColor(jid); }catch(e){}
  const ids=JOBS.filter(live).map(j=>j.id).sort(); const i=ids.indexOf(jid); return C[Math.max(0,i)%C.length]; };

/* ---------- one change to one task ---------- */
function applyLocal(a,action,who){ const now=new Date().toISOString();
  if(action==="take"){ a.who=who; if(a.status!=="bend"&&a.status!=="prog") a.status="ready"; a.takenAt=now; }   // assigning never starts a clock (Dec 8)
  else if(action==="release"){ a.who=""; a.status=a.status==="bend"?"bend":"ready"; }
  else if(action==="finish"){ a.status="qc"; a.finishedBy=who||wl(a)[0]||""; a.finishedAt=now; }
  else if(action==="checked"){ a.status="done"; a.checkedAt=now; }
  else if(action==="redo"){ a.status="prog"; } }
const logText=(a,action,who)=>({take:`${who} given "${a.name}"`,release:`"${a.name}" put back (open)`,finish:`${who||"?"} finished "${a.name}" - to check`,checked:`"${a.name}" checked - done`,redo:`"${a.name}" sent back - not finished`})[action]+" (shop board)";
async function editTask(jid,tid,action,who){
  const r=await sb.rpc("gvc_board_task",{p_job:jid,p_task:tid,p_action:action,p_who:who||null});
  if(!r.error) return true;
  const msg=r.error.message||"";
  if(!/gvc_board_task|does not exist|schema cache|Could not find/i.test(msg)){ toast("Couldn't save: "+msg); return false; }
  // the database function isn't there yet (supabase/shop-board.sql not run): change the job directly
  for(let tries=0;tries<3;tries++){
    const g=await sb.from("gvc_jobs").select("data,updated_at").eq("id",jid).single(); if(g.error){ toast("Couldn't save: "+g.error.message); return false; }
    const d=g.data.data, a=(d.assemblies||[]).find(x=>x.id===tid); if(!a){ toast("That task is gone - the board is reloading."); return false; }
    const before=wl(a); applyLocal(a,action,who);
    d.log=[...(d.log||[]),{at:new Date().toISOString(),text:logText(a,action,who)}];
    const u=await sb.from("gvc_jobs").update({data:d}).eq("id",jid).eq("updated_at",g.data.updated_at).select("updated_at");
    if(u.error){ toast("Couldn't save: "+u.error.message); return false; }
    if(u.data&&u.data.length){
      try{ const jn=d.name||"";
        if(action==="release"||action==="finish"){ for(const p of before){ const o=await sb.from("gvc_punches").select("id,task_id").eq("who",p).is("end_at",null).maybeSingle(); if(o.data&&o.data.task_id===tid) await sb.rpc("gvc_punch_out",{p_who:p}); } }
      }catch(e){}
      return true; }
  }
  toast("Someone else changed that job at the same time - try again."); return false;
}

/* ---------- add a task to a job (photo task form) ---------- */
async function addTask(jid,task,newGrp){
  const addG=j=>{ if(newGrp&&!(j.groups||[]).some(g=>g.id===newGrp.id)) j.groups=[...(j.groups||[]),{id:newGrp.id,name:newGrp.name}]; };
  // inside the full app, go through saveJob so the job card stays in step
  if(typeof saveJob==="function"&&typeof jobs!=="undefined"&&jobs.some(j=>j.id===jid)){
    for(let tries=0;tries<2;tries++){
      try{ const j=structuredClone(jobs.find(x=>x.id===jid)); const id=j.id; delete j.id;
        addG(j); j.assemblies=[...(j.assemblies||[]),task]; j.log=[...(j.log||[]),{at:new Date().toISOString(),text:`Added task "${task.name}"${(task.photos||[]).length?` with ${task.photos.length} photo${task.photos.length>1?"s":""}`:""}`}];
        await saveJob(id,j); if(typeof render==="function") try{ render(); }catch(e){} return true; }
      catch(e){ if(tries) { toast("Couldn't save: "+(e.message||e)); return false; } }
    } }
  for(let tries=0;tries<3;tries++){
    const g=await sb.from("gvc_jobs").select("data,updated_at").eq("id",jid).single(); if(g.error){ toast("Couldn't save: "+g.error.message); return false; }
    const d=g.data.data; addG(d); d.assemblies=[...(d.assemblies||[]),task]; d.log=[...(d.log||[]),{at:new Date().toISOString(),text:`Added task "${task.name}"`}];
    const u=await sb.from("gvc_jobs").update({data:d}).eq("id",jid).eq("updated_at",g.data.updated_at).select("updated_at");
    if(u.data&&u.data.length) return true; }
  toast("Couldn't save - the job kept changing. Try again."); return false;
}

/* ---------- delete a task (Kyle, Dec 2) - photos stay in storage so Undo can put the task straight back ---------- */
async function mutateJob(jid,fn,logText){
  if(typeof saveJob==="function"&&typeof jobs!=="undefined"&&jobs.some(j=>j.id===jid)){
    for(let tries=0;tries<2;tries++){
      try{ const j=structuredClone(jobs.find(x=>x.id===jid)); const id=j.id; delete j.id; if(fn(j)===false) return false;
        j.log=[...(j.log||[]),{at:new Date().toISOString(),text:logText}];
        await saveJob(id,j); if(typeof render==="function") try{ render(); }catch(e){} return true; }
      catch(e){ if(tries){ toast("Couldn't save: "+(e.message||e)); return false; } } } }
  for(let tries=0;tries<3;tries++){
    const g=await sb.from("gvc_jobs").select("data,updated_at").eq("id",jid).single(); if(g.error){ toast("Couldn't save: "+g.error.message); return false; }
    const d=g.data.data; if(fn(d)===false) return false; d.log=[...(d.log||[]),{at:new Date().toISOString(),text:logText}];
    const u=await sb.from("gvc_jobs").update({data:d}).eq("id",jid).eq("updated_at",g.data.updated_at).select("updated_at");
    if(u.error){ toast("Couldn't save: "+u.error.message); return false; }
    if(u.data&&u.data.length) return true; }
  toast("Couldn't save - the job kept changing. Try again."); return false;
}
window.mutateJob=mutateJob;   // the bend list's Report a problem saves through this (it lives inside this file's closure - Dec 10 fix)
/* how much of a bend task is still unbent - for the Done check (Kyle, Dec 10: Aaron tapped Done twice with the bending half done) */
async function bendLeft(a){
  const P=(a&&a.parts)||[]; if(!P.length) return null;
  const r=await sb.from("gvc_job_parts").select("job_no,part_no,qty,bent_qty").in("job_no",[...new Set(P.map(p=>p.job_no))]); if(r.error) return null;
  const by={}; (r.data||[]).forEach(x=>by[x.job_no+"|"+x.part_no]=x);
  let total=0, done=0; P.forEach(p=>{ const x=by[p.job_no+"|"+p.part_no]; if(!x) return; const q=+x.qty||0; total+=q; done+=Math.min(q,+x.bent_qty||0); });
  return total?{total,done}:null;
}
async function deleteTask(jid,tid){
  let gone=null, pos=0;
  const ok=await mutateJob(jid,d=>{ const i=(d.assemblies||[]).findIndex(x=>x.id===tid); if(i<0) return false; pos=i; gone=d.assemblies[i]; d.assemblies=d.assemblies.filter((_,k)=>k!==i); },"Deleted a task (shop board)");
  if(!ok||!gone) return false;
  // whoever was punched in on it gets punched out
  for(const p of wl(gone)){ try{ const o=await sb.from("gvc_punches").select("id,task_id").eq("who",p).is("end_at",null).maybeSingle(); if(o.data&&o.data.task_id===tid) await sb.rpc("gvc_punch_out",{p_who:p}); }catch(e){} }
  const undo=async()=>{ const back=await mutateJob(jid,d=>{ if((d.assemblies||[]).some(x=>x.id===tid)) return false; const L=[...(d.assemblies||[])]; L.splice(Math.min(pos,L.length),0,gone); d.assemblies=L; },`Put back task "${gone.name}" (undo)`);
    if(back){ if(BOARD) await BOARD.reload(); } };
  if(typeof todoToast==="function") todoToast(`Deleted "${gone.name}"`,undo); else toast(`Deleted "${gone.name}"`);
  return true;
}

/* ---------- 1. Photo task form ---------- */
const DKEY="task:new";
window.gvcPhotoTask=async function(o={}){
  if(!isAdmin()){ toast("Adding board tasks is on Kyle's login for now."); return; }
  const PH=window.GVCPhotos, DR=window.GVCDraft;
  if(!JOBS.length||o.reload!==false) try{ await loadJobs(); }catch(e){}
  const list=JOBS.filter(live).sort((a,b)=>String(a.name).localeCompare(String(b.name),undefined,{numeric:true}));
  let f=null; try{ f=DR?await DR.load(DKEY):null; }catch(e){}
  const restored=!!(f&&((f.desc||"").trim()||(f.name||"").trim()||(f.photos||[]).length));
  if(!restored) f={jid:o.jobId||(list.find(j=>FAB().includes(j.stage))||list[0]||{}).id||"",grp:o.group||"",desc:"",name:"",who:[],photos:[]};
  if(o.jobId&&!restored){ f.jid=o.jobId; }
  f.photos=(f.photos||[]).filter(p=>p&&p.blob); f.who=f.who||[];
  const sh=document.createElement("div"); sh.className="bcf"; sh.style.zIndex=10070; document.body.appendChild(sh);
  let saved=0, busy=false;
  const keep=async()=>{ try{ if(DR) await DR.save(DKEY,{cat:f.cat,jid:f.jid,grp:f.grp==="__new"?"":f.grp,ng:f.ng||null,desc:f.desc,name:f.name,who:f.who,photos:f.photos.map(p=>({blob:p.blob}))}); }catch(e){} };
  // typing: save the draft at most every 1.5 s (each save rewrites the photos too - on a phone that lagged every keystroke)
  let kT=0; const keepSoon=()=>{ clearTimeout(kT); kT=setTimeout(keep,1500); };
  const has=()=>!!((f.desc||"").trim()||(f.name||"").trim()||f.photos.length);
  const autoName=()=>{ const t=String(f.desc||"").trim().replace(/\s+/g," "); if(!t) return ""; const s=t.split(/[.!?\n]/)[0]; return s.length>48?s.slice(0,48).replace(/\s+\S*$/,"")+"…":s; };
  const catName=()=>{ const j=list.find(x=>x.id===f.jid), c=window.gvcCat&&gvcCat.label(f.cat||"fab"); return c?`${(j&&jnum(j.name))||""} ${c.toLowerCase()}`.trim():""; };
  const draw=()=>{ const j=list.find(x=>x.id===f.jid), G=(j&&j.groups)||[];
    sh.innerHTML=`<div class="bcfb ptf" role="dialog" aria-label="New board task"><div class="t">📷 New task for the board</div>
      ${restored?`<div class="s">Picked up where you left off.</div>`:""}${saved?`<div class="s ok">✓ ${saved} added - next one</div>`:""}
      <label class="l" for="ptJob">Job</label><select id="ptJob">${list.map(x=>`<option value="${E(x.id)}"${x.id===f.jid?" selected":""}>${E(x.name)}</option>`).join("")}</select>
      ${window.GVC_CATS?`<label class="l" for="ptCat">Kind of work</label><select id="ptCat">${GVC_CATS.map(c=>`<option value="${c.k}"${c.k===(f.cat||"fab")?" selected":""}>${E(c.t)} - ${E(c.d)}</option>`).join("")}</select>`:""}
      <label class="l" for="ptGrp">Assembly (optional)</label><select id="ptGrp"><option value="">General - no assembly</option>${G.map(g=>`<option value="${E(g.id)}"${g.id===f.grp?" selected":""}>${E(g.name)}</option>`).join("")}${f.ng?`<option value="${E(f.ng.id)}" selected>${E(f.ng.name)} (new)</option>`:""}<option value="__new">+ New assembly…</option></select>
      ${f.grp==="__new"?`<div class="rw"><input id="ptNg" placeholder="e.g. Hydraulic tank" autocomplete="off" style="flex:1"><button type="button" id="ptNgOk" style="flex:0 0 auto;padding:0 16px">Add</button></div>`:""}
      <label class="l">Photos - where it is</label>${PH?PH.strip(f.photos,"pt"):""}
      <div class="rw"><button type="button" id="ptPh">📷 Add photo</button><button type="button" id="ptTalk">🎤 Tell Claude what to do</button></div>
      <label class="l" for="ptDesc">What needs doing - one line per item = the checklist</label><textarea id="ptDesc" placeholder="e.g. Grind the weld flush on the driver side hinge, see photo">${E(f.desc)}</textarea>${f.heard?`<button type="button" id="ptHeard" class="hd">What you said ▾</button><div id="ptHeardTx" class="hdt" hidden>${E(f.heard)}</div>`:""}
      <label class="l" for="ptName">Short name on the board</label><input id="ptName" placeholder="${E(autoName()||catName()||"e.g. Grind hinge weld")}" value="${E(f.name)}" autocomplete="off">
      <label class="l">Who (optional - leave it blank and give it out on the board later)</label><div class="who">${people().map(p=>`<button type="button" data-w="${E(p)}" class="${f.who.includes(p)?"on":""}" aria-pressed="${f.who.includes(p)}">${E(p)}</button>`).join("")}</div>
      <div class="msg" id="ptMsg"></div>
      <div class="bcfa"><button type="button" class="go" id="ptMore">Save &amp; add another</button><button type="button" id="ptSave">Save &amp; close</button><button type="button" data-x>Cancel</button></div></div>`;
    const q=s=>sh.querySelector(s);
    q("#ptJob").onchange=e=>{ f.jid=e.target.value; f.grp=""; f.ng=null; keep(); draw(); };
    if(q("#ptCat")) q("#ptCat").onchange=e=>{ f.cat=e.target.value; keep(); draw(); };
    q("#ptGrp").onchange=e=>{ f.grp=e.target.value; if(f.grp!=="__new") keep(); draw(); if(f.grp==="__new") setTimeout(()=>{ const i=sh.querySelector("#ptNg"); if(i) i.focus(); },30); };
    if(q("#ptNgOk")){ const addNg=()=>{ const nm=(q("#ptNg").value||"").trim(); if(!nm) return;
        const same=G.find(g=>g.name.toLowerCase()===nm.toLowerCase()); if(same){ f.grp=same.id; f.ng=null; }
        else { f.ng={id:uid(),name:nm}; f.grp=f.ng.id; } keep(); draw(); };
      q("#ptNgOk").onclick=addNg; q("#ptNg").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); addNg(); } }; }
    q("#ptDesc").oninput=e=>{ f.desc=e.target.value; q("#ptName").placeholder=autoName()||"e.g. Grind hinge weld"; keepSoon(); };
    q("#ptName").oninput=e=>{ f.name=e.target.value; keepSoon(); };
    sh.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{ const p=b.dataset.w; f.who=f.who.includes(p)?f.who.filter(x=>x!==p):[...f.who,p]; keep(); draw(); });
    q("#ptPh").onclick=async()=>{ if(!PH) return; clearTimeout(kT); const got=await PH.pick({title:"Photo of the spot",before:keep}); if(!got.length) return;
      got.forEach(b=>f.photos.push({blob:b})); draw(); keep(); };
    if(PH) PH.wire(sh,"pt",f.photos,()=>{ keep(); draw(); },keep);
    // 🎤 = Claude (Dec 2): what Kyle says is sorted into a board name + bullet points, and the assembly is picked if he names one
    q("#ptTalk").onclick=async()=>{ if(!window.gvcDictate) return; const t=await window.gvcDictate("What needs doing? Claude will sort it into steps."); if(!t) return;
      const raw=()=>{ f.desc=(f.desc.trim()?f.desc.trim()+"\n":"")+t; };
      const b=q("#ptTalk"); b.disabled=true; b.textContent="🤖 Claude is sorting it…"; q("#ptMsg").textContent="";
      try{ const j=list.find(x=>x.id===f.jid)||{}, G=(j.groups||[]).map(g=>g.name).concat(f.ng?[f.ng.name]:[]);
        const { data, error }=await sb.functions.invoke("gvc-ai",{body:{action:"task_note",text:t,current:f.desc||"",job:j.name||"",groups:G}});
        if(error||!data||data.error||!(data.bullets||[]).length) throw new Error((data&&data.error)||(error&&error.message)||"no answer");
        f.desc=data.bullets.map(x=>"• "+x.replace(/^[•\-*]\s*/,"")).join("\n");
        if(!(f.name||"").trim()&&data.name) f.name=data.name;
        if(data.assembly&&(!f.grp||f.grp==="__new")){ const nm=data.assembly, g=(j.groups||[]).find(x=>x.name.toLowerCase()===nm.toLowerCase());
          if(g){ f.grp=g.id; f.ng=null; } else if(f.ng&&f.ng.name.toLowerCase()===nm.toLowerCase()){ f.grp=f.ng.id; } else { f.ng={id:uid(),name:nm}; f.grp=f.ng.id; } }
        if(data.who&&!f.who.length&&people().includes(data.who)) f.who=[data.who];
        f.heard=t;
      }catch(e){ raw(); f.heard=""; await keep(); draw(); q("#ptMsg").textContent="Claude couldn't sort it ("+(e.message||e)+") - your words are in as you said them."; return; }
      await keep(); draw(); };
    if(q("#ptHeard")) q("#ptHeard").onclick=()=>{ const d=sh.querySelector("#ptHeardTx"); if(d) d.hidden=!d.hidden; };
    sh.querySelector("[data-x]").onclick=async()=>{ if(has()&&!(await confirmIn("Throw this task away?","What you typed and its photos will be deleted.","Throw away","Keep it"))) return; clearTimeout(kT); try{ DR&&await DR.clear(DKEY); }catch(e){} sh.remove(); if(o.onDone) o.onDone(saved); };
    const go=async more=>{ if(busy) return; const name=(f.name||"").trim()||autoName()||catName();
      if(!name&&!f.photos.length){ q("#ptMsg").textContent="Add a photo or say what needs doing first."; return; }
      if(!f.jid){ q("#ptMsg").textContent="Pick the job."; return; }
      if(f.grp==="__new"){ q("#ptMsg").textContent="Type the assembly name and tap Add (or pick General)."; return; }
      busy=true; q("#ptMsg").textContent="Saving…"; sh.querySelectorAll(".bcfa button").forEach(b=>b.disabled=true);
      clearTimeout(kT);
      try{ const paths=[]; let n=0; for(const p of f.photos){ n++; q("#ptMsg").textContent=`Uploading photo ${n} of ${f.photos.length}…`;
          paths.push(await Promise.race([uploadPh(f.jid,p.blob),new Promise((_,no)=>setTimeout(()=>no(new Error("photo upload timed out - check the wifi")),45000))])); }
        q("#ptMsg").textContent="Saving the task…";
        const task={id:uid(),cat:f.cat||"fab",name:name||"See photo",meta:(f.desc||"").trim(),status:"ready",who:f.who.join(", "),final:false,photos:paths,board:true,by:me(),at:new Date().toISOString(),...(f.grp?{group:f.grp}:{})};
        const ng=f.ng&&f.ng.id===f.grp?f.ng:null;
        if(!(await addTask(f.jid,task,ng))) throw new Error("not saved");
        if(ng){ const jl=list.find(x=>x.id===f.jid); if(jl) jl.groups=[...(jl.groups||[]),{id:ng.id,name:ng.name}]; }
        saved++; try{ DR&&await DR.clear(DKEY); }catch(e){}
        if(more){ const jid=f.jid, grp=f.grp, cat=f.cat; f={jid,grp,cat,ng:null,desc:"",name:"",who:[],photos:[],heard:""}; busy=false; draw(); setTimeout(()=>{ const b=sh.querySelector("#ptPh"); if(b) b.focus(); },50); }
        else { sh.remove(); toast(`${saved} task${saved>1?"s":""} added to the board`); if(o.onDone) o.onDone(saved); }
      }catch(e){ busy=false; q("#ptMsg").textContent=e.message==="not saved"?"Not saved - it's kept here, try again.":"Couldn't save: "+(e.message||e)+" - it's kept here, try again."; sh.querySelectorAll(".bcfa button").forEach(b=>b.disabled=false); } };
    q("#ptMore").onclick=()=>go(true); q("#ptSave").onclick=()=>go(false);
  };
  draw();
};
function confirmIn(title,text,yes,no){ return new Promise(res=>{ const s=document.createElement("div"); s.className="bcf"; s.style.zIndex=10200;
  s.innerHTML=`<div class="bcfb" role="alertdialog" aria-label="${E(title)}"><div class="t">${E(title)}</div><div class="s">${E(text)}</div><div class="bcfa"><button type="button" class="go" data-ok>${E(yes)}</button><button type="button" data-x>${E(no)}</button></div></div>`;
  document.body.appendChild(s); s.querySelector("[data-ok]").onclick=()=>{ s.remove(); res(true); }; s.querySelector("[data-x]").onclick=()=>{ s.remove(); res(false); }; }); }


/* ---------- 2. the board ---------- */
let BOARD=null;
window.gvcBoard=async function(opt){
  const home=!!(opt&&opt.home);
  if(BOARD){ const cb=window.gvcBoardClosed; window.gvcBoardClosed=null; BOARD.close(); window.gvcBoardClosed=cb; }   // reopening isn't "closed"
  const kiosk=()=>isKiosk();
  const src=()=>JOBS;
  // the shop login only looks (Kyle, Dec 1): Kyle assigns from his own login; crew mark their own tasks done in the app
  const viewOnly=()=>isKiosk();
  /* crew on their phone (Kyle, Dec 8): look at the whole board, but only change tasks assigned to them - no dragging,
     no taking or handing tasks; on their own task: steps, bend list, count, and Done. Kyle assigns. */
  const crewM=()=>!!(window.ME&&ME.role==="crew");
  const mineA=a=>wl(a).includes(window.ME&&ME.name);
  const ov=document.createElement("div"); ov.className="sbv"+(home?" sbhome":""); ov.setAttribute("role",home?"region":"dialog"); ov.setAttribute("aria-label","Shop board");
  ov.innerHTML=`<div class="sbmain"><div class="sbh"><h1>SHOP BOARD</h1><span class="dt">Loading…</span></div></div>`; document.body.appendChild(ov);
  const main=ov.querySelector(".sbmain");
  const FX=()=>home?null:(window.gvcBoardFx||null);   // board-fx.js: motion, ticker, TV rotation (Dec 3) - not on the crew's phone Home
  const PU=()=>window.gvcPunch||null;
  const onClock=()=>{ try{ return PU()&&PU().open(); }catch(e){ return null; } };
  const clockTxt=o=>{ try{ return PU().hm(PU().paidMs(o.start_at)); }catch(e){ return ""; } };
  let jf=null;   // job filter: null = all
  let ch=null, poll=null, tick=null, rT=0;
  const close=()=>{ if(isKiosk()) return; ov.remove(); BOARD=null; if(ch) try{ sb.removeChannel(ch); }catch(e){} clearInterval(poll); clearInterval(tick); try{ FX()&&FX().stop(); }catch(e){} const cb=window.gvcBoardClosed; window.gvcBoardClosed=null; if(cb) cb(); };
  ov.__back=()=>{ if(home) return false; close(); return true; };
  const reload=async()=>{ try{ await loadJobs(); }catch(e){ return; } await draw(); };
  const soon=()=>{ clearTimeout(rT); rT=setTimeout(reload,400); };
  const offToday=p=>{ const o=PLAN&&PLAN.off&&PLAN.off[p]; return !!(o&&o.includes&&o.includes(today())); };
  const clock=()=>{ const c=ov.querySelector(".ck"); if(c) c.textContent=new Date().toLocaleTimeString("en-CA",{hour:"numeric",minute:"2-digit"});
    const t=ov.querySelector("#sbTm"), o=onClock(); if(t&&o) t.textContent=clockTxt(o); };

  function cards(){ const js=src().filter(onBoard).filter(j=>!jf||j.id===jf); const out=[];
    js.forEach(j=>(j.assemblies||[]).forEach(a=>{ if(a.status==="done") return; out.push({j,a}); })); return out; }
  // steps = the lines of "What needs doing"; ticks live in a.steps_done (matched by text) - Dec 2
  const steps=a=>String(a.meta||"").split(/\n+/).map(x=>x.replace(/^\s*(?:[•\-*☐☑✓]|\d+[.)])\s*/,"").trim()).filter(Boolean);
  const ticked=(a,st)=>(a.steps_done||[]).find(x=>x.s===st);
  const canTick=()=>!["viewer","parts"].includes(window.ME&&ME.role);
  const card=({j,a})=>{ const ph=(a.photos||[]), u=ph[0]&&purl[ph[0]], g=a.group&&(j.groups||[]).find(x=>x.id===a.group);
    const st=a.status==="bend"?`<span class="sbt bend">Waiting on bending</span>`:a.status==="prog"?`<span class="sbt prog">On it</span>`:a.status==="qc"?`<span class="sbt qc">To check${a.finishedBy?" · "+E(a.finishedBy):""}</span>`:"";
    const cb=Array.isArray(a.count)&&a.count.length&&Array.isArray(a.parts)&&a.parts.length;   // count & bend task: its own list, not the B# lines
    const L0=cb?[]:steps(a), dn0=L0.filter(x=>ticked(a,x)).length;
    return `<div class="sbc" style="--jc:${colorOf(j.id)}${L0.length>1?`;--pg:${(dn0/L0.length*100).toFixed(1)}%`:""}" data-j="${E(j.id)}" data-t="${E(a.id)}" data-st="${E(a.status||"ready")}"${a.status==="prog"&&a.takenAt?` data-since="${E(a.takenAt)}"`:""} tabindex="0" role="button" aria-label="${E(a.name)} - ${E(j.name)}">
      <div class="sj">${E(jnum(j.name)||j.name)}${(()=>{ const C=window.gvcCat; if(!C) return ""; const k=C.of(a,j); return ` · <span class="scat" style="color:${C.color(k)}">${E(C.label(k))}</span>`; })()}${g?" · "+E(g.name):""}</div><div class="sn">${E(a.name)}</div>${u?`<img src="${E(u)}" alt="">`:""}
      <div class="sm">${ph.length>1?`<span>${ph.length} photos</span>`:""}${(()=>{ if(cb) return `<span class="sps">📦 Count &amp; bend list</span>`; if(Array.isArray(a.count)&&a.count.length) return `<span class="sps">📦 Count list</span>`; const L=steps(a); if(L.length<2) return a.meta?`<span>Tap for details</span>`:""; const dn=L.filter(x=>ticked(a,x)).length;
        return `<span class="sps${dn===L.length?" all":""}">☑ ${dn} of ${L.length}</span>`; })()}${st}<span class="sbtm"></span></div>${L0.length>1?`<div class="sbpg"><i></i></div>`:""}</div>`; };
  /* the crew's Home: the clock, YOUR TASKS big, then everyone else's (look only) */
  /* Stop = the clock stops RIGHT AWAY, then "What did you work on?" (Kyle + audit, Dec 8). Quick picks are the task's
     checklist lines - picking one ticks it done and adds it to the note. Closing the question still keeps the time. */
  async function stopSheet(){ const o=onClock(); if(!o) return;
    if(window.ME&&ME.preview){ toast("Preview - nothing is saved."); return; }
    let ok=false; try{ ok=await PU().punchOut(true); }catch(e){ toast("Couldn't stop the timer: "+(e.message||e)); }
    if(ok===true) await whatDid(o); else { try{ await window.punchLoad(); }catch(e){} } }
  function whatDid(o){ return new Promise(res=>{ if(!o||!o.id){ res(); return; }
    const j=src().find(x=>x.id===o.job_id), a=j&&(j.assemblies||[]).find(x=>x.id===o.task_id);
    const L0=a?steps(a):[], L=L0.length>1?L0.filter(x=>!ticked(a,x)):[], pick=new Set();   // one line = a description, not a checklist
    const C=window.gvcCat, cl=C&&a?C.label(C.of(a,j)):"";
    const s=document.createElement("div"); s.className="bcf sbdlg"; s.style.zIndex=10070;
    s.innerHTML=`<div class="bcfb sbdlg" role="dialog" aria-label="What did you work on"><div class="djob">${E(o.job_name||"")}${cl?" · "+E(cl):""}</div><div class="dname" style="font-size:22px">⏹ Stopped - ${E(o.task_name||"timer")}</div>
      <div class="lbl">What did you work on? (optional)</div>
      ${L.length?`<div class="lbl" style="margin-top:4px">Tap what you finished:</div><div class="dstp wdp">${L.map((x,k)=>`<button type="button" class="stp" data-wd="${k}" aria-pressed="false"><span class="bx"></span><span class="tw"><span class="tx">${E(x)}</span></span></button>`).join("")}</div>`:""}
      <textarea class="stn" rows="3" placeholder="e.g. welded the apron, tacked the flip-up sides" style="width:100%;box-sizing:border-box;min-height:80px;margin-top:6px;border-radius:12px;border:1px solid #3a3e45;background:#0f1114;color:#e9ebee;font:16px Arial,sans-serif;padding:10px">${E(o.note||"")}</textarea>
      <div class="bcfa"><button type="button" class="go" data-ok>Save</button><button type="button" data-x>Skip</button></div></div>`;
    document.body.appendChild(s);
    s.querySelectorAll("[data-wd]").forEach(b=>b.onclick=()=>{ const k=+b.dataset.wd; if(pick.has(k)) pick.delete(k); else pick.add(k); const on=pick.has(k); b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); b.querySelector(".bx").textContent=on?"✓":""; });
    const done=()=>{ s.remove(); res(); };
    s.querySelector("[data-x]").onclick=done; s.onclick=e=>{ if(e.target===s) done(); };
    /* the sheet stays open until the note is really saved; on an error it says so and keeps what was typed */
    s.querySelector("[data-ok]").onclick=async()=>{ const b=s.querySelector("[data-ok]"), typed=s.querySelector(".stn").value.trim(), picked=[...pick].map(k=>L[k]);
      const note=[...picked,typed].filter(Boolean).join("; "); if(!note){ done(); return; }
      b.disabled=true; b.textContent="Saving…";
      const fail=m=>{ b.disabled=false; b.textContent="Try again"; let w=s.querySelector(".wderr"); if(!w){ w=document.createElement("div"); w.className="lbl wderr"; w.style.color="#ff8a80"; b.parentNode.before(w); } w.textContent="Not saved: "+m+" - your time is saved, only the note isn't."; };
      try{ const u=await sb.from("gvc_punches").update({note}).eq("id",o.id).select("id");
        if(u.error) return fail(u.error.message); if(!u.data||!u.data.length) return fail("that time entry wasn't found");
        for(const st of picked){ if(!(await tickStep(o.job_id,o.task_id,st,true))) return fail("couldn't tick \""+st+"\""); }
      }catch(e){ return fail(e.message||String(e)); }
      done(); toast("Saved"); if(picked.length) await reload(); }; }); }
  async function drawCrew(C){
    const o=onClock();
    const mineAll=C.filter(x=>wl(x.a).includes(me())), mineL=mineAll.filter(x=>x.a.status!=="qc"), waitL=mineAll.filter(x=>x.a.status==="qc");
    const d=new Date();
    // shared task: say who else is on it (Kyle, Dec 8: each person sees only their own tasks, plus who they share one with)
    const cardM=x=>{ const others=wl(x.a).filter(p=>p!==me()); let h=card(x).replace('class="sbc"',`class="sbc${o&&o.task_id===x.a.id?" onclk":""}"`);
      return others.length?h.replace('<div class="sm">',`<div class="sm"><span class="sbw">With ${E(others.join(", "))}</span>`):h; };
    main.innerHTML=`<div class="sbh"><h1>SHOP BOARD</h1><span class="dt">${d.toLocaleDateString("en-CA",{weekday:"long",month:"short",day:"numeric"})}</span><span class="ck"></span></div>
      <div class="sbcrew">
        <div class="clk ${o?"on":""}"><div class="ct"><div class="cl">${o?"On the clock":"Not on the clock"}</div><div class="cn">${o?E(o.task_name||o.job_name||"Working"):"Tap your task, then ▶ Start"}</div></div>
          ${o?`<span class="tm" id="sbTm">${E(clockTxt(o))}</span><button type="button" data-cstop>Stop</button>`:""}</div>
        <section><h2>Your tasks <span>${mineL.length} to do</span></h2>
          ${mineL.length?`<div class="mine">${mineL.map(cardM).join("")}</div>`:`<div class="none">Nothing on you right now - ask Kyle what's next.</div>`}
          ${waitL.length?`<details class="wait"><summary>Done - waiting for Kyle to check (${waitL.length})</summary><div class="mine">${waitL.map(cardM).join("")}</div></details>`:""}
          <button type="button" class="else" data-celse>+ I'm doing something else</button></section>
      </div>`;
    clock();
    const st=main.querySelector("[data-cstop]"); if(st) st.onclick=async()=>{ await stopSheet(); draw(); };
    main.querySelector("[data-celse]").onclick=()=>{ if(PU()) PU().addMyWork(); };
    ov.querySelectorAll(".sbc").forEach(wireCard);
  }
  async function draw(){
    const C=cards(); await signPh(C.flatMap(x=>(x.a.photos||[]).slice(0,1)));
    if(home&&crewM()) return drawCrew(C);
    const avail=C.filter(x=>x.a.status!=="qc"&&!wl(x.a).length), check=C.filter(x=>x.a.status==="qc");
    const P=people(); const mine=p=>C.filter(x=>x.a.status!=="qc"&&wl(x.a).includes(p));
    const js=src().filter(onBoard);
    const d=new Date();
    const fx=FX(); if(fx) try{ fx.before(main); }catch(e){}
    main.innerHTML=`<div class="sbh"><h1>SHOP BOARD</h1><span class="dt">${d.toLocaleDateString("en-CA",{weekday:"long",month:"long",day:"numeric"})}</span><span class="ck"></span>
      ${js.length>1?`<div class="jf"><button type="button" data-jf="" class="${jf?"":"on"}">All jobs</button>${js.map(j=>`<button type="button" data-jf="${E(j.id)}" class="${jf===j.id?"on":""}" style="box-shadow:inset 4px 0 0 ${colorOf(j.id)}">${E(jnum(j.name)||j.name)}</button>`).join("")}</div>`:""}
      <span class="sp"></span>${isAdmin()&&!kiosk()?`<button type="button" class="go" data-add>📷 + Task</button>`:""}${isKiosk()?`<button type="button" data-out title="Sign the board out">⏻</button>`:home?"":`<button type="button" data-close>✕ Close</button>`}</div>
      <div class="sbg">
        ${kiosk()?"":`<div class="col av" data-drop="avail"><div class="ch"><span class="n">${avail.length}</span><b>Available</b><span>${viewOnly()?"Ask Kyle to put one on your name":"Drag one onto a name - or tap it"}</span></div><div class="cb">${avail.length?avail.map(card).join(""):`<div class="emp">Nothing open right now</div>`}</div></div>`}
        ${P.map(p=>{ const L=mine(p), off=offToday(p); return `<div class="col${off?" off":""}" data-drop="p:${E(p)}"><div class="ch"><span class="n">${L.length||""}</span><b>${E(p)}</b><span>${off?"Off today":E(roleOf(p).split(" · ")[0]||"")}</span></div><div class="cb">${L.length?L.map(card).join(""):`<div class="emp">${viewOnly()?"Nothing yet":"Drop a task here"}</div>`}</div></div>`; }).join("")}
        ${kiosk()?"":`<div class="col" data-drop="check"><div class="ch"><span class="n">${check.length||""}</span><b>Check</b><span>Done - waiting for Kyle to check</span></div><div class="cb">${check.length?check.map(card).join(""):`<div class="emp">${viewOnly()?"Nothing to check":"Drop finished tasks here"}</div>`}</div></div>`}
      </div>`;
    clock();
    ov.querySelectorAll("[data-jf]").forEach(b=>b.onclick=()=>{ jf=b.dataset.jf||null; draw(); });
    const cl=ov.querySelector("[data-close]"); if(cl) cl.onclick=close;
    const ad=ov.querySelector("[data-add]"); if(ad) ad.onclick=()=>window.gvcPhotoTask({jobId:jf||undefined,onDone:n=>{ if(n) reload(); }});
    const out=ov.querySelector("[data-out]"); if(out) out.onclick=async()=>{ if(await confirmIn("Sign the board out?","The board stops showing until someone signs in again.","Sign out","Cancel")){ try{ await sb.auth.signOut(); }catch(e){} location.reload(); } };
    ov.querySelectorAll(".sbc").forEach(wireCard);
    if(fx) try{ fx.after(main,{jobs:src(),cards:C,people:P,kiosk:kiosk(),admin:isAdmin(),offToday,open:openCard}); }catch(e){ console.warn("board fx",e); }
  }
  /* drop a card on a column */
  async function dropOn(jid,tid,target){
    const j=src().find(x=>x.id===jid), a=j&&(j.assemblies||[]).find(x=>x.id===tid); if(!a) return;
    let action=null, who=null;
    if(target==="avail"){ if(!wl(a).length&&a.status!=="qc") return; action="release"; }
    else if(target==="check"){ if(a.status==="qc") return; who=wl(a)[0]||null;
      if(!who){ who=await pickWho(a,"Who did it?"); if(!who) return; }
      action="finish"; }
    else if(target.startsWith("p:")){ who=target.slice(2); if(wl(a).includes(who)&&a.status!=="qc") return; action="take"; }
    if(!action) return;
    applyLocal(a,action,who); await draw();   // show it right away; the database confirms
    if(!(await editTask(jid,tid,action,who))) await reload();
  }
  const pickWho=(a,title)=>new Promise(res=>{ const s=document.createElement("div"); s.className="bcf sbdlg"; s.style.zIndex=10080;
    s.innerHTML=`<div class="bcfb sbdlg" role="dialog" aria-label="${E(title)}"><div class="dname" style="font-size:22px">${E(title)}</div><div class="djob">${E(a.name)}</div><div class="pp">${people().map(p=>`<button type="button" data-p="${E(p)}">${E(p)}</button>`).join("")}</div><div class="bcfa"><button type="button" data-x>Cancel</button></div></div>`;
    document.body.appendChild(s); s.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{ s.remove(); res(b.dataset.p); }); s.querySelector("[data-x]").onclick=()=>{ s.remove(); res(null); }; });
  /* drag with mouse or finger; a tap (no drag) opens the card */
  function wireCard(el){
    let sx=0, sy=0, drag=null, hot=null, pid=null;
    if(viewOnly()||crewM()){ el.style.cursor="pointer"; el.onclick=()=>openCard(el.dataset.j,el.dataset.t); el.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); openCard(el.dataset.j,el.dataset.t); } }; return; }
    const colAt=(x,y)=>{ const e=document.elementFromPoint(x,y); return e&&e.closest&&e.closest("[data-drop]"); };
    /* Dec 8 (Kyle): a swipe on a card scrolls the board like anywhere else. Mouse: press and move = drag the card.
       Finger: hold the card a moment (it lifts), then move = drag; a quick swipe just scrolls. */
    let armT=0, armed=false;
    const arm=()=>{ armed=true; el.classList.add("lift"); try{ el.setPointerCapture(pid); }catch(x){} try{ navigator.vibrate&&navigator.vibrate(15); }catch(x){} };
    el.addEventListener("touchmove",e=>{ if(armed) e.preventDefault(); },{passive:false});
    el.onpointerdown=e=>{ if(e.button>0) return; try{ getSelection().removeAllRanges(); }catch(x){} sx=e.clientX; sy=e.clientY; pid=e.pointerId; drag=null; armed=false; clearTimeout(armT);
      if(e.pointerType==="mouse"){ e.preventDefault(); armed=true; try{ el.setPointerCapture(pid); }catch(x){} }
      else armT=setTimeout(arm,350); };
    el.ondragstart=e=>e.preventDefault();
    el.onpointermove=e=>{ if(pid==null) return;
      if(!armed){ if(Math.hypot(e.clientX-sx,e.clientY-sy)>10){ clearTimeout(armT); pid=null; } return; }   // finger moved before the hold: it's a scroll
      if(!drag){ if(Math.hypot(e.clientX-sx,e.clientY-sy)<10) return; const r=el.getBoundingClientRect(); drag=el.cloneNode(true); drag.classList.add("ghost"); drag.style.width=r.width+"px"; drag.dx=sx-r.left; drag.dy=sy-r.top; document.body.appendChild(drag); el.classList.add("lift"); }
      drag.style.left=(e.clientX-drag.dx)+"px"; drag.style.top=(e.clientY-drag.dy)+"px";
      const c=colAt(e.clientX,e.clientY); if(c!==hot){ if(hot) hot.classList.remove("hot"); hot=c; if(hot) hot.classList.add("hot"); }
      // near the edge of the board: scroll it
      const g=ov.querySelector(".sbg"); if(g){ const gr=g.getBoundingClientRect(); if(e.clientX>gr.right-50) g.scrollLeft+=14; else if(e.clientX<gr.left+50) g.scrollLeft-=14; } };
    const end=async(e,cancel)=>{ clearTimeout(armT); const wasArmed=armed; armed=false; if(pid==null){ el.classList.remove("lift"); return; } pid=null; try{ getSelection().removeAllRanges(); }catch(x){}
      if(!drag) el.classList.remove("lift");
      if(!wasArmed&&cancel) return;
      if(!drag){ if(!cancel) openCard(el.dataset.j,el.dataset.t); return; }
      try{ drag.remove(); }catch(x){} drag=null; el.classList.remove("lift"); document.querySelectorAll(".sbc.ghost").forEach(g=>g.remove()); const c=hot; if(hot) hot.classList.remove("hot"); hot=null;
      if(!cancel&&c) await dropOn(el.dataset.j,el.dataset.t,c.dataset.drop); };
    el.onpointerup=e=>end(e,false); el.onpointercancel=e=>end(e,true);
    // something else grabbed the mouse (a browser extension, an alert, the window lost focus): drop the card where it was
    el.onlostpointercapture=e=>{ if(pid!=null&&drag) end(e,true); };
    window.addEventListener("blur",()=>{ if(pid!=null) end(null,true); });
    el.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); openCard(el.dataset.j,el.dataset.t); } };
  }
  /* the task: photos, what to do, take it / done / put back */
  async function tickStep(jid,tid,st,done){
    const r=await sb.rpc("gvc_board_step",{p_job:jid,p_task:tid,p_step:st,p_done:done});
    if(r.error){ toast(/does not exist|Could not find|schema cache/i.test(r.error.message)?"Ticking steps isn't switched on yet (database).":"Couldn't save: "+r.error.message); return null; }
    return r.data; }
  async function openCard(jid,tid){
    const j=src().find(x=>x.id===jid), a=j&&(j.assemblies||[]).find(x=>x.id===tid); if(!a) return;
    await signPh(a.photos||[]);
    const who=wl(a), g=a.group&&(j.groups||[]).find(x=>x.id===a.group);
    const look=crewM()&&!mineA(a);   // crew: someone else's task = look only (and nobody reassigns from the crew login)
    const s=document.createElement("div"); s.className="bcf sbdlg"; s.style.zIndex=10060;
    const act=async(action,w)=>{ s.remove(); applyLocal(a,action,w); await draw(); if(!(await editTask(jid,tid,action,w))) await reload(); };
    s.innerHTML=`<div class="bcfb sbdlg" role="dialog" aria-label="${E(a.name)}">
      <div class="djob" style="border-left:5px solid ${colorOf(j.id)};padding-left:8px">${E(j.name)}${window.gvcCat?" · "+E(gvcCat.label(gvcCat.of(a,j))):""}${g?" · "+E(g.name):""}</div>
      <div class="dname">${E(a.name)}</div>
      ${crewM()&&!look&&a.status!=="qc"?(()=>{ const o=onClock(), on=!!(o&&o.task_id===a.id);
        return `<div class="crt">${on?`<button type="button" class="stop" data-cstop><span class="tm">⏱ ${E(clockTxt(o))}</span><small>On the clock - tap to stop</small></button>`
          :`<button type="button" class="start" data-cstart>▶ Start<small>${o?"Stops "+E(o.task_name||"the other task"):"Starts your timer on this"}</small></button>`}
          ${jnum(j.name)&&window.openJobParts?`<button type="button" data-cdraw>📄 Drawings<small>${E(jnum(j.name))} parts &amp; bend drawings</small></button>`:""}
          <button type="button" data-cprob>⚠ Report a problem<small>Wrong, missing, short or extra - on ${E(jnum(j.name)||"this job")}</small></button></div>`; })()
        :jnum(j.name)&&window.openJobParts&&crewM()?`<div class="crt"><button type="button" data-cdraw>📄 Drawings<small>${E(jnum(j.name))} parts &amp; bend drawings</small></button></div>`:""}
      ${(a.photos||[]).length?`<div class="dph">${a.photos.map((p,i)=>purl[p]?`<img src="${E(purl[p])}" alt="Photo ${i+1} of ${E(a.name)}" data-ph>`:"").join("")}</div>`:""}
      ${window.gvcBendList&&window.gvcBendList.has(a)?window.gvcBendList.extras(jid,a):steps(a).length?`<div class="dstp"></div>`:""}
      ${g?(()=>{ const sib=(j.assemblies||[]).filter(x=>x.group===g.id), dn=sib.filter(x=>x.status==="done").length;
        return `<div class="dasm"><div class="lbl">${E(g.name)} - ${dn} of ${sib.length} done</div>${sib.map(x=>`<div class="${x.id===a.id?"cur":""}${x.status==="done"?" dn":""}">${x.status==="done"?"✓":x.status==="qc"?"◔":"○"} ${E(x.name)}${wl(x).length&&x.status!=="done"?` <i>${E(wl(x).join(", "))}</i>`:""}</div>`).join("")}</div>`; })():""}
      <div class="dwho">${a.status==="qc"?`Done by <b>${E(a.finishedBy||who.join(", ")||"?")}</b> - waiting for Kyle to check it`:who.length?`<b>${E(who.join(", "))}</b> ${a.status==="bend"?"- waiting on bending":"is on it"}`:"Nobody on it yet"}${a.by?` · added by ${E(a.by)}`:""}</div>
      ${look?`<div class="lbl" style="color:#ffb14a">Look only - this task is ${who.length?"assigned to "+E(who.join(", ")):"not assigned yet"}. Kyle assigns tasks.</div>`:""}
      ${a.status!=="qc"&&!viewOnly()&&!crewM()?`<div class="lbl">${who.length?"Hand it to":"Take it - tap your name"}</div><div class="pp">${people().map(p=>`<button type="button" data-take="${E(p)}" class="${who.includes(p)?"me":""}">${E(p)}</button>`).join("")}</div>`:""}
      <div class="bcfa">
        ${!viewOnly()&&!look&&a.status!=="qc"&&who.length?`<button type="button" class="go" data-fin>✓ Done - ready to check</button>`:""}
        ${a.status==="qc"&&isAdmin()&&!kiosk()?`<button type="button" class="go" data-ok>✓ Checked - it's finished</button><button type="button" data-redo>Not finished - back to ${E(a.finishedBy||who[0]||"them")}</button>`:""}
        ${!viewOnly()&&!crewM()&&(who.length||a.status==="qc")?`<button type="button" data-rel>Put back - nobody on it</button>`:""}
        ${isAdmin()&&!kiosk()?`<button type="button" class="del" data-del>🗑 Delete task</button>`:""}
        <button type="button" data-x>Close</button></div></div>`;
    document.body.appendChild(s);
    const box=s.querySelector(".dstp");
    const drawSteps=()=>{ if(!box) return; const L=steps(a), dn=L.filter(x=>ticked(a,x)).length;
      if(L.length===1&&!ticked(a,L[0])){ box.innerHTML=`<div class="ddesc">${E(L[0])}</div>`; return; }   // one line = a description, not a checklist (Dec 8)
      box.innerHTML=`<div class="lbl">What needs doing${L.length>1?` - ${dn} of ${L.length} done`:""}</div>`+L.map((x,k)=>{ const t=ticked(a,x);
        return `<button type="button" class="stp${t?" on":""}" data-stp="${k}" ${canTick()&&!look?"":"disabled"} aria-pressed="${t?"true":"false"}"><span class="bx">${t?"✓":""}</span><span class="tw"><span class="tx">${E(x)}</span>${t&&t.by?`<i>${E(t.by)}</i>`:""}</span></button>`; }).join("");
      box.querySelectorAll("[data-stp]").forEach(b=>b.onclick=async()=>{ const st=L[+b.dataset.stp], was=!!ticked(a,st);
        // tick right away on screen, then save; put it back if the save fails
        const keep=a.steps_done; a.steps_done=(a.steps_done||[]).filter(x=>x.s!==st).concat(was?[]:[{s:st,by:kiosk()?"Shop screen":(ME&&ME.name)||"",at:new Date().toISOString()}]);
        drawSteps(); draw();
        const got=await tickStep(jid,tid,st,!was); if(got) a.steps_done=got.steps_done||[]; else a.steps_done=keep; drawSteps(); draw(); }); };
    drawSteps();
    s.querySelectorAll("[data-ph]").forEach(im=>im.onclick=e=>{ e.stopPropagation(); im.classList.toggle("full"); });
    s.querySelectorAll("[data-take]").forEach(b=>b.onclick=()=>{ const p=b.dataset.take; if(who.length===1&&who[0]===p){ s.remove(); return; } act("take",p); });
    const q=x=>s.querySelector(x);
    if(q("[data-fin]")) q("[data-fin]").onclick=async()=>{ let b=null; try{ b=await bendLeft(a); }catch(e){}
      const txt=(b&&b.done<b.total?`Only ${b.done} of ${b.total} pieces are ticked bent. `:"")+"It goes to Kyle to check and comes off your list.";
      if(!await confirmIn(`Is "${a.name}" all done?`,txt,"Yes, it's done","Not yet")) return; act("finish",who[0]); };
    if(q("[data-ok]")) q("[data-ok]").onclick=()=>act("checked",null);
    if(q("[data-redo]")) q("[data-redo]").onclick=()=>act("redo",null);
    if(q("[data-rel]")) q("[data-rel]").onclick=()=>act("release",null);
    if(q("[data-del]")) q("[data-del]").onclick=async()=>{ if(!(await confirmIn(`Delete "${a.name}"?`,"It comes off the board and the job. You can undo it right after.","Delete","Keep it"))) return;
      s.remove(); if(!(await deleteTask(jid,tid))) toast("Couldn't delete that task."); await reload(); };
    q("[data-x]").onclick=()=>s.remove();
    if(q("[data-cstart]")) q("[data-cstart]").onclick=async()=>{ s.remove(); const old=onClock(); try{ await PU().punchIn(jid,tid); }catch(e){} await reload(); if(old&&old.task_id!==tid) await whatDid(old); };
    if(q("[data-cstop]")) q("[data-cstop]").onclick=async()=>{ s.remove(); await stopSheet(); await draw(); };
    if(q("[data-cprob]")) q("[data-cprob]").onclick=()=>{ s.remove(); if(typeof openJob==="function"){ openJob(jid,"ncr"); setTimeout(()=>{ const b=document.getElementById("ncrAdd"); if(b) b.click(); },200); } };
    if(q("[data-cdraw]")) q("[data-cdraw]").onclick=()=>{ s.remove(); if(window.jpFresh) window.jpFresh(); openJobParts(jnum(j.name),j.name,"board"); };
  }
  BOARD={draw,reload,close,home};
  try{ await loadJobs(); }catch(e){ ov.innerHTML=`<div class="sbh"><h1>SHOP BOARD</h1><span class="dt">Couldn't load: ${E(e.message||e)}</span>${isKiosk()?"":`<button type="button" data-close>✕ Close</button>`}</div>`; const c=ov.querySelector("[data-close]"); if(c) c.onclick=close; BOARD=null; return; }
  try{ FX()&&FX().start(ov,{reload}); }catch(e){ console.warn("board fx",e); }
  await draw();
  try{ ch=sb.channel("gvc_board_"+uid()).on("postgres_changes",{event:"*",schema:"public",table:"gvc_jobs"},soon).on("postgres_changes",{event:"*",schema:"public",table:"gvc_plan"},soon).subscribe(); }catch(e){}
  poll=setInterval(reload,60000);   // backup if the live link drops (a TV runs all day)
  tick=setInterval(clock,15000);
};
/* crew Home (Kyle, Dec 8): the board stays open under the bottom bar; Drawings / Time hide it, Board shows it again */
window.gvcBoardShow=async function(on,closeIt){
  const ov=document.querySelector(".sbv.sbhome");
  if(closeIt){ if(ov&&BOARD&&BOARD.home){ const cb=window.gvcBoardClosed; window.gvcBoardClosed=null; BOARD.close(); window.gvcBoardClosed=cb; } return; }
  if(!on){ if(ov) ov.style.display="none"; return; }
  if(ov){ ov.style.display=""; if(BOARD&&BOARD.draw) BOARD.draw(); return; }
  if(BOARD&&!BOARD.home){ const cb=window.gvcBoardClosed; window.gvcBoardClosed=null; BOARD.close(); window.gvcBoardClosed=cb; }
  await window.gvcBoard({home:true});
};
/* the shop login: the board is the whole app */
window.gvcBoardMode=function(){
  document.body.classList.add("boardmode");
  ["#app","#login","#chatFab"].forEach(s=>{ const e=document.querySelector(s); if(e) e.hidden=true; });
  window.gvcBoard();
};


/* ---------- "Count it" tasks (Kyle, Dec 8) ----------
   When an order line on a job is Arrived (picked up / delivered, not counted yet), a board task "Count PO-… - <vendor>" appears
   on that job in Available, so Kyle can drag it onto someone. The task opens the order's count list. When the line is
   Received (counted), the task is marked done. Runs on Kyle's app only, after the jobs load and every few minutes. */
let cntBusy=false;
async function countTasks(){
  // Dec 8 (ChatGPT review): made in ONE database transaction (gvc_ensure_count_tasks) with a lock - never duplicated by two open apps
  if(cntBusy||!isAdmin()||window.GVC_VIEWONLY) return; cntBusy=true;
  try{ const r=await sb.rpc("gvc_ensure_count_tasks"); if(r.error) throw new Error(r.error.message);
    if(Array.isArray(r.data)&&r.data.length){ if(typeof loadJobs==="function") await loadJobs(); if(BOARD&&BOARD.reload) BOARD.reload(); } }
  catch(e){ console.warn("count tasks",e); }
  finally{ cntBusy=false; }
}
{ const run=()=>{ if(typeof db!=="undefined"&&db&&window.ME&&typeof jobs!=="undefined"&&jobs.length) countTasks(); };
  setTimeout(run,6000); setTimeout(run,20000); setInterval(run,180000); }

/* Kyle's To do: tasks the crew finished, waiting for him to check (Dec 1) */
if(window.GVC&&GVC.on) GVC.on("autoTodos",out=>{ try{ if(!isAdmin()||typeof jobs==="undefined") return out;
  const hidden=new Set((typeof todos!=="undefined"?todos:[]).filter(t=>t.source==="auto").map(t=>t.text));
  jobs.filter(live).forEach(j=>(j.assemblies||[]).forEach(a=>{ if(a.status!=="qc") return;
    const text=`Check: ${a.name} (${jnum(j.name)||j.name})${a.finishedBy?" - done by "+a.finishedBy:""}`; if(!hidden.has(text)) out.push({text,c:"#9b4dff",job:j.id}); })); }catch(e){} return out; });

/* ---------- in the job card: 📷 Photo task button + photos on task rows ---------- */
if(window.GVC&&GVC.on) GVC.on("drawDlg:after",()=>{
  const D=document.getElementById("dlg"); if(!D) return;
  const j=typeof job==="function"?job():null; if(!j) return;
  const aa=D.querySelector("#addAsm");
  if(aa&&isAdmin()&&!D.querySelector("#addPhTask")){ const b=document.createElement("button"); b.className="btn sm primary"; b.type="button"; b.id="addPhTask"; b.textContent="📷 Photo task";
    b.onclick=()=>window.gvcPhotoTask({jobId:j.id}); aa.before(b); }
  const need=[]; (j.assemblies||[]).forEach(a=>(a.photos||[]).forEach(p=>need.push(p)));
  if(!need.length) return;
  const put=()=>(j.assemblies||[]).forEach(a=>{ if(!(a.photos||[]).length) return; const row=D.querySelector(`[data-task-id="${CSS.escape(a.id)}"] .tmain`); if(!row||row.querySelector(".tphs")) return;
    const w=document.createElement("div"); w.className="tphs"; w.innerHTML=a.photos.map((p,i)=>purl[p]?`<img src="${E(purl[p])}" alt="Photo ${i+1} of ${E(a.name)}" data-p="${E(p)}">`:"").join(""); row.appendChild(w);
    w.querySelectorAll("img").forEach(im=>im.onclick=e=>{ e.stopPropagation(); if(typeof zoomImg==="function") zoomImg(im.src,im.alt); }); });
  if(need.every(p=>purl[p])) put(); else signPh(need).then(put);
});
})();

/* ---------- task steps checklist anywhere in the app (Dec 2) - Colton's task screen / Today use this too ----------
   gvcTaskSteps.html(jobId, task) -> tick-off list of the task's "What needs doing" lines (or "" if it has none).
   Ticks save through gvc_board_step() (same as the shop board) and redraw in place. */
(()=>{
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const list=a=>String((a&&a.meta)||"").split(/\n+/).map(x=>x.replace(/^\s*(?:[•\-*☐☑✓]|\d+[.)])\s*/,"").trim()).filter(Boolean);
const tk=(a,st)=>((a&&a.steps_done)||[]).find(x=>x.s===st);
const can0=()=>!["viewer","parts"].includes(window.ME&&ME.role);
let canA=null; const can=()=>can0()&&(!canA||canA());
const find=(jid,tid)=>{ const J=(typeof jobs!=="undefined"&&Array.isArray(jobs))?jobs:[]; const j=J.find(x=>x.id===jid); return j&&(j.assemblies||[]).find(x=>x.id===tid); };
function inner(jid,a){ const L=list(a), dn=L.filter(x=>tk(a,x)).length; canA=()=>!(window.ME&&ME.role==="crew")||String(a.who||"").split(",").map(x=>x.trim()).includes(ME.name);
  return `<div class="gsl">Instructions${L.length>1?` · ${dn} of ${L.length} done`:""}</div>`+L.map((x,k)=>{ const t=tk(a,x);
    return `<button type="button" class="gstp${t?" on":""}" data-gstp="${k}" ${can()?"":"disabled"} aria-pressed="${t?"true":"false"}"><span class="bx">${t?"✓":""}</span><span class="tw"><span class="tx">${E(x)}</span>${t&&t.by?`<i>${E(t.by)}</i>`:""}</span></button>`; }).join(""); }
window.gvcTaskSteps={ list, html:(jid,a)=>window.gvcBendList&&window.gvcBendList.has(a)?window.gvcBendList.extras(jid,a):list(a).length?`<div class="gsteps" data-gj="${E(jid)}" data-gt="${E(a.id)}">${inner(jid,a)}</div>`:"" };
document.addEventListener("click",async e=>{
  const b=e.target.closest&&e.target.closest("[data-gstp]"); if(!b||b.disabled) return; const box=b.closest(".gsteps"); if(!box) return;
  e.preventDefault(); e.stopPropagation();
  const jid=box.dataset.gj, tid=box.dataset.gt, a=find(jid,tid)||box.__a; if(!a) return; box.__a=a;
  const st=list(a)[+b.dataset.gstp]; if(!st) return; const was=!!tk(a,st), keep=a.steps_done;
  if(window.ME&&ME.role==="crew"&&!String(a.who||"").split(",").map(x=>x.trim()).includes(ME.name)) return;   // crew: only their own tasks
  a.steps_done=(a.steps_done||[]).filter(x=>x.s!==st).concat(was?[]:[{s:st,by:(window.ME&&ME.name)||"",at:new Date().toISOString()}]);
  box.innerHTML=inner(jid,a);
  const r=await sb.rpc("gvc_board_step",{p_job:jid,p_task:tid,p_step:st,p_done:!was});
  if(r.error){ a.steps_done=keep; if(typeof toast==="function") toast("Couldn't save: "+r.error.message); }
  else a.steps_done=(r.data&&r.data.steps_done)||a.steps_done;
  document.querySelectorAll(`.gsteps[data-gj="${CSS.escape(jid)}"][data-gt="${CSS.escape(tid)}"]`).forEach(x=>{ x.__a=a; x.innerHTML=inner(jid,a); });
},true);
const css=document.createElement("style"); css.textContent=`
.gsteps{margin-top:12px}.gsteps .gsl{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#9aa0a8);margin-bottom:2px}
.gsteps .gstp{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;min-height:52px;padding:10px 12px;margin:6px 0;border-radius:12px;border:1px solid var(--line,#3a3e45);background:rgba(255,255,255,.04);color:inherit;font:600 16px Arial,sans-serif;cursor:pointer}
.gsteps .gstp .bx{flex:0 0 28px;height:28px;border-radius:8px;border:2px solid #9aa0a8;display:flex;align-items:center;justify-content:center;font:900 19px Arial,sans-serif;color:#0b0d10}
.gsteps .gstp.on .bx{background:#3ad06b;border-color:#3ad06b}.gsteps .gstp.on .tx{text-decoration:line-through;opacity:.6}
.gsteps .gstp .tw i{display:block;font:400 12.5px Arial,sans-serif;color:var(--muted,#9aa0a8);font-style:normal;margin-top:2px}
.gsteps .gstp:disabled{cursor:default}
body.light .gsteps .gstp{background:#f2f3f5;border-color:#cfd3d8}`; document.head.appendChild(css);
})();
