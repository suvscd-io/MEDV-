// Checks the texts: every t('key') used in the code exists in French, English and Arabic, and no banned words, emojis or middle dots.
// Usage: node tools/test/i18n-check.mjs   (t('f' + i ...) style dynamic keys show as "missing": they are fine)
import fs from 'fs';
import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../../js/', import.meta.url));
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const src = ['i18n.js', 'text.js', 'text6.js'].map(f => fs.readFileSync(root + f, 'utf8')).join('\n');
// collect dictionary keys with 3 values
const dict = {};
for (const m of src.matchAll(/^\s*([A-Za-z0-9_]+):\s*\[(.*)\],?\s*$/gm)) dict[m[1]] = m[2];
const used = new Set();
// every app file that shows text (not the data files)
const SKIP = new Set(['mapdata.js', 'leaflets.js', 'photos.js', 'sketch.js', 'i18n.js', 'text.js', 'text6.js']);
for (const f of fs.readdirSync(root).filter(f => f.endsWith('.js') && !SKIP.has(f))) {
  const s = fs.readFileSync(root + f, 'utf8');
  for (const m of s.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'/g)) used.add(m[1]);
  for (const m of s.matchAll(/\bt\(\s*"([A-Za-z0-9_]+)"/g)) used.add(m[1]);
}
const missing = [...used].filter(k => !(k in dict));
console.log('keys in dict', Object.keys(dict).length, 'used literal', used.size, 'missing', missing);
// values with fewer than 3 strings
let bad = [];
for (const [k, v] of Object.entries(dict)) { const n = (v.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`/g) || []).length; if (n < 3) bad.push(k + ':' + n); }
console.log('entries with <3 strings', bad.slice(0, 40));
// banned words and characters across all text
const all = fs.readdirSync(root).filter(f => f.endsWith('.js') && !f.startsWith('mapdata')).map(f => fs.readFileSync(root + f, 'utf8')).join('\n') + fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
for (const w of ['révolution', 'revolution', 'seamless', 'AI-powered', 'IA', 'magique', 'magic', 'incroyable', 'amazing']) { const re = new RegExp('\\b' + w + '\\b', 'g'); const n = (all.match(re) || []).length; if (n) console.log('word', w, n); }
const emo = all.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu); console.log('emoji', emo ? [...new Set(emo)].join(' ') : 'none');
const mid = all.match(/\S ?\u00B7 ?\S/g); console.log('middle dots', mid ? mid.slice(0, 10) : 'none');

const excl = Object.entries(dict).filter(([k, v]) => /'[^']*![^']*'/.test(v)).map(([k]) => k); console.log('exclamation marks in', excl.length ? excl : 'none');
process.exitCode = missing.filter(k => !['f', 'priv'].includes(k)).length || bad.length || emo || mid || excl.length ? 1 : 0;
