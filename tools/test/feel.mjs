// How the app feels on real phone sizes: every screen is scrolled to its end with a touch gesture, at 360 x 740,
// 393 x 851 and 412 x 915, French and Arabic, light and dark. Checks:
//   (1) on a screen with the tab bar, the last content ends at least 16 px above the bar;
//   (2) a bar that stays on screen (sticky, fixed, the tab bar) hides what scrolls under it: opaque (alpha 0.94 or more),
//       or frosted glass (a blur of 12 px or more on a background of alpha 0.8 or more), and nothing is drawn over it;
//   (3) nothing is wider than the screen, and a drag down cannot reload the app (pull to refresh);
//   (4) at 393 x 851, with the processor 4 times slower, a 1 s touch scroll keeps 50 frames a second (screens without the map).
// Usage: node tools/test/feel.mjs http://localhost:8000/ test-shots/ [360|393|412] [fr|ar] [light|dark]
// Prints each problem, exit 1 if any.
import fs from 'fs';
import { open, boot, sleep, gps } from './_browser.mjs';
const [BASE = 'http://localhost:8000/', OUT = 'test-shots/', ONLY_SIZE, ONLY_LANG, ONLY_THEME] = process.argv.slice(2);
const SIZES = { 360: [360, 740], 393: [393, 851], 412: [412, 915] };
fs.mkdirSync(OUT, { recursive: true });
let problems = 0, slowest = null;
const say = (where, what) => { problems++; console.log(`${where}: ${what}`); };

// Open a screen with the app's own modules (same instances as the app)
const nav = (pg, code) => pg.evaluate(async c => {
  const [M, { API, S, save }, SC] = await Promise.all([import('/js/map.js'), import('/js/state.js'), import('/js/screens.js')]);
  const order = () => { if (!S.orders.find(o => o.status !== 'done' && o.until > Date.now())) S.orders.unshift({ k: 'para', mach: 'a', lane: 'A1', code: 'K7F29Q', pin: '482913', pay: 'cash', paid: false, email: '', paper: true, at: Date.now(), until: Date.now() + 30 * 60000, status: 'ready' }); save(); };
  const q = s => document.querySelector(s);
  // eslint-disable-next-line no-new-func
  await new Function('M', 'API', 'S', 'save', 'SC', 'order', 'q', `return (async () => { ${c} })()`)(M, API, S, save, SC, order, q);
}, code);

// [name, code, wait in ms, has the map]
const SCREENS = [
  ['home', `API.tab('home')`, 3200, true], ['search', `API.go('search', { q: '' })`, 1300], ['search-results', `API.replace('search', { q: 'mal' })`, 1300],
  ['symptom', `API.go('sym', { x: 'nose' })`], ['product', `API.go('product', { k: 'para' })`], ['leaflet', `API.go('leaflet', { k: 'para' })`],
  ['question', `API.go('q', { k: 'para', i: 1, ans: ['next'], picked: ['aMe'] })`], ['result', `API.go('res', { kind: 'stop', k: 'para' })`],
  ['result-ok', `API.go('res', { kind: 'ok', k: 'para' })`, 1500], ['checkout', `SC.checkout('para')`, 1500],
  ['pass', `API.closeModal(true); order(); API.go('pass', {}, 'up')`, 1500], ['code', `API.go('code', {}, 'up')`, 1500],
  ['machine', `API.go('machine', {}, 'up')`, 1500], ['done', `API.replace('done')`, 1500],
  ['map', `API.tab('map')`, 3000, true], ['place', `API.tab('map', { place: 'a' })`, 2800, true], ['route', `API.tab('map', { route: 'b' })`, 3000, true],
  ['machine-page', `API.go('mach', { x: 'a' })`, 1500], ['boxes', `API.tab('orders')`], ['profile', `API.tab('me')`],
  ['signin', `API.go('signin')`], ['health', `API.go('health')`], ['help', `API.go('help')`, 1500],
  ['dose', `S.dose = { para: { who: 'a50', log: [[Date.now() - 5400000, 1], [Date.now() - 600000, 2]] } }; API.go('dose', { k: 'para' })`, 1300],
  ['faq', `API.go('faq')`], ['privacy', `API.go('privacy')`], ['credits', `API.go('credits')`], ['about', `API.go('about')`]
];

