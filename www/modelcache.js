/* ---------- 3D model cache (Kyle, Dec 10 2026: "is it possible not to download it each time") ----------
   window.gvcModelBytes(path, onProgress) -> ArrayBuffer of a file in the gvc-parts bucket (the whole-truck
   jobs/<job>/model/_assembly.glb files), kept on this phone / PC in the browser's Cache Storage.
     - Each open asks storage only for the file's version (a tiny list call). Same version as the saved copy ->
       opened from the device, no download. New version uploaded -> downloaded once, the old copy is thrown away.
     - Offline / storage unreachable -> the saved copy is used if there is one.
     - onProgress(loadedBytes, totalBytes, fromCache) for the "Downloading…" line.
   window.gvcModelCacheInfo() -> [{path, bytes}] and window.gvcModelCacheClear() for the More menu / debugging. */
(()=>{
const BUCKET="gvc-parts", CACHE="gvc-models-v1", ORIGIN="https://gvc-model-cache.local/";
const mem=new Map();   // path -> {ver, buf} for this session
const hasCaches=()=>{ try{ return typeof caches!=="undefined"&&!!caches.open; }catch(e){ return false; } };
const keyOf=(path,ver)=>ORIGIN+encodeURIComponent(path)+"?v="+encodeURIComponent(ver||"0");
const pathOf=url=>{ try{ return decodeURIComponent(new URL(url).pathname.slice(1)); }catch(e){ return ""; } };

async function versionOf(path){
  const i=path.lastIndexOf("/"), dir=path.slice(0,i), name=path.slice(i+1);
  const r=await sb.storage.from(BUCKET).list(dir,{search:name,limit:100});
  if(r.error) throw r.error;
  const f=(r.data||[]).find(x=>x.name===name); if(!f) throw new Error("not found: "+path);
  const m=f.metadata||{};
  return [m.eTag||m.etag||"",f.updated_at||f.created_at||"",m.size||""].join("|");
}
async function cached(path){
  if(!hasCaches()) return [];
  const c=await caches.open(CACHE); const ks=await c.keys();
  return ks.filter(k=>pathOf(k.url)===path).map(k=>({req:k,ver:new URL(k.url).searchParams.get("v")}));
}
async function download(path,onProgress){
  const s=await sb.storage.from(BUCKET).createSignedUrl(path,60*30);
  if(s.error||!s.data||!s.data.signedUrl) throw s.error||new Error("Couldn't get a download link");
  const res=await fetch(s.data.signedUrl);
  if(!res.ok) throw new Error(res.status+" "+res.statusText);
  const total=+res.headers.get("content-length")||0;
  if(!res.body||!res.body.getReader){ const b=await res.arrayBuffer(); onProgress&&onProgress(b.byteLength,b.byteLength,false); return b; }
  const rd=res.body.getReader(), parts=[]; let got=0;
  for(;;){ const {done,value}=await rd.read(); if(done) break; parts.push(value); got+=value.length; onProgress&&onProgress(got,total,false); }
  const out=new Uint8Array(got); let o=0; parts.forEach(p=>{ out.set(p,o); o+=p.length; });
  return out.buffer;
}
async function gvcModelBytes(path,onProgress){
  let ver=null;
  try{ ver=await versionOf(path); }catch(e){
    // offline or storage down: use whatever copy is saved
    const m=mem.get(path); if(m){ onProgress&&onProgress(m.buf.byteLength,m.buf.byteLength,true); return m.buf; }
    const have=await cached(path).catch(()=>[]);
    if(have.length){ const c=await caches.open(CACHE); const r=await c.match(have[0].req); if(r){ const b=await r.arrayBuffer(); onProgress&&onProgress(b.byteLength,b.byteLength,true); return b; } }
    throw e;
  }
  const m=mem.get(path); if(m&&m.ver===ver){ onProgress&&onProgress(m.buf.byteLength,m.buf.byteLength,true); return m.buf; }
  if(hasCaches()){
    try{ const c=await caches.open(CACHE); const r=await c.match(keyOf(path,ver));
      if(r){ const b=await r.arrayBuffer(); mem.set(path,{ver,buf:b}); onProgress&&onProgress(b.byteLength,b.byteLength,true); return b; } }catch(e){}
  }
  const b=await download(path,onProgress);
  mem.set(path,{ver,buf:b});
  if(hasCaches()){
    try{ const c=await caches.open(CACHE);
      for(const o of await cached(path)) if(o.ver!==ver) await c.delete(o.req);   // older versions of this file
      await c.put(keyOf(path,ver),new Response(b,{headers:{"content-type":"model/gltf-binary","content-length":String(b.byteLength)}}));
      if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});
    }catch(e){ /* full or not allowed - it still opens, just downloads again next time */ }
  }
  return b;
}
window.gvcModelBytes=gvcModelBytes;
window.gvcModelCacheInfo=async()=>{ if(!hasCaches()) return []; const c=await caches.open(CACHE); const out=[];
  for(const k of await c.keys()){ const r=await c.match(k); out.push({path:pathOf(k.url),bytes:r?+(r.headers.get("content-length")||0):0}); } return out; };
window.gvcModelCacheClear=async()=>{ mem.clear(); if(hasCaches()) await caches.delete(CACHE); };
})();
