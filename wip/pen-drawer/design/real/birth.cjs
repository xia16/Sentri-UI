// Farrowing (running) and Sow check: one instrument per task, all states. Today is Friday 25 December 2026, 07:10.
// Farrowing `finished` is not drawn here: it is Sow check `before` (REAL.md, rule 2; real/all.cjs takes it).
const K = require('./kit.cjs'), { X, abs, text, header, put, el } = K;
const H = 166, TOP = 56, LOW = H - TOP, W = 370;   // both instruments fill the card from TOP to its lower edge
const line = (t, s, o = {}) => el('div', { fontSize: s, lineHeight: Math.round(s * 1.15) + 'px', whiteSpace: 'nowrap', fontWeight: 600, letterSpacing: s > 40 ? -1.6 : s > 20 ? -.9 : -.25, ...o }, t);
const slab = (x, y, w, h, c) => `linear-gradient(${c},${c}) ${x}px ${y}px/${w}px ${h}px no-repeat`;   // painted in the card itself, so its round corner stays clean
const LOOK = { now: { background: X.dark, color: X.white }, late: { background: X.late, color: X.ink }, done: { background: X.gone, color: X.ink }, next: { background: X.next, color: X.ink } };

/* ---------- Farrowing: a wait is a column, one minute is always the same height. Right, dark: the wait that runs since the last count. Beside it: what it is compared with ---------- */
const NOW = 7 * 60 + 10, min = (s) => { const [a, b] = s.replace('-', '').split(':').map(Number); return a * 60 + b - (s[0] === '-' ? 1440 : 0); };   // '-23:10' = yesterday
const long = (n) => n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 && n < 300 ? ' ' + n % 60 + ' min' : '');
const MAX = 80, px = (v) => Math.max(6, 2 * Math.round(Math.min(v, MAX) / MAX * LOW / 2));   // the card holds 80 minutes; a longer wait fills it and stands alone. Under 5 minutes 6 px, or nothing is seen
const X1 = 100, X2 = 236, GAP = 4, X0 = 150;                                                 // the column to compare with, the running one, the running one alone
const read = (c) => { const t = c.map((q) => min(q[0])); return { long: Math.max(0, ...t.slice(1).map((v, i) => v - t[i])), run: NOW - t.at(-1), alive: c.reduce((a, q) => a + (q[1] || 0), 0), dead: c.reduce((a, q) => a + (q[2] || 0), 0) }; };
// the litter: the living as a figure; only dead ones as words, so that nobody takes them for a count of living piglets
const litter = ({ alive, dead }, s = 60, more = '') => alive || !dead ? text(20, 116 - s, s, String(alive), { fontWeight: 700, letterSpacing: -2, lineHeight: s + 'px' }) + text(22, 120, 17, 'alive' + more) + (dead ? text(22, 140, 15, dead + ' dead', { color: X.quiet, fontWeight: 500 }) : '') : abs(22, 68, null, null, {}, line(dead + ' born', 36, { fontWeight: 700 }), line('dead', 36, { fontWeight: 700 }));
// one wait: what it runs from, how long ago (large), and perhaps the clock time. The words stand in the column when it is tall enough, else on top of it; the largest size that fits is taken
const column = (x, w, v, k, name, big, sub, sizes, t = 15) => { const h = px(v), small = Math.round(t * 1.2), tall = (s) => small + Math.round(s * 1.15) + (sub ? small : 0), s = sizes.find((q) => h >= tall(q) + 12 || h + tall(q) + 5 <= LOW + 2) || sizes.at(-1), th = tall(s), inside = h >= th + 12, r = h < 12 ? 0 : Math.min(18, h), left = x ? (inside ? 12 : 4) : 22, pad = Math.min(14, Math.floor((h - th) / 2));
  const words = line(name, t, { fontWeight: 600, lineHeight: small + 'px' }) + line(big, s, { fontWeight: 700 }) + (sub ? line(sub, t, { fontWeight: 500, lineHeight: small + 'px' }) : '');
  return abs(x, H - h, w, h, { background: LOOK[k].background, borderRadius: `${x ? r : 0}px ${x + w >= W ? 0 : r}px 0 0` }) + abs(x + left, inside ? H - h + pad : H - h - th - 5, null, null, inside ? { color: LOOK[k].color, background: LOOK[k].background } : {}, words); };
