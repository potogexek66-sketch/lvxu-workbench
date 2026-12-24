const scope=self.registration.scope;
const name='lvxu:'+new URL(scope).pathname+':', cacheName=name+'v1.3.1';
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
// Serve an inline calendar response from this device only. No case data goes into a URL or a cache.
const tickets=new Map(),calendarBase=new URL('./lvxu-',scope).href;
self.addEventListener('message',event=>{
 const m=event.data,client=event.source;
 if(!client||!client.url.startsWith(scope)||!m||!/^[0-9a-f-]{36}$/i.test(m.ticket||''))return;
 const url=calendarBase+m.ticket+'.ics';
 if(m.action==='release-calendar'){
  const item=tickets.get(url);
  if(item?.owner===client.id)item.release();
  return;
 }
 if(m.action!=='prepare-calendar'||!event.ports[0]||typeof m.ics!=='string'||!m.ics.startsWith('BEGIN:VCALENDAR\r\n')||tickets.has(url))return;
 event.waitUntil(new Promise(resolve=>{
  const release=()=>{clearTimeout(timer);tickets.delete(url);resolve()};
  const timer=setTimeout(release,60000);
  tickets.set(url,{owner:client.id,ics:m.ics,release});
  event.ports[0].postMessage('ready')
 }))
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(calendarBase)||!req.url.endsWith('.ics'))return;
 const item=tickets.get(req.url);
 if(!item){
  event.respondWith(new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><p>预览已过期，请返回律序重新打开日历。</p><a href="./">返回律序</a>',{status:410,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));return
 }
 event.respondWith(new Response(item.ics,{headers:{
  'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'inline; filename="lvxu.ics"',
  'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'
 }}))
});
