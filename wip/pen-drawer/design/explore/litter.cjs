// Piglet processing and Weaning: the own zone under the name.
// Piglet processing: which jobs cannot wait, and how the others follow. Weaning: how many come out.
// Today is Friday 25 December 2026. Last days by age (features/piglet-processing/PRD.md): iron and tails day 4, coccidiosis day 5, castrate and ID day 7.
// TESTS=1 adds hard litters, DRAWER=1 adds the card in the drawer; both are only to look at.
const { C, el, pen, widget, card, phone, TASKS, OW } = require('../widget.cjs');
const INK = C.ink, SOFT = C.quiet, REST = '#E6EBE9', DAYS = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

/* ---- words ---- */
const word = (size, weight, t, color = INK, o = {}) => el('span', { fontSize: size, lineHeight: `${Math.round(size * 1.3)}px`, fontWeight: weight, letterSpacing: size > 17 ? -.6 : -.1, color, whiteSpace: 'nowrap', ...o }, t);
const key = (t) => word(28, 700, t);
const tag = (t, size = 17) => word(size, 700, t, C.lateInk, { background: C.late, borderRadius: 8, padding: '1px 8px 2px', letterSpacing: -.1 });   // late, amber
const row = (y, h, ...c) => el('div', { position: 'absolute', left: 0, top: y, width: OW, height: h, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }, ...c);
const put = (x, y, t) => el('div', { position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', display: 'flex' }, t);

/* ---- the litter: open jobs grouped by their last day, the group that runs out first leads; done jobs are absent ---- */
const ENDS = [['Iron, tails', 4], ['Coccidiosis', 5], ['Castrate, ID', 7]];
const open = (age, done = []) => ENDS.map(([jobs, end]) => ({ jobs: jobs.split(', ').filter((j) => !done.includes(j)).join(', ').replace(/^t/, 'T'), left: end - age })).filter((g) => g.jobs);
const LITTERS = {
  'Usual, day 3': { g: open(3) },
  'Day 5, three jobs done': { g: open(5, ['Iron', 'tails', 'Castrate']) },
  'Day 5, 1 day late': { g: open(5) },
  'Day 6, only ID left': { g: open(6, ['Iron', 'tails', 'Coccidiosis', 'Castrate']) },
  'Two weak piglets without iron': { only: 'Iron for 2 weak piglets' },
  'Nothing due': { only: 'Iron, tails', wait: true },
};
const HARD = { 'Day 4, last day': { g: open(4) }, 'Day 7, nothing done': { g: open(7) }, 'Day 14, castrate done': { g: open(14, ['Castrate']) }, 'Day 3, iron done': { g: open(3, ['Iron']) } };
const lateOf = (n) => `${-n} day${n < -1 ? 's' : ''} late`, dayOf = (n) => ['today', 'tomorrow'][n] || DAYS[n], Day = (n) => dayOf(n).replace(/^t/, 'T');
const canWait = (x) => x.left > 0;
// "Last day" is said once, by the first group that is not late; the days under it are read after it
const when = (g, i, size) => { const x = g[i], says = g.findIndex((q) => q.left >= 0) === i, quiet = i && canWait(x);
  return x.left < 0 ? tag(lateOf(x.left), size) : word(size, quiet ? 500 : 600, says ? `Last day ${dayOf(x.left)}` : Day(x.left), quiet ? SOFT : INK); };
const lead = (g) => row(0, 36, key(g[0].jobs), when(g, 0, 17));
const follow = (g, i, y) => row(y, 22, word(17, canWait(g[i]) ? 500 : 600, g[i].jobs, canWait(g[i]) ? SOFT : INK), when(g, i, 17));

/* 1. The shelf: the white part holds the group that leads and everything that runs out today; what can wait lies one step lower, on pale ground. */
const OWN_Y = 53;   // where the own zone begins inside the card
const shelf = (g) => { const now = g.filter((x, i) => !i || !canWait(x)).length, rest = g.length - now, edge = [50, 78][now - 1];
  const y = (i) => i < now ? 46 + (i - 1) * 28 : edge + 12 + (i - now) * 28;
  return { tall: rest ? edge + 8 + rest * 28 : [58, 74, 100][now - 1], own: lead(g) + g.slice(1).map((x, i) => follow(g, i + 1, y(i + 1))).join(''),
    bg: rest ? el('div', { position: 'absolute', left: 0, right: 0, top: OWN_Y + edge, bottom: 0, background: REST, boxShadow: 'inset 0 3px 5px -3px rgba(38,42,43,.28)' }) : '' }; };
/* 2. Type only, one value column: jobs left, last day right, the first group large. The yardstick. */
const ledger = (g) => ({ tall: [58, 74, 100][g.length - 1], own: lead(g) + g.slice(1).map((x, i) => follow(g, i + 1, 50 + i * 28)).join('') });
/* 3. Type only, a small day over its jobs: the first pair large, the others side by side in the order of their days. */
const pairs = (g) => ({ tall: g.length > 1 ? 114 : 58, own: put(0, -3, g[0].left < 0 ? tag(lateOf(g[0].left), 15) : word(17, 500, `Last day ${dayOf(g[0].left)}`, SOFT)) + put(0, 20, key(g[0].jobs)) + g.slice(1).map((x, i) => put(i * 170, 68, when(g, i + 1, 15)) + put(i * 170, 91, word(17, 500, x.jobs))).join('') });

const drawLitter = (way, m) => { const { tall, own, bg } = m.g ? way(m.g) : { tall: 58, own: row(0, 36, key(m.only)) }; return { tall, wait: m.wait, html: widget({ ...TASKS.piglets, tall, bg, ...(m.wait ? { b: undefined, when: 'Tomorrow', wait: true } : {}) }, own) }; };
const PROCESSING = { 'Piglet processing 1, what can wait lies lower': shelf, 'Piglet processing 2, one value column': ledger, 'Piglet processing 3, day over jobs': pairs };

/* ---- weaning: one number ---- */
const WEAN = { Usual: { n: 12 }, 'Three younger ones': { n: 9, also: '3 only 17 days old' }, Late: { n: 12, late: '2 days late' }, 'The sow leaves the herd': { n: 12, also: 'Sow: cull recommended' }, 'Nothing due': { wait: 'In 3 days' } };
const HARD_WEAN = { 'Late and three younger': { n: 9, late: '2 days late', also: '3 only 17 days old' } };
const count = (n) => `<span data-pair style="white-space: nowrap">${word(34, 700, n)}${word(20, 600, 'piglets', INK, { letterSpacing: -.3, marginLeft: 6 })}</span>`;
const fact = (m, size) => m.late ? tag(m.late, size) : m.also ? word(17, 600, m.also) : '';
/* 1. The number, and at its right the one thing that is not as usual. Two things at once: the second goes under the number. */
const beside = (m) => ({ tall: m.late && m.also ? 74 : 58, own: row(2, 44, count(m.n), fact(m)) + (m.late && m.also ? put(0, 50, word(17, 600, m.also)) : '') });
/* 2. The number, and under it the one thing that is not as usual. */
const under = (m) => ({ tall: 64, own: put(0, -4, count(m.n)) + put(0, 42, fact(m, 15) + (m.late && m.also ? word(17, 600, m.also, INK, { marginLeft: 12 }) : '')) });
const drawWeaning = (way, m) => { const { tall, own } = m.wait ? { tall: 0, own: '' } : way(m); return { tall, wait: !!m.wait, html: widget({ ...TASKS.weaning, tall, ...(m.wait ? { b: undefined, when: m.wait, wait: true } : {}) }, own) }; };
const WEANING = { 'Weaning 1, the exception beside the number': beside, 'Weaning 2, the exception under the number': under };

/* ---- sheets: one row per version, a long row goes on in a second one, "(2)" ---- */
const rows = (ways, draw, moments, max) => Object.entries(ways).flatMap(([v, way]) => Object.entries(moments).map(([n, m], i) => { const d = draw(way, m), r = Math.floor(i / max); return { v: r ? `${v} (${r + 1})` : v, n, w: 410, h: d.tall + 106, m: card(d.html, d.tall + 106) }; }));
const litterPens = (age) => (r) => { const p = (x, i, no, s, d, ...o) => pen(x, r(i), no, s, `Litter ${age + d} d`, ...o); return [p(10, -2, 'A05', '1376', 0), p(10, -1, 'A04', '2457', 1), p(10, 0, 'A03', '3538', 0, [['fix', 1], ['dose', 1]], 1), p(10, 1, 'A02', '4619', -1), p(211, -2, 'B05', '3161', 0), p(211, -1, 'B04', '4242', 1), p(211, 0, 'B03', '5323', 0), p(211, 1, 'B02', '6404', 0)]; };
const inDrawer = (n, d, age) => ({ v: 'In the drawer', n, w: 390, h: 520, m: phone(d.html, { tall: d.tall, wait: d.wait, pens: litterPens(age) }) });
const tests = process.env.TESTS;
module.exports = [
  ...rows(PROCESSING, drawLitter, { ...LITTERS, ...(tests ? HARD : {}) }, 3), ...rows(WEANING, drawWeaning, { ...WEAN, ...(tests ? HARD_WEAN : {}) }, 6),
  ...(process.env.DRAWER ? [inDrawer('shelf', drawLitter(shelf, LITTERS['Usual, day 3']), 3), inDrawer('shelf, late', drawLitter(shelf, LITTERS['Day 5, 1 day late']), 5), inDrawer('ledger', drawLitter(ledger, LITTERS['Usual, day 3']), 3), inDrawer('weaning', drawWeaning(beside, WEAN['Three younger ones']), 21)] : []),
];