const farrowing = ({ c, ox, sub, say, more }) => { const d = read(c), dose = ox && NOW - min(ox), alone = !ox && (!d.long || d.run > MAX), run = ox ? dose : d.run, h = px(run), name = say || (c.length > 1 ? 'Last count' : 'First count'), ago = (n) => long(n) + ' ago', E = X2;
  // after oxytocin the dose leads: it runs at the left, large, and the last count with its living piglets stands beside it as what is past
  if (ox) return header({ name: 'Farrowing', b: 'Count', bg: `${slab(0, H - h, 60, h, X.dark)}, ${slab(W - 60, H - px(d.run), 60, px(d.run), X.gone)}, #fff` }, column(0, E - GAP, dose, 'now', 'Oxytocin', ago(dose), '', [36, 32, 28, 25], 18) + column(E, W - E, d.run, 'done', name, d.alive + ' alive', ago(d.run), [27], 16));
  return header({ name: 'Farrowing', b: 'Count', bg: `${slab(W - 60, H - h, 60, h, X.dark)}, #fff` }, litter(d, 60, more), alone ? column(X0, W - X0, d.run, 'now', name, ago(d.run), sub, d.run > 59 && d.run % 60 ? [28, 25] : [40, 34, 30, 26, 23], 17)
    : column(X1, E - X1 - GAP, d.long, 'done', 'Longest gap', long(d.long) + ' so far', '', d.long > 59 ? [16] : [19, 18], 15) + column(E, W - E, d.run, 'now', name, ago(d.run), '', d.run > 59 ? [16] : [21])); };
const F = {
  begun: { c: [['07:08', 1]] },
  found: { c: [['07:02', 12, 1]], say: 'Litter found' },
  between: { c: [['04:20', 2], ['04:50', 1], ['05:25', 2, 1], ['06:10', 1], ['06:35', 1], ['06:58', 1]] },
  gap: { c: [['05:35', 1], ['05:50', 1], ['06:20', 1]] },
  oxytocin: { c: [['04:10', 2], ['04:35', 2], ['05:00', 1], ['05:30', 2], ['06:00', 2]], ox: '07:00' },
  oxytocinNo: { c: [['03:50', 3], ['04:20', 2], ['04:55', 2], ['05:50', 2]], ox: '06:30' },
  lateBirth: { c: [['02:40', 2], ['03:05', 2], ['03:25', 3], ['03:50', 1], ['04:20', 2, 1], ['04:55', 2], ['05:20', 1], ['05:45', 1, 1], ['06:20', 1]] },
  overnight: { c: [['-20:20', 3], ['-20:55', 4], ['-21:40', 2], ['-22:15', 2], ['-23:10', 2]], sub: 'yesterday 23:10', more: ' so far' },
  dead: { c: [['06:58', 0, 2]] },
};
const FX = { oneSave: { c: [['06:20', 14, 1]] }, eighteen: { c: [['04:30', 6], ['05:10', 5], ['06:09', 7]] }, h23: { c: [['-07:30', 6], ['-08:05', 5]], sub: 'yesterday 08:05' }, 'after the night': { c: [['-22:15', 11], ['-23:10', 2], ['06:55', 1]] }, 'one, oxytocin': { c: [['06:10', 1]], ox: '07:08' } };

/* ---------- Sow check: a day is always 124 px, today is the first day of the slab at the right edge. Three days fill the card, the last day is a third of it; late days grow again from the right ---------- */
const DAY = 124;   // three of them are the width of the card
// k: look; days: how many the slab holds (left, or late); big, small, end: its words; past: words in the days that are gone
const sow = (k, days, big, small, { end, past = '', s = 34 } = {}) => { const x = Math.max(0, Math.round(W - days * DAY)), rest = k === 'next', pad = x ? 16 - (k === 'now' ? 0 : 2) : 22, c = LOOK[k].background;
  return header({ name: 'Sow check', b: rest ? '' : 'Check', rest, bg: [rest ? '' : slab(x, TOP, W - x, LOW, c), x ? slab(0, TOP, x + (rest ? 24 : 0), LOW, X.gone) : '', rest ? X.rest : '#fff'].filter(Boolean).join(',') },
    abs(x, TOP, W - x, LOW, { ...LOOK[k], borderRadius: rest ? '20px 0 0 0' : 0 }, abs(pad, null, null, null, { bottom: 15 }, ...[].concat(big).map((q) => line(q, s, { fontWeight: 700 })), small ? line(small, 17, { marginTop: 3 }) : ''), end ? abs(null, null, null, null, { right: 22, left: 'auto', bottom: 15 }, line(end, 17)) : ''), past ? abs(22, null, null, null, { bottom: 15 }, past) : ''); };
