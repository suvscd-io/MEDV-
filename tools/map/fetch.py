import json, pickle, pyarrow.parquet as pq, shapely
from shapely.geometry import box
from rr import *
BB = (-7.665, 33.566, -7.612, 33.608)
CLIP = box(*BB)
jobs = [('transportation', 'segment', 'part-00041', [3, 8], ['id', 'geometry', 'bbox', 'subtype', 'class', 'subclass', 'names']),
        ('base', 'land_use', 'part-00005', [78], ['id', 'geometry', 'bbox', 'subtype', 'class', 'names']),
        ('base', 'water', 'part-00017', [48], ['id', 'geometry', 'bbox', 'subtype', 'class', 'names']),
        ('base', 'land', 'part-00007', [59], ['id', 'geometry', 'bbox', 'subtype', 'class', 'names']),
        ('buildings', 'building', 'part-00103', [110, 111], ['id', 'geometry', 'bbox', 'subtype', 'class', 'height', 'num_floors'])]
out = {}
for theme, typ, part, rgs, cols in jobs:
    keys = dict(list_keys(f'release/2026-12-16.0/theme={theme}/type={typ}/'))
    k = [x for x in keys if part in x][0]
    f = RangeFile(k, keys[k]); pf = pq.ParquetFile(f)
    cols = [c for c in cols if c in pf.schema_arrow.names]
    t = pf.read_row_groups(rgs, columns=cols)
    feats = []
    for r in t.to_pylist():
        b = r['bbox']
        if b['xmax'] < BB[0] or b['xmin'] > BB[2] or b['ymax'] < BB[1] or b['ymin'] > BB[3]: continue
        g = shapely.from_wkb(r['geometry'])
        if not g.intersects(CLIP): continue
        r = {k2: v for k2, v in r.items() if k2 not in ('geometry', 'bbox')}
        r['geom'] = g
        feats.append(r)
    out[typ] = feats
    print(typ, len(feats), f'{f.bytes/1e6:.1f}MB', flush=True)
pickle.dump(out, open('area.pkl', 'wb'))
from collections import Counter
print(Counter((r.get('subtype'), r.get('class')) for r in out['segment']).most_common(30))
print(Counter((r.get('subtype'), r.get('class')) for r in out['land_use']).most_common(20))
print(Counter((r.get('subtype'), r.get('class')) for r in out['water']).most_common(20))
print(Counter((r.get('subtype'), r.get('class')) for r in out['land']).most_common(20))
