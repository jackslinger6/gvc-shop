// node test/nest.test.js  - checks the saw nesting against the real 1087WT + 1088WT cut list (Nov 30 2026)
const N=require("../www/nest.js"); const assert=require("assert");
let ok=0; const t=(name,f)=>{ f(); ok++; console.log("ok -",name); };
const P=(part_no,len,qty,ends,job="1087WT")=>Array.from({length:qty},(_,i)=>({id:part_no+"#"+i,part_no,job_no:job,len,ends}));
const O={kerf:0.1,miter:0.5,trimNew:0.25,keep:12};
// remaining (not yet cut) pieces on both trucks
const RHS4x3=[...P("87.SF.1.T1",125.838,2,"square"),...P("87.SF.1.T2",28.125,3,"square"),...P("88.SF.1.T1",125.838,2,"square","1088WT"),...P("88.SF.1.T2",28.125,3,"square","1088WT")];
const ALU=[...["87","88"].flatMap(j=>[...P(j+".HR.3.T1",90,1,"45° miter",j),...P(j+".HR.3.T2",59.5,2,"square",j),...P(j+".HR.3.T3",43.5,1,"square",j),...P(j+".HR.3.T4",21.75,2,"45° miter / square",j),...P(j+".HR.3.T5",12,2,"45° miter",j),...P(j+".HR.3.T6",9,1,"square",j)]),...P("87.XX.2.T1",26,2,"square")];
const RD=[...P("87.HR.2.T2",15,13,"square"),...P("88.HR.2.T2",15,13,"square","1088WT")];

const check=(pl,pieces,stickLen)=>{
  const cut=pl.bins.flatMap(b=>b.cuts.map(p=>p.id)).concat(pl.tooLong.map(p=>p.id));
  assert.deepStrictEqual(cut.slice().sort(),pieces.map(p=>p.id).sort(),"every piece planned exactly once");
  pl.bins.forEach(b=>{ const use=b.trim+b.cuts.reduce((a,p)=>a+N.need(p,O)+O.kerf,0); assert(use<=b.len+1e-9,`bin ${b.key} over-filled: ${use} > ${b.len}`); assert(Math.abs(b.len-use-b.left)<1/16+1e-9,"leftover adds up"); });
};
t("parse tape lengths",()=>{ assert.strictEqual(N.parseIn("37 1/4"),37.25); assert.strictEqual(N.parseIn('37-1/4"'),37.25); assert.strictEqual(N.parseIn("3' 1 1/2"),37.5); assert.strictEqual(N.parseIn("1/2"),0.5); assert(isNaN(N.parseIn("abc"))); });
t("show lengths like a tape",()=>{ assert.strictEqual(N.inch(125.838),'125-13/16"'); assert.strictEqual(N.inch(28.125),'28-1/8"'); assert.strictEqual(N.ftin(288),"24' 0\""); });
t("4 X 3 X .250 HSR - two 125.838 + one 28.125 per 24 ft stick",()=>{ const pl=N.plan(RHS4x3,{sticks:10,stickLen:288},O); check(pl,RHS4x3,288);
  const sticks=pl.bins.length; assert.strictEqual(sticks,3,"4x 125.838 + 6x 28.125 fit on 3 sticks"); assert.strictEqual(pl.order,0); });
t("crops are used before new sticks",()=>{ const pl=N.plan(RHS4x3,{sticks:10,stickLen:288,crops:[{key:"c60",len:60},{key:"c130",len:130}]},O); check(pl,RHS4x3,288);
  assert.strictEqual(pl.bins[0].key,"c60"); assert.deepStrictEqual(pl.bins[0].cuts.map(p=>p.part_no),["87.SF.1.T2","87.SF.1.T2"]);
  assert.strictEqual(pl.bins[1].key,"c130"); assert.strictEqual(pl.bins[1].cuts[0].len,125.838); });
