// MEDV fallback map: a flat drawing of the real streets (js/mapsketch.js), used when the phone cannot draw the
// 3D map (no WebGL, or the map library did not load). Same markers, routes, cameras and walking simulation as
// js/map.js, so every screen keeps working. Plain SVG and HTML, no library.
import { SKETCH } from './mapsketch.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const ZADJ = -0.3; // a flat map needs a little less zoom than the tilted 3D one to show the same streets

export function makeSketch(container, o) {
  const [KX, KY] = SKETCH.k, Y = o.you, LAT = Y[1] * Math.PI / 180;
  const xy = ll => [(ll[0] - Y[0]) * KX, (Y[1] - ll[1]) * KY];
  const toLL = p => [Y[0] + p[0] / KX, Y[1] - p[1] / KY];
  const scaleOf = z => 2 ** (z + ZADJ) / (156543.03 * Math.cos(LAT));
  const zoomOf = s => Math.log2(s * 156543.03 * Math.cos(LAT)) - ZADJ;

  /* ---------- Drawing ---------- */
  const wrap = document.createElement('div'); wrap.className = 'sk';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'sk-svg'); svg.setAttribute('aria-hidden', 'true');
  const R = SKETCH.roads;
  svg.innerHTML = `<g class="sk-w">
    <path class="sk-water" d="${SKETCH.water}"/><path class="sk-green" d="${SKETCH.green}"/>
    <path class="sk-c sk-minor" d="${R.minor}"/><path class="sk-c sk-mid" d="${R.mid}"/><path class="sk-c sk-major" d="${R.major}"/><path class="sk-c sk-hw" d="${R.hw}"/>
    <path class="sk-r sk-minor" d="${R.minor}"/><path class="sk-r sk-mid" d="${R.mid}"/><path class="sk-r sk-major" d="${R.major}"/><path class="sk-r sk-hw" d="${R.hw}"/>
    <g class="sk-route"><path class="glow" pathLength="1"/><path class="case" pathLength="1"/><path class="line" pathLength="1"/><path class="walked" pathLength="1"/></g></g>`;
  const world = svg.querySelector('.sk-w'), rt = svg.querySelector('.sk-route'), rpaths = [...rt.querySelectorAll('path')];
  const layer = document.createElement('div'); layer.className = 'sk-mks';
  wrap.append(svg, layer); container.appendChild(wrap);
  container.classList.add('sketch');

  /* ---------- Markers (the same elements and styles as the 3D map) ---------- */
  const mks = [];
  const addMk = (elm, ll, anchor) => { const h = document.createElement('div'); h.className = 'sk-mk ' + anchor; h.appendChild(elm); layer.appendChild(h); const m = { h, p: xy(ll), elm }; mks.push(m); return m; };
  for (const ph of o.pharma) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sk-ph'; b.setAttribute('aria-label', ph.name);
    b.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z" fill="currentColor"/></svg>';
    b.addEventListener('click', e => { e.stopPropagation(); o.onPick({ kind: 'pharmacy', id: ph.id }); });
    addMk(b, [ph.lon, ph.lat], 'c');
  }
  const you = addMk(o.youEl(), Y, 'c');
  if (o.hideYou) you.elm.style.display = 'none';
  const places = {};
  for (const id of o.ids) places[id] = addMk(o.placeEl(id), o.placeLL(id), 'b');

  /* ---------- Camera ---------- */
  let W = 1, H = 1, cam = { p: [0, 0], z: 16, b: 0 }, padding = { top: 0, bottom: 0, left: 0, right: 0 }, tween = 0, rot = 0;
  const measure = () => { W = container.clientWidth || 1; H = container.clientHeight || 1; };
  const centerPx = () => [padding.left + (W - padding.left - padding.right) / 2, padding.top + (H - padding.top - padding.bottom) / 2];
  const project = (p, c = cam) => {
    const s = scaleOf(c.z), t = -c.b * Math.PI / 180, dx = (p[0] - c.p[0]) * s, dy = (p[1] - c.p[1]) * s, [cx, cy] = centerPx();
    return [cx + dx * Math.cos(t) - dy * Math.sin(t), cy + dx * Math.sin(t) + dy * Math.cos(t)];
  };
  const draw = () => {
    const s = scaleOf(cam.z), [cx, cy] = centerPx();
    world.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${(-cam.b).toFixed(2)}) scale(${s.toFixed(5)}) translate(${(-cam.p[0]).toFixed(1)} ${(-cam.p[1]).toFixed(1)})`);
    world.style.setProperty('--w', (Math.max(0.55, Math.min(1.7, 2 ** ((cam.z - 16) * 0.55))) / s).toFixed(4));
    for (const m of mks) { const [x, y] = project(m.p); m.h.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
    you.elm.style.setProperty('--rot', `${rot - cam.b}deg`);
    o.onRotate?.(cam.b);
  };
  const clampZ = z => Math.max(13.4, Math.min(18.2, z));
  const box = SKETCH.box, clampP = p => [Math.max(box[0], Math.min(box[2], p[0])), Math.max(box[1], Math.min(box[3], p[1]))];
  const ease = k => 1 - Math.pow(1 - k, 3);
  function go(target, dur, done) {
    cancelAnimationFrame(tween);
    const a = { p: cam.p.slice(), z: cam.z, b: cam.b }, pa = { ...padding }, pb = target.padding ? { ...padding, ...target.padding } : pa;
    const b = { p: target.p ? clampP(target.p) : a.p, z: target.z != null ? clampZ(target.z) : a.z, b: target.b != null ? target.b : a.b };
    const db = ((b.b - a.b + 540) % 360) - 180;
    if (!dur || reduced()) { cam = { p: b.p, z: b.z, b: a.b + db }; padding = pb; draw(); done?.(); return; }
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = ease(k);
      cam = { p: [a.p[0] + (b.p[0] - a.p[0]) * e, a.p[1] + (b.p[1] - a.p[1]) * e], z: a.z + (b.z - a.z) * e, b: a.b + db * e };
      for (const key of ['top', 'bottom', 'left', 'right']) padding[key] = pa[key] + (pb[key] - pa[key]) * e;
      draw();
      if (k < 1) tween = requestAnimationFrame(step); else { tween = 0; done?.(); }
    };
    tween = requestAnimationFrame(step);
  }
  const camTo = (c, opts = {}) => go({ p: c.center ? xy(c.center) : undefined, z: c.zoom, b: c.bearing, padding: opts.padding }, opts.duration ?? 1200);
  function fit(points, pad, bearing, dur, maxZoom = 17.4) {
    measure();
    const t = -bearing * Math.PI / 180, r = points.map(p => [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t)]);
    const xs = r.map(q => q[0]), ys = r.map(q => q[1]), w = Math.max(40, Math.max(...xs) - Math.min(...xs)), h = Math.max(40, Math.max(...ys) - Math.min(...ys));
    const P = { ...padding, ...pad }, aw = Math.max(60, W - P.left - P.right - 80), ah = Math.max(60, H - P.top - P.bottom - 72);
    const s = Math.min(aw / w, ah / h), mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
    const c = [mx * Math.cos(-t) - my * Math.sin(-t), mx * Math.sin(-t) + my * Math.cos(-t)];
    go({ p: c, z: Math.min(maxZoom, zoomOf(s)), b: bearing, padding: pad }, dur);
  }

  /* ---------- Touch: drag to move, pinch or wheel to zoom ---------- */
  const pts = new Map(); let g0 = null;
  const unrot = (dx, dy) => { const t = cam.b * Math.PI / 180; return [dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t)]; };
  wrap.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    cancelAnimationFrame(tween); pts.set(e.pointerId, [e.clientX, e.clientY]); wrap.setPointerCapture?.(e.pointerId);
    g0 = { cam: { ...cam, p: cam.p.slice() }, pts: new Map([...pts].map(([k, v]) => [k, v.slice()])) };
  });
  wrap.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !g0) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const now = [...pts.values()], was = [...pts.keys()].map(k => g0.pts.get(k)).filter(Boolean);
    if (now.length !== was.length) return;
    const mid = a => [a.reduce((s, q) => s + q[0], 0) / a.length, a.reduce((s, q) => s + q[1], 0) / a.length];
    const [m1, m0] = [mid(now), mid(was)];
    let z = g0.cam.z;
    if (now.length > 1) { const d = a => Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); z = clampZ(g0.cam.z + Math.log2(d(now) / Math.max(1, d(was)))); }
    const s = scaleOf(z), [dx, dy] = unrot(m1[0] - m0[0], m1[1] - m0[1]);
    cam = { p: clampP([g0.cam.p[0] - dx / s, g0.cam.p[1] - dy / s]), z, b: g0.cam.b }; draw();
  });
  const up = e => { pts.delete(e.pointerId); g0 = pts.size ? { cam: { ...cam, p: cam.p.slice() }, pts: new Map([...pts].map(([k, v]) => [k, v.slice()])) } : null; };
  wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
  wrap.addEventListener('wheel', e => { e.preventDefault(); go({ z: cam.z - e.deltaY / 300 }, 0); }, { passive: false });

  /* ---------- Routes and the walking simulation ---------- */
  let routeId = null, nav = null;
  const setRoute = (id, animate, delay = 0) => {
    routeId = id;
    const d = id ? 'M' + o.route(id).map(ll => xy(ll).map(v => v.toFixed(1)).join(' ')).join('L') : '';
    rpaths.forEach(p => p.setAttribute('d', d));
    rt.classList.remove('draw', 'drawn'); rt.style.setProperty('--walked', 0); rt.style.setProperty('--delay', `${delay}ms`);
    if (!id) return;
    if (!animate || reduced()) { rt.classList.add('drawn'); return; }
    void rt.getBoundingClientRect(); rt.classList.add('draw');
  };
  const along = (p, d) => { const a = p.acc, c = p.route; let i = 1; while (i < a.length - 1 && a[i] < d) i++; const k = Math.max(0, Math.min(1, (d - a[i - 1]) / ((a[i] - a[i - 1]) || 1))); return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * k, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * k]; };
  const routePts = id => [...o.route(id).map(xy), xy(Y)];

  const api = {
    sketch: true,
    resize() { measure(); draw(); },
    setTheme(t) { container.dataset.sk = t; },
    camera(c, opts = {}) { camTo(c, opts); },
    pad(p, dur = 0) { go({ padding: p }, dur); },
    fitRoute(id, sheetPad) { fit(routePts(id), { ...sheetPad, top: (sheetPad?.top || 0) + 36, bottom: (sheetPad?.bottom || 0) + 36 }, -12, 1300); },
    showRoute(id, opts = {}) { setRoute(id, opts.animate !== false, opts.delay || 0); },
    clearRoute() { setRoute(null); },
    select(id) { for (const k of o.ids) places[k].elm.classList.toggle('on', k === id); },
    startNav(id, cb, opts = {}) {
      api.stopNav();
      const p = o.place(id); if (!p) return null;
      setRoute(id, false); you.elm.classList.add('nav'); container.classList.add('navving');
      fit(routePts(id), { top: 200, bottom: Math.round(H * 0.24), left: 8, right: 64 }, cam.b, 900, 17.6);
      const dur = opts.duration || (15000 + p.len * 9);
      let t0 = 0, raf = 0;
      const frame = t => {
        if (!t0) t0 = t;
        const k = Math.min(1, (t - t0) / dur), d = p.len * k, ll = along(p, d), ah = along(p, Math.min(p.len, d + 22)), bh = along(p, Math.max(0, d - 6));
        you.p = xy(ll); rot = Math.atan2((ah[0] - bh[0]) * KX, (ah[1] - bh[1]) * KY) * 180 / Math.PI;
        rt.style.setProperty('--walked', Math.max(0.0001, d / p.len)); draw();
        const si = p.steps.findIndex(s => s.at > d + 1);
        cb({ d, left: Math.max(0, p.len - d), step: si, toNext: si === -1 ? Math.max(0, p.len - d) : p.steps[si].at - d, done: k >= 1 });
        if (k < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      nav = { stop: () => cancelAnimationFrame(raf) };
      return nav;
    },
    stopNav() {
      nav?.stop(); nav = null; container.classList.remove('navving');
      you.p = xy(Y); rot = 0; you.elm.classList.remove('nav'); rt.style.setProperty('--walked', 0); draw();
    },
    north() { go({ b: 0 }, 600); },
    el: id => places[id]?.elm,
    center: () => toLL(cam.p)
  };
  measure(); api.setTheme(o.theme);
  const c0 = o.camera; cam = { p: xy(c0.center), z: c0.zoom, b: c0.bearing || 0 }; draw();
  new ResizeObserver(() => api.resize()).observe(container);
  requestAnimationFrame(() => wrap.classList.add('on'));
  api.showYou = v => { you.elm.style.display = v ? '' : 'none'; };
  return api;
}
