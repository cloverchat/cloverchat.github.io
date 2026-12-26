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
