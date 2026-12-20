// MEDV pack pictures, drawn in code (vector shapes): not photos, not made by an image generator, no brand. One studio look:
// a soft light from the top left, a floor shadow, the real substance and dose on the pack (in French, as on packs in Morocco).
// They show the kind of product. The box in the machine is the pharmacy's own stock and can look different.

let uid = 0;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#0e1133', t);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const F = 'Readex Pro, sans-serif';
const tx = (x, y, s, c, v, w = 600, a = 'start', ls = 0) =>
  `<text x="${x}" y="${y}" font-family="${F}" font-size="${s}" font-weight="${w}" fill="${c}" text-anchor="${a}"${ls ? ` letter-spacing="${ls}"` : ''}>${esc(v)}</text>`;

// Product colours (pack bands and the light backdrop behind each picture)
export const PCOL = { para: '#EE4F56', saline: '#2F7BE0', lozenge: '#EE9B0B', antacid: '#13A08F', ors: '#2696B0', vitc: '#FF8A1F', magne: '#6A5AE0',
  multi: '#DB4479', sun: '#F7A90F', thermo: '#3D63DD', preg: '#9A6BE6', masks: '#3AA2DC', gel: '#25AFC0', patch: '#F0683A', plaster: '#E0645A',
  antisep: '#2E9E6A', aloe: '#3AA866', ibu: '#8C8FA6', antibio: '#8C8FA6', codeine: '#8C8FA6' };
export const packTint = k => lt(PCOL[k] || '#FF4658', 0.9);

function kit() {
  const defs = [];
  const id = () => 'pk' + (++uid).toString(36);
  const stops = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  return {
    defs,
    lin(s, x2 = 0, y2 = 1, x1 = 0, y1 = 0) { const i = id(); defs.push(`<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`); return `url(#${i})`; },
    rad(s, cx = 0.5, cy = 0.5, r = 0.5) { const i = id(); defs.push(`<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`); return `url(#${i})`; },
    clip(shape) { const i = id(); defs.push(`<clipPath id="${i}">${shape}</clipPath>`); return `url(#${i})`; }
  };
}

