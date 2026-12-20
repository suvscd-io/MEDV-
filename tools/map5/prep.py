"""MEDV map v5, step 2: turn the Overture extracts (from fetch.py) into tippecanoe inputs.
Two tile sets:
  rg/  the whole Casablanca-Settat region, zoom 6 to 12: main roads, rail, sea, lakes, rivers, forests, towns,
       the region outline and a soft mask outside it. Inside the detail towns these stop at zoom 11.
  dt/  the detail towns (areas.CITIES), zoom 12 to 15: every street and path, land use, buildings, neighbourhoods.
Usage: python3 prep.py <in_dir> <out_dir>"""
import json, re, sys, os, zlib
import shapely
from shapely.geometry import shape, mapping, box, Point
from shapely.ops import unary_union
sys.path.insert(0, os.path.dirname(__file__))
from areas import REGION, CITIES
IN, OUT = sys.argv[1], sys.argv[2]
for d in ('rg', 'dt'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
AR = re.compile('[\u0600-\u06FF]'); LAT = re.compile('[A-Za-zÀ-ÿ]'); TFNG = re.compile('[\u2D30-\u2D7F]+')
REG = shape(json.load(open(os.path.join(IN, 'region.geojson')))['geometry']).buffer(0)
REGB = REG.buffer(0.03)
CALL = unary_union([box(*b) for b in CITIES.values()])
RBOX = box(*REGION)

def split_names(p):
    n, fr, ar = p.get('name') or '', p.get('name_fr') or '', p.get('name_ar') or ''
    n = TFNG.sub('', n).strip()
    lat = fr or p.get('name_en') or ''
    if not lat and n and not AR.search(n): lat = n
    if not lat and n and AR.search(n) and LAT.search(n): lat = ''.join(ch for ch in n if not AR.match(ch)).strip(' -/')
    if not ar and n and AR.search(n) and not LAT.search(n): ar = n
    if not ar and n and AR.search(n) and LAT.search(n): ar = ''.join(ch for ch in n if AR.match(ch) or ch == ' ').strip()
    out = {}
    if lat: out['n'] = re.sub(r'\s+', ' ', lat)
    if ar: out['na'] = re.sub(r'\s+', ' ', ar)
    return out

def feats(name):
    with open(os.path.join(IN, name + '.geojsonl')) as f:
        for line in f: yield json.loads(line)

class W:
    def __init__(s, d, name): s.f = open(os.path.join(OUT, d, name + '.geojsonl'), 'w'); s.n = 0; s.name = d + '/' + name
    def put(s, props, geom, mz, xz=None):
        if geom is None or geom.is_empty: return
        if geom.geom_type == 'GeometryCollection':
            for g in geom.geoms: s.put(props, g, mz, xz)
            return
        tc = {'minzoom': mz}
        if xz is not None: tc['maxzoom'] = xz
        s.f.write(json.dumps({'type': 'Feature', 'properties': props, 'geometry': mapping(geom), 'tippecanoe': tc}, ensure_ascii=False, separators=(',', ':')) + '\n'); s.n += 1
    def close(s): s.f.close(); print(s.name, s.n)

def keep_type(g, kinds):
    """Only the parts of geometry g whose type is in kinds (after a clip, lines can come back as points)."""
    if g.is_empty: return None
    if g.geom_type in kinds: return g
    if hasattr(g, 'geoms'):
        parts = [p for p in g.geoms if p.geom_type in kinds]
        return unary_union(parts) if parts else None
    return None
LINES, POLYS = ('LineString', 'MultiLineString'), ('Polygon', 'MultiPolygon')

def region_put(w, props, g, mz, kinds):
    """Region feature: full zooms outside the detail towns, up to zoom 11 inside them."""
    g = g if REGB.contains(g) else g.intersection(REGB)
    if g.is_empty: return
    if not g.intersects(CALL): w.put(props, keep_type(g, kinds), mz); return
    w.put(props, keep_type(g.difference(CALL), kinds), mz)
    w.put(props, keep_type(g.intersection(CALL), kinds), mz, 11)
def city_put(w, props, g, mz, kinds):
    if not g.intersects(CALL): return
    g = g if CALL.contains(g) else g.intersection(CALL)
    w.put(props, keep_type(g, kinds), mz)

# ---------- Roads ----------
RK = {'motorway': 'hw', 'trunk': 'hw', 'primary': 'major', 'secondary': 'mid', 'tertiary': 'mid',
      'residential': 'minor', 'unclassified': 'minor', 'living_street': 'minor', 'unknown': 'minor',
      'service': 'svc', 'pedestrian': 'path', 'footway': 'path', 'path': 'path', 'steps': 'path',
      'cycleway': 'path', 'track': 'path', 'bridleway': 'path', 'standard_gauge': 'rail', 'tram': 'tram'}
RZR = {'motorway': 6, 'trunk': 7, 'primary': 7, 'secondary': 8, 'tertiary': 10, 'unclassified': 11, 'standard_gauge': 9}
RZD = {'hw': 12, 'major': 12, 'mid': 12, 'minor': 13, 'svc': 14, 'path': 15, 'rail': 12, 'tram': 13}
wr, wd = W('rg', 'roads'), W('dt', 'roads')
for o in feats('roads'):
    p = o['properties']; cl = p.get('class'); k = RK.get(cl)
    if not k: continue
    g = shape(o['geometry'])
    props = {'k': k, **split_names(p)}
    if cl in RZR and (p.get('subtype') == 'road' or cl == 'standard_gauge'):
        region_put(wr, {'k': k, **({'n': props['n']} if 'n' in props and k in ('hw', 'major') else {})}, g, RZR[cl], LINES)
    if p.get('subclass') in ('sidewalk', 'crosswalk', 'driveway', 'parking_aisle'): k = 'svc' if k == 'svc' else 'path'; props['k'] = k
    city_put(wd, props, g, RZD[k], LINES)
wr.close(); wd.close()

# ---------- Water: sea, lakes, rivers; the coast as its own line (no clip edges drawn as shore) ----------
wwr, wwd = W('rg', 'water'), W('dt', 'water')
ocean = []
for o in feats('water'):
    p = o['properties']; g = shape(o['geometry'])
    if g.geom_type == 'Point': continue
    c = p.get('class'); line = g.geom_type.endswith('LineString')
    if c == 'ocean' and not line: ocean.append(g)
    k = 'ocean' if c == 'ocean' else 'pool' if c in ('swimming_pool', 'reflecting_pool') else 'canal' if line else 'water'
    big = (not line) and g.area > 2e-5
    if k == 'pool': city_put(wwd, {'k': k}, g, 15, POLYS); continue
    if line:
        mzr = 9 if c in ('river',) else 11
        region_put(wwr, {'k': k}, g, mzr, LINES); city_put(wwd, {'k': k}, g, 13, LINES)
    else:
        mzr = 6 if k == 'ocean' else 8 if big else 11
        nm = split_names(p) if k == 'water' else {}
        region_put(wwr, {'k': k, **nm}, g, mzr, POLYS); city_put(wwd, {'k': k, **nm}, g, 12, POLYS)
if ocean:
    sea = unary_union(ocean).buffer(0)
    coast = sea.boundary.difference(RBOX.buffer(0.009).boundary.buffer(0.004))
    region_put(wwr, {'k': 'coast'}, coast, 6, LINES); city_put(wwd, {'k': 'coast'}, coast, 12, LINES)
wwr.close(); wwd.close()

# ---------- Green and land use ----------
GREEN = {'park': 'park', 'garden': 'garden', 'grass': 'grass', 'meadow': 'grass', 'recreation_ground': 'park',
         'playground': 'garden', 'pitch': 'pitch', 'golf_course': 'park', 'stadium': 'pitch', 'track': 'pitch',
         'grassland': 'grass', 'scrub': 'grass', 'wood': 'wood', 'forest': 'wood', 'shrub': 'grass', 'beach': 'sand', 'sand': 'sand', 'cemetery': 'cem'}
USE = {'school': 'edu', 'college': 'edu', 'university': 'edu', 'kindergarten': 'edu', 'schoolyard': 'edu', 'education': 'edu',
       'hospital': 'med', 'clinic': 'med', 'pedestrian': 'plaza', 'plaza': 'plaza', 'construction': 'build', 'brownfield': 'build',
       'commercial': 'shop', 'retail': 'shop', 'industrial': 'work', 'works': 'work'}
wgr, wgd, wu = W('rg', 'green'), W('dt', 'green'), W('dt', 'use')
for nm in ('landuse', 'land'):
    for o in feats(nm):
        p = o['properties']; g = shape(o['geometry'])
        if not g.geom_type.endswith('Polygon'): continue
        k = GREEN.get(p.get('class'))
        if k:
            if k in ('wood', 'sand') and g.area > 4e-6: region_put(wgr, {'k': k}, g, 8 if g.area > 1e-4 else 10, POLYS)
            elif k in ('park', 'cem', 'grass') and g.area > 2e-6: region_put(wgr, {'k': k}, g, 11, POLYS)
            city_put(wgd, {'k': k}, g, 15 if k in ('garden', 'pitch') else 12, POLYS)
        if nm == 'landuse':
            u = USE.get(p.get('class'))
            if u: city_put(wu, {'k': u}, g, 14, POLYS)
wgr.close(); wgd.close(); wu.close()

# ---------- Buildings (detail towns only): height in metres; estimated by type where the data has none ----------
EST = {'house': 7, 'terrace': 8, 'apartments': 15, 'residential': 13, 'commercial': 14, 'office': 20, 'retail': 8,
       'school': 9, 'college': 12, 'university': 14, 'hotel': 24, 'mosque': 11, 'garage': 4, 'roof': 4}
wb = W('dt', 'buildings'); known = 0
for o in feats('buildings'):
    p = o['properties']
    if p.get('h'): h = p['h']; known += 1
    elif p.get('f'): h = p['f'] * 3.2; known += 1
    else:
        h = EST.get(p.get('c'))
        if h is None:
            r = zlib.crc32(json.dumps(o['geometry']['coordinates'][0][:2]).encode()) % 100
            h = 6 + (r % 10)
    g = shape(o['geometry'])
    if not CALL.intersects(g.representative_point()): continue
    wb.put({'h': round(min(max(h, 3), 160), 1)}, g, 15)
wb.close(); print('known heights', known)

# ---------- Names: towns for the region, neighbourhoods for the detail towns ----------
wpr, wpd = W('rg', 'places'), W('dt', 'places')
for o in feats('divisions'):
    p = o['properties']; st = p.get('subtype'); g = shape(o['geometry'])
    if g.geom_type != 'Point': g = g.representative_point()
    nm = split_names(p)
    if not nm: continue
    if st == 'locality':
        if not REG.contains(g): continue
        pop = p.get('pop') or 0
        r = 0 if pop > 1e6 else 1 if pop > 100e3 else 2 if pop > 30e3 else 3 if pop > 8e3 else 4
        mz = {0: 6, 1: 7, 2: 8, 3: 9, 4: 10}[r]
        inc = CALL.contains(g)
        wpr.put({'r': r, **nm}, g, mz, 11 if inc else None)
        if inc and r <= 3: wpd.put({'r': 1, **nm}, g, 12)
    elif st in ('macrohood', 'neighborhood', 'microhood') and CALL.contains(g):
        r = {'macrohood': 1, 'neighborhood': 2, 'microhood': 3}[st]
        wpd.put({'r': r, **nm}, g, {1: 12, 2: 13, 3: 14}[r])
wpr.close(); wpd.close()

# ---------- Region outline and the soft mask outside it ----------
we, wm = W('rg', 'edge'), W('rg', 'mask')
we.put({}, REG.boundary.simplify(0.0004), 6)
near = box(REGION[0] - 0.9, REGION[1] - 0.7, REGION[2] + 0.9, REGION[3] + 0.7)
wm.put({}, near.difference(REG.simplify(0.0004)), 6)
wm.put({}, box(REGION[0] - 3, REGION[1] - 3, REGION[2] + 3, REGION[3] + 3).difference(near), 6, 9)  # far around, for the region overview only
we.close(); wm.close()
