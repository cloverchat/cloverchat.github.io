/* probe84.js — instrument the app's OWN paging path without changing the app.
 *
 * Load it on a test page BEFORE index.js:
 *   <script defer src="https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js"></script>
 *   <script defer src="./probe84.js"></script>          <-- this file
 *   <script defer src="./index.js?v=..."></script>
 *
 * Deferred scripts run in document order, so this patches the SDK before the app
 * builds any query. Everything it records lands on window.__probe.
 *
 * Patches are on Query.prototype, because orderByChild()/limitToLast() return
 * Query objects (Reference extends Query, so both are covered), and on
 * Query.prototype.once, because endAt() is followed by limitToLast() and the
 * object the app calls once() on is a third Query, not the one endAt returned.
 */
(function () {
  window.__probe = {
    firstChildAdded: null,
    childAdded: [],
    endAtCalls: [],
    onceCalls: [],
    errors: []
  };

  function install() {
    var F = window.firebase;
    if (!F || !F.database || !F.database.Query) { setTimeout(install, 20); return; }
    var Q = F.database.Query.prototype;

    var origOn = Q.on;
    Q.on = function (eventType, cb, cancel) {
      var self = this;
      if (eventType === "child_added" && typeof cb === "function") {
        var wrapped = function (snap) {
          try {
            var v = snap.val() || {};
            if (!window.__probe.firstChildAdded) {
              window.__probe.firstChildAdded = {
                key: snap.key,
                hasTime: Object.prototype.hasOwnProperty.call(v, "time"),
                timeType: typeof v.time,
                time: v.time === undefined ? "MISSING" : v.time,
                fields: Object.keys(v).slice(0, 10),
                text: String(v.text || "").slice(0, 30)
              };
            }
            if (window.__probe.childAdded.length < 80) {
              window.__probe.childAdded.push([snap.key, typeof v.time, v.time === undefined ? "MISSING" : v.time]);
            }
          } catch (e) { window.__probe.errors.push("child_added " + String(e)); }
          return cb.apply(this, arguments);
        };
        return origOn.call(this, eventType, wrapped, cancel);
      }
      return origOn.apply(this, arguments);
    };

    var origEndAt = Q.endAt;
    Q.endAt = function (value, key) {
      var rec = { value: value, valueType: typeof value, key: key === undefined ? "NONE" : key, rows: null };
      window.__probe.endAtCalls.push(rec);
      window.__probe.__lastEndAt = rec;
      return origEndAt.apply(this, arguments);
    };

    var origOnce = Q.once;
    Q.once = function (eventType) {
      var p = origOnce.apply(this, arguments);
      var rec = { eventType: eventType, rows: null };
      window.__probe.onceCalls.push(rec);
      p.then(function (snap) {
        var n = 0, first = null, last = null;
        snap.forEach(function (c) {
          n++;
          var v = c.val() || {};
          if (!first) first = [c.key, typeof v.time, v.time];
          last = [c.key, typeof v.time, v.time];
        });
        rec.rows = n; rec.first = first; rec.last = last;
        var owner = window.__probe.__lastEndAt;
        if (owner && owner.rows === null) { owner.rows = n; owner.first = first; owner.last = last; }
      }).catch(function (e) {
        rec.error = String((e && (e.code || e.message)) || e);
        window.__probe.errors.push("once " + rec.error);
      });
      return p;
    };
  }
  install();
})();
