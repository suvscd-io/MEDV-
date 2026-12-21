// Search that understands: product names in 3 languages, brand names of the same substance and dose,
// and the words people use for what they feel, in French, English, Arabic and Moroccan Darija.
// Pure rules (no browser), checked by tools/test/units.mjs. Word lists to be checked by the team: docs/medicines.md.
import { P } from './kit.js';

/* ---------- Symptoms (the way in) and the products that help ---------- */
export const SYM = [
  { id: 'head', k: 'sHead', p: ['para', 'thermo'] },
  { id: 'nose', k: 'sNose', p: ['saline', 'lozenge', 'masks'] },
  { id: 'stomach', k: 'sStomach', p: ['antacid', 'ors'] },
  { id: 'cut', k: 'sCut', p: ['antisep', 'plaster'] },
  { id: 'sun', k: 'sSun', p: ['sun', 'aloe'] },
  { id: 'back', k: 'sBack', p: ['patch'] },
  { id: 'tired', k: 'sTired', p: ['vitc', 'magne', 'multi'] },
  { id: 'tests', k: 'sTests', p: ['thermo', 'preg', 'gel', 'masks'] }
];

// Words for each symptom. Darija is written both in Arabic letters and in Latin letters, as people type it.
const SYMW = {
  head: 'tete migraine fievre temperature douleur douleurs cephalee headache head fever pain aches صداع حمى حرارة الم الام راس سخانة سخونية skhana sekhana skhouna',
  nose: 'nez bouche rhume enrhume gorge toux tousse grippe sinus cold nose blocked throat sore cough flu زكام انف انسداد حلق سعال كحة كحبة رواح كريب نيف rwah kohba grip',
  stomach: 'estomac ventre brulure acidite aigreur reflux diarrhee digestion indigestion stomach belly tummy heartburn acid reflux indigestion diarrhoea diarrhea معدة حرقة بطن حموضة اسهال كرش مصارن kerch karch kirch kersh',
  cut: 'coupure plaie blessure egratignure ecorchure ampoule cut wound graze scrape blister جرح جروح خدش فقاعة تجرحت',
  sun: 'soleil coup peau brulure sun sunburn skin شمس حروق بشرة',
  back: 'dos lombaire lumbago muscle courbature nuque back muscle ache stiff neck ظهر ضهر عضلات dhar dher',
  tired: 'fatigue epuise crampe stress vitamine tired tiredness exhausted cramp vitamin تعب ارهاق فيتامين عيان عيا 3yan 3ya',
  tests: 'test grossesse enceinte thermometre temperature masque gel hygiene pregnancy pregnant thermometer mask sanitiser sanitizer hygiene اختبار حمل حامل ميزان كمامة نظافة تيست'
};

// Brand names of a product with the same substance and the same dose (docs/medicines.md), so a brand finds our box.
// Products never sold in the machine get their common brands too, so the app can say so.
const BRANDS = {
  para: 'doliprane efferalgan dafalgan panadol',
  lozenge: 'strepsils',
  antacid: 'maalox neutral',
  vitc: 'upsa',
  antisep: 'hexomedine',
  saline: 'physiomer sterimar',
  ibu: 'advil brufen nurofen spedifen',
  antibio: 'augmentin amoxil clamoxyl',
  codeine: 'codoliprane'
};

// Little words that say nothing about what is searched
const STOP = new Set(`a y d l j m n de du des la le les un une mal ai jai me mon ma mes au aux et ou pour avec sans en dans sur je tu il elle tres trop peu
  the my have has an of for and in on to with is am im got very
  في عندي من على لي انا عندو عندها بزاف شوية واحد مع 3andi andi fi bzaf`.split(/\s+/).map(w => norm(w)));

/* ---------- Normalising ---------- */
// Lower case, no accents; Arabic: every alef form to ا, ta marbuta to ه, alef maqsura to ي, no tashkeel or tatweel
export function norm(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[’']/g, ' ');
}
const AR = /[\u0600-\u06FF]/;
// Arabic "the" (ال) is dropped from longer words, so الكحة finds كحة
const bare = w => AR.test(w) && w.startsWith('ال') && w.length > 4 ? w.slice(2) : w;
const words = s => norm(s).split(/[^a-z0-9\u0600-\u06FF]+/).filter(w => w.length >= 2 && !STOP.has(w)).map(bare);

/* ---------- Index ---------- */
let IDX = null;
function index() {
  if (IDX) return IDX;
  const prods = Object.keys(P).map(k => ({ k, w: new Set(words([...(P[k].name || []), P[k].keys || '', BRANDS[k] || ''].join(' '))) }));
  const syms = SYM.map(s => ({ k: s.id, w: new Set(words(SYMW[s.id])) }));
  return (IDX = { prods, syms });
}

// How well one searched word matches one word of the list: 2 the same word, 1 a beginning (typing) or a longer form (plural, "my")
function hit(tok, w) {
  if (tok === w) return 2;
  if (w.startsWith(tok)) return 1;
  if (tok.startsWith(w) && w.length >= (AR.test(w) ? 3 : 4)) return 1;
  return 0;
}
const score = (toks, set) => { let n = 0; for (const tk of toks) { let b = 0; for (const w of set) { b = Math.max(b, hit(tk, w)); if (b === 2) break; } n += b; } return n; };
const ranked = (list, toks) => list.map((e, i) => ({ k: e.k, s: score(toks, e.w), i })).filter(e => e.s > 0).sort((a, b) => b.s - a.s || a.i - b.i).map(e => e.k);

/* ---------- Pain in general ---------- */
// "mal", "douleur", "وجع" alone say where it hurts only once the next word comes: until then, the four kinds of pain
const PAIN = new Set(`mal maux douleur douleurs pain pains ache aches hurt hurts sore
  وجع اوجاع الم الام كيضرني يضرني ضرني kaydarni kayderni kaydrni`.split(/\s+/).map(w => bare(norm(w))));
const PAIN_SYMS = ['head', 'nose', 'stomach', 'back'];

/* ---------- Search ---------- */
// syms: symptom ids; prods: products sold in the machine (named first, then those of the symptoms found); no: products never sold
export function find(q) {
  const all = norm(q).split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean).map(bare);
  const pain = all.some(w => PAIN.has(w));
  let toks = words(q).filter(w => !PAIN.has(w));
  // While typing after "mal de": the first letter of the next word already counts
  const last = all[all.length - 1], early = pain && !toks.length && last?.length === 1 && !STOP.has(last);
  if (early) toks = [last];
  if (!toks.length) return pain ? withProds(PAIN_SYMS, []) : { syms: [], prods: [], no: [] };
  const { prods, syms } = index();
  if (early) return withProds(ranked(syms, toks).filter(id => PAIN_SYMS.includes(id)), []);
  const named = ranked(prods, [...toks, ...all.filter(w => PAIN.has(w))]), foundSyms = ranked(syms, toks);
  return withProds(foundSyms, named);
}
// The products named first, then those of the symptoms; products never sold go apart
function withProds(symIds, named) {
  const sold = named.filter(k => P[k].lv !== 'no');
  for (const id of symIds) for (const k of SYM.find(s => s.id === id).p) if (!sold.includes(k)) sold.push(k);
  return { syms: symIds, prods: sold, no: named.filter(k => P[k].lv === 'no') };
}
