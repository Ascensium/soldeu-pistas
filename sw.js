// Guarda el mapa en el teléfono para que abra sin cobertura.
const C='soldeu-v3-1';
const CORE=['./','index.html','data.js','route.js','plano.jpg','manifest.webmanifest','icon-180.png','icon-512.png','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const own=new URL(q.url).origin===location.origin;
  if(own){e.respondWith(new Promise(res=>{let done=false;const hit=caches.match(q,{ignoreSearch:true});
      const t=setTimeout(()=>hit.then(r=>{if(r&&!done){done=true;res(r)}}),2500);
      fetch(q).then(r=>{clearTimeout(t);if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(q,cp))}if(!done){done=true;res(r)}}).catch(()=>{clearTimeout(t);hit.then(r=>{if(!done){done=true;res(r||Response.error())}})})}))}
  else e.respondWith(caches.match(q).then(r=>r||fetch(q).then(n=>{const cp=n.clone();caches.open(C).then(c=>c.put(q,cp)).catch(()=>{});return n})))});