// The element that scrolls on this screen: from the point where a thumb would be, up to the first scrolling box
const findScroller = (pg, map) => pg.evaluate(map => {
  const W = innerWidth, H = innerHeight, card = document.querySelector('.modal.on .card');
  const r0 = card?.getBoundingClientRect(), x = W / 2, y = card ? r0.top + r0.height * 0.5 : H * (map ? 0.8 : 0.5);
  let e = document.elementFromPoint(x, y);
  while (e && e !== document.body) {
    const s = getComputedStyle(e);
    if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2) { e.setAttribute('data-feel', ''); return { x, y, range: e.scrollHeight - e.clientHeight }; }
    e = e.parentElement;
  }
  return null;
}, map);

const audit = pg => pg.evaluate(() => {
  const W = innerWidth, H = innerHeight, out = [], sc = document.querySelector('[data-feel]');
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && !e.closest('[hidden], .dim'); };
  const name = e => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  // alpha of a computed colour: rgb(), rgba() or color(srgb r g b / a)
  const alpha = c => {
    c = String(c); let m = c.match(/rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; }
    m = c.match(/color\([^)]*?\/\s*([\d.]+)\)/); return m ? parseFloat(m[1]) : /color\(/.test(c) ? 1 : 0;
  };
  const tabs = document.querySelector('.tabs:not(.hide)'), tb = tabs && vis(tabs) ? tabs.getBoundingClientRect() : null;
  // (1) the end of the content clears the tab bar
  if (sc && tb && !sc.closest('.modal')) {
    let bottom = -1;
    for (const e of sc.querySelectorAll('*')) {
      if (e.closest('svg') && e.tagName !== 'svg') continue;
      if ((e.children.length && !e.matches('button, a, input, img, svg, label')) || !vis(e)) continue;
      const r = e.getBoundingClientRect(); if (r.bottom > bottom) bottom = r.bottom;
    }
    if (bottom > tb.top - 16) out.push(`end: the last content ends ${Math.round(tb.top - bottom)} px from the tab bar (16 needed)`);
  }
  // (2) bars that stay on screen hide what scrolls under them
  const scrolled = sc && sc.scrollTop > 8;
  const bars = [...document.querySelectorAll('#app *')].filter(e => {
    const s = getComputedStyle(e); if (!['sticky', 'fixed'].includes(s.position) && e !== tabs) return false;
    if (!vis(e) || e === sc || s.pointerEvents === 'none') return false;
    const r = e.getBoundingClientRect(); return r.width >= W * 0.6 && r.height >= 36 && r.height <= 230 && r.top < H && r.bottom > 0;
  });
  for (const b of bars) {
    if (b !== tabs && (!scrolled || !sc.contains(b))) continue;
    const s = getComputedStyle(b), a = alpha(s.backgroundColor), grad = s.backgroundImage.match(/(rgba?|color)\([^)]*\)/g);
    const fade = grad ? alpha(grad[grad.length - 1]) : 0, blur = +((s.backdropFilter || s.webkitBackdropFilter || '').match(/blur\(([\d.]+)px/)?.[1] || 0);
    const ok = a >= 0.94 || fade >= 0.94 || (blur >= 12 && a >= 0.8);
    if (!ok) out.push(`bar: ${name(b)} lets the content show through (background alpha ${a.toFixed(2)}, blur ${blur} px)`);
    const r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (h && h !== b && !b.contains(h)) out.push(`bar: ${name(b)} has ${name(h)} drawn over it`);
  }
  // Android Chrome: a drag down outside a scrolling box must not reload the app (pull to refresh)
  if (getComputedStyle(document.documentElement).overscrollBehaviorY !== 'none' || getComputedStyle(document.body).overscrollBehaviorY !== 'none') out.push('pull: a drag down on the page can reload the app (pull to refresh)');
  // (3) nothing wider than the screen (rows that scroll sideways on purpose, like chips, are fine)
  const inRail = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1 && p !== sc) return true; return false; };
  if (document.scrollingElement.scrollWidth > W + 1) out.push(`wide: the page is ${document.scrollingElement.scrollWidth} px wide`);
  if (sc && sc.scrollWidth > sc.clientWidth + 1 && getComputedStyle(sc).overflowX !== 'hidden') out.push(`wide: ${name(sc)} scrolls sideways`);
  for (const e of document.querySelectorAll('#app *')) {
    if (!vis(e) || e.closest('.map, svg, .maplibregl-map') || inRail(e)) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if ((r.right > W + 1 || r.left < -1) && !(s.pointerEvents === 'none' && !e.textContent.trim())) { out.push(`wide: ${name(e)} ${Math.round(r.left)}..${Math.round(r.right)}`); break; }
  }
  return out;
});

