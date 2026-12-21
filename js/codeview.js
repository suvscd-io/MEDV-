// The code at the machine, full screen: always white (a phone screen is read best by the machine's reader when it is
// bright and white), the QR as large as the screen allows, the PIN in very large digits, and the screen kept on.
// A web app cannot change the phone's brightness, so a tip asks for it.
import { t, lang } from './i18n.js';
import { icon, logo, pname } from './kit.js';
import { activeOrder, API } from './state.js';
import { qrSvg, pinFmt, street, tag, SCR } from './screens.js';

// Keep the screen on while the code is shown; the phone drops the lock when the app is hidden, so ask again on return
let lock = null, want = false;
const relock = () => { if (want && document.visibilityState === 'visible' && !lock) screenLock(); };
export async function screenLock() {
  want = true; document.addEventListener('visibilitychange', relock);
  try { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener?.('release', () => { lock = null; }); } catch (e) { lock = null; }
}
export function screenUnlock() {
  want = false; document.removeEventListener('visibilitychange', relock);
  const l = lock; lock = null; l?.release?.().catch(() => {});
}

export function codeView() {
  const o = activeOrder();
  if (!o) return SCR.orders();
  return { cls: 'fixed codescr', dark: true, bar: '#FFFFFF', html: `<div class="cv" data-cv>
    <div class="ctop"><button class="ib cclose" data-a="back" aria-label="${t('close')}">${icon('close', 18, 2)}</button>${logo(70)}${tag()}</div>
    <div class="cmid">
      <p class="cshow">${t('codeShow')}</p>
      <button class="cqr" aria-label="${t('codeTapBig')}">${qrSvg('MEDV-DEMO-' + o.code, 'Q')}</button>
      <div class="cpinw"><p class="cpl">${t('pinL')}</p><div class="cpin num" dir="ltr">${pinFmt(o.pin)}</div></div>
      <p class="cmeta"><b>${pname(o.k)}</b>${lang === 'ar' ? '، ' : ', '}<bdi>${street(o.mach)}</bdi></p>
      <p class="chint" aria-live="polite">${t('codeTapBig')}</p>
    </div>
    <div class="cbot">
      <p class="ctip">${icon('sun', 18, 2)}${t('brightTip')}</p>
      <button class="btn w" data-a="replace" data-v="machine">${t('codeDemo')}</button>
    </div></div>`,
  mount: el => {
    screenLock();
    const cv = el.querySelector('[data-cv]'), hint = el.querySelector('.chint');
    el.querySelector('.cqr').addEventListener('click', () => {
      const big = cv.classList.toggle('qronly'); API.haptic(8);
      hint.textContent = t(big ? 'codeTapBack' : 'codeTapBig');
    });
  },
  unmount: () => screenUnlock() };
}
