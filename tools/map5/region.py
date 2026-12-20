"""Find the Casablanca-Settat region outline in Overture Maps (release 2026-12-16.0, divisions theme).
Writes region.geojson (outline) and prints its bounding box. Usage: python3 region.py <out_dir>"""
import json, sys, os, concurrent.futures as cf, pyarrow.parquet as pq, shapely
from shapely.geometry import mapping
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'map4'))
from rr import RangeFile, list_keys, rowgroups_in
OUT = sys.argv[1]
REL = 'release/2026-12-16.0'
BB = (-9.6, 31.8, -6.4, 34.1)  # wide search box around the region
keys = list_keys(f'{REL}/theme=divisions/type=division_area/')
def scan(kv):
    k, s = kv; pf = pq.ParquetFile(RangeFile(k, s)); return k, s, rowgroups_in(pf, BB)
with cf.ThreadPoolExecutor(8) as ex: hits = [h for h in ex.map(scan, keys) if h[2]]
found = []
for k, s, rgs in hits:
    pf = pq.ParquetFile(RangeFile(k, s))
    cols = [c for c in ['id', 'geometry', 'bbox', 'subtype', 'class', 'names', 'country', 'region'] if c in pf.schema_arrow.names]
    for r in pf.read_row_groups(rgs, columns=cols).to_pylist():
        if r.get('country') != 'MA' or r.get('subtype') not in ('region', 'county'): continue
        b = r['bbox']
        if b['xmax'] < BB[0] or b['xmin'] > BB[2] or b['ymax'] < BB[1] or b['ymin'] > BB[3]: continue
        nm = (r.get('names') or {}).get('primary')
        found.append((r['subtype'], nm, r.get('region'), b))
        if r['subtype'] == 'region' and nm and 'casablanca' in nm.lower():
            g = shapely.from_wkb(r['geometry'])
            with open(os.path.join(OUT, 'region.geojson'), 'w') as f:
                json.dump({'type': 'Feature', 'properties': {'name': nm}, 'geometry': mapping(g)}, f)
            print('REGION', nm, g.bounds, g.geom_type)
for x in sorted(found, key=lambda x: (x[0], str(x[1]))): print(x[0], x[1], x[2], {k: round(v, 3) for k, v in x[3].items()})
