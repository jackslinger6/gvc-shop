/* ---------- Shop board: motion, ticker and TV rotation (Kyle, Dec 3 2026) ----------
   board.js calls gvcBoardFx.start(ov) once, .before(main) just before each redraw and .after(main, ctx) right after.
   What it adds:
     - "On it" cards glow; checklist progress bar that slides forward when a step is ticked; time on task (⏱ 1h 12m)
     - a new task slides into its column and flashes; a card that moves columns glides there
     - task done: welding-spark burst + ✓, then the card slides away
     - empty "Nothing yet" columns breathe; faint blueprint grid drifting behind the board
     - header: countdown to coffee / lunch / home time (punch.js breaks: 10:00-10:15, 12:00-12:30, 3:00-3:15, day 8-5)
       and the outside temperature in Grande Prairie (open-meteo.com, no key)
     - bottom ticker: parts arrived / ready for pickup / on order, jobs coming up, tasks done today, job progress, safety tip
     - TV mode (always on the shop login; 📺 button on Kyle's board): Board 90 s → spinning 3D of the job on the floor
       (jobs/<job>/model/_assembly.glb, assemblies with open tasks in orange) 40 s → Board. (Progress screen dropped Dec 10.)
       If the job has a rendered orbit video (jobs/<job>/model/_orbit.mp4, e.g. the Blender orbit of 1087WT), that plays instead.
       Any tap goes back to the board and holds the rotation for 3 minutes. Never rotates with a task card open.
     - burn-in guard: the whole board shifts by a pixel or two every few minutes */
