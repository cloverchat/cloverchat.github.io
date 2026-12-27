/* نسخة التطبيق اللي الموقع بيعرضها لو مفيش update.json: من شجرة التطبيق
   (app/apktool.yml: versionName 6.05، versionCode 325) */
var APP_VER="5.96",APP_BUILD="316";
"use strict";
/* CloverChat — Firebase Compat 8.10.1 */
firebase.initializeApp({
  apiKey:"AIzaSyABGafeXJFbW3ARrU6MJ7MNhsfj4ML-k-Y",
  authDomain:"alamchat1.firebaseapp.com",
  projectId:"alamchat1",
  databaseURL:"https://alamchat1-default-rtdb.firebaseio.com",
  messagingSenderId:"165465387126",
  appId:"1:165465387126:web:74f4e993aad07bae8f2f57"
});
/* جلسة لكل حساب على المتصفح: الحساب الشغال بيشتغل على تطبيق فايربيز بتاعه هو،
   لأن كل قراءة وكتابة في القواعد مربوطة بـ request.auth.uid. الحساب الأول على التطبيق
   الافتراضي والتاني على تطبيق cc-alt، والتبديل = إعادة تحميل على تطبيق الحساب المطلوب. */
const ACCT_KEY="cc_accounts",ALT_NAME="cc-alt",ACTIVE_INST_KEY="cc_active_inst";
/* حساب واحد بس على الموقع: مفيش تطبيق فايربيز تاني ولا تبديل بينهم */
function activeInstName(){return "default";}
function setActiveInst(inst){try{inst==="alt"?localStorage.setItem(ACTIVE_INST_KEY,"alt"):localStorage.removeItem(ACTIVE_INST_KEY);}catch(e){}}
function altApp(){
 try{
  if(!window.__ccAltApp){
   window.__ccAltApp=firebase.initializeApp(firebase.app().options,ALT_NAME);
   try{window.__ccAltApp.firestore().enablePersistence({synchronizeTabs:true}).catch(e=>console.warn("alt offline cache unavailable",e));}catch(e){}
  }
  return window.__ccAltApp;
 }catch(e){console.warn("alt app",e);return null;}
}
function appOf(inst){return inst==="alt"?(altApp()||firebase.app()):firebase.app();}
const ACTIVE_INST=activeInstName(),ACTIVE_APP=appOf(ACTIVE_INST);
/* أوفلاين: Firestore بيحفظ الرسايل على الجهاز، فالتطبيق بيفتح من غير نت ويعرض اللي متحفظ،
   وأي رسالة تتكتب أوفلاين بتتقفل في طابور وتروح لوحدها أول ما النت يرجع. */
try{
  ACTIVE_APP.firestore().enablePersistence({synchronizeTabs:true}).catch(e=>console.warn("offline cache unavailable",e));
}catch(e){console.warn("offline cache threw",e);}
let phone="",telegramRequestId="",phoneLinkRequestId="";
const auth=ACTIVE_APP.auth(),db=(window.storeFor?window.storeFor(ACTIVE_APP):window.store),$=id=>document.getElementById(id);
/* البرستنس مرة واحدة عند التحميل، مش على زرار الدخول: أي await قبل البوب-أب
   بيلغي إيماءة الضغط والمتصفح يمنع النافذة، والنتيجة إن الزرار ما يعملش حاجة */
try{auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(()=>{});}catch(e){}
const WORKER="https://still-frost-fc39.eldinalam91.workers.dev";
const NOAV="https://i.imgur.com/HeIi0wU.png";
/* زي التطبيق (UiKt.initialsOf + Avatars.letter): لو مفيش صورة، دايرة خضرا فيها أول حرف من الاسم */
/* دايرة الحرف زي التطبيق بالحرف (AvatarFill.java): أول حرف أو رقم في الاسم، كبير،
   واللون من نفس الستة ألوان اللي التطبيق بيختار منها بنفس طريقة hashCode بتاعته */
const AV_PALETTE=["#2fb98a","#3aa0c9","#7b6cd9","#c9822f","#c05a8a","#4aa96c"];
function avInitial(name){
 const s=String(name==null?"":name).trim();
 for(let i=0;i<s.length;i++){const ch=s[i];if(/[\p{L}\p{N}]/u.test(ch))return ch.toUpperCase();}
 return "?";
}
function javaHash(str){
 let h=0;for(let i=0;i<str.length;i++){h=(Math.imul(31,h)+str.charCodeAt(i))|0;}
 return h;
}
function avColor(name){
 const k=avInitial(name);
 return AV_PALETTE[Math.abs(javaHash(k))%AV_PALETTE.length];
}
function initialAvatar(name,size){
 const ch=avInitial(name).replace(/[<&>]/g,"");
 const px=Math.max(24,Number(size)||64);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+px+'"><circle cx="'+(px/2)+'" cy="'+(px/2)+'" r="'+(px/2)+'" fill="'+avColor(name)+'"/><text x="50%" y="50%" dy=".35em" font-size="'+Math.round(px*0.44)+'" font-family="Tajawal,Arial,sans-serif" font-weight="700" fill="#04241a" text-anchor="middle">'+ch+'</text></svg>';
 return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
const LOGO="https://cloverchat.github.io/assets/images/cloverchat.webp";
/* العلامتين المرسومتين زي التطبيق: شرارة الذكاء وقلم الشات العام (نفس مسارات التطبيق) */
const TS=()=>Date.now();
let me=null,prof=null,peer=null,cur=null,msgRef=null,listRef=null;
const VAPID="BEkX4N0YIdb_AlzQr1ped8Vk1a2bs4jMbUjEUJwFjnxJv4c3x7P8128WjieKDrkn73QKj_V7QRxslkcFo4ya4TU";
const PUSH_BASE="https://cloverchat-push.eldinalam91.workers.dev";
/* وركر الهاندأوف لوحده: ده اللي بيصدر الكود مرة واحدة، ومش نفس وركر الإشعارات */
const HANDOFF_BASE="https://cloverchat-handoff.eldinalam91.workers.dev";
const cache=Object.create(null),profileRefs=Object.create(null);
let myPhone="",newPhoto=null,lp="",sending=false,bootUid=null;
let aiMode=false,aiHistory=[],aiMsgs=[],replyTarget=null;
/* محادثة الـ AI محفوظة على الجهاز: بتترسم من التخزين على طول، والتحديث في الخلفية */
function aiCacheKey(){return me&&me.uid?("cc_ai_v1_"+me.uid):"";}
function aiCacheSave(){try{const k=aiCacheKey();if(k)localStorage.setItem(k,JSON.stringify(aiMsgs.slice(-300)));}catch(e){}}
function aiCacheLoad(){try{const k=aiCacheKey();if(!k)return[];const v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[];}catch(e){return[];}}
/* رقم التليجرام: آخر حالة معروفة بتتحفظ على الجهاز لكل حساب، عشان صف الحسابات
   يرسم صح من أول لحظة والتحديث يجري في الخلفية من غير ما الصف يفضل فاضي أو متأخر */
function phoneCacheKey(uid){return uid?("cc_phone_v1_"+uid):"";}
function phoneCached(uid){try{const k=phoneCacheKey(uid);return k?(localStorage.getItem(k)||""):"";}catch(e){return"";}}
function phoneRemember(uid,v){try{const k=phoneCacheKey(uid);if(!k)return;if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);}catch(e){}}
function clearReply(){
 replyTarget=null;
 const preview=$("replyPreview");
 if(preview)preview.hidden=true;
}
let chatOpenToken=0,listRenderToken=0;

/* نفس ستايل نوافذ التطبيق (v131): سطح #192b31، زاوية 20، خط رقيق، Tajawal،
   الزرار الأساسي بلون الـaccent والباقي muted — بدل confirm() بتاع المتصفح */
function ccDialog(opts){
 const o=opts||{};
 return new Promise(resolve=>{
  const overlay=document.createElement("div");
  overlay.className="cc-dialog-overlay";
  const card=document.createElement("div");
  card.className="cc-dialog";
  card.setAttribute("role","dialog");
  card.setAttribute("aria-modal","true");
  if(o.title){
   const t=document.createElement("b");
   t.className="cc-dialog-title";
   t.textContent=o.title;
   card.append(t);
  }
  if(Array.isArray(o.lines)&&o.lines.length){
   const ul=document.createElement("ul");
   ul.className="cc-dialog-list";
   o.lines.forEach(line=>{
    const li=document.createElement("li");
    li.textContent=String(line||"");
    ul.append(li);
   });
   card.append(ul);
  }
  const msg=document.createElement("p");
  msg.className="cc-dialog-text";
  msg.textContent=o.text||"";
  if(!o.text)msg.hidden=true;
  const actions=document.createElement("div");
  actions.className="cc-dialog-actions";
  let closed=false;
  const done=v=>{
   if(closed)return;
   closed=true;
   document.removeEventListener("keydown",onKey,true);
   overlay.remove();
   resolve(v);
  };
  const cancel=document.createElement("button");
  cancel.type="button";
  cancel.className="cc-dialog-btn cancel";
  cancel.textContent=o.cancel||"إلغاء";
  cancel.onclick=()=>done(false);
  const ok=document.createElement("button");
  ok.type="button";
  ok.className="cc-dialog-btn primary";
  ok.textContent=o.confirm||"تم";
  ok.onclick=()=>done(true);
  const onKey=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();done(false);}};
  document.addEventListener("keydown",onKey,true);
  overlay.addEventListener("click",e=>{if(e.target===overlay)done(false);});
  /* التطبيق بيحط زرار التأكيد على اليمين و«إلغاء» على الشمال؛ الاختيار ده للمكالمات اللي عايزة الترتيب دا */
  if(o.okFirst)actions.append(ok,cancel);else actions.append(cancel,ok);
  if(o.cancel===false)cancel.hidden=true;
  card.append(msg,actions);
  overlay.append(card);
  document.body.append(overlay);
  try{ok.focus();}catch(e){}
 });
}
/* قائمة إجراءات الرسالة (رد / حذف) بنفس شكل نافذة التطبيق، بتظهر بالضغط المطوّل */
function ccActions(items){
 const list=items||[];
 return new Promise(resolve=>{
  const overlay=document.createElement("div");
  overlay.className="cc-dialog-overlay";
  const card=document.createElement("div");
  card.className="cc-dialog";
  card.setAttribute("role","dialog");
  card.setAttribute("aria-modal","true");
  const box=document.createElement("div");
  box.className="cc-dialog-items";
  let closed=false;
  const done=v=>{
   if(closed)return;
   closed=true;
   document.removeEventListener("keydown",onKey,true);
   overlay.remove();
   resolve(v);
  };
  const onKey=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();done(null);}};
  document.addEventListener("keydown",onKey,true);
  overlay.addEventListener("click",e=>{if(e.target===overlay)done(null);});
  list.forEach(it=>{
   const b=document.createElement("button");
   b.type="button";
   b.className="cc-dialog-item"+(it.danger?" danger":"");
   b.textContent=it.label;
   b.onclick=()=>done(it.value);
   box.append(b);
  });
  card.append(box);
  overlay.append(card);
  document.body.append(overlay);
  try{box.firstChild&&box.firstChild.focus();}catch(e){}
 });
}
/* ضغط مطوّل = ٥٠٠ مللي بدون سحب، زي التطبيق */
function bindLongPress(el,handler){
 let timer=0,start=null;
 el.addEventListener("pointerdown",e=>{
  if(e.target.closest("a,button"))return;
  start={x:e.clientX,y:e.clientY};
  if(timer)clearTimeout(timer);
  timer=setTimeout(()=>{timer=0;start=null;handler();},500);
 });
 el.addEventListener("pointermove",e=>{
  if(!timer||!start)return;
  if(Math.abs(e.clientX-start.x)>10||Math.abs(e.clientY-start.y)>10){clearTimeout(timer);timer=0;}
 });
 const stop=()=>{if(timer){clearTimeout(timer);timer=0;}start=null;};
 el.addEventListener("pointerup",stop);
 el.addEventListener("pointercancel",stop);
}
/* أزرار الرسالة بتظهر للرسالة اللي اتعمل عليها ضغط مطوّل بس */
function showActionsFor(line){
 if(!line)return;
 document.querySelectorAll(".message-line.show-actions").forEach(l=>{if(l!==line)l.classList.remove("show-actions");});
 line.classList.add("show-actions");
}
function hideAllActions(){
 document.querySelectorAll(".message-line.show-actions").forEach(l=>l.classList.remove("show-actions"));
}
document.addEventListener("pointerdown",e=>{
 if(!e.target.closest(".message-line.show-actions"))hideAllActions();
},true);
/* إجراء الرسالة: رد دايمًا، وحذف لرسايلي أنا (أو لرسايل Clover AI) */
async function showMsgActions(m,key,line,isAi){
 if(!m)return;
 const mine=!!(me&&m.uid===me.uid);
 const items=[{label:"رد",value:"reply"}];
 if(key&&(isAi||mine))items.push({label:"حذف",value:"delete",danger:true});
 const pick=await ccActions(items);
 if(pick==="reply"){
  const text=isAi?String(m.content||""):String(m.text||"");
  replyTarget={id:key||"",uid:isAi?(mine?(me?.uid||""):"__ai"):(m.uid||""),name:isAi?(mine?(prof?.name||"أنت"):"Clover AI"):(m.name||"مستخدم"),text:text,image:m.image||""};
  $("replyName").textContent=replyTarget.name;
  $("replyText").textContent=replyTarget.text||(replyTarget.image?"📷 صورة":"رسالة");
  $("replyPreview").hidden=false;
 }else if(pick==="delete"&&key){
  deleteMessage(key,line);
 }
}
/* إصدار الموقع = رقم الـcache-buster اللي الصفحة حمّلت بيه index.js نفسه.
   قبل كده كان ثابت في الكود، فأول ما الـbuster يتغيّر الرقم بيفضل قديم والناس
   اللي قفلت النافذة مش بتشوف إشعار التحديث تاني. دلوقتي مستحيل يختلف عن المنشور. */
const SITE_VER=(function(){
 try{
  const cur=document.currentScript&&document.currentScript.src;
  if(cur){const m=/[?&]v=([^&]+)/.exec(cur);if(m)return m[1];}
  const list=document.getElementsByTagName("script");
  for(let i=0;i<list.length;i++){
   const src=list[i].src||"";
   if(src.indexOf("index.js")>=0){const m=/[?&]v=([^&]+)/.exec(src);if(m)return m[1];}
  }
 }catch(e){}
 return "0";
})();
function maybeShowUpdate(){
 try{
  const seen=localStorage.getItem("cc_seen_ver")||"";
  if(seen===SITE_VER)return;
  localStorage.setItem("cc_seen_ver",SITE_VER);
 }catch(e){}
}
/* صف التحديث زي التطبيق: أول ما تتنزّل نسخة جديدة من الموقع نقوله يحدّث */
function watchServiceWorkerUpdate(){
 if(!("serviceWorker" in navigator))return;
 const hadController=!!navigator.serviceWorker.controller;
 let shown=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(!hadController||shown)return;
  shown=true;
  const row=document.createElement("button");
  row.type="button";
  row.id="updateRow";
  row.className="update-row";
  row.textContent="فيه تحديث جديد — اضغط للتحديث";
  row.onclick=()=>{try{location.reload();}catch(e){}};
  document.body.append(row);
 });
}
function icons(){
 if(window.paintAppIcons)window.paintAppIcons();
}
/* أرقام عربية-هندية زي ما التطبيق بيرسمها على الشاشة (٦ مش 6) */
function appNum(v){return String(v).replace(/[0-9]/g,function(d){return "٠١٢٣٤٥٦٧٨٩"[+d];});}
/* رسالة الخطأ عربية زي باقي الموقع: نص فايربيز الإنجليزي ما بيتعرضش للمستخدم.
   الرسالة بتقول اللي حصل، ومش بتخفي إن فيه خطأ. */
function errCodeOf(e){return String((e&&(e.code||e.name))||"");}
function arabicError(e,fallback){
 const code=errCodeOf(e),msg=String((e&&e.message)||"");
 if(/auth\/(user-token-expired|invalid-credential|invalid-user-token|user-disabled|user-not-found|requires-recent-login|invalid-refresh-token|user-mismatch)/i.test(code))return "محتاج تسجيل دخول عشان تكمّل. سجّل دخولك وجرّب تاني.";
 if(code==="auth/network-request-failed"||(typeof navigator!=="undefined"&&navigator.onLine===false)||/network|offline|unavailable|timeout|failed to get/i.test(msg))return "النت قطع. جرّب تاني لما يرجع.";
 if(/permission-denied|permission_denied/i.test(code))return "الخادم رفض الطلب. جرّب تاني.";
 if(/quota|too many requests/i.test(msg))return "الخادم مشغول دلوقتي. جرّب تاني بعد شوية.";
 return fallback||"حصل خطأ. جرّب تاني.";
}
function toast(t){
 const e=$("toast");
 if(!e)return;
 e.textContent=String(t||"حدث خطأ");
 e.setAttribute("role","status");
 e.setAttribute("aria-live","polite");
 e.classList.add("show");
 clearTimeout(toast.t);
 toast.t=setTimeout(()=>e.classList.remove("show"),3500);
}
/* في وضع التطبيق (?app=1) الشاشة اللي بتقف في النص هي شاشة الرجوع للتطبيق،
   مش واجهة الموقع: boot بينادي show("app") فبينقلب لشاشة الرجوع طول ما الوضع شغال */
let appReturnPending=false,appChooserPending=false,appAutoFire=false;
function show(id){
 if(appReturnPending&&id==="app")id="appReturn";
 else if(appChooserPending&&id==="app")id="chooser";
 ["chooser","login","plink","setup","uname","app","appReturn"].forEach(s=>{
  const e=$(s);
  if(e)e.hidden=s!==id;
 });
}
async function api(path,body){
 const r=await fetch(WORKER+path,{
  method:"POST",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify(body)
 });
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(d.error||d.message||`خطأ اتصال (${r.status})`);
 return d;
}


/* Device contacts sync + Contacts Page */
let contactsSyncing=false;
const contactsKey=()=>me?"cloverchat_contacts_"+me.uid:null;
/* هل اتعملت مزامنة قبل كده؟ عشان نفرّق بين «لسه ما زامنتش» و«زامنت وما لقيتش حد» */
function contactsSynced(){try{return localStorage.getItem(contactsKey()+":synced")==="1";}catch(e){return false;}}
function contactsMarkSynced(){try{localStorage.setItem(contactsKey()+":synced","1");}catch(e){}}
function savedContacts(){
 try{return JSON.parse(localStorage.getItem(contactsKey())||"[]").filter(x=>x&&x.uid&&x.uid!==me?.uid);}
 catch{return [];}
}
function renderContacts(users,message){
 const status=$("contactsStatus"),box=$("contactsList");
 if(!status||!box)return;
 box.replaceChildren();
 users.forEach(user=>{
  const row=document.createElement("div");
  row.className="row";
  row.setAttribute("role","listitem");
  row.dataset.uid=user.uid;
  const avatar=document.createElement("img");
  avatar.className="av";
  avatar.src=user.photo||initialAvatar(user.name,64);
  avatar.alt="";
  avatar.onerror=()=>{avatar.src=initialAvatar(user.name,64);};
  const info=document.createElement("div");
  info.className="t";
  const name=document.createElement("b");
  name.textContent=user.name||"مستخدم";
  const username=document.createElement("div");
  username.className="l";
  username.textContent=user.username?"@"+user.username:"";
  info.append(name,username);
  row.append(avatar,info);
  row.onclick=()=>openChat(user.uid);
  box.append(row);
 });
 /* سطر واحد زي التطبيق بالحرف: «جهات اتصالك المحفوظة: N حساب.» بأرقام لاتينية،
    ونفس السطر بعد أي مزامنة (مفيش صيغة تانية للسطر على الموقع).
    ولو مفيش نتائج: جملة التطبيق نفسها. */
 if(users.length){
  status.textContent="جهات اتصالك المحفوظة: "+users.length+" حساب.";
 }else{
  status.textContent=contactsSynced()?"مفيش حسابات CloverChat مرتبطة بالأرقام اللي في جهات اتصالك.":"لم تتم مزامنة جهات الاتصال بعد.";
 }
}
function loadSavedContacts(){
 const users=savedContacts();
 renderContacts(users);
}
/* شاشة الإعدادات: شاشة لوحدها زي التطبيق، بنفس طريقة صفحة جهات الاتصال */
function siteVersion(){
 try{
  const src=[...document.scripts].map(x=>x.src).find(u=>/index\.js\?v=/.test(u||""));
  return src?((src.match(/[?&]v=([^&]+)/)||[])[1]||""):"";
 }catch(e){return "";}
}
/* رقم الإصدار الحالي: من update.json نفسه اللي التطبيق بيقرأ منه،
   مش ثابت في الكود، عشان أول ما نسخة جديدة تتنشر الرقم يتغيّر لوحده */
var BUILD_INFO=null,BUILD_LOADING=null;
function paintBuildInfo(info){
 document.querySelectorAll("[data-ver]").forEach(function(el){
  el.textContent="";const b=document.createElement("bdi");b.dir="ltr";b.textContent=info.name;el.append(b);el.hidden=false;
 });
 const v=$("updVer");if(v)v.textContent="الإصدار "+info.name+" ("+info.build+")";
}
async function loadBuildInfo(){
 if(BUILD_INFO){paintBuildInfo(BUILD_INFO);return BUILD_INFO;}
 if(BUILD_LOADING)return BUILD_LOADING;
 BUILD_LOADING=(async()=>{
  let info={name:APP_VER,build:APP_BUILD};
  try{
   const r=await fetch("./update.json?t="+Date.now(),{cache:"no-store"});
   const j=await r.json();
   if(j&&j.versionName)info.name=String(j.versionName);
   if(j&&j.version!=null)info.build=String(j.version);
  }catch(e){}
  BUILD_INFO=info;paintBuildInfo(info);return info;
 })();
 return BUILD_LOADING;
}
function refreshSettings(){
 const sw=$("notifyToggle");if(sw&&sw.type==="checkbox")sw.checked=Notify.on();
 try{Notify.label();}catch(e){}
 /* الإصدار سطر صغير في آخر الصفحة، مش صف: الموقع بيحدّث نفسه لوحده */
  loadBuildInfo();
 try{renderAccounts();}catch(e){}
}
function showSettingsPage(){
 try{setTab("tabSettings");}catch(e){}
 /* الشريط الجانبي عنده زرّين بس (محادثات/جهات اتصال): في الإعدادات مفيش واحد منهم شغّال */
 try{$("showChatsBtn").classList.remove("active");$("showContactsBtn").classList.remove("active");}catch(e){}
 closeRoom();
 $("contactsPage").hidden=true;
 $("settingsPage").hidden=false;
 $("empty").hidden=true;
 $("room").hidden=true;
 $("app").classList.add("open","contacts-mode");
 setViewHash("#settings");
 refreshSettings();
 /* زي التطبيق: التحقق بيبدأ لوحده أول ما الشاشة تفتح */
 if(!updRan){updRan=true;setTimeout(runUpdCheck,400);}
 /* صفوف الحسابات المرتبطة بقت هنا في الإعدادات */
 try{renderLinked();}catch(e){}
}
function showContactsPage(){
 try{setTab("tabContacts");}catch(e){}
 closeRoom();
 $("settingsPage").hidden=true;
 $("contactsPage").hidden=false;
 $("empty").hidden=true;
 $("room").hidden=true;
 $("showContactsBtn").classList.add("active");
 $("showChatsBtn").classList.remove("active");
 $("app").classList.add("open","contacts-mode");
 setViewHash("#contacts");
 loadSavedContacts();
}
let restoringView=false;
function setViewHash(hash){
 try{
  if(location.hash===hash)return;
  const url=location.pathname+location.search+hash;
  if(history&&history.pushState){
   /* بعد الريفريش بنستبدل مش بنضيف، عشان زر الرجوع ما يلفّش في نفس الصفحة */
   if(restoringView&&history.replaceState)history.replaceState(null,"",url);
   else history.pushState(null,"",url);
  }else location.hash=hash;
 }catch(e){}
}
/* زر الرجوع في التلفون: بنرجّع الصفحة اللي قبله من غير ما نخرج من الموقع */
function restoreFromHash(){
 /* البروفايل مفتوح والضغط على رجوع: نقفله ونفضل في نفس الصفحة */
 if(!$("modal").hidden){closeProfile(true);return;}
 const hash=String(location.hash||"").replace(/^#/,"");
 const roomOpen=$("room")?!$("room").hidden:false;
 const contactsOpen=$("contactsPage")?!$("contactsPage").hidden:false;
 const settingsOpen=$("settingsPage")?!$("settingsPage").hidden:false;
 if(hash==="contacts"){ if(!contactsOpen)showContactsPage(); return; }
 if(hash.indexOf("chat/")===0){
  const uid=decodeURIComponent(hash.slice(5));
  if(!uid)return;
  if(roomOpen&&((uid==="__global"&&cur==="__global")||(peer&&peer.uid===uid)))return;
  if(uid==="__ai"){ openAIChat().catch(()=>showChatsPage()); return; }
  openChat(uid).catch(()=>showChatsPage());
  return;
 }
 if(roomOpen||contactsOpen||settingsOpen)showChatsPage();
}
/* لوحة المفاتيح: 100dvh بيقيس شريط المتصفح بس، مش لوحة المفاتيح. بنسأل
   visualViewport عن الارتفاع الحقيقي ونسطّر التطبيق عليه، وبنرجّعه لما تقفل.
   الاستدعاءات بتيجي كتير أثناء حركة اللوحة، فبنعمل rAF واحد وبنكتب القيمة
   بس لما تتغير فعلاً. */
try{
 const vv=window.visualViewport;
 if(vv){
  let raf=0,lastH=0,lastTop=-1;
  const apply=()=>{
   raf=0;
   const h=Math.round(vv.height||0);
   const top=Math.round(vv.offsetTop||0);
   const open=h>0&&Math.abs(window.innerHeight-h)>80;
   if(open){
    if(Math.abs(h-lastH)>2){lastH=h;document.documentElement.style.setProperty("--kb",h+"px");}
    if(top!==lastTop){lastTop=top;document.documentElement.style.setProperty("--kb-top",top+"px");}
    if(!document.body.classList.contains("kb-open"))document.body.classList.add("kb-open");
   }else{
    if(document.body.classList.contains("kb-open"))document.body.classList.remove("kb-open");
    document.documentElement.style.removeProperty("--kb");
    document.documentElement.style.removeProperty("--kb-top");
    lastH=0;lastTop=-1;
   }
  };
  const schedule=()=>{if(raf)return;raf=requestAnimationFrame(apply);};
  vv.addEventListener("resize",schedule,{passive:true});
  vv.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("orientationchange",schedule);
  window.addEventListener("blur",()=>{setTimeout(apply,60);});
 }
}catch(e){}
window.addEventListener("popstate",restoreFromHash);
window.addEventListener("hashchange",restoreFromHash);
function closeRoom(){
 chatOpenToken++;
 if(msgRef){msgRef.off();msgRef=null;}
 clearMessageProfileWatches();
 aiMode=false;replyTarget=null;
 cur=peer=null;
 const room=$("room"),empty=$("empty");
 if(room)room.hidden=true;
 if(empty)empty.hidden=false;
}
/* الرسائل الغير مقروءة: آخر وقت فتح لكل محادثة، محفوظ على الجهاز */
function lastReadKey(){return "cloverchat:read:"+((me&&me.uid)||"guest");}
function lastReadMap(){
 try{const raw=localStorage.getItem(lastReadKey());const v=raw?JSON.parse(raw):null;return v&&typeof v==="object"?v:{};}catch(e){return {};}
}
function saveLastRead(map){try{localStorage.setItem(lastReadKey(),JSON.stringify(map));}catch(e){}}
/* حالة القراءة بتتزامن مع الحساب زي التطبيق (Reads.kt): reads/<uid>/<chatId> في نفس قاعدة الوقت الحقيقي،
   فالعدّاد بيفضل صح لو فتحت من جهاز تاني */
function rtdbHandle(){try{return ACTIVE_APP.database?ACTIVE_APP.database():null;}catch(e){return null;}}
const readPushAt=Object.create(null);
function pushRead(chatId,ts){
 if(!me||!chatId)return;
 /* مش بنكتب مع كل رسالة واردة: مرة كل ١٠ ثواني للمحادثة الواحدة */
 if(readPushAt[chatId]&&ts-readPushAt[chatId]<10000)return;
 readPushAt[chatId]=ts;
 const rt=rtdbHandle();
 if(!rt)return;
 const write=()=>rt.ref("reads/"+me.uid+"/"+chatId).set(ts);
 try{
  write().catch(err=>{
   console.warn("reads write failed",chatId,(err&&(err.code||err.message))||err);
   writeAgain(write,"reads");
  });
 }catch(e){console.warn("reads write threw",chatId,e);}
}
async function pullReads(uid){
 const rt=rtdbHandle();
 if(!rt||!uid)return;
 try{
  const snap=await rt.ref("reads/"+uid).once("value");
  const v=snap.val()||{};
  const map=lastReadMap();
  let changed=false;
  for(const k of Object.keys(v)){
   const t=Number(v[k])||0;
   if(t>(Number(map[k])||0)){map[k]=t;changed=true;}
  }
  if(changed)saveLastRead(map);
 }catch(e){console.warn("تعذر قراءة حالة القراءة",e);}
}

/* ===== كاش الرسائل: كل حساب لوحده، بيتشال مع تسجيل الخروج ===== */
const MSG_CACHE_PREFIX="cc_msgcache_v1_";
function msgCacheKey(){return (me&&me.uid)?MSG_CACHE_PREFIX+me.uid:null;}
function msgCacheAll(){
 const k=msgCacheKey();if(!k)return {};
 try{const raw=localStorage.getItem(k);const v=raw?JSON.parse(raw):null;return (v&&typeof v==="object")?v:{};}catch(e){return {};}
}
function msgCacheRoom(roomId){const all=msgCacheAll();const r=all[roomId];return (r&&Array.isArray(r.m))?r:null;}
function msgCachePut(roomId,entries){
 const k=msgCacheKey();if(!k)return;
 const all=msgCacheAll();
 all[roomId]={t:Date.now(),m:entries.slice(-200)};
 const ids=Object.keys(all).sort((a,b)=>((all[b]&&all[b].t)||0)-((all[a]&&all[a].t)||0)).slice(0,12);
 const out={};ids.forEach(id=>{out[id]=all[id];});
 try{localStorage.setItem(k,JSON.stringify(out));}
 catch(e){try{localStorage.removeItem(k);}catch(_){} }
}
function msgCacheClear(){const k=msgCacheKey();if(!k)return;try{localStorage.removeItem(k);}catch(e){}}
function touchChatRead(chatId){
 if(!me||!chatId)return;
 const map=lastReadMap();map[chatId]=Date.now();saveLastRead(map);
 pushRead(chatId,map[chatId]);
}
/* إقرارات التسليم والقراءة: نفس أسماء حقول التطبيق (dlv / rd) وبنفس قيمة epoch بالملي ثانية،
   عشان التطبيق يقراها من نفس المستند ويرسم الصح الأزرق. بنكتب الحقلين بس، مفيش أي حقل تاني. */
const receiptSent=new Set();
/* محاولة تانية لأي كتابة صغيرة: من غيرها الفشل اللحظي بيسيب الصح رمادي للأبد
   أو يخلّي العدّاد غلط، ومحدش بيعرف إن فيه مشكلة */
function writeAgain(run,tag){
 setTimeout(()=>{
  try{
   const r=run();
   if(r&&typeof r.catch==="function")r.catch(err=>console.warn(tag,"failed twice",(err&&(err.code||err.message))||err));
  }catch(e){console.warn(tag,"failed twice",e);}
 },2500);
}
function markReceipt(chatId,msgId,fields){
 if(!me||!chatId||!msgId||!fields)return;
 const keys=Object.keys(fields);
 if(!keys.length)return;
 const sig=chatId+"/"+msgId+"/"+keys.slice().sort().join(",");
 if(receiptSent.has(sig))return;
 receiptSent.add(sig);
 try{
  db.ref("chats/"+chatId+"/messages/"+msgId).update(fields).catch(e=>{
   receiptSent.delete(sig);
   console.warn("receipt write failed",chatId,msgId,e);
   writeAgain(()=>{markReceipt(chatId,msgId,fields);return null;},"receipt");
  });
 }catch(e){receiptSent.delete(sig);console.warn("receipt write threw",chatId,msgId,e);}
}
/* محادثة مش مفتوحة: أول ما يوصل فيها كلام جديد، علّم إنه اتسلّم */
let listSeenTimes=null;
/* صف Clover AI وصف الشات العام: مكوّن واحد بيتستخدم في القايمة وفي شاشة المحادثة،
   عشان يبقوا بنفس الشكل بالحرف في المكانين */
function aiRowEl(){
 const ai=document.createElement("div");
 ai.className="row ai-chat-row";ai.setAttribute("role","button");ai.tabIndex=0;
 /* الأيقونة من ملف التطبيق نفسه: res/drawable/ic_mark_ai.xml (41dp) */
 ai.innerHTML='<span class="ai-avatar apic" data-apic="ic_mark_ai" aria-hidden="true"></span><div class="t"><b>Clover AI</b><div class="l">مساعدك الذكي</div></div><span class="ai-tag">AI</span>';
 if(window.paintAppIcons)window.paintAppIcons(ai);
 ai.onclick=()=>openAIChat();
 ai.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openAIChat();}};
 return ai;
}
/* سطر الشات العام زي التطبيق بالحرف: «أنت: آخر رسالة» من آخر رسالة فعلاً في الشات العام،
   من غير أي إيموجي ولا جملة ثابتة */
