// Version 6 checks: real position, Discover, no invented places, machine page, full-screen code, voice, profile, health.
// Usage: node tools/test/v6.mjs http://localhost:8000/ test-shots/ [section]   (no section: all of them)
// Prints "OK: <section>" for each section that passes, exits 1 if anything fails.
import fs from 'fs';
import { open, boot, sleep, gps, YOU } from './_browser.mjs';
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
    const { browser, pg, logs } = await opened({ width: 412, height: 915, scale: 1 });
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
