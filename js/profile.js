// The profile: health information, family, settings and privacy. Everything stays on this phone (localStorage) and the screens say so.
// The demo (/demo/) adds a demo account with a phone sign-in (no SMS is sent: the code shows in a banner), the test scenario and the buying choices.
// The real app has no account: nothing to sign in to, nothing to send.
import { t, lang } from './i18n.js';
import { icon, logo } from './kit.js';
import { S, save, forgetMe, dropDoses, exportData, API } from './state.js';
import { DEMO } from './mode.js';
import { esc, bar, barScroll, seg, langSeg, crossIc } from './screens.js';
import { ALLERGIES, ILLS, algKey, illKey, ageOf } from './health.js';

/* ---------- Phone numbers ---------- */
// A Moroccan mobile number (06 or 07, 10 digits; +212, 00212 or 212 accepted) in the 0612345678 form, or null
export function phoneOk(s) {
  let d = String(s ?? '').replace(/[\s.\-()/]/g, '');
  for (const pre of ['+212', '00212']) if (d.startsWith(pre)) d = d.slice(pre.length);
  if (d.startsWith('212') && d.length === 12) d = d.slice(3);
  if (/^[67]\d{8}$/.test(d)) d = '0' + d;
  return /^0[67]\d{8}$/.test(d) ? d : null;
}
export const fmtPhone = d => String(d || '').replace(/(\d{2})(?=\d)/g, '$1 ');

/* ---------- Small parts ---------- */
const REL = { child: 'relChild', parent: 'relParent', partner: 'relPartner', other: 'relOther' };
const relT = r => t(REL[r] || 'relOther');
const sep = () => (lang === 'ar' ? '، ' : ', ');
const yearNow = () => new Date().getFullYear();
const yearOk = v => { const y = parseInt(v, 10); return y >= 1900 && y <= yearNow() ? y : null; };
const kgOk = v => { const w = parseInt(v, 10); return w >= 1 && w <= 250 ? w : null; };
const ageTxt = y => { const a = ageOf(y); return a == null ? '' : a < 1 ? t('under1') : t('nYears', { n: a }); };
const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => [...w][0]).join('').toUpperCase();
const chev = () => icon('chev', 18);
const row = (attrs, ic, title, sub = '', right = chev()) => `<button class="row" ${attrs}><span class="ri">${ic}</span><span class="rt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span>${right ? `<span class="rr">${right}</span>` : ''}</button>`;
const toggle = (k, title, sub) => `<button class="row" data-tg="${k}" role="switch" aria-checked="${!!S[k]}"><span class="rt"><b>${title}</b><span>${sub}</span></span><span class="tgl ${S[k] ? 'on' : ''}"></span></button>`;
const sheetHead = title => `<div class="grab" style="margin-top:2px"></div><div class="co-hd"><h2 class="h2">${title}</h2><button class="ib" data-close aria-label="${t('close')}">${icon('close', 16, 2)}</button></div>`;
const bindClose = card => card.querySelector('[data-close]')?.addEventListener('click', () => API.closeModal());

export function healthSum() {
  const h = S.health, out = [];
  if (h.weight) out.push(`${h.weight} ${t('kgU')}`);
  if (h.birth) out.push(ageTxt(h.birth));
  for (const a of h.allergies) out.push(t(algKey(a)));
  if (h.allergyOther) out.push(esc(h.allergyOther));
  for (const i of h.ills) out.push(t(illKey(i)));
  if (h.preg) out.push(t('hPreg'));
  return out.join(sep());
}
const famSub = f => [relT(f.rel), f.birth ? ageTxt(f.birth) : '', f.weight ? `${f.weight} ${t('kgU')}` : ''].filter(Boolean).join(sep());

