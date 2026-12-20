// Phone sizes: every screen at 360 x 780 and 412 x 915, French and Arabic, with a camera notch and a gesture bar
// (safe areas). Checks touch targets under 44 px, text cut by its box, and anything wider than the screen.
// Usage: node tools/test/phones.mjs http://localhost:8000/ test-shots/ [360|412] [fr|ar|en]
import fs from 'fs';
import { open, boot, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/';
const SIZES = { 360: [360, 780], 412: [412, 915] }, only = process.argv[4], langs = process.argv[5] ? [process.argv[5]] : ['fr', 'ar'];
fs.mkdirSync(OUT, { recursive: true });
let problems = 0;

// The app's own navigation (same module instance as the app), so each screen opens quickly
const nav = (pg, code) => pg.evaluate(async c => {
  const [{ API, S, save }, SC] = await Promise.all([import('/js/state.js'), import('/js/screens.js')]);
  const order = () => { if (!S.orders.find(o => o.status !== 'done' && o.until > Date.now())) S.orders.unshift({ k: 'para', mach: 'a', lane: 'A1', code: 'K7F29Q', pin: '482913', pay: 'cash', paid: false, email: 'amina@example.ma', paper: true, at: Date.now(), until: Date.now() + 30 * 60000, status: 'ready' }); save(); };
  const q = s => document.querySelector(s);
  // eslint-disable-next-line no-new-func
  await new Function('API', 'S', 'SC', 'order', 'q', `return (async () => { ${c} })()`)(API, S, SC, order, q);
}, code);

const audit = pg => pg.evaluate(() => {
  const W = innerWidth, H = innerHeight, out = { small: [], wide: [], cut: [] };
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < H && !e.closest('[hidden], .dim, .tabs.hide'); };
  const name = e => (e.getAttribute('aria-label') || e.textContent || e.getAttribute('class') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34);
  for (const e of document.querySelectorAll('#app button, #app a, #app input, #app [data-a]')) {
    // elements that cannot receive a tap (the map pins on the home screen, where the map only shows) need no touch target
    if (!vis(e) || e.closest('.maplibregl-ctrl, .sk-mks') || getComputedStyle(e).pointerEvents === 'none' || (document.querySelector('.modal.on') && !e.closest('.modal'))) continue;
    const r = e.getBoundingClientRect(); if (r.width >= 44 && r.height >= 44) continue;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 0 || cx > W || cy < 0 || cy > H) continue;
    // partly under the floating tab bar at this scroll position: not a size problem
    const tb = document.querySelector('.tabs:not(.hide)')?.getBoundingClientRect();
    if (tb && r.bottom > tb.top - 22 && !e.closest('.tabs')) continue;
    // effective hit area (pseudo-elements count): points 21 px from the centre must still hit this target
    let ok = true;
    for (const [dx, dy] of [[-21.9, 0], [21.9, 0], [0, -21.9], [0, 21.9]]) {
      const x = cx + (r.width >= 44 ? 0 : dx), y = cy + (r.height >= 44 ? 0 : dy), h = document.elementFromPoint(x, y);
      if (!h || !(h === e || e.contains(h) || h.contains(e))) { ok = false; break; }
    }
    if (!ok) out.small.push(`${name(e)} (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  for (const e of document.querySelectorAll('#app *')) {
    if (!vis(e) || e.closest('.rail, .thumbs, .chips, .map, svg')) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    const deco = s.pointerEvents === 'none' && !e.textContent.trim();
    if ((r.right > W + 1 || r.left < -1) && !deco) out.wide.push(`${e.tagName.toLowerCase()}.${String(e.getAttribute('class') || '').split(' ')[0]} "${name(e)}" ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (['hidden', 'clip'].includes(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && e.textContent.trim() && !e.matches('.scr, .mb, .msheet, .stack, .app, .rail, .thumbs, .chips, .card, .wel, .mapui'))
      out.cut.push(`${e.tagName.toLowerCase()}.${String(e.getAttribute('class') || '').split(' ')[0]} "${name(e)}"`);
  }
  for (const k in out) out[k] = [...new Set(out[k])];
  return out;
});

const SCREENS = [
  ['welcome', `API.tab('welcome', { i: 0 })`, 3200], ['welcome3', `API.replace('welcome', { i: 2 })`, 1500],
  ['home', `S.onb = true; API.tab('home')`, 2500], ['home-scroll', `q('.scr').scrollTo(0, 420)`, 900],
  ['symptom', `API.go('sym', { x: 'nose' })`], ['product', `API.go('product', { k: 'para' })`], ['product-supp', `API.go('product', { k: 'magne' })`], ['leaflet', `API.go('leaflet', { k: 'para' })`], ['leaflet-gen', `API.go('leaflet', { k: 'gel' })`],
  ['question', `API.go('q', { k: 'para', i: 1, ans: ['next'] })`], ['result-ok', `API.go('res', { kind: 'ok', k: 'para' })`],
  ['result-stop', `API.go('res', { kind: 'stop', k: 'para' })`], ['result-no', `API.go('res', { kind: 'no', k: 'ibu' })`],
  ['checkout', `API.go('res', { kind: 'ok', k: 'para' }); setTimeout(() => SC.checkout('para'), 500)`, 1600],
  ['call', `API.go('call', { x: 'ibu' })`], ['pass', `order(); API.go('pass', {}, 'up')`, 1500], ['machine', `order(); API.go('machine', {}, 'up')`, 1500],
  ['machine-pay', `q('[data-scan]').click()`, 2200], ['machine-take', `q('[data-pay=cash]').click()`, 9000],
  ['done', `API.replace('done')`, 1500], ['map', `API.tab('map')`, 3000], ['place', `API.tab('map', { place: 'a' })`, 2800],
  ['route', `API.tab('map', { route: 'b' })`, 3000], ['walk', `q('[data-nav]').click()`, 3500], ['pharmacy', `API.tab('map', { ph: '${'f0c80406'}' })`, 2600],
  ['place-far', `API.tab('map', { place: 'jadida' })`, 2800], ['loc-ask', `q('[data-close]').click(); setTimeout(() => q('.fab[data-a=locate]').click(), 1200)`, 2600],
  ['boxes', `API.closeModal(true); API.tab('orders')`], ['profile', `API.tab('me')`], ['profile-end', `q('.scr').scrollTo(0, 9999)`, 700], ['search', `API.go('search', { q: '' })`],
  ['faq', `API.go('faq')`], ['credits', `API.go('credits')`],
  ['help', `API.go('help')`, 1500], ['help-end', `q('.scr').scrollTo(0, 9999)`, 700],
  ['dose', `S.dose = { para: { who: 'a50', log: [[Date.now() - 5400000, 1], [Date.now() - 600000, 2]] } }; API.go('dose', { k: 'para' })`, 1200],
  ['dose-end', `q('.scr').scrollTo(0, 9999)`, 700], ['dose-antacid', `API.go('dose', { k: 'antacid' })`, 1200]
];
for (const [key, [w, h]] of Object.entries(SIZES)) {
  if (only && only !== key) continue;
  for (const lang of langs) {
    const { browser, pg, logs } = await open({ width: w, height: h });
    const cdp = await pg.target().createCDPSession();
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 32, bottom: 24, left: 0, right: 0 } }).catch(() => console.log('(no safe-area emulation in this Chrome)'));
    await boot(pg, BASE, { lang, onb: false });
    await sleep(1500);
    for (const [n, code, wait = 1200] of SCREENS) {
      await nav(pg, code).catch(e => logs.push(`${n}: ${e.message.slice(0, 120)}`));
      await sleep(wait);
      await pg.screenshot({ path: `${OUT}p${key}-${lang}-${n}.png` });
      const a = await audit(pg), bad = Object.entries(a).filter(([, v]) => v.length);
      if (bad.length) { problems++; console.log(`${key} ${lang} ${n}:`, bad.map(([k, v]) => `${k}: ${v.join(' | ')}`).join('\n    ')); }
    }
    if (logs.length) { problems++; console.log('console:', logs.join('\n')); }
    await browser.close();
  }
}
console.log(problems ? `PROBLEMS on ${problems} screens` : 'OK: no problems');
process.exit(problems ? 1 : 0);
