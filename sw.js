// MEDV offline files. Written by tools/build_sw.py from the app folder: do not edit by hand.
const V = "medv-60cc2717f0";
const FILES = ['./', "index.html", "css/app.css", "css/fonts.css", "fonts/readexpro-arabic.woff2", "fonts/readexpro-latin-ext.woff2", "fonts/readexpro-latin.woff2", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/sc-map.png", "icons/sc-orders.png", "img/products/aloe-s.webp", "img/products/aloe.webp", "img/products/gel-s.webp", "img/products/gel.webp", "img/products/multi-s.webp", "img/products/multi.webp", "img/products/para-s.webp", "img/products/para.webp", "img/products/plaster-s.webp", "img/products/plaster.webp", "img/products/sun-s.webp", "img/products/sun.webp", "img/products/thermo-s.webp", "img/products/thermo.webp", "img/products/vitc-s.webp", "img/products/vitc.webp", "js/app.js", "js/i18n.js", "js/kit.js", "js/map.js", "js/mapdata.js", "js/photos.js", "js/screens.js", "manifest.webmanifest"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('medv-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Pages: network first, so a new version shows at once; offline, the saved app opens.
// Files: saved copy first for speed, refreshed in the background.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(V).then(c => c.put('./', copy))); }
      return res;
    }).catch(async () => (await caches.match('./')) || (await caches.match('index.html')) || Response.error()));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const net = fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(V).then(c => c.put(r, copy))); }
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
