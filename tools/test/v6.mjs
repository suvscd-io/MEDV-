// Version 6 checks: real position, Discover, no invented places, machine page, full-screen code, voice, profile, health.
// Usage: node tools/test/v6.mjs http://localhost:8000/ test-shots/ [section]   (no section: all of them)
// Prints "OK: <section>" for each section that passes, exits 1 if anything fails.
import fs from 'fs';
import { open, boot, sleep, gps, walkGps, YOU } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/', ONLY = process.argv[4];
fs.mkdirSync(OUT, { recursive: true });
const fails = [];
const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('FAIL', msg); } };
// Run code inside the page with the app's own modules (same instances as the app)
const run = (pg, code, arg) => pg.evaluate(async (c, a) => {
  const [M, { API, S, save }, SC, I] = await Promise.all([import('/js/map.js'), import('/js/state.js'), import('/js/screens.js'), import('/js/i18n.js')]);
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const vis = e => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
  // eslint-disable-next-line no-new-func
  return new Function('M', 'API', 'S', 'save', 'SC', 'I', 'q', 'qa', 'vis', 'arg', `return (async () => { ${c} })()`)(M, API, S, save, SC, I, q, qa, vis, a);
}, code, arg);
// Open a browser, run fn, always close it (a failed check must not leave Chrome running)
const browsers = new Set();
const opened = async o => { const b = await open(o); browsers.add(b.browser); return b; };
const noErrors = (logs, name) => { const e = logs.filter(l => /pageerror|error:/.test(l)); check(!e.length, `${name}: console errors ${e.slice(0, 3).join(' | ')}`); };

