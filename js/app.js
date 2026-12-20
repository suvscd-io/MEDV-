// MEDV app: state, navigation, actions, motion and sound. Demo only: no real payment, pharmacy or medicine.
import { SCR, SHEETS } from './screens.js';
import { t, L, setLang, isRTL } from './i18n.js';
import { icon, heart, logo, art, P, MACH, DUTY, questions, pname } from './kit.js';

const $ = id => document.getElementById(id);
const app = $('app'), stackEl = $('stack'), frame = $('frame');
const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();

let S = {
  onb: false, lang: 'fr', mode: 'night', theme: 'light', voice: true, sound: true, big: false,
  sel: 'a', pid: 'para', order: null, filter: 'all', z: 1, method: 'card', canInstall: false, scanned: false,
  hist: [
    { pid: 'saline', when: ['Hier, 23:05', 'Yesterday, 23:05', 'أمس، 23:05'] },
    { pid: 'thermo', when: ['12 déc., 21:40', '12 Dec, 21:40', '12 دجنبر، 21:40'] }
  ]
};
let stack = [{ id: 'lang' }];
let timers = [], loops = [];

const X = {
  later: (f, ms) => timers.push(setTimeout(f, ms)),
  every: (f, ms) => loops.push(setInterval(f, ms)),
  go: id => push(id),
  notify, burst, chime,
  scanDone: () => { S.scanned = true; back(); },
  save
};

// ---------- Rendering ----------
const top = () => stack.at(-1);
const curPage = () => [...stackEl.children].filter(c => !c.classList.contains('leaving')).at(-1);
function render(dir = 'none') {
  timers.forEach(clearTimeout); loops.forEach(clearInterval); timers = []; loops = [];
  const tp = top(), r = SCR[tp.id](S, tp.p || {}, X);
  const el = document.createElement('section');
  el.className = 'page' + (r.tab ? ' tabbed' : '') + (r.dark ? ' dk' : '');
  el.innerHTML = r.html;
  el.dataset.say = r.say || '';
  el.tabIndex = -1;
  const old = [...stackEl.children].filter(c => !c.classList.contains('leaving'));
  stackEl.appendChild(el);
  old.forEach(o => {
    if (dir === 'none' || dir === 'fade') return o.remove();
    o.classList.add('leaving', dir === 'push' ? 'out-l' : 'out-r');
    setTimeout(() => o.remove(), 520);
  });
  if (dir === 'push' || dir === 'pop') el.classList.add(dir === 'push' ? 'in-r' : 'in-l');
  if (dir === 'fade') el.classList.add('fadein');
  el.addEventListener('scroll', () => {
    el.classList.toggle('scrolled', el.scrollTop > 6);
    const h = el.querySelector('.phero > .art, .phero .pfig');
    if (h) h.style.translate = `0 ${Math.min(60, el.scrollTop * .35)}px`;
  }, { passive: true });
  app.classList.toggle('darkpage', !!r.dark);
  $('tabbar').classList.toggle('hide', !r.tab);
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.v === r.tab));
  r.mount?.(el, X);
  tick();
  save();
}
function push(id, p) { stack.push({ id, p }); render('push'); }
function back() { if (stack.length > 1) { stack.pop(); render('pop'); } }
function reset(list, dir = 'none') { stack = list; render(dir); }

function applyLang() {
  setLang(S.lang);
  const rtl = isRTL();
  document.documentElement.lang = S.lang;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(e => { e.innerHTML = t(e.dataset.i); });
  document.querySelectorAll('#tabbar [data-v]').forEach(b => { b.querySelector('span').textContent = t({ home: 'tabHome', map: 'tabMap', orders: 'tabBoxes', me: 'tabMe' }[b.dataset.v]); });
  document.querySelectorAll('[data-a="jVideo"]').forEach(b => { if (!b.classList.contains('vexit')) b.textContent = t('videoMode'); });
  $('vexit').textContent = t('exitVideo');
  applyTheme();
}
function applyTheme() {
  const eff = S.theme === 'auto' ? (S.mode === 'night' ? 'dark' : 'light') : S.theme;
  app.dataset.theme = eff;
  app.classList.toggle('big', S.big);
  $('clock').textContent = S.mode === 'night' ? '23:40' : '10:15';
  document.querySelectorAll('[data-a="jTheme"]').forEach(b => { b.textContent = eff === 'dark' ? t('lightBtn') : t('darkBtn'); });
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', eff === 'dark' ? '#07091F' : '#F4F5FA');
}

