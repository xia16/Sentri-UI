// Farrowing: the own zone (326 x 58) of the header widget, waiting for it and while it runs.
// What changes what the worker does now: waiting, only when she is due (late = amber). Running, 1 how many are recorded (is there a new one to add?), 2 how long since the last one (a long wait means trouble), 3 how many of them dead.
// When the wait is too long, it takes the large place and the count moves to the right edge. Left out: start, pace, total born, litter number, days pregnant.
const { C, el, card, widget, phone, pen } = require('../widget.cjs');
const LIMIT = 50;      // minutes without a piglet that count as too long: OPEN, not settled by the farm
const LATE = 2;        // days past due from which she is late (day 116, ux/research/farrowing/RULINGS.md); one day past is still normal

/* the states. due = days until the due day; a = alive, d = dead, m = minutes since the last piglet was recorded */
const MAIN = {
  tomorrow: { due: 1, day: ['Saturday', 'December', 26] }, today: { due: 0, day: ['Friday', 'December', 25] }, late: { due: -2, day: ['Wednesday', 'December', 23] },
  start: { a: 1, d: 0, m: 2 }, running: { a: 8, d: 1, m: 12 }, gap: { a: 9, d: 1, m: 50 }, long: { a: 17, d: 3, m: 80 },
};
const HARD = {
  'in 3 weeks': { due: 21, day: ['Friday', 'January', 15] }, 'one day past': { due: -1, day: ['Thursday', 'December', 24] }, 'late, induced': { due: -3, day: ['Tuesday', 'December', 22], done: ['Induced', 'yesterday'] },
  'first one dead': { a: 0, d: 1, m: 4 }, 'before the limit': { a: 14, d: 2, m: 49 }, 'gap, none dead': { a: 6, d: 0, m: 55 }, 'hours': { a: 21, d: 10, m: 165 },
};
const late = (s) => 'due' in s ? s.due <= -LATE : s.m >= LIMIT;
const head = (s) => s.due > 0 ? { t: 'Farrowing', when: s.due > 1 ? `In ${s.due} days` : 'Tomorrow', wait: true } : { t: 'Farrowing', b: 'due' in s ? 'First piglet' : 'Count' };
const clock = (m) => m < 100 ? [m, 'min'] : [`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, 'h'];
const count = (s) => `${s.a} alive${s.d ? `, ${s.d} dead` : ''}`;

/* words */
const T = (s, o = {}) => (t) => el('span', { fontSize: s, lineHeight: Math.round(s * 1.25) + 'px', whiteSpace: 'nowrap', color: C.ink, fontVariantNumeric: 'normal', ...o }, t);
const strong = T(16, { fontWeight: 600, letterSpacing: -.2, lineHeight: '22px' }), quiet = T(16, { color: C.quiet, lineHeight: '22px' }), onLate = T(16, { color: C.lateInk, lineHeight: '22px' });
const at = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c), col = (o, ...c) => el('div', { display: 'flex', flexDirection: 'column', ...o }, ...c);

/* PICK: one large number, two lines of words beside it that share its top and its foot; the second fact at the right edge on the same two lines.
   Late: an amber plate behind the large number, 8 px from the edge of the card and with the same corner as the button. */
const huge = (n, o = {}) => T(48, { fontWeight: 600, letterSpacing: -2, lineHeight: '48px', margin: '4px 0 0 -1px', ...o })(n);
const words = (a, b, second, right) => col({ marginTop: b ? 7 : 29, alignItems: right ? 'flex-end' : 'flex-start' }, strong(a), b ? second(b) : '');   // one line alone stands on the foot of the number
const lead = (n, a, b, amber, o) => at({ left: amber ? -14 : 0, top: 5, height: 58, display: 'flex', gap: 10, ...(amber ? { padding: '0 16px 0 14px', borderRadius: 18, background: C.late } : {}) }, huge(n, o), a ? words(a, b, amber ? onLate : quiet) : '');
const side = (a, b) => at({ right: 0, top: 5 }, words(a, b, quiet, 1));
const pick = (s) => {
  if (s.due > 0) return lead(s.day[2], s.day[0], s.day[1], 0, { fontWeight: 400 });
  if (s.due === 0) return lead('Today', '', '', 0, { fontSize: '40px', letterSpacing: '-1.6px', marginLeft: '1px' });
  if (s.due < 0) return lead(-s.due, s.due < -1 ? 'days' : 'day', late(s) ? 'late' : 'past due', late(s)) + (s.done ? side(...s.done) : '');
  const [n, unit] = clock(s.m), dead = s.d ? `${s.d} dead` : '';
  return late(s) ? lead(n, `${unit} without`, 'a piglet', 1) + side(`${s.a} alive`, dead) : lead(s.a, 'alive', dead) + side(`${n} ${unit} ago`, 'last piglet');
};

/* SECOND: a ring that fills with the wait and is a full amber disc when it is too long; while she waits, a leaf of the calendar in its place */
const R = 25.5, ring = (share) => `<svg width="58" height="58" viewBox="0 0 58 58" style="display:block;transform:rotate(-90deg)" aria-hidden="true"><circle cx="29" cy="29" r="${R}" fill="none" stroke="#E6EAE8" stroke-width="6"></circle><circle cx="29" cy="29" r="${R}" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${share * 2 * Math.PI * R} 999"></circle></svg>`;
const sign = (o, back, ...c) => at({ left: 0, top: 3, width: 58, height: 58, ...o }, back, at({ left: 0, top: 10, width: 58, display: 'flex', flexDirection: 'column', alignItems: 'center' }, ...c));
const tiny = (l) => T(13, { lineHeight: '14px', color: l ? C.lateInk : C.quiet }), fig = (s) => T(s, { fontWeight: 600, letterSpacing: -.7, lineHeight: s + 2 + 'px' });
const beside = (a, b) => at({ left: 74, top: 8, display: 'flex', flexDirection: 'column', gap: 2 }, quiet(a), T(18, { fontWeight: 600, letterSpacing: -.3, lineHeight: '24px' })(b));
const second = (s) => {
  const l = late(s);
  if ('due' in s) return sign({ borderRadius: 16, background: l ? C.late : s.due > 0 ? '#FFFFFF' : '#EDF0EF' }, '', tiny(l)(s.day[1].slice(0, 3)), fig(24)(s.day[2])) + beside(s.due < 0 ? `Due ${s.day[0]}` : 'Due', s.due > 0 ? s.day[0] : s.due ? `${-s.due} days late` : 'Today');
  const [n, unit] = clock(s.m);
  return sign(l ? { borderRadius: 29, background: C.late } : {}, l ? '' : ring(s.m / LIMIT), fig(20)(n), tiny(l)(unit)) + beside(l ? 'without a piglet' : 'since last piglet', count(s));
};

/* THIRD: only words, a small line over the value */
const third = (s) => {
  const l = late(s), [n, unit] = clock(s.m || 0);
  const [a, b] = 'due' in s ? (s.due > 0 ? ['Due', `${s.day[0]} ${s.day[2]} ${s.day[1].slice(0, 3)}`] : s.due ? [`Due ${s.day[0]}`, `${-s.due} days late`] : ['Due', 'Today']) : l ? [count(s), `No piglet for ${n} ${unit}`] : [`Last piglet ${n} ${unit} ago`, count(s)];
  return at({ left: 0, top: 0 }, quiet(a)) + at({ left: l ? -14 : 0, top: 29, height: 34, padding: l ? '0 14px' : 0, borderRadius: 14, background: l ? C.late : 'transparent' }, T(24, { fontWeight: 600, letterSpacing: -.7, lineHeight: '34px' })(b));
};

/* her neighbours in the farrowing room, for the picture in the drawer */
const room = (word) => (r) => [pen(10, r(-2), 'A05', '1376', 'Litter 2 d'), pen(10, r(-1), 'A04', '2457', 'Farrowing 1 h'), pen(10, r(0), 'A03', '3538', word, [], 1), pen(10, r(1), 'A02', '4619', 'Preg 114 d'), pen(211, r(-2), 'B05', '3161', 'Preg 113 d'), pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]), pen(211, r(0), 'B03', '5323', 'Litter 1 d'), pen(211, r(1), 'B02', '6404', 'Litter 3 d')];
const show = (v, f, set) => Object.entries(set).map(([n, s]) => ({ v, n, w: 410, h: 164, m: card(widget(head(s), f(s))) }));
const drawer = (v, f, n, word) => ({ v, n, w: 390, h: 520, m: phone(widget(head(MAIN[n]), f(MAIN[n])), { pens: room(word) }) });
module.exports = [...show('PICK one large number', pick, MAIN), ...show('PICK one large number, hard cases', pick, HARD), drawer('PICK in the drawer', pick, 'gap', 'Farrowing 3 h'), ...show('Second, a ring for the wait', second, MAIN), ...show('Third, only words', third, MAIN)];
