// Fallback map: Chrome with WebGL switched off must show the flat street sketch (not an empty area),
// with markers, the route, the walk and the place sheets. Then dark mode and Arabic.
// Usage: node tools/test/fallback.mjs http://localhost:8000/ test-shots/
import fs from 'fs';
import { open, boot, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/';
fs.mkdirSync(OUT, { recursive: true });
const { browser, pg, logs, click } = await open({ args: ['--disable-3d-apis', '--disable-webgl'] });
const shot = async n => { await pg.screenshot({ path: `${OUT}${n}.png` }); console.log('shot', n); };
const check = async what => { const r = await pg.evaluate(() => ({ sketch: !!document.querySelector('#map .sk-svg'), gl: !!document.querySelector('#map canvas'), mk: document.querySelectorAll('#map .sk-mk').length })); console.log(what, JSON.stringify(r)); if (!r.sketch || r.gl) logs.push(`${what}: street sketch missing ${JSON.stringify(r)}`); };
await boot(pg, BASE); await sleep(3000); await check('home'); await shot('f1-home');
await click('[data-a=tab][data-v=map]', 2500); await shot('f2-map');
await click('.msheet .row[data-v=a]', 2000); await shot('f3-place');
await click('[data-route=a]', 2400); await shot('f4-route');
await click('[data-nav=a]', 6000); await shot('f5-walk');
await click('.msheet [data-endnav]', 1500);
await click('.chips [data-f=ph]', 1500); await click('.msheet .row[data-ph]', 2000); await shot('f6-pharmacy');
await click('.msheet [data-close]', 1200);
await boot(pg, BASE, { lang: 'ar', theme: 'dark' }); await sleep(3000); await check('home ar dark'); await shot('f7-home-ar-dark');
await click('[data-a=tab][data-v=map]', 2500); await click('.chips [data-f=mach]', 1500); await click('.msheet .row[data-v=b]', 2000); await click('[data-route=b]', 2400); await shot('f8-route-ar-dark');
console.log(logs.length ? 'PROBLEMS\n' + logs.join('\n') : 'OK: no errors');
await browser.close();
process.exit(logs.length ? 1 : 0);
