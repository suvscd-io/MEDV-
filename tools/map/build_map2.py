import pickle, json, math, re, heapq
import shapely
from shapely.geometry import box, Point, LineString
exec(open('build_map.py').read().split("L = {}")[0])  # reuse frame, projection and encoders
A2 = pickle.load(open('layers.pkl', 'rb'))
AR = re.compile(r'[\u0600-\u06FF]')
def split_name(n):
    if not n: return None
    lat = ' '.join(w for w in n.split() if not AR.search(w)).strip()
    ar = ' '.join(w for w in n.split() if AR.search(w) or (re.fullmatch(r'\d+', w) and AR.search(n.split(w, 1)[1] if w in n else ''))).strip()
    if not AR.search(n): ar = ''
    return {'fr': lat or None, 'ar': ar or None}

# ---------- Walking graph ----------
WALK = {'primary', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified', 'service', 'pedestrian', 'footway', 'steps', 'path', 'cycleway', 'track', 'unknown'}
G = {}; XY = {}; EN = {}
def nid(x, y): k = (round(x, 1), round(y, 1)); XY[k] = (x, y); return k
for r in A['segment']:
    if r['subtype'] != 'road' or r['class'] not in WALK: continue
    g = P(r['geom'])
    nm = split_name((r.get('names') or {}).get('primary'))
    for l in getattr(g, 'geoms', [g]):
        c = list(l.coords)
        for (ax, ay), (bx, by) in zip(c, c[1:]):
            a, b = nid(ax, ay), nid(bx, by)
            if a == b: continue
            d = math.hypot(bx - ax, by - ay) * (1.15 if r['class'] in ('primary', 'secondary') else 1.0)
            G.setdefault(a, []).append((b, d)); G.setdefault(b, []).append((a, d))
            EN[(a, b)] = EN[(b, a)] = (nm, r['class'])
print('graph nodes', len(G))
# keep the biggest connected part
comp = {}; best = None
for s in G:
    if s in comp: continue
    stack = [s]; comp[s] = s; n = 0
    while stack:
        u = stack.pop(); n += 1
        for v, _ in G[u]:
            if v not in comp: comp[v] = s; stack.append(v)
    if not best or n > best[1]: best = (s, n)
MAIN = {k for k, c in comp.items() if c == best[0]}
print('main component', len(MAIN))
inside = lambda k: 0 <= XY[k][0] <= W and 0 <= XY[k][1] <= H
def nearest(x, y, test=lambda k: True):
    return min((k for k in MAIN if inside(k) and test(k)), key=lambda k: (XY[k][0] - x) ** 2 + (XY[k][1] - y) ** 2)
def dijkstra(src):
    dist = {src: 0}; prev = {}; pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]: continue
        for v, w in G[u]:
            nd = d + w
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    return dist, prev
def path_to(prev, src, dst):
    p = [dst]
    while p[-1] != src: p.append(prev[p[-1]])
    return p[::-1]
def real_len(p): return sum(math.hypot(XY[b][0] - XY[a][0], XY[b][1] - XY[a][1]) for a, b in zip(p, p[1:]))


# ---------- Real pharmacies (open data), only real pharmacies, plausible addresses ----------
bad_addr = re.compile(r'targuist|hay el farah|jnane californie', re.I)
ph = []
for p in PH:
    n = (p['name'] or '').strip()
    low = n.lower()
    if not re.search(r'pharmac(ie|y)|صيدلية', n, re.I) or re.match(r'para', low): continue
    if 'parapharm' in low and not re.search(r'(^|\s)pharmacie(\s|$)', low): continue
    if p['conf'] < 0.3 or bad_addr.search(p['addr'] or '') or 'Magazine' in n: continue
    x, y = proj(p['lon'], p['lat'])
    if not (40 < x < W - 40 and 40 < y < H - 40): continue
    n = n[0].upper() + n[1:]
    ph.append({'id': 'p' + str(len(ph)), 'name': n, 'addr': (p['addr'] or '').replace('\\n', ' ').strip(), 'x': round(x), 'y': round(y), 'lat': p['lat'], 'lon': p['lon']})
yx, yy = proj(-7.6367, 33.5836)
YOU = nearest(yx, yy, lambda k: any(EN[(k, v)][1] in ('residential', 'tertiary') for v, _ in G[k]) and all(math.hypot(XY[k][0] - p['x'], XY[k][1] - p['y']) > 170 for p in ph))
dist, prev = dijkstra(YOU)
print('you', XY[YOU], unproj(*XY[YOU]))
for p in ph:
    k = nearest(p['x'], p['y']); p['m'] = round(dist.get(k, 0) + math.hypot(p['x'] - XY[k][0], p['y'] - XY[k][1]))
