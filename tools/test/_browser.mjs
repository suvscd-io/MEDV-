// Shared helpers for the MEDV app tests (headless Chrome through puppeteer-core).
// Install once: npm i --no-save puppeteer-core   Chrome path: CHROME env, or the usual place for your system.
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const GUESS = { linux: '/usr/bin/google-chrome', darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function open({ width = 390, height = 844, scale = 2, args = [] } = {}) {
  const exe = process.env.CHROME || GUESS[process.platform];
  if (!exe || !fs.existsSync(exe)) throw new Error('Chrome not found: set CHROME=/path/to/chrome');
  // swiftshader flags give WebGL (the 3D map) in headless Chrome on machines without a GPU
  const browser = await puppeteer.launch({ executablePath: exe, headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...args] });
  const pg = await browser.newPage();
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
  await pg.evaluate(s => { localStorage.clear(); localStorage.setItem('medv4', JSON.stringify(Object.assign({ lang: 'fr', theme: 'light', onb: true }, s))); }, state);
  await pg.reload({ waitUntil: 'load' });
}