// Floor shadow: a wide soft one and a tight contact one
const shadow = (c, cx, cy, rx, ry = rx * 0.16) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.25}" ry="${ry * 1.6}" fill="${c.rad([[0, '#0E1133', 0.16], [1, '#0E1133', 0]])}"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c.rad([[0, '#0E1133', 0.3], [0.7, '#0E1133', 0.08], [1, '#0E1133', 0]])}"/>`;

// Cylinder shading laid over a shape: highlight on the left, soft dark on the right
const roundLight = c => c.lin([[0, '#000', 0.1], [0.14, '#fff', 0.5], [0.3, '#fff', 0.12], [0.62, '#000', 0], [0.9, '#000', 0.12], [1, '#000', 0.22]], 1, 0);

/* ---------- A carton box seen from the front left: front, side and top faces ---------- */
const SK = 0.48, SKA = -Math.atan(SK) * 180 / Math.PI;
function carton(c, { x, y, w, h, d, col, name, dose, form, small }) {
  const dy = d * SK, bh = Math.round(h * (small ? 0.4 : 0.34));
  const nfs = Math.min(w * 0.13, (w - 16) / (name.length * 0.56));
  const dfs = Math.min(w * 0.21, (w - 16) / (Math.max(dose.length, 3) * 0.56));
  const front = `<rect width="${w}" height="${h}" fill="${c.lin([[0, '#FFFFFF'], [1, '#F1EEE8']])}"/>` +
    `<rect width="${w}" height="${bh}" fill="${c.lin([[0, lt(col, 0.08)], [1, dk(col, 0.06)]])}"/>` +
    `<path d="M0 ${bh * 0.78}C${w * 0.35} ${bh * 0.5} ${w * 0.62} ${bh * 1.05} ${w} ${bh * 0.56}V${bh}H0z" fill="${lt(col, 0.22)}" opacity=".55"/>` +
    tx(9, bh * 0.5 + nfs * 0.36, nfs.toFixed(1), '#fff', name, 600, 'start', -0.2) +
    tx(9, bh + h * (small ? 0.27 : 0.24), dfs.toFixed(1), '#0E1133', dose, 600, 'start', -0.5) +
    (form ? tx(9.5, bh + h * (small ? 0.27 : 0.24) + Math.max(8, h * 0.1), Math.min(8.6, w * 0.075).toFixed(1), '#5B5D74', form, 400) : '') +
    `<rect x="9" y="${h - 11}" width="${w * 0.28}" height="3" rx="1.5" fill="${col}" opacity=".8"/>` +
    `<rect width="2" height="${h}" fill="#fff" opacity=".9"/>`;
  const side = `<rect width="${d}" height="${h}" fill="${c.lin([[0, '#E4E0D8'], [1, '#D3CEC4']])}"/>` +
    `<rect width="${d}" height="${bh}" fill="${dk(col, 0.2)}"/><path d="M0 ${bh * 0.78}C${d * 0.4} ${bh * 0.6} ${d * 0.7} ${bh * 0.9} ${d} ${bh * 0.7}V${bh}H0z" fill="${dk(col, 0.1)}" opacity=".6"/>` +
    `<rect width="${d}" height="${h}" fill="${c.lin([[0, '#000', 0.04], [1, '#000', 0.12]], 1, 0)}"/>`;
  const top = `<path d="M${x} ${y}l${d} ${-dy}h${w}l${-d} ${dy}z" fill="${c.lin([[0, '#FFFFFF'], [1, '#EAE6DF']], 1, 0)}"/>` +
    `<path d="M${x} ${y}l${d} ${-dy}" stroke="#fff" stroke-width="1"/>` +
    Array.from({ length: 6 }, (_, i) => `<circle cx="${x + d * 0.55 + 10 + i * 4.2}" cy="${y - dy * 0.55 + (i % 2) * 1.6}" r=".9" fill="#CFC9BE"/>`).join('');
  return top +
    `<g transform="translate(${x + w} ${y}) skewY(${SKA})">${side}</g>` +
    `<g transform="translate(${x} ${y})">${front}</g>` +
    `<path d="M${x + w} ${y}v${h}" stroke="#000" stroke-opacity=".08"/>`;
}

/* ---------- Bottles, tubes and jars: a cylinder with a label ---------- */
function bottle(c, { cx, top, bot, r, body = '#FFFFFF', col, name, dose, form, ly = 0.3, lh = 0.48, rad = 0.38, cap, clear }) {
  const x = cx - r, w = r * 2, h = bot - top, rr = Math.min(r * rad, h / 4);
  const shape = `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${rr}"/>`;
  const cl = c.clip(shape);
  const l0 = top + h * ly, l1 = l0 + h * lh, band = (l1 - l0) * 0.36, rest = l1 - l0 - band;
  const nfs = Math.min(r * 0.36, band * 0.5, (w - 12) / (name.length * 0.56)), dfs = Math.min(r * 0.52, rest * 0.4, (w - 12) / (Math.max(dose.length, 3) * 0.58));
  const ffs = Math.min(8.4, r * 0.28, (w - 10) / ((form || '').length * 0.5 + 1)), dyb = l0 + band + rest * (form ? 0.5 : 0.62) + dfs * 0.3;
  return (cap || '') +
    `<g clip-path="${cl}"><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${clear ? c.lin([[0, lt(body, 0.2)], [1, body]]) : body}"/>` +
    `<rect x="${x}" y="${l0}" width="${w}" height="${l1 - l0}" fill="#FFFFFF"/>` +
    `<rect x="${x}" y="${l0}" width="${w}" height="${band}" fill="${c.lin([[0, lt(col, 0.06)], [1, dk(col, 0.05)]])}"/>` +
    tx(cx, l0 + band / 2 + nfs * 0.36, nfs.toFixed(1), '#fff', name, 600, 'middle', -0.2) +
    tx(cx, dyb, dfs.toFixed(1), '#0E1133', dose, 600, 'middle', -0.4) +
    (form ? tx(cx, dyb + ffs + 4, ffs.toFixed(1), '#5B5D74', form, 400, 'middle') : '') +
    `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${roundLight(c)}"/></g>`;
}
const capRibbed = (c, cx, y, w, h, col) => `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="${Math.min(4, h / 3)}" fill="${col}"/>` +
  Array.from({ length: Math.floor(w / 4) }, (_, i) => `<rect x="${cx - w / 2 + 2 + i * 4}" y="${y + 1.5}" width="1.3" height="${h - 3}" fill="#000" opacity=".07"/>`).join('') +
  `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="${Math.min(4, h / 3)}" fill="${roundLight(c)}"/>`;

