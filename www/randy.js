/* ---------- Randy walks across the shop board (Randy's idea, Dec 10 2026) ----------
   Every 6-14 minutes a cartoon Randy (orange GVC cap, grey hoodie, jeans, coffee) strolls across the bottom of the
   shop board, just above the ticker. Sometimes he stops halfway, sips his coffee and says something, then carries on.
   Only on the board screen (not the 3D model), never while a task card is open. He's see-through to taps.
   window.gvcRandy() sends him across right now (for testing). Edit SAYS below to change what he says. */
(()=>{
const SAYS=[
  "Where are we at on this one?",
  "Looking good, boys.",
  "Is that going out this week?",
  "Coffee's fresh.",
  "Got another one coming in.",
  "Who's got the 1084?",
  "Measure twice.",
  "Clean up before you go home.",
  "Customer's asking about it.",
  "Nice welds.",
  "How many hours left on that?",
  "Don't forget the pre-paint check.",
];
const MIN_GAP=6*60000, MAX_GAP=14*60000, FIRST=90000;

const css=document.createElement("style");
css.textContent=`
.rdy{position:fixed;left:0;z-index:10040;pointer-events:none;width:110px;height:150px;will-change:transform}
.rdy svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 6px 6px rgba(0,0,0,.5))}
.rdy.l svg{transform:scaleX(-1)}
.rdy .lg1,.rdy .lg2,.rdy .ar1,.rdy .ar2{transform-box:view-box}
.rdy .lg1{transform-origin:55px 98px;animation:rdyswing .7s ease-in-out infinite alternate}
.rdy .lg2{transform-origin:55px 98px;animation:rdyswing .7s ease-in-out infinite alternate-reverse}
.rdy .ar2{transform-origin:55px 58px;animation:rdyarm .7s ease-in-out infinite alternate}
.rdy .bod{animation:rdybob .35s ease-in-out infinite alternate}
.rdy.stop .lg1,.rdy.stop .lg2,.rdy.stop .ar2,.rdy.stop .bod{animation-play-state:paused}
.rdy.stop .lg1,.rdy.stop .lg2{animation:none}
.rdy .ar1{transform-origin:55px 58px;transition:transform .5s ease}
.rdy.sip .ar1{transform:rotate(-125deg)}
@keyframes rdyswing{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}
@keyframes rdyarm{from{transform:rotate(25deg)}to{transform:rotate(-25deg)}}
@keyframes rdybob{from{transform:translateY(0)}to{transform:translateY(-3px)}}
.rdy .bub{position:absolute;bottom:150px;left:50%;transform:translateX(-50%) scale(.6);opacity:0;transition:all .35s cubic-bezier(.3,1.5,.5,1);
  background:#fff;color:#14161a;font:700 18px Arial,sans-serif;padding:10px 14px;border-radius:16px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.rdy .bub::after{content:"";position:absolute;top:100%;left:50%;margin-left:-8px;border:8px solid transparent;border-top-color:#fff}
.rdy .bub.on{opacity:1;transform:translateX(-50%) scale(1)}
@media (prefers-reduced-motion: reduce){ .rdy *{animation:none!important} }
`;
document.head.appendChild(css);

/* side view, facing right; the CSS flips him to walk left */
const SVG=`<svg viewBox="0 0 110 150" xmlns="http://www.w3.org/2000/svg">
  <g class="lg2"><rect x="48" y="96" width="13" height="40" rx="5" fill="#26364f"/><path d="M45 132h20a6 6 0 0 1 6 6v4H45z" fill="#4a2f1b"/></g>
  <g class="ar2"><rect x="49" y="56" width="11" height="34" rx="5.5" fill="#6d737c"/><circle cx="54.5" cy="91" r="5" fill="#e8b48e"/></g>
  <g class="bod">
    <path d="M38 58q0-12 17-12t17 12v42H38z" fill="#7c838d"/>
    <rect x="38" y="88" width="34" height="12" fill="#6d737c"/>
    <rect x="42" y="68" width="16" height="10" rx="2" fill="#6d737c"/>
    <text x="55" y="84" font-family="Arial" font-weight="700" font-size="7" fill="#ff8a2a" text-anchor="middle">GVC</text>
    <rect x="50" y="40" width="10" height="8" fill="#e0a985"/>
    <circle cx="56" cy="30" r="14" fill="#e8b48e"/>
    <path d="M44 34q2 12 12 12q8 0 11-7q-2 3-5 3q-6 0-8-5q-4 1-10-3z" fill="#8a6a4f"/>
    <circle cx="62" cy="28" r="1.8" fill="#1b1b1b"/>
    <path d="M58 23q4-2 7 0" stroke="#6b4e36" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M60 37q3 1.5 5-.5" stroke="#7a3d2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="70" cy="31" r="2.3" fill="#e0a985"/>
    <path d="M41 24q1-12 15-12t15 9v3z" fill="#ff8a2a"/>
    <path d="M66 21q9 0 13 3q-1 2-4 2h-12z" fill="#e06f12"/>
    <rect x="41" y="22" width="30" height="3.5" fill="#e06f12"/>
    <text x="54" y="20" font-family="Arial" font-weight="700" font-size="6" fill="#1b0f05" text-anchor="middle">GVC</text>
  </g>
  <g class="lg1"><rect x="49" y="96" width="13" height="40" rx="5" fill="#2f4363"/><path d="M46 132h20a6 6 0 0 1 6 6v4H46z" fill="#5a3a22"/></g>
  <g class="ar1"><rect x="50" y="56" width="11" height="34" rx="5.5" fill="#868d97"/>
    <g transform="translate(52 86)"><rect x="0" y="0" width="13" height="15" rx="2" fill="#f2f2f2"/><path d="M13 3q6 0 6 5t-6 5" stroke="#f2f2f2" stroke-width="2.4" fill="none"/><rect x="0" y="4" width="13" height="4" fill="#ff8a2a"/><path d="M4 -3q2-3 0-6M9 -3q2-3 0-6" stroke="#cfd3d8" stroke-width="1.2" fill="none" opacity=".7"/></g>
    <circle cx="56" cy="90" r="5" fill="#e8b48e"/></g>
</svg>`;

let busy=false, timer=0, lastSay=-1;
const board=()=>{ const ov=document.querySelector(".sbv.fx"); if(!ov||!ov.isConnected||ov.offsetParent===null&&getComputedStyle(ov).position!=="fixed") return null; return ov; };
const okNow=ov=>ov&&!ov.classList.contains("fxslid")&&!document.querySelector(".bcf")&&!document.hidden&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function walk(force){
  const ov=board(); if(busy||!ov||(!force&&!okNow(ov))) return false;
  busy=true;
  try{
    const tk=ov.querySelector(".fxtk"), bottom=(tk?tk.getBoundingClientRect().height:48)+2;
    const el=document.createElement("div"); el.className="rdy"; el.style.bottom=bottom+"px"; el.innerHTML=SVG+`<div class="bub"></div>`;
    const ltr=Math.random()<.5; if(!ltr) el.classList.add("l");
    document.body.appendChild(el);
    const W=innerWidth, from=ltr?-130:W+20, to=ltr?W+20:-130, mid=W*(.3+Math.random()*.4)-55;
    const pxPerS=95, leg=(a,b)=>Math.abs(b-a)/pxPerS*1000;
    const move=(a,b)=>el.animate([{transform:`translateX(${a}px)`},{transform:`translateX(${b}px)`}],{duration:leg(a,b),easing:"linear",fill:"forwards"}).finished;
    if(Math.random()<.6){
      await move(from,mid);
      el.classList.add("stop");
      if(Math.random()<.5){ el.classList.add("sip"); await wait(1400); el.classList.remove("sip"); await wait(400); }
      const b=el.querySelector(".bub"); let i; do{ i=Math.floor(Math.random()*SAYS.length); }while(SAYS.length>1&&i===lastSay); lastSay=i;
      b.textContent=SAYS[i]; b.classList.add("on"); await wait(3800); b.classList.remove("on"); await wait(400);
      el.classList.remove("stop");
      await move(mid,to);
    } else await move(from,to);
    el.remove();
  }catch(e){ document.querySelectorAll(".rdy").forEach(x=>x.remove()); }
  busy=false; return true;
}
function schedule(ms){ clearTimeout(timer); timer=setTimeout(async()=>{ const ok=await walk(false); schedule(ok?MIN_GAP+Math.random()*(MAX_GAP-MIN_GAP):30000); },ms); }
schedule(FIRST);
window.gvcRandy=()=>walk(true);
})();
