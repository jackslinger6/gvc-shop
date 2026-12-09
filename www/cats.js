/* ---------- Work categories (Kyle, Dec 8) ----------
   The core structure: Job → work category → checklist.
   - A board task is one job + one category ("1084 deck fabrication" = 1084DT · Fabrication). Its "What needs doing"
     lines are the checklist - they track progress, they have no timers.
   - People punch into the task (= job + category). Every punch row also gets gvc_punches.cat (set by the database
     trigger gvc_punch_cat, same rules as catGuess below), so hours roll up by person, day, job and category.
   - Assigning a task (Kyle's board) never starts a clock; Start/Stop does. Stop stops right away, then asks
     "What did you work on?" (optional quick picks from the checklist + a note).
   Old tasks without a category get one from their name (catGuess); old punches keep their task names. */
(()=>{
const CATS=[
  {k:"recv",  t:"Receiving",       c:"#22c3e6", d:"Count orders, check shortages, unload material"},
  {k:"prep",  t:"Material prep",   c:"#c9a46a", d:"Saw cut, drill, deburr, bevel, bending"},
  {k:"fab",   t:"Fabrication",     c:"#ff8a2a", d:"Build and weld - headache rack, subframe, apron, boxes"},
  {k:"paint", t:"Paint",           c:"#e04fa0", d:"Prep, send to paint, pick up from paint, touch-ups"},
  {k:"asm",   t:"Assembly",        c:"#3ad06b", d:"Install parts, hydraulics, wiring, fit-up, final checks"},
  {k:"ship",  t:"Shipping",        c:"#2f8ff0", d:"Delivery prep, loading, paperwork, handover"},
  {k:"shop",  t:"Shop / overhead", c:"#8a9099", d:"Cleanup, maintenance, no customer job"},
  {k:"office",t:"Office / design", c:"#9b4dff", d:"Drawings, models, ordering, quotes"}];
const BYK={}; CATS.forEach(c=>BYK[c.k]=c);
/* same rules as the database trigger gvc_punch_cat - keep them in step */
function catGuess(name,job){
  const n=String(name||"").toLowerCase();
  if(/\bpaint|primer|blast|powder ?coat/.test(n)) return "paint";
  if(/\bcount|receiv|unload|pick ?up|pickup|delivery from/.test(n)) return "recv";
  if(/\bsaw|cut list|cut material|\bcut\b|\bbend|bending|drill|deburr|bevel|plasma|shear|material prep/.test(n)) return "prep";
  if(/assembl|install|wiring|hydraulic|plumb|final check/.test(n)) return "asm";
  if(/\bship|deliver|loading|handover|load the truck/.test(n)) return "ship";
  if(/design|drawing|model|\bdxf|quote|office|email|order parts|ordering/.test(n)) return "office";
  if(/clean|sweep|maintenance|shop improvement|inventory|organi[sz]e/.test(n)) return "shop";
  if(job&&(job.ongoing||job.id==="inventory"||/^dec-shop|shop-/.test(job.id||""))) return "shop";
  return "fab";
}
const catOf=(a,job)=>(a&&a.cat&&BYK[a.cat])?a.cat:catGuess(a&&a.name,job);
window.GVC_CATS=CATS;
window.gvcCat={list:CATS,by:k=>BYK[k]||null,of:catOf,guess:catGuess,label:k=>(BYK[k]||{}).t||"",color:k=>(BYK[k]||{}).c||"#8a9099"};
})();
