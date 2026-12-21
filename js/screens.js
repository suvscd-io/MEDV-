// MEDV screens (v5). Each screen returns { html, cls, tab, map, mount }.
// Honesty rules: machines are examples on real streets; real pharmacies come from open data and are not partners. No invented pharmacy on duty.
import { t, L, lang, money, dist, comma } from './i18n.js';
import { icon, logo, heart, heartPaths, P, CATS, questions, pname, LANES, laneName, laneOf } from './kit.js';
import { pack, packTint, PCOL } from './packs.js';
import { LEAF, PRICE_SRC, DOSE } from './leaflets.js';
import * as M from './map.js';
import { S, save, night, activeOrder, API } from './state.js';
import qrcode from '../vendor/qrcode.js';
import { SYM, find } from './find.js';
import { canListen, listen, VOICE_LANG } from './voice.js';
import { flags, preAnswer, flowQs } from './health.js';
import { DEMO } from './mode.js';

const { PLACES, PHARMA, MACHINES, TOWNS } = M;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const street = id => { const s = PLACES[id].street; return esc(lang === 'ar' ? (s.ar || s.fr) : (s.fr || s.ar)) || t('theStreet'); };
// The district or town of a place (from open data), shown after the street
const area = id => { const a = PLACES[id].area, v = a && (lang === 'ar' ? (a.ar || a.fr) : (a.fr || a.ar)); return v ? esc(v) : ''; };
// Each name is isolated, so a Latin name inside Arabic text keeps its commas in place
const where = id => { const s = street(id), a = area(id); return a && !s.includes(a) ? `<bdi>${s}</bdi>${lang === 'ar' ? '، ' : ', '}<bdi>${a}</bdi>` : `<bdi>${s}</bdi>`; };
const line = id => dist(Math.round(PLACES[id].line / 100) * 100);
// "6 min walk", or the distance when it is too far to walk
const walkTxt = id => PLACES[id].far ? line(id) : `${PLACES[id].walk} ${t('min')} ${t('walkMin')}`;
const hhmm = d => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : lang === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }).format(d);
const eta = min => hhmm(new Date(Date.now() + min * 60000));
const tag = (k = 'example') => !DEMO && k === 'example' ? '' : `<span class="tag">${t(k)}</span>`;
// The name of a destination: a real pharmacy, or a machine on its street
const destName = id => PLACES[id]?.kind === 'p' ? `<bdi>${esc(PLACES[id].name)}</bdi>` : `${t('machineT')}, ${street(id)}`;
// The partner pharmacy of a real machine (js/machines.js)
const phOf = id => PLACES[id]?.pharmacy ? `<bdi>${esc(PLACES[id].pharmacy)}</bdi>` : '';
const bar = (title = '', right = '<span style="width:44px"></span>') => `<div class="bar" data-bar><button class="ib" data-a="back" aria-label="${t('back')}">${icon('back', 20, 2)}</button><span class="bt">${title}</span>${right}</div>`;

/* ---------- Line icons drawn for v4 ---------- */
const sv = (d, s = 24, w = 1.7) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SYMIC = {
  head: '<path d="M10 14.6V5a2 2 0 1 1 4 0v9.6a4 4 0 1 1-4 0z"/><path d="M12 9v7.5"/>',
  nose: '<path d="M3.5 9h10a3 3 0 1 0-3-3M3.5 13h14a3 3 0 1 1-3 3M3.5 17h5"/>',
  stomach: '<path d="M9 3.5v3.5a4 4 0 0 0 4 4h.5a4 4 0 0 1 4 4v.5a5 5 0 0 1-5 5H11a6 6 0 0 1-6-6v-1"/>',
  cut: '<rect x="2.6" y="8.6" width="18.8" height="6.8" rx="3.4" transform="rotate(-40 12 12)"/><path d="M10.6 10.6h.01M13.4 13.4h.01M13.4 10.6h.01M10.6 13.4h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  back: '<path d="M12 3v18M9 6h6M8.5 10h7M9 14h6M9.5 18h5"/>',
  tired: '<rect x="3" y="7.5" width="15.5" height="9" rx="2.5"/><path d="M21 10.5v3M6 10.5v3"/>',
  tests: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>'
};
const TURN = {
  S: '<path d="M12 20V5M6.5 10.5 12 5l5.5 5.5"/>', L: '<path d="M17 20v-7a4 4 0 0 0-4-4H6M10 5 6 9l4 4"/>', R: '<path d="M7 20v-7a4 4 0 0 1 4-4h7M14 5l4 4-4 4"/>',
  SL: '<path d="M15 20v-6.5L8.5 7M8 12.5V7h5.5"/>', SR: '<path d="M9 20v-6.5L15.5 7M16 12.5V7h-5.5"/>', U: '<path d="M8 20V9a4 4 0 0 1 8 0v4M12.5 10.5 16 14l3.5-3.5"/>',
  go: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8"/>', end: '<path d="M6 21V4M6 4h11l-2.2 4 2.2 4H6"/>'
};
const crossIc = (s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z" fill="currentColor"/></svg>`;

/* ---------- Symptoms (the way in): the list lives with the search words in find.js ---------- */
export { SYM };

/* ---------- Product visuals: MEDV pack pictures on a light tint of the product colour ---------- */
const thumb = (k, w = 150) => `<i class="pkb" style="--tint:${packTint(k)}">${pack(k, w)}</i>`;
const RAIL = ['para', 'lozenge', 'vitc', 'saline', 'antisep', 'plaster', 'sun', 'thermo'];
const levelTag = k => P[k].lv === 'ask' ? `<span class="tag">${t('lvAsk')}</span>` : '';
const prodRow = k => `<button class="row" data-a="product" data-v="${k}"><span class="th">${thumb(k)}</span><span class="rt"><b>${pname(k)}</b><span>${L(P[k].sub)}</span></span><span class="rr"><span class="num" style="color:var(--tx)">${money(P[k].price)}</span></span></button>`;
const prodCard = k => `<button class="pc" data-a="product" data-v="${k}"><span class="pf">${thumb(k)}</span><b>${pname(k)}</b><span class="num">${money(P[k].price)}</span></button>`;
const machRow = id => {
  const p = PLACES[id];
  const tm = p.m == null ? `<span class="rr">${icon('chev', 18)}</span>` : p.far ? `<span class="tm"><b class="num" style="font-size:17px">${line(id)}</b></span>` : `<span class="tm"><b class="num">${p.walk}</b><span>${t('min')}</span></span>`;
  return `<button class="row" data-a="place" data-v="${id}"><span class="ri">${heart(22)}</span><span class="rt"><b>${t('machineT')} ${tag()}</b><span>${DEMO ? where(id) : [phOf(id), where(id)].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}</span></span>${tm}</button>`;
};
const stockLv = n => n >= 8 ? 3 : n >= 3 ? 2 : n > 0 ? 1 : 0;
// Boxes left in a machine: the example stock, minus boxes held for someone (30 minutes) or already taken
// Machines a, b, c have the stock written in the catalogue; the other example machines get a fixed made-up stock from their name.
const seed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const baseStock = (k, m) => {
  const arr = P[k]?.stock, i = MACHINES.indexOf(m); if (!arr || i < 0) return 0;
  if (i < arr.length) return arr[i];
  const h = seed(k + ':' + m) % 100; return h < 14 ? 0 : 1 + (h % 12);
};
// The real app: the nearest real pharmacies (open data, never partners), only once the position is known
const phRows = n => M.known() ? PHARMA.slice(0, n).map(x => `<button class="row" data-a="ph" data-v="${x.id}"><span class="ri">${crossIc(16)}</span><span class="rt"><b>${esc(x.name)}</b><span>${t('realPh')}${comma()}${t('hoursNo').toLowerCase()}</span></span>${x.m == null ? '' : `<span class="tm"><b class="num" style="font-size:17px">${dist(x.m)}</b></span>`}</button>`).join('') : '';
// Where to find a medicine in the real app: a real machine that sells it, else a pharmacy near you
const whereReal = (k, n = 3) => {
  const ms = M.nearest(MACHINES).filter(id => PLACES[id].sells?.includes(k)).slice(0, 2);
  return `${ms.length ? `<div class="list">${ms.map(machRow).join('')}</div>` : `<p>${t('rWhereL')}${M.known() ? '' : ` ${t('rWherePos')}`}</p>`}
    ${M.known() ? `<div class="list" style="margin-top:10px">${phRows(n)}</div>` : `<button class="btn sm" style="margin-top:14px" data-a="askpos">${icon('target', 18, 2)}${t('useMyPos')}</button>`}`;
};
export const stockOf = (k, m) => {
  const base = baseStock(k, m), now = Date.now();
  return Math.max(0, base - S.orders.filter(o => o.k === k && o.mach === m && (o.status === 'done' || o.until > now)).length);
};
const bestMach = k => M.nearest(MACHINES).find(m => stockOf(k, m) > 0);
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, RM() ? Math.min(ms, 80) : ms));
const pinFmt = p => `${String(p).slice(0, 3)} ${String(p).slice(3)}`;

/* ---------- Hold my box: the machine keeps one box for 30 minutes, with a live countdown everywhere ---------- */
const HOLD = 30 * 60000;
// A ring and the minutes left; app.js updates every [data-until] each second
export const holdLeft = o => `<span class="hold" data-until="${o.until}" style="--p:${Math.max(0, Math.min(1, (o.until - Date.now()) / HOLD)).toFixed(3)}"><i aria-hidden="true"></i><b class="num" data-left>${fmtLeft(Math.max(0, o.until - Date.now()))}</b></span>`;
const heldHere = (k, m) => { const o = activeOrder(); return o && o.k === k && o.mach === m ? o : null; };

