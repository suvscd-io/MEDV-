// The main app is real: no example position, machine, stock or demo word; the buying demo lives at /demo/.
// Usage: node tools/test/real.mjs http://localhost:8000/ test-shots/ [section]   (no section: all of them)
// Prints "OK: <section>" for each section that passes, exits 1 if anything fails.
import fs from 'fs';
import { open, boot, sleep, gps, walkGps, YOU } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/', ONLY = process.argv[4];
const DEMO = BASE + 'demo/';
fs.mkdirSync(OUT, { recursive: true });
const fails = [];
const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('FAIL', msg); } };
// Run code inside the page with the app's own modules (same instances as the app)
const run = (pg, code, arg) => pg.evaluate(async (c, a) => {
  const root = new URL('.', document.baseURI).href;
  const [M, { API, S, save }, SC, I, MO] = await Promise.all(['js/map.js', 'js/state.js', 'js/screens.js', 'js/i18n.js', 'js/mode.js'].map(f => import(root + f)));
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const vis = e => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
  // eslint-disable-next-line no-new-func
  return new Function('M', 'API', 'S', 'save', 'SC', 'I', 'MO', 'q', 'qa', 'vis', 'arg', `return (async () => { ${c} })()`)(M, API, S, save, SC, I, MO, q, qa, vis, a);
}, code, arg);
const browsers = new Set();
const opened = async o => { const b = await open(o); browsers.add(b.browser); return b; };
const noErrors = (logs, name) => { const e = logs.filter(l => /pageerror|error:/.test(l)); check(!e.length, `${name}: console errors ${e.slice(0, 3).join(' | ')}`); };

