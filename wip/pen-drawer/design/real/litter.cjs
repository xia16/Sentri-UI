// Piglet processing and Weaning. One rule for both: the left edge of the card is now.
// A slab that touches it can be done. A slab that stands away from it is still to come, and the space before it is the wait. Late has run on through the whole card.
const { X, W, L, abs, text, header, put } = require('./kit.cjs');
const LOOK = { now: { background: X.dark, color: X.white }, next: { background: X.next, color: X.ink }, done: { background: X.gone, color: X.ink }, late: { background: X.late, color: X.ink } };
const G = 3, R = 20;   // the joint between two slabs, the round corner
// t(x, middle, size, words): one line, placed by its middle
const t = (x, m, s, q, o = {}) => text(x, Math.round(m - s * .6), s, q, { fontWeight: 700, letterSpacing: s > 22 ? -.8 : -.3, ...o });
const small = (x, m, s, q, o = {}) => t(x, m, s, q, { fontWeight: 600, ...o });
// comes: hollow, from its day to the right edge of the card. to: from the left edge to its last day. foot = the slab ends at the foot of the card
const comes = (x, y, h, foot, ...c) => abs(x, y, W - x, h, { ...LOOK.next, borderRadius: foot ? `${R}px 0 0 0` : `${R}px 0 0 ${R}px` }, ...c);
const to = (k, end, y, h, foot, ...c) => { const r = end >= W ? 0 : h > 90 ? R : 9; return abs(0, y, end, h, { borderRadius: foot ? `0 ${r}px 0 0` : `0 ${r}px ${r}px 0`, ...LOOK[k] }, ...c); };
// the corners at the foot take the colour of the slab that runs into them, else a white hair shows on the curve
const card = (name, b, h, foot, ...k) => header({ name, b, rest: !b, h, bg: `linear-gradient(90deg, ${foot[0]} 60px, transparent 60px) 0 100%/100% 28px no-repeat, linear-gradient(270deg, ${foot[1]} 60px, transparent 60px) 0 100%/100% 28px no-repeat, ${b ? X.white : X.rest}` }, ...k);

/* ---------- Piglet processing: across = days. Today is as wide as the longest name, every day after it is one more step ---------- */
const PH = 196, TOP = 57, ALL = PH - TOP, T = 150, U = 24, end = (d) => T + d * U;
const pig = (n, b, foot, ...k) => put('Piglet processing', n, card('Piglet processing', b ? 'Record' : '', PH, foot, ...k), PH);
const EM = { 'Iron, tails': 4.2, Coccidiosis: 5.6, 'Castrate, ear tag': 7.8, 'Ear tag': 3.3, Castrate: 4.2, 'Last day today': 6.9, 'By Wednesday': 7 }, fit = (q, s, room) => Math.min(s, Math.floor(room / (EM[q] || q.length * .57)));   // EM = the width of a word in its own size, measured
const ROWS = { 3: [65, 34, 34], 2: [83, 53] }, NAME = { 3: [28, 16, 16], 2: [28, 20] }, DAY = { 3: [22, 15, 15], 2: [23, 18] };
// rows: [look, name, days left, day]. The first to run out is on top, tall and large. A line for the end of each day but the last one
const jobs = (...rows) => { const n = rows.length, H = ROWS[n]; let y = TOP; return rows.map(([k, name, d, day], i) => { const h = H[i], at = y, m = h / 2 - (i === n - 1 ? 1 : 0), late = k === 'late', e = late ? W : end(d), s = fit(name, NAME[n][i], 118); y += h + G;
  const x = e + 12, word = late ? t(T + 12, m, DAY[n][i], day) : small(x, at + m, fit(day, DAY[n][i], W - 10 - x), day);
  // today is dark, the days after it are still to come: the tone of everything that comes
  return (d ? to('next', e, at, h, i === n - 1, Array.from({ length: d - 1 }, (_, j) => abs(end(j + 1) - 1, 0, 2, h, { background: X.white })).join('')) : '') + (d ? abs(0, at, end(0) - 2, h, { ...LOOK[k] }, t(L, m, s, name)) + abs(end(0) - 2, at, 2, h, { background: X.white }) : to(k, e, at, h, i === n - 1, t(L, m, s, name), late ? word : '')) + (late ? '' : word); }).join(''); };