/* ---------- Dose guard: when the next dose is possible, from the official dose rules (DOSE in leaflets.js) ---------- */
const HR = 3600e3;
export function doseOf(k) {
  const R = DOSE[k]; if (!R) return null;
  S.dose = S.dose || {};
  const g = S.dose[k] = S.dose[k] || { who: R.who[0].id, log: [] };
  const who = R.who.find(w => w.id === g.who) || R.who[0], now = Date.now();
  const log = g.log.filter(([ts]) => now - ts < 24 * HR).sort((a, b) => a[0] - b[0]);
  const cnt = e => R.doses ? 1 : e[1], used = log.reduce((s, e) => s + cnt(e), 0);
  let next = now;
  if (log.length && who.gap) next = Math.max(next, log[log.length - 1][0] + who.gap * HR);
  // The 24-hour maximum: wait until enough of the oldest doses are more than 24 hours old
  if (used + 1 > who.day) { let c = used; for (const e of log) { c -= cnt(e); if (c + 1 <= who.day) { next = Math.max(next, e[0] + 24 * HR); break; } } }
  // More than the leaflet allows in the last 24 hours: too many at once, too close together, or too many in all
  let over = used > who.day || log.some(e => e[1] > who.per);
  if (who.gap) for (let i = 1; i < log.length; i++) if (log[i][0] - log[i - 1][0] < who.gap * HR - 60000) over = true;
  return { R, g, who, log, used, next, ok: next <= now + 30000, over };
}
const dur = ms => { const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} ${t('hShort')} ${String(m % 60).padStart(2, '0')}` : `${m} ${t('min')}`; };
// A reminder in the person's own calendar: Google Calendar on Android, a calendar file elsewhere. The event says only "next dose possible".
function remindHref(ts) {
  const f = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), title = t('dgEvent');
  if (/Android/i.test(navigator.userAgent)) return { href: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${f(ts)}/${f(ts + 600000)}`, ext: true };
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MEDV//demo//FR', 'BEGIN:VEVENT', `UID:${ts}@medv-demo`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(ts)}`, `DTEND:${f(ts + 600000)}`,
    `SUMMARY:${title}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return { href: 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics), ext: false };
}
// Paracetamol bands of the leaflet, from a weight in kg: under 27 kg the tablets do not apply
const bandOf = w => (w >= 50 ? 'a50' : w >= 41 ? 'k41' : w >= 27 ? 'k27' : null);
const famOf = id => (id === 'me' ? { id, name: t('dgMeShort'), weight: S.health?.weight } : (S.family || []).find(f => f.id === id));
function doseBody(k) {
  const st = doseOf(k), { R, who } = st, lf = LEAF[k], now = Date.now();
  const people = R.who.length > 1 && (S.family?.length || S.health?.weight) ? [famOf('me'), ...S.family] : [];
  const pf = people.length && st.g.fam ? famOf(st.g.fam) : null, under = !!pf?.weight && !bandOf(pf.weight);
  const last = st.log[st.log.length - 1], full = st.used >= who.day;
  const p = st.ok ? 1 : last ? Math.max(0, Math.min(1, (now - last[0]) / Math.max(1, st.next - last[0]))) : 0;
  const rem = st.ok ? null : remindHref(st.next);
  return `<div class="dg-hd"><span class="th">${thumb(k)}</span><div style="min-width:0"><p class="k">${t('dgT')}</p><h1 class="ttl m">${pname(k)}</h1></div></div>
    <p class="p" style="margin-top:12px">${t('dgL')}</p>
    ${st.over ? `<div class="dg-over"><b>${t('dgOver')}</b><p>${t('dgOverL')}</p><div class="btns two"><a class="btn sm" href="tel:0801000180" dir="ltr">0801 000 180</a><a class="btn sm ghost" href="tel:141">141</a></div></div>` : ''}
    ${people.length ? `<p class="k" style="margin-top:22px">${t('dgWho')}</p><div class="hchips dg-fam">${people.map(f => `<button data-dfam="${f.id}" aria-pressed="${st.g.fam === f.id}"${st.g.fam === f.id ? ' class="on"' : ''}>${esc(f.name)}</button>`).join('')}</div>
      ${pf ? `<p class="fine dg-fw">${pf.weight ? t('dgFromW', { n: pf.weight }) : t('dgNoWeight')}</p>` : ''}` : ''}
    ${under ? `<div class="hflag dg-under"><p class="p">${t('dgUnder27')}</p></div>` : ''}
    ${R.who.length > 1 && !under ? `<p class="k" style="margin-top:22px">${t(people.length ? 'dgBand' : 'dgWho')}</p><div class="opts dg-who" role="radiogroup" aria-label="${t('dgWho')}">${R.who.map(w => `<button class="opt${w === who ? ' on' : ''}" data-who="${w.id}" role="radio" aria-checked="${w === who}"><span class="rt"><b>${L(w.l)}</b></span><i class="rd" aria-hidden="true"></i></button>`).join('')}</div>` : `<p class="k" style="margin-top:14px">${L(who.l)}</p>`}
    <div class="dg-ring ${st.ok ? 'ok' : 'wait'}" style="--p:${p.toFixed(3)}" role="status">
      <i class="dg-arc" aria-hidden="true"></i>
      <div class="dg-c">${st.ok ? `<span class="dg-ic">${icon('check', 26, 2.4)}</span>` : ''}<b>${st.ok ? t('dgNow') : t('dgWait', { h: `<span class="num">${hhmm(new Date(st.next))}</span>` })}</b><span>${st.ok ? t('dgNowL', { n: L(R.n[who.per - 1]) }) : full ? t('dgFull') : t('dgWaitL', { d: dur(st.next - now) })}</span></div>
    </div>
    <div class="dg-pips" aria-hidden="true">${Array.from({ length: who.day }, (_, i) => `<i class="${i < st.used ? 'on' : ''}"></i>`).join('')}${st.used > who.day ? Array.from({ length: st.used - who.day }, () => '<i class="on x"></i>').join('') : ''}</div>
    <p class="fine dg-cnt">${t('dgCount', { n: st.used, m: who.day })}${R.doses ? ` (${t('dgDoses')})` : ''}</p>
    ${under ? '' : `<div class="btns${who.per > 1 ? ' two' : ''} dg-took">${Array.from({ length: who.per }, (_, i) => `<button class="btn${i ? ' ghost' : ''}" data-took="${i + 1}">${t('dgTook', { n: L(R.n[i]) })}</button>`).join('')}</div>`}
    ${rem ? `<div class="list" style="margin-top:14px"><a class="row" href="${rem.href}" ${rem.ext ? 'target="_blank" rel="noopener"' : 'download="medv-rappel.ics"'}><span class="ri">${icon('bell', 20)}</span><span class="rt"><b>${t('dgRemind')}</b><span>${t('dgRemindL')}</span></span><span class="rr">${icon(rem.ext ? 'ext' : 'download', 16)}</span></a></div>` : ''}
    <section class="blk"><h3>${t('lfHow')}</h3><ul>${R.note.map(n => `<li>${L(n)}</li>`).join('')}</ul></section>
    <section class="blk dg-log"><div class="sech" style="padding:0"><h3 style="margin:0">${t('dgHist')}</h3>${st.g.log.length ? `<button class="link" data-undo>${t('dgUndo')}</button>` : ''}</div>
      ${st.log.length ? `<div class="list">${st.log.slice().reverse().map(([ts, n]) => `<div class="row"><span class="ri">${icon('check', 18, 2.2)}</span><span class="rt"><b>${L(R.n[n - 1] || R.n[0])}</b><span class="num">${hhmm(new Date(ts))}</span></span></div>`).join('')}</div>` : `<p class="p">${t('dgNone')}</p>`}</section>
    <p class="fine" style="margin:18px 0 30px">${t('dgSrc', { d: lf.date })}</p>`;
}
// The dose guard in use (a dose logged in the last 24 hours), as a row for Home and My boxes
// The box being held for you, with the minutes left (Home and Discover)
const orderRow = o => `<button class="row in" data-a="push" data-v="pass" style="padding-inline:var(--pad);border-bottom:1px solid var(--line)"><span class="ri" style="background:var(--btn);color:var(--btntx)">${icon('pass', 20)}</span><span class="rt"><b>${t('yourBox')}, ${pname(o.k)}</b><span>${t(o.status !== 'ready' ? 'preparing' : o.paid ? 'orderReady' : 'heldShort')}, ${street(o.mach)}</span></span>${holdLeft(o)}</button>`;
function doseRow(cls = 'row in') {
  const k = Object.keys(S.dose || {}).filter(x => DOSE[x] && doseOf(x).log.length).sort((a, b) => doseOf(b).log.at(-1)[0] - doseOf(a).log.at(-1)[0])[0];
  if (!k) return '';
  const st = doseOf(k);
  return `<button class="${cls}" data-a="push" data-v="dose" data-x='${JSON.stringify({ k })}' style="padding-inline:var(--pad);border-bottom:1px solid var(--line)"><span class="ri dgri${st.ok ? ' ok' : ''}">${icon(st.ok ? 'check' : 'clock', 20, st.ok ? 2.2 : 1.8)}</span><span class="rt"><b>${t('dgT')}, ${pname(k)}</b><span>${st.ok ? t('dgNow') : t('dgWait', { h: hhmm(new Date(st.next)) })}</span></span><span class="rr">${icon('chev', 18)}</span></button>`;
}
function doseWire(el, k) {
  const box = el.querySelector('[data-dg]');
  const draw = () => { box.innerHTML = doseBody(k); wire(); };
  const log = n => { const st = doseOf(k); st.g.log.push([Date.now(), n]); st.g.log = st.g.log.slice(-60); const nx = doseOf(k); st.g.wait = nx.ok ? 0 : nx.next; save(); API.haptic([10, 40, 10]); draw(); };
  const wire = () => {
    box.querySelectorAll('[data-who]').forEach(b => { b.onclick = () => { const st = doseOf(k); st.g.who = b.dataset.who; save(); API.haptic(6); draw(); }; });
    // Another person: their own doses, and the band from their weight
    box.querySelectorAll('[data-dfam]').forEach(b => { b.onclick = () => {
      const g = doseOf(k).g, id = b.dataset.dfam, f = famOf(id), band = f?.weight && bandOf(f.weight), cur = g.fam || 'me';
      g.by = g.by || {}; g.bands = g.bands || {}; g.by[cur] = g.log; g.bands[cur] = g.who;
      g.fam = id; g.log = g.by[id] || [];
      // The band from their weight, else the one chosen for them before; with neither, mine is the first line and anyone else's the most careful one
      g.who = band || g.bands[id] || (id === 'me' ? DOSE[k].who[0].id : DOSE[k].who.at(-1).id);
      const nx = doseOf(k); g.wait = nx.ok ? 0 : nx.next; // the next-dose reminder follows the person shown
      save(); API.haptic(6); draw();
    }; });
    box.querySelector('[data-undo]')?.addEventListener('click', () => { const st = doseOf(k); st.g.log.pop(); st.g.wait = 0; save(); API.haptic(6); draw(); });
    box.querySelectorAll('[data-took]').forEach(b => { b.onclick = () => {
      const n = +b.dataset.took, st = doseOf(k), add = st.R.doses ? 1 : n;
      if (st.ok && st.used + add <= st.who.day) return log(n);
      // Too early or over the maximum: the leaflet comes first, but a dose already taken must still be logged
      API.modal(`<div class="grab" style="margin-top:2px"></div><div class="co-hd"><h2 class="h2">${t(st.ok ? 'dgMaxT' : 'dgEarlyT')}</h2><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>
        <p class="p" style="margin:2px 0 18px">${t('dgEarlyL', { h: `<span class="num">${hhmm(new Date(st.next))}</span>` })}</p>
        <div class="btns"><button class="btn w" data-w>${t('dgIWait')}</button><button class="btn w ghost" data-y>${t('dgAnyway')}</button></div>`, card => {
        card.querySelector('[data-close]').onclick = () => API.closeModal();
        card.querySelector('[data-w]').onclick = () => API.closeModal();
        card.querySelector('[data-y]').onclick = () => { API.closeModal(); log(n); };
      });
      API.haptic([10, 40, 10]);
    }; });
  };
  wire();
  const tm = setInterval(() => { if (!document.querySelector('.modal.on')) { const y = el.scrollTop; draw(); el.scrollTop = y; } }, 20000);
  el._stop = () => clearInterval(tm);
}

/* ---------- QR codes (real, encoded with qrcode-generator, MIT) ---------- */
export function qrSvg(text, ecc = 'M') {
  let q; try { q = qrcode(0, ecc); q.addData(text); q.make(); } catch (e) { return `<svg viewBox="0 0 1 1" role="img" aria-label="QR"><rect width="1" height="1" fill="#fff"/></svg>`; }
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${d}" fill="#0E1133"/></svg>`;
}

/* ---------- Bottom sheet with detents (map) ---------- */
function makeSheet(sh, detents, onSnap) {
  const mb = sh.querySelector('.mb');
  let cur = 0, y = 0, drag = null, hist = [];
  const full = () => sh.offsetHeight;
  const ty = h => full() - h;
  const set = (i, anim = true) => {
    cur = Math.max(0, Math.min(detents().length - 1, i));
    sh.classList.toggle('anim', anim); y = ty(detents()[cur]);
    sh.style.transform = `translateY(${y}px)`;
    const isFull = cur === detents().length - 1 && detents()[cur] >= full() - 4;
    sh.classList.toggle('full', isFull); mb.style.touchAction = isFull ? 'pan-y' : 'none';
    if (!isFull) mb.scrollTop = 0;
    onSnap?.(cur, detents()[cur]);
  };
  sh.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    drag = { sy: e.clientY, y0: y, moved: false }; hist = [[e.clientY, performance.now()]];
  });
  sh.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (Math.abs(dy) < 7) return;
      if (sh.classList.contains('full') && !e.target.closest('.mh') && (dy < 0 || mb.scrollTop > 0)) { drag = null; return; }
      drag.moved = true; sh.setPointerCapture?.(e.pointerId); sh.classList.remove('anim');
    }
    const lo = ty(detents()[detents().length - 1]), hi = ty(detents()[0]);
    let ny = drag.y0 + dy;
    if (ny < lo) ny = lo - Math.sqrt(lo - ny) * 3; if (ny > hi) ny = hi + Math.sqrt(ny - hi) * 3;
    y = ny; sh.style.transform = `translateY(${y}px)`;
    hist.push([e.clientY, performance.now()]); if (hist.length > 5) hist.shift();
  });
  const end = () => {
    if (!drag) return;
    if (drag.moved) {
      const [a, b] = [hist[0], hist[hist.length - 1]], v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]);
      const proj = y + v * 220, ds = detents();
      let best = 0; ds.forEach((h, i) => { if (Math.abs(ty(h) - proj) < Math.abs(ty(ds[best]) - proj)) best = i; });
      set(best);
      const stop = ev => { ev.stopPropagation(); ev.preventDefault(); };
      sh.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => sh.removeEventListener('click', stop, { capture: true }), 60);
    }
    drag = null;
  };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', () => { drag = null; set(cur); });
  return { set, get cur() { return cur; } };
}

