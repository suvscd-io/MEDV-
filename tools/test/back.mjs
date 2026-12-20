// Android back button (simulated with history.back(), which is what the button does in Chrome and in the installed app):
// it must close the open sheet or page one step at a time, and leave the app only from the home page.
// Usage: node tools/test/back.mjs http://localhost:8000/
import { open, boot, sleep } from './_browser.mjs';
const BASE = process.argv[2] || 'http://localhost:8000/';
const { browser, pg, logs, click } = await open({ width: 412, height: 915, scale: 1 });
const where = () => pg.evaluate(async () => {
  const { API } = await import('/js/state.js');
  const v = document.querySelector('.msheet .pl-h') ? (document.querySelector('[data-nav]') ? '+route' : '+card') : '';
  return API.where() + v + (document.querySelector('.modal.on') ? '+sheet' : '');
});
const back = async (wait = 900) => { await pg.evaluate(() => history.back()); await sleep(wait); };
let fails = 0;
const expect = async (label, want) => { const got = await where(); const ok = got === want; if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', label.padEnd(34), got, ok ? '' : `(expected ${want})`); };

await boot(pg, BASE); await sleep(2500);
await expect('start', 'home');
await click('.sym button[data-x=head]', 900); await click('.row[data-a=product][data-v=para]', 1100); await click('[data-a=choose]', 900);
await expect('home > symptom > product > question', 'home>sym>product>q');
await back(); await expect('back: question closes', 'home>sym>product');
await back(); await expect('back: product closes', 'home>sym');
await back(); await expect('back: symptom closes', 'home');
await click('.sym button[data-x=head]', 900); await click('.row[data-a=product][data-v=para]', 1100);
await pg.evaluate(async () => { const { API } = await import('/js/state.js'); API.go('res', { kind: 'ok', k: 'para' }); }); await sleep(900);
await click('[data-a=checkout]', 1000); await expect('payment sheet open', 'home>sym>product>res+sheet');
await back(); await expect('back: only the sheet closes', 'home>sym>product>res');
await click('.bar [data-a=back]', 900); await expect('app back arrow', 'home>sym>product');
await click('.bar [data-a=back]', 900); await click('.bar [data-a=back]', 1200); await expect('app back arrow twice', 'home');
await click('[data-a=tab][data-v=map]', 3000); await expect('map tab', 'map');
await click('.msheet .row[data-v=a]', 2200); await expect('place card', 'map+card');
await click('[data-route=a]', 2400); await expect('route card', 'map+route');
await back(1800); await expect('back: route > place', 'map+card');
await back(1800); await expect('back: place > list', 'map');
await back(1500); await expect('back: map tab > home', 'home');
await click('[data-a=tab][data-v=me]', 1000); await back(); await expect('back: profile tab > home', 'home');
const before = await pg.evaluate(() => history.length);
const state = await pg.evaluate(() => history.state);
console.log('on home with nothing open, extra history entry:', JSON.stringify(state), '(null means back now leaves the app), history length', before);
if (state) { fails++; console.log('FAIL home should not keep a back entry'); }
console.log(logs.length ? 'PROBLEMS\n' + logs.join('\n') : '');
console.log(fails ? `FAIL: ${fails}` : 'OK: back button works');
await browser.close();
process.exit(fails || logs.length ? 1 : 0);
