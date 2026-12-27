// Pregnancy, Sow check, Weaning: done once, little to say. The less there is to say, the larger it is said.
// The one fact that matters stands on the left as tall as the zone: a count as a number, a day as a calendar leaf, a finding as a word. Its unit and one quiet fact stand beside it.
// Time stands on the right; only when time is the one thing to know (Pregnancy) is it the leaf on the left.
const { C, el, widget, card, phone, pen, TASKS } = require('../widget.cjs');
const LEAF = '#ECEEED', HEAD = '#C6CCCB', NUM = { fontVariantNumeric: 'proportional-nums' };   // a lone number needs no columns: the slim 1
const strong = (t, s = 18, o = {}) => el('b', { fontSize: s, lineHeight: s + 6 + 'px', fontWeight: 600, letterSpacing: s > 20 ? -.8 : -.2, color: C.ink, whiteSpace: 'nowrap', ...NUM, ...o }, t);
const quiet = (t, s = 16, o = {}) => el('span', { fontSize: s, lineHeight: s + 6 + 'px', color: C.quiet, whiteSpace: 'nowrap', ...NUM, ...o }, t);
const late = (n) => el('b', { margin: '0 0 -1px', padding: '0 9px', borderRadius: 8, background: C.late, color: C.lateInk, fontSize: 16, lineHeight: '25px', fontWeight: 600, letterSpacing: -.2, whiteSpace: 'nowrap', ...NUM }, `${n} day${n > 1 ? 's' : ''} late`);
const flex = (o, ...c) => el('div', { display: 'flex', ...o }, ...c), pair = (o, ...c) => flex({ alignItems: 'baseline', gap: 7, ...o }, ...c).replace('<div', '<div data-pair');

/* the states. last = the last day, unclear = the day of the first check, late = days late, dead leads = the farrowing was hard, from = piglets from another sow */
const wait = (t, when) => ({ t, when, wait: true }), SUN = ['Sun', 27], FRI = ['Today', 25];
const MAIN = [
  ['pregnancy', TASKS.pregnancy, { last: SUN }], ['pregnancy, recheck', TASKS.pregnancy, { unclear: ['Tue', 22] }], ['pregnancy, last day', TASKS.pregnancy, { last: FRI }],
  ['sow check', TASKS.sow, { alive: 12, dead: 1, last: SUN }], ['sow check, last day', TASKS.sow, { alive: 12, dead: 1, last: FRI }], ['sow check, hard farrowing', TASKS.sow, { alive: 11, dead: 3, hard: 1, last: SUN }],
  ['weaning', TASKS.weaning, { now: 12 }], ['weaning, 2 days late', TASKS.weaning, { now: 12, late: 2 }], ['weaning, 3 from another sow', TASKS.weaning, { now: 9, from: 3 }], ['weaning, in 3 days', wait('Weaning', 'In 3 days'), { now: 12 }],
];
const HARD = [
  ['pregnancy, late', TASKS.pregnancy, { last: ['Thu', 24], late: 1 }], ['pregnancy, recheck in 2 days', wait('Pregnancy', 'In 2 days'), { unclear: ['Thu', 24] }],
  ['sow check, none dead', TASKS.sow, { alive: 14, dead: 0, last: SUN }], ['sow check, late', TASKS.sow, { alive: 16, dead: 2, last: ['Thu', 24], late: 1 }], ['sow check, none alive', TASKS.sow, { alive: 0, dead: 13, hard: 1, last: SUN }],
  ['weaning, late and from another sow', TASKS.weaning, { now: 14, from: 11, late: 12 }], ['weaning, one piglet', TASKS.weaning, { now: 1 }],
];
const piglets = (n) => n === 1 ? 'piglet' : 'piglets';

/* PICK: one number or one date */
const number = (n) => strong(n, 48, { lineHeight: '58px', letterSpacing: -1.8 });
const leaf = ([day, n], now) => el('div', { flex: 'none', width: 56, height: 56, borderRadius: 14, background: LEAF, overflow: 'hidden', textAlign: 'center' },
  el('b', { display: 'block', height: 20, background: now ? C.ink : HEAD, color: now ? '#FFFFFF' : C.ink, fontSize: 13, lineHeight: '20px', fontWeight: 600 }, day), strong(n, 28, { display: 'block', lineHeight: '35px' }));
