/* Offline cache for the installed (home-screen) app. Network first so updates arrive; cache when offline. */
const CACHE='star-diary-v4';
const CORE=['./','./index.html','./cockpit.css','./app.js','./scene.js','./friends.js','./astronomy.js','./vendor/three.min.js','./assets/stars.js','./assets/textures.js','./assets/earth-texture.js','./assets/planet-textures2.js','./assets/solar-data.js','./assets/fonts/Jua-Regular.ttf','./manifest.webmanifest','./assets/icons/icon-192.png','./assets/icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.concat(self.EXTRA||[])).catch(()=>{})));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy));}return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));});