// one thing to do: the slab is the whole card
const plain = (k, big, sub, y = TOP) => { const h = PH - y, s = fit(big, h > 120 ? 40 : 34, 340); return to(k, W, y, h, 1, t(L, h / 2 - 15, s, big), small(L, h / 2 + 21, 20, sub)); };
// a part of the litter is done: the whole width is the litter, the pale strip is as long as its share
const part = (n, of, say, big, sub) => { const w = Math.round(W * n / of), h = 36, q = n + ' ' + say, inside = w > 34 + q.length * 9; return to('done', w, TOP, h, 0, inside ? small(L, h / 2, 16, q) : '') + (inside ? '' : small(w + 10, TOP + h / 2, 16, q)) + plain('now', big, sub, TOP + h + G); };
const IT = 'Iron, tails', CO = 'Coccidiosis', CE = 'Castrate, ear tag', D2 = [X.dark, X.dark], D1 = [X.dark, 'transparent'];

/* ---------- Weaning: across = the days up to weaning day ---------- */
const WH = 166, Y = 56, BH = WH - Y, D = 9;
const wn = (n, b, foot, ...k) => put('Weaning', n, card('Weaning', b, WH, foot, ...k), WH);
const wait = (d, ...l) => comes(d * D, Y, BH, 1, t(18, 29, 32, `In ${d} day${d > 1 ? 's' : ''}`), ...l.map((q, i) => small(18, 61 + i * 22, 17, q)));
const whole = (k, big, sub) => to(k, W, Y, BH, 1, t(L, 40, 38, big), small(L, 77, 20, sub));
const split = (go, stay, d) => to('now', W, Y, 68, 0, t(L, 34, 34, go + ' to wean today')) + comes(d * D, Y + 68 + G, BH - 68 - G, 1, small(18, 20, 17, `${stay} stay${stay > 1 ? '' : 's'}, only ${21 - d} days old`));
const HOL = ['transparent', X.next];

