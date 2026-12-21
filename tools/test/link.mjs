// Rules shared by the customer app and the pharmacist screen (js/link.js), checked in Node without a browser.
// Usage: node tools/test/link.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const L = await import('../../js/link.js');
const { P } = await import('../../js/kit.js');
const { readPh, writePh, beat, phOpen, levelOf, applyLevels, lanesOf, laneBoxes, daysLeft, laneSells, machineOpen, baseIn, decisionOf, HOME_LANES } = L;

let bad = 0;
const check = (name, cond) => { if (!cond) { bad++; console.log('FAIL', name); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

check('defaults', readPh().on === true && same(readPh().lanes, {}));
store.set('medv-ph', '{oops');
let threw = false; try { check('broken record', readPh().on === true); } catch (e) { threw = true; }
check('broken record does not throw', !threw);
store.delete('medv-ph');

check('30 lanes', HOME_LANES.length === 30 && HOME_LANES[0].lane === 'A1' && HOME_LANES[29].lane === 'F5');
for (const k of Object.keys(P).filter(k => P[k].stock)) {
  const sum = lanesOf(k).reduce((s, l) => s + laneBoxes(l), 0);
  check(`boxes add up for ${k}`, sum === P[k].stock[0]);
}
check('para split', same(lanesOf('para'), ['A1', 'A2', 'D4']) && same(lanesOf('para').map(laneBoxes), [8, 7, 7]));

check('near expiry D4', daysLeft('D4') === 12);
check('near expiry D5', daysLeft('D5') === 24);
check('other lanes later', HOME_LANES.filter(x => !['D4', 'D5'].includes(x.lane)).every(x => daysLeft(x.lane) > 30));
check('D4 does not sell', laneSells('D4') === false);
check('A1 sells', laneSells('A1') === true);
check('lane off', laneSells('A1', { ...readPh(), lanes: { A1: false } }) === false);

check('base with defaults', baseIn('para', 'a', 22) === 15);
check('other machine unchanged', baseIn('para', 'b', 9) === 9);
check('machine stopped', baseIn('para', 'a', 22, { ...readPh(), on: false }) === 0);
check('too warm', baseIn('para', 'a', 22, { ...readPh(), warm: true }) === 0);
check('machine a closed', machineOpen('a', { ...readPh(), on: false }) === false && machineOpen('a', { ...readPh(), warm: true }) === false);
check('machine b open', machineOpen('b', { ...readPh(), on: false }) === true);
check('machine a open by default', machineOpen('a') === true);

check('level from catalogue', levelOf('antacid') === 'ask' && levelOf('para') === 'simple');
check('level set by pharmacist', levelOf('antacid', { ...readPh(), lv: { antacid: 'simple' } }) === 'simple');
check('locked stays no', levelOf('ibu', { ...readPh(), lv: { ibu: 'simple' } }) === 'no');
check('not sold empties the lanes', baseIn('para', 'a', 22, { ...readPh(), lv: { para: 'no' } }) === 0);

writePh({ ...readPh(), lv: { saline: 'ask' } }); applyLevels();
check('apply levels', P.saline.lv === 'ask');
writePh({ ...readPh(), lv: {} }); applyLevels();
check('apply levels back', P.saline.lv === 'simple');
check('apply keeps locked', P.ibu.lv === 'no');

beat(1000);
check('open within 6 s', phOpen(6999) === true);
check('closed after 6 s', phOpen(7001) === false);
check('closed with no beat', (() => { store.delete('medv-ph-alive'); return phOpen(5000) === false; })());

check('decision found', decisionOf('K7F29Q', { ...readPh(), dec: { K7F29Q: { a: 'ok', at: 1 } } })?.a === 'ok');
check('no decision', decisionOf('NOPE') === null);

console.log(bad ? `${bad} problems` : 'OK: link rules');
process.exit(bad ? 1 : 0);
