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

/* زرار التحديث بنص التطبيق: "تحقق من التحديث" بدل "تحقق" */
(function(){
  function applyLabel(){
    var b=document.getElementById("updCheck");
    if(b&&b.textContent!=="تحقق من التحديث")b.textContent="تحقق من التحديث";
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyLabel);else applyLabel();
  setInterval(applyLabel,1500);
})();

/* رقم الإصدار في بلوك التحديث من نفس مصدر الهيدر، عشان الرقمين ما يختلفوش أبدًا */
(function(){
  function V(){return window.CC_VER||"6.06";}
  function B(){return window.CC_BUILD||"330";}
  function sync(){
    var v=document.getElementById("updVer");
    if(v){
      var want="الإصدار "+V()+" ("+B()+")";
      if(v.textContent!==want)v.textContent=want;
    }
    var s=document.getElementById("updStatus");
    if(s&&/آخر إصدار/.test(s.textContent||"")){
      var st="أنت على "+V()+" ("+B()+")";
      if(s.textContent!==st)s.textContent=st;
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",sync);else sync();
  setInterval(sync,1500);
})();

/* سطر "آخر تحقق" اللي التطبيق بيعرضه تحت حالة التحديث */
(function(){
  function stamp(){
    try{return new Date().toLocaleString("ar-EG",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});}
    catch(e){return new Date().toLocaleString();}
  }
  function addLine(){
    if(document.getElementById("updLast"))return;
    var s=document.getElementById("updStatus");
    if(!s||!s.parentNode)return;
    var l=document.createElement("span");
    l.id="updLast";
    l.textContent="آخر تحقق: "+stamp();
    s.parentNode.insertBefore(l,s.nextSibling);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",addLine);else addLine();
  setInterval(addLine,1500);
})();

/* أسطر حالة الخدمة زي التطبيق: "شغالة" تحت عنوان الخدمة، و"الإشعارات مقفولة" في سطر لوحده تحت الصف */
(function(){
  function place(){
    var rows=document.querySelectorAll(".settings-page .set-row");
    var svc=null;
    for(var i=0;i<rows.length;i++){
      var b=rows[i].querySelector(".set-tx b");
      if(b&&/الخدمة في الخلفية/.test(b.textContent||"")){svc=rows[i];break;}
    }
    if(!svc)return;
    var tx=svc.querySelector(".set-tx");
    var state=document.getElementById("swState");
    if(state&&tx){
      if(!(state.textContent||"").trim())state.textContent="شغالة";
      if(state.parentNode!==tx)tx.appendChild(state);
      state.style.display="block";
    }
    var note=document.getElementById("notifyState");
    if(note){
      if(!(note.textContent||"").trim())note.textContent="الإشعارات مقفولة";
      var block=svc.parentNode;
      if(block&&note.parentNode!==block)block.appendChild(note);
      note.style.display="block";
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",place);else place();
  setInterval(place,1500);
})();
