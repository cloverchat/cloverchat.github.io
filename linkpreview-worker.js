/**
 * CloverChat link-preview metadata endpoint.
 * GET /preview?url=<encoded http(s) url>
 * Returns plain-text JSON: {ok,url,finalUrl,host,site,title,description,image,icon}
 * Nothing here is HTML; the client renders every field with textContent.
 */

const ALLOWED_ORIGINS = [
  "https://cloverchat.github.io",
  "https://www.cloverchat.github.io",
];
const MAX_BYTES = 600 * 1024;
const TIMEOUT_MS = 7000;
const MAX_REDIRECTS = 3;
const TTL_OK = 6 * 60 * 60;
const TTL_FAIL = 30 * 60;
const UA = "Mozilla/5.0 (compatible; CloverChatLinkPreview/1.0; +https://cloverchat.github.io/)";

const LIMITS = { title: 220, description: 400, site: 80, image: 900, icon: 900, url: 2000 };

/* ---------- URL safety (SSRF) ---------- */

function ipv4Parts(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const p = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (p.some((n) => n > 255)) return null;
  return p;
}

function isPrivateV4(p) {
  const [a, b, c] = p;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export function hostIsBlocked(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host.startsWith("[") || host.includes(":")) return true; // no IPv6 literals
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (/\.(local|internal|intranet|lan|home|corp|localdomain|metadata)$/.test(host)) return true;
  if (host === "metadata.google.internal") return true;
  if (/^0x[0-9a-f]+$/.test(host) || /^\d+$/.test(host)) return true; // hex / decimal ip forms
  if (host.indexOf(".") === -1) return true; // single-label hostnames
  // any embedded dotted-quad (direct IP, or a wildcard-DNS host like 127.0.0.1.nip.io)
  const quads = host.match(/\d{1,3}(?:\.\d{1,3}){3}/g) || [];
  for (const q of quads) {
    const p = ipv4Parts(q);
    if (p && isPrivateV4(p)) return true;
  }
  const direct = ipv4Parts(host);
  if (direct && isPrivateV4(direct)) return true;
  return false;
}

export function parseTarget(raw) {
  if (typeof raw !== "string" || !raw.trim()) return { error: "missing url" };
  const value = raw.trim();
  if (value.length > LIMITS.url) return { error: "url too long" };
  let u;
  try {
    u = new URL(value);
  } catch (e) {
    return { error: "invalid url" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { error: "unsupported protocol" };
  if (u.username || u.password) return { error: "credentials in url" };
  if (u.port && u.port !== "80" && u.port !== "443") return { error: "unsupported port" };
  if (hostIsBlocked(u.hostname)) return { error: "blocked host" };
  u.hash = "";
  return { url: u };
}

/* ---------- HTML metadata ---------- */

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#34": '"' };

function decodeEntities(s) {
  return String(s || "").replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, e) => {
    const key = e.toLowerCase();
    if (ENTITIES[key] != null) return ENTITIES[key];
    if (key[0] === "#") {
      const code = key[1] === "x" ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code < 0x110000) {
        try {
          return String.fromCodePoint(code);
        } catch (err) {
          return " ";
        }
      }
    }
    return m;
  });
}

function clean(s, max) {
  let v = decodeEntities(s)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (max && v.length > max) v = v.slice(0, max - 1).trimEnd() + "…";
  return v;
}

function attrs(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(tag))) {
    out[m[1].toLowerCase()] = m[3] != null ? m[3] : m[4] != null ? m[4] : m[5] != null ? m[5] : "";
  }
  return out;
}

