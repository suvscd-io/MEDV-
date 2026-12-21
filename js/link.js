// The link between the customer app and the pharmacist screen (demo, same browser only).
// This module is the only reader and writer of the pharmacist's record (localStorage key medv-ph) and of the
// screen's heartbeat (medv-ph-alive). The app never writes them; the pharmacist screen never writes the app's medv4.
// Both pages listen to the browser's storage event for the other's key. Every value here is an example.
import { P, LANES, laneName } from './kit.js';

export const PH_KEY = 'medv-ph', ALIVE_KEY = 'medv-ph-alive';
export const HOME = 'a';                 // the example machine of "your pharmacy"
export const BEAT_MS = 2000, ALIVE_MS = 6000;
export const CALL_MS = 180000;           // a call or an order waits 3 minutes, then it is missed
export const WARM_C = 25;                // sales stop above 25 °C (plan, page 15)
export const EXPIRY_DAYS = 30;           // a lane stops selling 30 days before its best-before date
export const LOCKED = ['ibu', 'antibio', 'codeine']; // prescription: never in the machine, whatever the setting

const LEVELS = ['simple', 'ask', 'no'];
const BASE_LV = Object.fromEntries(Object.keys(P).map(k => [k, P[k].lv]));
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const arr = v => Array.isArray(v) ? v : [];

/** The pharmacist's record, with defaults for anything missing or broken. */
export function readPh() {
  let r = {};
  try { r = obj(JSON.parse(localStorage.getItem(PH_KEY))); } catch (e) { r = {}; }
  return { on: r.on !== false, warm: r.warm === true, lanes: obj(r.lanes), lv: obj(r.lv), dec: obj(r.dec), demo: arr(r.demo), log: arr(r.log), ui: obj(r.ui) };
}
/** Pharmacist screen only. */
export function writePh(ph) { try { localStorage.setItem(PH_KEY, JSON.stringify(ph)); } catch (e) { /* private mode: keep going in memory */ } }
/** Pharmacist screen only: "I am open", every BEAT_MS. */
export function beat(now = Date.now()) { try { localStorage.setItem(ALIVE_KEY, String(now)); } catch (e) { /* private mode */ } }
/** True while the pharmacist screen is open in this browser. */
export function phOpen(now = Date.now()) {
  let t = 0; try { t = +localStorage.getItem(ALIVE_KEY) || 0; } catch (e) { t = 0; }
  return t > 0 && now - t < ALIVE_MS;
}

/** Level of a product: the pharmacist's choice, else the catalogue's. Prescription products stay "no". */
export function levelOf(k, ph = readPh()) {
  if (LOCKED.includes(k)) return 'no';
  const v = ph.lv[k];
  return LEVELS.includes(v) ? v : BASE_LV[k] || 'no';
}
/** The app reads P[k].lv everywhere: set it from the pharmacist's choices. */
export function applyLevels(ph = readPh()) { for (const k of Object.keys(P)) P[k].lv = levelOf(k, ph); }

/** The 30 lanes of the pharmacy's machine, in the order of the glass front (A1 top left). */
export const HOME_LANES = LANES.map((k, i) => ({ lane: laneName(i), k }));
const LANE = Object.fromEntries(HOME_LANES.map((x, i) => [x.lane, { ...x, i }]));
export const lanesOf = k => HOME_LANES.filter(x => x.k === k).map(x => x.lane);

// Best-before dates are examples, counted from today: two lanes are near their date, to show the rule.
const NEAR = { D4: 12, D5: 24 };
export function daysLeft(lane, now = Date.now()) { const x = LANE[lane]; return x ? NEAR[lane] ?? 60 + (x.i * 37) % 400 : 0; }
export function bestBefore(lane, now = Date.now()) { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + daysLeft(lane, now)); return d; }

/** Example boxes in a lane: the machine's stock of the product, shared over its lanes, the first lanes taking the rest. */
export function laneBoxes(lane) {
  const x = LANE[lane]; if (!x) return 0;
  const base = P[x.k]?.stock?.[0] || 0, ls = lanesOf(x.k), i = ls.indexOf(lane), n = ls.length;
  return Math.floor(base / n) + (i < base % n ? 1 : 0);
}
export function machineOpen(m, ph = readPh()) { return m !== HOME || (ph.on && !ph.warm); }
/** A lane sells if the machine runs, the lane is on, its date is more than 30 days away and the product may be sold. */
export function laneSells(lane, ph = readPh(), now = Date.now()) {
  const x = LANE[lane];
  return !!x && machineOpen(HOME, ph) && ph.lanes[lane] !== false && daysLeft(lane, now) > EXPIRY_DAYS && levelOf(x.k, ph) !== 'no';
}
/** Boxes a machine can sell before holds and sales: other machines keep their example stock. */
export function baseIn(k, m, base, ph = readPh(), now = Date.now()) {
  if (m !== HOME) return base;
  return lanesOf(k).filter(l => laneSells(l, ph, now)).reduce((s, l) => s + laneBoxes(l), 0);
}
/** The pharmacist's answer to a call (id) or an order (its code), if any. */
export function decisionOf(id, ph = readPh()) { const d = ph.dec[id]; return d && d.a ? d : null; }
