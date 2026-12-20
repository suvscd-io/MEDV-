"""Pharmacies for the region from Overture places, by category OR by name (Pharmacie, صيدلية). Usage: python3 places_all.py <out_dir>"""
import json, sys, os, re, concurrent.futures as cf, pyarrow.parquet as pq, shapely
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'map4'))
from rr import RangeFile, list_keys, rowgroups_in
from areas import REGION
OUT = sys.argv[1]; REL = 'release/2026-12-16.0'
NM = re.compile(r'pharmac|صيدلي|فارمس', re.I)
keys = list_keys(f'{REL}/theme=places/type=place/')
def scan(kv):
    k, s = kv; return k, s, rowgroups_in(pq.ParquetFile(RangeFile(k, s)), REGION)
with cf.ThreadPoolExecutor(12) as ex: hits = [h for h in ex.map(scan, keys) if h[2]]
out = open(os.path.join(OUT, 'places2.geojsonl'), 'w'); n = 0; cats = {}
for k, s, rgs in hits:
    pf = pq.ParquetFile(RangeFile(k, s))
    cols = [c for c in ['id', 'geometry', 'bbox', 'names', 'basic_category', 'categories', 'taxonomy', 'confidence', 'addresses', 'operating_status', 'sources'] if c in pf.schema_arrow.names]
    for r in pf.read_row_groups(rgs, columns=cols).to_pylist():
        b = r['bbox']
        if b['xmax'] < REGION[0] or b['xmin'] > REGION[2] or b['ymax'] < REGION[1] or b['ymin'] > REGION[3]: continue
        bc = r.get('basic_category') or ''; tx = json.dumps(r.get('taxonomy') or '', ensure_ascii=False)
        nm = json.dumps(r.get('names') or {}, ensure_ascii=False)
        if not (bc in ('pharmacy', 'drugstore') or 'pharmacy' in tx or NM.search(nm)): continue
        cats[bc] = cats.get(bc, 0) + 1
        g = shapely.from_wkb(r['geometry']); g = g if g.geom_type == 'Point' else g.centroid
        n0 = r.get('names') or {}; c = n0.get('common') or {}
        if isinstance(c, list): c = {a: v for a, v in c}
        ad = ((r.get('addresses') or [{}])[0] or {})
        src = sorted({x.get('dataset') for x in (r.get('sources') or []) if x})
        props = {'id': r['id'], 'name': n0.get('primary'), 'name_fr': c.get('fr'), 'name_ar': c.get('ar'), 'bc': bc, 'conf': round(r.get('confidence') or 0, 2),
                 'status': r.get('operating_status'), 'addr': ad.get('freeform'), 'loc': ad.get('locality'), 'src': src}
        props = {a: v for a, v in props.items() if v not in (None, '', [])}
        out.write(json.dumps({'type': 'Feature', 'properties': props, 'geometry': {'type': 'Point', 'coordinates': [g.x, g.y]}}, ensure_ascii=False) + '\n'); n += 1
print('pharmacy-like places', n, cats)