let globalLast=null;
function generalLine(){
 /* زي التطبيق: من غير آخر رسالة بيبان الوصف الافتراضي مع الدبوس */
 /* النص الافتراضي حرفيًا من التطبيق (ChatsActivity.smali:4149): "📌 مجموعة مثبتة للجميع" */
 const fallback="📌 مجموعة مثبتة للجميع";
 if(!globalLast)return fallback;
 const text=String(globalLast.text||"").trim();
 if(!text)return fallback;
 return ((me&&globalLast.uid===me.uid)?"أنت: ":"")+text;
}
function setGlobalLast(m){
 globalLast=m||null;
 const line=generalLine();
 document.querySelectorAll('.row[data-chat-id="__global"] .l').forEach(el=>{el.textContent=line;});
}
function generalRowEl(active){
 const g=document.createElement("div");g.className="row"+(active?" on":"");g.dataset.chatId="__global";
 /* res/drawable/ic_mark_general.xml (41dp) */
 const ga=document.createElement("span");ga.className="av-mark apic";ga.setAttribute("data-apic","ic_mark_general");ga.setAttribute("aria-hidden","true");
 const gt=document.createElement("div");gt.className="t";
 const gn=document.createElement("b");gn.textContent="🌍 الشات العام";
 const gl=document.createElement("div");gl.className="l";gl.textContent=generalLine();
 gt.append(gn,gl);g.append(ga,gt);if(window.paintAppIcons)window.paintAppIcons(g);g.onclick=()=>openChat("__global");
 return g;
}
function markListReceipts(items){
 const now=Date.now();
 if(listSeenTimes===null){
  listSeenTimes={};
  for(const it of items)listSeenTimes[it.id]=it.time||0;
  return;
 }
 for(const it of items){
  const prev=listSeenTimes[it.id]||0;
  listSeenTimes[it.id]=it.time||0;
  if(!it.time||it.time<=prev)continue;
  if(it.id===cur)continue;
  if(now-(it.time||0)>15*60*1000)continue;
  try{
   db.ref("chats/"+it.id+"/messages").limitToLast(3).once("value").then(snap=>{
    if(!snap||!snap.forEach)return;
    snap.forEach(child=>{
     const m=child.val()||{};
     if(!m.uid||m.uid===me.uid)return;
     if(m.dlv)return;
     markReceipt(it.id,child.key,{dlv:Date.now()});
    });
   }).catch(()=>{});
  }catch(e){console.warn("receipt list scan",it.id,e);}
 }
}
/* العدّاد مصدره واحد: الاستعلام. لو فشل بنقول كده بدل ما نعرض ١ كذبة */
function setUnreadUnknown(row){
 if(!row)return;
 row.classList.add("unread");
 let badge=row.querySelector(".unread-badge");
 if(!badge){badge=document.createElement("span");badge.className="unread-badge unread-unknown";row.append(badge);}
 badge.classList.add("unread-unknown");
 badge.textContent="?";
 badge.title="تعذر عدّ الرسائل";
}
function setUnread(row,n){
 if(!row)return;
 const count=Math.max(0,Number(n)||0);
 row.classList.toggle("unread",count>0);
 let badge=row.querySelector(".unread-badge");
 if(count>0){
  if(!badge){badge=document.createElement("span");badge.className="unread-badge";row.append(badge);}
  badge.classList.remove("unread-unknown");
  badge.removeAttribute("title");
  badge.dataset.n=String(count);
  badge.textContent=count>99?"99+":appNum(count);
 }else if(badge){badge.remove();}
 try{updateTabBadge();}catch(e){}
}
function markChatRead(chatId){
 if(!me||!chatId)return;
 touchChatRead(chatId);
 setUnread(document.querySelector('.row[data-chat-id="'+chatId+'"]'),0);
}
/* عدد الرسائل الجديدة اللي جت من غيري بعد آخر فتح */
async function fillUnreadCounts(items,renderId){
 if(!me)return;
 const lr=lastReadMap();
 for(const {item} of items){
  /* محادثة ما اتفتحتش قبل كده: بنعدّ من الأول بدل ما نكتب علامة قراءة كدب */
  const seen=lr[item.id]||0;
  if((item.time||0)<=seen)continue;
  try{
   const snap=await db.ref("chats/"+item.id+"/messages").orderByChild("time").startAt(seen+1).once("value");
   let n=0;snap.forEach(c=>{const m=c.val()||{};if((m.uid||"")!==me.uid)n++;});
   if(renderId!==listRenderToken||!me)return;
   setUnread(document.querySelector('.row[data-chat-id="'+item.id+'"]'),n);
  }catch(e){console.warn("تعذر عدّ الرسائل الجديدة",e);setUnreadUnknown(document.querySelector('.row[data-chat-id="'+item.id+'"]'));}
 }
 const gseen=lr["__global"]||0;
 try{
  const last=await db.ref("chat").orderByChild("time").limitToLast(1).once("value");
  let lastTime=0,lastMsg=null;
  last.forEach(c=>{const m=c.val()||{};const t=Number(m.time)||0;if(!lastMsg||t>=lastTime)lastMsg=m;lastTime=Math.max(lastTime,t);});
  /* نفس القراءة بتغذّي سطر «أنت: آخر رسالة» في الصف، من غير طلب زيادة */
  setGlobalLast(lastMsg);
  if(lastTime<=gseen)return;
  const snap=await db.ref("chat").orderByChild("time").startAt(gseen+1).once("value");
  let n=0;snap.forEach(c=>{const m=c.val()||{};if((m.uid||"")!==me.uid)n++;});
  if(renderId!==listRenderToken||!me)return;
  setUnread(document.querySelector('.row[data-chat-id="__global"]'),n);
 }catch(e){console.warn("تعذر عدّ رسائل الشات العام",e);}
}
/* زر المحادثات بيرجّعك دايمًا لقائمة المحادثات، مش لآخر محادثة كنت فيها */
function showChatsPage(){
 try{setTab("tabChats");}catch(e){}
 closeRoom();
 $("contactsPage").hidden=true;
 $("settingsPage").hidden=true;
 $("app").classList.remove("contacts-mode","open");
 $("showChatsBtn").classList.add("active");
 $("showContactsBtn").classList.remove("active");
 setViewHash("#chats");
}
/* بعد الريفريش: رجّع نفس الصفحة اللي كان عليها */
function restoreView(){
 restoringView=true;
 setTimeout(()=>{restoringView=false;},1200);
 const hash=String(location.hash||"").replace(/^#/,"");
 if(hash==="contacts"){showContactsPage();return;}
 if(hash==="settings"){showSettingsPage();return;}
 if(hash.indexOf("chat/")===0){
  const uid=decodeURIComponent(hash.slice(5));
  if(!uid)return;
  if(uid==="__ai"){openAIChat().catch(()=>showChatsPage());return;}
  openChat(uid).catch(()=>showChatsPage());
 }
}
$("showContactsBtn").onclick=showContactsPage;
$("showChatsBtn").onclick=showChatsPage;
function normalizeContactPhone(value){
 let p=String(value||"").trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[\s()-]/g,"");
 if(p.startsWith("00"))p="+"+p.slice(2);
 if(/^01[0125]\d{8}$/.test(p))p="+20"+p.slice(1);
 else if(/^20[1][0125]\d{8}$/.test(p))p="+"+p;
 else if(!p.startsWith("+"))return null;
 return /^\+[1-9]\d{7,14}$/.test(p)?p:null;
}
function contactsPickerSupported(){
 return !!(navigator.contacts&&typeof navigator.contacts.select==="function");
}
async function pickDeviceContacts(){
 if(typeof navigator.contacts.getProperties==="function"){
  const props=await navigator.contacts.getProperties().catch(()=>null);
  if(Array.isArray(props)&&!props.includes("tel"))
   throw new Error("جهات الاتصال على الجهاز مافيهاش أرقام متاحة");
 }
 const picked=await navigator.contacts.select(["tel"],{multiple:true});
 const phones=(picked||[]).flatMap(c=>(c&&Array.isArray(c.tel)?c.tel:[]).map(normalizeContactPhone).filter(Boolean));
 return [...new Set(phones)];
}
async function syncContacts(phones){
 const status=$("contactsStatus");
 status.textContent="جارٍ البحث عن حسابات CloverChat...";
 const idToken=await me.getIdToken(),uids=[];
 for(let i=0;i<Math.min(phones.length,5000);i+=100){
  const result=await api("/contacts/match",{idToken,phones:phones.slice(i,i+100)});
  uids.push(...(result.uids||[]));
 }
 const unique=[...new Set(uids)].filter(uid=>uid&&uid!==me.uid);
 const users=(await Promise.all(unique.map(uid=>getUser(uid).catch(()=>null)))).filter(Boolean);
 const clean=users.map(user=>({uid:user.uid,name:user.name||"مستخدم",username:user.username||"",photo:user.photo||""}));
 const before=savedContacts();
 const byUid=new Map(before.map(user=>[user.uid,user]));
 clean.forEach(user=>byUid.set(user.uid,user));
 const merged=[...byUid.values()];
 localStorage.setItem(contactsKey(),JSON.stringify(merged));
 contactsMarkSynced();
 const added=clean.filter(user=>!before.some(old=>old.uid===user.uid)).length;
 renderContacts(merged);
}
/* مزامنة جهات اتصال Google (People API) + اختيار جهات الاتصال من الجهاز كبديل */
const CONTACTS_SCOPE="https://www.googleapis.com/auth/contacts.readonly";
let contactsTokenClient=null,contactsTokenWaiter=null;
function googleContactsReady(){
 return !!(window.google&&google.accounts&&google.accounts.oauth2&&typeof google.accounts.oauth2.initTokenClient==="function");
}
async function waitForGoogleContacts(maxMs){
 loadGsi().catch(()=>{});
 const start=Date.now();
 while(Date.now()-start<maxMs){
  if(googleContactsReady())return true;
  await new Promise(resolve=>setTimeout(resolve,120));
 }
 return googleContactsReady();
}
function requestGoogleContactsToken(){
 return new Promise((resolve,reject)=>{
  const fail=message=>{
   const pending=contactsTokenWaiter;
   contactsTokenWaiter=null;
   if(pending)pending.reject(new Error(message||"تعذر الحصول على صلاحية جهات الاتصال"));
  };
  try{
   if(!contactsTokenClient){
    contactsTokenClient=google.accounts.oauth2.initTokenClient({
     client_id:GOOGLE_CLIENT_ID,
     scope:CONTACTS_SCOPE,
     callback:response=>{
      const pending=contactsTokenWaiter;
      contactsTokenWaiter=null;
      if(!pending)return;
      const granted=String((response&&response.scope)||"");
      if(response&&response.access_token&&granted&&granted.indexOf("contacts.readonly")<0){
       pending.reject(new Error("ما وافقتش على صلاحية جهات الاتصال، فما اتعملتش مزامنة. جرّب تاني وعلّم على صلاحية جهات الاتصال"));
       return;
      }
      if(response&&response.access_token)pending.resolve(response.access_token);
      else pending.reject(new Error((response&&(response.error_description||response.error))||"لم نحصل على إذن الوصول لجهات الاتصال"));
     },
     error_callback:error=>fail(error&&(error.message||error.type))
    });
   }
   contactsTokenWaiter={resolve,reject};
   contactsTokenClient.requestAccessToken({prompt:""});
  }catch(e){
   contactsTokenWaiter=null;
   reject(e);
  }
 });
}
async function getGoogleContacts(token){
 let people=[],pageToken="";
 do{
  const url=new URL("https://people.googleapis.com/v1/people/me/connections");
  url.searchParams.set("personFields","phoneNumbers");
  url.searchParams.set("pageSize","1000");
  if(pageToken)url.searchParams.set("pageToken",pageToken);
  const r=await fetch(url,{headers:{Authorization:"Bearer "+token}});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error((d.error&&d.error.message)||"تعذر قراءة جهات اتصال Google");
  people.push(...(d.connections||[]));
  pageToken=d.nextPageToken||"";
 }while(pageToken&&people.length<10000);
 const phones=people.flatMap(person=>((person&&person.phoneNumbers)||[]).map(x=>normalizeContactPhone(x&&x.value)).filter(Boolean));
 return [...new Set(phones)];
}
$("syncContactsBtn").onclick=async()=>{
 if(contactsSyncing)return;
 if(!me)return toast("سجّل الدخول أولًا");
 const button=$("syncContactsBtn"),status=$("contactsStatus"),spin=$("contactsSpin");
 contactsSyncing=true;
 button.disabled=true;
 if(spin)spin.hidden=false;
 try{
  if(await waitForGoogleContacts(4000)){
   status.textContent="جارٍ طلب صلاحية جهات اتصال Google...";
   const token=await requestGoogleContactsToken();
   status.textContent="جارٍ قراءة جهات اتصال Google...";
   const phones=await getGoogleContacts(token);
   if(!phones.length){
    status.textContent="حساب Google مافيهوش أرقام هواتف محفوظة، فما اتعملتش مزامنة.";
    return;
   }
   await syncContacts(phones);
   return;
  }
  if(contactsPickerSupported()){
   status.textContent="جارٍ مزامنة جهات اتصالك...";
   const phones=await pickDeviceContacts();
   if(!phones.length){
    status.textContent="ما لقيناش أرقام هواتف في جهات الاتصال اللي اخترتها، فما اتعملتش مزامنة.";
    return;
   }
   await syncContacts(phones);
   return;
  }
  status.textContent="المتصفح ده ما بيدعمش مزامنة جهات الاتصال. افتح الموقع من Chrome على أندرويد.";
  toast("المتصفح ما بيدعمش مزامنة جهات الاتصال");
 }catch(e){
  const name=e&&e.name;
  if(name==="NotAllowedError"||name==="AbortError"||name==="InvalidStateError"){
   status.textContent="ما تمش اختيار جهات اتصال، فما اتعملتش مزامنة. نتائجك المحفوظة زي ما هي.";
   return;
  }
  console.error("Contacts sync:",e);
  const ar=arabicError(e,"تعذرت المزامنة");
  status.textContent=ar+" نتائجك المحفوظة زي ما هي.";
  toast(ar);
 }finally{
  contactsSyncing=false;
  button.disabled=false;
  if(spin)spin.hidden=true;
 }
};

function shrink(file,max,q){
 return new Promise((res,rej)=>{
  if(!file||!file.type?.startsWith("image/"))
   return rej(new Error("اختر صورة صالحة"));
  const url=URL.createObjectURL(file),img=new Image();
  img.onerror=()=>{
   URL.revokeObjectURL(url);
   rej(new Error("صورة غير مدعومة"));
  };
  img.onload=()=>{
   try{
    const s=Math.min(1,max/Math.max(img.width,img.height));
    const c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(img.width*s));
    c.height=Math.max(1,Math.round(img.height*s));
    const ctx=c.getContext("2d");
    if(!ctx)throw new Error("تعذر معالجة الصورة");
    ctx.drawImage(img,0,0,c.width,c.height);
    URL.revokeObjectURL(url);
    res(c.toDataURL("image/jpeg",q));
   }catch(e){
    URL.revokeObjectURL(url);
    rej(e);
   }
  };
  img.src=url;
 });
}
const cid=(a,b)=>[a,b].sort().join("_");
/* "حساب محذوف" هو بديل بيتكتب لما البروفايل ميتقريش، ومش اسم حقيقي */
const DELETED_NAME="حساب محذوف";
function realName(u){return u&&u.name&&u.name!==DELETED_NAME?u.name:"";}
function realPhoto(u){return u&&u.photo?u.photo:"";}

/* الرسائل القديمة (قبل 8 مايو) مالهاش uid، فكانت صورة المرسل مش بتفتح حاجة.
   بنطابق اسم المرسل مع حسابات users، ولو الاسم مش كفاية بنستخدم الصورة
   كمرجّح. النتيجة بتتخزن مرة واحدة للجلسة، ولو مفيش تطابق بنسيبها فاضية
   عشان الضغط يبقى من غير أثر بدل ما يفتح حساب غلط. */
/* أسماء قديمة لمرسلين مالهمش حساب، مربوطة بحساب حالي. المفتاح: الاسم القديم
   بحروف صغيرة، والقيمة: اسم المستخدم للحساب اللي بيكمل. زوّد صفوف هنا بس،
   من غير ما تلمس منطق العرض. */
var LEGACY_ALIASES={"mysticlad":"mysticlad"};
/* الاسم القديم -> اسم المستخدم -> uid. مسار واحد بس: usernames/<اسم المستخدم>
   بيرجّع uid الحساب اللي بيكمل. مفيش تخمين: اللي مش مكتوب في الخريطة بيفضل زي ما هو. */
var _legacyAliasUid={};
async function resolveLegacyUid(name){
 try{
  var n=String(name||"").trim();
  if(!n)return "";
  var alias=LEGACY_ALIASES[n.toLowerCase()];
  if(!alias)return "";
  var key=String(alias).trim().toLowerCase();
  if(_legacyAliasUid[key]!==undefined)return _legacyAliasUid[key];
  var s=await db.ref("usernames/"+key).once("value");
  var sv=s.val();
  var uid=(typeof sv==="string"?sv:String((sv&&sv.uid)||"")).trim();
  if(uid)await getUser(uid);
  _legacyAliasUid[key]=uid;
  return uid;
 }catch(e){return "";}
}

/* كاش البروفايلات في المتصفح: القايمة بتقرا بروفايل كل محادثة من الداتابيز،
   والكاش القديم كان في الرام بس فكل فتح جديد بيدفع نفس التكلفة.
   بنعرض من الكاش فورًا وبنحدّث في الخلفية، فالاسم أو الصورة لو اتغيروا يبانوا على طول. */
