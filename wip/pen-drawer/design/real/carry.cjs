// Pregnancy, and Farrowing before the first piglet. Two instruments, one grammar: every form stands on the lower edge of the card and runs to its sides.
// white = still to wait, sage = days to come, dark = open now, pale = gone, amber = our work is late, red = the sow is past her day.
const K = require('./kit.cjs'), { X, L, W, HT: H, abs, text, right, header, put } = K;
const LOOK = { gone: ['#D3DDD7', X.ink], road: [X.white, X.ink], next: ['#AFC1B8', X.ink], now: [X.dark, X.white], late: [X.late, X.ink], over: [X.over, X.white] };
const GAP = 1.5, R = 14, px = (n) => Math.round(n * 10) / 10;
// form(look, from, to, top, ...words): a surface from x to x, from its top down to the lower edge. Only a corner that stands free is round.
const form = (k, a, b, top, { l = a > 0, r = b < W, rad = R } = {}, ...c) => { const x = px(a > 0 && l ? a + GAP : a), w = px((b < W && r ? b - GAP : b) - x), q = Math.min(rad, w / 2); return abs(x, top, w, H - top, { background: LOOK[k][0], color: LOOK[k][1], borderRadius: `${l ? q : 0}px ${r ? q : 0}px 0 0` }, ...c); };
// the colour of a strong form lies under the lower corners of the card too, so that no white hairline shows along the curve
const corners = (m, b) => { const all = [...m.matchAll(/left: ([\d.]+)px;[^"]*?width: ([\d.]+)px;[^"]*?background: (#\w+)/g)].map((q) => [+q[1], +q[2], q[3]]).filter((q) => q[1] > 28 && ![LOOK.road[0], X.rest].includes(q[2])), at = (f, x) => { const q = all.find(f); return q ? `linear-gradient(${q[2]}, ${q[2]}) ${x} 100% / 28px 20px no-repeat, ` : ''; };
  return at((q) => q[0] === 0, '0') + at((q) => Math.abs(q[0] + q[1] - W) < 1, '100%') + (b ? X.white : X.rest); };
const bold = { fontWeight: 700 }, foot = (x, s, t, end) => abs(end ? null : x, null, null, null, { bottom: 15, ...(end ? { left: 'auto', right: x } : {}), fontSize: s, lineHeight: Math.round(s * 1.2) + 'px', fontWeight: 700, letterSpacing: -.3, whiteSpace: 'nowrap' }, t);
// days that belong together are told apart by a short cut in the upper edge
const cuts = (u, w, c, h = 12) => { let m = ''; for (let x = u; x < w - 4; x += u) m += abs(px(x) - 1, 0, 2, h, { background: c }); return m; };

// ---------- Pregnancy: the three days in which she can be checked. A day is a third of the card.
const DAY = W / 3, TOP = 62, LOW = 78;
const word = (x, big, small, s = small ? 36 : 38, o = {}) => abs(x, null, null, null, { bottom: 15, whiteSpace: 'nowrap', ...o }, K.el('div', { ...K.css, fontSize: s, lineHeight: Math.round(s * 1.1) + 'px', letterSpacing: -1, fontWeight: 700 }, big), small ? K.el('div', { fontSize: 18, lineHeight: '22px', fontWeight: 600, letterSpacing: -.2, marginTop: 2 }, small) : '');
const P = (n, b, ...m) => put('Pregnancy', n, header({ name: 'Pregnancy', b, rest: !b, bg: corners(m.join(''), b) }, ...m));
const CHECK = 'Check';
// the wait is white, the check comes in from the right; one day of it is always seen
const ahead = (days, when, big, small) => { const u = W / (days + 1), x = days * u; return form('road', 0, x, LOW, {}, cuts(u, x, X.rest, 9), word(L, big, small)) + form('next', x, W, TOP, {}, cuts(u, W - x, X.rest), foot(W - x < 100 ? 11 : 16, 18, when)); };
// the days that are over stand low, today stands up
const passed = (k, x, big, small, s) => form('gone', 0, x, LOW, {}, cuts(W - x, x, X.white, 9), word(L, big, small, s)) + form(k, x, W, TOP, {}, foot(18, 18, 'Today'));
const open = (...c) => form('now', 0, W, TOP, {}, ...c);
const pregnancy = [
  P('before', '', ahead(2, 'Check<br>Sunday', 'In 2 days')),
  P('due', CHECK, open(word(L, 'By Sunday'))),
  P('last', CHECK, form('gone', 0, 2 * DAY, LOW, {}, cuts(DAY, 2 * DAY, X.white, 9)) + form('now', 2 * DAY, W, TOP, {}, word(16, 'Last<br>day', 'to check', 27))),
  P('late', CHECK, form('gone', 0, DAY, LOW) + form('late', DAY, W, TOP, {}, cuts(DAY, 2 * DAY, X.white), word(20, '2 days late'))),
  P('signs', CHECK, open(word(L, 'Signs of return', '18 Dec'), foot(L, 18, 'By Sunday', 1))),
  P('unclearJust', '', ahead(3, 'Again<br>Monday', 'Unclear', 'Checked today')),
  P('unclear', CHECK, passed('now', W * 3 / 4, 'Unclear', '3 days ago')),
];

// ---------- Farrowing: the six days on which sows farrow (112 to 117), her due day stands up out of them.
const BASE = 122, TALL = 95, DUE = 114, FIRST = 112, LAST = 117;
const F = (n, b, big, m, small, v = 'Farrowing', s = 36, y = 45) => put(v, n, header({ name: 'Farrowing', b, rest: !b, bg: corners(m, b) }, m, text(L, y, s, big, { ...bold, letterSpacing: s < 30 ? -.6 : -1 }), small || ''));
const PIGLET = 'Record birth';
// far away: the whole pregnancy, 118 days wide, the farrowing days at its end
const weeks = (left, when) => { const u = W / (LAST + 1); return form('gone', 0, (DUE - left) * u, BASE) + form('road', (DUE - left) * u, FIRST * u, BASE) + form('next', FIRST * u, W, TALL, { rad: 7 }) + right(L, 62, 18, when, bold); };
// near: single days. The picture ends with the last farrowing day, or with today when she is past it. name = the weekday of her due day, always written on it.
const days = (today, name, mark = '') => { const z = Math.max(LAST, today) + 1, a = Math.min(today, z - 6), u = W / (z - a), x = (d) => (d - a) * u, late = today > DUE + 1, card = today < FIRST ? X.rest : X.white;
  const day = (k, d, t, top) => form(k, x(d), x(d + 1), top, { rad: 10 }, abs(d === a ? 3 : 0, null, '100%', null, { bottom: 14, textAlign: 'center', fontSize: 16, lineHeight: '20px', fontWeight: 700, letterSpacing: -.4, whiteSpace: 'nowrap' }, t));
  const run = (k, p, q, ...c) => q <= p ? '' : form(k, x(p), x(q), BASE, { rad: 10 }, k === 'over' && mark ? '' : cuts(u, (q - p) * u, card, 9), ...c);
  const tone = (d) => d < today ? 'gone' : d > today ? 'next' : 'now', first = Math.max(a, FIRST);
  return [run('road', a, FIRST), run('gone', first, Math.min(today, DUE)), run('next', today < DUE ? Math.max(FIRST, today + 1) : DUE, DUE), today >= FIRST && today < DUE ? day('now', today, 'Today', BASE) : '', day(tone(DUE), DUE, today === DUE ? 'Today' : name, TALL),
    late ? run('over', DUE + 1, today + 1, mark ? mark(u) : foot(today + 1 === z ? 14 : 9, 16, 'Today', 1)) : today > DUE ? day('now', today, 'Today', BASE) : '', run('next', Math.max(DUE, today) + 1, z)].join(''); };
// after an injection: hours, 0 to 36. It usually works between 12 and 36
const hours = (h) => { const u = W / 36, now = h >= 12, x = (now ? h : 12) * u; return form('gone', 0, Math.min(h, 12) * u, 146, { r: 0 }) + (now ? form('gone', 12 * u, x - GAP, TALL, { r: 0, rad: 10 }, '') : form('road', h * u, x, 146)) + form('next', x, W, TALL, { l: 1, rad: 10 }, foot(18, 17, 'Expected<br>by 02:00 tonight')); };
const farrowing = [
  F('weeks', '', 'In 52 days', weeks(52, '15 Feb')),
  F('days', '', 'In 3 days', days(DUE - 3, 'Mon')),
  F('soon', PIGLET, 'Due in 2 days', days(DUE - 2, 'Sun')),
  F('today', PIGLET, 'Due today', days(DUE)),
  F('yesterday', PIGLET, 'Due yesterday', days(DUE + 1, 'Thu')),
  F('overdue', PIGLET, 'Overdue 2 days', days(DUE + 2, 'Wed')),
  F('induced', PIGLET, 'Induced 17 h ago', hours(17)),
  F('inducedLate', PIGLET, 'Overdue 4 days', days(DUE + 4, 'Mon', (u) => { const i = px((1 + 14 / 24) * u); return abs(i, 0, 2, '100%', { background: X.white }) + abs(i + 11, 4, 100, 36, { fontSize: 15, lineHeight: '18px', fontWeight: 600, letterSpacing: -.2 }, 'Induced<br>Wed 14:00'); })),
];

// not pregnant: the card is a Heat header, the open land of Heat 'any', one day before it begins
const heat = put('Pregnancy', 'not', require('./heat.cjs').notPregnant(), 188);
module.exports = [...pregnancy, F('pregnant', '', 'In 86 days', weeks(86, '21 Mar'), '', 'Pregnancy'), heat, ...farrowing];
if (process.env.EDGE) module.exports = [
  P('3 days', '', ahead(3, 'Monday', 'In 3 days')), P('tomorrow', '', ahead(1, 'Saturday', 'In 1 day')), P('day 29', CHECK, form('gone', 0, DAY, LOW) + form('now', DAY, W, TOP, {}, word(20, 'By tomorrow', '', 34))), P('1 day late', CHECK, passed('late', 2 * DAY, '1 day late')), P('3 days late', CHECK, form('late', 0, W, TOP, {}, word(L, '3 days late'))),
  ...[60, 30, 10, 7].map((d) => F('weeks ' + d, '', `In ${d} days`, weeks(d, '15 Feb'))), F('6 days', '', 'In 6 days', days(108, 'Thu')), F('tomorrow', PIGLET, 'Due tomorrow', days(113, 'Sat')), F('overdue 3', PIGLET, 'Overdue 3 days', days(117, 'Tue')), F('overdue 5', PIGLET, 'Overdue 5 days', days(119, 'Sun')), ...[3, 30].map((h) => F('induced ' + h, PIGLET, 'Induced yesterday 14:00', hours(h), text(L, 88, 16, 'Due today'), 'Farrowing', 26, 53)) ];
module.exports.WHY = {
  Pregnancy: 'It measures the three days in which she can be checked: how far off they are, how many are left, how far past them she is; a day is a third of the card. Killed: a bar filling since mating (28 days hide the three that count, and it looked like a slider) and two halves with a word in each (the halves said nothing).',
  Farrowing: 'It measures how near the six days are in which sows farrow, and where today lies in them; her due day always stands up out of them. Killed: slabs with a tone for each day and the word inside (stripes, and words across a border) and the same picture at 52 days and at 3.',
};
