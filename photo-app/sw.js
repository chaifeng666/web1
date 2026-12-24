const C='photo-v3',F=['./','index.html','app.js','manifest.json','icon-180.png','icon-512.png','tf.min.js','coco-ssd.min.js','model/model.json',...[1,2,3,4,5].map(i=>'model/group1-shard'+i+'of5')];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('photo-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
