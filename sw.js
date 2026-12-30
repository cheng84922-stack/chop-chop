const BUILD='2026-12-30-v17';
const C='chopchop-'+BUILD;
const PRECACHE=['./','./index.html','./manifest.webmanifest','./icon.svg','./map-lib.js?v='+BUILD,'./map.css?v='+BUILD];
self.addEventListener('install',e=>{
  /* precache 全部成功才算安裝完成；失敗刪掉半成品新快取，舊版繼續用 */
  e.waitUntil(caches.open(C).then(c=>c.addAll(PRECACHE)).catch(err=>caches.delete(C).then(()=>{throw err;})));
  /* 不自動 skipWaiting：操作中不強制 reload，由頁面提示更新 */
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  /* 清舊快取前先確認新 precache 完整；不完整就保留舊快取（可回滾） */
  const c=await caches.open(C);
  const hits=await Promise.all(PRECACHE.map(u=>c.match(u,{ignoreSearch:true})));
  if(hits.every(Boolean)){
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==C&&k.indexOf('chopchop-')===0).map(k=>caches.delete(k)));
  }
  await clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('/snapshot.js')){
    e.respondWith(caches.open(C).then(async c=>{
      const hit=await c.match(e.request,{ignoreSearch:true});
      const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
      return hit||net;
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
