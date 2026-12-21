// Health information from the profile (kept on this phone only).
// The lists follow the official leaflets of the products the app sells (js/kit.js P[k].ask, js/leaflets.js).
// Labels: T6 keys 'alg' + Name and 'ill' + Name.
import { P, questions } from './kit.js';
import { T6 } from './text6.js';

// Allergies to a substance sold in the machine, plus two common ones people know
export const ALLERGIES = ['paracetamol', 'amylmeta', 'alumag', 'vitc', 'hexamidine', 'aspirin', 'penicillin'];
// Long-term illnesses the leaflets ask about
export const ILLS = ['liver', 'kidney', 'stones', 'ulcer', 'asthma', 'heart', 'diabetes'];

const cap = s => s[0].toUpperCase() + s.slice(1);
export const algKey = a => 'alg' + cap(a);
export const illKey = i => 'ill' + cap(i);
// Age in years from the year of birth, or null
export const ageOf = (birth, year = new Date().getFullYear()) => (birth ? year - birth : null);

// ---------- What the profile changes, only from the "ask a pharmacist first if" lists of the leaflets (P[k].ask) ----------

// The substance of each product that a profile allergy can name
const SUBST = { para: 'paracetamol', lozenge: 'amylmeta', antacid: 'alumag', vitc: 'vitc', antisep: 'hexamidine' };
const fill = (tpl, s) => tpl.map((x, i) => x.replace('{s}', s[i]));

// The reasons, from the profile, to ask a pharmacist first: [{ key, text: [fr, en, ar] }], no reason twice
export function flags(k, h = {}, year = new Date().getFullYear()) {
  const p = P[k]; if (!p) return [];
  const ask = p.ask || [], age = ageOf(h.birth, year), ills = h.ills || [], out = [];
  const add = (key, text) => { if (text && !out.some(f => f.text === text)) out.push({ key, text }); };
  if (SUBST[k] && (h.allergies || []).includes(SUBST[k])) add('allergy', fill(T6.flagAllergy, T6[algKey(SUBST[k])]));
  const young = n => age != null && age < n;
  switch (k) {
    case 'para':
      if ((h.weight && h.weight < 50) || young(15)) add('weight', ask[0]);
      if (ills.includes('liver') || ills.includes('kidney')) add('ill', ask[1]);
      if (h.alcohol) add('alcohol', ask[2]);
      if (h.paraMeds) add('paraMeds', ask[3]);
      break;
    case 'lozenge': if (young(6)) add('age', ask[0]); if (h.preg) add('preg', ask[1]); break;
    case 'vitc': if (h.preg) add('preg', ask[0]); if (ills.includes('stones')) add('ill', ask[1]); if (h.lowsalt) add('lowsalt', ask[2]); break;
    case 'saline': if (young(15)) add('age', ask[0]); break;
    case 'magne': if (h.preg) add('preg', ask[0]); if (ills.includes('kidney')) add('ill', ask[1]); break;
    case 'multi': if (h.preg) add('preg', ask[0]); break;
    case 'patch': if (ills.includes('diabetes')) add('ill', ask[1]); break;
    case 'antisep': if (h.preg) add('preg', ask[2]); break;
  }
  return out;
}

// An answer the profile already gives: only "yes" to pregnancy (an empty profile never answers "no")
export const preAnswer = (qKey, h = {}) => (qKey === 'qPreg' && h.preg ? 'aYes' : null);

// The questions for this person: "for whom" comes first whenever the profile has something to say
const WHO = { t: 'qWho', o: [['aMe', 'next'], ['aOther', 'next'], ['aChild', 'next']] };
export function flowQs(k, h = {}) {
  const qs = questions(k);
  return flags(k, h).length && !qs.some(q => q.t === 'qWho') ? [WHO, ...qs] : qs;
}
