// App state, saved on this phone only. API is filled by app.js so screens can navigate.
import { DEMO } from './mode.js';
// The demo keeps its own data: a box bought in the demo never shows in the real app
const KEY = DEMO ? 'medv4-demo' : 'medv4';
// Version 6: the account (demo sign-in), health information and family, all kept on this phone only
const ME = () => ({ name: '', phone: '', signed: false });
const HEALTH = () => ({ birth: null, weight: null, allergies: [], allergyOther: '', ills: [], preg: false, alcohol: false, lowsalt: false, paraMeds: false, meds: '' });
const DEF = () => ({ lang: 'fr', theme: 'light', scen: 'night', onb: false, sound: true, haptic: true, orders: [], rate: null, pay: 'app', lfMail: false, lfPaper: true, email: '', voiceOk: false, me: ME(), health: HEALTH(), family: [] });
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
export const S = Object.assign(DEF(), saved);
// A state saved by an older version gets the new fields
S.me = Object.assign(ME(), saved.me); S.health = Object.assign(HEALTH(), saved.health); if (!Array.isArray(S.family)) S.family = [];
// Boxes saved by version 4 (a door number) get a PIN and a lane, so they still work with the lift machine
for (const o of S.orders || []) if (!o.pin) Object.assign(o, { pin: String(100000 + Math.floor(Math.random() * 900000)), lane: 'A1', pay: 'app', paid: true });
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode or sandbox: keep in memory */ } };
export const resetState = () => { const l = S.lang; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, DEF(), { onb: true, lang: l }); save(); };
// Sign out and delete: the account, health information (with the doses logged in the Dose guard), family and email go; boxes and settings stay
export const forgetMe = () => { S.me = ME(); S.health = HEALTH(); S.family = []; S.email = ''; delete S.dose; save(); };
// A family member deleted: their doses go with them
export const dropDoses = id => {
  for (const g of Object.values(S.dose || {})) {
    if (g.by) delete g.by[id];
    if (g.bands) delete g.bands[id];
    if (g.fam === id) { g.fam = 'me'; g.log = g.by?.me || []; g.who = g.bands?.me || g.who; g.wait = 0; }
  }
};
// The doses of each person (me, or a family id), per product, as dates
const dosesOut = () => Object.fromEntries(Object.entries(S.dose || {}).map(([k, g]) => [k,
  Object.fromEntries(Object.entries({ ...(g.by || {}), [g.fam || 'me']: g.log || [] }).map(([id, l]) => [id, l.map(([ts, n]) => ({ at: new Date(ts).toISOString(), n }))]))]));
// "Download my data": everything the app keeps about the person, as JSON. No box code or PIN (they open a machine).
export const exportData = () => JSON.stringify({
  app: DEMO ? 'MEDV demo' : 'MEDV', made: new Date().toISOString(), me: S.me, email: S.email, health: S.health, family: S.family,
  settings: { lang: S.lang, theme: S.theme, pay: S.pay, lfMail: S.lfMail, lfPaper: S.lfPaper, sound: S.sound, haptic: S.haptic, voiceOk: S.voiceOk },
  boxes: (S.orders || []).map(o => ({ product: o.k, machine: o.mach, at: new Date(o.at).toISOString(), pay: o.pay, status: o.status })),
  doses: dosesOut()
});
// Night: the demo follows its scenario switch, the real app the phone's clock (pharmacies are closed from 20:00 to 8:00)
export const night = () => DEMO ? S.scen !== 'day' : (h => h >= 20 || h < 8)(new Date().getHours());
export const activeOrder = () => S.orders.find(o => o.status !== 'done' && o.until > Date.now()) || null;
export const API = {};
