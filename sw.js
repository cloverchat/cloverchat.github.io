/* CloverChat service worker: بيخلي الموقع يفتح من غير نت */
const CACHE="cloverchat-20261213-53";
/* كاش صور منفصل وثابت الإصدار: صورة نزلت مرة مش بتتنزّل تاني، والكاش محدود العدد */
const IMG_CACHE="cloverchat-img-v1";
const IMG_MAX=160;
const SHELL=["./","./index.html","./index.css?v=20261213-53","./index.js?v=20261213-53","./store.js?v=20261213-53","./assets/images/cloverchat.webp","./assets/fonts/Tajawal-Regular.ttf","./assets/fonts/Tajawal-Bold.ttf","./assets/fonts/Tajawal-ExtraBold.ttf"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>null)))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function trimImages(){
  caches.open(IMG_CACHE).then(c=>c.keys().then(keys=>{
    if(keys.length<=IMG_MAX)return;
    return Promise.all(keys.slice(0,keys.length-IMG_MAX).map(k=>c.delete(k)));
  })).catch(()=>null);
}
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  /* أي صورة، من أي موقع: من الكاش الأول، والشبكة بس لو مش موجودة */
  const looksImage=req.destination==="image"||/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(url.pathname);
  if(looksImage){
    e.respondWith(caches.open(IMG_CACHE).then(c=>c.match(req).then(hit=>{
      if(hit)return hit;
      return fetch(req).then(res=>{
        if(res&&(res.ok||res.type==="opaque")){const copy=res.clone();c.put(req,copy).then(trimImages).catch(()=>null);}
        return res;
      });
    })).catch(()=>fetch(req)));
    return;
  }
  if(url.origin!==location.origin)return;
  const isDoc=req.mode==="navigate"||(req.headers.get("accept")||"").includes("text/html");
  if(isDoc){
    e.respondWith(fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put("./index.html",c));return res;}).catch(()=>caches.match("./index.html",{ignoreSearch:true})));
    return;
  }
  /* مطابقة بالظبط بالـ?v= بتاعها، عشان النسخة الجديدة ما تتسابش من الكاش القديم */
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c));return res;})));
});
/* ضغط على الإشعار: بنفتح المحادثة اللي جواه */
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const chatId=(e.notification.data&&e.notification.data.chatId)||"";
  const target="./"+(chatId?("#chat/"+encodeURIComponent(chatId)):"");
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const client of list){
      if(client.url.indexOf(location.origin)===0){
        client.postMessage({type:"open-chat",chatId:chatId});
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
