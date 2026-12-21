// MEDV app v5: shell, navigation, transitions, launch, map modes, settings, desktop presentation.
import { S, save, resetState, night, activeOrder, API } from './state.js';
import { setLang, t, isRTL, dist } from './i18n.js';
import * as M from './map.js';
import { SCR, checkout, qrSvg, langSeg, doseOf } from './screens.js';
import { discover, askPosition } from './discover.js';
import { homeReal } from './homereal.js';
import { DEMO } from './mode.js';
import { machPage } from './machpage.js';
import { codeView } from './codeview.js';
import { meScreen, signinScreen, healthScreen } from './profile.js';
import { P, logo, pname, icon } from './kit.js';
import { flowQs } from './health.js';

const $ = (s, r = document) => r.querySelector(s);
const html = document.documentElement, app = $('#app'), stackEl = $('#stack'), tabsEl = $('#tabs'), mapEl = $('#map'), modalEl = $('#modal'), toastEl = $('#toast');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const INSTALL_URL = 'https://suvscd-io.github.io/MEDV-/';
const topWin = (() => { try { return window.top === window; } catch (e) { return false; } })();
let stack = [], curDef = null, curEl = null, mapModeNow = null, deferredInstall = null;

/* ---------- Feedback ---------- */
let toastT = 0;
API.toast = msg => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); };
API.haptic = p => { if (S.haptic && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
let ac = null;
API.sound = kind => {
  if (!S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const now = ac.currentTime + 0.01, notes = { door: [[523.25, 0], [783.99, 0.1], [1046.5, 0.2]], pay: [[659.25, 0], [987.77, 0.11]], ready: [[880, 0], [1318.5, 0.09]] }[kind] || [];
    for (const [f, d] of notes) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + d); g.gain.exponentialRampToValueAtTime(0.11, now + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.6);
      o.connect(g).connect(ac.destination); o.start(now + d); o.stop(now + d + 0.65);
    }
  } catch (e) { /* no audio */ }
};
API.canInstall = () => !!deferredInstall;

/* ---------- Version 6 screens ---------- */
// On a phone, Home is Discover until the real position is known (the desktop presentation always has its example position)
const home0 = SCR.home;
// Home: the demo shows the map once the position is known, Discover before; the real app has one Home without the map (js/homereal.js)
SCR.home = p => DEMO ? (M.known() ? home0(p) : discover(p)) : homeReal(p);
SCR.discover = discover;
SCR.mach = machPage;
SCR.code = codeView;
SCR.me = meScreen; SCR.signin = signinScreen; SCR.health = healthScreen;
// The real app sells nothing in the app and has no account: the buying demo's screens lead Home there
if (!DEMO) for (const id of ['pass', 'code', 'orders', 'signin', 'discover', 'call', 'machine', 'door', 'done']) SCR[id] = () => { stack[stack.length - 1] = { id: 'home' }; return SCR.home({}); };
API.askPosition = askPosition;

/* ---------- Modal sheet ---------- */
API.modal = (inner, mount) => {
  modalEl.innerHTML = `<div class="scrim"></div><div class="card" role="dialog" aria-modal="true">${inner}</div>`;
  modalEl.querySelector('.scrim').onclick = () => API.closeModal();
  requestAnimationFrame(() => { modalEl.classList.add('on'); syncBack(); });
  mount?.(modalEl.querySelector('.card'));
};
API.closeModal = instant => {
  const c = modalEl.querySelector('.card'); if (!c) return;
  if (instant) { modalEl.classList.remove('on'); modalEl.innerHTML = ''; syncBack(); return; }
  c.classList.add('out'); modalEl.classList.remove('on'); syncBack(); setTimeout(() => { modalEl.innerHTML = ''; }, 380);
};

