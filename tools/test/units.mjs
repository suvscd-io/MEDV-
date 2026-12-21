// Unit checks for the rules that run without a browser.
// Usage: node tools/test/units.mjs [section]   (no section: all of them)
// Prints "OK: <section>" for each section that passes, exits 1 if anything fails.
const ONLY = process.argv[2];
const fails = [];
const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('FAIL', msg); } };
const has = (list, x) => Array.isArray(list) && list.includes(x);

const SECTIONS = {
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
    const r = find('kerch');
    check(has(r.prods, 'antacid'), `find: a symptom brings its products (kerch gives ${JSON.stringify(r.prods)})`);
    check(find('doliprane').prods[0] === 'para', 'find: the product named comes first');
  }
};

for (const [name, fn] of Object.entries(SECTIONS)) {
  if (ONLY && name !== ONLY) continue;
  const before = fails.length;
  try { await fn(); } catch (e) { check(false, `${name}: ${e.message}`); }
  if (fails.length === before) console.log('OK:', name);
}
process.exit(fails.length ? 1 : 0);
