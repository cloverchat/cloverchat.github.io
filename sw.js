/* CloverChat service worker: بيخلي الموقع يفتح من غير نت */
/* نفس الخدمة بتحمّل مكتبة الإشعارات: توكن الدفع بيتعلّق بالخدمة دي، فلو سجّلنا
 عامل تاني على نفس النطاق كان بيشيل الموقع من الأوفلاين والعكس. */
try{
 importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js","https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js");
}catch(e){}

const CACHE="cloverchat-20261227-3";
/* كاش صور منفصل وثابت الإصدار: صورة نزلت مرة مش بتتنزّل تاني، والكاش محدود العدد */
const IMG_CACHE="cloverchat-img-v1";
const IMG_MAX=160;
const LOGO="https://cloverchat.github.io/assets/images/cloverchat.webp";
/* رقم النسخة بييجي من نفس الرابط اللي الصفحة بتحمّل بيه الـ sw، فمستحيل يتفرّقوا:
 لو الـ sw اتسجّل بـ ?v=136 يبقى الكاش بيحفظ ملفات 136 بالظبط. */
const V=(()=>{try{return (new URL(self.location.href)).searchParams.get("v")||"";}catch(e){return "";}})();
const withV=u=>V?(u+"?v="+V):u;
/* الشيل بيتحفظ بعناوينه الحقيقية: بنقرا index.html نفسه ونطلع منه ?v= اللي
   الصفحة بتطلبه فعلاً. قبل كده القائمة كانت بتبني عناوين بإصدار الـsw
   (?v=20261220-520) بينما الصفحة بتطلب ?v=20261227-56، فالشيل كان بيتنزّل
   مرتين في أول زيارة (~240 كيلو زيادة) والنسخة الصح مكانت بتتحفظ أصلاً. */
const SHELL_FIXED=["./index.html","./assets/images/cloverchat.webp","./assets/fonts/Tajawal-Regular.woff2","./assets/fonts/Tajawal-Bold.woff2","./assets/fonts/Tajawal-ExtraBold.woff2"];
async function shellUrls(cache){
 const urls=SHELL_FIXED.slice();
 try{
  const res=await fetch("./index.html",{cache:"no-store"});
  const html=await res.text();
  cache.put("./index.html",new Response(html,{headers:{"content-type":"text/html; charset=utf-8"}})).catch(()=>null);
  const re=/(?:href|src)="\.?\/?([^":]+\.(?:css|js))(\?[^"]*)?"/g;
  let m;
  while((m=re.exec(html))){
   const u="./"+m[1]+(m[2]||"");
   if(urls.indexOf(u)<0)urls.push(u);
  }
 }catch(e){}
 return urls;
}
self.addEventListener("install",e=>{
 e.waitUntil(caches.open(CACHE).then(async c=>{
  const urls=await shellUrls(c);
  await Promise.all(urls.map(u=>c.add(u).catch(()=>null)));
 }).then(()=>self.skipWaiting()));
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
 /* الكاش بيتكتب للصفحة الرئيسية بس: قبل كده أي صفحة تتفتح (زي privacy.html)
 كانت بتتحفظ مكان index.html، فالموقع أوفلاين كان بيفتح صفحة الخصوصية. */
 const isAppPage=url.pathname==="/"||url.pathname==="/index.html"||url.pathname.endsWith("/index.html");
 e.respondWith(fetch(req).then(res=>{
 if(isAppPage){const c=res.clone();caches.open(CACHE).then(x=>x.put("./index.html",c));}
 return res;
 }).catch(()=>caches.match("./index.html",{ignoreSearch:true})));
 return;
 }
 /* مطابقة بالظبط بالـ?v= بتاعها، عشان النسخة الجديدة ما تتسابش من الكاش القديم */
 e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c));return res;})));
});
/* ضغط على الإشعار: بنفتح المحادثة اللي جواه */
self.addEventListener("notificationclick",e=>{
 e.notification.close();
 const chatId=(e.notification.data&&e.notification.data.chatId)||"";
 const action=e.action||"";
 const target="./"+(chatId?("#chat/"+encodeURIComponent(chatId)):"");
 /* الضغط بيقفل كل إشعارات المحادثة دي، زي التطبيق */
 e.waitUntil((async()=>{
 try{
 if(self.registration&&self.registration.getNotifications){
 const list=await self.registration.getNotifications();
 list.forEach(n=>{const t=String((n&&n.tag)||"");if(t===chatId||t.indexOf(chatId+"#")===0)n.close();});
 }
 }catch(err){}
 const list=await self.clients.matchAll({type:"window",includeUncontrolled:true});
 for(const client of list){
 if(client.url.indexOf(location.origin)===0){
 client.postMessage({type:action==="read"?"mark-read":"open-chat",chatId:chatId});
 return action==="read"?undefined:client.focus();
 }
 }
 return action==="read"?undefined:self.clients.openWindow(target);
 })());
});

/* ===== إشعارات فايربيز والبريد مقفول ===== */
try{
 if(self.firebase&&firebase.messaging){
 firebase.initializeApp({
 apiKey:"AIzaSyCMkymWe_AEfY9X09UC-jnCN85zfCLU2h0",
 authDomain:"alamchat1.firebaseapp.com",
 databaseURL:"https://alamchat1-default-rtdb.firebaseio.com",
 projectId:"alamchat1",
 messagingSenderId:"165465387126",
 appId:"1:165465387126:web:74f4e993aad07bae8f2f57"
 });
 firebase.messaging().onBackgroundMessage(payload=>{
 const n=(payload&&payload.notification)||{};
 const d=(payload&&payload.data)||{};
 self.registration.showNotification(n.title||"رسالة جديدة",{
 body:n.body||"",
 icon:d.photo||LOGO,
 badge:LOGO,
 tag:(d.chatId||"cloverchat")+"#"+(d.mid||Date.now()),
 data:{chatId:d.chatId||"",peer:d.peer||""},
 actions:[{action:"read",title:"تمييز كمقروءة"}]
 });
 });
 }
}catch(e){}
