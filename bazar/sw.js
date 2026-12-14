const CACHE='bazar-v1';
const SHELL=['./','./index.html','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/favicon-32.png','./icons/apple-touch-icon.png'];
const LIB=['https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js'];
// halaman selalu diambil terbaru; salinan hanya dipakai saat offline. Server (script.google.com) tidak pernah disimpan.
const SEGAR=u=>u.origin===location.origin&&/\/(index\.html|manifest\.json)?$/.test(u.pathname);
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(x=>c.add(new Request(x,{cache:'reload'})).catch(()=>null)).concat(LIB.map(x=>c.add(x).catch(()=>null))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^bazar-/.test(x)&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(r.mode==='navigate'||SEGAR(u)){e.respondWith(fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'})).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));return}
 const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 if((u.origin===location.origin&&u.pathname.includes('/bazar/'))||LIB.includes(r.url)||font){e.respondWith(caches.match(r).then(m=>{const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res});if(m){e.waitUntil(net.catch(()=>{}));return m}return net}))}
});