const UPC_TTL=7*86400000;
/* البروفايل اللي اتقرا قريب مش محتاج قراءة تانية: ده اللي بيخلّي إعادة الفتح من غير أي طلب */
const UPC_FRESH=30*60000;
function upcKey(){return "cc_up_"+((me&&me.uid)||"anon");}
function upcAll(){try{return JSON.parse(localStorage.getItem(upcKey())||"{}")||{};}catch(e){return {};}}
function upcGet(uid){
 try{
  const e=upcAll()[uid];
  if(!e||!e.u||!e.u.name)return null;
  if(Date.now()-(e.t||0)>UPC_TTL)return null;
  return e.u;
 }catch(e){return null;}
}
function upcAge(uid){try{const e=upcAll()[uid];return e?Date.now()-(e.t||0):1e12;}catch(e){return 1e12;}}
function upcPut(uid,u){
 try{
  if(!u||!u.name)return;
  const a=upcAll();a[uid]={u:u,t:Date.now()};
  const ks=Object.keys(a);
  if(ks.length>400){ks.sort((x,y)=>(a[x].t||0)-(a[y].t||0)).slice(0,ks.length-400).forEach(k=>{delete a[k];});}
  localStorage.setItem(upcKey(),JSON.stringify(a));
 }catch(e){}
}
function patchChatRow(chatId,user){
 try{
  const row=document.querySelector('.row[data-chat-id="'+String(chatId).replace(/"/g,'')+'"]');
  if(!row||!user)return;
  const nm=row.querySelector("b");if(nm&&user.name)nm.textContent=user.name;
  const av=row.querySelector("img.av");if(av){av.onerror=()=>{av.onerror=null;av.src=initialAvatar(user.name,44);};av.src=user.photo||initialAvatar(user.name,44);}
 }catch(e){}
}
async function getUser(uid,onFresh){
 if(!uid)throw new Error("معرف المستخدم غير صالح");
 if(!cache[uid]){
  const hit=upcGet(uid);
  if(hit){
   cache[uid]=hit;
   if(upcAge(uid)<UPC_FRESH)return hit;
   /* التحديث في الخلفية: مفيش انتظار، ولو الاسم أو الصورة اتغيروا بنبلّغ اللي طلب */
   db.ref("users/"+uid).once("value").then(s2=>{
    const data=s2.val()||{};
    if(!data.name)return;
    const fresh={uid,...data,name:data.name,photo:data.photo||"",username:data.username||""};
    const changed=fresh.name!==hit.name||fresh.photo!==hit.photo||fresh.username!==hit.username;
    cache[uid]=fresh;upcPut(uid,fresh);
    if(changed&&typeof onFresh==="function")onFresh(fresh);
   }).catch(()=>{});
   return hit;
  }
  const s=await db.ref("users/"+uid).once("value");
  const data=s.val()||{};
  const entry={
   uid,
   ...data,
   name:data.name||"",
   photo:data.photo||"",
   username:data.username||""
  };
  /* سجل ناقص: بنكمّل الصورة من Firestore (قراءة متاحة) قبل ما نعرض حرف */
  if(entry.name&&!entry.photo){
   try{const alt=await fsProfile(uid);if(alt&&alt.photo)entry.photo=alt.photo;}catch(e){}
  }
  /* بنخزّن بس البروفايل اللي فيه اسم حقيقي، عشان البديل ما يثبتش في الكاش */
  if(entry.name){cache[uid]=entry;upcPut(uid,entry);}
  else{
   /* مفيش اسم في السجل: بنجرّب Firestore قبل البديل */
   let alt=null;
   try{alt=await fsProfile(uid);}catch(e){}
   if(alt&&(alt.name||alt.photo)){
    const fixed={uid,name:alt.name||DELETED_NAME,photo:alt.photo||"",username:alt.username||entry.username||"",bio:alt.bio||""};
    if(alt.name){cache[uid]=fixed;upcPut(uid,fixed);}
    return fixed;
   }
   return {uid,name:DELETED_NAME,photo:"",username:entry.username};
  }
 }
 return cache[uid];
}

function clearMessageProfileWatches(){
 Object.values(profileRefs).forEach(x=>{try{if(x.off)x.off();}catch(e){}});
 Object.keys(profileRefs).forEach(uid=>delete profileRefs[uid]);
}

function watchMessageProfile(uid){
 const key=String(uid||"");
 if(!key||profileRefs[key])return;
 /* نفس الاشتراك الحيّ بتاع القايمة والرأس: صورة المرسل بتتغيّر في مكانها */
 const off=profileLive(key,current=>{
  if(key===me?.uid)prof={...(prof||{}),...current};
  if(!current.photo)return;
  document.querySelectorAll(".message-avatar").forEach(av=>{
   if(av.dataset.avatarUid===key)av.src=current.photo;
  });
 });
 profileRefs[key]={off};
}
let userViewModal=null;
/* بطاقة المستخدم بتقرا سجل صاحبها الحالي من الداتابيز قبل ما ترسم.
   getUser بتفضّل نسخة الكاش من غير أي قراءة لمدة UPC_FRESH، وده كان بيخلّي
   الصورة القديمة تفضل في البطاقة بعد ما صاحبها يغيّرها، واللي ملوش صورة
   كان بيفضل حرف أول حتى بعد ما يحط صورة. الصورة والاسم واليوزر والبايو
   كلهم من users/<uid> زي التطبيق، والحقل اللي بيتقري هو photo. */
async function userViewFresh(uid){
 const s=await db.ref("users/"+uid).once("value");
 const d=s.val();
 if(!d||typeof d!=="object")return null;
 const prev=cache[uid]||{};
 /* نفس قاعدة getUser: السجل من غير اسم حقيقي مش بروفايل نعرضه من هنا */
 if(!d.name&&!realName(prev))return null;
 const u={uid,...d,
  name:d.name||realName(prev)||"",
  photo:d.photo==null?"":String(d.photo),
  username:d.username||prev.username||"",
  bio:d.bio==null?(prev.bio||""):String(d.bio)};
 cache[uid]=u;
 /* الكاش يتصحّح باللي في الداتابيز، وميتسمّمش بحساب محذوف */
 if(d.name)upcPut(uid,u);
 return u;
}
function userViewPaint(u){
 if(!userViewModal||!u)return;
 const photo=userViewModal.querySelector(".user-view-photo");
 if(photo){
  const src=u.photo||initialAvatar(u.name,104);
  if(photo.getAttribute("src")!==src)photo.src=src;
  /* لينك صورة مكسور أو مش متاح: الحرف الأول، زي التطبيق */
  photo.onerror=()=>{photo.onerror=null;photo.src=initialAvatar(u.name,104);};
 }
 userViewModal.querySelector("#userViewName").textContent=u.name||"مستخدم";
 userViewModal.querySelector(".user-view-username").textContent=u.username?"@"+u.username:"";
 userViewModal.querySelector(".user-view-bio").textContent=u.bio||BIO_FALLBACK;
}
/* نفس الصورة في كل مكان بيظهر فيه صاحب الحساب: رأس المحادثة، صفوف القايمة
   وجهات الاتصال، وصور الرسايل — عشان ما يبقاش في مكان بيعرض صورة قديمة */
function patchUserEverywhere(uid,u){
 if(!uid||!u)return;
 const key=String(uid);
 try{
  if(me&&String(me.uid)===key){
   const own=$("meAv");if(own){own.onerror=()=>{own.src=initialAvatar(u.name,64);};own.src=u.photo||initialAvatar(u.name,64);}
   try{fillMeLine();}catch(e){}
  }
 }catch(e){}
 try{
  if(peer&&String(peer.uid)===key){
   peer={...peer,...u};
   const a=$("peerAv");if(a){a.src=u.photo||initialAvatar(u.name,90);a.onerror=()=>{a.src=initialAvatar(u.name,90);};}
  }
 }catch(e){}
 try{
  document.querySelectorAll("#chatList .row[data-uid],#contactsList .row[data-uid]").forEach(r=>{
   if(r.dataset.uid!==key)return;
   const img=r.querySelector("img.av");if(img)img.src=u.photo||initialAvatar(u.name,64);
   const nm=r.querySelector("b");if(nm&&u.name)nm.textContent=u.name;
  });
 }catch(e){}
 try{
  document.querySelectorAll(".message-avatar").forEach(av=>{
   if(av.dataset.avatarUid!==key)return;
   av.src=u.photo||initialAvatar(u.name,64);
  });
 }catch(e){}
}
/* اشتراك حيّ واحد لكل حساب: users/<uid> بيتقرا مرة واحدة لكل uid، وأي تغيير في
   الاسم أو الصورة أو النبذة بيوصل لكل مكان بيعرضه من غير إعادة تحميل. ده اللي
   بيخلّي الصورة الجديدة تبان على طول لأي حد فاتح الموقع. */
const liveProfile=Object.create(null);
let listProfileOffs=[],peerProfileOff=null,selfProfileOff=null,selfProfileUid="";
function profileLive(uid,fn){
 const key=String(uid||"");
 if(!key||key==="__global"||key==="__ai")return function(){};
 let e=liveProfile[key];
 if(!e){
  const subs=new Set();
  const ref=db.ref("users/"+key);
  const handler=s=>{
   const d=s.val();
   if(!d||typeof d!=="object")return;
   const prev=cache[key]||{};
   const cur={uid:key,...d,
    name:d.name||realName(prev)||"",
    photo:d.photo==null?(prev.photo||""):String(d.photo),
    username:d.username||prev.username||"",
    bio:d.bio==null?(prev.bio||""):String(d.bio)};
   const changed=cur.name!==(prev.name||"")||cur.photo!==(prev.photo||"")||cur.username!==(prev.username||"")||cur.bio!==(prev.bio||"");
   cache[key]=cur;
   if(cur.name)upcPut(key,cur);
   if(changed){
    try{patchUserEverywhere(key,cur);}catch(e){}
    try{if(peer&&String(peer.uid)===key){peer={...peer,...cur};}}catch(e){}
    try{if(userViewModal&&!userViewModal.hidden&&userViewModal.dataset.uid===key)userViewPaint(cur);}catch(e){}
   }
   subs.forEach(f=>{try{f(cur,changed);}catch(e){}});
  };
  ref.on("value",handler);
  e={ref,handler,subs};liveProfile[key]=e;
 }
 e.subs.add(fn);
 return function(){
  const x=liveProfile[key];if(!x)return;
  x.subs.delete(fn);
  if(!x.subs.size){try{x.ref.off("value",x.handler);}catch(e){}delete liveProfile[key];}
 };
}
/* بروفايل بديل من Firestore لو سجل users/<uid> ناقص: نفس القراءة المتاحة،
   والنتيجة بتتحفظ للجلسة عشان مفيش قراءة متكررة. */
const fsProfileCache=Object.create(null);
function fsProfile(uid){
 const key=String(uid||"");
 if(!key)return Promise.resolve(null);
 if(fsProfileCache[key]!==undefined)return Promise.resolve(fsProfileCache[key]);
 const p=(async()=>{
  try{
   const d=await firebase.firestore().collection("users").doc(key).get();
   if(!d.exists)return null;
   const v=d.data()||{};
   const name=String(v.name||v.displayName||"").trim();
   const photo=String(v.photo||v.photoURL||"").trim();
   if(!name&&!photo)return null;
   return {uid:key,name,photo,username:String(v.username||""),bio:String(v.bio||"")};
  }catch(e){return null;}
 })();
 p.then(v=>{fsProfileCache[key]=v;});
 return p;
}
/* سطر النبذة: السجل من غير نبذة بياخد سطر وصفي محايد بدل سطر فاضي */
const BIO_FALLBACK="عضو في CloverChat";
function userViewUnwatch(){
 if(!userViewModal||!userViewModal.__watch)return;
 const w=userViewModal.__watch;userViewModal.__watch=null;
 try{w.ref.off("value",w.handler);}catch(e){}
}
function userViewClose(){
 if(!userViewModal)return;
 userViewUnwatch();
 userViewModal.hidden=true;
}
/* البطاقة مفتوحة: لو صاحبها غيّر صورته في نفس اللحظة بتتحدّث من غير ما تقفل وتفتح */
function userViewWatch(uid){
 userViewUnwatch();
 if(!userViewModal)return;
 const key=String(uid);
 const ref=db.ref("users/"+uid);
 const handler=s=>{
  if(!userViewModal||userViewModal.hidden||userViewModal.dataset.uid!==key)return;
  const d=s.val();
  if(!d||typeof d!=="object"||!d.name)return;
  const prev=cache[uid]||{};
  const u={uid,...d,name:d.name,photo:d.photo==null?"":String(d.photo),
   username:d.username||prev.username||"",bio:d.bio==null?(prev.bio||""):String(d.bio)};
  cache[uid]=u;upcPut(uid,u);
  userViewPaint(u);patchUserEverywhere(uid,u);
 };
 ref.on("value",handler);
 userViewModal.__watch={ref,handler};
}
async function showUserProfile(uid){
 if(!uid||uid==="__global")return;
 try{
  if(!userViewModal){
   userViewModal=document.createElement("div");userViewModal.className="user-view-overlay";userViewModal.id="userViewModal";
   userViewModal.innerHTML='<section class="user-view-card" role="dialog" aria-modal="true" aria-labelledby="userViewName"><button class="user-view-close" type="button" aria-label="إغلاق">×</button><img class="user-view-photo" alt="الصورة الشخصية"><h2 id="userViewName"></h2><div class="user-view-username"></div><p class="user-view-bio"></p><button class="user-view-chat" type="button">إرسال رسالة</button></section>';
   document.body.append(userViewModal);userViewModal.addEventListener("click",e=>{if(e.target===userViewModal||e.target.closest(".user-view-close"))userViewClose();});
  }
  const key=String(uid);
  userViewModal.dataset.uid=key;
  let u=null;
  /* القراءة المباشرة الأول: الصورة المعروضة هي المحفوظة دلوقتي، مش نسخة كاش */
  try{u=await userViewFresh(uid);}catch(e){console.warn("profile read",e);}
  if(!u)u=await getUser(uid);
  /* اتنقل لحد تاني وهو بيقرا: الرد المتأخر ما يرسمش على بطاقة حد تاني */
  if(userViewModal.dataset.uid!==key)return;
  userViewPaint(u);
  userViewModal.querySelector(".user-view-chat").onclick=()=>{userViewClose();openChat(uid);};
  userViewModal.hidden=false;
  userViewWatch(uid);
  patchUserEverywhere(uid,u);
 }catch(e){console.error(e);toast("تعذر تحميل الملف الشخصي");}
}
const fmt=t=>t?new Date(t).toLocaleTimeString("ar-EG",{
 hour:"2-digit",
 minute:"2-digit"
}):"";
/* العلامات زي التطبيق بالظبط: ✓ اتبعتت، ✓✓ وصلت، ✓✓ زرقا اتقرأت، و⏳ وهي بتتبعت.
   نفس حقول التطبيق dlv / rd ونفس لونه الأزرق #4DA3FF. */
const pendingMsgs=new Set();
/* ===== طابور الرسائل اللي اتكتبت من غير نت =====
   في تخزين حقيقي (localStorage) مش في كاش، ومفيش حد أقصى: رسالة مستنية عمرها ما تتشال. */
const OUTBOX_KEY="cc_outbox_v1";
let outboxBusy=false,echoMessage=null;
function outboxAll(){try{const a=JSON.parse(localStorage.getItem(OUTBOX_KEY)||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
function outboxSave(a){try{localStorage.setItem(OUTBOX_KEY,JSON.stringify(a));return true;}catch(e){console.warn("outbox save",e);return false;}}
function outboxAdd(item){
 const a=outboxAll();
 if(a.some(x=>x&&x.id===item.id))return;
 a.push(item);outboxSave(a);
}
function outboxDrop(id){outboxSave(outboxAll().filter(x=>x&&x.id!==id));}
function isNetErr(err){
 try{if(navigator.onLine===false)return true;}catch(e){}
 const raw=String((err&&(err.code||err.message))||"");
 return /network|offline|unavailable|timeout|disconnected|connection|failed to get/i.test(raw);
}
async function flushOutbox(){
 if(outboxBusy)return;
 if(!me||!me.uid)return;            /* مفيش حساب داخل: منبعتش باسم حد */
 outboxBusy=true;
 try{
  for(const it of outboxAll()){
   if(!it||!it.id||it.failed)continue;
   try{
    if(it.global)await db.ref("chat/"+it.id).set(it.payload);
    else await db.ref().update(it.up);
    outboxDrop(it.id);pendingMsgs.delete(it.id);
    try{refreshStamp(it.id);}catch(e){}
   }catch(err){
    if(isNetErr(err))break;              /* لسه مفيش نت: الباقي يستنى */
    /* فشل مش بسبب الشبكة (صلاحيات مثلًا): الرسالة تفضل في الطابور، متتسمحش ولا تتشال */
    outboxSave(outboxAll().map(x=>(x&&x.id===it.id)?{...x,failed:true}:x));
    pendingMsgs.delete(it.id);
    try{refreshStamp(it.id);}catch(e){}
    try{showSendFailure(it.id,it.global?"__global":it.chat,it.global?it.payload:(it.up||{})["chats/"+it.chat+"/messages/"+it.id],err);}catch(e){}
   }
  }
 }finally{outboxBusy=false;}
}
try{
 if(navigator.onLine!==false&&outboxAll().length)setTimeout(()=>{flushOutbox();},1500);
}catch(e){}
/* الرسالة اللي ما اتبعتتش: علامة واضحة تحت الفقاعة، وإعادة محاولة أو حذف — مش ⏳ للأبد */
function showSendFailure(id,chatId,m,err){
 const line=messageLine(id);
 if(!line)return;
 if(line.nextElementSibling&&line.nextElementSibling.classList&&line.nextElementSibling.classList.contains("fail-row"))return;
 /* permission-denied معناها إن القواعد رفضت الرسالة نفسها، مش إن الجلسة خلصت.
    الجلسة بس هي اللي بتودّي لشاشة تسجيل الدخول. */
 const raw=String((err&&(err.code||err.message))||"");
 const auth=/unauthenticated|auth\/invalid|invalid-credential|user-token-expired|auth\/user-token|token-expired/i.test(raw);
 const row=document.createElement("div");
 row.className="fail-row";
 const t=document.createElement("span");
 t.className="fail-text";
 t.textContent=auth?"سجّل الدخول من جديد عشان الرسالة تتبعت":"الرسالة ما اتبعتتش";
 const again=document.createElement("button");
 again.type="button";again.className="fail-btn";
 again.textContent=auth?"تسجيل الدخول":"إعادة المحاولة";
 again.onclick=()=>{
  if(auth){doLogout(null);return;}
  row.remove();
  retrySend(id,chatId,m);
 };
 const del=document.createElement("button");
 del.type="button";del.className="fail-btn ghost";
 del.textContent="حذف";
 del.onclick=()=>{const r=messageLine(id);if(r)r.remove();row.remove();};
 row.append(t,again,del);
 line.after(row);
}
function retrySend(id,chatId,m){
 const path=(chatId==="__global"?"chat/":"chats/"+chatId+"/messages/")+id;
 try{
  db.ref(path).set(m).then(()=>{
   const r=messageLine(id);
   if(r&&r.nextElementSibling&&r.nextElementSibling.classList.contains("fail-row"))r.nextElementSibling.remove();
  }).catch(e=>showSendFailure(id,chatId,m,e));
 }catch(e){showSendFailure(id,chatId,m,e);}
}
const stampTime=t=>new Date(t||Date.now()).toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit"});
function buildStamp(m,time,pending){
 const stamp=document.createElement("span");
 stamp.className="msg-time";
 const mine=!!(me&&m&&m.uid===me.uid);
 if(mine&&!pending){
  const rd=Number(m.rd)||0,dlv=Number(m.dlv)||0;
  const tk=document.createElement("span");
  tk.className="tick"+(rd>0?" tick-read":(dlv>0?" tick-dlv":" tick-sent"));
  tk.textContent=(rd>0||dlv>0)?"\u2713\u2713":"\u2713";
  stamp.append(tk,document.createTextNode(" "));
 }
 stamp.append(document.createTextNode(stampTime(time)));
 if(pending)stamp.append(document.createTextNode("  \u23f3"));
 return stamp;
}
function messageLine(key){
 return document.querySelector('.message-line[data-message-id="'+String(key).replace(/"/g,'')+'"]');
}
/* التطبيق بيحدّث العلامة وهي على الشاشة أول ما الطرف التاني يقرا */
function refreshStamp(key){
 const line=messageLine(key);
 if(!line||!line._ccMsg)return;
 const old=line.querySelector(".msg-time");
 if(!old)return;
 old.replaceWith(buildStamp(line._ccMsg,line._ccTime,pendingMsgs.has(key)));
}
const GOOGLE_CLIENT_ID="755088097212-p2ldkdoo1mknmkvuib09lja1ne6ha4bh.apps.googleusercontent.com";
let googleOneTapInitialized=false;
async function handleGoogleOneTap(response){
 if(!response?.credential)return;
 try{
  const credential=firebase.auth.GoogleAuthProvider.credential(response.credential);
  await auth.signInWithCredential(credential);
 }catch(e){
  console.error("Google One Tap:",e);
  toast("فشل تسجيل الدخول باستخدام Google");
 }
}
/* مكتبة جوجل (gsi/client، 107 كيلو) بتتحمّل وقت الحاجة بس: شاشة الدخول (عشان
   الاقتراح التلقائي One Tap) أو مزامنة جهات اتصال جوجل. زائر مسجّل دخول
   مش بينزّلها خالص. زرار الدخول نفسه مش محتاجها: فايربيز بيفتح النافذة بنفسه. */
let _gsiLoad=null;
function loadGsi(){
 if(window.google&&google.accounts&&google.accounts.id)return Promise.resolve(true);
 if(_gsiLoad)return _gsiLoad;
 _gsiLoad=new Promise(res=>{
  try{
   const s=document.createElement("script");
   s.src="https://accounts.google.com/gsi/client";
   s.async=true;s.defer=true;
   s.onload=()=>res(!!(window.google&&google.accounts&&google.accounts.id));
   s.onerror=()=>res(false);
   document.head.appendChild(s);
  }catch(e){res(false);}
 });
 return _gsiLoad;
}
function initGoogleOneTap(){
 if(googleOneTapInitialized||auth.currentUser)return;
 if(!(window.google&&google.accounts&&google.accounts.id)){
  loadGsi().then(ok=>{if(ok){try{initGoogleOneTap();}catch(e){}}}).catch(()=>{});
  return;
 }
 googleOneTapInitialized=true;
 google.accounts.id.initialize({
  client_id:GOOGLE_CLIENT_ID,
  callback:handleGoogleOneTap,
  context:"signin",
  auto_select:false,
  use_fedcm_for_prompt:false
 });
 google.accounts.id.prompt();
}
/* البوب-أب بيتقفل في متصفح التطبيق (Custom Tab / WebView) فمابيحصلش حاجة. لو المتصفح
   رفض النافذة بنكمل بالتحويل، والنتيجة بترجع لوحدها عن طريق getRedirectResult عند التحميل. */
function signInWithFallback(inst,provider){
 return inst.signInWithPopup(provider).catch(e=>{
  const code=(e&&e.code)||"";
  if(code==="auth/popup-blocked"||code==="auth/operation-not-supported-in-this-environment"||code==="auth/web-storage-unsupported"){
   return inst.signInWithRedirect(provider);
  }
  throw e;
 });
}
/* فشل الدخول بيتقال باسم الطريقة اللي اتجرّبت فعلًا (Google / GitHub / Telegram) ومعاه كود
   الخطأ الحقيقي، عشان محدش يشوف «اضغط Google» وهو ضاغط GitHub، والمشكلة تبقى معروفة من غير تخمين.
   المحاولة والخطأ بيتسجّلوا في sessionStorage لأن التحويل بيرجع لصفحة جديدة. */
const AUTH_ATTEMPT_KEY="cc_auth_attempt";
const AUTH_ERR_KEY="cc_auth_error";
const AUTH_ATTEMPT_TTL=10*60*1000;
function authProvName(id){
 const k=String(id||"").replace(/\.com$/,"");
 if(k==="github")return "GitHub";
 if(k==="google")return "Google";
 if(k==="telegram")return "Telegram";
 return "";
}
function authAttemptStart(providerId){
 try{
  sessionStorage.setItem(AUTH_ATTEMPT_KEY,JSON.stringify({p:providerId||"",t:Date.now()}));
  sessionStorage.removeItem(AUTH_ERR_KEY);
 }catch(e){}
 authFailHide();
}
function authAttemptRead(){
 try{
  const raw=sessionStorage.getItem(AUTH_ATTEMPT_KEY);
  if(!raw)return null;
  let o=null;
  try{o=JSON.parse(raw);}catch(e){o={p:"",t:0};}
  if(!o||typeof o!=="object")return null;
  if(o.t&&Date.now()-o.t>AUTH_ATTEMPT_TTL)return null;
  return o;
 }catch(e){return null;}
}
function authAttemptDone(){
 try{sessionStorage.removeItem(AUTH_ATTEMPT_KEY);sessionStorage.removeItem(AUTH_ERR_KEY);}catch(e){}
}
function authAttemptPending(){return !!authAttemptRead();}
function authErrRead(){
 try{
  const raw=sessionStorage.getItem(AUTH_ERR_KEY);
  if(!raw)return null;
  let o=null;
  try{o=JSON.parse(raw);}catch(e){return null;}
  if(!o||typeof o!=="object")return null;
  if(o.t&&Date.now()-o.t>AUTH_ATTEMPT_TTL)return null;
  return o;
 }catch(e){return null;}
}
function authFailText(prov,code){
 const nm=authProvName(prov)||"الحساب";
 let tx="الدخول متكملش من ناحية "+nm;
 if(code)tx+=" ("+code+")";
 return tx+" — اضغط "+nm+" تاني";
}
function authFailShow(prov,code){
 const box=$("authFail");if(!box)return;
 const rec=authErrRead()||{};
 const p=(prov!==undefined&&prov!==null&&prov!=="")?prov:(rec.p||"");
 const c=(code!==undefined&&code!==null&&code!=="")?code:(rec.code||"");
 const tx=$("authFailTx");
 if(tx)tx.textContent=authFailText(p,c);
 box.hidden=false;
}
function authFailHide(){const box=$("authFail");if(box)box.hidden=true;}
/* محاولة خلصت بفشل: بنسجّل كود الخطأ الحقيقي، بنقفل المحاولة، وبنعرض الرسالة باسم الطريقة */
function authFailRecord(prov,code){
 const att=authAttemptRead()||{};
 const p=prov||att.p||"";
 try{sessionStorage.setItem(AUTH_ERR_KEY,JSON.stringify({p:p,code:String(code||""),t:Date.now()}));}catch(e){}
 try{sessionStorage.removeItem(AUTH_ATTEMPT_KEY);}catch(e){}
 authFailShow(p,String(code||""));
}
function social(provider,providerId){
 /* signInWithPopup لازم يتنادى في نفس لحظة الضغط: من غير await قبله */
 const prov=providerId||"";
 authAttemptStart(prov);
 let p;
 try{
  p=signInWithFallback(auth,provider);
 }catch(e){
  authFailRecord(prov,(e&&e.code)||"");
  toast((e&&e.message)||"فشل تسجيل الدخول");
  return;
 }
 p.catch(e=>{
  const code=(e&&e.code)||"";
  if(code==="auth/account-exists-with-different-credential"){
   toast("هذا البريد مرتبط بطريقة دخول أخرى. ادخل بالطريقة الأصلية؛ لن ندمج الحسابات تلقائيًا.");
   authAttemptDone();
   return;
  }
  /* كل فشل بيتسجّل بكوده وباسم الطريقة، حتى قفل النافذة والإلغاء */
  authFailRecord(prov,code);
 });
}
/* جوجل من شاشة الدخول: بنسأل جوجل تعرض اختيار الحساب كل مرة، عشان تقدر تدخل بحساب
   مختلف بدل ما تفتح على آخر حساب من غير ما تسأل */
function googleLoginProvider(){
 const p=new firebase.auth.GoogleAuthProvider();
 try{p.setCustomParameters({prompt:"select_account"});}catch(e){}
 return p;
}
$("googleBtn").onclick=()=>social(googleLoginProvider(),"google");
$("githubBtn").onclick=()=>social(new firebase.auth.GithubAuthProvider(),"github");

async function startTelegramLogin(){
 const b=$("telegramBtn");b.disabled=true;
 const tgWindow=window.open("about:blank","_blank");
 try{
  const d=await api("/otp/start",{});
  if(!d.link||!d.requestId)throw new Error("الخادم لم ينشئ طلب تسجيل الدخول");
  telegramRequestId=d.requestId;
  if(tgWindow)tgWindow.location=d.link;else toast("اسمح بفتح النوافذ المنبثقة لفتح Telegram");
  $("codeBox").hidden=false;
  toast("افتح بوت CloverChat في Telegram واضغط Start لاستلام الكود");
 }catch(e){if(tgWindow&&!tgWindow.closed)tgWindow.close();toast(e.message||"تعذر بدء تسجيل الدخول عبر Telegram");}
 finally{b.disabled=false;}
}
$("telegramBtn").onclick=startTelegramLogin;
$("codeBtn").onclick=async()=>{
 const b=$("codeBtn");b.disabled=true;
 try{
  const code=$("codeIn").value.trim();
  if(!telegramRequestId)throw new Error("ابدأ تسجيل الدخول عبر Telegram أولًا");
  if(!/^\d{6}$/.test(code))throw new Error("اكتب الكود المكوّن من 6 أرقام");
  const d=await api("/otp/verify",{requestId:telegramRequestId,code});
  if(!d.token)throw new Error("الخادم لم يرجع رمز تسجيل الدخول");
  await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  await auth.signInWithCustomToken(d.token);
  telegramRequestId="";
 }catch(e){toast(e.message||"فشل التحقق");}
 finally{b.disabled=false;}
};

/* الخروج من الإعدادات بيسأل الأول زي التطبيق، ومن شاشة الإعداد الأولى بيمشي على طول */
const doLogout=async b=>{
 if(b)b.disabled=true;
 try{const outUid=acctActive()||(me&&me.uid)||"";msgCacheClear();await auth.signOut();acctPurge(outUid);acctWipeMemory();$("modal").hidden=true;show("login");}
 catch(e){toast(e.message||"تعذر تسجيل الخروج");}
 finally{if(b)b.disabled=false;}
};
$("suOut").onclick=()=>doLogout($("suOut"));
/* شاشة اسم المستخدم: نفس مسار الملف الشخصي بالحرف — نفس التحقق، نفس رسايل الخطأ،
   نفس الحجز بالـtransaction، ونفس الشكل اللي بيتكتب في users/. الحساب مش بيفتح غير بعد الحفظ. */
(function(){
 const b=$("unBtn");
 if(!b)return;
 b.onclick=async()=>{
  b.disabled=true;
  const u=$("unUser").value.trim().toLowerCase().replace(/^@/,"");
  let claimedUsername=false;
  try{
   if(!/^[a-z0-9_]{3,20}$/.test(u))throw new Error("اليوزر 3-20 حرف: إنجليزي وأرقام و _");
   const r=await db.ref("usernames/"+u).transaction(v=>v===null?me.uid:undefined);
   if(!r.committed)throw new Error("اليوزر مستخدم، جرّب غيره");
   claimedUsername=true;
   const up={name:(prof&&prof.name)||me.displayName||u,username:u,photo:(prof&&prof.photo)||me.photoURL||"",bio:(prof&&prof.bio)||""};
   await db.ref("users/"+me.uid).update(up);
   prof={...(prof||{}),...up};
   cache[me.uid]={uid:me.uid,...prof};
   await boot();
  }catch(e){
   if(claimedUsername)await db.ref("usernames/"+u).transaction(v=>v===me?.uid?null:v).catch(()=>{});
   toast(e.message||"تعذر حفظ اسم المستخدم");
  }finally{b.disabled=false;}
 };
 const o=$("unOut");
 if(o)o.onclick=()=>doLogout(o);
})();
$("pOut").onclick=async()=>{
 /* زرار الخروج في الإعدادات: بيسأل الأول زي التطبيق وبعدها بيخرج.
    مفيش شرط على مودال الملف الشخصي هنا: الشاشة دي مش جواه، والشرط القديم
    كان بيوقف الزرار كله لأن #modal مقفول وإنت في الإعدادات. */
 if(!await ccDialog({text:"تسجيل الخروج من حسابك؟",confirm:"خروج"}))return;
 await doLogout($("pOut"));
};
$("suBtn").onclick=async()=>{
 const u=$("suUser").value.trim().toLowerCase().replace(/^@/,"");
 if(!/^[a-z0-9_]{3,20}$/.test(u))return toast("اليوزر 3-20 حرف: إنجليزي وأرقام و _");
 const name=$("suName").value.trim()||me.displayName||u,b=$("suBtn");b.disabled=true;
 try{
  const r=await db.ref("usernames/"+u).transaction(v=>v===null?me.uid:undefined);
  if(!r.committed)return toast("اليوزر مستخدم، جرّب غيره");
  await db.ref("users/"+me.uid).set({name,username:u,photo:me.photoURL||"",bio:""});
  cache[me.uid]={uid:me.uid,name,username:u,photo:me.photoURL||"",bio:""};
  await boot();
 }catch(e){toast(e.message||"تعذر إنشاء الملف الشخصي");}
 finally{b.disabled=false;}
};

/* صفحة جديدة جاية من التطبيق ≠ reload بعد اختيار الحساب */
function appFreshEntry(){
 try{
  const nav=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];
  return !nav||nav.type==="navigate";
 }catch(e){return true;}
}
function acctStartup(){
 /* مفيش شاشة اختيار حساب: الحساب اللي داخل هو حساب الموقع */
 return false;
}
/* ===== حسابات متعددة: جلسة لكل حساب على نفس المتصفح =====
   الحساب الأول على تطبيق فايربيز الافتراضي، والتاني على تطبيق باسم تاني،
   فكل واحد له تخزين جلسة خاص بيه. السويتش = إعادة تحميل على الحساب النشط. */
function acctState(){
 try{const v=JSON.parse(localStorage.getItem(ACCT_KEY)||"null");
  if(v&&Array.isArray(v.slots))return {slots:v.slots.filter(x=>x&&x.uid).slice(0,2),active:v.active||""};}catch(e){}
 return {slots:[],active:""};
}
function acctSave(st){try{localStorage.setItem(ACCT_KEY,JSON.stringify(st));}catch(e){}}
/* حساب واحد بس: أي أثر للحساب القديم بيتشال من المتصفح والذاكرة، مفيش حاجة تفضل منه */
function acctPurge(uid){
 try{
  if(uid){
   const del=[];
   for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)||"";if(k.indexOf(uid)>=0)del.push(k);}
   del.forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});
  }
 }catch(e){}
 try{
  const st=acctState();
  st.slots=st.slots.filter(function(s){return s.uid!==uid;});
  if(!st.active||st.active===uid)st.active="";
  if(!st.slots.length)localStorage.removeItem(ACCT_KEY);else acctSave(st);
 }catch(e){}
}
function acctWipeMemory(){
 try{me=null;}catch(e){}
 try{prof=null;}catch(e){}
 try{myPhone="";}catch(e){}
 try{aiMsgs=[];}catch(e){}
 try{for(const k in cache)delete cache[k];}catch(e){}
 try{for(const k in profileRefs)delete profileRefs[k];}catch(e){}
 try{msgCacheClear();}catch(e){}
 try{stopAll();}catch(e){}
}
function acctActive(){return acctState().active||"";}
function acctSetActive(uid){const st=acctState();st.active=uid;acctSave(st);}
function acctSlot(uid){return acctState().slots.find(x=>x.uid===uid)||null;}
function acctUpsert(u){
 const st=acctState();const i=st.slots.findIndex(x=>x.uid===u.uid);
 if(i>=0)st.slots[i]=Object.assign({},st.slots[i],u);else st.slots.push(u);
 st.slots=st.slots.slice(0,2);acctSave(st);
}
/* حساب جديد دخل بدل الحساب الشغال: لو المتصفح متملي بحسابين، بنشيل الحساب اللي كنا
   شغالين عليه عشان الجديد يلاقي مكان — مش بنسيب الحساب القديم هو اللي بيتعرض */
function acctUpsertTakeover(u){
 const st=acctState();
 if(!st.slots.some(x=>x.uid===u.uid)&&st.slots.length>=2){
  const i=st.slots.findIndex(x=>x.uid===st.active);
  st.slots.splice(i>=0?i:0,1);acctSave(st);
 }
 acctUpsert(u);
}
function altAuth(){
 const a=altApp();
 try{
  const au=a?a.auth():null;
  if(au){try{au.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(()=>{});}catch(e){}}
  return au;
 }catch(e){return null;}
}
/* قاعدة pushTokens بتسمح للحساب بمساره هو بس، والاتصال بالـRTDB مربوط بتطبيق فايربيز،
   فبنمسح بتوكن الحساب اللي بنشيله هو مش الحساب الشغال */
function instFor(uid){
 const main=firebase.auth();
 if(main.currentUser&&main.currentUser.uid===uid)return "default";
 const alt=altAuth();
 if(alt&&alt.currentUser&&alt.currentUser.uid===uid)return "alt";
 return "";
}
function authOfInst(inst){return inst==="alt"?altAuth():firebase.auth();}
function rtdbFor(uid){
 try{
  return (instFor(uid)==="alt"?altApp():firebase.app()).database();
 }catch(e){return null;}
}
function authFor(uid){
 const main=firebase.auth();
 if(main.currentUser&&main.currentUser.uid===uid)return main;
 const alt=altAuth();
 if(alt&&alt.currentUser&&alt.currentUser.uid===uid)return alt;
 return null;
}
/* جوجل بنفس الحساب المحفوظ: login_hint بيخلي جوجل تفتح على الحساب اللي اتضغط عليه */
function googleProvider(email){
 const p=new firebase.auth.GoogleAuthProvider();
 if(email){try{p.setCustomParameters({login_hint:String(email)});}catch(e){}}
 return p;
}
/* المفاتيح القديمة كانت واحدة للجميع: بننقلها مرة واحدة للحساب الشغال بدل ما تضيع */
function acctMigrateKeys(uid){
 try{
  const g=localStorage.getItem("cc_notify_times");
  if(g&&!localStorage.getItem("cc_notify_times:"+uid))localStorage.setItem("cc_notify_times:"+uid,g);
  if(g)localStorage.removeItem("cc_notify_times");
  const f=localStorage.getItem("cc_notify");
  if(f&&!localStorage.getItem("cc_notify:"+uid))localStorage.setItem("cc_notify:"+uid,f);
  if(f)localStorage.removeItem("cc_notify");
 }catch(e){}
}
/* هاندل كل حساب في شيت الحسابات لازم ييجي من سجله هو، مش من نسخة متخزنة
   في المتصفح من وقت تاني. الحساب الشغال بيتحدّث في boot، وده بيكمّل الباقي. */
async function acctRefreshHandles(){
 try{
  const st=acctState();
  let changed=false;
  for(const s of st.slots){
   try{
    const snap=await db.ref("users/"+s.uid+"/username").once("value");
    const u=String(snap.val()||"");
    const want=u?("@"+u):"";
    if(String(s.handle||"")!==want){s.handle=want;changed=true;}
   }catch(e){}
  }
  if(changed){acctSave(st);try{renderAccounts();}catch(e){}}
 }catch(e){}
}
function acctLabel(s){
 const n=(s&&s.name)||"";
 return n.length?n:"حساب";
}
function acctPhone(s){
 const p=(s&&s.phone)||"";
 return p.length?p:((s&&s.handle)||"");
}
function acctSwitch(uid){
 /* مفيش تبديل حساب على الموقع */
 return;
}
/* الشيل بيعدّي بالحساب اللي بيتشال نفسه: القواعد بتسمح لكل حساب بمساره هو بس،
   فبنخلي الحساب ده هو الشغال لحظة المسح، وبعدها نرجع للحساب التاني */
