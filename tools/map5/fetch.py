"""MEDV map v5, step 1: fetch Overture Maps (release 2026-12-16.0) for the Casablanca-Settat region.
Region-wide: main roads, rail, water, forests and beaches, town names, pharmacies.
Detail towns (areas.CITIES): every street and path, land use, buildings, neighbourhood names.
Writes GeoJSON-seq files into <out_dir>. Usage: python3 fetch.py <out_dir> [job ...]"""
import json, sys, os, concurrent.futures as cf, pyarrow.parquet as pq, shapely
from shapely.geometry import box, mapping
from shapely.ops import unary_union
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'map4'))
from rr import RangeFile, list_keys, rowgroups_in
from areas import REGION, CITIES
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
REL = 'release/2026-12-16.0'
RCLIP = box(*REGION)
CBOX = {k: box(*b) for k, b in CITIES.items()}
CALL = unary_union(list(CBOX.values()))
MAIN = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified'}
def names(n):
    n = n or {}; c = n.get('common') or {}
    if isinstance(c, list): c = {k: v for k, v in c}
    return {'name': n.get('primary'), 'name_fr': c.get('fr'), 'name_ar': c.get('ar'), 'name_en': c.get('en')}
# job: (theme, type, columns, search boxes)
JOBS = {
 'roads':     ('transportation', 'segment', ['id', 'geometry', 'bbox', 'subtype', 'class', 'subclass', 'names'], [REGION]),
 'water':     ('base', 'water', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names'], [REGION]),
 'land':      ('base', 'land', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names'], [REGION]),
 'landuse':   ('base', 'land_use', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names'], list(CITIES.values())),
 'buildings': ('buildings', 'building', ['id', 'geometry', 'bbox', 'subtype', 'class', 'height', 'num_floors'], list(CITIES.values())),
 'places':    ('places', 'place', ['id', 'geometry', 'bbox', 'names', 'basic_category', 'taxonomy', 'confidence', 'addresses', 'operating_status'], [REGION]),
 'divisions': ('divisions', 'division', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names', 'population', 'country'], [REGION]),
}
only = sys.argv[2:] or list(JOBS)
def touches(b, bb): return not (b['xmax'] < bb[0] or b['xmin'] > bb[2] or b['ymax'] < bb[1] or b['ymin'] > bb[3])
def scan(key, size, boxes):
    try:
        pf = pq.ParquetFile(RangeFile(key, size)); rg = set()
        for bb in boxes: rg.update(rowgroups_in(pf, bb))
        return key, size, sorted(rg)
    except Exception as e:
        return key, size, ('ERR', str(e))
def city_of(g):
    for k, b in CBOX.items():
        if g.intersects(b): return k
    return None
for name in only:
    theme, typ, cols, boxes = JOBS[name]
    keys = list_keys(f'{REL}/theme={theme}/type={typ}/')
    with cf.ThreadPoolExecutor(12) as ex: hits = [h for h in ex.map(lambda kv: scan(*kv, boxes), keys) if h[2]]
    out = open(os.path.join(OUT, f'{name}.geojsonl'), 'w'); n = 0; byt = 0
    for key, size, rgs in hits:
        if isinstance(rgs, tuple): print('scan error', key, rgs, flush=True); continue
        f = RangeFile(key, size); pf = pq.ParquetFile(f)
        cs = [c for c in cols if c in pf.schema_arrow.names]
        for rg in rgs:
            for r in pf.read_row_group(rg, columns=cs).to_pylist():
                b = r['bbox']
                if not any(touches(b, bb) for bb in boxes): continue
                g = shapely.from_wkb(r['geometry'])
                if not g.intersects(RCLIP): continue
                if name == 'roads':
                    sub, cl = r.get('subtype'), r.get('class')
                    incity = g.intersects(CALL)
                    if sub == 'water': continue
                    main = (sub == 'road' and cl in MAIN) or (sub == 'rail' and cl == 'standard_gauge')
                    if not main and not incity: continue
                    props = {'id': r['id'], 'subtype': sub, 'class': cl, **({'subclass': r['subclass']} if r.get('subclass') else {}), **names(r.get('names'))}
                elif name == 'places':
                    bc = r.get('basic_category') or ''
                    tx = json.dumps(r.get('taxonomy') or '')
                    if bc not in ('pharmacy', 'drugstore') and 'pharmacy' not in tx: continue
                    g = g if g.geom_type == 'Point' else g.centroid
                    props = {'id': r['id'], **names(r['names']), 'bc': bc, 'conf': round(r.get('confidence') or 0, 2), 'status': r.get('operating_status'),
                             'addr': ((r.get('addresses') or [{}])[0] or {}).get('freeform'), 'loc': ((r.get('addresses') or [{}])[0] or {}).get('locality')}
                elif name == 'divisions':
                    st = r.get('subtype')
                    if r.get('country') not in (None, 'MA'): continue
                    if st in ('locality', 'localadmin', 'county', 'region'):
                        pass
                    elif st in ('neighborhood', 'macrohood', 'microhood'):
                        if not g.intersects(CALL): continue
                    else: continue
                    props = {'id': r['id'], 'subtype': st, 'class': r.get('class'), **names(r['names']), 'pop': r.get('population')}
                elif name == 'buildings':
                    if not g.intersects(CALL): continue
                    props = {'h': r.get('height'), 'f': r.get('num_floors'), 'c': r.get('class')}
                elif name == 'landuse':
                    if not g.intersects(CALL): continue
                    props = {'subtype': r.get('subtype'), 'class': r.get('class'), **names(r.get('names'))}
                else:
                    props = {'subtype': r.get('subtype'), 'class': r.get('class'), **names(r.get('names'))}
                if g.geom_type in ('Polygon', 'MultiPolygon', 'LineString', 'MultiLineString') and name not in ('buildings',):
                    if not RCLIP.contains(g):
                        g = g.intersection(RCLIP.buffer(0.01))
                        if g.is_empty: continue
                props = {k: v for k, v in props.items() if v not in (None, '')}
                out.write(json.dumps({'type': 'Feature', 'properties': props, 'geometry': mapping(g)}, ensure_ascii=False) + '\n'); n += 1
        byt += f.bytes
    out.close()
    print(name, len(keys), 'parts', len(hits), 'hit', n, 'features', f'{byt/1e6:.0f}MB', flush=True)