/* ---------- Small things laid in front of the packs ---------- */
const blister = (c, x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
  <rect x="0" y="0" width="94" height="44" rx="6" fill="${c.lin([[0, '#F4F5F9'], [0.5, '#D9DCE6'], [1, '#EEF0F6']], 1, 1)}" stroke="#C4C8D6" stroke-width=".8"/>
  ${[0, 1, 2, 3].map(i => [0, 1].map(j => `<ellipse cx="${15 + i * 21.5}" cy="${12 + j * 20}" rx="8.6" ry="7.4" fill="${c.lin([[0, '#FFFFFF'], [1, '#E4E6EE']], 0.6, 1)}" stroke="#C9CCD8" stroke-width=".6"/><path d="M${10 + i * 21.5} ${9 + j * 20}q5 -3 9 0" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`).join('')).join('')}</g>`;
const disc = (c, cx, cy, r, col, line) => `<ellipse cx="${cx}" cy="${cy + r * 0.2}" rx="${r}" ry="${r * 0.62}" fill="${dk(col, 0.18)}"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.62}" fill="${c.rad([[0, lt(col, 0.45)], [0.7, col], [1, dk(col, 0.06)]], 0.38, 0.3, 0.8)}"/>` +
  (line ? `<path d="M${cx - r * 0.7} ${cy}h${r * 1.4}" stroke="${dk(col, 0.12)}" stroke-width="1.1" stroke-linecap="round"/>` : '') +
  `<ellipse cx="${cx - r * 0.32}" cy="${cy - r * 0.22}" rx="${r * 0.3}" ry="${r * 0.12}" fill="#fff" opacity=".7"/>`;
const capsule = (c, cx, cy, rot, a, b) => `<g transform="translate(${cx} ${cy}) rotate(${rot})"><rect x="-17" y="-6.5" width="34" height="13" rx="6.5" fill="${a}"/>` +
  `<path d="M0 -6.5h10.5a6.5 6.5 0 0 1 0 13H0z" fill="${b}"/><rect x="-17" y="-6.5" width="34" height="13" rx="6.5" fill="${c.lin([[0, '#fff', 0.55], [0.45, '#fff', 0], [1, '#000', 0.12]])}"/></g>`;

