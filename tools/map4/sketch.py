# MEDV map v4, step 4: a light street sketch for the fallback map (shown when the phone cannot draw the 3D map).
# Reads the packed tiles in map/t (zoom 14; works with the v4 and v5 packs), keeps the streets, parks and sea around the walking routes,
# simplifies them and writes js/mapsketch.js (SVG paths in metres around the "you are here" point).
# No extra Python packages: the vector tile format (protobuf) is read by hand below.
# Usage: python3 tools/map4/sketch.py            (from the repository root, after the tiles and js/mapdata.js exist)
import gzip, json, math, os, re, struct

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
Z = 14
MD = json.loads(re.search(r'export const MAPD = (.*);\s*$', open(os.path.join(ROOT, 'js/mapdata.js'), encoding='utf-8').read(), re.S).group(1))
YOU = MD['you']
# area kept: every walking route, plus a margin
xs = [YOU[0]] + [c[0] for p in MD['places'].values() if 'route' in p for c in p['route']]  # the example places with a stored route (a to e)
ys = [YOU[1]] + [c[1] for p in MD['places'].values() if 'route' in p for c in p['route']]
M = 0.006
BB = (min(xs) - M * 1.2, min(ys) - M, max(xs) + M * 1.2, max(ys) + M)

# local metres: x east, y south (SVG direction), origin at "you are here"
KX = 111320 * math.cos(math.radians(YOU[1])); KY = 110540
def loc(lon, lat): return ((lon - YOU[0]) * KX, (YOU[1] - lat) * KY)

# ---------- protobuf / vector tile reading ----------
def varint(b, i):
    r = s = 0
    while True:
        c = b[i]; i += 1; r |= (c & 0x7F) << s; s += 7
        if c < 0x80: return r, i
def fields(b):
    i = 0
    while i < len(b):
        k, i = varint(b, i); f, w = k >> 3, k & 7
        if w == 0: v, i = varint(b, i)
        elif w == 2: n, i = varint(b, i); v = b[i:i + n]; i += n
        elif w == 1: v = b[i:i + 8]; i += 8
        elif w == 5: v = b[i:i + 4]; i += 4
        else: raise ValueError('wire type %d' % w)
        yield f, w, v
def packed(b):
    out, i = [], 0
    while i < len(b): v, i = varint(b, i); out.append(v)
    return out
def value(b):
    for f, w, v in fields(b):
        if f == 1: return v.decode('utf-8')
        if f == 2: return struct.unpack('<f', v)[0]
        if f == 3: return struct.unpack('<d', v)[0]
        if f in (4, 5): return v
        if f == 6: return (v >> 1) ^ -(v & 1)
        if f == 7: return bool(v)
def layers(tile):
    for f, w, v in fields(tile):
        if f != 3: continue
        name, feats, keys, vals, ext = '', [], [], [], 4096
        for g, _, u in fields(v):
            if g == 1: name = u.decode()
            elif g == 2: feats.append(u)
            elif g == 3: keys.append(u.decode())
            elif g == 4: vals.append(value(u))
            elif g == 5: ext = u
        yield name, feats, keys, vals, ext
def feature(b, keys, vals):
    tags, typ, geom = {}, 0, []
    for f, w, v in fields(b):
        if f == 2: t = packed(v); tags = {keys[t[i]]: vals[t[i + 1]] for i in range(0, len(t), 2)}
        elif f == 3: typ = v
        elif f == 4: geom = packed(v)
    return tags, typ, geom
def rings(geom):
    out, cur, x, y, i = [], None, 0, 0, 0
    while i < len(geom):
        cmd, n = geom[i] & 7, geom[i] >> 3; i += 1
        if cmd == 7:
            if cur: cur.append(cur[0])
            continue
        for _ in range(n):
            dx, dy = geom[i], geom[i + 1]; i += 2
            x += (dx >> 1) ^ -(dx & 1); y += (dy >> 1) ^ -(dy & 1)
            if cmd == 1: cur = [(x, y)]; out.append(cur)
            else: cur.append((x, y))
    return out

# ---------- geometry helpers ----------
def clip_line(pts, lo, hi):
    """Cut a line to the tile square [lo, hi] so neighbouring tiles do not draw the same piece twice."""
    out, cur = [], []
    def code(p): return (p[0] < lo) | (p[0] > hi) << 1 | (p[1] < lo) << 2 | (p[1] > hi) << 3
    for a, b in zip(pts, pts[1:]):
        a0, b0, ca, cb = a, b, code(a), code(b)
        while True:
            if not (ca | cb): break
            if ca & cb: a0 = None; break
            c = ca or cb; (x0, y0), (x1, y1) = a0, b0
            if c & 8: x, y = x0 + (x1 - x0) * (hi - y0) / (y1 - y0), hi
            elif c & 4: x, y = x0 + (x1 - x0) * (lo - y0) / (y1 - y0), lo
            elif c & 2: x, y = hi, y0 + (y1 - y0) * (hi - x0) / (x1 - x0)
            else: x, y = lo, y0 + (y1 - y0) * (lo - x0) / (x1 - x0)
            if c == ca: a0, ca = (x, y), code((x, y))
            else: b0, cb = (x, y), code((x, y))
        if a0 is None:
            if cur: out.append(cur); cur = []
            continue
        if cur and cur[-1] == a0: cur.append(b0)
        else:
            if cur: out.append(cur)
            cur = [a0, b0]
    if cur: out.append(cur)
    return out