ph.sort(key=lambda p: p['m'])
print(len(ph), 'pharmacies:', [(p['name'], p['m']) for p in ph])

# ---------- Example places for the demo: never on a real pharmacy ----------
def far_from_ph(k, r=90): return all(math.hypot(XY[k][0] - p['x'], XY[k][1] - p['y']) > r for p in ph)
green = shapely.from_wkt(shapely.to_wkt(shapely.MultiPolygon())) 
def bearing(k): return (math.degrees(math.atan2(XY[k][0] - XY[YOU][0], -(XY[k][1] - XY[YOU][1]))) + 360) % 360
def pick(target, sector, used):
    cands = [k for k in MAIN if inside(k) and k in dist and abs(dist[k] - target) < 40 and far_from_ph(k)
             and any(EN[(k, v)][1] in ('residential', 'tertiary', 'secondary') for v, _ in G[k])
             and all(math.hypot(XY[k][0] - XY[u][0], XY[k][1] - XY[u][1]) > 250 for u in used)]
    lo, hi = sector
    sec = [k for k in cands if (lo <= bearing(k) <= hi if lo < hi else bearing(k) >= lo or bearing(k) <= hi)]
    pool = sec or cands
    return min(pool, key=lambda k: abs(dist[k] - target))
used = []
SPEC = [('a', 450, (20, 100)), ('b', 900, (250, 330)), ('c', 1200, (130, 210)), ('d', 1300, (200, 280)), ('e', 2100, (330, 40))]
places = {}
for pid, target, sec in SPEC:
    k = pick(target, sec, used); used.append(k)
    route = path_to(prev, YOU, k)
    places[pid] = {'node': k, 'route': route}

def steps_of(route):
    # Street names along the route and the turns between them.
    names = []
    for a, b in zip(route, route[1:]):
        nm, cls = EN[(a, b)]
        key = (nm or {}).get('fr') or ''
        seglen = math.hypot(XY[b][0] - XY[a][0], XY[b][1] - XY[a][1])
        if names and names[-1]['key'] == key: names[-1]['len'] += seglen; names[-1]['end'] = b
        else: names.append({'key': key, 'nm': nm, 'len': seglen, 'start': a, 'end': b, 'prev': route[max(0, route.index(a) - 1)]})
    # merge tiny unnamed bits into neighbours
    merged = []
    for s in names:
        if merged and (s['len'] < 25):
            merged[-1]['len'] += s['len']; merged[-1]['end'] = s['end']; continue
        merged.append(s)
    out = []
    for i, s in enumerate(merged):
        turn = None
        if i > 0:
            a = merged[i - 1]
            ia = route.index(s['start'])
            p0 = XY[route[max(0, ia - 3)]]; p1 = XY[s['start']]; p2 = XY[route[min(len(route) - 1, ia + 3)]]
            cross = (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0])
            ang = math.degrees(math.atan2(cross, (p1[0] - p0[0]) * (p2[0] - p1[0]) + (p1[1] - p0[1]) * (p2[1] - p1[1])))
            turn = 'S' if abs(ang) < 30 else ('R' if ang > 0 else 'L')  # y grows downward, so a positive cross is a right turn
        out.append({'fr': (s['nm'] or {}).get('fr'), 'ar': (s['nm'] or {}).get('ar'), 'len': round(s['len']), 'turn': turn})
    return out

def route_d(route):
    ls = LineString([XY[k] for k in route]).simplify(1.0)
    return enc_line(ls.coords).replace(' -', '-')
OUT = {'w': W, 'h': H, 'lon0': LON_MIN, 'lat0': LAT_MAX, 'kx': KX, 'ky': KY, 'you': [round(XY[YOU][0]), round(XY[YOU][1])], 'places': {}, 'pharmacies': ph}
for pid, v in places.items():
    k = v['node']; x, y = XY[k]; lon, lat = unproj(x, y); L_ = real_len(v['route'])
    st = steps_of(v['route'])
    OUT['places'][pid] = {'x': round(x), 'y': round(y), 'lat': round(lat, 6), 'lon': round(lon, 6), 'm': int(round(L_ / 10) * 10), 'walk': max(1, round(L_ / 78)), 'route': route_d(v['route']), 'steps': st}
    print(pid, round(L_), 'm', round(bearing(k)), 'deg', [(s['fr'], s['len'], s['turn']) for s in st])
json.dump(OUT, open('places.json', 'w'), ensure_ascii=False)
