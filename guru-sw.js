// Menyimpan aplikasi guru di perangkat supaya bisa dibuka tanpa internet
const N='m15-guru-1',F=['guru.html','guru-manifest.json','guru-192.png','guru-512.png','pengaturan.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('m15-guru')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;let f=u.pathname.split('/').pop();if(f==='guru')f='guru.html';if(!F.includes(f))return;
const baru=caches.open(N).then(async c=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)return r;const l=await c.match(f),a=l&&await l.text(),b=await r.clone().text();await c.put(f,r.clone());if(l&&a!==b&&/html|js$/.test(f))for(const x of await self.clients.matchAll())x.postMessage('baru');return r});
e.waitUntil(baru.catch(()=>{}));e.respondWith(caches.open(N).then(c=>c.match(f)).then(r=>r||baru))});
