/* ---------- Material end views (Kyle Nov 30 2026) ----------
   "Anywhere we use a material, show the end view with dimensions so anybody can check it's the right thing."
   Reads a Russel name ("3 SCH 40 BLK A53", "4 X 3 X .250 HSR 50W C", "3 X 4.1 STR CHAN 44W", "3 X 3 X 3/8 STR ANG 44W",
   "1/4 X 2 HR FLAT 44W", '3/4" HR ROUND 44W', "1 1/2 SQ X .188 RD CRN 6061-T6") and draws the cross-section as SVG.
   Pipe sizes and channel shapes come from the standard tables below (nominal sizes, not measured).
   gvcProfile.info(name) -> {kind, label, dims:[...]} or null;  gvcProfile.svg(name, px) -> "<svg ...>" or "". */
(function(root){
const num=s=>{ s=String(s).trim().replace(/"/g,""); let m=s.match(/^(\d+)[\s-]+(\d+)\/(\d+)$/); if(m) return +m[1]+m[2]/m[3];
  m=s.match(/^(\d+)\/(\d+)$/); if(m) return m[1]/m[2]; return parseFloat(s); };
// pipe: NPS -> OD, wall by schedule (ASME B36.10)
const PIPE={"1/8":[.405,.068,.095],"1/4":[.540,.088,.119],"3/8":[.675,.091,.126],"1/2":[.840,.109,.147],"3/4":[1.050,.113,.154],"1":[1.315,.133,.179],
  "1 1/4":[1.660,.140,.191],"1 1/2":[1.900,.145,.200],"2":[2.375,.154,.218],"2 1/2":[2.875,.203,.276],"3":[3.500,.216,.300],"3 1/2":[4.000,.226,.318],
  "4":[4.500,.237,.337],"5":[5.563,.258,.375],"6":[6.625,.280,.432],"8":[8.625,.322,.500]};
// American Standard channel C d x lb/ft -> [flange width, web, avg flange thickness] (AISC)
const CHAN={"3x4.1":[1.410,.170,.273],"3x5":[1.498,.258,.273],"3x6":[1.596,.356,.273],"4x5.4":[1.584,.184,.296],"4x7.25":[1.721,.321,.296],
  "5x6.7":[1.750,.190,.320],"5x9":[1.885,.325,.320],"6x8.2":[1.920,.200,.343],"6x10.5":[2.034,.314,.343],"6x13":[2.157,.437,.343],
  "7x9.8":[2.090,.210,.366],"7x12.25":[2.194,.314,.366],"8x11.5":[2.260,.220,.390],"8x13.75":[2.343,.303,.390],"9x13.4":[2.433,.233,.413],
  "10x15.3":[2.600,.240,.436],"10x20":[2.739,.379,.436],"12x20.7":[2.942,.282,.501]};

/* 0.1875 -> 3/16"; 0.216 -> .216" (not a clean fraction) */
const dec=x=>{ x=+x; const w=Math.floor(x+1e-9); return (w?w:"")+x.toFixed(3).replace(/^\d+/,"")+'"'; };
function fr(x){ x=+x; const w=Math.floor(x+1e-9), r=x-w, s=Math.round(r*16);
  if(Math.abs(r*16-s)<0.025){ if(s===0) return w+'"'; if(s===16) return (w+1)+'"'; let n=s,d=16; while(n%2===0){ n/=2; d/=2; } return (w?w+"-":"")+n+"/"+d+'"'; }
  return dec(x); }

function info(name){
  const N=String(name||"").toUpperCase().replace(/\s+/g," ").trim(); let m;
  const grade=(N.match(/(6061-T6|6063-T52|A500C|A53|44W|50W|350W|300W)/)||[])[1]||"";
  const alu=/6061|6063|ALUM/.test(N);
  if((m=N.match(/^([\d\/ ]+?) SCH (\d+)/))){ const nps=m[1].trim().replace(/-/g," "), p=PIPE[nps]; if(!p) return null;
    const sch=+m[2], wall=sch>=80?p[2]:p[1];
    return {kind:"pipe",od:p[0],wall,label:`${nps}" pipe sch ${sch}`,grade,alu,dims:[`OD ${dec(p[0])}`,`wall ${dec(wall)}`,`ID ${dec(p[0]-2*wall)}`]}; }
  if((m=N.match(/^([\d\/. -]+?) SQ X ([\d.\/]+)/))){ const a=num(m[1].replace(/-/g," ")), t=num(m[2]);
    return {kind:"tube",w:a,h:a,t,r:/RD CRN/.test(N)?t*1.5:t*2,label:`${fr(a)} × ${fr(a)} square tube`,grade,alu,dims:[`${fr(a)} × ${fr(a)}`,`wall ${fr(t)}`]}; }
  if((m=N.match(/^([\d\/. -]+?) X ([\d\/. -]+?) X ([\d.\/]+) (HSS|HSR|TUBE|RECT|SQ)/))){ const a=num(m[1].replace(/-/g," ")), b=num(m[2].replace(/-/g," ")), t=num(m[3]);
    return {kind:"tube",w:a,h:b,t,r:t*2,label:`${fr(a)} × ${fr(b)} ${a===b?"square":"rectangular"} tube`,grade,alu,dims:[`${fr(a)} × ${fr(b)}`,`wall ${fr(t)}`]}; }
  if((m=N.match(/^([\d.]+) X ([\d.]+) (?:STR |MC )?CHAN/))){ const d=num(m[1]), wt=num(m[2]), c=CHAN[`${d}x${wt}`]; if(!c) return null;
    return {kind:"chan",d,bf:c[0],tw:c[1],tf:c[2],label:`C${d} × ${wt} channel`,grade,alu,dims:[`depth ${fr(d)}`,`flange ${fr(c[0])}`,`web ${fr(c[1])}`,`${wt} lb/ft`]}; }
  if((m=N.match(/^([\d\/. -]+?) X ([\d\/. -]+?) X ([\d.\/]+) (?:STR |HR )?ANG/))){ const a=num(m[1].replace(/-/g," ")), b=num(m[2].replace(/-/g," ")), t=num(m[3]);
    return {kind:"ang",a,b,t,label:`${fr(a)} × ${fr(b)} × ${fr(t)} angle`,grade,alu,dims:[`legs ${fr(a)} × ${fr(b)}`,`thick ${fr(t)}`]}; }
  if((m=N.match(/^([\d\/. -]+?) X ([\d\/. -]+?) (?:HR |CF |ALUM )?FLAT/))){ const t=num(m[1].replace(/-/g," ")), w=num(m[2].replace(/-/g," "));
    return {kind:"flat",t,w,label:`${fr(w)} × ${fr(t)} flat bar`,grade,alu,dims:[`${fr(w)} wide`,`${fr(t)} thick`]}; }
  if((m=N.match(/^([\d\/. -]+?)"? (?:HR |CF |6061-T6 |ALUM )*(?:ALUM )?ROUND/))){ const d=num(m[1].replace(/-/g," "));
    return {kind:"round",d,label:`${fr(d)} round bar`,grade,alu,dims:[`dia ${fr(d)}`]}; }
  return null;
}

/* end view, drawn to scale inside a px × px box, with the dimensions written on it */
function svg(name,px){
  const I=info(name); if(!I) return ""; px=px||130;
  const pad=px<90?6:30, box=px-2*pad, ink="currentColor", fill=I.alu?"#9fb3c8":"#8a8f98", fs=Math.max(9,Math.round(px/12));
  const ext=I.kind==="pipe"?[I.od,I.od]:I.kind==="tube"?[I.w,I.h]:I.kind==="chan"?[I.bf,I.d]:I.kind==="ang"?[I.a,I.b]:I.kind==="flat"?[I.w,I.t]:[I.d,I.d];
  const s=box/Math.max(ext[0],ext[1]), W=ext[0]*s, H=ext[1]*s, x0=pad+(box-W)/2, y0=pad+(box-H)/2;
  const T=(x,y,t,a)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${fs}" text-anchor="${a||"middle"}" fill="${ink}" font-family="Arial,sans-serif">${t}</text>`;
  const hdim=(y,t)=>`<path d="M${x0} ${y}H${x0+W}M${x0} ${y-4}v8M${x0+W} ${y-4}v8" stroke="${ink}" stroke-width="1" fill="none"/>`+T(x0+W/2,y+fs+2,t);
  const vdim=(x,t)=>`<path d="M${x} ${y0}V${y0+H}M${x-4} ${y0}h8M${x-4} ${y0+H}h8" stroke="${ink}" stroke-width="1" fill="none"/>`+`<text x="${x-5}" y="${y0+H/2}" font-size="${fs}" text-anchor="middle" fill="${ink}" font-family="Arial,sans-serif" transform="rotate(-90 ${x-5} ${y0+H/2})">${t}</text>`;
  let shape="", dims="";
  const st=`fill="${fill}" stroke="${ink}" stroke-width="1.2" fill-rule="evenodd"`;
  if(I.kind==="pipe"){ const cx=x0+W/2, cy=y0+H/2, R=W/2, r=R-I.wall*s;
    shape=`<path ${st} d="M${cx-R} ${cy}a${R} ${R} 0 1 0 ${2*R} 0a${R} ${R} 0 1 0 ${-2*R} 0ZM${cx-r} ${cy}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z"/>`;
    dims=hdim(y0+H+8,"OD "+dec(I.od))+T(cx,cy+fs/3,"wall "+dec(I.wall)); }
  else if(I.kind==="tube"){ const t=I.t*s, ro=Math.min(I.r*s,W/2,H/2), ri=Math.max(0,ro-t);
    const rr=(x,y,w,h,r)=>`M${x+r} ${y}H${x+w-r}A${r} ${r} 0 0 1 ${x+w} ${y+r}V${y+h-r}A${r} ${r} 0 0 1 ${x+w-r} ${y+h}H${x+r}A${r} ${r} 0 0 1 ${x} ${y+h-r}V${y+r}A${r} ${r} 0 0 1 ${x+r} ${y}Z`;
    shape=`<path ${st} d="${rr(x0,y0,W,H,ro)}${rr(x0+t,y0+t,W-2*t,H-2*t,ri)}"/>`;
    dims=hdim(y0+H+8,fr(I.w))+vdim(x0-8,fr(I.h))+T(x0+W/2,y0+H/2+fs/3,"wall "+fr(I.t)); }
  else if(I.kind==="chan"){ const tw=I.tw*s, tf=I.tf*s;
    shape=`<path ${st} d="M${x0} ${y0}H${x0+W}V${y0+tf}H${x0+tw}V${y0+H-tf}H${x0+W}V${y0+H}H${x0}Z"/>`;
    dims=hdim(y0+H+8,fr(I.bf))+vdim(x0-8,fr(I.d))+T(x0+tw+4,y0+H/2+fs/3,"web "+fr(I.tw),"start"); }
  else if(I.kind==="ang"){ const t=I.t*s;
    shape=`<path ${st} d="M${x0} ${y0}H${x0+t}V${y0+H-t}H${x0+W}V${y0+H}H${x0}Z"/>`;
    dims=hdim(y0+H+8,fr(I.a))+vdim(x0-8,fr(I.b))+T(x0+t+4,y0+H/2,"thick "+fr(I.t),"start"); }
  else if(I.kind==="flat"){ const h=Math.max(H,2);
    shape=`<rect ${st} x="${x0}" y="${y0+H/2-h/2}" width="${W}" height="${h}"/>`;
    dims=hdim(y0+H/2+h/2+8,fr(I.w))+T(x0+W/2,y0+H/2-h/2-6,fr(I.t)+" thick"); }
  else { const cx=x0+W/2, cy=y0+H/2, R=W/2;
    shape=`<circle ${st} cx="${cx}" cy="${cy}" r="${R}"/>`; dims=hdim(y0+H+8,"dia "+fr(I.d)); }
  if(px<90) dims="";   // too small to read numbers - shape only (the name/dims are written next to it)
  return `<svg class="gvcprof" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" role="img" aria-label="End view: ${I.label}, ${I.dims.join(", ")}">${shape}${dims}</svg>`;
}

/* a small card: end view + what it is, for lists */
function card(name,px){ px=px||120; const I=info(name); if(!I) return `<div class="gvcpc none"><div class="gvcpt">No end view for this material yet</div></div>`;
  return `<div class="gvcpc">${svg(name,px)}<div class="gvcpt"><b>${I.label}</b><span>${I.dims.join(" · ")}${I.grade?" · "+I.grade:""}</span></div></div>`; }
if(typeof document!=="undefined"&&!document.getElementById("gvcpcCss")){ const c=document.createElement("style"); c.id="gvcpcCss";
  c.textContent=`.gvcpc{display:flex;gap:10px;align-items:center;margin:6px 0}.gvcpc svg{flex:none;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);border-radius:8px}
.gvcpt{display:flex;flex-direction:column;gap:2px;font-size:13px}.gvcpt span{color:var(--muted,#9aa0a8)}.gvcpc.none .gvcpt{color:var(--muted,#9aa0a8);font-size:12px}
body.light .gvcpc svg{background:#f4f5f7;border-color:#d6d9de}`; document.head.appendChild(c); }

const api={info,svg,card,fr,dec};
if(typeof module!=="undefined"&&module.exports) module.exports=api; else root.gvcProfile=api;
})(typeof window!=="undefined"?window:globalThis);
