// App state, saved on this phone only. API is filled by app.js so screens can navigate.
const KEY = 'medv4';
const DEF = { lang: 'fr', theme: 'light', scen: 'night', onb: false, sound: true, haptic: true, orders: [], rate: null, pay: 'app', lfMail: false, lfPaper: true, email: '', voiceOk: false };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
export const S = Object.assign({}, DEF, saved);
// Boxes saved by version 4 (a door number) get a PIN and a lane, so they still work with the lift machine
for (const o of S.orders || []) if (!o.pin) Object.assign(o, { pin: String(100000 + Math.floor(Math.random() * 900000)), lane: 'A1', pay: 'app', paid: true });
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode or sandbox: keep in memory */ } };
export const resetState = () => { const l = S.lang; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, DEF, { onb: true, lang: l }); save(); };
export const night = () => S.scen !== 'day';
export const activeOrder = () => S.orders.find(o => o.status !== 'done' && o.until > Date.now()) || null;
export const API = {};
