// Discover: the Home tab on a phone while the app does not know the person's real position.
// No distance, no walking time, no "you" dot: the towns and their example machines, what the machines hold,
// how it works, and one button that asks for the position (after saying why, and that it stays on the phone).
import { t, lang } from './i18n.js';
import { icon, logo } from './kit.js';
import * as M from './map.js';
import { night, activeOrder, API } from './state.js';
import { esc, tag, prodCard, RAIL, crossIc, doseRow, orderRow, RM } from './screens.js';
import { DEMO } from './mode.js';
import { comingCard } from './homereal.js';

// The 8 towns with their number of example machines, counted from the data, the busiest first
const towns = () => M.TOWNS.map(w => ({ id: w.id, name: lang === 'ar' ? w.ar : w.fr, n: M.machinesIn(w.id).length }))
  .filter(w => w.n).sort((a, b) => b.n - a.n);
// The real app: the 8 towns with their real pharmacies (open data), each pharmacy counted in its nearest town
const phTowns = () => {
  const n = Object.fromEntries(M.TOWNS.map(w => [w.id, 0]));
  for (const x of M.PHARMA) { let best = M.TOWNS[0], bd = Infinity; for (const w of M.TOWNS) { const d = M.meters([x.lon, x.lat], w.c); if (d < bd) { bd = d; best = w; } } n[best.id]++; }
  return M.TOWNS.map(w => ({ id: w.id, name: lang === 'ar' ? w.ar : w.fr, n: n[w.id] })).filter(w => w.n).sort((a, b) => b.n - a.n);
};

// Under the title: the big button, or the search in progress, or a calm word when the position is not available
function goArea() {
  if (M.locating()) return `<div class="dwait" role="status"><span class="dpulse" aria-hidden="true"><i></i></span><span class="rt"><b>${t('posSearching')}</b><span>${t('posSearchingL')}</span></span></div>`;
  const err = M.posError();
  return `${err ? `<div class="dno" role="status"><b>${t('posNoT')}</b><span>${t(err === 'denied' ? 'posDeniedL' : 'posNoneL')}</span></div>` : ''}
    <button class="btn w dgo" data-a="askpos">${icon('target', 21, 2)}${t(err ? 'retry' : DEMO ? 'discGo' : 'rDiscGo')}</button>`;
}

// The real app: what works today (the nearest pharmacy, on foot), the towns and their pharmacies, the machines to come
function discoverReal() {
  const ts = phTowns(), mine = doseRow();
  return `<div class="disc">
    <div class="dtop">${logo(92)}<span class="r1r"><button class="hpill" data-a="push" data-v="help" aria-label="${t('helpNight')}">${crossIc(12)}${t('helpBtn')}</button><button class="ib" data-a="push" data-v="search" aria-label="${t('search')}">${icon('search', 19, 2)}</button></span></div>
    <section class="dhero">
      <p class="k">${t('rDiscK')}</p>
      <h1 class="ttl">${t('rDiscT')}</h1>
      <p class="lead">${t('rDiscL')}</p>
      <div class="dgoa">${goArea()}</div>
      <button class="dcity" data-a="dcity">${t('discCity')}${icon('chev', 16, 2)}</button>
    </section>
    ${mine ? `<div class="dmine">${mine}</div>` : ''}
    ${comingCard()}
    <section class="sec dtowns">
      <div class="sech"><h2 class="h2">${t('rTownsT')}</h2></div>
      <p class="p in">${t('rTownsL', { n: M.PHARMA.length })}</p>
      <div class="dtw">${ts.map(w => `<button data-town="${w.id}"><b class="num">${w.n}</b><span>${esc(w.name)}</span>${icon('chev', 16, 2)}</button>`).join('')}</div>
    </section>
    <section class="sec">
      <div class="sech"><h2 class="h2">${t('rRail')}</h2><button data-a="push" data-v="search">${t('seeAll')}</button></div>
      <div class="rail">${RAIL.map(prodCard).join('')}</div>
      <p class="fine in" style="margin-top:12px">${t('rRailL')}</p>
    </section>
    <section class="sec"><div class="list"><button class="row" data-a="push" data-v="help"><span class="ri">${crossIc(20)}</span><span class="rt"><b>${t('helpNight')}</b><span>${t('discHelpL')}</span></span><span class="rr">${icon('chev', 18)}</span></button></div></section>
    <div class="in sec"><p class="fine">${t('rHomeFine')}</p></div>
  </div>`;
}

