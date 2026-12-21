"""MEDV map v5, step 4: pharmacies, example places, walking network -> js/mapdata.js and map/w/.
- Real pharmacies: Overture places named as a pharmacy, confidence 0.3 or more, inside the region. Not complete.
- Example places: the five places of version 4 (a to e, with their walking routes from the example position)
  plus example machines and example pharmacies on duty in other districts and towns. All are EXAMPLES, placed on
  a real street, at least 150 m from every pharmacy-like place in the data.
- Walking network of the detail towns, in chunks of one zoom-13 tile (map/w/13-x-y.json), for routes on the phone.
Usage: python3 places.py <ov5_dir> <repo_dir>"""
import json, math, re, sys, os, glob, collections
import shapely
from shapely.geometry import shape, Point, box
sys.path.insert(0, os.path.dirname(__file__))
from areas import CITIES, REGION
IN, REPO = sys.argv[1], sys.argv[2]
AR = re.compile('[\u0600-\u06FF]'); TFNG = re.compile('[\u2D30-\u2D7F]+')
R = 6371008.8
def hav(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1]); dl = math.radians(b[0] - a[0]); dp = la2 - la1
    h = math.sin(dp / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))
REG = shape(json.load(open(os.path.join(IN, 'region.geojson')))['geometry']).buffer(0)
CB = {k: box(*b) for k, b in CITIES.items()}
def names(p):
    n = TFNG.sub('', p.get('name') or '').strip(); fr, ar = p.get('name_fr'), p.get('name_ar')
    if not fr and n and not AR.search(n): fr = n
    if not ar and n and AR.search(n) and not re.search('[A-Za-z]', n): ar = n
    return fr, ar

# ---------- Real pharmacies ----------
allph = []  # every pharmacy-like place (also beauty shops called "para"), kept 150 m away from new examples
named = []  # every place named as a pharmacy, any confidence: the 110 m rule
ph = []
BAD = {'pharmacie de garde casablanca', 'machine medicale pharmacie', 'pharmacie.casaview', 'pharmacie magazine'}
NOTPH = re.compile(r'facult|universit|institut|laborato|grossiste|syndicat|ordre des', re.I)  # named after pharmacy, but not a pharmacy
for line in open(os.path.join(IN, 'places2.geojsonl')):
    o = json.loads(line); p = o['properties']; c = o['geometry']['coordinates']
    nm = re.sub(r'\s+', ' ', TFNG.sub('', p.get('name') or '')).strip(); low = nm.lower()
    allph.append((c[0], c[1]))
    if not (re.search(r'\bpharmac(ie|y)\b', low) or 'صيدلية' in nm): continue
    if 'para' in low and not re.search(r'(^|\s)pharmacie(\s|$)', low): continue
    named.append((c[0], c[1]))
    if p.get('conf', 0) < 0.3 or low in BAD or NOTPH.search(nm) or not REG.contains(Point(c)): continue
    addr = (p.get('addr') or '').replace('\\n', ' ').strip()
    ph.append({'id': p['id'][:8], 'name': nm, 'addr': addr, 'lon': round(c[0], 6), 'lat': round(c[1], 6), 'conf': p['conf']})
ph.sort(key=lambda x: -x['conf'])
norm = lambda s: re.sub(r'[^a-z\u0600-\u06ff]', '', s.lower().replace('pharmacie', ''))
keep = []
for x in ph:
    dup = any(hav((x['lon'], x['lat']), (y['lon'], y['lat'])) < (150 if norm(x['name']) == norm(y['name']) else 25) for y in keep)
    if not dup: keep.append(x)
for x in keep: del x['conf']
print('pharmacies', len(keep), 'shown;', len(named), 'named as a pharmacy;', len(allph), 'pharmacy-like places')

# ---------- Walking network of the detail towns ----------
WALK = {'trunk': 1.6, 'primary': 1.15, 'secondary': 1.05, 'tertiary': 1, 'residential': 1, 'unclassified': 1,
        'living_street': 0.95, 'unknown': 1.1, 'service': 1.1, 'pedestrian': 0.9, 'footway': 0.95, 'path': 1.05,
        'steps': 1.3, 'cycleway': 1.1, 'track': 1.2}