/* ---------- One picture per product ---------- */
const BOX = (c, k, o) => carton(c, { col: PCOL[k], ...o });
const ART = {
  para: c => shadow(c, 132, 202, 76) + BOX(c, 'para', { x: 78, y: 52, w: 104, h: 140, d: 30, name: 'Paracétamol', dose: '500 mg', form: '20 comprimés' }) + blister(c, 16, 178, -8),
  lozenge: c => shadow(c, 124, 200, 86) + BOX(c, 'lozenge', { x: 50, y: 92, w: 136, h: 96, d: 34, name: 'Pastilles gorge', dose: 'Miel citron', form: '24 pastilles à sucer', small: true }) +
    disc(c, 58, 196, 15, '#F5B22E') + disc(c, 94, 203, 15, '#EFA11B') + disc(c, 196, 198, 13, '#F5B22E'),
  antacid: c => shadow(c, 126, 202, 80) + BOX(c, 'antacid', { x: 64, y: 64, w: 108, h: 130, d: 30, name: 'Anti-acide', dose: '400/400', form: '40 comprimés à croquer' }) +
    disc(c, 62, 198, 16, '#F4F4F1', true) + disc(c, 98, 205, 16, '#ECECE7', true),
  ors: c => shadow(c, 124, 202, 80) + BOX(c, 'ors', { x: 76, y: 66, w: 104, h: 128, d: 28, name: 'Réhydratation', dose: 'SRO', form: '10 sachets' }) +
    `<g transform="translate(18 150) rotate(-10) scale(.86)"><path d="M0 4l4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4v62l-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4z" fill="${c.lin([[0, '#FFFFFF'], [1, '#E9EDF2']], 1, 1)}"/>` +
    `<rect x="0" y="8" width="64" height="14" fill="${PCOL.ors}"/>${tx(32, 18, 7.5, '#fff', 'SRO', 600, 'middle')}<path d="M32 32c6 7 9 11 9 15a9 9 0 0 1-18 0c0-4 3-8 9-15z" fill="${lt(PCOL.ors, 0.55)}"/></g>`,
  vitc: c => shadow(c, 122, 206, 56) + bottle(c, { cx: 116, top: 50, bot: 206, r: 30, col: PCOL.vitc, name: 'Vitamine C', dose: '1000 mg', form: '20 comprimés', ly: 0.2, lh: 0.6, rad: 0.22,
    cap: capRibbed(c, 116, 34, 64, 20, c.lin([[0, lt(PCOL.vitc, 0.1)], [1, dk(PCOL.vitc, 0.08)]])) }) +
    disc(c, 178, 198, 17, '#FBE7C9') + `<g fill="#FFC48A" opacity=".8"><circle cx="180" cy="168" r="3"/><circle cx="168" cy="158" r="2"/><circle cx="184" cy="150" r="1.6"/></g>`,
  magne: c => shadow(c, 126, 202, 80) + BOX(c, 'magne', { x: 64, y: 62, w: 108, h: 132, d: 30, name: 'Magnésium', dose: 'B6', form: 'Complément, 50 comprimés' }) +
    `<g transform="translate(70 198) rotate(-14)"><ellipse rx="15" ry="8" fill="${dk('#ECE8F8', 0.12)}" cy="2"/><ellipse rx="15" ry="8" fill="${c.rad([[0, '#fff'], [1, '#E3DEF5']], 0.4, 0.3, 0.8)}"/></g>`,
  multi: c => shadow(c, 124, 204, 66) + bottle(c, { cx: 120, top: 70, bot: 204, r: 40, col: PCOL.multi, name: 'Multivitamines', dose: '30', form: 'gélules', ly: 0.18, lh: 0.62, rad: 0.3,
    cap: capRibbed(c, 120, 50, 64, 24, c.lin([[0, '#FFFFFF'], [1, '#E6E4EE']])) }) + capsule(c, 182, 198, -24, '#F7C1D3', PCOL.multi) + capsule(c, 62, 200, 18, '#FFE3B5', '#FF9A3C'),
  saline: c => shadow(c, 120, 206, 48) +
    `<path d="M112 14c0-3 2-5 4-5h8c2 0 4 2 4 5l3 34h-22z" fill="${c.lin([[0, '#F2F4F8'], [0.4, '#FFFFFF'], [1, '#CDD3DE']], 1, 0)}"/>` +
    `<rect x="100" y="46" width="40" height="14" rx="4" fill="${c.lin([[0, '#E8ECF3'], [0.35, '#FFFFFF'], [1, '#C5CCD9']], 1, 0)}"/>` +
    bottle(c, { cx: 120, top: 58, bot: 206, r: 36, col: PCOL.saline, name: 'Spray nasal', dose: 'Eau de mer', form: '100 ml', ly: 0.24, lh: 0.56, rad: 0.5 }),
  antisep: c => shadow(c, 120, 204, 50) + `<rect x="104" y="52" width="32" height="10" fill="${c.lin([[0, '#E5E8EE'], [0.35, '#FFFFFF'], [1, '#C8CEDA']], 1, 0)}"/>` +
    bottle(c, { cx: 120, top: 70, bot: 204, r: 38, col: PCOL.antisep, name: 'Antiseptique', dose: '0,1 %', form: 'Hexamidine, 45 ml', ly: 0.18, lh: 0.64, rad: 0.32,
      cap: capRibbed(c, 120, 30, 40, 26, c.lin([[0, lt(PCOL.antisep, 0.05)], [1, dk(PCOL.antisep, 0.12)]])) }),
  sun: c => shadow(c, 122, 206, 46) +
    `<g><path d="M86 26h68l-4 10H90z" fill="${c.lin([[0, '#EFEBE3'], [1, '#DCD6CB']])}"/>` +
    `<path d="M90 36h60l-6 140H96z" fill="${c.lin([[0, '#FFF8E8'], [1, '#FFE9B8']])}"/>` +
    `<path d="M90 36h60l-1.5 44H91.5z" fill="${c.lin([[0, lt(PCOL.sun, 0.08)], [1, dk(PCOL.sun, 0.04)]])}"/>` +
    `<circle cx="120" cy="58" r="12" fill="#fff" opacity=".9"/><circle cx="120" cy="58" r="7" fill="${PCOL.sun}"/>` +
    tx(120, 104, 15, '#0E1133', 'SPF 50', 600, 'middle', -0.4) + tx(120, 118, 7.6, '#5B5D74', 'Haute protection', 400, 'middle') + tx(120, 152, 8, '#5B5D74', '50 ml', 400, 'middle') +
    `<path d="M90 36h60l-6 140H96z" fill="${roundLight(c)}"/>` +
    `<rect x="94" y="174" width="52" height="32" rx="7" fill="${c.lin([[0, lt(PCOL.sun, 0.1)], [1, dk(PCOL.sun, 0.12)]])}"/><rect x="94" y="174" width="52" height="32" rx="7" fill="${roundLight(c)}"/></g>`,
  gel: c => shadow(c, 120, 206, 46) +
    `<path d="M114 22h40v9h-22v10h-18z" fill="${c.lin([[0, '#FFFFFF'], [1, '#D7DCE6']])}"/><rect x="110" y="40" width="22" height="16" rx="3" fill="${c.lin([[0, '#F4F6FA'], [0.4, '#FFFFFF'], [1, '#CBD2DE']], 1, 0)}"/>` +
    bottle(c, { cx: 121, top: 56, bot: 206, r: 33, body: '#D9F2F5', clear: true, col: PCOL.gel, name: 'Gel mains', dose: '100 ml', form: 'Hydroalcoolique', ly: 0.3, lh: 0.48, rad: 0.36 }),
  aloe: c => shadow(c, 120, 200, 70) +
    `<rect x="62" y="94" width="116" height="26" rx="8" fill="${c.lin([[0, '#F7F7F4'], [1, '#D9D8D0']])}"/><rect x="62" y="94" width="116" height="26" rx="8" fill="${roundLight(c)}"/>` +
    bottle(c, { cx: 120, top: 116, bot: 198, r: 54, col: PCOL.aloe, name: 'Aloe vera', dose: 'Gel', form: 'apaisant, 150 ml', ly: 0.14, lh: 0.74, rad: 0.22 }) +
    `<path d="M196 196c-10-8-13-20-8-30 3 10 7 16 8 30zM196 196c8-8 10-18 6-26-2 8-5 13-6 26z" fill="#3FAE6A"/>`,
  thermo: c => shadow(c, 120, 196, 84) +
    `<g transform="rotate(-28 120 120)"><rect x="34" y="104" width="160" height="34" rx="17" fill="${c.lin([[0, '#FFFFFF'], [1, '#DDE1EA']])}"/>` +
    `<rect x="188" y="113" width="26" height="16" rx="8" fill="#C9CEDA"/><rect x="206" y="116" width="14" height="10" rx="5" fill="#AEB5C4"/>` +
    `<rect x="62" y="111" width="58" height="20" rx="5" fill="#16193A"/>${tx(91, 126, 13, '#FFB9BE', '36,8', 500, 'middle')}` +
    `<circle cx="140" cy="121" r="6" fill="${PCOL.thermo}"/><rect x="34" y="104" width="160" height="34" rx="17" fill="${c.lin([[0, '#fff', 0.5], [0.4, '#fff', 0], [1, '#000', 0.1]])}"/></g>`,
  preg: c => shadow(c, 126, 202, 80) + BOX(c, 'preg', { x: 88, y: 52, w: 100, h: 132, d: 26, name: 'Test', dose: 'Grossesse', form: '1 test urinaire', small: true }) +
    `<g transform="translate(8 196) rotate(-12) scale(.86)"><rect width="128" height="24" rx="8" fill="${c.lin([[0, '#FFFFFF'], [1, '#DCDFE9']])}"/><rect x="0" y="0" width="34" height="24" rx="8" fill="${lt(PCOL.preg, 0.5)}"/>` +
    `<rect x="64" y="7" width="38" height="10" rx="5" fill="#EEF0F6"/><rect x="76" y="7" width="3" height="10" fill="${PCOL.preg}"/><rect x="88" y="7" width="3" height="10" fill="${PCOL.preg}"/></g>`,
  masks: c => shadow(c, 124, 200, 88) + BOX(c, 'masks', { x: 56, y: 84, w: 140, h: 100, d: 34, name: 'Masques médicaux', dose: '10', form: 'masques, usage unique', small: true }) +
    `<g transform="translate(6 178) rotate(-8) scale(.82)"><path d="M10 6c20-8 52-8 72 0v22c-20 10-52 10-72 0z" fill="${c.lin([[0, '#EAF4FC'], [1, '#BFDDF3']])}"/>` +
    `<path d="M14 12c18-5 46-5 64 0M14 18c18-5 46-5 64 0M14 24c18-5 46-5 64 0" stroke="#9FC9EA" stroke-width="1" fill="none"/><path d="M10 8C2 8 0 24 10 26M82 8c8 0 10 16 0 18" stroke="#D6DCE6" stroke-width="1.6" fill="none"/></g>`,
  plaster: c => shadow(c, 124, 200, 88) + BOX(c, 'plaster', { x: 54, y: 82, w: 138, h: 98, d: 32, name: 'Pansements', dose: '20', form: '3 tailles', small: true }) +
    [[46, 204, -18], [96, 212, 8]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-34" y="-9" width="68" height="18" rx="9" fill="#F2C7A5"/><rect x="-11" y="-9" width="22" height="18" rx="2" fill="#FFF7F0"/>` +
      `<g fill="#D9A27C">${[-26, -21, 17, 22].map(dx => `<circle cx="${dx}" cy="-3" r="1"/><circle cx="${dx + 2}" cy="3" r="1"/>`).join('')}</g></g>`).join(''),
  patch: c => shadow(c, 120, 196, 84) +
    `<path d="M48 62l6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 v116l-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5z" fill="${c.lin([[0, '#FFFFFF'], [1, '#EDE7DE']], 1, 1)}"/>` +
    `<rect x="48" y="74" width="132" height="34" fill="${c.lin([[0, lt(PCOL.patch, 0.06)], [1, dk(PCOL.patch, 0.06)]])}"/>${tx(58, 96, 14, '#fff', 'Patch chauffant', 600)}` +
    tx(58, 140, 26, '#0E1133', '8 h', 600, 'start', -0.6) + tx(58, 156, 8.4, '#5B5D74', 'de chaleur, 2 patchs', 400) +
    `<path d="M150 124c-4 5 4 9 0 14M162 120c-4 5 4 9 0 14M174 124c-4 5 4 9 0 14" fill="none" stroke="${PCOL.patch}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M48 62h132v116H48z" fill="${c.lin([[0, '#fff', 0.35], [0.3, '#fff', 0], [1, '#000', 0.08]], 1, 1)}"/>`,
  ibu: c => shadow(c, 124, 200, 70) + BOX(c, 'ibu', { x: 74, y: 70, w: 100, h: 124, d: 28, name: 'Ibuprofène', dose: '400 mg', form: 'Pas dans la machine' }),
  antibio: c => shadow(c, 124, 200, 70) + BOX(c, 'antibio', { x: 74, y: 70, w: 100, h: 124, d: 28, name: 'Antibiotique', dose: 'Rx', form: 'Sur ordonnance' }),
  codeine: c => shadow(c, 124, 200, 70) + BOX(c, 'codeine', { x: 74, y: 70, w: 100, h: 124, d: 28, name: 'Codéine', dose: 'Rx', form: 'Sur ordonnance' })
};

export function pack(k, w = 200, cls = '') {
  const c = kit(), body = (ART[k] || ART.para)(c);
  return `<svg class="pack ${cls}" viewBox="0 0 240 240" width="${w}" height="${w}" style="direction:ltr" aria-hidden="true"><defs>${c.defs.join('')}</defs>${body}</svg>`;
}