function absolute(candidate, base) {
  if (!candidate) return "";
  try {
    const u = new URL(decodeEntities(candidate).trim(), base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    u.hash = "";
    return u.href;
  } catch (e) {
    return "";
  }
}

export function parseMeta(html, baseUrl) {
  const head = String(html || "").slice(0, 400 * 1024);
  const meta = {};
  const links = [];
  let m;
  const metaRe = /<meta\s+[^>]*>/gi;
  while ((m = metaRe.exec(head))) {
    const a = attrs(m[0]);
    const key = (a.property || a.name || a.itemprop || "").toLowerCase().trim();
    if (!key || a.content == null) continue;
    if (!(key in meta)) meta[key] = a.content;
  }
  const linkRe = /<link\s+[^>]*>/gi;
  while ((m = linkRe.exec(head))) links.push(attrs(m[0]));

  const pick = (...keys) => {
    for (const k of keys) {
      const v = meta[k];
      if (v && String(v).trim()) return v;
    }
    return "";
  };

  let title = pick("og:title", "twitter:title", "application-name", "title");
  if (!title) {
    const t = /<title[^>]*>([\s\S]{0,400}?)<\/title>/i.exec(head);
    if (t) title = t[1];
  }
  let description = pick("og:description", "twitter:description", "description");
  let site = pick("og:site_name", "application-name", "twitter:site");
  const image = pick("og:image:secure_url", "og:image:url", "og:image", "twitter:image", "twitter:image:src", "image");
  let icon = "";
  for (const l of links) {
    const rel = String(l.rel || "").toLowerCase();
    if (!icon && (rel === "icon" || rel === "shortcut icon" || rel === "apple-touch-icon" || rel === "apple-touch-icon-precomposed" || rel === "mask-icon")) {
      icon = l.href || "";
    }
  }

  let host = "";
  try {
    host = new URL(baseUrl).hostname.replace(/^www\./, "");
  } catch (e) {
    host = "";
  }
  return {
    title: clean(title, LIMITS.title),
    description: clean(description, LIMITS.description),
    site: clean(site, LIMITS.site) || host,
    image: absolute(image, baseUrl).slice(0, LIMITS.image),
    icon: absolute(icon, baseUrl).slice(0, LIMITS.icon),
    host,
  };
}

function charsetOf(contentType) {
  const m = /charset\s*=\s*"?([-\w:.]+)/i.exec(contentType || "");
  return m ? m[1].toLowerCase() : "utf-8";
}

function decodeBody(bytes, contentType) {
  const label = charsetOf(contentType);
  try {
    return new TextDecoder(label, { fatal: false }).decode(bytes);
  } catch (e) {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }
}

async function readCapped(res, max) {
  if (!res.body || !res.body.getReader) {
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf).slice(0, max);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  try {
    await reader.cancel();
  } catch (e) {}
  const out = new Uint8Array(Math.min(total, max));
  let off = 0;
  for (const c of chunks) {
    if (off >= out.length) break;
    const take = Math.min(c.length, out.length - off);
    out.set(c.subarray(0, take), off);
    off += take;
  }
  return out;
}

async function fetchFollowing(startUrl, signal) {
  let current = startUrl.href;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const target = parseTarget(current);
    if (target.error) throw new Error("blocked redirect: " + target.error);
    const res = await fetch(target.url.href, {
      method: "GET",
      redirect: "manual",
      signal,
      headers: {
        "user-agent": UA,
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "accept-language": "en,ar;q=0.8",
      },
      cf: { cacheTtl: 0 },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return { res, finalUrl: target.url.href };
      const next = new URL(loc, target.url.href);
      if (next.protocol !== "http:" && next.protocol !== "https:") throw new Error("blocked redirect protocol");
      if (hostIsBlocked(next.hostname)) throw new Error("blocked redirect host");
      current = next.href;
      continue;
    }
    return { res, finalUrl: target.url.href };
  }
  throw new Error("too many redirects");
}

async function buildPreview(rawUrl) {
  const target = parseTarget(rawUrl);
  if (target.error) return { status: 400, body: { ok: false, error: target.error, url: String(rawUrl || "").slice(0, LIMITS.url) } };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const { res, finalUrl } = await fetchFollowing(target.url, controller.signal);
    const type = res.headers.get("content-type") || "";
    const base = { ok: true, url: target.url.href.slice(0, LIMITS.url), finalUrl: String(finalUrl).slice(0, LIMITS.url) };
    if (!res.ok) {
      return { status: 200, ttl: TTL_FAIL, body: Object.assign(base, { site: new URL(finalUrl).hostname.replace(/^www\./, ""), title: "", description: "", image: "", icon: "", status: res.status }) };
    }
    const isHtml = /text\/html|application\/xhtml\+xml|text\/plain/i.test(type) || !type;
    if (!isHtml) {
      return { status: 200, ttl: TTL_FAIL, body: Object.assign(base, { site: new URL(finalUrl).hostname.replace(/^www\./, ""), title: "", description: "", image: "", icon: "", kind: "binary" }) };
    }
    const bytes = await readCapped(res, MAX_BYTES);
    const html = decodeBody(bytes, type);
    const meta = parseMeta(html, finalUrl);
    return { status: 200, ttl: TTL_OK, body: Object.assign(base, meta, { status: res.status }) };
  } catch (err) {
    const msg = err && err.name === "AbortError" ? "timeout" : String((err && err.message) || "fetch failed").slice(0, 120);
    return { status: 200, ttl: TTL_FAIL, body: { ok: false, error: msg, url: String(rawUrl || "").slice(0, LIMITS.url), site: "", title: "", description: "", image: "", icon: "" } };
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- response helpers ---------- */

function corsHeaders(origin) {
  const h = { vary: "origin" };
  if (origin && ALLOWED_ORIGINS.indexOf(origin) >= 0) {
    h["access-control-allow-origin"] = origin;
    h["access-control-allow-methods"] = "GET,OPTIONS";
    h["access-control-allow-headers"] = "Content-Type";
    h["access-control-max-age"] = "86400";
  }
  return h;
}

function json(body, status, origin, extra) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign(
      {
        "content-type": "application/json; charset=utf-8",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'",
        "cache-control": "public, max-age=600",
      },
      corsHeaders(origin),
      extra || {}
    ),
  });
}

