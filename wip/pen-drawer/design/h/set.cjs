// Step 11: the facts and pictures of Step 10, redrawn by Apple's Human Interface Guidelines (read 26 Dec 2026: widgets, layout, typography, color, buttons, gauges), then mended after a blind comparison with Step 10 by three readers and an audit of guide and facts (round 1 is kept in h/round1).
// 1  One margin, 18 px, for everything: name, button, first and last day, both ends of a bar.
// 2  Name and one line under it at the left; at the right the button, or, while she waits, how long still ("In 9 h") and under it what comes then.
// 3  Sizes: 24 name and wait, 17 the line, 15 and 13 inside the picture, one big figure for living piglets. Size, weight and gray make the order, never a box.
// 4  Dark green = today or now, and nothing else. Middle green = time that has passed. Pale = the days it can be, and what is done. Amber = late, red = overdue or dead. The button is gray and a pill, so no mark looks like a button.
// 5  Every picture names its own ends: weekday over date, "Bred" and "Due" under a bar, 1 and 2 in the marks. No key, nothing said only by colour.
// 6  Word space 0.25 em as in San Francisco (Plus Jakarta Sans has 0.17 and ran words together) and plain figures (its tabular 1 has a foot).
const { C, el, css } = require('../parts.cjs');
const G = '#1F4E3A', MID = '#8DB5A1', BAND = '#D2E2D8', T = '#E6EAE7', INK = '#1B1E1F', Q = '#5A6061', SUB = '#474D4E', PAST = '#3F5148', RED = '#B3261E', LATE = '#F2C94F', PAD = 18, W = 370 - 2 * PAD, F = "'Plus Jakarta Sans', sans-serif", WS = '.08em';
const r2 = (n) => +n.toFixed(2), abs = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c);
const t = (s, x, o = {}) => el('span', { display: 'block', fontSize: s, lineHeight: { 13: '18px', 15: '20px', 17: '22px', 24: '30px' }[s], whiteSpace: 'nowrap', ...o }, x);
const name = (x) => el('h1', { margin: 0, fontSize: 24, lineHeight: '30px', fontWeight: 700, letterSpacing: -.5, wordSpacing: '.04em', whiteSpace: 'nowrap', color: INK }, x);
const chip = (x, o = {}) => el('span', { display: 'inline-block', margin: '2px 0 0', padding: '0 8px', borderRadius: 10, background: C.late, color: C.lateInk, fontSize: 15, lineHeight: '20px', fontWeight: 600, whiteSpace: 'nowrap', ...o }, x);
const words = (...l) => el('div', { display: 'flex', gap: 8, marginTop: 2, height: 22 }, ...l.map((x) => (x.startsWith('<') ? x : t(17, x, { color: SUB, fontWeight: 500, letterSpacing: -.15 }))));
const key = (x) => `<button style="${css({ fontFamily: F, border: 0, margin: 0, cursor: 'pointer', flex: 'none', minWidth: 104, height: 44, padding: '0 18px', borderRadius: 22, background: C.key, color: '#FFFFFF', fontSize: 17, lineHeight: '22px', fontWeight: 600, wordSpacing: WS, whiteSpace: 'nowrap' })}">${x}</button>`;
const wait = (a, b) => el('div', { textAlign: 'right' }, t(24, a, { fontWeight: 600, letterSpacing: -.5, wordSpacing: '.04em', color: INK }), b ? t(17, b, { color: SUB, fontWeight: 500, letterSpacing: -.15, marginTop: 2 }) : '');
// a card: name, the line under it (a list, or 0 for none), the right side, the picture and its height
const out = [], add = (v, n, title, line, right, h, body, say) => { const top = line ? 54 : 30, H = 16 + top + h + 18; out.push({ v, n, w: 370, h: H, m: el('section', { position: 'relative', zIndex: 2, width: 370, height: H, boxSizing: 'border-box', borderRadius: 28, padding: `16px ${PAD}px 18px`, background: '#FFFFFF', color: INK, fontFamily: F, fontVariantNumeric: 'normal', wordSpacing: WS, boxShadow: '0 6px 18px -6px rgba(0,0,0,.38)' },
  el('div', { display: 'flex', justifyContent: 'space-between', alignItems: right.startsWith('<button') ? 'center' : 'flex-start', height: top }, el('div', {}, name(title), line ? words(...[].concat(line)) : ''), right), `<div role="img" aria-label="${say || title}" style="position: relative; height: ${h}px">${body}</div>`) }); };

