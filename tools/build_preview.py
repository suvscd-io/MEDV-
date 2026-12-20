"""Builds the copy of the app published as the private claude.ai preview.

The preview page may load scripts only from a few public CDNs and serves only text and media files, so this copy:
- loads MapLibre GL JS, the Arabic text plugin and the QR code maker from cdn.jsdelivr.net (same versions as vendor/),
- ships the map tiles (.bin) and map letters (.pbf) as base64 inside .json files,
- leaves out the service worker, the install manifest, install screenshots, tools and vendor/.
The real app (GitHub Pages) uses the app folder as it is.

Usage: python3 tools/build_preview.py OUT_DIR [--install-link]
  --install-link  keep the "scan to install" QR on the desktop panel (only once GitHub Pages is live)"""
import base64, json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1]); KEEP_LINK = '--install-link' in sys.argv
ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/'
RTL = 'https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js'
QR = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'
SKIP_DIRS = {'tools', 'screens', 'vendor', '.git', '.github', 'node_modules', 'test-shots'}
SKIP_FILES = {'sw.js', 'README.md', 'CLAUDE.md', 'manifest.webmanifest', '.nojekyll', '.gitignore'}

def swap(path, pairs):
    p = os.path.join(OUT, path); s = open(p, encoding='utf-8').read()
    for old, new in pairs:
        if old not in s: sys.exit(f'{path}: cannot find {old[:60]!r}')
        s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)

if os.path.exists(OUT): shutil.rmtree(OUT)
n = 0
for d, dirs, names in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS and not x.startswith('.'))
    for name in sorted(names):
        if name in SKIP_FILES or name.startswith('.'): continue
        src = os.path.join(d, name); rel = os.path.relpath(src, ROOT)
        dst = os.path.join(OUT, rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        if name.endswith(('.bin', '.pbf')):
            dst = os.path.splitext(dst)[0] + '.json'
            json.dump({'b64': base64.b64encode(open(src, 'rb').read()).decode('ascii')}, open(dst, 'w'))
        else:
            shutil.copyfile(src, dst)
        n += 1

swap('index.html', [
    ('<link rel="manifest" href="manifest.webmanifest">\n', ''),
    ('<link rel="stylesheet" href="vendor/maplibre-gl.css">', f'<link rel="stylesheet" href="{ML}maplibre-gl.css">'),
    ('<script src="vendor/maplibre-gl.js" async onload="window.__mlReady && window.__mlReady()"></script>',
     f'<script src="{ML}maplibre-gl.js" async onload="window.__mlReady && window.__mlReady()"></script>\n<script src="{QR}" defer></script>'),
])
swap('js/map.js', [
    ("new URL('vendor/rtl-text.js', document.baseURI).href, cur.lang !== 'ar')", f"'{RTL}', cur.lang !== 'ar')"),
    ("new URL('vendor/rtl-text.js', document.baseURI).href, false)", f"'{RTL}', false)"),
    ('const BIN_AS_JSON = false;', 'const BIN_AS_JSON = true;'),
])
swap('js/screens.js', [("import qrcode from '../vendor/qrcode.js';", 'const qrcode = (n, e) => window.qrcode(n, e); // loaded from the CDN in the preview')])
if not KEEP_LINK:
    swap('js/app.js', [("const INSTALL_URL = 'https://suvscd-io.github.io/MEDV-/';", "const INSTALL_URL = ''; // preview: no install QR until GitHub Pages is live")])
for d, _, names in os.walk(OUT):
    for name in names:
        if name.endswith(('.js', '.html', '.css')) and 'vendor/' in open(os.path.join(d, name), encoding='utf-8').read():
            sys.exit(f'{name} still points to vendor/')
print(n, 'files written to', OUT)
