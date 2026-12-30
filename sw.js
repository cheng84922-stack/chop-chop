const BUILD='2026-12-30-v20';
const C='chopchop-'+BUILD;
const SNAP='chopchop-snapshot'; /* 快照獨立快取：不綁 BUILD，activate 不刪，離線保證 */
const PRECACHE=['./','./index.html','./manifest.webmanifest','./icon.svg','./map-lib.js?v='+BUILD,'./map.css?v='+BUILD];
self.addEventListener('install',e=>{
  /* precache 全部成功才算安裝完成；失敗刪掉半成品新快取，舊版繼續用 */
  e.waitUntil(caches.open(C).then(c=>c.addAll(PRECACHE)).catch(err=>caches.delete(C).then(()=>{throw err;})));
  /* 不自動 skipWaiting：操作中不強制 reload，由頁面提示更新 */
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  /* 先把舊快取裡的快照搬進獨立快取（保留原 key，暖快取才知道
     那是舊版、會換新版），再清舊快取；SNAP 永遠不刪。 */
  const snapCache=await caches.open(SNAP);
  if(!(await snapCache.match('./snapshot.js',{ignoreSearch:true}))){
    for(const k of await caches.keys()){
      if(k===SNAP)continue;
      const old=await caches.open(k);
      const req=(await old.keys()).find(r=>new URL(r.url).pathname.endsWith('/snapshot.js'));
      if(req){const hit=await old.match(req);if(hit){await snapCache.put(req,hit.clone());break;}}
    }
  }
  /* 清舊快取前先確認新 precache 完整；不完整就保留舊快取（可回滾） */
  const c=await caches.open(C);
  const hits=await Promise.all(PRECACHE.map(u=>c.match(u,{ignoreSearch:true})));
  if(hits.every(Boolean)){
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==C&&k!==SNAP&&k.indexOf('chopchop-')===0).map(k=>caches.delete(k)));
  }
  await clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('/snapshot.js')){
    e.respondWith(caches.open(SNAP).then(async c=>{
      const putFresh=async r=>{
        if(!r.ok)return r;
        const keys=await c.keys();
        await Promise.all(keys.filter(k=>k.url!==e.request.url&&new URL(k.url).pathname.endsWith('/snapshot.js')).map(k=>c.delete(k)));
        await c.put(e.request,r.clone());
        return r;
      };
      const hit=await c.match(e.request,{ignoreSearch:true});
      /* 暖快取用 reload：一定要抓網路新版換掉舊快照，不能回舊 hit */
      if(e.request.cache==='reload'||e.request.cache==='no-store'||e.request.cache==='no-cache'){
        try{return await putFresh(await fetch(e.request));}
        catch(err){if(hit)return hit;throw err;}
      }
      const net=fetch(e.request).then(putFresh).catch(()=>hit);
      return hit||net;
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