// (4) frames a second during a 1 s touch scroll, with the processor 4 times slower
async function frames(pg, cdp, at) {
  await pg.evaluate(() => { document.querySelector('[data-feel]').scrollTop = 0; });
  await sleep(400);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pg.evaluate(() => { window.__f = 0; window.__on = true; const tick = () => { if (!window.__on) return; window.__f++; requestAnimationFrame(tick); }; requestAnimationFrame(tick); window.__t0 = performance.now(); });
  await cdp.send('Input.synthesizeScrollGesture', { x: at.x, y: at.y, yDistance: -1100, speed: 1100, gestureSourceType: 'touch' });
  const fps = await pg.evaluate(() => { window.__on = false; return window.__f / ((performance.now() - window.__t0) / 1000); });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return Math.round(fps);
}

async function visit(pg, cdp, tag, [n, code, wait = 1200, map], logs) {
  await nav(pg, code).catch(e => logs.push(`${n}: ${e.message.slice(0, 120)}`));
  await sleep(wait);
  await pg.evaluate(() => document.querySelectorAll('[data-feel]').forEach(e => e.removeAttribute('data-feel')));
  const at = await findScroller(pg, map);
  if (at) {
    // a real touch scroll to the end, then make sure the end is reached
    await cdp.send('Input.synthesizeScrollGesture', { x: at.x, y: at.y, yDistance: -Math.min(at.range + 300, 4000), speed: 2600, gestureSourceType: 'touch' }).catch(() => {});
    await sleep(700);
    await pg.evaluate(() => { const e = document.querySelector('[data-feel]'); if (e) e.scrollTop = e.scrollHeight; });
    await sleep(500);
  }
  await pg.screenshot({ path: `${OUT}f${tag}-${n}-end.png` });
  for (const p of await audit(pg)) say(`${tag} ${n}`, p);
  if (at && !map && tag.startsWith('393') && at.range >= 200) {
    const fps = await frames(pg, cdp, at);
    if (!slowest || fps < slowest[0]) slowest = [fps, `${tag} ${n}`];
    if (fps < 50) say(`${tag} ${n}`, `slow: ${fps} frames a second while scrolling with a slower processor (50 needed)`);
  }
}

for (const [size, [w, h]] of Object.entries(SIZES)) {
  if (ONLY_SIZE && ONLY_SIZE !== size) continue;
  for (const lang of ONLY_LANG ? [ONLY_LANG] : ['fr', 'ar']) for (const theme of ONLY_THEME ? [ONLY_THEME] : ['light', 'dark']) {
    const tag = `${size}-${lang}-${theme}`;
    // Discover first: the position is not known yet
    const { browser, pg, logs } = await open({ width: w, height: h, scale: 1, gps: false });
    const cdp = await pg.target().createCDPSession();
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 32, bottom: 24, left: 0, right: 0 } }).catch(() => {});
    try {
      await boot(pg, BASE + '?launch=0', { lang, theme });
      await sleep(2500);
      await visit(pg, cdp, tag, ['discover', `API.tab('home')`, 1500], logs);
      await gps(pg);
      await nav(pg, `await M.locate();`).catch(e => logs.push('locate: ' + e.message.slice(0, 100)));
      for (const s of SCREENS) await visit(pg, cdp, tag, s, logs);
      const errs = logs.filter(l => !/^(warn|warning): /.test(l));
      if (errs.length) say(tag, `console: ${errs.slice(0, 4).join(' | ')}`);
    } finally { await browser.close(); }
  }
}
if (slowest) console.log(`slowest scroll: ${slowest[0]} frames a second (${slowest[1]})`);
console.log(problems ? `PROBLEMS: ${problems}` : 'OK: feel');
process.exit(problems ? 1 : 0);