/* ---------- Screens ---------- */
// Home hero: the walk to the nearest machine (or the straight line when it is far), the same figures as the map label
const nearBig = id => { const a = PLACES[id]; return a.far ? line(id) : `${a.walk}<small>${t('min')} ${t('walkMin')}</small>`; };
const heroTitle = id => { const a = PLACES[id]; return night() ? t('heroNightH', { d: a.far ? line(id) : dist(a.m) }) : t('heroDayH'); };
export const SCR = {
  /* First launch */
  welcome: p => {
    const i = p.i || 0, last = i === 2;
    const art = [
      `<div class="beam"></div><div class="glow"></div><div class="wlogo">${logoAnim(150)}</div>`,
      `<div class="ob-art">${checksArt()}</div>`,
      `<div class="ob-art">${machineArt({ mach: 'a', lane: 'A1', small: true })}</div>`
    ][i];
    return { cls: 'fixed', dark: true, html: `<div class="wel ${i === 0 ? 'first' : ''}">${i === 0 ? art : ''}
      <div class="wtop">${langSeg()}</div>${i ? art : ''}
      <div class="wb"><div class="dots">${[0, 1, 2].map(n => `<i class="${n === i ? 'on' : ''}"></i>`).join('')}</div>
        <h1>${t(['ob1T', 'ob2T', 'ob3T'][i])}</h1><p>${t(['ob1L', 'ob2L', 'ob3L'][i])}</p>
        <div class="btns">${last ? `<button class="btn" style="background:#fff;color:#0E1133" data-a="wdone">${t('start')}</button>`
          : `<button class="btn" style="background:#fff;color:#0E1133" data-a="wnext" data-v="${i + 1}">${t('next')}</button><button class="btn ghost" style="color:#fff;background:rgba(255,255,255,.08)" data-a="wdone">${t('skip')}</button>`}</div></div></div>`,
      mount: el => {
        el.querySelector('[data-a=wnext]')?.addEventListener('click', e => { e.stopPropagation(); API.replace('welcome', { i: i + 1 }, 'push'); });
        el.querySelector('[data-a=wdone]').addEventListener('click', e => { e.stopPropagation(); S.onb = true; save(); API.tab('home'); });
        const vm = el.querySelector('.vm');
        if (vm && !RM()) (async () => { await wait(900); while (vm.isConnected) { await vmDeliver(vm); await wait(2600); if (!vm.isConnected) break; vmReset(vm); await wait(1400); } })();
      } };
  },

  /* Home: the city is the canvas */
  home: () => {
    const n = night(), hid = M.heroId(), a = PLACES[hid], o = activeOrder();
    return { tab: 'home', cls: 'clear', map: 'hero', html: `
      <div class="hero-sp"><button class="hero-go" data-a="tab" data-v="map" aria-label="${t('tapMap')}"></button>
        <div class="hero-t"><div class="row1">${logo(92)}<span class="r1r"><button class="hpill" data-a="push" data-v="help" aria-label="${t('helpNight')}">${crossIc(12)}${t('helpBtn')}</button><button class="ib" data-a="push" data-v="search" aria-label="${t('search')}">${icon('search', 19, 2)}</button></span></div>
          <p class="k">${t(n ? 'heroNightP' : 'heroDayP')}</p><h1 class="ttl">${heroTitle(hid)}</h1></div></div>
      <section class="sheet-top">
        <div class="grab"></div>
        ${o ? orderRow(o) : ''}
        ${doseRow()}
        <div class="near"><div class="nt"><div class="big num">${nearBig(hid)}</div><p>${t('nearMach', { s: where(hid) })} ${tag()}</p></div>
          ${a.far ? `<a class="btn sm" href="${M.gmaps(a.lat, a.lon, 'driving')}" target="_blank" rel="noopener">${t('gmapsShort')}${icon('ext', 16)}</a>` : `<button class="btn sm" data-a="route" data-v="${hid}">${icon('walk', 18, 2)}${t('directions')}</button>`}</div>
        <div class="hr"></div>
        <div class="in" style="margin-top:30px"><h2 class="ttl m">${t('whatsWrong')}</h2><p class="p" style="margin-top:8px">${t(n ? 'whatsWrongL' : 'whatsWrongDayL')}</p></div>
        <div class="sym">${SYM.map(s => `<button data-a="push" data-v="sym" data-x="${s.id}"><span class="si">${sv(SYMIC[s.id], 24)}</span><b>${t(s.k)}</b><em class="num">${s.p.length}</em></button>`).join('')}</div>
        <div class="sec"><div class="sech"><h2 class="h2">${t(n ? 'railNight' : 'railDay')}</h2><button data-a="push" data-v="search">${t('seeAll')}</button></div>
          <div class="rail">${RAIL.map(prodCard).join('')}</div></div>
        <div class="sec"><div class="sech"><h2 class="h2">${t('nearYou')}</h2><button data-a="tab" data-v="map">${t('fMach')}</button></div>
          <div class="list">${M.nearest(MACHINES, 4).map(machRow).join('')}</div></div>
        <div class="in sec"><p class="fine">${t('homeFine')} ${t('exampleNote')}</p></div>
      </section>`,
      mount: el => {
        const ht = el.querySelector('.hero-t'), mapEl = document.getElementById('map');
        el._off = M.onHere(() => {
          if (!M.known()) return API.toHome();
          const h = M.heroId(), b = el.querySelector('.near .big'), tt = el.querySelector('.hero-t .ttl');
          if (h === hid) { if (b) b.innerHTML = nearBig(h); if (tt) tt.textContent = heroTitle(h); }
        });
        let raf = 0;
        el.addEventListener('scroll', () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            const y = el.scrollTop;
            mapEl.style.transform = `translateY(${-Math.min(y, 600) * 0.32}px)`;
            if (y > 260) M.stopOrbit(); else if (y < 30 && !M.isOrbiting() && !M.getMap()?.isMoving()) M.startOrbit();
            ht.style.opacity = Math.max(0, 1 - y / 220); ht.style.transform = `translateY(${-y * 0.15}px)`;
          });
        }, { passive: true });
      },
      unmount: el => { el?._off?.(); document.getElementById('map').style.transform = ''; } };
  },

  /* Symptom page */
  sym: p => {
    const s = SYM.find(x => x.id === p.x) || SYM[0];
    return { html: `${bar(t(s.k))}
      <div class="in reveal" style="padding-top:8px"><span class="ri" style="display:grid;place-items:center;width:56px;height:56px;border-radius:18px;background:var(--fill)">${sv(SYMIC[s.id], 28)}</span>
        <h1 class="ttl" style="margin-top:18px">${t(s.k)}</h1><p class="lead">${t(DEMO ? 'symL' : 'rSymL')}</p></div>
      <div class="list" style="margin-top:22px;border-top:1px solid var(--line)">${s.p.map(prodRow).join('')}</div>
      <div class="in sec"><div class="row" style="border:0;padding:16px 18px;border-radius:20px;background:var(--fill)"><span class="rt"><b>${t('symSos')}</b><span>${t('sosL')}</span></span><a class="btn sm" href="tel:141">${t('call141')}</a></div></div>
      <div class="in sec"><p class="fine">${DEMO ? `${t('catL')} ${t('exampleList')}` : t('rSymFine')}</p></div>`, mount: barScroll };
  },

  /* Product page */
  product: p => {
    const k = p.k, x = P[k], lf = LEAF[k] || {}, cat = CATS.find(c => c.id === x.cat);
    const best = DEMO ? bestMach(k) : null, ms = DEMO ? [...new Set([...M.nearest(MACHINES, 3), ...(best ? [best] : [])])] : [];
    return { html: `${bar(pname(k))}
      <div class="phero" style="--tint:${packTint(k)}"><div class="bx">${pack(k, 300)}</div></div>
      <div class="pbody reveal">
        <p class="k">${cat ? L(cat.name) : ''} ${levelTag(k)}</p>
        <h1 class="ttl" style="margin-top:8px">${pname(k)}</h1><p class="lead">${L(x.sub)}</p>
        <div class="price"><div class="big num">${money(x.price)}</div><span>${t(x.ppv ? 'publicPrice' : 'freePrice')}</span></div>
        ${hflag(k)}
        <div class="blk"><h3>${t('whatFor')}</h3><p>${L(x.for)}</p>${doseCard(lf)}
          <button class="row lfopen" data-a="push" data-v="leaflet" data-x='${JSON.stringify({ k })}'><span class="ri">${icon('text', 20)}</span><span class="rt"><b>${t('readFull')}</b><span>${lf.gen ? t('readFullGen') : t('readFullMed', { d: lf.date })}</span></span><span class="rr">${icon('chev', 18)}</span></button></div>
        ${x.ask?.length ? `<div class="blk"><h3>${t('askFirstIf')}</h3><ul>${x.ask.map(a => `<li>${L(a)}</li>`).join('')}</ul></div>` : ''}
        ${DEMO ? `<div class="blk"><h3>${t('stockNear')}</h3><div class="stock">${ms.map(m => { const n = stockOf(k, m); return `<button class="row" data-a="place" data-v="${m}"><span class="ri">${heart(20)}</span><span class="rt"><b>${where(m)}</b><span>${walkTxt(m)}, ${n ? t('inStock', { n }) : t('outStock')}${heldHere(k, m) ? `, ${t('holdMine')}` : ''}</span></span><span class="rr"><span class="bars l${stockLv(n)}"><i></i><i></i><i></i></span></span></button>`; }).join('')}</div>
          <p class="fine" style="margin-top:8px">${t('exampleList')}</p></div>` : `<div class="blk"><h3>${t('rWhere')}</h3>${whereReal(k, 2)}</div>`}
        <div class="blk"><p class="fine">${t('packNote')}</p></div>
      </div>
      <div class="cta">${DEMO ? `<button class="btn" data-a="choose" data-v="${k}" data-m="${best}">${x.lv === 'ask' ? t('withPh') : night() ? t('chooseP') : t('orderP')}<b class="num">${money(x.price)}</b></button>`
        : `<button class="btn" data-a="choose" data-v="${k}">${t('rCheck')}</button>`}</div>`,
      mount: barScroll };
  },

  /* The simple leaflet, from the official one (medicines) or general advice (other products) */
  leaflet: p => {
    const k = p.k in P ? p.k : 'para', x = P[k], lf = LEAF[k] || { gen: true, use: x.for, how: [] };
    const list = (h, a, cls = '') => a?.length ? `<section class="blk ${cls}"><h3>${h}</h3><ul>${a.map(i => `<li>${L(i)}</li>`).join('')}</ul></section>` : '';
    const para = (h, v, cls = '') => v ? `<section class="blk ${cls}"><h3>${h}</h3><p>${L(v)}</p></section>` : '';
    return { html: `${bar(t('lfT'))}
      <div class="in reveal lf">
        <div class="lf-hd">${thumb(k, 112)}<div><p class="k">${t(lf.gen ? 'lfGenK' : 'lfK')}</p><h1 class="ttl m">${pname(k)}</h1><p class="p">${L(x.sub)}</p></div></div>
        ${lf.act ? `<p class="lf-act">${L(lf.act)}</p>` : ''}
        ${doseCard(lf)}
        ${para(t('whatFor'), lf.use)}
        ${list(t('lfHow'), lf.how)}
        ${list(t('lfNever'), lf.never, 'lf-mark')}
        ${list(t(lf.gen ? 'lfCare' : 'lfAsk'), lf.ask)}
        ${para(t('lfPreg'), lf.preg)}
        ${list(t('lfStop'), lf.stop, 'lf-mark')}
        ${para(t('lfSide'), lf.side)}
        ${para(t('lfKeep'), lf.keep)}
        ${lf.over ? `<section class="blk"><h3>${t('lfOver')}</h3><p>${L(lf.over)}</p><a class="btn sm" style="margin-top:14px" href="tel:141">${icon('phone', 17, 2)}${t('call141')}</a></section>` : ''}
        ${lf.supp ? `<section class="blk"><p>${t('lfSupp')}</p></section>` : ''}
        <section class="lf-src"><h3>${t('lfSrcH')}</h3>
          <p>${lf.gen ? t('lfGen') : t('lfSrc', { r: `<bdi>${esc(lf.ref)}</bdi>`, d: lf.date })}</p>
          <p>${x.ppv && lf.ppv ? t('lfPpv', { p: `<bdi>${esc(lf.ppv)}</bdi>` }) : t('freePrice') + '.'}</p>
          <p>${t('lfBox')}</p>
          <div class="lf-links">${lf.url ? `<a class="link" href="${lf.url}" target="_blank" rel="noopener">${t('lfOpen')} ${icon('ext', 14)}</a>` : ''}${x.ppv ? `<a class="link" href="${PRICE_SRC}" target="_blank" rel="noopener">${t('lfPrices')} ${icon('ext', 14)}</a>` : ''}</div>
        </section>
      </div>`, mount: barScroll };
  },

  /* Safety questions, one per screen */
  q: p => {
    const qs = flowQs(p.k, S.health), i = p.i || 0, q = qs[i], ans = p.ans || [], fl = flags(p.k, S.health);
    // The profile speaks only for "me": pre-answers show when the person said "Moi", or when nobody else can be meant
    const wi = qs.findIndex(x => x.t === 'qWho'), mine = wi < 0 || (p.picked || [])[wi] === 'aMe';
    if (!q) return SCR.res({ kind: ans.some(a => a.startsWith('ask')) ? 'ask' : 'ok', k: p.k, why: (ans.find(a => a.startsWith('ask')) || '').slice(4), picked: p.picked });
    return { html: `<div class="bar"><button class="ib" data-a="back" aria-label="${t('back')}">${icon('back', 20, 2)}</button><div class="prog">${qs.map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</div><span style="width:44px"></span></div>
      <div class="qwrap reveal"><p class="k">${t('qStep', { i: i + 1, n: qs.length })}, ${pname(p.k)}</p><h1 class="ttl">${t(q.t)}</h1>
        ${q.l ? `<div class="qlist blk" style="padding:16px 18px;border:0"><p style="font-size:15.5px;color:var(--tx2)">${t(q.l)}</p></div>` : ''}
        <div class="ans">${q.o.map(([lab, act]) => { const pre = mine && i > wi && preAnswer(q.t, S.health) === lab; return `<button data-q="${act}" data-l="${lab}"${pre ? ' class="pre"' : ''}><i></i><span class="al">${t(lab)}${pre ? `<small>${t('fromProfile')}, ${t('preConfirm').toLowerCase()}</small>` : ''}</span></button>`; }).join('')}</div>
        <p class="fine" style="margin-top:auto;padding:26px 0 24px">${t('qFoot')}</p></div>`,
      mount: el => el.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
        if (el.dataset.busy) return; el.dataset.busy = 1;
        b.classList.add('pick'); API.haptic(10);
        const act = b.dataset.q;
        setTimeout(() => {
          if (act === 'stop') API.replace('res', { kind: 'stop', k: p.k }, 'push');
          // "Moi" with something in the profile: the pharmacist first (or the stop an answer from the profile would give)
          else if (q.t === 'qWho' && b.dataset.l === 'aMe' && fl.length) {
            const stop = qs.slice(i + 1).some(x => { const a = preAnswer(x.t, S.health); return a && x.o.find(o => o[0] === a)?.[1] === 'stop'; });
            API.replace('res', stop ? { kind: 'stop', k: p.k } : { kind: 'ask', k: p.k, prof: true }, 'push');
          }
          else API.replace('q', { k: p.k, i: i + 1, ans: [...ans, act], picked: [...(p.picked || []), b.dataset.l] }, 'push');
        }, 280);
      })) };
  },

  /* Results of the questions, and refusals */
  res: p => {
    const k = p.k, x = P[k] || {}, nm = k ? pname(k) : '';
    const R = {
      ok: { g: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 40, 2.2), T: t('okT'), L: t('okL'), b: `<button class="btn w" data-a="checkout" data-v="${k}">${t('continuePay', { p: money(x.price || 0) })}</button>` },
      ask: { g: icon('phone', 38, 1.8), T: t('askT'), X: p.prof ? hflag(k, true) : '', L: p.prof ? t('askL') : `${p.why ? `<b style="color:var(--tx)">${t(p.why)}.</b> ` : ''}${t('askL')}`, b: `<button class="btn w" data-a="push" data-v="call" data-x="${k}">${t('callPh')}</button><button class="btn w ghost" data-a="phs">${t('phNearby')}</button>` },
      stop: { g: icon('info', 40, 1.8), T: t('stopT'), L: t('stopL'), b: `<a class="btn w" href="tel:141">${t('call141')}</a><button class="btn w ghost" data-a="phs">${t('phNearby')}</button>`, sos: true },
      no: { g: icon('cross', 34, 1.8), T: t('noT', { n: nm }), L: t('noL'), b: `<button class="btn w" data-a="push" data-v="call" data-x="${k}">${t('callPh')}</button><button class="btn w ghost" data-a="phs">${t('phNearby')}</button>` },
      yes: { g: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 40, 2.2), T: t('phYes'), L: t('okL'), b: `<button class="btn w" data-a="checkout" data-v="${k}">${t('continuePay', { p: money(x.price || 0) })}</button>` },
      advice: { g: crossIc(34), T: t('adviceT'), L: t('adviceL'), b: `<button class="btn w" data-a="phs">${t('phNearby')}</button><button class="btn w ghost" data-a="tab" data-v="home">${t('backHome')}</button>` }
    }[p.kind] || {};
    if (!DEMO) return resReal(p);
    if (p.kind === 'ok' || p.kind === 'yes') return { html: `${bar()}<div class="res ok">${okView(k, p)}<div class="grow"></div><div class="btns">${R.b}</div></div>`, mount: barScroll };
    return { html: `${bar()}<div class="res reveal"><div class="glyph">${R.g || ''}</div><h1 class="ttl">${R.T}</h1><p class="lead">${R.L}</p>${R.X || ''}
      ${R.sos ? `<p class="p" style="margin-top:14px">${t('sosL')}</p>` : ''}<div class="grow"></div><div class="btns">${R.b || ''}</div></div>`, mount: barScroll };
  },

  /* Pharmacist call (demo: the person filming chooses the answer) */
  call: p => ({ cls: 'fixed', dark: true, bar: '#171C4D', html: `<div class="call"><p class="k" style="color:rgba(255,255,255,.6)">${t('calling')}</p>
      <div class="av">${crossIc(44)}</div><h1 class="ttl m" style="color:#fff">${t('phOfMachine')} ${tag()}</h1><p class="k" style="color:rgba(255,255,255,.6);margin-top:8px" data-st>${t('connecting')}</p>
      <div class="wave" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="animation-delay:${(i * 0.07).toFixed(2)}s"></i>`).join('')}</div>
      <div class="ce"><p class="k" style="color:rgba(255,255,255,.66);margin-bottom:12px">${t('callDemo')}</p><div class="btns">
        <button class="btn" style="background:#fff;color:#0E1133" data-a="replace" data-v="res" data-x='${JSON.stringify({ kind: 'yes', k: p.x })}'>${t('callYes')}</button>
        <button class="btn ghost" style="color:#fff;background:rgba(255,255,255,.1)" data-a="replace" data-v="res" data-x='${JSON.stringify({ kind: 'advice', k: p.x })}'>${t('callNo')}</button>
        <button class="btn ghost" style="color:rgba(255,255,255,.72);background:transparent" data-a="back">${t('endCall')}</button></div></div></div>`,
    mount: el => { const s = el.querySelector('[data-st]'); let n = 0; const tmr = setInterval(() => { n++; s.textContent = `${t('connected')}, 0:${String(n).padStart(2, '0')}`; }, 1000); el._stop = () => clearInterval(tmr); },
    unmount: el => el?._stop?.() }),

  /* Wallet pass: PIN and QR code for the machine */
  pass: () => {
    const o = activeOrder();
    if (!o) return SCR.orders();
    const ready = o.status === 'ready', left = Math.max(0, o.until - Date.now()), x = P[o.k];
    const lf = [t('lfApp'), o.email ? t('lfMail') : '', o.paper ? t('lfPaper') : ''].filter(Boolean).join(', ');
    return { dark: false, html: `${bar(t('passT'))}
      <div class="in reveal" style="padding-top:4px"><p class="k">${t(!ready ? 'preparing' : o.paid ? 'orderReady' : 'heldShort')}</p><h1 class="ttl m" style="margin-top:6px">${!ready ? t('prepT') : t(o.paid ? 'paidT' : 'heldT')}</h1></div>
      <div class="pass-wrap" style="margin-top:22px"><div class="pass" data-tilt>
        <div class="hd">${logo(78)}<span style="font-size:13px;opacity:.7">${t('example')}</span></div>
        <div class="pin"><span>${t('pinL')}</span><b class="num" dir="ltr">${pinFmt(o.pin)}</b></div>
        <div class="meta"><div><i>${t('passProduct')}</i>${pname(o.k)}</div><div><i>${t('passMach')}</i>${street(o.mach)}</div></div>
        <div class="qrz"><div class="qrbox" role="button" tabindex="0" data-a="push" data-v="code" aria-label="${t('codeShow')}">${qrSvg('MEDV-DEMO-' + o.code, 'Q')}</div><div><div class="code num">${money(x.price)}</div><div class="valid">${t(o.paid ? 'paidShort' : 'toPayShort')}</div><div class="valid">${t(o.paid ? 'validFor' : 'heldFor')} <b class="num" data-left>${fmtLeft(left)}</b></div></div></div>
      </div></div>
      ${ready ? '' : `<div class="list" style="margin-top:20px">${['prep1', 'prep2', 'prep3'].map((s, i) => `<div class="row" data-prep="${i}" style="opacity:${i ? .35 : 1}"><span class="ri">${i ? icon('clock', 18) : icon('check', 18, 2.2)}</span><span class="rt"><b>${t(s)}</b></span></div>`).join('')}</div>`}
      <div class="list" style="margin-top:18px;border-top:1px solid var(--line)">
        ${o.paid ? '' : `<div class="row"><span class="ri">${icon(o.pay === 'cash' ? 'cash' : 'card', 20)}</span><span class="rt"><b>${t(o.pay === 'cash' ? 'payAtCash' : 'payAtCard')}</b><span>${t('vmPayL', { p: money(x.price) })}</span></span></div>`}
        <div class="row"><span class="ri">${icon('text', 20)}</span><span class="rt"><b>${t('leafletH')}</b><span>${lf}</span></span></div></div>
      <div class="in" style="margin-top:18px"><p class="p">${t('showQR')}</p><p class="fine" style="margin-top:8px">${t('brightness')} ${t('payFine')}</p></div>
      <div class="in btns" style="margin:22px 0 calc(26px + var(--safe-b))"><button class="btn w" data-a="push" data-v="code" ${ready ? '' : 'disabled'} data-ready>${t('imHere')}</button><button class="btn w ghost" data-a="route" data-v="${o.mach}">${icon('walk', 18, 2)}${t('directions')}</button></div>`,
      mount: el => {
        barScroll(el);
        const card = el.querySelector('[data-tilt]'), lf = el.querySelector('[data-left]');
        const tilt = (x, y) => { card.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`; card.style.setProperty('--sx', `${50 + x * 40}%`); };
        card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); tilt((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5); });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
        const ori = e => { if (e.gamma != null) tilt(Math.max(-1, Math.min(1, e.gamma / 30)) / 2, Math.max(-1, Math.min(1, (e.beta - 40) / 30)) / 2); };
        addEventListener('deviceorientation', ori);
        let k = 0;
        const tick = setInterval(() => {
          lf.textContent = fmtLeft(Math.max(0, o.until - Date.now()));
          if (o.status !== 'ready') {
            k++; const st = k < 3 ? 0 : k < 6 ? 1 : 2;
            el.querySelectorAll('[data-prep]').forEach((r, i) => { r.style.opacity = i <= st ? 1 : .35; r.querySelector('.ri').innerHTML = i < st || (st === 2 && i === 2) ? icon('check', 18, 2.2) : icon('clock', 18); });
            if (st === 2) { o.status = 'ready'; save(); API.haptic([12, 60, 12]); API.sound('ready'); el.querySelector('[data-ready]').disabled = false; API.toast(t('prep3')); }
          }
        }, 1000);
        el._stop = () => { clearInterval(tick); removeEventListener('deviceorientation', ori); };
      },
      unmount: el => el?._stop?.() };
  },

  /* At the machine: scan the code, pay if needed, the lift brings the box down */
  machine: () => {
    const o = activeOrder() || S.orders[0];
    if (!o) return SCR.orders();
    const x = P[o.k], price = money(x.price), lane = o.lane || laneOf(o.k);
    const note = [20, 50, 100, 200].find(n => n >= x.price) || 200, noteS = money(note).replace(/[.,]00/, '');
    return { cls: 'ink fixed', dark: true, html: `<div class="dscr">${bar()}
      <div class="in dhead"><p class="k">${t('machineT')}, ${street(o.mach)} ${tag()}</p><h1 class="ttl m" data-h>${t('vmScanT')}</h1><p class="p" data-l>${t('vmScanL')}</p></div>
      <div class="dstage"><div class="aura" aria-hidden="true"></div>${machineArt({ mach: o.mach, lane, k: o.k })}</div>
      <div class="dfoot">
        <div class="mst" data-st="scan"><div class="mpass"><span class="qrbox">${qrSvg('MEDV-DEMO-' + o.code, 'Q')}</span><span class="mt"><i>${t('pinL')}</i><b class="num" dir="ltr">${pinFmt(o.pin)}</b></span></div><button class="btn w" data-scan>${t('vmScanBtn')}</button></div>
        <div class="mst" data-st="pay" hidden><div class="btns two"><button class="btn" data-pay="card">${icon('nfc', 20, 2)}${t('vmByCard')}</button><button class="btn ghost" data-pay="cash">${icon('cash', 20)}${t('vmByCash')}</button></div><p class="fine">${t('payFine')}</p></div>
        <div class="mst" data-st="lift" hidden><div class="lsteps">${[t('codeOk'), t('vmS2'), t('vmS3')].map((s, i) => `<div class="ls" data-i="${i}"><i></i><span>${s}</span></div>`).join('')}</div></div>
        <div class="mst" data-st="take" hidden><button class="btn w" data-a="replace" data-v="done">${t('gotIt')}</button><button class="link" data-help>${t('wrong')}</button></div>
      </div></div>`,
      mount: el => {
        const vm = el.querySelector('.vm'), scr = el.querySelector('.dscr');
        const swapText = (sel, txt) => { const n = el.querySelector(sel); n.textContent = txt; n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap'); };
        const stage = st => el.querySelectorAll('[data-st]').forEach(n => { n.hidden = n.dataset.st !== st; });
        const head = (h, l) => { if (h) swapText('[data-h]', h); if (l) swapText('[data-l]', l); };
        const live = { on: true };
        const deliver = async () => {
          stage('lift'); head(t('vmLiftT'), t('vmLiftL', { l: lane }));
          const steps = el.querySelectorAll('.ls');
          const mark = i => steps.forEach((n, j) => { n.classList.toggle('on', j === i); n.classList.toggle('done', j < i); });
          mark(0); await wait(500); mark(1);
          await vmDeliver(vm, { paper: o.paper, onDown: () => mark(2) });
          if (!live.on) return;
          steps.forEach(n => { n.classList.remove('on'); n.classList.add('done'); });
          o.status = 'done'; o.doneAt = Date.now(); save();
          API.haptic([20, 40, 30]); API.sound('door'); scr.classList.add('opened');
          await wait(500); head(t('m3T'), t(o.paper ? 'vmTakePaperL' : 'vmTakeL')); stage('take');
        };
        el.querySelector('[data-scan]').addEventListener('click', async e => {
          const b = e.currentTarget; if (b.disabled) return; b.disabled = true; API.haptic(10);
          vmScreen(vm, 'scan'); vm.classList.add('scan'); swapText('[data-l]', t('vmReadingL'));
          await wait(1500); if (!live.on) return;
          vm.classList.remove('scan'); vmScreen(vm, 'ok'); API.haptic([12, 50, 12]); API.sound('ready');
          if (o.paid) return deliver();
          stage('pay'); head(t('vmPayT'), t('vmPayL', { p: price })); vmScreen(vm, 'pay');
        });
        el.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', async () => {
          const card = b.dataset.pay === 'card';
          el.querySelectorAll('[data-pay]').forEach(x => { x.disabled = true; }); API.haptic(8);
          vm.classList.add(card ? 'card' : 'cash'); swapText('[data-l]', card ? t('vmCardL') : t('vmCashL', { n: noteS }));
          await wait(2000); if (!live.on) return;
          vm.classList.remove('card', 'cash'); o.paid = true; o.pay = card ? 'card' : 'cash'; save(); vmScreen(vm, 'ok');
          swapText('[data-l]', card ? t('paidOk') : t('vmChange', { p: money(note - x.price) })); API.haptic([12, 50, 12]); API.sound('pay');
          await wait(1300); if (live.on) deliver();
        }));
        el.querySelector('[data-help]').addEventListener('click', () => helpSheet());
        el._stop = () => { live.on = false; };
      },
      unmount: el => el?._stop?.() };
  },
  door: () => SCR.machine(),

  done: () => ({ html: `${bar()}<div class="res reveal"><div class="glyph" style="background:none">${heartBig()}</div>
      <h1 class="ttl">${t(night() ? 'doneT' : 'doneTday')}</h1><p class="lead">${t('doneL')}</p>${S.orders[0] ? leafletBlock(S.orders[0]) : ''}
      ${S.orders[0] && DOSE[S.orders[0].k] ? `<div class="sec lfbox"><p class="k">${t('yourDoses')}</p><div class="list"><button class="row dgopen" data-a="push" data-v="dose" data-x='${JSON.stringify({ k: S.orders[0].k })}'><span class="ri dgri">${icon('clock', 20)}</span><span class="rt"><b>${t('dgOpen')}</b><span>${t('dgOpenL')}</span></span><span class="rr">${icon('chev', 18)}</span></button></div></div>` : ''}
      <div class="sec" style="margin-top:28px"><p class="k">${t('howWasIt')}</p><div class="rate">${['rate1', 'rate2', 'rate3'].map((r, i) => `<button class="${S.rate === i ? 'on' : ''}" data-rate="${i}">${t(r)}</button>`).join('')}</div></div>
      <div class="sec" style="margin-top:26px;padding:16px 18px;border-radius:20px;background:var(--fill)"><b>${t('worseT')}</b><p class="p" style="margin-top:4px">${t('worseL')}</p></div>
      <div class="grow"></div><div class="btns"><button class="btn w" data-a="tab" data-v="home">${t('backHome')}</button></div></div>`,
    mount: el => { barScroll(el); el.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => { S.rate = +b.dataset.rate; save(); el.querySelectorAll('[data-rate]').forEach(x => x.classList.toggle('on', x === b)); API.haptic(8); })); } }),

  /* Night help: emergency numbers, where you are (only your real position), the nearest real pharmacies, when to see a doctor */
  help: () => {
    const ll = M.here(), live = M.isLive();
    const nums = [['141', 'n141', 'n141L'], ['15', 'n15', 'n15L'], ['0801000180', 'nCapm', 'nCapmL', '0801 000 180']];
    const phRow = x => `<button class="row" data-a="ph" data-v="${x.id}" data-ph="${x.id}"><span class="ri">${crossIc(16)}</span><span class="rt"><b>${esc(x.name)}</b><span>${t('realPh')}${comma()}${t('notPartnerL')}</span></span><span class="tm"><b class="num" style="font-size:17px">${dist(x.m)}</b></span></button>`;
    return { cls: 'ink', dark: true, html: `${bar(t('helpNight'))}
      <div class="in reveal hn"><h1 class="ttl">${t('hnT')}</h1><p class="lead">${t('hnL')}</p>
        <div class="sos">${nums.map(([n, a, b, show]) => `<a class="sosc" href="tel:${n}" aria-label="${t('callN', { n: show || n })}"><span class="rt"><b class="sn num" dir="ltr">${show || n}</b><b>${t(a)}</b><span>${t(b)}</span></span><span class="sc">${icon('phone', 22, 2)}</span></a>`).join('')}</div>
        <section class="sec"><p class="k">${t('hnSay')}</p>${ll
          ? `<div class="whr"><div class="rt"><b data-st>${t('hnFinding')}</b><span class="num" dir="ltr">${ll[1].toFixed(5)}, ${ll[0].toFixed(5)}</span></div><button class="btn sm ghost" data-copy>${icon('copy', 16)}${t('hnCopy')}</button></div>
          <p class="fine" style="margin-top:10px">${live ? t('hnPosLive', { a: dist(Math.max(5, Math.round(M.accuracy() / 5) * 5)) }) : t('hnPosDemo')}</p>`
          : `<div class="whr"><div class="rt"><b>${t('hnNoPos')}</b><span>${t('hnNoPosL')}</span></div><button class="btn sm" data-a="askpos">${t('useMyPos')}</button></div>`}</section>
        <section class="sec"><p class="k">${t('hnNearPh')}</p>${ll ? `<div class="list">${PHARMA.slice(0, 3).map(phRow).join('')}</div>` : ''}<p class="p" style="margin-top:12px">${t('hnDutyDoor')}</p></section>
        <section class="sec"><h2 class="h2">${t('hnDoctor')}</h2><ul class="signs">${['sg1', 'sg2', 'sg3', 'sg4', 'sg5', 'sg6'].map(k => `<li>${t(k)}</li>`).join('')}</ul></section>
        <p class="fine" style="margin:24px 0 calc(30px + var(--safe-b))">${t('hnFine')}</p></div>`,
      mount: el => {
        barScroll(el);
        if (!ll) return;
        let name = '';
        M.streetAt(ll).then(r => { const s = el.querySelector('[data-st]'); if (!s) return; name = r ? esc(lang === 'ar' ? (r.name[1] || r.name[0]) : (r.name[0] || r.name[1])) : ''; s.innerHTML = name ? t('hnNear', { s: `<bdi>${name}</bdi>` }) : t('hnNoStreet'); });
        el.querySelector('[data-copy]').onclick = () => {
          const txt = `${name ? name.replace(/&amp;/g, '&') + ', ' : ''}${ll[1].toFixed(5)}, ${ll[0].toFixed(5)}`;
          (navigator.clipboard?.writeText(txt) || Promise.reject()).then(() => API.toast(t('hnCopied')), () => API.toast(txt));
          API.haptic(8);
        };
      } };
  },

  /* Dose guard: log each dose, see when the next one is possible (official leaflet) */
  dose: p => {
    const k = DOSE[p.k] ? p.k : 'para';
    return { html: `${bar(t('dgT'))}<div class="in reveal dg" data-dg>${doseBody(k)}</div>`, mount: el => { barScroll(el); doseWire(el, k); }, unmount: el => el?._stop?.() };
  },

  /* Map: real streets, real pharmacies, example machines */
  map: p => ({ tab: 'map', cls: 'clear mapscr', map: 'explore', html: `
      <div class="mapui"><button class="msearch" data-a="push" data-v="search">${icon('search', 20, 2)}<span>${t(DEMO || MACHINES.length ? 'mSearch' : 'rFind')}</span></button>
        <div class="chips" role="group"${MACHINES.length ? '' : ' hidden'}>${[['all', 'fAll'], ['mach', 'fMach'], ['ph', 'fPharm']].map(([v, k]) => `<button data-f="${v}" class="${(p.f || 'all') === v ? 'on' : ''}">${t(k)}</button>`).join('')}</div>
        <div class="fabs"><button class="fab" data-a="locate" aria-label="${t('locate')}">${icon('target', 21)}</button><button class="fab" data-a="pitch" aria-label="${t('view3d')}">3D</button><button class="fab" data-a="north" aria-label="${t('compass')}"><svg class="needle" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 15.5 12h-7z" fill="var(--red)"/><path d="M12 21 8.5 12h7z" fill="currentColor" opacity=".35"/></svg></button></div>
        <span class="credit" data-cr>© OpenStreetMap, Overture</span></div>
      <div class="msheet" data-sheet><div class="mh"><div class="grab"></div></div><div class="mb"></div></div>`,
    mount: (el) => mapScreen(el, p), unmount: el => el?._unmount?.() }),

  /* Orders */
  /* The real app's third tab: each medicine with dose rules (official leaflets), and where each one stands */
  doses: () => {
    const row = k => {
      const has = S.dose?.[k]?.log?.length, st = has ? doseOf(k) : null, live = st && st.log.length;
      const who = live && st.g.fam && st.g.fam !== 'me' ? (S.family || []).find(f => f.id === st.g.fam)?.name : '';
      const s = !live ? t('dsNone') : st.ok ? t('dgNow') : t('dgWait', { h: `<span class="num">${hhmm(new Date(st.next))}</span>` });
      return `<button class="row" data-a="push" data-v="dose" data-x='${JSON.stringify({ k })}'><span class="th">${thumb(k)}</span><span class="rt"><b>${pname(k)}</b><span>${s}${who ? `, <bdi>${esc(who)}</bdi>` : ''}</span></span>${live ? `<span class="ri dgri${st.ok ? ' ok' : ''}">${icon(st.ok ? 'check' : 'clock', 18, 2)}</span>` : `<span class="rr">${icon('chev', 18)}</span>`}</button>`;
    };
    return { tab: 'doses', html: `<div class="in reveal" style="padding-top:26px"><p class="k">${t('dgT')}</p><h1 class="ttl">${t('tabDoses')}</h1><p class="lead">${t('dsL')}</p></div>
      <div class="sec"><div class="list" style="border-top:1px solid var(--line)">${Object.keys(DOSE).map(row).join('')}</div></div>
      <div class="in sec"><p class="fine">${t('dsFine')}</p></div>` };
  },

  orders: () => {
    const o = activeOrder(), past = S.orders.filter(x => x !== o);
    return { tab: 'orders', html: `<div class="in reveal" style="padding-top:26px"><p class="k">${t('meL')}</p><h1 class="ttl">${t('tabBoxes')}</h1></div>
      ${o ? `<div class="sec"><div class="sech"><h2 class="h2">${t('activeT')}</h2></div><div class="pass-wrap"><button class="pass" style="width:100%;text-align:start;animation:none" data-a="push" data-v="pass">
        <div class="hd">${logo(70)}<span style="font-size:13px;opacity:.7">${t(o.status !== 'ready' ? 'preparing' : o.paid ? 'orderReady' : 'heldShort')}</span>${holdLeft(o)}</div>
        <div class="pin"><span>${t('pinL')}</span><b class="num" dir="ltr">${pinFmt(o.pin)}</b></div><div class="meta"><div><i>${t('passProduct')}</i>${pname(o.k)}</div><div><i>${t('passMach')}</i>${street(o.mach)}</div></div></button></div></div>`
      : `<div class="empty reveal">${pack('para', 180)}<h2 class="h2">${t('noBox')}</h2><p class="p" style="margin-top:6px">${t('noBoxL')}</p><button class="btn" style="margin-top:20px" data-a="tab" data-v="home">${t('findMedicine')}</button></div>`}
      ${doseRow('row') ? `<div class="sec"><div class="list" style="border-top:1px solid var(--line)">${doseRow('row')}</div></div>` : ''}
      <div class="sec"><div class="sech"><h2 class="h2">${t('historyT')}</h2></div><div class="list">
        ${past.map(x => DOSE[x.k] ? `<button class="row" data-a="push" data-v="dose" data-x='${JSON.stringify({ k: x.k })}'><span class="th">${thumb(x.k)}</span><span class="rt"><b>${pname(x.k)}</b><span>${new Date(x.at).toLocaleDateString(lang === 'ar' ? 'ar-MA' : lang)}, ${street(x.mach)}</span><span class="dgl">${t('dgT')}</span></span><span class="rr num">${money(P[x.k].price)}</span></button>`
          : `<div class="row"><span class="th">${thumb(x.k)}</span><span class="rt"><b>${pname(x.k)}</b><span>${new Date(x.at).toLocaleDateString(lang === 'ar' ? 'ar-MA' : lang)}, ${street(x.mach)}</span></span><span class="rr num">${money(P[x.k].price)}</span></div>`).join('')}
        ${[['vitc', 'b', 3], ['plaster', 'a', 12]].map(([k, m, d]) => `<div class="row"><span class="th">${thumb(k)}</span><span class="rt"><b>${pname(k)}</b><span>${new Date(Date.now() - d * 864e5).toLocaleDateString(lang === 'ar' ? 'ar-MA' : lang, { day: 'numeric', month: 'long' })}, ${street(m)}</span></span><span class="rr num">${money(P[k].price)}</span></div>`).join('')}
      </div><div class="in"><p class="fine">${t('sampleHist')}</p></div></div>` };
  },

  /* Profile and settings */
  /* Search: understands brand names, Arabic and Darija; real voice search through the phone's speech service */
  search: p => {
    let stop = null;
    return { html: `<div class="bar sbar" data-bar><button class="ib" data-a="back" aria-label="${t('back')}">${icon('back', 20, 2)}</button>
        <label class="srch">${icon('search', 18, 2)}<input type="search" enterkeyhint="search" placeholder="${t('searchShort')}" value="${esc(p.q || '')}" aria-label="${t('searchPh2')}"></label>
        <button class="ib mic" data-voice aria-label="${t('voiceSearch')}" aria-pressed="false"${canListen() ? '' : ' hidden'}>${icon('mic', 19)}</button></div>
      ${p.demo ? `<p class="vdemo">${icon('mic', 16, 2)}<span>${t('voiceDemoL')}</span></p>` : ''}<div data-res></div>`,
    mount: el => {
      barScroll(el);
      const inp = el.querySelector('input'), out = el.querySelector('[data-res]'), sbar = el.querySelector('.sbar'), mic = el.querySelector('[data-voice]');
      const noRow = (k, sub) => `<button class="row" data-a="push" data-v="res" data-x='${JSON.stringify({ kind: 'no', k })}'><span class="ri">${icon('cross', 18)}</span><span class="rt"><b>${pname(k)}</b><span>${t(sub)}</span></span><span class="rr">${icon('chev', 18)}</span></button>`;
      let on = false;
      const draw = () => {
        const q = inp.value.trim();
        if (!q) {
          out.innerHTML = `<p class="shint" aria-live="polite">${t(on ? 'voiceSay' : 'searchHint')}</p><div class="sec" style="margin-top:24px"><div class="sech"><h2 class="h2">${t(DEMO ? 'inMachines' : 'rSimpleT')}</h2></div><div class="list">${Object.keys(P).filter(k => P[k].lv !== 'no').map(prodRow).join('')}</div></div>
            <div class="sec"><div class="sech"><h2 class="h2">${t('notInMachine')}</h2></div><div class="list">${['ibu', 'antibio', 'codeine'].map(k => noRow(k, 'notInListL')).join('')}</div></div>`;
          return;
        }
        const f = find(q), syms = f.syms.map(id => SYM.find(s => s.id === id));
        out.innerHTML = (syms.length ? `<div class="list" style="margin-top:8px">${syms.map(s => `<button class="row" data-a="push" data-v="sym" data-x="${s.id}"><span class="ri">${sv(SYMIC[s.id], 20)}</span><span class="rt"><b>${t(s.k)}</b></span><span class="rr">${icon('chev', 18)}</span></button>`).join('')}</div>` : '')
          + (f.prods.length ? `<div class="sec" style="margin-top:18px"><div class="sech"><h2 class="h2">${t('results')}</h2></div><div class="list">${f.prods.map(prodRow).join('')}</div></div>` : '')
          + (f.no.length ? `<div class="sec" style="margin-top:18px"><div class="list">${f.no.map(k => noRow(k, 'notInList')).join('')}</div></div>` : '')
          || `<div class="empty"><p class="p">${t('noResult')}</p></div>`;
      };
      inp.addEventListener('input', draw); draw();
      if (!p.demo) setTimeout(() => { if (!stop) inp.focus({ preventScroll: true }); }, 420);
      const ph = inp.placeholder;
      const setOn = v => {
        on = v; const h = out.querySelector('.shint'); if (h) h.textContent = t(on ? 'voiceSay' : 'searchHint');
        sbar.classList.toggle('listening', on); mic.setAttribute('aria-pressed', String(on));
        mic.setAttribute('aria-label', t(on ? 'voiceStop' : 'voiceSearch')); inp.placeholder = on ? t('listening') : ph;
      };
      const start = () => {
        if (stop) { stop(); return; }
        inp.blur(); inp.value = ''; draw(); setOn(true); API.haptic(8);
        let err = null, mine = false;
        const halt = listen({ lang: VOICE_LANG[lang] || 'fr-FR',
          onText: (text, fin) => { inp.value = text; draw(); if (fin) API.haptic(6); },
          onError: code => { err = code; },
          onEnd: () => {
            stop = null; setOn(false);
            if (err === 'not-allowed' || err === 'service-not-allowed') API.toast(t('micDenied'));
            else if (err === 'network') API.toast(t('micNet'));
            else if (err && err !== 'aborted' && err !== 'no-speech') API.toast(t('micFail'));
            else if (!inp.value.trim() && !mine) API.toast(t('micNoSpeech'));
          } });
        stop = () => { mine = true; halt(); };
      };
      mic.addEventListener('click', () => {
        if (S.voiceOk || stop) { start(); return; }
        // Before the first use: say who turns the voice into text
        API.modal(`<div class="grab" style="margin-top:2px"></div><div class="locask"><span class="li mic">${icon('mic', 26)}</span><h2 class="h2">${t('voiceSearch')}</h2><p class="p">${t('voiceNote')}</p>
          <div class="btns"><button class="btn w" data-voiceok>${t('voiceGo')}</button><button class="btn w ghost" data-no>${t('notNow')}</button></div></div>`, card => {
          card.querySelector('[data-no]').onclick = () => API.closeModal();
          card.querySelector('[data-voiceok]').onclick = () => { S.voiceOk = true; save(); API.closeModal(); start(); };
        });
      });
    },
    unmount: () => { stop?.(); } };
  },

  credits: () => ({ html: `${bar(t('creditsT'))}<div class="in reveal"><h1 class="ttl">${t('creditsT')}</h1>
      <div class="blk"><h3>${t('crPacks')}</h3><p class="p">${t('crPacksL')}</p></div>
      <div class="blk"><h3>${t('crMed')}</h3><p class="p">${t('crMedL')}</p>
        <p class="fine" style="margin-top:8px"><a class="link" href="https://base-donnees-publique.medicaments.gouv.fr/" target="_blank" rel="noopener">ANSM</a>, <a class="link" href="${PRICE_SRC}" target="_blank" rel="noopener">AMMPS</a></p></div>
      <div class="blk"><h3>${t('crMap')}</h3><p class="p">${t('crMapL')} ${t('bldNote')}</p>
        <p class="fine" style="margin-top:8px"><a class="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, <a class="link" href="https://overturemaps.org" target="_blank" rel="noopener">Overture Maps</a></p></div>
      <div class="blk"><h3>${t('crEngine')}</h3><p class="p">${t('crEngineL')}</p></div>
      <div class="blk"><h3>${t('crFont')}</h3><p class="p">${t('crFontL')}</p></div>
      <div class="blk"><h3>${t('crArt')}</h3><p class="p">${t('crArtL')}</p></div></div>`, mount: barScroll }),

  faq: () => ({ html: `${bar(t('faqT'))}<div class="in reveal"><h1 class="ttl">${t('faqT')}</h1>${(DEMO ? [1, 2, 3, 4, 5] : [1, 6, 2, 3, 4, 5]).map(i => {
    const real = !DEMO && [1, 3, 6].includes(i); // the real app answers these without the in-app purchase
    return `<div class="blk"><h3 style="font-size:17px;color:var(--tx);font-weight:600">${t((i === 6 ? 'rf' : 'f') + i + 'q')}</h3><p class="p">${t((real ? 'rf' : 'f') + i + 'a')}</p></div>`;
  }).join('')}</div>`, mount: barScroll }),
  privacy: () => ({ html: `${bar(t('privacy'))}<div class="in reveal"><h1 class="ttl">${t('privacy')}</h1><p class="lead">${t(DEMO ? 'privL' : 'rPrivL')}</p><div class="blk"><ul>${(DEMO ? [1, 2, 3, 6, 4, 5] : [6, 7, 1, 2, 3, 4, 5]).map(i => `<li>${t((i === 7 ? 'rPriv' : 'priv') + i)}</li>`).join('')}</ul></div>
      ${DEMO ? '' : `<a class="row" href="privacy.html#${lang}" target="_blank" rel="noopener" style="margin-top:8px"><span class="ri">${icon('shield', 20)}</span><span class="rt"><b>${t('rPrivFull')}</b></span><span class="rr">${icon('ext', 18)}</span></a>`}</div>`, mount: barScroll }),
  about: () => ({ html: `${bar(t('about'))}<div class="in reveal" style="padding-top:10px">${logo(140)}<h1 class="ttl" style="margin-top:24px">${t('ob1T')}</h1><p class="lead">${t(DEMO ? 'aboutL' : 'rAboutL')}</p><p class="fine" style="margin-top:20px">${t(DEMO ? 'wnote' : 'rAboutNote')}</p></div>`, mount: barScroll })
};

