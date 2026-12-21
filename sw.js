// MEDV offline files. Written by tools/build_sw.py from the app folder: do not edit by hand.
const V = "medv-6eb0a2156f", MV = "medv-map-66bd3bdb6b";
const FILES = ['./', 'demo/', "index.html", "css/app.css", "css/fonts.css", "demo/index.html", "fonts/readexpro-arabic.woff2", "fonts/readexpro-latin-ext.woff2", "fonts/readexpro-latin.woff2", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/sc-doses.png", "icons/sc-map.png", "icons/sc-orders.png", "js/app.js", "js/codeview.js", "js/discover.js", "js/find.js", "js/health.js", "js/homereal.js", "js/i18n.js", "js/kit.js", "js/leaflets.js", "js/machines.js", "js/machpage.js", "js/map.js", "js/mapdata.js", "js/mapsketch.js", "js/mode.js", "js/packs.js", "js/profile.js", "js/screens.js", "js/sketch.js", "js/state.js", "js/text.js", "js/text6.js", "js/voice.js", "manifest.webmanifest", "map/glyphs/noto500/0-255.pbf", "map/glyphs/noto500/1536-1791.pbf", "map/glyphs/noto500/1792-2047.pbf", "map/glyphs/noto500/256-511.pbf", "map/glyphs/noto500/512-767.pbf", "map/glyphs/noto500/64256-64511.pbf", "map/glyphs/noto500/64512-64767.pbf", "map/glyphs/noto500/64768-65023.pbf", "map/glyphs/noto500/65024-65279.pbf", "map/glyphs/noto500/768-1023.pbf", "map/glyphs/noto500/8192-8447.pbf", "map/glyphs/rp400/0-255.pbf", "map/glyphs/rp400/256-511.pbf", "map/glyphs/rp400/512-767.pbf", "map/glyphs/rp400/768-1023.pbf", "map/glyphs/rp400/8192-8447.pbf", "map/glyphs/rp500/0-255.pbf", "map/glyphs/rp500/256-511.pbf", "map/glyphs/rp500/512-767.pbf", "map/glyphs/rp500/768-1023.pbf", "map/glyphs/rp500/8192-8447.pbf", "privacy.html", "vendor/LICENSES.txt", "vendor/maplibre-gl.css", "vendor/maplibre-gl.js", "vendor/qrcode.js", "vendor/rtl-text.js"];
const MAP = ["map/t/d10-490-410.bin", "map/t/d13-3921-3283.bin", "map/t/d13-3921-3284.bin", "map/t/d13-3922-3283.bin", "map/t/d13-3922-3284.bin", "map/t/index.json", "map/t/r.bin", "map/t/r9-245-205.bin", "map/w/index.json"];

const save = (name, list) => caches.open(name).then(c => Promise.all(list.map(f => c.match(f).then(hit => hit || c.add(new Request(f, { cache: 'reload' }))))));
self.addEventListener('install', e => {
  e.waitUntil(Promise.all([save(V, FILES), save(MV, MAP)]).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('medv-') && k !== V && k !== MV).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Pages: network first, so a new version shows at once; offline, the saved app opens.
// Files: saved copy first for speed, refreshed in the background.
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // Map files never change within one map version: saved copy first, else fetched once and saved
  if (/\/map\/[tw]\//.test(u.pathname)) {
    e.respondWith(caches.open(MV).then(c => c.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(c.put(r, copy)); }
      return res;
    }))));
    return;
  }
  if (r.mode === 'navigate') {
    // The real app and the demo are two pages: each is saved under its own address
    const isDemo = /\/demo\/(index\.html)?$/.test(u.pathname), page = isDemo ? 'demo/' : './';
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(V).then(c => c.put(page, copy))); }
      return res;
    }).catch(async () => (await caches.match(page)) || (await caches.match(isDemo ? 'demo/index.html' : 'index.html')) || Response.error()));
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
