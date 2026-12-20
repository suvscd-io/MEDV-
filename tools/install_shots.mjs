// Makes the 4 install screenshots of the app (screens/*.webp, 1080 x 2340, shown by Android before installing).
// Usage: python3 -m http.server 8000 (from the repository root), then: node tools/install_shots.mjs http://localhost:8000/
// Then run python3 tools/build_sw.py. Labels are in manifest.webmanifest.
import { open, boot, sleep } from './test/_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/';
const { browser, pg, logs, click } = await open({ width: 360, height: 780, scale: 3 });
const shot = n => pg.screenshot({ path: `screens/${n}.webp`, type: 'webp', quality: 88 });
const go = (f, ms) => pg.evaluate(f).then(() => sleep(ms));
// A box paid in the app, ready at machine a, so the machine screen can show the lift
const order = { k: 'para', mach: 'a', lane: 'A1', code: 'K7F29Q', pin: '482913', pay: 'app', paid: true, email: '', paper: true, status: 'ready' };
await boot(pg, BASE, { lang: 'fr', theme: 'light', onb: true, scen: 'night' });
await sleep(5000); await shot('1-home');
await go(async () => { const { API } = await import('/js/state.js'); API.tab('map', { route: 'a' }); }, 4500); await shot('2-map');
await go(async () => { const { API } = await import('/js/state.js'); API.tab('home'); API.go('product', { k: 'para' }); }, 1800); await shot('3-product');
await pg.evaluate(o => { const s = JSON.parse(localStorage.getItem('medv4')); s.orders = [Object.assign(o, { at: Date.now(), until: Date.now() + 30 * 60000 })]; localStorage.setItem('medv4', JSON.stringify(s)); }, order);
await pg.reload({ waitUntil: 'load' }); await sleep(1500);
await go(async () => { const { API } = await import('/js/state.js'); API.go('machine'); }, 1500);
await click('[data-scan]', 4200); await shot('4-machine');
await browser.close();
if (logs.length) { console.log(logs.join('\n')); process.exit(1); }
console.log('OK: screens/1-home.webp to 4-machine.webp');
