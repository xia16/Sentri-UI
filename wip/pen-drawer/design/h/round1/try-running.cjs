// A farrowing under way, three forms of the visual on the same facts: alive, dead if any, minutes since the last count (or since oxytocin). Helpers copied from h/set.cjs, its six rules hold.
// Drawn and dropped: a bar with a piece for each piglet (one piglet fills it, so it reads as done), tally marks (one mark beside a 1 reads as 11), a field for each figure (three tiles look like three buttons).
// NOW=1 adds the current card on top, STRESS=1 adds two large litters. Neither is part of the set.
const { C, el, css } = require('../parts.cjs');
const G = '#1F4436', T = '#ECEEEC', INK = '#1D2021', Q = '#64696A', RED = '#B3261E', PAD = 18, W = 370 - 2 * PAD, F = "'Plus Jakarta Sans', sans-serif", WS = '.08em';
const abs = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c), r2 = (n) => +n.toFixed(2);
const t = (s, x, o = {}) => el('span', { display: 'block', fontSize: s, lineHeight: { 13: '18px', 15: '20px', 17: '22px', 24: '30px' }[s], whiteSpace: 'nowrap', ...o }, x);
const name = (x) => el('h1', { margin: 0, fontSize: 24, lineHeight: '30px', fontWeight: 700, letterSpacing: -.5, wordSpacing: '.04em', whiteSpace: 'nowrap', color: INK }, x), sub = (x) => (String(x).startsWith('<') ? x : t(17, x, { color: Q }));
const key = (x) => `<button style="${css({ fontFamily: F, border: 0, margin: 0, cursor: 'pointer', flex: 'none', minWidth: 104, height: 44, padding: '0 18px', borderRadius: 22, background: C.key, color: '#FFFFFF', fontSize: 17, lineHeight: '22px', fontWeight: 600, wordSpacing: WS, whiteSpace: 'nowrap' })}">${x}</button>`;
const out = [], add = (v, n, a, b, right, h, body) => { const H = 16 + 54 + h + 18; out.push({ v, n, w: 370, h: H, m: el('section', { position: 'relative', zIndex: 2, width: 370, height: H, boxSizing: 'border-box', borderRadius: 28, padding: `16px ${PAD}px 18px`, background: '#FFFFFF', color: INK, fontFamily: F, fontVariantNumeric: 'normal', wordSpacing: WS, boxShadow: '0 6px 18px -6px rgba(0,0,0,.38)' },
  el('div', { display: 'flex', justifyContent: 'space-between', alignItems: right.startsWith('<button') ? 'center' : 'flex-start', height: 54 }, el('div', {}, name(a), el('div', { marginTop: 2 }, sub(b))), right), el('div', { position: 'relative', height: h }, body)) }); };
const COUNT = key('Count'), num = (n, w, c) => el('div', { display: 'flex', alignItems: 'baseline', gap: 7 }, el('span', { fontSize: 34, lineHeight: '40px', fontWeight: 700, letterSpacing: -1, color: c }, String(n)), t(17, w, { color: Q }));
const both = (a, d) => num(a, 'alive', INK) + (d ? num(d, 'dead', RED) : '');
// [state, alive, dead, what the minutes count from, minutes]
const S = [['begun', 1, 0, 'Counted', 2], ['between', 8, 1, 'Counted', 12], ['gap', 3, 0, 'Counted', 50], ['oxytocin', 9, 0, 'Oxytocin', 10]].concat(process.env.STRESS ? [['big', 18, 3, 'Counted', 25], ['huge', 23, 2, 'Counted', 80]] : []);
const each = (v, f) => S.forEach((s) => f(v, ...s));

if (process.env.NOW) each('0 now', (v, n, a, d, w, m) => add(v, n, 'Farrowing', `${w} ${m} min ago`, COUNT, 46, abs({ left: 0, top: 10, display: 'flex', gap: 26 }, both(a, d))));

const round = (x, y, s, c) => abs({ left: r2(x), top: r2(y), width: s, height: s, borderRadius: s / 2, background: c });
// 1: rows as on the Piglet processing card: what it is on the left, on the same row a round for each piglet
const X1 = 108, dots = (n, mid, c) => { const per = n > 24 ? 17 : 12, s = n > 24 ? 9 : 14, step = (W - X1 - s) / (per - 1), rows = Math.ceil(n / per), top = mid - ((rows - 1) * (s + 5) + s) / 2; return Array.from({ length: n }, (_, i) => round(X1 + (i % per) * step, top + Math.floor(i / per) * (s + 5), s, c)).join(''); };
each('1 a round for each piglet', (v, n, a, d, w, m) => add(v, n, 'Farrowing', `${w} ${m} min ago`, COUNT, d ? 74 : 46, abs({ left: 0, top: 10 }, num(a, 'alive', INK)) + dots(a, 31, G) + (d ? abs({ left: 0, top: 52 }, t(17, `${d} dead`, { color: RED, fontWeight: 600 })) + dots(d, 63, RED) : '')));
const what = (w) => (w === 'Counted' ? 'count' : 'oxytocin');
// 2: the hour as a dial, the minutes in it, and beside it what they count from
const dial = (m, s) => { const k = 6, r = (s - k) / 2, L = 2 * Math.PI * r, p = Math.min(1, m / 60); return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true" style="display:block"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${T}" stroke-width="${k}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${G}" stroke-width="${k}" stroke-linecap="round" stroke-dasharray="${r2(L * p)} ${r2(L)}" transform="rotate(-90 ${s / 2} ${s / 2})"/></svg>`; };
each('2 the hour as a dial', (v, n, a, d, w, m) => add(v, n, 'Farrowing', 'Under way', COUNT, 76, abs({ left: 0, top: 24, display: 'flex', gap: 24 }, both(a, d))
  + abs({ right: 76, top: 23, textAlign: 'right' }, t(15, 'since', { color: Q }), t(15, w === 'Counted' ? 'last count' : 'oxytocin', { color: Q }))
  + abs({ right: 0, top: 10, width: 66, height: 66 }, dial(m, 66), abs({ left: 0, top: 13, width: 66, textAlign: 'center' }, t(17, m < 60 ? String(m) : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, 0)}`, { fontWeight: 600 }), t(13, m < 60 ? 'min' : 'h', { color: Q, marginTop: -2 })))));
// 3: the figures side by side on one strip, as a trip in a map app: the count leads, the minutes are smaller and always in the same place. No dead, no column for them
const cell = (y, z, c, s) => el('span', { display: 'block', position: 'relative', top: s === 34 ? 0 : 4, fontSize: s, lineHeight: '36px', fontWeight: s === 34 ? 700 : 600, letterSpacing: s === 34 ? -1 : -.5, color: c }, String(y)) + t(15, z, { color: '#56595A' });
each('3 one strip', (v, n, a, d, w, m) => { const f = [[0, a, 'alive', INK, 34], ...(d ? [[88, d, 'dead', RED, 34]] : []), [176, m, `min since ${what(w)}`, INK, 24]]; add(v, n, 'Farrowing', 'Under way', COUNT, 80, abs({ left: 0, top: 12, width: W, height: 68, borderRadius: 14, background: T }) + f.map(([x, y, z, c, s]) => (x ? abs({ left: x, top: 26, width: 1, height: 40, background: '#CDD2CE' }) : '') + abs({ left: x + 14, top: 17 }, cell(y, z, c, s))).join('')); });
module.exports = out;