const SECTIONS = {
  // The phone uses only the real position; the desktop presentation keeps the example point
  position: async () => {
    const { browser, pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: false });
    await boot(pg, BASE + '?launch=0&go=map'); await sleep(3000);
    let r = await run(pg, `return { k: M.known(), h: M.here(), m: M.PLACES.a.m, you: !!q('.mk-you') };`);
    check(r.k === false, 'position: known() is false before any position');
    check(r.h === null, 'position: here() is null before any position');
    check(r.m === null, 'position: distances are null before any position');
    check(!r.you, 'position: no "you" marker before any position');
    await gps(pg);
    r = await run(pg, `const res = await M.locate(); await new Promise(f => setTimeout(f, 600)); return { res, live: M.isLive(), m: M.PLACES.a.m, you: vis(q('.mk-you')) };`);
    check(r.res === 'live' && r.live, `position: locate() gives live (got ${r.res})`);
    check(typeof r.m === 'number', 'position: distances are numbers once the position is known');
    check(r.you, 'position: the "you" marker shows once the position is known');
    await gps(pg, [-6.8498, 34.0209]);
    r = await run(pg, `M.forget(); const res = await M.locate(); return { res, live: M.isLive(), h: M.here(), far: M.PLACES.a.far };`);
    check(r.res === 'outside' && r.live, `position: outside the region gives "outside" and keeps the real position (got ${r.res}, live ${r.live})`);
    check(r.h && Math.abs(r.h[0] + 6.8498) < 0.001, 'position: the real position outside the region is kept');
    check(r.far === true, 'position: machines are far from Rabat');
    noErrors(logs, 'position phone');
    await browser.close();
    const d = await opened({ width: 1440, height: 900, scale: 1 });
    await boot(d.pg, BASE + '?launch=0'); await sleep(2500);
    r = await run(d.pg, `return { k: M.known(), h: M.here(), pres: M.presenting() };`);
    check(r.pres && r.k, 'position: the desktop presentation knows a position');
    check(r.h && Math.abs(r.h[0] - YOU[0]) < 1e-6 && Math.abs(r.h[1] - YOU[1]) < 1e-6, 'position: the desktop presentation uses the example point');
    noErrors(d.logs, 'position desktop');
    await d.browser.close();
  },

  // No invented places: no example pharmacy on duty anywhere; Night help shows real pharmacies
  noduty: async () => {
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: false });
    await boot(pg, BASE + '?launch=0&go=map'); await sleep(3000);
    let r = await run(pg, `const { MAPD } = await import('/js/mapdata.js');
      return { allM: Object.values(MAPD.places).every(p => p.kind === 'm'), chip: !!q('[data-f=duty]'), mkd: !!q('.mk-d'),
        rows: qa('.msheet .row').some(e => e.textContent.includes(I.t('dutyT'))) };`);
    check(r.allM, 'noduty: every place in the data is a machine');
    check(!r.chip, 'noduty: no "on duty" filter chip');
    check(!r.mkd, 'noduty: no on-duty marker on the map');
    check(!r.rows, 'noduty: no "pharmacy on duty" row in the map list');
    await run(pg, `API.go('help');`); await sleep(1500);
    r = await run(pg, `return { ask: !!q('.scr [data-a=askpos]'), coords: /\\d{2}\\.\\d{4,}/.test(q('.scr').textContent), ph: qa('.scr [data-ph]').length };`);
    check(r.ask, 'noduty: Night help without position offers to use the position');
    check(!r.coords, 'noduty: Night help without position shows no coordinates');
    await gps(pg);
    await run(pg, `await M.locate(); API.back(); await new Promise(f => setTimeout(f, 400)); API.go('help');`); await sleep(1800);
    r = await run(pg, `return { ph: qa('.scr [data-ph]').length, door: q('.scr').textContent.includes(I.t('hnDutyDoor')), coords: /\\d{2}\\.\\d{4,}/.test(q('.scr').textContent) };`);
    check(r.ph === 3, `noduty: Night help shows the 3 nearest real pharmacies (got ${r.ph})`);
    check(r.door, 'noduty: Night help says where the list of pharmacies on duty is posted');
    check(r.coords, 'noduty: Night help shows your coordinates once the position is known');
    await pg.screenshot({ path: OUT + 'v6-help-fr.png' });
    noErrors(logs, 'noduty');
  },

  // Discover: the home before the position is known, then the live map once you allow it
  discover: async () => {
    for (const [lang, theme] of [['fr', 'light'], ['ar', 'light'], ['fr', 'dark']]) {
      const { pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: false });
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(2600);
      const r = await run(pg, `const d = q('.disc'); if (!d) return { disc: false };
        const towns = qa('.disc [data-town]'), n = towns.reduce((a, b) => a + (+b.querySelector('.num')?.textContent || 0), 0);
        return { disc: true, towns: towns.length, n, tag: !!d.querySelector('.dtowns .tag'), rail: qa('.disc .rail .pc').length,
          price: qa('.disc .rail .pc .num').every(e => /\\d/.test(e.textContent)), minutes: !!d.querySelector('.tm') || d.textContent.includes(' ' + I.t('min') + ' '),
          dir: document.documentElement.dir, ask: !!d.querySelector('[data-a=askpos]') };`);
      check(r.disc, `discover ${lang} ${theme}: Home shows Discover before the position is known`);
      if (!r.disc) continue;
      check(r.towns === 8 && r.n === 21, `discover: 8 towns with 21 example machines in all (got ${r.towns}, ${r.n})`);
      check(r.tag, 'discover: the machines are labelled as examples');
      check(r.rail >= 6 && r.price, 'discover: night essentials with prices');
      check(!r.minutes, 'discover: no walking minutes anywhere');
      check(r.ask, 'discover: the big button asks for the position');
      if (lang === 'ar') check(r.dir === 'rtl', 'discover: Arabic is right to left');
      await pg.screenshot({ path: `${OUT}v6-disc-${lang}-${theme}.png` });
      await run(pg, `q('.scr').scrollTo(0, 99999);`); await sleep(500); await pg.screenshot({ path: `${OUT}v6-disc-${lang}-${theme}-end.png` });
      if (lang === 'fr' && theme === 'light') {
        await run(pg, `q('.scr').scrollTo(0, 0); q('.disc [data-a=askpos]').click();`); await sleep(700);
        const m = await run(pg, `const c = q('.modal.on .card'); return c ? { why: c.textContent.includes(I.t('posWhy')), stays: c.textContent.includes(I.t('posStays')) } : null;`);
        check(m && m.why && m.stays, 'discover: the sheet says why the position is needed and that it stays on the phone');
        await pg.screenshot({ path: `${OUT}v6-disc-ask.png` });
        await gps(pg);
        await run(pg, `q('.modal.on [data-allow]').click();`); await sleep(4500);
        const h = await run(pg, `return { hero: !!q('.hero-sp'), you: vis(q('.mk-you')), disc: !!q('.disc') };`);
        check(h.hero && !h.disc, 'discover: once allowed, Home becomes the live map');
        check(h.you, 'discover: you are on the map');
        await pg.screenshot({ path: `${OUT}v6-disc-then-map.png` });
      }
      noErrors(logs, `discover ${lang} ${theme}`);
    }
  },

  // Position allowed earlier, but no fix comes for a while (indoors): Discover waits honestly, then the map
  'discover-wait': async () => {
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: false });
    await pg.browser().defaultBrowserContext().overridePermissions('http://localhost:8000', ['geolocation']);
    await pg.evaluateOnNewDocument(() => {
      const geo = { watchPosition: ok => { window.__fix = ok; return 7; }, clearWatch: () => {}, getCurrentPosition: () => {} };
      Object.defineProperty(navigator, 'geolocation', { get: () => geo });
    });
    await boot(pg, BASE + '?launch=0'); await sleep(6000);
    let r = await run(pg, `return { disc: !!q('.disc'), wait: !!q('.disc') && q('.disc').textContent.includes(I.t('posSearching')), you: !!q('.mk-you'), hero: !!q('.hero-sp') };`);
    check(r.disc && r.wait, 'discover-wait: Discover says it is looking for your position');
    check(!r.you && !r.hero, 'discover-wait: no dot and no map hero before a fix');
    await pg.screenshot({ path: OUT + 'v6-disc-wait.png' });
    await run(pg, `window.__fix({ coords: { longitude: arg[0], latitude: arg[1], accuracy: 12, heading: null, speed: null } });`, YOU);
    await sleep(4000);
    r = await run(pg, `return { hero: !!q('.hero-sp'), you: vis(q('.mk-you')) };`);
    check(r.hero && r.you, 'discover-wait: the map shows once the fix arrives');
    noErrors(logs, 'discover-wait');
  },

  // No position yet: the map lists streets and towns, no minutes, and the position card comes first
  'map-unknown': async () => {
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: false });
    await boot(pg, BASE + '?launch=0'); await sleep(2000);
    await run(pg, `API.tab('map');`); await sleep(2500);
    let r = await run(pg, `const mv = q('.msheet .mv'), card = mv?.querySelector('.poscard'), list = mv?.querySelector('.list');
      const rows = qa('.msheet .list .row');
      return { card: !!card, ask: !!card?.querySelector('[data-a=askpos]'), first: !!card && !!list && !!(card.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING),
        rows: rows.length, tm: qa('.msheet .tm').length, min: mv.textContent.includes(' ' + I.t('min')), nul: /null|NaN|undefined/.test(mv.textContent),
        where: rows.filter(x => x.dataset.v).every(x => x.querySelector('.rt span')?.textContent.length > 3), sim: !!q('[data-sim]') };`);
    check(r.card && r.ask && r.first, 'map-unknown: the position card comes first, with the button that asks for the position');
    check(r.rows > 0 && r.where, 'map-unknown: the rows say the street and town');
    check(!r.tm && !r.min, 'map-unknown: no minutes and no distances');
    check(!r.nul, 'map-unknown: no null or NaN shown');
    check(!r.sim, 'map-unknown: no simulated walk on a phone');
    await pg.screenshot({ path: OUT + 'v6-map-unknown.png' });
    await run(pg, `q('.msheet .list .row[data-v]').click();`); await sleep(1600);
    r = await run(pg, `const mv = q('.msheet .mv'); return { nul: /null|NaN|undefined/.test(mv.textContent), ask: !!mv.querySelector('[data-askroute]'), route: !!mv.querySelector('[data-route]'), min: mv.textContent.includes(' ' + I.t('min')) };`);
    check(!r.nul && !r.min, 'map-unknown: the machine sheet has no distance, no null');
    check(r.ask && !r.route, 'map-unknown: the machine sheet asks for the position instead of a route');
    await pg.screenshot({ path: OUT + 'v6-map-unknown-place.png' });
    await run(pg, `API.tab('map', { town: 'settat' });`); await sleep(2500);
    r = await run(pg, `const v = q('.msheet .list .row[data-v]')?.dataset.v; return { v, settat: M.machinesIn('settat').includes(v) };`);
    check(r.settat, `map-unknown: the Settat button lists the Settat machine first (got ${r.v})`);
    await pg.screenshot({ path: OUT + 'v6-map-town.png' });
    noErrors(logs, 'map-unknown');
  },

  // Real position outside the region (Rabat): it stays, machines are far, Google Maps by car, no walking route
  outside: async () => {
    const RABAT = [-6.8498, 34.0209];
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: RABAT });
    await boot(pg, BASE + '?launch=0'); await sleep(4000);
    let r = await run(pg, `return { here: M.here(), hero: !!q('.hero-sp'), min: (q('.near')?.textContent || '').includes(I.t('min') + ' ') };`);
    check(r.here && Math.abs(r.here[0] - RABAT[0]) < 0.001, 'outside: the real position stays (no example)');
    check(r.hero && !r.min, 'outside: Home shows the map with a straight-line distance, no walking minutes');
    await pg.screenshot({ path: OUT + 'v6-outside-home.png' });
    await run(pg, `API.tab('map', { place: 'a' });`); await sleep(2500);
    r = await run(pg, `const mv = q('.msheet .mv'), g = mv.querySelector('a[href*="google.com/maps"]'); return { line: mv.textContent.includes(I.t('lineL')), drive: !!g && g.href.includes('travelmode=driving'), route: !!mv.querySelector('[data-route]') };`);
    check(r.line && r.drive && !r.route, 'outside: machine sheet with straight-line distance and Google Maps by car, no walking route');
    await pg.screenshot({ path: OUT + 'v6-outside-place.png' });
    noErrors(logs, 'outside');
  },

  // A rough fix (800 m): the card says so; the route waits for a better fix, then draws
  rough: async () => {
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1, gps: false });
    await gps(pg, YOU, 800);
    await boot(pg, BASE + '?launch=0'); await sleep(3500);
    await run(pg, `API.tab('map');`); await sleep(2500);
    let r = await run(pg, `return { rough: (q('.msheet .poscard')?.textContent || '').includes(I.t('posRough')) };`);
    check(r.rough, 'rough: the position card says the precision is low');
    await pg.screenshot({ path: OUT + 'v6-rough.png' });
    await run(pg, `q('.msheet .list .row[data-v]').click();`); await sleep(1800);
    await run(pg, `q('.msheet [data-route]').click();`); await sleep(1200);
    r = await run(pg, `return { wait: document.body.textContent.includes(I.t('posImproving')), nav: !!q('.msheet [data-nav]') };`);
    check(r.wait && !r.nav, 'rough: the route waits and says the precision is improving');
    await pg.screenshot({ path: OUT + 'v6-rough-wait.png' });
    await gps(pg, YOU, 12); await sleep(4000);
    r = await run(pg, `return { nav: !!q('.msheet [data-nav]') };`);
    check(r.nav, 'rough: the route draws once the fix is precise');
    noErrors(logs, 'rough');
  },

  // A real walk: the phone follows the GPS to the machine; the simulation link only in the presentation
  walk: async () => {
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
    await boot(pg, BASE + '?launch=0'); await sleep(3500);
    await run(pg, `API.tab('map', { route: 'a' });`); await sleep(4000);
    let r = await run(pg, `return { nav: !!q('.msheet [data-nav=a]'), sim: !!q('[data-sim]'), route: M.PLACES.a.route };`);
    check(r.nav && r.route, 'walk: the route to a is ready');
    check(!r.sim, 'walk: no simulation link on a phone');
    if (r.nav && r.route) {
      await run(pg, `q('.msheet [data-nav=a]').click();`); await sleep(1500);
      await walkGps(pg, r.route, 250); await sleep(2000);
      r = await run(pg, `const mv = q('.msheet .mv'); return { arrived: !!mv && mv.textContent.includes(I.t('arrivedT')) };`);
      check(r.arrived, 'walk: walking with the GPS arrives at the machine');
      await pg.screenshot({ path: OUT + 'v6-walk-arrived.png' });
    }
    noErrors(logs, 'walk');
    const d = await opened({ width: 1440, height: 900, scale: 1 });
    await boot(d.pg, BASE + '?launch=0'); await sleep(3500);
    await run(d.pg, `API.tab('map', { route: 'a' });`); await sleep(4000);
    r = await run(d.pg, `return { sim: !!q('[data-sim]') };`);
    check(r.sim, 'walk: the presentation keeps the simulation link');
    noErrors(d.logs, 'walk desktop');
  },

  // One page per machine: how to pay, the leaflet, every product with its price and boxes left, search and need chips
  'machine-page': async () => {
    for (const [lang, theme] of [['fr', 'light'], ['ar', 'light'], ['fr', 'dark']]) {
      const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(3000);
      await run(pg, `API.go('mach', { x: 'a' });`); await sleep(1500);
      const r = await run(pg, `const pg = q('.mpage'); if (!pg) return { page: false };
        const { P } = await import('/js/kit.js'), money = I.money;
        const sells = Object.keys(P).filter(k => P[k].stock), rows = qa('.mpage [data-prod]');
        const priceOk = rows.every(x => x.querySelector('.mprice')?.textContent.includes(money(P[x.dataset.prod].price)));
        const low = sells.find(k => { const n = SC.stockOf(k, 'a'); return n > 0 && n <= 4; });
        const lowRow = low && q('.mpage [data-prod=' + low + ']');
        return { page: true, ex: pg.textContent.includes(I.t('example')), street: pg.textContent.includes(M.PLACES.a.street[I.lang === 'ar' ? 'ar' : 'fr'] || M.PLACES.a.street.fr),
          pay: ['app', 'card', 'cash'].every(k => !!q('[data-pay-row=' + k + ']')), net: pg.textContent.includes(I.t('cardNetL')),
          lf: ['app', 'mail', 'paper'].every(k => !!q('[data-lf-row=' + k + ']')), rows: rows.length, sells: sells.length, priceOk,
          low: !low || (lowRow && lowRow.textContent.includes(I.t('stockLow', { n: SC.stockOf(low, 'a') }))),
          ind: rows.filter(x => !P[x.dataset.prod].ppv).every(x => x.textContent.includes(I.t('priceInd'))),
          no: qa('.mpage [data-no]').length, dir: document.documentElement.dir };`);
      check(r.page, `machine-page ${lang} ${theme}: the page opens`);
      if (!r.page) { noErrors(logs, 'machine-page'); continue; }
      check(r.ex && r.street, 'machine-page: says Exemple and the street');
      check(r.pay && r.net, 'machine-page: three ways to pay, card networks to confirm');
      check(r.lf, 'machine-page: three ways to get the leaflet');
      check(r.rows === r.sells && r.priceOk, `machine-page: one row per product with its price (${r.rows}/${r.sells})`);
      check(r.low, 'machine-page: few boxes left says "Plus que n"');
      check(r.ind, 'machine-page: prices without an official source say indicatif');
      check(r.no === 3, 'machine-page: the products never sold in machines are listed');
      if (lang === 'ar') check(r.dir === 'rtl', 'machine-page: Arabic is right to left');
      await pg.screenshot({ path: `${OUT}v6-mach-${lang}-${theme}.png` });
      await run(pg, `q('.scr').scrollTo(0, q('.mprods').offsetTop - 60);`); await sleep(500);
      await pg.screenshot({ path: `${OUT}v6-mach-${lang}-${theme}-prods.png` });
      if (lang === 'fr' && theme === 'light') {
        // Search and need chips
        let s = await run(pg, `const i = q('.mpage input[type=search]'); i.value = 'para'; i.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 300));
          return qa('.mpage [data-prod]').filter(x => x.offsetParent).map(x => x.dataset.prod);`);
        check(s.length === 1 && s[0] === 'para', `machine-page: searching "para" leaves paracetamol (got ${s.join(',')})`);
        s = await run(pg, `const i = q('.mpage input[type=search]'); i.value = ''; i.dispatchEvent(new Event('input'));
          q('.mpage [data-need=vit]').click(); await new Promise(r => setTimeout(r, 300));
          const { P } = await import('/js/kit.js'); return qa('.mpage [data-prod]').filter(x => x.offsetParent).map(x => P[x.dataset.prod].cat);`);
        check(s.length > 0 && s.every(c => c === 'vit'), 'machine-page: the need chip keeps only vitamins');
        // Sold out in machine b: says so and names the nearest machine that has it
        await run(pg, `API.replace('mach', { x: 'b' });`); await sleep(1500);
        s = await run(pg, `const row = q('.mpage [data-prod=lozenge]'), best = SC.bestMach('lozenge'), st = M.PLACES[best].street.fr;
          return { out: SC.stockOf('lozenge', 'b') === 0, sold: !!row && row.textContent.includes(I.t('soldOut')), best: !!row && row.textContent.includes(st) };`);
        check(s.out && s.sold && s.best, 'machine-page: a sold-out product says so and names the nearest machine that has it');
        // From the place sheet: "Tout voir"
        await run(pg, `API.tab('map', { place: 'a' });`); await sleep(2500);
        s = await run(pg, `const b = q('.msheet [data-a=push][data-v=mach]'); if (b) b.click(); await new Promise(r => setTimeout(r, 1200)); return { btn: !!b, page: !!q('.mpage') };`);
        check(s.btn && s.page, 'machine-page: the place sheet opens the page with Tout voir');
      }
      noErrors(logs, `machine-page ${lang} ${theme}`);
    }
  },

  // The code at the machine: full screen, always white, screen kept on, big QR and PIN, tap for the QR alone
  code: async () => {
    const order = () => [{ k: 'para', mach: 'a', lane: 'A1', code: 'K7F29Q', pin: '482913', pay: 'app', paid: true, email: '', paper: true, at: Date.now(), until: Date.now() + 30 * 60000, status: 'ready' }];
    for (const [w, h, lang, theme] of [[360, 740, 'fr', 'dark'], [412, 915, 'ar', 'light'], [412, 915, 'fr', 'light']]) {
      const { pg, logs } = await opened({ width: w, height: h, scale: 1 });
      await pg.evaluateOnNewDocument(() => {
        window.__wl = []; window.__wlRel = 0;
        const wl = { request: async type => { window.__wl.push(type); const s = { released: false, type, release: async () => { if (!s.released) { s.released = true; window.__wlRel++; } }, addEventListener() {}, removeEventListener() {} }; return s; } };
        Object.defineProperty(navigator, 'wakeLock', { get: () => wl, configurable: true });
      });
      await boot(pg, BASE + '?launch=0', { lang, theme, orders: order() }); await sleep(2500);
      await run(pg, `API.go('pass', {}, 'up');`); await sleep(1400);
      await run(pg, `(q('.pass .qrbox') || q('[data-a=push][data-v=code]')).click();`); await sleep(1200);
      let r = await run(pg, `const c = q('.codescr'); if (!c) return { open: false };
        const qr = c.querySelector('.cqr').getBoundingClientRect(), pin = c.querySelector('.cpin'), tip = c.querySelector('.ctip');
        return { open: true, bg: getComputedStyle(c).backgroundColor, qr: qr.width / innerWidth, pinH: parseFloat(getComputedStyle(pin).fontSize), pinDir: pin.getAttribute('dir'),
          tip: vis(tip) && tip.textContent.includes(I.t('brightTip')), lock: window.__wl.includes('screen'), demo: !!c.querySelector('[data-a=replace][data-v=machine]'),
          bar: document.querySelector('meta[name=theme-color]').content.toUpperCase(), meta: c.querySelector('.cmeta').textContent };`);
      check(r.open, `code ${w} ${lang} ${theme}: the QR on the pass opens the full-screen code`);
      if (!r.open) { noErrors(logs, 'code'); continue; }
      check(r.bg === 'rgb(255, 255, 255)' && r.bar === '#FFFFFF', `code: white whatever the theme (${r.bg}, ${r.bar})`);
      check(r.qr >= 0.85, `code: the QR fills at least 85 % of the width (${r.qr.toFixed(2)})`);
      check(r.pinH >= 40 && r.pinDir === 'ltr', `code: big PIN, left to right (${r.pinH} px, ${r.pinDir})`);
      check(r.tip, 'code: the brightness tip shows');
      check(r.lock, 'code: the screen is kept on (wake lock)');
      check(r.demo, 'code: the demo continues to the machine');
      check(lang !== 'ar' || (r.meta.includes('، ') && !r.meta.includes(', ')), `code: the Arabic line uses the Arabic comma (${r.meta})`);
      await pg.screenshot({ path: `${OUT}v6-code-${w}-${lang}-${theme}.png` });
      r = await run(pg, `q('.codescr .cqr').click(); await new Promise(r => setTimeout(r, 700)); const c = q('.codescr');
        return { big: !!c.querySelector('.cv.qronly'), pin: vis(c.querySelector('.cpin')) && c.querySelector('.cpin').getBoundingClientRect().height > 2, qr: c.querySelector('.cqr').getBoundingClientRect().width / innerWidth };`);
      check(r.big && !r.pin, 'code: a tap shows the QR alone');
      await pg.screenshot({ path: `${OUT}v6-code-${w}-${lang}-${theme}-big.png` });
      await pg.evaluate(() => history.back()); await sleep(1200);
      r = await run(pg, `return { gone: !q('.codescr'), pass: !!q('.pass'), rel: window.__wlRel };`);
      check(r.gone && r.pass, 'code: Android back closes it and shows the pass');
      check(r.rel >= 1, 'code: the screen lock is released when it closes');
      if (lang === 'fr' && theme === 'light') {
        await run(pg, `q('[data-ready]').click();`); await sleep(1200);
        r = await run(pg, `return { code: !!q('.codescr') };`);
        check(r.code, 'code: "Je suis devant la machine" opens the code too');
        await run(pg, `q('.codescr [data-a=replace][data-v=machine]').click();`); await sleep(1500);
        r = await run(pg, `return { mach: !q('.codescr') && API.where().endsWith('machine'), rel: window.__wlRel };`);
        check(r.mach && r.rel >= 2, 'code: the demo button goes on to the machine and releases the lock');
      }
      noErrors(logs, `code ${w} ${lang} ${theme}`);
    }
  },

  // Search that understands brand names and Darija, and real voice search through the phone's speech service
  voice: async () => {
    // A stand-in for the phone's speech service: "doli" while speaking, then "doliprane"; or a refusal of the microphone
    const stub = () => {
      window.__sr = { mode: 'ok', lang: null, starts: 0 };
      class R {
        start() {
          window.__sr.starts++; window.__sr.lang = this.lang;
          const res = (txt, fin) => { const r = [{ transcript: txt, confidence: 0.9 }]; r.isFinal = fin; return r; };
          if (window.__sr.mode === 'denied') { setTimeout(() => { this.onerror?.({ error: 'not-allowed' }); this.onend?.(); }, 80); return; }
          setTimeout(() => this.onresult?.({ resultIndex: 0, results: [res('doli', false)] }), 150);
          setTimeout(() => this.onresult?.({ resultIndex: 0, results: [res('doliprane', true)] }), 900);
          setTimeout(() => this.onend?.(), 1000);
        }
        stop() { setTimeout(() => this.onend?.(), 10); }
        abort() { this.stop(); }
      }
      window.webkitSpeechRecognition = R; window.SpeechRecognition = R;
    };
    for (const [lang, theme, code] of [['fr', 'light', 'fr-FR'], ['ar', 'dark', 'ar-MA']]) {
      const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
      await pg.evaluateOnNewDocument(stub);
      await boot(pg, BASE + '?launch=0', { lang, theme }); await sleep(2500);
      await run(pg, `API.go('search');`); await sleep(1200);
      let r = await run(pg, `const b = q('[data-voice]'); return { shown: vis(b) };`);
      check(r.shown, `voice ${lang}: the microphone button shows when the phone can listen`);
      await run(pg, `q('[data-voice]').click();`); await sleep(700);
      r = await run(pg, `const c = q('#modal .card'); return { note: !!c && c.textContent.includes(I.t('voiceNote')), starts: window.__sr.starts };`);
      check(r.note && r.starts === 0, `voice ${lang}: the first tap explains the speech service before listening (note ${r.note}, started ${r.starts})`);
      await pg.screenshot({ path: `${OUT}v6-voice-note-${lang}-${theme}.png` });
      await run(pg, `q('#modal [data-voiceok]').click();`); await sleep(400);
      r = await run(pg, `return { ok: S.voiceOk === true, saved: JSON.parse(localStorage.getItem(window.MEDV_DEMO ? 'medv4-demo' : 'medv4')).voiceOk === true, val: q('.srch input').value, on: !!q('.listening') };`);
      check(r.ok && r.saved, `voice ${lang}: accepting is remembered (S.voiceOk ${r.ok}, saved ${r.saved})`);
      check(r.val === 'doli' && r.on, `voice ${lang}: the words show live while listening (field "${r.val}", listening ${r.on})`);
      await pg.screenshot({ path: `${OUT}v6-voice-listening-${lang}-${theme}.png` });
      await sleep(1200);
      r = await run(pg, `return { val: q('.srch input').value, para: !!q('[data-res] [data-v=para]'), on: !!q('.listening'), lang: window.__sr.lang };`);
      check(r.val === 'doliprane' && r.para, `voice ${lang}: the final words search ("${r.val}", paracetamol ${r.para})`);
      check(!r.on, `voice ${lang}: listening stops by itself`);
      check(r.lang === code, `voice ${lang}: the speech service hears ${code} (got ${r.lang})`);
      await pg.screenshot({ path: `${OUT}v6-voice-result-${lang}-${theme}.png` });
      await run(pg, `window.__sr.mode = 'denied'; q('[data-voice]').click();`); await sleep(500);
      r = await run(pg, `return { note: !!q('#modal .card'), toast: q('#toast').textContent, want: I.t('micDenied'), on: !!q('.listening') };`);
      check(!r.note, `voice ${lang}: the note shows only once`);
      check(r.toast === r.want && !!r.want && !r.on, `voice ${lang}: a blocked microphone says so ("${r.toast}")`);
      if (lang === 'fr') {
        await run(pg, `API.go('search', { q: '' }); `); await sleep(900);
        await run(pg, `const i = qa('.srch input').pop(); i.value = 'سخانة'; i.dispatchEvent(new Event('input'));`); await sleep(300);
        r = await run(pg, `return { head: !!qa('[data-res]').pop().querySelector('[data-v=sym][data-x=head]'), para: !!qa('[data-res]').pop().querySelector('[data-v=para]') };`);
        check(r.head && r.para, `voice: typed Darija finds the symptom and its medicine (head ${r.head}, para ${r.para})`);
        await run(pg, `API.go('mach', { x: 'a' });`); await sleep(1500);
        await run(pg, `const i = q('.msrch input'); i.value = 'doliprane'; i.dispatchEvent(new Event('input'));`); await sleep(300);
        r = await run(pg, `const on = k => { const e = q('.mpage [data-prod=' + k + ']'); return !!e && !e.hidden; }; return { para: on('para'), loz: on('lozenge') };`);
        check(r.para && !r.loz, `voice: the machine page search knows brand names too (para ${r.para}, lozenge ${r.loz})`);
      }
      noErrors(logs, `voice ${lang}`);
    }
    // No speech service on this phone: no microphone button
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
    await pg.evaluateOnNewDocument(() => { Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true }); Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true }); });
    await boot(pg, BASE + '?launch=0'); await sleep(2500);
    await run(pg, `API.go('search');`); await sleep(1200);
    const r = await run(pg, `const b = q('[data-voice]'); return { hidden: !b || !vis(b) };`);
    check(r.hidden, 'voice: no speech service, no microphone button');
    noErrors(logs, 'voice none');
  },

  // A real profile, all on the phone: demo sign-in, Mon compte, Ma santé, Mes proches, download and delete my data
  profile: async () => {
    const ev = `const fire = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };`;
    for (const [lang, theme] of [['fr', 'light'], ['ar', 'dark']]) {
      const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
      await pg.evaluateOnNewDocument(() => {
        window.__blobs = []; const make = URL.createObjectURL.bind(URL); URL.createObjectURL = b => { window.__blobs.push(b); return make(b); };
        const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl = this.download; return; } return click.call(this); };
      });
      // A state saved by version 5: no me, health or family yet
      const done = { k: 'para', mach: 'a', lane: 'A1', code: 'K7F29Q', pin: '482913', pay: 'app', paid: true, email: '', paper: true, at: Date.now() - 864e5, until: Date.now() - 864e5 + 18e5, status: 'done' };
      await boot(pg, BASE + '?launch=0', { lang, theme, email: 'a@b.ma', orders: [done] }); await sleep(2500);
      await run(pg, `API.tab('me');`); await sleep(1300);
      let r = await run(pg, `const e = q('.scr [data-edit=email]'); return { email: !!e && e.textContent.includes('a@b.ma'), name: q('.mehd .mename')?.textContent, guest: I.t('guest'), h: S.health, fam: S.family, me: S.me };`);
      check(r.email, `profile ${lang}: the email saved by version 5 shows in Mon compte`);
      check(r.name === r.guest, `profile ${lang}: no account yet, the header says ${r.guest} (got ${r.name})`);
      check(r.h && Array.isArray(r.h.allergies) && r.h.weight === null && Array.isArray(r.fam) && r.me && r.me.signed === false, 'profile: an old state gets the new fields');
      r = await run(pg, `const P = await import('/js/profile.js'); return [P.phoneOk('+212 7 12 34 56 78'), P.phoneOk('0512'), P.phoneOk('06 12 34 56 78'), P.phoneOk('0812345678'), P.phoneOk('00212 6 12 34 56 78'), P.phoneOk('06-12-34-56-78')];`);
      check(r[0] === '0712345678' && r[1] === null && r[2] === '0612345678' && r[3] === null && r[4] === '0612345678' && r[5] === '0612345678', `profile: phoneOk ${JSON.stringify(r)}`);
      if (lang === 'fr') await pg.screenshot({ path: `${OUT}v6-profile-guest-${lang}-${theme}.png` });
      // Demo sign-in: name and phone, then the 6-digit code shown in a demo banner
      await run(pg, `q('.scr [data-a=push][data-v=signin]').click();`); await sleep(1300);
      r = await run(pg, `return { dis: q('.siscr [data-send]').disabled, dir: q('.siscr input[name=phone]').getAttribute('dir'), type: q('.siscr input[name=phone]').type, guest: !!q('.siscr [data-guest]') };`);
      check(r.dis, 'profile: "Recevoir le code" waits for a valid number');
      check(r.dir === 'ltr' && r.type === 'tel', `profile: the phone field is left to right (${r.dir}, ${r.type})`);
      check(r.guest, 'profile: "Continuer sans compte" is always there');
      await run(pg, `${ev} fire(q('.siscr input[name=name]'), 'Salma'); fire(q('.siscr input[name=phone]'), '06 12 34 56 78');`); await sleep(200);
      r = await run(pg, `return { dis: q('.siscr [data-send]').disabled };`);
      check(!r.dis, 'profile: a valid number allows "Recevoir le code"');
      await pg.screenshot({ path: `${OUT}v6-signin-phone-${lang}-${theme}.png` });
      await run(pg, `q('.siscr [data-send]').click();`); await sleep(1300);
      r = await run(pg, `const b = q('.siscr .demob'), bx = qa('.siscr .otp input');
        return { banner: !!b && b.textContent.includes(I.t('smsDemo')), code: (b?.querySelector('.num')?.textContent || '').replace(/\\D/g, ''), n: bx.length, dir: q('.siscr .otp')?.getAttribute('dir'), otc: bx[0]?.getAttribute('autocomplete'), num: bx[0]?.inputMode };`);
      check(r.banner && /^\d{6}$/.test(r.code), `profile ${lang}: the code screen shows the demo banner and a 6-digit code (${r.code})`);
      check(r.n === 6 && r.dir === 'ltr' && r.otc === 'one-time-code' && r.num === 'numeric', `profile ${lang}: 6 code boxes, left to right, one-time-code (${r.n}, ${r.dir}, ${r.otc}, ${r.num})`);
      await pg.screenshot({ path: `${OUT}v6-signin-code-${lang}-${theme}.png` });
      const code = r.code;
      await run(pg, `${ev} const bx = qa('.siscr .otp input'); '000000'.split('').forEach((d, i) => fire(bx[i], d));`); await sleep(700);
      r = await run(pg, `return { still: !!q('.siscr .otp'), err: vis(q('.siscr .cerr')), signed: S.me.signed };`);
      check(r.still && r.err && !r.signed, 'profile: a wrong code says so and does not sign in');
      if (lang === 'fr') { await pg.focus('.siscr .otp input'); await pg.keyboard.type(code, { delay: 40 }); }
      else await run(pg, `${ev} fire(qa('.siscr .otp input')[0], arg);`, code); // pasted or filled by the phone
      await sleep(1600);
      r = await run(pg, `return { signed: S.me.signed, phone: S.me.phone, name: q('.mehd .mename')?.textContent, me: !!q('.mehd'), ph: q('.mehd [dir=ltr]')?.textContent || '' };`);
      check(r.signed && r.phone === '0612345678', `profile ${lang}: the right code signs in (${lang === 'fr' ? 'typed' : 'pasted'})`);
      check(r.me && r.name === 'Salma', `profile ${lang}: back on the profile, the header shows the name (${r.name})`);
      check(r.ph.replace(/\D/g, '') === '0612345678', `profile ${lang}: the header shows the number left to right (${r.ph})`);
      // Ma santé
      await run(pg, `q('.scr [data-a=push][data-v=health]').click();`); await sleep(1300);
      await run(pg, `${ev} fire(q('.hscr input[name=weight]'), '45'); q('.hscr [data-alg=paracetamol]').click();`); await sleep(400);
      r = await run(pg, `return { w: S.health.weight, a: S.health.allergies, on: q('.hscr [data-alg=paracetamol]').getAttribute('aria-pressed'), why: qa('.hscr .why').length, saved: JSON.parse(localStorage.getItem(window.MEDV_DEMO ? 'medv4-demo' : 'medv4')).health.weight };`);
      check(r.w === 45 && r.saved === 45 && r.a.includes('paracetamol') && r.on === 'true', `profile: Ma santé saves weight and allergy (${r.w}, ${JSON.stringify(r.a)}, ${r.on})`);
      check(r.why >= 5, `profile: each health field says why it is asked (${r.why})`);
      await pg.screenshot({ path: `${OUT}v6-health-${lang}-${theme}.png` });
      await pg.evaluate(() => history.back()); await sleep(1200);
      // Mes proches
      await run(pg, `q('.scr [data-fam=new]').click();`); await sleep(800);
      await run(pg, `${ev} const c = q('#modal .card'); fire(c.querySelector('input[name=fname]'), 'Yassine'); c.querySelector('[data-rel=child]').click(); fire(c.querySelector('input[name=fbirth]'), '2019'); fire(c.querySelector('input[name=fweight]'), '20');`); await sleep(200);
      if (lang === 'fr') await pg.screenshot({ path: `${OUT}v6-family-sheet-${lang}-${theme}.png` });
      await run(pg, `q('#modal [data-fsave]').click();`); await sleep(900);
      r = await run(pg, `return { fam: S.family, row: !!qa('.scr [data-fam]').find(e => e.dataset.fam !== 'new' && e.textContent.includes('Yassine')) };`);
      check(r.fam.length === 1 && r.fam[0].rel === 'child' && r.fam[0].weight === 20 && r.fam[0].birth === 2019 && r.fam[0].name === 'Yassine' && r.row, `profile: a child is added to Mes proches (${JSON.stringify(r.fam)})`);
      await pg.screenshot({ path: `${OUT}v6-profile-${lang}-${theme}.png` });
      await run(pg, `q('.scr').scrollTo(0, 99999);`); await sleep(500);
      await pg.screenshot({ path: `${OUT}v6-profile-end-${lang}-${theme}.png` });
      // Download my data: a JSON file with the health information, without the codes of the boxes
      await run(pg, `q('.scr [data-export]').click();`); await sleep(500);
      r = await run(pg, `const b = window.__blobs.at(-1); return { txt: b ? await b.text() : '', name: window.__dl || '' };`);
      check(r.txt.includes('"weight":45') && r.txt.includes('Yassine') && /\.json$/.test(r.name), `profile: "Télécharger mes données" makes a JSON file (${r.name})`);
      check(!r.txt.includes('482913') && !r.txt.includes('K7F29Q'), 'profile: the download has no box code or PIN');
      // Sign out, keeping the information
      await run(pg, `q('.scr [data-signout]').click();`); await sleep(700);
      await run(pg, `q('#modal [data-keep]').click();`); await sleep(1000);
      r = await run(pg, `return { signed: S.me.signed, w: S.health.weight, name: q('.mehd .mename')?.textContent };`);
      check(!r.signed && r.w === 45, `profile: signing out can keep the information (${r.signed}, ${r.w})`);
      // Delete everything
      await run(pg, `q('.scr [data-wipe]').click();`); await sleep(700);
      await run(pg, `q('#modal [data-wipeok]').click();`); await sleep(1300);
      r = await run(pg, `return { h: S.health, f: S.family, me: S.me, email: S.email, saved: JSON.parse(localStorage.getItem(window.MEDV_DEMO ? 'medv4-demo' : 'medv4')) };`);
      check(r.h.weight === null && r.h.allergies.length === 0 && r.f.length === 0 && !r.me.signed && r.me.name === '' && r.email === '' && r.saved.family.length === 0 && r.saved.health.weight === null, 'profile: "Tout effacer" clears health, family and account');
      noErrors(logs, `profile ${lang}`);
    }
  },

  // Health information used safely: a note on the product page, the pharmacist first when it is for me, pre-answers to confirm
  health: async () => {
    for (const [lang, theme] of [['fr', 'light'], ['ar', 'dark']]) {
      const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang, theme, health: { allergies: ['paracetamol'] } }); await sleep(2500);
      await run(pg, `API.go('product', { k: 'para' });`); await sleep(1300);
      let r = await run(pg, `const f = q('.scr .hflag'), H = await import('/js/health.js'); return { f: vis(f), from: !!f && f.textContent.includes(I.t('fromProfile')), why: !!f && f.textContent.includes(I.L(H.flags('para', S.health)[0].text)) };`);
      check(r.f && r.from && r.why, `health ${lang}: the paracetamol page shows the allergy from the profile (${JSON.stringify(r)})`);
      await pg.screenshot({ path: `${OUT}v6-health-product-${lang}-${theme}.png` });
      await run(pg, `q('.scr .hflag').scrollIntoView({ block: 'center' });`); await sleep(300);
      await pg.screenshot({ path: `${OUT}v6-health-flag-${lang}-${theme}.png` });
      await run(pg, `q('.scr .cta [data-a=choose]').click();`); await sleep(1300);
      r = await run(pg, `return { who: !!q('.scr [data-l=aMe]') };`);
      check(r.who, `health ${lang}: the first question asks for whom`);
      await run(pg, `q('.scr [data-l=aMe]').click();`); await sleep(1400);
      r = await run(pg, `const res = q('.scr .res'), H = await import('/js/health.js'); return { ask: !!res && res.textContent.includes(I.t('askT')), why: !!res && res.textContent.includes(I.L(H.flags('para', S.health)[0].text)), pay: !!q('.scr [data-a=checkout]') || !!q('#modal .card') };`);
      check(r.ask && r.why && !r.pay, `health ${lang}: "Moi" goes to the pharmacist with the reason, never to checkout (${JSON.stringify(r)})`);
      await pg.screenshot({ path: `${OUT}v6-health-ask-${lang}-${theme}.png` });
      // Pregnancy in the profile: the answer is marked, and still needs a tap
      await run(pg, `S.health.allergies = []; S.health.preg = true; save(); API.go('q', { k: 'para', i: 0, ans: [] });`); await sleep(1200);
      await run(pg, `q('.scr [data-l=aMe]').click();`); await sleep(900);
      await run(pg, `q('.scr [data-l=aNone]').click();`); await sleep(900);
      r = await run(pg, `const y = q('.scr [data-l=aYes]'); return { q: q('.scr h1.ttl')?.textContent === I.t('qPreg'), pre: !!y && y.classList.contains('pre'), lab: !!y && y.textContent.includes(I.t('fromProfile')), others: qa('.scr .ans .pre').length };`);
      check(r.q && r.pre && r.lab && r.others === 1, `health ${lang}: the pregnancy answer comes marked from the profile (${JSON.stringify(r)})`);
      await pg.screenshot({ path: `${OUT}v6-health-pre-${lang}-${theme}.png` });
      await sleep(1200);
      r = await run(pg, `return { still: q('.scr h1.ttl')?.textContent === I.t('qPreg') };`);
      check(r.still, `health ${lang}: nothing is skipped, the person confirms`);
      await run(pg, `q('.scr [data-l=aYes]').click();`); await sleep(1100);
      await run(pg, `q('.scr [data-l=aNo]').click();`); await sleep(1300);
      r = await run(pg, `return { ask: !!q('.scr .res') && q('.scr .res').textContent.includes(I.t('askT')), why: !!q('.scr .res') && q('.scr .res').textContent.includes(I.t('whyPreg')) };`);
      check(r.ask && r.why, `health ${lang}: confirming "Oui" ends with the pharmacist, for the pregnancy (${JSON.stringify(r)})`);
      if (lang === 'fr') {
        // Dose guard: a family member's weight picks the band of the paracetamol leaflet
        await run(pg, `S.family = [{ id: 'f1', name: 'Yassine', rel: 'child', birth: 2016, weight: 30 }, { id: 'f2', name: 'Lina', rel: 'child', birth: 2022, weight: 18 }]; S.health.weight = 72; save(); API.go('dose', { k: 'para' });`); await sleep(1300);
        r = await run(pg, `return { chips: qa('.scr [data-dfam]').map(b => b.dataset.dfam) };`);
        check(r.chips.includes('me') && r.chips.includes('f1') && r.chips.includes('f2'), `health: the Dose guard lists me and the family (${r.chips})`);
        await run(pg, `q('.scr [data-dfam=f1]').click();`); await sleep(700);
        r = await run(pg, `return { who: SC.doseOf('para').who.id, on: !!q('.scr .dg-who [data-who=k27].on'), sel: q('.scr [data-dfam=f1]')?.getAttribute('aria-pressed') };`);
        check(r.who === 'k27' && r.on && r.sel === 'true', `health: 30 kg picks the 27 to 40 kg band (${JSON.stringify(r)})`);
        await pg.screenshot({ path: `${OUT}v6-health-dose-${lang}-${theme}.png` });
        await run(pg, `q('.scr [data-took]').click();`); await sleep(700);
        r = await run(pg, `return { n: SC.doseOf('para').log.length };`);
        check(r.n === 1, `health: a dose for Yassine is logged (${r.n})`);
        await run(pg, `q('.scr [data-dfam=f2]').click();`); await sleep(700);
        r = await run(pg, `return { under: vis(q('.scr .dg-under')), took: qa('.scr [data-took]').length };`);
        check(r.under && r.took === 0, `health: under 27 kg the leaflet dose does not apply, no dose button (${JSON.stringify(r)})`);
        await run(pg, `q('.scr [data-dfam=me]').click();`); await sleep(700);
        r = await run(pg, `return { who: SC.doseOf('para').who.id, n: SC.doseOf('para').log.length };`);
        check(r.who === 'a50' && r.n === 0, `health: my 72 kg picks the adult band, and Yassine's dose is not mine (${JSON.stringify(r)})`);
        await run(pg, `q('.scr [data-dfam=f1]').click();`); await sleep(700);
        r = await run(pg, `return { n: SC.doseOf('para').log.length };`);
        check(r.n === 1, `health: back to Yassine, his dose is still there (${r.n})`);
      }
      noErrors(logs, `health ${lang}`);
    }
  },

  // Buying for someone else: the profile does not decide, the usual questions follow
  'for-other': async () => {
    const { pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
    await boot(pg, BASE + '?launch=0', { lang: 'fr', health: { allergies: ['paracetamol'], preg: true } }); await sleep(2500);
    await run(pg, `API.go('product', { k: 'para' });`); await sleep(1300);
    await run(pg, `q('.scr .cta [data-a=choose]').click();`); await sleep(1300);
    await run(pg, `q('.scr [data-l=aOther]').click();`); await sleep(1300);
    let r = await run(pg, `return { res: !!q('.scr .res'), q: q('.scr h1.ttl')?.textContent, want: I.t('qDanger') };`);
    check(!r.res && r.q === r.want, `for-other: "Une autre personne" goes on to the usual questions (${r.q})`);
    await run(pg, `q('.scr [data-l=aNone]').click();`); await sleep(1000);
    r = await run(pg, `return { q: q('.scr h1.ttl')?.textContent === I.t('qPreg'), pre: qa('.scr .ans .pre').length };`);
    check(r.q && r.pre === 0, `for-other: no answer comes from my profile for someone else (${r.pre})`);
    await run(pg, `q('.scr [data-l=aNoPreg]').click();`); await sleep(1000);
    await run(pg, `q('.scr [data-l=aNo]').click();`); await sleep(1400);
    r = await run(pg, `return { ok: !!q('.scr .res.ok'), pay: !!q('.scr [data-a=checkout]') };`);
    check(r.ok && r.pay, 'for-other: the usual answers lead to checkout');
    noErrors(logs, 'for-other');
  },

  // The tab highlight sits exactly under the open tab, on every tab, both directions, two phone widths
  tabbar: async () => {
    for (const [w, h, lang] of [[360, 740, 'fr'], [412, 915, 'fr'], [393, 851, 'ar']]) {
      const { pg, logs } = await opened({ width: w, height: h, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang }); await sleep(2500);
      for (const tab of ['home', 'map', 'orders', 'me']) {
        await run(pg, `API.tab(arg);`, tab); await sleep(900);
        const r = await run(pg, `const b = q('.tabs button.on').getBoundingClientRect(), l = q('.tabs .lit').getBoundingClientRect(); return { d: Math.round(Math.abs((b.left + b.width / 2) - (l.left + l.width / 2))), inb: l.left >= q('.tabs').getBoundingClientRect().left - 0.5 && l.right <= q('.tabs').getBoundingClientRect().right + 0.5 };`);
        check(r.d <= 1 && r.inb, `tabbar ${w} ${lang} ${tab}: the highlight is centred under the tab (${r.d} px off)`);
      }
      await pg.screenshot({ path: `${OUT}v6-tabbar-${w}-${lang}.png`, clip: { x: 0, y: h - 110, width: w, height: 110 } });
      noErrors(logs, `tabbar ${w} ${lang}`);
    }
  },

  // Checkout: the round tick of each leaflet choice sits in the middle of its chip (a class name used twice once pushed it out)
  'checkout-chips': async () => {
    for (const lang of ['fr', 'ar']) {
      const { pg, logs } = await opened({ width: 393, height: 851, scale: 1 });
      await boot(pg, BASE + '?launch=0', { lang }); await sleep(2500);
      await run(pg, `API.go('res', { kind: 'ok', k: 'para' }); setTimeout(() => SC.checkout('para'), 500);`); await sleep(1800);
      const r = await run(pg, `return qa('#modal .lfc').map(c => { const a = c.getBoundingClientRect(), b = c.querySelector('.cbx, .tk')?.getBoundingClientRect(); return !!b && Math.abs((b.top + b.bottom) / 2 - (a.top + a.bottom) / 2) <= 2 && b.left >= a.left - 0.5 && b.right <= a.right + 0.5; });`);
      check(r.length >= 3 && r.every(Boolean), `checkout-chips ${lang}: every tick sits in the middle of its chip (${JSON.stringify(r)})`);
      noErrors(logs, `checkout-chips ${lang}`);
    }
  },

  // Map panel: pulled up to full height, the list back at its top, a drag down on the list brings the panel down
  'sheet-pull': async () => {
    const { pg, logs } = await opened({ width: 393, height: 851, scale: 1 });
    const cdp = await pg.target().createCDPSession();
    await boot(pg, BASE + '?launch=0', { lang: 'fr' }); await sleep(2500);
    await run(pg, `await M.locate(); API.tab('map');`); await sleep(3000);
    const sheetTop = () => run(pg, `const s = q('.scr [data-sheet]'); return { top: Math.round(s.getBoundingClientRect().top), full: s.classList.contains('full'), st: s.querySelector('.mb').scrollTop };`);
    // a swipe up on the panel: full height
    await cdp.send('Input.synthesizeScrollGesture', { x: 196, y: 700, yDistance: -620, speed: 1400, gestureSourceType: 'touch' }); await sleep(900);
    let r = await sheetTop();
    check(r.full, `sheet-pull: a swipe up opens the panel to full height (${JSON.stringify(r)})`);
    // the list scrolled down, then back to its top, then a drag down on the list
    await cdp.send('Input.synthesizeScrollGesture', { x: 196, y: 600, yDistance: -300, speed: 1400, gestureSourceType: 'touch' }); await sleep(700);
    await cdp.send('Input.synthesizeScrollGesture', { x: 196, y: 300, yDistance: 600, speed: 1400, gestureSourceType: 'touch' }); await sleep(700);
    r = await sheetTop();
    check(r.st === 0, `sheet-pull: the list is back at its top (${JSON.stringify(r)})`);
    await cdp.send('Input.synthesizeScrollGesture', { x: 196, y: 300, yDistance: 420, speed: 1000, gestureSourceType: 'touch' }); await sleep(900);
    r = await sheetTop();
    check(!r.full && r.top > 300, `sheet-pull: a drag down on the list at its top brings the panel down (${JSON.stringify(r)})`);
    noErrors(logs, 'sheet-pull');
  },

  // A phone with a notch: the top of Discover and of every tab screen stays below the status bar
  'safe-top': async () => {
    for (const lang of ['fr', 'ar']) {
      const { pg, logs } = await opened({ width: 393, height: 851, scale: 1, gps: false });
      const cdp = await pg.target().createCDPSession();
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 32, bottom: 24, left: 0, right: 0 } });
      await boot(pg, BASE + '?launch=0', { lang }); await sleep(2500);
      const top = sel => run(pg, `const e = q(arg); return e ? Math.round(e.getBoundingClientRect().top) : null;`, sel);
      let r = await top('.scr.dscr .dtop');
      check(r !== null && r >= 32, `safe-top ${lang}: the Discover header starts below the status bar (top ${r})`);
      await pg.screenshot({ path: `${OUT}v6-safe-discover-${lang}.png` });
      await run(pg, `API.tab('orders');`); await sleep(1200);
      r = await top('.scr.tabbed .ttl, .scr.tabbed h1');
      check(r !== null && r >= 32, `safe-top ${lang}: My boxes starts below the status bar (top ${r})`);
      await run(pg, `API.tab('me');`); await sleep(1200);
      r = await top('.scr.mescr .mehd, .scr.mescr h1');
      check(r !== null && r >= 32, `safe-top ${lang}: the profile starts below the status bar (top ${r})`);
      noErrors(logs, `safe-top ${lang}`);
    }
  },

  // Final review: each person keeps their own weight band (a person with no weight starts on the most careful one),
  // and the dose log is health information: exported with it, deleted with it, and with a family member
  'dose-person': async () => {
    const { browser, pg, logs } = await opened({});
    await boot(pg, BASE); await sleep(2500);
    await run(pg, `S.health.weight = 72; S.family = [{ id: 'f3', name: 'Sara', rel: 'other', birth: 1990 }, { id: 'f4', name: 'Omar', rel: 'child', birth: 2015, weight: 33 }]; save(); API.go('dose', { k: 'para' });`); await sleep(1300);
    await run(pg, `q('.scr [data-dfam=me]').click();`); await sleep(600);
    let r = await run(pg, `return SC.doseOf('para').who.id;`);
    check(r === 'a50', `dose-person: my 72 kg gives the adult band (${r})`);
    await run(pg, `q('.scr [data-dfam=f3]').click();`); await sleep(600);
    r = await run(pg, `return { who: SC.doseOf('para').who.id, on: q('.scr .dg-who .on')?.dataset.who };`);
    check(r.who === 'k27' && r.on === 'k27', `dose-person: a person with no weight starts on the most careful band, not mine (${JSON.stringify(r)})`);
    await run(pg, `q('.scr .dg-who [data-who=k41]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-dfam=me]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-dfam=f3]').click();`); await sleep(600);
    r = await run(pg, `return SC.doseOf('para').who.id;`);
    check(r === 'k41', `dose-person: the band chosen for Sara is kept for her (${r})`);
    await run(pg, `q('.scr [data-took]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-dfam=f4]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-took]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-dfam=me]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-took]').click();`); await sleep(600);
    await run(pg, `q('.scr [data-dfam=f3]').click();`); await sleep(600);
    r = await run(pg, `const st = await import('/js/state.js'); const x = JSON.parse(st.exportData()); return { d: x.doses, wait: S.dose.para.wait, next: SC.doseOf('para').next };`);
    const n = id => r.d?.para?.[id]?.length || 0;
    check(n('me') === 1 && n('f3') === 1 && n('f4') === 1, `dose-person: "download my data" has each person's doses (${JSON.stringify(r.d)})`);
    check(Math.abs(r.wait - r.next) < 1000, `dose-person: the next-dose reminder follows the person shown (${r.wait} vs ${r.next})`);
    // Deleting a family member deletes their doses
    await run(pg, `API.tab('me');`); await sleep(1200);
    await run(pg, `q('.scr [data-fam=f4]').click();`); await sleep(700);
    await run(pg, `q('#modal [data-fdel]').click();`); await sleep(700);
    r = await run(pg, `const g = S.dose.para; return { by: Object.keys(g.by || {}), fam: g.fam, saved: JSON.stringify(JSON.parse(localStorage.getItem(window.MEDV_DEMO ? 'medv4-demo' : 'medv4')).dose || {}) };`);
    check(!r.by.includes('f4') && r.fam !== 'f4' && !r.saved.includes('f4'), `dose-person: deleting Omar deletes his doses (${JSON.stringify(r)})`);
    // Sign out and delete my information: the doses go too, the boxes and settings stay
    r = await run(pg, `const st = await import('/js/state.js'); st.forgetMe(); const s = JSON.parse(localStorage.getItem(window.MEDV_DEMO ? 'medv4-demo' : 'medv4')); return { dose: s.dose, lang: s.lang };`);
    check(!r.dose || !Object.keys(r.dose).length, `dose-person: "delete my information" deletes the dose log (${JSON.stringify(r.dose)})`);
    noErrors(logs, 'dose-person');
    await browser.close();
  }
};

for (const [name, f] of Object.entries(SECTIONS)) {
  if (ONLY && ONLY !== name) continue;
  const before = fails.length;
  try { await f(); } catch (e) { check(false, `${name}: ${e.message.slice(0, 200)}`); }
  for (const b of browsers) await b.close().catch(() => {}); browsers.clear();
  if (fails.length === before) console.log('OK: ' + name);
}
if (ONLY && !SECTIONS[ONLY]) { console.log('no section', ONLY); process.exitCode = 1; }
if (fails.length) process.exitCode = 1;
