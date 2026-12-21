// The page of one MEDV machine (an example place): where it is, how to pay, how to get the leaflet,
// and every product it sells with its price (official or indicative) and the boxes left.
import { t, L, lang, money } from './i18n.js';
import { icon, P, CATS, pname } from './kit.js';
import * as M from './map.js';
import { API } from './state.js';
import { find, norm } from './find.js';
import { DEMO } from './mode.js';
import { esc, bar, barScroll, tag, where, thumb, levelTag, stockOf, heldHere, bestMach, street, statsHtml } from './screens.js';

export const STOCK_LOW = 4;
/** Boxes left, in words: sold out, only a few, or the number */
export const stockText = n => n === 0 ? t('soldOut') : n <= STOCK_LOW ? t('stockLow', { n }) : t('nBoxes', { n });

// The demo sells its example list; a real machine, what its pharmacist chose (js/machines.js)
const SELLS = id => DEMO ? Object.keys(P).filter(k => P[k].stock) : (M.PLACES[id]?.sells || []).filter(k => P[k]);
const NEVER = () => Object.keys(P).filter(k => P[k].lv === 'no');

function prodRow(k, id) {
  if (!DEMO) return realRow(k);
  const x = P[k], n = stockOf(k, id), best = n ? null : bestMach(k);
  const st = n ? `${stockText(n)}${heldHere(k, id) ? `, ${t('holdMine')}` : ''}` : `${t('soldOut')}, ${best ? t('soldAt', { s: street(best) }) : t('outEverywhere').toLowerCase()}`;
  return `<button class="row mrow${n ? '' : ' out'}" data-a="product" data-v="${k}" data-prod="${k}" data-q="${esc(norm(`${pname(k)} ${x.keys || ''} ${L(x.sub || '')}`))}">
    <span class="th">${thumb(k, 64)}</span>
    <span class="rt"><b>${pname(k)}</b><span>${L(x.sub)}</span><span class="mst${n && n <= STOCK_LOW ? ' low' : ''}">${st}</span>${levelTag(k)}</span>
    <span class="mprice"><b class="num">${money(x.price)}</b>${x.ppv ? '' : `<em>${t('priceInd')}</em>`}</span></button>`;
}

// A real machine: no live stock yet, so only the medicine and its official price
function realRow(k) {
  const x = P[k];
  return `<button class="row mrow" data-a="product" data-v="${k}" data-prod="${k}" data-q="${esc(norm(`${pname(k)} ${x.keys || ''} ${L(x.sub || '')}`))}">
    <span class="th">${thumb(k, 64)}</span>
    <span class="rt"><b>${pname(k)}</b><span>${L(x.sub)}</span>${levelTag(k)}</span>
    <span class="mprice"><b class="num">${money(x.price)}</b>${x.ppv ? '' : `<em>${t('priceInd')}</em>`}</span></button>`;
}