/* ---------- Checkout (sheet over the page): machine, three ways to pay, three ways to get the leaflet ---------- */
const OKSVG = '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="44"/><path d="m31 51 13 13 26-28"/></svg>';
export function checkout(k, mach) {
  const x = P[k];
  if (!bestMach(k)) { API.toast(t('outEverywhere')); return; }
  let m = mach && stockOf(k, mach) > 0 ? mach : bestMach(k), pay = ['app', 'card', 'cash'].includes(S.pay) ? S.pay : 'app';
  let mail = !!S.lfMail, paper = S.lfPaper !== false, email = S.email || '';
  const ok = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const avail = () => M.nearest(MACHINES).filter(id => stockOf(k, id) > 0).slice(0, 5);
  const opt = (v, ic, a, b) => `<button class="opt${pay === v ? ' on' : ''}" data-pay="${v}" role="radio" aria-checked="${pay === v}"><span class="oi">${ic}</span><span class="rt"><b>${a}</b><span>${b}</span></span><i class="rd" aria-hidden="true"></i></button>`;
  const chip = (key, on, label, locked) => `<button class="lfc${on ? ' on' : ''}" data-lf="${key}" role="checkbox" aria-checked="${on}"${locked ? ' aria-disabled="true"' : ''}><span class="cbx">${tick(13)}</span>${label}</button>`;
  const html = () => `<div class="grab" style="margin-top:2px"></div>
    <div class="co-hd"><h2 class="h2">${t('orderT')}</h2><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>
    <div class="co-row"><span class="th co-th">${thumb(k)}</span><span class="rt"><b>${pname(k)}</b><span>${L(x.sub)}</span></span><b class="num co-pr">${money(x.price)}</b></div>
    <button class="co-row" data-mach style="width:100%"><span class="ri">${heart(20)}</span><span class="rt"><b>${where(m)}</b><span>${walkTxt(m)}, ${t('inStock', { n: stockOf(k, m) })}</span></span>${avail().length > 1 ? `<span class="co-ch">${t('changeMach')}</span>` : ''}</button>
    <p class="fine co-hold">${icon('lock', 15)}<span>${t('holdL', { l: laneOf(k) })}</span></p>
    <p class="k co-k">${t('payH')}</p>
    <div class="opts" role="radiogroup" aria-label="${t('payH')}">${opt('app', '<span class="cardmini"></span>', t('payInApp'), t('cardEnding'))}${opt('card', icon('nfc', 22, 1.9), t('payAtCard'), t('payAtCardL'))}${opt('cash', icon('cash', 22), t('payAtCash'), t('payAtCashL'))}</div>
    <p class="k co-k">${t('leafletH')}</p>
    <div class="lfcs" role="group" aria-label="${t('leafletH')}">${chip('app', true, t('lfApp'), true)}${chip('mail', mail, t('lfMail'))}${chip('paper', paper, t('lfPaper'))}</div>
    ${mail ? `<label class="co-mail${email && !ok() ? ' bad' : ''}">${icon('mail', 19)}<input type="email" inputmode="email" autocomplete="email" placeholder="${t('emailPh')}" value="${esc(email)}" aria-label="${t('emailPh')}"></label><p class="fine co-mn" data-mn>${email && !ok() ? t('emailBad') : t('emailNote')}</p>` : `<p class="fine co-mn">${t('lfHint')}</p>`}
    <div class="co-foot"><div class="co-tot"><span class="k">${t('total')}</span><span class="big num">${money(x.price)}</span></div>
      <button class="btn w" data-go>${pay === 'app' ? t('pay', { p: money(x.price) }) : t('reserveBtn')}</button>
      <p class="fine" style="margin-top:10px;text-align:center">${pay === 'app' ? t('payFine') : t('reserveFine')}</p></div>`;
  API.modal(html(), card => {
    const redraw = () => { const y = card.scrollTop; card.innerHTML = html(); wire(); card.scrollTop = y; };
    const wire = () => {
      card.querySelector('[data-close]').onclick = () => API.closeModal();
      card.querySelector('[data-mach]').onclick = () => { const av = avail(); if (av.length < 2) return; m = av[(av.indexOf(m) + 1) % av.length]; redraw(); API.haptic(6); };
      card.querySelectorAll('[data-pay]').forEach(b => { b.onclick = () => { pay = b.dataset.pay; redraw(); API.haptic(6); }; });
      card.querySelectorAll('[data-lf]').forEach(b => { b.onclick = () => {
        const f = b.dataset.lf; if (f === 'app') return;
        if (f === 'mail') mail = !mail; else paper = !paper;
        redraw(); API.haptic(6); if (f === 'mail' && mail && !email) setTimeout(() => card.querySelector('input')?.focus(), 80);
      }; });
      const inp = card.querySelector('input');
      if (inp) inp.oninput = () => { email = inp.value; const bad = !!email && !ok(); card.querySelector('.co-mail').classList.toggle('bad', bad); card.querySelector('[data-mn]').textContent = bad ? t('emailBad') : t('emailNote'); };
      card.querySelector('[data-go]').onclick = e => {
        if (mail && !ok()) { card.querySelector('.co-mail')?.classList.add('bad'); card.querySelector('[data-mn]').textContent = t('emailBad'); card.querySelector('input')?.focus(); API.haptic([10, 40, 10]); return; }
        S.pay = pay; S.lfMail = mail; S.lfPaper = paper; if (mail) S.email = email.trim(); save();
        const b = e.currentTarget, app = pay === 'app'; b.innerHTML = `<span class="sp"></span>${t(app ? 'paying' : 'reserving')}`; b.disabled = true; API.haptic(10);
        setTimeout(() => {
          card.innerHTML = `<div class="payok">${OKSVG}<h2 class="h2" style="margin-top:16px">${t(app ? 'paidOk' : 'reservedOk')}</h2><p class="p num" style="margin-top:4px">${app ? money(x.price) : t(pay === 'cash' ? 'payAtCash' : 'payAtCard')}</p></div>`;
          API.haptic([14, 70, 20]); API.sound('pay');
          const code = Array.from({ length: 6 }, () => 'ACDEFHJKMNPRTUVWXY34679'[Math.floor(Math.random() * 23)]).join('');
          const pin = String(100000 + Math.floor(Math.random() * 900000));
          S.orders.unshift({ k, mach: m, lane: laneOf(k), code, pin, pay, paid: app, email: mail ? S.email : '', paper, at: Date.now(), until: Date.now() + 30 * 60000, status: night() ? 'ready' : 'prep' });
          S.orders = S.orders.slice(0, 6); save();
          setTimeout(() => { API.closeModal(true); API.go('pass', {}, 'up'); }, 1300);
        }, 1150);
      };
    };
    wire();
  });
}

