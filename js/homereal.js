// Home of the real app (main address), once the real position is known. Only true things:
// the nearest real pharmacy (or a real MEDV machine, once one is installed) with the walk from where you are,
// the MEDV machines that are coming, symptoms, simple medicines with official prices, Dose guard and Night help.
import { t, dist } from './i18n.js';
import { icon, logo, heart } from './kit.js';
import * as M from './map.js';
import { API } from './state.js';
import { esc, prodCard, RAIL, crossIc, doseRow, sv, SYMIC } from './screens.js';
import { SYM } from './find.js';

const line = id => dist(Math.round(M.PLACES[id].line / 100) * 100);
const nameOf = id => { const a = M.PLACES[id]; return a.kind === 'p' ? `<bdi>${esc(a.name)}</bdi>` : `${t('machineT')}${a.pharmacy ? `, <bdi>${esc(a.pharmacy)}</bdi>` : ''}`; };
const big = id => { const a = M.PLACES[id]; return a.far ? line(id) : `${a.walk}<small>${t('min')} ${t('walkMin')}</small>`; };
const title = id => { const a = M.PLACES[id]; return t(a.kind === 'p' ? 'rHeroPh' : 'rHeroM', { d: a.far ? line(id) : dist(a.m) }); };

/** The card that says, honestly, that the MEDV machines are not installed yet */
export const comingCard = () => M.MACHINES.length ? '' : `<div class="in"><div class="coming"><span class="ch" aria-hidden="true">${heart(30)}</span>
  <p class="k">${t('comingK')}</p><h2 class="h2">${t('comingT')}</h2><p class="p">${t('comingL')}</p></div></div>`;

/** The nearest real pharmacies, straight-line distance (from open data, never partners) */
const phRows = n => M.PHARMA.slice(0, n).map(x => `<button class="row" data-a="ph" data-v="${x.id}"><span class="ri">${crossIc(16)}</span><span class="rt"><b>${esc(x.name)}</b><span>${t('realPh')}, ${t('hoursNo').toLowerCase()}</span></span>${x.m == null ? '' : `<span class="tm"><b class="num" style="font-size:17px">${dist(x.m)}</b></span>`}</button>`).join('');

export function homeReal() {
  const hid = M.heroId(), a = hid && M.PLACES[hid];
  const go = !a ? '' : a.far ? `<a class="btn sm" href="${M.gmaps(a.lat, a.lon, 'driving')}" target="_blank" rel="noopener">${t('gmapsShort')}${icon('ext', 16)}</a>`
    : `<button class="btn sm" data-a="route" data-v="${hid}">${icon('walk', 18, 2)}${t('directions')}</button>`;
  return { tab: 'home', cls: 'clear', map: 'hero', html: `
    <div class="hero-sp"><button class="hero-go" data-a="tab" data-v="map" aria-label="${t('tapMap')}"></button>
      <div class="hero-t"><div class="row1">${logo(92)}<span class="r1r"><button class="hpill" data-a="push" data-v="help" aria-label="${t('helpNight')}">${crossIc(12)}${t('helpBtn')}</button><button class="ib" data-a="push" data-v="search" aria-label="${t('search')}">${icon('search', 19, 2)}</button></span></div>
        <p class="k">${t('rHeroK')}</p><h1 class="ttl">${a ? title(hid) : t('rPhT')}</h1></div></div>
    <section class="sheet-top">
      <div class="grab"></div>
      ${doseRow()}
      ${a ? `<div class="near"><div class="nt"><div class="big num">${big(hid)}</div><p>${nameOf(hid)}. ${a.kind === 'p' ? t('hoursNo') : ''}</p></div>${go}</div>` : ''}
      <div class="hr"></div>
      ${comingCard()}
      <div class="in" style="margin-top:30px"><h2 class="ttl m">${t('whatsWrong')}</h2><p class="p" style="margin-top:8px">${t('rWrongL')}</p></div>
      <div class="sym">${SYM.map(s => `<button data-a="push" data-v="sym" data-x="${s.id}"><span class="si">${sv(SYMIC[s.id], 24)}</span><b>${t(s.k)}</b><em class="num">${s.p.length}</em></button>`).join('')}</div>
      <div class="sec"><div class="sech"><h2 class="h2">${t('rRail')}</h2><button data-a="push" data-v="search">${t('seeAll')}</button></div>
        <div class="rail">${RAIL.map(prodCard).join('')}</div><p class="fine in" style="margin-top:12px">${t('rRailL')}</p></div>
      <div class="sec"><div class="sech"><h2 class="h2">${t('rPhT')}</h2><button data-a="tab" data-v="map">${t('rMap')}</button></div>
        <div class="list">${phRows(4)}</div></div>
      <section class="sec"><div class="list"><button class="row" data-a="push" data-v="help"><span class="ri">${crossIc(20)}</span><span class="rt"><b>${t('helpNight')}</b><span>${t('discHelpL')}</span></span><span class="rr">${icon('chev', 18)}</span></button></div></section>
      <div class="in sec"><p class="fine">${t('rHomeFine')}</p></div>
    </section>`,
    mount: el => {
      const ht = el.querySelector('.hero-t'), mapEl = document.getElementById('map');
      el._off = M.onHere(() => {
        if (!M.known()) return API.toHome();
        const h = M.heroId(), b = el.querySelector('.near .big'), tt = el.querySelector('.hero-t .ttl');
        if (h === hid && a) { if (b) b.innerHTML = big(h); if (tt) tt.textContent = title(h); }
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
}