/* ---------- cache ---------- */

function cacheKey(rawUrl) {
  return "https://cloverchat-lp.internal/v1/preview?u=" + encodeURIComponent(rawUrl);
}

async function cacheGet(rawUrl) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    const hit = await caches.default.match(cacheKey(rawUrl));
    if (!hit) return null;
    return await hit.json();
  } catch (e) {
    return null;
  }
}

function cachePut(rawUrl, body, ttl) {
  try {
    if (typeof caches === "undefined" || !caches.default) return;
    const res = new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=" + ttl },
    });
    return caches.default.put(cacheKey(rawUrl), res);
  } catch (e) {
    return null;
  }
}

/* ---------- rate limit (best effort, per isolate) ---------- */

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const limit = 90;
  const rec = hits.get(ip);
  if (!rec || now - rec.start > windowMs) {
    hits.set(ip, { start: now, count: 1 });
    if (hits.size > 5000) hits.clear();
    return false;
  }
  rec.count++;
  return rec.count > limit;
}

/* ---------- handler ---------- */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ ok: false, error: "method not allowed" }, 405, origin);
    }
    if (url.pathname !== "/" && url.pathname !== "/preview") {
      return json({ ok: false, error: "not found" }, 404, origin);
    }

    const raw = (url.searchParams.get("url") || "").trim();
    if (!raw) return json({ ok: false, error: "missing url" }, 400, origin);

    const cached = await cacheGet(raw);
    if (cached) {
      return json(cached, 200, origin, { "cache-control": "public, max-age=600", "x-lp-cache": "hit" });
    }

    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    if (rateLimited(ip)) {
      return json({ ok: false, error: "rate limited" }, 429, origin, { "cache-control": "no-store" });
    }

    const result = await buildPreview(raw);
    if (result.status === 200 && result.ttl) {
      const put = cachePut(raw, result.body, result.ttl);
      if (put && ctx && ctx.waitUntil) ctx.waitUntil(put);
    }
    return json(result.body, result.status, origin, { "cache-control": "public, max-age=600" });
  },
};