/* ---------- Theme, language, clock ---------- */
function applyTheme() {
  const dark = S.theme === 'dark' || (S.theme === 'auto' && night());
  app.dataset.theme = dark ? 'dark' : 'light'; html.classList.toggle('dk', dark);
  syncBar(); M.setTheme(dark ? 'dark' : 'light');
}
// The phone's own status bar takes the colour of the top of the screen (dark screens stay dark in the light theme)
function syncBar() {
  const def = curDef || {}, dark = app.dataset.theme === 'dark';
  const c = def.dark ? (def.bar || (/\bink\b/.test(def.cls || '') ? '#0B0D24' : '#07081A')) : dark ? '#07081A' : '#FFFFFF';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', c);
}
function applyLang() {
  setLang(S.lang); html.lang = S.lang; html.dir = isRTL() ? 'rtl' : 'ltr';
  M.setLang(S.lang); M.relabel(); renderTabs(); renderIntro();
}
const clock = () => { const d = new Date(), c = $('#clock'); if (c) c.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

/* ---------- Tab bar ---------- */
const TABS = [['home', 'tabHome', '<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>'], ['map', 'tabMap', '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>'],
  DEMO ? ['orders', 'tabBoxes', '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M10 6v2.5M10 11v2M10 15.5V18"/>']
    : ['doses', 'tabDoses', '<path d="M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7z"/><path d="m7.5 10.5 6 6"/>'], ['me', 'tabMe', '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>']];
function renderTabs() {
  tabsEl.innerHTML = `<span class="lit"></span>` + TABS.map(([id, k, d]) => `<button data-a="tab" data-v="${id}" aria-label="${t(k)}"><svg class="ic" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg><span>${t(k)}</span>${id === 'orders' && activeOrder() ? '<i class="badge"></i>' : ''}</button>`).join('');
  setTab(curDef?.tab);
}
function setTab(id) {
  const i = TABS.findIndex(x => x[0] === id);
  tabsEl.querySelectorAll('button').forEach((b, n) => { b.classList.toggle('on', n === i); b.toggleAttribute('aria-current', n === i); });
  // One tab is the highlight's width plus its two 4 px margins: move by that, not by the highlight's own width
  const lit = tabsEl.querySelector('.lit'); if (!lit) return;
  lit.style.transform = `translateX(calc(${(isRTL() ? -1 : 1) * Math.max(0, i)} * (100% + 8px)))`;
  lit.style.left = isRTL() ? 'auto' : '0'; lit.style.right = isRTL() ? '0' : 'auto';
}

/* ---------- Map modes ---------- */
function heroCam(first) {
  const H = app.clientHeight, sp = curEl?.querySelector('.hero-sp'), ht = curEl?.querySelector('.hero-t');
  const top0 = app.getBoundingClientRect().top, heroB = sp ? sp.getBoundingClientRect().bottom - top0 : Math.max(330, H * 0.47);
  // the route sits between the bottom of the title and the top of the sheet; the machine pin stands about 56 px above its point
  const top = ht ? Math.round(ht.getBoundingClientRect().bottom - top0 + 56) : 190;
  M.camera(M.CAM.hero(), { padding: { top: Math.min(top, heroB - 120), bottom: Math.max(0, Math.round(H - heroB + 22)), left: 0, right: 0 }, duration: first ? 0 : 1500, breathe: true });
}
function mapMode(mode, first) {
  mapEl.classList.toggle('dim', !mode);
  mapEl.style.pointerEvents = mode === 'explore' ? 'auto' : 'none';
  const changed = mode !== mapModeNow; mapModeNow = mode;
  if (!M.ready()) return;
  if (mode === 'hero') {
    M.markersShown(true);
    if (changed || first) {
      const hid = M.heroId(); M.clearRoute(); heroCam(first); M.select(hid);
      M.waitGood().then(() => M.ensureRoute(hid)).then(p => { if (p && mapModeNow === 'hero' && M.heroId() === hid) M.showRoute(hid, { delay: first ? 900 : 500 }); });
    }
  }
  else if (mode === 'explore') { M.markersShown(true); if (changed) { M.stopOrbit(); M.clearRoute(); M.select(null); M.camera(M.CAM.explore(), { duration: 1300, padding: { top: 120, bottom: 180, left: 0, right: 0 } }); } }
  else M.stopOrbit();
}

/* ---------- Navigation ---------- */
function build() {
  const top = stack[stack.length - 1];
  try { return SCR[top.id](top.p || {}); } catch (e) { console.error(e); stack = [{ id: 'home' }]; return SCR.home(); }
}
function swap(def, keepScroll) {
  const y = keepScroll ? curEl?.scrollTop : 0;
  try { curDef?.unmount?.(curEl); } catch (e) {}
  const el = document.createElement('div');
  el.className = 'scr' + (def.cls ? ' ' + def.cls : '') + (def.tab ? ' tabbed' : '');
  el.innerHTML = def.html;
  stackEl.replaceChildren(el); curEl = el; curDef = def;
  tabsEl.classList.toggle('hide', !def.tab); setTab(def.tab);
  app.classList.toggle('v-home', def.map === 'hero'); app.classList.toggle('v-map', def.map === 'explore');
  $('.status')?.classList.toggle('on-dark', !!def.dark || app.dataset.theme === 'dark'); syncBar();
  mapMode(def.map);
  try { def.mount?.(el); } catch (e) { console.error(e); }
  if (keepScroll && y) el.scrollTop = y;
  syncBack();
}
// Desktop phone frame: cut the page-change overlay to the phone's rounded screen
function clipVT() {
  if (innerWidth < 900) { html.style.removeProperty('--vtc'); return; }
  const r = app.getBoundingClientRect();
  html.style.setProperty('--vtc', `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${getComputedStyle(app).borderTopLeftRadius})`);
}
function render(dir, keepScroll) {
  const def = build();
  API.closeModal(true);
  if (dir && document.startViewTransition && !reduced()) {
    clipVT(); html.classList.add('vt-' + dir);
    try {
      const tr = document.startViewTransition(() => swap(def));
      tr.ready.catch(() => {}); // a second tap can skip the first transition: that is fine
      tr.finished.finally(() => { html.classList.remove('vt-' + dir); document.querySelectorAll('[style*="view-transition-name"]').forEach(e => { if (!e.closest('.phero')) e.style.viewTransitionName = ''; }); });
    } catch (e) { html.classList.remove('vt-' + dir); swap(def); }
  } else { swap(def, keepScroll); if (dir) curEl.classList.add('enter'); }
}
API.go = (id, p = {}, dir = 'push') => { stack.push({ id, p }); render(dir); };
API.replace = (id, p = {}, dir = 'push') => { stack[stack.length - 1] = { id, p }; render(dir); };
const popPage = () => { const leaving = stack.pop(); render(['pass', 'code', 'machine', 'door'].includes(leaving.id) ? 'down' : 'pop'); };
API.back = () => { if (stack.length > 1) popPage(); else API.tab('home'); };
API.tab = (id, p = {}) => { stack = [{ id, p }]; render('tab'); };
API.rerender = () => render(null, true);
// Discover becomes the map: with a page transition, or silently behind the launch animation while it plays
API.toHome = () => { const l = $('#launch'); stack = [{ id: 'home' }]; render(l && !l.classList.contains('gone') ? null : 'tab'); };
API.where = () => stack.map(s => s.id).join('>');
// Delete everything kept on this phone (the language stays), then open a screen
API.resetAll = (msg, to = 'home') => { resetState(); applyLang(); applyTheme(); renderTabs(); API.toast(msg); API.tab(to); };

/* ---------- Android back button (and browser back) ----------
   While there is something to close inside the app (a sheet, a page, a map card, another tab), one extra history
   entry is kept. Back then closes that one thing instead of leaving the app. On the home page with nothing open,
   back leaves the app as Android users expect. */
let trapped = topWin && history.state?.medv === 1, skipPop = false, syncT = 0;
const modalOn = () => modalEl.classList.contains('on');
const welcomeStep = () => stack.length === 1 && stack[0].id === 'welcome' ? stack[0].p?.i || 0 : 0;
const canGoBack = () => modalOn() || stack.length > 1 || !!API.screenBack?.can() || welcomeStep() > 0 || (!!curDef?.tab && curDef.tab !== 'home');
function syncBack() {
  if (!topWin || syncT) return;
  syncT = setTimeout(() => {
    syncT = 0;
    const need = canGoBack();
    if (need && !trapped) { history.pushState({ medv: 1 }, ''); trapped = true; }
    else if (!need && trapped) { trapped = false; skipPop = true; history.back(); }
  }, 0);
}
API.syncBack = syncBack;
function backStep() {
  if (modalOn()) return API.closeModal();
  if (API.screenBack?.can()) return API.screenBack.go();
  if (stack.length > 1) return popPage();
  if (welcomeStep() > 0) return API.replace('welcome', { i: welcomeStep() - 1 }, 'pop');
  if (curDef?.tab && curDef.tab !== 'home') return API.tab('home');
}
addEventListener('popstate', () => {
  if (skipPop) { skipPop = false; return; }
  trapped = false; API.haptic(6); backStep(); syncBack();
});

function openProduct(k, from) {
  if (!P[k]) return;
  if (P[k].lv === 'no') return API.go('res', { kind: 'no', k });
  const v = from?.querySelector('img, svg.box');
  if (v && document.startViewTransition && !reduced()) v.style.viewTransitionName = 'hero';
  API.go('product', { k });
}
function choose(k, mach) {
  if (P[k].lv === 'no') return API.go('res', { kind: 'no', k });
  if (flowQs(k, S.health).length) return API.go('q', { k, i: 0, ans: [] });
  if (!DEMO) return API.go('res', { kind: 'ok', k }); // the real app sells nothing: it says where to find it
  checkout(k, mach);
}
function setSetting(k, v, btn) {
  const seg = btn?.closest('.seg');
  if (seg) {
    const bs = [...seg.querySelectorAll('button')], i = bs.indexOf(btn), n = bs.length;
    bs.forEach(b => b.classList.toggle('on', b === btn));
    seg.querySelector('i').style.insetInlineStart = `calc(3px + (100% - 6px) / ${n} * ${i})`;
  }
  API.haptic(8);
  setTimeout(() => {
    S[k] = v; save();
    if (k === 'lang') applyLang();
    if (k === 'theme' || k === 'scen') applyTheme();
    if (k === 'scen') clock();
    API.rerender();
  }, 240);
}

/* ---------- Clicks ---------- */
const parseX = x => { if (x == null) return {}; if (x[0] === '{') { try { return JSON.parse(x); } catch (e) { return {}; } } return { x }; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, v = b.dataset.v, x = b.dataset.x;
  switch (a) {
    case 'tab': API.haptic(6); if (curDef?.tab === v && stack.length === 1) { curEl?.scrollTo({ top: 0, behavior: 'smooth' }); return; } API.tab(v); break;
    case 'push': API.go(v, parseX(x), ['pass', 'code', 'machine', 'door'].includes(v) ? 'up' : 'push'); break;
    case 'replace': API.replace(v, parseX(x)); break;
    case 'back': API.back(); break;
    case 'product': openProduct(v, b); break;
    case 'place': API.tab('map', { place: v }); break;
    case 'ph': API.tab('map', { ph: v }); break;
    case 'phs': API.tab('map', { f: 'ph' }); break;
    case 'askpos': askPosition(); break;
    case 'route': API.tab('map', { route: v }); break;
    case 'choose': choose(v, b.dataset.m); break;
    case 'checkout': if (DEMO) checkout(v); break;
    case 'set': setSetting(b.dataset.k, v, b); break;
    case 'replay': S.onb = false; save(); stack = [{ id: 'welcome', p: {} }]; render('up'); break;
    case 'reset': API.resetAll(t('resetDone')); break;
    case 'install': deferredInstall?.prompt(); deferredInstall = null; break;
    case 'journey': journey(v); break;
    case 'video': html.classList.toggle('video'); setTimeout(M.resize, 50); break;
    case 'dk': S.theme = app.dataset.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); API.rerender(); renderIntro(); break;
  }
});

