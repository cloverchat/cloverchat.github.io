/* CloverChat — مكالمات صوت وفيديو بين اتنين (WebRTC حقيقي).
   الإشارات (SDP + ICE) بتمشي على Firestore في:
     calls/<callId>            {from,to,type,state,offer,answer,co[],ca[],createdAt,ts}
     userCalls/<uid>/calls/<id> {from,to,type,state,createdAt}   ← جرن الرنين
   مفاتيح TURN بتيجي من نقطة واحدة على الوركر (/ice) عشان مايبقاش فيه
   أي سر في الكود اللي بينزل للمتصفح. لو النقطة مش موجودة، بنكمل بـSTUN بس. */
(function () {
  "use strict";
  if (window.CCCalls) return;

  var RING_MS = 45000;      /* مدة الرنين قبل ما نعتبرها فايتة */
  var ICE_TTL = 3600e3;

  var call = null;          /* {id, role, type, pc, local, remote, stream, unsub, timers...} */
  var ringUnsub = null;
  var iceCache = null;
  var audioCtxUnlocked = false;

  var ICON_PHONE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6.6 3.5c.7 0 1.3.4 1.6 1l1.2 2.4c.3.6.2 1.3-.3 1.8l-.9.9c.7 1.5 1.9 2.7 3.4 3.4l.9-.9c.5-.5 1.2-.6 1.8-.3l2.4 1.2c.6.3 1 .9 1 1.6v2.3c0 1.1-.9 2-2 2C9.4 19 5 14.6 5 6.5c0-1.1.9-2 2-2z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var ICON_VIDEO = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="3" y="6.5" width="12.5" height="11" rx="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M15.5 11l5-3v8l-5-3z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var ICON_MIC = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  var ICON_MIC_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M12 3a3 3 0 0 0-3 3v3.6M15 9.6V6a3 3 0 0 0-3-3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 11.5a6.5 6.5 0 0 0 10.3 5.3M12 18v3M9 21h6M4 4l16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  var ICON_CAM = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="3" y="6.5" width="12.5" height="11" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 11l5-3v8l-5-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var ICON_CAM_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M3.4 8.5A2.6 2.6 0 0 1 6 6.5h6M15.5 11l5-3v8l-2.6-1.6M15.5 15v-3.5M4 4l16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var ICON_FLIP = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 8h11l-2.6-2.6M20 16H9l2.6 2.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 8v3.4M20 16v-3.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  var ICON_END = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M3.6 10.4c5-4.6 11.8-4.6 16.8 0 .7.6.8 1.6.2 2.3l-1.5 1.7c-.5.6-1.4.7-2 .3l-2.2-1.4c-.5-.3-.8-.9-.7-1.5l.1-1c-1.9-.6-3.9-.6-5.8 0l.1 1c.1.6-.2 1.2-.7 1.5l-2.2 1.4c-.6.4-1.5.3-2-.3L3.4 12.7c-.6-.7-.5-1.7.2-2.3z" fill="#fff"/></svg>';

  function A() { return window.CCApp || null; }
  function toast(m) { var a = A(); if (a && a.toast) { try { a.toast(m); return; } catch (e) {} } console.warn("[call]", m); }
  function uid() { var a = A(); return (a && a.me && a.me.uid) || ""; }
  function fs() { var a = A(); return a && a.fs ? a.fs() : null; }
  function FV() { return window.firebase.firestore.FieldValue; }
  function nowMs() { return Date.now(); }
  function mmss(ms) {
    var s = Math.max(0, Math.floor(Number(ms || 0) / 1000));
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  /* ---------- ICE ---------- */
  function token() {
    var a = A();
    if (!a || !a.me) return Promise.resolve("");
    try { return a.me.getIdToken().catch(function () { return ""; }); } catch (e) { return Promise.resolve(""); }
  }
  function stunOnly() {
    return [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
  }
  function getIce() {
    if (iceCache && Date.now() < iceCache.exp) return Promise.resolve(iceCache.val);
    var a = A();
    var base = (a && a.WORKER) || "";
    var eps = [base + "/ice", "https://cloverchat-ice.eldinalam91.workers.dev/ice"];
    return token().then(function (t) {
      var i = 0;
      function next() {
        if (i >= eps.length) return stunOnly();
        var url = eps[i++];
        if (!url || url === "/ice") return next();
        return fetch(url, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ idToken: t })
        }).then(function (r) {
          if (!r.ok) return next();
          return r.json().then(function (j) {
            if (!j || !Array.isArray(j.iceServers) || !j.iceServers.length) return next();
            var list = j.iceServers;
            var hasStun = list.some(function (s) { return String(s.urls || "").indexOf("stun:") >= 0; });
            if (!hasStun) list = list.concat(stunOnly());
            iceCache = { val: list, exp: nowMs() + Math.min(ICE_TTL, (Number(j.ttl) || 3600) * 1000) };
            return list;
          });
        }).catch(function () { return next(); });
      }
      return next();
    });
  }

  /* ---------- واجهة المكالمة ---------- */
  var ui = null;
  function buildUI() {
    if (ui) return ui;
    var el = document.createElement("div");
    el.id = "ccCall";
    el.className = "cccall";
    el.hidden = true;
    el.innerHTML =
      '<div class="cccall-card" role="dialog" aria-modal="true" aria-label="مكالمة">' +
        '<div class="cccall-top">' +
          '<img class="cccall-av" alt="" width="104" height="104">' +
          '<b class="cccall-name"></b>' +
          '<span class="cccall-state" aria-live="polite"></span>' +
        '</div>' +
        '<div class="cccall-videos">' +
          '<video class="cccall-remote" playsinline autoplay></video>' +
          '<video class="cccall-local" playsinline autoplay muted></video>' +
          '<div class="cccall-avatar-big" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="cccall-actions">' +
          '<button type="button" class="cccall-btn cccall-mute" aria-label="كتم الميكروفون">' + ICON_MIC + '</button>' +
          '<button type="button" class="cccall-btn cccall-cam" aria-label="إيقاف الكاميرا">' + ICON_CAM + '</button>' +
          '<button type="button" class="cccall-btn cccall-flip" aria-label="تبديل الكاميرا">' + ICON_FLIP + '</button>' +
          '<button type="button" class="cccall-btn cccall-end" aria-label="إنهاء المكالمة">' + ICON_END + '</button>' +
        '</div>' +
        '<div class="cccall-incoming">' +
          '<button type="button" class="cccall-btn cccall-reject" aria-label="رفض">' + ICON_END + '</button>' +
          '<button type="button" class="cccall-btn cccall-accept" aria-label="قبول">' + ICON_PHONE + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    ui = {
      root: el,
      av: el.querySelector(".cccall-av"),
      name: el.querySelector(".cccall-name"),
      state: el.querySelector(".cccall-state"),
      remote: el.querySelector(".cccall-remote"),
      local: el.querySelector(".cccall-local"),
      bigAv: el.querySelector(".cccall-avatar-big"),
      mute: el.querySelector(".cccall-mute"),
      cam: el.querySelector(".cccall-cam"),
      flip: el.querySelector(".cccall-flip"),
      end: el.querySelector(".cccall-end"),
      accept: el.querySelector(".cccall-accept"),
      reject: el.querySelector(".cccall-reject"),
      incoming: el.querySelector(".cccall-incoming"),
      actions: el.querySelector(".cccall-actions")
    };
    ui.mute.addEventListener("click", toggleMute);
    ui.cam.addEventListener("click", toggleCam);
    ui.flip.addEventListener("click", flipCam);
    ui.end.addEventListener("click", function () { hangup("ended"); });
    ui.reject.addEventListener("click", function () { hangup("rejected"); });
    ui.accept.addEventListener("click", acceptCall);
    return ui;
  }

  function showUI(mode, info) {
    var u = buildUI();
    u.root.hidden = false;
    u.root.dataset.mode = mode;
    u.name.textContent = (info && info.name) || "مستخدم";
    u.av.src = (info && info.photo) || "";
    u.av.style.visibility = (info && info.photo) ? "visible" : "hidden";
    u.bigAv.textContent = ((info && info.name) || "?").trim().charAt(0);
    u.local.style.display = (info && info.type === "video") ? "block" : "none";
    u.remote.style.display = (info && info.type === "video") ? "block" : "none";
    u.cam.style.display = (info && info.type === "video") ? "" : "none";
    u.flip.style.display = (info && info.type === "video") ? "" : "none";
    var incoming = mode === "incoming";
    u.incoming.hidden = !incoming;
    u.actions.hidden = incoming;
    u.root.classList.toggle("video", !!(info && info.type === "video"));
  }
  function hideUI() { if (ui) { ui.root.hidden = true; ui.root.dataset.mode = ""; } }
  function setState(txt) { if (ui) ui.state.textContent = txt || ""; }

  /* ---------- إنشاء/إنهاء ---------- */
  function cleanup() {
    if (!call) { hideUI(); return; }
    var c = call;
    call = null;
    try { clearInterval(c.timer); } catch (e) {}
    try { clearTimeout(c.ringTimer); } catch (e) {}
    try { if (c.unsub) c.unsub(); } catch (e) {}
    try { if (c.pc) { c.pc.onicecandidate = null; c.pc.ontrack = null; c.pc.onconnectionstatechange = null; c.pc.close(); } } catch (e) {}
    try { if (c.stream) c.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { if (ui) { ui.remote.srcObject = null; ui.local.srcObject = null; } } catch (e) {}
    hideUI();
  }

  function myInfo() {
    var a = A();
    var p = (a && a.prof) || {};
    return { name: p.name || "مستخدم", photo: p.photo || "" };
  }
  function peerInfo() {
    var a = A();
    var p = (a && a.peer) || {};
    return { uid: p.uid || "", name: p.name || p.username || "مستخدم", photo: p.photo || "" };
  }

  function ringBoxDoc(callId, peerUid) {
    return fs().collection("userCalls").doc(peerUid).collection("calls").doc(callId);
  }
  function callDoc(callId) { return fs().collection("calls").doc(callId); }

  function newCallId() {
    return "c_" + nowMs().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- بدء مكالمة ---------- */
  function startCall(type) {
    var a = A();
    if (!a || !a.me) { toast("سجّل الدخول الأول"); return; }
    var peer = peerInfo();
    if (!peer.uid) { toast("افتح محادثة الأول"); return; }
    if (call) { toast("فيه مكالمة شغالة بالفعل"); return; }
    if (!window.RTCPeerConnection) { toast("المتصفح ده ما بيدعمش المكالمات"); return; }

    var callId = newCallId();
    var me = myInfo();
    var stream = null;
    var pc = null;

    var constraints = type === "video"
      ? { audio: true, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } }
      : { audio: true, video: false };

    showUI("outgoing", { name: peer.name, photo: peer.photo, type: type });
    setState("جارٍ الاتصال…");

    navigator.mediaDevices.getUserMedia(constraints).then(function (st) {
      stream = st;
      if (ui && type === "video") { ui.local.srcObject = st; ui.local.play().catch(function () {}); }
      return getIce().then(function (ice) {
        pc = new RTCPeerConnection({ iceServers: ice, iceCandidatePoolSize: 2 });
        st.getTracks().forEach(function (t) { pc.addTrack(t, st); });
        pc.ontrack = function (ev) {
          if (ui) { ui.remote.srcObject = ev.streams[0]; ui.remote.play().catch(function () {}); }
        };
        pc.onconnectionstatechange = function () {
          var s = pc.connectionState;
          if (s === "connected") { setState("متصل — " + mmss(call ? nowMs() - call.connectedAt : 0)); }
          else if (s === "failed") { toast("الاتصال اتقطع"); hangup("failed"); }
          else if (s === "disconnected") { setState("الاتصال ضعيف…"); }
        };
        pc.onicecandidate = function (ev) {
          if (!ev.candidate || !call) return;
          try {
            callDoc(call.id).update({ co: FV().arrayUnion(ev.candidate.toJSON()) }).catch(function () {});
          } catch (e) {}
        };
        return pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: type === "video" })
          .then(function (off) { return pc.setLocalDescription(off).then(function () { return off; }); })
          .then(function (off) {
            return callDoc(callId).set({
              from: uid(), to: peer.uid, type: type, state: "ringing",
              offer: { type: off.type, sdp: off.sdp },
              fromName: me.name, fromPhoto: me.photo,
              createdAt: nowMs(), ts: nowMs()
            });
          });
      });
    }).then(function () {
      return ringBoxDoc(callId, peer.uid).set({
        from: uid(), to: peer.uid, type: type, state: "ringing", createdAt: nowMs()
      });
    }).then(function () {
      if (!call) return;
      setState("بيرن…");
      startRingTimer(RING_MS, "الطرف التاني ما ردش");
      subscribe();
    }).catch(function (e) {
      var n = String((e && e.name) || "");
      cleanup();
      if (n === "NotAllowedError" || n === "SecurityError") toast(type === "video" ? "لازم تسمح بالكاميرا والميكروفون عشان المكالمة" : "لازم تسمح بالميكروفون عشان المكالمة");
      else if (n === "NotFoundError") toast(type === "video" ? "مفيش كاميرا متاحة على الجهاز ده" : "مفيش ميكروفون متاح");
      else if (n === "NotReadableError") toast("الكاميرا أو الميكروفون مشغولين بتطبيق تاني");
      else toast("تعذر بدء المكالمة");
    });

    call = {
      id: callId, role: "caller", type: type, pc: null, stream: null,
      connectedAt: 0, timer: 0, ringTimer: 0, unsub: null
    };
    /* بنربط المراجع اللي اتخلقت جوه الوعود */
    var watch = setInterval(function () {
      if (!call || call.id !== callId) { clearInterval(watch); return; }
      if (pc && !call.pc) call.pc = pc;
      if (stream && !call.stream) call.stream = stream;
      clearInterval(watch);
    }, 100);
  }

  function startRingTimer(ms, msg) {
    if (!call) return;
    call.ringTimer = setTimeout(function () {
      if (call && !call.connectedAt) { setState(msg || "ما فيش رد"); hangup("missed"); }
    }, ms);
  }

  /* ---------- استقبال مكالمة ---------- */
  function acceptCall() {
    if (!call || call.role !== "callee") return;
    var c = call;
    setState("جارٍ الاتصال…");
    if (ui) { ui.incoming.hidden = true; ui.actions.hidden = false; }
    var constraints = c.type === "video"
      ? { audio: true, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } }
      : { audio: true, video: false };
    navigator.mediaDevices.getUserMedia(constraints).then(function (st) {
      c.stream = st;
      if (ui && c.type === "video") { ui.local.srcObject = st; ui.local.play().catch(function () {}); }
      return getIce().then(function (ice) {
        var pc = new RTCPeerConnection({ iceServers: ice, iceCandidatePoolSize: 2 });
        c.pc = pc;
        st.getTracks().forEach(function (t) { pc.addTrack(t, st); });
        pc.ontrack = function (ev) {
          if (ui) { ui.remote.srcObject = ev.streams[0]; ui.remote.play().catch(function () {}); }
        };
        pc.onconnectionstatechange = function () {
          var s = pc.connectionState;
          if (s === "connected" && !c.connectedAt) {
            c.connectedAt = nowMs();
            setState("متصل — 00:00");
            c.timer = setInterval(function () {
              if (c.connectedAt) setState("متصل — " + mmss(nowMs() - c.connectedAt));
            }, 1000);
          } else if (s === "failed") { toast("الاتصال اتقطع"); hangup("failed"); }
          else if (s === "disconnected") setState("الاتصال ضعيف…");
        };
        pc.onicecandidate = function (ev) {
          if (!ev.candidate || !call) return;
          try { callDoc(call.id).update({ ca: FV().arrayUnion(ev.candidate.toJSON()) }).catch(function () {}); } catch (e) {}
        };
        var remote = c.remoteOffer;
        if (!remote) throw new Error("no offer");
        return pc.setRemoteDescription(new RTCSessionDescription(remote))
          .then(function () { return drainCandidates(c); })
          .then(function () { return pc.createAnswer(); })
          .then(function (ans) { return pc.setLocalDescription(ans).then(function () { return ans; }); })
          .then(function (ans) {
            return callDoc(c.id).update({ answer: { type: ans.type, sdp: ans.sdp }, state: "connected", ts: nowMs() });
          });
      });
    }).catch(function (e) {
      var n = String((e && e.name) || "");
      toast(n === "NotAllowedError" ? "لازم تسمح بالميكروفون عشان ترد" : "تعذر الرد على المكالمة");
      hangup("failed");
    });
  }

  function drainCandidates(c) {
    var list = (c.role === "callee" ? c.coSeen : c.caSeen) || [];
    if (!c.pc) return Promise.resolve();
    return Promise.all(list.map(function (cd) {
      try { return c.pc.addIceCandidate(new RTCIceCandidate(cd)).catch(function () {}); } catch (e) { return null; }
    }));
  }

  /* ---------- الإشارات ---------- */
  function subscribe() {
    if (!call) return;
    var c = call;
    try { if (c.unsub) c.unsub(); } catch (e) {}
    c.unsub = callDoc(c.id).onSnapshot(function (snap) {
      if (!snap.exists || !call || call.id !== c.id) return;
      var d = snap.data() || {};
      if (c.role === "caller") {
        if (d.answer && !c.remoteSet && c.pc) {
          c.remoteSet = true;
          try { c.pc.setRemoteDescription(new RTCSessionDescription(d.answer)); } catch (e) {}
        }
        if (Array.isArray(d.ca) && c.pc) {
          var seen = c.caSeen || (c.caSeen = []);
          d.ca.forEach(function (cd) {
            var k = JSON.stringify(cd);
            if (seen.indexOf(k) >= 0) return;
            seen.push(k);
            try { c.pc.addIceCandidate(new RTCIceCandidate(cd)).catch(function () {}); } catch (e) {}
          });
        }
        if (d.state === "rejected") { setState("تم الرفض"); setTimeout(function () { hangup("rejected"); }, 800); }
        if (d.state === "ended" && c.connectedAt) { setState("انتهت المكالمة"); setTimeout(function () { hangup("ended"); }, 800); }
      } else {
        if (Array.isArray(d.co) && c.pc) {
          var seen2 = c.coSeen || (c.coSeen = []);
          d.co.forEach(function (cd) {
            var k = JSON.stringify(cd);
            if (seen2.indexOf(k) >= 0) return;
            seen2.push(k);
            try { c.pc.addIceCandidate(new RTCIceCandidate(cd)).catch(function () {}); } catch (e) {}
          });
        }
        if (d.state === "ended") { setState("انتهت المكالمة"); setTimeout(function () { hangup("ended"); }, 600); }
      }
      if (d.state === "connected" && c.role === "caller" && !c.connectedAt) {
        c.connectedAt = nowMs();
        try { clearTimeout(c.ringTimer); } catch (e) {}
        setState("متصل — 00:00");
        c.timer = setInterval(function () {
          if (c.connectedAt) setState("متصل — " + mmss(nowMs() - c.connectedAt));
        }, 1000);
      }
    }, function () {});
  }

  /* ---------- استقبال الرنين ---------- */
  function watchRing() {
    if (!fs() || !uid() || ringUnsub) return;
    try {
      ringUnsub = fs().collection("userCalls").doc(uid()).collection("calls")
        .onSnapshot(function (snap) {
          if (call) return;
          snap.docChanges().forEach(function (ch) {
            if (ch.type !== "added") return;
            var d = ch.doc.data() || {};
            if (!d.from || d.from === uid()) return;
            if (d.state && d.state !== "ringing") return;
            if (nowMs() - (Number(d.createdAt) || 0) > 60000) return;
            incomingCall(ch.doc.id, d);
          });
        }, function () {});
    } catch (e) {}
  }

  function incomingCall(callId, d) {
    if (call) { try { callDoc(callId).update({ state: "busy" }).catch(function () {}); } catch (e) {} return; }
    call = {
      id: callId, role: "callee", type: d.type === "video" ? "video" : "audio",
      pc: null, stream: null, remoteOffer: null, connectedAt: 0, timer: 0, ringTimer: 0, unsub: null
    };
    showUI("incoming", { name: d.fromName || "مستخدم", photo: d.fromPhoto || "", type: call.type });
    setState(call.type === "video" ? "مكالمة فيديو واردة" : "مكالمة صوتية واردة");
    /* نعلّم إن الجهاز شاف الرنين */
    try { ringBoxDoc(callId, uid()).update({ seen: true }).catch(function () {}); } catch (e) {}
    callDoc(callId).get().then(function (snap) {
      if (!snap.exists || !call || call.id !== callId) return;
      var x = snap.data() || {};
      call.remoteOffer = x.offer || null;
      subscribe();
    }).catch(function () {});
    startRingTimer(RING_MS, "مكالمة فايتة");
    try { ringtone(); } catch (e) {}
  }

  function ringtone() {
    /* رنة قصيرة متكررة من غير أي ملف صوتي */
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      var ctx = new C();
      var t = 0;
      var beep = function () {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 660; o.type = "sine";
        g.gain.value = 0.0001;
        o.connect(g); g.connect(ctx.destination);
        var at = ctx.currentTime + t;
        g.gain.exponentialRampToValueAtTime(0.08, at + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
        o.start(at); o.stop(at + 0.5);
      };
      beep();
      var n = 0;
      var iv = setInterval(function () {
        if (!call || call.role !== "callee") { clearInterval(iv); try { ctx.close(); } catch (e) {} return; }
        if (n++ > 20) { clearInterval(iv); try { ctx.close(); } catch (e) {} return; }
        t = 0; beep();
      }, 1500);
    } catch (e) {}
  }

  /* ---------- أزرار المكالمة ---------- */
  function toggleMute() {
    if (!call || !call.stream) return;
    var on = true;
    call.stream.getAudioTracks().forEach(function (t) { t.enabled = !t.enabled; on = t.enabled; });
    if (ui) { ui.mute.innerHTML = on ? ICON_MIC : ICON_MIC_OFF; ui.mute.classList.toggle("off", !on); }
  }
  function toggleCam() {
    if (!call || !call.stream) return;
    var on = true;
    call.stream.getVideoTracks().forEach(function (t) { t.enabled = !t.enabled; on = t.enabled; });
    if (ui) { ui.cam.innerHTML = on ? ICON_CAM : ICON_CAM_OFF; ui.cam.classList.toggle("off", !on); }
  }
  function flipCam() {
    if (!call || call.type !== "video" || !call.stream) return;
    var cur = call.stream.getVideoTracks()[0];
    if (!cur) return;
    var facing = (cur.getSettings && cur.getSettings().facingMode) === "environment" ? "user" : "environment";
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false }).then(function (st) {
      var nt = st.getVideoTracks()[0];
      if (!nt || !call || !call.pc) return;
      var sender = call.pc.getSenders().filter(function (s) { return s.track && s.track.kind === "video"; })[0];
      if (sender) sender.replaceTrack(nt);
      call.stream.getVideoTracks().forEach(function (t) { t.stop(); call.stream.removeTrack(t); });
      call.stream.addTrack(nt);
      if (ui) { ui.local.srcObject = call.stream; ui.local.play().catch(function () {}); }
    }).catch(function () { toast("تعذر تبديل الكاميرا على الجهاز ده"); });
  }

  function hangup(reason) {
    var c = call;
    if (!c) { cleanup(); return; }
    var id = c.id;
    var role = c.role;
    cleanup();
    try {
      if (id) {
        var patch = { state: reason || "ended", ts: nowMs() };
        callDoc(id).update(patch).catch(function () {});
        if (role === "caller") {
          try { ringBoxDoc(id, (A() && A().peer && A().peer.uid) || "").delete().catch(function () {}); } catch (e) {}
        } else {
          try { ringBoxDoc(id, uid()).delete().catch(function () {}); } catch (e) {}
        }
        setTimeout(function () { callDoc(id).delete().catch(function () {}); }, 4000);
      }
    } catch (e) {}
  }

  /* ---------- الإقلاع ---------- */
  function buildButtons() {
    var host = document.querySelector(".header-actions");
    if (!host || host.dataset.cccalls) return !!host;
    host.dataset.cccalls = "1";
    var a = document.createElement("button");
    a.type = "button"; a.className = "icon-btn cc-call-btn"; a.id = "ccCallAudio";
    a.title = "مكالمة صوتية"; a.setAttribute("aria-label", "مكالمة صوتية");
    a.innerHTML = ICON_PHONE;
    var v = document.createElement("button");
    v.type = "button"; v.className = "icon-btn cc-call-btn"; v.id = "ccCallVideo";
    v.title = "مكالمة فيديو"; v.setAttribute("aria-label", "مكالمة فيديو");
    v.innerHTML = ICON_VIDEO;
    host.appendChild(a); host.appendChild(v);
    a.addEventListener("click", function () { startCall("audio"); });
    v.addEventListener("click", function () { startCall("video"); });
    return true;
  }

  function boot() {
    var tries = 0;
    (function wait() {
      if (buildButtons()) {
        var t = 0;
        (function authWait() {
          if (uid()) { watchRing(); return; }
          if (t++ < 200) setTimeout(authWait, 300);
        })();
        return;
      }
      if (tries++ < 40) setTimeout(wait, 150);
    })();
  }

  window.CCCalls = {
    start: startCall,
    hangup: hangup,
    getIce: getIce,
    _state: function () { return call ? { id: call.id, role: call.role, type: call.type, connected: !!call.connectedAt } : null; }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
