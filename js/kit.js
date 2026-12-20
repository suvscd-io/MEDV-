// MEDV app kit: icons, product drawings, map, demo catalogue.
// Every product, price, distance and level here is an example, to confirm with a pharmacist.
import { L } from './i18n.js';
import { MAPD } from './mapdata.js';
const PLACE = MAPD.places;

const IC = {
  home: '<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
  pass: '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M10 6v2.5M10 11v2M10 15.5V18"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  listen: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  phone: '<path d="M21 16.4v2.9a2 2 0 0 1-2.2 2A19.5 19.5 0 0 1 2.7 5.2 2 2 0 0 1 4.7 3h2.9a2 2 0 0 1 2 1.7l.5 2.7a2 2 0 0 1-.6 1.8L8.3 10.4a15 15 0 0 0 5.3 5.3l1.2-1.2a2 2 0 0 1 1.8-.6l2.7.5a2 2 0 0 1 1.7 2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  shield: '<path d="M12 3 19 6v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>',
  micoff: '<path d="M9 9V6a3 3 0 0 1 6 0v5M15 13.5A3 3 0 0 1 9 11M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 4l16 16"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
  door: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M15 12h.01"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m9.5 21 2.5-6.5 3 3V21M8 11.5l2-4 3.5-.5 2 3.5 2.5 1M12 14.5l1-4.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  cross: '<path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.9c0 1.6-2.3 2.1-2.3 3.6M12 17v.2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M16 9.5a3.5 3.5 0 0 1 0 5"/>',
  text: '<path d="M4 7V5h10v2M9 5v14M7 19h4M14 12v-1h6v1M17 11v8M15.5 19h3"/>',
  keypad: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>',
  print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
  cash: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  nfc: '<path d="M8.5 8.5a5 5 0 0 1 0 7M12 6a8.5 8.5 0 0 1 0 12M15.5 3.5a12 12 0 0 1 0 17"/>',
  down: '<path d="M12 4v14M6.5 12.5 12 18l5.5-5.5"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="3.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 15.5-4.6-4.6a1 1 0 0 0-1.4 0L6.5 19"/>'
};
const FLIP = new Set(['back', 'chev', 'walk']);
export const icon = (n, s = 22, w = 1.8) =>
  `<svg class="ic${FLIP.has(n) ? ' flip' : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

// The approved logo (logo-v2), never redrawn. Letters follow currentColor, the heart keeps its two colours.
const HP = 'M22.07 -62.594A17 17 0 0 1 46.936 -39.406L24.618 -15.473A2.2 2.2 0 0 1 20.827 -16.691A21 21 0 0 0 15.358 -28.322L4.134 -40.359A2.2 2.2 0 0 1 4.134 -43.36Z';
const HR = 'M-46.936 -39.406A17 17 0 0 1 -22.07 -62.594L12.433 -25.594A17 17 0 0 1 -12.433 -2.406Z';
const LETTERS = 'M45.285 -58.048A25.75 25.75 0 0 1 87.5 -38.25V-7.75A7.75 7.75 0 0 1 72 -7.75V-38.25A10.25 10.25 0 0 0 51.5 -38.25V-7.75A7.75 7.75 0 0 1 36 -7.75V-38.25A10.25 10.25 0 0 0 15.5 -38.25V-7.75A7.75 7.75 0 0 1 0 -7.75V-38.25A25.75 25.75 0 0 1 42.215 -58.048A2.4 2.4 0 0 0 45.285 -58.048ZM160.914 -29A32 32 0 1 0 151.824 -8.597A7.75 7.75 0 0 0 141.253 -19.933A16.5 16.5 0 0 1 114.709 -25.8H158.194Q161.394 -25.8 160.914 -29ZM114.709 -38.2A16.5 16.5 0 0 1 145.291 -38.2ZM219.5 -87.25A7.75 7.75 0 0 1 235 -87.25V-7.75A7.75 7.75 0 0 1 220.7 -3.55A32 32 0 1 1 219.5 -59.418ZM219.5 -32A16.5 16.5 0 1 0 186.5 -32A16.5 16.5 0 1 0 219.5 -32Z';
export const heartPaths = (pink = 'var(--pink)', red = 'var(--red)') => `<path class="hp" d="${HP}" fill="${pink}"/><path class="hr" d="${HR}" fill="${red}"/>`;
export const heart = (w = 32, cls = '') => `<svg class="heart ${cls}" width="${w}" viewBox="-51.5 -68 103.01 71" aria-hidden="true">${heartPaths()}</svg>`;
export const logo = (w = 120, cls = '') => `<svg class="logo ${cls}" width="${w}" viewBox="0 -95 348.01 98" aria-label="MEDV"><path class="lg-l" d="${LETTERS}" fill="currentColor"/><g transform="translate(296.5 0)"><g class="lg-h">${heartPaths()}</g></g></svg>`;

// ---------- Product drawings, 160 x 128 ----------
const W = '#FFFFFF', T = '#EEF0F8', S = '#CBCFE4', K = '#0E1133', R = '#FF4658', PK = '#FFA6AC', OR = '#FF9A3C', AM = '#FFC56B';
const tx = (x, y, s, c, v, w = 600) => `<text x="${x}" y="${y}" font-family="Readex Pro,sans-serif" font-size="${s}" font-weight="${w}" fill="${c}" text-anchor="middle" direction="ltr">${v}</text>`;
const box = (band, label, sub = '', lc = K) => `<path d="M42 40 62 26h60l-20 14z" fill="${T}"/><path d="M102 40 122 26v66l-20 14z" fill="${S}"/><rect x="42" y="40" width="60" height="66" rx="3" fill="${W}"/><rect x="42" y="40" width="60" height="15" rx="3" fill="${band}"/><rect x="42" y="50" width="60" height="5" fill="${band}"/>${label ? tx(72, 84, 19, lc, label) : ''}${sub ? tx(72, 96, 9, K, sub, 500) : ''}<rect x="50" y="99" width="20" height="2.5" rx="1.2" fill="${K}" opacity=".25"/>`;
const ART = {
  para: () => box(R, '500', 'mg'),
  antacid: () => box(K, 'pH'),
  masks: () => `${box(PK, '')}<path d="M54 70c6-7 30-7 36 0v12c-5 8-31 8-36 0z" fill="${T}" stroke="${S}" stroke-width="1.5"/><path d="M54 73h-6M90 73h6M59 76h26M59 81h26" stroke="${S}" stroke-width="1.5" stroke-linecap="round"/>`,
  ors: () => `<path d="M46 26h68l-4 4 4 4-4 4 4 4v52l-4 4 4 4H46l4-4-4-4V46l4-4-4-4 4-4-4-4z" fill="${W}"/><path d="M46 26h68l-4 4 4 4H46l4-4z" fill="${T}"/><path d="M80 52c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 4-12 12-22z" fill="${PK}"/>${tx(80, 112, 10, K, 'SRO')}`,
  saline: () => `<rect x="72" y="10" width="16" height="12" rx="4" fill="${S}"/><path d="M76 22h8v10h-8z" fill="${T}"/><rect x="58" y="32" width="44" height="86" rx="16" fill="${W}"/><path d="M102 50v50a16 16 0 0 1-10 15V33a16 16 0 0 1 10 17z" fill="${T}"/><rect x="65" y="60" width="30" height="26" rx="6" fill="${PK}"/>${tx(80, 77, 10, K, '0,9%')}`,
  lozenge: () => `<ellipse cx="80" cy="82" rx="46" ry="19" fill="${S}"/><rect x="34" y="58" width="92" height="24" fill="${S}"/><ellipse cx="80" cy="58" rx="46" ry="19" fill="${W}"/><ellipse cx="80" cy="58" rx="28" ry="10" fill="${R}"/><ellipse cx="80" cy="58" rx="12" ry="4.4" fill="${W}" opacity=".7"/>`,
  vitc: () => `<rect x="62" y="12" width="36" height="16" rx="5" fill="${OR}"/><rect x="60" y="26" width="40" height="92" rx="8" fill="${W}"/><rect x="92" y="26" width="8" height="92" rx="4" fill="${T}"/><rect x="60" y="46" width="40" height="42" fill="${OR}"/>${tx(78, 76, 24, W, 'C')}${tx(78, 106, 9, K, '1000')}`,
  magne: () => `<rect x="54" y="20" width="52" height="16" rx="5" fill="${K}"/><rect x="48" y="34" width="64" height="84" rx="14" fill="${W}"/><rect x="100" y="38" width="10" height="76" rx="5" fill="${T}"/><rect x="48" y="58" width="64" height="34" fill="${AM}"/>${tx(78, 82, 19, K, 'Mg')}${tx(78, 108, 9, K, 'B6')}`,
  multi: () => `<rect x="54" y="20" width="52" height="16" rx="5" fill="${OR}"/><rect x="48" y="34" width="64" height="84" rx="14" fill="${W}"/><rect x="100" y="38" width="10" height="76" rx="5" fill="${T}"/><rect x="48" y="58" width="64" height="34" fill="${PK}"/><g transform="translate(78 75) rotate(-30)"><rect x="-17" y="-6.5" width="34" height="13" rx="6.5" fill="${W}"/><path d="M0 -6.5h10.5a6.5 6.5 0 0 1 0 13H0z" fill="${OR}"/></g>`,
  sun: () => `<g transform="rotate(-24 80 64)"><path d="M36 46h64l12 8v20l-12 8H36z" fill="${W}"/><path d="M36 66h64l12 8-12 8H36z" fill="${T}"/><rect x="112" y="50" width="20" height="28" rx="4" fill="${PK}"/><rect x="26" y="44" width="10" height="40" rx="3" fill="${S}"/>${tx(68, 66, 13, K, 'SPF 50')}</g>`,
  thermo: () => `<g transform="rotate(-35 80 64)"><rect x="30" y="52" width="100" height="26" rx="13" fill="${W}"/><rect x="30" y="66" width="100" height="12" rx="6" fill="${T}"/><rect x="124" y="58" width="20" height="14" rx="7" fill="${S}"/><rect x="52" y="56" width="40" height="16" rx="4" fill="${K}"/>${tx(72, 68, 10, '#FFB9BE', '37,2', 500)}</g>`,
  preg: () => `<g transform="rotate(-30 80 64)"><rect x="20" y="52" width="122" height="26" rx="8" fill="${W}"/><rect x="20" y="68" width="122" height="10" rx="5" fill="${T}"/><rect x="78" y="58" width="36" height="12" rx="6" fill="${S}"/><rect x="88" y="58" width="3" height="12" fill="${R}"/><rect x="99" y="58" width="3" height="12" fill="${R}"/><rect x="28" y="58" width="28" height="12" rx="4" fill="${PK}"/></g>`,
  gel: () => `<path d="M72 12h22v6H80v6h-8z" fill="${S}"/><rect x="72" y="22" width="16" height="12" rx="3" fill="${T}"/><rect x="56" y="34" width="48" height="84" rx="14" fill="${W}"/><rect x="94" y="38" width="10" height="76" rx="5" fill="${T}"/><rect x="56" y="58" width="48" height="30" fill="#E3EAFB"/><path d="M80 62c5 6 8 10 8 13a8 8 0 0 1-16 0c0-3 3-7 8-13z" fill="#97B2EE"/>`,
  patch: () => `<path d="M58 22c-4 5 4 9 0 14M80 18c-4 5 4 9 0 14M102 22c-4 5 4 9 0 14" fill="none" stroke="${PK}" stroke-width="3" stroke-linecap="round"/><g transform="rotate(-10 80 76)"><rect x="26" y="52" width="108" height="50" rx="24" fill="${W}"/><rect x="26" y="80" width="108" height="22" rx="11" fill="${T}"/><circle cx="54" cy="76" r="11" fill="${OR}"/><circle cx="80" cy="76" r="11" fill="${OR}"/><circle cx="106" cy="76" r="11" fill="${OR}"/><circle cx="51" cy="72" r="3.5" fill="${AM}"/><circle cx="77" cy="72" r="3.5" fill="${AM}"/><circle cx="103" cy="72" r="3.5" fill="${AM}"/></g>`,
  plaster: () => `${box(PK, '')}<g transform="rotate(-24 72 76)"><rect x="44" y="68" width="56" height="17" rx="8.5" fill="#F4C9A8"/><rect x="62" y="68" width="20" height="17" rx="3" fill="${W}"/><g fill="#D9A27C"><circle cx="51" cy="74" r="1.2"/><circle cx="55" cy="79" r="1.2"/><circle cx="51" cy="80" r="1.2"/><circle cx="89" cy="74" r="1.2"/><circle cx="93" cy="79" r="1.2"/><circle cx="89" cy="80" r="1.2"/></g></g>`,
  antisep: () => `<rect x="66" y="10" width="26" height="12" rx="4" fill="${K}"/><path d="M92 13h14l-3 6H92z" fill="${S}"/><rect x="70" y="22" width="18" height="12" rx="3" fill="${T}"/><rect x="56" y="34" width="46" height="84" rx="15" fill="${W}"/><rect x="93" y="38" width="9" height="76" rx="4.5" fill="${T}"/><rect x="56" y="56" width="46" height="36" fill="#DDF1E6"/><path d="M79 61c6 8 9 12 9 16a9 9 0 0 1-18 0c0-4 3-8 9-16z" fill="#2BB673"/>`,
  aloe: () => `<rect x="44" y="40" width="72" height="18" rx="6" fill="${S}"/><rect x="40" y="56" width="80" height="58" rx="16" fill="${W}"/><rect x="108" y="60" width="10" height="50" rx="5" fill="${T}"/><rect x="40" y="70" width="80" height="30" fill="#E2F3E8"/><path d="M80 98c-10-8-13-18-8-26 2 9 6 14 8 26zM80 98c10-8 13-18 8-26-2 9-6 14-8 26zM80 98c-3-12-2-22 0-28 2 6 3 16 0 28z" fill="#3FAE6A"/>`,
  ibu: () => box(S, '400', 'mg'),
  antibio: () => box(S, 'Rx'),
  codeine: () => box(S, 'Rx')
};
export const art = (k, w = 120, cls = '') => `<svg class="art ${cls}" width="${w}" viewBox="0 0 160 128" aria-hidden="true">${ART[k]()}</svg>`;

// ---------- Catalogue ----------
// lv: simple, ask, no. kind: med (medicine questions), supp (one question), care (no question).
export const P = {
  para: { cat: 'pain', lv: 'simple', kind: 'med', price: 9.6, ppv: true, stock: [22, 9, 4],
    name: ['Paracétamol 500 mg', 'Paracetamol 500 mg', 'باراسيتامول 500 ملغ'],
    sub: ['Comprimés, boîte de 20', 'Tablets, box of 20', 'أقراص، علبة من 20'],
    for: ['Fièvre et douleurs légères à modérées, chez l’adulte et l’enfant à partir de 27 kg.', 'Fever and mild to moderate pain, for adults and children from 27 kg.', 'الحمى والآلام الخفيفة إلى المتوسطة، للبالغين وللأطفال من 27 كغ.'],
    ask: [['Un adulte de moins de 50 kg, ou un enfant', 'An adult under 50 kg, or a child', 'شخص بالغ أقل من 50 كغ، أو طفل'], ['Une maladie du foie ou des reins', 'Liver or kidney disease', 'مرض في الكبد أو الكلى'], ['De l’alcool tous les jours', 'Alcohol every day', 'شرب الكحول يومياً'], ['Un autre médicament avec du paracétamol', 'Another medicine with paracetamol', 'دواء آخر يحتوي على الباراسيتامول']],
    keys: 'paracetamol paracétamol doliprane efferalgan tete tête fievre fièvre douleur headache fever pain صداع حمى ألم باراسيتامول' },
  saline: { cat: 'cold', lv: 'simple', kind: 'med', price: 32, stock: [11, 7, 3],
    name: ['Spray nasal eau de mer', 'Saline nose spray', 'بخاخ أنفي بماء البحر'],
    sub: ['Spray, 100 ml', 'Spray, 100 ml', 'بخاخ، 100 مل'],
    for: ['Nez bouché ou sec chez l’adulte.', 'A blocked or dry nose in adults.', 'انسداد الأنف أو جفافه عند البالغين.'],
    ask: [['Les bébés et les enfants', 'Babies and children', 'الرضع والأطفال'], ['Le nez saigne', 'A nose that bleeds', 'نزيف من الأنف']],
    keys: 'nez spray serum sérum eau mer rhume nose saline cold أنف بخاخ زكام' },
  lozenge: { cat: 'cold', lv: 'simple', kind: 'med', price: 61.7, ppv: true, stock: [14, 0, 6],
    name: ['Pastilles pour la gorge', 'Throat lozenges', 'أقراص مص للحلق'],
    sub: ['Miel citron, boîte de 24', 'Honey and lemon, box of 24', 'بالعسل والليمون، علبة من 24'],
    for: ['Mal de gorge peu intense et sans fièvre, dès 6 ans.', 'A mild sore throat without fever, from age 6.', 'التهاب حلق خفيف دون حمى، ابتداءً من 6 سنوات.'],
    ask: [['Un enfant de moins de 6 ans', 'A child under 6', 'طفل أقل من 6 سنوات'], ['Une grossesse ou un allaitement', 'Pregnancy or breastfeeding', 'الحمل أو الرضاعة'], ['De la fièvre ou du mal à avaler', 'Fever or pain when swallowing', 'حمى أو ألم عند البلع']],
    keys: 'gorge pastilles toux strepsils throat lozenges sore cough حلق سعال' },
  antacid: { cat: 'stomach', lv: 'ask', kind: 'med', price: 22.8, ppv: true, stock: [8, 5, 0],
    name: ['Anti-acide à croquer', 'Chewable antacid', 'مضاد للحموضة للمضغ'],
    sub: ['Aluminium et magnésium, boîte de 40', 'Aluminium and magnesium, box of 40', 'ألومنيوم ومغنيسيوم، علبة من 40'],
    for: ['Brûlures d’estomac et remontées acides, dès 15 ans.', 'Heartburn and acid reflux, from age 15.', 'حرقة المعدة وارتجاع الحموضة، ابتداءً من 15 سنة.'],
    ask: [['Tout le monde : un pharmacien dit oui d’abord, par téléphone ou en vidéo', 'Everyone: a pharmacist says yes first, by phone or video', 'للجميع: يوافق الصيدلي أولاً، بالهاتف أو بالفيديو']],
    keys: 'estomac acide brulure brûlure antiacide maalox stomach acid heartburn antacid معدة حموضة' },
  ors: { cat: 'stomach', lv: 'ask', kind: 'med', price: 18, stock: [6, 6, 2],
    name: ['Réhydratation orale', 'Oral rehydration salts', 'أملاح الإماهة الفموية'],
    sub: ['10 sachets à mélanger avec de l’eau', '10 sachets to mix with water', '10 أكياس تذاب في الماء'],
    for: ['Remplace l’eau perdue pendant une diarrhée.', 'Replaces water lost during diarrhoea.', 'تعوض الماء المفقود أثناء الإسهال.'],
    ask: [['Tout le monde : un pharmacien dit oui d’abord', 'Everyone: a pharmacist says yes first', 'للجميع: يوافق الصيدلي أولاً']],
    keys: 'diarrhee diarrhée rehydratation réhydratation sro sachets diarrhoea diarrhea rehydration إسهال إماهة' },
  vitc: { cat: 'vit', lv: 'simple', kind: 'med', price: 24.8, ppv: true, stock: [15, 10, 8],
    name: ['Vitamine C 1000 mg', 'Vitamin C 1000 mg', 'فيتامين C ‏1000 ملغ'],
    sub: ['20 comprimés effervescents', '20 effervescent tablets', '20 قرصاً فواراً'],
    for: ['Fatigue passagère, dès 15 ans.', 'Short-term tiredness, from age 15.', 'التعب المؤقت، ابتداءً من 15 سنة.'],
    ask: [['Une grossesse ou un allaitement', 'Pregnancy or breastfeeding', 'الحمل أو الرضاعة'], ['Des calculs dans les reins', 'Kidney stones', 'حصى الكلى'], ['Un régime sans sel', 'A low-salt diet', 'حمية قليلة الملح']],
    keys: 'vitamine vitamin c fatigue effervescent فيتامين تعب' },
  magne: { cat: 'vit', lv: 'simple', kind: 'supp', price: 65, stock: [9, 8, 4],
    name: ['Magnésium et vitamine B6', 'Magnesium and vitamin B6', 'مغنيسيوم وفيتامين B6'],
    sub: ['Complément alimentaire, 50 comprimés', 'Food supplement, 50 tablets', 'مكمل غذائي، 50 قرصاً'],
    for: ['Complément alimentaire pour l’adulte, ce n’est pas un médicament.', 'A food supplement for adults, not a medicine.', 'مكمل غذائي للبالغين، ليس دواءً.'],
    ask: [['Une grossesse ou un allaitement', 'Pregnancy or breastfeeding', 'الحمل أو الرضاعة'], ['Une maladie des reins', 'Kidney disease', 'مرض في الكلى']],
    keys: 'magnesium magnésium b6 crampes stress fatigue cramps مغنيسيوم' },
  multi: { cat: 'vit', lv: 'simple', kind: 'supp', price: 85, stock: [6, 4, 3],
    name: ['Multivitamines', 'Multivitamins', 'فيتامينات متعددة'],
    sub: ['Complément alimentaire, 30 gélules', 'Food supplement, 30 capsules', 'مكمل غذائي، 30 كبسولة'],
    for: ['Complément alimentaire pour l’adulte, ce n’est pas un médicament.', 'A food supplement for adults, not a medicine.', 'مكمل غذائي للبالغين، ليس دواءً.'],
    ask: [['Une grossesse ou un allaitement', 'Pregnancy or breastfeeding', 'الحمل أو الرضاعة']],
    keys: 'multivitamines multivitamins vitamines vitamins فيتامينات' },
  sun: { cat: 'skin', lv: 'simple', kind: 'care', price: 89, stock: [5, 6, 2],
    name: ['Crème solaire SPF 50', 'Sun cream SPF 50', 'واقي شمس SPF 50'],
    sub: ['Tube, 50 ml', 'Tube, 50 ml', 'أنبوب، 50 مل'],
    for: ['Protège la peau du soleil.', 'Protects the skin from the sun.', 'يحمي البشرة من الشمس.'],
    ask: [['Les bébés de moins de 6 mois', 'Babies under 6 months', 'الرضع أقل من 6 أشهر']],
    keys: 'soleil solaire creme crème peau sun cream spf skin شمس بشرة' },
  thermo: { cat: 'tests', lv: 'simple', kind: 'care', price: 45, stock: [4, 2, 3],
    name: ['Thermomètre digital', 'Digital thermometer', 'ميزان حرارة رقمي'],
    sub: ['Résultat en 30 secondes environ', 'Reads in about 30 seconds', 'النتيجة في حوالي 30 ثانية'],
    for: ['Vérifier la fièvre à la maison.', 'Checks for fever at home.', 'قياس الحرارة في المنزل.'],
    ask: [], keys: 'thermometre thermomètre temperature température thermometer fever حرارة ميزان' },
  preg: { cat: 'tests', lv: 'simple', kind: 'care', price: 35, stock: [6, 4, 0],
    name: ['Test de grossesse', 'Pregnancy test', 'اختبار الحمل'],
    sub: ['Un test à faire à la maison', 'One home test', 'اختبار منزلي واحد'],
    for: ['La notice explique quand faire le test.', 'The leaflet says when to use it.', 'تشرح النشرة متى يُستعمل الاختبار.'],
    ask: [], keys: 'grossesse test enceinte pregnancy حمل اختبار' },
  masks: { cat: 'care', lv: 'simple', kind: 'care', price: 25, stock: [18, 12, 9],
    name: ['Masques médicaux', 'Medical masks', 'كمامات طبية'],
    sub: ['Boîte de 10', 'Box of 10', 'علبة من 10'],
    for: ['Protéger les autres quand on tousse.', 'Protects others when you cough.', 'تحمي الآخرين عند السعال.'],
    ask: [], keys: 'masque masques mask masks كمامة' },
  gel: { cat: 'care', lv: 'simple', kind: 'care', price: 22, stock: [12, 11, 6],
    name: ['Gel hydroalcoolique', 'Hand sanitiser gel', 'جل معقم لليدين'],
    sub: ['Flacon, 100 ml', 'Bottle, 100 ml', 'قارورة، 100 مل'],
    for: ['Se laver les mains sans eau.', 'Cleans hands without water.', 'تنظيف اليدين بدون ماء.'],
    ask: [], keys: 'gel mains hydroalcoolique hand sanitiser sanitizer معقم يدين' },
  patch: { cat: 'pain', lv: 'simple', kind: 'care', price: 49, stock: [6, 4, 2],
    name: ['Patch chauffant dos', 'Heat patch for the back', 'لصقة حرارية للظهر'],
    sub: ['2 patchs, 8 heures de chaleur', '2 patches, 8 hours of heat', 'لصقتان، 8 ساعات من الحرارة'],
    for: ['Douleurs du dos et des muscles, par la chaleur, sans médicament.', 'Back and muscle pain, with heat and no medicine.', 'آلام الظهر والعضلات، بالحرارة ودون دواء.'],
    ask: [['Une peau abîmée ou irritée', 'Damaged or irritated skin', 'جلد متضرر أو متهيج'], ['Le diabète ou une mauvaise circulation', 'Diabetes or poor circulation', 'السكري أو ضعف الدورة الدموية']],
    keys: 'patch chauffant chaleur dos muscles lombaire heat back muscle pain لصقة حرارة ظهر' },
  plaster: { cat: 'aid', lv: 'simple', kind: 'care', price: 20, stock: [16, 10, 8],
    name: ['Pansements', 'Plasters', 'ضمادات لاصقة'],
    sub: ['Boîte de 20, trois tailles', 'Box of 20, three sizes', 'علبة من 20، ثلاثة أحجام'],
    for: ['Protéger une petite coupure ou une ampoule.', 'Covers a small cut or a blister.', 'تحمي جرحاً صغيراً أو فقاعة.'],
    ask: [['Une plaie profonde ou qui saigne beaucoup', 'A deep wound or one that bleeds a lot', 'جرح عميق أو ينزف كثيراً']],
    keys: 'pansement pansements plaie coupure ampoule plaster plasters bandage cut blister ضمادة جرح' },
  antisep: { cat: 'aid', lv: 'simple', kind: 'care', price: 13.1, ppv: true, stock: [8, 6, 4],
    name: ['Antiseptique pour la peau', 'Skin antiseptic', 'مطهر للجلد'],
    sub: ['Hexamidine 0,1 %, flacon de 45 ml', 'Hexamidine 0.1%, 45 ml bottle', 'هيكساميدين 0,1 ٪، قارورة 45 مل'],
    for: ['Soin d’appoint d’une petite plaie qui risque de s’infecter.', 'Extra care for a small wound that could become infected.', 'علاج مساعد لجرح صغير معرض للالتهاب.'],
    ask: [['Une plaie profonde, une brûlure ou une morsure', 'A deep wound, a burn or a bite', 'جرح عميق أو حرق أو عضة'], ['Les bébés', 'Babies', 'الرضع'], ['Une grossesse', 'Pregnancy', 'الحمل']],
    keys: 'antiseptique desinfectant désinfectant hexamidine hexomedine plaie antiseptic disinfectant wound مطهر جرح' },
  aloe: { cat: 'skin', lv: 'simple', kind: 'care', price: 55, stock: [6, 4, 3],
    name: ['Gel apaisant aloe vera', 'Soothing aloe vera gel', 'جل الصبار المهدئ'],
    sub: ['Pot, 150 ml', 'Jar, 150 ml', 'علبة، 150 مل'],
    for: ['Apaise la peau après un coup de soleil léger.', 'Soothes the skin after mild sunburn.', 'يهدئ البشرة بعد حروق شمس خفيفة.'],
    ask: [['Une brûlure avec des cloques', 'A burn with blisters', 'حرق مع فقاعات']],
    keys: 'aloe vera apaisant coup soleil brulure brûlure sunburn soothing gel صبار حروق شمس' },
  ibu: { lv: 'no', name: ['Ibuprofène', 'Ibuprofen', 'إيبوبروفين'], keys: 'ibuprofene ibuprofène ibuprofen advil brufen nurofen إيبوبروفين' },
  antibio: { lv: 'no', name: ['Antibiotiques', 'Antibiotics', 'المضادات الحيوية'], keys: 'antibiotique antibiotiques antibiotic antibiotics amoxicilline amoxicillin augmentin مضاد' },
  codeine: { lv: 'no', name: ['Codéine', 'Codeine', 'الكودايين'], keys: 'codeine codéine كودايين الكودايين' }
};

export const CATS = [
  { id: 'pain', name: ['Douleur et fièvre', 'Pain and fever', 'الألم والحمى'], art: 'para', tint: 'blush' },
  { id: 'cold', name: ['Rhume et gorge', 'Cold and throat', 'الزكام والحلق'], art: 'saline', tint: 'cool' },
  { id: 'stomach', name: ['Estomac', 'Stomach', 'المعدة'], art: 'ors', tint: 'blush' },
  { id: 'vit', name: ['Vitamines', 'Vitamins', 'الفيتامينات'], art: 'vitc', tint: 'warm' },
  { id: 'skin', name: ['Peau et soleil', 'Skin and sun', 'البشرة والشمس'], art: 'sun', tint: 'cool' },
  { id: 'aid', name: ['Premiers soins', 'First aid', 'الإسعافات الأولية'], art: 'plaster', tint: 'blush' },
  { id: 'tests', name: ['Tests et appareils', 'Tests and devices', 'الاختبارات والأجهزة'], art: 'thermo', tint: 'cool' },
  { id: 'care', name: ['Hygiène', 'Hygiene', 'النظافة'], art: 'gel', tint: 'warm' }
];
export const inCat = c => Object.keys(P).filter(k => P[k].cat === c);

// Safety questions chosen by the pharmacist. Answers: next, ask:<reason key>, stop.
export const questions = pid => {
  const p = P[pid];
  if (!p) return [];
  // Official leaflet of the lozenges: not during pregnancy (not advised) or breastfeeding (must not be used).
  const preg = { t: 'qPreg', o: [['aNoPreg', 'next'], ['aYes', pid === 'lozenge' ? 'stop' : 'ask:whyPreg'], ['aNotSure', 'ask:whyPreg']] };
  if (p.kind === 'supp') return [preg];
  if (p.kind !== 'med') return [];
  const q = [
    { t: 'qWho', o: [['aMe', 'next'], ['aOther', 'next'], ['aChild', 'ask:whyChild']] },
    { t: 'qDanger', l: 'qDangerL', o: [['aNone', 'next'], ['aOneOf', 'stop']] },
    preg
  ];
  if (pid === 'para') q.push({ t: 'qPara', l: 'qParaL', o: [['aNo', 'next'], ['aYes', 'ask:whyPara'], ['aDontKnow', 'ask:whyPara']] });
  return q;
};

// The MEDV machine (example): a glass front with 6 shelves of 5 spiral lanes. Each lane holds many boxes of the
// same product, one behind the other. A lift brings one box down to the tray. Lanes and stock are examples.
export const LANES = ['para', 'para', 'saline', 'lozenge', 'antacid', 'ors', 'vitc', 'magne', 'multi', 'sun', 'thermo', 'preg', 'masks', 'gel', 'patch',
  'plaster', 'antisep', 'aloe', 'para', 'plaster', 'lozenge', 'vitc', 'masks', 'gel', 'saline', 'magne', 'sun', 'ors', 'antacid', 'aloe'];
export const laneName = i => 'ABCDEF'[Math.floor(i / 5)] + (i % 5 + 1);
export const laneOf = k => laneName(Math.max(0, LANES.indexOf(k)));

// Demo machines and duty pharmacies: example places on real streets, never on a real pharmacy.
export const MACH = ['a', 'b', 'c'].map(id => ({ id, ...PLACE[id] }));
export const DUTY = ['d', 'e'].map(id => ({ id, ...PLACE[id] }));

export const qr = (seed = 7) => {
  let s = seed, c = '';
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, n = 25;
  const fin = (x, y) => [[0, 0], [18, 0], [0, 18]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const f = fin(x, y); let on;
    if (f) { const lx = x - f[0], ly = y - f[1]; on = lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx > 1 && lx < 5 && ly > 1 && ly < 5); }
    else if (x > 9 && x < 15 && y > 9 && y < 15) on = false;
    else on = (x === 7 || y === 7 || (x === 17 && y < 8) || (y === 17 && x < 8)) ? false : r() > .5;
    if (on) c += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
  }
  return `<svg class="qr" viewBox="-1.5 -1.5 28 28" aria-label="QR"><rect x="-1.5" y="-1.5" width="28" height="28" rx="3" fill="#fff"/><g fill="#0E1133">${c}</g><g transform="translate(12.5 13.9) scale(.05)">${heartPaths('#FFA6AC', '#FF4658')}</g></svg>`;
};

export const pname = k => L(P[k].name);