/* ---------- Desktop presentation ---------- */
function journey(j) {
  // A box for the filmed journeys: paid in the app, or reserved to pay cash at the machine
  const order = (paid) => {
    S.orders = S.orders.filter(o => o.status === 'done' || o.until <= Date.now());
    S.orders.unshift({ k: 'para', mach: 'a', lane: 'A1', code: 'K7F29Q', pin: '482913', pay: paid ? 'app' : 'cash', paid, email: '', paper: true, at: Date.now(), until: Date.now() + 30 * 60000, status: 'ready' }); save();
  };
  const J = {
    launch: () => [{ id: 'home' }],
    welcome: () => { S.onb = false; return [{ id: 'welcome', p: {} }]; },
    night: () => { S.scen = 'night'; return [{ id: 'home' }, { id: 'product', p: { k: 'para' } }]; },
    day: () => { S.scen = 'day'; return [{ id: 'home' }]; },
    child: () => [{ id: 'home' }, { id: 'q', p: { k: 'para', i: 0, ans: [] } }],
    danger: () => [{ id: 'home' }, { id: 'q', p: { k: 'para', i: 1, ans: ['next'] } }],
    no: () => [{ id: 'home' }, { id: 'res', p: { kind: 'no', k: 'ibu' } }],
    door: () => { order(true); return [{ id: 'home' }, { id: 'pass' }, { id: 'machine' }]; },
    cash: () => { order(false); return [{ id: 'home' }, { id: 'pass' }, { id: 'machine' }]; },
    map: () => [{ id: 'map', p: { route: 'a' } }],
    help: () => [{ id: 'home' }, { id: 'help' }],
    // One tablet taken an hour and a half ago: the next one is possible in two and a half hours (official leaflet)
    dose: () => { S.dose = { para: { who: 'a50', log: [[Date.now() - 5400000, 1]], wait: Date.now() + 9000000 } }; return [{ id: 'home' }, { id: 'dose', p: { k: 'para' } }]; },
    // Version 6: the first opening (Discover, then "allow" takes the example position), a machine, the big code, voice, profile
    first: () => [{ id: 'discover' }],
    machpage: () => [{ id: 'home' }, { id: 'mach', p: { x: 'a' } }],
    code: () => { order(true); return [{ id: 'home' }, { id: 'pass' }, { id: 'code' }]; },
    // The text a voice search writes, shown as an example: no voice is recorded or played
    voice: () => [{ id: 'home' }, { id: 'search', p: { q: t('voiceDemoQ'), demo: true } }],
    profile: () => [{ id: 'me' }],
    // An allergy to paracetamol noted in the profile: the paracetamol page says the pharmacist comes first
    health: () => { S.health.allergies = [...new Set([...(S.health.allergies || []), 'paracetamol'])]; return [{ id: 'home' }, { id: 'product', p: { k: 'para' } }]; }
  };
  if (!J[j]) return;
  S.onb = true; stack = J[j](); save(); applyTheme(); clock(); renderTabs();
  render('tab');
  if (j === 'launch') launch(true);
}
function renderIntro() {
  const el = $('#intro'); if (!el) return;
  const dark = app.dataset.theme === 'dark';
  const langs = `<div class="lsw" role="group" aria-label="Language">${[['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']].map(([v, l]) => `<button data-a="set" data-k="lang" data-v="${v}" class="${S.lang === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const qr = INSTALL_URL ? `<div class="qrbox">${qrSvg(INSTALL_URL, 'M')}</div>` : '', qrText = INSTALL_URL ? `<p>${t('scanInstall')} <br><span style="opacity:.6;direction:ltr;unicode-bidi:isolate;white-space:nowrap">${INSTALL_URL.replace(/^https:\/\/|\/$/g, '')}</span></p>` : '';
  // The real app on a computer: what it does, the install code and the guided buying tour (the journeys belong to the demo)
  if (!DEMO) {
    el.innerHTML = `${logo(124)}<h1>${t('ob1T')}</h1><p>${t('rIntroP')}</p>
      <div class="irow">${langs}<div class="ctr"><button data-a="dk">${t(dark ? 'lightBtn' : 'darkBtn')}</button></div></div>
      <a class="itour" href="demo/" target="_blank" rel="noopener"><span><b>${t('rTourT')}</b><small>${t('rTourL')}</small></span>${icon('ext', 20)}</a>
      <div class="iqr">${qr}<div>${qrText}<p class="wnote">${t('rAboutNote')}</p></div></div>`;
    return;
  }
  el.innerHTML = `${logo(124)}<h1>${t('ob1T')}</h1><p>${t('introP')}</p>
    <div class="irow">${langs}
    <div class="ctr"><button data-a="video">${t('videoMode')}</button><button data-a="dk">${t(dark ? 'lightBtn' : 'darkBtn')}</button></div></div>
    <div class="jl">${[['launch', 'j0'], ['welcome', 'j1'], ['first', 'j12'], ['night', 'j2'], ['day', 'j3'], ['map', 'j8'], ['machpage', 'j13'], ['voice', 'j15'], ['child', 'j4'], ['danger', 'j5'], ['no', 'j6'], ['health', 'j17'], ['door', 'j7'], ['code', 'j14'], ['cash', 'j9'], ['dose', 'j11'], ['help', 'j10'], ['profile', 'j16']].map(([v, k]) => `<button data-a="journey" data-v="${v}"><span>${t(k)}</span><i></i></button>`).join('')}</div>
    <div class="iqr">${qr}<div>${qrText}
    <p class="wnote">${t('wnote')}</p></div></div>`;
  $('#vexit').textContent = t('exitVideo');
}

