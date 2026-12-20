import json, pyarrow.parquet as pq, shapely
from collections import Counter
from rr import *
BB = (-7.652, 33.568, -7.614, 33.604)
keys = dict(list_keys('release/2026-12-16.0/theme=places/type=place/'))
k = [x for x in keys if 'part-00005' in x][0]
f = RangeFile(k, keys[k]); pf = pq.ParquetFile(f)
t = pf.read_row_groups([328, 329], columns=['id', 'geometry', 'bbox', 'names', 'basic_category', 'taxonomy', 'confidence', 'addresses', 'operating_status'])
rows = [r for r in t.to_pylist() if BB[0] <= r['bbox']['xmin'] <= BB[2] and BB[1] <= r['bbox']['ymin'] <= BB[3]]
print(Counter(r['basic_category'] for r in rows).most_common(25))
print('tax sample', rows[0]['taxonomy'])
ph = [r for r in rows if (r['basic_category'] or '') in ('pharmacy', 'drugstore') or 'pharmacy' in json.dumps(r['taxonomy'] or '')]
print(len(ph), Counter(r['basic_category'] for r in ph))
out = []
for r in ph:
    g = shapely.from_wkb(r['geometry']); p = g if g.geom_type == 'Point' else g.centroid
    out.append({'id': r['id'], 'name': (r['names'] or {}).get('primary'), 'lon': round(p.x, 6), 'lat': round(p.y, 6), 'bc': r['basic_category'], 'tax': (r['taxonomy'] or {}).get('primary') if isinstance(r['taxonomy'], dict) else None, 'conf': round(r['confidence'] or 0, 2), 'status': r['operating_status'], 'addr': ((r['addresses'] or [{}])[0] or {}).get('freeform')})
json.dump(out, open('pharmacies_raw.json', 'w'), ensure_ascii=False, indent=0)
for o in sorted(out, key=lambda o: o['name'] or ''): print(o['conf'], o['bc'], o['tax'], o['status'], '|', o['name'], '|', o['addr'])
