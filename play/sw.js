// Hitch offline support (made by tools/build_site.py)
const CACHE = 'hitch-ceba1137e3';
const FILES = ["./", "assets/index-UG7QqS95.js", "assets/web-0fANZVhJ.js", "assets/web-BV73i6BL.js", "assets/web-CX9nOtEP.js", "assets/web-WkJt6XHZ.js", "fonts/Fredoka.ttf", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hitch-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  // (only the game's own files: the games list and other games' icons, elsewhere on the site, stay live)
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const page = req.mode === 'navigate' || req.destination === 'document';
  e.respondWith(page ? fresh(req) : saved(req));
});

// the page: the network first, always checked with the server so a new version shows up at once (giving up
// after 4s on a weak signal), then the saved copy
async function fresh(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(req, { cache: "no-cache" }), new Promise((_, no) => setTimeout(no, 4000))]);
    if (res.ok) cache.put('./', res.clone());
    return res;
  } catch (err) {
    return (await cache.match('./')) || (await cache.match('index.html')) || Response.error();
  }
}

// everything else: the saved copy, or fetch it (and keep it)
async function saved(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}