const PENDING_REMOVE="cc_pending_remove";
function acctPendingRemove(){try{return localStorage.getItem(PENDING_REMOVE)||"";}catch(e){return "";}}
function acctSetPendingRemove(uid){try{uid?localStorage.setItem(PENDING_REMOVE,uid):localStorage.removeItem(PENDING_REMOVE);}catch(e){}}
async function acctFinishRemove(uid){
 /* مبنقراش pushTokens/<uid> خالص: القواعد بتقفل القراءة عليه، والقراءة المرفوضة
    كانت بترمي الاستثناء قبل أي مسح. بنستخدم مفتاح التوكن اللي اتخزن وقت التسجيل */
 let res="nokey";
 try{
  const a=authFor(uid);
  if(a&&a.currentUser){
   await a.currentUser.getIdToken();
   let key="";
   try{key=localStorage.getItem("cc_token_key:"+uid)||"";}catch(e){}
   try{
    if(!key){try{await loadMessaging();}catch(e){}}
    if(!key&&firebase.messaging&&firebase.messaging().getToken){
     const tok=await firebase.messaging().getToken({vapidKey:VAPID});
     if(tok)key="web_"+tok.slice(-24).replace(/[^A-Za-z0-9_-]/g,"");
    }
   }catch(e){console.warn("acct remove: no messaging token",e);}
   if(key){
    const rtdb=rtdbFor(uid);
    await (rtdb||db).ref("pushTokens/"+uid+"/"+key).remove();
    res="ok:"+key;
   }
   await a.signOut();
  } else { res="nosession"; }
 }catch(e){res="err:"+((e&&e.message)||e);console.warn("acct remove token",e);}
 /* الحساب اللي بيتشال ميفضلوش جلسة على أي تطبيق */
 for(const inst of ["default","alt"]){
  try{
   const a2=authOfInst(inst);
   if(a2&&a2.currentUser&&a2.currentUser.uid===uid)await a2.signOut();
  }catch(e){console.warn("acct remove signout",inst,e);}
 }
 try{localStorage.setItem("cc_last_remove",res);}catch(e){}
 const st=acctState();
 st.slots=st.slots.filter(x=>x.uid!==uid);
 const back=st.slots[0]?st.slots[0].uid:"";
 st.active=back;acctSave(st);
 setActiveInst(back?(instFor(back)||"default"):"default");
 acctSetPendingRemove("");
 location.reload();
}
async function acctRemove(uid){
 const st=acctState();
 if(st.slots.length<2)return toast("مفيش حساب تاني تشيله");
 const s=acctSlot(uid)||{};
 const ok=await ccDialog({text:"تشيل حساب "+acctLabel(s)+" من المتصفح؟ الإشعارات بتاعته هتقف.",confirm:"شيل"});
 if(!ok)return;
 acctSetPendingRemove(uid);
 acctSetActive(uid);
 location.reload();
}
function acctFreeInstance(){
 const def=firebase.auth();
 const alt=altAuth();
 const saved=new Set(acctState().slots.map(x=>x.uid));
 /* تطبيق فاضي الأول، وبعده تطبيق فيه جلسة مش محفوظة (يعني قديمة)، وممنوع نسجّل
    دخول على تطبيق شايل جلسة حساب محفوظ — كده كنا بنضيّع جلسة حد */
 if(!def.currentUser)return {auth:def,inst:"default"};
 if(alt&&!alt.currentUser)return {auth:alt,inst:"alt"};
 if(def.currentUser&&!saved.has(def.currentUser.uid))return {auth:def,inst:"default"};
 if(alt&&alt.currentUser&&!saved.has(alt.currentUser.uid))return {auth:alt,inst:"alt"};
 return null;
}
function acctAdd(){
 const st=acctState();
 if(st.slots.length>=2)return toast("الحد حسابين على المتصفح");
 const pick=acctFreeInstance();
 if(!pick)return toast("مفيش مكان لحساب تاني في المتصفح ده");
 const alt=pick.auth;
 /* signInWithPopup لازم يتنادى قبل أي await، وإلا المتصفح بيعتبر إن ضغطة المستخدم خلصت
    ويمنع النافذة، والنتيجة إن مفيش حاجة بتحصل خالص */
 let p;
 try{
  p=alt.signInWithPopup(new firebase.auth.GoogleAuthProvider());
 }catch(e){
  return toast((e&&e.message)||"فشل تسجيل الدخول للحساب التاني");
 }
 p.then(()=>{
  try{alt.setPersistence(firebase.auth.Auth.Persistence.LOCAL);}catch(e){}
  const u=alt.currentUser;
  if(!u)return toast("الحساب التاني ما اتسجّلش");
  if(u.uid===acctActive()){try{alt.signOut();}catch(e){}return toast("ده نفس الحساب الشغال");}
  acctUpsert({uid:u.uid,inst:pick.inst,email:u.email||"",name:u.displayName||"",photo:u.photoURL||"",phone:""});
  setActiveInst(pick.inst);acctSetEntered(u.uid);acctSetActive(u.uid);location.reload();
 }).catch(e=>{
  const code=(e&&e.code)||"";
  if(code==="auth/popup-closed-by-user"||code==="auth/cancelled-popup-request")return;
  if(code==="auth/popup-blocked")return toast("المتصفح منع النافذة — اسمح بالنوافذ المنبثقة وجرّب تاني");
  toast((e&&e.message)||"فشل تسجيل الدخول للحساب التاني");
 });
}
function renderAccounts(){
 const box=$("accountsBox");
 if(!box)return;
 box.replaceChildren();
 const st=acctState();
 const act=st.active||(me&&me.uid)||"";
 const list=st.slots.length?st.slots:(me?[{uid:me.uid,inst:"default",name:prof&&prof.name,phone:myPhone,photo:prof&&prof.photo}]:[]);
 if(!list.length)return;
 list.forEach(s=>{
  const row=document.createElement("div");
  row.className="acct-row"+(s.uid===act?" on":"");
  const av=document.createElement("img");
  av.className="acct-av";av.alt="";
  av.src=s.photo||initialAvatar(acctLabel(s),44);
  const tx=document.createElement("div");tx.className="acct-tx";
  const nm=document.createElement("div");nm.className="acct-nm";nm.textContent=acctLabel(s);
  const ph=document.createElement("div");ph.className="acct-ph";
  const phv=acctPhone(s);
  if(phv){const bdi=document.createElement("bdi");bdi.textContent=phv;ph.append(bdi);}
  tx.append(nm,ph);
  const chk=document.createElement("div");chk.className="acct-chk"+(s.uid===act?" on":"");
  if(s.uid===act)chk.textContent="✓";
  row.append(av,tx,chk);
  if(s.uid!==act){
   const del=document.createElement("button");
   del.type="button";del.className="acct-del";del.title="شيل الحساب";
   del.setAttribute("aria-label","شيل الحساب");
   del.textContent="×";
   del.onclick=e=>{e.stopPropagation();acctRemove(s.uid);};
   row.append(del);
   row.onclick=()=>acctSwitch(s.uid);
   /* على اللمس: ضغطة مطوّلة برضه بتشيل */
   let t=null;
   row.addEventListener("touchstart",()=>{t=setTimeout(()=>acctRemove(s.uid),650);},{passive:true});
   row.addEventListener("touchend",()=>{if(t)clearTimeout(t);});
   row.addEventListener("touchmove",()=>{if(t)clearTimeout(t);});
  }
  box.append(row);
 });
 const add=$("acctAdd");
 if(add){
  add.hidden=st.slots.length>=2;
  add.onclick=()=>acctAdd();
 }
}


/* ===== شاشة اختيار الحساب عند الفتح =====
   قاعدة الظهور: حسابين محفوظين => الشاشة دايمًا. حساب واحد بجلسة شغالة => دخول مباشر.
   حساب واحد بجلسة ميتة => الشاشة، عشان يسجّل الدخول من غير تخمين. */
const ENTERED_KEY="cc_entered";
function acctEntered(){try{return sessionStorage.getItem(ENTERED_KEY)||"";}catch(e){return "";}}
function acctSetEntered(uid){try{uid?sessionStorage.setItem(ENTERED_KEY,uid):sessionStorage.removeItem(ENTERED_KEY);}catch(e){}}
/* جلسة أي تطبيق فايربيز بتترجع بعد لحظة من التحميل. قبل ما التطبيقين يقولوا كلمتهم
   الضغط على الحساب متمنوع، عشان مايفتحش تسجيل دخول جوجل لمجرد إن الجلسة لسه بترجع */
const acctSeen={default:false,alt:false};
function acctMarkSeen(inst){
 if(!inst||acctSeen[inst])return;
 acctSeen[inst]=true;
 const c=$("chooser");
 if(c&&!c.hidden)renderChooser();
}
function acctSettled(uid){
 if(acctLive(uid))return true;
 return acctSeen.default&&acctSeen.alt;
}
function acctLive(uid){const a=authFor(uid);return !!(a&&a.currentUser&&a.currentUser.uid===uid);}
/* الجلسة اللي التوكن بتاعها مش بيتجدّد مش جلسة: لازم تتحسب "محتاج تسجيل دخول" قبل ما
   الضغط يوديه لتطبيق كل قراءة فيه هتفشل */
const acctChecked=Object.create(null),acctDead=Object.create(null),acctChecking=Object.create(null),acctUnknown=Object.create(null);
/* التوكن هو اللي يقول الجلسة شغالة ولا لأ، مش وجود currentUser.
   "dead" يعني التوكن مش بيتجدّد (جلسة اتقفلت من جهاز تاني، كلمة السر اتغيرت، الجلسة خلصت).
   "unknown" يعني الشبكة مقطوعة: مبنحكمش على الجلسة من غير اتصال. */
function acctVerify(uid,user){
 const u=user||(acctLive(uid)?authFor(uid).currentUser:null);
 if(!u||typeof u.getIdToken!=="function")return Promise.resolve("unknown");
 let p;
 try{p=u.getIdToken(true);}catch(e){p=Promise.reject(e);}
 return Promise.resolve(p).then(()=>"live").catch(e=>{
  const code=String((e&&e.code)||"");
  if(code==="auth/network-request-failed"||navigator.onLine===false)return "unknown";
  if(/user-token-expired|invalid-credential|invalid-user-token|user-disabled|user-not-found|token-revoked|requires-recent-login|user-mismatch|invalid-refresh-token/i.test(code))return "dead";
  return "unknown";
 });
}
function refreshChooser(){}
function acctCheck(uid){
 if(acctChecked[uid]||acctChecking[uid])return acctChecking[uid]||Promise.resolve(acctDead[uid]===true);
 const a=acctLive(uid)?authFor(uid):null;
 if(!a){acctChecked[uid]=true;return Promise.resolve(true);}
 acctChecking[uid]=acctVerify(uid,a.currentUser).then(v=>{
  if(v==="dead"){acctDead[uid]=true;delete acctUnknown[uid];}
  else if(v==="unknown"){delete acctDead[uid];acctUnknown[uid]=true;}
  else {delete acctDead[uid];delete acctUnknown[uid];}
  return v==="dead";
 }).then(dead=>{
  delete acctChecking[uid];
  acctChecked[uid]=true;
  refreshChooser();
  return dead;
 });
 return acctChecking[uid];
}
function acctReady(uid){
 if(!acctSettled(uid))return false;
 if(acctChecked[uid])return true;
 if(!acctLive(uid)){acctChecked[uid]=true;return true;}
 acctCheck(uid);
 setTimeout(()=>{if(!acctChecked[uid]){acctChecked[uid]=true;acctUnknown[uid]=true;refreshChooser();}},3000);
 return false;
}
const APP_SIGNIN_KEY="cc_app_signin_tried";
/* دخول التطبيق لازم يكون محسوم: الحساب اللي دخل آخر مرة هو اللي بيتبعت للتطبيق.
   لو جلسته ميتة بنسجّل دخول نفس الحساب بـlogin_hint، مش بنسيب المتصفح يختار
   حساب جوجل تاني. مرة واحدة في الجلسة عشان ما نلفّش في حلقة لو الاتنين فشلوا. */
function acctAppSignIn(){
 try{
  if(!APP_HANDOFF||sessionStorage.getItem(APP_SIGNIN_KEY)==="1")return;
  const uid=acctActive();if(!uid)return;
  const slot=acctSlot(uid)||{};if(!slot.email)return;
  const pick=acctFreeInstance();if(!pick)return;
  sessionStorage.setItem(APP_SIGNIN_KEY,"1");
  authAttemptStart("google");
  setActiveInst(pick.inst);
  pick.auth.signInWithRedirect(googleProvider(slot.email));
 }catch(e){console.warn("app sign-in",e);}
}
function chooserNeeded(){
 /* حساب واحد بس: مفيش شاشة اختيار ومفيش «حساب تاني»؛ الحساب اللي دخل هو حساب الموقع */
 return false;
}
function renderChooser(){
 const box=$("chooserRows");
 if(!box)return;
 box.replaceChildren();
 const st=acctState();
 st.slots.forEach(s=>{
  const row=document.createElement("button");
  row.type="button";row.className="acct-row chooser-row";row.dataset.uid=s.uid;
  const av=document.createElement("img");av.className="acct-av";av.alt="";
  av.src=s.photo||initialAvatar(acctLabel(s),44);
  const tx=document.createElement("div");tx.className="acct-tx";
  const nm=document.createElement("div");nm.className="acct-nm";nm.textContent=acctLabel(s);
  const ph=document.createElement("div");ph.className="acct-ph";
  const phv=acctPhone(s);
  if(phv){const b=document.createElement("bdi");b.textContent=phv;ph.append(b);}
  const ready=acctReady(s.uid);
  const dead=!!acctChecked[s.uid]&&(!!acctDead[s.uid]||!acctLive(s.uid));
  tx.append(nm,ph);
  if(dead){
   const t=document.createElement("div");t.className="acct-dead";t.textContent="محتاج تسجيل دخول";
   tx.append(t);
  }
  const chk=document.createElement("div");chk.className="acct-chk"+(s.uid===acctActive()?" on":"");
  if(s.uid===acctActive())chk.textContent="✓";
  row.append(av,tx,chk);
  row.disabled=!ready;
  if(!ready)row.classList.add("acct-wait");
  row.onclick=()=>acctPick(s.uid);
  box.append(row);
 });
 const add=$("chooserAdd");
 if(add)add.hidden=st.slots.length>=2;
 /* بنجهّز كود التسليم لكل حساب من دلوقتي، عشان اختيار الحساب نفسه هو اللي يفتح التطبيق */
 appPrefetchNonces();
}
function acctEnter(uid){
 const live=instFor(uid);
 if(!live)return false;
 setActiveInst(live);acctSetEntered(uid);acctSetActive(uid);
 /* وضع التطبيق: بنسلّم على نفس ضغطة الاختيار، مش reload وضغطة تانية */
 if(APP_HANDOFF&&appHandoffFor(uid))return true;
 location.reload();return true;
}
function acctPick(uid){
 /* الجلسة اللي التوكن بتاعها اتأكد إنه بيتجدّد هي بس اللي بتدخل على طول */
 if(acctDead[uid])return acctPickDead(uid);
 if(acctChecked[uid]&&!acctUnknown[uid]){if(acctEnter(uid))return;}
 if(!acctChecked[uid]&&acctChecking[uid]){
  /* فيه تحقق شغال دلوقتي: بنستناه بدل ما ندخل بالظن */
  acctChecking[uid].then(dead=>{if(dead){renderChooser();return;}if(!acctEnter(uid))acctPickDead(uid);});
  return;
 }
 if(acctUnknown[uid]||!acctChecked[uid]){
  /* مش متأكدين من الجلسة: بنسأل التوكن قبل ما ندخل، والضغطة دي مش بتفتح بوب-أب */
  const row=document.querySelector('.chooser-row[data-uid="'+String(uid).replace(/"/g,"")+'"]');
  if(row){row.disabled=true;row.classList.add("acct-wait");}
  acctCheck(uid).then(dead=>{
   if(dead){renderChooser();return;}
   if(!acctEnter(uid))acctPickDead(uid);
  }).catch(()=>{if(!acctEnter(uid))acctPickDead(uid);});
  return;
 }
 acctPickDead(uid);
}
function acctPickDead(uid){
 /* جلسة ميتة أو مش موجودة: تسجيل دخول جوجل بنفس الحساب المحفوظ، مش بأي حساب تاني.
    signInWithPopup لازم يتنادى في نفس لحظة الضغط، فمفيش أي await قبله */
 const slot=acctSlot(uid)||{};
 /* التطبيق الفاضي: مش بنسجّل دخول على تطبيق فيه جلسة حساب تاني، عشان ما نضيّعش جلسة حد */
 const pick=acctFreeInstance();
 if(!pick)return toast("مفيش مكان لحساب تاني في المتصفح ده");
 const inst=pick.auth;
 authAttemptStart("google");
 let p;
 try{
  p=signInWithFallback(inst,googleProvider(slot.email));
 }catch(e){
  return toast((e&&e.message)||"فشل تسجيل الدخول");
 }
 p.then(()=>{
  const u=inst.currentUser;
  if(!u)return toast("ما اتسجّلش");
  if(u.uid!==uid){
   /* حساب تاني اتفتح بالغلط: بنقفل جلسته ومبنلمسش الحسابات المحفوظة */
   try{inst.signOut();}catch(e){}
   return toast("الحساب اللي دخلت بيه مش «"+acctLabel(slot)+"» — جرّب تاني");
  }
  acctUpsert({uid:uid,inst:pick.inst,email:u.email||slot.email||"",name:u.displayName||slot.name||"",photo:u.photoURL||slot.photo||""});
  acctChecked[uid]=true;delete acctDead[uid];
  setActiveInst(pick.inst);acctSetEntered(uid);acctSetActive(uid);location.reload();
 }).catch(e=>{
  const code=(e&&e.code)||"";
  if(code==="auth/popup-closed-by-user"||code==="auth/cancelled-popup-request")return;
  if(code==="auth/popup-blocked")return toast("المتصفح منع النافذة — اسمح بالنوافذ المنبثقة وجرّب تاني");
  toast((e&&e.message)||"فشل تسجيل الدخول");
 });
}
function acctChooseAnother(){
 const st=acctState();
 if(st.slots.length>=2)return toast("الحد حسابين على المتصفح");
 const pick=acctFreeInstance();
 if(!pick)return toast("مفيش مكان لحساب تاني في المتصفح ده");
 const a=pick.auth;
 a.signInWithPopup(googleProvider(""))
  .then(()=>{
   const u=a.currentUser;
   if(!u)return;
   acctUpsert({uid:u.uid,inst:pick.inst,email:u.email||"",name:u.displayName||"",photo:u.photoURL||"",phone:""});
   setActiveInst(pick.inst);acctSetEntered(u.uid);acctSetActive(u.uid);location.reload();
  })
  .catch(e=>{if(e&&/popup-closed|cancelled/.test(e.code||""))return;toast((e&&e.message)||"فشل تسجيل الدخول");});
}

/* App handoff: only when the site is opened as ?app=1, which is how the Android app enters.
   الرجوع للتطبيق لازم يبقى بضغطة من المستخدم: كروم بيرفض تنقّل الصفحة لمخطط مش http(s)
   من غير إيماءة، فكان الرجوع بيفشل في صمت والتطبيق بيقف مستني ورا التاب. */
const APP_HANDOFF=/(?:^|[?&])app=1(?:&|$)/.test(location.search);
const APP_PACKAGE="com.alamchat.app";
/* الكود بيستخدم مرة واحدة وبيموت بعد ٦٠ ثانية، فبنجدده قبل ما يموت */
const APP_NONCE_TTL=50000;
let appNonce="",appNonceAt=0,appNonceBusy=false,appNonceTimer=0,appReturnStarted=false;
/* كود لكل حساب على حدة: شاشة اختيار الحساب بتجهّز كود كل حساب قبل ما المستخدم يضغط،
   فالتسليم بيحصل على نفس الضغطة بدل ما يستنى طلب شبكة بعدها (كروم بيرفض التنقّل
   لمخطط مش http من غير إيماءة، فالتسليم بعد انتظار كان بيفشل في صمت) */
const appNonceMap={},appNonceBusyU={};
function appNonceFresh(){return !!appNonce&&(Date.now()-appNonceAt)<APP_NONCE_TTL;}
function appNonceFreshFor(uid){const e=appNonceMap[uid];return !!e&&(Date.now()-e.at)<APP_NONCE_TTL;}
function appNonceTake(uid){const e=appNonceMap[uid];if(!e||(Date.now()-e.at)>=APP_NONCE_TTL)return "";delete appNonceMap[uid];return e.n;}
function appIntentUrl(nonce){
 const back=location.origin+location.pathname;
 return "intent://auth?n="+encodeURIComponent(nonce)+"#Intent;scheme=alamchat;package="+APP_PACKAGE+
  ";S.browser_fallback_url="+encodeURIComponent(back)+";end";
}
function appPlainUrl(nonce){return "alamchat://auth?n="+encodeURIComponent(nonce);}
function appOpen(url){location.href=url;}
/* App Links: نفس النطاق على https بيفتح التطبيق من غير أي ضغطة لما النطاق متحقق.
   لو التطبيق مافتحش، المتصفح بيحمّل /auth واللي فيه بيجرّب الـintent ويوري الزرار. */
function appLinkUrl(nonce){return location.origin+"/auth?n="+encodeURIComponent(nonce);}
function appOpenAuto(nonce){try{location.href=appLinkUrl(nonce);}catch(e){}}
function appReturnNote(text){const n=$("appReturnNote");if(n)n.textContent=text;}
function appReturnLinks(){
 const plain=$("appReturnPlain");
 if(plain)plain.href=appNonceFresh()?appPlainUrl(appNonce):"#";
 /* الزرار بقى رابط حقيقي بنفس الرابط: التنقّل بـJS على intent:// بيتحجب في كروم،
    لكن ضغطة على <a href="alamchat://..."> بتوصل للتطبيق */
 const main=$("appReturnBtn");
 if(main&&main.tagName==="A"){
  if(appNonceFresh())main.href=appPlainUrl(appNonce);
  else main.href="#";
 }
}
/* إعادة المحاولة قبل إعلان الفشل: أول محاولة على طول، وبعدها ٤٠٠ مللي ثم ١٢٠٠ مللي.
   السبب إن الـ DNS على الموبايل بيفشل أول مرة والراديو لسه صاحي، والمحاولة التانية بتنجح. */
const HANDOFF_BACKOFF=[0,400,1200];
/* ملاحظة الفشل بتقول المطلوب، مش اللي حصل: مفيش اسم سيرفر ولا كلام إنجليزي */
const APP_HANDOFF_FAIL="تعذر الاتصال. اتأكد من الإنترنت واضغط «ارجع للتطبيق» عشان نجرّب تاني.";
const APP_HANDOFF_CONNECTING="بنتصل… بنجهّز رابط الرجوع للتطبيق";
function handoffNetError(e){
 if(!e)return true;
 if(typeof navigator!=="undefined"&&navigator.onLine===false)return true;
 const t=String(e.message||e.name||e)+" "+String(e.code||"");
 return /network|fetch|load failed|name not resolved|dns|unavailable|timeout|timed out|connection|offline|abort/i.test(t);
}
async function handoffPost(user){
 let lastErr=null;
 for(let i=0;i<HANDOFF_BACKOFF.length;i++){
  if(HANDOFF_BACKOFF[i])await new Promise(r=>setTimeout(r,HANDOFF_BACKOFF[i]));
  try{
   const idToken=await user.getIdToken();
   const r=await fetch(HANDOFF_BASE+"/handoff",{method:"POST",headers:{"content-type":"text/plain"},body:JSON.stringify({idToken:idToken})});
   const d=await r.json().catch(()=>({}));
   if(d&&d.nonce)return String(d.nonce);
   lastErr=new Error(String((d&&(d.err||d.error))||"handoff"));
   /* السيرفر رد ورفض الطلب: مش مشكلة شبكة، فالتكرار مش هيفيد */
   if(r.ok||r.status<500)throw lastErr;
   if(!handoffNetError(lastErr))throw lastErr;
  }catch(e){
   lastErr=e;
   if(!handoffNetError(e))throw e;
  }
 }
 throw lastErr||new Error("handoff");
}
async function appFetchNonceFor(user){
 const uid=user&&user.uid;
 if(!uid)return "";
 if(appNonceFreshFor(uid))return appNonceMap[uid].n;
 if(appNonceBusyU[uid])return (appNonceMap[uid]||{}).n||"";
 appNonceBusyU[uid]=true;
 try{
  const n=await handoffPost(user);
  appNonceMap[uid]={n:n,at:Date.now()};
  return n;
 }finally{appNonceBusyU[uid]=false;}
}
async function appFetchNonce(user){
 const n=await appFetchNonceFor(user);
 if(user&&user.uid&&appNonceMap[user.uid]){appNonce=appNonceMap[user.uid].n;appNonceAt=appNonceMap[user.uid].at;}
 return n;
}
/* بنجهّز كود كل حساب محفوظ وجلسه شغالة قبل ما المستخدم يختار */
function appPrefetchNonces(){
 if(!APP_HANDOFF)return;
 try{
  acctState().slots.forEach(function(s){
   if(!s||!s.uid||appNonceFreshFor(s.uid))return;
   const u=activeAuthUser(s.uid);
   if(u)appFetchNonceFor(u).catch(function(){});
  });
 }catch(e){}
}
function appStartNonceTimer(user){
 if(appNonceTimer)return;
 appNonceTimer=setInterval(function(){
  const box=$("appReturn");
  if(!APP_HANDOFF||!box||box.hidden||document.hidden)return;
  appFetchNonce(user).then(appReturnLinks).catch(function(){});
 },30000);
}
/* بننقّل على نفس الضغطة: مفيش انتظار بين اختيار الحساب وفتح التطبيق */
function appFireIntent(){
 if(!appNonceFresh())return false;
 const n=appNonce;
 appNonce="";appNonceAt=0;appReturnLinks();
 appReturnNote("بنحاول نفتح التطبيق… لو مافتحش، اضغط «ارجع للتطبيق» تاني، أو افتح تطبيق CloverChat من الشاشة الرئيسية.");
 appOpenAuto(n);
 return true;
}
function appHandoffFor(uid){
 const user=activeAuthUser(uid);
 if(!user)return false;
 appChooserPending=false;appReturnStarted=false;
 /* الكود جاهز من شاشة الاختيار: بننقّل على نفس الضغطة، من غير أي انتظار */
 if(appNonceFreshFor(uid)){
  appAutoFire=false;
  if(!appHandoffScreen(user))return false;
  const n=appNonceTake(uid);
  appReturnNote("بنحاول نفتح التطبيق… لو مافتحش، اضغط «ارجع للتطبيق» تاني، أو افتح تطبيق CloverChat من الشاشة الرئيسية.");
  appReturnLinks();
  appOpenAuto(n);
  appFetchNonce(user).then(appReturnLinks).catch(function(){});
  return true;
 }
 appAutoFire=true;
 try{appHandoff(user);}catch(e){return false;}
 return true;
}
function appReturnTap(user){
 if(!appNonceFresh()){
  appReturnNote(APP_HANDOFF_CONNECTING);
  appFetchNonce(user).then(function(){
   appReturnLinks();
   appReturnNote("");
  }).catch(function(){
   appReturnNote(APP_HANDOFF_FAIL);
  });
  return;
 }
 /* الضغطة نفسها هي الإيماءة، فبننقّل على طول من غير أي انتظار */
 const url=appIntentUrl(appNonce);
 appNonce="";appNonceAt=0;appReturnLinks();
 appReturnNote("بنحاول نفتح التطبيق… لو مافتحش، اضغط «ارجع للتطبيق» تاني، أو افتح تطبيق CloverChat من الشاشة الرئيسية.");
 appOpen(url);
 /* لو لسه إحنا اللي على الشاشة يبقى التطبيق مافتحش: بنجهّز كود جديد على طول
    عشان الضغطة الجاية تبقى جاهزة من غير ما يستنى */
 setTimeout(function(){
  if(document.hidden)return;
  appFetchNonce(user).then(appReturnLinks).catch(function(){});
 },2000);
}
function appHandoffScreen(user){
 if(!APP_HANDOFF||!user||appReturnStarted||appChooserPending)return false;
 appReturnStarted=true;
 appReturnPending=true;
 const btn=$("appReturnBtn");
 if(btn){
  if(btn.tagName==="A"){
   /* رابط حقيقي: لو الكود جاهز بنسيب المتصفح يفتح alamchat:// بنفسه */
   btn.onclick=function(ev){
    if(!appNonceFresh()){ev.preventDefault();appReturnTap(user);}
   };
  }else{
   btn.onclick=function(){appReturnTap(user);};
  }
 }
 show("appReturn");
 return true;
}
function appHandoff(user){
 if(!appHandoffScreen(user))return;
 appReturnNote(APP_HANDOFF_CONNECTING);
 appFetchNonce(user).then(function(){
  appReturnLinks();
  /* نجحت المحاولة: الملاحظة تتشال بالكامل، مفيش أي أثر للفشل على الشاشة */
  appReturnNote("");
  appStartNonceTimer(user);
  if(appAutoFire){appAutoFire=false;appFireIntent();}
 }).catch(function(e){
  console.warn("App handoff failed",e);
  appReturnNote(APP_HANDOFF_FAIL);
  appStartNonceTimer(user);
 });
}
function acctAuthChanged(user,inst){
 /* البروفايل مفتوح والحساب اتغيّر: الصفوف لازم تتحدّث، مش تفضل على القديم */
 try{
  const m=$("modal"),sp=$("settingsPage");
  if(((m&&!m.hidden)||(sp&&!sp.hidden))&&inst===ACTIVE_INST)renderLinked();
 }catch(e){}
 /* التطبيق التاني مش هو الشغال: بنسجّل بس إنه قال كلمته */
 if(inst!==ACTIVE_INST)return;
 if(!user){
  /* خرج: الحساب بيمشي بكل حاجة بتاعته، مفيش أثر بيفضل على المتصفح */
  const outUid=acctActive()||(me&&me.uid)||"";
  acctPurge(outUid);acctWipeMemory();
  if(!acctActive()||APP_HANDOFF){me=null;prof=null;myPhone="";stopAll();show("login");initGoogleOneTap();}
  /* محاولة دخول خلصت من غير حساب صالح: بنقولها بنفس جملة التطبيق ونعرض «جرّب تاني» */
  const att0=authAttemptRead();
  if(att0&&(!att0.t||Date.now()-att0.t>1500)){authFailRecord(att0.p,"");}
  return;
 }
 /* سجّلت بحساب مختلف على نفس التطبيق الشغال: الحساب اللي دخل دلوقتي هو اللي يبقى الشغال.
    من غير ده كان الصفوف وزراير Google وGitHub بيفضلوا على الحساب القديم بعد أي تسجيل بحساب تاني */
 const actNow=acctActive();
 if(actNow&&actNow!==user.uid){
  /* حساب تاني دخل: حساب الموقع بقى هو ده، وكل حاجة بتاعة اللي قبله بتتشال */
  acctPurge(actNow);acctWipeMemory();
  acctUpsert({uid:user.uid,inst:inst,email:user.email||""});
  acctSetActive(user.uid);acctSetEntered(user.uid);
 }
 /* في دخول التطبيق اللي دخل دلوقتي هو الحساب اللي بيتبعت للتطبيق، حتى لو فيه حساب تاني متسجّل */
 if(APP_HANDOFF){const a0=acctActive();if(a0!==user.uid){acctUpsert({uid:user.uid,inst:inst,email:user.email||""});acctSetActive(user.uid);acctSetEntered(user.uid);}}
 const act=acctActive();
 /* me ما بيتغيّرش غير للحساب النشط، وهو نفسه الحساب اللي على تطبيق فايربيز الشغال */
 if(act&&act!==user.uid)return;
 if(!act)acctSetActive(user.uid);
 acctSetEntered(user.uid);
 me=user;bootUid=user.uid;stopAll();
 acctUpsert({uid:user.uid,inst:inst,email:user.email||""});
 acctChecked[user.uid]=true;delete acctDead[user.uid];
 authAttemptDone();
 /* الجلسة بتتحقق من التوكن: لو مش بيتجدّد، الحساب مش داخل، وبنرجّعه لتسجيل الدخول */
 acctVerify(user.uid,user).then(v=>{
  if(v!=="dead")return;
  acctDead[user.uid]=true;
  try{refreshChooser();}catch(e){}
  const a=authFor(user.uid);
  if(!a)return;
  /* بنقفل الجلسة الميتة: onAuthStateChanged هيمشي بمساره المعتاد للتسجيل */
  Promise.resolve(a.signOut()).catch(()=>{});
 });
 appHandoff(user);
 boot().catch(e=>{console.error(e);toast("تعذر تحميل الحساب. حاول تاني.");});
}
auth.onAuthStateChanged(user=>{acctMarkSeen(ACTIVE_INST);acctAuthChanged(user,ACTIVE_INST);});
setTimeout(()=>{acctMarkSeen("default");acctMarkSeen("alt");},2500);
/* جلسة الحساب التاني من النسخة القديمة بتتقفل خلاص: الموقع بقى حساب واحد */
try{
 if(firebase.apps.some(function(a){return a.name===ALT_NAME;})){
  const _altAuth=firebase.app(ALT_NAME).auth();
  if(_altAuth&&_altAuth.currentUser)_altAuth.signOut().catch(function(){});
 }
}catch(e){}
/* لو الدخول اتعمل بالتحويل (متصفح التطبيق) النتيجة بترجع هنا */
try{
 auth.getRedirectResult().then(function(r){
  if(r&&r.user)return;
  /* تحويل رجع من غير حساب: بنقول السبب بالطريقة اللي جرّبها */
  const att=authAttemptRead();
  if(att)authFailRecord(att.p,"");
 }).catch(function(e){
  const att=authAttemptRead()||{};
  authFailRecord(att.p||"",(e&&e.code)||"");
 });
}catch(e){}
/* سجل المستخدم بيتكتب من رسايله هو: كل واحد بيكتب سجله بنفسه، مفيش كتابة على حساب حد تاني */
async function healOwnRecord(uid){
 try{
  const cur=await db.ref("users/"+uid).once("value");
  const doc=cur.val()||{};
  if(doc.name)return doc;
  /* السجل من غير اسم: بنعرض اسم الحساب فورًا بدل ما نستنى قراءة الغرفة العامة
     وكل محادثات المستخدم و40 سجل رسايل قبل أي عرض. التكميل الكامل بيكمّل في
     الخلفية، ولو لقى اسم أحسن بيكتبه ويحدّث الشاشة. */
  const quick=String((me&&me.displayName)||"").trim();
  if(quick){
   healOwnRecordDeep(uid,doc).catch(()=>{});
   return {...doc,name:quick,photo:doc.photo||(me&&me.photoURL)||""};
  }
  return await healOwnRecordDeep(uid,doc);
 }catch(e){console.warn("تعذر تجهيز سجل المستخدم",e);return null;}
}
async function healOwnRecordDeep(uid,doc){
 try{
  if(!doc){const cur=await db.ref("users/"+uid).once("value");doc=cur.val()||{};if(doc.name)return doc;}
  let best={t:-1,name:"",photo:""};
  const consider=m=>{
   if(!m||m.uid!==uid)return;
   const t=Number(m.time)||0;
   if(t>=best.t&&(m.name||m.photo))best={t,name:m.name||"",photo:m.photo||""};
  };
  try{const g=await db.ref("chat").once("value");g.forEach(c=>consider(c.val()));}catch(e){}
  try{
   const uc=await db.ref("userChats/"+uid).once("value");
   const ids=[];uc.forEach(c=>{if(c.key)ids.push(c.key);});
   for(const id of ids.slice(0,40)){
    try{const ms=await db.ref("chats/"+id+"/messages").once("value");ms.forEach(c=>consider(c.val()));}catch(e){}
   }
  }catch(e){}
  /* الاسم والصورة من حساب Google اللي دخل بيه، ولو مش موجودين من رسايله */
  const name=best.name||doc.name||(me&&me.displayName)||"";
  if(!name)return doc;
  const patch={name};
  const photo=best.photo||(me&&me.photoURL)||"";
  if(!doc.photo&&photo)patch.photo=photo;
  /* update مش set: بنكمّل الناقص ومبنمسحش أي حاجة موجودة */
  await db.ref("users/"+uid).update(patch);
  try{
   if(me&&me.uid===uid&&typeof prof==="object"&&prof){prof={...prof,...patch};}
   if(typeof patchUserEverywhere==="function")patchUserEverywhere(uid,{...doc,...patch});
   if(typeof tabAvatar==="function")tabAvatar();
  }catch(e){}
  return {...doc,...patch};
 }catch(e){console.warn("تعذر تجهيز سجل المستخدم",e);return null;}
}
/* ── اسم المستخدم الحقيقي ─────────────────────────────────────────────
   مصدر الحقيقة هو مؤشر usernames: المفتاح اللي قيمته uid بتاعك.
   سجل users/<uid>/username ممكن يفضل فيه يوزر قديم بعد أي تغيير اسم،
   فبنعرض اللي المؤشر بيقوله بدل ما نصدّق السجل على طول. */
function pickUsername(rec,index,uid){
 const cur=String((rec&&rec.username)||"");
 if(cur&&index&&index[cur]===uid)return cur;
 let found="";
 if(index)Object.keys(index).forEach(function(k){if(!found&&index[k]===uid)found=k;});
 return found||cur;
}
async function authUsername(uid,rec){
 const cur=String((rec&&rec.username)||"");
 try{
  if(cur){
   const one=await db.ref("usernames/"+cur).once("value");
   if(one.val()===uid)return cur;
  }
  const all=await db.ref("usernames").once("value");
  const map={};
  all.forEach(function(c){map[c.key]=c.val();});
  return pickUsername(rec,map,uid);
 }catch(e){return cur;}
}
async function boot(){
 const uid=me?.uid;if(!uid)return;
 const pend=acctPendingRemove();
 if(pend&&pend===uid){await acctFinishRemove(uid);return;}
 const healed=await healOwnRecord(uid);
 if(me?.uid!==uid)return;
 const s=healed?{exists:()=>true,val:()=>healed}:await db.ref("users/"+uid).once("value");
 if(me?.uid!==uid)return;
 /* اليوزر المعروض بيتحدد من المؤشر مش من السجل لو السجل متأخر */
 /* اسم المستخدم مش محتاج يوقف العرض: لو السجل فيه يوزر بنستخدمه فورًا ونتحقق منه
    في الخلفية، ولو مفيش يوزر بنستنى البحث زي الأول، لأن شاشة الإعداد بتعتمد عليه. */
 const recDoc=s.exists()?(s.val()||{}):null;
 const recHasUser=recDoc?String(recDoc.username||"").trim():"";
 let recUser="";
 if(recDoc){
  if(recHasUser){
   recUser=recHasUser;
   (async()=>{try{
    const ok=await authUsername(uid,recDoc);
    if(ok&&ok!==recUser){
     recUser=ok;
     if(prof&&typeof prof==="object")prof.username=ok;
     try{patchUserEverywhere(uid,{...(prof||{}),username:ok});}catch(e){}
    }
   }catch(e){}})();
  }else{
   recUser=await authUsername(uid,recDoc);
  }
 }
 if(me?.uid!==uid)return;
 /* آخر رقم اتحفظ على الجهاز: بيتعرض فورًا، والنداء بيصحّحه في الخلفية.
    لو مفيش حاجة محفوظة بنستنى الرد الأول زي الأول، وبعدها بنحفظه. */
 myPhone=phoneCached(uid);
 /* رقم الحساب مش بيوقف الصفحة خلاص: الشيل بيترسم باللي متحفظ (أو بمن غير رقم)،
    والنداء بيرجع في الخلفية ويصحّح الرقم ويرسم الحسابات المرتبطة. قبل كده، أول
    تحميل على جهاز مالوش رقم متحفظ كان بيستنى النداء ده قبل ما يعرض أي حاجة. */
 (async()=>{
  try{
   const p=await api("/phone/me",{idToken:await me.getIdToken()});
   const ph=p.phone||"";
   if(ph!==myPhone){
    myPhone=ph;phoneRemember(uid,ph);
    try{acctUpsert({uid:uid,phone:ph});}catch(e){}
    try{renderLinked();}catch(e){}
   }
  }catch(e){console.warn("Phone lookup failed",e);}
 })();
 acctMigrateKeys(uid);
 acctUpsert({uid:uid,inst:(instFor(uid)||ACTIVE_INST),email:me.email||"",
  name:(healed&&healed.name)||me.displayName||"",phone:myPhone,photo:(healed&&healed.photo)||me.photoURL||"",
  handle:(recUser?("@"+recUser):"")});
 if(!s.exists()){
  prof=null;
  $("suName").value=me.displayName||"";
  return show("setup");
 }
 prof=s.val()||{};
 if(recUser&&prof.username!==recUser)prof.username=recUser;
 /* الحساب اللي جاي من Google أو GitHub بيدخل من غير يوزر، والتطبيق بيعرض الاسم لوحده.
    بناخده مرة واحدة قبل ما التطبيق يفتح. اللي عنده يوزر بيفتح على طول. */
 if(!String(prof.username||"").trim()){
  try{
   const who=$("unWho");
   if(who)who.textContent="حسابك: "+(prof.name||me.displayName||me.email||"");
   const ui=$("unUser");if(ui)ui.value="";
  }catch(e){}
  return show("uname");
 }
 /* الإيميل بيتحفظ في ملف المستخدم عشان التطبيق يقدر يعرضه جنب علامة الصح */
 if(me&&me.email&&prof.email!==me.email){prof.email=me.email;db.ref("users/"+uid+"/email").set(me.email).catch(function(){});}
 try{tabAvatar();}catch(e){}
 cache[uid]={uid,...prof};
 /* حسابك نفسه: الاسم والصورة والنبذة بيتحدّثوا حيًّا في كل مكان بيعرضوك */
 try{
  if(!selfProfileOff||selfProfileUid!==uid){
   if(selfProfileOff){try{selfProfileOff();}catch(e){}selfProfileOff=null;}
   selfProfileUid=uid;
   selfProfileOff=profileLive(uid,cur=>{
    prof={...(prof||{}),...cur};
    try{fillMeLine();}catch(e){}
   });
  }
 }catch(e){}
 const avatar=$("meAv");if(avatar)avatar.src=prof.photo||initialAvatar(prof.name,64);
 show("app");await pullReads(uid);watchList();loadSavedContacts();icons();restoreView();
 acctRefreshHandles();
 /* مفيش انتظار: السجل بيتكمّل في الخلفية والصفحة بتشتغل عادي */
 backfillLinkedIdentity(me);
 watchServiceWorkerUpdate();
 maybeShowUpdate();
}
/* حساب اتلينك قبل كده والسجل بتاعه ناقص: بنكمّل الإيميل واسم دخول جيت هب من الحساب
   اللي داخل دلوقتي، مرة واحدة في الجلسة لكل حساب، من غير ما نكتب فوق أي قيمة موجودة،
   ومن غير ما نستنى النتيجة قبل ما الصفحة تكمّل. */
const identityBackfilled=Object.create(null);
/* اسم دخول جيت هب هو اسم، مش إيميل: أي قيمة فيها @ أو مسافة مش اسم دخول */
function ghLoginLooks(v){const t=String(v||"").trim();return !!t&&t.indexOf("@")<0&&!/\s/.test(t);}
function ghLoginValue(pd,pr){
 const live=String((pd&&pd.displayName)||"").trim();
 if(ghLoginLooks(live))return live;
 const stored=String((pr&&pr.ghLogin)||"").trim();
 return ghLoginLooks(stored)?stored:"";
}
/* اسم دخول جيت هب مش مضمون إنه في providerData: التطبيق بيقراه من مستند المستخدم
   في Firestore (users/{uid} ثم نفس المسار في الريلتايم كبديل)، فبنجيب نفس المصدر
   هنا مرة واحدة ونحفظه في الذاكرة بدل ما الصف يطلع من غير اسم. */
const ghDocCache=Object.create(null);
async function ghLoginFromFirestore(uid){
 if(!uid)return "";
 if(uid in ghDocCache)return ghDocCache[uid];
 let out="";
 try{
  const fs=ACTIVE_APP.firestore();
  const snap=await fs.collection("users").doc(uid).get();
  const data=(snap&&snap.exists)?(snap.data()||{}):{};
  const raw=String(data.ghLogin||"").trim();
  if(ghLoginLooks(raw))out=raw;
 }catch(e){console.warn("firestore ghLogin",e);}
 ghDocCache[uid]=out;
 return out;
}
/* هوية الحساب من Auth نفسه: identitytoolkit lookup بيرجّع providerUserInfo لكل طريقة
   مربوطة بالحساب، وفيها اسم دخول جيت هب (screenName أو displayName) وإيميل جوجل،
   حتى لما providerData في المتصفح تطلع من غيرهم. */
async function authProviderIdentity(user,opts){
 const uid=user&&user.uid;
 if(!uid)return null;
 try{
  const tok=await user.getIdToken(!!(opts&&opts.refresh));
  const key=(firebase.app().options||{}).apiKey||"";
  if(!tok||!key)return null;
  const res=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+encodeURIComponent(key),{
   method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:tok})
  });
  if(!res||!res.ok)return null;
  const data=await res.json();
  const rec=((data&&data.users)||[])[0]||{};
  const list=rec.providerUserInfo||[];
  const gh=list.find(p=>p&&p.providerId==="github.com")||null;
  const gg=list.find(p=>p&&p.providerId==="google.com")||null;
  const ghRaw=gh?String(gh.displayName||gh.screenName||"").trim():"";
  const emailRaw=gg?String(gg.email||"").trim():"";
  return {ghLogin:ghLoginLooks(ghRaw)?ghRaw:"",email:emailRaw.indexOf("@")>0?emailRaw:""};
 }catch(e){console.warn("auth identity lookup",e);return null;}
}
/* الريلتايم بيكتب لوحده مع كل كتابة من الفساد، بس بنتأكد بنفسنا كمان:
   لو فيه قيمة موجودة هناك مش بنكتب فوقها */
