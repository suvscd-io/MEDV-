// Draws the Doses shortcut icon (icons/sc-doses.png, 192 x 192) in the style of the other shortcut icons:
// ink circle with a soft red glow, the pill of the Doses tab in pink, its middle line in red.
// Usage: node tools/shortcut_icon.mjs   (needs Google Chrome, like the tests)
import { open } from './test/_browser.mjs';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <defs><radialGradient id="g" cx="50%" cy="58%" r="58%"><stop offset="0" stop-color="#4A2347"/><stop offset=".55" stop-color="#2A1A44"/><stop offset="1" stop-color="#141948"/></radialGradient></defs>
  <circle cx="96" cy="96" r="96" fill="url(#g)"/>
  <g id="ic" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.08">
    <path d="M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7z" stroke="#FFB9BE"/>
    <path d="m7.5 10.5 6 6" stroke="#F05063" stroke-width="1.2"/>
  </g></svg>`;
const { browser, pg } = await open({ width: 192, height: 192, scale: 1, gps: false });
await pg.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
// Centre the pill and give it the size of the drawings in the other shortcut icons (about 94 px across)
await pg.evaluate(() => { const g = document.getElementById('ic'), b = g.getBBox(), k = 94 / Math.max(b.width, b.height);
  g.setAttribute('transform', `translate(${96 - (b.x + b.width / 2) * k} ${96 - (b.y + b.height / 2) * k}) scale(${k})`); });
const el = await pg.$('svg');
await el.screenshot({ path: 'icons/sc-doses.png', omitBackground: true });
await browser.close();
console.log('OK: icons/sc-doses.png');
