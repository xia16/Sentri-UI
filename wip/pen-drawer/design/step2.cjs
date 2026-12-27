// Step 2: one widget for every production task. One frame: 370 x 113, title top left, button top right, one zone of 50 px below that belongs to the task.
// Facts from features/*/PRD.md and ux/research/tasks: heat and return check 7 days, 2 checks a day; pregnancy and sow check a window of 3 days; 2 matings 24 h apart with the batch of the dose;
// piglet processing on day 2-4 (iron, tails), 3-5 (coccidiosis), 3-7 (castration, ID). Today is 25 December 2026, 07:10.
const { C, el, line, title, key, box, pen, row, H, piece } = require('./parts.cjs');
const S = 30, INK = (w) => w ? '#FFFFFF' : C.ink, SOFT = (w) => w ? C.pale : C.quiet, GONE = '#8B9091', COMING = '#DADEDD';
const fact = (w) => ([a, b]) => el('div', { minWidth: 0 }, el('dt', { fontSize: 14, lineHeight: '18px', color: SOFT(w) }, a), el('dd', { margin: 0, fontSize: 18, lineHeight: '24px', fontWeight: 600, letterSpacing: -.2, color: INK(w), whiteSpace: 'nowrap' }, b));
const facts = (...f) => (w) => el('dl', { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', margin: '4px 14px 0 0' }, ...f.map(fact(w)));
const wide = (...f) => (w) => el('dl', { display: 'flex', justifyContent: 'space-between', margin: '4px 14px 0 0' }, ...f.map(fact(w)));   // three long words: as wide as they are
const frame = (t, b, body, w) => box(w, 113, {}, line({ height: 46, alignItems: 'flex-start' }, title(w, t, S), b ? key(b, { minWidth: 0, padding: '0 16px 1px', marginTop: 1 }) : ''), body(w));
/* the own drawings: days of a window, steps, counts, items, a countdown */
const cap = (t, w, o = {}) => el('span', { fontSize: 16, lineHeight: '22px', color: SOFT(w), whiteSpace: 'nowrap', ...o }, t), main = (t, w, o = {}) => cap(t, w, { color: INK(w), fontWeight: 600, letterSpacing: -.2, ...o });
const zone = (...c) => el('div', { margin: '6px 14px 0 0', height: 46 }, ...c);
const bar = (n, now) => el('div', { display: 'flex', gap: 4, height: 9 }, ...Array.from({ length: n }, (_, i) => el('i', { flex: 1, borderRadius: 5, background: i + 1 < now ? GONE : i + 1 === now ? C.ink : COMING })));
const days = (n, now, a, b, z) => (w) => zone(bar(n, now), line({ height: 22, marginTop: 9 }, main(a, w), b ? cap(b, w) : '', cap(z, w)));
const steps = (...st) => (w) => zone(el('div', { display: 'flex', gap: 14 }, ...st.map(([a, b, on]) => el('div', { flex: on ? 1.35 : 1 }, el('i', { display: 'block', height: 9, borderRadius: 5, background: on ? (w ? '#5B6263' : C.ink) : GONE }), el('div', { display: 'flex', gap: 6, marginTop: 9 }, on ? main(a, w) : cap(a, w), cap(b, w))))));
const counts = (...c) => (w) => zone(el('div', { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', height: 44 }, ...c.map(([n, t]) => el('span', { display: 'flex', alignItems: 'baseline', gap: 6 }, el('b', { fontSize: 32, lineHeight: '42px', fontWeight: 600, letterSpacing: -1, color: INK(w) }, n), cap(t, w)))));
const items = (soon, ...it) => (w) => el('div', { margin: '3px 14px 0 0', height: 50 }, el('div', { display: 'flex', justifyContent: 'space-between' }, ...it.map(([t, on]) => el('span', { height: 25, padding: '0 9px', borderRadius: 8, fontSize: 15, lineHeight: '25px', fontWeight: 600, letterSpacing: -.2, background: on ? '#C6CCCB' : '#ECEEED', color: C.ink }, t))), el('div', { marginTop: 2 }, cap(soon, w)));
const soon = (big, t, z) => (w) => zone(el('div', { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', height: 44 }, el('span', { display: 'flex', alignItems: 'baseline', gap: 7 }, el('b', { fontSize: 28, lineHeight: '42px', fontWeight: 600, letterSpacing: -.8, color: INK(w) }, big), cap(t, w)), cap(z, w)));

const T = [
  ['heat', 'Heat', 'Heat', 'Check now', facts(['Expected', 'Today'], ['Next', '16:00'], ['Until', '29 Dec']), days(7, 3, 'Expected today', 'Next 16:00', '29 Dec')],
  ['mating', '2nd mating', '2nd mating', 'Start breeding', facts(['Due', 'Now'], ['1st mating', '24 h ago'], ['Dose', 'JY001']), steps(['1st', '24 h ago'], ['Due now', 'dose JY001', 1])],
  ['return', 'Return', 'Return', 'Check now', facts(['Mated', '20 d ago'], ['Next', '16:00'], ['Until', '29 Dec']), days(7, 3, 'Mated 20 d ago', 'Next 16:00', '29 Dec')],
  ['pregnancy', 'Pregnancy', 'Pregnancy', 'Check now', facts(['Mated', '28 d ago'], ['Until', '27 Dec']), days(3, 1, 'Mated 28 d ago', '', '27 Dec')],
  ['expected', 'Farrowing, tomorrow', 'Farrowing', '', facts(['Expected', 'Tomorrow'], ['Pregnant', '113 d']), soon('Tomorrow', 'expected', 'day 113'), 1],
  ['farrowing', 'Farrowing now', 'Farrowing', 'Count', facts(['Alive', '8'], ['Dead', '1'], ['Last piglet', '12 min ago']), counts(['8', 'alive'], ['1', 'dead'], ['12', 'min since last'])],
  ['sow', 'Sow check', 'Sow check', 'Check now', facts(['Farrowed', 'Yesterday'], ['Until', '27 Dec']), days(3, 1, 'Farrowed yesterday', '', '27 Dec')],
  ['piglets', 'Piglet processing', 'Piglet processing', 'Record', wide(['Until tomorrow', 'Iron, tails'], ['Until 27 Dec', 'Coccidiosis'], ['Until 29 Dec', 'Castrate, ID']), items('Iron and tails until tomorrow', ['Iron', 1], ['Tails', 1], ['Coccidiosis'], ['Castrate'], ['ID'])],
  ['weaning', 'Weaning', 'Weaning', 'Wean', facts(['Due', 'Today'], ['Piglets', '12'], ['Age', '21 d']), counts(['12', 'piglets'], ['21', 'days old'])],
];
const widget = (t, k) => frame(t[2], t[3], t[k], t[6]);
const pens = (r) => [pen(10, r(-2), 'A05', '1376', 'Litter 2 d'), pen(10, r(-1), 'A04', '2457', 'Litter 5 d'), pen(10, r(0), 'A03', '3538', 'Litter 3 d', [['fix', 1], ['dose', 1]], 1), pen(10, r(1), 'A02', '4619', 'Litter 3 d'), pen(211, r(-2), 'B05', '3161', 'Preg 113 d'), pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]), pen(211, r(0), 'B03', '5323', 'Farrowing 1 h', [['warn', 0]]), pen(211, r(1), 'B02', '6404', 'Farrowing 3 h')];
const NOTE = 'Eats less since Wednesday', NOTES = [['none', 'No note, no line', {}], ['top', 'N1 above everything', { top: NOTE }], ['end', 'N2 below her tasks', { end: NOTE }], ['key', 'N3 only a sign', { key: 1 }]];
const SETS = [['A', 'A: facts only, like your picture', 4], ['B', 'B: the same frame, each task with its own drawing', 5]], GX = 460, GY = 230, PX = 3 * GX + 40, BLOCK = 3 * GY + 260;
/* cases that must hold too: late, last, long. Only measured, not shown (node look). */
const HARD = [
  ['heat-late', 'Heat', 'Check now', facts(['Expected', '4 d ago'], ['Next', 'Tomorrow'], ['Until', '27 Dec']), days(7, 7, 'Expected 4 d ago', 'Next tomorrow', '27 Dec')],
  ['heat-last', 'Heat', 'Check now', facts(['Expected', 'Yesterday'], ['Until', 'Today']), days(7, 7, 'Expected yesterday', '', 'Today')],
  ['mating-late', '2nd mating', 'Start breeding', facts(['Due', '2 h ago'], ['1st mating', '26 h ago'], ['Dose', 'JY001']), steps(['1st', '26 h ago'], ['2 h late', 'dose JY001', 1])],
  ['mating-wait', '2nd mating', '', facts(['Due', 'Tomorrow 06:30'], ['', ''], ['Dose', 'JY001']), steps(['1st', '1 h ago'], ['In 23 h', 'dose JY001', 1]), 1],
  ['farrowing-long', 'Farrowing', 'Count', facts(['Alive', '14'], ['Dead', '3'], ['Last piglet', '1 h 20 ago']), counts(['14', 'alive'], ['3', 'dead'], ['80', 'min since last'])],
  ['expected-late', 'Farrowing', '', facts(['Expected', '2 d ago'], ['Pregnant', '116 d']), soon('2 d ago', 'expected', 'day 116'), 1],
  ['sow-last', 'Sow check', 'Check now', facts(['Farrowed', '3 d ago'], ['Until', 'Today']), days(3, 3, 'Farrowed 3 d ago', '', 'Today')],
];
module.exports = () => ({ T, HARD: HARD.map((t) => ({ n: t[0], A: frame(t[1], t[2], t[3], t[5]), B: frame(t[1], t[2], t[4], t[5]) })), widget, page: { id: 'step2', name: 'Step 2, a widget for every task' },
  boards: SETS.flatMap(([s, , k], j) => [...T.map((t, i) => ({ f: `${s}-${t[0]}.dc.html`, title: `${s}${i + 1} ${t[1]}`, x: (i % 3) * GX, y: j * BLOCK + Math.floor(i / 3) * GY, w: 410, h: 153, m: el('div', { fontFamily: "'Plus Jakarta Sans', sans-serif", width: 410, height: 153, boxSizing: 'border-box', padding: 20, background: C.ground, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased' }, widget(t, k)) })),
    { f: `${s}-phone.dc.html`, title: `${s} in the drawer`, x: PX, y: j * BLOCK, w: 390, h: H, m: piece(113, widget(T[7], k), 0, pens) }]).concat(NOTES.map(([n, t, ai], i) => ({ f: `note-${n}.dc.html`, title: t, x: i * 470, y: 2 * BLOCK, w: 390, h: H, m: piece(113, widget(T[0], 4), 0, null, null, ai) }))),
  notes: Object.fromEntries(SETS.map(([s, t], j) => ['set' + s, { x: 0, y: j * BLOCK - 250, text: t, kind: 'title1', maxW: PX + 390 }]).concat([['ai', { x: 0, y: 2 * BLOCK - 250, text: 'The AI note: about the pig, tap for more', kind: 'title1', maxW: PX + 390 }]])) });
