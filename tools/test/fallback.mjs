// Fallback map: Chrome with WebGL switched off must show the flat street sketch (not an empty area).
// On a phone the sketch never uses a position (it draws only the example area), even when the phone allowed it:
// Home is Discover, no dot, no distance, the place sheets still open. In the desktop presentation the sketch keeps
// the example point, with the route and the walk. Then dark mode and Arabic.
// Usage: node tools/test/fallback.mjs http://localhost:8000/ test-shots/
import fs from 'fs';
import { open, boot, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/';
fs.mkdirSync(OUT, { recursive: true });
const NOGL = ['--disable-3d-apis', '--disable-webgl'];
const problems = [];
const state = pg => pg.evaluate(async () => {
  const M = await import(new URL('js/map.js', document.baseURI).href);
  return { sketch: !!document.querySelector('#map .sk-svg'), gl: !!document.querySelector('#map canvas'), mk: document.querySelectorAll('#map .sk-mk').length,
    live: M.isLive(), known: M.known(), discover: !!document.querySelector('.scr.dscr') };
});

// 1. A phone that allowed its position before (the fake GPS is granted at the example point)
{
  const { browser, pg, logs, click } = await open({ args: NOGL });
  const shot = async n => { await pg.screenshot({ path: `${OUT}${n}.png` }); console.log('shot', n); };
  await boot(pg, BASE); await sleep(4000);
  const r = await state(pg); console.log('phone home', JSON.stringify(r));
  if (!r.sketch || r.gl) logs.push(`phone: street sketch missing ${JSON.stringify(r)}`);
  if (r.live || r.known) logs.push(`phone: the sketch uses a position ${JSON.stringify(r)}`);
  if (!r.discover) logs.push('phone: Home is not Discover while no position is known');
  await shot('f1-home');
  await click('[data-a=tab][data-v=map]', 2500); await shot('f2-map');
  await click('.msheet .row[data-v=a]', 2000); await shot('f3-place');
  const d = await pg.evaluate(() => document.querySelector('.msheet')?.innerText || '');
  if (/\d+\s*min|\d+\s*m\b/.test(d.replace(/24\s*h|30\s*min/g, ''))) logs.push('phone: the place sheet shows a distance: ' + d.slice(0, 160).replace(/\n/g, ' | '));
  await click('.msheet [data-close]', 1200);
  await click('.chips [data-f=ph]', 1500); await click('.msheet .row[data-ph]', 2000); await shot('f6-pharmacy');
  problems.push(...logs.map(l => 'phone ' + l));
  await browser.close();
}

// 2. The desktop presentation: the example point, the route and the walk on the sketch
{
  const { browser, pg, logs, click } = await open({ width: 1280, height: 800, scale: 1, args: NOGL });
  const shot = async n => { await pg.screenshot({ path: `${OUT}${n}.png` }); console.log('shot', n); };
  await boot(pg, BASE); await sleep(4000);
  const r = await state(pg); console.log('desktop home', JSON.stringify(r));
  if (!r.sketch || r.gl || !r.known || r.live) logs.push(`desktop: sketch or example point missing ${JSON.stringify(r)}`);
  await click('[data-a=tab][data-v=map]', 2500);
  await click('.msheet .row[data-v=a]', 2000);
  await click('[data-route=a]', 2400); await shot('f4-route');
  await click('[data-nav=a]', 6000); await shot('f5-walk');
  await click('.msheet [data-endnav]', 1500);
  await boot(pg, BASE, { lang: 'ar', theme: 'dark' }); await sleep(4000);
  const a = await state(pg); console.log('desktop home ar dark', JSON.stringify(a));
  if (!a.sketch || a.gl) logs.push(`desktop ar dark: street sketch missing ${JSON.stringify(a)}`);
  await shot('f7-home-ar-dark');
  await click('[data-a=tab][data-v=map]', 2500); await click('.chips [data-f=mach]', 1500); await click('.msheet .row[data-v=b]', 2000); await click('[data-route=b]', 2400); await shot('f8-route-ar-dark');
  problems.push(...logs.map(l => 'desktop ' + l));
  await browser.close();
}

console.log(problems.length ? 'PROBLEMS\n' + problems.join('\n') : 'OK: no errors');
process.exit(problems.length ? 1 : 0);
