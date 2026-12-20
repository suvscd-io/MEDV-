// MEDV map engine, made for this app: real streets of central Casablanca drawn in MEDV style,
// with our own pins, drag, pinch and wheel zoom, momentum, and an animated walking route.
import { MAPD } from './mapdata.js';

export const MW = MAPD.w, MH = MAPD.h;
export const YOU = { x: MAPD.you[0], y: MAPD.you[1] };
export const PLACE = MAPD.places;
export const PHARMA = MAPD.pharmacies;
export const LABELS = MAPD.labels;
const LY = MAPD.layers;

// Map metres to latitude and longitude (for Google Maps links).
export const toLatLon = (x, y) => ({ lat: MAPD.lat0 - y / MAPD.ky, lon: MAPD.lon0 + x / MAPD.kx });

let BASE = '';
const base = () => BASE || (BASE = `<rect class="m-land" x="-2000" y="-2000" width="${MW + 4000}" height="${MH + 4000}"/>
<path class="m-sea" d="${LY.sea}"/><path class="m-green" d="${LY.green}"/><path class="m-med" d="${LY.med}"/><path class="m-edu" d="${LY.edu}"/><path class="m-pitch" d="${LY.pitch}"/><path class="m-water" d="${LY.water}"/>
<path class="m-trees" d="${LY.trees}"/>
<path class="m-path" d="${LY.path}"/><path class="m-svc" d="${LY.service}"/>
<path class="m-case m-major" d="${LY.major}"/><path class="m-case m-mid" d="${LY.mid}"/>
<path class="m-minor" d="${LY.minor}"/><path class="m-mid" d="${LY.mid}"/><path class="m-major" d="${LY.major}"/>
<path class="m-rail" d="${LY.rail}"/>`);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - Math.pow(1 - t, 3);

