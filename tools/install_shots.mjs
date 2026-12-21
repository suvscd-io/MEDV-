// Makes the 4 install pictures of the real app (screens/*.webp, 1080 x 2340, shown by Android and the Play Store).
// Usage: python3 -m http.server 8000 (from the repository root), then: node tools/install_shots.mjs http://localhost:8000/
// Then run python3 tools/build_sw.py. Labels are in manifest.webmanifest. The phone stands at the test point in Maârif.
import { open, boot, sleep } from './test/_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/';
const { browser, pg, logs } = await open({ width: 360, height: 780, scale: 3 });
const shot = n => pg.screenshot({ path: `screens/${n}.webp`, type: 'webp', quality: 88 });
const run = code => pg.evaluate(async c => {
  const root = new URL('.', document.baseURI).href;
  const [M, { API }] = await Promise.all([import(root + 'js/map.js'), import(root + 'js/state.js')]);
  return new Function('M', 'API', `return (async () => { ${c} })()`)(M, API);
}, code);
await boot(pg, BASE + '?launch=0', { lang: 'fr', theme: 'light', onb: true });
await sleep(2500); await run(`M.locate();`); await sleep(4000);
await shot('1-home');
// What you feel, in your own words
await run(`API.go('search');`); await sleep(900);
await pg.type('.scr:last-child input', 'mal de tête', { delay: 40 }); await sleep(1500);
await pg.evaluate(() => document.activeElement?.blur()); await sleep(500);
await shot('2-search');
await run(`API.tab('home'); API.go('product', { k: 'para' });`); await sleep(2000);
await shot('3-product');
// The walk to the nearest pharmacy, from the real position
await run(`API.tab('map', { route: M.heroId() });`); await sleep(6000);
await shot('4-walk');
await browser.close();
const bad = logs.filter(l => /pageerror|error:/.test(l) && !/redirector|gvt1/.test(l));
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('OK: screens/1-home.webp to 4-walk.webp');