/* ---------- Every second: hold countdowns, hold warnings, dose guard ----------
   Every [data-until] shows the minutes left and a ring. The app warns 5 minutes before a held box goes back into
   the machine, and when it does. When a dose becomes possible again (Dose guard), the app says so if it is open. */
const fmtLeft = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function tick() {
  const now = Date.now();
  if (S.theme === 'auto' && (app.dataset.theme === 'dark') !== night()) applyTheme(); // the night theme starts and ends with the clock
  document.querySelectorAll('[data-until]').forEach(h => {
    const left = Math.max(0, +h.dataset.until - now), b = h.querySelector('[data-left]');
    if (b) b.textContent = fmtLeft(left);
    h.style.setProperty('--p', Math.min(1, left / 1800000).toFixed(3));
  });
  for (const o of S.orders) {
    if (o.status === 'done' || o.wend) continue;
    const left = o.until - now;
    if (left <= 0) { o.wend = 1; save(); if (left > -60000) { API.toast(t('holdEnd')); API.haptic([20, 80, 20]); if (['home', 'orders', 'pass'].includes(stack.at(-1)?.id)) API.rerender(); } }
    else if (left <= 300000 && !o.w5) { o.w5 = 1; save(); API.toast(t('hold5')); API.haptic([12, 60, 12]); }
  }
  for (const k of Object.keys(S.dose || {})) {
    const g = S.dose[k];
    if (g.wait && now >= g.wait) { g.wait = 0; save(); API.toast(t('dgReady', { n: pname(k) })); API.haptic([12, 60, 12]); API.sound('ready'); if (['dose', 'home', 'orders'].includes(stack.at(-1)?.id)) API.rerender(); }
  }
}

