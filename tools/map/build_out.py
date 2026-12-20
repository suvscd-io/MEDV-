import pickle, json, math, re
exec(open('build_map2.py').read())
LY = pickle.load(open('layers.pkl', 'rb'))['L']
def clean_steps(st):
    out = []
    for s in st:
        if out and (s['fr'] is None and s['len'] < 70):
            out[-1]['len'] += s['len']; continue
        if out and s['fr'] and s['fr'] == out[-1]['fr']:
            out[-1]['len'] += s['len']; continue
        if out and s['turn'] == 'S' and (s['fr'] is None or s['len'] < 60):
            out[-1]['len'] += s['len']; continue
        out.append(dict(s))
    return [{'t': s['turn'] if s['turn'] in ('L', 'R') else (None if i == 0 else 'S'), 'fr': s['fr'], 'ar': s['ar'], 'm': int(round(s['len'] / 10) * 10)} for i, s in enumerate(out)]
for pid, v in OUT['places'].items():
    v['steps'] = clean_steps(v['steps'])
    print(pid, v['m'], v['walk'], [(s['t'], s['fr'], s['m']) for s in v['steps']])
# Labels: neighbourhoods and landmarks from open data, ocean
def lab(lon, lat, fr, en, ar, k, z):
    x, y = proj(lon, lat)
    if 30 < x < W - 30 and 30 < y < H - 30: return {'x': round(x), 'y': round(y), 'n': [fr, en, ar], 'k': k, 'z': z}
HOODS = {'Maârif': ('Maârif', 'المعاريف', 0), 'Gauthier': ('Gauthier', 'غوتيي', 0), 'Bourgogne': ('Bourgogne', 'بورغون', 0), 'Palmiers': ('Palmiers', 'النخيل', 1), 'Val Fleuri': ('Val Fleuri', 'ڤال فلوري', 1), 'Derb Ghallef': ('Derb Ghallef', 'درب غلف', 0), 'Les Hôpitaux': ('Les Hôpitaux', 'المستشفيات', 1), 'Ancienne Medina': ('Old Medina', 'المدينة القديمة', 0), 'El Hank': ('El Hank', 'العنق', 1), 'Les Princesses': ('Les Princesses', 'الأميرات', 1), 'Triangle d\'Or': ("Triangle d'Or", 'المثلث الذهبي', 1), 'Beauséjour': ('Beauséjour', 'بوسيجور', 1)}
labels = []
seen = set()
for d in D:
    nm = (d['name'] or '').split(' ')
    name = d['name']
    for key, (en, ar, z) in HOODS.items():
        if name and name.startswith(key) and key not in seen and d['sub'] in ('microhood', 'neighborhood'):
            if key == 'Maârif' and 'Extension' in name: continue
            fr = 'Ancienne Médina' if key == 'Ancienne Medina' else key
            l = lab(d['pt'][0], d['pt'][1], fr, en if key != 'Maârif' else 'Maârif', ar, 'hood', z)
            if l: labels.append(l); seen.add(key)
LAND = [(-7.6233, 33.5882, 'Parc de la Ligue Arabe', 'Arab League Park', 'حديقة الجامعة العربية', 'park', 0),
        (-7.6468, 33.5828, 'Stade Mohammed V', 'Mohammed V Stadium', 'ملعب محمد الخامس', 'poi', 1),
        (-7.6194, 33.5793, 'CHU Ibn Rochd', 'Ibn Rochd Hospital', 'مستشفى ابن رشد', 'poi', 1)]
for lon, lat, fr, en, ar, k, z in LAND:
    l = lab(lon, lat, fr, en, ar, k, z)
    if l: labels.append(l)
import shapely
from shapely.geometry import box
o = [r for r in A['water'] if r['subtype'] == 'ocean'][0]['geom'].intersection(FRAME)
if not o.is_empty:
    rp = o.representative_point(); labels.append(lab(rp.x, rp.y, 'Océan Atlantique', 'Atlantic Ocean', 'المحيط الأطلسي', 'sea', 0))
labels = [l for l in labels if l]
pts = [(p['x'], p['y']) for p in OUT['pharmacies']] + [(v['x'], v['y']) for v in OUT['places'].values()] + [tuple(OUT['you'])]
for l in labels:
    for _ in range(6):
        hit = [q for q in pts if abs(q[0] - l['x']) < 120 and abs(q[1] - l['y']) < 45]
        if not hit: break
        l['y'] -= 55
print(len(labels), [l['n'][0] for l in labels])
OUT['labels'] = labels
OUT['layers'] = LY
OUT['source'] = 'Overture Maps Foundation, release 2026-12-16.0 (streets and land from OpenStreetMap contributors, ODbL; places from Meta and Microsoft, CDLA Permissive 2.0)'
js = '// Central Casablanca, built from open map data. Do not edit by hand: tools/map/build_out.py makes this file.\n' \
     '// Streets, parks and coast: OpenStreetMap contributors (ODbL), through Overture Maps. Pharmacies: Overture Maps places (CDLA Permissive 2.0).\n' \
     'export const MAPD = ' + json.dumps(OUT, ensure_ascii=False, separators=(',', ':')) + ';\n'
open('/mnt/project-files/medv-app/js/mapdata.js', 'w').write(js)
print('mapdata.js', len(js.encode()) / 1000, 'KB')