export function machPage(p) {
  const id = M.PLACES[p.x] ? p.x : DEMO ? 'a' : M.MACHINES[0], x = M.PLACES[id];
  if (!x) return { html: `${bar(t('machineT'))}`, mount: () => API.toHome() };
  const tw = M.TOWNS.find(w => w.id === M.townOf(id));
  const town = esc(lang === 'ar' ? tw.ar : tw.fr), gm = M.gmaps(x.lat, x.lon, x.far ? 'driving' : 'walking');
  const cats = CATS.filter(c => SELLS(id).some(k => P[k].cat === c.id));
  const row = (attr, ic, b, s) => `<div class="row" ${attr}><span class="ri">${icon(ic, 20)}</span><span class="rt"><b>${b}</b><span>${s}</span></span></div>`;
  return { html: `${bar(t('machineT'))}
    <div class="mpage">
      <header class="in mhead reveal">
        <p class="k">${DEMO ? tag() : x.pharmacy ? `<bdi>${esc(x.pharmacy)}</bdi>` : ''}</p>
        <h1 class="ttl">${t('machineT')}</h1>
        <p class="lead">${where(id)}${where(id).includes(town) ? '' : `${lang === 'ar' ? '، ' : ', '}<bdi>${town}</bdi>`}</p>
        ${statsHtml(id)}
        <div class="btns two">${x.far ? `<a class="btn" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}${icon('ext', 16)}</a>`
          : `<button class="btn" data-a="route" data-v="${id}">${icon('walk', 18, 2)}${t('directions')}</button><a class="btn ghost" href="${gm}" target="_blank" rel="noopener">${t('gmapsShort')}</a>`}</div>
      </header>
      ${DEMO ? `<section class="sec in"><h2 class="h2">${t('payHere')}</h2>
        <div class="mlist">${row('data-pay-row="app"', 'pass', t('payInApp'), t('mPayAppL'))}${row('data-pay-row="card"', 'nfc', t('mPayCardT'), t('mPayCardL'))}${row('data-pay-row="cash"', 'cash', t('mPayCashT'), t('mPayCashL'))}</div>
        <p class="fine">${t('cardNetL')}</p></section>
      <section class="sec in"><h2 class="h2">${t('leafletH')}</h2>
        <div class="mlist">${row('data-lf-row="app"', 'text', t('lfApp'), t('lfAppL'))}${row('data-lf-row="mail"', 'mail', t('lfMail'), t('mLfMailL'))}${row('data-lf-row="paper"', 'print', t('lfPaper'), t('mLfPaperL'))}</div></section>`
      : `<section class="sec in"><h2 class="h2">${t('payAtMach')}</h2>
        <div class="mlist">${x.pay.includes('card') ? row('data-pay-row="card"', 'nfc', t('mPayCardT'), t('mPayCardL')) : ''}${x.pay.includes('cash') ? row('data-pay-row="cash"', 'cash', t('mPayCashT'), t('mPayCashR')) : ''}</div></section>
      <section class="sec in"><h2 class="h2">${t('leafletH')}</h2>
        <div class="mlist">${row('data-lf-row="app"', 'text', t('lfApp'), t('lfAppL'))}${row('data-lf-row="paper"', 'print', t('lfPaper'), t('mLfPaperL'))}</div></section>`}
      <section class="sec mprods"><div class="sech"><h2 class="h2">${t('inThisMachine')}</h2></div>
        <div class="in"><label class="srch msrch">${icon('search', 18, 2)}<input type="search" enterkeyhint="search" placeholder="${t('mSearchPh')}" aria-label="${t('mSearchPh')}"></label></div>
        <div class="mneeds" role="group"><button class="on" data-need="all">${t('fAll')}</button>${cats.map(c => `<button data-need="${c.id}">${L(c.name)}</button>`).join('')}</div>
        ${cats.map(c => `<div class="mgrp" data-cat="${c.id}"><h3 class="mgh in">${L(c.name)}</h3><div class="list">${SELLS(id).filter(k => P[k].cat === c.id).map(k => prodRow(k, id)).join('')}</div></div>`).join('')}
        <p class="p in mnone" hidden>${t('mNoneHere')}</p></section>
      <section class="sec"><div class="sech"><h2 class="h2">${t('notInMachine')}</h2></div>
        <div class="list">${NEVER().map(k => `<button class="row" data-no="${k}" data-a="push" data-v="res" data-x='${JSON.stringify({ kind: 'no', k })}'><span class="ri">${icon('cross', 18)}</span><span class="rt"><b>${pname(k)}</b><span>${t('notInList')}</span></span><span class="rr">${icon('chev', 18)}</span></button>`).join('')}</div></section>
      <div class="in sec"><p class="fine">${DEMO ? `${t('mFine')} ${t('exampleNote')}` : t('mFineR')}</p></div>
    </div>`,
  mount: el => {
    barScroll(el);
    const inp = el.querySelector('.msrch input');
    let need = 'all';
    const apply = () => {
      const raw = inp.value.trim(), q = norm(raw), hit = new Set(raw ? find(raw).prods : []);
      let any = false;
      el.querySelectorAll('.mgrp').forEach(g => {
        let n = 0;
        g.querySelectorAll('[data-prod]').forEach(r => { const on = (need === 'all' || g.dataset.cat === need) && (!q || hit.has(r.dataset.prod) || r.dataset.q.includes(q)); r.hidden = !on; n += on; });
        g.hidden = !n; any = any || n > 0;
      });
      el.querySelector('.mnone').hidden = any;
    };
    inp.addEventListener('input', apply);
    el.querySelector('.mneeds').addEventListener('click', e => {
      const b = e.target.closest('[data-need]'); if (!b) return;
      need = b.dataset.need; API.haptic(6);
      el.querySelectorAll('[data-need]').forEach(c => c.classList.toggle('on', c === b));
      apply();
    });
  } };
}
