// MEDV map engine (v5). MapLibre GL JS 5 (BSD-3-Clause) draws MEDV's own vector tiles, made from open data:
// streets, buildings, parks and sea from OpenStreetMap contributors (ODbL) through Overture Maps.
// Two tile sets: the whole Casablanca-Settat region (main roads, water, forests, towns) and 8 towns in full detail.
// Map styles, markers, routes, the walking network on the phone and the walking simulation are MEDV's own.
import { MAPD } from './mapdata.js';
import { heart } from './kit.js';
import { DEMO as IS_DEMO } from './mode.js';
import { REAL_MACHINES } from './machines.js';

// The real app shows only the real machines (js/machines.js); the demo shows its example machines
const real = () => Object.fromEntries(REAL_MACHINES.filter(m => m && m.id && isFinite(m.lon) && isFinite(m.lat))
  .map(m => [m.id, { ...m, kind: 'm', street: m.street || { fr: '', ar: '' }, area: m.area || null, sells: m.sells || [], pay: m.pay || ['card', 'cash'] }]));
export const YOU = MAPD.you, PLACES = IS_DEMO ? MAPD.places : real(), PHARMA = MAPD.pharmacies, REGION = MAPD.region;
const IDS = Object.keys(PLACES);
export const MACHINES = IDS.filter(k => PLACES[k].kind === 'm');
// The towns drawn in full detail (see tools/map5/areas.py). Town names are place names, in French and Arabic.
export const TOWNS = [
  ['casablanca', -7.6192, 33.5893, 12.4, 'Casablanca', 'الدار البيضاء'], ['mohammedia', -7.3870, 33.6890, 13.4, 'Mohammédia', 'المحمدية'],
  ['eljadida', -8.5040, 33.2440, 13.2, 'El Jadida', 'الجديدة'], ['settat', -7.6210, 33.0000, 13.4, 'Settat', 'سطات'],
  ['berrechid', -7.5860, 33.2650, 13.4, 'Berrechid', 'برشيد'], ['benslimane', -7.1230, 33.6150, 13.8, 'Benslimane', 'ابن سليمان'],
  ['sidibennour', -8.4290, 32.6510, 13.8, 'Sidi Bennour', 'سيدي بنور'], ['bouznika', -7.1550, 33.7890, 13.8, 'Bouznika', 'بوزنيقة']
].map(([id, lon, lat, z, fr, ar]) => ({ id, c: [lon, lat], z, fr, ar }));
const ML = () => window.maplibregl;
const R = 6371008.8, rad = d => d * Math.PI / 180;
export const meters = (a, b) => {
  const p1 = rad(a[1]), p2 = rad(b[1]), dp = p2 - p1, dl = rad(b[0] - a[0]);
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const bearing = (a, b) => {
  const p1 = rad(a[1]), p2 = rad(b[1]), dl = rad(b[0] - a[0]);
  return (Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * 180 / Math.PI + 360) % 360;
};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const placeLL = id => PLACES[id] ? [PLACES[id].lon, PLACES[id].lat] : null;
export const gmaps = (lat, lon, mode = 'walking') => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=${mode}`;
export const inRegion = ll => ll[0] >= REGION[0] - 0.02 && ll[0] <= REGION[2] + 0.02 && ll[1] >= REGION[1] - 0.02 && ll[1] <= REGION[3] + 0.02;

/* ---------- Where you are ----------
   The app uses only your real position, and only after you agree; until then there is no position at all
   (no dot, no distance, no route). Your position stays on this phone: MEDV never sends it anywhere.
   Only the demo (/demo/), shown on a computer (900 px and wider, used for filming), starts at the example point, labelled as such. */
const FAR = 3000; // straight line in metres: past this, the app offers Google Maps instead of a walk
export const GOOD_ACC = 60, FIX_WAIT = 10000; // a route waits up to FIX_WAIT ms for a fix this precise (metres)
export const presenting = () => innerWidth >= 900;
/** The example point is used: only in the demo, on a computer */
export const example = () => IS_DEMO && presenting();
const pos = { ll: example() ? YOU.slice() : null, live: false, acc: 0, hd: null, watch: 0, last: null, err: null };
export const here = () => pos.ll, known = () => !!pos.ll, isLive = () => pos.live, accuracy = () => pos.live ? pos.acc : 0;
/** A position search is running (asked, no fix yet) */
export const locating = () => !!pos.watch && !pos.live;
/** Why the last position request failed: 'denied', 'none', or null */
export const posError = () => pos.err;
const subs = new Set();
/** Called when the position changes enough to change distances (or when it switches between example and real) */
export const onHere = f => { subs.add(f); return () => subs.delete(f); };
const DEMO = {};
for (const [id, p] of Object.entries(PLACES)) if (p.route) DEMO[id] = { route: p.route, steps: p.steps, m: p.m, walk: p.walk };
// Route geometry with distances along it, for drawing and for the walk
function prepRoute(p) {
  const c = p.route, acc = [0];
  for (let i = 1; i < c.length; i++) acc.push(acc[i - 1] + meters(c[i - 1], c[i]));
  p.acc = acc; p.len = acc[acc.length - 1];
  p.steps.forEach(s => { s.at = acc[Math.min(s.i, acc.length - 1)]; });
}
function refresh(quiet) {
  const h = pos.ll;
  for (const [id, p] of Object.entries(PLACES)) {
    if (!h) { Object.assign(p, { line: null, far: false, m: null, walk: null, est: false, route: null, steps: [], from: null, acc: null, len: 0 }); continue; }
    const line = meters(h, [p.lon, p.lat]), d0 = DEMO[id];
    p.line = line; p.far = line > FAR;
    if (!pos.live && d0) { Object.assign(p, d0, { est: false, from: 'demo' }); prepRoute(p); continue; }
    p.m = Math.round(line * 1.3 / 10) * 10; p.walk = Math.max(1, Math.ceil(p.m / 75)); p.est = true;
    p.route = null; p.steps = []; p.from = null; p.acc = null; p.len = 0;
  }
  for (const x of PHARMA) x.m = h ? Math.round(meters(h, [x.lon, x.lat]) / 10) * 10 : null;
  if (h) PHARMA.sort((a, b) => a.m - b.m);
  if (!quiet) { relabel(); notify(); }
}
const notify = () => subs.forEach(f => { try { f(); } catch (e) { console.warn(e); } });
refresh(true);
/** A real pharmacy as a destination (walking route, live walk, arrival), kept in PLACES under its own id. Never a machine. */
export function dest(id) {
  if (PLACES[id]) return PLACES[id];
  const x = PHARMA.find(q => q.id === id); if (!x) return null;
  PLACES[id] = { kind: 'p', lon: x.lon, lat: x.lat, name: x.name, street: { fr: x.addr || x.name, ar: null }, area: null };
  refresh(true);
  return PLACES[id];
}
/** Places of these ids, nearest first (in data order while the position is not known). On the flat fallback sketch, only the places it draws. */
export const nearest = (ids, n = 99) => ids.filter(id => !sk || DEMO[id]).sort((a, b) => (PLACES[a].m ?? 0) - (PLACES[b].m ?? 0)).slice(0, n);
/** The town (id in TOWNS) a place belongs to: the nearest town centre */
export const townOf = id => { const ll = placeLL(id); let best = TOWNS[0], bd = Infinity; for (const w of TOWNS) { const d = meters(ll, w.c); if (d < bd) { bd = d; best = w; } } return best.id; };
export const machinesIn = town => MACHINES.filter(id => townOf(id) === town);
/** The machine the home screen leads to */
export const heroId = () => {
  if (IS_DEMO) return pos.live ? nearest(MACHINES, 1)[0] : 'a';
  // The real app: a real machine within walking distance, else the nearest real pharmacy
  if (!pos.ll) return null;
  const m = nearest(MACHINES, 1)[0];
  if (m && !PLACES[m].far) return m;
  return PHARMA[0] ? dest(PHARMA[0].id) && PHARMA[0].id : m ?? null;
};

/* ---------- Tiles and glyphs: packed files read with fetch (works offline and in sandboxed frames) ---------- */
// The claude.ai preview serves only text and media files, so its copy (tools/build_preview.py) ships these
// binary files as base64 inside small JSON files and sets this to true.
const BIN_AS_JSON = false;
const b64 = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer; const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
const getBin = url => BIN_AS_JSON
  ? fetch(url.replace(/\.(bin|pbf)$/, '.json')).then(r => r.ok ? r.json() : null).then(j => j ? b64(j.b64) : null)
  : fetch(url).then(r => r.ok ? r.arrayBuffer() : null);
const packs = new Map();
// Region tiles (r): r.bin = zooms 6 to 10, r9-x-y.bin = zooms 11 and 12. Detail tiles (t): d10-x-y.bin = zooms 12 and 13, d13-x-y.bin = zooms 14 and 15.
const packOf = (src, z, x, y) => src === 'r' ? (z <= 10 ? 'r' : `r9-${x >> (z - 9)}-${y >> (z - 9)}`)
  : z <= 13 ? `d10-${x >> (z - 10)}-${y >> (z - 10)}` : `d13-${x >> (z - 13)}-${y >> (z - 13)}`;
let tindex = null; // the list of tile files that exist, so the map never asks for a missing one
const tileIndex = () => tindex || (tindex = fetch('map/t/index.json').then(r => r.ok ? r.json() : null).then(l => l ? new Set(l) : null).catch(() => { tindex = null; return null; }));
function pack(name) {
  if (!packs.has(name)) packs.set(name, getBin(`map/t/${name}.bin`).then(buf => {
    const idx = new Map();
    if (buf) {
      const dv = new DataView(buf), n = dv.getUint32(0, true);
      for (let i = 0; i < n; i++) {
        const o = 4 + i * 13;
        idx.set(`${dv.getUint8(o)}/${dv.getUint16(o + 1, true)}/${dv.getUint16(o + 3, true)}`, [dv.getUint32(o + 5, true), dv.getUint32(o + 9, true)]);
      }
    }
    return { buf, idx };
  }).catch(() => { packs.delete(name); return { buf: null, idx: new Map() }; }));
  return packs.get(name);
}
const inflate = u8 => (u8[0] !== 0x1f || u8[1] !== 0x8b) ? Promise.resolve(u8.slice().buffer)
  : new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const GLYPH_DIR = { 'Readex Pro Regular': 'rp400', 'Readex Pro Medium': 'rp500', 'Noto Sans Medium': 'noto500' };
const GLYPH_HAVE = { rp400: '0 256 512 768 8192', rp500: '0 256 512 768 8192', noto500: '0 256 512 768 1536 1792 8192 64256 64512 64768 65024' };
let protoOn = false;
function protocol() {
  if (protoOn) return; protoOn = true;
  ML().addProtocol('medv', async p => {
    let m = /^medv:\/\/([rt])\/(\d+)\/(\d+)\/(\d+)/.exec(p.url);
    if (m) {
      const [z, x, y] = m.slice(2).map(Number), name = packOf(m[1], z, x, y), have = await tileIndex();
      if (have && !have.has(name)) return { data: new ArrayBuffer(0) };
      const pk = await pack(name), e = pk.idx.get(`${z}/${x}/${y}`);
      return { data: e ? await inflate(new Uint8Array(pk.buf, e[0], e[1])) : new ArrayBuffer(0) };
    }
    m = /^medv:\/\/g\/([^/]+)\/(\d+)-(\d+)\.pbf/.exec(p.url);
    if (m) {
      const dir = GLYPH_DIR[decodeURIComponent(m[1]).split(',')[0]] || 'noto500';
      if (!GLYPH_HAVE[dir].split(' ').includes(m[2])) return { data: new ArrayBuffer(0) };
      const buf = await getBin(`map/glyphs/${dir}/${m[2]}-${m[3]}.pbf`).catch(() => null);
      return { data: buf || new ArrayBuffer(0) };
    }
    throw new Error('MEDV map: unknown resource');
  });
}

/* ---------- MEDV map styles: day and night ---------- */
const PAL = {
  light: {
    land: '#F2F0EB', green: '#DDE9D2', green2: '#D2E4C6', wood: '#CFE1C1', sand: '#EEE5D0', cem: '#DCE3D4',
    edu: '#EBE8F0', med: '#F6E4E6', plaza: '#EAE8E2', shop: '#EFEAE3', build: '#EBE8E2', work: '#EAE8E4',
    water: '#C5DAEA', shore: '#B4CCE0', road: '#FFFFFF', roadC: '#DAD6CC', major: '#FFFFFF', majorC: '#CFC9BD',
    hw: '#FFE5E8', hwC: '#F0BCC3', path: '#CFC9BE', rail: '#BDB9B1', b1: '#F3F1EC', b2: '#EEEBE6', b3: '#E6E3DE',
    label: '#5B5D74', halo: 'rgba(255,255,255,.94)', hood: '#7F8197', waterLabel: '#6E93B5', town: '#2A2D4E',
    ph: '#0E1133', phRing: '#FFFFFF', route: '#FF4658', route0: '#FF8C98', routeC: '#FFFFFF', walked: '#B9B7C6',
    mask: 'rgba(14,17,51,.07)', edge: '#8E8BA6', you: '#4C5BFF',
    sky: '#E6EEF7', horizon: '#F5F1EA', fog: '#F2F0EB'
  },
  dark: {
    land: '#0B0D21', green: '#0D1A20', green2: '#0F1D23', wood: '#0D1C21', sand: '#16162A', cem: '#0F1A21',
    edu: '#10122C', med: '#1A1230', plaza: '#11142E', shop: '#12142F', build: '#10122D', work: '#0F112A',
    water: '#05071A', shore: '#1A1E44', road: '#1E2246', roadC: '#0B0D21', major: '#2B305E', majorC: '#0B0D21',
    hw: '#3E2B52', hwC: '#0B0D21', path: '#262A50', rail: '#272B4E', b1: '#151A3B', b2: '#181E44', b3: '#1E2552',
    label: '#9296BE', halo: 'rgba(11,13,33,.92)', hood: '#7378A3', waterLabel: '#4A6894', town: '#D9DBF2',
    ph: '#F3F4FA', phRing: '#0B0D21', route: '#FF5566', route0: '#FF9AA5', routeC: '#0B0D21', walked: '#3A3E66',
    mask: 'rgba(0,0,0,.34)', edge: '#4C507E', you: '#6B78FF',
    sky: '#090B20', horizon: '#241A48', fog: '#0B0D21'
  }
};
const Z = (...s) => ['interpolate', ['exponential', 1.55], ['zoom'], ...s];
let routeData = { type: 'FeatureCollection', features: [] }, accData = { type: 'FeatureCollection', features: [] };
const phData = () => ({ type: 'FeatureCollection', features: PHARMA.map((p, i) => ({ type: 'Feature', id: i, properties: { id: p.id, n: p.name }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } })) });
const OCEAN = { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-7.6585, 33.6165] } };
const OCEAN_NAME = { fr: 'Océan Atlantique', en: 'Atlantic Ocean', ar: 'المحيط الأطلسي' };
let gradP = 1, walkedP = 0, rtlOK = false;
// Lite mode for slow phones: flat buildings, lower tilt, no slow orbit, fewer pixels. Decided once, then remembered.
const Q = new URLSearchParams(location.search);
let lite = Q.get('lite') === '1' || (Q.get('lite') !== '0' && (localStorage.getItem('medv4lite') === '1' || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2)));
export const isLite = () => lite;
const caseGrad = c => gradP >= 1 ? c : ['case', ['<=', ['line-progress'], gradP], c, 'rgba(0,0,0,0)'];
function routeGradient(c) {
  const col = ['interpolate', ['linear'], ['line-progress'], 0, c.route0, 0.35, c.route, 1, c.route];
  const walked = walkedP > 0 ? ['case', ['<', ['line-progress'], walkedP], c.walked, col] : col;
  return gradP >= 1 ? walked : ['case', ['<=', ['line-progress'], gradP], walked, 'rgba(0,0,0,0)'];
}
// Road widths by kind, from the region view (zoom 6) to the street (zoom 18)
const RW = {
  svc: Z(14, 0.4, 16, 2.2, 18, 7.5),
  minor: Z(11, 0.3, 13, 0.45, 15, 2.2, 16, 4.6, 18, 15),
  mid: Z(8, 0.3, 10, 0.5, 12, 0.8, 14, 2.6, 16, 8, 18, 22),
  major: Z(7, 0.6, 9, 0.9, 11, 1.2, 13, 2.2, 16, 11, 18, 28),
  hw: Z(6, 0.9, 9, 1.3, 11, 1.8, 13, 3, 16, 14, 18, 34)
};
// Region roads (source rg): casings appear from these zooms
const RGC = { minor: 13, mid: 10.5, major: 8.5, hw: 6 };

export function style(theme = 'light', lang = 'fr') {
  const c = PAL[theme] || PAL.light, ar = lang === 'ar' && rtlOK;
  const font = ar ? ['Noto Sans Medium'] : ['Readex Pro Regular'], fontM = ar ? ['Noto Sans Medium'] : ['Readex Pro Medium'];
  const name = ar ? ['coalesce', ['get', 'na'], ['get', 'n']] : ['get', 'n'];
  const has = ar ? ['any', ['has', 'na'], ['has', 'n']] : ['has', 'n'];
  const k = v => ['==', ['get', 'k'], v];
  const fade = mz => ['interpolate', ['linear'], ['zoom'], mz, 0, mz + 0.6, 1];
  const roadCol = kk => kk === 'hw' ? c.hw : kk === 'major' || kk === 'mid' ? c.major : c.road;
  const caseCol = kk => kk === 'hw' ? c.hwC : kk === 'major' || kk === 'mid' ? c.majorC : c.roadC;
  const RD = [['svc', 14], ['minor', 13], ['mid', 12], ['major', 12], ['hw', 12]];
  const RGK = ['minor', 'mid', 'major', 'hw'];
  const roads = [];
  // The region first (outside the detail towns, and everywhere under zoom 12)
  for (const kk of RGK) roads.push({ id: 'gc-' + kk, type: 'line', source: 'rg', 'source-layer': 'roads', minzoom: RGC[kk], filter: k(kk),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': caseCol(kk), 'line-gap-width': RW[kk], 'line-width': Z(10, 0.5, 16, 1, 18, 1.6), 'line-opacity': fade(RGC[kk]) } });
  for (const kk of RGK) roads.push({ id: 'g-' + kk, type: 'line', source: 'rg', 'source-layer': 'roads', filter: k(kk),
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': roadCol(kk), 'line-width': RW[kk] } });
  roads.push({ id: 'g-rail', type: 'line', source: 'rg', 'source-layer': 'roads', minzoom: 9, filter: k('rail'),
    paint: { 'line-color': c.rail, 'line-width': Z(9, 0.5, 12, 0.8, 16, 1.8, 18, 3), 'line-dasharray': [2.5, 2] } });
  // Then the detail towns
  for (const [kk, mz] of RD) {
    const cmz = kk === 'minor' || kk === 'svc' ? 14.5 : mz;
    roads.push({ id: 'rc-' + kk, type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: cmz, filter: k(kk),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': caseCol(kk), 'line-gap-width': RW[kk], 'line-width': Z(12, 0.5, 16, 1, 18, 1.6), 'line-opacity': kk === 'minor' || kk === 'svc' ? fade(cmz) : 1 } });
  }
  roads.push({ id: 'r-path', type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: 15, filter: k('path'),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': c.path, 'line-width': Z(15, 0.6, 18, 2.4), 'line-dasharray': [1.2, 1.6], 'line-opacity': fade(15) } });
  for (const [kk, mz] of RD) {
    roads.push({ id: 'r-' + kk, type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: mz, filter: k(kk),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': roadCol(kk), 'line-width': RW[kk], 'line-opacity': kk === 'minor' || kk === 'svc' ? fade(mz) : 1 } });
  }
  const greenPaint = { 'fill-color': ['match', ['get', 'k'], 'wood', c.wood, 'sand', c.sand, 'cem', c.cem, 'pitch', c.green2, c.green], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.7, 12, 0.6, 15, 1] };
  return {
    version: 8, name: 'MEDV ' + theme,
    glyphs: 'medv://g/{fontstack}/{range}.pbf',
    sources: {
      rg: { type: 'vector', tiles: ['medv://r/{z}/{x}/{y}'], minzoom: 6, maxzoom: 12, bounds: [REGION[0] - 3, REGION[1] - 3, REGION[2] + 3, REGION[3] + 3] },
      osm: { type: 'vector', tiles: ['medv://t/{z}/{x}/{y}'], minzoom: 12, maxzoom: 15, bounds: REGION },
      route: { type: 'geojson', data: routeData, lineMetrics: true },
      acc: { type: 'geojson', data: accData },
      ph: { type: 'geojson', data: phData() },
      ocean: { type: 'geojson', data: OCEAN }
    },
    sky: { 'sky-color': c.sky, 'horizon-color': c.horizon, 'fog-color': c.fog, 'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.8, 'atmosphere-blend': 0 },
    light: { anchor: 'map', color: theme === 'dark' ? '#C4C8FF' : '#FFFFFF', intensity: theme === 'dark' ? 0.34 : 0.26, position: [1.3, 205, 40] },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': c.land } },
      { id: 'g-green', type: 'fill', source: 'rg', 'source-layer': 'green', paint: greenPaint },
      { id: 'g-water', type: 'fill', source: 'rg', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': c.water } },
      { id: 'g-canal', type: 'line', source: 'rg', 'source-layer': 'water', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 'k'], 'coast']], paint: { 'line-color': c.water, 'line-width': Z(9, 0.6, 13, 1, 17, 3) } },
      { id: 'green', type: 'fill', source: 'osm', 'source-layer': 'green', paint: greenPaint },
      { id: 'use', type: 'fill', source: 'osm', 'source-layer': 'use', minzoom: 14,
        paint: { 'fill-color': ['match', ['get', 'k'], 'edu', c.edu, 'med', c.med, 'plaza', c.plaza, 'shop', c.shop, 'build', c.build, c.work], 'fill-opacity': fade(14) } },
      { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': c.water } },
      { id: 'g-shore', type: 'line', source: 'rg', 'source-layer': 'water', filter: k('coast'), paint: { 'line-color': c.shore, 'line-width': Z(6, 0.5, 11, 0.8, 16, 2), 'line-blur': 0.6 } },
      { id: 'shore', type: 'line', source: 'osm', 'source-layer': 'water', filter: k('coast'), paint: { 'line-color': c.shore, 'line-width': Z(11, 0.8, 16, 2), 'line-blur': 0.6 } },
      { id: 'canal', type: 'line', source: 'osm', 'source-layer': 'water', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 'k'], 'coast']], paint: { 'line-color': c.water, 'line-width': Z(13, 0.8, 17, 3) } },
      ...roads,
      { id: 'rail', type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: 12, filter: ['match', ['get', 'k'], ['rail', 'tram'], true, false],
        paint: { 'line-color': c.rail, 'line-width': Z(12, 0.7, 16, 1.8, 18, 3), 'line-dasharray': [2.5, 2] } },
      { id: 'bld-flat', type: 'fill', source: 'osm', 'source-layer': 'buildings', minzoom: 15, layout: { visibility: lite ? 'visible' : 'none' },
        paint: { 'fill-color': c.b2, 'fill-outline-color': c.b3, 'fill-opacity': fade(15) } },
      { id: 'bld', type: 'fill-extrusion', source: 'osm', 'source-layer': 'buildings', minzoom: 15, layout: { visibility: lite ? 'none' : 'visible' },
        paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'h'], 4, c.b1, 18, c.b2, 50, c.b3],
          'fill-extrusion-height': ['interpolate', ['cubic-bezier', 0.2, 0.8, 0.2, 1], ['zoom'], 15, 0, 15.9, ['get', 'h']],
          'fill-extrusion-base': 0, 'fill-extrusion-opacity': theme === 'dark' ? 0.94 : 0.9, 'fill-extrusion-vertical-gradient': true } },
      // Outside the Casablanca-Settat region: a soft veil and the region's outline
      { id: 'mask', type: 'fill', source: 'rg', 'source-layer': 'mask', paint: { 'fill-color': c.mask } },
      { id: 'edge', type: 'line', source: 'rg', 'source-layer': 'edge', layout: { 'line-join': 'round' },
        paint: { 'line-color': c.edge, 'line-width': Z(6, 0.8, 10, 1.4, 14, 2), 'line-dasharray': [3, 2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.9, 13, 0.5] } },
      // Your real position: how precise it is
      { id: 'acc-fill', type: 'fill', source: 'acc', paint: { 'fill-color': c.you, 'fill-opacity': 0.1 } },
      { id: 'acc-line', type: 'line', source: 'acc', paint: { 'line-color': c.you, 'line-width': 1.2, 'line-opacity': 0.35 } },
      { id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.route, 'line-width': Z(13, 8, 16, 18, 18, 34), 'line-blur': Z(13, 6, 18, 16), 'line-opacity': (theme === 'dark' ? 0.5 : 0.28) * Math.min(1, gradP * 1.4) } },
      { id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-width': Z(13, 5, 16, 9.5, 18, 17), 'line-gradient': caseGrad(c.routeC) } },
      { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-width': Z(13, 3, 16, 6, 18, 11), 'line-gradient': routeGradient(c) } },
      { id: 'ph-dot', type: 'circle', source: 'ph', minzoom: 10.5, maxzoom: 15,
        paint: { 'circle-radius': Z(10.5, 1.8, 12, 2.4, 15, 4.5), 'circle-color': c.ph, 'circle-stroke-color': c.phRing, 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 10.5, 0.8, 12, 1.3] } },
      { id: 'ph-icon', type: 'symbol', source: 'ph', minzoom: 15,
        layout: { 'icon-image': 'ph-' + theme, 'icon-size': Z(15, 0.62, 18, 0.95), 'icon-allow-overlap': true, 'icon-ignore-placement': true,
          'text-field': ['step', ['zoom'], '', 16.3, ['get', 'n']], 'text-font': fontM, 'text-size': 12, 'text-offset': [0, 1.45], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9 },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.4 } },
      { id: 'road-label', type: 'symbol', source: 'osm', 'source-layer': 'roads', minzoom: 14, filter: ['all', has, ['match', ['get', 'k'], ['hw', 'major', 'mid', 'minor', 'svc'], true, false]],
        layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': font, 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 17, 13.5], 'text-letter-spacing': 0.02,
          'symbol-spacing': 340, 'text-max-angle': 28, 'text-padding': 8, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map' },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.3 } },
      { id: 'hood', type: 'symbol', source: 'osm', 'source-layer': 'places', filter: has,
        layout: { 'text-field': name, 'text-font': fontM, 'text-letter-spacing': 0.04, 'text-max-width': 8, 'text-padding': 10, 'symbol-sort-key': ['get', 'r'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 12, ['match', ['get', 'r'], 1, 13, 2, 11.5, 10.5], 16, ['match', ['get', 'r'], 1, 18, 2, 15, 13]] },
        paint: { 'text-color': c.hood, 'text-halo-color': c.halo, 'text-halo-width': 1.6, 'text-opacity': ['interpolate', ['linear'], ['zoom'], 16.4, 1, 17.2, 0] } },
      // Town names across the region, bigger for bigger towns
      { id: 'town', type: 'symbol', source: 'rg', 'source-layer': 'places', filter: has,
        layout: { 'text-field': name, 'text-font': fontM, 'text-max-width': 8, 'text-padding': 6, 'symbol-sort-key': ['get', 'r'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 6, ['match', ['get', 'r'], 0, 14, 1, 12, 11], 11, ['match', ['get', 'r'], 0, 21, 1, 17, 2, 14.5, 3, 13, 12]] },
        paint: { 'text-color': ['match', ['get', 'r'], 0, c.town, 1, c.town, c.label], 'text-halo-color': c.halo, 'text-halo-width': 1.6 } },
      { id: 'ocean-label', type: 'symbol', source: 'ocean', minzoom: 9.5, layout: { 'text-field': OCEAN_NAME[ar ? 'ar' : lang === 'ar' ? 'fr' : lang] || OCEAN_NAME.fr, 'text-font': fontM, 'text-size': Z(10, 12, 16, 16), 'text-letter-spacing': ar ? 0 : 0.18 },
        paint: { 'text-color': c.waterLabel } }
    ]
  };
}

/* ---------- The map ---------- */
let map = null, sk = null, mapBox = null, onPick = () => {}, label = () => '', orbitId = 0, navRun = null, drawId = 0;
const cur = { theme: 'light', lang: 'fr' }, mk = {};
export const getMap = () => map;
/** true once a map is on screen: the 3D map, or the flat fallback sketch */
export const ready = () => !!(map || sk);
export const isSketch = () => !!sk;

function phImage(theme) {
  const c = PAL[theme], s = 2, n = 44 * s, cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const g = cv.getContext('2d'), m = n / 2;
  g.shadowColor = 'rgba(14,17,51,.28)'; g.shadowBlur = 6 * s; g.shadowOffsetY = 2 * s;
  g.fillStyle = c.ph; g.beginPath(); g.arc(m, m, 15 * s, 0, Math.PI * 2); g.fill();
  g.shadowColor = 'transparent'; g.lineWidth = 2.2 * s; g.strokeStyle = c.phRing; g.stroke();
  g.fillStyle = c.phRing; const a = 2.8 * s, b = 8 * s;
  g.fillRect(m - a, m - b, a * 2, b * 2); g.fillRect(m - b, m - a, b * 2, a * 2);
  return { width: n, height: n, data: new Uint8Array(g.getImageData(0, 0, n, n).data.buffer) };
}
function el(cls, html, tag = 'div') { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; }

const youEl = () => el('mk-you', '<i class="h"></i><i class="cone"></i><i class="d"></i>');
function placeEl(id) {
  const b = el('mk mk-m', `<span class="ring"></span><span class="pin">${heart(24)}</span><span class="tag"></span>`, 'button');
  b.dataset.id = id; b.type = 'button';
  b.addEventListener('click', e => { e.stopPropagation(); onPick({ kind: 'machine', id }); });
  return b;
}
function addMarkers() {
  drawYou();
  for (const id of MACHINES) mk[id] = new (ML().Marker)({ element: placeEl(id), anchor: 'bottom' }).setLngLat(placeLL(id)).addTo(map);
  relabel(); zoomClass();
}
// Far out, the markers shrink to dots so the region stays readable
function zoomClass() { const z = map?.getZoom() ?? 16; mapBox?.classList.toggle('z-far', z < 11.2); mapBox?.classList.toggle('z-mid', z >= 11.2 && z < 13.2); }
export function relabel() {
  for (const id of MACHINES) {
    const e = sk ? sk.el(id) : mk[id]?.getElement(); if (!e) continue;
    e.querySelector('.tag').textContent = label(id); e.setAttribute('aria-label', label(id, true));
  }
}
export function select(id) { if (sk) return sk.select(id); for (const k of MACHINES) mk[k]?.getElement().classList.toggle('on', k === id); }
export function markersShown(v) { mapBox?.classList.toggle('no-mk', !v); }

function glOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
/* The flat street drawing (js/sketch.js), when the 3D map cannot start. Same screens, markers, routes and walk. */
export async function initSketch(container, o = {}) {
  if (map || sk || sketching) return; sketching = true;
  Object.assign(cur, { theme: o.theme || cur.theme, lang: o.lang || cur.lang });
  onPick = o.onPick || onPick; label = o.label || label; mapBox = container;
  try {
    const { makeSketch } = await import('./sketch.js');
    sk = makeSketch(container, {
      you: YOU, hideYou: !example(), pharma: PHARMA.filter(x => meters(YOU, [x.lon, x.lat]) < 4000), ids: Object.keys(DEMO), theme: cur.theme, camera: o.camera || CAM.hero(),
      youEl, placeEl, placeLL, route: id => PLACES[id].route, place: id => PLACES[id],
      onPick: pk => onPick(pk), onRotate: o.onRotate
    });
    document.documentElement.classList.add('map-sketch');
    // The flat sketch draws only the example area: no real position there, even one that arrived while the sketch was loading
    if (pos.live || pos.watch) useDemo(); else relabel();
    o.onReady?.();
  } catch (e) { console.warn('map sketch unavailable', e); }
}
let sketching = false;
export function initMap(container, o = {}) {
  if (map || sk) return map;
  mapBox = container;
  Object.assign(cur, { theme: o.theme || 'light', lang: o.lang || 'fr' });
  onPick = o.onPick || onPick; label = o.label || label;
  if (!window.maplibregl || Q.get('map') === 'sketch' || !glOK()) { initSketch(container, o); return null; }
  protocol();
  try {
    if (ML().getRTLTextPluginStatus?.() === 'unavailable') ML().setRTLTextPlugin(new URL('vendor/rtl-text.js', document.baseURI).href, cur.lang !== 'ar').catch(() => {});
  } catch (e) { /* Arabic map labels then fall back to Latin names */ }
  const s = o.camera || CAM.hero();
  try {
    map = new (ML().Map)({
      container, style: style(cur.theme, cur.lang), center: s.center, zoom: s.zoom, pitch: s.pitch, bearing: s.bearing,
      maxBounds: [[REGION[0] - 1.3, REGION[1] - 1.9], [REGION[2] + 1.3, REGION[3] + 1.9]], minZoom: 6.6, maxZoom: 19, maxPitch: 72, attributionControl: false,
      pixelRatio: Math.min(devicePixelRatio || 1, lite ? 1.5 : 2), fadeDuration: 220, dragRotate: true, touchPitch: true,
      canvasContextAttributes: { antialias: !lite }, validateStyle: false
    });
  } catch (e) {
    console.warn('3D map unavailable, drawing the street sketch instead', e?.message || e);
    try { map?.remove(); } catch (er) { /* nothing to clean */ }
    map = null; initSketch(container, o); return null;
  }
  map.on('styleimagemissing', e => { if (/^ph-(light|dark)$/.test(e.id) && !map.hasImage(e.id)) map.addImage(e.id, phImage(e.id.slice(3)), { pixelRatio: 2 }); });
  const pickPh = e => { const f = e.features?.[0]; if (f) onPick({ kind: 'pharmacy', id: f.properties.id }); };
  for (const l of ['ph-icon', 'ph-dot']) {
    map.on('click', l, pickPh);
    map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
  }
  for (const ev of ['dragstart', 'touchstart', 'wheel']) map.on(ev, stopOrbit);
  map.on('rotate', () => o.onRotate?.(map.getBearing()));
  map.on('zoom', zoomClass);
  map.on('click', e => o.onTap?.(e));
  map.once('load', () => { addMarkers(); o.onReady?.(); });
  map.on('error', e => { const m = String(e?.error?.message || ''); if (!/glyph|aborted|Failed to fetch/i.test(m)) console.warn('map', m); });
  const poll = setInterval(() => {
    const st = ML().getRTLTextPluginStatus?.();
    if (st === 'loaded' || st === 'error') { clearInterval(poll); rtlOK = st === 'loaded'; if (rtlOK && cur.lang === 'ar') restyle(); }
  }, 400);
  setTimeout(() => clearInterval(poll), 20000);
  return map;
}
function restyle() { if (map) map.setStyle(style(cur.theme, cur.lang), { diff: true }); }
export function setTheme(t) { if (t !== cur.theme) { cur.theme = t; sk?.setTheme(t); restyle(); } }
export function setLang(l) {
  if (l === cur.lang) return;
  cur.lang = l; restyle(); relabel();
  if (l === 'ar' && ML()?.getRTLTextPluginStatus?.() === 'deferred') try { ML().setRTLTextPlugin(new URL('vendor/rtl-text.js', document.baseURI).href, false).catch(() => {}); } catch (e) {}
}
export const resize = () => { map?.resize(); sk?.resize(); };

/* ---------- Cameras ---------- */
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const tilt = p => lite ? Math.min(p, 42) : p;
export const CAM = {
  /* Right-to-left: mirror the picture so the machine sits on the side away from the title */
  hero: () => {
    const h = pos.ll, id = heroId(), a = placeLL(id);
    if (!h) return CAM.town('casablanca');
    if (!a) return CAM.you();
    const th = bearing(h, a), b = cur.lang === 'ar' ? ((2 * th + 28 + 540) % 360) - 180 : -28, d = meters(h, a);
    // Far (outside the region, or another town): flat, wide enough to see you and the machine
    if (PLACES[id].far) return { center: mid(h, a), zoom: Math.max(6.5, 15.4 - Math.log2(Math.max(1, d / 330))), pitch: 0, bearing: 0 };
    return { center: mid(h, a), zoom: Math.min(16.05, 16.05 - Math.log2(Math.max(1, d / 330))), pitch: tilt(62), bearing: b };
  },
  explore: () => pos.live ? { center: pos.ll, zoom: 15.2, pitch: tilt(50), bearing: -14 } : pos.ll ? { center: [YOU[0] + 0.0009, YOU[1] + 0.0002], zoom: 15.35, pitch: tilt(50), bearing: -14 } : CAM.town('casablanca'),
  place: id => ({ center: placeLL(id), zoom: 16.9, pitch: tilt(58), bearing: -18 }),
  you: () => pos.ll ? { center: pos.ll, zoom: pos.acc > 150 ? 15.2 : 16.4, pitch: tilt(52), bearing: -14 } : CAM.town('casablanca'),
  town: id => { const tw = TOWNS.find(x => x.id === id) || TOWNS[0]; return { center: tw.c, zoom: tw.z, pitch: tilt(40), bearing: 0 }; },
  /* The whole Casablanca-Settat region, fitted to the screen */
  region: () => {
    const b = [[REGION[0], REGION[1]], [REGION[2], REGION[3]]];
    const c = map?.cameraForBounds(b, { padding: 16 }); // on top of the space the sheet and the search bar already take
    return { center: c?.center || [-7.91, 33.07], zoom: c ? c.zoom : 7.2, pitch: 0, bearing: 0 };
  }
};
let camTok = 0;
export function camera(c, o = {}) {
  if (sk) return sk.camera(c, o);
  if (!map) return;
  stopOrbit();
  const tok = ++camTok, go = { ...c, duration: reduced() ? 0 : (o.duration ?? 1400), essential: true };
  if (o.padding) go.padding = o.padding;
  if ((o.breathe || o.orbit) && !reduced()) map.once('moveend', () => { if (tok === camTok) setTimeout(() => { if (tok === camTok && !map.isMoving()) startOrbit(); }, 60); });
  if (o.fly === false || !go.duration) map.easeTo(go); else map.flyTo({ ...go, curve: 1.25 });
}
export function pad(p, dur = 0) {
  if (sk) return sk.pad(p, dur);
  if (!map) return;
  if (map.isMoving()) { const tok = camTok; map.once('moveend', () => { if (tok === camTok && !map.isMoving()) map.easeTo({ padding: p, duration: reduced() ? 0 : 300 }); }); return; }
  ++camTok; map.easeTo({ padding: p, duration: reduced() ? 0 : dur });
}
export function startOrbit() {
  stopOrbit(); if (!map || reduced() || lite) return;
  const b0 = map.getBearing(), t0 = performance.now();
  const step = t => { map.setBearing(b0 + Math.sin((t - t0) / 4200) * 8); probe(t); orbitId = requestAnimationFrame(step); };
  orbitId = requestAnimationFrame(step);
}
/* Frame rate check, once, on phones only, while the slow orbit makes the map draw every frame.
   Under about 22 frames a second the map switches to lite mode for good on this phone.
   Automated test browsers (navigator.webdriver) draw without a graphics chip: they keep the full map. */
let probeT = null;
const probing = () => !lite && innerWidth < 900 && !navigator.webdriver && Q.get('lite') !== '0' && !sessionStorage.getItem('medv4probed');
function probe(t) {
  if (!probing()) return;
  if (!probeT) { probeT = { t0: t + 1500, n: 0 }; return; }
  if (t < probeT.t0) return;
  probeT.n++;
  if (t - probeT.t0 > 3000) {
    const fps = probeT.n / ((t - probeT.t0) / 1000);
    try { sessionStorage.setItem('medv4probed', '1'); } catch (e) { /* private mode */ }
    if (fps < 22) setLite(true, true);
  }
}
/** Lite mode: flat buildings, lower tilt, no orbit, fewer pixels. */
export function setLite(on, remember) {
  lite = !!on;
  if (remember) try { localStorage.setItem('medv4lite', lite ? '1' : '0'); } catch (e) { /* private mode */ }
  if (!map) return;
  if (lite) stopOrbit();
  map.setLayoutProperty('bld', 'visibility', lite ? 'none' : 'visible');
  map.setLayoutProperty('bld-flat', 'visibility', lite ? 'visible' : 'none');
  try { map.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2)); } catch (e) { /* older engine */ }
  if (lite && map.getPitch() > 42) map.easeTo({ pitch: 42, duration: 600 });
}
export function stopOrbit() { if (orbitId) cancelAnimationFrame(orbitId); orbitId = 0; probeT = null; }
export const isOrbiting = () => !!orbitId;
export function fitRoute(id, sheetPad) {
  if (sk) return sk.fitRoute(id, sheetPad);
  if (!map) return;
  stopOrbit(); ++camTok;
  if (sheetPad) map.jumpTo({ padding: sheetPad });
  const c = PLACES[id].route; if (!c) return;
  const b = new (ML().LngLatBounds)(c[0], c[0]);
  c.forEach(p => b.extend(p)); if (pos.ll) b.extend(pos.ll);
  const cam = map.cameraForBounds(b, { padding: { top: 36, bottom: 36, left: 40, right: 40 }, bearing: -12, maxZoom: 17.4 });
  if (cam) map.flyTo({ center: cam.center, zoom: cam.zoom - 0.15, pitch: tilt(44), bearing: -12, duration: reduced() ? 0 : 1500, essential: true, curve: 1.2 });
}

/* ---------- Route drawing ---------- */
function setRoute(id) {
  const c = id && PLACES[id]?.route;
  routeData = c ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } } : { type: 'FeatureCollection', features: [] };
  map?.getSource('route')?.setData(routeData);
}
function paintRoute() {
  if (!map?.getLayer('route')) return;
  const c = PAL[cur.theme];
  map.setPaintProperty('route', 'line-gradient', routeGradient(c));
  map.setPaintProperty('route-case', 'line-gradient', caseGrad(c.routeC));
  map.setPaintProperty('route-glow', 'line-opacity', (cur.theme === 'dark' ? 0.5 : 0.28) * Math.min(1, gradP * 1.4));
}
export function showRoute(id, o = {}) {
  if (sk) return DEMO[id] && sk.showRoute(id, o);
  if (!map || !PLACES[id]?.route) return;
  cancelAnimationFrame(drawId); walkedP = 0;
  setRoute(id);
  if (reduced() || o.animate === false) { gradP = 1; paintRoute(); return; }
  gradP = 0.001; paintRoute();
  const t0 = performance.now() + (o.delay || 0), dur = o.duration || 1300;
  const step = t => {
    const k = Math.max(0, Math.min(1, (t - t0) / dur));
    gradP = Math.max(0.001, 1 - Math.pow(1 - k, 3)); paintRoute();
    if (k < 1) drawId = requestAnimationFrame(step);
  };
  drawId = requestAnimationFrame(step);
}
export function clearRoute() { if (sk) return sk.clearRoute(); cancelAnimationFrame(drawId); gradP = 1; walkedP = 0; setRoute(null); }

/* ---------- Walking: a simulation along the real route (demo), or your real steps (live) ---------- */
function along(p, d) {
  const a = p.acc, c = p.route;
  let i = 1; while (i < a.length - 1 && a[i] < d) i++;
  const k = Math.max(0, Math.min(1, (d - a[i - 1]) / ((a[i] - a[i - 1]) || 1)));
  return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * k, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * k];
}
const headingAt = (p, d) => bearing(along(p, Math.max(0, d - 6)), along(p, Math.min(p.len, d + 22)));
// Where a point falls on the route: distance along it, and how far it is from it (metres)
function project(p, ll, from = 0) {
  const kx = Math.cos(rad(ll[1])) * 111320, ky = 110540;
  let best = { d: from, off: Infinity };
  for (let i = 1; i < p.route.length; i++) {
    if (p.acc[i] < from - 60) continue;
    const a = p.route[i - 1], b = p.route[i];
    const ax = (a[0] - ll[0]) * kx, ay = (a[1] - ll[1]) * ky, bx = (b[0] - ll[0]) * kx, by = (b[1] - ll[1]) * ky;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2));
    const off = Math.hypot(ax + dx * k, ay + dy * k);
    if (off < best.off) best = { d: p.acc[i - 1] + (p.acc[i] - p.acc[i - 1]) * k, off };
  }
  return best;
}
const navState = (p, d, done) => {
  const si = p.steps.findIndex(s => s.at > d + 1);
  return { d, left: Math.max(0, p.len - d), step: si, toNext: si === -1 ? Math.max(0, p.len - d) : p.steps[si].at - d, done };
};
export function startNav(id, cb = () => {}, o = {}) {
  if (sk) return DEMO[id] ? sk.startNav(id, cb, o) : null;
  stopNav(); stopOrbit();
  const p = PLACES[id]; if (!map || !p?.route || !mk.you) return null;
  cancelAnimationFrame(drawId); setRoute(id); gradP = 1; walkedP = 0; paintRoute();
  mk.you.getElement().classList.add('nav'); map.getContainer().classList.add('navving');
  if (o.live && pos.live) {
    // Real guidance: follows your position; the route is drawn again if you leave it
    let d = 0, off = 0, busy = false;
    const fix = () => {
      const pr = project(p, pos.ll, d); d = Math.max(d, pr.d); off = pr.off;
      const h = pos.hd ?? headingAt(p, d);
      mk.you.setRotation(h);
      map.easeTo({ center: pos.ll, bearing: h, pitch: tilt(60), zoom: 17.4, duration: reduced() ? 0 : 900, essential: true });
      walkedP = Math.max(0.0001, d / p.len); paintRoute();
      const done = p.len - d < 18 || meters(pos.ll, [p.lon, p.lat]) < 18;
      cb(navState(p, d, done));
      if (done) { stop(); return; }
      if (off > 45 && !busy) { busy = true; p.from = null; ensureRoute(id).then(q => { busy = false; if (q) { d = 0; setRoute(id); paintRoute(); cb({ ...navState(p, 0, false), rerouted: true }); } }); }
    };
    const stop = onFix(fix); fix();
    navRun = { stop, pause: () => {}, live: true };
    return navRun;
  }
  if (!IS_DEMO) return null; // the real app never simulates a walk
  const dur = o.duration || (15000 + p.len * 9);
  let t0 = 0, last = 0, hd = headingAt(p, 0), raf = 0, paused = false;
  const frame = t => {
    if (!t0) t0 = t;
    if (paused) { t0 += t - last; last = t; raf = requestAnimationFrame(frame); return; }
    last = t;
    const k = Math.min(1, (t - t0) / dur), d = p.len * k;
    const ll = along(p, d), h = headingAt(p, d);
    hd = (hd + (((h - hd + 540) % 360) - 180) * 0.07 + 360) % 360;
    mk.you.setLngLat(ll); mk.you.setRotation(hd);
    map.jumpTo({ center: ll, bearing: hd, pitch: tilt(64), zoom: 17.6 });
    walkedP = Math.max(0.0001, d / p.len); paintRoute();
    cb(navState(p, d, k >= 1));
    if (k < 1) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  navRun = { stop: () => cancelAnimationFrame(raf), pause: v => { paused = v; } };
  return navRun;
}
export function stopNav() {
  if (sk) return sk.stopNav();
  navRun?.stop(); navRun = null; map?.getContainer().classList.remove('navving');
  if (mk.you && pos.ll) { mk.you.setLngLat(pos.ll); mk.you.setRotation(pos.live && pos.hd != null ? pos.hd : 0); mk.you.getElement().classList.remove('nav'); }
  if (walkedP) { walkedP = 0; paintRoute(); }
}

/* ---------- Your real position (GPS). It stays on this phone: MEDV never sends it anywhere. ---------- */
const fixSubs = new Set();
/** Called at each new fix of the real position (also when only the precision changed) */
export const onFix = f => { fixSubs.add(f); return () => fixSubs.delete(f); };
function circle(ll, r) {
  const kx = Math.cos(rad(ll[1])) * 111320, ky = 110540, c = [];
  for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; c.push([ll[0] + Math.cos(a) * r / kx, ll[1] + Math.sin(a) * r / ky]); }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [c] } };
}
function drawYou() {
  sk?.showYou?.(!!pos.ll && example());
  // the "you" marker exists only while a position is known
  if (map && pos.ll && !mk.you) mk.you = new (ML().Marker)({ element: youEl(), pitchAlignment: 'map', rotationAlignment: 'map' }).setLngLat(pos.ll).addTo(map);
  if (mk.you && !pos.ll) { mk.you.remove(); mk.you = null; }
  accData = pos.live && pos.acc > 8 ? circle(pos.ll, Math.min(pos.acc, 2000)) : { type: 'FeatureCollection', features: [] };
  map?.getSource('acc')?.setData(accData);
  if (mk.you && (!navRun || navRun.live)) { mk.you.setLngLat(pos.ll); if (!navRun) mk.you.setRotation(pos.live && pos.hd != null ? pos.hd : 0); }
  const e = mk.you?.getElement(); e?.classList.toggle('hd', pos.live && pos.hd != null); e?.classList.toggle('live', pos.live);
}
// Compass: Android gives an absolute heading; on iPhone it needs a permission asked from a tap
let compassOn = false;
function compass() {
  if (compassOn) return; compassOn = true;
  const set = h => { if (h == null || isNaN(h)) return; pos.hd = (h + (screen.orientation?.angle || 0) + 360) % 360; if (!pos.raf) pos.raf = requestAnimationFrame(() => { pos.raf = 0; drawYou(); }); };
  if ('ondeviceorientationabsolute' in window) addEventListener('deviceorientationabsolute', e => { if (e.alpha != null) set(360 - e.alpha); });
  else addEventListener('deviceorientation', e => { if (e.webkitCompassHeading != null) set(e.webkitCompassHeading); });
}
/** Ask for the real position. Resolves with 'live', 'outside' (real position kept, but not in the region), 'denied', 'none' (no position) or 'sketch' */
export function locate() {
  if (sk || sketching) return Promise.resolve('sketch');
  if (!navigator.geolocation) return Promise.resolve('none');
  try { const DO = window.DeviceOrientationEvent; if (DO?.requestPermission) DO.requestPermission().then(r => { if (r === 'granted') compass(); }).catch(() => {}); else compass(); } catch (e) { /* no compass */ }
  return new Promise(res => {
    let first = true;
    const ok = g => {
      const ll = [g.coords.longitude, g.coords.latitude];
      const moved = !pos.live || !pos.last || meters(pos.last, ll) > 30;
      pos.ll = ll; pos.acc = g.coords.accuracy || 0; pos.err = null;
      if (g.coords.heading != null && !isNaN(g.coords.heading) && (g.coords.speed || 0) > 0.6) pos.hd = g.coords.heading;
      if (!pos.live) pos.live = true;
      if (first) { first = false; res(inRegion(ll) ? 'live' : 'outside'); }
      if (moved && !navRun) { pos.last = ll; refresh(); }
      drawYou(); fixSubs.forEach(f => f());
    };
    const bad = e => { if (first) { first = false; stopWatch(); pos.err = e.code === 1 ? 'denied' : 'none'; res(pos.err); refresh(); } };
    stopWatch(); pos.err = null;
    pos.watch = navigator.geolocation.watchPosition(ok, bad, { enableHighAccuracy: true, maximumAge: 4000, timeout: 25000 });
    if (!pos.ll) refresh(); // the screens can say that the search has started
  });
}
function stopWatch() { if (pos.watch) navigator.geolocation.clearWatch(pos.watch); pos.watch = 0; }
/** Back to the example position (the one used in the videos). Only in the demo on a computer: anywhere else it forgets the position. */
export function useDemo() {
  if (!example()) return forget();
  stopWatch(); stopNav();
  Object.assign(pos, { ll: YOU.slice(), live: false, acc: 0, hd: null, last: null });
  drawYou(); refresh();
}
/** No position at all: no dot, no distance, no route */
export function forget() {
  stopWatch(); stopNav();
  Object.assign(pos, { ll: null, live: false, acc: 0, hd: null, last: null, err: null });
  drawYou(); refresh();
}
/** If the phone already allowed the position for this app, start following it without asking again */
export async function autoLocate() {
  if (sk || sketching || pos.live || example() || !navigator.geolocation || !navigator.permissions) return false; // the presentation keeps its example point
  const st = await navigator.permissions.query({ name: 'geolocation' }).catch(() => null);
  if (st?.state !== 'granted' || sk || sketching) return false;
  locate(); return true;
}
/** Resolves true as soon as the position is precise enough for a walking route, false after ms */
export function waitGood(ms = FIX_WAIT) {
  if (!pos.live || pos.acc <= GOOD_ACC) return Promise.resolve(true); // the example position needs no wait
  return new Promise(res => {
    const done = v => { off(); clearTimeout(tm); res(v); };
    const off = onFix(() => { if (pos.live && pos.acc <= GOOD_ACC) done(true); });
    const tm = setTimeout(() => done(false), ms);
  });
}

/* ---------- Walking routes on the phone: MEDV's walking network of the detail towns (map/w) ---------- */
let windex = null;
const wfiles = new Map();
const walkIndex = () => windex || (windex = fetch('map/w/index.json').then(r => r.ok ? r.json() : null).then(l => l ? new Set(l) : null).catch(() => { windex = null; return null; }));
const wfile = n => { if (!wfiles.has(n)) wfiles.set(n, fetch(`map/w/${n}.json`).then(r => r.ok ? r.json() : null).catch(() => { wfiles.delete(n); return null; })); return wfiles.get(n); };
const tile13 = (lon, lat) => [Math.floor((lon + 180) / 360 * 8192), Math.floor((1 - Math.asinh(Math.tan(rad(lat))) / Math.PI) / 2 * 8192)];
async function walkGraph(a, b) {
  const have = await walkIndex(); if (!have) return null;
  const mx = 0.006, my = 0.005;
  const [x0, y0] = tile13(Math.min(a[0], b[0]) - mx, Math.max(a[1], b[1]) + my), [x1, y1] = tile13(Math.max(a[0], b[0]) + mx, Math.min(a[1], b[1]) - my);
  const names = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (have.has(`13-${x}-${y}`)) names.push(`13-${x}-${y}`);
  if (!names.length) return null;
  const files = (await Promise.all(names.map(wfile))).filter(Boolean);
  const id = new Map(), X = [], Y = [], adj = [], streets = [];
  const node = (x, y) => { const k = x + ',' + y; let i = id.get(k); if (i === undefined) { i = X.length; id.set(k, i); X.push(x); Y.push(y); adj.push([]); } return i; };
  const kx = Math.cos(rad((a[1] + b[1]) / 2)) * 0.11132, ky = 0.11054; // metres per 1e-6 degree
  for (const f of files) {
    const s0 = streets.length; streets.push(...f.s);
    for (const e of f.e) {
      const w = f.w[e[0]], st = e[1] < 0 ? -1 : s0 + e[1];
      let x = e[2], y = e[3], u = node(x, y);
      for (let i = 4; i < e.length; i += 2) {
        const nx = x + e[i], ny = y + e[i + 1], v = node(nx, ny), d = Math.hypot(e[i] * kx, e[i + 1] * ky);
        adj[u].push(v, d * w, d, st); adj[v].push(u, d * w, d, st);
        x = nx; y = ny; u = v;
      }
    }
  }
  return { X, Y, adj, streets, kx, ky };
}
// The nearest named street to a point, so the person can say where they are (Night help). Worked out on the phone.
export async function streetAt(ll) {
  const g = await walkGraph(ll, ll).catch(() => null); if (!g || !g.X.length) return null;
  const x = ll[0] * 1e6, y = ll[1] * 1e6; let best = -1, bd = Infinity;
  for (let i = 0; i < g.X.length; i++) {
    const d = ((g.X[i] - x) * g.kx) ** 2 + ((g.Y[i] - y) * g.ky) ** 2; if (d >= bd) continue;
    const a = g.adj[i]; let st = -1;
    for (let j = 3; j < a.length; j += 4) if (a[j] >= 0) { st = a[j]; break; }
    if (st >= 0) { bd = d; best = st; }
  }
  return best < 0 || bd > 150 * 150 ? null : { name: g.streets[best], m: Math.round(Math.sqrt(bd)) };
}
function snap(g, ll) {
  const x = ll[0] * 1e6, y = ll[1] * 1e6; let best = -1, bd = Infinity;
  for (let i = 0; i < g.X.length; i++) { const d = ((g.X[i] - x) * g.kx) ** 2 + ((g.Y[i] - y) * g.ky) ** 2; if (d < bd) { bd = d; best = i; } }
  return { i: best, d: Math.sqrt(bd) };
}
function astar(g, s, t) {
  const n = g.X.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), via = new Int32Array(n).fill(-1);
  const h = i => Math.hypot((g.X[i] - g.X[t]) * g.kx, (g.Y[i] - g.Y[t]) * g.ky) * 0.9;
  const heap = [[h(s), s]]; dist[s] = 0;
  const push = it => { heap.push(it); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= it[0]) break; heap[i] = heap[p]; i = p; } heap[i] = it; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
  let seen = 0;
  while (heap.length) {
    const [f, u] = pop();
    if (u === t) break;
    if (f - h(u) > dist[u] + 1e-6) continue;
    if (++seen > 400000) return null;
    const A = g.adj[u];
    for (let j = 0; j < A.length; j += 4) {
      const v = A[j], nd = dist[u] + A[j + 1];
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; via[v] = j; push([nd + h(v), v]); }
    }
  }
  if (dist[t] === Infinity) return null;
  const path = [t]; while (path[path.length - 1] !== s) path.push(prev[path[path.length - 1]]);
  path.reverse();
  const segs = [];
  for (let i = 1; i < path.length; i++) { const u = prev[path[i]], j = via[path[i]]; segs.push({ d: g.adj[u][j + 2], st: g.adj[u][j + 3] }); }
  return { path, segs };
}
// Turn-by-turn steps: one per street, turns from the change of direction (same rules as tools/map4/routes.py)
function stepsOf(coords, segs, streets) {
  const run = [];
  for (let i = 0; i < segs.length; i++) {
    const st = segs[i].st, nm = st < 0 ? ['', ''] : streets[st], br = bearing(coords[i], coords[i + 1]);
    const last = run[run.length - 1];
    if (last && last.fr === (nm[0] || null) && last.ar === (nm[1] || null)) { last.m += segs[i].d; last.b1 = br; }
    else run.push({ fr: nm[0] || null, ar: nm[1] || null, m: segs[i].d, b0: br, b1: br, i });
  }
  const out = [];
  for (const r of run) {
    const prevR = out[out.length - 1];
    if (prevR && (r.m < 25 || (!r.fr && !r.ar && r.m < 45))) { prevR.m += r.m; prevR.b1 = r.b1; } else out.push({ ...r });
  }
  return out.map((r, i) => {
    let t = null;
    if (i) {
      const dl = ((r.b0 - out[i - 1].b1 + 540) % 360) - 180, ad = Math.abs(dl);
      t = ad < 28 ? 'S' : ad < 55 ? (dl > 0 ? 'SR' : 'SL') : ad < 150 ? (dl > 0 ? 'R' : 'L') : 'U';
    }
    return { t, fr: r.fr, ar: r.ar, m: Math.max(10, Math.round(r.m / 10) * 10), i: r.i };
  });
}
async function walkRoute(a, b) {
  const g = await walkGraph(a, b); if (!g || !g.X.length) return null;
  const s = snap(g, a), t = snap(g, b);
  if (s.d > 400 || t.d > 150) return null;
  const r = astar(g, s.i, t.i); if (!r) return null;
  let coords = r.path.map(i => [g.X[i] / 1e6, g.Y[i] / 1e6]), segs = r.segs;
  if (s.d > 4) { coords = [a, ...coords]; segs = [{ d: s.d, st: -1 }, ...segs]; }
  const m = segs.reduce((x, y) => x + y.d, 0);
  return { coords, steps: stepsOf(coords, segs, g.streets), m };
}
/** A walking route to a place from where you are. Resolves with the place, or null when it is too far or outside the detail towns. */
export async function ensureRoute(id) {
  const p = PLACES[id]; if (!p || !pos.ll) return null;
  if (p.route && (p.from === 'demo' ? !pos.live : p.from && meters(p.from, pos.ll) < 25)) return p;
  if (p.far || sk) return null;
  const from = pos.ll.slice(), r = await walkRoute(from, [p.lon, p.lat]).catch(e => { console.warn('route', e); return null; });
  if (!r || r.m > FAR * 1.6) return null;
  if (meters(from, pos.ll) > 25) return ensureRoute(id); // you moved while it was computed
  Object.assign(p, { route: r.coords, steps: r.steps, m: Math.round(r.m / 10) * 10, walk: Math.max(1, Math.ceil(r.m / 75)), est: false, from });
  prepRoute(p); relabel(); notify(); // the screens show the measured walk, the same as the map label
  return p;
}

/* ---------- Map buttons ---------- */
export function north() { if (sk) return sk.north(); map?.easeTo({ bearing: 0, duration: 600 }); }
/** 3D button: returns true when the map is now tilted */
export function togglePitch() { if (!map) return false; const up = map.getPitch() <= 20; map.easeTo({ pitch: up ? tilt(58) : 0, duration: 700 }); return up; }