const SECTIONS = {
  // The demo has its own address and its own saved data; the main app is not the demo
  mode: async () => {
    const { browser, pg, logs } = await opened({});
    await boot(pg, BASE); await sleep(2000);
    let r = await run(pg, `return { demo: MO.DEMO, saved: !!localStorage.getItem('medv4'), manifest: !!q('link[rel=manifest]') };`);
    check(r.demo === false && r.saved && r.manifest, `mode: the main app is not the demo, saves under medv4 and can be installed (${JSON.stringify(r)})`);
    await boot(pg, DEMO); await sleep(2500);
    r = await run(pg, `return { demo: MO.DEMO, saved: !!localStorage.getItem('medv4-demo'), manifest: !!q('link[rel=manifest]'), scr: !!q('.scr') };`).catch(e => ({ err: e.message.slice(0, 120) }));
    check(r.demo === true && r.saved && r.manifest === false && r.scr, `mode: /demo/ is the demo, saves under medv4-demo, cannot be installed (${JSON.stringify(r)})`);
    // A box bought in the demo never shows in the main app
    await run(pg, `S.orders.push({ k: 'para', mach: 'a', at: Date.now(), until: Date.now() + 1800000, status: 'ready', code: '123456', pin: '123456', lane: 'A1', pay: 'app', paid: true }); save();`).catch(() => {});
    await pg.goto(BASE, { waitUntil: 'load' }); await sleep(2000);
    r = await run(pg, `return { n: S.orders.length, demo: MO.DEMO };`);
    check(r.n === 0 && r.demo === false, `mode: a box of the demo is not in the main app (${JSON.stringify(r)})`);
    noErrors(logs, 'mode');
    await browser.close();
  },

  // Only the real position, on every screen size: a phone, a phone turned sideways, a computer
  position: async () => {
    for (const [w, h] of [[390, 844], [915, 412], [1440, 900]]) {
      const n = `position ${w}x${h}`;
      const { browser, pg, logs } = await opened({ width: w, height: h, scale: 1, gps: false });
      await boot(pg, BASE + '?launch=0'); await sleep(3000);
      let r = await run(pg, `return { k: M.known(), h: M.here(), live: M.isLive(), disc: !!q('.scr.dscr'), ex: document.body.innerText.includes(I.t('posDemo')) };`);
      check(r.k === false && r.h === null && !r.live, `${n}: no position before the GPS (${JSON.stringify(r)})`);
      check(r.disc, `${n}: Discover is shown before the position`);
      check(!r.ex, `${n}: no example position text`);
      // Allow, through the app's own question: the real GPS answers, on a computer too
      await gps(pg);
      await pg.click('.scr [data-a=askpos]'); await sleep(700);
      await pg.click('#modal [data-allow]'); await sleep(3500);
      r = await run(pg, `return { live: M.isLive(), disc: !!q('.scr.dscr'), dim: q('#map').classList.contains('dim'), ex: document.body.innerText.includes(I.t('posDemo')) };`);
      check(r.live, `${n}: allowing gives the live position (${JSON.stringify(r)})`);
      check(!r.disc && !r.dim, `${n}: Home shows the map once the position is known`);
      check(!r.ex, `${n}: no example position text once live`);
      // The map's position card never offers the example position, and the walk is never simulated
      await run(pg, `API.tab('map');`); await sleep(2500);
      r = await run(pg, `const t = document.body.innerText; return { back: t.includes(I.t('backDemo')), sim: !!q('[data-sim]') || t.includes(I.t('simulate')) };`);
      check(!r.back, `${n}: no "back to the example" on the map`);
      check(!r.sim, `${n}: no simulated walk on the map`);
      noErrors(logs, n);
      await browser.close();
    }
  },

  // Machines come only from js/machines.js: none today; one added there shows everywhere, never as an example
  machines: async () => {
    const banned = /exemple|example|démo|\bdemo|simulation|simuler|مثال|تجريبي|محاكاة/i;
    let { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
    await boot(pg, BASE + '?launch=0'); await sleep(3500);
    await run(pg, `API.tab('map');`); await sleep(2500);
    let r = await run(pg, `return { n: M.MACHINES.length, mk: qa('.mk-m').length, rows: qa('.msheet [data-a=place]').length, chip: (q('[data-f=mach]')?.getBoundingClientRect().width || 0) > 0 };`);
    check(r.n === 0 && !r.mk && !r.rows && !r.chip, `machines: no machine, marker, row or filter while the real list is empty (${JSON.stringify(r)})`);
    noErrors(logs, 'machines none');
    await browser.close();
    // One real machine added by the team
    ({ browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 }));
    await pg.setBypassServiceWorker(true); await pg.setRequestInterception(true);
    const ONE = `export const REAL_MACHINES = [{ id: 'casa-1', lon: -7.6326, lat: 33.5862, pharmacy: 'Pharmacie Test', street: { fr: 'Rue Test', ar: 'زنقة تجربة' },
      area: { fr: 'Casablanca', ar: 'الدار البيضاء' }, hours: '24h', pay: ['card', 'cash'], sells: ['para', 'ibu'] }];`;
    pg.on('request', q => q.url().split('?')[0].endsWith('/js/machines.js') ? q.respond({ status: 200, contentType: 'text/javascript', body: ONE }) : q.continue());
    await boot(pg, BASE + '?launch=0'); await sleep(3500);
    await run(pg, `API.tab('map');`); await sleep(2500);
    r = await run(pg, `return { n: M.MACHINES.join(), mk: qa('.mk-m').length, rows: qa('.msheet [data-a=place][data-v=casa-1]').length, chip: (q('[data-f=mach]')?.getBoundingClientRect().width || 0) > 0 };`);
    check(r.n === 'casa-1' && r.mk === 1 && r.rows >= 1 && r.chip, `machines: the real machine has its marker, row and filter (${JSON.stringify(r)})`);
    await run(pg, `API.go('mach', { x: 'casa-1' });`); await sleep(1500);
    r = await run(pg, `const s = qa('.scr').at(-1).innerText; return { ph: s.includes('Pharmacie Test'), bad: (s.match(arg) || [null])[0] };`, banned.source);
    check(r.ph, 'machines: the machine page names its pharmacy');
    check(!r.bad, `machines: no example word on the machine page (${r.bad})`);
    noErrors(logs, 'machines one');
    await browser.close();
  },

  // Walking directions to a real pharmacy, from the real GPS, followed live to the arrival
  'walk-pharmacy': async () => {
    const NEAR = 'f0c80406', FARP = '28aa6973'; // Pharmacie Du Jura (175 m from the test point), Pharmacie Alassima (145 km)
    const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
    await boot(pg, BASE + '?launch=0'); await sleep(3500);
    await run(pg, `API.tab('map');`); await sleep(2500);
    await pg.click(`.msheet [data-ph="${NEAR}"]`); await sleep(1500);
    let r = await run(pg, `return { go: !!q('.msheet [data-route="${NEAR}"]'), gm: !!q('.msheet a[href*="google.com/maps"]') };`);
    check(r.go && r.gm, `walk-pharmacy: a near pharmacy offers Directions and Google Maps (${JSON.stringify(r)})`);
    await pg.click(`.msheet [data-route="${NEAR}"]`); await sleep(3500);
    r = await run(pg, `const p = M.PLACES[arg], h = M.here(); return { route: !!p?.route, n: p?.route?.length, d0: p?.route ? M.meters(p.route[0], h) : -1, est: p?.est, nav: !!q('.msheet [data-nav]'), sim: !!q('[data-sim]') };`, NEAR);
    check(r.route && r.n > 1 && r.d0 < 40 && r.est === false, `walk-pharmacy: the route starts at the real position (${JSON.stringify(r)})`);
    check(r.nav && !r.sim, 'walk-pharmacy: the walk starts live, never as a simulation');
    await pg.screenshot({ path: OUT + 'r4-route-fr.png' });
    const coords = await run(pg, `return M.PLACES[arg].route;`, NEAR);
    await pg.click('.msheet [data-nav]'); await sleep(1200);
    r = await run(pg, `return { live: !!q('.sim') && q('.sim').textContent === I.t('liveWalk') };`);
    check(r.live, 'walk-pharmacy: the walk says it is live');
    await walkGps(pg, coords, 250); await sleep(2000);
    r = await run(pg, `return { arrived: (q('.msheet')?.innerText || '').includes(I.t('arrivedT')), name: (q('.msheet')?.innerText || '').includes('Pharmacie Du Jura') };`);
    check(r.arrived && r.name, `walk-pharmacy: arrival at the pharmacy (${JSON.stringify(r)})`);
    await pg.screenshot({ path: OUT + 'r4-arrived-fr.png' });
    // Far away: straight-line distance and Google Maps, never a made-up walk
    await run(pg, `q('.msheet [data-close]')?.click();`); await sleep(800);
    await run(pg, `API.tab('map', { ph: arg });`, FARP); await sleep(2000);
    r = await run(pg, `const s = q('.msheet')?.innerText || ''; return { open: s.includes('Pharmacie Alassima'), go: !!q('.msheet [data-route]'), gm: !!q('.msheet a[href*="google.com/maps"][href*="driving"]'), line: s.includes(I.t('lineL')) };`);
    check(r.open && !r.go && r.gm && r.line, `walk-pharmacy: a far pharmacy gives the straight line and Google Maps by car (${JSON.stringify(r)})`);
    noErrors(logs, 'walk-pharmacy');
    await browser.close();
  },

  // Home is true today: the nearest real pharmacy and its walk, the machines that are coming; Discover before the position
  home: async () => {
    for (const [lang, theme] of [['fr', 'light'], ['en', 'light'], ['ar', 'dark']]) {
      const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(4500);
      let r = await run(pg, `const s = qa('.scr').at(-1), ph = M.PHARMA[0], near = q('.scr .near')?.innerText || '';
        return { disc: !!q('.scr.dscr'), hero: M.heroId() === ph.id, title: q('.hero-t .ttl')?.textContent || '', want: I.t('rHeroPh', { d: '' }).trim().split(' ')[0],
          name: near.includes(ph.name), mach: near.includes(I.t('machineT')), go: !!q('.scr .near [data-a=route][data-v="' + ph.id + '"]'),
          coming: vis(q('.scr .coming')), sym: qa('.scr .sym button').length, rail: qa('.scr .rail .pc').length, help: !!q('.scr .sheet-top [data-v=help]'), dir: document.documentElement.dir };`);
      check(!r.disc && r.hero && r.title.includes(r.want), `home ${lang}: Home leads to the nearest real pharmacy (${JSON.stringify(r)})`);
      check(r.name && !r.mach && r.go, `home ${lang}: the nearest pharmacy, its name and Directions, no machine (${JSON.stringify(r)})`);
      check(r.coming && r.sym > 3 && r.rail > 3 && r.help, `home ${lang}: the machines to come, symptoms, medicines, Night help (${JSON.stringify(r)})`);
      check(r.dir === (lang === 'ar' ? 'rtl' : 'ltr'), `home ${lang}: direction ${r.dir}`);
      await pg.screenshot({ path: OUT + `r5-home-${lang}-${theme}.png` });
      await run(pg, `q('.scr').scrollTo(0, 900);`); await sleep(900);
      await pg.screenshot({ path: OUT + `r5-home2-${lang}-${theme}.png` });
      if (lang === 'fr') {
        await run(pg, `q('.scr').scrollTo(0, 0);`); await sleep(500);
        await pg.click('.scr .near [data-a=route]'); await sleep(4000);
        r = await run(pg, `return { tab: q('.scr.mapscr') ? 'map' : 'other', nav: !!q('.msheet [data-nav]') };`);
        check(r.tab === 'map' && r.nav, `home: Directions opens the live walk to the pharmacy (${JSON.stringify(r)})`);
      }
      noErrors(logs, `home ${lang}`);
      await browser.close();
      // No position: Discover with the towns and their real pharmacies, no distance
      const d = await opened({ width: 390, height: 844, scale: 1, gps: false });
      await boot(d.pg, BASE + '?launch=0', { lang, theme }); await sleep(3000);
      r = await run(d.pg, `const tw = qa('.scr .dtw button'); return { disc: !!q('.scr.dscr'), towns: tw.length, sum: tw.reduce((a, b) => a + +b.querySelector('b').textContent, 0), all: M.PHARMA.length,
        dist: /\\d\\s?(m|km|min)\\b/.test(q('.scr .dhero').innerText), coming: vis(q('.scr .coming')), go: q('.scr [data-a=askpos]')?.textContent.trim() === I.t('rDiscGo') };`);
      check(r.disc && r.towns >= 6 && r.sum === r.all && !r.dist && r.coming && r.go, `home ${lang}: Discover before the position, towns with their pharmacies (${JSON.stringify(r)})`);
      await d.pg.screenshot({ path: OUT + `r5-disc-${lang}-${theme}.png` });
      noErrors(d.logs, `discover ${lang}`);
      await d.browser.close();
    }
  },

  // A medicine: price and leaflet, the questions, then where to find it; never a stock list, a checkout or a pharmacist call
  product: async () => {
    const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
    await boot(pg, BASE + '?launch=0'); await sleep(3500);
    const top = `const s = qa('.scr').at(-1);`;
    // Answer the questions: the first answer that neither stops nor asks for a pharmacist (or the one that asks, when want = 'ask')
    const answer = async want => {
      for (let i = 0; i < 8; i++) {
        const done = await run(pg, `${top} if (s.querySelector('.res')) return true;
          const bs = [...s.querySelectorAll('.ans [data-q]')], pick = bs.find(b => arg === 'ask' ? b.dataset.q.startsWith('ask') : b.dataset.q !== 'stop' && !b.dataset.q.startsWith('ask')) || bs.find(b => b.dataset.q !== 'stop');
          pick?.click(); return false;`, want);
        if (done) return; await sleep(1000);
      }
    };
    await run(pg, `API.go('product', { k: 'para' });`); await sleep(1500);
    let r = await run(pg, `${top} const c = s.querySelector('.cta')?.innerText || '';
      return { price: !!s.querySelector('.price .num'), lf: !!s.querySelector('[data-v=leaflet]'), stock: !!s.querySelector('.stock'), buy: [I.t('chooseP'), I.t('orderP')].some(w => c.includes(w)), cta: c, where: s.innerText.includes(I.t('rWhere')), ph: s.querySelectorAll('.pbody [data-a=ph]').length };`);
    check(r.price && r.lf && !r.stock && !r.buy && r.where && r.ph >= 1, `product: price, leaflet, where to find it, no stock and no buying (${JSON.stringify(r)})`);
    await pg.screenshot({ path: OUT + 'r6-product-fr.png' });
    await run(pg, `${top} s.querySelector('.cta [data-a=choose]').click();`); await sleep(1200);
    await answer('ok'); await sleep(1500);
    r = await run(pg, `${top} return { ok: !!s.querySelector('.res.ok'), pay: !!q('[data-a=checkout]'), ph: s.querySelectorAll('.res [data-a=ph]').length, go: !!s.querySelector('.res [data-a=route][data-v="' + M.PHARMA[0].id + '"]'), sheet: !!q('#modal [data-pay]') };`);
    check(r.ok && !r.pay && r.ph >= 1 && r.go && !r.sheet, `product: the answers end on "you can take it" and the nearest pharmacies, no checkout (${JSON.stringify(r)})`);
    await pg.screenshot({ path: OUT + 'r6-ok-fr.png' });
    await run(pg, `API.go('product', { k: 'para' });`); await sleep(1500);
    await run(pg, `${top} s.querySelector('.cta [data-a=choose]').click();`); await sleep(1200);
    await answer('ask'); await sleep(1500);
    r = await run(pg, `${top} return { res: !!s.querySelector('.res'), call: !!s.querySelector('[data-v=call]'), phs: !!s.querySelector('[data-a=phs]'), txt: s.innerText.includes(I.t('rAskL')) };`);
    check(r.res && !r.call && r.phs && r.txt, `product: "pharmacist first" sends to a pharmacy, no call service (${JSON.stringify(r)})`);
    await pg.screenshot({ path: OUT + 'r6-ask-fr.png' });
    noErrors(logs, 'product');
    await browser.close();
  },

  // A Doses tab in place of "My boxes": each medicine with dose rules, the next dose once one is logged; the demo keeps My boxes
  doses: async () => {
    for (const [lang, theme] of [['fr', 'light'], ['ar', 'dark']]) {
      const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(3000);
      let r = await run(pg, `const b = qa('#tabs button'); return { third: b[2]?.dataset.v, label: b[2]?.getAttribute('aria-label'), want: I.t('tabDoses') };`);
      check(r.third === 'doses' && r.label === r.want, `doses ${lang}: the third tab is Doses (${JSON.stringify(r)})`);
      await run(pg, `API.tab('doses');`); await sleep(1500);
      r = await run(pg, `const { DOSE } = await import(new URL('js/leaflets.js', document.baseURI).href);
        return { rows: qa('.scr [data-v=dose]').map(b => JSON.parse(b.dataset.x).k).sort().join(), want: Object.keys(DOSE).sort().join(), on: q('#tabs button[aria-current]')?.dataset.v, dir: document.documentElement.dir };`);
      check(r.rows === r.want && r.on === 'doses', `doses ${lang}: every medicine with dose rules is listed (${JSON.stringify(r)})`);
      check(r.dir === (lang === 'ar' ? 'rtl' : 'ltr'), `doses ${lang}: direction`);
      await run(pg, `API.go('dose', { k: 'para' });`); await sleep(1200);
      await run(pg, `q('.scr [data-took="1"]').click();`); await sleep(800);
      await run(pg, `API.tab('doses');`); await sleep(1200);
      r = await run(pg, `const row = qa('.scr [data-v=dose]').find(b => JSON.parse(b.dataset.x).k === 'para'); return { txt: row?.innerText || '', want: I.t('dgWait', { h: '' }).trim().split(' ')[0] };`);
      check(r.txt.includes(r.want), `doses ${lang}: a logged dose shows when the next one is possible (${JSON.stringify(r)})`);
      await pg.screenshot({ path: OUT + `r7-doses-${lang}-${theme}.png` });
      noErrors(logs, `doses ${lang}`);
      await browser.close();
    }
    const d = await opened({ width: 390, height: 844, scale: 1 });
    await boot(d.pg, DEMO + '?launch=0'); await sleep(3000);
    const r = await run(d.pg, `return qa('#tabs button')[2]?.dataset.v;`);
    check(r === 'orders', `doses: the demo keeps My boxes (${r})`);
    await d.browser.close();
  }
};

for (const [name, f] of Object.entries(SECTIONS)) {
  if (ONLY && ONLY !== name) continue;
  const before = fails.length;
  try { await f(); } catch (e) { check(false, `${name}: ${e.message.slice(0, 200)}`); }
  for (const b of browsers) await b.close().catch(() => {});
  browsers.clear();
  if (fails.length === before) console.log('OK:', name);
}
console.log(fails.length ? `${fails.length} problem(s)` : 'OK: real');
process.exit(fails.length ? 1 : 0);
