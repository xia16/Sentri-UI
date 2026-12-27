// Step 11: the same facts and pictures as Step 10, redrawn by Apple's Human Interface Guidelines (read 26 Dec 2026: widgets, layout, typography, color, buttons, gauges).
// What changed and why:  1 one margin for everything, the button included (layout: align);  2 the answer stands beside the name in two lines, name / what about it on the left, how long / when on the right (order by importance);
// 3 four type sizes only: 24, 17, 15, 13 and one big figure (typography: size, weight and colour carry the hierarchy);  4 today is a round date as in a phone calendar, never a tile that looks like the button (color: one colour, one meaning; layout: tell controls from content);
// 5 one green, one pale of the same green, one empty track, no bevels (color);  6 word space 0.25 em as in San Francisco, Plus Jakarta Sans has 0.17 and ran words together (typography: custom fonts must read as easily).
const { C, el, css } = require('../parts.cjs');
const G = '#1F4436', BAND = '#DFE7E2', HALF = '#9DB5A8', T = '#ECEEEC', INK = '#1D2021', Q = '#64696A', RED = '#B3261E', PAD = 18, W = 370 - 2 * PAD, F = "'Plus Jakarta Sans', sans-serif", WS = '.08em';
const abs = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c), r2 = (n) => +n.toFixed(2);
const t = (s, x, o = {}) => el('span', { display: 'block', fontSize: s, lineHeight: { 13: '18px', 15: '20px', 17: '22px', 24: '30px' }[s], whiteSpace: 'nowrap', ...o }, x);
const name = (x) => el('h1', { margin: 0, fontSize: 24, lineHeight: '30px', fontWeight: 700, letterSpacing: -.5, wordSpacing: '.04em', whiteSpace: 'nowrap', color: INK }, x), sub = (x) => (String(x).startsWith('<') ? x : t(17, x, { color: Q }));
const chip = (x) => el('span', { display: 'inline-block', padding: '0 9px', borderRadius: 11, background: C.late, color: C.lateInk, fontSize: 15, lineHeight: '22px', fontWeight: 600, whiteSpace: 'nowrap' }, x);
const key = (x) => `<button style="${css({ fontFamily: F, border: 0, margin: 0, cursor: 'pointer', flex: 'none', minWidth: 104, height: 44, padding: '0 18px', borderRadius: 22, background: C.key, color: '#FFFFFF', fontSize: 17, lineHeight: '22px', fontWeight: 600, wordSpacing: WS, whiteSpace: 'nowrap' })}">${x}</button>`;
// the right side while she waits: how long, and under it when
const left = (a, b) => el('div', { textAlign: 'right' }, t(24, a, { fontWeight: 600, letterSpacing: -.5, wordSpacing: '.02em', color: INK }), t(17, b, { color: Q, marginTop: 2 }));
const out = [], add = (v, n, a, b, right, h, body) => { const H = 16 + 54 + h + 18; out.push({ v, n, w: 370, h: H, m: el('section', { position: 'relative', zIndex: 2, width: 370, height: H, boxSizing: 'border-box', borderRadius: 28, padding: `16px ${PAD}px 18px`, background: '#FFFFFF', color: INK, fontFamily: F, fontVariantNumeric: 'normal', wordSpacing: WS, boxShadow: '0 6px 18px -6px rgba(0,0,0,.38)' },
  el('div', { display: 'flex', justifyContent: 'space-between', alignItems: right.startsWith('<button') ? 'center' : 'flex-start', height: 54 }, el('div', {}, name(a), el('div', { marginTop: 2 }, sub(b))), right), el('div', { position: 'relative', height: h }, body)) }); };

