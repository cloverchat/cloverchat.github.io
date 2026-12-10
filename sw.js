/* CloverChat service worker: بيخلي الموقع يفتح من غير نت */
const CACHE="cloverchat-20261210-16";
const SHELL=["./","./index.html","./index.css?v=20261210-16","./index.js?v=20261210-16","./store.js?v=20261210-16","./assets/images/cloverchat.webp"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>null)))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  const isDoc=req.mode==="navigate"||(req.headers.get("accept")||"").includes("text/html");
  if(isDoc){
    e.respondWith(fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put("./index.html",c));return res;}).catch(()=>caches.match("./index.html",{ignoreSearch:true})));
    return;
  }
  /* مطابقة بالظبط بالـ?v= بتاعها، عشان النسخة الجديدة ما تتسابش من الكاش القديم */
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c));return res;})));
});
