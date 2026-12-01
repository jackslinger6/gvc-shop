// node test/sawplan.test.js - the saw screen's re-plan after a bad cut / a skipped stick
const assert=require("assert");
globalThis.window=globalThis; globalThis.document={createElement:()=>({}),head:{appendChild(){}},getElementById:()=>null};
window.gvcNest=require("../www/nest.js"); require("../www/sawplan.js");
const {replan,curStep,remnant,summary}=window.__gvcSawTest, N=window.gvcNest;
let ok=0; const t=(n,f)=>{ f(); ok++; console.log("ok -",n); };
const P_=(no,len,q)=>Array.from({length:q},(_,i)=>({id:no+i,part_id:no,part_no:no,job_no:"1087WT",len,ends:"square"}));
const mk=(pieces,stock)=>{ const o=Object.assign({},N.DEF); const pl=N.plan(pieces,stock,o);
  return {profile:"4 X 3 X .250 HSR 50W C",stickLen:stock.stickLen,opt:o,tooLong:pl.tooLong,rack:{sticks:stock.sticks||0,crops:stock.crops||[]},bins:pl.bins.map(b=>({key:b.key,kind:b.kind,len:b.len,trim:b.trim,trimDone:false,cuts:b.cuts.map(c=>Object.assign({},c,{done:false}))}))}; };
const all=P=>P.bins.flatMap(b=>b.cuts);
t("normal run: trim, cuts, leftover",()=>{ const P=mk([...P_("A",125.838,2),...P_("B",28.125,1)],{sticks:2,stickLen:288});
  let s=curStep(P); assert.strictEqual(s.kind,"trim"); s.b.trimDone=true;
  s=curStep(P); assert.strictEqual(s.kind,"cut"); assert.strictEqual(s.c.len,125.838); s.c.done=true; s.c.actual=s.c.len;
  s=curStep(P); s.c.done=true; s.c.actual=s.c.len; s=curStep(P); s.c.done=true; s.c.actual=s.c.len;
  s=curStep(P); assert.strictEqual(s.kind,"leftover"); assert(Math.abs(remnant(s.b,P.opt)-(288-0.25-125.838*2-28.125-0.3))<1e-6); });
t("recut: short piece becomes a crop and gets used, nothing lost",()=>{ const P=mk([...P_("A",125.838,4),...P_("B",28.125,6)],{sticks:3,stickLen:288});
  const total=all(P).length; let s=curStep(P); s.b.trimDone=true; s=curStep(P);
  // first 125.838 cut 2" short -> recut
  const a=123.838; s.b.waste=(s.b.waste||0)+a+P.opt.kerf; P.bins.splice(s.bi+1,0,{key:"short1",kind:"crop",len:a,trim:0,trimDone:true,cuts:[],bad:"A"});
  replan(P); assert.strictEqual(all(P).filter(c=>!c.done).length,total,"every piece still planned once");
  const sb=P.bins.find(b=>b.key==="short1"); assert(sb&&sb.cuts.length>0,"short piece reused: "+JSON.stringify(sb&&sb.cuts.map(c=>c.len)));
  P.bins.forEach(b=>assert(remnant(b,P.opt)>=-1e-9,"no bin over-filled")); assert.strictEqual(new Set(P.bins.map(b=>b.key)).size,P.bins.length,"unique stick names"); console.log("   after recut:",P.bins.map(b=>b.key+"["+b.cuts.map(c=>c.len).join("+")+"]").join(" "),"order",summary(P).order); });
t("skip a bad stick: its cuts move to the next stick / order",()=>{ const P=mk([...P_("A",125.838,2),...P_("B",28.125,1)],{sticks:2,stickLen:288});
  const s=curStep(P); s.b.skipped=true; s.b.waste=remnant(s.b,P.opt); replan(P); s.b.closed=true;
  const s2=curStep(P); assert.strictEqual(s2.b.kind,"stick","uses the 2nd rack stick"); assert.strictEqual(summary(P).order,0); assert.strictEqual(all(P).filter(c=>!c.done).length,3); });
t("use as is: shorter cut leaves more stick, rest re-planned",()=>{ const P=mk([...P_("A",100,2),...P_("B",80,1)],{sticks:1,stickLen:288});
  let s=curStep(P); s.b.trimDone=true; s=curStep(P); s.c.done=true; s.c.actual=99.7; s.c.short=0.3; replan(P);
  assert.strictEqual(summary(P).cutsLeft,2); assert.strictEqual(summary(P).order,0); });
t("rack crops are still used after a re-plan",()=>{ const P=mk([...P_("A",125.838,1),...P_("B",28.125,4)],{sticks:2,stickLen:288,crops:[{key:"rack1",len:130},{key:"rack2",len:60}]});
  assert.deepStrictEqual(P.bins.map(b=>b.key),["rack2","rack1","stick1"]); let s=curStep(P); s.c.done=true; s.c.actual=s.c.len;
  s=curStep(P); s.c.done=true; s.c.actual=27; replan(P);   // 2nd 28-1/8 used short
  assert(P.bins.some(b=>b.key==="rack1")); assert.strictEqual(summary(P).order,0); });
console.log(ok,"saw screen tests passed");
