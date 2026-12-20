// Desktop presentation (phone frame and journey panel) in English, then dark.
// Usage: node tools/test/desktop.mjs http://localhost:8000/ test-shots/
import fs from 'fs';
import { open, boot, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/';
fs.mkdirSync(OUT, { recursive: true });
const { browser, pg, logs, click } = await open({ width: 1440, height: 900, scale: 1 });
const shot = async n => { await pg.screenshot({ path: `${OUT}${n}.png` }); console.log('shot', n); };
await boot(pg, BASE, { lang: 'en' }); await sleep(4500); await shot('d1-desktop-en');
await click('#intro [data-a=journey][data-v=map]', 4000); await shot('d2-map-journey');
await click('#intro [data-a=journey][data-v=danger]', 2500); await shot('d3-danger-journey');
await click('#intro [data-a=dk]', 3500); await shot('d4-dark');
console.log(logs.length ? 'PROBLEMS\n' + logs.join('\n') : 'OK: no errors');
await browser.close();
process.exit(logs.length ? 1 : 0);
