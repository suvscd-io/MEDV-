// Shared helpers for the MEDV app tests (headless Chrome through puppeteer-core).
// Install once: npm i --no-save puppeteer-core   Chrome path: CHROME env, or the usual place for your system.
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const GUESS = { linux: '/usr/bin/google-chrome', darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const YOU = [-7.635047, 33.584135]; // the example point (Maârif), MAPD.you
const ORIGIN = process.env.ORIGIN || 'http://localhost:8000'; // the address the fake GPS is allowed for
/** Fake GPS: allow the position for the test server and put the phone at ll ([lon, lat]) with this accuracy in metres */
export async function gps(pg, ll = YOU, acc = 12) {
  await pg.browser().defaultBrowserContext().overridePermissions(ORIGIN, ['geolocation']);
  await pg.setGeolocation({ longitude: ll[0], latitude: ll[1], accuracy: acc });
}
/** Walk the fake GPS along a list of [lon, lat] points, one fix every stepMs, about every 12 m */
export async function walkGps(pg, coords, stepMs = 400) {
  const R = 6371008.8, rad = d => d * Math.PI / 180;
  const m = (a, b) => { const x = rad(b[0] - a[0]) * Math.cos(rad((a[1] + b[1]) / 2)), y = rad(b[1] - a[1]); return Math.hypot(x, y) * R; };
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1], b = coords[i], n = Math.max(1, Math.round(m(a, b) / 12));
    for (let k = 1; k <= n; k++) {
      await pg.setGeolocation({ longitude: a[0] + (b[0] - a[0]) * k / n, latitude: a[1] + (b[1] - a[1]) * k / n, accuracy: 8 });
      await sleep(stepMs);
    }
  }
}
// gps: the position allowed from the start, [lon, lat] (default: the example point, so Home opens on the map as on a phone
// that allowed it before), or false to leave the permission unset (Home then shows Discover)
export async function open({ width = 390, height = 844, scale = 2, args = [], gps: at = YOU } = {}) {
  const exe = process.env.CHROME || GUESS[process.platform];
  if (!exe || !fs.existsSync(exe)) throw new Error('Chrome not found: set CHROME=/path/to/chrome');
  // swiftshader flags give WebGL (the 3D map) in headless Chrome on machines without a GPU
  const browser = await puppeteer.launch({ executablePath: exe, headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...args] });
  const pg = await browser.newPage();
  if (at) await gps(pg, at);
  await pg.setViewport({ width, height, deviceScaleFactor: scale, isMobile: width < 900, hasTouch: width < 900 });
  const logs = [];
  pg.on('console', m => { const t = m.text(); if (['error', 'warn', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|ReadPixels|sw\.js/.test(t)) logs.push(m.type() + ': ' + t.slice(0, 300)); });
  pg.on('pageerror', e => logs.push('pageerror: ' + e.message));
  const click = async (sel, wait = 700) => { try { await pg.waitForSelector(sel, { timeout: 5000, visible: true }); await pg.click(sel); } catch (e) { logs.push('CLICK FAIL ' + sel + ' ' + e.message.slice(0, 80)); } await sleep(wait); };
  return { browser, pg, logs, click };
}
// Start the app with a saved state (language, theme, boxes) and skip the welcome slides
export async function boot(pg, base, state = {}) {
  await pg.goto(base, { waitUntil: 'load' });
  // The demo (/demo/) keeps its data under its own key
  const key = new URL(base).pathname.includes('/demo/') ? 'medv4-demo' : 'medv4';
  await pg.evaluate((s, k) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(Object.assign({ lang: 'fr', theme: 'light', onb: true }, s))); }, state, key);
  await pg.reload({ waitUntil: 'load' });
}