/* ---------- Profile ---------- */
function meBody() {
  const me = S.me, name = me.name.trim(), signed = me.signed, sum = healthSum();
  return `<div class="mehd in">
      <span class="mav${name ? '' : ' none'}" aria-hidden="true">${name ? esc(initials(name)) : icon('me', 28)}</span>
      <div class="mehdt"><h1 class="mename">${esc(name) || t(DEMO ? 'guest' : 'tabMe')}</h1>
        <p class="mesub">${!DEMO ? t('rMeSub') : signed ? `<bdi dir="ltr">${fmtPhone(me.phone)}</bdi>` : t('methodNone')}</p></div>
    </div>
    ${DEMO ? `<div class="in"><p class="medemo">${icon('lock', 15)}<span>${t('demoAcct')}</span></p></div>
    ${signed ? '' : `<div class="in"><div class="mesign"><p>${t('signinL')}</p><button class="btn w" data-a="push" data-v="signin">${t('signinBtn')}</button></div></div>`}

    <div class="sec mesec"><div class="sech"><h2 class="h2">${t('acctT')}</h2></div><div class="list">
      ${row('data-edit="name"', icon('me', 20), t('fName'), esc(name) || t('addL'))}
      ${row('data-a="push" data-v="signin"', icon('phone', 20), t('fPhone'), signed ? `<bdi dir="ltr">${fmtPhone(me.phone)}</bdi>` : t('signinBtn'))}
      ${row('data-edit="email"', icon('mail', 20), t('fEmail'), S.email ? `<bdi>${esc(S.email)}</bdi>` : t('fEmailL'))}
      <div class="row"><span class="ri">${icon('lock', 20)}</span><span class="rt"><b>${t('fMethod')}</b><span>${t(signed ? 'methodPhone' : 'methodNone')}</span></span></div>
    </div></div>` : ''}

    <div class="sec mesec"><div class="sech"><h2 class="h2">${t(DEMO ? 'healthFamT' : 'rYouFam')}</h2></div><div class="list">
      ${DEMO ? '' : row('data-edit="name"', icon('me', 20), t('fName'), esc(name) || t('addL'))}
      ${row('data-a="push" data-v="health"', crossIc(18), t('healthT'), sum || t('healthNone'))}
      ${S.family.map(f => row(`data-fam="${esc(f.id)}"`, `<span class="fav">${esc(initials(f.name || relT(f.rel)))}</span>`, esc(f.name) || relT(f.rel), famSub(f))).join('')}
      ${row('data-fam="new"', icon('plus', 20), t('famAdd'), t(DEMO ? 'famL' : 'rFamL'), '')}
    </div><p class="fine in" style="margin-top:10px">${t('privStays')}</p></div>

    ${DEMO ? `<div class="sec mesec in"><h2 class="h2">${t('payPref')}</h2><div style="margin-top:12px">${seg('pay', [['app', t('lfApp')], ['card', t('segCard')], ['cash', t('segCash')]], ['app', 'card', 'cash'].includes(S.pay) ? S.pay : 'app')}</div>
      <p class="fine" style="margin-top:10px">${t('noCard')}</p></div>

    <div class="sec mesec"><div class="sech"><h2 class="h2">${t('lfT')}</h2></div><div class="list">
      ${toggle('lfMail', t('lfMailT'), t('lfMailL'))}${toggle('lfPaper', t('lfPaperT'), t('lfPaperL'))}
    </div></div>` : ''}

    <div class="sec mesec in"><h2 class="h2">${t('prefT')}</h2>
      <p class="k mek">${t('language')}</p>${langSeg()}
      <p class="k mek">${t('appearance')}</p>${seg('theme', [['light', t('light')], ['dark', t('dark')], ['auto', t('atNight')]], S.theme)}
      ${DEMO ? `<p class="k mek">${t('scenario')}</p>${seg('scen', [['night', t('night')], ['day', t('day')]], S.scen)}<p class="fine" style="margin-top:10px">${t('scenarioL')}</p>` : ''}</div>
    <div class="list" style="margin-top:10px">${toggle('sound', t('sounds'), t(DEMO ? 'soundsL' : 'rSoundsL'))}${toggle('haptic', t('haptics'), t('hapticsL'))}</div>

    <div class="sec mesec"><div class="sech"><h2 class="h2">${t('privacy')}</h2></div><div class="list">
      ${row('data-a="push" data-v="privacy"', icon('shield', 20), t('privacy'), t('privStays'))}
      ${row('data-export', icon('download', 20), t('exportT'), t('exportL'), '')}
      ${row('data-wipe', icon('close', 20), t('wipeT'), t(DEMO ? 'wipeL' : 'rWipeL'), '')}
    </div></div>

    <div class="sec mesec"><div class="sech"><h2 class="h2">${t('aideT')}</h2></div><div class="list">
      ${row('data-a="push" data-v="faq"', icon('help', 20), t('faqT'), t('faqL'))}
      ${row('data-a="push" data-v="help"', crossIc(18), t('helpNight'), t('hnMe'))}
      <a class="row" href="tel:141"><span class="ri">${icon('phone', 20)}</span><span class="rt"><b>${t('emergency')}</b><span>${t('emergencyL')}</span></span><span class="rr">${chev()}</span></a>
      ${row('data-a="push" data-v="about"', icon('info', 20), t('about'), t('aboutS'))}
      ${row('data-a="push" data-v="credits"', icon('photo', 20), t('creditsT'), t('creditsL'))}
      <button class="row" data-a="install" hidden><span class="ri">${icon('download', 20)}</span><span class="rt"><b>${t('installT')}</b><span>${t('installL')}</span></span></button>
      ${row('data-a="replay"', icon('door', 20), t('replayWelcome'), '', '')}
    </div></div>
    ${DEMO ? '' : `<div class="sec mesec"><div class="list"><a class="row" href="demo/" target="_blank" rel="noopener"><span class="ri">${icon('scan', 20)}</span><span class="rt"><b>${t('rTourT')}</b><span>${t('rTourL')}</span></span><span class="rr">${icon('ext', 18)}</span></a></div></div>`}
    ${DEMO && signed ? `<div class="in sec"><button class="btn w ghost" data-signout>${t('signOut')}</button></div>` : ''}
    <div class="in sec meend"><p class="fine">${t(DEMO ? 'aboutL' : 'rAboutL')}</p></div>`;
}

