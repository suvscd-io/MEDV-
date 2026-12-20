# MEDV map v4, step 1: turn the Overture extracts (GeoJSON lines, from fetch_big.py)
# into small per-layer files for tippecanoe, with short property names and min zooms.
# Usage: python3 prep.py <in_dir> <out_dir>
import json, re, sys, zlib, os

IN, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
AR = re.compile('[\u0600-\u06FF]')
LAT = re.compile('[A-Za-zÀ-ÿ]')
TFNG = re.compile('[\u2D30-\u2D7F]+')

def split_names(p):
    """Latin and Arabic label for a feature, from Overture names."""
    n, fr, ar = p.get('name') or '', p.get('name_fr') or '', p.get('name_ar') or ''
    n = TFNG.sub('', n).strip()
    lat = fr or p.get('name_en') or ''
    if not lat and n and not AR.search(n): lat = n
    if not lat and n and AR.search(n) and LAT.search(n):  # "Val d'Anfa ڨال أنفا"
        lat = ''.join(ch for ch in n if not AR.match(ch)).strip(' -/')
    if not ar and n and AR.search(n) and not LAT.search(n): ar = n
    if not ar and n and AR.search(n) and LAT.search(n):
        ar = ''.join(ch for ch in n if AR.match(ch) or ch == ' ').strip()
    out = {}
    if lat: out['n'] = re.sub(r'\s+', ' ', lat)
    if ar: out['na'] = re.sub(r'\s+', ' ', ar)
    return out

def feats(name):
    with open(os.path.join(IN, name + '.geojsonl')) as f:
        for line in f:
            yield json.loads(line)

def write(name, rows):
    n = 0
    with open(os.path.join(OUT, name + '.geojsonl'), 'w') as f:
        for props, geom, mz in rows:
            o = {'type': 'Feature', 'properties': props, 'geometry': geom, 'tippecanoe': {'minzoom': mz}}
            f.write(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n'); n += 1
    print(name, n)

# Roads: kind k, label n / na
RK = {'motorway': 'hw', 'trunk': 'hw', 'primary': 'major', 'secondary': 'mid', 'tertiary': 'mid',
      'residential': 'minor', 'unclassified': 'minor', 'living_street': 'minor', 'unknown': 'minor',
      'service': 'svc', 'pedestrian': 'path', 'footway': 'path', 'path': 'path', 'steps': 'path',
      'cycleway': 'path', 'track': 'path', 'standard_gauge': 'rail', 'tram': 'tram'}
RZ = {'hw': 10, 'major': 11, 'mid': 12, 'minor': 13, 'svc': 14, 'path': 15, 'rail': 12, 'tram': 13}
def roads():
    for o in feats('roads'):
        p = o['properties']; k = RK.get(p.get('class'))
        if not k: continue
        if p.get('subclass') in ('sidewalk', 'crosswalk', 'driveway', 'parking_aisle'): k = 'path' if k != 'svc' else 'svc'
        props = {'k': k, **split_names(p)}
        yield props, o['geometry'], RZ[k]
write('roads', roads())

# Water: ocean, lakes, pools
def water():
    for o in feats('water'):
        p = o['properties']; g = o['geometry']
        if g['type'] == 'Point': continue
        c = p.get('class')
        k = 'ocean' if c == 'ocean' else 'pool' if c in ('swimming_pool', 'reflecting_pool') else 'canal' if g['type'].endswith('LineString') else 'water'
        mz = 10 if k == 'ocean' else 15 if k == 'pool' else 13
        yield {'k': k, **(split_names(p) if k == 'water' else {})}, g, mz
write('water', water())

# Land use and land cover: one layer "green" + one "use"
GREEN = {'park': 'park', 'garden': 'garden', 'grass': 'grass', 'meadow': 'grass', 'recreation_ground': 'park',
         'playground': 'garden', 'pitch': 'pitch', 'golf_course': 'park', 'stadium': 'pitch', 'track': 'pitch',
         'grassland': 'grass', 'scrub': 'grass', 'wood': 'wood', 'forest': 'wood', 'shrub': 'grass', 'beach': 'sand', 'cemetery': 'cem'}
USE = {'school': 'edu', 'college': 'edu', 'university': 'edu', 'kindergarten': 'edu', 'schoolyard': 'edu', 'education': 'edu',
       'hospital': 'med', 'clinic': 'med', 'pedestrian': 'plaza', 'plaza': 'plaza', 'construction': 'build', 'brownfield': 'build',
       'commercial': 'shop', 'retail': 'shop', 'industrial': 'work', 'works': 'work'}
def green():
    for nm in ('landuse', 'land'):
        for o in feats(nm):
            p = o['properties']; g = o['geometry']
            if not g['type'].endswith('Polygon'): continue
            c = p.get('class'); k = GREEN.get(c)
            if not k: continue
            yield {'k': k}, g, 15 if k in ('garden', 'pitch') else 13
def use():
    for o in feats('landuse'):
        p = o['properties']; g = o['geometry']; k = USE.get(p.get('class'))
        if not k or not g['type'].endswith('Polygon'): continue
        yield {'k': k}, g, 14
write('green', green()); write('use', use())

# Buildings: height in metres. Known height, else floors x 3.2 m, else an estimate by type
# (kept honest in the app credits: "heights estimated where the data has none").
EST = {'house': 7, 'terrace': 8, 'apartments': 15, 'residential': 13, 'commercial': 14, 'office': 20, 'retail': 8,
       'school': 9, 'college': 12, 'university': 14, 'hotel': 24, 'mosque': 11, 'garage': 4, 'roof': 4}
def bld():
    known = 0
    for o in feats('buildings'):
        p = o['properties']
        if p.get('h'): h = p['h']; known += 1
        elif p.get('f'): h = p['f'] * 3.2; known += 1
        else:
            h = EST.get(p.get('c'))
            if h is None:
                r = zlib.crc32(json.dumps(o['geometry']['coordinates'][0][:2]).encode()) % 100
                h = 6 + (r % 10)  # 6 to 15 m, typical R+1 to R+4
        yield {'h': round(min(max(h, 3), 160), 1)}, o['geometry'], 15
    print('known heights', known)
write('buildings', bld())

# Neighbourhood labels
RANK = {'county': 0, 'localadmin': 0, 'locality': 0, 'macrohood': 1, 'neighborhood': 2, 'microhood': 3}
MZ = {0: 10, 1: 12, 2: 13, 3: 14}
def labels():
    for o in feats('divisions'):
        p = o['properties']; r = RANK.get(p.get('subtype'))
        if r is None or r == 0: continue
        nm = split_names(p)
        if not nm: continue
        yield {'r': r, **nm}, o['geometry'], MZ[r]
write('places', labels())
