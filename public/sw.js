const CACHE = "mayi-v101";
// Filled in by the build with the app's own code: without it the page opens blank offline.
const CODE = [];
// Filled in by the build: every award and button picture, so none is missing offline.
const ICONS = [];
const MUST = ["./", "./index.html", ...CODE];
// Everything else the app looks right with. One of these failing never stops a version from installing.
const NICE = [
  "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", ...ICONS,
  "./art/logo-wordmark-v2.webp",
  "./art/suit-tile.webp",
  "./art/card-back.webp",
  "./art/card-back-hi.webp",
  "./art/crown.webp",
  "./art/suits/heart.webp",
  "./art/suits/diamond.webp",
  "./art/suits/spade.webp",
  "./art/suits/club.webp",
  "./art/avatars/heart-k.webp",
  "./art/avatars/heart-q.webp",
  "./art/avatars/heart-j.webp",
  "./art/avatars/diamond-k.webp",
  "./art/avatars/diamond-q.webp",
  "./art/avatars/diamond-j.webp",
  "./art/avatars/spade-k.webp",
  "./art/avatars/spade-q.webp",
  "./art/avatars/spade-j.webp",
  "./art/avatars/club-k.webp",
  "./art/avatars/club-q.webp",
  "./art/avatars/club-j.webp",
  "./art/avatars/joker.webp",
  "./art/logo-emblem.webp",
  "./art/crest-both.webp",
  "./art/crest-rummy.webp",
  "./art/courts/sm/joker.webp",
  "./art/courts/sm/heart-k.webp",
  "./art/courts/sm/heart-q.webp",
  "./art/courts/sm/heart-j.webp",
  "./art/courts/sm/diamond-k.webp",
  "./art/courts/sm/diamond-q.webp",
  "./art/courts/sm/diamond-j.webp",
  "./art/courts/sm/spade-k.webp",
  "./art/courts/sm/spade-q.webp",
  "./art/courts/sm/spade-j.webp",
  "./art/courts/sm/club-k.webp",
  "./art/courts/sm/club-q.webp",
  "./art/courts/sm/club-j.webp",
];

// A version only takes over once its page and code are saved, so the old one keeps working offline until then.
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(MUST.map(u => new Request(u, { cache: "reload" })))
      .then(() => Promise.all(NICE.map(async u => { const had = await caches.match(u); return (had ? c.put(u, had) : c.add(u)).catch(() => {}); })))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    // Pictures and fonts seen before come along, so an update never loses them.
    caches.keys().then(async keys => {
      const cur = await caches.open(CACHE);
      for (const k of keys.filter(x => x.startsWith("mayi-") && x !== CACHE)) {
        const old = await caches.open(k);
        for (const q of await old.keys()) if (/\/art\/|fonts\.g/.test(q.url) && !(await cur.match(q))) { const r = await old.match(q); if (r) await cur.put(q, r).catch(() => {}); }
        await caches.delete(k);
      }
    })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const isSame = url.origin === self.location.origin;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!isSame && !isFont) return;
  // The version file always goes to the network, so the app can tell when a newer version is live.
  if (isSame && url.pathname.endsWith("/version.json")) return;
  // The app page itself: network first, so a reload gets the newest version; the saved copy when offline.
  // On a weak signal it waits four seconds for the network, then opens the saved copy.
  if (e.request.mode === "navigate" || (isSame && /\/(index\.html)?$/.test(url.pathname))) {
    // The saved page is never replaced here: it was stored together with the code it needs, and they stay a pair.
    const saved = () => caches.open(CACHE).then(c => c.match("./index.html"));
    const net = fetch(e.request);
    e.respondWith(Promise.race([net, new Promise(r => setTimeout(r, 4000))])
      .then(res => res || saved().then(m => m || net)).catch(() => saved().then(m => m || Response.error())));
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      const fresh = fetch(e.request).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