/* her days, as a phone calendar shows a range: weekday over date, a pale band over the days it can be, a round mark on today */
const from = (d, n) => { const N = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], x0 = Date.UTC(2026, 11, d); return Array.from({ length: n }, (_, i) => { const x = new Date(x0 + i * 864e5); return [N[x.getUTCDay()], String(x.getUTCDate())]; }); };
const days = (first, n, a, b, today) => { const R = 40, w = W / n, mid = (i) => (i + .5) * w, y = 34; return abs({ left: r2(mid(a) - R / 2), top: y, width: r2(mid(b) - mid(a) + R), height: R, borderRadius: R / 2, background: BAND })
  + from(first, n).map(([d, k], i) => { const now = i === today, inside = i >= a && i <= b, past = today >= 0 && i < today; return abs({ left: r2(i * w), top: 13, width: r2(w), textAlign: 'center' }, t(13, d, { color: now ? INK : Q, fontWeight: now ? 600 : 400 })) + (now ? abs({ left: r2(mid(i) - R / 2), top: y, width: R, height: R, borderRadius: R / 2, background: G, textAlign: 'center', paddingTop: 9, boxSizing: 'border-box' }, t(17, k, { color: '#FFFFFF', fontWeight: 600 })) : abs({ left: r2(i * w), top: y + 9, width: r2(w), textAlign: 'center' }, t(17, k, { color: !inside || past ? Q : INK, fontWeight: inside && !past ? 600 : 400 }))); }).join(''); };
const DH = 74, CHECK = key('Check now');
add('Heat', 'before', 'Heat', 'First check', left('3 days', 'Monday'), DH, days(28, 5, 1, 2, -1));
add('Heat', 'expected', 'Heat', 'Expected today', CHECK, DH, days(23, 5, 1, 2, 2));
add('Heat', 'noon', 'Heat', 'Next check', left('16:00', 'Today'), DH, days(23, 5, 1, 2, 2));
add('Heat', 'last', 'Heat', 'Expected Wednesday', CHECK, DH, days(21, 5, 1, 2, 4));
add('Return', 'before', 'Return', 'First check', left('17 days', '11 January'), DH, days(42, 7, 0, 6, -1));
add('Return', 'middle', 'Return', 'Heat possible', CHECK, DH, days(23, 7, 0, 6, 2));
add('Return', 'noon', 'Return', 'Next check', left('16:00', 'Today'), DH, days(23, 7, 0, 6, 2));
add('Return', 'last', 'Return', 'Last possible day', CHECK, DH, days(19, 7, 0, 6, 6));
add('Pregnancy', 'before', 'Pregnancy', 'Check', left('2 days', 'Sunday'), DH, days(26, 5, 1, 3, -1));
add('Pregnancy', 'due', 'Pregnancy', 'Check by Sunday', CHECK, DH, days(24, 5, 1, 3, 1));
add('Pregnancy', 'last', 'Pregnancy', 'Last day', CHECK, DH, days(22, 5, 1, 3, 3));
add('Pregnancy', 'late', 'Pregnancy', chip('2 days late'), CHECK, DH, days(21, 5, 0, 2, 4));
add('Sow check', 'due', 'Sow check', 'By Sunday', CHECK, DH, days(24, 5, 1, 3, 1));
add('Sow check', 'helped', 'Sow check', 'Birth was assisted', CHECK, DH, days(24, 5, 1, 3, 1));
add('Sow check', 'last', 'Sow check', 'Last day', CHECK, DH, days(22, 5, 1, 3, 3));

/* a wait: one bar, the end named by the two lines over it */
const BH = 26, bar = (p) => abs({ left: 0, top: 18, width: W, height: 8, borderRadius: 4, background: T, overflow: 'hidden' }, el('div', { width: r2(W * p), height: 8, borderRadius: 4, background: G })), FIRST = key('First piglet'), WEAN = key('Wean');
add('Farrowing', 'weeks', 'Farrowing', 'Due', left('52 days', '15 February'), BH, bar(62 / 114));
add('Farrowing', 'days', 'Farrowing', 'Due', left('3 days', 'Monday'), BH, bar(111 / 114));
add('Farrowing', 'today', 'Farrowing', 'Due today', FIRST, BH, bar(1));
add('Farrowing', 'overdue', 'Farrowing', t(17, '2 days overdue', { color: RED, fontWeight: 600 }), FIRST, BH, bar(1));
add('Weaning', 'before', 'Weaning', 'Planned', left('15 days', '9 January'), BH, bar(6 / 21));
add('Weaning', 'near', 'Weaning', 'Planned', left('3 days', 'Monday'), BH, bar(18 / 21));
add('Weaning', 'due', 'Weaning', '12 piglets', WEAN, BH, bar(1));
add('Weaning', 'late', 'Weaning', el('span', { display: 'flex', gap: 8 }, t(17, '12 piglets', { color: Q }), chip('2 days late')), WEAN, BH, bar(1));