const beside = (a, z) => flex({ flexDirection: 'column', gap: 2, alignItems: 'flex-start', justifyContent: 'flex-end', height: 53 }, a, z || '');   // the lower line, the number and the time all stand on one foot, 48 px down
const right = (h) => el('div', { marginLeft: 'auto', height: 53, display: 'flex', alignItems: 'flex-end' }, h);
const time = (s) => s.late ? late(s.late) : s.last ? pair({ gap: 6 }, quiet('Last day'), strong(s.last === FRI ? 'today' : s.last.join(' '), 16)) : '';
const one = (s) => flex({ gap: 12, height: 58 }, ...(
  s.now ? [number(s.now), beside(strong(piglets(s.now)), s.from ? quiet(s.from + ' from another sow') : ''), right(time(s))]
  : s.alive !== undefined ? [number(s.hard ? s.dead : s.alive), s.hard ? beside(strong('dead'), quiet(s.alive + ' alive')) : beside(strong('alive'), s.dead ? quiet(s.dead + ' dead') : ''), right(time(s))]
  : s.unclear ? [pair({ gap: 8, height: 53, alignItems: 'flex-end' }, strong('Unclear', 32, { lineHeight: '36px', letterSpacing: -1 }), quiet('first check'))]
  : [leaf(s.last, s.last === FRI), flex({ flexDirection: 'column', gap: 2, justifyContent: 'center', alignItems: 'flex-start', height: 56 }, strong('Last day'), s.late ? late(s.late) : '')]));

/* Second: one phrase in one size, the thing to know in ink, the rest quiet */
const phrase = (s) => { const h = (t) => strong(t, 28, { lineHeight: '34px' }), u = (t) => quiet(t, 28, { lineHeight: '34px', letterSpacing: -.8 }); return flex({ height: 58, paddingTop: 17, boxSizing: 'border-box', alignItems: 'baseline', justifyContent: 'space-between' },
  s.unclear ? pair({}, h('Unclear'), u('on ' + s.unclear.join(' '))) : s.now ? pair({}, h(s.now), u(piglets(s.now))) : s.alive ? flex({ gap: 16 }, (s.hard ? u : h)(s.alive + ' alive'), (s.hard ? h : u)(s.dead + ' dead')) : s.last === FRI ? h('Last day') : pair({}, u('Until'), h('Sunday')),
  s.late ? late(s.late) : s.from ? quiet(s.from + ' from another sow') : !s.alive ? '' : s.last === FRI ? strong('Last day', 16) : quiet('Until Sunday')); };

/* Third: the days of the window as a strip of the calendar, today on a plate */
const DAYS = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const strip = (last, w, left) => { const first = last === FRI ? 23 : 25; return flex({ marginLeft: left && first < 25 ? -(w - 27) / 2 : 0 }, ...[0, 1, 2].map((i) => { const d = first + i, gone = d < 25; return el('div', { width: w, height: 54, borderRadius: 14, background: d === 25 ? LEAF : 'transparent', textAlign: 'center' }, quiet(DAYS[d - 23], 13, { display: 'block', lineHeight: '17px', paddingTop: 5 }), strong(d, 20, { display: 'block', lineHeight: '25px', ...(gone ? { fontWeight: 400, color: C.quiet } : {}) })); })); };
const days = (s) => { const c = (n, t) => pair({ gap: 6 }, strong(n, 28), quiet(t)); return flex({ height: 58, boxSizing: 'border-box', justifyContent: 'space-between', ...(s.last ? { alignItems: 'center' } : { alignItems: 'baseline', paddingTop: 12 }) }, s.unclear ? c('Unclear', 'on ' + s.unclear.join(' ')) : s.now ? c(s.now, piglets(s.now)) : s.alive ? flex({ gap: 14 }, c(s.alive, 'alive'), c(s.dead, 'dead')) : strip(s.last, 56, 1), s.late ? late(s.late) : s.from ? quiet(s.from + ' from another sow') : s.alive ? strip(s.last, 44) : ''); };

const draw = (v, own, states) => states.map(([n, t, s]) => ({ v, n, w: 410, h: 164, m: card(widget(t, own(s))) }));
const mated = (r) => [['A05', '1376', 10, -2], ['A04', '2457', 10, -1], ['A03', '3538', 10, 0], ['A02', '4619', 10, 1], ['B05', '3161', 211, -2], ['B04', '4242', 211, -1], ['B03', '5323', 211, 0], ['B02', '6404', 211, 1]].map(([a, no, x, i]) => pen(x, r(i), a, no, 'Mated 28 d', a === 'A03' ? [['fix', 1], ['dose', 1]] : [], a === 'A03'));
module.exports = [
  ...draw('PICK one number or one date', one, [...MAIN, ...HARD]),
  { v: 'PICK in the drawer', n: 'pregnancy', w: 390, h: 520, m: phone(widget(MAIN[0][1], one(MAIN[0][2])), { pens: mated }) },
  ...draw('Second, one phrase in two tones', phrase, MAIN),
  ...draw('Third, the days of the window', days, MAIN),
];
