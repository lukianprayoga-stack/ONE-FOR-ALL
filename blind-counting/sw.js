const CACHE='bcapp-v55';
const SHELL=['./','./index.html','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/favicon-32.png','./icons/apple-touch-icon.png','../shared/babc.js?v=6','../shared/kas.js?v=1','../shared/budget.js?v=1','../shared/promo.js?v=4','../shared/lembur.js?v=1','../shared/na.js?v=1','../shared/harga.js?v=1','../shared/iklan.js?v=1'];
const XLSX_URL='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
const QR_URL='https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
// halaman & manifest selalu diambil terbaru (tanpa cache browser); salinan hanya dipakai saat offline
const SEGAR=u=>u.origin===location.origin&&(/\/(index\.html|manifest\.json)?$/.test(u.pathname));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(x=>c.add(new Request(x,{cache:'reload'})).catch(()=>null))).then(()=>c.add(XLSX_URL).catch(()=>{}))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^bcapp-/.test(x)&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(r.mode==='navigate'||SEGAR(u)){e.respondWith(fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'})).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
 if(u.origin===location.origin||r.url===XLSX_URL||r.url===QR_URL){e.respondWith(caches.match(r).then(m=>{const net=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res});if(m){e.waitUntil(net.catch(()=>{}));return m}return net}))}
});