/* ---------- When something goes wrong at the machine ---------- */
function helpSheet() {
  API.modal(`<div class="grab" style="margin-top:2px"></div><div class="co-hd"><h2 class="h2">${t('helpT')}</h2><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>
    <p class="p" style="margin:2px 0 14px">${t('helpL')}</p>
    <div class="opts" role="radiogroup">${['h1', 'h2', 'h3'].map((h, i) => `<button class="opt${i ? '' : ' on'}" data-h="${h}" role="radio" aria-checked="${!i}"><span class="rt"><b>${t(h)}</b></span><i class="rd" aria-hidden="true"></i></button>`).join('')}</div>
    <button class="btn w" data-send style="margin-top:18px">${t('helpSend')}</button><p class="fine" style="margin-top:10px;text-align:center">${t('payFine')}</p>`, card => {
    card.querySelector('[data-close]').onclick = () => API.closeModal();
    card.querySelectorAll('[data-h]').forEach(b => { b.onclick = () => { card.querySelectorAll('[data-h]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); API.haptic(6); }; });
    card.querySelector('[data-send]').onclick = () => { card.innerHTML = `<div class="payok">${OKSVG}<h2 class="h2" style="margin-top:16px">${t('helpSentT')}</h2><p class="p" style="margin-top:6px">${t('helpSentL')}</p></div>`; API.haptic([12, 50, 12]); setTimeout(() => API.closeModal(), 2400); };
  });
}

/* ---------- The leaflet: in the app, by email (the person's own email app), printed by the machine ---------- */
function leafletText(k) {
  const x = P[k], lf = LEAF[k] || { gen: true, use: x.for }, li = a => (a || []).map(i => `- ${L(i)}`);
  const sec = (h, lines) => lines.length ? ['', h, ...lines] : [];
  return [t('mailIntro'), '', pname(k), L(x.sub), ...(lf.act ? [L(lf.act)] : []),
    ...(lf.card ? ['', ...lf.card.map(([v, l]) => `${L(v)} ${L(l)}`)] : []),
    ...sec(t('whatFor'), [L(lf.use)]), ...sec(t('lfHow'), li(lf.how)), ...sec(t('lfNever'), li(lf.never)),
    ...sec(t(lf.gen ? 'lfCare' : 'lfAsk'), li(lf.ask)), ...sec(t('lfPreg'), lf.preg ? [L(lf.preg)] : []), ...sec(t('lfStop'), li(lf.stop)),
    ...sec(t('lfKeep'), lf.keep ? [L(lf.keep)] : []), '',
    (lf.gen ? t('lfGen') : t('lfSrc', { r: lf.ref, d: lf.date })) + (lf.url ? ' ' + lf.url : ''), t('lfBox'), '', t('payFine')].join('\n');
}
// The dose at a glance: the key numbers of the official leaflet
// What the profile says about this product, in ink (never red): the reasons, then what happens
function hflag(k, res) {
  const fl = flags(k, S.health);
  if (!fl.length) return '';
  return `<div class="hflag${res ? ' r' : ''}"><p class="hk"><span class="hi">${icon('me', 16, 2.2)}</span><b>${t('fromProfile')}</b></p><ul>${fl.map(f => `<li>${L(f.text)}</li>`).join('')}</ul>${res ? '' : `<p class="p">${t('flagL')}</p>`}</div>`;
}
function doseCard(lf) {
  return lf.card ? `<div class="dose n${lf.card.length}">${lf.card.map(([v, l]) => `<div><b class="num">${L(v)}</b><span>${L(l)}</span></div>`).join('')}</div>` : '';
}
const mailtoLeaflet = o => `mailto:${String(o.email).replace(/[^\w.@+-]/g, '')}?subject=${encodeURIComponent(t('mailSubject', { n: pname(o.k) }))}&body=${encodeURIComponent(leafletText(o.k))}`;
function leafletBlock(o) {
  return `<div class="sec lfbox"><p class="k">${t('yourLeaflet')}</p><div class="list">
    <button class="row" data-a="push" data-v="leaflet" data-x='${JSON.stringify({ k: o.k })}'><span class="ri">${icon('text', 20)}</span><span class="rt"><b>${t('readLeaflet')}</b><span>${t('lfAppL')}</span></span><span class="rr">${icon('chev', 18)}</span></button>
    ${o.email ? `<a class="row" href="${mailtoLeaflet(o)}"><span class="ri">${icon('mail', 20)}</span><span class="rt"><b>${t('mailLeaflet', { e: `<bdi>${esc(o.email)}</bdi>` })}</b><span>${t('mailLeafletL')}</span></span><span class="rr">${icon('ext', 16)}</span></a>` : ''}
    ${o.paper && o.status === 'done' ? `<div class="row"><span class="ri">${icon('print', 20)}</span><span class="rt"><b>${t('paperDone')}</b><span>${t('paperDoneL')}</span></span></div>` : ''}</div></div>`;
}

/* ---------- Map screen controller ---------- */
function statsHtml(id) {
  const x = PLACES[id], open = DEMO ? `<div><b>${t('openNow')}</b><span>${night() ? t('open24') : t('day')}</span></div>` : x.hours === '24h' ? `<div><b>${t('h24')}</b><span>${t('hoursL')}</span></div>` : '';
  if (x.m == null) { const w = TOWNS.find(q => q.id === M.townOf(id)); return `<div class="stats" data-stats style="grid-template-columns:1fr 1fr"><div><b>${esc(lang === 'ar' ? w.ar : w.fr)}</b><span>${t('townL')}</span></div>${open}</div>`; }
  return x.far ? `<div class="stats" data-stats style="grid-template-columns:1fr 1fr"><div><b class="num">${line(id)}</b><span>${t('lineL')}</span></div>${open}</div>`
    : `<div class="stats" data-stats><div><b class="num">${x.walk} ${t('min')}</b><span>${t('walkMin')}</span></div><div><b class="num">${dist(x.m)}</b><span>${t('distL')}</span></div>${open}</div>`;
}
// Where the distances start from: nothing yet (a button to use the position), the real position with its precision, or the presentation's example
function posCard() {
  const live = M.isLive(), known = M.known(), err = M.posError();
  if (!known) {
    if (M.locating()) return `<div class="poscard posrow"><span class="dpulse" aria-hidden="true"><i></i></span><div class="rt"><b>${t('posSearching')}</b><span>${t('posSearchingL')}</span></div></div>`;
    return `<div class="poscard posrow"><i class="pdot" aria-hidden="true"></i><div class="rt"><b>${t(err ? 'posNoT' : 'hnNoPos')}</b><span>${t(err === 'denied' ? 'posDeniedL' : err ? 'posNoneL' : 'posUnusedL')}</span>
      ${M.isSketch() ? '' : `<button class="btn sm" data-a="askpos">${icon('target', 18, 2)}${t(err ? 'retry' : 'useMyPos')}</button>`}</div></div>`;
  }
  if (!live) return `<div class="poscard posrow"><i class="pdot" aria-hidden="true"></i><div class="rt"><b>${t('posDemo')}</b><span>${t('posDemoL')}</span>
    ${M.isSketch() ? '' : `<button class="btn sm" data-pos>${t('useMyPos')}</button>`}</div></div>`;
  const acc = Math.max(5, Math.round(M.accuracy() / 5) * 5), rough = M.accuracy() > M.GOOD_ACC, out = !M.inRegion(M.here());
  return `<div class="poscard posrow live${rough ? ' rough' : ''}"><i class="pdot" aria-hidden="true"></i><div class="rt"><b>${t('posLive')}</b><span data-acc>${out ? t('locOut') : rough ? `<bdi>±${dist(acc)}</bdi>. ${t('posRough')}` : t('posAcc', { m: `<bdi>±${dist(acc)}</bdi>` })}</span>
    <button class="btn sm ghost" data-pos>${t(M.example() ? 'backDemo' : 'posStop')}</button></div></div>`;
}
// Machines and pharmacies to list: those of the chosen town first, then by distance from you (or from the town, or Casablanca)
function listed(town, n) {
  const ref = M.here() || TOWNS.find(w => w.id === (town || 'casablanca'))?.c || TOWNS[0].c;
  const by = ll => (a, b) => M.meters(ll, M.placeLL(a)) - M.meters(ll, M.placeLL(b));
  const inTown = town ? M.machinesIn(town).sort(by(ref)) : [];
  const ms = [...inTown, ...MACHINES.filter(m => !inTown.includes(m)).sort(by(ref))].slice(0, Math.max(n, Math.min(inTown.length, 10)));
  const near = town ? TOWNS.find(w => w.id === town).c : ref;
  const ph = PHARMA.slice().sort((a, b) => M.meters(near, [a.lon, a.lat]) - M.meters(near, [b.lon, b.lat])).slice(0, 8);
  return { ms, ph };
}
function mapScreen(el, p) {
  const sh = el.querySelector('[data-sheet]'), mb = sh.querySelector('.mb'), ui = el.querySelector('.mapui');
  const H = () => el.clientHeight;
  let view = { v: 'list', f: p.f || 'all', town: p.town }, run = null, lastPad = { top: 120, bottom: 176, left: 0, right: 0 };
  const tabsEl = document.getElementById('tabs'), CLEAR = 92;
  const peekTo = (sel, extra = 0) => { let r = mb.querySelector(sel); if (!r) return 0; let y = r.offsetHeight; while (r && r !== sh) { y += r.offsetTop; r = r.offsetParent; } return r ? Math.round(y + extra) : 0; };
  const DET = {
    list: () => [Math.max(230, peekTo('.list .row', CLEAR + 4)), Math.round(H() * 0.52), sh.offsetHeight],
    place: () => [Math.max(200, peekTo('.btns', 18)), Math.round(H() * 0.6), sh.offsetHeight],
    route: () => [Math.max(200, peekTo('.btns', 18)), Math.round(H() * 0.52), sh.offsetHeight],
    nav: () => [Math.max(132, peekTo('.navbot', 22))] };
  const sheet = makeSheet(sh, () => DET[view.v](), (i, h) => {
    lastPad = { top: view.v === 'nav' ? 150 : 120, bottom: Math.round(Math.min(h, H() * 0.6)), left: 0, right: 0 }; M.pad(lastPad, 400);
    el.querySelector('.fabs').style.opacity = h > H() * 0.62 ? 0 : 1;
    el.querySelector('[data-cr]').style.bottom = `${Math.min(h, H() * 0.62) + 10}px`;
  });
  const show = (v, snap = 1) => {
    if (['nav', 'arrived'].includes(view.v) && v.v !== 'nav') { M.stopNav(); run = null; el.querySelector('.navtop')?.remove(); el.querySelectorAll('.sim').forEach(x => x.remove()); ui.querySelector('.msearch').style.display = ''; ui.querySelector('.chips').style.display = ''; }
    view = v; mb.innerHTML = `<div class="mv">${VIEWS[v.v](v)}</div>`; mb.scrollTop = 0;
    const focus = v.v !== 'list'; tabsEl?.classList.toggle('hide', focus); sh.classList.toggle('solo', focus);
    p.place = v.v === 'place' ? v.id : undefined; p.route = v.v === 'route' ? v.id : undefined; p.ph = v.v === 'ph' ? v.id : undefined; if (v.v === 'list') { p.f = v.f; p.town = v.town; }
    sheet.set(Math.min(snap, DET[v.v]().length - 1));
    M.select(v.id && !PHARMA.find(x => x.id === v.id) ? v.id : null);
    API.syncBack?.();
  };
  const VIEWS = {
    list: v => {
      const f = v.f, live = M.isLive(), tw = v.town && TOWNS.find(w => w.id === v.town);
      const { ms: all, ph } = listed(v.town, f === 'mach' ? 10 : 4), ms = f === 'ph' ? [] : all;
      const towns = [['region', t('regionAll')], ...TOWNS.map(w => [w.id, esc(lang === 'ar' ? w.ar : w.fr)])];
      const title = tw ? esc(lang === 'ar' ? tw.ar : tw.fr) : M.known() ? t('nearbyT') : t(DEMO || MACHINES.length ? 'discMachT' : 'rMapPhT');
      return `<div class="in"><div class="nh"><h2 class="h2">${title}</h2><button class="poschip${live ? ' live' : ''}" data-chip><i class="pdot" aria-hidden="true"></i>${t('locate')}</button></div>${posCard()}</div>
        <div class="list" style="margin-top:6px">${ms.map(machRow).join('')}
        ${f === 'all' || f === 'ph' ? ph.map(x => `<button class="row" data-ph="${x.id}"><span class="ri">${crossIc(16)}</span><span class="rt"><b>${esc(x.name)}</b><span>${t('realPh')}${comma()}${t('notPartnerL')}</span></span>${x.m == null ? `<span class="rr">${icon('chev', 18)}</span>` : `<span class="tm"><b class="num" style="font-size:17px">${dist(x.m)}</b></span>`}</button>`).join('') : ''}</div>
        ${M.isSketch() ? '' : `<div class="in towns"><h3 class="h2" style="font-size:19px">${t('regionT')}</h3><div class="tw">${towns.map(([id, n]) => `<button data-town="${id}">${n}</button>`).join('')}</div><p class="fine">${t(DEMO ? 'regionL' : 'rRegionL')}</p></div>`}
        <div class="in" style="margin-top:14px"><p class="fine">${DEMO ? `${t('exampleNote')} ` : ''}${t('phDataL')}</p></div>`;
    },
    place: v => {
      const id = v.id, x = PLACES[id], gm = M.gmaps(x.lat, x.lon, x.far ? 'driving' : 'walking');
      // A real machine lists what its pharmacist chose (no live stock yet); the demo, its example stock
      const prods = DEMO ? Object.keys(P).filter(k => P[k].stock && (stockOf(k, id) > 0 || heldHere(k, id))) : x.sells.filter(k => P[k]);
      return `<div class="in"><div class="pl-h"><div style="min-width:0"><p class="k">${DEMO ? tag() : phOf(id)}</p><h2 class="ttl m" style="margin-top:8px">${t('machineT')}</h2><p class="p" style="margin-top:4px">${where(id)}</p></div><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>
        ${statsHtml(id)}
        ${x.far ? `<p class="p" style="margin-top:16px"><b style="color:var(--tx)">${t('farT')}.</b> ${t('farL', { d: line(id) })}</p><div class="btns" style="margin-top:14px"><a class="btn" href="${gm}" target="_blank" rel="noopener">${t('gmapsGo')}${icon('ext', 16)}</a></div>`
        : x.m == null ? `<div class="btns two" style="margin-top:18px"><button class="btn" data-askroute="${id}">${icon('walk', 18, 2)}${t('directions')}</button><a class="btn ghost" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}</a></div><p class="fine" style="margin-top:10px">${t('posRouteL')}</p>`
        : `<div class="btns two" style="margin-top:18px"><button class="btn" data-route="${id}">${icon('walk', 18, 2)}${t('directions')}</button><a class="btn ghost" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}</a></div>`}
        ${`<div style="margin-top:26px"><div class="mshh"><p class="k">${t('inThisMachine')}</p><button class="link" data-a="push" data-v="mach" data-x="${id}">${t('seeAll')}</button></div><div class="thumbs" style="margin-top:12px">${prods.slice(0, 8).map(k => `<button data-a="product" data-v="${k}"><span class="tb">${thumb(k)}</span>${pname(k)}<em class="num">${t('inStock', { n: stockOf(k, id) })}</em>${heldHere(k, id) ? `<em class="mine">${t('holdT')}</em>` : ''}</button>`).join('')}</div></div>
           ${DEMO ? `<div class="list" style="margin:14px 0 0">${[['lock', 'inPharmacy'], ['clock', 'cooled'], ['card', 'cashless']].map(([ic, k]) => `<div class="row" style="min-height:52px"><span class="ri" style="background:none">${icon(ic, 20)}</span><span class="rt"><b style="font-size:15.5px">${t(k)}</b></span></div>`).join('')}</div>
           <p class="fine">${t('exampleNote')}</p>` : ''}`}</div>`;
    },
    ph: v => {
      const x = PHARMA.find(q => q.id === v.id), d = M.dest(v.id), gm = M.gmaps(x.lat, x.lon, d.far ? 'driving' : 'walking');
      const st = d.m == null ? '' : d.far ? `<div><b class="num">${line(v.id)}</b><span>${t('lineL')}</span></div>` : `<div><b class="num">${d.walk} ${t('min')}</b><span>${t('walkMin')}</span></div><div><b class="num">${dist(d.m)}</b><span>${t('distL')}</span></div>`;
      return `<div class="in"><div class="pl-h"><div style="min-width:0"><p class="k">${t('realPh')}</p><h2 class="ttl m" style="margin-top:6px">${esc(x.name)}</h2>${x.addr ? `<p class="p" style="margin-top:4px"><bdi>${esc(x.addr)}</bdi></p>` : ''}</div><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>
        <div class="stats" style="grid-template-columns:repeat(${d.m == null ? 1 : d.far ? 2 : 3},1fr)">${st}<div><b>${t('openData')}</b><span>${t('notPartner')}</span></div></div>
        ${d.far ? `<p class="p" style="margin-top:16px"><b style="color:var(--tx)">${t('farT')}.</b> ${t('farL', { d: line(v.id) })}</p><div class="btns" style="margin-top:14px"><a class="btn" href="${gm}" target="_blank" rel="noopener">${t('gmapsGo')}${icon('ext', 16)}</a></div>`
        : d.m == null ? `<div class="btns two" style="margin-top:18px"><button class="btn" data-askroute="${v.id}">${icon('walk', 18, 2)}${t('directions')}</button><a class="btn ghost" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}</a></div><p class="fine" style="margin-top:10px">${t('posRouteL')}</p>`
        : `<div class="btns two" style="margin-top:18px"><button class="btn" data-route="${v.id}">${icon('walk', 18, 2)}${t('directions')}</button><a class="btn ghost" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}</a></div>`}
        <p class="p" style="margin-top:18px">${t('phSheetL')}</p><p class="fine" style="margin-top:10px">${t('phDataL')}</p></div>`;
    },
    route: v => {
      // In the presentation the example walk is a simulation, and its button says so
      const id = v.id, x = PLACES[id], gm = M.gmaps(x.lat, x.lon), demo = M.example() && !M.isLive();
      return `<div class="in"><div class="pl-h"><div><p class="k">${destName(id)}</p><div class="big num" style="margin-top:8px">${x.walk}<small>${t('min')} ${t('walkMin')}</small></div><p class="p" style="margin-top:6px">${dist(x.m)}, ${t('arriveAt', { t: eta(x.walk) })}</p></div><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>
        <div class="btns two" style="margin-top:18px"><button class="btn" data-nav="${id}"${demo ? ` data-sim="${id}"` : ''}>${t(demo ? 'simulate' : 'startWalk')}</button><a class="btn ghost" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}</a></div>
        ${M.example() && M.isLive() ? `<button class="link simlink" data-sim="${id}">${t('simulate')}</button>` : ''}
        <p class="k" style="margin-top:26px">${t('stepsT')}</p><div class="steps">${stepRows(id)}</div><p class="fine" style="margin-top:10px">${t('routeNote')}</p></div>`;
    },
    nav: v => `<div class="in navbot"><div><div class="big num" data-nl>${PLACES[v.id].walk}<small>${t('min')}</small></div><p class="p" data-nd>${dist(PLACES[v.id].m)}</p></div><button class="btn sm" data-endnav>${t('endNav')}</button></div>`,
    arrived: v => {
      if (PLACES[v.id]?.kind === 'p') return `<div class="in"><p class="k">${destName(v.id)}</p><h2 class="ttl m" style="margin-top:6px">${t('arrivedT')}</h2><p class="p" style="margin-top:6px">${t('arrivedPhL')}</p>
        <div class="btns" style="margin-top:18px"><button class="btn w ghost" data-close>${t('close')}</button></div></div>`;
      const o = activeOrder(), mine = o && o.mach === v.id;
      return `<div class="in"><p class="k">${t('machineT')}, ${street(v.id)}</p><h2 class="ttl m" style="margin-top:6px">${t('arrivedT')}</h2><p class="p" style="margin-top:6px">${t('arrivedL')}</p>
        <div class="btns" style="margin-top:18px">${mine ? `<button class="btn w" data-a="push" data-v="code">${t('openMyDoor')}</button>` : `<button class="btn w" data-place="${v.id}">${t('seeProducts')}</button>`}<button class="btn w ghost" data-close>${t('close')}</button></div></div>`;
    }
  };
  DET.ph = DET.place; DET.arrived = () => [Math.max(220, peekTo('.btns', 22))];
  const openPlace = (kind, id) => {
    API.haptic(6);
    if (kind === 'pharmacy') {
      const x = PHARMA.find(q => q.id === id), d = M.dest(id); show({ v: 'ph', id }, 0); M.camera({ center: [x.lon, x.lat], zoom: 17, pitch: 56 }, { duration: 1100, padding: lastPad });
      if (d.est && !d.far) M.ensureRoute(id); // the sheet updates itself (M.onHere)
      return;
    }
    M.clearRoute(); show({ v: 'place', id }, 1); M.camera(M.CAM.place(id), { duration: 1200, padding: lastPad });
    // From your real position the walk is first estimated, then measured on the streets
    if (PLACES[id].est && !PLACES[id].far) M.ensureRoute(id); // the sheet updates itself (M.onHere)
  };
  let routeTok = 0;
  const openRoute = async id => {
    const x = M.dest(id), tok = ++routeTok, kind = x.kind === 'p' ? 'pharmacy' : 'machine', pv = x.kind === 'p' ? 'ph' : 'place';
    if (x.far || x.m == null) return openPlace(kind, id);
    // A rough fix: wait up to FIX_WAIT for a precise one before drawing, and say so
    if (M.isLive() && M.accuracy() > M.GOOD_ACC) {
      if (view.v !== pv || view.id !== id) openPlace(kind, id);
      const go = mb.querySelector('[data-route]');
      if (go) { go.disabled = true; go.innerHTML = `<span class="sp" aria-hidden="true"></span>${t('directions')}`; go.parentElement.insertAdjacentHTML('afterend', `<p class="fine" role="status" style="margin-top:10px">${t('posImproving')}</p>`); }
      const good = await M.waitGood();
      if (tok !== routeTok || !el.isConnected) return;
      if (!good) API.toast(t('posLowUsed'));
    }
    if (!x.route || x.est) {
      const slow = setTimeout(() => API.toast(t('routing')), 300);
      const q = await M.ensureRoute(id); clearTimeout(slow);
      if (tok !== routeTok || !el.isConnected) return;
      if (!q) { API.toast(t('routeNone')); return openPlace(kind, id); }
    }
    show({ v: 'route', id }, 1); M.select(id);
    M.fitRoute(id, lastPad); M.showRoute(id, { delay: 500 });
  };
  const startNav = (id, simulate) => {
    const live = M.isLive() && !simulate;
    API.haptic(12); show({ v: 'nav', id }, 0);
    ui.querySelector('.msearch').style.display = 'none'; ui.querySelector('.chips').style.display = 'none';
    const top = document.createElement('div'); top.className = 'navtop'; top.innerHTML = `<div class="ar">${sv(TURN.go, 30, 2)}</div><div><b class="num" data-d></b><span data-s></span></div>`; ui.appendChild(top);
    const sim = document.createElement('span'); sim.className = 'sim'; sim.textContent = t(live ? 'liveWalk' : 'simWalk'); ui.appendChild(sim);
    const ho = activeOrder();
    if (ho && ho.mach === id) { const hc = document.createElement('span'); hc.className = 'sim simh'; hc.innerHTML = `${t('holdT')} ${holdLeft(ho)}`; ui.appendChild(hc); }
    const x = PLACES[id]; let last = -2;
    run = M.startNav(id, st => {
      if (st.rerouted) { last = -2; API.toast(t('rerouted')); }
      if (st.step !== last) {
        last = st.step; const s = st.step === -1 ? null : x.steps[st.step];
        top.querySelector('.ar').innerHTML = sv(s ? TURN[s.t || 'S'] || TURN.S : TURN.end, 30, 2.2);
        top.querySelector('[data-s]').textContent = s ? stepText(s, id, true) : t(x.kind === 'p' ? 'stepArrivePh' : 'stepArrive');
        API.haptic(8);
      }
      top.querySelector('[data-d]').textContent = dist(Math.max(0, Math.round(st.toNext / 10) * 10));
      const nl = mb.querySelector('[data-nl]'), nd = mb.querySelector('[data-nd]');
      if (nl) nl.innerHTML = `${Math.max(1, Math.ceil(st.left / 75))}<small>${t('min')}</small>`;
      if (nd) nd.textContent = t('navLeft', { d: dist(Math.round(st.left / 10) * 10) });
      if (st.done) {
        top.querySelector('.ar').innerHTML = sv(TURN.end, 30, 2.2); top.querySelector('[data-s]').textContent = t('arrivedT'); top.querySelector('[data-d]').textContent = '';
        API.haptic([20, 50, 20]); API.sound('ready');
        setTimeout(() => { run = null; view = { v: 'arrived', id }; mb.innerHTML = `<div class="mv">${VIEWS.arrived(view)}</div>`; sheet.set(0); API.syncBack?.(); }, 600);
      }
    }, { live });
  };
  // Your real position: asked only after saying what it is for, and kept on this phone
  const askLocate = () => API.askPosition().then(r => {
    if (['live', 'outside'].includes(r) && el.isConnected && view.v === 'list') M.camera(M.CAM.you(), { duration: 1400, padding: lastPad });
  });
  const offHere = M.onHere(() => {
    if (!el.isConnected) return;
    if (view.v === 'list') { const y = mb.scrollTop; mb.innerHTML = `<div class="mv">${VIEWS.list(view)}</div>`; mb.scrollTop = y; }
    else if (view.v === 'place' || view.v === 'ph') { const y = mb.scrollTop; mb.innerHTML = `<div class="mv">${VIEWS[view.v](view)}</div>`; mb.scrollTop = y; }
  });
  // Each new fix: the precision line of the position card
  const offFix = M.onFix(() => { const a = mb.querySelector('.poscard [data-acc]'); if (a && view.v === 'list' && M.isLive()) { const c = mb.querySelector('.poscard'); c.outerHTML = posCard(); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return;
    if (b.dataset.f) { el.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); show({ v: 'list', f: b.dataset.f }, 1); API.haptic(6); M.camera(M.CAM.explore(), { duration: 900 }); return; }
    if (b.dataset.ph) return openPlace('pharmacy', b.dataset.ph);
    if (b.dataset.route) return openRoute(b.dataset.route);
    if (b.dataset.nav) return startNav(b.dataset.nav);
    // Directions before the position is known: ask for it, then the route
    if (b.dataset.askroute) { const id = b.dataset.askroute; return API.askPosition().then(r => { if (r === 'live' && el.isConnected) openRoute(id); }); }
    if (b.dataset.sim) return startNav(b.dataset.sim, true);
    if (b.dataset.chip !== undefined) { if (M.isLive()) M.camera(M.CAM.you(), { duration: 1000, padding: lastPad }); else askLocate(); return; }
    if (b.dataset.pos !== undefined) { if (M.isLive()) { M.useDemo(); M.camera(M.CAM.explore(), { duration: 1200, padding: lastPad }); } else askLocate(); return; }
    if (b.dataset.town) {
      API.haptic(6); const tw = b.dataset.town === 'region' ? undefined : b.dataset.town;
      show({ v: 'list', f: view.f || 'all', town: tw }, sheet.cur); mb.scrollTop = 0;
      M.camera(tw ? M.CAM.town(tw) : M.CAM.region(), { duration: 1800, padding: lastPad }); return;
    }
    if (b.dataset.place) return openPlace('machine', b.dataset.place);
    if (b.dataset.endnav !== undefined) { M.stopNav(); M.clearRoute(); show({ v: 'list', f: 'all' }, 0); M.camera(M.CAM.explore(), { duration: 1000 }); return; }
    if (b.dataset.close !== undefined) { M.clearRoute(); M.stopNav(); show({ v: 'list', f: view.f || 'all' }, 0); M.camera(M.CAM.explore(), { duration: 1000 }); return; }
    const a = b.dataset.a;
    if (a === 'place' && !e.defaultPrevented) { e.stopPropagation(); return openPlace('machine', b.dataset.v); }
    if (a === 'locate') { if (M.isLive()) M.camera(M.CAM.you(), { duration: 1000, padding: lastPad }); else askLocate(); }
    if (a === 'pitch') b.textContent = M.togglePitch() ? '2D' : '3D';
    if (a === 'north') M.north();
  });
  API.onMapPick = pk => { if (view.v === 'nav') return; openPlace(pk.kind, pk.id); };
  API.screenBack = {
    can: () => view.v !== 'list',
    go: () => {
      if (view.v === 'route' && PLACES[view.id]) return openPlace(PLACES[view.id].kind === 'p' ? 'pharmacy' : 'machine', view.id);
      M.stopNav(); M.clearRoute(); show({ v: 'list', f: view.f || 'all' }, 0); M.camera(M.CAM.explore(), { duration: 1000 });
    }
  };
  API.onRotate = b => { const n = el.querySelector('.needle'); if (n) n.style.transform = `rotate(${-b}deg)`; };
  requestAnimationFrame(() => {
    if (p.route && M.dest(p.route)) openRoute(p.route);
    else if (p.place && PLACES[p.place]) openPlace('machine', p.place);
    else if (p.ph && PHARMA.find(x => x.id === p.ph)) openPlace('pharmacy', p.ph);
    else { show({ v: 'list', f: p.f || 'all', town: p.town }, 0); }
    // Opened on a town (from Discover): fly there once
    if (p.town && !p.flown) { p.flown = 1; M.camera(M.CAM.town(p.town), { duration: 1800, padding: lastPad }); }
  });
  el._unmount = () => { offHere(); offFix(); M.stopNav(); M.clearRoute(); M.select(null); API.onMapPick = null; API.screenBack = null; };
}
function stepText(s, id, short) {
  const raw = s ? (lang === 'ar' ? (s.ar || s.fr) : (s.fr || s.ar)) || '' : '', nm = esc(raw);
  if (!s.t) return raw ? t('walkStart', { d: dist(s.m), s: nm }) : t('walkStart0', { d: dist(s.m) });
  const k = { L: 'walkL', R: 'walkR', S: 'walkS', SL: 'slightL', SR: 'slightR', U: 'uTurn' }[s.t] || 'walkS';
  return raw ? t(k, { s: nm }) : t(k + '0');
}
function stepRows(id) {
  const x = PLACES[id];
  return x.steps.map(s => `<div class="row"><span class="ri">${sv(TURN[s.t || 'go'] || TURN.S, 22, 2)}</span><span class="rt"><b style="font-size:15.5px">${stepText(s, id)}</b></span><span class="rr num">${dist(s.m)}</span></div>`).join('')
    + `<div class="row"><span class="ri">${sv(TURN.end, 22, 2)}</span><span class="rt"><b style="font-size:15.5px">${t(x.kind === 'p' ? 'stepArrivePh' : 'stepArrive')}</b></span></div>`;
}

