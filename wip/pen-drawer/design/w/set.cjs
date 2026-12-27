// Step 10, round 2: every task on the owner's clean header D, with one visual, in one language. Five rules, from three side by side readings against D (w/round1/duel.cjs):
//  1 a picture is drawn only when it says something the words do not: where today lies in her days, how much of a wait is over, which job runs out first;  2 a fact stands in words OR in the picture, never in both;
//  3 one form per task, the same in all its states;  4 today is always the dark tile, late is always the amber chip, red is only for overdue and dead;  5 a label always stands over its value, the wait is said in full at the right ("Next check 16:00").
const { C, el, css, icon } = require('../parts.cjs');
const G = '#1F4436', T = '#E4E8E3', SOFT = '#D3DDD5', INK = C.ink, Q = C.quiet, RED = '#B3261E', W = 326, F = "'Plus Jakarta Sans', sans-serif";
const abs = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c), r2 = (n) => +n.toFixed(2), mid = { display: 'flex', alignItems: 'center', justifyContent: 'center' };
const txt = (t, o = {}) => el('span', { fontSize: 14, lineHeight: '18px', color: Q, whiteSpace: 'nowrap', ...o }, t), val = (t, o = {}) => el('span', { fontSize: 18, lineHeight: '24px', fontWeight: 600, letterSpacing: -.2, color: INK, whiteSpace: 'nowrap', ...o }, t);
const chip = (t) => el('span', { display: 'block', marginTop: 1, padding: '0 8px', borderRadius: 7, background: C.late, color: C.lateInk, fontSize: 16, lineHeight: '22px', fontWeight: 600, whiteSpace: 'nowrap' }, t);
const fact = (a, b, side = 'left', o = {}) => el('div', { display: 'flex', flexDirection: 'column', alignItems: { left: 'flex-start', right: 'flex-end', center: 'center' }[side], ...o }, txt(a), !b ? '' : String(b).startsWith('<') ? b : val(b));
// the facts of D under the picture: the first at its left end, the last at its right end, a third one in the even room between them
const facts = (...l) => el('div', { position: 'relative', height: 44 }, ...l.map(([a, b], i) => abs(i === 0 ? { left: 0, top: 0 } : i === l.length - 1 ? { right: 0, top: 0 } : { left: 118, top: 0 }, fact(a, b, i && i === l.length - 1 ? 'right' : 'left'))));
const key = (t) => `<button style="${css({ fontFamily: F, border: 0, margin: '1px 0 0', cursor: 'pointer', flex: 'none', minWidth: 130, height: 42, padding: '0 16px 1px', borderRadius: 18, background: C.key, color: '#FFFFFF', fontSize: 17, fontWeight: 600, letterSpacing: -.2 })}">${t}</button>`;
const wait = (t, size = 24) => el('span', { flex: 'none', marginRight: 14, fontSize: size, lineHeight: '30px', marginTop: 6.5, fontWeight: 600, letterSpacing: -.4, color: INK, whiteSpace: 'nowrap' }, t);
const card = (name, right, body, h) => el('section', { position: 'relative', zIndex: 2, width: 370, height: h, boxSizing: 'border-box', borderRadius: 26, padding: '7px 8px 8px 22px', background: '#FFFFFF', color: INK, boxShadow: '0 10px 16px -8px rgba(0,0,0,.6), 0 2px 4px rgba(0,0,0,.2)', fontFamily: F, fontVariantNumeric: 'tabular-nums' },
  el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', height: 48 }, el('h1', { margin: 0, fontSize: name.length > 14 ? 24 : 32, lineHeight: name.length > 14 ? '42px' : '38px', letterSpacing: name.length > 14 ? -.7 : -1, fontWeight: 700, whiteSpace: 'nowrap' }, name), right), el('div', { position: 'relative', width: W }, body));
const out = [], add = (v, n, h, name, right, body) => out.push({ v, n, w: 370, h, m: card(name, right, body, h) });
const tick = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M5.5 12.5l4.3 4.3L18.5 8"></path></svg>`;

/* ---- Her days: Heat, Return, Pregnancy, Sow check. One pale band = the days it can be, said by the label over it; today = the dark tile. The card is a grid of five days (Return: her seven) ---- */
const days = (list, band, today, label, right = '', track = '') => { const w = W / (list.length > 5 ? 7 : 5), H = 56, y = 25; return el('div', { position: 'relative', height: 81 }, label.startsWith('<') ? abs({ left: 0, top: -6 }, label) : abs({ left: r2(band[0] * w), top: 0 }, txt(label)), track ? abs({ left: 0, top: y, width: W, height: H, borderRadius: 18, background: track }) : '', abs({ left: r2(band[0] * w), top: y, width: r2((band[1] - band[0] + 1) * w), height: H, borderRadius: 18, background: SOFT }),
  ...list.map(([a, b], i) => { const now = i === today, past = i < today; return abs({ left: r2(i * w), top: y, width: r2(w), height: H, borderRadius: 18, boxSizing: 'border-box', paddingTop: 8, textAlign: 'center', background: now ? G : 'none' }, txt(now ? 'Today' : a, { display: 'block', fontSize: 13, letterSpacing: list.length > 5 ? -.3 : 0, lineHeight: '16px', color: now ? '#FFFFFF' : Q, fontWeight: now ? 600 : 400 }), el('span', { display: 'block', fontSize: 18, lineHeight: '24px', fontWeight: 600, color: now ? '#FFFFFF' : past ? Q : INK }, b)); }), right ? abs({ right: 0, top: 31 }, right) : ''); };
const from = (d, n) => { const N = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], t = new Date(Date.UTC(2026, 11, d)); return Array.from({ length: n }, (_, i) => { const x = new Date(+t + i * 864e5); return [N[x.getUTCDay()], String(x.getUTCDate())]; }); };
const PALE = '#F1F4F0', D = 154, CHECK = key('Check now');
add('Heat', 'before', D, 'Heat', wait('Check in 3 days'), days(from(28, 5), [1, 2], -1, 'Expected', '', PALE));
add('Heat', 'expected', D, 'Heat', CHECK, days(from(23, 5), [1, 2], 2, 'Expected', '', PALE));
add('Heat', 'noon', D, 'Heat', wait('Next check 16:00'), days(from(23, 5), [1, 2], 2, 'Expected', '', PALE));
add('Heat', 'last', D, 'Heat', CHECK, days(from(21, 5), [1, 2], 4, 'Expected', '', PALE));
add('Return', 'before', D, 'Return', wait('Check in 17 days'), days(from(42, 7), [0, 6], -1, 'Heat possible in January'));
add('Return', 'middle', D, 'Return', CHECK, days(from(23, 7), [0, 6], 2, 'Heat possible'));
add('Return', 'noon', D, 'Return', wait('Next check 16:00'), days(from(23, 7), [0, 6], 2, 'Heat possible'));
add('Return', 'last', D, 'Return', CHECK, days(from(19, 7), [0, 6], 6, 'Heat possible'));
const bred = (d) => fact('Bred', d, 'right');
add('Pregnancy', 'before', D, 'Pregnancy', wait('Check Sunday', 20), days(from(27, 3), [0, 2], -1, 'Check days', bred('29 Nov')));
add('Pregnancy', 'due', D, 'Pregnancy', CHECK, days(from(25, 3), [0, 2], 0, 'Check until Sunday', bred('27 Nov')));
add('Pregnancy', 'last', D, 'Pregnancy', CHECK, days(from(23, 3), [0, 2], 2, 'Last day', bred('25 Nov')));
add('Pregnancy', 'late', D, 'Pregnancy', CHECK, days(from(21, 5), [0, 2], 4, chip('2 days late')));
const pigs = (n) => fact('Piglets', n, 'right');
add('Sow check', 'due', D, 'Sow check', CHECK, days(from(25, 3), [0, 2], 0, 'Check until Sunday', pigs('12')));
add('Sow check', 'helped', D, 'Sow check', CHECK, days(from(25, 3), [0, 2], 0, 'Check until Sunday', fact('Birth', 'Assisted', 'right')));
add('Sow check', 'last', D, 'Sow check', CHECK, days(from(23, 3), [0, 2], 2, 'Last day', pigs('12')));