/* ---------- Launch ----------
   The two halves of the MEDV heart come together and beat once, the letters come out from behind it,
   then the app opens in a circle from the heart. About 2 seconds, a tap skips it.
   Not on the very first start (the welcome screen has its own logo animation), not in automated tests
   (?launch=1 forces it, ?launch=0 turns it off). Reduced motion: the logo shows still, then the app. */
function launch(force) {
  const el = $('#launch'); if (!el) return;
  const q = new URLSearchParams(location.search).get('launch');
  if (!force && (q === '0' || (navigator.webdriver && q !== '1') || stack[0]?.id === 'welcome')) { el.className = 'launch gone'; return; }
  const still = reduced();
  el.className = 'launch'; el.innerHTML = logo(176); void el.offsetWidth; el.classList.add(still ? 'still' : 'play');
  let done = false;
  const out = () => {
    if (done) return; done = true; clearTimeout(tm);
    const h = el.querySelector('.lg-h')?.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (h && h.width) {
      const x = h.left + h.width / 2 - r.left, y = h.top + h.height / 2 - r.top;
      el.style.setProperty('--ix', `${x}px`); el.style.setProperty('--iy', `${y}px`);
      el.style.setProperty('--iend', `${Math.ceil(Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y))) + 2}px`);
    }
    el.classList.add('out'); if (!still) app.classList.add('opening');
    setTimeout(() => { el.className = 'launch gone'; el.innerHTML = ''; }, still ? 60 : 680);
    setTimeout(() => app.classList.remove('opening'), 900);
  };
  const tm = setTimeout(out, still ? 700 : 1700);
  el.onclick = out;
}

