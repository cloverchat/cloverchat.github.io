/* CloverChat — الرسائل الصوتية.
   تسجيل بالميكروفون، معاينة قبل الإرسال، رفع للمستند، وتشغيل جوه فقاعة الرسالة.
   الملف ده بيعتمد على هوكس صغيرة من index.js (window.CCApp) وعايش لوحده عشان
   كود الرسائل نفسه ما يتلمسش غير بسطر واحد بيرسم فقاعة الصوت. */
(function () {
  "use strict";
  if (window.CCVoice) return;

  var MAX_MS = 180000;      /* سقف التسجيل: 3 دقايق */
  var MAX_RAW = 620000;     /* سقف الحجم الخام قبل الترميز (حد مستند فايرستور 1MB) */
  var BITRATE = 16000;      /* opus 16kbps — كلام واضح وحجم صغير */
  var CACHE_MAX = 8;

  var rec = null;           /* {mr, stream, chunks, t0, tick, mime} */
  var prev = null;          /* {blob, url, dur, mime} */
  var uploading = false;
  var urlCache = new Map();
  var playing = null;       /* المشغل الشغال حاليًا */

  var ICON_MIC = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
    '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill="none" stroke="#fff" stroke-width="1.9"/>' +
    '<path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>';
  var ICON_STOP = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<rect x="7" y="7" width="10" height="10" rx="2.2" fill="#fff"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#ff9999" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
    '<g transform="translate(24,0) scale(-1,1)"><path d="M22.3 3.3L1.9 11.1c-1 .4-1 1.5.1 1.8l4.9 1.5 1.9 5.7c.2.6.7.8 1.2.3l2.7-2.3 4.7 3.5c.6.4 1.3.1 1.5-.7l3.4-15.9c.2-1-.5-1.6-1.4-1.2z" fill="#04241a"/></g></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<rect x="7" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/></svg>';

  function A() { return window.CCApp || null; }
  function toast(m) {
    var a = A();
    if (a && typeof a.toast === "function") { try { a.toast(m); return; } catch (e) {} }
    console.warn("[voice]", m);
  }
  function mmss(ms) {
    var s = Math.max(0, Math.round(Number(ms || 0) / 1000));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  function pickMime() {
    var list = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    for (var i = 0; i < list.length; i++) {
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return "";
  }
  function stopTracks(stream) {
    try { (stream.getTracks() || []).forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
  }
  function isDenied(e) {
    var c = String((e && (e.code || e.name || e.message)) || "");
    return /permission|denied|insufficient/i.test(c);
  }

  /* ---------- واجهة التسجيل ---------- */

  var els = null;

  function build() {
    var form = document.getElementById("form");
    var input = document.getElementById("msgIn");
    if (!form || !input) return false;

    var mic = document.createElement("button");
    mic.type = "button";
    mic.id = "ccvMic";
    mic.className = "icon-btn attach-btn ccv-mic";
    mic.title = "رسالة صوتية";
    mic.setAttribute("aria-label", "تسجيل رسالة صوتية");
    mic.innerHTML = ICON_MIC;

    var recBar = document.createElement("div");
    recBar.id = "ccvRec";
    recBar.className = "ccv-bar";
    recBar.hidden = true;
    recBar.innerHTML =
      '<button type="button" class="ccv-btn ccv-cancel" aria-label="إلغاء التسجيل">' + ICON_X + '</button>' +
      '<span class="ccv-dot" aria-hidden="true"></span>' +
      '<span class="ccv-timer" role="timer" aria-live="off">0:00</span>' +
      '<span class="ccv-hint">جارٍ التسجيل…</span>' +
      '<button type="button" class="ccv-btn ccv-stop" aria-label="إيقاف التسجيل">' + ICON_STOP + '</button>';

    var prevBar = document.createElement("div");
    prevBar.id = "ccvPrev";
    prevBar.className = "ccv-bar ccv-prev";
    prevBar.hidden = true;
    prevBar.innerHTML =
      '<button type="button" class="ccv-btn ccv-discard" aria-label="حذف التسجيل">' + ICON_X + '</button>' +
      '<button type="button" class="ccv-btn ccv-pp" aria-label="تشغيل التسجيل">' + ICON_PLAY + '</button>' +
      '<span class="ccv-timer ccv-ptimer">0:00</span>' +
      '<div class="ccv-ptrack"><div class="ccv-pfill"></div></div>' +
      '<button type="button" class="ccv-send" aria-label="إرسال الرسالة الصوتية">' + ICON_SEND + '</button>';

    input.parentNode.insertBefore(mic, input);
    form.appendChild(recBar);
    form.appendChild(prevBar);

    els = {
      form: form, input: input, mic: mic, recBar: recBar, prevBar: prevBar,
      timer: recBar.querySelector(".ccv-timer"),
      pTimer: prevBar.querySelector(".ccv-ptimer"),
      pFill: prevBar.querySelector(".ccv-pfill"),
      pPlay: prevBar.querySelector(".ccv-pp"),
      audio: null
    };

    mic.addEventListener("click", startRec);
    recBar.querySelector(".ccv-cancel").addEventListener("click", function () { cancelRec(true); });
    recBar.querySelector(".ccv-stop").addEventListener("click", stopRec);
    prevBar.querySelector(".ccv-discard").addEventListener("click", function () { clearPrev(); });
    els.pPlay.addEventListener("click", togglePrevPlay);
    prevBar.querySelector(".ccv-send").addEventListener("click", sendVoice);
    return true;
  }

  function setMode(mode) {
    if (!els) return;
    els.form.classList.toggle("ccv-recording", mode === "rec");
    els.form.classList.toggle("ccv-preview", mode === "prev");
    els.recBar.hidden = mode !== "rec";
    els.prevBar.hidden = mode !== "prev";
  }

  function startRec() {
    var a = A();
    if (!a || !a.me) { toast("سجّل الدخول الأول"); return; }
    if (!a.cur || !a.peer) { toast("افتح محادثة الأول"); return; }
    if (a.peer.global) { toast("الرسائل الصوتية مش متاحة في الدردشة العامة"); return; }
    if (rec) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      toast("المتصفح ده ما بيدعمش تسجيل الصوت");
      return;
    }
    if (prev) clearPrev();

    var mime = pickMime();
    var opts = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };
    navigator.mediaDevices.getUserMedia(opts).then(function (stream) {
      var mr;
      try {
        mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: BITRATE })
                  : new MediaRecorder(stream);
      } catch (e) {
        try { mr = new MediaRecorder(stream); } catch (e2) {
          stopTracks(stream);
          toast("تعذر بدء التسجيل على المتصفح ده");
          return;
        }
      }
      rec = { mr: mr, stream: stream, chunks: [], t0: Date.now(), tick: 0, mime: (mr.mimeType || mime || "audio/webm"), stopped: false };
      mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) rec && rec.chunks.push(ev.data); };
      mr.onerror = function () { toast("حصل خطأ في التسجيل"); cancelRec(false); };
      mr.onstop = function () { finishRec(); };
      try { mr.start(500); } catch (e) { toast("تعذر بدء التسجيل"); cancelRec(false); return; }
      setMode("rec");
      els.timer.textContent = "0:00";
      rec.tick = setInterval(function () {
        if (!rec) return;
        var el = Date.now() - rec.t0;
        els.timer.textContent = mmss(el);
        if (el >= MAX_MS) stopRec();
      }, 250);
    }).catch(function (e) {
      var n = String((e && e.name) || "");
      if (n === "NotAllowedError" || n === "SecurityError") toast("الميكروفون مرفوض. اسمح بالوصول للميكروفون من إعدادات المتصفح وجرّب تاني");
      else if (n === "NotFoundError" || n === "DevicesNotFoundError") toast("مفيش ميكروفون متاح على الجهاز ده");
      else if (n === "NotReadableError") toast("الميكروفون مشغول بتطبيق تاني");
      else toast("تعذر الوصول للميكروفون");
    });
  }

  function stopRec() {
    if (!rec || rec.stopped) return;
    rec.stopped = true;
    rec.dur = Date.now() - rec.t0;
    try { rec.mr.stop(); } catch (e) { finishRec(); }
  }

  function cancelRec(showToast) {
    if (!rec) return;
    var r = rec;
    rec = null;
    clearInterval(r.tick);
    try { r.mr.onstop = null; r.mr.stop(); } catch (e) {}
    stopTracks(r.stream);
    setMode("idle");
    if (showToast) toast("اتلغى التسجيل");
  }

  function finishRec() {
    var r = rec;
    rec = null;
    if (!r) return;
    clearInterval(r.tick);
    stopTracks(r.stream);
    var dur = Math.min(Number(r.dur || 0), MAX_MS);
    var blob = null;
    try { blob = new Blob(r.chunks, { type: r.mime }); } catch (e) { blob = null; }
    if (!blob || !blob.size || dur < 700) {
      setMode("idle");
      toast("التسجيل قصير جدًا أو فاضي — جرّب تاني");
      return;
    }
    if (blob.size > MAX_RAW) {
      setMode("idle");
      toast("التسجيل طويل جدًا. أقصى مدة 3 دقايق");
      return;
    }
    prev = { blob: blob, url: URL.createObjectURL(blob), dur: dur, mime: r.mime };
    setMode("prev");
    els.pTimer.textContent = mmss(dur);
    els.pFill.style.width = "0%";
    els.pPlay.innerHTML = ICON_PLAY;
  }

  function clearPrev() {
    if (!prev) return;
    try { URL.revokeObjectURL(prev.url); } catch (e) {}
    prev = null;
    if (els && els.audio) { try { els.audio.pause(); } catch (e) {} els.audio = null; }
    setMode("idle");
  }

  function togglePrevPlay() {
    if (!prev || !els) return;
    if (!els.audio) {
      var au = new Audio();
      au.preload = "auto";
      au.src = prev.url;
      au.addEventListener("timeupdate", function () {
        if (!prev) return;
        var d = (au.duration && isFinite(au.duration)) ? au.duration * 1000 : prev.dur;
        els.pTimer.textContent = mmss(au.currentTime * 1000);
        els.pFill.style.width = Math.min(100, (au.currentTime * 1000 / (d || 1)) * 100) + "%";
      });
      au.addEventListener("ended", function () {
        els.pPlay.innerHTML = ICON_PLAY;
        els.pTimer.textContent = mmss(prev ? prev.dur : 0);
        els.pFill.style.width = "0%";
      });
      els.audio = au;
    }
    if (els.audio.paused) {
      els.audio.play().then(function () { els.pPlay.innerHTML = ICON_PAUSE; })
        .catch(function () { toast("تعذر تشغيل التسجيل"); });
    } else {
      els.audio.pause();
      els.pPlay.innerHTML = ICON_PLAY;
    }
  }

  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || "");
        var i = s.indexOf(",");
        res(i >= 0 ? s.slice(i + 1) : s);
      };
      fr.onerror = function () { rej(fr.error || new Error("read failed")); };
      fr.readAsDataURL(blob);
    });
  }

  function sendVoice() {
    var a = A();
    if (!a || !prev || uploading) return;
    if (!a.me || !a.cur || !a.peer) { toast("افتح محادثة الأول"); return; }
    if (a.peer.global) { toast("الرسائل الصوتية مش متاحة في الدردشة العامة"); return; }
    var chatId = a.cur, myPrev = prev;
    uploading = true;
    if (els) els.prevBar.classList.add("busy");

    blobToB64(myPrev.blob).then(function (b64) {
      var fs = a.fs ? a.fs() : null;
      if (!fs) throw new Error("no firestore");
      var ref = fs.collection("chats").doc(chatId).collection("voice").doc();
      return ref.set({
        b64: b64, mime: myPrev.mime, dur: myPrev.dur,
        size: myPrev.blob.size, uid: a.me.uid, ts: Date.now()
      }).then(function () {
        return { id: ref.id, dur: myPrev.dur, mime: myPrev.mime, size: myPrev.blob.size };
      }).catch(function (e) {
        if (!isDenied(e)) throw e;
        /* لو القواعد رفضت المستند المنفصل، بنحط الصوت جوه الرسالة نفسها */
        return { id: "", dur: myPrev.dur, mime: myPrev.mime, size: myPrev.blob.size,
                 data: "data:" + myPrev.mime + ";base64," + b64 };
      });
    }).then(function (voice) {
      return a.push({ text: "", voice: voice });
    }).then(function () {
      uploading = false;
      if (els) els.prevBar.classList.remove("busy");
      clearPrev();
    }).catch(function (e) {
      uploading = false;
      if (els) els.prevBar.classList.remove("busy");
      var m = String((e && e.message) || "");
      toast(/permission|denied/i.test(m) ? "تعذر إرسال التسجيل: الصلاحيات رفضت الحفظ" : "تعذر إرسال الرسالة الصوتية — جرّب تاني");
    });
  }

  /* ---------- التشغيل جوه فقاعة الرسالة ---------- */

  function getUrl(msg, chatId) {
    var v = msg.voice || {};
    if (v.data) {
      var key0 = "inline:" + (v.id || "") + ":" + String(v.size || "");
      if (urlCache.has(key0)) return Promise.resolve(urlCache.get(key0));
      var url0 = v.data;
      urlCache.set(key0, url0);
      return Promise.resolve(url0);
    }
    if (!v.id) return Promise.reject(new Error("no id"));
    if (urlCache.has(v.id)) return Promise.resolve(urlCache.get(v.id));
    var a = A();
    if (!a || !a.fs) return Promise.reject(new Error("no fs"));
    return a.fs().collection("chats").doc(chatId).collection("voice").doc(v.id).get().then(function (snap) {
      if (!snap.exists) throw new Error("missing");
      var d = snap.data() || {};
      if (!d.b64) throw new Error("missing audio");
      var url = "data:" + (d.mime || "audio/webm") + ";base64," + d.b64;
      if (urlCache.size >= CACHE_MAX) {
        var first = urlCache.keys().next().value;
        urlCache.delete(first);
      }
      urlCache.set(v.id, url);
      return url;
    });
  }

  function bubble(host, msg) {
    if (!host || !msg || !msg.voice) return;
    var v = msg.voice;
    var chatId = (A() && A().cur) || "";
    var wrap = document.createElement("div");
    wrap.className = "ccv-msg";
    wrap.innerHTML =
      '<button type="button" class="ccv-play" aria-label="تشغيل الرسالة الصوتية">' + ICON_PLAY + '</button>' +
      '<div class="ccv-mid">' +
        '<div class="ccv-track"><div class="ccv-fill"></div><input class="ccv-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="متابعة التشغيل"></div>' +
      '</div>' +
      '<span class="ccv-dur">' + mmss(v.dur || 0) + '</span>' +
      '<button type="button" class="ccv-rate" aria-label="سرعة التشغيل" title="سرعة التشغيل">1×</button>';
    host.appendChild(wrap);

    var playBtn = wrap.querySelector(".ccv-play");
    var seek = wrap.querySelector(".ccv-seek");
    var fill = wrap.querySelector(".ccv-fill");
    var durEl = wrap.querySelector(".ccv-dur");
    var rateBtn = wrap.querySelector(".ccv-rate");
    var audio = null;
    var rate = 1;

    function paint() {
      if (!audio) return;
      var total = (audio.duration && isFinite(audio.duration)) ? audio.duration * 1000 : (v.dur || 0);
      var cur = (audio.currentTime || 0) * 1000;
      var pct = total ? Math.min(100, (cur / total) * 100) : 0;
      fill.style.width = pct + "%";
      seek.value = String(Math.round(pct * 10));
      if (audio.paused) durEl.textContent = mmss(total || v.dur || 0);
      else durEl.textContent = mmss(cur);
    }

    function ensure() {
      if (audio) return Promise.resolve(audio);
      wrap.classList.add("loading");
      return getUrl(msg, chatId).then(function (url) {
        audio = new Audio();
        audio.preload = "auto";
        audio.src = url;
        audio.playbackRate = rate;
        audio.addEventListener("timeupdate", paint);
        audio.addEventListener("loadedmetadata", paint);
        audio.addEventListener("ended", function () {
          playBtn.innerHTML = ICON_PLAY;
          wrap.classList.remove("playing");
          if (playing === audio) playing = null;
          audio.currentTime = 0;
          paint();
        });
        audio.addEventListener("error", function () { wrap.classList.add("failed"); });
        wrap.classList.remove("loading");
        return audio;
      }).catch(function () {
        wrap.classList.remove("loading");
        wrap.classList.add("failed");
        toast("تعذر تحميل التسجيل");
        throw new Error("load failed");
      });
    }

    playBtn.addEventListener("click", function () {
      ensure().then(function (au) {
        if (!au.paused) {
          au.pause();
          playBtn.innerHTML = ICON_PLAY;
          wrap.classList.remove("playing");
          if (playing === au) playing = null;
          return;
        }
        if (playing && playing !== au) {
          try { playing.pause(); } catch (e) {}
        }
        playing = au;
        wrap.classList.add("playing");
        au.playbackRate = rate;
        au.play().then(function () { playBtn.innerHTML = ICON_PAUSE; paint(); })
          .catch(function () { toast("تعذر تشغيل التسجيل"); });
      }).catch(function () {});
    });

    seek.addEventListener("input", function () {
      if (!audio) return;
      var total = (audio.duration && isFinite(audio.duration)) ? audio.duration : (v.dur || 0) / 1000;
      audio.currentTime = (Number(seek.value) / 1000) * total;
      paint();
    });

    rateBtn.addEventListener("click", function () {
      rate = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
      rateBtn.textContent = (rate === 1 ? "1" : String(rate)) + "×";
      if (audio) audio.playbackRate = rate;
    });

    paint();
  }

  /* ---------- الإقلاع ---------- */

  function boot() {
    var tries = 0;
    (function wait() {
      if (build()) {
        if (window.paintAppIcons) { try { window.paintAppIcons(); } catch (e) {} }
        return;
      }
      if (tries++ < 40) setTimeout(wait, 150);
    })();
  }

  window.CCVoice = { bubble: bubble, stopAll: function () { cancelRec(false); clearPrev(); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
