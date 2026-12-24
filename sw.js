const scope=self.registration.scope;
const name='lvxu:'+new URL(scope).pathname+':', cacheName=name+'v1.2.4';
const assets=['./','./index.html','./manifest.webmanifest','./icon180.png','./icon192.png','./icon512.png'];
const urls=assets.map(p=>new URL(p,scope).href);
self.addEventListener('install', event=>event.waitUntil((async()=>{
 const store=await caches.open(cacheName);
 await store.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(name)&&k!==cacheName)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request, url=new URL(req.url);
 url.search='';url.hash='';
 if(req.method!=='GET'||!urls.includes(url.href))return;
 event.respondWith((async()=>{
 const cache=await caches.open(cacheName),saved=await cache.match(url.href,{ignoreVary:true});
 if(req.mode!=='navigate'&&saved)return saved;
 try{
 const response=await fetch(req);
 if(response.ok&&response.type==='basic'&&!response.redirected){
 if(!req.url.includes('?'))await cache.put(url.href,response.clone());
 return response
 }
 return saved||response
 }catch{return saved||Response.error()}
 })())
});
