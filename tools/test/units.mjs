// Unit checks for the rules that run without a browser.
// Usage: node tools/test/units.mjs [section]   (no section: all of them)
// Prints "OK: <section>" for each section that passes, exits 1 if anything fails.
const ONLY = process.argv[2];
const fails = [];
const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('FAIL', msg); } };
const has = (list, x) => Array.isArray(list) && list.includes(x);

const SECTIONS = {
  // Map data: the real pharmacies from open data are pharmacies, not a faculty, a school or a laboratory named after pharmacy
  mapdata: async () => {
    const { MAPD } = await import('../../js/mapdata.js');
    const NOT = /facult|universit|institut|laborato|grossiste|syndicat|ordre des/i;
    const bad = MAPD.pharmacies.filter(x => NOT.test(x.name));
    check(bad.length === 0, `mapdata: places that are not pharmacies (${bad.map(x => x.name).join(', ')})`);
    check(MAPD.pharmacies.every(x => /pharmac|صيدلي/i.test(x.name)), 'mapdata: every pharmacy is named as one');
  },
  // Search: product names, brand names of the same substance and dose, symptom words in French, English, Arabic and Darija
  find: async () => {
    const { norm, find } = await import('../../js/find.js');
    check(norm('Fièvre') === 'fievre', `norm: lower case, no accents (${norm('Fièvre')})`);
    check(norm('إسهال') === norm('اسهال') && norm('آلام') === norm('الام'), 'norm: every alef form becomes ا');
    check(norm('كحة') === 'كحه', `norm: ta marbuta becomes ه (${norm('كحة')})`);
    check(norm('صُدَاع') === 'صداع', 'norm: no tashkeel');
    const P = (q, k) => check(has(find(q).prods, k), `find('${q}').prods includes ${k} (got ${JSON.stringify(find(q).prods)})`);
    const Y = (q, s) => check(has(find(q).syms, s), `find('${q}').syms includes ${s} (got ${JSON.stringify(find(q).syms)})`);
    P('doliprane', 'para'); P('Efferalgan', 'para'); P('dolip', 'para'); P('strepsils', 'lozenge'); P('maalox', 'antacid');
    Y('mal de tête', 'head'); Y('صداع', 'head'); Y('سخانة', 'head'); Y('الكحة', 'nose'); Y('kerch', 'stomach');
    Y('mal de gorge', 'nose'); Y('mal au dos', 'back'); Y('اسهال', 'stomach'); Y('حمي', 'head'); Y('headache', 'head');
    check(has(find('ibuprofene').no, 'ibu'), `find('ibuprofene').no includes ibu (got ${JSON.stringify(find('ibuprofene').no)})`);
    check(!has(find('ibuprofene').prods, 'ibu'), 'find: a product never sold is not in prods');
    check(find('xyz').prods.length === 0 && find('xyz').syms.length === 0 && find('xyz').no.length === 0, `find('xyz') is empty (got ${JSON.stringify(find('xyz'))})`);
    check(find('').prods.length === 0 && find('   ').syms.length === 0, "find('') is empty");
    check(find('de la').prods.length === 0, 'find: little words alone match nothing');
    // Pain words alone ("mal", "douleur", "وجع"): the four kinds of pain, while the person is still typing
    const PAIN4 = ['head', 'nose', 'stomach', 'back'];
    for (const q of ['mal', 'mal de', 'Mal à', 'douleur', 'pain', 'وجع', 'كيضرني'])
      check(JSON.stringify(find(q).syms) === JSON.stringify(PAIN4), `find('${q}').syms is the four kinds of pain (got ${JSON.stringify(find(q).syms)})`);
    check(has(find('mal').prods, 'para') && has(find('mal').prods, 'patch'), 'find: "mal" shows paracetamol and the back patch');
    check(JSON.stringify(find('mal de g').syms) === JSON.stringify(['nose']), `find('mal de g'): one letter after "mal de" already finds the throat (got ${JSON.stringify(find('mal de g').syms)})`);
    check(!has(find('mal de g').prods, 'gel'), 'find: "mal de g" does not show hand gel');
    check(find('mal de tête').syms[0] === 'head' && find('mal au dos').syms[0] === 'back' && find('وجع راس').syms[0] === 'head', 'find: "mal de tête", "mal au dos", "وجع راس" still go to the right place');
    check(find('g').syms.length === 0 && find('g').prods.length === 0, 'find: one letter alone matches nothing');
    const r = find('kerch');
    check(has(r.prods, 'antacid'), `find: a symptom brings its products (kerch gives ${JSON.stringify(r.prods)})`);
    check(find('doliprane').prods[0] === 'para', 'find: the product named comes first');
  },
  // Health rules: only what the official leaflets ask (P[k].ask), and only from the profile
  health: async () => {
    const { flags, preAnswer, flowQs } = await import('../../js/health.js');
    const { P, questions } = await import('../../js/kit.js');
    const n = (k, h, y) => flags(k, h, y).length;
    check(n('para', { weight: 45 }) === 1, `flags: paracetamol under 50 kg (got ${n('para', { weight: 45 })})`);
    check(flags('para', { allergies: ['paracetamol'] })[0]?.key === 'allergy', 'flags: an allergy to paracetamol');
    check(flags('para', { ills: ['liver'] })[0]?.text === P.para.ask[1], 'flags: liver disease gives the leaflet line');
    check(flags('vitc', { preg: true })[0]?.text === P.vitc.ask[0], 'flags: vitamin C and pregnancy');
    check(n('gel', { preg: true, weight: 40 }) === 0, 'flags: nothing for hand gel');
    check(n('para', { birth: 2015 }, 2026) === 1, 'flags: a child of 11 for paracetamol');
    check(n('para', { birth: 2015, weight: 40 }, 2026) === 1, 'flags: the same leaflet line only once');
    check(n('para', {}) === 0 && n('para', { weight: 70, birth: 1990, allergies: [], ills: [] }, 2026) === 0, 'flags: an adult with nothing to say gives nothing');
    check(n('lozenge', { birth: 2022 }, 2026) === 1 && n('lozenge', { preg: true }) === 1, 'flags: lozenges, under 6 and pregnancy');
    check(n('vitc', { ills: ['stones'] }) === 1 && n('vitc', { lowsalt: true }) === 1, 'flags: vitamin C, kidney stones and low salt');
    check(n('saline', { birth: 2016 }, 2026) === 1, 'flags: nose spray and children');
    check(n('antisep', { allergies: ['hexamidine'] }) === 1, 'flags: antiseptic and an allergy to hexamidine');
    check(flags('para', { allergies: ['paracetamol'] })[0].text.every(s => typeof s === 'string' && s.length > 3), 'flags: the allergy text has 3 languages');
    check(preAnswer('qPreg', { preg: true }) === 'aYes', 'preAnswer: pregnancy from the profile');
    check(preAnswer('qPreg', { preg: false }) === null, 'preAnswer: never answers "no" for the person');
    check(preAnswer('qWho', {}) === null && preAnswer('qDanger', { preg: true }) === null, 'preAnswer: nothing else');
    check(flowQs('antisep', { allergies: ['hexamidine'] })[0]?.t === 'qWho', 'flowQs: a flag on a product without questions asks for whom first');
    check(flowQs('antisep', {}).length === 0 && flowQs('para', { allergies: ['paracetamol'] }).length === questions('para').length, 'flowQs: no extra question otherwise');
  }
};

for (const [name, fn] of Object.entries(SECTIONS)) {
  if (ONLY && name !== ONLY) continue;
  const before = fails.length;
  try { await fn(); } catch (e) { check(false, `${name}: ${e.message}`); }
  if (fails.length === before) console.log('OK:', name);
}
process.exit(fails.length ? 1 : 0);
