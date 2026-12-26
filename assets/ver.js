/* رقم نسخة التطبيق المعروض في الموقع: بيتحدّث من هنا بدل ما نلمس index.js */
(function(){
  var V="6.06", B="330";
  function apply(){
    try{
      document.querySelectorAll("[data-ver]").forEach(function(e){
        if(e.textContent!==V) e.textContent=V;
      });
    }catch(e){}
  }
  if(document.readyState!=="loading") apply(); else document.addEventListener("DOMContentLoaded",apply);
  try{new MutationObserver(apply).observe(document.documentElement,{subtree:true,childList:true,characterData:true});}catch(e){}
  setInterval(apply,1500);
  window.CC_VER=V; window.CC_BUILD=B;
})();
/* صور الأفاتار: التطبيق بيخزّن الصورة في "photo" كـdata URL أو base64 خام (FullPhoto.java)،
   والموقع كان بيحطها في img.src زي ما هي، فالبراوزر يعتبرها مسار نسبي ويطلع أيقونة مكسورة.
   هنا بنصلّح المصدر قبل التحميل، ولو فشل التحميل بنحط دايرة الحرف بدل أيقونة الصورة المكسورة. */
(function(){
  var AV=/^(?:https?:|data:|blob:)/i;
  var B64=/^[A-Za-z0-9+\/=\r\n]+$/;
  function looksB64(s){ return !!s && s.length>200 && B64.test(s); }
  function normalize(src){
    if(!src) return '';
    var s=String(src).trim();
    if(AV.test(s)) return s;
    if(looksB64(s)) return 'data:image/jpeg;base64,'+s.replace(/\s+/g,'');
    return s;
  }
  window.ccPhoto=normalize;
  var PAL=['#2fb98a','#3aa0c9','#7b6cd9','#c9822f','#c05a8a','#4aa96c'];
  function initial(name){
    var s=String(name||'');
    var m=s.match(/[\p{L}\p{N}]/u);
    return (m?m[0]:'?').toUpperCase();
  }
  function color(name){ var h=0,s=String(name||''); for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0; return PAL[h%PAL.length]; }
  function fallback(img){
    var name=img.dataset.name||img.alt||'';
    var span=document.createElement('span');
    span.className=(img.className||'av')+' av-initial';
    span.textContent=initial(name);
    span.style.background=color(name);
    span.style.color='#04241a';
    span.style.display='inline-flex';
    span.style.alignItems='center';
    span.style.justifyContent='center';
    span.style.fontWeight='700';
    span.setAttribute('role','img');
    span.setAttribute('aria-label',name||'');
    if(img.dataset.avatarUid) span.dataset.avatarUid=img.dataset.avatarUid;
    try{ img.replaceWith(span); }catch(e){ if(img.parentNode){ img.parentNode.replaceChild(span,img); } }
  }
  function onErr(e){
    var t=e.target;
    if(!t||t.tagName!=='IMG') return;
    if(!/av|avatar|photo/i.test(String(t.className||''))) return;
    var src=t.getAttribute('src')||'';
    var fixed=normalize(src);
    if(fixed && fixed!==src && !t.dataset.ccRetried){ t.dataset.ccRetried='1'; t.src=fixed; return; }
    if(!t.dataset.ccFallback){ t.dataset.ccFallback='1'; fallback(t); }
  }
  window.addEventListener('error',onErr,true);
  function sweep(){
    var list=document.querySelectorAll('img.av,img[class*="avatar"],img[class*="photo"],img[class*="av-"]');
    for(var i=0;i<list.length;i++){
      var im=list[i];
      var cur=im.getAttribute('src')||'';
      var fixed=normalize(cur);
      if(fixed && fixed!==cur && !im.dataset.ccRetried){ im.dataset.ccRetried='1'; im.src=fixed; continue; }
      if(im.complete && im.naturalWidth===0 && !im.dataset.ccFallback){ im.dataset.ccFallback='1'; fallback(im); }
    }
  }
  document.addEventListener('DOMContentLoaded',sweep);
  setInterval(sweep,2500);
})();

/* 5) شاشة الدخول زي التطبيق: مافيهاش شريط تنقل سفلي.
   التطبيق بيعرض bottomNav جوه activity_chats بس، وشاشة الدخول (activity_login)
   مافيهاش الشريط خالص. على الموقع الشريط <nav id="tabbar"> بره #app،
   فبيفضل ظاهر تحت كارت الدخول. نخفيه طول ما #app مقفول ونرجّعه أول ما يفتح. */
(function(){
  var tb=document.getElementById('tabbar');
  var app=document.getElementById('app');
  if(!tb||!app)return;
  function sync(){
    var open=!app.hasAttribute('hidden');
    tb.style.display=open?'':'none';
  }
  try{new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['hidden','class']});}catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);
  sync();
})();

/* 6) التدقيق: زرار التحديث بنص التطبيق، وسطر "آخر تحقق" زي activity_login/settings */
(function(){
  function stamp(){
    try{
      return new Date().toLocaleString('ar-EG',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    }catch(e){return new Date().toLocaleString();}
  }
  function fix(){
    var btn=document.getElementById('updCheck');
    if(btn)btn.textContent='تحقق من التحديث';
    var st=document.getElementById('updStatus');
    if(st&&st.parentNode&&!document.getElementById('updLast')){
      var line=document.createElement('span');
      line.id='updLast';
      line.textContent='آخر تحقق: '+stamp();
      st.parentNode.insertBefore(line,st.nextSibling);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix);else fix();
})();

/* 7) الملف الشخصي بقى صفحة بتاب بار على كل المقاسات زي التطبيق.
   الموقع بيعمل ده تحت 820px بس، وفوق كده بيسيبه مودال بدون شريط. هنا بنعمّمه. */
(function(){
  var m=document.getElementById('modal');
  var tb=document.getElementById('tabbar');
  if(!m||!tb)return;
  var home=tb.parentNode;
  function apply(){
    var open=!m.hasAttribute('hidden');
    if(open){
      m.classList.add('profile-open');
      document.body.classList.add('profile-open');
      if(tb.parentNode!==document.body)document.body.appendChild(tb);
    }else{
      m.classList.remove('profile-open');
      document.body.classList.remove('profile-open');
      if(home&&tb.parentNode!==home)home.appendChild(tb);
    }
  }
  try{new MutationObserver(apply).observe(m,{attributes:true,attributeFilter:['hidden']});}catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
})();
