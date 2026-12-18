const V='smb-guides-color-1218',F=["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "overlays/01-front-open.webp", "overlays/02-left-front-corner.webp", "overlays/03-right-front-corner.webp", "overlays/04-back.webp", "overlays/05-inside-floor.webp", "overlays/06-inside-door-header.webp", "overlays/07-spot-on-lot.webp", "overlays/08-inside-toward-door.webp", "overlays/09-loft.webp", "overlays/10-porch.webp"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put('index.html',c));return r}).catch(()=>caches.match('index.html')));return}
 e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request)))});