/* ---- A wait between two dates: Farrowing, Weaning. A plain bar, its ends named by the facts under them ---- */
const bar = (p, c = G) => el('div', { height: 8, margin: '12px 0 14px', borderRadius: 4, background: T, overflow: 'hidden' }, el('div', { width: r2(W * p), height: 8, borderRadius: 4, background: c }));
const L = 144, REC = key('Record'), FIRST = key('First piglet'), red = (t) => val(t, { color: RED });
add('Farrowing', 'weeks', L, 'Farrowing', wait('In 52 days'), bar(62 / 114) + facts(['Bred', '24 Oct'], ['Due', '15 Feb']));
add('Farrowing', 'days', L, 'Farrowing', wait('In 3 days'), bar(111 / 114) + facts(['Bred', '5 Sep'], ['Due', 'Monday']));
add('Farrowing', 'today', L, 'Farrowing', FIRST, bar(1) + facts(['Bred', '2 Sep'], ['Due', 'Today']));
add('Farrowing', 'overdue', L, 'Farrowing', FIRST, bar(1) + facts(['Bred', '31 Aug'], ['Due Wednesday', red('2 days overdue')]));
const WEAN = key('Wean');
add('Weaning', 'before', L, 'Weaning', wait('In 15 days'), bar(6 / 21) + facts(['Born', '19 Dec'], ['Planned', '9 Jan']));
add('Weaning', 'near', L, 'Weaning', wait('In 3 days'), bar(18 / 21) + facts(['Born', '7 Dec'], ['Planned', 'Monday']));
add('Weaning', 'due', L, 'Weaning', WEAN, bar(1) + facts(['Born', '4 Dec'], ['Piglets', '12'], ['Planned', 'Today']));
add('Weaning', 'late', L, 'Weaning', WEAN, bar(1) + facts(['Born', '2 Dec'], ['Piglets', '12'], ['Planned Wednesday', chip('2 days late')]));