async function fillRealtimeIdentity(uid,idn){
 if(!uid||!idn)return;
 const rt=rtdbHandle();
 if(!rt)return;
 try{
  const snap=await rt.ref("users/"+uid).once("value");
  const doc=(snap&&snap.val&&snap.val())||{};
  const w={};
  if(idn.email&&!String(doc.email||"").trim())w.email=idn.email;
  if(idn.ghLogin&&!ghLoginLooks(doc.ghLogin))w.ghLogin=idn.ghLogin;
  if(Object.keys(w).length)await rt.ref("users/"+uid).update(w);
 }catch(e){console.warn("rtdb identity write",e);}
}
async function backfillLinkedIdentity(user,opts){
 const uid=user&&user.uid;
 if(!uid||identityBackfilled[uid])return;
 identityBackfilled[uid]=true;
 try{
  const pd=user.providerData||[];
  const g=pd.find(p=>p.providerId==="google.com");
  const gh=pd.find(p=>p.providerId==="github.com");
  /* الهوية من Auth نفسه: lookup بيرجّع providerUserInfo لكل طريقة مربوطة بالحساب،
     وفيها اسم دخول جيت هب وإيميل جوجل، حتى لو providerData طلعت من غيرهم */
  const idn=await authProviderIdentity(user,opts);
  let email=g?String(g.email||user.email||"").trim():"";
  if(!email&&idn)email=String(idn.email||"").trim();
  /* اسم الدخول بس: لو مفيش اسم دخول حقيقي مش بنكتب الإيميل مكانه */
  const login=gh?String(gh.displayName||"").trim():"";
  let loginOk=ghLoginLooks(login)?login:"";
  if(!loginOk&&idn&&idn.ghLogin)loginOk=idn.ghLogin;
  const ghLinked=!!gh||!!(idn&&idn.ghLogin);
  if(!loginOk&&ghLinked)loginOk=await ghLoginFromFirestore(uid);
  if(loginOk)ghDocCache[uid]=loginOk;
  /* بنقرا السجل لو فيه إيميل نكتبه أو جيت هب مربوط (حتى لو مفيش اسم دخول،
     عشان نشيل قيمة غلط اتكتبت زمان) */
  if(!email&&!ghLinked)return;
  const rec=await db.ref("users/"+uid).once("value");
  const doc=(rec&&rec.val&&rec.val())||{};
  const write={};
  if(email&&!String(doc.email||"").trim())write.email=email;
  const stored=String(doc.ghLogin||"").trim();
  if(ghLinked){
   if(!stored){if(loginOk)write.ghLogin=loginOk;}
   /* قيمة قديمة غلط (إيميل اتكتب مكان اسم الدخول): بنصلّحها أو بنشيلها */
   else if(!ghLoginLooks(stored))write.ghLogin=loginOk||null;
  }
  if(Object.keys(write).length){
   await db.ref("users/"+uid).update(write);
   if(me&&me.uid===uid){prof={...(prof||{}),...write};try{renderLinked();}catch(e){}}
  }
  /* الريلتايم: نفس القيم، من غير ما نكتب فوق قيمة موجودة */
  await fillRealtimeIdentity(uid,idn||{ghLogin:loginOk,email});
 }catch(e){console.warn("identity backfill",e);}
}
function clearLinkedBlock(){
 try{const l=$("linked");if(l)l.replaceChildren();}catch(e){}
 try{const a=$("accountsBox");if(a)a.replaceChildren();}catch(e){}
}
function stopAll(){
 chatOpenToken++;listRenderToken++;
 if(msgRef)msgRef.off();if(listRef)listRef.off();
 clearMessageProfileWatches();
 msgRef=listRef=null;cur=peer=null;
 const room=$("room"),empty=$("empty"),list=$("chatList");
 if(room)room.hidden=true;if(empty)empty.hidden=false;if(list)list.replaceChildren();
}


/* ===== إشعارات الرسايل الجديدة ===== */
/* مكتبة الإشعارات بتتحمّل وقت الحاجة بس (11 كيلو): أول تشغيل للإشعارات، أو
   قارئ الرسايل في المقدمة لما الإشعارات تكون مفتوحة. زائر ما شغّلش الإشعارات
   مش بينزّلها خالص. لو التحميل فشل، المسار اللي طلبها بيعرض خطأه العادي. */
let _msgLoad=null;
function loadMessaging(){
 if(window.firebase&&firebase.messaging)return Promise.resolve(true);
 if(_msgLoad)return _msgLoad;
 _msgLoad=new Promise(res=>{
  try{
   const s=document.createElement("script");
   s.src="https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js";
   s.async=true;
   s.onload=()=>res(!!(window.firebase&&firebase.messaging));
   s.onerror=()=>res(false);
   document.head.appendChild(s);
  }catch(e){res(false);}
 });
 return _msgLoad;
}
const Notify={
 /* كل مفتاح مربوط بالحساب: حسابين في نفس المتصفح ما يشاركوش نفس الوقت ولا نفس الحالة */
 uid(){return (me&&me.uid)||"guest";},
 flagKey(){return "cc_notify:"+this.uid();},
 key(){return "cc_notify_times:"+this.uid();},
 on(){return localStorage.getItem(this.flagKey())==="1"&&("Notification" in window)&&Notification.permission==="granted";},
 times(){try{return JSON.parse(localStorage.getItem(this.key())||"{}")}catch(e){return {}}},
 save(t){try{localStorage.setItem(this.key(),JSON.stringify(t))}catch(e){}},
 label(){
  const b=$("notifyToggle");
  if(b){if(b.type==="checkbox")b.checked=this.on();else b.textContent=this.on()?"الإشعارات شغالة — اقفلها":"تشغيل إشعارات الرسايل";}
  const s=$("notifyState");
  if(s){
   if(!("Notification" in window)){s.textContent="المتصفح ده مش بيدعم الإشعارات";s.style.color="#FF9999";}
   else if(Notification.permission==="denied"){s.textContent="الإشعارات ممنوعة من إعدادات المتصفح — اسمح بها وجرّب تاني";s.style.color="#FF9999";}
   else if(this.on()){s.textContent="المتصفح متسجّل — هتوصلك إشعارات الرسايل";s.style.color="#7BD88F";}
   else {s.textContent="الإشعارات مقفولة";s.style.color="";}
  }
 },
 /* التبديل بيحكي الحقيقة: لو الإذن مش موجود يبقى مقفول، ومهما كان المحفوظ */
 sync(){
  if(!("Notification" in window))return;
  if(Notification.permission!=="granted"&&localStorage.getItem(this.flagKey())==="1"){localStorage.setItem(this.flagKey(),"0");this.unregister();}
  this.label();
 },
 async toggle(){
  if(this.on()){localStorage.setItem(this.flagKey(),"0");this.label();this.unregister();return;}
  if(!("Notification" in window)){toast("المتصفح ده مش بيدعم الإشعارات");return;}
  let p=Notification.permission;
  if(p==="default"){try{p=await Notification.requestPermission();}catch(e){}}
  if(p!=="granted"){localStorage.setItem(this.flagKey(),"0");this.label();this.unregister();toast("الإشعارات مش مسموحة من المتصفح");return;}
  localStorage.setItem(this.flagKey(),"1");this.label();
  this.save({});
  await this.register();
 },
 /* تسجيل الجهاز عند فايربيز عشان الإشعار يوصل والبريد مقفول */
 async register(){
  const s=$("notifyState");
  const say=(t,ok)=>{if(s){s.textContent=t;s.style.color=ok?"#7BD88F":"#FF9999";}};
  try{
   if(!me){say("لازم تسجّل الدخول الأول",false);return;}
   if(!("serviceWorker" in navigator)){say("المتصفح ده مش بيدعم الخدمة اللي بتوصل الإشعارات",false);return;}
   if(!(await loadMessaging())){say("مكتبة الإشعارات مش محمّلة — حدّث الصفحة وجرّب",false);return;}
   say("بنسجّل المتصفح…",true);
   /* نفس الخدمة اللي بتشغّل الموقع أوفلاين هي اللي بتستقبل الإشعارات.
      قبل كده كنا بنسجّل firebase-messaging-sw.js على نفس النطاق، فكانت بتشيل sw.js
      والموقع يفقد الأوفلاين، وأول ما الصفحة تتعمل refresh بترجع sw.js وتشيل الإشعارات. */
   await navigator.serviceWorker.register("./sw.js");
   /* أندرويد مش بيقبل التوكن غير لما الخدمة تبقى شغّالة فعلاً.
      لو الخدمة ما اشتغلتش (متصفح قديم، أو التسجيل فشل) الـready بيفضل معلّق للأبد،
      فبنستنى ١٥ ثانية وبعدها بنقول للمستخدم بدل ما يفضل على «بنسجّل المتصفح…» */
   const reg=await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_,rej)=>setTimeout(()=>rej(new Error("خدمة الإشعارات ما اشتغلتش في المتصفح ده — حدّث الصفحة وجرّب تاني")),15000))
   ]);
   const token=await firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
   if(!token){say("المتصفح رفض إنه يدّينا توكن — اقفل الإشعارات وافتحها تاني",false);return;}
   const key=token.slice(-24).replace(/[^A-Za-z0-9_-]/g,"");
   await db.ref("pushTokens/"+me.uid+"/web_"+key).set({token:token,platform:"web",at:Date.now()});
   try{localStorage.setItem("cc_token_key:"+me.uid,"web_"+key);}catch(e){}
   say("المتصفح متسجّل — هتوصلك إشعارات الرسايل",true);
  }catch(e){
   console.warn("push registration failed",e);
   say("تعذّر تسجيل المتصفح: "+((e&&e.message)||"خطأ")+" — اتأكد إنك سمحت بالإشعارات وجرّب تاني",false);
  }
 },
 unregister(){
  try{
   if(!me)return;
   /* مبنقراش pushTokens/<uid>: القواعد بتقفل القراءة عليه، فالمسح لازم يكون بالمفتاح
      اللي اتخزن وقت التسجيل */
   const uid=me.uid;
   let key="";
   try{key=localStorage.getItem("cc_token_key:"+uid)||"";}catch(e){}
   if(key){
    const rt=rtdbFor(uid);
    (rt||db).ref("pushTokens/"+uid+"/"+key).remove().catch(()=>{});
    try{localStorage.removeItem("cc_token_key:"+uid);}catch(e){}
   }
  }catch(e){}
 },
 /* زي التطبيق: كل رسالة إشعار لوحده (tag مختلف لكل رسالة)، وصورة اللي بعت هي الأيقونة،
    والضغط بيقفل إشعارات المحادثة دي كلها ويفتحها */
 show(chatId,title,body,peer,photo,mid){
  const tag=((me&&me.uid)?me.uid+"|":"")+(chatId||"cloverchat")+"#"+(mid||Date.now());
  /* نفس الرسالة ممكن توصل من الفحص ومن الدفع: منعرضهاش مرتين */
  const seen=this._seen||(this._seen={});
  if(seen[tag]&&Date.now()-seen[tag]<60000)return;
  seen[tag]=Date.now();
  const opts={body:body,icon:photo||LOGO,badge:LOGO,tag:tag,data:{chatId:chatId,peer:peer},actions:[{action:"read",title:"تمييز كمقروءة"}]};
  try{
   if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,opts)).catch(()=>{});
    return;
   }
   const n=new Notification(title,opts);
   n.onclick=()=>{window.focus();openChat(peer||(chatId==="__global"?"__global":""));n.close();};
  }catch(e){}
 },
 async check(items){
  if(!this.on()||!me)return;
  const times=this.times();let changed=false;
  for(const item of items){
   const id=item.id||"";
   if(!id)continue;
   const t=item.time||0;
   const prev=times[id];
   if(t<=(prev||0))continue;
   times[id]=t;changed=true;
   if(prev===undefined)continue;      /* أول مرة: بنسجّل الوقت بس */
   if(cur===id)continue;              /* المحادثة مفتوحة على الشاشة */
   try{
    const path=id==="__global"?"chat":("chats/"+id+"/messages");
    const snap=await db.ref(path).orderByChild("time").limitToLast(1).once("value");
    let msg=null;snap.forEach(c=>{msg=c.val();});
    if(!msg||msg.uid===me.uid)continue;
    const title=msg.name||item.last||"رسالة جديدة";
    const body=msg.text?String(msg.text).slice(0,80):(msg.image?"📷 صورة":"رسالة جديدة");
    this.show(id,title,body,id==="__global"?"__global":(item.with||""),msg.photo||"",msg.key||"");
   }catch(e){}
  }
  if(changed)this.save(times);
 }
};
if("serviceWorker" in navigator&&Notify.on()){
 loadMessaging().then(ok=>{ if(!ok)return;
 try{firebase.messaging().onMessage(p=>{
  const d=(p&&p.data)||{};
  if(!Notify.on())return;
  if(d.chatId&&cur===d.chatId)return;
  const n=(p&&p.notification)||{};
  Notify.show(d.chatId||"",n.title||"رسالة جديدة",n.body||"",d.peer||"",d.photo||"",d.mid||"");
 });}catch(e){}
 });}
if($("notifyToggle"))$("notifyToggle").addEventListener("click",()=>Notify.toggle());
Notify.sync();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)Notify.sync();});
Notify.label();
if("serviceWorker" in navigator){navigator.serviceWorker.addEventListener("message",e=>{
 const d=e.data||{};
 if(d.type==="open-chat"&&d.chatId)openChat(d.chatId==="__global"?"__global":d.chatId);
 if(d.type==="mark-read"&&d.chatId){markChatRead(d.chatId);clearChatNotifications(d.chatId);}
});}
/* فتح المحادثة بيقفل إشعاراتها كلها، زي التطبيق */
function clearChatNotifications(chatId){
 if(!chatId)return;
 try{
  if(!navigator.serviceWorker||!navigator.serviceWorker.ready)return;
  navigator.serviceWorker.ready.then(reg=>{
   if(!reg.getNotifications)return null;
   return reg.getNotifications().then(list=>{
    for(const n of list){
     const t=String((n&&n.tag)||"");
     if(t===chatId||t.indexOf(chatId+"#")===0)n.close();
    }
   });
  }).catch(()=>{});
 }catch(e){}
}

/* سكيلتون القايمة: بيتشال أول ما أول صف حقيقي يترسم */
function chatListSkeleton(){
 /* التطبيق أثناء التحميل: قايمة فاضية + ProgressBar في النص (activity_chats).
    مفيش صفوف وهمية؛ الصفوف الرمادية دي كانت فكرة مننا مش من التطبيق. */
 const box=$("chatList");
 if(!box||box.querySelector(".row"))return;
 box.replaceChildren();
}
/* صف واحد في القايمة. مستخرج برة watchList عشان الهارنس يستدعي نفس الدالة
   اللي الصفحة بترسم بيها، فأي فرق في الصف يبان في الرندر بدل ما يتخبى. */
function chatRowEl(item,user,active){
 const row=document.createElement("div");row.className="row"+(active?" on":"");row.dataset.chatId=item.id;row.dataset.uid=user.uid||item.with;
 const av=document.createElement("img");av.className="av";av.loading="lazy";av.decoding="async";av.src=user.photo||initialAvatar(user.name,44);av.alt="";av.onerror=()=>av.src=initialAvatar(user.name,44);
 const t=document.createElement("div");t.className="t";
 const nm=document.createElement("b");nm.textContent=user.name||user.username||"مستخدم";
 const last=document.createElement("div");last.className="l";last.textContent=item.last||"";
 const tm=document.createElement("small");tm.className="muted";tm.textContent=fmt(item.time);
 t.append(nm,last);row.append(av,t,tm);row.onclick=()=>openChat(user.uid||item.with);
 return row;
}
/* الصفين المثبتين: أول صفين جوه القايمة زي specialRow في التطبيق (بتتضاف
   لـlistChats، مش بلوك فوقها)، وبنفس الكلاسات اللي الصفحة بترسمهم بيها.
   دالة لوحدها عشان الهارنس يبني بيهم بدل ما يكرر الكلاسات بالغلط. */
function specialRows(globalActive){
 const aiRow=aiRowEl();aiRow.id="aiChatRow";aiRow.classList.add("pin-card");
 const g=generalRowEl(globalActive);g.classList.add("pin-card","pin-global");
 return [aiRow,g];
}
function watchList(){
 /* القايمة بتتبني من الأول مع كل snapshot من userChats، وده بيحصل مع أي رسالة
    في أي محادثة مش المحادثة المفتوحة بس. مقبول على عدد محادثاته الحالي، ومش
    مقبول لو وصل لمئات: ساعتها الصفوف تتحدّث بالفرق بدل ما تتبني من جديد. */
 if(listRef)listRef.off();
 /* سبينر التحميل: التطبيق بيوريه 28dp لحد ما أول snapshot يوصل (activity_chats) */
 const spinEl=$("listSpin");if(spinEl)spinEl.hidden=false;
 chatListSkeleton();
 try{if(outboxAll().length)setTimeout(()=>{flushOutbox();},900);}catch(e){}
 listRef=db.ref("userChats/"+me.uid);
 listRef.on("value",async s=>{
  const renderId=++listRenderToken,box=$("chatList");
  if(!box)return;
  try{
   const items=[];
   s.forEach(c=>{
    const v=c.val()||{};
    if(v.with)items.push({id:c.key,...v});
   });
   Notify.check(items);
   try{markListReceipts(items);}catch(e){console.warn("receipts list",e);}
   const resolved=await Promise.all(items.map(async item=>{
    try{return {item,user:await getUser(item.with,u=>patchChatRow(item.id,u))};}
    catch(e){console.error("تعذر تحميل المستخدم:",item.with,e);return {item,user:{uid:item.with,name:"مستخدم",photo:"",username:""}};}
   }));
   if(renderId!==listRenderToken||!me||!$("chatList"))return;
   resolved.sort((a,b)=>(b.item.time||0)-(a.item.time||0));
   const fragment=document.createDocumentFragment();
   /* زي التطبيق: الشات العام وClover AI كارتين مثبتين فوق القايمة، مش أول صفين جواها */
   fragment.append(...specialRows(cur==="__global"));
   for(const {item,user} of resolved)fragment.append(chatRowEl(item,user,item.id===cur));
   if(!resolved.length){
    const eh=document.createElement("div");eh.className="chats-empty";
    eh.textContent="لسه مفيش محادثات.\nابحث باسم مستخدم أو حساب تلجرام وابدأ أول محادثة.";
    fragment.append(eh);
   }
   $("chatList").replaceChildren(fragment);
   /* كل صف بيتابع حسابه حيًّا: صورة أو اسم جديد بيبان في الصف من غير إعادة تحميل */
   listProfileOffs.forEach(f=>{try{f();}catch(e){}});listProfileOffs=[];
   resolved.forEach(({item,user})=>{
    const key=String(item.with||user.uid||"");
    if(!key)return;
    listProfileOffs.push(profileLive(key,cur=>{try{patchChatRow(item.id,cur);}catch(e){}}));
   });
   if(spinEl)spinEl.hidden=true;
   fillMeLine();
   updateTabBadge();
   icons();
   fillUnreadCounts(resolved,renderId);
   console.debug("CloverChat: rendered conversations",resolved.length);
  }catch(e){console.error("Chat list render error:",e);toast("تعذر تحميل قائمة المحادثات");}
 });
}