/* ---------- "You can take it": a seal, what was checked, and the box waiting in the machine ---------- */
const tick = (s = 16) => `<svg class="tk" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" pathLength="1"/></svg>`;
// The real app's results: never a checkout or a pharmacist call; a pharmacy near you instead
function resReal(p) {
  const k = p.k, nm = k ? pname(k) : '', lf = `<button class="btn w ghost" data-a="push" data-v="leaflet" data-x='${JSON.stringify({ k })}'>${t('readFull')}</button>`;
  if (p.kind === 'ok' || p.kind === 'yes') {
    const ph = M.known() && PHARMA[0], d = ph && M.dest(ph.id);
    const go = d && !d.far ? `<button class="btn w" data-a="route" data-v="${ph.id}">${icon('walk', 18, 2)}${t('rGoPh')}</button>` : `<button class="btn w" data-a="phs">${t('phNearby')}</button>`;
    return { html: `${bar()}<div class="res ok">${okView(k, p)}<div class="blk okw"><h3>${t('rWhere')}</h3>${whereReal(k, 3)}</div><div class="grow"></div><div class="btns">${go}${lf}</div></div>`, mount: barScroll };
  }
  const R = {
    ask: { g: icon('info', 38, 1.8), T: t('askT'), X: p.prof ? hflag(k, true) : '', L: p.prof ? t('rAskL') : `${p.why ? `<b style="color:var(--tx)">${t(p.why)}.</b> ` : ''}${t('rAskL')}`, b: `<button class="btn w" data-a="phs">${t('phNearby')}</button>${k ? lf : ''}` },
    stop: { g: icon('info', 40, 1.8), T: t('rStopT'), L: t('rStopL'), b: `<a class="btn w" href="tel:141">${t('call141')}</a><button class="btn w ghost" data-a="phs">${t('phNearby')}</button>`, sos: true },
    no: { g: icon('cross', 34, 1.8), T: t('rNoT', { n: nm }), L: t('rNoL'), b: `<button class="btn w" data-a="phs">${t('phNearby')}</button>` }
  }[p.kind] || { T: '', L: '', b: '' };
  return { html: `${bar()}<div class="res reveal"><div class="glyph">${R.g || ''}</div><h1 class="ttl">${R.T}</h1><p class="lead">${R.L}</p>${R.X || ''}
    ${R.sos ? `<p class="p" style="margin-top:14px">${t('sosL')}</p>` : ''}<div class="grow"></div><div class="btns">${R.b}</div></div>`, mount: barScroll };
}
function okView(k, p) {
  const x = P[k], qs = questions(k), m = DEMO ? bestMach(k) || 'a' : null;
  const rows = p.kind === 'yes' ? [] : qs.map((q, i) => p.picked?.[i] ? [t(p.picked[i]), t(q.t)] : [t(q.t), '']);
  const box = DEMO ? `<span class="rt"><b>${pname(k)}</b><span>${heart(15)} ${t('machineT')}, ${where(m)}, ${walkTxt(m)}, ${t('inStock', { n: stockOf(k, m) })}</span></span>` : `<span class="rt"><b>${pname(k)}</b><span>${L(x.sub)}</span></span>`;
  return `<div class="seal" aria-hidden="true"><i></i><i></i><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="40"/><path d="m27 43 10 10 20-21" pathLength="1"/></svg></div>
    <h1 class="ttl">${p.kind === 'yes' ? t('phYes') : t(DEMO ? 'okT' : 'rOkT')}</h1><p class="lead">${t(DEMO ? 'okL' : 'rOkL')}</p>
    ${rows.length ? `<p class="k ckh">${t('yourAnswers')}</p><div class="checks">${rows.map(([a, b], i) => `<div class="ck" style="--i:${i}"><span class="cm">${tick(15)}</span><span class="ct"><b>${a}</b>${b ? `<span>${b}</span>` : ''}</span></div>`).join('')}</div>` : ''}
    <div class="okbox" style="--i:${rows.length}"><span class="th">${thumb(k)}</span>${box}<b class="num pr">${money(x.price)}</b></div>`;
}