module.exports = [
  pig('before', 0, HOL, t(L, TOP + 27, 22, 'Tomorrow'), comes(end(0), TOP, 57, 0, t(18, 28, 24, IT)), t(L, TOP + 98, 18, 'From Sunday'), comes(end(1), TOP + 60, 79, 1, t(18, 27, 18, CO), t(18, 52, 18, CE))),
  pig('two', 1, D2, plain('now', IT, 'By Sunday')),
  pig('between', 0, HOL, to('done', 136, TOP, 36, 0, small(L, 18, 15, 'Iron, tails done')), comes(end(0), TOP, ALL, 1, t(18, 38, 25, 'From tomorrow'), t(18, 80, 19, CO), t(18, 107, 19, CE))),
  pig('all', 1, D1, jobs(['now', IT, 1, 'By tomorrow'], ['now', CO, 2, 'By Sunday'], ['now', CE, 4, 'By Tuesday'])),
  pig('some', 1, D1, jobs(['now', CO, 0, 'Last day today'], ['now', 'Ear tag', 2, 'By Sunday'])),
  pig('late', 1, D1, jobs(['late', IT, 0, '1 day late'], ['now', CO, 0, 'Last day today'], ['now', CE, 2, 'By Sunday'])),
  pig('one', 1, D2, plain('now', 'Ear tag', 'By tomorrow')),
  pig('tagging', 1, D2, part(4, 12, 'tagged', '8 left to tag', 'By Sunday')),
  pig('weak', 1, D2, part(10, 12, 'done', '2 weak piglets', 'Iron, last day today')),
  pig('movedIn', 1, D2, plain('now', '3 moved in', 'Iron, by Sunday')),
  wn('before', '', HOL, wait(15, 'Saturday 9 Jan', '12 piglets')),
  wn('near', '', HOL, wait(3, 'Monday', '12 piglets')),
  wn('due', 'Wean', D2, whole('now', '12 piglets', 'Due today')),
  wn('young', 'Wean', HOL, split(9, 3, 4)),
  wn('late', 'Wean', [X.late, X.late], whole('late', '12 piglets', '2 days late')),
  wn('sowLeft', 'Check the sow', [X.gone, X.dark], to('done', 150, Y, BH, 1, t(L, 40, 32, '12'), small(L, 74, 17, 'weaned')), abs(124, Y, W - 124, BH, { ...LOOK.now, borderRadius: `${R}px 0 0 0` }, t(20, 40, 38, 'Sow'), small(20, 77, 20, 'Still to check today'))),
  wn('splitWait', '', HOL, wait(4, 'Tuesday', '3 stay')),
  wn('left', '', [X.gone, X.next], to('done', 240, Y, BH, 1, t(L, 40, 30, '12 still here'), small(L, 76, 17, 'Weaned Wednesday')), comes(214, Y, BH, 1, small(18, 50, 17, 'To'), t(18, 75, 23, 'Nursery 2'))),
];
module.exports.WHY = {
  'Piglet processing': 'Measures the days: a job that touches the left edge can be done and ends on its last day (one line per day), a job that opens later stands as far from the edge as it is away, a late one has run through the whole card. One job alone has nothing to be compared with and fills the card; when only a part of the litter is done, the pale strip is as long as its share. Killed: hollow bars from the left edge for jobs that are not open (they read as open until then), and one job alone as a short bar (a word in a black box beside white).',
  Weaning: 'Measures the days up to weaning day: the slab comes in from the right, 9 px a day, and on weaning day it has reached the left edge and turns dark. Killed: the 21 days as a band that fills up (it looked like a progress bar, its border ran through the words on 8 of 21 days), and piglets as heights (1 and 3 piglets that stay were the same picture).',
};
// Not states of the list, only the ends of the instrument: node try.cjs with LITTER=ends
const day = (d) => ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'][d % 7];
if (process.env.LITTER === 'ends') module.exports = [
  pig('longest words', 1, D1, jobs(['now', IT, 1, 'By tomorrow'], ['now', CO, 2, 'By Wednesday'], ['now', CE, 4, 'By Wednesday'])),
  pig('two late', 1, D1, jobs(['late', IT, 0, '3 days late'], ['late', CO, 0, '2 days late'], ['now', CE, 0, 'Last day today'])),
  pig('late and one', 1, D1, jobs(['late', CO, 0, '1 day late'], ['now', CE, 1, 'By tomorrow'])),
  pig('one late', 1, [X.late, X.late], plain('late', CE, '2 days late')), pig('two rows', 1, D1, jobs(['now', CO, 2, 'By Wednesday'], ['now', CE, 4, 'By Wednesday'])),
  pig('1 of 18', 1, D2, part(1, 18, 'tagged', '17 left to tag', 'Last day today')), pig('17 of 18', 1, D2, part(17, 18, 'tagged', '1 left to tag', 'By Wednesday')),
  ...[20, 13, 10, 8, 6, 1].map((d) => wn('wait ' + d, '', HOL, wait(d, day(d) + (d > 6 ? ' ' + (25 + d > 31 ? d - 6 + ' Jan' : 25 + d + ' Dec') : ''), '18 piglets'))), wn('17 go, 1 stays', 'Wean', HOL, split(17, 1, 9)), wn('4 go, 8 stay', 'Wean', HOL, split(4, 8, 4)), wn('1 late', 'Wean', [X.late, X.late], whole('late', '1 piglet', '5 days late')),
];
