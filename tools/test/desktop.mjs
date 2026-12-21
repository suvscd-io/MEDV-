// Desktop presentation (phone frame and journey panel) in English, then dark; the version 6 journeys open what they say.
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
// Version 6 journeys: each one is in the panel and opens what it says
const app = (code, arg) => pg.evaluate(async (c, a) => {
  const [M, { API, S }, I] = await Promise.all([import('/js/map.js'), import('/js/state.js'), import('/js/i18n.js')]);
  const q = s => document.querySelector(s), vis = e => !!e && e.getBoundingClientRect().width > 0 && !e.closest('[hidden]');
  // eslint-disable-next-line no-new-func
  return new Function('M', 'API', 'S', 'I', 'q', 'vis', 'arg', `return (async () => { ${c} })()`)(M, API, S, I, q, vis, a);
}, code, arg);
const fails = [];
const want = {
  first: `const sc = q('.scr.dscr'); return vis(q('.scr.dscr .disc')) && q('.dtop').getBoundingClientRect().top >= sc.getBoundingClientRect().top + 44;`,
  machpage: `return vis(q('.scr .mneeds'));`,
  code: `return vis(q('.scr .cv'));`,
  voice: `const i = q('.scr .sbar input'); return !!i && i.value === I.t('voiceDemoQ') && vis(q('.scr .vdemo')) && q('.scr .vdemo').textContent.includes(I.t('voiceDemoL'));`,
  profile: `return vis(q('.scr.mescr'));`,
  health: `return vis(q('.scr .hflag'));`
};
for (const [j, check] of Object.entries(want)) {
  if (!(await pg.$(`#intro [data-a=journey][data-v=${j}]`))) { fails.push(`journey ${j} is not in the panel`); continue; }
  await click(`#intro [data-a=journey][data-v=${j}]`, 3000); await shot(`d5-${j}`);
  if (!(await app(check))) fails.push(`journey ${j} does not open what it says`);
}
// First time: "allow" in the presentation takes the example position (never the laptop's) and opens the map
if (await pg.$('#intro [data-a=journey][data-v=first]')) {
  await click('#intro [data-a=journey][data-v=first]', 2500);
  await click('.scr [data-a=askpos]', 1200); await click('#modal [data-allow]', 3000); await shot('d6-first-allowed');
  if (!(await app(`return !q('.scr.dscr') && M.known() && !M.isLive() && !!q('.scr .hero-t');`))) fails.push('journey first: "allow" does not open the home map with the example position');
}
// The map list says the position is the presentation example
await app(`API.tab('map');`); await sleep(2500);
if (!(await app(`return [...document.querySelectorAll('.scr .poscard')].some(e => vis(e) && e.textContent.includes(I.t('posDemo')));`))) fails.push('the map list does not say "Position d’exemple (présentation)"');
await click('#intro [data-a=dk]', 3500); await shot('d4-dark');
// The panel fits on common laptop screens, in the three languages: its scroll bar is hidden, so anything below the fold looks cut
for (const lang of ['fr', 'en', 'ar']) {
  await boot(pg, BASE, { lang }); await sleep(1500);
  for (const [w, h] of [[1920, 1080], [1536, 864], [1440, 900], [1366, 768], [1280, 800]]) {
    await pg.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await sleep(500);
    const r = await pg.evaluate(() => { const e = document.querySelector('#intro'); return { sh: e.scrollHeight, ch: e.clientHeight }; });
    if (r.sh > r.ch + 1) fails.push(`panel ${lang} ${w}x${h}: ${r.sh - r.ch} px below the fold`);
  }
  if (lang === 'fr') { await pg.setViewport({ width: 1366, height: 768, deviceScaleFactor: 1 }); await sleep(800); await shot('d7-panel-fr-1366'); }
}
for (const f of fails) console.log('FAIL', f);
console.log(logs.length || fails.length ? 'PROBLEMS\n' + logs.join('\n') : 'OK: no errors');
await browser.close();
process.exit(logs.length || fails.length ? 1 : 0);
