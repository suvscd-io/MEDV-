"""Fetch Overture Maps (release 2026-12-16.0) features for central Casablanca into GeoJSON-seq files for tippecanoe."""
import json, sys, concurrent.futures as cf, pyarrow.parquet as pq, shapely
from shapely.geometry import box, mapping
from rr import *
BB = (-7.700, 33.545, -7.575, 33.625)
CLIP = box(*BB)
REL = 'release/2026-12-16.0'
def names(n):
    n = n or {}; c = n.get('common') or {}
    if isinstance(c, list): c = {k: v for k, v in c}
    return {'name': n.get('primary'), 'name_fr': c.get('fr'), 'name_ar': c.get('ar'), 'name_en': c.get('en')}
JOBS = {
 'roads':     ('transportation', 'segment', ['id', 'geometry', 'bbox', 'subtype', 'class', 'subclass', 'names']),
 'landuse':   ('base', 'land_use', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names']),
 'water':     ('base', 'water', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names']),
 'land':      ('base', 'land', ['id', 'geometry', 'bbox', 'subtype', 'class', 'names']),
 'buildings': ('buildings', 'building', ['id', 'geometry', 'bbox', 'subtype', 'class', 'height', 'num_floors']),
 'places':    ('places', 'place', ['id', 'geometry', 'bbox', 'names', 'basic_category', 'taxonomy', 'confidence', 'addresses', 'operating_status']),
 'divisions': ('divisions', 'division', ['id', 'geometry', 'bbox', 'subtype', 'names', 'population']),
}
only = sys.argv[1:] or list(JOBS)
def scan(key, size):
    try:
        f = RangeFile(key, size); pf = pq.ParquetFile(f)
        return key, size, rowgroups_in(pf, BB)
    except Exception as e:
        return key, size, ('ERR', str(e))
for name in only:
    theme, typ, cols = JOBS[name]
    keys = list_keys(f'{REL}/theme={theme}/type={typ}/')
    with cf.ThreadPoolExecutor(12) as ex: hits = [h for h in ex.map(lambda kv: scan(*kv), keys) if h[2]]
    out = open(f'{name}.geojsonl', 'w'); n = 0; byt = 0
    for key, size, rgs in hits:
        if isinstance(rgs, tuple): print('scan error', key, rgs, flush=True); continue
        f = RangeFile(key, size); pf = pq.ParquetFile(f)
        cs = [c for c in cols if c in pf.schema_arrow.names]
        t = pf.read_row_groups(rgs, columns=cs)
        for r in t.to_pylist():
            b = r['bbox']
            if b['xmax'] < BB[0] or b['xmin'] > BB[2] or b['ymax'] < BB[1] or b['ymin'] > BB[3]: continue
            g = shapely.from_wkb(r['geometry'])
            if not g.intersects(CLIP): continue
            if name in ('places',):
                bc = r.get('basic_category') or ''
                tx = json.dumps(r.get('taxonomy') or '')
                if bc not in ('pharmacy', 'drugstore') and 'pharmacy' not in tx: continue
                p = g if g.geom_type == 'Point' else g.centroid
                props = {'id': r['id'], **names(r['names']), 'bc': bc, 'conf': round(r.get('confidence') or 0, 2), 'status': r.get('operating_status'),
                         'addr': ((r.get('addresses') or [{}])[0] or {}).get('freeform')}
                g = p
            elif name == 'divisions':
                if r.get('subtype') not in ('neighborhood', 'macrohood', 'microhood', 'locality', 'county', 'localadmin'): continue
                props = {'id': r['id'], 'subtype': r['subtype'], **names(r['names']), 'pop': r.get('population')}
            elif name == 'buildings':
                props = {'h': r.get('height'), 'f': r.get('num_floors'), 'c': r.get('class')}
            else:
                props = {'subtype': r.get('subtype'), 'class': r.get('class'), **({'subclass': r.get('subclass')} if 'subclass' in r else {}), **names(r.get('names'))}
            if g.geom_type in ('Polygon', 'MultiPolygon', 'LineString', 'MultiLineString') and name != 'buildings':
                g = g.intersection(CLIP.buffer(0.002))
                if g.is_empty: continue
            props = {k: v for k, v in props.items() if v not in (None, '')}
            out.write(json.dumps({'type': 'Feature', 'properties': props, 'geometry': mapping(g)}, ensure_ascii=False) + '\n'); n += 1
        byt += f.bytes
    out.close()
    print(name, len(keys), 'parts', len(hits), 'hit', n, 'features', f'{byt/1e6:.0f}MB', flush=True)