/* Breeding: two matings, two halves of the bar. Done is green; the time that is over before the next one is a lighter green */
const half = (a, b) => [a, b].map(([p, c], i) => abs({ left: i * (W / 2 + 3), top: 18, width: W / 2 - 3, height: 8, borderRadius: 4, background: T, overflow: 'hidden' }, el('div', { width: r2((W / 2 - 3) * p), height: 8, borderRadius: 4, background: c }))).join(''), START = key('Start');
const DONE = [1, G], wait = (p) => [p, HALF], none = [0, T], two = (a, b) => el('span', { display: 'flex', gap: 8 }, t(17, a, { color: Q }), chip(b));
add('Breeding', 'first', 'Breeding', '1st mating', START, BH, half(wait(1), none));
add('Breeding', 'firstLate', 'Breeding', two('1st mating', '1 day late'), START, BH, half(wait(1), none));
add('Breeding', 'waitStart', 'Breeding', '2nd mating', left('23 h', 'Tomorrow 06:10'), BH, half(DONE, wait(1 / 24)));
add('Breeding', 'waitEnd', 'Breeding', '2nd mating', left('9 h', 'Today 16:10'), BH, half(DONE, wait(15 / 24)));
add('Breeding', 'second', 'Breeding', '2nd mating, JY001', START, BH, half(DONE, wait(1)));
add('Breeding', 'secondLate', 'Breeding', two('2nd mating', '5 h late'), START, BH, half(DONE, wait(1)));

/* a farrowing that runs: the count is the picture */
const COUNT = key('Count'), num = (n, w, c) => el('div', { display: 'flex', alignItems: 'baseline', gap: 7 }, el('span', { fontSize: 34, lineHeight: '40px', fontWeight: 700, letterSpacing: -1, color: c }, String(n)), t(17, w, { color: Q }));
[['begun', 1, 0, 'Counted 2 min ago'], ['between', 8, 1, 'Counted 12 min ago'], ['gap', 3, 0, 'Counted 50 min ago'], ['oxytocin', 9, 0, 'Oxytocin 10 min ago']].forEach(([n, a, d, s]) => add('Running', n, 'Farrowing', s, COUNT, 46, abs({ left: 0, top: 10, display: 'flex', gap: 26 }, num(a, 'alive', INK), d ? num(d, 'dead', RED) : '')));

/* piglet jobs: the coming days as columns; on each row a track, and on it the days this group of jobs can be done, as a weather app draws the range of a day */
const REC = key('Record'), COL = 40, X0 = W - 5 * COL, RW = 28, WD = ['Today', 'Sat', 'Sun', 'Mon', 'Tue'];
const jobs = (l) => WD.map((d, i) => abs({ left: X0 + i * COL, top: 14, width: COL, textAlign: 'center' }, t(13, d, { color: i ? Q : INK, fontWeight: i ? 400 : 600 }))).join('') + l.map(([n, a, k], i) => { const y = 36 + i * RW, late = !k, b = Math.min(5, a + k); return abs({ left: 0, top: y + 4 }, t(15, n, { color: INK, fontWeight: 500 })) + (late ? abs({ right: 0, top: y + 3 }, chip(a)) : abs({ left: X0, top: y + 10, width: 5 * COL, height: 8, borderRadius: 4, background: T, overflow: 'hidden' }, abs({ left: a * COL, top: 0, width: (b - a) * COL, height: 8, borderRadius: 4, background: G }))); }).join('');
const P = (n, b, right, ...l) => add('Piglet processing', n, 'Piglet processing', b, right, 36 + RW * l.length - 4, jobs(l));
P('before', 'First jobs', left('1 day', 'Tomorrow'), ['Iron, dock tail', 1, 3], ['Coccidiosis', 2, 3], ['Castrate, ear tag', 2, 5]);
P('two', 'By Sunday', REC, ['Iron, dock tail', 0, 3]);
P('all', 'First by Saturday', REC, ['Iron, dock tail', 0, 2], ['Coccidiosis', 0, 3], ['Castrate, ear tag', 0, 5]);
P('some', 'Last day today', REC, ['Coccidiosis', 0, 1], ['Ear tag', 0, 3]);
P('late', 'Iron, dock tail late', REC, ['Iron, dock tail', '1 day late', 0], ['Coccidiosis', 0, 1], ['Castrate, ear tag', 0, 3]);
module.exports = out;