/* her days, as a phone calendar shows a range: seven days from margin to margin, a pale band over the days it can be, a round mark on today, a ring on the day of the check she waits for */
const from = (d, n) => { const N = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], x0 = Date.UTC(2026, 11, d); return Array.from({ length: n }, (_, i) => { const x = new Date(x0 + i * 864e5); return [N[x.getUTCDay()], String(x.getUTCDate())]; }); };
const R = 40, STEP = (W - R) / 6, DH = 74;
const days = (first, a, b, ring) => { const today = 25 - first, y = 34, x = (i) => r2(i * STEP);
  return abs({ left: x(a), top: y, width: r2((b - a) * STEP + R), height: R, borderRadius: R / 2, background: BAND }) + from(first, 7).map(([d, k], i) => { const now = i === today, past = today >= 0 && i < today, inside = i >= a && i <= b, mark = now || i === ring;
    return abs({ left: r2(i * STEP - 5), top: 13, width: R + 10, textAlign: 'center' }, t(13, now ? 'Today' : d, { color: now || i === ring ? INK : Q, fontWeight: now || i === ring ? 600 : 400 }))
      + abs({ left: x(i), top: y, width: R, height: R, boxSizing: 'border-box', borderRadius: R / 2, paddingTop: i === ring ? 7 : 9, border: i === ring ? `2px solid ${G}` : 0, background: now ? G : 'transparent', textAlign: 'center' }, t(17, k, { color: now ? '#FFFFFF' : past ? (inside ? PAST : Q) : INK, fontWeight: mark || (inside && !past) ? 600 : 400 })); }).join(''); };
const CHECK = key('Check now'), D = (v, n, line, right, ...d) => add(v, n, v, line, right, DH, days(...d), `${v}, days`);
D('Heat', 'before', 'Expected Tue or Wed', wait('In 3 days', 'First check'), 25, 4, 5, 3);
D('Heat', 'expected', 'Expected by today', CHECK, 22, 2, 3);
D('Heat', 'noon', 'Expected by today', wait('16:00', 'Next check'), 22, 2, 3);
D('Heat', 'last', 'Expected by Wed', CHECK, 22, 0, 1);
D('Return', 'before', 'Heat possible in January', wait('In 17 days', 'First check'), 42, 0, 6, 0);
D('Return', 'middle', 'Heat possible', CHECK, 23, 0, 6);
D('Return', 'noon', 'Heat possible', wait('16:00', 'Next check'), 23, 0, 6);
D('Return', 'last', 'Last day today', CHECK, 19, 0, 6);
D('Pregnancy', 'before', 'Check by Tuesday', wait('In 2 days', 'Sunday'), 25, 2, 4, 2);
D('Pregnancy', 'due', 'Check by Sunday', CHECK, 22, 3, 5);
D('Pregnancy', 'last', 'Last day to check', CHECK, 22, 1, 3);
D('Pregnancy', 'late', chip('2 days late'), CHECK, 21, 0, 2);
D('Sow check', 'due', 'By Sunday, nursing 12', CHECK, 22, 3, 5);
D('Sow check', 'helped', 'Helped at birth', CHECK, 22, 3, 5);
D('Sow check', 'last', 'Last day, nursing 12', CHECK, 22, 1, 3);

