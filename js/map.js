// MEDV map engine (v4). MapLibre GL JS 5 (BSD-3-Clause) draws MEDV's own vector tiles,
// made from open data: streets, buildings, parks and sea from OpenStreetMap contributors (ODbL)
// through Overture Maps. Map styles, markers, routes and the walking simulation are MEDV's own.
import { MAPD } from './mapdata.js';
import { heart } from './kit.js';

export const YOU = MAPD.you, PLACES = MAPD.places, PHARMA = MAPD.pharmacies;
export const MACHINES = ['a', 'b', 'c'], DUTIES = ['d', 'e'];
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

// Route geometry with distances along it, for drawing and for the walk simulation
for (const p of Object.values(PLACES)) {
  const c = p.route, acc = [0];
  for (let i = 1; i < c.length; i++) acc.push(acc[i - 1] + meters(c[i - 1], c[i]));
  p.acc = acc; p.len = acc[acc.length - 1];
  p.steps.forEach(s => { s.at = acc[Math.min(s.i, acc.length - 1)]; });
}
export const placeLL = id => PLACES[id] ? [PLACES[id].lon, PLACES[id].lat] : null;
export const gmaps = (lat, lon) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`;

/* ---------- Tiles and glyphs: packed files read with fetch (works offline and in sandboxed frames) ---------- */
// The claude.ai preview serves only text and media files, so its copy (tools/build_preview.py) ships these
// binary files as base64 inside small JSON files and sets this to true.
const BIN_AS_JSON = false;
const b64 = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer; const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
const getBin = url => BIN_AS_JSON
  ? fetch(url.replace(/\.(bin|pbf)$/, '.json')).then(r => r.ok ? r.json() : null).then(j => j ? b64(j.b64) : null)
  : fetch(url).then(r => r.ok ? r.arrayBuffer() : null);
const packs = new Map();
const packOf = (z, x, y) => z <= 13 ? 'base' : z === 14 ? `14-${x}-${y}` : `14-${x >> 1}-${y >> 1}`;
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
    let m = /^medv:\/\/t\/(\d+)\/(\d+)\/(\d+)/.exec(p.url);
    if (m) {
      const [z, x, y] = m.slice(1).map(Number), pk = await pack(packOf(z, x, y)), e = pk.idx.get(`${z}/${x}/${y}`);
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
    label: '#5B5D74', halo: 'rgba(255,255,255,.94)', hood: '#7F8197', waterLabel: '#6E93B5',
    ph: '#0E1133', phRing: '#FFFFFF', route: '#FF4658', route0: '#FF8C98', routeC: '#FFFFFF', walked: '#B9B7C6',
    sky: '#E6EEF7', horizon: '#F5F1EA', fog: '#F2F0EB'
  },
  dark: {
    land: '#0B0D21', green: '#0D1A20', green2: '#0F1D23', wood: '#0D1C21', sand: '#16162A', cem: '#0F1A21',
    edu: '#10122C', med: '#1A1230', plaza: '#11142E', shop: '#12142F', build: '#10122D', work: '#0F112A',
    water: '#05071A', shore: '#1A1E44', road: '#1E2246', roadC: '#0B0D21', major: '#2B305E', majorC: '#0B0D21',
    hw: '#3E2B52', hwC: '#0B0D21', path: '#262A50', rail: '#272B4E', b1: '#151A3B', b2: '#181E44', b3: '#1E2552',
    label: '#9296BE', halo: 'rgba(11,13,33,.92)', hood: '#7378A3', waterLabel: '#4A6894',
    ph: '#F3F4FA', phRing: '#0B0D21', route: '#FF5566', route0: '#FF9AA5', routeC: '#0B0D21', walked: '#3A3E66',
    sky: '#090B20', horizon: '#241A48', fog: '#0B0D21'
  }
};
const Z = (...s) => ['interpolate', ['exponential', 1.55], ['zoom'], ...s];
let routeData = { type: 'FeatureCollection', features: [] };
const phData = { type: 'FeatureCollection', features: PHARMA.map((p, i) => ({ type: 'Feature', id: i, properties: { id: p.id, n: p.name }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } })) };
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

export function style(theme = 'light', lang = 'fr') {
  const c = PAL[theme] || PAL.light, ar = lang === 'ar' && rtlOK;
  const font = ar ? ['Noto Sans Medium'] : ['Readex Pro Regular'], fontM = ar ? ['Noto Sans Medium'] : ['Readex Pro Medium'];
  const name = ar ? ['coalesce', ['get', 'na'], ['get', 'n']] : ['get', 'n'];
  const has = ar ? ['any', ['has', 'na'], ['has', 'n']] : ['has', 'n'];
  const k = v => ['==', ['get', 'k'], v];
  const fade = mz => ['interpolate', ['linear'], ['zoom'], mz, 0, mz + 0.6, 1];
  const RD = [
    ['svc', Z(14, 0.4, 16, 2.2, 18, 7.5), 14],
    ['minor', Z(13, 0.45, 15, 2.2, 16, 4.6, 18, 15), 13],
    ['mid', Z(12, 0.7, 14, 2.6, 16, 8, 18, 22), 12],
    ['major', Z(11, 0.8, 13, 2.2, 16, 11, 18, 28), 11],
    ['hw', Z(10, 1.1, 13, 3, 16, 14, 18, 34), 10]
  ];
  const roads = [];
  for (const [kk, w, mz] of RD) {
    const cmz = kk === 'minor' || kk === 'svc' ? 14.5 : mz;
    roads.push({ id: 'rc-' + kk, type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: cmz, filter: k(kk),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': kk === 'hw' ? c.hwC : kk === 'major' || kk === 'mid' ? c.majorC : c.roadC, 'line-gap-width': w, 'line-width': Z(12, 0.5, 16, 1, 18, 1.6), 'line-opacity': fade(cmz) } });
  }
  roads.push({ id: 'r-path', type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: 15, filter: k('path'),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': c.path, 'line-width': Z(15, 0.6, 18, 2.4), 'line-dasharray': [1.2, 1.6], 'line-opacity': fade(15) } });
  for (const [kk, w, mz] of RD) {
    roads.push({ id: 'r-' + kk, type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: mz, filter: k(kk),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': kk === 'hw' ? c.hw : kk === 'major' || kk === 'mid' ? c.major : c.road, 'line-width': w, 'line-opacity': fade(mz) } });
  }
  return {
    version: 8, name: 'MEDV ' + theme,
    glyphs: 'medv://g/{fontstack}/{range}.pbf',
    sources: {
      osm: { type: 'vector', tiles: ['medv://t/{z}/{x}/{y}'], minzoom: 10, maxzoom: 15, bounds: MAPD.bounds },
      route: { type: 'geojson', data: routeData, lineMetrics: true },
      ph: { type: 'geojson', data: phData },
      ocean: { type: 'geojson', data: OCEAN }
    },
    sky: { 'sky-color': c.sky, 'horizon-color': c.horizon, 'fog-color': c.fog, 'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.8, 'atmosphere-blend': 0 },
    light: { anchor: 'map', color: theme === 'dark' ? '#C4C8FF' : '#FFFFFF', intensity: theme === 'dark' ? 0.34 : 0.26, position: [1.3, 205, 40] },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': c.land } },
      { id: 'green', type: 'fill', source: 'osm', 'source-layer': 'green',
        paint: { 'fill-color': ['match', ['get', 'k'], 'wood', c.wood, 'sand', c.sand, 'cem', c.cem, 'pitch', c.green2, c.green], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0.5, 15, 1] } },
      { id: 'use', type: 'fill', source: 'osm', 'source-layer': 'use', minzoom: 14,
        paint: { 'fill-color': ['match', ['get', 'k'], 'edu', c.edu, 'med', c.med, 'plaza', c.plaza, 'shop', c.shop, 'build', c.build, c.work], 'fill-opacity': fade(14) } },
      { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': c.water } },
      { id: 'shore', type: 'line', source: 'osm', 'source-layer': 'water', filter: k('ocean'), paint: { 'line-color': c.shore, 'line-width': Z(11, 0.6, 16, 2), 'line-blur': 0.6 } },
      { id: 'canal', type: 'line', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': c.water, 'line-width': Z(13, 0.8, 17, 3) } },
      ...roads,
      { id: 'rail', type: 'line', source: 'osm', 'source-layer': 'roads', minzoom: 12, filter: ['match', ['get', 'k'], ['rail', 'tram'], true, false],
        paint: { 'line-color': c.rail, 'line-width': Z(12, 0.7, 16, 1.8, 18, 3), 'line-dasharray': [2.5, 2] } },
      { id: 'bld-flat', type: 'fill', source: 'osm', 'source-layer': 'buildings', minzoom: 15, layout: { visibility: lite ? 'visible' : 'none' },
        paint: { 'fill-color': c.b2, 'fill-outline-color': c.b3, 'fill-opacity': fade(15) } },
      { id: 'bld', type: 'fill-extrusion', source: 'osm', 'source-layer': 'buildings', minzoom: 15, layout: { visibility: lite ? 'none' : 'visible' },
        paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'h'], 4, c.b1, 18, c.b2, 50, c.b3],
          'fill-extrusion-height': ['interpolate', ['cubic-bezier', 0.2, 0.8, 0.2, 1], ['zoom'], 15, 0, 15.9, ['get', 'h']],
          'fill-extrusion-base': 0, 'fill-extrusion-opacity': theme === 'dark' ? 0.94 : 0.9, 'fill-extrusion-vertical-gradient': true } },
      { id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.route, 'line-width': Z(13, 8, 16, 18, 18, 34), 'line-blur': Z(13, 6, 18, 16), 'line-opacity': (theme === 'dark' ? 0.5 : 0.28) * Math.min(1, gradP * 1.4) } },
      { id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-width': Z(13, 5, 16, 9.5, 18, 17), 'line-gradient': caseGrad(c.routeC) } },
      { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-width': Z(13, 3, 16, 6, 18, 11), 'line-gradient': routeGradient(c) } },
      { id: 'ph-dot', type: 'circle', source: 'ph', minzoom: 12, maxzoom: 15,
        paint: { 'circle-radius': Z(12, 2.4, 15, 4.5), 'circle-color': c.ph, 'circle-stroke-color': c.phRing, 'circle-stroke-width': 1.3 } },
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
      { id: 'ocean-label', type: 'symbol', source: 'ocean', layout: { 'text-field': OCEAN_NAME[ar ? 'ar' : lang === 'ar' ? 'fr' : lang] || OCEAN_NAME.fr, 'text-font': fontM, 'text-size': Z(11, 12, 16, 16), 'text-letter-spacing': ar ? 0 : 0.18 },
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
  const duty = DUTIES.includes(id), b = el(`mk ${duty ? 'mk-d' : 'mk-m'}`, duty
    ? '<span class="pin"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z" fill="currentColor"/></svg><i class="moon"></i></span><span class="tag"></span>'
    : `<span class="ring"></span><span class="pin">${heart(24)}</span><span class="tag"></span>`, 'button');
  b.dataset.id = id; b.type = 'button';
  b.addEventListener('click', e => { e.stopPropagation(); onPick({ kind: duty ? 'duty' : 'machine', id }); });
  return b;
}
function addMarkers() {
  mk.you = new (ML().Marker)({ element: youEl(), pitchAlignment: 'map', rotationAlignment: 'map' }).setLngLat(YOU).addTo(map);
  for (const id of [...MACHINES, ...DUTIES]) mk[id] = new (ML().Marker)({ element: placeEl(id), anchor: 'bottom' }).setLngLat(placeLL(id)).addTo(map);
  relabel();
}
export function relabel() {
  for (const id of [...MACHINES, ...DUTIES]) {
    const e = sk ? sk.el(id) : mk[id]?.getElement(); if (!e) continue;
    e.querySelector('.tag').textContent = label(id); e.setAttribute('aria-label', label(id, true));
  }
}
export function select(id) { if (sk) return sk.select(id); for (const k of [...MACHINES, ...DUTIES]) mk[k]?.getElement().classList.toggle('on', k === id); }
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
      you: YOU, pharma: PHARMA, ids: [...MACHINES, ...DUTIES], theme: cur.theme, camera: o.camera || CAM.hero(),
      youEl, placeEl, placeLL, route: id => PLACES[id].route, place: id => PLACES[id],
      onPick: pk => onPick(pk), onRotate: o.onRotate
    });
    document.documentElement.classList.add('map-sketch');
    relabel(); o.onReady?.();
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
      maxBounds: [[-7.735, 33.52], [-7.54, 33.655]], minZoom: 11.5, maxZoom: 19, maxPitch: 72, attributionControl: false,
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
  hero: () => { const a = placeLL('a'), th = bearing(YOU, a), b = cur.lang === 'ar' ? ((2 * th + 28 + 540) % 360) - 180 : -28; return { center: mid(YOU, a), zoom: 16.05, pitch: tilt(62), bearing: b }; },
  explore: () => ({ center: [YOU[0] + 0.0009, YOU[1] + 0.0002], zoom: 15.35, pitch: tilt(50), bearing: -14 }),
  place: id => ({ center: placeLL(id), zoom: 16.9, pitch: tilt(58), bearing: -18 }),
  you: () => ({ center: YOU, zoom: 16.4, pitch: tilt(52), bearing: -14 })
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
  const c = PLACES[id].route, b = new (ML().LngLatBounds)(c[0], c[0]);
  c.forEach(p => b.extend(p)); b.extend(YOU);
  const cam = map.cameraForBounds(b, { padding: { top: 36, bottom: 36, left: 40, right: 40 }, bearing: -12, maxZoom: 17.4 });
  if (cam) map.flyTo({ center: cam.center, zoom: cam.zoom - 0.15, pitch: tilt(44), bearing: -12, duration: reduced() ? 0 : 1500, essential: true, curve: 1.2 });
}

/* ---------- Route drawing ---------- */
function setRoute(id) {
  routeData = id ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: PLACES[id].route } } : { type: 'FeatureCollection', features: [] };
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
  if (sk) return sk.showRoute(id, o);
  if (!map) return;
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

/* ---------- Walking simulation (demo): the dot follows the real route ---------- */
function along(p, d) {
  const a = p.acc, c = p.route;
  let i = 1; while (i < a.length - 1 && a[i] < d) i++;
  const k = Math.max(0, Math.min(1, (d - a[i - 1]) / ((a[i] - a[i - 1]) || 1)));
  return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * k, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * k];
}
const headingAt = (p, d) => bearing(along(p, Math.max(0, d - 6)), along(p, Math.min(p.len, d + 22)));
export function startNav(id, cb = () => {}, o = {}) {
  if (sk) return sk.startNav(id, cb, o);
  stopNav(); stopOrbit();
  const p = PLACES[id]; if (!map || !p || !mk.you) return null;
  cancelAnimationFrame(drawId); setRoute(id); gradP = 1; walkedP = 0; paintRoute();
  const dur = o.duration || (15000 + p.len * 9);
  let t0 = 0, last = 0, hd = headingAt(p, 0), raf = 0, paused = false;
  mk.you.getElement().classList.add('nav'); map.getContainer().classList.add('navving');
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
    const si = p.steps.findIndex(s => s.at > d + 1);
    cb({ d, left: Math.max(0, p.len - d), step: si, toNext: si === -1 ? Math.max(0, p.len - d) : p.steps[si].at - d, done: k >= 1 });
    if (k < 1) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  navRun = { stop: () => cancelAnimationFrame(raf), pause: v => { paused = v; } };
  return navRun;
}
export function stopNav() {
  if (sk) return sk.stopNav();
  navRun?.stop(); navRun = null; map?.getContainer().classList.remove('navving');
  if (mk.you) { mk.you.setLngLat(YOU); mk.you.setRotation(0); mk.you.getElement().classList.remove('nav'); }
  if (walkedP) { walkedP = 0; paintRoute(); }
}

/* ---------- Map buttons ---------- */
export function north() { if (sk) return sk.north(); map?.easeTo({ bearing: 0, duration: 600 }); }
/** 3D button: returns true when the map is now tilted */
export function togglePitch() { if (!map) return false; const up = map.getPitch() <= 20; map.easeTo({ pitch: up ? tilt(58) : 0, duration: 700 }); return up; }
