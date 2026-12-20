import pickle, pyarrow.parquet as pq, shapely
from rr import *
BB = (-7.665, 33.566, -7.612, 33.608)
out = []
for typ in ['division', 'division_area']:
    keys = list_keys(f'release/2026-12-16.0/theme=divisions/type={typ}/')
    for k, s in keys:
        f = RangeFile(k, s, block=1 << 19); pf = pq.ParquetFile(f)
        g = rowgroups_in(pf, BB)
        if not g: continue
        cols = [c for c in ['id', 'geometry', 'bbox', 'subtype', 'class', 'names', 'population', 'division_id'] if c in pf.schema_arrow.names]
        t = pf.read_row_groups(g, columns=cols)
        for r in t.to_pylist():
            b = r['bbox']
            if b['xmax'] < BB[0] or b['xmin'] > BB[2] or b['ymax'] < BB[1] or b['ymin'] > BB[3]: continue
            if r['subtype'] not in ('neighborhood', 'macrohood', 'microhood', 'locality', 'borough'): continue
            g2 = shapely.from_wkb(r['geometry'])
            nm = r['names'] or {}
            out.append({'typ': typ, 'sub': r['subtype'], 'name': nm.get('primary'), 'common': {k2: v for k2, v in (nm.get('common') or {}).items() if k2 in ('fr', 'en', 'ar')} if isinstance(nm.get('common'), dict) else nm.get('common'), 'pt': (g2.representative_point().x, g2.representative_point().y), 'gt': g2.geom_type})
pickle.dump(out, open('divs.pkl', 'wb'))
for o in out: print(o['typ'], o['sub'], o['name'], o['common'], [round(v, 4) for v in o['pt']], o['gt'])
