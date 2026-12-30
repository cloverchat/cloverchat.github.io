/* CloverChat — أصوات الإرسال والحذف
   ملف مستقل عشان index.js يفضل زي ما هو وميتلمسش غير في نقطة النجاح.
   القواعد: مفيش أي تحميل قبل ما المتصفح يسمح بالصوت، مفيش محاولة لتخطي
   قيود التشغيل التلقائي، أي فشل بيتبلع بهدوء، والصوت بيتشغّل مرة واحدة
   لكل رسالة حتى لو اتنده من أكتر من مكان. */
(function(){
  if(window.CCSound||window.__ccSoundInit)return;
  window.__ccSoundInit=1;

  var SRC={send:"./assets/sounds/msg-sent.wav",del:"./assets/sounds/msg-deleted.wav"};
  var VOL=0.5;

  var ac=null, buffers={}, loading=false, loaded=false, broken=false;
  var pendingKind=null;          /* آخر صوت اتطلب قبل ما الملفات تجهز */
  var played=Object.create(null), playedOrder=[];   /* منع التكرار لنفس الرسالة */
  var fallback={};               /* لو مفيش Web Audio */
  var unlocked=false;

  function Ctx(){try{return window.AudioContext||window.webkitAudioContext||null}catch(e){return null}}

  function ctx(){
    if(ac)return ac;
    var C=Ctx(); if(!C)return null;
    try{ac=new C()}catch(e){ac=null}
    return ac;
  }

  function grab(url){
    return fetch(url,{cache:"force-cache",credentials:"same-origin"}).then(function(r){
      if(!r.ok)throw new Error("http "+r.status);
      return r.arrayBuffer();
    }).then(function(buf){
      return new Promise(function(res,rej){
        var p=ac.decodeAudioData(buf,res,rej);
        if(p&&p.then)p.then(res,rej);
      });
    });
  }

  function load(){
    if(loading||loaded||broken)return;
    if(!ctx()){broken=true;return}
    loading=true;
    Promise.all([grab(SRC.send),grab(SRC.del)]).then(function(b){
      buffers.send=b[0]; buffers.del=b[1]; loaded=true;
    }).catch(function(e){
      /* الملف مش موجود أو المتصفح رفض يفكّه: بنسكت ونكمل من غيره */
      broken=true;
      try{console.warn("CCSound: تعذر تحميل الأصوات",e&&e.message||e)}catch(_){}
    }).then(function(){
      loading=false;
      if(pendingKind&&loaded&&ac&&ac.state==="running"){
        var k=pendingKind; pendingKind=null; emit(k);
      }
    });
  }

  /* بيتنده على أول لمسة/زرار: هنا بس المتصفح بيسمح بالصوت */
  function unlock(){
    if(unlocked)return;
    unlocked=true;
    var c=ctx();
    if(c){
      try{if(c.state==="suspended")c.resume().catch(function(){})}catch(e){}
      load();
    }else{
      /* متصفح قديم: عنصر صوت عادي بيتحمّل بعد الإذن */
      Object.keys(SRC).forEach(function(k){
        try{
          var a=new Audio();
          a.preload="auto"; a.src=SRC[k]; a.volume=VOL; fallback[k]=a;
        }catch(e){}
      });
    }
  }

  function emit(kind){
    if(loaded&&ac){
      try{
        if(ac.state!=="running")return;   /* لسه مقفول: منحاولش نتخطاه */
        var s=ac.createBufferSource(), g=ac.createGain();
        s.buffer=buffers[kind];
        g.gain.value=VOL;
        s.connect(g); g.connect(ac.destination); s.start(0);
        return;
      }catch(e){}
    }
    var a=fallback[kind];
    if(a){
      try{ a.currentTime=0; var p=a.play(); if(p&&p.catch)p.catch(function(){}); }catch(e){}
    }
  }

  function play(kind,id){
    if(kind!=="send"&&kind!=="del")return;
    if(id){
      var key=kind+":"+String(id);
      if(played[key])return;            /* نفس الرسالة مش بتصوّت مرتين */
      played[key]=1; playedOrder.push(key);
      if(playedOrder.length>200)delete played[playedOrder.shift()];
    }
    if(!unlocked){pendingKind=kind;return}      /* لسه مفيش لمسة: مننزّلش حاجة */
    if(!loaded){
      if(!loading&&!broken)load();
      if(!loaded&&!broken){pendingKind=kind;return}
    }
    emit(kind);
  }

  ["pointerdown","touchstart","keydown"].forEach(function(ev){
    try{document.addEventListener(ev,unlock,{passive:true})}catch(e){document.addEventListener(ev,unlock,false)}
  });

  window.CCSound={play:play,unlock:unlock,isLoaded:function(){return loaded}};
})();