/*
  createMap(el, o)
  o.pins: [{ x, y, html, cls, a, v, label }]  (HTML pins that keep their size)
  o.route: SVG path in map metres; o.walker: true to animate a dot along it
  o.labels: true to show place names; o.fit: [{x,y}] points to frame; o.inset: {top, bottom, side}
  o.interactive: drag and zoom; o.s: scale in pixels per metre; o.center: {x,y}
*/
export function createMap(el, o = {}) {
  const ins = { top: 0, bottom: 0, side: 0, ...(o.inset || {}) };
  el.classList.add('cmap');
  el.innerHTML = `<svg class="cm-svg" preserveAspectRatio="none" aria-hidden="true"><g class="cm-base">${base()}</g>${o.route ? `<path class="cm-route-bg" d="${o.route}" pathLength="100"/><path class="cm-route" d="${o.route}" pathLength="100"/>` : ''}</svg><div class="cm-lab"></div><div class="cm-pins"></div>`;
  const svg = el.firstElementChild, labL = el.children[1], pinL = el.children[2];
  const route = svg.querySelector('.cm-route');
  let w = el.clientWidth || 393, h = el.clientHeight || 400;
  const sMin = () => Math.max(Math.min((w - 2 * ins.side) / MW, (h - ins.top - ins.bottom) / MH) * 1.02, .06), sMax = 2.6;
  let s = o.s || .3, cx = (o.center || YOU).x, cy = (o.center || YOU).y;

  // Pins and labels are HTML, so they stay sharp and the same size at every zoom.
  const pins = (o.pins || []).map(p => {
    const b = document.createElement(p.a ? 'button' : 'div');
    b.className = 'pin ' + (p.cls || '');
    if (p.a) { b.dataset.a = p.a; b.dataset.v = p.v; }
    if (p.label) b.setAttribute('aria-label', p.label);
    b.innerHTML = p.html;
    if (p.delay != null) b.style.setProperty('--d', p.delay + 's');
    pinL.appendChild(b);
    return { ...p, el: b };
  });
  const youEl = o.you === false ? null : Object.assign(document.createElement('div'), { className: 'pin you' + (o.youCls ? ' ' + o.youCls : ''), innerHTML: (o.radar ? '<i class="rd"></i><i class="rd"></i><i class="rd"></i>' : '') + '<i class="yh"></i><i class="cone"></i><i class="yd"></i>' });
  if (youEl) pinL.appendChild(youEl);
  const labs = (o.labels ? o.labelList || [] : []).map(l => {
    const d = document.createElement('span');
    d.className = 'mlab ' + l.k; d.textContent = l.text;
    labL.appendChild(d);
    return { ...l, el: d };
  });
  let walker = null;
  if (o.walker && route) {
    walker = Object.assign(document.createElement('div'), { className: 'pin you walker', innerHTML: '<i class="yh"></i><i class="yd"></i>' });
    pinL.appendChild(walker);
  }

  // ---------- Camera ----------
  const offY = () => (ins.top - ins.bottom) / 2;  // the visible middle, above any sheet
  const view = () => ({ x0: cx - w / 2 / s, y0: cy - (h / 2 + offY()) / s });
  const keepIn = () => {
    s = clamp(s, sMin(), sMax);
    const vw = (w - 2 * ins.side) / s, vh = (h - ins.top - ins.bottom) / s;
    cx = vw >= MW ? MW / 2 : clamp(cx, vw / 2, MW - vw / 2);
    cy = vh >= MH ? MH / 2 : clamp(cy, vh / 2, MH - vh / 2);
  };
  const toPx = (x, y, v = view()) => [(x - v.x0) * s, (y - v.y0) * s];
  let walkPt = null;
  function draw() {
    keepIn();
    const v = view();
    svg.setAttribute('viewBox', `${v.x0} ${v.y0} ${w / s} ${h / s}`);
    svg.style.setProperty('--px', 1 / s);
    for (const p of pins) { const [x, y] = toPx(p.x, p.y, v); p.el.style.transform = `translate(${x}px,${y}px)`; }
    if (youEl) { const [x, y] = toPx(YOU.x, YOU.y, v); youEl.style.transform = `translate(${x}px,${y}px)`; }
    if (walker && walkPt) { const [x, y] = toPx(walkPt.x, walkPt.y, v); walker.style.transform = `translate(${x}px,${y}px)`; }
    for (const l of labs) {
      const [x, y] = toPx(l.x, l.y, v);
      l.el.style.transform = `translate(${x}px,${y}px)`;
      l.el.classList.toggle('off', s < (l.z ? .42 : .14) || x < -80 || y < -40 || x > w + 80 || y > h + 40);
    }
    el.classList.toggle('far', s < .22);
    el.classList.toggle('near', s > .7);
  }
  let raf = 0;
  const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };

  let anim = 0;
  function flyTo(tx, ty, ts, ms = 650) {
    cancelAnimationFrame(anim);
    const x0 = cx, y0 = cy, s0 = s, t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
    const step = now => {
      const k = ease(Math.min(1, (now - t0) / ms));
      // zoom in log space so it feels even
      s = Math.exp(Math.log(s0) + (Math.log(ts) - Math.log(s0)) * k);
      cx = x0 + (tx - x0) * k; cy = y0 + (ty - y0) * k;
      draw();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function fitTo(pts, pad = 56, max = 1.2) {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    const ts = clamp(Math.min((w - 2 * pad - 2 * ins.side) / Math.max(bx1 - bx0, 1), (h - ins.top - ins.bottom - 2 * pad) / Math.max(by1 - by0, 1)), sMin(), max);
    return { x: (bx0 + bx1) / 2, y: (by0 + by1) / 2, s: ts };
  }
  const zoomAt = (k, px, py) => {
    // keep the map point under (px, py) in place
    const v = view(), mx = v.x0 + px / s, my = v.y0 + py / s;
    const ns = clamp(s * k, sMin(), sMax);
    cx = mx - (px - w / 2) / ns; cy = my - (py - h / 2 - offY()) / ns; s = ns;
  };

  // ---------- Gestures ----------
  if (o.interactive) {
    el.classList.add('live');
    const P = new Map();
    let last = null, moved = 0, vel = [0, 0], tPrev = 0, pinch = null, momentum = 0;
    const local = e => { const r = el.getBoundingClientRect(), z = r.width / el.offsetWidth || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      cancelAnimationFrame(anim); cancelAnimationFrame(momentum);
      P.set(e.pointerId, local(e));
      if (P.size === 1) { last = local(e); moved = 0; vel = [0, 0]; tPrev = performance.now(); }
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
      }
    });
    el.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return;
      const p = local(e); P.set(e.pointerId, p);
      if (P.size >= 2 && pinch) {
        const [a, b] = [...P.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        cx -= (m[0] - pinch.m[0]) / s; cy -= (m[1] - pinch.m[1]) / s;
        zoomAt((pinch.s * d / pinch.d) / s, m[0], m[1]);
        pinch.m = m; moved += 10; redraw(); return;
      }
      if (!last) return;
      const dx = p[0] - last[0], dy = p[1] - last[1], now = performance.now();
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6 && !el.hasPointerCapture(e.pointerId)) { try { el.setPointerCapture(e.pointerId); } catch { /* fine */ } el.classList.add('dragging'); }
      cx -= dx / s; cy -= dy / s;
      const dt = Math.max(1, now - tPrev); vel = [dx / dt, dy / dt]; tPrev = now;
      last = p; redraw();
    });
    const up = e => {
      P.delete(e.pointerId);
      if (P.size === 1) { last = [...P.values()][0]; pinch = null; return; }
      if (P.size) return;
      pinch = null; last = null; el.classList.remove('dragging');
      if (moved > 6) {
        el.dataset.nc = '1'; setTimeout(() => delete el.dataset.nc, 60);
        // glide a little after the finger leaves, like a real map
        let [vx, vy] = vel; if (performance.now() - tPrev > 80) vx = vy = 0;
        const glide = () => { vx *= .93; vy *= .93; cx -= vx * 16 / s; cy -= vy * 16 / s; draw(); if (Math.hypot(vx, vy) > .02) momentum = requestAnimationFrame(glide); };
        if (Math.hypot(vx, vy) > .1) momentum = requestAnimationFrame(glide);
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    // A drag never counts as a tap on a pin
    el.addEventListener('click', e => { if (el.dataset.nc) { e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('wheel', e => {
      e.preventDefault(); cancelAnimationFrame(anim);
      const [px, py] = local(e);
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), px, py); redraw();
    }, { passive: false });
    el.addEventListener('dblclick', e => {
      if (e.target.closest('.pin')) return;
      const [px, py] = local(e), v = view();
      flyTo(v.x0 + px / s, v.y0 + py / s, Math.min(sMax, s * 2), 450);
    });
  }

  // ---------- Walking dot along the route ----------
  let wa = 0;
  function walk(ms = 8000, onEnd, onTick) {
    if (!route || !walker) return;
    const len = route.getTotalLength(), t0 = performance.now();
    cancelAnimationFrame(wa);
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const p = route.getPointAtLength(len * e); walkPt = { x: p.x, y: p.y };
      onTick?.(e);
      draw();
      if (k < 1) wa = requestAnimationFrame(step); else onEnd?.();
    };
    wa = requestAnimationFrame(step);
  }

  const ro = new ResizeObserver(() => { const nw = el.clientWidth, nh = el.clientHeight; if (nw && nh && (nw !== w || nh !== h)) { w = nw; h = nh; draw(); } });
  ro.observe(el);
  if (o.fit) { const f = fitTo(o.fit, o.pad ?? 56, o.maxS ?? 1.2); s = f.s; cx = f.x; cy = f.y; }
  draw();
  const ctl = {
    el, draw, flyTo, fitTo, walk,
    zoom: k => { const f = { x: cx, y: cy }; flyTo(f.x, f.y, clamp(s * k, sMin(), sMax), 380); },
    recenter: () => flyTo(YOU.x, YOU.y, Math.max(s, .5), 600),
    focus: (x, y, ts) => flyTo(x, y, ts || Math.max(s, .55), 600),
    pins: () => pins,
    get s() { return s; },
    destroy: () => { ro.disconnect(); cancelAnimationFrame(anim); cancelAnimationFrame(wa); }
  };
  el._map = ctl;
  return ctl;
}

// Google Maps directions, walking. Real pharmacies go by name and address, demo places by coordinates.
export const gmaps = place => {
  const dest = place.name ? `${place.name}, ${place.addr ? place.addr + ', ' : ''}Casablanca` : `${place.lat},${place.lon}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=walking`;
};
