// "Not due" as a picture of the wait. One drawing must hold every wait: days or hours, long or short, hardly begun or nearly over.
const { C, widget, card, phone, WAIT } = require('./widget.cjs');
const INK = C.ink, TRACK = '#C2CAC6', MID = '#7C8682', PALE = '#EEF1EF', W = 370, H = 124;
const CASES = {
  farrowing: { t: 'Farrowing', when: 'Tomorrow', total: 114, done: 113, left: '1', unit: 'day', wd: 'Sat', day: '26', mon: 'Dec', at: 'Sat 26 Dec' },
  weaning: { t: 'Weaning', when: 'In 3 days', total: 21, done: 18, left: '3', unit: 'days', wd: 'Mon', day: '28', mon: 'Dec', at: 'Mon 28 Dec' },
  breeding: { t: 'Breeding', when: 'Tomorrow', total: 24, done: 1, left: '23', unit: 'h', wd: 'Sat', day: '26', mon: 'Dec', at: 'Sat 26 Dec, 06:10', hour: 1 },
  heat: { t: 'Heat', when: '16:00', total: 9, done: 0, left: '9', unit: 'h', wd: 'Fri', day: '25', mon: 'Dec', at: 'Today', hour: 1 },
};
const svg = (s, h = H) => `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" style="display:block">${s}</svg>`;
// words over the drawing, in card coordinates
const w = (x, y, size, weight, text, color = INK, o = '') => `<div style="position:absolute;left:${x - 22}px;top:${y - 53}px;font-size:${size}px;line-height:${Math.round(size * 1.2)}px;font-weight:${weight};letter-spacing:${size > 20 ? -.8 : -.2}px;color:${color};white-space:nowrap;${o}">${text}</div>`;
const mid = (cx, y, size, weight, text, color) => w(cx - 60, y, size, weight, text, color, 'width:120px;text-align:center;');
const P2 = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)].map((v) => v.toFixed(2));
const arc = (cx, cy, r, f, sw, col, cap = 'round') => { const a = Math.min(f, .9999) * 2 * Math.PI, [x, y] = P2(cx, cy, r, a); return `<path d="M${cx} ${cy - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x} ${y}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="${cap}"/>`; };
const pie = (cx, cy, r, f, col) => { const a = Math.min(f, .9999) * 2 * Math.PI, [x, y] = P2(cx, cy, r, a); return `<path d="M${cx} ${cy}V${cy - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x} ${y}Z" fill="${col}"/>`; };
const IDEAS = {
  // one dot for every day or hour; the last one, a ring, is the day it is due
  'Dots': (c) => { const rows = c.total > 60 ? 3 : 1, cols = c.total / rows, r = c.total > 60 ? 3.4 : Math.min(326 / cols * .37, 11), p = (326 - 2 * r - 1) / (cols - 1), v = p + (rows > 1 ? 1.6 : 0), y0 = 84 - (rows - 1) * v / 2; let s = '';
    for (let i = 0; i < c.total; i++) { const x = (22.5 + r + (i % cols) * p).toFixed(2), y = (y0 + Math.floor(i / cols) * v).toFixed(2), end = i === c.total - 1, k = Math.max(1.8, r * .3); s += end ? `<circle cx="${x}" cy="${y}" r="${(r + 1 - k / 2).toFixed(2)}" fill="#FFFFFF" stroke="${INK}" stroke-width="${k}"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${i < c.done ? INK : TRACK}"/>`; }
    return widget({ ...c, wait: 1, bg: svg(s) }, ''); },
  // the wait closes like a ring; what is left stands inside
  'Ring': (c) => widget({ t: c.t, when: '', wait: 1, bg: svg(`<circle cx="303" cy="62" r="42" fill="none" stroke="${TRACK}" stroke-width="12"/>${c.done ? arc(303, 62, 42, Math.min(c.done / c.total, .9), 12, INK) : ''}`) }, mid(303, 40, 26, 700, c.left) + mid(303, 67, 13, 600, c.unit, C.quiet) + w(22, 77, 17, 600, c.hour ? c.when === 'Tomorrow' ? 'Tomorrow 06:10' : c.when : c.at)),
  // days or hours in a row, like Calendar and Weather
  'Week': (c) => { const D = [['F', 25], ['S', 26], ['S', 27], ['M', 28], ['T', 29], ['W', 30], ['T', 31]], hit = +c.day - 25, p = 326 / 7; let s = '', o = '';
    D.forEach(([d, n], i) => { const x = 22 + 17 + i * (326 - 34) / 6; if (i === hit) s += `<circle cx="${x}" cy="93" r="18" fill="${INK}"/>`; else if (!i) s += `<circle cx="${x}" cy="93" r="17" fill="none" stroke="${MID}" stroke-width="2"/>`; o += mid(x, 82, 18, i === hit ? 700 : 600, n, i === hit ? '#FFFFFF' : i < hit ? INK : C.quiet) + mid(x, 55, 13, 600, d, i === hit ? INK : C.quiet); });
    return widget({ ...c, when: c.hour && hit ? 'Tomorrow 06:10' : c.when, wait: 1, bg: svg(s) }, o); },
  // the number itself, as large as the card
  'Number': (c) => widget({ t: c.t, when: '', wait: 1, bg: `<div style="position:absolute;right:24px;top:${c.left > 9 ? -14 : -34}px;display:flex;align-items:baseline;gap:10px;color:${INK};font-family:'Plus Jakarta Sans'"><span style="font-size:${c.left > 9 ? 118 : 164}px;line-height:${c.left > 9 ? 150 : 190}px;font-weight:700;letter-spacing:-${c.left > 9 ? 7 : 11}px;margin-right:${c.left > 9 ? 5 : 9}px">${c.left}</span><span style="font-size:17px;font-weight:700;position:relative;top:${c.left > 9 ? -8 : -34}px">${c.unit}</span></div>` }, w(22, 77, 17, 600, c.hour ? c.when === 'Tomorrow' ? 'Tomorrow 06:10' : 'Today 16:00' : c.at)),
  // the leaf of the calendar on its stack: every day left is one more leaf
  'Leaf': (c) => { const k = c.hour ? 0 : Math.min(+c.left, 4); let s = ''; for (let i = k; i > 0; i--) s += `<rect x="${264 + i * 5}" y="${16 + i * 5}" width="78" height="82" rx="16" fill="${i % 2 ? '#A5B0AB' : '#C2CAC6'}"/>`; s += `<rect x="264" y="16" width="78" height="82" rx="16" fill="#FFFFFF"/><path d="M264 32a16 16 0 0 1 16-16h46a16 16 0 0 1 16 16v8h-78z" fill="${INK}"/>`; return widget({ t: c.t, when: '', wait: 1, bg: svg(s) }, mid(303, 19, 14, 600, c.hour ? c.when === 'Tomorrow' ? 'Sat 26' : 'Today' : c.wd, '#FFFFFF') + (c.hour ? mid(303, 55, 24, 700, c.when === 'Tomorrow' ? '06:10' : '16:00') : mid(303, 45, 38, 700, c.day)) + w(22, 72, 24, 700, c.hour ? c.when === 'Tomorrow' ? 'Tomorrow' : 'In 9 h' : c.when)); },
  // one thick bar, as in Batteries: what has passed is dark, what is left is light
  'Bar': (c) => { const f = c.done / c.total, x = f ? Math.max(34, 326 * f) : 0; return widget({ ...c, wait: 1, bg: svg(`<rect x="22" y="62" width="326" height="42" rx="14" fill="#FFFFFF"/>${f ? `<path d="M36 62H${22 + x - (f > .95 ? 6 : 0)}V104H36a14 14 0 0 1-14-14V76a14 14 0 0 1 14-14z" fill="${INK}"/>` : ''}`) }, f > .3 ? w(36, 73, 17, 600, `${c.left} ${c.unit} left`, '#FFFFFF') : w(22 + x + 12, 73, 17, 600, `${c.left} ${c.unit} left`)); },
  // the wait as rising bars; the last, highest one is the day
  'Steps': (c) => { const n = Math.min(c.total, 38), p = 326 / n, bw = p * .62; let s = ''; for (let i = 0; i < n; i++) { const h = 8 + 50 * ((i + 1) / n) ** 1.6, end = i === n - 1, on = (i + 1) / n <= c.done / c.total + .001; s += `<rect x="${(22 + i * p + (p - bw) / 2).toFixed(1)}" y="${(112 - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(bw / 2, 5).toFixed(1)}" fill="${end ? '#FFFFFF' : on ? INK : TRACK}" ${end ? `stroke="${INK}" stroke-width="2.4"` : ''}/>`; } return widget({ ...c, wait: 1, bg: svg(s) }, ''); },
};
module.exports = Object.entries(IDEAS).flatMap(([v, f]) => Object.entries(CASES).map(([n, c]) => ({ v, n, w: 410, h: 164, m: card(f(c)) })));
module.exports.IDEAS = IDEAS; module.exports.CASES = CASES;
