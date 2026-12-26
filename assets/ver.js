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