E6 = lambda v: int(round(v * 1e6))
segs = []  # (weight, (fr, ar), [(x, y) ints])
for line in open(os.path.join(IN, 'roads.geojsonl')):
    o = json.loads(line); p = o['properties']
    if p.get('subtype') != 'road' or p.get('class') not in WALK: continue
    g = shape(o['geometry'])
    if not any(g.intersects(b) for b in CB.values()): continue
    parts = [g] if g.geom_type == 'LineString' else list(getattr(g, 'geoms', []))
    for part in parts:
        if part.geom_type != 'LineString': continue
        cs = [(E6(x), E6(y)) for x, y in part.coords]
        cs = [c for i, c in enumerate(cs) if i == 0 or c != cs[i - 1]]
        if len(cs) > 1: segs.append((WALK[p['class']], names(p), cs, p['class']))
print('walk pieces', len(segs))
G = collections.defaultdict(list)
for w, nm, cs, cl in segs:
    for a, b in zip(cs, cs[1:]):
        d = hav((a[0] / 1e6, a[1] / 1e6), (b[0] / 1e6, b[1] / 1e6))
        G[a].append((b, d * w, nm, cl)); G[b].append((a, d * w, nm, cl))
print('walk nodes', len(G))

# Chunks: each piece goes to the zoom-13 tile of its first point
def tile13(x, y):
    lon, lat = x / 1e6, y / 1e6; n = 1 << 13
    tx = int((lon + 180) / 360 * n); ty = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return tx, ty
WI = {w: i for i, w in enumerate(sorted(set(WALK.values())))}
chunks = collections.defaultdict(lambda: {'s': [], 'si': {}, 'e': []})
for w, nm, cs, cl in segs:
    ch = chunks[tile13(*cs[0])]
    key = (nm[0] or '', nm[1] or '')
    if key == ('', ''): si = -1
    else:
        si = ch['si'].get(key)
        if si is None: si = ch['si'][key] = len(ch['s']); ch['s'].append([key[0], key[1]])
    flat = [WI[w], si, cs[0][0], cs[0][1]]
    for a, b in zip(cs, cs[1:]): flat += [b[0] - a[0], b[1] - a[1]]
    ch['e'].append(flat)
