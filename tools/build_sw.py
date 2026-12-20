"""Writes sw.js: the list of app files kept for offline use, and a version made from their contents.
Run from anywhere after any change to the app:  python3 tools/build_sw.py"""
import hashlib, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'tools', 'screens', '.git', '.github', 'node_modules', 'test-shots', 'docs', 'products'}
SKIP_FILES = {'sw.js', 'README.md', 'CLAUDE.md', '.nojekyll', 'CNAME', '.gitignore', 'package.json', 'package-lock.json'}
files, h = [], hashlib.sha256()
for d, dirs, names in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS and not x.startswith('.'))
    for n in sorted(names):
        if n in SKIP_FILES or n.startswith('.'): continue
        rel = os.path.relpath(os.path.join(d, n), ROOT).replace(os.sep, '/')
        files.append(rel)
        h.update(rel.encode()); h.update(open(os.path.join(d, n), 'rb').read())
files.sort(key=lambda f: (f != 'index.html', f))
V = 'medv-' + h.hexdigest()[:10]
js = """// MEDV offline files. Written by tools/build_sw.py from the app folder: do not edit by hand.
const V = %s;
const FILES = ['./', %s];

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
""" % (json.dumps(V), ', '.join(json.dumps(f) for f in files))
open(os.path.join(ROOT, 'sw.js'), 'w').write(js)
print(V, len(files), 'files')