$("findIn").addEventListener("keydown",async e=>{
 if(e.key!=="Enter")return;e.preventDefault();
 const q=e.target.value.trim().toLowerCase().replace(/^@/,"");if(!q)return;
 try{
  let uid;
  if(/^\+?\d[\d\s()-]{6,18}$/.test(q)){
   const phone=q.replace(/[\s()-]/g,"");
   const d=await api("/phone/find",{idToken:await me.getIdToken(),phone});uid=d.uid;
  }else{
   const s=await db.ref("usernames/"+q).once("value");
   if(!s.exists())return toast("مفيش مستخدم بالاسم ده");uid=s.val();
  }
  if(!uid)return toast("مفيش مستخدم بالبيانات دي");
  if(uid===me.uid)return toast("ده حسابك 😄");
  e.target.value="";openChat(uid);
 }catch(err){toast(arabicError(err,"تعذر البحث عن المستخدم. جرّب تاني."));}
});

/* علامات التنسيق زي واتساب، والشرطة العكسية بتخلي العلامة حرف عادي */
const ESCAPE_CHARS="*_~`\\";
const ESCAPE_MAP={};ESCAPE_CHARS.split("").forEach((c,i)=>{ESCAPE_MAP[c]=String.fromCharCode(1+i);});
function restoreEscapes(root){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);
 const nodes=[];while(walk.nextNode())nodes.push(walk.currentNode);
 nodes.forEach(n=>{
  let t=n.nodeValue,changed=false;
  for(const c of ESCAPE_CHARS){const sentinel=ESCAPE_MAP[c];if(t.indexOf(sentinel)>=0){t=t.split(sentinel).join(c);changed=true;}}
  if(changed)n.nodeValue=t;
 });
}
/* كارت معاينة اللينك: أول لينك في الرسالة بس، ومحتواه من اللينك نفسه بدون أي سيرفر */
/* يوتيوب: بنجيب العنوان الحقيقي والصورة من oEmbed، وبنكاش النتيجة */
function ytIdOf(u){
 const h=u.hostname.replace(/^www\./,"").replace(/^m\./,"");
 if(h==="youtu.be")return (u.pathname.split("/").filter(Boolean)[0]||"");
 if(h==="youtube.com"||h==="music.youtube.com"){
  const v=u.searchParams.get("v");
  if(v)return v;
  const s=u.pathname.split("/").filter(Boolean);
  if(s[0]==="shorts"||s[0]==="embed"||s[0]==="live")return s[1]||"";
 }
 return "";
}
function ytCacheGet(id){
 try{const all=JSON.parse(localStorage.getItem("cc_ytcache_v1")||"{}");const e=all[id];
  if(e&&e.v&&Date.now()-e.t<2592000000)return e.v;return null;}catch(e){return null;}
}
function ytCachePut(id,v){
 try{const all=JSON.parse(localStorage.getItem("cc_ytcache_v1")||"{}");
  all[id]={t:Date.now(),v};
  const ks=Object.keys(all);
  if(ks.length>200)ks.slice(0,ks.length-200).forEach(k=>delete all[k]);
  localStorage.setItem("cc_ytcache_v1",JSON.stringify(all));}catch(e){}
}
function buildLinkCard(raw){
 try{
  const u=new URL(raw);
  /* لينك صورة مباشر: مفيش كارت، الصورة نفسها هي المحتوى */
  if(/\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i.test(u.pathname))return null;
  const host=u.hostname.replace(/^www\./,"");
  const vid=ytIdOf(u);
  if(vid){
   /* كارت يوتيوب زي واتس: صورة الفيديو، العنوان الحقيقي، واسم الموقع */
   const yc=document.createElement("a");
   yc.className="wa-card wa-card-yt";yc.href=raw;yc.target="_blank";yc.rel="noopener noreferrer";yc.dir="rtl";
   const im=document.createElement("img");
   im.loading="lazy";im.decoding="async";im.src="https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg";
   im.alt="";im.loading="lazy";im.referrerPolicy="no-referrer";
   im.onerror=()=>{im.style.display="none";};
   const yb=document.createElement("span");yb.className="wa-card-body";
   const yt=document.createElement("span");yt.className="wa-card-title";yt.textContent="";yt.hidden=true;
   const yd=document.createElement("span");yd.className="wa-card-desc";yd.textContent="";yd.hidden=true;
   const yf=document.createElement("span");yf.className="wa-card-foot";
   const ys=document.createElement("span");ys.className="wa-card-site";ys.textContent="youtube.com";
   const yu=document.createElement("span");yu.className="wa-card-url";yu.textContent=raw;
   yf.append(ys,yu);
   yb.append(yt,yd,yf);yc.append(im,yb);
   const apply=o=>{
    if(!o)return;
    if(o.title){yt.textContent=o.title;yt.hidden=false;}
    if(o.author_name){yd.textContent=o.author_name;yd.hidden=false;}
   };
   const cached=ytCacheGet(vid);
   if(cached)apply(cached);
   else fetch("https://www.youtube.com/oembed?url="+encodeURIComponent(raw)+"&format=json")
    .then(r=>r.ok?r.json():null)
    .then(o=>{if(o){ytCachePut(vid,{title:o.title,author_name:o.author_name});apply(o);}})
    .catch(()=>{});
   return yc;
  }
  const segs=u.pathname.split("/").filter(Boolean);
  let title="";
  /* اسم الملف لوحده مش عنوان: لو المسار مجرد ملف بنعرض اسم الموقع بس */
  if(segs.length>1){
   try{title=decodeURIComponent(segs[segs.length-1]);}catch(e){title=segs[segs.length-1];}
   title=title.replace(/\.(html?|php|aspx?|jsp)$/i,"").replace(/[-_+]/g," ").trim();
  }
  const card=document.createElement("a");
  card.className="wa-card";card.href=raw;card.target="_blank";card.rel="noopener noreferrer";card.dir="rtl";
  const thumb=document.createElement("span");thumb.className="wa-card-thumb";
  const icon=document.createElement("img");icon.alt="";icon.loading="lazy";icon.referrerPolicy="no-referrer";
  icon.src=u.origin+"/favicon.ico";
  icon.onerror=()=>{icon.remove();thumb.textContent=(host.charAt(0)||"?").toUpperCase();};
  thumb.append(icon);
  const body=document.createElement("span");body.className="wa-card-body";
  const site=document.createElement("span");site.className="wa-card-site";site.textContent=host;
  body.append(site);
  if(title){
   const ttl=document.createElement("span");ttl.className="wa-card-title";ttl.textContent=title;
   body.append(ttl);
  }
  card.append(thumb,body);
  return card;
 }catch(e){return null;}
}
function renderFormattedText(el,value){
 /* رسالة عبارة عن لينك لوحده: كارت المعاينة بس، من غير نص اللينك فوقه (زي واتساب) */
 {const t0=String(value||"").trim();
  const only=t0.match(/^https?:\/\/[^\s<>"'\)\]]+$/);
  if(only){const c0=buildLinkCard(only[0]); if(c0){el.append(c0);return;}}}
 /* الذكاء الاصطناعي بيكتب <br> بدل سطر جديد: بنفكه لسطور، ومش بنلمس صفوف الجداول */
 const BR_TAG=/<br\s*\/?>/i;
 const lines=[];
 String(value||"").split("\n").forEach(l=>{
  if(l.indexOf("|")>=0||!BR_TAG.test(l)){lines.push(l);return;}
  l.split(BR_TAG).forEach(p=>lines.push(p));
 });
 function inline(parent,str){
  /* الشرطة المائلة العكسية بتخلي العلامة تطلع زي ما هي: \* تطلع نجمة عادية */
  const escaped=String(str).replace(/\\([*_~`\\])/g,c=>ESCAPE_MAP[c[1]]||c);
  const re=/!\[([^\]\n]*)\]\((https?:\/\/[^\s)]+)\)|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\\\(([^\n]+?)\\\)|\*\*\*([^*\n]+)\*\*\*|`([^`\n]+)`|__([^_\n]+)__|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|_([^_\n]+)_|~~([^~\n]+)~~|==([^=\n]+)==|\|\|([^|\n]+)\|\||(?<=[^\s~])~([^\s~]+)~(?![\s~])|~([^~\n]+)~|\^([^\s^]+)\^|(https?:\/\/[^\s<>"']+)/g;
  let last=0,m;
  while((m=re.exec(escaped))){
   parent.append(document.createTextNode(escaped.slice(last,m.index)));
   let node;
   if(m[1]!==undefined){node=document.createElement("img");node.className="wa-img";node.src=m[2];node.alt=m[1];node.loading="lazy";node.referrerPolicy="no-referrer";node.onerror=()=>{const a=document.createElement("a");a.href=m[2];a.textContent=(m[1]||m[2]);a.target="_blank";a.rel="noopener noreferrer";if(node.parentNode)node.parentNode.replaceChild(a,node);};}
   else if(m[3]!==undefined){node=document.createElement("a");node.href=m[4];node.textContent=m[3];node.target="_blank";node.rel="noopener noreferrer";}
   else if(m[5]!==undefined){node=document.createElement("span");node.className="wa-math";node.textContent=m[5];}
   else if(m[6]!==undefined){node=document.createElement("strong");node.style.fontStyle="italic";node.textContent=m[6];}
   else if(m[7]!==undefined){node=document.createElement("code");node.className="wa-inline-code";node.textContent=m[7];}
   else if(m[8]!==undefined){node=document.createElement("strong");node.textContent=m[8];}
   else if(m[9]!==undefined){node=document.createElement("strong");node.textContent=m[9];}
   else if(m[10]!==undefined){node=document.createElement("strong");node.textContent=m[10];}
   else if(m[11]!==undefined){node=document.createElement("em");node.textContent=m[11];}
   else if(m[12]!==undefined){node=document.createElement("del");node.textContent=m[12];}
   /* ==تظليل== */
   else if(m[13]!==undefined){node=document.createElement("mark");node.className="wa-mark";node.textContent=m[13];}
   /* ||سبويلر|| */
   else if(m[14]!==undefined){
    node=document.createElement("span");node.className="wa-spoiler";node.textContent=m[14];
    node.title="دوس تشوف";
    node.onclick=()=>node.classList.toggle("wa-spoiler-on");
   }
   /* ~منخفض~ ملزوق في كلمة زي H~2~O */
   else if(m[15]!==undefined){node=document.createElement("sub");node.textContent=m[15];}
   else if(m[16]!==undefined){node=document.createElement("del");node.textContent=m[16];}
   /* ^مرفوع^ */
   else if(m[17]!==undefined){node=document.createElement("sup");node.textContent=m[17];}
   else{node=document.createElement("a");node.href=m[18];node.textContent=m[18];node.target="_blank";node.rel="noopener noreferrer";}
   parent.append(node);
   last=re.lastIndex;
  }
  parent.append(document.createTextNode(escaped.slice(last)));
 }
 function splitRow(r){
  let s=r.trim();
  if(s.startsWith("|"))s=s.slice(1);
  if(s.endsWith("|"))s=s.slice(0,-1);
  const cells=[];let cur="",ticks=0;
  for(const ch of s){
   if(ch==="`"){ticks++;cur+=ch;continue;}
   if(ch==="|"&&ticks%2===0){cells.push(cur.trim());cur="";continue;}
   cur+=ch;
  }
  cells.push(cur.trim());
  return cells;
 }
 const ITEM_RE=/^(\s*)([-*+]|\d{1,3}\.|[ivxlcdmIVXLCDM]{1,6}\.|[A-Za-z]\.)\s+(.*)$/;
 function listType(mark){
  if(/^\d+\.$/.test(mark))return "1";
  if(/^[ivxlcdm]+\.$/.test(mark))return "i";
  if(/^[IVXLCDM]+\.$/.test(mark))return "I";
  if(/^[a-z]\.$/.test(mark))return "a";
  if(/^[A-Z]\.$/.test(mark))return "A";
  return null;
 }
 /* قايمة حقيقية اتجاهها RTL: النقط والأرقام على اليمين والفرعي بيتزق جوه */
 /* أرقام رومانية وحروف للقوايم */
function romanOf(n){
 const map=[[1000,"m"],[900,"cm"],[500,"d"],[400,"cd"],[100,"c"],[90,"xc"],[50,"l"],[40,"xl"],[10,"x"],[9,"ix"],[5,"v"],[4,"iv"],[1,"i"]];
 let out="",x=n;
 for(const pair of map){const v=pair[0],sym=pair[1];while(x>=v){out+=sym;x-=v;}}
 return out;
}
function letterOf(n){
 let x=n,out="";
 while(x>0){const r=(x-1)%26;out=String.fromCharCode(97+r)+out;x=Math.floor((x-1)/26);}
 return out;
}
function buildList(items,from,level){
  const first=items[from];
  const list=document.createElement(first.type?"ol":"ul");
  list.className=first.type?"wa-ol":"wa-ul";
  const manual=!!first.type&&first.type!=="1";
  if(manual)list.classList.add("wa-ol-plain");
  else if(first.type){
   list.type=first.type;
   /* الترقيم يبدأ من الرقم اللي كتبه، زي 3. */
   if(first.start&&first.start>1)list.start=first.start;
  }
  let counter=0;
  list.dir="rtl";
  let idx=from;
  while(idx<items.length && items[idx].indent===level && items[idx].type===first.type){
   const it=items[idx];
   const li=document.createElement("li");
   counter++;
   if(manual){
    const mk=document.createElement("span");
    mk.className="wa-marker";mk.dir="rtl";
    mk.textContent=first.type==="i"?romanOf(counter)+".":first.type==="I"?romanOf(counter).toUpperCase()+".":first.type==="A"?letterOf(counter).toUpperCase()+".":letterOf(counter)+".";
    li.append(mk);
   }
   if(it.task!==null){
    list.classList.add("wa-tasks");
    const box=document.createElement("span");box.className="wa-task-box";box.textContent=it.task?"\u2611":"\u2610";
    const span=document.createElement("span");
    if(it.task)span.className="wa-task-done";
    inline(span,it.text);
    li.append(box,document.createTextNode(" "),span);
   }else{
    inline(li,it.text);
   }
   idx++;
   while(idx<items.length && items[idx].indent>level){
    const res=buildList(items,idx,items[idx].indent);
    li.append(res[0]);idx=res[1];
   }
   list.append(li);
  }
  return [list,idx];
 }
 let i=0;
 while(i<lines.length){
  const line=lines[i];
  /* معادلة بلوك \[ ... \] */
  const bmath=line.match(/^\\\[\s*([\s\S]*)$/);
  if(bmath){
   let buf=bmath[1];i++;
   if(!/\\\]\s*$/.test(buf)){
    while(i<lines.length){
     const done=/\\\]\s*$/.test(lines[i]);
     buf+="\n"+lines[i];i++;
     if(done)break;
    }
   }
   const div=document.createElement("div");div.className="wa-math-block";
   div.textContent=buf.replace(/\\\]\s*$/,"").trim();el.append(div);continue;
  }
  /* كود بلوك ``` مع اسم اللغة وزرار نسخ */
  const fence=line.match(/^```\s*([\w+#.-]*)\s*$/);
  if(fence){
   const lang=fence[1];const buf=[];i++;
   while(i<lines.length && !/^```\s*$/.test(lines[i])){buf.push(lines[i]);i++;}
   i++;
   const wrap=document.createElement("div");wrap.className="wa-code-wrap";
   const bar=document.createElement("div");bar.className="wa-code-bar";
   const tag=document.createElement("span");tag.className="wa-code-lang";tag.textContent=lang||"code";
   const btn=document.createElement("button");btn.type="button";btn.className="wa-copy";btn.textContent="نسخ";
   bar.append(tag,btn);
   const pre=document.createElement("pre");pre.className="wa-code-block";
   const code=document.createElement("code");code.textContent=buf.join("\n");
   pre.append(code);
   btn.onclick=()=>{
    const done=()=>{btn.textContent="تم النسخ";setTimeout(()=>{btn.textContent="نسخ";},1400);};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(code.textContent).then(done).catch(()=>{});}
    else{const ta=document.createElement("textarea");ta.value=code.textContent;document.body.append(ta);ta.select();try{document.execCommand("copy");done();}catch(e){}ta.remove();}
   };
   wrap.append(bar,pre);el.append(wrap);continue;
  }
  const head=line.match(/^(#{1,6})\s+(.+)$/);
  if(head){const node=document.createElement("div");node.className="wa-h wa-h"+head[1].length;inline(node,head[2]);el.append(node);i++;continue;}
  if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(line.trim())){const hr=document.createElement("hr");hr.className="wa-hr";el.append(hr);i++;continue;}
  if(line.indexOf("|")>=0 && i+1<lines.length && /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i+1])){
   const rows=[splitRow(line)];i+=2;
   while(i<lines.length && lines[i].indexOf("|")>=0 && lines[i].trim()!==""){rows.push(splitRow(lines[i]));i++;}
   const table=document.createElement("table");table.className="wa-table";table.dir="rtl";
   const thead=document.createElement("thead");const trh=document.createElement("tr");
   const fillCell=(cell,node)=>{String(cell).split(BR_TAG).forEach((part,ix)=>{if(ix)node.append(document.createElement("br"));inline(node,part);});};
   rows[0].forEach(c=>{const th=document.createElement("th");fillCell(c,th);trh.append(th);});
   thead.append(trh);table.append(thead);
   const tb=document.createElement("tbody");
   rows.slice(1).forEach(r=>{const tr=document.createElement("tr");r.forEach(c=>{const td=document.createElement("td");fillCell(c,td);tr.append(td);});tb.append(tr);});
   table.append(tb);
   const wrap=document.createElement("div");wrap.className="wa-table-wrap";wrap.append(table);el.append(wrap);
   continue;
  }
  /* قوايم: نقطية ومرقمة وحروف وروماني وتاسك، مع الفرعي المتزق */
  if(ITEM_RE.test(line)){
   const items=[];
   while(i<lines.length){
    const m=lines[i].match(ITEM_RE);
    if(!m)break;
    const task=m[3].match(/^\[([ xX])\]\s+(.*)$/);
    items.push({
     indent:Math.min(4,Math.floor(m[1].length/2)),
     type:/^[-*+]$/.test(m[2])?null:listType(m[2]),
     start:/^\d{1,3}\.$/.test(m[2])?parseInt(m[2],10):null,
     task:task?(task[1]!==" "):null,
     text:task?task[2]:m[3]
    });
    i++;
   }
   let idx=0;
   while(idx<items.length){
    const res=buildList(items,idx,items[idx].indent);
    el.append(res[0]);
    idx=res[1]>idx?res[1]:idx+1;
   }
   continue;
  }
  /* اقتباس، ومستوى تاني بـ >> */
  const quote=line.match(/^(>+)\s?(.*)$/);
  if(quote){
   const level=quote[1].length;
   const q=document.createElement("blockquote");
   q.className="wa-quote"+(level>1?" wa-quote-2":"");
   inline(q,quote[2]);
   const prev=el.lastElementChild;
   if(level>1&&prev&&prev.classList&&prev.classList.contains("wa-quote")){prev.append(q);}
   else{el.append(q);}
  }else if(line.trim()===""){el.append(document.createElement("br"));}
  else{const d=document.createElement("div");d.className="wa-line";inline(d,line);el.append(d);}
  i++;
 }
 restoreEscapes(el);
 /* كارت المعاينة تحت الرسالة، لأول لينك بس، ومن غير ما نبوّظ رسالة فيها صورة */
 const rawText=String(value||"");
 const urlHit=rawText.match(/https?:\/\/[^\s<>"'\)\]]+/);
 if(urlHit&&!/!\[[^\]]*\]\(/.test(rawText)){
  const card=buildLinkCard(urlHit[0]);
  if(card)el.append(card);
 }
}


/* فاصل اليوم زي التطبيق: «اليوم» / «أمس» / التاريخ */
function dayKeyOf(t){const d=new Date(Number(t)||Date.now());return d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate();}
function dayLabelOf(t){const d=new Date(Number(t)||Date.now());const now=new Date();const y=new Date(now.getTime()-864e5);
 const k=dayKeyOf(t);
 if(k===dayKeyOf(now.getTime()))return "اليوم";
 if(k===dayKeyOf(y.getTime()))return "أمس";
 try{return d.toLocaleDateString("ar-EG",{day:"numeric",month:"long"});}catch(e){return "";}}
function refreshDayPills(box){
 [...box.querySelectorAll(".day-pill")].forEach(p=>p.remove());
 let prev=null;
 for(const el of [...box.children]){
  if(!el.classList||!el.classList.contains("message-line"))continue;
  const k=el.dataset.day||"";
  if(!k||k===prev)continue;
  const p=document.createElement("div");p.className="day-pill";p.dataset.day=k;
  p.textContent=dayLabelOf(Number(el.dataset.time)||Date.now());
  box.insertBefore(p,el);prev=k;
 }
}

/* بلاطة الذكاء زي التطبيق: مربع 42dp بحواف 16 وخلفية خضراء خفيفة وعلامة الشرارة في النص */
function aiTileURI(){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84">'
  +'<rect width="84" height="84" rx="32" fill="#123a2c"/>'
  +'<rect x="0.5" y="0.5" width="83" height="83" rx="31.5" fill="none" stroke="#2ee39c" stroke-opacity="0.18"/>'
  +'<path d="M42.8 22 C44 32.5 50.5 39 61 40.2 C50.5 41.4 44 47.9 42.8 58.4 C41.6 47.9 35.1 41.4 24.6 40.2 C35.1 39 41.6 32.5 42.8 22 Z" fill="none" stroke="#8fe9b9" stroke-width="3.4" stroke-linejoin="round"/>'
  +'<circle cx="26.5" cy="59.5" r="4.2" fill="none" stroke="#8fe9b9" stroke-width="3.2"/>'
  +'<path d="M60 22 L60 32 M55 27 L65 27" stroke="#8fe9b9" stroke-width="3" stroke-linecap="round"/>'
  +'</svg>';
 return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
function renderAIMessage(rec){
 const msg=rec||{},mine=msg.role==="user",box=$("msgs");
 const line=document.createElement("div");
 line.className="message-line"+(mine?" mine":"");
 attachMsgActions(line);
 if(msg.key)line.dataset.messageId=msg.key;
 line.tabIndex=0;
 line.style.touchAction="pan-y";
 const av=document.createElement("img");
 av.className="message-avatar";av.decoding="async";
 av.src=mine?(prof?.photo||initialAvatar(prof?.name,64)):LOGO;
 av.alt=mine?"أنت":"Clover AI";
 const d=document.createElement("div");
 d.className="m"+(mine?" me":"");
 if(msg.replyTo){
  const q=document.createElement("div");q.className="reply-quote";
  const n=document.createElement("b");n.className="sender-name";n.textContent=msg.replyTo.name||"مستخدم";
  const t=document.createElement("p");t.textContent=msg.replyTo.text||"رسالة";
  q.append(n,t);d.append(q);
 }
 renderFormattedText(d,String(msg.content||""));
 if(!mine){const mk=document.createElement("span");mk.className="ai-mark apic";mk.setAttribute("data-apic","ic_mark_ai");mk.setAttribute("aria-hidden","true");d.append(mk);if(window.paintAppIcons)window.paintAppIcons(mk);}
 const tm=document.createElement("i");
 tm.textContent=fmt(msg.time||Date.now());
 d.append(tm);
 /* زي التطبيق: رسايل Clover AI مفيهاش أزرار ظاهرة، الرد والحذف بالضغط المطوّل */
 bindLongPress(line,()=>showMsgActions(msg,msg.key,line,true));
 if(mine)line.append(av,d);else line.append(d);
 line.dataset.day=dayKeyOf(msg.time||Date.now());line.dataset.time=String(Number(msg.time)||Date.now());
 box.append(line);
 refreshDayPills(box);
 box.scrollTop=box.scrollHeight;
}

async function openAIChat(){
 const openId=++chatOpenToken,uid=me?.uid;
 if(!uid)return;
 aiMode=true;
 if(msgRef)msgRef.off();
 clearMessageProfileWatches();
 msgRef=null;
 peer={uid:"__ai",name:"Clover AI",photo:LOGO};
 cur="__ai";
 setViewHash("#chat/__ai");
 $("empty").hidden=true;$("room").hidden=false;$("app").classList.add("open");$("app").classList.remove("contacts-mode");
 $("contactsPage").hidden=true;
 $("showChatsBtn").classList.add("active");
 $("showContactsBtn").classList.remove("active");
 $("peerName").textContent="Clover AI";$("peerUser").textContent="مساعدك الذكي";
 $("peerAv").src=aiTileURI();$("peerAv").style.cursor="default";$("peerName").style.cursor="default";
 $("peerAv").onclick=null;$("peerName").onclick=null;
 $("msgs").classList.remove("msgs-loading");$("msgs").replaceChildren();$("imgBtn").hidden=true;
 /* اللي محفوظ على الجهاز بيتعرض فورًا، وبعدين بنحدّث من الشبكة في الخلفية */
 const cachedAi=aiCacheLoad();
 if(cachedAi.length){
  aiMsgs=cachedAi;
  aiHistory=aiMsgs.map(m=>({role:m.role,content:m.content}));
  aiMsgs.forEach(renderAIMessage);
 }
 try{
  const snap=await db.ref("aiChats/"+uid+"/messages").once("value");
  if(openId!==chatOpenToken||me?.uid!==uid)return;
  aiMsgs=[];
  snap.forEach(child=>{
   const m=child.val()||{};
   if((m.role==="user"||m.role==="assistant")&&typeof m.content==="string")
    aiMsgs.push({key:child.key,role:m.role,content:m.content,time:m.time||0,replyTo:m.replyTo||null});
  });
  aiMsgs.sort((a,b)=>(a.time||0)-(b.time||0));
  aiHistory=aiMsgs.map(m=>({role:m.role,content:m.content}));
  aiCacheSave();
  $("msgs").classList.remove("msgs-loading");$("msgs").replaceChildren();
  if(!aiMsgs.length)renderAIMessage({role:"assistant",content:"أهلًا بك! أنا Clover AI ☘\nإزاي أقدر أساعدك؟"});
  else aiMsgs.forEach(renderAIMessage);
 }catch(e){
  console.error(e);
  toast("تعذر تحميل محادثة Clover AI");
 }
}
async function deleteMessage(id,line){
 if(!me||!id||!line)return;
 if(!await ccDialog({text:"تحذف الرسالة دي نهائيًا؟",confirm:"حذف"}))return;
 const uid=me.uid,isGlobal=peer?.global,chatId=cur;
 const path=aiMode?"aiChats/"+uid+"/messages/"+id:(isGlobal?"chat/"+id:"chats/"+chatId+"/messages/"+id);
 const btn=line.querySelector(".delete-btn");
 if(btn)btn.disabled=true;
 try{
  await db.ref(path).remove();
  if(aiMode){
   aiMsgs=aiMsgs.filter(m=>m.key!==id);
   aiHistory=aiMsgs.map(m=>({role:m.role,content:m.content}));
   aiCacheSave();
  }
  line.remove();
  toast("تم حذف الرسالة");
 }catch(e){
  console.error("Delete message error:",e);
  toast("تعذر حذف الرسالة");
  if(btn)btn.disabled=false;
 }
}
async function openChat(uid){
 const openId=++chatOpenToken;
 aiMode=false;
 $("imgBtn").hidden=false;
 try{
  const G=uid==="__global";
  const nextPeer=G?{uid:"__global",name:"🌍 الشات العام",photo:LOGO,global:true}:await getUser(uid);
  if(openId!==chatOpenToken||!me)return;
  peer=nextPeer;
  cur=G?"__global":cid(me.uid,uid);
  /* المحادثة دي بقت هي المعروضة: الحراس بيتكلموا عن كده مش عن توكن ممكن يتغيّر */
  const roomChat=cur;
  const stillOpen=()=>cur===roomChat;
  setViewHash("#chat/"+encodeURIComponent(uid));
  markChatRead(G?"__global":cur);
  clearChatNotifications(G?"__global":cur);
  $("empty").hidden=true;$("room").hidden=false;$("app").classList.add("open");$("app").classList.remove("contacts-mode");
  $("contactsPage").hidden=true;
  $("showChatsBtn").classList.add("active");
  $("showContactsBtn").classList.remove("active");
  $("peerName").textContent=peer.name||"مستخدم";
  $("peerUser").textContent=G?"مجموعة عامة":(peer.username?"@"+peer.username:"");
  $("peerAv").src=peer.photo||initialAvatar(peer.name,90);$("peerAv").onerror=()=>{$("peerAv").src=initialAvatar(peer.name,90);};
  $("peerAv").style.cursor=G?"default":"pointer";$("peerName").style.cursor=G?"default":"pointer";
  $("peerAv").onclick=()=>{if(!G)showUserProfile(peer.uid);};$("peerName").onclick=()=>{if(!G)showUserProfile(peer.uid);};
  /* رأس المحادثة بيتابع الطرف التاني حيًّا */
  if(peerProfileOff){try{peerProfileOff();}catch(e){}peerProfileOff=null;}
  if(!G&&peer&&peer.uid)peerProfileOff=profileLive(peer.uid,cur=>{
   if(cur.name)$("peerName").textContent=cur.name;
   $("peerUser").textContent=cur.username?"@"+cur.username:"";
   const a=$("peerAv");if(a){a.onerror=()=>{a.src=initialAvatar(cur.name,90);};a.src=cur.photo||initialAvatar(cur.name,90);}
  });
  $("chatMenuBtn").onclick=(e)=>{e.stopPropagation();const m=$("chatMenu");if(m)m.hidden=!m.hidden;};
  $("chatInfoBtn").onclick=()=>{const m=$("chatMenu");if(m)m.hidden=true;if(!G)showUserProfile(peer.uid);};
  if(!window.__chatMenuOutside){window.__chatMenuOutside=true;document.addEventListener("click",()=>{const m=$("chatMenu");if(m)m.hidden=true;});}
  if(msgRef)msgRef.off();
  clearMessageProfileWatches();
  const box=$("msgs");box.replaceChildren();box.classList.add("msgs-loading");
  const openedAt=performance.now();
  const msgStatus=document.createElement("div");
  msgStatus.className="msgs-status muted";
  msgStatus.textContent="جارٍ تحميل الرسائل...";
  box.append(msgStatus);
  let gotMessage=false,msgFailed=false;
  const msgStatusTimer=setTimeout(()=>{
   if(openId!==chatOpenToken||gotMessage||msgFailed||!msgStatus.isConnected)return;
   msgStatus.textContent="مفيش رسائل هنا لسه.";
  },3000);
  /* كل رسائل المحادثة بتتحمّل مرة واحدة عند الفتح: طلب واحد من غير حد ولا صفحات،
     والترتيب بالوقت هنا في الصفحة، والعرض بيقف على آخر رسالة. */
  let renderQueue=Promise.resolve(),pinned=true,initialDone=false,initialTimer=null,pinFrame=0,firstPaintDone=false,windowCount=0,pendingShift=false,userScrolled=false;
  const seen=new Set(),order=[];
  /* زي واتساب: آخر صفحة رسائل بس عند الفتح، والأقدم بتتجاب لما يوصل لفوق */
  const PAGE=40;
  let pagingOlder=false,noMoreOlder=false,pageErrors=0,pageRetry=0,filling=false,autoRetries=0;
  /* مرساة التمرير: أول رسالة ظاهرة على الشاشة. لو المستخدم اتحرك والطلب لسه ماشي،
     بنمسك مرساته هو ونحافظ على مكانها، بدل ما نرجّعه لمكان القراءة القديم. */
  let userAnchor=null,userAnchorTop=0,restoringScroll=false;
  const firstVisible=()=>{const r0=box.getBoundingClientRect();
   for(const c of box.children){if(c.getBoundingClientRect().bottom>r0.top+1)return c;}return null;};
  /* مؤشر الصفحة = (قيمة orderByChild الخام، المفتاح). بنحتفظ بالقيمة زي ما هي
     (رقم/نص/null) عشان endAt يستقبلها بنفس النوع اللي فايربيز رتّب بيه. */
  let oldestCursor=null;
  /* الترتيب جاي من فايربيز نفسه: أول طفل في لقطة limitToLast هو الأقدم.
     مفيش مقارنة قيم في الجافاسكريبت، عشان الأنواع المختلطة ماتلخبطش الترتيب. */
  const setCursorFrom=(v,k)=>{oldestCursor={v:(v===undefined?null:v),k};};
  const pagedIn=new Set();
  /* الكاش: رسائل المحادثة دي اللي محفوظة من آخر مرة، بتتعرض فورًا قبل أي شبكة */
  const roomKey=G?"__global":cur;
  const cachedRoom=msgCacheRoom(roomKey);
  const liveEntries=cachedRoom?cachedRoom.m.slice():[];
  if(liveEntries.length){
   clearTimeout(msgStatusTimer);
   if(msgStatus.isConnected)msgStatus.remove();
   for(const e of liveEntries){
    if(!e||!e.k||!e.v||seen.has(e.k))continue;
    seen.add(e.k);
    renderQueue=renderQueue.then(()=>renderChatMessage({key:e.k,val:()=>e.v},{cache:true})).catch(()=>{});
   }
   finishInitial();
  }
  let cacheSaveTimer=0;
  function scheduleCacheSave(){
   if(cacheSaveTimer)return;
   cacheSaveTimer=setTimeout(()=>{cacheSaveTimer=0;msgCachePut(roomKey,liveEntries);},600);
  }
  function cacheRemember(key,val){
   if(!key||!val)return;
   const at=liveEntries.findIndex(x=>x.k===key);
   if(at>=0)liveEntries[at]={k:key,v:val};else liveEntries.push({k:key,v:val});
   scheduleCacheSave();
  }
  if(box._ccScroll)box.removeEventListener("scroll",box._ccScroll);
  box._ccScroll=()=>{
   if(pinFrame)return;
   pinFrame=requestAnimationFrame(()=>{
    pinFrame=0;
    if(!stillOpen())return;
    pinned=box.scrollHeight-box.scrollTop-box.clientHeight<120;
    if(pagingOlder&&!restoringScroll){const el=firstVisible();if(el){userAnchor=el;userAnchorTop=el.getBoundingClientRect().top;}}
    /* التاريخ الأقدم بيتطلب لما القارئ يوصل لفوق. الشرط الزمني بس عشان
       الرسم الأول بيحرّك التمرير لوحده؛ مفيش شرط على إيماءة المستخدم،
       فأي طريقة يوصل بيها لفوق (عجلة، لمس، كيبورد، شريط تمرير) بتشتغل. */
    if(box.scrollTop<90&&box.scrollHeight>box.clientHeight+60&&(performance.now()-openedAt>1200))loadOlder();
   });
  };
  box.addEventListener("scroll",box._ccScroll,{passive:true});
  /* الصفحات الأقدم بتتطلب بلفة من المستخدم نفسه: الرسم الأول بيحرّك التمرير
     لوحده، وكان بيوصل للشرط ويسحب صفحات زيادة عن أول صفحة. */
  const markUserScroll=()=>{userScrolled=true;};
  box.addEventListener("wheel",markUserScroll,{passive:true});
  box.addEventListener("touchmove",markUserScroll,{passive:true});
  box.addEventListener("pointerdown",markUserScroll,{passive:true});
  box.addEventListener("keydown",markUserScroll);
  function finishInitial(){
   if(initialDone)return;
   renderQueue.then(()=>{
    if(!stillOpen())return;
    initialDone=true;
    box.scrollTop=box.scrollHeight;
    box.classList.remove("msgs-loading");
    pinned=true;
    /* تعبئة أول شاشة: بتلف لحد 5 صفحات كحد أقصى */
    fillViewport();
   });
  }
  const msOfMsg=m=>{
   const t=m&&m.time;
   if(typeof t==="number")return t;
   if(typeof t==="string"&&t.trim()!==""){const n=Number(t);return Number.isFinite(n)?n:0;}
   if(t&&typeof t.toMillis==="function")return t.toMillis();
   if(t&&typeof t.seconds==="number")return t.seconds*1000+Math.floor((t.nanoseconds||0)/1e6);
   return 0;
  };
  function insertMessageLine(line,time,key){
   let i=0;
   while(i<order.length&&order[i].time<=time)i++;
   box.insertBefore(line,order[i]?order[i].el:null);
   order.splice(i,0,{key,time,el:line});
  }
  function onMsgErr(err){
   msgFailed=true;
   clearTimeout(msgStatusTimer);
   if(!stillOpen())return;
   console.error("تعذر تحميل الرسائل:",err);
   const code=(err&&err.code)||"";
   msgStatus.textContent=code==="PERMISSION_DENIED"
    ?"تعذر تحميل الرسائل: قاعدة البيانات رفضت القراءة (صلاحيات)."
    :"تعذر تحميل الرسائل: "+((err&&err.message)||"خطأ في الاتصال")+".";
   if(!msgStatus.isConnected)box.prepend(msgStatus);
  }
  function attachMessages(){
   msgRef.on("child_added",s=>{
    try{if(!oldestCursor){const mv=s.val();if(mv)setCursorFrom(mv.time,s.key);}}catch(e){}
    if(seen.has(s.key)){
     /* الرسالة كانت معروضة من الكاش: بنستبدل نسختها بالحقيقية، وإلا العلامة
        تفضل ✓ واحدة للأبد لأن child_changed مش بييجي لرسالة اتقرأت قبل كده. */
     const live=s.val();
     const line=messageLine(s.key);
     if(live&&line){
      line._ccMsg=live;
      const ci=liveEntries.findIndex(x=>x.k===s.key);
      if(ci>=0)liveEntries[ci]={k:s.key,v:live};else liveEntries.push({k:s.key,v:live});
      scheduleCacheSave();
      refreshStamp(s.key);
     }
     return;
    }
    seen.add(s.key);
    cacheRemember(s.key,s.val());
    windowCount++;
    /* النافذة امتلت: الرسالة الجاية هتزقّ الأقدم برة النافذة (child_removed)
       من غير ما تكون اتمسحت، فمش محتاجين نسأل السيرفر عليها. */
    if(windowCount>INITIAL){windowCount=INITIAL;pendingShift=true;}
    gotMessage=true;
    clearTimeout(msgStatusTimer);
    if(msgStatus.isConnected)msgStatus.remove();
    if(!initialDone){clearTimeout(initialTimer);initialTimer=setTimeout(finishInitial,80);}
    renderQueue=renderQueue.then(()=>renderChatMessage(s)).catch(e=>{
     console.error(e);
     if(openId===chatOpenToken)toast("تعذر تحميل الرسائل");
    });
   },onMsgErr);
   msgRef.on("child_changed",s=>{
    if(!stillOpen())return;
    const m=s.val();
    const line=messageLine(s.key);
    if(!m||!line)return;
    line._ccMsg=m;
    const ci=liveEntries.findIndex(x=>x.k===s.key);
    if(ci>=0)liveEntries[ci]={k:s.key,v:m};else liveEntries.push({k:s.key,v:m});
    scheduleCacheSave();
    refreshStamp(s.key);
   },()=>{});
   msgRef.on("child_removed",s=>{
    if(!stillOpen())return;
    const goneKey=s.key;
    /* خرجت من النافذة لأن رسالة جديدة زقّتها: مش اتمسحت، وبتفضل على الشاشة
       من غير ما نسأل السيرفر (كان بيبقى قراءة زيادة مع كل رسالة جديدة). */
    if(pendingShift){pendingShift=false;return;}
    /* مسح حقيقي: بنسأل عليها مرة واحدة، وبنشيلها من الشاشة بس لو اتمسحت فعلًا. */
    roomRef.child(goneKey).once("value").then(sn=>{
     if(sn.val())return;
     if(!stillOpen())return;
     const ci=liveEntries.findIndex(x=>x.k===goneKey);
     if(ci>=0){liveEntries.splice(ci,1);scheduleCacheSave();}
     seen.delete(goneKey);
     const i=order.findIndex(x=>x.key===goneKey);
     if(i>=0){order[i].el.remove();order.splice(i,1);}
    }).catch(()=>{});
   });
  }
  /* الرسائل المستنية في الطابور بتتعرض في المحادثة وهي مستنية، وبتفضل بعد أي إعادة تحميل */
  echoMessage=(key,val)=>{try{renderQueue=renderQueue.then(()=>renderChatMessage({key:key,val:()=>val},{cache:true})).catch(()=>{});}catch(e){}};
  const roomRef=G?db.ref("chat"):db.ref("chats/"+cur+"/messages");
  /* أول صفحة بس عند الفتح: آخر 60 رسالة، والباقي بييجي صفحة ورا صفحة لما
     القارئ يطلع لفوق. قبل كده كان limitToLast(1000) بينزّل كل تاريخ الغرفة
     مرة واحدة قبل أول رسم. */
 const INITIAL=60;
 msgRef=roomRef.orderByChild("time").limitToLast(INITIAL);
  attachMessages();
  try{
   const queued=outboxAll().filter(it=>it&&it.id&&(G?it.global:(it.chat===cur)));
   for(const it of queued){
    const payload=it.global?it.payload:((it.up||{})["chats/"+it.chat+"/messages/"+it.id]);
    if(!payload)continue;
    pendingMsgs.add(it.id);
    seen.add(it.id);
    echoMessage(it.id,payload);
   }
  }catch(e){}
  /* مؤشر خفيف للتاريخ الأقدم، فوق الرسائل، وبيتشال قبل رجوع التمرير لمكانه */
  let olderStatusEl=null;
  function olderStatus(on){
   if(on){
    if(!olderStatusEl){olderStatusEl=document.createElement("div");olderStatusEl.className="msgs-status muted";olderStatusEl.textContent="جارٍ تحميل رسائل أقدم...";}
    if(!olderStatusEl.isConnected)box.prepend(olderStatusEl);
   }else if(olderStatusEl&&olderStatusEl.isConnected){olderStatusEl.remove();}
  }
  async function loadOlder(){
   if(pagingOlder||noMoreOlder||!stillOpen())return;
   if(!oldestCursor)return;                 /* لسه مفيش صفحة من السيرفر: مفيش مؤشر */
   pagingOlder=true;
   olderStatus(true);
   const token=chatOpenToken;
   const beforeH=box.scrollHeight,fromTop=box.scrollTop;
   const startAnchor=firstVisible(),startAnchorTop=startAnchor?startAnchor.getBoundingClientRect().top:0;
   userAnchor=null;userAnchorTop=0;
   const cursorBefore={v:oldestCursor.v,k:oldestCursor.k};
   try{
    /* الحد شامل بالقيمة والمفتاح: أي رسالة بنفس الوقت بتتجاب، ومفيش فجوة ولا تكرار */
    const snap=await roomRef.orderByChild("time").endAt(cursorBefore.v,cursorBefore.k).limitToLast(PAGE).once("value");
    if(token!==chatOpenToken||!stillOpen())return;      /* اتبدلت المحادثة في النص */
    const rows=[];
    snap.forEach(c=>{rows.push({key:c.key,v:c.val()});});
    if(!rows.length){noMoreOlder=true;return;}
    /* المؤشر الجاي من أول طفل في اللقطة، بقيمته الخام */
    const first=rows[0];
    if(first&&first.v)setCursorFrom(first.v.time,first.key);
    let added=0;
    for(const r of rows){
     if(!r.v||seen.has(r.key))continue;
     added++;
     seen.add(r.key);pagedIn.add(r.key);
     cacheRemember(r.key,r.v);
     renderQueue=renderQueue.then(()=>renderChatMessage({key:r.key,val:()=>r.v},{cache:true})).catch(()=>{});
    }
    await renderQueue;
    if(token!==chatOpenToken||!stillOpen())return;
    pageErrors=0;autoRetries=0;
    /* نهاية التاريخ: صفحة أقصر من PAGE، أو المؤشر ماحركش (حماية من اللوب).
       الرجوع لمكان التمرير بيحصل في الحالتين قبل الخروج. */
    const shortPage=rows.length<PAGE;
    const stuck=oldestCursor&&oldestCursor.v===cursorBefore.v&&oldestCursor.k===cursorBefore.k;
    const keepEl=userAnchor&&userAnchor.isConnected?userAnchor:(startAnchor&&startAnchor.isConnected?startAnchor:null);
    const keepTop=keepEl===userAnchor?userAnchorTop:startAnchorTop;
    olderStatus(false);
    restoringScroll=true;
    if(keepEl){const d=keepEl.getBoundingClientRect().top-keepTop;if(Math.abs(d)>0.5)box.scrollTop+=d;}
    else box.scrollTop=box.scrollHeight-beforeH+fromTop;
    requestAnimationFrame(()=>{restoringScroll=false;});
    if(shortPage||stuck){noMoreOlder=true;return;}
   }catch(e){
    /* خطأ مؤقت مابيقفلش التاريخ: محاولتين تلقائيتين بس، وبعدها بنستنى إشارة من
       المستخدم (سحب تاني) أو رجوع الشبكة. مفيش إعادة محاولة لانهائية. */
    pageErrors++;
    console.warn("older page failed",e);
    if(autoRetries<2&&!pageRetry){
     autoRetries++;
     const wait=Math.min(8000,600*pageErrors);
     const token2=chatOpenToken;
     pageRetry=setTimeout(()=>{
      pageRetry=0;
      if(token2!==chatOpenToken||!stillOpen()||noMoreOlder)return;   /* محادثة اتغيرت */
      loadOlder();
     },wait);
    }
   }finally{pagingOlder=false;olderStatus(false);}
  }
  /* تعبئة الشاشة: بتلف بحد أقصى 5 صفحات */
  async function fillViewport(){
   if(filling||noMoreOlder||!initialDone)return;
   filling=true;
   try{
    let guard=0;
    while(guard++<5&&!noMoreOlder&&box.scrollHeight<=box.clientHeight+60){
     const beforeH2=box.scrollHeight;
     const beforeCursor=oldestCursor?oldestCursor.v+'|'+oldestCursor.k:null;
     await loadOlder();
     const afterCursor=oldestCursor?oldestCursor.v+'|'+oldestCursor.k:null;
     /* التقدم = المساحة كبرت أو المؤشر اتحرك. لو الاتنين وقفوا، مفيش فايدة نكمل. */
     if(box.scrollHeight<=beforeH2&&afterCursor===beforeCursor)break;
    }
   }finally{filling=false;}
  }
  setTimeout(finishInitial,1500);
  async function renderChatMessage(s,opts){ try{ return await renderChatMessageInner(s,opts); }catch(__renderErr){ console.warn("تخطي رسالة تعذر رسمها",__renderErr); } } async function renderChatMessageInner(s,opts){
   if(!stillOpen())return;
   const fromCache=!!(opts&&opts.cache);
   const m=s.val();if(!m)return;   /* رسائل قديمة من غير uid بتتعرض كمان، مش تتخطى */ try{m.uid=String(m.uid||"");m.time=Number(m.time)||0;m.text=m.text==null?"":String(m.text);m.image=m.image==null?"":String(m.image);m.photo=m.photo==null?"":String(m.photo);m.name=m.name==null?"":String(m.name);m.replyTo=(m.replyTo&&typeof m.replyTo==="object")?m.replyTo:null;m.dlv=Number(m.dlv)||0;m.rd=Number(m.rd)||0;}catch(__e){}
   const mine=m.uid===me.uid;
   /* المرسل مش معروف من الرسالة نفسها: بنحاول نلاقيه بالاسم/الصورة */
   if(!m.uid){try{const ru=await resolveLegacyUid(m.name,m.photo);if(ru)m.uid=ru;}catch(e){}}
   if(!mine){
    touchChatRead(cur);
    /* المحادثة مفتوحة: الرسالة اتسلّمت واتقرأت دلوقتي */
    if(!fromCache&&m.uid&&(m.time||0)>Date.now()-7*24*3600*1000){
     const rc={};
     if(!m.dlv)rc.dlv=Date.now();
     if(!m.rd)rc.rd=Date.now();
     if(Object.keys(rc).length)markReceipt(cur,s.key,rc);
    }
   }
   let sender={name:m.name||"مستخدم",photo:m.photo||""};
   /* من الكاش: الاسم القديم لسه في الرسالة، فبنجيب الاسم الحالي من كاش البروفايلات فورًا */
   if(fromCache&&m.uid){
    try{const cu=upcGet(m.uid);if(cu&&cu.name)sender={...sender,...cu};}catch(e){}
   }
   /* من الكاش: بنستخدم الاسم والصورة المحفوظين مع الرسالة نفسها، من غير أي طلب شبكة */
   if(!fromCache&&m.uid){
    try{
     watchMessageProfile(m.uid);
     sender={...sender,...(mine?(prof||{}):await getUser(m.uid))};
    }catch(err){console.warn("تعذر تحميل ملف مرسل الرسالة",err);}
   }
   if(!stillOpen())return;
   const line=document.createElement("div");
line.className="message-line"+(mine?" mine":"");
attachMsgActions(line);
line.dataset.messageId=s.key;
line.tabIndex=0;
line.style.touchAction="pan-y";
bindLongPress(line,()=>showActionsFor(line));
let swipeStart=null,swiping=false;
line.addEventListener("pointerdown",e=>{
 if(e.target.closest("a,button"))return;
 swipeStart={x:e.clientX,y:e.clientY};
 swiping=false;
});
line.addEventListener("pointermove",e=>{
 if(!swipeStart)return;
 const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;
 if(Math.abs(dy)>Math.abs(dx)&&!swiping){swipeStart=null;return;}
 if(dx>0&&Math.abs(dx)>5){
  swiping=true;
  line.style.transform=`translateX(${Math.min(dx,100)}px)`;
  line.style.transition="none";
 }
});
line.addEventListener("pointerup",e=>{
 if(!swipeStart)return;
 const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;
 swipeStart=null;
 line.style.transition="transform .2s ease";
 line.style.transform="";
 if(swiping&&dx>65&&Math.abs(dy)<55){
  replyTarget={id:s.key,uid:m.uid,name:realName(sender)||m.name||"مستخدم",text:m.text||"",image:m.image||""};
  $("replyName").textContent=replyTarget.name;
  $("replyText").textContent=replyTarget.text||(replyTarget.image?"📷 صورة":"رسالة");
  $("replyPreview").hidden=false;
 }
 swiping=false;
});
line.addEventListener("pointercancel",()=>{
 swipeStart=null;
 swiping=false;
 line.style.transition="transform .2s ease";
 line.style.transform="";
});
   const av=document.createElement("img");av.className="message-avatar";av.dataset.avatarUid=m.uid;av.dataset.fallbackPhoto=m.photo||"";av.src=realPhoto(sender)||m.photo||initialAvatar(sender.name||m.name,64);av.alt=sender.name||"صورة المستخدم";av.loading="lazy";
   av.onerror=()=>{av.onerror=null;av.src=initialAvatar(sender.name||m.name,64);};
   av.title="عرض الملف الشخصي";av.style.cursor="pointer";av.onclick=()=>showUserProfile(m.uid);
   const d=document.createElement("div");d.className="m "+(mine?"me":"");
   if(G&&!mine){const n=document.createElement("b");n.className="sender-name";n.textContent=realName(sender)||m.name||sender.name||"بدون اسم";n.style.cssText="display:block;color:var(--green-light);font-size:.8rem";d.append(n);}
   if(m.replyTo){
 const q=document.createElement("div");
 q.className="reply-quote";
 const n=document.createElement("b");
 n.className="sender-name";
 n.textContent=m.replyTo.name||"مستخدم";
 const t=document.createElement("p");
 t.textContent=m.replyTo.text||"📷 صورة";
 q.append(n,t);
 d.append(q);
   }
   if(typeof m.image==="string"&&m.image.startsWith("data:image/")){
    const im=document.createElement("img");im.src=m.image;im.loading="lazy";im.alt="صورة مرسلة";
    im.onerror=()=>im.remove();im.onload=()=>{if(openId===chatOpenToken&&pinned)box.scrollTop=box.scrollHeight;};d.append(im);
   }
if(m.text){
 renderFormattedText(d,String(m.text).slice(0,500));
}
const replyBtn=document.createElement("button");
replyBtn.type="button";
replyBtn.className="reply-btn";
replyBtn.innerHTML='<span class="apic" data-apic="ic_reply" aria-hidden="true"></span>';
replyBtn.title="الرد على الرسالة";
replyBtn.setAttribute("aria-label","الرد على الرسالة");
replyBtn.onclick=()=>{
 line.classList.remove("show-actions");
 replyTarget={id:s.key,uid:m.uid,name:sender.name||"مستخدم",text:m.text||"",image:m.image||""};
 $("replyName").textContent=replyTarget.name;
 $("replyText").textContent=replyTarget.text||(replyTarget.image?"📷 صورة":"رسالة");
 $("replyPreview").hidden=false;
};
const actions=document.createElement("div");
actions.className="message-actions";
/* الأزرار بتقعد جنب فقاعتها في نفس السطر: الستايل القديم بيعملها absolute
   فوق السطر، فبتطفو بعيد عن الفقاعة. هنا بنخليها في التدفق، والترتيب
   (row-reverse للمرسلة) بيحطها على الحيطة اللي ناحية الفقاعة. */
actions.style.position="static";
const deleteBtn=document.createElement("button");
deleteBtn.type="button";
deleteBtn.className="delete-btn";
deleteBtn.innerHTML='<span class="apic" data-apic="ic_trash" aria-hidden="true"></span>';
deleteBtn.title="حذف الرسالة";
deleteBtn.onclick=()=>{line.classList.remove("show-actions");deleteMessage(s.key,line);};
/* زي التطبيق: رد الأول وبعده حذف باللون الأحمر */
actions.append(replyBtn);
if(mine)actions.append(deleteBtn);
/* v316: أزرار الرسالة عمود ثابت برة الفقاعة (ChatActivity.addBubble)،
   مش كارت بيظهر بالضغط، فبتتضاف على السطر نفسه بعد الفقاعة. */
if(window.paintAppIcons)window.paintAppIcons(actions);
line.append(av,d,actions);
requestAnimationFrame(()=>fitMsgActions(line));
const mtime=msOfMsg(m);
line._ccMsg=m;line._ccTime=mtime;
d.append(buildStamp(m,mtime,pendingMsgs.has(s.key)));
line.dataset.day=dayKeyOf(mtime);line.dataset.time=String(mtime);
insertMessageLine(line,mtime,s.key);
refreshDayPills(box);
/* أول رسالة وصلت: بنشيل حجب الرسم فورًا، والباقي بيظهر واحدة ورا التانية */
if(!firstPaintDone){firstPaintDone=true;box.classList.remove("msgs-loading");}
/* متابعة القاع: بنفضل على آخر رسالة طول التحميل، ولو القارئ طلع لفوق بنسيبه */
if(pinned||mine)box.scrollTop=box.scrollHeight;
  }
 }catch(e){if(openId===chatOpenToken){console.error(e);if(!document.querySelectorAll(".message-line").length)toast("تعذر فتح المحادثة");}}
}
$("backBtn").onclick=showChatsPage;
async function push(m){
 if(!cur||!peer||!me||!prof)throw new Error("افتح محادثة صالحة أولًا");
 const targetPeer=peer,targetChat=cur,sender=me,senderProfile=prof;
 if(targetPeer.global){
  const r=db.ref("chat").push({uid:sender.uid,name:senderProfile.name||"مستخدم",photo:senderProfile.photo||"",...m,time:TS()});
  if(r&&r.key){
   pendingMsgs.add(r.key);
   const payload={uid:sender.uid,name:senderProfile.name||"مستخدم",photo:senderProfile.photo||"",...m,time:TS()};
   Promise.resolve(r).then(()=>{pendingMsgs.delete(r.key);refreshStamp(r.key);},err=>{
    if(isNetErr(err)){
     outboxAdd({id:r.key,global:true,payload:payload,ts:Date.now()});
     if(echoMessage)echoMessage(r.key,payload);
     refreshStamp(r.key);
     return;
    }
    pendingMsgs.delete(r.key);refreshStamp(r.key);showSendFailure(r.key,"__global",payload,err);
   });
  }
  notifyNow("");return r;
 }
 const up={},last=m.text||"📷 صورة",id=db.ref().push().key;
 pendingMsgs.add(id);
 up["chats/"+targetChat+"/messages/"+id]={uid:sender.uid,name:senderProfile.name||"مستخدم",photo:senderProfile.photo||"",...m,time:TS()};
 up["userChats/"+sender.uid+"/"+targetChat]={with:targetPeer.uid,last,time:TS()};
 up["userChats/"+targetPeer.uid+"/"+targetChat]={with:sender.uid,last,time:TS()};
 let ok=true;
 try{
  await db.ref().update(up);
 }catch(err){
  ok=false;
  if(isNetErr(err)){
   /* اتكتبت من غير نت: بتستنى في الطابور بالعربية اللي جوه المحادثة، وبتتبعت لوحدها */
   const payload=up["chats/"+targetChat+"/messages/"+id];
   outboxAdd({id:id,chat:targetChat,peer:targetPeer.uid,up:up,ts:Date.now()});
   if(echoMessage)echoMessage(id,payload);
   refreshStamp(id);
   toast("مفيش نت — الرسالة هتتبعت لوحدها لما يرجع");
   return;
  }
  showSendFailure(id,targetChat,up["chats/"+targetChat+"/messages/"+id],err);
 }finally{
  if(ok){pendingMsgs.delete(id);refreshStamp(id);}
 }
 if(!ok)return;
 notifyNow(targetPeer.uid);
}
/* نداء مباشر للمُرسل بعد الإرسال، عشان الإشعار يوصل في نفس اللحظة */
async function notifyNow(peerUid){
 try{
  const idToken=await me.getIdToken();
  /* text/plain عن قصد: مفيش preflight، والمُرسل بيقرا الجسم كـ JSON زي ما هو */
  await fetch(PUSH_BASE+"/notify",{method:"POST",headers:{"content-type":"text/plain"},body:JSON.stringify({idToken:idToken,peer:peerUid||""})});
 }catch(e){console.warn("notify failed",e);}
}
$("cancelReply").onclick=()=>{
 replyTarget=null;
 $("replyPreview").hidden=true;
};
$("form").onsubmit=async e=>{
 e.preventDefault();
 if(sending)return;
 const input=$("msgIn"),text=input.value.trim();
 if(!text)return;
 sending=true;
 const b=$("form").querySelector('[type="submit"]');
 if(b)b.disabled=true;
 input.value="";
let aiUserSaved=false;
try{  
if(aiMode){
 const uid=me.uid,openId=chatOpenToken;
 const userMessage={role:"user",content:text};
 const history=[...aiHistory,userMessage];
 const quote=replyTarget?{id:replyTarget.id,uid:replyTarget.uid,name:replyTarget.name,text:String(replyTarget.text||"").slice(0,200)}:null;
 const userRecord={...userMessage,time:TS()};
 if(quote)userRecord.replyTo=quote;
 const userRef=await db.ref("aiChats/"+uid+"/messages").push();
 await userRef.set(userRecord);aiUserSaved=true;
 if(aiMode&&cur==="__ai"&&chatOpenToken===openId){
  aiHistory=history;
  aiMsgs.push({key:userRef.key,role:"user",content:text,time:userRecord.time,replyTo:quote});
  aiCacheSave();
  renderAIMessage({key:userRef.key,role:"user",content:text,time:userRecord.time,replyTo:quote});
  clearReply();
 }
 const d=await api("/ai/chat",{
  idToken:await me.getIdToken(),
  messages:history.slice(-18)
 });
 if(typeof d.reply!=="string"){
  d.reply="Clover AI ما رجّعش رد مفهوم دلوقتي، جرّب تاني.";
 }
 const assistantMessage={role:"assistant",content:d.reply};
 const asstRecord={...assistantMessage,time:TS()};
 const asstRef=await db.ref("aiChats/"+uid+"/messages").push();
 await asstRef.set(asstRecord);
 if(aiMode&&cur==="__ai"&&chatOpenToken===openId){
  aiHistory=[...history,assistantMessage];
  aiMsgs.push({key:asstRef.key,role:"assistant",content:d.reply,time:asstRecord.time,replyTo:null});
  aiCacheSave();
  renderAIMessage({key:asstRef.key,role:"assistant",content:d.reply,time:asstRecord.time,replyTo:null});
 }
}else{

   const reply=replyTarget?{replyTo:{id:replyTarget.id,uid:replyTarget.uid,name:replyTarget.name,text:replyTarget.text.slice(0,200)}}:{};
await push({text:text.slice(0,500),...reply});
replyTarget=null;
$("replyPreview").hidden=true;
  }
 }catch(er){
   if(aiMode){
 console.warn("رسالة المستخدم محفوظة، لكن تعذر الحصول على رد من Clover AI");
}
  console.error("Clover AI error:",er);
 toast(er.message||"تعذر الإرسال");
if(!aiMode||!aiUserSaved)input.value=text+(input.value?"\n"+input.value:"");
}finally{
  sending=false;
  if(b)b.disabled=false;
 }
};
$("imgBtn").onclick=()=>$("imgIn").click();
$("imgIn").onchange=async e=>{
 const f=e.target.files[0];e.target.value="";if(!f)return;
 if(!f.type?.startsWith("image/"))return toast("الملف المختار ليس صورة");
 if(f.size>10*1024*1024)return toast("حجم الصورة كبير، اختر صورة أقل من 10MB");
 const b=$("imgBtn");b.disabled=true;
 try{await push({image:await shrink(f,1000,.7)});}
 catch(er){toast(er.message||"تعذر إرسال الصورة");}
 finally{b.disabled=false;}
};
const BRAND={google:'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',github:'<svg viewBox="0 0 24 24" fill="#e6eeec" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.29-1.24-1.63-1.24-1.63-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.63 1.23 3.27.94.1-.73.39-1.23.71-1.52-2.47-.28-5.07-1.24-5.07-5.51 0-1.22.44-2.21 1.16-2.99-.12-.29-.5-1.42.11-2.96 0 0 .95-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.67.12 2.96.72.78 1.15 1.77 1.15 2.99 0 4.28-2.6 5.22-5.08 5.5.4.35.76 1.02.76 2.07v3.08c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>',telegram:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2AABEE"/><path fill="#ffffff" d="M17.2 7.3 5.9 11.7c-.75.3-.74.72-.14.9l2.86.9 1.1 3.35c.13.37.24.5.5.5.25 0 .36-.11.5-.25l1.4-1.36 2.87 2.12c.53.29.9.14 1.03-.49l1.86-8.7c.18-.75-.29-1.09-.78-.87Z"/></svg>'};
/* الحساب اللي فعلاً داخل دلوقتي: مش بالضرورة اللي على تطبيق فايربيز الافتراضي،
   لأن فيه أكتر من تطبيق (default/alt) والسويتش بيغيّر الشغال منهم */
function activeAuthUser(uid){
 try{
  const want=uid||(me&&me.uid)||acctActive();
  const a=(want&&authFor(want))||auth;
  return (a&&a.currentUser)||null;
 }catch(e){return (auth&&auth.currentUser)||null;}
}
let linkedSeq=0;
async function renderLinked(){
 const box=$("linked");
 if(!box)return;
 const current=activeAuthUser();
 /* مفيش مستخدم: بنفضّي البلوك بدل ما نسيب أرقام حساب قديم معروضة */
 if(!current){box.replaceChildren();return;}
 /* كل نداء بياخد رقم: النداء الأحدث بس هو اللي بيرسم، عشان نداءين ورا بعض
    ما يكرروش الصفوف (التحديث بيستنى reload) */
 const seq=++linkedSeq;
 box.replaceChildren();
 try{await current.reload();}catch(e){console.warn("تعذر تحديث بيانات الحسابات المرتبطة",e);}
 if(seq!==linkedSeq)return;
 box.replaceChildren();
 const fresh=activeAuthUser()||current;
 const addButton=(parent,label,action,linked,brand)=>{
  const b=document.createElement("button");b.type="button";b.className="btn ghost"+(linked?" linked":"");b.textContent=label;
  if(brand&&BRAND[brand]){const sp=document.createElement("span");sp.className="prov-ic";sp.innerHTML=BRAND[brand];b.prepend(sp);}
  b.onclick=action;parent.append(b);return b;
 };
 const addTitle=label=>{const h=document.createElement("div");h.className="linked-title";h.textContent=label;box.append(h);};
 const providers=[
  {id:"google.com",name:"Google",make:()=>new firebase.auth.GoogleAuthProvider()},
  {id:"github.com",name:"GitHub",make:()=>new firebase.auth.GithubAuthProvider()}
 ];
 for(const item of providers){
  const pd=(fresh.providerData||[]).find(p=>p.providerId===item.id);
  const linked=!!pd;
  /* القيمة من providerData الحيّة الأول: حساب اتغيّر لازم يبان فورًا.
     ghLogin المحفوظ بديل بس لما Firebase ميرجّعش يوزر */
  let acct=pd?String(item.id==="github.com"?ghLoginValue(pd,prof):(pd.email||pd.displayName||"")).trim():"";
  if(linked&&item.id==="github.com"&&!acct){
   acct=await ghLoginFromFirestore((fresh&&fresh.uid)||(current&&current.uid)||"");
   if(acct&&!ghLoginLooks(prof&&prof.ghLogin))prof={...(prof||{}),ghLogin:acct};
  }
  const tag=acct?" ("+"\u2066"+acct+"\u2069"+")":"";
  const brand=item.id==="google.com"?"google":"github";
  const fail=err=>{
   if(err.code==="auth/credential-already-in-use"||err.code==="auth/email-already-in-use")toast("هذا الحساب مرتبط بحساب CloverChat آخر. لن ندمج الحسابات تلقائيًا.");
   else if(err.code==="auth/provider-already-linked")toast("هذا الحساب مرتبط بالفعل");
   else if(err.code==="auth/popup-blocked")toast("اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى");
   else if(err.code==="auth/requires-recent-login")toast("سجّل الخروج ثم ادخل مجددًا، وبعدها أعد المحاولة");
   else if(err.code!=="auth/popup-closed-by-user"&&err.code!=="auth/cancelled-popup-request")toast((err&&err.message)||"تعذر تحديث الحساب المرتبط");
  };
  if(linked){
   /* الصف كله هو الزرار: ضغطة على الصف بتفتح تأكيد إلغاء الربط، والتأكيد بيفصل.
      مفيش شيب «إلغاء الربط» ولا أي هدف لمس تاني جوه الصف. */
   const row=document.createElement("button");
   row.type="button";row.className="btn ghost linked";
   row.setAttribute("aria-label","إلغاء ربط "+item.name+tag);
   if(BRAND[brand]){const sp=document.createElement("span");sp.className="prov-ic";sp.innerHTML=BRAND[brand];row.append(sp);}
   /* سطرين زي التطبيق: اسم الطريقة بالعريض، والقيمة تحته؛ ✅ على سطر الاسم جنبه */
   const tx=document.createElement("span");tx.className="prov-tx";
   const nameLine=document.createElement("span");nameLine.className="prov-name";
   const nameB=document.createElement("b");nameB.textContent=item.name;
   const ok=document.createElement("span");ok.className="prov-ok";ok.textContent="✅";ok.setAttribute("aria-hidden","true");
   nameLine.append(nameB,ok);tx.append(nameLine);
   /* التطبيق بيعرض Telegram من غير سطر الرقم: الاسم بس */
   if(acct&&item.id!=="telegram.org"){const val=document.createElement("span");val.className="prov-val";val.textContent="("+"\u2066"+acct+"\u2069"+")";tx.append(val);}
   else row.classList.add("no-val");
   row.append(tx);
   const doUnlink=async()=>{
    row.disabled=true;
    try{
     const f=activeAuthUser()||current;
     if(((f.providerData||[]).length)<=1)throw new Error("لا يمكن فصل آخر وسيلة دخول لحسابك. اربط وسيلة أخرى أولًا.");
     /* نفس صيغة التطبيق: «تفصل … عن حسابك؟» والتأكيد «فصل» */
     /* نفس جملة التطبيق بالحرف: اسم الطريقة بس من غير قيمة الحساب */
     if(!await ccDialog({text:"متأكد إنك عايز تلغي ربط "+item.name+"؟",confirm:"إلغاء الربط",cancel:"إلغاء",okFirst:true}))return;
     await f.unlink(item.id);
     await f.reload();
     toast("تم فصل "+item.name);
     await renderLinked();
    }catch(err){fail(err);}
    finally{row.disabled=false;}
   };
   row.onclick=doUnlink;
   box.append(row);
  }else{
   addButton(box,"ربط "+item.name,async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{
     const result=await auth.currentUser.linkWithPopup(item.make());
     me=result.user;
     await me.reload();
     /* الهوية بتتقرا من Auth نفسه بعد الربط مباشرة (lookup) وبتتكتب في السجلين:
        Firestore و realtime، من غير ما نكتب فوق قيمة موجودة أصلاً */
     delete identityBackfilled[me.uid];
     try{await backfillLinkedIdentity(me,{refresh:true});}catch(e){console.warn("link identity write",e);}
     toast("تم ربط "+item.name+" بحسابك الحالي");
     await renderLinked();
    }catch(err){fail(err);}
    finally{button.disabled=false;}
   },false,brand);
  }
 }
 if(myPhone){
  const row=document.createElement("button");
  row.type="button";row.className="btn ghost linked";
  row.setAttribute("aria-label","إلغاء ربط Telegram ("+myPhone+")");
  if(BRAND.telegram){const sp=document.createElement("span");sp.className="prov-ic";sp.innerHTML=BRAND.telegram;row.append(sp);}
  const tx=document.createElement("span");tx.className="prov-tx";
  const nameLine=document.createElement("span");nameLine.className="prov-name";
  const nameB=document.createElement("b");nameB.textContent="Telegram";
  const ok=document.createElement("span");ok.className="prov-ok";ok.textContent="✅";ok.setAttribute("aria-hidden","true");
  nameLine.append(nameB,ok);tx.append(nameLine);
  const val=document.createElement("span");val.className="prov-val";val.textContent="("+"\u2066"+myPhone+"\u2069"+")";tx.append(val);
  row.append(tx);
  const doTg=async()=>{
   row.disabled=true;
   try{
    if(!await ccDialog({text:"متأكد إنك عايز تلغي ربط Telegram؟",confirm:"إلغاء الربط",cancel:"إلغاء",okFirst:true}))return;
    await api("/phone/unlink",{idToken:await current.getIdToken()});
    myPhone="";phoneRemember(current.uid,"");toast("تم فصل الرقم");await renderLinked();
   }catch(e){toast(arabicError(e,"تعذر إلغاء ربط الرقم. جرّب تاني."));}
   finally{row.disabled=false;}
  };
  row.onclick=doTg;
  box.append(row);
 }else{
  addButton(box,"ربط Telegram",async()=>{$("modal").hidden=true;show("plink");},false,"telegram");
 }
 icons();
}
/* الملف الشخصي بيفتح على حالة في الهيستوري، عشان زر الرجوع في التلفون يقفله
   ويرجّعه لنفس الصفحة بدل ما يخرج من الموقع */
let profilePushed=false;
function openProfile(){
 try{setTab("tabProfile");}catch(e){}
 newPhoto=null;$("pAv").src=prof.photo||initialAvatar(prof.name,104);$("pName").value=prof.name||"";
 $("pBio").value=prof.bio||"";$("pUserIn").value=prof.username||"";
 renderLinked();renderAccounts();$("modal").hidden=false;
 /* الملف الشخصي صفحة كاملة على أي عرض، وشريط التابات بيفضل في مكانه فوقها زي التطبيق */
 try{ $("modal").classList.add("profile-open"); document.body.classList.add("profile-open"); }catch(e){}
 if(!profilePushed){
  try{if(history&&history.pushState){history.pushState({ccProfile:1},"");profilePushed=true;}}catch(e){}
 }
}
function closeProfile(fromPop){
 if($("modal").hidden)return;
 $("modal").hidden=true;
 try{ $("modal").classList.remove("profile-open"); document.body.classList.remove("profile-open"); if(window.__ccTabbarHome&&$("tabbar").parentNode!==window.__ccTabbarHome){window.__ccTabbarHome.appendChild($("tabbar"));} }catch(e){}
 try{setTab("tabChats");}catch(e){}
 if(profilePushed){
  profilePushed=false;
  if(!fromPop){try{history.back();}catch(e){}}
 }
}
/* شريط التابات (الموبايل): نفس ترتيب التطبيق — المحادثات، جهات الاتصال، الإعدادات، الملف الشخصي */
function setTab(id){
 ["tabChats","tabContacts","tabSettings","tabProfile"].forEach(function(k){
  const b=$(k);if(b)b.classList.toggle("active",k===id);
 });
}
/* نفس مسار أيقونة «جهات الاتصال» في الشريط، زي ic_person_line في التطبيق */
const PERSON_GLYPH='<svg viewBox="0 -960 960 960" aria-hidden="true" style="width:17px;height:17px;fill:currentColor"><path d="M38-160v-94q0-35 18-63.5t50-42.5q73-32 131.5-46T358-420q62 0 120 14t131 46q32 14 50.5 42.5T678-254v94H38Zm700 0v-94q0-63-32-103.5T622-423q69 8 130 23.5t99 35.5q33 19 52 47t19 63v94H738ZM250-523q-42-42-42-108t42-108q42-42 108-42t108 42q42 42 42 108t-42 108q-42 42-108 42t-108-42Zm426 0q-42 42-108 42-11 0-24.5-1.5T519-488q24-25 36.5-61.5T568-631q0-45-12.5-79.5T519-774q11-3 24.5-5t24.5-2q66 0 108 42t42 108q0 66-42 108ZM98-220h520v-34q0-16-9.5-31T585-306q-72-32-121-43t-106-11q-57 0-106.5 11T130-306q-14 6-23 21t-9 31v34Z"/></svg>';
function tabAvatar(){
 const el=$("tabAv");if(!el)return;
 const nm=(prof&&prof.name)||(me&&me.displayName)||"";
 /* صورة الحساب زي التطبيق: الصورة المحفوظة في البروفايل (مش photoURL من جوجل)،
    ولو مفيش صورة بنرجع للحرف الأول زي الأول */
 const photo=(prof&&prof.photo)||"";
 if(photo){
  el.textContent="";
  el.style.backgroundImage="url("+JSON.stringify(photo)+")";
  el.style.backgroundSize="cover";
  el.style.backgroundPosition="center";
  el.style.backgroundRepeat="no-repeat";
 }else{
  /* زي التطبيق (NavAvatar): من غير صورة، أيقونة شخص من نفس عائلة أيقونات التابات
     بلون muted، مش دايرة حرف. الحرف كان بدعة مننا. */
  /* زي NavAvatar في التطبيق: من غير صورة بتفضل دايرة الحرف الأول (nav_avatar)،
     والأيقونة اللي كنت حاططها هنا مكانتش من التطبيق */
  el.style.backgroundImage="";
  el.style.backgroundSize="";
  el.style.backgroundPosition="";
  el.style.backgroundRepeat="";
  el.textContent=avInitial(nm)||"?";
 }
}
/* البروفايل بقى شاشة كاملة، فلما تضغط تاب تاني لازم يقفل الأول */
function leaveProfileForTab(){
 const m=$("modal");
 if(m&&!m.hidden)closeProfile(true);
}
$("tabChats").onclick=()=>{leaveProfileForTab();showChatsPage();setTab("tabChats");};
$("tabContacts").onclick=()=>{leaveProfileForTab();showContactsPage();setTab("tabContacts");};
$("tabSettings").onclick=()=>{leaveProfileForTab();showSettingsPage();setTab("tabSettings");};
$("tabProfile").onclick=()=>{setTab("tabProfile");openProfile();};
$("profBtn").onclick=()=>{showSettingsPage();};
try{
 const rb=$("authRetry");
 if(rb)rb.onclick=()=>{
  const rec=authErrRead()||{};
  const prov=rec.p||"";
  authFailHide();
  if(prov==="github")return social(new firebase.auth.GithubAuthProvider(),"github");
  if(prov==="google")return social(googleLoginProvider(),"google");
  try{location.href=location.pathname+"?app=1";}catch(e){location.reload();}
 };
}catch(e){}
const pCloseBtn=$("pClose");
if(pCloseBtn)pCloseBtn.onclick=e=>{
 if(e){e.preventDefault();e.stopPropagation();}
 closeProfile(false);
};
document.addEventListener("keydown",e=>{if((e.key==="Escape"||e.key==="Esc")&&!$("modal").hidden)closeProfile(false);});
try{const ca=$("chooserAdd");if(ca)ca.onclick=()=>acctChooseAnother();}catch(e){}
/* بلوك تحديث الموقع في الإعدادات، زي صف التحديث في التطبيق بالحرف:
   سطر الإصدار «الإصدار 5.96 (316)» وتحته حالة التحقق، ومن غير أي سطور زيادة */
/* التحقق لازم ينتهي دايمًا بحالة واضحة. navigator.serviceWorker.ready وعد
   ما بيخلصش خالص لو مفيش service worker مسجّل، وده الوضع العادي على GitHub Pages،
   فالتحقق كان بيفضل على «جار التحقق...» والزرار مقفول. بقى: نسأل عن التسجيلات
   الأول (من غير ما نستنى ready)، ونسابق التحقق كله بمهلة قصيرة، ولما مفيش
   worker نقارن update.json بالنسخة الشغّالة ونقول الحقيقة. */
let updRan=false,updNewer=false;
function updNum(v){
 const m=String(v==null?"":v).match(/\d+(?:\.\d+)?/g);
 return m?parseFloat(m.join(".")):NaN;
}
function updStatus(t){const st=$("updStatus");if(st)st.textContent=t;}
async function updRegistrations(){
 try{
  if(!("serviceWorker" in navigator)||!navigator.serviceWorker.getRegistrations)return [];
  return (await navigator.serviceWorker.getRegistrations())||[];
 }catch(e){return [];}
}
async function updCompare(){
 /* النسخة الشغّالة: اللي الشاشة بتعرضها فعلاً (ver.js بيعرّف CC_VER/CC_BUILD)،
    وبعدها BUILD_INFO، وبعدها ثوابت الكود. من غير كده المقارنة كانت بتبقى
    update.json مع نفسه وماكانش ممكن يكشف تحديث جديد أبداً. */
 let cur=null;
 try{if(window.CC_VER||window.CC_BUILD)cur={name:window.CC_VER||APP_VER,build:window.CC_BUILD||APP_BUILD};}catch(e){}
 if(!cur)cur=BUILD_INFO;
 if(!cur){try{cur=await loadBuildInfo();}catch(e){}}
 cur=cur||{name:APP_VER,build:APP_BUILD};
 let j=null;
 try{
  const r=await fetch("./update.json?t="+Date.now(),{cache:"no-store"});
  if(!r.ok)throw new Error("HTTP "+r.status);
  j=await r.json();
 }catch(e){return {kind:"error"};}
 if(!j||(j.version==null&&!j.versionName))return {kind:"error"};
 const rv=updNum(j.version),cv=updNum(cur.build),rn=updNum(j.versionName),cn=updNum(cur.name);
 const newer=(isFinite(rv)&&isFinite(cv)&&rv>cv)||(isFinite(rn)&&isFinite(cn)&&rn>cn);
 return {kind:newer?"newer":"current"};
}
async function updWork(){
 const regs=await updRegistrations();
 for(let i=0;i<regs.length;i++){const reg=regs[i];try{if(reg&&reg.update)await reg.update();}catch(e){}}
 return await updCompare();
}
async function runUpdCheck(){
 const uc=$("updCheck");
 if(updNewer){
  /* فيه تحديث: الضغطة التانية بتحمّل الصفحة بكويري جديد عشان تتخطى الكاش */
  location.replace(location.origin+location.pathname+"?u="+Date.now()+(location.hash||""));
  return;
 }
 if(uc)uc.disabled=true;
 updStatus("جار التحقق...");
 let res=null;
 try{
  res=await Promise.race([updWork(),new Promise(function(r){setTimeout(function(){r({kind:"timeout"});},6000);})]);
 }catch(e){res={kind:"error"};}
 if(!res)res={kind:"error"};
 if(res.kind==="newer"){updNewer=true;updStatus("فيه تحديث جديد — اضغط للتحديث");}
 else if(res.kind==="current"){updStatus("أنت على آخر إصدار");}
 else{updStatus("تعذّر التحقق من التحديث");}
 if(uc)uc.disabled=false;
 const last=$("updLast");
 if(last)last.textContent="آخر تحقق: "+new Date().toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"});
 updRan=true;
}
try{
 const uc=$("updCheck");
 if(uc)uc.onclick=runUpdCheck;
}catch(e){}
/* الخدمة في الخلفية: الحالة الحقيقية من الـservice worker نفسه، والتشغيل بيوقف ويشغّل الـworker */
async function swRegistration(){
 try{
  if(!("serviceWorker" in navigator))return null;
  return (await navigator.serviceWorker.getRegistration())||null;
 }catch(e){return null;}
}
async function paintSw(){
 const sw=$("swToggle"),st=$("swState");
 const reg=await swRegistration();
 const on=!!(reg&&(reg.active||navigator.serviceWorker.controller));
 if(sw)sw.checked=on;
 /* نفس جملة التطبيق: الحالة أول الكلام وبعدها الشرح */
 if(st)st.textContent=on?"شغالة - بتستقبل الرسائل وهي مقفولة":"متوقفة - مش هتستقبل الرسائل وهي مقفولة";
 return on;
}
try{
 const sw=$("swToggle");
 if(sw)sw.onchange=async()=>{
  const want=sw.checked;sw.disabled=true;
  try{
   if(want){
    if(!("serviceWorker" in navigator))throw new Error("مفيش دعم للخدمة");
    await navigator.serviceWorker.register("./sw.js");
    toast("الخدمة في الخلفية اتشغلت");
   }else{
    const reg=await swRegistration();
    if(reg)await reg.unregister();
    toast("الخدمة في الخلفية اتوقفت");
   }
  }catch(e){toast("تعذر تغيير حالة الخدمة");}
  finally{sw.disabled=false;await paintSw();}
 };
 if(sw)paintSw();
}catch(e){}
/* تبديل الحساب من الملف الشخصي: بيفتح شاشة اختيار الحساب الموجودة */
try{
 const ps=$("pSwitch");
 if(ps)ps.onclick=()=>{try{renderChooser();}catch(e){}show("chooser");};
}catch(e){}
try{const pa=$("acctAdd");if(pa)pa.onclick=()=>acctAdd();}catch(e){}
acctStartup();
$("pPhoto").onclick=()=>$("pPhotoIn").click();
$("pPhotoIn").onchange=async e=>{
 try{newPhoto=await shrink(e.target.files[0],192,.8);$("pAv").src=newPhoto;}
 catch(er){toast(er.message);}
};
$("pSave").onclick=async()=>{
 const b=$("pSave");b.disabled=true;
 const up={name:$("pName").value.trim()||prof.name,bio:$("pBio").value.trim()};
 if(newPhoto)up.photo=newPhoto;
 const nu=$("pUserIn").value.trim().toLowerCase().replace(/^@/,""),old=prof.username;
 let claimedUsername=false;
 try{
  if(nu!==old){
   if(!/^[a-z0-9_]{3,20}$/.test(nu))throw new Error("اليوزر 3-20 حرف: إنجليزي وأرقام و _");
   const r=await db.ref("usernames/"+nu).transaction(v=>v===null?me.uid:undefined);
   if(!r.committed)throw new Error("اليوزر مستخدم، جرّب غيره");
   claimedUsername=true;
   up.username=nu;
  }
  await db.ref("users/"+me.uid).update(up);
  /* الاسم القديم بيتشال بس لو لسه بيشاور على الحساب ده، عشان ما نمسحش حجز حد تاني */
  if(up.username&&old){
   try{
    const o=await db.ref("usernames/"+old).once("value");
    if(String(o.val()||"")===me.uid)await db.ref("usernames/"+old).remove();
   }catch(e){}
  }
  /* نفس الاسم في المخزن التاني (Realtime Database) لو الحساب ليه سجل هناك */
  if(up.username){
   try{
    const rs=await firebase.database().ref("users/"+me.uid).once("value");
    if(rs.exists())await firebase.database().ref("users/"+me.uid+"/username").set(up.username);
   }catch(e){}
  }
  prof={...prof,...up};cache[me.uid]={uid:me.uid,...prof};
  try{upcPut(me.uid,{...prof});}catch(e){}
  const avatar=$("meAv");if(avatar)avatar.src=prof.photo||initialAvatar(prof.name,64);
  /* الاسم الجديد يبان في السطر فورًا بدل ما يحتاج إعادة تحميل */
  try{fillMeLine();}catch(e){}
  $("modal").hidden=true;toast("تم الحفظ ✅");
 }catch(e){
  if(claimedUsername)await db.ref("usernames/"+nu).transaction(v=>v===me?.uid?null:v).catch(()=>{});
  toast(e.message||"تعذر الحفظ");
 }finally{b.disabled=false;}
};
$("plBtn").onclick=async()=>{
 const b=$("plBtn");b.disabled=true;
 const tgWindow=window.open("about:blank","_blank");
 try{
  const d=await api("/phone/link/start",{idToken:await auth.currentUser.getIdToken()});
  if(!d.link||!d.requestId)throw new Error("تعذر إنشاء طلب ربط تلجرام");
  phoneLinkRequestId=d.requestId;
  $("plBox").hidden=false;
  if(tgWindow)tgWindow.location=d.link;else toast("اسمح بفتح النوافذ المنبثقة لفتح Telegram");
  toast("افتح البوت واضغط Start وشارك جهة الاتصال من تلجرام");
  const started=Date.now();
  while(Date.now()-started<120000){
   await new Promise(r=>setTimeout(r,2500));
   const status=await api("/phone/link/status",{idToken:await auth.currentUser.getIdToken(),requestId:phoneLinkRequestId});
   if(status.status==="linked"){
    myPhone=status.phone||"";phoneRemember(auth.currentUser&&auth.currentUser.uid,myPhone);phoneLinkRequestId="";$("plBox").hidden=true;
    toast("تم التحقق من ملكية الرقم وربطه بحسابك بنجاح");show("app");renderLinked();$("modal").hidden=false;return;
   }
  }
  throw new Error("انتهت مهلة انتظار مشاركة جهة الاتصال. ابدأ المحاولة مرة أخرى.");
 }catch(e){if(tgWindow&&!tgWindow.closed)tgWindow.close();$("plBox").hidden=true;toast(arabicError(e,"تعذر ربط تلجرام. جرّب تاني."));}
 finally{b.disabled=false;}
};
$("plCodeBtn").onclick=()=>toast("شارك جهة الاتصال من جوه محادثة البوت في تلجرام؛ مفيش كود.");
$("plOut").onclick=()=>show("app");
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){
  if($("modal")&&!$("modal").hidden)$("modal").hidden=true;
  else if($("app"))$("app").classList.remove("open");
 }
});
/* زي التطبيق (Nav.unreadTotal + Nav.refresh): الشارة في التاب بتحسب مجموع
   الرسايل غير المقروءة في كل المحادثات، مش عدد المحادثات، وبتتقص عند 99+.
   اللي عدده مش معروف (?) بيتجاهله زي parseInt اللي بيفشل في التطبيق. */
function updateTabBadge(){
 let n=0;
 for(const el of document.querySelectorAll("#chatList .row.unread .unread-badge")){
  const v=parseInt(String(el.dataset.n||""),10);
  if(!isNaN(v))n+=v;
 }
 const b=$("tabBadge");
 if(!b)return;
 b.hidden=n===0;
 b.textContent=n>99?"99+":appNum(n);
}
function fillMeLine(){
 const line=$("meLine");
 if(!line||!prof)return;
 line.hidden=false;
 const av=$("meLineAv");
 if(av)av.src=prof.photo||initialAvatar(prof.name,34);
 if($("meLineName"))$("meLineName").textContent=prof.name||"مستخدم";
 if($("meLineUser"))$("meLineUser").textContent=prof.username?"@"+prof.username:"";
}
document.addEventListener("DOMContentLoaded",icons);icons();

/* ── Quality-of-life safeguards ───────────────────────────────────── */
/* سطر واحد للاتصال: بيظهر وهو مقطوع وبيتشال أول ما يرجع */
/* المؤشر تحت القايمة لازم يقول الحقيقة: أخضر "متصل بحسابك" بس لما يكون فيه نت */
function netState(off){
 const dot=$("netDot"),lbl=$("netState");
 if(dot){dot.style.background=off?"#7a8b90":"#18cf79";dot.style.boxShadow=off?"none":"0 0 0 4px rgba(24,207,121,.08),0 0 13px rgba(24,207,121,.5)";}
 if(lbl)lbl.textContent=off?"مش متصل":"متصل بحسابك";
}
function netLine(show,text){
 netState(!!show);
 let el=document.getElementById("netLine");
 if(!show){if(el)el.remove();document.body.classList.remove("net-down");return;}
 if(!el){el=document.createElement("div");el.id="netLine";el.className="net-line";document.body.append(el);}
 if(text)el.textContent=text;
 document.body.classList.add("net-down");
}
window.addEventListener("online",()=>{netLine(false);try{flushOutbox();}catch(e){}});
window.addEventListener("offline",()=>netLine(true,"النت قطع — الرسائل هتتبعت لما يرجع"));
try{netLine(!navigator.onLine,"النت قطع — الرسائل هتتبعت لما يرجع");}catch(e){}
window.addEventListener("error",e=>{
 console.error("CloverChat runtime error:",e.error||e.message);
});
window.addEventListener("unhandledrejection",e=>{
 console.error("CloverChat async error:",e.reason);
});
document.addEventListener("visibilitychange",()=>{
 if(document.visibilityState==="visible"&&auth.currentUser&&me?.uid!==bootUid){
  bootUid=me.uid;
  boot().catch(e=>{console.error(e);toast("تعذر تحديث بيانات الحساب");});
 }
});

/* التنقل في الشريط الجانبي على الكمبيوتر: نفس الأربعة اللي في التطبيق */
try{
 const sbS=$("showSettingsBtn");
 if(sbS)sbS.onclick=()=>{showSettingsPage();setTab("tabSettings");};
 const sbP=$("showProfileBtn");
 if(sbP)sbP.onclick=()=>{setTab("tabProfile");openProfile();};
}catch(e){}

/* الاصدار تحت اسم التطبيق في الهيدر: بيتقرا من نفس ملف السكربت اللي الصفحة شغالة عليه
   (?v=...) فمستحيل يفضل على رقم قديم لو البيلد اتغيّر. لو الرقم مش موجود بنخفي السطر
   بدل ما نعرض حاجة مش صحيحة. */
function runningBuster(){
 try{
  const el=document.querySelector('script[src*="index.js"]');
  const m=el&&/[?&]v=([^&]+)/.exec(el.getAttribute("src")||"");
  return m?decodeURIComponent(m[1]):"";
 }catch(e){return "";}
}
/* رقم الإصدار اللي بيتعرض زي التطبيق بالحرف: 5.80، من غير أي بادئة.
   الـcache-buster بيفضل للكاش والـSW بس، مش للعرض. */

function fillVersion(){
 const v=(typeof BUILD_INFO!=="undefined"&&BUILD_INFO&&BUILD_INFO.name)||APP_VER||runningBuster();
 document.querySelectorAll("[data-ver]").forEach(function(el){
  if(!v){el.hidden=true;el.textContent="";return;}
  el.textContent="";
  const b=document.createElement("bdi");b.dir="ltr";b.textContent=v;el.append(b);
  el.hidden=false;
 });
}
try{fillVersion();}catch(e){}
try{loadBuildInfo();}catch(e){}

/* لمس الفقاعة بيفتح أزرارها (رد/حذف) ويقفل أي أزرار مفتوحة تانية.
   الأزرار نفسها مش بتقفلها، واللينكات والصور مش بتفعّلها. */
/* الزرار جنب الفقاعة؛ لو الفقاعة عريضة لآخر الشات الزرار كان هيتقص من الشاشة،
   فبيدخل شوية على حرف الفقاعة عشان يفضل كامل وظاهر. */
function fitMsgActions(line){
 const a=line&&line.querySelector(".message-actions");
 if(!a)return;
 line.classList.remove("act-tight");
 const r=a.getBoundingClientRect();
 if(!r.width)return;
 if(r.left<2||r.right>window.innerWidth-2)line.classList.add("act-tight");
}
function attachMsgActions(line){
 if(!line||line._ccActions)return;
 line._ccActions=true;
 line.addEventListener("click",e=>{
  if(!e.target||!e.target.closest)return;
  if(e.target.closest(".message-actions"))return;
  if(e.target.closest("a,input,img"))return;
  const open=line.classList.contains("show-actions");
  document.querySelectorAll(".message-line.show-actions").forEach(x=>x.classList.remove("show-actions"));
  if(!open)line.classList.add("show-actions");
 });
}
if(!window.__ccActionsOutside){
 window.__ccActionsOutside=true;
 document.addEventListener("click",e=>{
  if(e.target&&e.target.closest&&e.target.closest(".message-line"))return;
  document.querySelectorAll(".message-line.show-actions").forEach(x=>x.classList.remove("show-actions"));
 },true);
}