t("not enough stock -> sticks to order",()=>{ const pl=N.plan(RHS4x3,{sticks:1,stickLen:288},O); check(pl,RHS4x3,288); assert.strictEqual(pl.order,2); });
t("aluminum tube - miter allowance, longest cut first on each stick",()=>{ const pl=N.plan(ALU,{sticks:6,stickLen:240},O); check(pl,ALU,240);
  pl.bins.forEach(b=>{ for(let i=1;i<b.cuts.length;i++) assert(b.cuts[i-1].len>=b.cuts[i].len); });
  console.log("   alu:",pl.bins.length,"sticks, scrap",pl.scrap,'"', pl.bins.map(b=>b.cuts.map(p=>p.len).join("+")+" | left "+b.left).join(" ; ")); });
t("3/4 round - 26 pieces of 15\"",()=>{ const pl=N.plan(RD,{sticks:3,stickLen:240},O); check(pl,RD,240); assert.strictEqual(pl.bins.length,2,"15 per 20 ft stick -> 2 sticks"); });
t("same input -> same plan",()=>{ const a=JSON.stringify(N.plan(ALU,{sticks:6,stickLen:240},O)), b=JSON.stringify(N.plan(ALU.slice().reverse(),{sticks:6,stickLen:240},O)); assert.strictEqual(a,b); });
t("piece longer than a stick is flagged",()=>{ const pl=N.plan(P("X",300,1,"square"),{sticks:2,stickLen:288},O); assert.strictEqual(pl.tooLong.length,1); assert.strictEqual(pl.bins.length,0); });
t("re-plan after a short cut: rest of the stick goes first, bad piece becomes a crop",()=>{
  // stick 1 was 125.838 + 125.838 + 28.125; the 2nd 125.838 got cut 2" short -> recut
  const rest=288-0.25-(125.838+0.1)-(123.838+0.1);   // what's left of the stick in hand
  const left=[...P("87.SF.1.T1",125.838,1,"square"),...P("87.SF.1.T2",28.125,3,"square")];
  const pl=N.plan(left,{current:{key:"rest",len:rest},crops:[{key:"bad",len:123.838}],sticks:2,stickLen:288},O); check(pl,left,288);
  assert.strictEqual(pl.bins[0].key,"rest"); assert.strictEqual(pl.bins[0].cuts[0].len,28.125);
  assert.strictEqual(pl.bins.find(b=>b.key==="bad").cuts.length>=1,true,"the short piece is reused for 28-1/8 pieces");
  console.log("   replan:",pl.bins.map(b=>b.key+": "+b.cuts.map(p=>p.len).join("+")+" left "+b.left).join(" ; "),"order",pl.order); });
t("leftover under keep length is scrap, over is a crop",()=>{ const pl=N.plan(P("Y",200,1,"square"),{sticks:1,stickLen:240},O); assert.strictEqual(pl.bins[0].leftKind,"crop");
  const p2=N.plan(P("Z",232,1,"square"),{sticks:1,stickLen:240},O); assert.strictEqual(p2.bins[0].leftKind,"scrap"); });
console.log(ok,"tests passed");
const S=N.parseStockSpeech;
t("talk: offcut + sticks",()=>{ assert.deepStrictEqual(S("I have a 6-inch offcut and 3 full sticks at 24 feet"),{sticks:3,stickFt:24,crops:[6]}); });
t("talk: spelled out, halves, feet and inches",()=>{ assert.deepStrictEqual(S("two sticks, crops thirty six, forty eight and a half and five foot two"),{sticks:2,stickFt:null,crops:[36,48.5,62]}); });
t("talk: no sticks",()=>{ assert.deepStrictEqual(S("no full sticks, just one 61 inch crop"),{sticks:0,stickFt:null,crops:[61]}); });
t("talk: 24 foot sticks first",()=>{ assert.deepStrictEqual(S("3 24 foot sticks and a 38 and a quarter"),{sticks:3,stickFt:24,crops:[38.25]}); });
t("talk: whisper style numbers",()=>{ assert.deepStrictEqual(S("We've got 4 full sticks. Offcuts are 36\", 48 1/2\" and 12."),{sticks:4,stickFt:null,crops:[36,48.5,12]}); });
console.log(ok,"tests passed (with talk)");
