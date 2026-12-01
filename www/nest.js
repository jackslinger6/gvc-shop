/* ---------- Saw nesting (Kyle Nov 30 2026, spec: claude/gvc-saw-cut-plan-spec.md) ----------
   Pure calculation, no screen, no database: the same pieces + the same stock always give the same plan.
   Lengths are inches. A piece's cut_len is to the LONG POINT; a piece with a mitered end gets +1/2" once.
   Every cut takes the blade kerf. New sticks get the end squared first (trim). Crops are used before new sticks.
   Used by sawplan.js in the app, and by test/nest.test.js in node. */
(function(root){
const DEF={kerf:0.1,miter:0.5,trimNew:0.25,keep:12};
const U=16;   // work in 1/16" so the subset search is exact
const up=x=>Math.ceil(x*U-1e-6), dn=x=>Math.floor(x*U+1e-6);

const isMiter=ends=>/miter|°/i.test(String(ends||""));
const need=(p,o)=>p.len+(p.miter?o.miter:0);          // stock the piece uses, before the kerf

/* best set of pieces for one length of stock: most inches used; ties go to the longer pieces (they come first) */
function fill(pieces,cap,o){
  const w=pieces.map(p=>up(need(p,o)+o.kerf)), C=dn(cap);
  if(C<=0||!pieces.length) return [];
  const n=pieces.length, best=new Int32Array(C+1).fill(-1); best[0]=0;
  const take=[];   // take[i] = Uint8Array of capacities where item i was added
  for(let i=0;i<n;i++){ const t=new Uint8Array(C+1), wi=w[i];
    if(wi<=C) for(let c=C;c>=wi;c--){ if(best[c-wi]>=0&&best[c-wi]+wi>best[c]){ best[c]=best[c-wi]+wi; t[c]=1; } }
    take.push(t); }
  let c=0; for(let k=C;k>=0;k--) if(best[k]>=0&&best[k]>best[c]) c=k;
  const out=[]; for(let i=n-1;i>=0&&c>0;i--) if(take[i][c]){ out.push(i); c-=w[i]; }
  return out.sort((a,b)=>a-b);
}

/* plan one material.
   pieces: [{id, part_no, job_no, len, ends}] - one entry per piece to cut (qty 3 = 3 entries)
   stock:  {current:{key,len}|null, crops:[{key,len}], sticks:n, stickLen}
   returns {bins:[{key,kind,len,trim,cuts:[piece..],left,leftKind}], tooLong:[piece], order:n, scrap, used} */
function plan(pieces,stock,opt){
  const o=Object.assign({},DEF,opt||{});
  const P=pieces.map(p=>Object.assign({},p,{miter:p.miter!=null?p.miter:isMiter(p.ends)}))
    .sort((a,b)=>b.len-a.len||String(a.part_no).localeCompare(String(b.part_no),undefined,{numeric:true})||String(a.id).localeCompare(String(b.id)));
  const SL=stock.stickLen;
  const tooLong=P.filter(p=>need(p,o)+o.trimNew>SL+1e-9);
  let left=P.filter(p=>!tooLong.includes(p));
  const bins=[];
  const use=(key,kind,len,trim)=>{
    if(!left.length) return false;
    const idx=fill(left,len-trim,o); if(!idx.length) return false;
    const cuts=idx.map(i=>left[i]);
    left=left.filter((_,i)=>!idx.includes(i));
    cuts.sort((a,b)=>b.len-a.len);   // longest first - the operator keeps hold of the long end
    const usedLen=trim+cuts.reduce((a,p)=>a+need(p,o)+o.kerf,0);
    const rest=Math.max(0,Math.round((len-usedLen)*U)/U);
    bins.push({key,kind,len,trim,cuts,left:rest,leftKind:rest>=o.keep?"crop":rest>0?"scrap":"none"});
    return true; };
  if(stock.current&&stock.current.len>0) use(stock.current.key,"current",stock.current.len,0);
  (stock.crops||[]).slice().sort((a,b)=>a.len-b.len||String(a.key).localeCompare(String(b.key))).forEach(c=>use(c.key,"crop",c.len,0));
  for(let i=0;i<(stock.sticks||0)&&left.length;i++) use("stick"+(i+1),"stick",SL,o.trimNew);
  let order=0;
  while(left.length){ order++; if(!use("new"+order,"new",SL,o.trimNew)) break; }   // can't happen (tooLong removed) - stop anyway
  const scrap=bins.reduce((a,b)=>a+(b.leftKind==="scrap"?b.left:0),0);
  const used=bins.reduce((a,b)=>a+b.cuts.reduce((x,p)=>x+p.len,0),0);
  return {bins,tooLong,order,scrap:Math.round(scrap*U)/U,used,opt:o};
}

/* turn a plan into the steps the saw shows, one at a time */
function steps(pl){
  const S=[];
  pl.bins.forEach((b,bi)=>{
    if(b.trim>0) S.push({bin:bi,kind:"trim",len:null});
    b.cuts.forEach(p=>S.push({bin:bi,kind:"cut",piece:p}));
    S.push({bin:bi,kind:"leftover",len:b.left,leftKind:b.leftKind});
  });
  return S;
}

/* length text the way the shop reads a tape: 37-1/4" */
function inch(x){ x=+x; const neg=x<0; x=Math.abs(x); let w=Math.floor(x+1e-9), f=Math.round((x-w)*16); if(f===16){ w++; f=0; }
  let t; if(!f) t=w+'"'; else { let n=f,d=16; while(n%2===0){ n/=2; d/=2; } t=(w?w+"-":"")+n+"/"+d+'"'; }
  return (neg?"-":"")+t; }
function ftin(x){ x=+x; if(x<24) return inch(x); const f=Math.floor((x+1e-9)/12), r=x-f*12; return f+"' "+inch(r); }
/* "37 1/4", "37-1/4", "37.25", "3' 1 1/4", "1/2" -> inches; NaN if it can't be read */
function parseIn(t){
  let s=String(t||"").trim().replace(/[″”"]/g,"").replace(/\s+/g," "); if(!s) return NaN;
  let ft=0; const fm=s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|’)\s*(.*)$/i); if(fm){ ft=+fm[1]*12; s=fm[2].trim(); if(!s) return ft; }
  const m=s.match(/^(\d+(?:\.\d+)?)(?:[\s-]+(\d+)\/(\d+))?$|^(\d+)\/(\d+)$/); if(!m) return NaN;
  if(m[4]) return ft+(+m[4])/(+m[5]);
  return ft+(+m[1])+(m[2]?(+m[2])/(+m[3]):0);
}

/* what someone said at the rack -> {sticks, stickFt, crops:[inches]}  (Kyle Nov 30: talk button on each material)
   "I have a 6 inch offcut and 3 full sticks at 24 feet", "two sticks, crops 36, 48 and a half and 5 foot 2" */
const WORDS={zero:0,a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,
  sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100};
function wordsToNums(t){
  t=" "+String(t||"").toLowerCase().replace(/[“”"]/g," inch ").replace(/[’']/g," foot ").replace(/(\d),(\d{3})/g,"$1$2").replace(/[,;.!?]/g," , ").replace(/-/g," ")+" ";
  t=t.replace(/\b(and )?a half\b/g," + 1/2 ").replace(/\b(and )?(a|one) quarter\b/g," + 1/4 ").replace(/\b(and )?three quarters?\b/g," + 3/4 ")
     .replace(/\b(and )?an? eighth\b/g," + 1/8 ").replace(/\b(and )?(\d+|one|three|five|seven) (sixteenths|eighths|quarters)\b/g,(m,a,n,d)=>` + ${WORDS[n]??n}/${d[0]==="s"?16:d[0]==="e"?8:4} `)
     .replace(/\bhalf\b/g," 1/2 ");
  // spelled numbers: "twenty four" -> 24, "a hundred and twenty" -> 120
  t=t.replace(/\b((?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|and|a|an)(?:\s+(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|and))*)\b/g,m=>{
    const ws=m.split(/\s+/).filter(w=>w!=="and"); if(ws.every(w=>w==="a"||w==="an")) return m; let tot=0,cur=0,any=false;
    for(const w of ws){ const v=WORDS[w]; if(v==null) continue; any=true; if(v===100){ cur=(cur||1)*100; } else cur+=v; }
    tot+=cur; return any?" "+tot+" ":m; });
  return t.replace(/(\d+(?:\.\d+)?)\s*\+\s*(\d+)\/(\d+)/g,(m,a,n,d)=>String(+a+n/d)).replace(/\+\s*(\d+)\/(\d+)/g,(m,n,d)=>String(n/d)).replace(/(\d+)\s+(\d+)\/(\d+)/g,(m,a,n,d)=>String(+a+n/d)).replace(/\b(\d+)\/(\d+)\b/g,(m,n,d)=>String(n/d)).replace(/\s+/g," ");
}
function parseStockSpeech(text){
  let t=wordsToNums(text); const out={sticks:null,stickFt:null,crops:[]};
  const N="(\\d+(?:\\.\\d+)?)", FT="(?:feet|foot|ft|footer)", IN="(?:inches|inch|in)";
  // full sticks: "3 full sticks at 24 feet", "3 24 foot sticks", "3 sticks"
  let m=t.match(new RegExp(N+" (?:full )?(?:sticks?|lengths?|bars?|pieces? of stock) (?:at |of |@ |that are |each )?(?:"+N+" ?"+FT+")?"));
  if(m){ out.sticks=Math.round(+m[1]); if(m[2]) out.stickFt=+m[2]; t=t.replace(m[0]," "); }
  else if((m=t.match(new RegExp(N+" (?:full )?"+N+" ?"+FT+" (?:sticks?|lengths?)")))){ out.sticks=Math.round(+m[1]); out.stickFt=+m[2]; t=t.replace(m[0]," "); }
  else if(/\bno (?:full )?sticks?\b|\bzero (?:full )?sticks?\b/.test(t)) out.sticks=0;
  // lengths left over are crops: "5 foot 2", "48.5 inch", "36"
  const L=new RegExp(N+" ?"+FT+"(?: (?:and )?"+N+"(?: ?"+IN+")?)?|"+N+"(?: ?"+IN+")?","g");
  // "two 36 inch crops" -> 36 36 ; "one 61 inch crop" -> 61
  t=t.replace(new RegExp("(?<![\\d.])(\\d{1,2}) ("+N+" ?(?:"+IN+"|"+FT+")(?: (?:and )?\\d+(?:\\.\\d+)?(?: ?"+IN+")?)?)","g"),(m,c,len)=>{ c=+c; return c>=1&&c<=20?(" "+len+" ,").repeat(c):m; });
  const cropPart=t.replace(/\b(?:i have|we have|there(?:'s| is| are)|got|plus|also|and|offcuts?|crops?|drops?|pieces?|of|at|about|around|long|one|a|an)\b/g," ");
  let k; while((k=L.exec(cropPart))){ const v=k[1]!=null?(+k[1])*12+(k[2]?+k[2]:0):+k[3]; if(v>0&&v<600) out.crops.push(Math.round(v*16)/16); }
  return out;
}

const api={plan,steps,fill,inch,ftin,parseIn,isMiter,parseStockSpeech,wordsToNums,need:(p,o)=>need(p,Object.assign({},DEF,o||{})),DEF};
if(typeof module!=="undefined"&&module.exports) module.exports=api; else root.gvcNest=api;
})(typeof window!=="undefined"?window:globalThis);
