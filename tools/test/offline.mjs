// Offline check: waits for the service worker to save the app, cuts the network, reloads.
// Needs http://localhost (service workers need https or localhost). Run tools/build_sw.py first.
// Usage: node tools/test/offline.mjs http://localhost:8000/ test-shots/
import fs from 'fs';
import { open, boot, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/', OUT = process.argv[3] || 'test-shots/';
fs.mkdirSync(OUT, { recursive: true });
const { browser, pg, logs } = await open({ scale: 1 });
await boot(pg, BASE);
let saved = 0;
for (let i = 0; i < 60 && saved < 100; i++) { saved = await pg.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; }); await sleep(1000); }
console.log('files saved for offline use:', saved);
await pg.setOfflineMode(true); await pg.reload({ waitUntil: 'load' }); await sleep(6000);
await pg.screenshot({ path: `${OUT}o1-offline-home.png` });
await pg.evaluate(() => document.querySelector('[data-a=tab][data-v=map]').click()); await sleep(4000);
await pg.screenshot({ path: `${OUT}o2-offline-map.png` });
console.log(logs.length ? 'PROBLEMS\n' + logs.join('\n') : 'OK: no errors');
await browser.close();