export const meScreen = () => ({ tab: 'me', cls: 'mescr', html: `<div class="reveal" data-meb style="padding-top:22px">${meBody()}</div>`,
  mount: el => {
    const box = el.querySelector('[data-meb]');
    const paint = () => { box.innerHTML = meBody(); showInstall(); };
    const showInstall = () => { const ins = box.querySelector('[data-a=install]'); if (ins && API.canInstall()) ins.hidden = false; };
    showInstall();
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-edit],[data-fam],[data-export],[data-wipe],[data-signout],[data-tg]'); if (!b || !box.contains(b)) return;
      if (b.dataset.tg) { const k = b.dataset.tg; S[k] = !S[k]; save(); b.querySelector('.tgl').classList.toggle('on', S[k]); b.setAttribute('aria-checked', String(S[k])); API.haptic(8); return; }
      if (b.dataset.edit) return editSheet(b.dataset.edit, paint);
      if (b.dataset.fam) return famSheet(b.dataset.fam, paint);
      if (b.hasAttribute('data-export')) return download();
      if (b.hasAttribute('data-wipe')) return wipeSheet();
      if (b.hasAttribute('data-signout')) return signOutSheet(paint);
    });
  } });

/* ---------- Sheets ---------- */
function editSheet(kind, done) {
  const mail = kind === 'email', val = mail ? S.email : S.me.name;
  API.modal(`${sheetHead(t(mail ? 'fEmail' : 'siName'))}
    <label class="fld">${icon(mail ? 'mail' : 'me', 19)}<input name="v" ${mail ? 'type="email" inputmode="email" autocomplete="email" dir="ltr"' : 'type="text" autocomplete="given-name" autocapitalize="words"'} maxlength="${mail ? 80 : 40}" value="${esc(val)}" placeholder="${t(mail ? 'emailPh' : 'siName')}" aria-label="${t(mail ? 'fEmail' : 'siName')}"></label>
    ${mail ? `<p class="fine" style="margin-top:8px">${t('fEmailL')}</p>` : ''}<p class="fine ferr" hidden role="alert">${t('emailBad')}</p>
    <div class="btns" style="margin-top:18px"><button class="btn w" data-ok>${t('saveBtn')}</button></div>`, card => {
    bindClose(card);
    const inp = card.querySelector('input'); setTimeout(() => inp.focus({ preventScroll: true }), 380);
    const ok = () => {
      const v = inp.value.trim();
      if (mail && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { card.querySelector('.ferr').hidden = false; return; }
      if (mail) S.email = v; else S.me.name = v;
      save(); API.closeModal(); API.haptic(8); done();
    };
    card.querySelector('[data-ok]').onclick = ok;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  });
}

function famSheet(id, done) {
  const f = S.family.find(x => x.id === id) || { id: '', name: '', rel: 'child', birth: null, weight: null };
  let rel = f.rel;
  API.modal(`${sheetHead(t(f.id ? 'famEdit' : 'famAdd'))}
    <p class="fl">${t('fName')}</p><label class="fld"><input name="fname" autocomplete="off" autocapitalize="words" maxlength="40" value="${esc(f.name)}" aria-label="${t('fName')}"></label>
    <p class="fl">${t('famRel')}</p><div class="hchips" role="group" aria-label="${t('famRel')}">${['child', 'parent', 'partner', 'other'].map(r => `<button data-rel="${r}" class="${r === rel ? 'on' : ''}" aria-pressed="${r === rel}">${relT(r)}</button>`).join('')}</div>
    <div class="ftwo"><div><p class="fl">${t('hBirth')}</p><label class="fld"><input name="fbirth" inputmode="numeric" maxlength="4" dir="ltr" placeholder="2015" value="${f.birth ?? ''}" aria-label="${t('hBirth')}"></label></div>
      <div><p class="fl">${t('hWeight')}</p><label class="fld"><input name="fweight" inputmode="numeric" maxlength="3" dir="ltr" placeholder="20" value="${f.weight ?? ''}" aria-label="${t('hWeight')}"><span class="u">${t('kgU')}</span></label></div></div>
    <p class="fine" style="margin-top:12px">${t('privStays')}</p>
    <div class="btns" style="margin-top:16px"><button class="btn w" data-fsave>${t('saveBtn')}</button>${f.id ? `<button class="btn w ghost" data-fdel>${t('famDel')}</button>` : ''}</div>`, card => {
    bindClose(card);
    card.querySelectorAll('[data-rel]').forEach(b => b.addEventListener('click', () => {
      rel = b.dataset.rel; API.haptic(6);
      card.querySelectorAll('[data-rel]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    }));
    const v = n => card.querySelector(`input[name=${n}]`).value;
    card.querySelector('[data-fsave]').onclick = () => {
      const item = { id: f.id || 'f' + Date.now().toString(36), name: v('fname').trim(), rel, birth: yearOk(v('fbirth')), weight: kgOk(v('fweight')) };
      const i = S.family.findIndex(x => x.id === item.id);
      if (i >= 0) S.family[i] = item; else S.family.push(item);
      save(); API.closeModal(); API.haptic(10); API.toast(t('hSaved')); done();
    };
    card.querySelector('[data-fdel]')?.addEventListener('click', () => { S.family = S.family.filter(x => x.id !== f.id); dropDoses(f.id); save(); API.closeModal(); done(); });
  });
}

function signOutSheet(done) {
  API.modal(`<div class="grab" style="margin-top:2px"></div><div class="locask"><span class="li mic">${icon('door', 26)}</span><h2 class="h2">${t('signOutAsk')}</h2><p class="p">${t('signOutL')}</p>
    <div class="btns"><button class="btn w" data-keep>${t('keepData')}</button><button class="btn w ghost" data-drop>${t('dropData')}</button><button class="btn w ghost" data-no>${t('cancelBtn')}</button></div></div>`, card => {
    card.querySelector('[data-no]').onclick = () => API.closeModal();
    card.querySelector('[data-keep]').onclick = () => { S.me.signed = false; S.me.phone = ''; save(); API.closeModal(); API.toast(t('signedOut')); done(); };
    card.querySelector('[data-drop]').onclick = () => { forgetMe(); API.closeModal(); API.toast(t('signedOut')); done(); };
  });
}

function wipeSheet() {
  API.modal(`<div class="grab" style="margin-top:2px"></div><div class="locask"><span class="li mic">${icon('close', 26)}</span><h2 class="h2">${t('wipeAsk')}</h2><p class="p">${t(DEMO ? 'wipeAskL' : 'rWipeAskL')}</p>
    <div class="btns"><button class="btn w" data-wipeok>${t('wipeT')}</button><button class="btn w ghost" data-no>${t('cancelBtn')}</button></div></div>`, card => {
    card.querySelector('[data-no]').onclick = () => API.closeModal();
    card.querySelector('[data-wipeok]').onclick = () => { API.closeModal(true); API.resetAll(t('wiped'), 'me'); };
  });
}

function download() {
  const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = `medv-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  API.toast(t('exported')); API.haptic(8);
}

/* ---------- Ma santé ---------- */
const why = k => `<span class="why">${t(k)}</span>`;
const hTog = (k, label, w) => `<button class="row" data-hf="${k}" role="switch" aria-checked="${!!S.health[k]}"><span class="rt"><b>${t(label)}</b>${why(w)}</span><span class="tgl ${S.health[k] ? 'on' : ''}"></span></button>`;
const chip = (attr, v, label, on) => `<button ${attr}="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${label}</button>`;

export const healthScreen = () => {
  const h = S.health;
  return { cls: 'hscr', html: `${bar(t('healthT'))}
    <div class="in reveal"><h1 class="ttl">${t('healthT')}</h1><p class="lead">${t('healthL')}</p></div>
    <div class="list sec hnums">
      <label class="row hnum"><span class="rt"><b>${t('hBirth')}</b>${why('hBirthWhy')}</span><span class="fld sm"><input name="birth" inputmode="numeric" maxlength="4" dir="ltr" placeholder="1990" value="${h.birth ?? ''}" aria-label="${t('hBirth')}"></span></label>
      <label class="row hnum"><span class="rt"><b>${t('hWeight')}</b>${why('hWeightWhy')}</span><span class="fld sm"><input name="weight" inputmode="numeric" maxlength="3" dir="ltr" placeholder="70" value="${h.weight ?? ''}" aria-label="${t('hWeight')}"><span class="u">${t('kgU')}</span></span></label>
    </div>
    <div class="sec in"><h2 class="h2">${t('hAllergies')}</h2><p class="why wl">${t('hAllergiesWhy')}</p>
      <div class="hchips wrap">${ALLERGIES.map(a => chip('data-alg', a, t(algKey(a)), h.allergies.includes(a))).join('')}</div>
      <label class="fld" style="margin-top:12px"><input name="allergyOther" maxlength="80" value="${esc(h.allergyOther)}" placeholder="${t('hAllergyOther')}" aria-label="${t('hAllergyOther')}"></label></div>
    <div class="sec in"><h2 class="h2">${t('hIlls')}</h2><p class="why wl">${t('hIllsWhy')}</p>
      <div class="hchips wrap">${ILLS.map(i => chip('data-ill', i, t(illKey(i)), h.ills.includes(i))).join('')}</div></div>
    <div class="sec"><div class="sech"><h2 class="h2">${t('hMore')}</h2></div><div class="list">
      ${hTog('preg', 'hPreg', 'hPregWhy')}${hTog('alcohol', 'hAlcohol', 'hAlcoholWhy')}${hTog('lowsalt', 'hLowsalt', 'hLowsaltWhy')}${hTog('paraMeds', 'hParaMeds', 'hParaMedsWhy')}
    </div></div>
    <div class="sec in"><h2 class="h2">${t('hMeds')}</h2><p class="why wl">${t('hMedsWhy')}</p>
      <label class="fld area"><textarea name="meds" rows="3" maxlength="400" placeholder="${t('hMedsPh')}" aria-label="${t('hMeds')}">${esc(h.meds)}</textarea></label></div>
    <div class="in sec hend"><p class="fine hsaved" aria-live="polite">${icon('lock', 14)}<span>${t('privStays')}</span></p></div>`,
  mount: el => {
    barScroll(el);
    const said = el.querySelector('.hsaved span');
    let tm;
    const saved = () => { save(); said.textContent = t('hSaved'); clearTimeout(tm); tm = setTimeout(() => { said.textContent = t('privStays'); }, 1800); };
    el.addEventListener('input', e => {
      const n = e.target.name; if (!n) return;
      const v = e.target.value;
      if (n === 'birth') S.health.birth = yearOk(v);
      else if (n === 'weight') S.health.weight = kgOk(v);
      else if (n === 'allergyOther' || n === 'meds') S.health[n] = v.trim();
      else return;
      saved();
    });
    el.addEventListener('click', e => {
      const c = e.target.closest('[data-alg],[data-ill]');
      if (c) {
        const [list, v] = c.dataset.alg ? [S.health.allergies, c.dataset.alg] : [S.health.ills, c.dataset.ill];
        const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v);
        c.classList.toggle('on', i < 0); c.setAttribute('aria-pressed', String(i < 0)); API.haptic(6); saved(); return;
      }
      const f = e.target.closest('[data-hf]');
      if (f) { const k = f.dataset.hf; S.health[k] = !S.health[k]; f.querySelector('.tgl').classList.toggle('on', S.health[k]); f.setAttribute('aria-checked', String(S.health[k])); API.haptic(8); saved(); }
    });
  } };
};

/* ---------- Demo sign-in ---------- */
export const signinScreen = (p = {}) => {
  if (p.step === 'code') {
    if (!p.code) p.code = String(100000 + Math.floor(Math.random() * 900000));
    const codeTxt = () => `${p.code.slice(0, 3)} ${p.code.slice(3)}`;
    return { cls: 'siscr', html: `${bar()}
      <div class="in reveal si"><h1 class="ttl">${t('codeT')}</h1><p class="lead">${t('codeFor', { n: `<bdi dir="ltr">${fmtPhone(p.phone)}</bdi>` })}</p>
        <div class="demob" role="note">${icon('info', 18)}<span>${t('smsDemo')} <b class="num" dir="ltr">${codeTxt()}</b></span></div>
        <div class="otp" dir="ltr" role="group" aria-label="${t('codeT')}">${[0, 1, 2, 3, 4, 5].map(i => `<input inputmode="numeric" maxlength="6" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="${t('codeDigit', { i: i + 1 })}">`).join('')}</div>
        <p class="fine cerr" hidden role="alert">${t('codeBad')}</p>
        <div class="silinks"><button class="link" data-newcode>${t('codeNew')}</button><button class="link" data-a="back">${t('codeChange')}</button></div>
        <div class="btns sibtm"><button class="btn w ghost" data-guest>${t('siGuest')}</button></div></div>`,
    mount: el => {
      const bx = [...el.querySelectorAll('.otp input')], otp = el.querySelector('.otp'), err = el.querySelector('.cerr');
      const fill = (from, d) => d.split('').forEach((c, j) => { if (bx[from + j]) bx[from + j].value = c; });
      const check = () => {
        const v = bx.map(x => x.value).join('');
        if (v.length < 6) return;
        if (v === p.code) {
          S.me.signed = true; S.me.phone = p.phone; if (p.name) S.me.name = p.name; save();
          bx.forEach(x => x.blur()); API.haptic(14);
          API.toast(S.me.name ? t('welcomeN', { n: S.me.name }) : t('signedIn'));
          API.tab('me');
        } else {
          err.hidden = false; API.haptic(30);
          otp.classList.remove('shake'); void otp.offsetWidth; otp.classList.add('shake');
          bx.forEach(x => { x.value = ''; }); bx[0].focus();
        }
      };
      bx.forEach((b, i) => {
        b.addEventListener('input', () => {
          const d = b.value.replace(/\D/g, '');
          // Several digits at once: pasted, or filled by the phone from the SMS
          if (d.length > 1) fill(i, d.slice(0, 6 - i)); else b.value = d;
          if (d) err.hidden = true;
          const next = bx.find(x => !x.value);
          if (d && next) next.focus();
          check();
        });
        b.addEventListener('keydown', e => {
          if (e.key === 'Backspace' && !b.value && i > 0) { e.preventDefault(); bx[i - 1].value = ''; bx[i - 1].focus(); }
          else if (e.key === 'ArrowLeft' && i > 0) bx[i - 1].focus();
          else if (e.key === 'ArrowRight' && i < 5) bx[i + 1].focus();
        });
        b.addEventListener('paste', e => { const d = (e.clipboardData?.getData('text') || '').replace(/\D/g, ''); if (d) { e.preventDefault(); fill(0, d.slice(0, 6)); check(); } });
        b.addEventListener('focus', () => b.select());
      });
      setTimeout(() => bx[0].focus({ preventScroll: true }), 450);
      el.querySelector('[data-newcode]').onclick = () => {
        p.code = String(100000 + Math.floor(Math.random() * 900000));
        const n = el.querySelector('.demob .num'); n.textContent = codeTxt(); n.parentElement.parentElement.classList.remove('pop'); void n.offsetWidth; n.parentElement.parentElement.classList.add('pop');
        bx.forEach(x => { x.value = ''; }); err.hidden = true; bx[0].focus(); API.haptic(8);
      };
      el.querySelector('[data-guest]').onclick = () => API.tab('me');
    } };
  }
  return { cls: 'siscr', html: `${bar()}
    <div class="in reveal si"><span class="silogo">${logo(86)}</span><h1 class="ttl">${t('siT')}</h1><p class="lead">${t('siL')}</p>
      <p class="fl">${t('siName')}</p><label class="fld">${icon('me', 19)}<input name="name" type="text" autocomplete="given-name" autocapitalize="words" maxlength="40" value="${esc(p.name ?? S.me.name)}" aria-label="${t('siName')}"></label>
      <p class="fl">${t('siPhone')}</p><label class="fld">${icon('phone', 19)}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" maxlength="20" placeholder="06 12 34 56 78" value="${esc(p.phone ? fmtPhone(p.phone) : '')}" aria-label="${t('siPhone')}"></label>
      <p class="fine ferr" hidden role="alert">${t('siBad')}</p>
      <div class="btns sibtm"><button class="btn w" data-send disabled>${t('siSend')}</button><button class="btn w ghost" data-guest>${t('siGuest')}</button></div></div>`,
  mount: el => {
    const ph = el.querySelector('input[name=phone]'), nm = el.querySelector('input[name=name]'), send = el.querySelector('[data-send]'), bad = el.querySelector('.ferr');
    const upd = () => { const ok = phoneOk(ph.value); send.disabled = !ok; if (ok) bad.hidden = true; else if (ph.value.replace(/\D/g, '').length >= 10) bad.hidden = false; return ok; };
    ph.addEventListener('input', upd); ph.addEventListener('blur', () => { if (ph.value.trim() && !phoneOk(ph.value)) bad.hidden = false; });
    upd();
    const go = () => { const ok = upd(); if (ok) API.go('signin', { step: 'code', phone: ok, name: nm.value.trim() }); };
    send.onclick = go;
    ph.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    el.querySelector('[data-guest]').onclick = () => API.back();
    setTimeout(() => (nm.value ? ph : nm).focus({ preventScroll: true }), 450);
  } };
};