def dp(pts, tol):
    if len(pts) < 3: return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1e-9
    best, bi = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - x0) - dx * (pts[i][1] - y0)) / L
        if d > best: best, bi = d, i
    if best <= tol: return [pts[0], pts[-1]]
    return dp(pts[:bi + 1], tol)[:-1] + dp(pts[bi:], tol)
def dp_ring(pts, tol):
    """A closed ring starts and ends on the same point: simplify its two halves."""
    if len(pts) < 5: return pts
    h = len(pts) // 2
    return dp(pts[:h + 1], tol)[:-1] + dp(pts[h:], tol)
def inside(lon, lat, m=0): return BB[0] - m <= lon <= BB[2] + m and BB[1] - m <= lat <= BB[3] + m
def path(lines, closed=False):
    s = []
    for pts in lines:
        q = [(round(x), round(y)) for x, y in pts]
        q = [p for i, p in enumerate(q) if i == 0 or p != q[i - 1]]
        if len(q) < 2: continue
        d = 'M%d %d' % q[0]
        for (ax, ay), (bx, by) in zip(q, q[1:]): d += 'l%d %d' % (bx - ax, by - ay)
        s.append(d + ('z' if closed else ''))
    return ''.join(s)

# ---------- read the tiles ----------
def tiles_z14():
    for f in sorted(os.listdir(os.path.join(ROOT, 'map/t'))):
        if not f.startswith(('14-', 'd13-')): continue  # v4 packs (14-x-y) or v5 detail packs (d13-x-y)
        b = open(os.path.join(ROOT, 'map/t', f), 'rb').read(); n = struct.unpack('<I', b[:4])[0]
        for i in range(n):
            z, x, y, o, l = struct.unpack('<BHHII', b[4 + i * 13:17 + i * 13])
            if z == Z:
                d = b[o:o + l]
                yield x, y, gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d
KEEP = {'hw': 'hw', 'major': 'major', 'mid': 'mid', 'minor': 'minor', 'svc': 'minor'}
roads = {k: [] for k in ('hw', 'major', 'mid', 'minor')}
green, water = [], []
for tx, ty, data in tiles_z14():
    for name, feats, keys, vals, ext in layers(data):
        if name not in ('roads', 'green', 'water'): continue
        def ll(p):
            px = (tx + p[0] / ext) / 2 ** Z; py = (ty + p[1] / ext) / 2 ** Z
            return px * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py))))
        for fb in feats:
            tags, typ, geom = feature(fb, keys, vals)
            if name == 'roads':
                k = KEEP.get(tags.get('k'))
                if not k or typ != 2: continue
                for r in rings(geom):
                    for piece in clip_line(r, 0, ext):
                        g = [ll(p) for p in piece]
                        if not any(inside(*p) for p in g): continue
                        roads[k].append(dp([loc(*p) for p in g], 2.5))
            elif typ == 3:
                for r in rings(geom):
                    g = [ll(p) for p in r]
                    if not any(inside(*p, 0.004) for p in g): continue
                    poly = dp_ring([loc(*p) for p in g], 3)
                    if len(poly) < 4: continue
                    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:]))) / 2
                    if name == 'green' and area < 1800: continue
                    (green if name == 'green' else water).append(poly)

x0, y1 = loc(BB[0], BB[1]); x1, y0 = loc(BB[2], BB[3])
out = {'k': [round(KX, 2), KY], 'box': [round(x0), round(y0), round(x1), round(y1)],
       'roads': {k: path(v) for k, v in roads.items()}, 'green': path(green, True), 'water': path(water, True)}
dst = os.path.join(ROOT, 'js/mapsketch.js')
with open(dst, 'w', encoding='utf-8') as f:
    f.write('// MEDV fallback map sketch (generated by tools/map4/sketch.py from map/t, zoom 14). Do not edit by hand.\n'
            '// Streets, parks and sea from OpenStreetMap contributors (ODbL) through Overture Maps. Units: metres from the\n'
            '// "you are here" point, x to the east, y to the south. Shown only when the phone cannot draw the 3D map.\n')
    f.write('export const SKETCH = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print('wrote', dst, os.path.getsize(dst) // 1024, 'KB', {k: len(v) for k, v in roads.items()}, 'green', len(green), 'water', len(water))
