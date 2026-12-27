// Piglet processing and Weaning on the clean header D, in two forms: Days and Marks. Now is Fri 25 Dec 07:10.
// Jobs that end on the same day are one group. Jobs that are done are not shown. Late is said once, in amber.
const { G, T, SOFT, INK, Q, AMBER, C, el, abs, txt, val, chip, fact, key, big, card } = require('./kit-round1.cjs');
const P = 'Piglet processing', W = 'Weaning', WIDE = 334;
// "Piglet processing" at D's 32 px runs under the button: it stands at 25, and the word at its right at 22, the same proportion as 32 and 28 on D. The line heights put both on one baseline
const small = (m) => m.replace('font-size: 32px; line-height: 38px; letter-spacing: -1px', 'font-size: 25px; line-height: 41px; letter-spacing: -.7px; white-space: nowrap');
const soon = big('Tomorrow', { fontSize: 22, lineHeight: '43px', letterSpacing: -.6 }), rec = key('Record'), wean = key('Wean');
const out = [], add = (v, n, h, name, right, body) => out.push({ v: `${v}: ${name}`, n, w: 370, h, m: (name === P ? small : (m) => m)(card(name, right, body, h)) });
const mid = { display: 'flex', alignItems: 'center', justifyContent: 'center' };

/* ---- 1. Days ---- */
// Piglet processing: the days in which each group of jobs may be done are one pale band, as an event of several days in a phone calendar. The card is as tall as its groups: one group is D's height, each further one adds 28 px
const ROW = 28, BAND = 24, TOP = 22, band = { position: 'absolute', height: BAND, borderRadius: 8 }, word = { fontSize: 14, lineHeight: '23px', fontWeight: 600, whiteSpace: 'nowrap' };
const jobs = (n, right, cols, now, groups, more = '') => {   // groups: [jobs, first day, last day, how late]
  const w = WIDE / cols.length, h = more ? 170 : 86 + ROW * groups.length;
  add('Days', n, h, P, right, el('div', { position: 'relative', height: h - 70 },
    ...cols.map((d, i) => abs({ left: i * w, top: 0, width: w, textAlign: 'center' }, txt(d, { display: 'block', fontSize: 13, color: i === now ? INK : Q, fontWeight: i === now ? 600 : 400 }))),
    ...groups.map(([t, a, b, late], i) => el('div', { ...band, left: a * w, top: TOP + i * ROW, width: (b - a + 1) * w, background: late ? AMBER : SOFT }, el('span', { ...word, position: 'absolute', left: 10, top: 0, color: late ? C.lateInk : INK }, t), late ? el('span', { ...word, position: 'absolute', left: (b - a + 1) * w + 10, top: 0, color: INK }, late) : '')), more));
};
jobs('before', soon, ['Today', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'], 0, [['Iron, tails', 1, 3], ['Coccidiosis', 2, 4], ['Castrate, ear tag', 2, 6]]);
jobs('two', rec, ['Today', 'Sat', 'Sun'], 0, [['Iron, tails', 0, 2]]);
jobs('all', rec, ['Today', 'Sat', 'Sun', 'Mon', 'Tue'], 0, [['Iron, tails', 0, 1], ['Coccidiosis', 0, 2], ['Castrate, ear tag', 0, 4]]);
jobs('some', rec, ['Today', 'Sat', 'Sun'], 0, [['Coccidiosis', 0, 0], ['Ear tag', 0, 2]]);
jobs('late', rec, ['Thu', 'Today', 'Sat', 'Sun'], 1, [['Iron, tails', 0, 0, '1 day late'], ['Coccidiosis', 0, 1], ['Castrate, ear tag', 0, 3]]);
jobs('tagging', rec, ['Today', 'Sat', 'Sun'], 0, [['Ear tag', 0, 2]], abs({ left: 0, top: 60 }, fact('Left to tag', '8 of 12 piglets')));
// Weaning: the line of Breeding, from the day of birth to the planned day. p = share of the 21 days that is over. A tick = happened, an open ring = to do
const tick = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M5.5 12.5l4.3 4.3L18.5 8"></path></svg>`;
const end = (x, o, c = '') => abs({ left: x, top: 0, width: 24, height: 24, borderRadius: 12, boxSizing: 'border-box', ...mid, ...o }, c);
const line = (p) => el('div', { position: 'relative', height: 24 }, abs({ left: 12, top: 9, width: WIDE - 24, height: 6, background: T }), abs({ left: 12, top: 9, width: p === 1 ? WIDE - 24 : 12 + (WIDE - 48) * p, height: 6, borderRadius: '0 3px 3px 0', background: G }),
  end(0, { background: G }, tick(17, '#FFFFFF')), end(WIDE - 24, { background: '#FFFFFF', border: `3px solid ${p === 1 ? G : SOFT}` }));
const litter = (n, right, p, born, plan, on) => add("Days", n, 154, W, right, el('div', { paddingTop: 8 }, line(p), el('div', { display: 'flex', justifyContent: 'space-between', height: 44, marginTop: 8 }, fact('Born ' + born, '12 piglets', 'left', { gap: 2 }), fact(plan, on, 'right', { gap: 2 }))));
litter('before', big('In 15 days'), 6 / 21, '19 Dec', 'Planned', '9 Jan');
litter('near', big('In 3 days'), 18 / 21, '7 Dec', 'Planned', 'Monday');
litter('due', wean, 1, '4 Dec', 'Planned', 'Today');
litter('late', wean, 1, '2 Dec', 'Planned Wednesday', chip('2 days late'));

/* ---- 2. Marks ---- */
// A round mark per group with its day inside: amber = late, dark = today is the last day, pale = there is time. A ring is drawn only where something is counted: piglets with a tag, days until weaning
const H = 162, S = 58, L = 80, col = { ...mid, flexDirection: 'column' };
const two = (a, b, c, s) => { const l = s === L, late = b === 'late'; return !b ? el('span', { fontSize: l ? 17 : 14, lineHeight: '18px', fontWeight: 600, color: c }, a) : el('span', { fontSize: l ? 17 : late ? 14 : 13, lineHeight: l ? '20px' : '16px', fontWeight: late ? 600 : 400, color: late ? c : Q }, a) + el('span', { fontSize: l ? 17 : late ? 14 : 15, lineHeight: l ? '20px' : late ? '16px' : '18px', fontWeight: 600, color: c }, b); };
const mark = (a, b, s = S) => el('div', { width: s, height: s, borderRadius: s / 2, flex: 'none', ...col, background: b === 'late' ? AMBER : b ? SOFT : G }, two(a, b, b === 'late' ? C.lateInk : b ? INK : '#FFFFFF', s));
const ring = (p, ...c) => { const r = L / 2 - 3, n = 2 * Math.PI * r, arc = (k, o = '') => `<circle cx="${L / 2}" cy="${L / 2}" r="${r}" fill="none" stroke="${k}" stroke-width="6"${o}></circle>`; return el('div', { position: 'relative', width: L, height: L, flex: 'none' }, `<svg width="${L}" height="${L}" style="display:block">${arc(T)}${arc(G, p < 1 ? ` stroke-linecap="round" stroke-dasharray="${(n * p).toFixed(2)} ${n.toFixed(2)}" transform="rotate(-90 ${L / 2} ${L / 2})"` : '')}</svg>`, abs({ inset: 0, ...col }, ...c)); };
const count = (p, n, unit) => ring(p, el('span', { fontSize: 26, lineHeight: '28px', fontWeight: 600, letterSpacing: -.4, color: INK }, n), txt(unit, { fontSize: 13, lineHeight: '15px' }));
// several groups: three columns, always at the same places. One: a large mark with its fact beside it. Both stand in the middle of the same 86 px
const cols = (...list) => el('div', { position: 'relative', height: 86, marginTop: 8 }, ...list.map(([m, t], i) => abs({ left: [0, 111, 221][i], top: 0 }, m, txt(t, { display: 'block', marginTop: 10, color: INK, fontWeight: 600 }))));
const one = (m, f) => el('div', { display: 'flex', alignItems: 'center', gap: 20, height: 86, marginTop: 8 }, m, f);
const large = (t) => val(t, { fontSize: 28, lineHeight: '34px', letterSpacing: -.8 });
add('Marks', 'before', H, P, soon, cols([mark('from', 'Sat'), 'Iron, tails'], [mark('from', 'Sun'), 'Coccidiosis, castrate, ear tag']));
add('Marks', 'two', H, P, rec, one(mark('by', 'Sun', L), val('Iron, tails')));
add('Marks', 'all', H, P, rec, cols([mark('by', 'Sat'), 'Iron, tails'], [mark('by', 'Sun'), 'Coccidiosis'], [mark('by', 'Tue'), 'Castrate, ear tag']));
add('Marks', 'some', H, P, rec, cols([mark('Today'), 'Coccidiosis'], [mark('by', 'Sun'), 'Ear tag']));
add('Marks', 'late', H, P, rec, cols([mark('1 day', 'late'), 'Iron, tails'], [mark('Today'), 'Coccidiosis'], [mark('by', 'Sun'), 'Castrate, ear tag']));
add('Marks', 'tagging', H, P, rec, one(count(4 / 12, '8', 'left'), fact('Ear tag by Sunday', '12 piglets')));
add('Marks', 'before', H, W, big('9 Jan'), one(count(6 / 21, '15', 'days'), val('12 piglets')));
add('Marks', 'near', H, W, big('Monday'), one(count(18 / 21, '3', 'days'), val('12 piglets')));
add('Marks', 'due', H, W, wean, one(ring(1, el('span', { fontSize: 17, lineHeight: '20px', fontWeight: 600, color: INK }, 'Today')), large('12 piglets')));
add('Marks', 'late', H, W, wean, one(mark('2 days', 'late', L), large('12 piglets')));
module.exports = out;