/* ---- Breeding: two matings. 1 = the same two points in every state, the line between them fills over the 24 hours. 2 = the two matings as round marks ---- */
const START = key('Start'), dot = (x, o, c = '') => abs({ left: x, top: 0, width: 24, height: 24, borderRadius: 12, boxSizing: 'border-box', ...mid, ...o }, c), todo = (c) => ({ background: '#FFFFFF', border: `4px solid ${c}` });
const two = (p) => el('div', { position: 'relative', height: 24, margin: '4px 0 6px' }, abs({ left: 12, top: 8, width: p === 1 ? 20 : W - 24, height: 8, background: T }), p === null ? '' : abs({ left: 12, top: 8, width: p === 1 ? W - 42 : r2(12 + (W - 48) * p), height: 8, borderRadius: '0 4px 4px 0', background: G }), p === null ? dot(0, todo(G)) : dot(0, { background: G }, tick(17, '#FFFFFF')), dot(W - 24, todo(p === 1 ? G : '#C3CEC6')));
const B = [['waitStart', wait('In 23 h'), 1 / 24, ['1st mating', 'Today 06:10'], ['2nd mating', 'Tomorrow 06:10']], ['waitEnd', wait('In 9 h'), 15 / 24, ['1st mating', 'Yesterday 16:10'], ['2nd mating', 'Today 16:10']], ['second', START, 1, ['1st mating', 'Yesterday'], ['Semen', 'JY001'], ['2nd mating', 'Now']], ['secondLate', START, 1, ['1st mating', 'Yesterday'], ['Semen', 'JY001'], ['2nd mating', chip('5 h late')]], ['first', START, null, ['1st mating', 'Now'], ['2nd mating', '']], ['firstLate', START, null, ['1st mating', chip('1 day late')], ['2nd mating', '']]];
B.forEach(([n, r, p, ...f]) => add('Breeding line', n, L, 'Breeding', r, two(p) + facts(...f)));
const disc = (o, c) => el('div', { width: 52, height: 52, flex: 'none', borderRadius: 26, boxSizing: 'border-box', ...mid, ...o }, c), no = (n, c) => el('span', { fontSize: 23, lineHeight: '26px', fontWeight: 700, color: c }, n);
const MARK = { done: () => disc({ background: SOFT }, tick(32, G)), now: (n) => disc({ background: G }, no(n, '#FFFFFF')), later: (n) => disc({ background: '#FFFFFF', border: `4px solid ${SOFT}` }, no(n, Q)) };
B.forEach(([n, r, p, ...f]) => { const first = p === null, due = r === START, at = first ? f[0] : f.at(-1); add('Breeding marks', n, 133, 'Breeding', r, el('div', { position: 'relative', height: 52, marginTop: 8, display: 'flex', gap: 8 }, first ? MARK.now('1') : MARK.done(), first ? MARK.later('2') : due ? MARK.now('2') : MARK.later('2'), abs({ left: 130, top: 4 }, fact(...at)), f.length > 2 ? abs({ right: 0, top: 4 }, fact('Semen', 'JY001', 'right')) : '')); });

/* ---- Farrowing, running. 1 = the count is the picture: big numbers. 2 = one dot for every piglet ---- */
const COUNT = key('Count'), RUN = [['begun', 1, 0, ['Counted', '2 min ago']], ['between', 8, 1, ['Counted', '12 min ago']], ['gap', 3, 0, ['Counted', '50 min ago']], ['oxytocin', 9, 0, ['Oxytocin', '10 min ago']]];
const num = (n, word, c, s = 40) => el('div', { display: 'flex', alignItems: 'baseline', gap: 6 }, el('span', { fontSize: s, lineHeight: '44px', fontWeight: 700, letterSpacing: s > 30 ? -1.4 : -.4, color: c }, String(n)), txt(word, { fontSize: 18, lineHeight: '24px' }));
RUN.forEach(([n, a, d, f]) => { add('Running numbers', n, 124, 'Farrowing', COUNT, el('div', { position: 'relative', height: 48, marginTop: 6, display: 'flex', alignItems: 'baseline', gap: 20 }, num(a, 'alive', G), d ? num(d, 'dead', RED, 24) : '', abs({ right: 0, top: 2 }, fact(...f, 'right'))));
  add('Running dots', n, L, 'Farrowing', COUNT, el('div', { display: 'flex', gap: 5, height: 14, margin: '8px 0 12px' }, ...Array.from({ length: a + d }, (_, i) => el('span', { width: 14, height: 14, borderRadius: 7, background: i < a ? G : RED }))) + el('div', { position: 'relative', height: 44, display: 'flex', gap: 28 }, fact('Alive', String(a)), d ? fact('Dead', red(String(d))) : '', abs({ right: 0, top: 0 }, fact(...f, 'right')))); });