/* ---------- Small pieces ---------- */
// The top bar turns solid once something scrolls under it: at once, or after 40 px over a product picture
function barScroll(el) {
  const b = el.querySelector('[data-bar]'); if (!b) return;
  const at = el.querySelector('.phero') ? 40 : 4;
  el.addEventListener('scroll', () => b.classList.toggle('solid', el.scrollTop > at), { passive: true });
}
const fmtLeft = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function langSeg() { return seg('lang', [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']], S.lang); }
function seg(key, opts, val) {
  const i = Math.max(0, opts.findIndex(o => o[0] === val));
  return `<div class="seg" data-seg="${key}" style="--n:${opts.length}">${opts.map(([v, l]) => `<button data-a="set" data-k="${key}" data-v="${v}" class="${v === val ? 'on' : ''}">${l}</button>`).join('')}<i style="width:calc((100% - 6px) / ${opts.length});inset-inline-start:calc(3px + (100% - 6px) / ${opts.length} * ${i})"></i></div>`;
}
function logoAnim(w) {
  return logo(w).replace('class="lg-l"', 'class="lg-l wl-l"').replace('<g class="lg-h">', '<g class="lg-h wl-h">');
}
function heartBig() { return `<svg width="84" height="60" viewBox="-51.5 -68 103.01 71" aria-hidden="true" class="hb">${heartPaths()}</svg>`; }
function checksArt() {
  const rows = ['qWho', 'qDanger', 'qPreg'].map((k, i) => `<div style="display:flex;gap:12px;align-items:center;padding:14px 16px;border-radius:16px;background:rgba(255,255,255,.06);animation:up .7s ${0.25 + i * 0.25}s var(--out) both"><span style="display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#fff;color:#0E1133">${icon('check', 16, 2.6)}</span><span style="font-size:14.5px;color:rgba(255,255,255,.85);text-align:start">${t(k)}</span></div>`).join('');
  return `<div style="width:300px;display:grid;gap:10px">${rows}</div>`;
}
/* ---------- The MEDV machine (example): glass front, spiral lanes with many boxes each, a lift, a tray ---------- */
const PKSHAPE = { saline: 'bt', gel: 'bt', antisep: 'bt', magne: 'jr', multi: 'jr', aloe: 'jr', vitc: 'tb', sun: 'tb' };
const pk = (k, d) => `<b class="pk ${PKSHAPE[k] || ''}" style="--c:${PCOL[k]};--d:${d}"></b>`;
const VMSCR = { idle: () => heart(30), scan: () => icon('scan', 26, 1.8), pay: () => icon('card', 26, 1.8), ok: () => icon('check', 28, 2.4) };
export function machineArt(o = {}) {
  const m = o.mach || 'a', li = LANES.findIndex((x, i) => laneName(i) === o.lane), k = o.k || LANES[Math.max(0, li)];
  const lanes = LANES.map((p, i) => {
    const nm = laneName(i);
    return `<span class="ln${nm === o.lane ? ' me' : ''}" data-l="${nm}"><span class="cl"></span>${stockOf(p, m) ? [2, 1, 0].map(d => pk(p, d)).join('') : ''}<span class="lb">${nm}</span></span>`;
  }).join('');
  return `<div class="vm${o.small ? ' sm' : ''}" aria-hidden="true"><div class="vm-in">
    <div class="vm-hd">${logo(80)}</div>
    <div class="vm-bd"><div class="vm-gl"><div class="vm-sh">${lanes}</div><div class="vm-lift"><span class="vm-pick">${pk(k, 0)}</span></div><div class="vm-ref"></div></div>
      <div class="vm-sd"><div class="vm-scr" data-scr>${VMSCR.idle()}</div><div class="vm-scan"><i></i></div><div class="vm-nfc">${icon('nfc', 22, 1.8)}</div><div class="vm-cash"><i></i></div><div class="vm-prt"><i></i></div></div></div>
    <div class="vm-tray"><span class="vm-got">${pk(k, 0)}</span><span class="vm-flap"></span></div></div></div>`;
}
function vmScreen(vm, st) { const s = vm.querySelector('[data-scr]'); if (!s) return; s.innerHTML = VMSCR[st](); s.classList.remove('swap'); void s.offsetWidth; s.classList.add('swap'); }
// The lift rises to the lane, the spiral turns, the front box falls onto the lift, the boxes behind move forward,
// the lift comes down and the box lands in the lit tray (and the leaflet prints, if asked)
export async function vmDeliver(vm, { paper = false, onDown } = {}) {
  const gl = vm.querySelector('.vm-gl'), lift = vm.querySelector('.vm-lift'), ln = vm.querySelector('.ln.me') || vm.querySelector('.ln'), pick = vm.querySelector('.vm-pick');
  const z = gl.getBoundingClientRect().width / gl.offsetWidth || 1, lr = lift.getBoundingClientRect(), r = ln.getBoundingClientRect();
  vm.classList.add('target');
  pick.style.left = `${(r.left + r.width / 2 - lr.left) / z}px`;
  lift.style.setProperty('--ly', `${(r.bottom - lr.top) / z}px`);
  await wait(1350);
  const boxes = [...ln.querySelectorAll('.pk')], front = boxes.find(b => b.style.getPropertyValue('--d') === '0');
  front?.classList.add('gone'); vm.classList.add('got');
  boxes.filter(b => b !== front).forEach(b => b.style.setProperty('--d', +b.style.getPropertyValue('--d') - 1));
  await wait(700);
  onDown?.(); lift.style.setProperty('--ly', '0px');
  await wait(1400);
  vm.classList.add('drop'); await wait(360);
  vm.classList.remove('target'); vm.classList.add('out'); if (paper) vm.classList.add('print');
  await wait(800);
}
export function vmReset(vm) {
  vm.classList.add('still');
  vm.classList.remove('got', 'drop', 'out', 'print', 'target');
  vm.querySelectorAll('.ln.me .pk').forEach((b, i) => { b.classList.remove('gone'); b.style.setProperty('--d', 2 - i); });
  vm.querySelector('.vm-lift')?.style.setProperty('--ly', '0px');
  void vm.offsetWidth; requestAnimationFrame(() => vm.classList.remove('still'));
}

// Helpers shared with the version 6 screens (js/discover.js, js/machpage.js, js/codeview.js, js/profile.js)
export { statsHtml, esc, bar, barScroll, tag, street, where, area, thumb, prodCard, prodRow, levelTag, machRow, RAIL, SYMIC, sv, crossIc, heldHere, bestMach, seg, doseRow, orderRow, pinFmt, fmtLeft, okView, RM };

