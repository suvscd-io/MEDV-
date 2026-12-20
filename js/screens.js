// Every screen of the MEDV app. Each one returns { html, tab, dark, say, mount }.
import { t, L, money, dist, mins } from './i18n.js';
import { icon, heart, heartPaths, logo, art, P, CATS, inCat, questions, MACH, DUTY, qr, pname } from './kit.js';
import { createMap, YOU, PHARMA, PLACE, LABELS, gmaps } from './map.js';
import { PHOTO, PHOTO_RAIL } from './photos.js';

const nav = (o = {}) => `<header class="nav${o.clear ? ' clear' : ''}">${o.back === false ? '<span class="nb ghost"></span>' :
  `<button class="nb" data-a="${o.close ? 'home' : 'back'}" aria-label="${t(o.close ? 'close' : 'back')}">${icon(o.close ? 'close' : 'back', 22, 2.2)}</button>`}<span class="nt">${o.title || ''}</span>${o.right || `<button class="nb" data-a="say" aria-label="${t('listenScreen')}">${icon('listen', 21, 2)}</button>`}</header>`;
const row = (ic, title, sub, a = '', v = '', extra = '') => `<${a ? 'button' : 'div'} class="row" ${a ? `data-a="${a}" data-v="${v}"` : ''}>${ic ? `<span class="ri">${icon(ic, 20)}</span>` : ''}<span class="rt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${extra}${a ? `<span class="rc">${icon('chev', 18, 2)}</span>` : ''}</${a ? 'button' : 'div'}>`;
const sw = (id, on, title, sub) => `<label class="row"><span class="rt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" id="${id}" data-a="${id}" ${on ? 'checked' : ''}></label>`;
export const cap = lv => ({ simple: `<span class="cap full">${t('lvSimple')}</span>`, ask: `<span class="cap out">${t('lvAsk')}</span>`, no: `<span class="cap dash">${t('lvNo')}</span>` }[lv] || '');
const night = S => S.mode === 'night';

// ---------- Map pins and helpers (the map engine is in map.js) ----------
const CROSS = z => `<svg width="${z}" height="${z}" viewBox="-6 -6 12 12" aria-hidden="true"><path d="M-2-6h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill="currentColor"/></svg>`;
const PINM = `<svg viewBox="-21 -40 42 52" aria-hidden="true"><path d="M0 8C-9-1-17-7-17-18a17 17 0 0 1 34 0C17-7 9-1 0 8z" style="fill:var(--red);stroke:var(--card)" stroke-width="3"/><g transform="translate(0 -11.5) scale(.2)">${heartPaths('#FFD3D7', '#FFFFFF')}</g></svg>`;
const pMach = (m, o = {}) => ({ x: m.x, y: m.y, a: o.a === undefined ? 'pickM' : o.a, v: m.id, cls: 'mach' + (o.on ? ' on' : '') + (o.off ? ' off' : ''), delay: o.d ?? 0, label: t('pharmacyD', { d: dist(m.m) }), html: `<span class="pw">${PINM}</span><span class="tag">${dist(m.m)}</span>` });
const pDuty = (d, o = {}) => ({ x: d.x, y: d.y, a: o.a === undefined ? 'pickD' : o.a, v: d.id, cls: 'duty', delay: o.d ?? 0, label: t('dutyD', { d: dist(d.m) }), html: `<span class="pc">${CROSS(15)}</span><span class="moon">${icon('moon', 11, 2.4)}</span><span class="tag">${t('dutyShort')}</span>` });
const pPh = (ph, o = {}) => ({ x: ph.x, y: ph.y, a: o.a === undefined ? 'pickP' : o.a, v: ph.id, cls: 'ph', delay: o.d ?? 0, label: ph.name, html: `<span class="pc">${CROSS(11)}</span><span class="nm" dir="auto">${ph.name}</span>` });
const labs = () => LABELS.map(l => ({ ...l, text: L(l.n) }));
const walkMin = m => Math.max(1, Math.round(m / 78));
// Product hero: a real photo when we have a free one, else our drawing
const photoHero = k => {
  const ph = PHOTO[k];
  if (!ph) return `<div class="phero"><div class="pglow"></div>${art(k, 230, 'fl')}</div>`;
  return `<div class="phero pho"><div class="pglow"></div><figure class="pfig"><img src="${ph.src}" alt="${pname(k)}" width="960" height="720" decoding="async" fetchpriority="high"><button class="pcap" data-a="push" data-v="credits">${icon('photo', 14, 2)}<span>${t('photoBy', { a: `<bdi dir="ltr">${ph.by}, ${ph.lic}</bdi>` })}</span></button></figure><span class="pstk" aria-hidden="true">${art(k, 70)}</span></div>`;
};
const exb = () => `<span class="exb">${t('example')}</span>`;
const gmBtn = (place, cls = 'cta2', label = t('openGmaps')) => `<a class="${cls} gm" href="${gmaps(place)}" target="_blank" rel="noopener">${icon('ext', 18, 2)} ${label}</a>`;
export const MAPPED = { CROSS };
const machOf = S => MACH.find(m => m.id === S.sel) || MACH[0];