/* ---------- Start ---------- */
function start() {
  setLang(S.lang); html.lang = S.lang; html.dir = isRTL() ? 'rtl' : 'ltr';
  app.classList.toggle('desk', innerWidth >= 900);
  const go = new URLSearchParams(location.search).get('go');
  stack = !S.onb ? [{ id: 'welcome', p: {} }] : go === 'map' ? [{ id: 'map', p: {} }] : go === (DEMO ? 'orders' : 'doses') ? [{ id: go }] : [{ id: 'home' }];
  const dark = S.theme === 'dark' || (S.theme === 'auto' && night());
  const mapOpts = () => ({
    theme: S.theme === 'dark' || (S.theme === 'auto' && night()) ? 'dark' : 'light', lang: S.lang, camera: M.CAM.hero(),
    label: (id, long) => {
      const p = M.PLACES[id], far = p.m == null ? t('example') : p.far ? dist(Math.round(p.line / 100) * 100) : `${p.walk} ${t('min')}`;
      return long ? `${t('machineT')}, ${far}` : far;
    },
    onPick: pk => API.onMapPick?.(pk),
    onRotate: b => API.onRotate?.(b),
    onReady: () => { const m = mapModeNow; mapModeNow = null; mapMode(m, true); }
  });
  const mapNow = () => { if (M.ready()) return; try { M.initMap(mapEl, mapOpts()); } catch (e) { console.warn('map unavailable', e); M.initSketch(mapEl, mapOpts()); } };
  // No map library (file blocked or failed to load): draw the street sketch instead of an empty area
  const sketchNow = () => { if (!M.ready()) M.initSketch(mapEl, mapOpts()); };
  if (window.maplibregl) mapNow();
  else if (window.__mlErr) sketchNow();
  else { window.__mlReady = mapNow; window.__mlFail = sketchNow; setTimeout(() => { if (!window.maplibregl) sketchNow(); }, 15000); }
  applyTheme(); renderTabs(); renderIntro(); clock(); setInterval(clock, 20000); setInterval(tick, 1000);
  render(null); launch();
  M.autoLocate(); // allowed before: follow the position at once, Home turns into the map with the first fix
  addEventListener('resize', () => { app.classList.toggle('desk', innerWidth >= 900); M.resize(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  if ('serviceWorker' in navigator && topWin && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) navigator.serviceWorker.register('sw.js').catch(() => {});
  document.body.classList.add('ready');
}
start();
