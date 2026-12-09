/* ---------- Grab and drag to scroll, with a mouse too (Kyle, Dec 8) ----------
   On a phone a swipe already scrolls. On the shop PC / TV with a mouse, press anywhere on a list or page and drag up/down
   (or sideways on the board) to scroll it - no hunting for the thin scroll bar. A press that barely moves is still a
   normal click. Text boxes, drawings, the 3D viewer and board cards (they drag) keep their own behaviour. */
(()=>{
const SKIP="input,textarea,select,[contenteditable],.sbc,canvas,svg,#v3d,#gFlat .bx,.spv .zbox,#zBox,.whl,video,[data-noscrolldrag]";
const scrollable=(el,ax)=>{ const cs=getComputedStyle(el), o=ax==="y"?cs.overflowY:cs.overflowX;
  return /(auto|scroll)/.test(o)&&(ax==="y"?el.scrollHeight>el.clientHeight+2:el.scrollWidth>el.clientWidth+2); };
const findScroller=(t,ax)=>{ for(let el=t;el&&el!==document.documentElement;el=el.parentElement){ if(el.nodeType===1&&scrollable(el,ax)) return el; }
  const d=document.scrollingElement||document.documentElement; return (ax==="y"?d.scrollHeight>d.clientHeight+2:d.scrollWidth>d.clientWidth+2)?d:null; };
let st=null, eatClick=false;
document.addEventListener("pointerdown",e=>{
  if(e.pointerType!=="mouse"||e.button!==0) return;
  const t=e.target; if(!t||!t.closest||t.closest(SKIP)) return;
  const sy=findScroller(t,"y"), sx=findScroller(t,"x"); if(!sy&&!sx) return;
  st={x:e.clientX,y:e.clientY,sy,sx,top:sy?sy.scrollTop:0,left:sx?sx.scrollLeft:0,on:false};
},true);
document.addEventListener("pointermove",e=>{
  if(!st) return; if(!(e.buttons&1)){ st=null; return; }
  const dx=e.clientX-st.x, dy=e.clientY-st.y;
  if(!st.on){ if(Math.hypot(dx,dy)<8) return; st.on=true; document.body.classList.add("dragscroll"); try{ getSelection().removeAllRanges(); }catch(x){} }
  if(st.sy) st.sy.scrollTop=st.top-dy;
  if(st.sx&&Math.abs(dx)>Math.abs(dy)/2) st.sx.scrollLeft=st.left-dx;
  e.preventDefault();
},true);
const stop=()=>{ if(st&&st.on){ eatClick=true; setTimeout(()=>{ eatClick=false; },50); } st=null; document.body.classList.remove("dragscroll"); };
document.addEventListener("pointerup",stop,true);
document.addEventListener("pointercancel",stop,true);
window.addEventListener("blur",stop);
// a drag that scrolled isn't a click on whatever was under the mouse
document.addEventListener("click",e=>{ if(eatClick){ eatClick=false; e.preventDefault(); e.stopPropagation(); } },true);
const css=document.createElement("style");
css.textContent="body.dragscroll,body.dragscroll *{cursor:grabbing !important;user-select:none !important;-webkit-user-select:none !important}";
document.head.appendChild(css);
})();