// The closed pharmacy at night, with the lit machine at its window. Stars twinkle, the glow breathes.
let sceneN = 0;
export const scene = (cls = '', door = true, fit = 'xMidYMax', vb = '0 0 360 200') => { const k = 'sc' + (++sceneN); return `<svg class="scene ${cls}" viewBox="${vb}" preserveAspectRatio="${fit} slice" aria-hidden="true">
<defs><radialGradient id="${k}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF5566" stop-opacity=".55"/><stop offset="1" stop-color="#FF5566" stop-opacity="0"/></radialGradient>
<linearGradient id="${k}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F8FC"/><stop offset="1" stop-color="#C4C8DE"/></linearGradient>
<linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A0D2B"/><stop offset="1" stop-color="#1A1F55"/></linearGradient></defs>
<rect width="360" height="200" fill="url(#${k}s)"/>
<g class="stars" fill="#fff">${[[34, 22, 1.1], [92, 12, .8], [150, 30, 1.2], [318, 60, .9], [204, 10, .8], [252, 30, 1], [120, 44, .7], [56, 52, .8]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="animation-delay:${i * .37}s"/>`).join('')}</g>
<circle cx="300" cy="32" r="13" fill="#FFE9E6" opacity=".92"/><circle cx="306" cy="27" r="12" fill="#0E1238"/>
<rect x="20" y="64" width="320" height="136" fill="#161B4B"/><rect x="20" y="64" width="320" height="18" fill="#1E245C"/>
<circle class="pxg" cx="205" cy="73" r="15" fill="#2BD47D" opacity=".22"/><rect x="197" y="65" width="16" height="16" rx="4" fill="#0A3A25"/><path d="M203 67.5h4V72h4.5v4H207v4.5h-4V76h-4.5v-4h4.5z" fill="#2BD47D"/>
<g fill="#0A0D2C">${Array.from({ length: 9 }, (_, i) => `<rect x="${34 + i * 18}" y="92" width="13" height="108" rx="1"/>`).join('')}</g>
<circle class="glow" cx="266" cy="150" r="90" fill="url(#${k}g)"/>
<rect x="222" y="88" width="88" height="112" rx="8" fill="url(#${k}m)"/>
<rect x="230" y="96" width="72" height="20" rx="4" fill="#0B0D29"/><rect x="236" y="103" width="26" height="3" rx="1.5" fill="#FFB9BE"/><rect x="236" y="109" width="16" height="2" rx="1" fill="#FFB9BE" opacity=".5"/>
${Array.from({ length: 12 }, (_, i) => `<rect class="${door && i === 6 ? 'sdoor' : ''}" x="${230 + (i % 4) * 18.5}" y="${122 + Math.floor(i / 4) * 24}" width="15.5" height="20" rx="2" fill="${i === 6 ? '#FF5566' : '#AEB2CF'}"/>`).join('')}
<rect x="0" y="196" width="360" height="4" fill="#0A0D2C"/></svg>` };

const obArt = [
  () => `<div class="obscene">${scene('big', true, 'xMaxYMax')}</div>`,
  () => `<div class="obq"><div class="bubble b1">${t('qWho')}</div><div class="bubble b2">${t('aMe')}</div><div class="shieldbig">${icon('shield', 58, 1.4)}</div><div class="bubble b3">${icon('video', 16, 2)} ${t('pharmacistOnCall')}</div></div>`,
  () => `<div class="obm"><div class="mach small"><div class="mscr"><b>${t('door')} 7</b></div><div class="doors">${Array.from({ length: 12 }, (_, i) => `<div class="cell">${i === 6 ? `<span class="pbox loop">${art('para', 36)}</span>` : ''}<div class="door${i === 6 ? ' loop' : ''}"></div></div>`).join('')}</div></div></div>`
];

export const SCR = {
  // ---------- First launch ----------
  lang: S => ({
    say: t('chooseLang'),
    html: `<div class="langscr"><div class="lgl">${logo(84, 'rise2')}</div><div class="hello" aria-hidden="true"><span>Bonjour</span><span>Hello</span><span>مرحبا</span></div>
      <div class="pad"><h1 class="lt">${t('chooseLang')}</h1><p class="lead">${t('chooseLangL')}</p></div>
      <div class="pad langs">${[['fr', 'Français', 'Bonjour'], ['en', 'English', 'Hello'], ['ar', 'العربية', 'مرحبا']].map(([k, n, h]) =>
        `<button class="lang${S.lang === k ? ' on' : ''}" data-a="setLang" data-v="${k}" dir="${k === 'ar' ? 'rtl' : 'ltr'}"><span class="lh">${h}</span><b>${n}</b><span class="radio${S.lang === k ? ' on' : ''}"></span></button>`).join('')}</div>
      <div class="grow"></div><div class="foot"><button class="cta" data-a="push" data-v="welcome">${t('continue')}</button></div></div>`
  }),
  welcome: () => ({
    say: t('ob1T'),
    html: `${nav({ right: `<button class="skip" data-a="push" data-v="loc">${t('skip')}</button>` })}
      <div class="ob" id="ob"><div class="obt">${[0, 1, 2].map(i => `<section class="obs${i ? '' : ' cur'}" aria-hidden="${i ? 'true' : 'false'}"><div class="oba">${obArt[i]()}</div><div class="pad"><h1 class="lt">${t('ob' + (i + 1) + 'T')}</h1><p class="lead">${t('ob' + (i + 1) + 'L')}</p></div></section>`).join('')}</div></div>
      <div class="grow"></div><div class="foot"><div class="obdots">${[0, 1, 2].map(i => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div><button class="cta" id="obn">${t('next')}</button></div>`,
    mount: (el, X) => {
      // Slides move with a transform, so a resize or the Android address bar can never make them jump.
      const ob = el.querySelector('#ob'), tr = ob.firstElementChild, slides = tr.children, dots = el.querySelectorAll('.obdots i'), b = el.querySelector('#obn');
      const rtl = document.documentElement.dir === 'rtl', sign = rtl ? 1 : -1;
      let i = 0, x0 = null, y0 = 0, dx = 0, w = 1, z = 1, drag = false;
      const go = k => {
        i = Math.max(0, Math.min(2, k));
        tr.style.transition = '';
        tr.style.transform = `translateX(${sign * i * 100}%)`;
        [...slides].forEach((s, j) => { s.classList.toggle('cur', j === i); s.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
        dots.forEach((d, j) => d.classList.toggle('on', j === i));
        b.textContent = i === 2 ? t('start') : t('next');
      };
      b.onclick = () => (i >= 2 ? X.go('loc') : go(i + 1));
      ob.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false; w = ob.clientWidth; z = parseFloat(getComputedStyle(document.getElementById('frame')).zoom) || 1; });
      ob.addEventListener('pointermove', e => {
        if (x0 == null) return;
        dx = (e.clientX - x0) / z;
        if (!drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) { drag = true; ob.setPointerCapture?.(e.pointerId); }
        if (!drag) return;
        const edge = (i === 0 && dx * sign < 0) || (i === 2 && dx * sign > 0) ? .35 : 1;
        tr.style.transition = 'none';
        tr.style.transform = `translateX(calc(${sign * i * 100}% + ${dx * edge}px))`;
      });
      const end = () => {
        if (x0 == null) return;
        x0 = null;
        if (!drag) return;
        const fwd = rtl ? dx > 0 : dx < 0;
        go(Math.abs(dx) > w * .18 ? i + (fwd ? 1 : -1) : i);
      };
      ob.addEventListener('pointerup', end); ob.addEventListener('pointercancel', end);
      el.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        go(i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1));
      });
    }
  }),
  loc: S => ({
    say: t('locT'),
    html: `${nav()}<div class="locart"><div class="cmap" id="lmap"></div><div class="fade"></div></div>
      <div class="pad"><h1 class="lt">${t('locT')}</h1><p class="lead">${t('locL')}</p></div>
      <div class="grow"></div><div class="foot"><button class="cta" data-a="finishOnb">${t('locAllow')}</button><button class="cta2" data-a="finishOnb">${t('locLater')}</button></div>`,
    mount: el => createMap(el.querySelector('#lmap'), { pins: [...PHARMA.map((p, i) => pPh(p, { a: null, d: .4 + i * .05 })), ...MACH.map((m, i) => pMach(m, { a: null, d: 1.1 + i * .18 }))], radar: true, labels: true, labelList: labs(), s: .42, center: YOU, inset: { top: 96, bottom: 110 } })
  }),

  // ---------- Tabs ----------
  home: S => {
    const n = night(S), m = MACH[0];
    return {
      tab: 'home', say: n ? t('sayHomeNight') : t('sayHomeDay'),
      html: `<div class="top">
        <div class="hrow">${logo(80, 'beat')}<div class="hbtn"><button class="nb" data-a="say" aria-label="${t('listenScreen')}">${icon('listen', 21, 2)}</button><button class="nb" data-a="tab" data-v="me" aria-label="${t('tabMe')}">${icon('me', 21, 2)}</button></div></div>
        <h1 class="lt">${n ? t('goodEvening') : t('goodMorning')}</h1><p class="lead tight">${t('nearYou')}</p>
        <div class="seg" role="tablist"><button class="${n ? 'on' : ''}" data-a="mode" data-v="night">${icon('moon', 17, 2)} ${t('night')}</button><button class="${n ? '' : 'on'}" data-a="mode" data-v="day">${icon('sun', 17, 2)} ${t('day')}</button><i class="${n ? '' : 'r'}"></i></div>
      </div>
      <div class="pad">${n ? `<button class="hero night" data-a="tab" data-v="map">${scene()}<div class="hx"><p>${t('heroNightP')}</p><h2>${t('heroNightH', { d: dist(m.m) })}</h2><span class="chips"><span>${icon('walk', 15, 2)} ${mins(m.walk)}</span><span>${t('heroNightC')}</span></span></div></button>`
        : `<button class="hero day" data-a="tab" data-v="map"><div class="hx"><p>${t('heroDayP')}</p><h2>${t('heroDayH')}</h2><span class="chips"><span>${icon('clock', 15, 2)} ${t('heroDayC')}</span></span></div><div class="dayart">${art('para', 150)}</div></button>`}</div>
      <div class="pad"><button class="voice" data-a="voice"><span class="orb">${icon('mic', 26, 2.2)}</span><span><b>${t('tellUs')}</b><small>${t('tellUsL')}</small></span></button>
      <button class="field" data-a="push" data-v="search">${icon('search', 20, 2)}<span>${t('searchPh')}</span></button>
      <div class="shortcuts"><button class="sc" data-a="dutyMap"><span class="scx">${icon('cross', 20, 2)}</span><b>${t('dutyTitle')}</b><small>${t('dutyNear', { d: dist(DUTY[0].m) })}</small></button><button class="sc" data-a="push" data-v="call"><span class="scv">${icon('video', 20, 2)}</span><b>${t('talkPh')}</b><small>${t('talkPhL')}</small></button></div></div>
      <div class="pad"><h3 class="h3">${t('commonNeeds')}</h3><div class="tiles">${CATS.map(c => `<button class="tile ${c.tint}" data-a="cat" data-v="${c.id}"><span class="ta">${art(c.art, 96)}</span><b>${L(c.name)}</b><small>${t('nProducts', { n: inCat(c.id).length })}</small></button>`).join('')}</div>
      <h3 class="h3 hrow2"><span>${n ? t('railNight') : t('railDay')}</span><button class="link" data-a="push" data-v="search">${t('seeAll')}</button></h3></div>
      <div class="rail photos">${PHOTO_RAIL.map((k, i) => `<button class="pcard ph" data-a="product" data-v="${k}" style="--i:${i}"><span class="pimg"><img src="${PHOTO[k].small}" alt="" width="480" height="360" loading="lazy" decoding="async"></span><b>${pname(k)}</b><small>${money(P[k].price)}</small></button>`).join('')}</div>
      <div class="pad"><p class="fine left">${t('homeFine')}</p></div>`
    };
  },
  map: S => {
    const f = S.filter || 'all', n = night(S);
    const rowM = m => `<button class="mrow" data-a="pickM" data-v="${m.id}"><span class="mi">${heart(24)}</span><span class="rt"><b>${t('pharmacyD', { d: dist(m.m) })}${exb()}</b><small>${n ? t('closedMachineOpen') : t('openMachineWindow')}. ${mins(m.walk)}</small></span>${icon('chev', 18, 2)}</button>`;
    const rowD = d => `<button class="mrow" data-a="pickD" data-v="${d.id}"><span class="mi duty">${icon('cross', 18, 2)}</span><span class="rt"><b>${t('dutyD', { d: dist(d.m) })}${exb()}</b><small>${t('dutyOpen')}</small></span>${icon('chev', 18, 2)}</button>`;
    const rowP = ph => `<button class="mrow" data-a="pickP" data-v="${ph.id}"><span class="mi ph">${CROSS(14)}</span><span class="rt"><b><bdi>${ph.name}</bdi></b><small>${dist(ph.m)}, ${mins(walkMin(ph.m))}</small></span>${icon('chev', 18, 2)}</button>`;
    const list = f === 'mach' ? `<h2 class="h2">${n ? t('machinesTonight') : t('machinesDay')}</h2>${MACH.map(rowM).join('')}`
      : f === 'ph' ? `<h2 class="h2">${t('nearbyPh')}</h2>${PHARMA.map(rowP).join('')}<p class="fine left">${t('phDataL')}</p>`
        : f === 'duty' ? `<h2 class="h2">${t('dutyTitle')}</h2>${DUTY.map(rowD).join('')}<p class="fine left">${t('dutyNote')}</p>`
          : `<h2 class="h2">${n ? t('machinesTonight') : t('machinesDay')}</h2>${MACH.map(rowM).join('')}<p class="msec">${t('dutyTitle')}</p>${DUTY.map(rowD).join('')}<p class="msec">${t('nearbyPh')}</p>${PHARMA.slice(0, 4).map(rowP).join('')}<button class="link more" data-a="filter" data-v="ph">${t('seeAllPh', { n: PHARMA.length })}</button>`;
    return {
      tab: 'map', say: t('sayMap'),
      html: `<div class="mapfull"><div class="cmap" id="mmap"></div>
      <div class="mchips">${[['all', t('fAll')], ['mach', t('fMach')], ['ph', t('fPharm')], ['duty', t('fDuty')]].map(([k, nm]) => `<button class="${f === k ? 'on' : ''}" data-a="filter" data-v="${k}">${nm}</button>`).join('')}</div>
      <div class="mctl"><button data-a="zoom" data-v="1" aria-label="${t('zoomIn')}">${icon('plus', 20, 2)}</button><button data-a="zoom" data-v="-1" aria-label="${t('zoomOut')}">${icon('minus', 20, 2)}</button><button data-a="zoom" data-v="0" aria-label="${t('recenter')}">${icon('target', 20, 2)}</button></div>
      <p class="mcredit">${t('mapCredit')}</p></div>
      <div class="msheet"><span class="grab"></span>${list}<p class="fine left">${t('exampleNote')}</p></div>`,
      mount: el => {
        const pins = [...(f === 'all' || f === 'ph' ? PHARMA.map((p, i) => pPh(p, { d: .2 + i * .03 })) : []), ...(f === 'all' || f === 'duty' ? DUTY.map((d, i) => pDuty(d, { d: .5 + i * .1 })) : []), ...(f === 'all' || f === 'mach' ? MACH.map((m, i) => pMach(m, { d: .3 + i * .12 })) : [])];
        const pts = f === 'ph' ? PHARMA.slice(0, 6) : f === 'duty' ? DUTY : MACH;
        createMap(el.querySelector('#mmap'), { pins, interactive: true, labels: true, labelList: labs(), inset: { top: 96, bottom: 40, side: 26 }, fit: [YOU, ...pts], pad: 50, maxS: .9 });
      }
    };
  },
  orders: S => {
    const o = S.order;
    return {
      tab: 'orders', say: o ? t('sayPass', { n: o.door, c: o.code.split('').join(' ') }) : t('noBox'),
      html: `<div class="top"><h1 class="lt">${t('tabBoxes')}</h1></div>
      <div class="pad">${o ? `<button class="mini" data-a="push" data-v="pass"><span class="ring">${ringSVG(o)}<b>${o.door}</b></span><span class="rt"><b>${pname(o.pid)}</b><small>${t('door')} ${o.door}, ${t('pharmacyD', { d: dist(o.m) })}</small><small>${t('validFor')} <span class="cd" data-until="${o.until}"></span></small></span>${icon('chev', 18, 2)}</button>`
        : `<div class="empty">${heart(46)}<b>${t('noBox')}</b><p>${t('noBoxL')}</p><button class="cta2 slim" data-a="tab" data-v="home">${t('findMedicine')}</button></div>`}
      <h3 class="h3">${t('earlier')}</h3><div class="group">${S.hist.map(h => `<div class="row"><span class="ra sm">${art(h.pid, 46)}</span><span class="rt"><b>${pname(h.pid)}</b><small>${L(h.when)}</small></span><span class="price">${money(P[h.pid].price)}</span></div>`).join('')}</div>
      <p class="fine left">${t('sampleHist')}</p></div>`
    };
  },
  me: S => ({
    tab: 'me', say: t('tabMe'),
    html: `<div class="top"><h1 class="lt">${t('tabMe')}</h1><p class="lead">${t('noAccount')}</p></div>
      <div class="pad">
      ${S.canInstall ? `<button class="install" data-a="install"><span class="ii2">${heart(30)}</span><span class="rt"><b>${t('installT')}</b><small>${t('installL')}</small></span>${icon('download', 20, 2)}</button>` : ''}
      <h3 class="h3">${t('langVoice')}</h3><div class="group"><div class="row col"><span class="rt"><b>${t('language')}</b></span><div class="seg sm three">${[['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']].map(([k, n]) => `<button class="${S.lang === k ? 'on' : ''}" data-a="setLang" data-v="${k}">${n}</button>`).join('')}</div></div>${sw('voiceOn', S.voice, t('readAloud'), t('readAloudL'))}${sw('soundOn', S.sound, t('sounds'), t('soundsL'))}</div>
      <h3 class="h3">${t('display')}</h3><div class="group"><div class="row col"><span class="rt"><b>${t('appearance')}</b></span><div class="seg sm three">${[['light', t('light')], ['dark', t('dark')], ['auto', t('atNight')]].map(([k, n]) => `<button class="${S.theme === k ? 'on' : ''}" data-a="theme" data-v="${k}">${n}</button>`).join('')}</div></div>${sw('bigText', S.big, t('bigText'), '')}</div>
      <h3 class="h3">${t('helpSafety')}</h3><div class="group">${row('video', t('talkPh'), t('talkPhL'), 'push', 'call')}${row('help', t('faqT'), t('faqL'), 'push', 'faq')}${row('phone', t('emergency'), t('emergencyL'))}</div>
      <h3 class="h3">${t('privacy')}</h3><div class="group">${row('lock', t('whatWeKeep'), t('almostNothing'), 'push', 'privacy')}</div>
      <h3 class="h3">${t('about')}</h3><div class="group">${row('info', t('replayWelcome'), '', 'restartOnb')}${row('photo', t('creditsT'), t('creditsL'), 'push', 'credits')}</div>
      <div class="about">${logo(70)}<p>${t('aboutL')}</p></div></div>`
  }),

  credits: () => ({
    say: t('creditsT') + '. ' + t('crPhotosL'),
    html: `${nav({ title: t('creditsT') })}<div class="pad"><h1 class="lt">${t('creditsT')}</h1>
      <h3 class="h3">${t('crPhotos')}</h3><p class="body">${t('crPhotosL')}</p>
      <div class="group">${Object.entries(PHOTO).map(([k, p]) => `<a class="row cr" href="${p.url}" target="_blank" rel="noopener"><span class="crimg"><img src="${p.small}" alt="" width="480" height="360" loading="lazy" decoding="async"></span><span class="rt"><b>${pname(k)}</b><small><bdi dir="ltr">${p.by}, ${p.lic}</bdi></small><small class="crt"><bdi dir="ltr">${p.title}</bdi></small></span><span class="rc">${icon('ext', 17, 2)}</span></a>`).join('')}</div>
      <div class="crl"><a class="link more" href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0 ${icon('ext', 14, 2)}</a><a class="link more" href="https://storage.googleapis.com/openimages/web/index.html" target="_blank" rel="noopener">Open Images ${icon('ext', 14, 2)}</a></div>
      <h3 class="h3">${t('crMap')}</h3><p class="body">${t('crMapL')}</p>
      <div class="crl"><a class="link more" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap ${icon('ext', 14, 2)}</a><a class="link more" href="https://overturemaps.org" target="_blank" rel="noopener">Overture Maps ${icon('ext', 14, 2)}</a></div>
      <h3 class="h3">${t('crFont')}</h3><p class="body">${t('crFontL')}</p>
      <h3 class="h3">${t('crArt')}</h3><p class="body">${t('crArtL')}</p>
      <p class="fine left">${t('photoNote')}</p></div>`
  }),

  // ---------- Finding a product ----------
  search: () => ({
    say: t('searchPh'),
    html: `${nav({ title: t('search') })}<div class="pad"><div class="sbox">${icon('search', 20, 2)}<input id="q" type="search" placeholder="${t('searchPh2')}" autocomplete="off" aria-label="${t('searchPh2')}"><button class="smic" data-a="voice" aria-label="${t('tellUs')}">${icon('mic', 19, 2)}</button></div>
      <div class="qchips">${['para', 'vitc', 'saline', 'thermo'].map(k => `<button data-a="product" data-v="${k}">${pname(k)}</button>`).join('')}</div><div id="res"></div></div>`,
    mount: (el, X) => {
      const q = el.querySelector('#q'), res = el.querySelector('#res');
      const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const draw = () => {
        const v = norm(q.value.trim());
        const list = Object.keys(P).filter(k => { const p = P[k]; return !v ? p.lv !== 'no' : (p.name.some(n => norm(n).includes(v)) || norm(p.keys).split(' ').some(w => w.startsWith(v))); });
        res.innerHTML = `<h3 class="h3">${v ? t('results') : t('inMachines')}</h3><div class="group">${list.map(k => `<button class="row" data-a="product" data-v="${k}"><span class="ra sm">${art(k, 46)}</span><span class="rt"><b>${pname(k)}</b><small>${P[k].sub ? L(P[k].sub) : t('notInMachine')}</small></span>${cap(P[k].lv)}</button>`).join('') ||
          `${row('', t('notInList'), t('notInListL'))}${row('video', t('talkPh'), t('talkPhL'), 'push', 'call')}`}</div>`;
      };
      q.addEventListener('input', draw); draw(); X.later(() => q.focus({ preventScroll: true }), 480);
    }
  }),
  cat: (S, p) => {
    const c = CATS.find(c => c.id === p.v), list = inCat(p.v);
    return {
      say: L(c.name),
      html: `${nav({ title: L(c.name) })}<div class="pad"><div class="cathero ${c.tint}">${art(c.art, 150, 'fl')}</div><h1 class="lt">${L(c.name)}</h1><p class="lead">${t('catL')}</p></div>
      <div class="pad"><div class="group">${list.map(k => `<button class="row big" data-a="product" data-v="${k}"><span class="ra">${art(k, 64)}</span><span class="rt"><b>${pname(k)}</b><small>${L(P[k].sub)}</small><small class="pp">${money(P[k].price)}</small></span>${cap(P[k].lv)}</button>`).join('')}</div></div>`
    };
  },
  product: (S, p) => {
    const k = p.v, d = P[k];
    if (d.lv === 'no') return SCR.no(S, p);
    const cta = d.lv === 'ask' ? `<button class="cta" data-a="push" data-v="call">${icon('video', 20, 2)} ${t('talkPh')}</button>`
      : d.kind === 'care' ? `<button class="cta" data-a="choose" data-v="${k}">${night(S) ? t('chooseMachine') : t('choosePharmacy')}</button>`
        : `<button class="cta" data-a="startQ" data-v="${k}">${t('checkRight')}</button>`;
    return {
      say: pname(k) + '. ' + L(d.for),
      html: `${nav({ clear: true, title: pname(k) })}${photoHero(k)}
      <div class="pad"><div class="ptitle">${cap(d.lv)}<h1 class="lt">${pname(k)}</h1><p class="lead">${L(d.sub)}</p></div>
      <div class="pricebar"><div><b>${money(d.price)}</b><small>${t('publicPrice')}</small></div><div><b>${t('nMachines', { n: d.stock.filter(x => x > 0).length })}</b><small>${night(S) ? t('haveTonight') : t('haveNow')}</small></div></div>
      <h3 class="h3">${t('whatFor')}</h3><p class="body">${L(d.for)}</p>
      <button class="listenrow" data-a="say" data-v="dose">${icon('listen', 22, 2)}<span><b>${t('howTake')}</b><small>${t('howTakeL')}</small></span></button>
      ${d.ask.length ? `<h3 class="h3">${d.lv === 'ask' ? t('beforeBuy') : t('askFirstIf')}</h3><ul class="list">${d.ask.map(a => `<li>${L(a)}</li>`).join('')}</ul>` : ''}
      <h3 class="h3">${t('stockNear')}</h3><div class="group">${MACH.map((m, i) => `<div class="row"><span class="mi sm">${heart(18)}</span><span class="rt"><b>${t('pharmacyD', { d: dist(m.m) })}</b><small>${mins(m.walk)}</small></span><span class="stock${d.stock[i] ? '' : ' out'}">${d.stock[i] ? t('inStock', { n: d.stock[i] }) : t('outStock')}</span></div>`).join('')}</div>
      <p class="fine left">${t('exampleList')}${PHOTO[k] ? ' ' + t('photoNote') : ''}</p></div>
      <div class="grow"></div><div class="foot">${cta}</div>`
    };
  },

  // ---------- Safety questions and answers ----------
  q: (S, p) => {
    const all = questions(p.pid), q = all[p.i];
    return {
      say: t(q.t) + ' ' + (q.l ? t(q.l) : '') + ' ' + q.o.map(o => t(o[0])).join('. '),
      html: `${nav({ title: pname(p.pid) })}<div class="pad"><div class="prog"><i style="--p:${(p.i + 1) / all.length};--p0:${p.i / all.length}"></i></div>
      <p class="qn">${t('qOf', { i: p.i + 1, n: all.length })}</p><h1 class="lt">${t(q.t)}</h1>${q.l ? `<p class="lead">${t(q.l)}</p>` : ''}</div>
      <div class="pad answers">${q.o.map((o, i) => `<button class="ans" data-a="answer" data-v="${o[1]}" style="animation-delay:${.12 + i * .06}s"><span>${t(o[0])}</span><i class="tick">${icon('check', 16, 2.6)}</i></button>`).join('')}</div>
      <div class="grow"></div><div class="pad qfoot"><button class="micbtn" data-a="voiceAnswer" aria-label="${t('answerVoice')}">${icon('mic', 22, 2)}</button><p>${t('qFoot')}</p></div>`
    };
  },
  ok: (S, p) => ({
    say: t('okT'),
    html: `${nav()}<div class="pad center"><div class="okmark" id="okm"><svg class="ck" viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M24 41l11 11 22-24"/></svg></div>
      <h1 class="lt">${t('okT')}</h1><p class="lead">${t('okL')}</p></div>
      <div class="pad"><div class="group"><div class="row big"><span class="ra">${art(p.pid, 64)}</span><span class="rt"><b>${pname(p.pid)}</b><small>${L(P[p.pid].sub)}</small></span><span class="price">${money(P[p.pid].price)}</span></div></div></div>
      <div class="grow"></div><div class="foot"><button class="cta" data-a="choose" data-v="${p.pid}">${night(S) ? t('chooseMachine') : t('choosePharmacy')}</button></div>`,
    mount: (el, X) => X.later(() => { X.burst(el.querySelector('#okm')); X.chime(); }, 700)
  }),
  ask: (S, p) => ({
    say: t('askT'),
    html: `${nav()}<div class="pad">${cap('ask')}<h1 class="lt">${t('askT')}</h1><p class="lead">${p.why ? t(p.why) + '. ' : ''}${t('askL')}</p></div>
      <div class="pad"><div class="callcard"><span class="cav">${heart(30)}<i class="live"></i></span><div><b>${t('pharmacistOnCall')}</b><small>${t('answersFast')}</small></div></div></div>
      <div class="grow"></div><div class="foot"><button class="cta" data-a="push" data-v="call">${icon('video', 20, 2)} ${t('callPh')}</button><button class="cta2" data-a="home">${t('notNow')}</button></div>`
  }),
  stop: () => ({
    say: t('stopT') + ' ' + t('sos141'),
    html: `${nav({ close: true })}<div class="pad"><h1 class="lt">${t('stopT')}</h1><p class="lead">${t('stopL')}</p></div>
      <div class="pad"><div class="sos"><b dir="ltr">141</b><span>${t('sosL')}</span></div>
      <div class="group">${row('cross', t('dutyD', { d: dist(DUTY[0].m) }), t('dutyOpen'), 'dutyMap')}</div></div>
      <div class="grow"></div><div class="foot"><button class="cta2" data-a="home">${t('backHome')}</button></div>`
  }),
  no: (S, p) => ({
    say: t('noT', { n: pname(p.v) }),
    html: `${nav()}<div class="pad"><div class="nohero">${art(p.v, 150)}</div>${cap('no')}<h1 class="lt">${t('noT', { n: pname(p.v) })}</h1><p class="lead">${t('noL')}</p></div>
      <div class="pad"><div class="group">${row('cross', t('dutyD', { d: dist(DUTY[0].m) }), t('dutyOpen'), 'dutyMap')}${row('video', t('talkPh'), t('talkPhL'), 'push', 'call')}</div></div>`
  }),
  call: () => ({
    dark: true, say: t('calling'),
    html: `<div class="callscr"><div class="cbg"></div>
      <div class="ctop"><p id="cst">${t('connecting')}</p><h1>${t('pharmacistOnCall')}</h1></div>
      <div class="cavatar">${heart(72, 'pulse')}</div>
      <div class="self"><span>${t('you')}</span></div>
      <div class="cdemo" id="cdemo"><p>${t('callDemo')}</p><button class="cta" data-a="callYes">${t('callYes')}</button><button class="cta2 light" data-a="callNo">${t('callNo')}</button></div>
      <div class="cbar"><button aria-label="${t('mute')}">${icon('micoff', 24, 2)}</button><button class="end" data-a="back" aria-label="${t('endCall')}">${icon('phone', 26, 2)}</button><button aria-label="${t('camera')}">${icon('video', 24, 2)}</button></div></div>`,
    mount: (el, X) => {
      let s = 0;
      X.later(() => {
        el.querySelector('#cst').textContent = t('connected') + ' 00:00'; el.querySelector('#cdemo').classList.add('on');
        X.every(() => { s++; const c = el.querySelector('#cst'); if (c) c.textContent = t('connected') + ' 00:' + String(s % 60).padStart(2, '0'); }, 1000);
      }, 1800);
    }
  }),
  advice: S => ({
    say: t('adviceT'),
    html: `${nav({ close: true })}<div class="pad"><h1 class="lt">${t('adviceT')}</h1><p class="lead">${t('adviceL', { d: dist(DUTY[0].m) })}</p></div>
      <div class="locart small"><div class="cmap" id="amap"></div></div><div class="grow"></div>
      <div class="foot"><button class="cta" data-a="walkTo" data-v="d">${icon('walk', 19, 2)} ${t('directions')}</button><button class="cta2" data-a="home">${t('backHome')}</button></div>`,
    mount: el => createMap(el.querySelector('#amap'), { pins: DUTY.map((d, i) => pDuty(d, { a: null, d: .3 + i * .1 })), labels: true, labelList: labs(), fit: [YOU, DUTY[0]], pad: 50 })
  }),

  // ---------- Machine, payment, door ----------
  choose: (S, p) => ({
    say: night(S) ? t('chooseMachine') : t('choosePharmacy'),
    html: `${nav({ title: night(S) ? t('chooseMachine') : t('choosePharmacy') })}<div class="mapmid"><div class="cmap" id="cmap"></div></div>
      <div class="pad">${MACH.map((m, i) => { const st = P[p.v].stock[i]; return `<button class="mrow card${S.sel === m.id ? ' on' : ''}${st ? '' : ' off'}" ${st ? `data-a="pickM" data-v="${m.id}"` : 'disabled'}><span class="mi">${heart(24)}</span><span class="rt"><b>${t('pharmacyD', { d: dist(m.m) })}${exb()}</b><small>${mins(m.walk)}. ${st ? t('inStock', { n: st }) : t('outStock')}</small></span><span class="radio${S.sel === m.id ? ' on' : ''}"></span></button>`; }).join('')}</div>
      <div class="grow"></div><div class="foot"><button class="cta" data-a="pay">${t('continuePay', { p: money(P[p.v].price) })}</button></div>`,
    mount: el => createMap(el.querySelector('#cmap'), { pins: MACH.map((m, i) => pMach(m, { on: S.sel === m.id, off: !P[p.v].stock[i], d: .15 + i * .1 })), interactive: true, labels: true, labelList: labs(), inset: { top: 104 }, fit: [YOU, ...MACH], pad: 44 })
  }),
  pass: S => {
    const o = S.order;
    if (!o) return SCR.orders(S);
    const day = o.mode === 'day';
    return {
      say: t('sayPass', { n: o.door, c: o.code.split('').join(' ') }),
      html: `${nav({ close: true, title: t('yourBox') })}<div class="pad"><div class="ticket"><div class="tk-h">${heart(30)}<span><b>${pname(o.pid)}</b><small>${t('pharmacyD', { d: dist(o.m) })}</small></span></div>
        <div class="tk-door"><small>${t('door')}</small><b>${o.door}</b></div>
        ${day ? `<div class="prep">${['prep1', 'prep2', 'prep3'].map((k, i) => `<div class="ps${i === 0 || o.ready ? ' done' : ''}"><i></i><span>${t(k, { n: o.door })}</span></div>`).join('')}</div>` : ''}
        <div class="tk-cut"></div><div class="tk-qr"><div class="qrw">${qr(o.door * 31)}<span class="shine"></span></div><p class="code" dir="ltr">${o.code.slice(0, 3)} ${o.code.slice(3)}</p>
        <div class="tk-row"><span>${t('validFor')} <b class="cd" data-until="${o.until}"></b></span><button class="copy" data-a="copyCode">${icon('copy', 16, 2)} ${t('copy')}</button></div></div></div>
        <p class="fine">${t('brightness')}</p></div>
      <div class="grow"></div><div class="foot two"><button class="cta2" data-a="walkTo" data-v="${o.mid}">${icon('walk', 19, 2)} ${t('directions')}</button><button class="cta" id="atm" data-a="push" data-v="machine" ${day && !o.ready ? 'disabled' : ''}>${day && !o.ready ? t('preparing') : (day ? t('collect') : t('atMachine'))}</button></div>`,
      mount: (el, X) => {
        if (!day || o.ready) return;
        const ps = el.querySelectorAll('.ps');
        X.later(() => ps[1].classList.add('done'), 1600);
        X.later(() => { ps[2].classList.add('done'); o.ready = true; const b = el.querySelector('#atm'); b.disabled = false; b.textContent = t('collect'); X.notify(t('readyT', { n: o.door }), t('readyL')); X.chime(); X.save(); }, 3600);
      }
    };
  },
  walk: (S, p) => {
    const id = PLACE[p.v] ? p.v : 'a', target = PLACE[id], isDuty = !!DUTY.find(d => d.id === id);
    const steps = target.steps, total = steps.reduce((x, st) => x + st.m, 0) || 1;
    const sname = st => L([st.fr, st.fr, st.ar || st.fr]) || t('theStreet');
    const stepT = (st, i) => i === 0 ? t('walkStart', { d: dist(st.m), s: sname(st) }) : t(st.t === 'L' ? 'walkL' : st.t === 'R' ? 'walkR' : 'walkS', { s: sname(st) });
    const place = { lat: target.lat, lon: target.lon };
    return {
      say: t('walkSay', { d: dist(target.m), m: mins(target.walk) }),
      html: `${nav({ title: t('directions') })}<div class="walkmap"><div class="cmap" id="wmap"></div><p class="mcredit">${t('mapCredit')}</p></div>
      <div class="pad wtxt"><div class="wstep"><span class="wi" id="wi">${icon('walk', 22, 2)}</span><div><h2 class="h2" id="wt">${stepT(steps[0], 0)}</h2><p class="lead" id="ws">${dist(target.m)}, ${mins(target.walk)}</p></div></div>
      <div class="wbar"><i id="wb"></i></div><p class="fine left wsrc">${isDuty ? t('exampleNote') : t('routeNote')}</p></div>
      <div class="grow"></div><div class="foot two">${gmBtn(place, 'cta2', t('gmapsShort'))}${S.order && !isDuty ? `<button class="cta" data-a="arrive">${t('arrived')}</button>` : `<button class="cta" data-a="back">${t('close')}</button>`}</div>`,
      mount: (el, X) => {
        const $ = s2 => el.querySelector(s2);
        const map = createMap($('#wmap'), { route: target.route, walker: true, youCls: 'dim', pins: [isDuty ? pDuty(target, { a: null }) : pMach(target, { a: null, on: true })], interactive: true, labels: true, labelList: labs(), inset: { top: 104, bottom: 8 }, fit: [YOU, target], pad: 54, maxS: 1.4 });
        const bounds = steps.reduce((acc, st) => (acc.push((acc.at(-1) || 0) + st.m / total), acc), []);
        let cur = 0;
        X.later(() => map.walk(9000, () => {
          $('#wt').textContent = isDuty ? t('walk3d') : t('walk3'); $('#ws').textContent = isDuty ? t('dutyOpen') : t('walk3L');
          $('#wi').classList.add('ok'); X.chime();
        }, e => {
          $('#wb').style.width = (e * 100) + '%';
          const i = bounds.findIndex(bd => e < bd - .001);
          if (i > 0 && i !== cur) { cur = i; $('#wt').textContent = stepT(steps[i], i); $('#ws').textContent = t('thenD', { d: dist(steps[i].m) }); $('#wi').classList.remove('bump'); void $('#wi').offsetWidth; $('#wi').classList.add('bump'); }
        }), 900);
      }
    };
  },
  machine: S => {
    const o = S.order, d = o.door - 1;
    return {
      dark: true, say: t('machineSay'),
      html: `${nav({ title: t('atMachineT') })}<div class="mscene ${o.mode === 'day' ? 'dayt' : ''}"><div class="mglow"></div>
        <div class="mach"><div class="mtop">${heart(22)}</div><div class="mscr" id="ms"><b>${t('scrHold')}</b><small>${t('scrOr')}</small></div>
        <div class="doors">${Array.from({ length: 24 }, (_, i) => `<div class="cell">${i === d ? `<span class="pbox">${art(o.pid, 44)}</span>` : ''}<div class="door${i === d ? ' mine' : ''}" ${i === d ? 'id="dm"' : ''}><em>${i + 1}</em></div></div>`).join('')}</div>
        <div class="mfoot"><span class="qrsticker">${icon('scan', 14, 2)}</span><span class="mline"></span><span class="callb"></span></div></div></div>
      <div class="pad mtxt"><h2 class="h2" id="mt">${t('m1T')}</h2><p class="lead" id="mx">${t('m1L', { c: o.code.slice(0, 3) + ' ' + o.code.slice(3), n: o.door })}</p></div>
      <div class="grow"></div><div class="foot" id="mf"><button class="cta" data-a="push" data-v="scan">${icon('scan', 20, 2)} ${t('scanMachine')}</button><button class="cta2" id="show">${t('showCode')}</button></div>`,
      mount: (el, X) => {
        const $ = s => el.querySelector(s);
        const open = how => {
          $('#mf').innerHTML = `<button class="cta" disabled><span class="spin"></span></button>`;
          $('#ms').innerHTML = `<b>${how}</b><small dir="ltr">${o.code.slice(0, 3)} ${o.code.slice(3)}</small>`;
          X.later(() => { $('#ms').innerHTML = `<b>${t('door')} ${o.door}</b><small>${t('codeOk')}</small>`; $('#dm').classList.add('lit'); $('#mt').textContent = t('m2T', { n: o.door }); $('#mx').textContent = t('m2L'); X.notify(t('codeOk'), t('m2T', { n: o.door })); }, 900);
          X.later(() => { $('#dm').classList.add('open'); $('.pbox').classList.add('out'); $('#mt').textContent = t('m3T'); $('#mx').textContent = t('m3L'); X.chime(true); X.burst($('.mach'), 18); }, 1800);
          X.later(() => { $('#mf').innerHTML = `<div class="two"><button class="cta2" data-a="push" data-v="help">${t('wrong')}</button><button class="cta" data-a="took">${t('gotIt')}</button></div>`; }, 3000);
        };
        $('#show').onclick = () => open(t('reading'));
        if (S.scanned) { S.scanned = false; X.later(() => open(t('machineFound')), 450); }
      }
    };
  },
  scan: () => ({
    dark: true, say: t('scanSay'),
    html: `<div class="scanscr"><div class="camfeed">${scene('cam', false, 'xMidYMid', '222 84 88 118')}<div class="sticker">${qr(99)}</div></div>
      ${nav({ title: t('scanMachine') })}
      <div class="vf"><i></i><i></i><i></i><i></i><span class="laser"></span></div>
      <p class="scantxt" id="st">${t('scanAim')}</p></div>`,
    mount: (el, X) => {
      X.later(() => { el.querySelector('.vf').classList.add('ok'); el.querySelector('#st').textContent = t('machineFound'); X.chime(); }, 2200);
      X.later(() => X.scanDone(), 3000);
    }
  }),
  help: () => ({
    say: t('helpT'),
    html: `${nav()}<div class="pad"><h1 class="lt">${t('helpT')}</h1><p class="lead">${t('helpL')}</p></div>
      <div class="pad"><div class="group">${['h1', 'h2', 'h3'].map(k => `<button class="row" data-a="helpSent"><span class="rt"><b>${t(k)}</b></span>${icon('chev', 18, 2)}</button>`).join('')}${row('video', t('talkPh'), t('talkPhL'), 'push', 'call')}</div></div>`
  }),
  done: S => {
    const o = S.order;
    return {
      say: t('doneSay'),
      html: `${nav({ close: true })}<div class="pad center"><div class="okmark big">${heart(92, 'beat2')}</div><h1 class="lt">${o?.mode === 'day' ? t('doneTday') : t('doneT')}</h1><p class="lead">${t('doneL', { n: o?.door ?? '' })}</p></div>
      <div class="pad"><button class="listenrow strong" data-a="say" data-v="dose">${icon('listen', 22, 2)}<span><b>${t('howTake')}</b><small>${t('howTakeL')}</small></span></button>
      <div class="group">${row('phone', t('worseT'), t('worseL', { d: dist(DUTY[0].m) }))}</div>
      <h3 class="h3">${t('howWasIt')}</h3><div class="seg sm wide">${['rate1', 'rate2', 'rate3'].map(k => `<button data-a="rate" data-v="${k}">${t(k)}</button>`).join('')}</div>
      <div class="receipt"><div><span>${o ? pname(o.pid) : ''}</span><span>${o ? money(P[o.pid].price) : ''}</span></div><div><span>${t('soldBy')}</span><span>${o ? t('pharmacyD', { d: dist(o.m) }) : ''}</span></div><div><span>${t('paidWith')}</span><span>${o?.method === 'gpay' ? 'Google Pay' : t('cardEnding')}</span></div></div></div>
      <div class="grow"></div><div class="foot"><button class="cta" data-a="finish">${t('backHome')}</button></div>`,
      mount: (el, X) => X.later(() => X.burst(el.querySelector('.okmark'), 22), 300)
    };
  },
  faq: () => ({
    say: t('faqT'),
    html: `${nav({ title: t('faqT') })}<div class="pad"><h1 class="lt">${t('faqT')}</h1></div>
      <div class="pad faq">${[1, 2, 3, 4, 5].map(i => `<details${i === 1 ? ' open' : ''}><summary><span>${t('f' + i + 'q')}</span>${icon('chev', 18, 2)}</summary><p>${t('f' + i + 'a')}</p></details>`).join('')}</div>`
  }),
  privacy: () => ({
    say: t('whatWeKeep'),
    html: `${nav({ title: t('privacy') })}<div class="pad"><h1 class="lt">${t('whatWeKeep')}</h1><p class="lead">${t('privL')}</p>
      <ul class="list">${[1, 2, 3, 4, 5].map(i => `<li>${t('priv' + i)}</li>`).join('')}</ul></div>`
  })
};

// Ring that empties as the 30 minutes pass.
export const ringSVG = o => `<svg viewBox="0 0 44 44" class="cdr"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" class="cdp" data-until="${o.until}" pathLength="100"/></svg>`;

// Bottom sheets
export const SHEETS = {
  pay: S => {
    const p = P[S.pid], m = machOf(S);
    return `<span class="grab"></span><div class="shh">${logo(64)}<button class="nb" data-a="closeSheet" aria-label="${t('close')}">${icon('close', 20, 2.2)}</button></div>
    <div class="paycard"><span class="chip"></span><span class="pcn" dir="ltr">•••• •••• •••• 4242</span><span class="pcb">${heart(30)}</span><span class="pcs"></span></div>
    <div class="group"><div class="row"><span class="ra sm">${art(S.pid, 46)}</span><span class="rt"><b>${pname(S.pid)}</b><small>${t('pharmacyD', { d: dist(m.m) })}</small></span><span class="price">${money(p.price)}</span></div></div>
    <h3 class="h3">${t('payWith')}</h3><div class="group">
      <button class="row" data-a="method" data-v="card"><span class="ri">${icon('card', 20)}</span><span class="rt"><b>${t('bankCard')}</b><small>${t('cardEnding')}</small></span><span class="radio${S.method !== 'gpay' ? ' on' : ''}" data-m="card"></span></button>
      <button class="row" data-a="method" data-v="gpay"><span class="ri gp">G</span><span class="rt"><b>Google Pay</b><small>${t('gpayL')}</small></span><span class="radio${S.method === 'gpay' ? ' on' : ''}" data-m="gpay"></span></button></div>
    <div class="total"><span>${t('total')}</span><b>${money(p.price)}</b></div>
    <button class="cta" id="payb" data-a="doPay">${icon('lock', 18, 2)} ${t('pay', { p: money(p.price) })}</button>
    <p class="fine">${t('payFine')}</p>`;
  },
  pharm: (S, id) => {
    const m = MACH.find(x => x.id === id), i = MACH.indexOf(m), n = night(S);
    return `<span class="grab"></span><div class="shh"><div class="phd"><span class="mi">${heart(26)}</span><span class="rt"><b>${t('pharmacyD', { d: dist(m.m) })}</b><small>${mins(m.walk)}</small></span></div><button class="nb" data-a="closeSheet" aria-label="${t('close')}">${icon('close', 20, 2.2)}</button></div>
    <div class="badges"><span class="badge ${n ? 'night' : 'open'}">${n ? t('closedMachineOpen') : t('openMachineWindow')}</span><span class="badge">${t('cooled')}</span><span class="badge">${t('cashless')}</span>${exb()}</div>
    <h3 class="h3">${t('inThisMachine')}</h3><div class="shelf">${['para', 'saline', 'vitc', 'thermo', 'plaster', 'magne'].map(k => `<button class="shelfi${P[k].stock[i] ? '' : ' off'}" data-a="product" data-v="${k}">${art(k, 64)}<small>${P[k].stock[i] ? P[k].stock[i] : t('outShort')}</small></button>`).join('')}</div>
    <div class="two" style="margin-top:18px"><button class="cta2" data-a="walkTo" data-v="${m.id}">${icon('walk', 19, 2)} ${t('directions')}</button><button class="cta" data-a="push" data-v="search">${t('buyHere')}</button></div>
    <div class="gmrow">${gmBtn({ lat: m.lat, lon: m.lon }, 'link')}</div><p class="fine">${t('exampleNote')}</p>`;
  },
  duty: (S, id) => {
    const d = DUTY.find(x => x.id === id);
    return `<span class="grab"></span><div class="shh"><div class="phd"><span class="mi duty">${icon('cross', 18, 2)}</span><span class="rt"><b>${t('dutyD', { d: dist(d.m) })}</b><small>${mins(d.walk)}</small></span></div><button class="nb" data-a="closeSheet" aria-label="${t('close')}">${icon('close', 20, 2.2)}</button></div>
    <div class="badges"><span class="badge open">${t('dutyOpen')}</span>${exb()}</div>
    <p class="lead" style="margin-top:14px">${t('dutySheetL')}</p>
    <div class="two"><button class="cta2" data-a="walkTo" data-v="${d.id}">${icon('walk', 19, 2)} ${t('directions')}</button>${gmBtn({ lat: d.lat, lon: d.lon }, 'cta', t('gmapsShort'))}</div>
    <p class="fine">${t('dutyNote')}</p>`;
  },
  ph: (S, id) => {
    const ph = PHARMA.find(x => x.id === id);
    return `<span class="grab"></span><div class="shh"><div class="phd"><span class="mi ph">${CROSS(16)}</span><span class="rt"><b><bdi>${ph.name}</bdi></b><small>${dist(ph.m)}, ${mins(walkMin(ph.m))}</small></span></div><button class="nb" data-a="closeSheet" aria-label="${t('close')}">${icon('close', 20, 2.2)}</button></div>
    ${ph.addr ? `<p class="addr">${icon('pin', 16, 2)} <bdi>${ph.addr}</bdi></p>` : ''}
    <div class="badges"><span class="badge">${t('pharmacy')}</span><span class="badge">${t('openData')}</span></div>
    <p class="lead" style="margin-top:12px">${t('phSheetL')}</p>
    ${gmBtn(ph, 'cta', t('goGmaps'))}
    <p class="fine">${t('phDataL')}</p>`;
  },
  voice: () => `<div class="vbox"><button class="nb vclose" data-a="closeSheet" aria-label="${t('close')}">${icon('close', 20, 2.2)}</button>
    <p class="vhint" id="vh">${t('listening')}</p><div class="vorb"><i></i><i></i><i></i></div>
    <p class="vtext" id="vt"></p><div id="vres"></div><p class="vfine">${t('voiceFine')}</p></div>`
};