(()=>{
const css=document.createElement("style");
css.textContent=`
.sbv.fx{overflow:hidden}
.sbv.fx .fxbg{position:absolute;inset:-200px;z-index:0;pointer-events:none;opacity:.9;
  background-image:linear-gradient(rgba(70,130,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(70,130,255,.07) 1px,transparent 1px),
    linear-gradient(rgba(70,130,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(70,130,255,.035) 1px,transparent 1px);
  background-size:200px 200px,200px 200px,40px 40px,40px 40px;animation:fxdrift 90s linear infinite}
.sbv.fx .fxbg::after{content:"";position:absolute;inset:0;background:radial-gradient(600px 400px at 20% 30%,rgba(255,138,42,.07),transparent 70%),radial-gradient(700px 500px at 80% 70%,rgba(47,143,240,.08),transparent 70%);animation:fxglow 40s ease-in-out infinite alternate}
@keyframes fxdrift{to{transform:translate(200px,200px)}}
@keyframes fxglow{to{transform:translate(-120px,80px) scale(1.15)}}
.sbv.fx .sbmain,.sbv.fx .fxtk{position:relative;z-index:1;transform:translate(var(--fxx,0),var(--fxy,0));transition:transform 3s ease}
.sbv.fx .col{background:rgba(19,22,26,.86)}
.sbv.fx .sbh{background:rgba(11,13,16,.75)}
/* On it: slow glow */
.sbv .sbc[data-st="prog"]::after{content:"";position:absolute;inset:-1px;border-radius:12px;pointer-events:none;box-shadow:0 0 0 1px rgba(255,138,42,.55),0 0 22px rgba(255,138,42,.45);opacity:.25;animation:fxpulse 2.8s ease-in-out infinite}
@keyframes fxpulse{50%{opacity:1}}
.sbv .sbc .sm .prog{position:relative;overflow:hidden}
.sbv .sbc .sm .prog::after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-50%;background:linear-gradient(90deg,transparent,rgba(255,200,140,.55),transparent);animation:fxshine 3.2s ease-in-out infinite}
@keyframes fxshine{60%,100%{left:120%}}
.sbv .sbc .sbtm{color:#c9ced6;font-variant-numeric:tabular-nums}.sbv .sbc .sbtm:empty{display:none}
/* checklist progress bar */
.sbv .sbc .sbpg{height:7px;border-radius:99px;background:#2a2f37;margin-top:8px;overflow:hidden}
.sbv .sbc .sbpg i{display:block;height:100%;width:var(--pg,0%);border-radius:99px;background:linear-gradient(90deg,#ff8a2a,#ffc24a);transition:width 1.1s cubic-bezier(.2,.8,.2,1);position:relative}
.sbv .sbc .sbpg i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);background-size:60px 100%;background-repeat:no-repeat;animation:fxbar 2.4s linear infinite}
@keyframes fxbar{from{background-position:-60px 0}to{background-position:260px 0}}
.sbv .sbc.fxbump .sbpg{animation:fxbump .9s ease}
@keyframes fxbump{30%{box-shadow:0 0 14px #ffc24a;transform:scaleY(1.6)}}
/* arrivals */
.sbv .sbc.fxin{animation:fxin .8s cubic-bezier(.2,.9,.25,1.2) both}
@keyframes fxin{from{opacity:0;transform:translateY(-26px) scale(.92)}}
.sbv .sbc.fxflash::before{content:"";position:absolute;inset:-2px;border-radius:13px;pointer-events:none;border:2px solid #fff;box-shadow:0 0 28px var(--jc,#fff);animation:fxflash 1.6s ease-out both}
@keyframes fxflash{0%,30%{opacity:1}100%{opacity:0}}
/* empty person column */
.sbv .col[data-drop^="p:"] .emp{animation:fxbreath 4.5s ease-in-out infinite}
@keyframes fxbreath{50%{opacity:.35;letter-spacing:.04em}}
/* done */
.fxdone{position:fixed;box-sizing:border-box;z-index:10094;pointer-events:none;margin:0!important;animation:fxgone 2.4s ease-in forwards}
.fxdone::before{content:"✓";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 64px Arial,sans-serif;color:#fff;background:rgba(40,190,100,.82);border-radius:12px;text-shadow:0 2px 10px rgba(0,0,0,.4);z-index:2;animation:fxtick .5s cubic-bezier(.2,.9,.3,1.4) both}
@keyframes fxtick{from{transform:scale(.4);opacity:0}}
@keyframes fxgone{0%{transform:scale(1)}20%{transform:scale(1.06)}70%{transform:scale(1);opacity:1}100%{transform:translateY(-40px) scale(.85);opacity:0}}
.fxsp{position:fixed;inset:0;z-index:10095;pointer-events:none}
/* header extras */
.sbv .sbh .fxch{font:700 18px Arial,sans-serif;color:#c9ced6;border:1px solid #30353d;border-radius:999px;padding:6px 14px;background:rgba(255,255,255,.04);white-space:nowrap}
.sbv .sbh .fxch.soon{border-color:#ff8a2a;color:#ffb06a;animation:fxpulse2 1.6s ease-in-out infinite}
.sbv .sbh .fxch.now{border-color:#3ad06b;color:#7ee6a0;background:rgba(58,208,107,.1)}
@keyframes fxpulse2{50%{box-shadow:0 0 16px rgba(255,138,42,.6)}}
.sbv .sbh .fxdots{display:flex;gap:6px;align-items:center}.sbv .sbh .fxdots i{width:10px;height:10px;border-radius:50%;background:#3a3e45;transition:all .4s}.sbv .sbh .fxdots i.on{background:#ff8a2a;width:26px;border-radius:5px}
.sbv .sbh button.fxtv.on{background:#2f8ff0;border-color:#2f8ff0;color:#fff}
/* ticker */
.sbv .fxtk{flex:none;height:48px;border-top:1px solid #262a31;background:rgba(11,13,16,.92);overflow:hidden;display:flex;align-items:center}
.sbv .fxtk .lab{flex:none;height:100%;display:flex;align-items:center;padding:0 16px;background:#ff8a2a;color:#1b0f05;font:900 16px Arial,sans-serif;letter-spacing:.08em;z-index:1;box-shadow:8px 0 16px rgba(11,13,16,.9)}
.sbv .fxtk .vp{flex:1;overflow:hidden;height:100%;position:relative;-webkit-mask-image:linear-gradient(90deg,transparent,#000 40px,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,transparent,#000 40px,#000 calc(100% - 40px),transparent)}
.sbv .fxtk .rail{position:absolute;top:0;left:0;height:100%;display:flex;align-items:center;white-space:nowrap;will-change:transform;animation:fxtick2 var(--td,60s) linear infinite}
.sbv .fxtk .rail span{font:600 19px Arial,sans-serif;color:#dfe3e8;padding:0 8px}.sbv .fxtk .rail b{color:#ffb06a}.sbv .fxtk .rail .sep{color:#ff8a2a;padding:0 18px;font-size:14px}
@keyframes fxtick2{to{transform:translateX(-50%)}}
/* TV slides */
.sbv .fxsl{position:absolute;left:0;right:0;z-index:3;opacity:0;pointer-events:none;transition:opacity .9s ease,transform .9s ease;transform:scale(1.02);background:rgba(11,13,16,.97);overflow:hidden}
.sbv .fxsl.on{opacity:1;pointer-events:auto;transform:none}
.sbv.fxtvon .sbg{transition:opacity .9s ease,transform .9s ease}
.sbv.fxslid .sbg{opacity:0;transform:scale(.98)}
.fxsl .t1{position:absolute;left:24px;top:16px;z-index:2;font:900 34px Arial,sans-serif;letter-spacing:.02em;text-shadow:0 2px 12px #000}
.fxsl .t2{position:absolute;left:24px;top:58px;z-index:2;font:600 18px Arial,sans-serif;color:#9aa0a8;text-shadow:0 2px 12px #000}
.fxsl canvas{display:block;width:100%!important;height:100%!important}
.sbv .fxbgv{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;opacity:.42;filter:blur(2px) saturate(.8) brightness(.8);transform:scale(1.04);transition:opacity 1.4s ease,filter 1.4s ease,transform 1.4s ease}
.sbv.fxvidfocus .fxbgv{opacity:1;filter:none;transform:none}
.sbv.fxquiet .fxbgv{opacity:.07}
.sbv.fxhasv.fxquiet .col{background:rgba(19,22,26,.92)}
.sbv.fxhasv .fxbg{opacity:.35}
.sbv.fxhasv .col{transition:background .9s ease;background:rgba(19,22,26,.42);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
.sbv.fxhasv .col .ch{background:rgba(11,13,16,.55)}
.sbv .fxsl.vidonly{background:transparent}
.sbv.fxvidfocus .sbh{background:rgba(11,13,16,.55)}
.fxsl .lg.vid div{border-left-color:#2f8ff0}
.fxsl .lg{position:absolute;left:24px;bottom:20px;z-index:2;display:flex;flex-direction:column;gap:8px;max-width:46%}
.fxsl .lg div{font:700 19px Arial,sans-serif;background:rgba(11,13,16,.78);border:1px solid #30353d;border-left:6px solid #ff8a2a;border-radius:10px;padding:8px 12px}
.fxsl .lg div i{font-style:normal;color:#9aa0a8;font-weight:600;margin-left:8px}
.fxsl .lg div.k{border-left-color:#8e96a3;color:#c9ced6;font-size:15px}
.fxsl .ld{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 20px Arial,sans-serif;color:#9aa0a8}
.fxpr{height:100%;box-sizing:border-box;padding:18px 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:18px;overflow:hidden;align-content:start}
.fxpr .pj{background:#13161a;border:1px solid #262a31;border-radius:16px;padding:16px 18px;border-top:6px solid var(--jc,#666)}
.fxpr .pj h2{margin:0;font:900 28px Arial,sans-serif}.fxpr .pj .sub{color:#9aa0a8;font:600 16px Arial,sans-serif;margin-top:2px}
.fxpr .big{display:flex;align-items:baseline;gap:12px;margin-top:12px}.fxpr .big b{font:900 64px Arial,sans-serif;font-variant-numeric:tabular-nums;line-height:1}.fxpr .big span{font:700 20px Arial,sans-serif;color:#c9ced6}
.fxpr .bar{height:16px;border-radius:99px;background:#2a2f37;overflow:hidden;margin-top:10px}.fxpr .bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--jc,#ff8a2a),#ffc24a);transition:width 2s cubic-bezier(.2,.8,.2,1)}
.fxpr .gr{display:grid;grid-template-columns:minmax(120px,190px) 1fr auto;gap:6px 12px;align-items:center;margin-top:14px;font:700 17px Arial,sans-serif}
.fxpr .gr .bar{height:10px;margin:0}.fxpr .gr em{font-style:normal;color:#9aa0a8;font-variant-numeric:tabular-nums}
.fxpr .td{grid-column:1/-1;background:#13161a;border:1px solid #262a31;border-radius:16px;padding:14px 18px}
.fxpr .td h2{margin:0 0 8px;font:900 24px Arial,sans-serif}.fxpr .td .pp{display:flex;flex-wrap:wrap;gap:10px}
.fxpr .td .pp span{font:700 18px Arial,sans-serif;border:1px solid #30353d;border-radius:999px;padding:6px 14px;background:rgba(58,208,107,.08)}.fxpr .td .pp span b{color:#3ad06b;margin-left:6px}
.fxpr .td .ls{margin-top:10px;color:#c9ced6;font:600 16px Arial,sans-serif;line-height:1.6;columns:2;column-gap:30px}
@media (prefers-reduced-motion: reduce){ .sbv.fx .fxbg,.sbv.fx .fxbg::after,.sbv .sbc[data-st="prog"]::after,.sbv .sbc .sm .prog::after,.sbv .sbc .sbpg i::after,.sbv .col[data-drop^="p:"] .emp{animation:none} }
`;
document.head.appendChild(css);

const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RM=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const jnum=n=>(String(n||"").match(/^\s*(\d{3,5}[A-Z]{0,3})/)||[])[1]||"";
const jrest=n=>String(n||"").replace(/^\s*\d{3,5}[A-Z]{0,3}\s*[-–:]?\s*/,"").trim();
const dayKey=d=>{ d=d||new Date(); return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10); };
const isToday=iso=>!!iso&&dayKey(new Date(iso))===dayKey();
const FAB=()=>(typeof FAB_STAGES!=="undefined"?FAB_STAGES:["bending","fab","paint","assembly"]);
const live=j=>j&&!j.archived&&!j.sample&&j.id!=="inventory"&&j.stage!=="done"&&!j.ongoing;
const wl=a=>String(a.who||"").split(",").map(x=>x.trim()).filter(Boolean);
const dur=ms=>{ const m=Math.max(0,Math.floor(ms/6e4)); return m<1?"just now":m<60?`${m} min`:`${Math.floor(m/60)}h ${String(m%60).padStart(2,"0")}m`; };
const left=ms=>ms<6e4?"under a minute":dur(ms);
const hm=min=>{ const h=Math.floor(min/60), m=min%60; return `${h>12?h-12:h}:${String(m).padStart(2,"0")}`; };

/* the shop day (same as punch.js) */
const DAY={start:8*60,end:17*60,breaks:[{a:600,b:615,n:"Coffee",i:"☕"},{a:720,b:750,n:"Lunch",i:"🍔"},{a:900,b:915,n:"Coffee",i:"☕"}]};
function shiftChip(){
  const d=new Date(), wd=d.getDay(); if(wd===0||wd===6) return null;
  const now=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;
  if(now<DAY.start-60||now>=DAY.end+30) return null;
  if(now<DAY.start) return {t:`🔧 Start at 8:00 · ${left((DAY.start-now)*6e4)}`,c:""};
  if(now>=DAY.end) return {t:"🏁 That's the day - good work",c:"now"};
  const br=DAY.breaks.find(b=>now>=b.a&&now<b.b); if(br) return {t:`${br.i} ${br.n} break · back at ${hm(br.b)}`,c:"now"};
  const nx=DAY.breaks.find(b=>b.a>now), mins=nx?nx.a-now:DAY.end-now;
  const label=nx?`${nx.i} ${nx.n} in ${left(mins*6e4)}`:`🏁 Home time in ${left(mins*6e4)}`;
  return {t:label,c:mins<=5?"soon":""};
}

/* weather - Grande Prairie */
const WX={lat:55.1707,lon:-118.7947};
const wxIcon=c=>c===0?"☀️":c<=2?"🌤":c===3?"☁️":c<=48?"🌫":c<=57?"🌦":c<=67?"🌧":c<=77?"🌨":c<=82?"🌧":c<=86?"🌨":"⛈";
const wxWord=c=>c===0?"clear":c<=2?"partly cloudy":c===3?"cloudy":c<=48?"fog":c<=57?"drizzle":c<=67?"rain":c<=77?"snow":c<=82?"showers":c<=86?"snow showers":"storms";
const compass=d=>["N","NE","E","SE","S","SW","W","NW"][Math.round(((d%360)+360)%360/45)%8];
async function getWx(){
  try{ const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${WX.lat}&longitude=${WX.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=America%2FEdmonton`);
    if(!r.ok) return null; const j=await r.json(), c=j.current||{}, dl=j.daily||{};
    return {t:Math.round(c.temperature_2m),f:Math.round(c.apparent_temperature),code:c.weather_code|0,w:Math.round(c.wind_speed_10m||0),wd:compass(c.wind_direction_10m||0),hi:dl.temperature_2m_max?Math.round(dl.temperature_2m_max[0]):null,lo:dl.temperature_2m_min?Math.round(dl.temperature_2m_min[0]):null}; }
  catch(e){ return null; } }

const TIPS=["Safety glasses under the hood - every time you strike an arc","Clear the floor around the grinder - sparks travel 10 m","Check the guard is on before you pick up a grinder","Cylinders chained up and capped when not in use","Lift with your legs - use the crane for anything over 50 lb","Hot steel looks just like cold steel - mark it HOT","Gloves off near the drill press and lathe","Keep the fire extinguisher path clear","Hearing protection on when the air arc or grinders are going","Ground clamp close to the weld - not through the bearings","Ventilate when welding galvanized or painted steel","Slings and chains checked before every lift","Wipe up oil and coolant right away - slips are the #1 injury","Pinch points: hands clear when the brake is cycling","Tag out anything broken so the next person knows","Stretch before the heavy lifts - it's cold out there","Report near misses - they're free lessons","Keep your welding leads off the walkway"];
const tipOfDay=k=>{ const d=new Date(); const n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5); return TIPS[(n+k)%TIPS.length]; };

/* ---------- state ---------- */
let S=null;
const SCREENS=[{k:"board",s:90},{k:"model",s:40}];   // Dec 10: Progress (status bars) screen dropped from the rotation - Kyle only wants the board + 3D model
const tvOn=()=>!!S&&(S.kiosk||(()=>{ try{ return localStorage.getItem("gvcBoardTV")==="1"; }catch(e){ return false; } })());

function start(ov,api){
  stop();
  S={ov,api,prev:new Map(),first:true,ctx:null,kiosk:false,wx:null,screen:0,since:Date.now(),pauseUntil:0,iv:[],model:null,tick:{text:"",pending:null},sp:null};
  ov.classList.add("fx");
  const bg=document.createElement("div"); bg.className="fxbg"; ov.prepend(bg);
  const tk=document.createElement("div"); tk.className="fxtk"; tk.innerHTML=`<div class="lab">GVC</div><div class="vp"><div class="rail"></div></div>`; ov.appendChild(tk);
  const rail=tk.querySelector(".rail");
  rail.addEventListener("animationiteration",()=>{ if(S&&S.tick.pending!=null){ setRail(S.tick.pending); S.tick.pending=null; } });
  const sl=document.createElement("div"); sl.className="fxsl"; ov.appendChild(sl); S.sl=sl;
  // a tap anywhere: back to the board, and hold the rotation
  ov.addEventListener("pointerdown",onTap,true);
  S.iv.push(setInterval(everySecond,1000));
  S.iv.push(setInterval(()=>updTimes(),30000));
  S.iv.push(setInterval(shift,240000));
  S.iv.push(setInterval(async()=>{ S.wx=await getWx()||S.wx; updHead(); updTicker(); },20*60000));
  getWx().then(w=>{ if(!S) return; S.wx=w; updHead(); updTicker(); });
}
function stop(){ if(!S) return; S.iv.forEach(clearInterval); try{ S.ov.removeEventListener("pointerdown",onTap,true); }catch(e){} disposeModel(); disposeVideo(); if(S.sp) S.sp.cv.remove(); document.querySelectorAll(".fxdone").forEach(x=>x.remove()); S=null; }
function onTap(e){ if(!S) return; S.pauseUntil=Date.now()+3*60000; quiet(true);
  if(SCREENS[S.screen].k!=="board"){ e.preventDefault(); e.stopPropagation(); go(0); } }
/* someone is using the board: the truck fades almost out and the columns go solid until the 3-minute hold is over */
function quiet(on){ if(!S) return; S.ov.classList.toggle("fxquiet",on); }
function shift(){ if(!S) return; const r=()=>Math.round(Math.random()*4-2); S.ov.style.setProperty("--fxx",r()+"px"); S.ov.style.setProperty("--fxy",r()+"px"); }

/* ---------- before / after each redraw ---------- */
function snap(main){ const m=new Map();
  main.querySelectorAll(".sbc:not(.ghost)").forEach(el=>{ const c=el.closest("[data-drop]"); m.set(el.dataset.t,{rect:el.getBoundingClientRect(),st:el.dataset.st,col:c&&c.dataset.drop,html:el.outerHTML,pg:el.style.getPropertyValue("--pg")}); });
  return m; }
function before(main){ if(!S) return; S.prev=snap(main); }
function after(main,ctx){
  if(!S) return;
  S.ctx=ctx; S.kiosk=!!ctx.kiosk; S.main=main;
  S.ov.classList.toggle("fxtvon",tvOn());
  updHead(); updTimes();
  if(tvOn()) ensureBgVideo(); else if(S.vid) disposeVideo();
  const prev=S.prev, first=S.first; S.first=false;
  const taskOf=(jid,tid)=>{ const j=(ctx.jobs||[]).find(x=>x.id===jid); return j&&(j.assemblies||[]).find(x=>x.id===tid); };
  const seen=new Set();
  main.querySelectorAll(".sbc").forEach(el=>{
    const tid=el.dataset.t; seen.add(tid); const p=prev.get(tid), c=el.closest("[data-drop]"), col=c&&c.dataset.drop;
    const pg=el.style.getPropertyValue("--pg");
    if(first||RM()) return;
    const r0=el.getBoundingClientRect();
    if(!p){ el.classList.add("fxin","fxflash"); setTimeout(()=>el.classList.remove("fxin","fxflash"),1700); return; }
    if(p.col!==col){ const r=r0, dx=p.rect.left-r.left, dy=p.rect.top-r.top;
      if(Math.abs(dx)+Math.abs(dy)>4){ el.style.transition="none"; el.style.transform=`translate(${dx}px,${dy}px)`; el.style.zIndex=5; el.getBoundingClientRect();
        el.style.transition="transform .75s cubic-bezier(.3,.9,.3,1)"; el.style.transform=""; setTimeout(()=>{ el.style.transition=""; el.style.zIndex=""; },800);
        el.classList.add("fxflash"); setTimeout(()=>el.classList.remove("fxflash"),1700); } }
    if(p.pg!==pg){ const i=el.querySelector(".sbpg i"); if(i){ i.style.transition="none"; i.style.width=p.pg||"0%"; i.getBoundingClientRect(); i.style.transition=""; i.style.width=""; el.classList.add("fxbump"); setTimeout(()=>el.classList.remove("fxbump"),1000); } }
    const now=el.dataset.st; if(p.st!==now&&(now==="qc"||now==="done")&&p.st!=="qc"&&p.st!=="done") celebrate(r0,null);
    else if(p.st==="qc"&&now==="done") celebrate(r0,null);
  });
  if(!first&&!RM()) prev.forEach((p,tid)=>{ if(seen.has(tid)) return; const jid=(p.html.match(/data-j="([^"]*)"/)||[])[1]; const a=taskOf(jid,tid);
    if(a&&(a.status==="qc"||a.status==="done")&&p.st!=="done"&&(p.st!=="qc"||a.status==="done")) celebrate(p.rect,p.html); });
  updTicker();
  if(SCREENS[S.screen].k!=="board") placeSlide();
}

/* ---------- task done: sparks + ✓ ---------- */
function celebrate(rect,html){
  if(html){ const g=document.createElement("div"); g.innerHTML=html; const el=g.firstElementChild; el.classList.add("fxdone"); el.removeAttribute("tabindex");
    Object.assign(el.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px"}); document.body.appendChild(el); setTimeout(()=>el.remove(),2500); }
  sparks(rect);
}
function sparks(rect){
  if(!S) return;
  if(!S.sp){ const cv=document.createElement("canvas"); cv.className="fxsp"; document.body.appendChild(cv); S.sp={cv,ctx:cv.getContext("2d"),P:[],raf:0}; }
  const sp=S.sp, dpr=Math.min(2,devicePixelRatio||1); sp.cv.width=innerWidth*dpr; sp.cv.height=innerHeight*dpr; sp.ctx.setTransform(dpr,0,0,dpr,0,0);
  const cx=rect.left+rect.width/2, cy=rect.top+rect.height/2, floor=Math.min(innerHeight-50,rect.bottom+140);
  for(let k=0;k<110;k++){ const a=-Math.PI/2+(Math.random()-.5)*Math.PI*1.5, v=4+Math.random()*11;
    sp.P.push({x:cx+(Math.random()-.5)*rect.width*.6,y:cy+(Math.random()-.5)*rect.height*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,dec:.008+Math.random()*.014,floor,hue:25+Math.random()*30,w:1+Math.random()*1.8}); }
  // a ring of light
  sp.P.push({ring:true,x:cx,y:cy,r:10,life:1,dec:.03});
  if(!sp.raf) sp.raf=requestAnimationFrame(stepSp);
}
function stepSp(){
  const sp=S&&S.sp; if(!sp) return; const c=sp.ctx; c.clearRect(0,0,innerWidth,innerHeight); c.globalCompositeOperation="lighter";
  sp.P=sp.P.filter(p=>p.life>0);
  sp.P.forEach(p=>{
    if(p.ring){ p.r+=14; p.life-=p.dec; c.strokeStyle=`rgba(120,255,170,${p.life*.7})`; c.lineWidth=4*p.life; c.beginPath(); c.arc(p.x,p.y,p.r,0,7); c.stroke(); return; }
    const ox=p.x, oy=p.y; p.vy+=.32; p.vx*=.985; p.x+=p.vx; p.y+=p.vy; p.life-=p.dec;
    if(p.y>p.floor&&p.vy>0){ p.y=p.floor; p.vy*=-.35; p.vx*=.6; if(Math.random()<.3&&sp.P.length<400){ sp.P.push({x:p.x,y:p.y,vx:(Math.random()-.5)*5,vy:-Math.random()*4,life:p.life*.6,dec:.03,floor:p.floor,hue:p.hue,w:p.w*.6}); } }
    const l=Math.max(0,p.life); c.strokeStyle=`hsla(${p.hue},100%,${60+l*35}%,${l})`; c.lineWidth=p.w; c.lineCap="round";
    c.beginPath(); c.moveTo(ox-p.vx*1.5,oy-p.vy*1.5); c.lineTo(p.x,p.y); c.stroke(); });
  c.globalCompositeOperation="source-over";
  if(sp.P.length) sp.raf=requestAnimationFrame(stepSp); else { sp.raf=0; c.clearRect(0,0,innerWidth,innerHeight); }
}

/* ---------- header: break countdown, weather, TV button, screen dots ---------- */
function updHead(){
  if(!S||!S.main) return; const h=S.main.querySelector(".sbh"); if(!h) return;
  let box=h.querySelector(".fxhd"); if(!box){ box=document.createElement("span"); box.className="fxhd"; box.style.cssText="display:flex;gap:10px;align-items:center;flex-wrap:wrap";
    const sp=h.querySelector(".sp"); if(sp) sp.before(box); else h.appendChild(box); }
  const ch=shiftChip(), w=S.wx;
  const tv=tvOn();
  box.innerHTML=`${ch?`<span class="fxch ${ch.c}">${E(ch.t)}</span>`:""}${w?`<span class="fxch" title="Grande Prairie">${wxIcon(w.code)} ${w.t}°C${Math.abs(w.f-w.t)>=3?` · feels ${w.f}°`:""}</span>`:""}${tv?`<span class="fxdots" aria-hidden="true">${SCREENS.map((s,i)=>`<i class="${i===S.screen?"on":""}"></i>`).join("")}</span>`:""}`;
  if(S.ctx&&S.ctx.admin&&!S.kiosk&&!h.querySelector(".fxtv")){ const b=document.createElement("button"); b.type="button"; b.className="fxtv"+(tv?" on":""); b.title="TV mode - rotate the board, the 3D model and progress";
    b.textContent="📺 TV"; b.onclick=()=>{ try{ localStorage.setItem("gvcBoardTV",tvOn()?"0":"1"); }catch(e){} b.classList.toggle("on",tvOn()); S.ov.classList.toggle("fxtvon",tvOn()); if(!tvOn()) go(0); else { S.pauseUntil=0; S.since=Date.now()-SCREENS[0].s*1000+3000; } updHead(); };
    const cl=h.querySelector("[data-close]"); if(cl) cl.before(b); else h.appendChild(b); }
}
function updTimes(){ if(!S||!S.main) return; const now=Date.now();
  S.main.querySelectorAll(".sbc[data-since]").forEach(el=>{ const t=new Date(el.dataset.since), o=el.querySelector(".sbtm"); if(!o||isNaN(t)) return;
    o.textContent=isToday(el.dataset.since)?`⏱ ${dur(now-t)}`:`⏱ since ${t.toLocaleDateString("en-CA",{weekday:"short"})}`; }); }
let lastChip="";
function everySecond(){
  if(!S) return;
  const ch=shiftChip(), k=ch?ch.t+ch.c:""; if(k!==lastChip){ lastChip=k; updHead(); }
  // TV rotation
  if(!tvOn()){ if(S.screen) go(0); if(S.vid) disposeVideo(); return; }
  if(Date.now()<S.pauseUntil) return;
  if(document.querySelector(".bcf")) return;   // a task card / pop-up is open
  if(S.ov.classList.contains("fxquiet")) quiet(false);
  if(Date.now()-S.since>=SCREENS[S.screen].s*1000) go((S.screen+1)%SCREENS.length);
}

/* ---------- ticker ---------- */
const doneToday=ctx=>{ const d=[]; (ctx.jobs||[]).forEach(j=>(j.assemblies||[]).forEach(a=>{ if((a.status==="qc"||a.status==="done")&&isToday(a.finishedAt||a.checkedAt)) d.push({j,a,t:a.finishedAt||a.checkedAt}); }));
  return d.sort((x,y)=>String(x.t).localeCompare(String(y.t))); };
function tickerItems(){
  const ctx=S.ctx||{}, J=(ctx.jobs||[]).filter(live), out=[];
  const w=S.wx; if(w) out.push(`${wxIcon(w.code)} <b>Grande Prairie</b> ${w.t}°C, ${wxWord(w.code)}${Math.abs(w.f-w.t)>=3?` - feels like ${w.f}°`:""} · wind ${w.w} km/h ${w.wd}${w.hi!=null?` · high ${w.hi}° low ${w.lo}°`:""}`);
  const ch=shiftChip(); if(ch) out.push(E(ch.t));
  // done today
  const done=doneToday(ctx);
  if(done.length){ const by={}; done.forEach(x=>{ const p=x.a.finishedBy||wl(x.a)[0]; if(p) by[p]=(by[p]||0)+1; });
    const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
    out.push(`🔥 <b>${done.length} task${done.length>1?"s":""} done today</b>${top&&top[1]>1?` - ${E(top[0])} leads with ${top[1]}`:""}`);
    done.slice(-3).forEach(x=>out.push(`✅ ${E(x.a.finishedBy||wl(x.a)[0]||"Someone")} finished <b>${E(x.a.name)}</b>`)); }
  // job progress
  J.filter(j=>FAB().includes(j.stage)).forEach(j=>{ const A=j.assemblies||[]; if(!A.length) return; const d=A.filter(a=>a.status==="done").length;
    out.push(`📊 <b>${E(jnum(j.name)||j.name)}</b> ${d} of ${A.length} tasks done (${Math.round(d/A.length*100)}%)`); });
  // parts
  const now=Date.now();
  J.forEach(j=>(j.suppliers||[]).forEach(s=>{ const jn=E(jnum(j.name)||j.name), nm=E(s.name||"Supplier");
    if(s.status==="received"&&s.receivedAt&&now-new Date(s.receivedAt)<4*864e5) out.push(`📦 Arrived: <b>${nm}</b> for ${jn}`);
    else if(s.status==="ready") out.push(`🚚 Ready for pickup: <b>${nm}</b> for ${jn}${s.lead?` - ${E(s.lead)}`:""}`);
    else if(s.status==="sent"&&s.po) out.push(`⏳ On order: <b>${nm}</b> for ${jn}${s.lead?` - ${E(s.lead)}`:""}`); }));
  // coming up
  const next=J.filter(j=>!FAB().includes(j.stage)&&j.stage!=="design"&&jnum(j.name)).sort((a,b)=>(a.order||0)-(b.order||0)).slice(0,4);
  if(next.length) out.push(`🔜 Coming up: ${next.map(j=>`<b>${E(jnum(j.name))}</b> ${E(jrest(j.name))}`).join(" · ")}`);
  out.push(`⚠️ <b>Safety:</b> ${E(tipOfDay(0))}`);
  return out;
}
function setRail(html){ const rail=S.ov.querySelector(".fxtk .rail"); if(!rail) return; S.tick.text=html;
  rail.innerHTML=html+html; requestAnimationFrame(()=>{ const w=rail.scrollWidth/2; rail.style.setProperty("--td",Math.max(25,w/85)+"s"); }); }
function updTicker(){ if(!S) return; const items=tickerItems(); const html=items.map(t=>`<span>${t}</span><span class="sep">◆</span>`).join("");
  if(html===S.tick.text) return; if(!S.tick.text) setRail(html); else S.tick.pending=html; }

/* ---------- TV screens ---------- */
function placeSlide(){ if(!S||!S.main) return; const h=S.main.querySelector(".sbh"), tk=S.ov.querySelector(".fxtk");
  S.sl.style.top=(h?h.offsetHeight:60)+"px"; S.sl.style.bottom=(tk?tk.offsetHeight:48)+"px"; }
async function go(i){
  if(!S) return; const was=SCREENS[S.screen].k; S.screen=i; S.since=Date.now(); const k=SCREENS[i].k;
  updHead();
  if(k!=="model"){ if(S.ov.classList.contains("fxvidfocus")) vidRate(false); S.ov.classList.remove("fxvidfocus"); S.sl.classList.remove("vidonly"); }
  if(k==="board"){ S.sl.classList.remove("on"); S.ov.classList.remove("fxslid"); pauseModel(); return; }
  placeSlide();
  const ok=k==="model"?await showModel():showProg();
  if(!S||S.screen!==i) return;
  if(!ok){ go((i+1)%SCREENS.length); return; }
  S.sl.classList.add("on"); S.ov.classList.add("fxslid");
  if(k!=="model") pauseModel();
  if(was==="model"&&k!=="model") pauseModel();
}

/* progress */
function showProg(){
  const ctx=S.ctx||{}; const J=(ctx.jobs||[]).filter(live).filter(j=>FAB().includes(j.stage)&&(j.assemblies||[]).length);
  if(!J.length) return false;
  const C=window.JOB_COLORS||["#2f8ff0","#ff8a2a","#3ad06b","#e04fa0","#9b4dff","#22c3e6","#e5483b","#c9a46a"];
  const done=doneToday(ctx);
  const by={}; done.forEach(x=>{ const p=x.a.finishedBy||wl(x.a)[0]||"?"; by[p]=(by[p]||0)+1; });
  const pct=(d,n)=>n?Math.round(d/n*100):0;
  S.sl.innerHTML=`<div class="fxpr">${J.map((j,k)=>{ const A=j.assemblies, d=A.filter(a=>a.status==="done").length, q=A.filter(a=>a.status==="qc").length, on=A.filter(a=>a.status==="prog").length;
      const G=[...(j.groups||[]),{id:"",name:"General"}].map(g=>{ const L=A.filter(a=>(a.group||"")===g.id); return {g,n:L.length,d:L.filter(a=>a.status==="done").length}; }).filter(x=>x.n);
      return `<div class="pj" style="--jc:${C[k%C.length]}${J.length===1?";grid-column:1/-1":""}"><h2>${E(jnum(j.name)||j.name)}</h2><div class="sub">${E(jrest(j.name))}</div>
        <div class="big"><b data-cnt="${pct(d,A.length)}">0</b><b style="font-size:40px">%</b><span>${d} of ${A.length} tasks done${q?` · ${q} to check`:""}${on?` · ${on} on the go`:""}</span></div>
        <div class="bar"><i data-w="${pct(d,A.length)}"></i></div>
        <div class="gr">${G.map(x=>`<span>${E(x.g.name)}</span><div class="bar"><i data-w="${pct(x.d,x.n)}"></i></div><em>${x.d}/${x.n}</em>`).join("")}</div></div>`; }).join("")}
    <div class="td"><h2>🔥 Done today: ${done.length}</h2>${done.length?`<div class="pp">${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([p,n])=>`<span>${E(p)}<b>${n}</b></span>`).join("")}</div>
      <div class="ls">${done.slice(-10).reverse().map(x=>`✓ ${E(x.a.name)} <span style="color:#9aa0a8">- ${E(x.a.finishedBy||wl(x.a)[0]||"")}</span>`).join("<br>")}</div>`:`<div class="ls">Nothing finished yet today - first one gets the sparks.</div>`}</div></div>`;
  // fill the bars and count up once it's showing
  setTimeout(()=>{ if(!S) return; S.sl.querySelectorAll("[data-w]").forEach(i=>i.style.width=i.dataset.w+"%");
    S.sl.querySelectorAll("[data-cnt]").forEach(b=>{ const to=+b.dataset.cnt, t0=performance.now();
      const st=t=>{ const k=Math.min(1,(t-t0)/1800); b.textContent=Math.round(to*(1-Math.pow(1-k,3))); if(k<1&&S) requestAnimationFrame(st); }; requestAnimationFrame(st); }); },350);
  return true;
}

/* 3D model of the job on the floor */
const CDN={ three:"https://cdn.jsdelivr.net/npm/three@0.170.0/+esm",
  gltf:"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js/+esm",
  draco:"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/DRACOLoader.js/+esm",
  dracoDec:"https://www.gstatic.com/draco/versioned/decoders/1.5.7/" };
let libsP=null;
function loadLibs(){ if(!libsP) libsP=(async()=>{ const [THREE,gl,dr]=await Promise.all([import(CDN.three),import(CDN.gltf),import(CDN.draco)]);
    const loader=new gl.GLTFLoader(); const dl=new dr.DRACOLoader(); dl.setDecoderPath(CDN.dracoDec); loader.setDRACOLoader(dl); return {THREE,loader}; })().catch(e=>{ libsP=null; throw e; });
  return libsP; }
const norm=s=>String(s||"").toLowerCase().replace(/:\d+/g,"").replace(/[^a-z0-9]+/g," ").trim();
const matches=(root,grp)=>{ const r=norm(root), g=norm(grp); if(!r||!g) return false; if(r.includes(g)||g.includes(r)) return true;
  const gw=g.split(" ").filter(w=>w.length>2); return gw.length>0&&gw.every(w=>r.split(" ").includes(w)); };
const noModel=new Map();   // job no -> time we found it has no model (check again in an hour)
let modelTurn=0;
async function showModel(){
  const ctx=S.ctx||{}; if(typeof sb==="undefined") return false;
  let c; try{ c=document.createElement("canvas"); if(!(c.getContext("webgl2")||c.getContext("webgl"))) return false; }catch(e){ return false; }
  const J=(ctx.jobs||[]).filter(live).filter(j=>FAB().includes(j.stage)&&jnum(j.name)&&!(noModel.get(jnum(j.name))>Date.now()-36e5))
    .sort((a,b)=>(b.assemblies||[]).filter(x=>x.status!=="done").length-(a.assemblies||[]).filter(x=>x.status!=="done").length);
  if(!J.length) return false;
  let j=J[modelTurn++%J.length];
  // a job's video plays all the way through before the next job's: the 3D turn shows whichever one is playing
  if(S.vid){ const cur=J.find(x=>jnum(x.name)===S.vid.no); if(cur) j=cur; }
  const no=jnum(j.name);
  const open=(j.assemblies||[]).filter(a=>a.status!=="done"&&a.status!=="qc");
  const active=new Map();   // group name -> people on it
  open.forEach(a=>{ const g=a.group&&(j.groups||[]).find(x=>x.id===a.group); if(!g) return; const s=active.get(g.name)||new Set(); wl(a).forEach(p=>s.add(p)); active.set(g.name,s); });
  // rendered orbit video (jobs/<job>/model/_orbit.mp4) beats the live 3D when the job has one
  const V=await showVideo(j,no,active);
  if(V!==null) return V;
  S.sl.classList.remove("vidonly"); S.ov.classList.remove("fxvidfocus");
  const M=S.model;
  if(!M||M.no!==no){
    disposeModel();
    S.sl.innerHTML=`<div class="t1">${E(no)} · ${E(jrest(j.name))}</div><div class="t2">Loading the 3D model…</div><div class="ld">Loading the 3D model…</div>`;
    let url; try{ const r=await sb.storage.from("gvc-parts").createSignedUrl(`jobs/${no}/model/_assembly.glb`,60*60*12); if(r.error||!r.data) throw r.error||new Error("no model"); url=r.data.signedUrl; }
    catch(e){ noModel.set(no,Date.now()); return false; }
    let L, gltf; try{ L=await loadLibs(); gltf=await new Promise((ok,no2)=>L.loader.load(url,ok,undefined,no2)); }catch(e){ noModel.set(no,Date.now()); return false; }
    if(!S) return false;
    const {THREE}=L;
    let renderer; try{ renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"}); }catch(e){ return false; }
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1)); renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene=new THREE.Scene(); const cam=new THREE.PerspectiveCamera(32,1,1,1e7);
    scene.add(new THREE.HemisphereLight(0xf2f5ff,0x2a2f36,1.2)); const key=new THREE.DirectionalLight(0xffffff,2); key.position.set(.6,1,.45); cam.add(key); scene.add(cam);
    const rim=new THREE.DirectionalLight(0x9fc4ff,.8); rim.position.set(-.8,.2,-.6); cam.add(rim);
    const root=gltf.scene; scene.add(root); root.updateMatrixWorld(true);
    const steel=new THREE.MeshStandardMaterial({color:0x9aa3ad,metalness:.25,roughness:.55,flatShading:true,side:THREE.DoubleSide});
    const hot=new THREE.MeshStandardMaterial({color:0xff8a2a,emissive:0xff5a00,emissiveIntensity:.35,metalness:.2,roughness:.5,flatShading:true,side:THREE.DoubleSide});
    const meshes=[]; root.traverse(o=>{ if(o.isMesh){ const u=Object.assign({},o.parent&&o.parent.userData,o.userData); const top=String(u.path||o.name||"").split("+")[0]; o.userData.top=top.replace(/:\d+$/,""); meshes.push(o); } });
    const box=new THREE.Box3().setFromObject(root), ctr=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
    const rad=size.length()/2;
    S.model={no,THREE,renderer,scene,cam,meshes,steel,hot,ctr,rad,raf:0,t0:performance.now(),ang:Math.random()*6};
  }
  const m=S.model;
  // orange = assemblies with open tasks today
  const names=[...active.keys()]; const lit=new Set();
  m.meshes.forEach(o=>{ const on=names.some(n=>matches(o.userData.top,n)); o.material=on?m.hot:m.steel; if(on) lit.add(names.find(n=>matches(o.userData.top,n))); });
  const tops=[...new Set(m.meshes.map(o=>o.userData.top))];
  S.sl.innerHTML=`<div class="t1">${E(no)} · ${E(jrest(j.name))}</div><div class="t2">${lit.size?"Orange = being worked on now":`${tops.length} assemblies`}</div>
    <div class="lg">${[...active.entries()].filter(([n])=>lit.has(n)).map(([n,p])=>`<div>${E(n)}${p.size?`<i>${E([...p].join(", "))}</i>`:""}</div>`).join("")}${[...active.keys()].filter(n=>!lit.has(n)).length?`<div class="k">Also open: ${E([...active.keys()].filter(n=>!lit.has(n)).join(", "))}</div>`:""}</div>`;
  S.sl.appendChild(m.renderer.domElement);
  const fit=()=>{ const w=S.sl.clientWidth||innerWidth, h=S.sl.clientHeight||innerHeight/2; m.renderer.setSize(w,h,false); m.cam.aspect=w/h; m.cam.updateProjectionMatrix(); };
  fit(); m.fit=fit; window.addEventListener("resize",fit);
  const dist=m.rad/Math.sin(m.cam.fov*Math.PI/360)*(m.cam.aspect<1?1.1:0.62);
  cancelAnimationFrame(m.raf);
  let last=performance.now();
  const frame=t=>{ if(!S||S.model!==m) return; const dt=Math.min(.1,(t-last)/1000); last=t; m.ang+=dt*(Math.PI*2/40);
    const el=.38+Math.sin(t/7000)*.08;
    m.cam.position.set(m.ctr.x+Math.cos(m.ang)*Math.cos(el)*dist,m.ctr.y+Math.sin(el)*dist,m.ctr.z+Math.sin(m.ang)*Math.cos(el)*dist);
    m.cam.up.set(0,1,0); m.cam.lookAt(m.ctr); m.cam.near=dist/100; m.cam.far=dist*10; m.cam.updateProjectionMatrix();
    m.hot.emissiveIntensity=.25+.25*(.5+.5*Math.sin(t/450));
    m.renderer.render(m.scene,m.cam); m.raf=requestAnimationFrame(frame); };
  m.raf=requestAnimationFrame(frame);
  return true;
}
/* rendered orbit video (jobs/<job>/model/_orbit.mp4) of a job on the floor: plays faint and blurred behind the board,
   comes into full focus on the 3D screen (the board fades out), and fades back behind the tasks on a tap */
const noVid=new Map();   // job no -> time we found it has no orbit video
async function loadVideo(no){
  if(noVid.get(no)>Date.now()-36e5) return null;
  let url; try{ const r=await sb.storage.from("gvc-parts").createSignedUrl(`jobs/${no}/model/_orbit.mp4`,60*60*24); if(r.error||!r.data) throw 0; url=r.data.signedUrl; }catch(e){ noVid.set(no,Date.now()); return null; }
  const el=document.createElement("video"); el.className="fxbgv"; el.muted=true; el.loop=true; el.playsInline=true; el.autoplay=true; el.preload="auto";
  el.setAttribute("muted",""); el.setAttribute("playsinline",""); el.setAttribute("aria-hidden","true"); el.style.opacity="0"; el.src=url;
  const ok=await new Promise(res=>{ const t=setTimeout(()=>res(el.readyState>=2),20000); el.addEventListener("loadeddata",()=>{ clearTimeout(t); res(true); },{once:true}); el.addEventListener("error",()=>{ clearTimeout(t); res(false); },{once:true}); });
  if(!ok){ try{ el.removeAttribute("src"); el.load(); }catch(e){} noVid.set(no,Date.now()); return null; }
  return el;
}
/* put a job's video behind the board, cross-fading out the one that was there (two jobs on the floor take turns) */
function useVideo(no,el){
  if(!S) return; const old=S.vid;
  const bg=S.ov.querySelector(".fxbg"); if(bg) bg.after(el); else S.ov.prepend(el);
  S.vid={no,el}; S.ov.classList.add("fxhasv");
  el.loop=false; el.addEventListener("ended",()=>nextVideo(no),{once:true});
  try{ el.playbackRate=vidSpeed(el.duration,S.ov.classList.contains("fxvidfocus")); }catch(e){}
  try{ const pr=el.play(); if(pr&&pr.catch) pr.catch(()=>{}); }catch(e){}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ el.style.opacity=""; }));
  if(old&&old.el!==el){ old.el.style.opacity="0"; setTimeout(()=>{ try{ old.el.pause(); old.el.removeAttribute("src"); old.el.load(); old.el.remove(); }catch(e){} },1600); }
}
/* when a job's video ends, the next job on the floor with a video takes over; with only one, it starts again */
const floorJobs=()=>((S&&S.ctx||{}).jobs||[]).filter(live).filter(j=>FAB().includes(j.stage)&&jnum(j.name))
  .sort((a,b)=>(b.assemblies||[]).filter(x=>x.status!=="done").length-(a.assemblies||[]).filter(x=>x.status!=="done").length);
async function nextVideo(no){
  if(!S||!S.vid||S.vid.no!==no) return;
  const J=floorJobs(), i=J.findIndex(x=>jnum(x.name)===no);
  for(let k=1;k<=J.length;k++){ const j=J[((i<0?0:i)+k)%J.length], n=jnum(j.name); if(n===no) break;
    const el=await loadVideo(n); if(!S||!S.vid||S.vid.no!==no) return;
    if(el){ useVideo(n,el); const t1=S.ov.classList.contains("fxvidfocus")&&S.sl.querySelector(".t1"); if(t1) t1.textContent=`${n} · ${jrest(j.name)}`; return; } }
  const v=S.vid; try{ v.el.currentTime=0; v.el.addEventListener("ended",()=>nextVideo(no),{once:true}); const pr=v.el.play(); if(pr&&pr.catch) pr.catch(()=>{}); }catch(e){}
}
async function ensureBgVideo(){
  if(!S||S.vid||!tvOn()||typeof sb==="undefined") return;
  if(S.vidTried&&Date.now()-S.vidTried<36e5) return; S.vidTried=Date.now();
  const J=((S.ctx||{}).jobs||[]).filter(live).filter(j=>FAB().includes(j.stage)&&jnum(j.name))
    .sort((a,b)=>(b.assemblies||[]).filter(x=>x.status!=="done").length-(a.assemblies||[]).filter(x=>x.status!=="done").length);
  for(const j of J){ const no=jnum(j.name); const el=await loadVideo(no); if(!S) return; if(el){ useVideo(no,el); return; } }
}
async function showVideo(j,no,active){
  await ensureBgVideo();
  if(S&&(!S.vid||S.vid.no!==no)){ const el=await loadVideo(no); if(!S) return false; if(!el) return null; useVideo(no,el); }
  const v=S&&S.vid; if(!v||v.no!==no) return null;
  S.sl.innerHTML=`<div class="t1">${E(no)} · ${E(jrest(j.name))}</div><div class="t2">${active.size?"Being worked on now":""}</div>
    <div class="lg vid">${[...active.entries()].map(([n,p])=>`<div>${E(n)}${p.size?`<i>${E([...p].join(", "))}</i>`:""}</div>`).join("")}</div>`;
  S.sl.classList.add("vidonly"); S.ov.classList.add("fxvidfocus"); vidRate(true);
  try{ const pr=v.el.play(); if(pr&&pr.catch) pr.catch(()=>{}); }catch(e){}
  return true;
}
/* orbit speed: one lap takes LAP_FOCUS s on the 3D turn and LAP_BG s behind the board, whatever the file's own length;
   the speed eases between the two over ~1.5 s */
const LAP_FOCUS=40, LAP_BG=90;
/* a short orbit loop is stretched to LAP_FOCUS / LAP_BG; a long, already-slow render (the feature tour, 60 s+) plays at normal speed */
function vidSpeed(d,focus){ if(!(isFinite(d)&&d>0)) return focus?.5:.25; if(d>=60) return 1; return Math.max(.1,Math.min(2.5,d/(focus?LAP_FOCUS:LAP_BG))); }
function vidRate(focus){ const v=S&&S.vid; if(!v) return; const el=v.el, d=el.duration;
  const to=vidSpeed(d,focus);
  cancelAnimationFrame(v.rr||0); const from=el.playbackRate||1, t0=performance.now();
  const st=t=>{ if(!S||S.vid!==v) return; const k=Math.min(1,(t-t0)/1500), e=k*k*(3-2*k); try{ el.playbackRate=from+(to-from)*e; }catch(_){} if(k<1) v.rr=requestAnimationFrame(st); };
  v.rr=requestAnimationFrame(st); }
function disposeVideo(){ const v=S&&S.vid; if(!v) return; try{ v.el.pause(); v.el.removeAttribute("src"); v.el.load(); v.el.remove(); }catch(e){} S.ov.classList.remove("fxhasv","fxvidfocus"); S.vid=null; }
function pauseModel(){ const m=S&&S.model; if(!m) return; cancelAnimationFrame(m.raf); m.raf=0; if(m.fit) window.removeEventListener("resize",m.fit); }
function disposeModel(){ const m=S&&S.model; if(!m) return; pauseModel(); try{ m.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); m.steel.dispose(); m.hot.dispose(); m.renderer.dispose(); m.renderer.forceContextLoss&&m.renderer.forceContextLoss(); m.renderer.domElement.remove(); }catch(e){} S.model=null; }

window.gvcBoardFx={start,stop,before,after,_test:{go:i=>go(i),shiftChip,matches,tickerItems:()=>S?tickerItems():[]}};
})();