/* a wait: one bar with its two ends named. Time is middle green; when the day has come the bar is dark; days over the date stand behind a gap in the colour of late or overdue */
const BH = 50, bar = (p, a, b, days, col) => { const o = days ? Math.max(8, r2(W * days[0] / days[1])) : 0, w = o ? W - o - 4 : W; return abs({ left: 0, top: 16, width: w, height: 8, borderRadius: 4, background: T, overflow: 'hidden' }, el('div', { width: r2(w * p), height: 8, borderRadius: 4, background: p < 1 ? MID : G })) + (o ? abs({ right: 0, top: 16, width: o, height: 8, borderRadius: 4, background: col }) : '') + abs({ left: 0, top: 33 }, t(15, a, { color: Q })) + abs({ right: o ? o + 4 : 0, top: 33 }, t(15, b, { color: INK, fontWeight: 600 })); };
const FIRST = key('First piglet'), WEAN = key('Wean'), B = (v, n, line, right, p, a, b, days, col) => add(v, n, v, line, right, BH, bar(p, a, b, days, col), `${a}, ${b}`);
B('Farrowing', 'weeks', 0, wait('In 52 days'), 62 / 114, 'Bred 24 Oct', 'Due 15 Feb');
B('Farrowing', 'days', 0, wait('In 3 days'), 111 / 114, 'Bred 5 Sep', 'Due Monday');
B('Farrowing', 'today', 'Due today', FIRST, 1, 'Bred 2 Sep', 'Day 114');
B('Farrowing', 'overdue', chip('2 days overdue', { background: RED, color: '#FFFFFF' }), FIRST, 1, 'Bred 31 Aug', 'Due 23 Dec', [2, 116], RED);
B('Weaning', 'before', 0, wait('In 15 days'), 6 / 21, '12 piglets, born 19 Dec', 'Due 9 Jan');
B('Weaning', 'near', 0, wait('In 3 days'), 18 / 21, '12 piglets, born 7 Dec', 'Due Monday');
B('Weaning', 'due', 'Due today', WEAN, 1, '12 piglets, born 4 Dec', 'Day 21');
B('Weaning', 'late', chip('2 days late'), WEAN, 1, '12 piglets, born 2 Dec', 'Due 23 Dec', [2, 23], LATE);

/* Breeding: two stops and the way between them, as a parcel or a flight is followed. Dark with its number: now; pale with a check: done; gray: later. The line is the 24 hours between; when they are over it makes room for the semen, beside the mating it is for */
const START = key('Start'), S = 36, SY = 14, tick = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${G}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block"><path d="M5 12.5l4.6 4.6L19 7.6"></path></svg>`;
const stop = (x, n, st) => abs({ left: x, top: SY, width: S, height: S, borderRadius: S / 2, background: st === 'later' ? T : st === 'done' ? BAND : G, display: 'flex', alignItems: 'center', justifyContent: 'center' }, st === 'done' ? tick : t(17, n, { color: st === 'now' ? '#FFFFFF' : Q, fontWeight: 600 }));
const way = (one, two, p, semen) => { const x = S + 6; return stop(0, '1', one) + el('div', { position: 'absolute', left: x, right: x, top: SY, height: S, display: 'flex', alignItems: 'center', gap: 12 }, el('div', { flex: 1, height: 8, borderRadius: 4, background: T, overflow: 'hidden' }, p ? el('div', { minWidth: 10, width: r2(100 * p) + '%', height: 8, borderRadius: 4, background: MID }) : ''), semen ? t(15, semen, { color: INK, fontWeight: 600, marginRight: 4 }) : '') + stop(W - S, '2', two); };
const M = (n, line, right, one, two, p, semen) => add('Breeding', n, 'Breeding', line, right, SY + S, way(one, two, p, semen), '1st and 2nd mating');
M('first', '1st mating', START, 'now', 'later', 0);
M('firstLate', ['1st mating', chip('1 day late')], START, 'now', 'later', 0);
M('waitStart', '2nd mating', wait('In 23 h', 'Tomorrow 06:10'), 'done', 'later', 1 / 24);
M('waitEnd', '2nd mating', wait('In 9 h', 'Today 16:10'), 'done', 'later', 15 / 24);
M('second', '2nd mating', START, 'done', 'now', 1, 'Semen JY001');
M('secondLate', ['2nd mating', chip('5 h late')], START, 'done', 'now', 1, 'Semen JY001');