// two halves: what was found, on the day it was found, and what comes of it
const HALF = 190, pair = (k, a, a2, b, b2) => { const rest = k === 'next', c = LOOK[k].background; return header({ name: 'Sow check', b: rest ? '' : 'Check', rest, bg: [rest ? '' : slab(HALF, TOP, W - HALF, LOW, c), slab(0, TOP, HALF + (rest ? 24 : 0), LOW, X.gone), rest ? X.rest : '#fff'].filter(Boolean).join(',') },
    abs(22, null, null, null, { bottom: 15 }, line(a, a.length > 11 ? 22 : 28, { fontWeight: 700 }), line(a2, 17, { marginTop: 3 })), abs(HALF, TOP, W - HALF, LOW, { ...LOOK[k], borderRadius: rest ? '20px 0 0 0' : 0 }, abs(16, null, null, null, { bottom: 15 }, line(b, b.length > 9 ? 24 : 28, { fontWeight: 700 }), b2 ? line(b2, 17, { marginTop: 3 }) : ''))); };
const born = line('12', 28, { fontWeight: 700 }) + line('alive', 17, { marginTop: 3 }), nursing = (n) => line(n + ' piglets', 17);
const S = {
  before: sow('next', 2, 'Tomorrow', '', { past: born }),
  beforeHelped: pair('next', 'Helped at birth', '12 alive', 'Tomorrow', ''),
  due: sow('now', 3, 'By Sunday', '12 piglets', { s: 40 }),
  helped: sow('now', 3, 'Helped at birth', 'Check by Sunday', { end: '12 piglets' }),
  lost: sow('now', 3, '2 piglets died', 'Check by Sunday', { end: '10 piglets' }),
  none: sow('now', 3, 'No living piglets', 'Check by Sunday'),
  last: sow('now', 1, ['Last', 'day'], '', { past: nursing(12) }),
  late: sow('late', 1, ['1 day', 'late'], '', { past: nursing(12), s: 30 }),
  wrong: pair('next', 'Hard udder', 'Found today', 'Tomorrow', 'Second look'),
  again: pair('now', 'Hard udder', 'Found yesterday', 'Second look', '10 piglets'),
};
const SX = { day2: sow('now', 2, 'By Sunday', '12 piglets'), day2helped: sow('now', 2, 'Helped at birth', 'Check by Sunday', { end: '1 piglets', s: 28 }), helpedLast: sow('now', 1, ['Last', 'day'], '', { past: line('Helped at birth', 28, { fontWeight: 700 }) + line('1 piglets', 17, { marginTop: 3 }) }), lateFound: sow('late', 1, ['1 day', 'late'], '', { past: line('3 born dead', 28, { fontWeight: 700 }) + line('18 piglets', 17, { marginTop: 3 }), s: 30 }), late2: sow('late', 2, '2 days late', '12 piglets'), late4: sow('late', 4, '4 days late', '12 piglets', { s: 40 }) };
const rows = (v, d) => Object.entries(d).map(([n, m]) => put(v, n, m, H)), all = (d) => Object.fromEntries(Object.entries(d).map(([n, s]) => [n, farrowing(s)]));
module.exports = [...rows('Farrowing', all(F)), ...rows('Sow check', S)];
module.exports.EXTREMES = [...rows('Farrowing, extremes', all(FX)), ...rows('Sow check, extremes', SX)];
module.exports.WHY = {
  Farrowing: 'Measures the minutes: a wait is a column and a minute is always the same height, so the wait that runs since the last count (dark, right) stands beside the longest one before it, or beside the time since oxytocin; past 80 minutes, or with nothing to compare, it stands alone. Killed: all earlier waits as thin bars (beside a count of piglets they read as piglets, and with 8 h the scale made crumbs of them) and the dose as a cut inside the wait (10 of 70 minutes are 14 px, no room for the key fact).',
  'Sow check': 'Measures the days left to check her: a day is a third of the card, three days fill it, the last day is a third at the right, and late days grow again from there in amber; what is known of her stands in it. Killed: the strip with Birth, Today and By Sunday under a headline (words in boxes, looked like a tab switch) and birth and check as two tiles.',
};
