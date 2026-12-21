// The real MEDV machines: installed in a partner pharmacy and working. Empty until the first one is installed.
// The real app shows a machine only from this list. The demo (/demo/) has its own example machines (js/mapdata.js).
// How to add one, and what each field means: docs/machines.md. Example of one entry:
// { id: 'casa-maarif-1', lon: -7.6326, lat: 33.5862,
//   pharmacy: 'Pharmacie ...', street: { fr: '12 Rue ...', ar: '12 زنقة ...' }, area: { fr: 'Maârif, Casablanca', ar: 'المعاريف، الدار البيضاء' },
//   hours: '24h', pay: ['card', 'cash'], sells: ['para', 'saline', 'thermo'] }
export const REAL_MACHINES = [];
