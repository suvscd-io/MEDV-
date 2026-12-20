# MEDV map v4, step 3: walking routes on real streets, real pharmacies, demo places -> js/mapdata.js
# Usage: python3 routes.py <overture_dir> <out_js>
import json, math, heapq, re, sys

IN, OUT = sys.argv[1], sys.argv[2]
AR = re.compile('[\u0600-\u06FF]')
R = 6371008.8
def hav(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1]); dl = math.radians(b[0] - a[0]); dp = la2 - la1
    h = math.sin(dp / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))
def bearing(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1]); dl = math.radians(b[0] - a[0])
    y = math.sin(dl) * math.cos(la2); x = math.cos(la1) * math.sin(la2) - math.sin(la1) * math.cos(la2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360) % 360

def names(p):
    n, fr, ar = p.get('name') or '', p.get('name_fr'), p.get('name_ar')
    if not fr and n and not AR.search(n): fr = n
    if not ar and n and AR.search(n) and not re.search('[A-Za-z]', n): ar = n
    return fr, ar

# ---------- Walking graph ----------
WALK = {'trunk': 1.6, 'primary': 1.15, 'secondary': 1.05, 'tertiary': 1, 'residential': 1, 'unclassified': 1,
        'living_street': 0.95, 'unknown': 1.1, 'service': 1.1, 'pedestrian': 0.9, 'footway': 0.95, 'path': 1.05,
        'steps': 1.3, 'cycleway': 1.1, 'track': 1.2}
key = lambda c: (round(c[0], 7), round(c[1], 7))
G, NAME = {}, {}
with open(f'{IN}/roads.geojsonl') as f:
    for line in f:
        o = json.loads(line); p = o['properties']
        if p.get('subtype') != 'road' or p.get('class') not in WALK: continue
        w = WALK[p['class']]; nm = names(p)
        gs = [o['geometry']['coordinates']] if o['geometry']['type'] == 'LineString' else o['geometry']['coordinates']
        for cs in gs:
            for a, b in zip(cs, cs[1:]):
                ka, kb = key(a), key(b)
                if ka == kb: continue
                d = hav(ka, kb)
                G.setdefault(ka, []).append((kb, d * w, d)); G.setdefault(kb, []).append((ka, d * w, d))
                NAME[(ka, kb)] = NAME[(kb, ka)] = nm
print('graph nodes', len(G))

def nearest(pt):
    return min(G, key=lambda k: (k[0] - pt[0]) ** 2 * 0.69 + (k[1] - pt[1]) ** 2)

