/* drive84.js — run in the page (execute-js --background) on the t84 test page.
 * Walks the room the way a reader does: scroll to the top until nothing new comes.
 * Asserts, from the DOM the app built: count, uniqueness, order, and that the
 * oldest message in the database is on screen. Prints the app's own cursor calls.
 */
(async function () {
  const b = document.getElementById("msgs");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const rows = () => {
    const out = [];
    const nodes = b.querySelectorAll("[data-message-id]");
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const m = el._ccMsg || {};
      out.push({ id: el.getAttribute("data-message-id"), time: m.time, text: String(m.text || "").slice(0, 20) });
    }
    return out;
  };

  const log = [];
  const snap = (tag) => {
    const r = rows();
    const uniq = new Set(r.map((x) => x.id)).size;
    log.push({ tag: tag, n: r.length, uniq: uniq, top: Math.round(b.scrollTop), h: b.scrollHeight, pages: window.__pages || 0 });
    return r;
  };

  snap("start");
  let last = -1;
  for (let i = 0; i < 12; i++) {
    b.scrollTop = 0;
    b.dispatchEvent(new Event("scroll"));
    await sleep(1600);
    const r = snap("up" + (i + 1));
    if (r.length === last) break;
    last = r.length;
  }

  const final = rows();
  const ids = final.map((x) => x.id);
  const uniq = new Set(ids).size;

  // order check: every message's time must be >= the previous one
  let inversions = 0;
  for (let i = 1; i < final.length; i++) {
    const a = Number(final[i - 1].time), c = Number(final[i].time);
    if (Number.isFinite(a) && Number.isFinite(c) && c < a) inversions++;
  }

  // ground truth from the database, using the same ordering the app uses
  const db = firebase.database();
  const all = await db.ref("chat").orderByChild("time").once("value");
  let total = 0, minTime = Infinity, minKey = null, noTime = 0;
  const times = {};
  all.forEach((c) => {
    const v = c.val() || {};
    total++;
    if (typeof v.time !== "number") { noTime++; return; }
    if (v.time < minTime) { minTime = v.time; minKey = c.key; }
    times[v.time] = (times[v.time] || 0) + 1;
  });
  const dupTimes = Object.keys(times).filter((k) => times[k] > 1).map((k) => [Number(k), times[k]]);

  return JSON.stringify({
    log: log,
    dom: { n: final.length, uniq: uniq, inversions: inversions },
    db: { total: total, noTime: noTime, minTime: minTime, minKey: minKey, dupTimeValues: dupTimes.slice(0, 5), dupCount: dupTimes.length },
    reachedOldest: ids.indexOf(minKey) >= 0,
    probe: window.__probe
  });
})();
