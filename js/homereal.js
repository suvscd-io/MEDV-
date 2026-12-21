// Home of the real app (main address). No map here: the map shows only when the person asks to go somewhere
// (Directions, a machine's page, the Map tab). From the top: what MEDV does, the MEDV machines and their state
// (only real ones, from js/machines.js; until the first is installed, the card that says they are coming),
// symptoms, simple medicines with official prices, how it works, the nearest real pharmacy, Night help.
import { t, dist, comma } from './i18n.js';
import { icon, logo, heart } from './kit.js';
import * as M from './map.js';
import { API } from './state.js';
import { esc, where, prodCard, RAIL, crossIc, doseRow, sv, SYMIC } from './screens.js';
import { SYM } from './find.js';
import { goArea } from './discover.js';

/** The card that says, honestly, that the MEDV machines are not installed yet */
export const comingCard = () => M.MACHINES.length ? '' : `<div class="in"><div class="coming"><span class="ch" aria-hidden="true">${heart(30)}</span>
  <p class="k">${t('comingK')}</p><h2 class="h2">${t('comingT')}</h2><p class="p">${t('comingL')}</p></div></div>`;

/* ---------- A real machine's state, from its hours and service flag in js/machines.js ---------- */
const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
/** { k: 'open' | 'closed' | 'off' | 'unknown', until, at, h24 }. Hours: '24h' or 'HH:MM-HH:MM' (may cross midnight). */
export function machState(x, now = new Date()) {
  if (x.service === false) return { k: 'off' };
  if (x.hours === '24h') return { k: 'open', h24: true };
  const m = /^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/.exec(x.hours || '');
  if (!m) return { k: 'unknown' };
  const a = mins(m[1]), b = mins(m[2]), n = now.getHours() * 60 + now.getMinutes();
  return (a <= b ? n >= a && n < b : n >= a || n < b) ? { k: 'open', until: m[2] } : { k: 'closed', at: m[1] };
}
export const stateText = s => s.k === 'off' ? t('mOff') : s.k === 'closed' ? `${t('mClosed')}${comma()}${t('mOpensAt', { h: `<span class="num">${s.at}</span>` })}`
  : s.k === 'open' ? `${t('mOpen')}${comma()}${s.h24 ? t('h24').toLowerCase() : t('mUntil', { h: `<span class="num">${s.until}</span>` })}` : '';
const ORDER = { open: 0, closed: 1, unknown: 2, off: 3 };
function machRows() {
  const ids = M.nearest(M.MACHINES).map(id => ({ id, s: machState(M.PLACES[id]) })).sort((a, b) => ORDER[a.s.k] - ORDER[b.s.k]);
  return ids.map(({ id, s }) => {
    const x = M.PLACES[id], tm = x.m == null ? `<span class="rr">${icon('chev', 18)}</span>` : x.far ? '' : `<span class="tm"><b class="num">${x.walk}</b><span>${t('min')}</span></span>`;
    return `<button class="row" data-a="push" data-v="mach" data-x="${id}"><span class="ri">${heart(22)}</span><span class="rt"><b>${x.pharmacy ? `<bdi>${esc(x.pharmacy)}</bdi>` : t('machineT')}</b><span>${where(id)}</span>
      <span class="mst ${s.k}"><i aria-hidden="true"></i>${stateText(s)}</span></span>${tm}</button>`;
  }).join('');
}

/* ---------- The nearest real pharmacy: its walk and Directions, or a button that asks for the position ---------- */
function nearCard() {
  const ph = M.known() && M.PHARMA[0], d = ph && M.dest(ph.id);
  if (!d) return `<p class="p">${t('rNearAsk')}</p><div class="dgoa">${goArea()}</div>`;
  const big = d.far ? dist(Math.round(d.line / 100) * 100) : `${d.walk}<small>${t('min')} ${t('walkMin')}</small>`;
  const go = d.far ? `<a class="btn sm" href="${M.gmaps(ph.lat, ph.lon, 'driving')}" target="_blank" rel="noopener">${t('gmapsShort')}${icon('ext', 16)}</a>`
    : `<button class="btn sm" data-a="route" data-v="${ph.id}">${icon('walk', 18, 2)}${t('directions')}</button>`;
  return `<div class="near"><div class="nt"><div class="big num">${big}</div><p><bdi>${esc(ph.name)}</bdi>. ${t('hoursNo')}</p></div>${go}</div>`;
}

export function homeReal() {
  const mine = doseRow(), ms = M.MACHINES.length;
  return { tab: 'home', cls: 'dscr rhome', html: `<div class="disc">
    <div class="dtop">${logo(92)}<span class="r1r"><button class="hpill" data-a="push" data-v="help" aria-label="${t('helpNight')}">${crossIc(12)}${t('helpBtn')}</button></span></div>
    <section class="dhero rhero">
      <p class="k">${t('rDiscK')}</p>
      <h1 class="ttl">${t('rHomeT')}</h1>
      <p class="lead">${t('rHomeL')}</p>
      <button class="rfind" data-a="push" data-v="search">${icon('search', 20, 2)}<span>${t('rFind')}</span></button>
    </section>
    ${mine ? `<div class="dmine">${mine}</div>` : ''}
    ${ms ? `<section class="sec rmach"><div class="sech"><h2 class="h2">${t('rMachT')}</h2><button data-a="tab" data-v="map">${t('rMap')}</button></div><div class="list">${machRows()}</div></section>` : comingCard()}
    <section class="sec"><div class="in"><h2 class="h2">${t('whatsWrong')}</h2></div>
      <div class="sym">${SYM.map(s => `<button data-a="push" data-v="sym" data-x="${s.id}"><span class="si">${sv(SYMIC[s.id], 24)}</span><b>${t(s.k)}</b><em class="num">${s.p.length}</em></button>`).join('')}</div></section>
    <section class="sec">
      <div class="sech"><h2 class="h2">${t('rRail')}</h2><button data-a="push" data-v="search">${t('seeAll')}</button></div>
      <div class="rail">${RAIL.map(prodCard).join('')}</div>
      <p class="fine in" style="margin-top:12px">${t('rRailL')}</p>
    </section>
    <section class="sec in dhow rhow"><h2 class="h2">${t('rHowT')}</h2>
      <ol>${[1, 2, 3].map(i => `<li><b class="num">${i}</b><span><strong>${t(`rHow${i}T`)}</strong>${t(`rHow${i}L`)}</span></li>`).join('')}</ol></section>
    <section class="sec in rnear"><h2 class="h2">${t('rNearT')}</h2>${nearCard()}</section>
    <section class="sec"><div class="list"><button class="row" data-a="push" data-v="help"><span class="ri">${crossIc(20)}</span><span class="rt"><b>${t('helpNight')}</b><span>${t('discHelpL')}</span></span><span class="rr">${icon('chev', 18)}</span></button></div></section>
    <div class="in sec"><p class="fine">${t('rHomeFine')}</p></div>
  </div>`,
  mount: el => {
    // The position arrives, moves or fails: the nearest pharmacy and the machines' walks follow, in place
    el._off = M.onHere(() => {
      if (!el.isConnected) return;
      const n = el.querySelector('.rnear'); if (n) n.innerHTML = `<h2 class="h2">${t('rNearT')}</h2>${nearCard()}`;
      const l = el.querySelector('.rmach .list'); if (l) l.innerHTML = machRows();
    });
  },
  unmount: el => el?._off?.() };
}