export function discover() {
  const n = night(), o = activeOrder(), ts = towns(), total = ts.reduce((a, w) => a + w.n, 0), mine = (o ? orderRow(o) : '') + doseRow();
  return { tab: 'home', cls: 'dscr', html: DEMO ? `<div class="disc">
    <div class="dtop">${logo(92)}<span class="r1r"><button class="hpill" data-a="push" data-v="help" aria-label="${t('helpNight')}">${crossIc(12)}${t('helpBtn')}</button><button class="ib" data-a="push" data-v="search" aria-label="${t('search')}">${icon('search', 19, 2)}</button></span></div>
    <section class="dhero">
      <p class="k">${t(n ? 'heroNightP' : 'heroDayP')}</p>
      <h1 class="ttl">${t(n ? 'ob1T' : 'heroDayH')}</h1>
      <p class="lead">${t('ob1L')}</p>
      <div class="dgoa">${goArea()}</div>
      <button class="dcity" data-a="dcity">${t('discCity')}${icon('chev', 16, 2)}</button>
    </section>
    ${mine ? `<div class="dmine">${mine}</div>` : ''}
    <section class="sec dtowns">
      <div class="sech"><h2 class="h2">${t('discMachT')}</h2>${tag()}</div>
      <p class="p in">${t('discMachL', { n: total, t: ts.length })}</p>
      <div class="dtw">${ts.map(w => `<button data-town="${w.id}"><b class="num">${w.n}</b><span>${esc(w.name)}</span>${icon('chev', 16, 2)}</button>`).join('')}</div>
    </section>
    <section class="sec">
      <div class="sech"><h2 class="h2">${t('discRailT')}</h2><button data-a="push" data-v="search">${t('seeAll')}</button></div>
      <div class="rail">${RAIL.map(prodCard).join('')}</div>
      <p class="fine in" style="margin-top:12px">${t('discRailL')}</p>
    </section>
    <section class="sec in dhow"><h2 class="h2">${t('discHowT')}</h2>
      <ol>${[1, 2, 3].map(i => `<li><b class="num">${i}</b><span><strong>${t(`discHow${i}T`)}</strong>${t(`discHow${i}L`)}</span></li>`).join('')}</ol></section>
    <section class="sec"><div class="list"><button class="row" data-a="push" data-v="help"><span class="ri">${crossIc(20)}</span><span class="rt"><b>${t('helpNight')}</b><span>${t('discHelpL')}</span></span><span class="rr">${icon('chev', 18)}</span></button></div></section>
    <div class="in sec"><p class="fine">${t('homeFine')} ${t('exampleNote')}</p></div>
  </div>` : discoverReal(),
  mount: el => {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-town], [data-a=dcity]'); if (!b) return;
      if (b.dataset.town) { API.haptic(6); API.tab('map', { town: b.dataset.town }); return; }
      const d = el.querySelector('.dtowns');
      el.scrollTo({ top: el.scrollTop + d.getBoundingClientRect().top - el.getBoundingClientRect().top - 6, behavior: RM() ? 'auto' : 'smooth' });
    });
    // The position arrives (or the search starts or fails): the map, or the new state of the button
    el._off = M.onHere(() => {
      if (!el.isConnected) return;
      if (M.known()) API.toHome();
      else { const g = el.querySelector('.dgoa'); if (g) g.innerHTML = goArea(); }
    });
  },
  unmount: el => el?._off?.() };
}

/** The sheet that asks for the position: why, that it stays on the phone, allow or not now.
 *  Resolves with the result of M.locate() ('live', 'outside', 'denied', 'none', 'sketch') or 'later'. */
export function askPosition() {
  if (M.isSketch()) { API.toast(t('locSketch')); return Promise.resolve('sketch'); }
  return new Promise(res => {
    let done = false;
    const end = r => { if (done) return; done = true; res(r); };
    API.modal(`<div class="grab" style="margin-top:2px"></div><div class="locask"><span class="li">${icon('target', 26)}</span><h2 class="h2">${t('posAskT')}</h2><p class="p">${t('posWhy')}</p><p class="fine">${t('posStays')}</p>
      <div class="btns"><button class="btn w" data-allow>${t('useMyPos')}</button><button class="btn w ghost" data-no>${t('notNow')}</button></div></div>`, card => {
      card.querySelector('[data-no]').onclick = () => { API.closeModal(); end('later'); };
      card.parentElement.querySelector('.scrim').addEventListener('click', () => end('later'));
      card.querySelector('[data-allow]').onclick = () => {
        API.closeModal(); API.haptic(8);
        // The demo on a computer never asks for the laptop's position: it keeps the example point, and says so
        if (M.example()) { API.toast(t('posDemo')); API.tab('home'); end('demo'); return; }
        M.locate().then(r => {
          if (r === 'live') { API.toast(t('locOn')); API.haptic(10); }
          else API.toast(t({ outside: 'locOut', denied: 'locDenied', sketch: 'locSketch' }[r] || 'locNone'));
          end(r);
        });
      };
    });
  });
}