// ---------- Heads-up notification, Android style ----------
let nt;
function notify(title, sub = '') {
  const el = $('note');
  el.innerHTML = `<span class="nicon">${heart(22)}</span><span class="ntx"><small>MEDV</small><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(nt); nt = setTimeout(() => el.classList.remove('on'), sub ? 4200 : 2600);
}
$('note').addEventListener('click', () => $('note').classList.remove('on'));

// ---------- Emotion: capsules that burst out of a moment ----------
function burst(target, n = 16) {
  if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = app.getBoundingClientRect(), b = target.getBoundingClientRect(), z = parseFloat(getComputedStyle(frame).zoom) || 1;
  const cx = (b.left + b.width / 2 - a.left) / z, cy = (b.top + b.height / 2 - a.top) / z;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const ang = (i / n) * Math.PI * 2 + Math.random() * .5, d = 70 + Math.random() * 90;
    s.className = 'cap' + (i % 3 === 0 ? ' p' : i % 3 === 1 ? ' r' : ' h');
    s.style.cssText = `left:${cx}px;top:${cy}px;--dx:${Math.cos(ang) * d}px;--dy:${Math.sin(ang) * d - 30}px;--r:${Math.random() * 540 - 270}deg;animation-delay:${Math.random() * .08}s`;
    $('fx').appendChild(s);
    setTimeout(() => s.remove(), 1500);
  }
}

// ---------- Soft sounds, made in the browser (no voice) ----------
let ac;
function chime(big = false) {
  if (!S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const notes = big ? [659.25, 830.61, 987.77, 1318.5] : [880, 1318.5];
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + i * (big ? .09 : .11);
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.07, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + (big ? 1.2 : .8));
      o.connect(g).connect(ac.destination); o.start(at); o.stop(at + 1.3);
    });
  } catch { /* sound is optional */ }
}

// ---------- Sheets ----------
const sheet = $('sheet');
function openSheet(html, cls = '') { sheet.className = 'sheet ' + cls; sheet.innerHTML = html; app.classList.add('sheeted'); }
function closeSheet() { app.classList.remove('sheeted'); }
function voiceSheet() {
  openSheet(SHEETS.voice(), 'full');
  const w = t('heard');
  let i = 0;
  const step = () => {
    const el = $('vt'); if (!el || !app.classList.contains('sheeted')) return;
    el.textContent = w.slice(0, i);
    if (i++ < w.length) return setTimeout(step, 40);
    setTimeout(() => {
      if (!$('vh')) return;
      $('vh').textContent = t('found');
      $('vres').innerHTML = `<button class="vfound" data-a="voicePick"><span class="ra sm">${art('para', 46)}</span><span class="rt"><b>${pname('para')}</b><small>${L(P.para.for)}</small></span>${icon('chev', 18, 2)}</button>`;
      chime();
    }, 450);
  };
  setTimeout(step, 900);
}

// ---------- Actions ----------
const A = {
  push: v => { closeSheet(); push(v); },
  back,
  home: () => { closeSheet(); reset([{ id: 'home' }], 'pop'); },
  tab: v => { closeSheet(); if (top().id !== v || stack.length > 1) reset([{ id: v }], 'fade'); },
  say: v => {
    if (v === 'dose') return notify(t('readingAloud'), t('doseL'));
    notify(t('readingAloud'), curPage()?.dataset.say || '');
  },
  mode: v => {
    if (S.mode === v) return;
    S.mode = v;
    curPage()?.querySelector('.seg i')?.classList.toggle('r', v === 'day');
    setTimeout(() => { applyTheme(); render('fade'); }, 300);
    notify(v === 'night' ? t('modeNightT') : t('modeDayT'), v === 'night' ? t('modeNightL') : t('modeDayL'));
  },
  voice: () => voiceSheet(),
  voicePick: () => { closeSheet(); S.pid = 'para'; push('product', { v: 'para' }); },
  cat: v => push('cat', { v }),
  product: v => { closeSheet(); S.pid = v; push('product', { v }); },
  startQ: v => { S.pid = v; push('q', { pid: v, i: 0 }); },
  answer: (v, el) => {
    const pg = curPage(); if (!pg || pg.dataset.busy) return;
    pg.dataset.busy = 1; el.classList.add('picked');
    setTimeout(() => {
      const p = top().p, all = questions(p.pid);
      if (v === 'next') return p.i + 1 < all.length ? push('q', { pid: p.pid, i: p.i + 1 }) : push('ok', { pid: p.pid });
      if (v === 'stop') return push('stop');
      push('ask', { why: v.slice(4) });
    }, 320);
  },
  voiceAnswer: () => notify(t('sayAnswerT'), t('sayAnswerL')),
  choose: v => {
    S.pid = v;
    const i = MACH.findIndex(m => m.id === S.sel);
    if (!P[v].stock[i]) S.sel = MACH[P[v].stock.findIndex(x => x > 0)]?.id || 'a';
    push('choose', { v });
  },
  pickM: v => {
    const id = top().id;
    if (id === 'map') return openSheet(SHEETS.pharm(S, v));
    if (id !== 'choose') return;
    S.sel = v;
    const y = curPage().scrollTop; render(); curPage().scrollTop = y;
  },
  pickD: v => { if (top().id === 'map' || top().id === 'advice') openSheet(SHEETS.duty(S, v)); },
  filter: v => { closeSheet(); S.filter = v; const pg = curPage(); render(); if (pg && v === 'ph') curPage().scrollTo({ top: 300, behavior: 'smooth' }); },
  zoom: v => {
    const m = curPage()?.querySelector('.cmap')?._map; if (!m) return;
    if (+v === 0) m.recenter(); else m.zoom(+v > 0 ? 1.6 : 1 / 1.6);
  },
  pickP: v => openSheet(SHEETS.ph(S, v)),
  dutyMap: () => { closeSheet(); S.filter = 'duty'; reset([{ id: 'map' }], 'fade'); },
  walkTo: v => { closeSheet(); push('walk', { v }); },
  pay: () => openSheet(SHEETS.pay(S)),
  method: v => { S.method = v; sheet.querySelectorAll('.radio').forEach(r => r.classList.toggle('on', r.dataset.m === v)); },
  doPay: () => {
    const b = $('payb'); if (!b || b.disabled) return;
    b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    setTimeout(() => { b.innerHTML = icon('check', 26, 2.6); b.classList.add('paid'); chime(); }, 1100);
    setTimeout(() => {
      const m = MACH.find(x => x.id === S.sel) || MACH[0];
      S.order = { pid: S.pid, mid: m.id, m: m.m, walk: m.walk, door: S.mode === 'night' ? 7 : 3, code: '482917', until: Date.now() + 30 * 60e3, mode: S.mode, ready: false, method: S.method };
      closeSheet(); reset([{ id: 'home' }, { id: 'pass' }], 'push');
      notify(t('paidT', { n: S.order.door }), t('paidL'));
      setTimeout(() => burst(curPage()?.querySelector('.tk-door'), 14), 500);
    }, 1900);
  },
  closeSheet,
  arrive: () => { stack.pop(); push('machine'); },
  took: () => push('done'),
  finish: () => {
    if (S.order) { const h = S.mode === 'night' ? '23:52' : '10:24'; S.hist.unshift({ pid: S.order.pid, when: [`Aujourd’hui, ${h}`, `Today, ${h}`, `اليوم، ${h}`] }); }
    S.order = null; reset([{ id: 'home' }], 'pop');
  },
  rate: (v, el) => { el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); notify(t('thanks')); },
  callYes: () => {
    const p = P[S.pid];
    stack.pop();
    if (p && p.lv !== 'no') { notify(t('phYes')); chime(); push('choose', { v: S.pid }); } else render('pop');
  },
  callNo: () => { stack.pop(); push('advice'); },
  setLang: v => { S.lang = v; applyLang(); render('fade'); },
  voiceOn: (v, el) => { S.voice = el.checked; save(); },
  soundOn: (v, el) => { S.sound = el.checked; if (S.sound) chime(); save(); },
  bigText: (v, el) => { S.big = el.checked; applyTheme(); save(); },
  theme: v => { S.theme = v; applyTheme(); render('fade'); },
  restartOnb: () => { S.onb = false; reset([{ id: 'lang' }], 'fade'); },
  finishOnb: () => { S.onb = true; reset([{ id: 'home' }], 'push'); },
  helpSent: () => { notify(t('helpSentT'), t('helpSentL')); back(); },
  copyCode: () => {
    const c = S.order?.code || '';
    const ok = () => notify(t('codeCopied'), c.slice(0, 3) + ' ' + c.slice(3));
    const no = () => notify(c.slice(0, 3) + ' ' + c.slice(3), t('copyFail'));
    try { navigator.clipboard.writeText(c).then(ok, no); } catch { no(); }
  },
  install: async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch { /* closed */ }
    deferred = null; S.canInstall = false; render('fade');
  },

  // Demo journeys from the panel beside the phone
  jWelcome: () => { closeSheet(); A.restartOnb(); },
  jNight: () => { closeSheet(); Object.assign(S, { onb: true, mode: 'night', order: null, filter: 'all' }); applyTheme(); reset([{ id: 'home' }], 'fade'); },
  jDay: () => { closeSheet(); Object.assign(S, { onb: true, mode: 'day', order: null, filter: 'all' }); applyTheme(); reset([{ id: 'home' }], 'fade'); },
  jChild: () => { closeSheet(); Object.assign(S, { onb: true, pid: 'para' }); reset([{ id: 'home' }, { id: 'product', p: { v: 'para' } }, { id: 'q', p: { pid: 'para', i: 0 } }], 'fade'); },
  jDanger: () => { closeSheet(); Object.assign(S, { onb: true, pid: 'para' }); reset([{ id: 'home' }, { id: 'product', p: { v: 'para' } }, { id: 'q', p: { pid: 'para', i: 0 } }, { id: 'q', p: { pid: 'para', i: 1 } }], 'fade'); },
  jNo: () => { closeSheet(); S.onb = true; reset([{ id: 'home' }, { id: 'search' }, { id: 'product', p: { v: 'ibu' } }], 'fade'); },
  jDoor: () => {
    closeSheet(); Object.assign(S, { onb: true, mode: 'night', pid: 'para', sel: 'a' }); applyTheme();
    S.order = { pid: 'para', mid: 'a', m: 450, walk: 6, door: 7, code: '482917', until: Date.now() + 30 * 60e3, mode: 'night', ready: true, method: 'card' };
    reset([{ id: 'home' }, { id: 'pass' }, { id: 'machine' }], 'fade');
  },
  jMap: () => { closeSheet(); Object.assign(S, { onb: true, filter: 'all' }); reset([{ id: 'map' }], 'fade'); },
  jTheme: () => { S.theme = app.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(); render('fade'); },
  jLang: v => A.setLang(v),
  jVideo: () => { document.body.classList.toggle('video'); fit(); }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = A[el.dataset.a];
  if (!f) return;
  if (el.tagName !== 'INPUT') e.preventDefault();
  if (ac?.state === 'suspended') ac.resume();
  f(el.dataset.v, el);
});
$('scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (app.classList.contains('sheeted')) closeSheet();
  else if (document.body.classList.contains('video')) A.jVideo();
  else back();
});
// Android back gesture: a swipe from the edge goes back.
let sx = null;
stackEl.addEventListener('touchstart', e => { const x = e.touches[0].clientX, w = stackEl.clientWidth; sx = (x < 24 || x > w - 24) ? x : null; }, { passive: true });
stackEl.addEventListener('touchend', e => { if (sx == null) return; const dx = Math.abs(e.changedTouches[0].clientX - sx); sx = null; if (dx > 60) back(); }, { passive: true });

// Countdown on passes, text and ring
function tick() {
  document.querySelectorAll('.cd').forEach(c => {
    const s = Math.max(0, Math.round((+c.dataset.until - Date.now()) / 1000));
    c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });
  document.querySelectorAll('.cdp').forEach(c => {
    const left = Math.max(0, (+c.dataset.until - Date.now()) / (30 * 60e3));
    c.style.strokeDashoffset = String(100 - left * 100);
  });
}
setInterval(tick, 1000);

// Fit the phone to the window
function fit() {
  if (innerWidth <= 600 || document.body.classList.contains('standalone')) { frame.style.zoom = ''; return; }
  const v = document.body.classList.contains('video');
  frame.style.zoom = Math.min(v ? 1.2 : 1, (innerHeight - (v ? 24 : 48)) / 880);
}
addEventListener('resize', fit);

// Installable app: offline files and the install button (not inside the Claude page frame)
let deferred = null;
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) document.body.classList.add('standalone');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; S.canInstall = true; if (top().id === 'me') render(); });
addEventListener('appinstalled', () => { S.canInstall = false; notify(t('installedT')); });
if (!inFrame && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// Splash: the heart builds itself, then the app opens
function splash() {
  const s = $('splash');
  s.innerHTML = `<div class="spl">${heart(120, 'assemble')}${logo(150, 'rise2')}</div>`;
  const hide = () => s.classList.add('gone');
  s.addEventListener('click', hide);
  setTimeout(hide, 2300);
}

// Keep the place in the app when the page reloads
function save() {
  window.claude?.hot?.snapshot?.(() => ({ S: { ...S, canInstall: false }, stack }));
  try { localStorage.setItem('medv-state', JSON.stringify({ S: { ...S, canInstall: false, order: null }, stack: [{ id: S.onb ? 'home' : 'lang' }] })); } catch { /* private mode */ }
}
const start = d => {
  let saved = d;
  if (!saved?.S) { try { saved = JSON.parse(localStorage.getItem('medv-state') || 'null'); } catch { saved = null; } }
  if (saved?.S && saved.stack?.length && saved.stack.every(s => SCR[s.id])) { S = Object.assign(S, saved.S); stack = saved.stack; }
  if (S.order && S.order.until < Date.now()) S.order = null;
  if (stack.some(s => ['pass', 'machine', 'walk', 'done'].includes(s.id)) && !S.order) stack = [{ id: S.onb ? 'home' : 'lang' }];
  // Android home screen shortcuts (long press on the app icon) open a tab directly
  const go = new URLSearchParams(location.search).get('go');
  if (S.onb && (go === 'map' || go === 'orders')) stack = [{ id: go }];
  fit(); applyLang(); render(); splash();
};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
