/* CloverChat — WhatsApp-style visible link previews.
   Keeps the message text and the full URL visible; adds a metadata card below it.
   Metadata comes from the CloverChat link-preview endpoint (server side fetch, cached).
   This file never replaces existing message rendering: it only adds to it. */
(function () {
  "use strict";

  var ENDPOINT = "https://cloverchat-linkpreview.eldinalam91.workers.dev/preview";
  var CACHE_KEY = "cc_lp_v1";
  var CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  var NEG_TTL = 30 * 60 * 1000;
  var CACHE_MAX = 400;
  var MAX_CARDS = 3;

  var store = (function () {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) {
      return {};
    }
  })();

  function cacheSave() {
    try {
      var keys = Object.keys(store);
      if (keys.length > CACHE_MAX) {
        keys.sort(function (a, b) {
          return (store[a].t || 0) - (store[b].t || 0);
        });
        keys.slice(0, keys.length - CACHE_MAX).forEach(function (k) {
          delete store[k];
        });
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function normUrl(raw) {
    try {
      var u = new URL(String(raw), location.href);
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      u.hash = "";
      return u.href;
    } catch (e) {
      return "";
    }
  }

  function isUrlLike(text) {
    return /^https?:\/\/[^\s]+$/i.test(String(text || "").trim());
  }

  var inflight = {};

  function getMeta(url) {
    var key = normUrl(url);
    if (!key) return Promise.reject(new Error("bad url"));
    var hit = store[key];
    var age = hit ? Date.now() - (hit.t || 0) : Infinity;
    if (hit) {
      if (hit.d && age < CACHE_TTL) return Promise.resolve(hit.d);
      if (!hit.d && age < NEG_TTL) return Promise.reject(new Error("cached miss"));
    }
    if (inflight[key]) return inflight[key];
    var p = fetch(ENDPOINT + "?url=" + encodeURIComponent(key), {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    })
      .then(function (res) {
        if (!res.ok) throw new Error("http " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok) {
          var clean = {
            site: String(data.site || "").slice(0, 120),
            title: String(data.title || "").slice(0, 240),
            description: String(data.description || "").slice(0, 420),
            image: /^https?:\/\//i.test(String(data.image || "")) ? String(data.image).slice(0, 900) : "",
            icon: /^https?:\/\//i.test(String(data.icon || "")) ? String(data.icon).slice(0, 900) : "",
            host: String(data.host || "").slice(0, 120)
          };
          store[key] = { t: Date.now(), d: clean };
          cacheSave();
          delete inflight[key];
          return clean;
        }
        store[key] = { t: Date.now(), d: null };
        cacheSave();
        delete inflight[key];
        throw new Error("no metadata");
      });
    inflight[key] = p.catch(function (err) {
      delete inflight[key];
      throw err;
    });
    return inflight[key];
  }

  /* ---------- YouTube keeps its own thumbnail/title path ---------- */

  function ytId(u) {
    var host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtu.be") return (u.pathname.split("/")[1] || "").slice(0, 32);
    if (host !== "youtube.com" && host !== "youtube-nocookie.com") return "";
    var v = u.searchParams.get("v");
    if (v) return v.slice(0, 32);
    var m = /^\/(?:shorts|embed|live|v)\/([^/?#]+)/.exec(u.pathname);
    return m ? m[1].slice(0, 32) : "";
  }

  var ytMem = {};

  function ytMeta(url) {
    var key = normUrl(url);
    var u;
    try {
      u = new URL(key);
    } catch (e) {
      return Promise.reject(new Error("bad url"));
    }
    var id = ytId(u);
    if (!id) return Promise.reject(new Error("not youtube"));
    var thumb = "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/hqdefault.jpg";
    var cached = ytMem[id];
    if (cached) return Promise.resolve({ site: "youtube.com", title: cached.t || "", description: cached.a || "", image: thumb, icon: "", host: "youtube.com" });
    if (inflight["yt:" + id]) return inflight["yt:" + id];
    var p = fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(key), {
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (d) {
        var out = { site: "youtube.com", title: (d && d.title) || "", description: (d && d.author_name) || "", image: thumb, icon: "", host: "youtube.com" };
        if (d) ytMem[id] = { t: out.title, a: out.description };
        delete inflight["yt:" + id];
        return out;
      })
      .catch(function () {
        delete inflight["yt:" + id];
        return { site: "youtube.com", title: "", description: "", image: thumb, icon: "", host: "youtube.com" };
      });
    inflight["yt:" + id] = p;
    return p;
  }

  /* ---------- DOM ---------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function makeUrlAnchor(url) {
    var a = el("a", "lp-url", url);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = url;
    return a;
  }

  function buildCard(data, url) {
    var hasText = !!(data.title || data.description);
    var card = el("a", "lp-card" + (hasText ? "" : " lp-card-mini"));
    card.href = url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.dir = "rtl";
    card.title = url;

    if (data.image) {
      var media = el("span", "lp-media");
      var img = el("img", "lp-img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.onerror = function () {
        media.remove();
      };
      img.src = data.image;
      media.appendChild(img);
      card.appendChild(media);
    }

    var body = el("span", "lp-body");
    if (data.site || data.host) body.appendChild(el("span", "lp-site", data.site || data.host));
    if (data.title) body.appendChild(el("span", "lp-title", data.title));
    if (data.description) body.appendChild(el("span", "lp-desc", data.description));

    if (!hasText && data.icon) {
      var fav = el("img", "lp-fav");
      fav.alt = "";
      fav.loading = "lazy";
      fav.referrerPolicy = "no-referrer";
      fav.onerror = function () {
        fav.remove();
      };
      fav.src = data.icon;
      body.classList.add("lp-body-row");
      body.insertBefore(fav, body.firstChild);
    }
    card.appendChild(body);
    return card;
  }

  function insertPoint(box) {
    var kids = box.children;
    for (var i = kids.length - 1; i >= 0; i--) {
      var k = kids[i];
      if (k.classList && (k.classList.contains("msg-time") || k.classList.contains("reply-btn") || k.tagName === "I")) return k;
    }
    return null;
  }

  function placeCard(box, card) {
    var before = insertPoint(box);
    if (before) box.insertBefore(card, before);
    else box.appendChild(card);
  }

  function renderCard(box, url, givenSlot) {
    var slot = givenSlot || el("span", "lp-slot");
    if (!givenSlot) placeCard(box, slot);
    var getter;
    try {
      getter = ytId(new URL(url)) ? ytMeta(url) : getMeta(url);
    } catch (e) {
      slot.remove();
      return;
    }
    getter.then(
      function (data) {
        if (!slot.parentNode) return;
        if (!data || (!data.title && !data.description && !data.image && !data.site && !data.host)) {
          slot.remove();
          return;
        }
        var card = buildCard(data, url);
        slot.parentNode.replaceChild(card, slot);
      },
      function () {
        slot.remove();
      }
    );
  }

  function enhanceLine(line) {
    if (!line || line.dataset.lpDone) return;
    var box = line.querySelector(".m");
    if (!box) return;
    line.dataset.lpDone = "1";

    var urls = [];
    var seen = {};

    function push(u) {
      var k = normUrl(u);
      if (!k || seen[k]) return;
      seen[k] = 1;
      if (urls.length < MAX_CARDS) urls.push(k);
    }

    try {
      /* 1. URLs already visible as text in the message stay exactly where they
            are; just make sure they are marked and remembered. */
      var links = box.querySelectorAll('a[href^="http"]');
      for (var j = 0; j < links.length; j++) {
        var a = links[j];
        if (a.closest(".lp-card, .lp-card-mini, .wa-card, .wa-card-yt, .reply-quote")) continue;
        if (!isUrlLike(a.textContent)) continue;
        if (!a.classList.contains("lp-url")) a.classList.add("lp-url");
        push(a.getAttribute("href") || "");
      }

      /* 2. A message that is only a URL is rendered by the app as a card with the
            URL hidden. Put the readable, clickable URL back in its place, then
            build the real card below it. If the URL is already visible as text,
            the app's card is dropped so it is not shown twice. */
      var oldCards = box.querySelectorAll("a.wa-card, a.wa-card-yt");
      var slots = {};
      for (var i = 0; i < oldCards.length; i++) {
        var card = oldCards[i];
        var href = card.getAttribute("href") || "";
        var key = normUrl(href);
        if (key && !seen[key]) {
          /* card first, the readable URL under it */
          var slot = el("span", "lp-slot");
          if (card.parentNode) {
            card.parentNode.replaceChild(slot, card);
            slot.parentNode.insertBefore(makeUrlAnchor(href), slot.nextSibling);
          }
          slots[key] = slot;
        } else if (card.parentNode) {
          card.parentNode.removeChild(card);
        }
        push(href);
      }

      for (var n = 0; n < urls.length; n++) renderCard(box, urls[n], slots[urls[n]]);
    } catch (e) {
      try {
        console.warn("link preview skipped", e);
      } catch (e2) {}
    }
  }

  /* ---------- wiring ---------- */

  var io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries) {
            for (var i = 0; i < entries.length; i++) {
              if (entries[i].isIntersecting) {
                io.unobserve(entries[i].target);
                enhanceLine(entries[i].target);
              }
            }
          },
          { rootMargin: "500px 0px" }
        )
      : null;

  function watch(line) {
    if (!line || line.dataset.lpDone || line.dataset.lpWatched) return;
    line.dataset.lpWatched = "1";
    if (io) io.observe(line);
    else enhanceLine(line);
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.classList && root.classList.contains("message-line")) watch(root);
    var lines = root.querySelectorAll ? root.querySelectorAll(".message-line") : [];
    for (var i = 0; i < lines.length; i++) watch(lines[i]);
  }

  function start() {
    scan(document.body);
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) scan(added[j]);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.ccLinkPreview = { refresh: function () { scan(document.body); } };
})();
