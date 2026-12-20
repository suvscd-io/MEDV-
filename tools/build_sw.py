"""Writes sw.js: the list of app files kept for offline use, and a version made from their contents.
Map files (map/t tiles, map/w walking network) go in their own cache: the region overview and the demo area
around the example position are saved at install; other places are saved the first time they are seen.
Run from anywhere after any change to the app:  python3 tools/build_sw.py"""
import hashlib, json, math, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'tools', 'screens', '.git', '.github', 'node_modules', 'test-shots', 'docs', 'products'}
SKIP_FILES = {'sw.js', 'README.md', 'CLAUDE.md', '.nojekyll', 'CNAME', '.gitignore', 'package.json', 'package-lock.json'}
# The demo area: map files within about 2 km of the example position (js/mapdata.js)
YOU = json.loads(re.search(r'"you":(\[[^\]]*\])', open(os.path.join(ROOT, 'js', 'mapdata.js')).read()).group(1))
def tile(z, lon, lat):
    n = 1 << z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
def near(z, dlon=0.024, dlat=0.02):
    (x0, y0), (x1, y1) = tile(z, YOU[0] - dlon, YOU[1] + dlat), tile(z, YOU[0] + dlon, YOU[1] - dlat)
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}
def map_pre(rel):
    """True for the map files saved at install"""
    m = re.match(r'map/(t|w)/(.+)\.(bin|json)$', rel)
    if not m: return True
    name = m.group(2)
    if name in ('index', 'r'): return True
    k = re.match(r'(r9|d10|d13)-(\d+)-(\d+)$', name)  # walking network files are saved when first used
    if not k: return False
    z = {'r9': 9, 'd10': 10, 'd13': 13}[k.group(1)]
    return (int(k.group(2)), int(k.group(3))) in near(z)
files, h, hm = [], hashlib.sha256(), hashlib.sha256()
mapfiles = []
for d, dirs, names in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS and not x.startswith('.'))
    for n in sorted(names):
        if n in SKIP_FILES or n.startswith('.'): continue
        rel = os.path.relpath(os.path.join(d, n), ROOT).replace(os.sep, '/')
        data = open(os.path.join(d, n), 'rb').read()
        if re.match(r'map/(t|w)/', rel):
            hm.update(rel.encode()); hm.update(data)
            if map_pre(rel): mapfiles.append(rel)
            continue
        files.append(rel)
        h.update(rel.encode()); h.update(data)
files.sort(key=lambda f: (f != 'index.html', f)); mapfiles.sort()
V = 'medv-' + h.hexdigest()[:10]
MV = 'medv-map-' + hm.hexdigest()[:10]
js = """// MEDV offline files. Written by tools/build_sw.py from the app folder: do not edit by hand.
const V = %s, MV = %s;
const FILES = ['./', %s];
const MAP = [%s];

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
  if (/\\/map\\/[tw]\\//.test(u.pathname)) {
    e.respondWith(caches.open(MV).then(c => c.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(c.put(r, copy)); }
      return res;
    }))));
    return;
  }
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
""" % (json.dumps(V), json.dumps(MV), ', '.join(json.dumps(f) for f in files), ', '.join(json.dumps(f) for f in mapfiles))
open(os.path.join(ROOT, 'sw.js'), 'w').write(js)
pre = sum(os.path.getsize(os.path.join(ROOT, f)) for f in files + mapfiles)
print(V, len(files), 'app files;', MV, len(mapfiles), 'map files saved at install;', pre // 1024, 'KB in all')