wd = os.path.join(REPO, 'map', 'w'); os.makedirs(wd, exist_ok=True)
for f in glob.glob(os.path.join(wd, '*.json')): os.remove(f)
for (tx, ty), ch in chunks.items():
    json.dump({'w': sorted(WI, key=WI.get), 's': ch['s'], 'e': ch['e']}, open(os.path.join(wd, f'13-{tx}-{ty}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(sorted(f'13-{tx}-{ty}' for tx, ty in chunks), open(os.path.join(wd, 'index.json'), 'w'), separators=(',', ':'))
print('walk chunks', len(chunks), sum(os.path.getsize(f) for f in glob.glob(os.path.join(wd, '*.json'))) // 1024, 'KB')

# ---------- Example places ----------
# Area name: nearest neighbourhood (detail towns) or town
labels = []
for line in open(os.path.join(IN, 'divisions.geojsonl')):
    o = json.loads(line); p = o['properties']
    if p.get('subtype') not in ('locality', 'macrohood', 'neighborhood'): continue
    g = shape(o['geometry']); g = g if g.geom_type == 'Point' else g.representative_point()
    fr, ar = names(p)
    if fr and AR.search(fr): fr = None
    labels.append((p['subtype'], g.x, g.y, fr, ar, p.get('pop') or 0))
ADMIN = re.compile(r'pr[ée]fecture|arrondiss?e?ment|commune|province|cercle|caïdat', re.I)
def area_of(pt):
    """Neighbourhood within 1.2 km if the data has a clean one, else the nearest town of 20,000 people or more."""
    hood = town = None
    for st, x, y, fr, ar, pop in labels:
        if not fr or ADMIN.search(fr): continue
        d = hav(pt, (x, y))
        if st == 'locality':
            if pop >= 20000 and (town is None or d < town[0]): town = (d, fr, ar)
        elif d < 1200 and (hood is None or d < hood[0]): hood = (d, fr, ar)
    best = hood or town
    return {'fr': best[1], 'ar': best[2]} if best else None
old = json.loads(re.search(r'export const MAPD = (\{.*\});', open(os.path.join(REPO, 'js', 'mapdata.js')).read()).group(1))
YOU = tuple(old['you'])
places = {}
for k, v in old['places'].items():
    v['area'] = area_of((v['lon'], v['lat']))
    near = min(hav((v['lon'], v['lat']), q) for q in named)
    assert near > 110, (k, near)
    print(k, 'nearest place named as a pharmacy', round(near), 'm')
    v['kind'] = 'd' if k in ('d', 'e') else 'm'
    places[k] = v
# Districts and towns of the new example places: (id, kind m=machine d=duty, lon, lat). Points are moved onto the
# nearest suitable street node, 150 m or more from any pharmacy-like place in the data.
TARGETS = [
    ('anfa', 'm', -7.6655, 33.5905), ('hassani', 'm', -7.6705, 33.5605), ('maarouf', 'm', -7.6430, 33.5280),
    ('sebaa', 'm', -7.5440, 33.6040), ('moumen', 'm', -7.5280, 33.5880), ('mohammadi', 'm', -7.5760, 33.5930),
    ('fida', 'm', -7.5960, 33.5740), ('chock', 'm', -7.6000, 33.5450), ('bouazza', 'm', -7.8060, 33.5190),
    ('mohammedia', 'm', -7.3860, 33.6870), ('jadida', 'm', -8.5050, 33.2450), ('jadida2', 'm', -8.4800, 33.2330),
    ('azemmour', 'm', -8.3420, 33.2880), ('settat', 'm', -7.6200, 33.0010), ('berrechid', 'm', -7.5850, 33.2650),
    ('benslimane', 'm', -7.1220, 33.6160), ('bennour', 'm', -8.4300, 32.6500), ('bouznika', 'm', -7.1550, 33.7900),
    ('gsebaa', 'd', -7.5520, 33.5960), ('ghassani', 'd', -7.6600, 33.5520), ('gmaarouf', 'd', -7.6300, 33.5330),
    ('gmohammedia', 'd', -7.3950, 33.6800), ('gjadida', 'd', -8.4950, 33.2380), ('gsettat', 'd', -7.6120, 32.9950),
    ('gberrechid', 'd', -7.5780, 33.2600), ('gbenslimane', 'd', -7.1160, 33.6120), ('gbennour', 'd', -8.4240, 32.6460),
    ('gbouznika', 'd', -7.1480, 33.7850),
]
GOOD = {'residential', 'tertiary', 'secondary', 'primary', 'living_street', 'unclassified', 'pedestrian'}
cand = [n for n, es in G.items() if any(e[3] in GOOD and (e[2][0] or e[2][1]) for e in es)]
cand0 = [n for n, es in G.items() if any(e[3] in GOOD for e in es)]  # streets without a name in the data, used only if needed
used = [(v['lon'], v['lat']) for v in places.values()]
for pid, kind, lon, lat in TARGETS:
    best = None
    for pool in (cand, cand0):
        for n in pool:
            q = (n[0] / 1e6, n[1] / 1e6)
            if abs(q[0] - lon) > 0.02 or abs(q[1] - lat) > 0.02: continue
            d = hav(q, (lon, lat))
            if d > 1500 or (best and d >= best[0]): continue
            if min(hav(q, a) for a in allph) < 150 or min(hav(q, u) for u in used) < 300: continue
            best = (d, n)
        if best: break
    assert best, pid
    n = best[1]; q = (n[0] / 1e6, n[1] / 1e6)
    st = next((e[2] for e in G[n] if e[3] in GOOD and (e[2][0] or e[2][1])), (None, None))
    places[pid] = {'lon': round(q[0], 7), 'lat': round(q[1], 7), 'kind': kind, 'street': {'fr': st[0], 'ar': st[1]}, 'area': area_of(q)}
    used.append(q)
    print(pid, kind, round(best[0]), 'm from target', st, places[pid]['area'], 'nearest pharmacy-like place', round(min(hav(q, a) for a in allph)), 'm')

# Version 6: no invented pharmacy on duty in the app (only real pharmacies from open data, and example machines)
places = {k: v for k, v in places.items() if v['kind'] == 'm'}
data = {'you': list(YOU), 'region': [round(v, 4) for v in REG.bounds], 'places': places, 'pharmacies': keep,
        'source': 'Overture Maps Foundation, release 2026-12-16.0 (streets and land from OpenStreetMap contributors, ODbL; places from Meta and Microsoft, CDLA Permissive 2.0)'}
with open(os.path.join(REPO, 'js', 'mapdata.js'), 'w') as f:
    f.write('// MEDV map data (generated by tools/map5/places.py). Real streets and pharmacies from open data (not every pharmacy is listed).\n'
            '// Every MEDV machine here is an EXAMPLE placed on a real street, never on a pharmacy of the data. No invented pharmacy on duty.\n')
    f.write('export const MAPD = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote mapdata.js', os.path.getsize(os.path.join(REPO, 'js', 'mapdata.js')) // 1024, 'KB')
