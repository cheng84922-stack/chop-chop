const BUILD='2026-12-30-v25';
const C='chopchop-'+BUILD;
const PRECACHE=['./','./index.html','./manifest.webmanifest','./icon.svg','./map-lib.js?v='+BUILD,'./map.css?v='+BUILD];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(PRECACHE)).catch(err=>caches.delete(C).then(()=>{throw err})));});
self.addEventListener('activate',e=>e.waitUntil(caches.open(C).then(c=>c.keys()).then(keys=>{if(keys.length>=PRECACHE.length-1)return caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('chopchop-')&&k!==C).map(k=>caches.delete(k))));}).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('/snapshot.js')){
    e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r;}).catch(()=>hit);return hit||net;}));
    return;
  }
  e.respondWith(fetch(e.request).then(r=>{const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
