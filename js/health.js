// Health information from the profile (kept on this phone only).
// The lists follow the official leaflets of the products the app sells (js/kit.js P[k].ask, js/leaflets.js).
// Labels: T6 keys 'alg' + Name and 'ill' + Name.

// Allergies to a substance sold in the machine, plus two common ones people know
export const ALLERGIES = ['paracetamol', 'amylmeta', 'alumag', 'vitc', 'hexamidine', 'aspirin', 'penicillin'];
// Long-term illnesses the leaflets ask about
export const ILLS = ['liver', 'kidney', 'stones', 'ulcer', 'asthma', 'heart', 'diabetes'];

const cap = s => s[0].toUpperCase() + s.slice(1);
export const algKey = a => 'alg' + cap(a);
export const illKey = i => 'ill' + cap(i);
// Age in years from the year of birth, or null
export const ageOf = (birth, year = new Date().getFullYear()) => (birth ? year - birth : null);