def route(src, dst):
    s, t = nearest(src), nearest(dst)
    dist, prev, pq = {s: 0}, {}, [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t: break
        if d > dist[u]: continue
        for v, w, _ in G[u]:
            nd = d + w
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    path = [t]
    while path[-1] != s: path.append(prev[path[-1]])
    return path[::-1]

def steps_of(path):
    segs = []  # [name_fr, name_ar, metres, first_bearing, last_bearing, start_index]
    for i, (a, b) in enumerate(zip(path, path[1:])):
        nm = NAME[(a, b)]; d = hav(a, b); br = bearing(a, b)
        if segs and segs[-1][0] == nm[0] and segs[-1][1] == nm[1]:
            segs[-1][2] += d; segs[-1][4] = br
        else:
            segs.append([nm[0], nm[1], d, br, br, i])
    # fold short unnamed pieces into the previous street
    out = []
    for s in segs:
        if out and (s[2] < 25 or (s[0] is None and s[1] is None and s[2] < 45)):
            out[-1][2] += s[2]; out[-1][4] = s[4]
        else:
            out.append(s)
    steps = []
    for i, s in enumerate(out):
        turn = None
        if i:
            dlt = (s[3] - out[i - 1][4] + 540) % 360 - 180
            turn = 'S' if abs(dlt) < 28 else ('SR' if dlt > 0 else 'SL') if abs(dlt) < 55 else ('R' if dlt > 0 else 'L') if abs(dlt) < 150 else 'U'
        steps.append({'t': turn, 'fr': s[0], 'ar': s[1], 'm': int(round(s[2] / 10) * 10) or 10, 'i': s[5]})
    return steps

# ---------- Real pharmacies (open data), filtered ----------
BAD = {'pharmacie de garde casablanca', 'machine medicale pharmacie', 'pharmacie.casaview', 'pharmacie magazine'}
OTHER_CITY = re.compile(r'guercif|targuist', re.I)
ph = []
with open(f'{IN}/places.geojsonl') as f:
    for line in f:
        o = json.loads(line); p = o['properties']; nm = (p.get('name') or '').strip(); c = o['geometry']['coordinates']
        low = nm.lower()
        if p.get('conf', 0) < 0.3 or low in BAD or OTHER_CITY.search(p.get('addr') or ''): continue
        is_ph = re.search(r'\bpharmac(ie|y)\b', low) or 'صيدلية' in nm
        if not is_ph: continue
        if 'para' in low and not re.search(r'(^|\s)pharmacie(\s|$)', low): continue
        ph.append({'id': p['id'][:8], 'name': nm, 'addr': (p.get('addr') or '').replace('\\n', ' ').strip(), 'lon': round(c[0], 6), 'lat': round(c[1], 6), 'conf': p['conf']})
ph.sort(key=lambda x: -x['conf'])
keep = []
for x in ph:  # same pharmacy listed twice
    if any(hav((x['lon'], x['lat']), (y['lon'], y['lat'])) < 90 for y in keep): continue
    keep.append(x)
for x in keep: del x['conf']
print('pharmacies', len(keep))

# ---------- Demo places: example machines (a, b, c) and example duty pharmacies (d, e) ----------
YOU = (-7.635047, 33.584135)
DEMO = {'a': (-7.63339, 33.586756), 'b': (-7.641599, 33.588039), 'c': (-7.62819, 33.576561),
        'd': (-7.642332, 33.576329), 'e': (-7.644187, 33.598222)}
places = {}
for k, pt in DEMO.items():
    near = min(hav(pt, (x['lon'], x['lat'])) for x in keep)
    path = route(YOU, pt)
    st = steps_of(path)
    m = sum(hav(a, b) for a, b in zip(path, path[1:]))
    street = next(((s['fr'], s['ar']) for s in reversed(st) if s['fr'] or s['ar']), (None, None))
    places[k] = {'lon': path[-1][0], 'lat': path[-1][1], 'm': int(round(m / 10) * 10), 'walk': max(1, math.ceil(m / 75)),
                 'street': {'fr': street[0], 'ar': street[1]}, 'route': [[round(c[0], 6), round(c[1], 6)] for c in path], 'steps': st}
    print(k, 'm', places[k]['m'], 'walk', places[k]['walk'], 'nearest real pharmacy', int(near), 'm', street, len(path), 'pts')
    assert near > 110, 'demo place too close to a real pharmacy'
for x in keep: x['m'] = int(round(hav(YOU, (x['lon'], x['lat'])) / 10) * 10)
keep.sort(key=lambda x: x['m'])

data = {'you': [YOU[0], YOU[1]], 'bounds': [-7.700, 33.545, -7.575, 33.625], 'places': places, 'pharmacies': keep,
        'source': 'Overture Maps Foundation, release 2026-12-16.0 (streets and land from OpenStreetMap contributors, ODbL; places from Meta and Microsoft, CDLA Permissive 2.0)'}
with open(OUT, 'w') as f:
    f.write('// MEDV map data (generated by tools/map4/routes.py). Real streets and pharmacies from open data.\n'
            '// Machines a, b, c and duty pharmacies d, e are EXAMPLES placed on real streets, never on a real pharmacy.\n')
    f.write('export const MAPD = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', OUT)