/* a farrowing that runs: the living are the figure, the dead stand beside them, smaller, in a column of their own */
const COUNT = key('Count'), num = (n, w, c, s, o = {}) => el('span', { flex: 'none', whiteSpace: 'nowrap', color: c === INK ? Q : c, fontSize: 17, ...o }, el('span', { marginRight: 7, fontSize: s, lineHeight: '46px', fontWeight: 700, letterSpacing: -1, color: c }, String(n)), w).replace('<span', '<span data-pair');
[['begun', 1, 0, 'Counted 2 min ago'], ['between', 8, 1, 'Counted 12 min ago'], ['gap', 3, 0, 'Counted 50 min ago'], ['oxytocin', 9, 0, 'Oxytocin 10 min ago', 'Counted 1 h 10 min ago']].forEach(([n, a, d, s, c]) => add('Running', n, 'Farrowing', s, COUNT, 50, abs({ left: 0, right: 0, top: 10, display: 'flex', alignItems: 'baseline' }, num(a, 'alive', INK, 40), d ? num(d, 'dead', RED, 24, { marginLeft: 32 }) : '', c ? el('span', { marginLeft: 'auto', fontSize: 15, color: Q }, c) : ''), `${a} alive${d ? `, ${d} dead` : ''}`));

/* piglet jobs: the coming days as columns; on each row one piece for every day this group of jobs can still be done, in the colours of her days: today dark, the others pale. No piece, no work */
const REC = key('Record'), RW = 28, WD = ['Today', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const jobs = (first, cols, l) => { const span = 202, x0 = W - span, w = span / cols; return Array.from({ length: cols }, (_, i) => { const now = !(first + i); return abs({ left: r2(x0 + i * w - 6), top: 13, width: r2(w + 12), textAlign: 'center' }, t(13, WD[first + i], { letterSpacing: cols > 5 ? -.6 : 0, color: now ? INK : Q, fontWeight: now ? 600 : 400 })); }).join('') + l.map(([n, a, k, late], i) => { const y = 36 + i * RW; return abs({ left: 0, top: y + 4 }, t(15, n, { color: INK, fontWeight: 500 })) + Array.from({ length: k }, (_, j) => { const L = j ? 3 : 7, E = j === k - 1 ? 7 : 3; return abs({ left: r2(x0 + (a - first + j) * w + 1), top: y + 7, width: r2(w - 2), height: 14, background: late ? LATE : a + j ? BAND : G, borderRadius: `${L}px ${E}px ${E}px ${L}px` }); }).join(''); }).join(''); };
const P = (n, line, right, first, cols, ...l) => add('Piglet processing', n, 'Piglet processing', line, right, 36 + RW * l.length - 7, jobs(first, cols, l), l.map((x) => x[0]).join(', '));
P('before', 'Iron, dock tail', wait('Tomorrow', 'First jobs'), 1, 6, ['Iron, dock tail', 1, 3], ['Coccidiosis', 2, 3], ['Castrate, ear tag', 2, 5]);
P('two', 'Iron, dock tail by Sunday', REC, 0, 5, ['Iron, dock tail', 0, 3]);
P('all', 'Iron, dock tail by Saturday', REC, 0, 5, ['Iron, dock tail', 0, 2], ['Coccidiosis', 0, 3], ['Castrate, ear tag', 0, 5]);
P('some', 'Coccidiosis, last day', REC, 0, 5, ['Coccidiosis', 0, 1], ['Ear tag', 0, 3]);
P('late', ['Iron, dock tail', chip('1 day late')], REC, 0, 5, ['Iron, dock tail', 0, 1, 1], ['Coccidiosis', 0, 1], ['Castrate, ear tag', 0, 3]);
module.exports = out;
