// The main app is real: no example position, machine, stock or demo word; the buying demo lives at /demo/.
// Usage: node tools/test/real.mjs http://localhost:8000/ test-shots/ [section]   (no section: all of them)
// Prints "OK: <section>" for each section that passes, exits 1 if anything fails.
import fs from 'fs';
import { open, boot, sleep, gps, walkGps, YOU } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/', ONLY = process.argv[4];
const DEMO = BASE + 'demo/';
// Words that must never show in the real app
// While no machine is installed, nothing talks as if one were there (titles, tonight's stock, searching for a machine)
const NOMACH = /^(Machines MEDV|MEDV machines|آلات MEDV)$|ce soir|tonight|الليلة|Machine, pharmacie|Machine, pharmacy|آلة، صيدلية/m;
// The real app sells nothing in the app: the profile never talks about buying or a box arriving
const BUYW = '/acheter|to buy|boîte arrive|box arrives|للشراء|وصول علبتك/i';
// ("par exemple", "for example" and "على سبيل المثال" are plain language, not example data)
const BANNED = [/(?<!par )exemple|(?<!for )example|démo|\bdemo|simulation|simuler|(?<!سبيل ال)مثال|تجريبي|محاكاة/i], banned = BANNED[0];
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
      let r = await run(pg, `return { k: M.known(), h: M.here(), live: M.isLive(), home: !!q('.scr.rhome'), d: /\\d\\s?(m|km|min)\\b/.test(q('.scr .rnear')?.innerText || ''), ex: document.body.innerText.includes(I.t('posDemo')) };`);
      check(r.k === false && r.h === null && !r.live, `${n}: no position before the GPS (${JSON.stringify(r)})`);
      check(r.home && !r.d, `${n}: Home without any distance before the position (${JSON.stringify(r)})`);
      check(!r.ex, `${n}: no example position text`);
      // Allow, through the app's own question: the real GPS answers, on a computer too
      await gps(pg);
      await pg.click('.scr [data-a=askpos]'); await sleep(700);
      await pg.click('#modal [data-allow]'); await sleep(3500);
      r = await run(pg, `return { live: M.isLive(), home: !!q('.scr.rhome'), dim: q('#map').classList.contains('dim'), d: /\\d\\s?(m|km|min)\\b/.test(q('.scr .rnear')?.innerText || ''), ex: document.body.innerText.includes(I.t('posDemo')) };`);
      check(r.live, `${n}: allowing gives the live position (${JSON.stringify(r)})`);
      check(r.home && r.dim && r.d, `${n}: Home stays Home, without the map, and gives the nearest pharmacy's distance (${JSON.stringify(r)})`);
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

  // Home is true today and shows no map: what MEDV does, the machines and their state, symptoms, medicines, the nearest pharmacy
  home: async () => {
    const txt = `const s = qa('.scr').at(-1);`;
    for (const [lang, theme] of [['fr', 'light'], ['en', 'light'], ['ar', 'dark']]) {
      const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(4500);
      let r = await run(pg, `${txt} const ph = M.PHARMA[0], near = s.querySelector('.rnear')?.innerText || '';
        return { home: s.classList.contains('rhome'), dim: q('#map').classList.contains('dim'), title: !!s.querySelector('.rhero h1')?.textContent.trim(), find: !!s.querySelector('.rhero [data-v=search]'),
          coming: vis(s.querySelector('.coming')), sym: s.querySelectorAll('.sym button').length, rail: s.querySelectorAll('.rail .pc').length, how: s.querySelectorAll('.rhow li').length,
          name: near.includes(ph.name), walk: /\\d/.test(near), go: !!s.querySelector('.rnear [data-a=route][data-v="' + ph.id + '"]'), help: !!s.querySelector('[data-v=help]'), dir: document.documentElement.dir };`);
      check(r.home && r.dim, `home ${lang}: Home shows no map (${JSON.stringify(r)})`);
      check(r.title && r.find && r.how === 3, `home ${lang}: it says what MEDV does, with a search and how it works (${JSON.stringify(r)})`);
      check(r.coming && r.sym > 3 && r.rail > 3 && r.help, `home ${lang}: the machines to come, symptoms, medicines, Night help (${JSON.stringify(r)})`);
      check(r.name && r.walk && r.go, `home ${lang}: the nearest pharmacy, its walk and Directions (${JSON.stringify(r)})`);
      check(r.dir === (lang === 'ar' ? 'rtl' : 'ltr'), `home ${lang}: direction ${r.dir}`);
      await pg.screenshot({ path: OUT + `r5-home-${lang}-${theme}.png` });
      for (const [i, y] of [[2, 760], [3, 1520], [4, 2400]]) { await run(pg, `q('.scr').scrollTo(0, ${y});`); await sleep(700); await pg.screenshot({ path: OUT + `r5-home${i}-${lang}-${theme}.png` }); }
      if (lang === 'fr') {
        // The map comes only when asked for: Directions opens the live walk on the Map tab
        await run(pg, `${txt} s.querySelector('.rnear [data-a=route]').click();`); await sleep(4000);
        r = await run(pg, `return { map: !!q('.scr.mapscr'), dim: q('#map').classList.contains('dim'), nav: !!q('.msheet [data-nav]') };`);
        check(r.map && !r.dim && r.nav, `home: Directions opens the map and the walk to the pharmacy (${JSON.stringify(r)})`);
      }
      noErrors(logs, `home ${lang}`);
      await browser.close();
      // No position: the same Home, no distance, a button that asks for the position
      const d = await opened({ width: 390, height: 844, scale: 1, gps: false });
      await boot(d.pg, BASE + '?launch=0', { lang, theme }); await sleep(3000);
      r = await run(d.pg, `${txt} const near = s.querySelector('.rnear')?.innerText || ''; return { home: s.classList.contains('rhome'), dist: /\\d\\s?(m|km|min)\\b/.test(near), ask: !!s.querySelector('.rnear [data-a=askpos]'), dim: q('#map').classList.contains('dim') };`);
      check(r.home && !r.dist && r.ask && r.dim, `home ${lang}: without the position, no distance and a button to use it (${JSON.stringify(r)})`);
      await d.pg.screenshot({ path: OUT + `r5-nopos-${lang}-${theme}.png` });
      noErrors(d.logs, `home nopos ${lang}`);
      await d.browser.close();
    }
    // Real machines and their state: open now, closed now (opens at), out of service
    const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
    await pg.setBypassServiceWorker(true); await pg.setRequestInterception(true);
    const hm = d => { const x = new Date(Date.now() + d * 3600e3); return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
    const THREE = `const m = (id, lon, lat, extra) => Object.assign({ id, lon, lat, pharmacy: 'Pharmacie ' + id, street: { fr: 'Rue ' + id, ar: 'زنقة ' + id }, area: { fr: 'Casablanca', ar: 'الدار البيضاء' }, pay: ['card'], sells: ['para'] }, extra);
      export const REAL_MACHINES = [m('A', -7.6326, 33.5862, { hours: '24h' }), m('B', -7.6301, 33.5871, { hours: '${hm(5)}-${hm(7)}' }), m('C', -7.6355, 33.5850, { hours: '24h', service: false })];`;
    pg.on('request', q => q.url().split('?')[0].endsWith('/js/machines.js') ? q.respond({ status: 200, contentType: 'text/javascript', body: THREE }) : q.continue());
    await boot(pg, BASE + '?launch=0'); await sleep(4000);
    const r = await run(pg, `const s = qa('.scr').at(-1), row = id => s.querySelector('.rmach [data-x="' + id + '"]')?.innerText || '';
      return { coming: !!s.querySelector('.coming'), n: s.querySelectorAll('.rmach [data-x]').length, A: row('A'), B: row('B'), C: row('C'), open: I.t('mOpen'), closed: I.t('mClosed'), off: I.t('mOff'),
        order: [...s.querySelectorAll('.rmach [data-x]')].map(b => b.dataset.x).join('') };`);
    check(!r.coming && r.n === 3, `home: the real machines replace the coming card (${JSON.stringify(r)})`);
    check(r.A.includes(r.open) && r.B.includes(r.closed) && r.C.includes(r.off) && r.order === 'ABC', `home: each machine says whether it is open, closed or out of service (${JSON.stringify(r)})`);
    await pg.screenshot({ path: OUT + 'r5-machines-fr.png' });
    noErrors(logs, 'home machines');
    await browser.close();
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
  },

  // No example, demo or simulation word on any real-app screen, in French, English and Arabic; demo-only screens lead Home
  words: async () => {
    const NEAR = 'f0c80406';
    const read = `const box = [qa('.scr').at(-1), q('#modal'), q('.toast')].filter(Boolean);
      const attrs = box.flatMap(b => [...b.querySelectorAll('[placeholder],[aria-label],[title]')]).map(e => [e.placeholder, e.getAttribute('aria-label'), e.title].filter(Boolean).join(' '));
      return box.map(b => b.innerText).join(' ') + ' ' + attrs.join(' ');`;
    for (const lang of ['fr', 'en', 'ar']) {
      const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang }); await sleep(3000);
      const keys = await run(pg, `const K = await import(new URL('js/kit.js', document.baseURI).href), F = await import(new URL('js/find.js', document.baseURI).href); return { p: Object.keys(K.P).filter(k => K.P[k].lv !== 'no'), no: Object.keys(K.P).filter(k => K.P[k].lv === 'no'), s: F.SYM.map(x => x.id) };`);
      const steps = [['welcome0', `API.go('welcome', { i: 0 })`], ['welcome1', `API.go('welcome', { i: 1 })`], ['welcome2', `API.go('welcome', { i: 2 })`],
        ['home', `API.tab('home')`], ['search', `API.go('search')`],
        ['search-para', `API.go('search'); await new Promise(r => setTimeout(r, 500)); const i = q('.scr:last-child input'); i.value = 'para'; i.dispatchEvent(new Event('input', { bubbles: true }))`],
        ['search-mal', `API.go('search'); await new Promise(r => setTimeout(r, 500)); const i = q('.scr:last-child input'); i.value = 'mal'; i.dispatchEvent(new Event('input', { bubbles: true }))`],
        ...keys.s.map(x => ['sym ' + x, `API.go('sym', { x: '${x}' })`]),
        ...keys.p.map(k => ['product ' + k, `API.go('product', { k: '${k}' })`]),
        ...keys.p.map(k => ['leaflet ' + k, `API.go('leaflet', { k: '${k}' })`]),
        ...keys.no.map(k => ['not sold ' + k, `API.go('res', { kind: 'no', k: '${k}' })`]),
        ['q', `API.go('q', { k: 'para' })`], ...['ok', 'ask', 'stop', 'no'].map(v => ['res ' + v, `API.go('res', { kind: '${v}', k: 'para' })`]),
        ['help', `API.go('help')`], ['dose', `API.go('dose', { k: 'para' })`], ['doses', `API.tab('doses')`],
        ['map', `API.tab('map')`], ['pharmacy', `API.tab('map', { ph: '${NEAR}' })`],
        ['me', `API.tab('me')`], ['health', `API.go('health')`], ['family', `API.tab('me'); await new Promise(r => setTimeout(r, 700)); q('[data-fam=new]').click()`],
        ['faq', `API.go('faq')`], ['privacy', `API.go('privacy')`], ['credits', `API.go('credits')`], ['about', `API.go('about')`]];
      const hits = [];
      for (const [name, code] of steps) {
        await run(pg, `API.closeModal?.(true); ${code};`).catch(e => hits.push(`${name}: ${e.message.slice(0, 80)}`));
        await sleep(name.startsWith('product') || name.startsWith('leaflet') || name.startsWith('sym') ? 500 : 1100);
        const txt = await run(pg, read);
        const m = txt.match(banned) || txt.match(NOMACH) || txt.match(/\bmedv\b/) || (lang === 'ar' && txt.match(/[\u0600-\u06FF], [\u0600-\u06FF]/));
        if (m) hits.push(`${name} "${txt.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}"`);
      }
      check(!hits.length, `words ${lang}: ${hits.length} hit(s)\n    ${hits.join('\n    ')}`);
      // Screens of the buying demo do not exist in the real app: they lead Home
      const lost = [];
      for (const id of ['pass', 'code', 'orders', 'signin', 'discover', 'call', 'machine', 'door', 'done']) {
        await run(pg, `API.closeModal?.(true); API.tab('me'); await new Promise(r => setTimeout(r, 500)); API.go('${id}');`).catch(() => {}); await sleep(900);
        const r = await run(pg, `return qa('.scr').at(-1)?.classList.contains('rhome');`).catch(() => false);
        if (!r) lost.push(id);
      }
      check(!lost.length, `words ${lang}: demo screens open in the real app (${lost.join(', ')})`);
      noErrors(logs, `words ${lang}`);
      await browser.close();
    }
    // The computer panel: the promise, the install code and the tour, no journeys
    const { browser, pg } = await opened({ width: 1440, height: 900, scale: 1 });
    await boot(pg, BASE + '?launch=0'); await sleep(3000);
    const r = await run(pg, `const el = q('#intro'); return { txt: el?.innerText || '', jl: !!el?.querySelector('.jl, [data-j]'), tour: !!el?.querySelector('a[href$="demo/"]') };`);
    const m = r.txt.match(banned);
    check(!m && !r.jl && r.tour, `words: the computer panel has no journeys and no demo words, and links the tour (${JSON.stringify({ hit: m?.[0], jl: r.jl, tour: r.tour })})`);
    await pg.screenshot({ path: OUT + 'r9-desktop.png' });
    await browser.close();
  },

  // Ready for the Play Store steps: a public privacy page, a complete install file with real-app pictures, the team's notes
  store: async () => {
    const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
    // The privacy page answers on its own, in three languages, and names what stays on the phone
    let res = await pg.goto(BASE + 'privacy.html', { waitUntil: 'load' });
    let r = await run(pg, `const txt = document.body.textContent; return { fr: !!q('[lang=fr]'), en: !!q('[lang=en]'), ar: !!q('[lang=ar][dir=rtl]'), txt, title: document.title };`);
    check(res.status() === 200 && r.fr && r.en && r.ar, `store: privacy.html answers in French, English and Arabic (${res.status()}, ${JSON.stringify({ fr: r.fr, en: r.en, ar: r.ar })})`);
    for (const w of [/position/i, /santé/i, /health/i, /téléphone/i, /phone/i, /موقع/, /هاتف/, /supprim|effac/i, /delete/i])
      check(w.test(r.txt), `store: privacy.html speaks about ${w}`);
    check(!banned.test(r.txt), `store: privacy.html has no demo words (${r.txt.match(banned)?.[0]})`);
    // It fits a phone, shows the real logo colours, and follows a language change in the address
    r = await run(pg, `location.hash = 'ar'; await new Promise(r => setTimeout(r, 400));
      const hr = q('.logo .hr'); const sw = q('.lsw').getBoundingClientRect(); return { wide: Math.round(Math.max(document.documentElement.scrollWidth - innerWidth, sw.right - (innerWidth - 16), 16 - sw.left)), heart: hr ? getComputedStyle(hr).fill : null, dir: document.documentElement.dir, shown: q('article.on')?.lang };`);
    check(r.wide <= 0, `store: privacy.html fits a 390 px phone (${r.wide} px too wide)`);
    check(r.heart === 'rgb(255, 70, 88)' || r.heart === 'rgb(255, 85, 102)', `store: privacy.html shows the logo heart in red (${r.heart})`);
    check(r.dir === 'rtl' && r.shown === 'ar', `store: privacy.html follows #ar (${r.dir}, ${r.shown})`);
    await pg.screenshot({ path: OUT + 'r10-privacy-ar.png', fullPage: false });
    await run(pg, `location.hash = 'fr';`); await sleep(400);
    await pg.screenshot({ path: OUT + 'r10-privacy.png', fullPage: false });
    // The install file
    // (files are fetched from the page, not opened as pages: an opened image makes the browser ask for /favicon.ico)
    const status = u => pg.evaluate(u => fetch(u, { cache: 'no-store' }).then(r => r.status), new URL(u, BASE).href);
    const mf = await pg.evaluate(u => fetch(u).then(r => r.json()), BASE + 'manifest.webmanifest');
    check(mf.id && mf.start_url && mf.scope && mf.display === 'standalone', `store: manifest id, start_url, scope, standalone (${JSON.stringify({ id: mf.id, s: mf.start_url, sc: mf.scope, d: mf.display })})`);
    check(mf.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'), 'store: a maskable 512 icon');
    const words = JSON.stringify([mf.description, mf.shortcuts, mf.screenshots]);
    check(!banned.test(words), `store: no demo words in the install file (${words.match(banned)?.[0]})`);
    check(!/orders|ascenseur|lift|machine ouverte|machine open/i.test(words), 'store: no shortcut or picture of the buying demo in the install file');
    check((mf.screenshots || []).length >= 4 && mf.screenshots.every(x => x.sizes === '1080x2340' && x.label), `store: 4 install pictures with labels (${(mf.screenshots || []).length})`);
    for (const x of [...mf.screenshots, ...mf.icons, ...(mf.shortcuts || []).flatMap(c => c.icons || [])]) {
      check(await status(x.src) === 200, `store: ${x.src} exists`);
    }
    // Every shortcut opens its screen
    for (const c of mf.shortcuts || []) {
      await boot(pg, new URL(c.url, BASE).href + '&launch=0', { onb: true }); await sleep(2500);
      const v = new URLSearchParams(c.url.split('?')[1]).get('go');
      const top = await run(pg, `return qa('#tabs button.on, #tabs [aria-current=page]')[0]?.dataset.v || '';`);
      check(top === v, `store: the shortcut "${c.name}" opens ${v} (${top})`);
    }
    // The privacy screen links to the public page
    await boot(pg, BASE + '?launch=0'); await sleep(2500);
    await run(pg, `API.go('privacy');`); await sleep(1200);
    r = await run(pg, `return qa('.scr').at(-1).querySelector('a[href*="privacy.html"]')?.target || null;`);
    check(r === '_blank', `store: the privacy screen links to the public page (${r})`);
    // The team's notes
    for (const f of ['docs/play-store.md', 'docs/machines.md']) check(fs.existsSync(f) && fs.readFileSync(f, 'utf8').length > 800, `store: ${f} is written`);
    noErrors(logs, 'store');
    await browser.close();
  },

  // The profile stays on the phone: no sign-in, no scenario, no payment choice; download and delete work; a link to the demo
  profile: async () => {
    for (const [lang, theme] of [['fr', 'light'], ['ar', 'dark']]) {
      const { browser, pg, logs } = await opened({ width: 390, height: 844, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(3000);
      await run(pg, `API.tab('me');`); await sleep(1500);
      let r = await run(pg, `const s = qa('.scr').at(-1); return { sign: !!s.querySelector('[data-v=signin], [data-signout]'), scen: !!s.querySelector('[data-seg=scen]'), pay: !!s.querySelector('[data-seg=pay]'),
        acct: s.innerText.includes(I.t('demoAcct')), exp: !!s.querySelector('[data-export]'), wipe: !!s.querySelector('[data-wipe]'), demo: s.querySelector('a[href$="demo/"]')?.target || null,
        night: (await import(new URL('js/state.js', document.baseURI).href)).night() === ((h => h >= 20 || h < 8)(new Date().getHours())) };`);
      check(!r.sign && !r.scen && !r.pay && !r.acct, `profile ${lang}: no sign-in, scenario or payment choice (${JSON.stringify(r)})`);
      check(r.exp && r.wipe && r.demo === '_blank', `profile ${lang}: download, delete and a link to the demo (${JSON.stringify(r)})`);
      check(r.night, `profile ${lang}: day and night follow the real clock`);
      const buy = await run(pg, `return qa('.scr').at(-1).innerText.match(${BUYW}) ?.[0] || '';`);
      check(!buy, `profile ${lang}: no buying words (${buy})`);
      await pg.screenshot({ path: OUT + `r8-profile-${lang}-${theme}.png` });
      await run(pg, `q('.scr').scrollTo(0, 99999);`); await sleep(600);
      await pg.screenshot({ path: OUT + `r8-profile2-${lang}-${theme}.png` });
      if (lang === 'fr') {
        await run(pg, `S.me.name = 'Test'; S.health.allergies = ['paracetamol']; save(); API.rerender();`); await sleep(800);
        await run(pg, `qa('.scr').at(-1).querySelector('[data-wipe]').click();`); await sleep(900);
        await run(pg, `q('#modal [data-wipeok]').click();`); await sleep(1500);
        r = await run(pg, `const s = JSON.parse(localStorage.getItem('medv4') || '{}'); return { name: s.me?.name || '', alg: (s.health?.allergies || []).length };`);
        check(!r.name && !r.alg, `profile: delete removes the name and health information (${JSON.stringify(r)})`);
      }
      for (const v of ['faq', 'privacy', 'about']) {
        await run(pg, `API.go('${v}');`); await sleep(1200);
        const txt = await run(pg, `return qa('.scr').at(-1).innerText;`);
        const bad = BANNED.find(w => w.test(txt));
        check(!bad, `profile ${lang}: ${v} has no demo words (${bad})`);
        if (v === 'faq') await pg.screenshot({ path: OUT + `r8-faq-${lang}-${theme}.png` });
        await run(pg, `API.back();`); await sleep(900);
      }
      noErrors(logs, `profile ${lang}`);
      await browser.close();
    }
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
