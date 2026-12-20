# Build the MEDV map data for central Casablanca from Overture Maps open data (OSM-derived streets, Meta/Microsoft places).
import pickle, json, math, re, heapq
import shapely
from shapely.geometry import box, Point, LineString, MultiLineString
from shapely.ops import unary_union, linemerge
A = pickle.load(open('area.pkl', 'rb'))
D = pickle.load(open('divs.pkl', 'rb'))
PH = json.load(open('pharmacies_raw.json'))
LON_MIN, LON_MAX, LAT_MIN, LAT_MAX = -7.656, -7.617, 33.566, 33.608
LAT0 = (LAT_MIN + LAT_MAX) / 2
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110540
W, H = round((LON_MAX - LON_MIN) * KX), round((LAT_MAX - LAT_MIN) * KY)
FRAME = box(LON_MIN, LAT_MIN, LON_MAX, LAT_MAX)
proj = lambda x, y: ((x - LON_MIN) * KX, (LAT_MAX - y) * KY)
def P(g): return shapely.transform(g, lambda c: [[proj(x, y)[0], proj(x, y)[1]] for x, y in c])
def unproj(x, y): return (LON_MIN + x / KX, LAT_MAX - y / KY)
print('frame', W, 'x', H, 'm')

def enc_line(coords, close=False):
    pts = [(round(x), round(y)) for x, y in coords]
    ded = [pts[0]] + [p for i, p in enumerate(pts[1:]) if p != pts[i]]
    if len(ded) < 2: return ''
    s = f'M{ded[0][0]} {ded[0][1]}'
    rel = []
    for (ax, ay), (bx, by) in zip(ded, ded[1:]): rel.append(f'{bx-ax} {by-ay}')
    s += 'l' + ' '.join(rel)
    return (s + 'z') if close else s
def enc(g, close_polys=True):
    out = []
    for h in getattr(g, 'geoms', [g]):
        if h.is_empty: continue
        t = h.geom_type
        if t == 'Polygon':
            out.append(enc_line(h.exterior.coords, True)); out += [enc_line(i.coords, True) for i in h.interiors]
        elif t == 'LineString': out.append(enc_line(h.coords))
        elif t in ('MultiPolygon', 'MultiLineString', 'GeometryCollection'): out.append(enc(h))
    return ''.join(x for x in out if x).replace(' -', '-')

def polys(rows, test, simp=2.0, min_area=120):
    gs = [P(r['geom'].intersection(FRAME)) for r in rows if test(r) and r['geom'].geom_type in ('Polygon', 'MultiPolygon')]
    gs = [g for g in gs if not g.is_empty]
    u = unary_union(gs).simplify(simp, preserve_topology=True) if gs else None
    if u is None: return ''
    parts = [p for p in getattr(u, 'geoms', [u]) if p.area >= min_area]
    return enc(shapely.MultiPolygon(parts) if len(parts) > 1 else (parts[0] if parts else shapely.Polygon()))

L = {}
L['sea'] = polys(A['water'], lambda r: r['subtype'] == 'ocean', 3, 500)
GREEN_LU = {'park', 'managed', 'horticulture', 'recreation', 'cemetery', 'agriculture', 'golf'}
L['green'] = polys(A['land_use'], lambda r: r['subtype'] in GREEN_LU and r['class'] not in ('stadium', 'track'), 2, 150) + polys(A['land'], lambda r: r['subtype'] in ('grass', 'forest', 'shrub') , 2, 150)
L['med'] = polys(A['land_use'], lambda r: r['subtype'] == 'medical', 2, 300)
L['edu'] = polys(A['land_use'], lambda r: r['subtype'] == 'education', 2, 300)
L['water'] = polys(A['water'], lambda r: r['subtype'] in ('reservoir', 'pond', 'water', 'lake') , 2, 200)
L['pitch'] = polys(A['land_use'], lambda r: r['class'] in ('pitch', 'stadium', 'track'), 2, 200)
GROUPS = {'major': {'primary', 'trunk', 'secondary'}, 'mid': {'tertiary'}, 'minor': {'residential', 'living_street', 'unclassified', 'unknown'}, 'service': {'service'}, 'path': {'pedestrian', 'footway', 'steps', 'path', 'cycleway', 'track'}}
segs = [r for r in A['segment'] if r['subtype'] == 'road']
for gname, cls in GROUPS.items():
    lines = [P(r['geom'].intersection(FRAME)) for r in segs if r['class'] in cls]
    lines = [l for l in lines if not l.is_empty]
    m = linemerge(unary_union(lines)) if lines else None
    if m is None: L[gname] = ''; continue
    m = m.simplify(1.2)
    if gname == 'path': m = shapely.MultiLineString([l for l in getattr(m, 'geoms', [m]) if l.length > 25])
    L[gname] = enc(m)
rails = [P(r['geom'].intersection(FRAME)) for r in A['segment'] if r['subtype'] == 'rail']
L['rail'] = enc(linemerge(unary_union([r for r in rails if not r.is_empty])).simplify(1.5))
trees = [P(r['geom']) for r in A['land'] if r['subtype'] == 'tree' and r['class'] == 'tree' and r['geom'].geom_type == 'Point' and FRAME.contains(r['geom'])]
L['trees'] = ''.join(f'M{round(t.x)} {round(t.y)}h0' for t in trees)
for k, v in L.items(): print(f'{k:8s} {len(v)/1000:7.1f} KB')
print('total', sum(len(v) for v in L.values()) / 1000, 'KB')
pickle.dump({'L': L, 'W': W, 'H': H}, open('layers.pkl', 'wb'))
