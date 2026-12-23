const prefix='critical-thinking-',version=prefix+'__VERSION__'
const files=['./','./index.html','./data/lessons/lv0.js','./data/questions/set.js','./data/questions/bank.js','./data/questions/features.js','./practice.js','./manifest.webmanifest','./icon.svg','./192.png','./512.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(p=>new Request(p,{cache:'reload'})))
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{const c=await caches.open(version)
 return await c.match(e.request,{ignoreSearch:true})||fetch(e.request)})())
})

