// Service worker: lets the handbook open without a connection.
// Pages and scripts: network first (so updates show up), cache when offline. Fonts and chart library: cache first.
const V='wb-v1',PRE=['./','index.html','config.js','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(PRE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(/(^|\.)script\.google(usercontent)?\.com$/.test(u.hostname))return; // never touch the data API
  const same=u.origin===location.origin,cdn=/(fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare)\.com$/.test(u.hostname);
  if(!same&&!cdn)return;
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    if(cdn&&hit)return hit;
    try{
      const net=await Promise.race([fetch(r,{cache:'no-cache'}),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),4000))]);
      if(net&&(net.ok||net.type==='opaque'))c.put(r,net.clone());
      return net;
    }catch(err){return hit||(r.mode==='navigate'?c.match('index.html'):Response.error())}
  }));
});