/* ---- Piglet processing. 1 = the days as in the other cards: today is dark, the pale band runs over the days a group of jobs can be done, soonest end first. Always five days from today, so equal length is equal time ---- */
const COL = 39, X0 = W - 5 * COL, HEAD = [['Today', 25], ['Sat', 26], ['Sun', 27], ['Mon', 28], ['Tue', 29]], ROW = 30;
const grid = (jobs) => el('div', { position: 'relative', height: 26 + ROW * jobs.length }, ...HEAD.map(([d], i) => abs({ left: X0 + i * COL, top: 0, width: COL, textAlign: 'center' }, txt(d, { display: 'block', fontSize: 13, lineHeight: '18px', letterSpacing: i ? 0 : -.3, color: i ? Q : INK, fontWeight: i ? 400 : 700 }))),
  ...jobs.flatMap(([name, a, n], k) => { const y = 24 + k * ROW, late = n === 0, end = Math.min(5, a + n), open = a + n > 5; return [abs({ left: 0, top: y }, val(name, { fontSize: 15.5, letterSpacing: -.3 })), late ? abs({ left: X0, top: y }, el('span', { display: 'block', padding: '0 9px', borderRadius: 8, background: C.late, color: C.lateInk, fontSize: 15, lineHeight: '24px', fontWeight: 600, whiteSpace: 'nowrap' }, name && a)) : abs({ left: X0 + a * COL, top: y, width: (end - a) * COL, height: 24, borderRadius: open ? '9px 0 0 9px' : 9, background: SOFT, overflow: 'hidden' }), !late && a === 0 ? abs({ left: X0, top: y, width: COL, height: 24, borderRadius: 9, background: G }) : '']; }));
const P = (n, right, ...l) => add('Piglets days', n, 48 + 26 + ROW * l.length + 12, 'Piglet processing', right, grid(l));
P('before', wait('Tomorrow', 20), ['Iron, dock tail', 1, 3], ['Coccidiosis', 2, 3], ['Castrate, ear tag', 2, 5]);
P('two', REC, ['Iron, dock tail', 0, 3]);
P('all', REC, ['Iron, dock tail', 0, 2], ['Coccidiosis', 0, 3], ['Castrate, ear tag', 0, 5]);
P('some', REC, ['Coccidiosis', 0, 1], ['Ear tag', 0, 3]);
P('late', REC, ['Iron, dock tail', '1 day late', 0], ['Coccidiosis', 0, 1], ['Castrate, ear tag', 0, 3]);
// 2 = the same rows with the last day in words, no picture; the group that ends first stands out
const day = (t, now) => el('span', { display: 'block', padding: '0 10px', borderRadius: 8, background: now ? G : SOFT, color: now ? '#FFFFFF' : INK, fontSize: 15, lineHeight: '24px', fontWeight: 600, whiteSpace: 'nowrap' }, t), lateTag = (t) => el('span', { display: 'block', padding: '0 10px', borderRadius: 8, background: C.late, color: C.lateInk, fontSize: 15, lineHeight: '24px', fontWeight: 600, whiteSpace: 'nowrap' }, t);
const P2 = (n, right, ...l) => add('Piglets rows', n, Math.max(113, 48 + 6 + 31 * l.length + 12), 'Piglet processing', right, el('div', { paddingTop: l.length > 1 ? 4 : 10 }, ...l.map(([name, tag]) => el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 31 }, val(name, { fontSize: 16.5 }), tag))));
P2('before', wait('Tomorrow', 20), ['Iron, dock tail', day('from Sat')], ['Coccidiosis', day('from Sun')], ['Castrate, ear tag', day('from Sun')]);
P2('two', REC, ['Iron, dock tail', day('by Sun')]);
P2('all', REC, ['Iron, dock tail', day('by Sat')], ['Coccidiosis', day('by Sun')], ['Castrate, ear tag', day('by Tue')]);
P2('some', REC, ['Coccidiosis', day('today', 1)], ['Ear tag', day('by Sun')]);
P2('late', REC, ['Iron, dock tail', lateTag('1 day late')], ['Coccidiosis', day('today', 1)], ['Castrate, ear tag', day('by Sun')]);
module.exports = out; Object.assign(module.exports, { parts: { card, facts, key, wait } });
