// Launch animation: frames of the logo coming together and of the app opening from the heart,
// then real-time checks (it goes away by itself, a tap skips it, reduced motion, never over the welcome screen).
// Usage: node tools/test/launch.mjs http://localhost:8000/ test-shots/
import { open, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/';
const problems = [];
const state = (pg, s) => pg.evaluate(s => { localStorage.clear(); localStorage.setItem(window.MEDV_DEMO ? 'medv4-demo' : 'medv4', JSON.stringify(s)); }, s);
const st = pg => pg.evaluate(() => { const el = document.getElementById('launch'); return el ? el.className : 'none'; });

// 1. Frames, with the launch timers held so each frame can be set exactly
for (const [lang, theme] of [['fr', 'light'], ['ar', 'dark']]) {
  const { browser, pg, logs } = await open({ width: 390, height: 844, scale: 1 });
  await pg.evaluateOnNewDocument(() => {
    const st = window.setTimeout; window.__held = [];
    window.setTimeout = (f, ms, ...a) => (ms === 1700 || ms === 680) ? (window.__held.push(f), 0) : st(f, ms, ...a);
  });
  await pg.goto(BASE, { waitUntil: 'load' });
  await state(pg, { lang, theme, onb: true });
  await pg.goto(BASE + '?launch=1', { waitUntil: 'load' });
  await pg.waitForSelector('#launch.play', { timeout: 5000 });
  await pg.evaluate(() => { window.__an = document.getElementById('launch').getAnimations({ subtree: true }); window.__an.forEach(a => a.pause()); });
  const at = ms => pg.evaluate(ms => window.__an.forEach(a => { a.currentTime = ms; }), ms);
  for (const ms of [120, 380, 620, 740, 1000, 1150, 1300, 1600]) { await at(ms); await sleep(60); await pg.screenshot({ path: `${OUT}l-${lang}-${theme}-${String(ms).padStart(4, '0')}.png` }); }
  // The opening: a tap starts it; hold its transitions too
  await pg.click('#launch');
  await pg.evaluate(() => { window.__tr = document.getElementById('launch').getAnimations({ subtree: true }).filter(a => a.constructor.name === 'CSSTransition'); window.__tr.forEach(a => a.pause()); });
  const n = await pg.evaluate(() => window.__tr.length);
  if (!n) problems.push(`${lang} ${theme}: no opening transition`);
  for (const ms of [100, 220, 340, 460]) { await pg.evaluate(ms => window.__tr.forEach(a => { a.currentTime = ms; }), ms); await sleep(60); await pg.screenshot({ path: `${OUT}l-${lang}-${theme}-out-${ms}.png` }); }
  const c = await pg.evaluate(() => getComputedStyle(document.getElementById('launch')).getPropertyValue('--ix') + ' ' + getComputedStyle(document.getElementById('launch')).getPropertyValue('--iy'));
  console.log(lang, theme, 'opens from', c);
  await pg.evaluate(() => { window.__tr.forEach(a => a.finish()); window.__held.forEach(f => f()); });
  await sleep(100);
  if (!/gone/.test(await st(pg))) problems.push(`${lang} ${theme}: launch not removed after the opening`);
  problems.push(...logs.map(l => `${lang} ${theme}: ${l}`));
  await browser.close();
}

// 2. Real time
{
  const { browser, pg, logs } = await open({ width: 390, height: 844, scale: 1 });
  await pg.goto(BASE, { waitUntil: 'load' });
  await state(pg, { lang: 'fr', theme: 'light', onb: true });
  await pg.goto(BASE + '?launch=1', { waitUntil: 'load' });
  if (!/play/.test(await st(pg))) problems.push('launch does not play with ?launch=1');
  await sleep(3000);
  if (!/gone/.test(await st(pg))) problems.push('launch still there after 3 s: ' + await st(pg));
  console.log('real time: gone after 3 s', /gone/.test(await st(pg)));
  // A tap skips it
  await pg.goto(BASE + '?launch=1', { waitUntil: 'load' }); await sleep(300);
  const hit = await pg.evaluate(() => { const l = document.getElementById('launch'), r = l.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return l.contains(e) ? 'ok' : (l.className + ' ' + (e?.outerHTML || '').slice(0, 120)); });
  if (hit !== 'ok') problems.push('tap does not reach the launch: ' + hit);
  await pg.evaluate(() => document.getElementById('launch').click()); await sleep(900);
  if (!/gone/.test(await st(pg))) problems.push('a tap does not skip the launch');
  // Not in automated tests without ?launch=1, and never over the welcome screen
  await pg.goto(BASE, { waitUntil: 'load' });
  if (!/gone/.test(await st(pg))) problems.push('launch plays in automated tests without ?launch=1');
  await state(pg, { lang: 'fr', theme: 'light', onb: false });
  await pg.goto(BASE + '?launch=1', { waitUntil: 'load' });
  if (!/gone/.test(await st(pg))) problems.push('launch plays over the welcome screen');
  // Reduced motion: the logo shows still, then the app
  await pg.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await state(pg, { lang: 'fr', theme: 'light', onb: true });
  await pg.goto(BASE + '?launch=1', { waitUntil: 'load' });
  if (!/still/.test(await st(pg))) problems.push('reduced motion: no still launch');
  await pg.screenshot({ path: `${OUT}l-reduced.png` });
  await sleep(1400);
  if (!/gone/.test(await st(pg))) problems.push('reduced motion: launch still there after 1.4 s');
  problems.push(...logs);
  await browser.close();
}

// 3. Desktop panel: the journey replays it
{
  const { browser, pg, logs, click } = await open({ width: 1440, height: 900, scale: 1 });
  await pg.goto(BASE, { waitUntil: 'load' });
  await state(pg, { lang: 'en', theme: 'light', onb: true });
  await pg.reload({ waitUntil: 'load' }); await sleep(800);
  await click('#intro [data-a=journey][data-v=launch]', 450);
  await pg.screenshot({ path: `${OUT}l-desktop.png` });
  if (!/play/.test(await st(pg))) problems.push('desktop journey does not replay the launch');
  await sleep(2600);
  if (!/gone/.test(await st(pg))) problems.push('desktop: launch still there after the journey');
  problems.push(...logs);
  await browser.close();
}

if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
console.log('OK: launch works');
