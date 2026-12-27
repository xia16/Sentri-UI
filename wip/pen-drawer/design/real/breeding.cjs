// Breeding: the 1st mating reaches towards the 2nd. The 2nd stands still, always at the same place, its words always at the same place.
// The pale edge moves with the hours, HOUR px each, until it touches: then the 2nd turns dark. After that the late hours grow back from the 2nd in amber, at the same scale.
const K = require('./kit.cjs'), { X, abs, header, put, el } = K;
const H = 206, TOP = 58, LOW = H - TOP, AT = 196, BASE = 92, HOUR = (AT - BASE) / 24, R = 22, PAD = 16;   // AT: where the next mating stands. BASE: the 1st mating itself, 24 h reach from BASE to AT
const DONE = X.gone;                                                      // done: the edge must be seen at arm's length on the pale card of a wait
const DEEP = X.late;                                                      // the late hours: the amber of late, one step deeper
const line = (t, s, o = {}) => el('div', { fontSize: s, lineHeight: Math.round(s * 1.16) + 'px', whiteSpace: 'nowrap', fontWeight: 600, letterSpacing: s > 40 ? -1.8 : s > 22 ? -.9 : -.2, ...o }, t);
const bold = { fontWeight: 700 };
const all = (v) => [].concat(v || []).filter(Boolean);

// the card: floor = [[colour, from x], ...] is painted in the card itself, so that its round corners stay clean
const card = (b, floor, ...c) => { const ground = b ? X.white : X.rest, f = [[ground, 0], ...floor], stops = f.map(([k, x], i) => `${k} ${x}px ${i + 1 < f.length ? f[i + 1][1] : 370}px`); return header({ name: 'Breeding', b, rest: !b, h: H, bg: `linear-gradient(90deg, ${stops}) 0 ${TOP + 30}px / 100% ${LOW}px no-repeat, ${ground}` }, ...c); };

// what has happened: reaches from the left edge to w; round when a wait follows
const past = (w, items, round) => abs(0, TOP, w, LOW, { background: DONE, borderRadius: round ? `0 ${R}px 0 0` : 0 }, ...items.map(([name, when, size = 20], i) => abs(22, items.length > 1 ? 12 + i * (LOW / 2) : 14, null, null, {}, line(name, size, bold), ...all(when).map((t) => line(t, 15, { fontWeight: 500, marginTop: 1 })))), items.length > 1 ? abs(0, LOW / 2 - 1, w, 2, { background: X.rest }) : '');
// the next mating: outline while she waits, dark when it can be done, amber when late
const LOOK = { next: { background: X.next }, now: { background: X.dark, color: '#FFFFFF' }, late: { background: X.late }, gone: { background: DONE } };
const next = (k, { name, big, size = 34, sub, foot, semen, was, top = 20 }, { x = AT, round } = {}) => abs(x, TOP, 370 - x, LOW, { ...LOOK[k], borderRadius: `${round ? R : 0}px 0 28px 0` },
  abs(x ? PAD : 22, 14, null, null, {}, line(name, top, bold), ...all(big).map((t, i) => line(t, size, { ...bold, marginTop: i ? 0 : 2 })), sub ? line(sub, 17, { marginTop: 2 }) : ''),
  foot ? abs(PAD, null, null, null, { top: 'auto', bottom: 16 }, line(foot, 17)) : '',
  semen ? abs(PAD, null, null, null, { top: 'auto', bottom: 12 }, ...(was ? [line('Semen ' + semen, 22, { ...bold, letterSpacing: -.7 }), line(was, 15, { fontWeight: 500 })] : [line('Semen', 15, { fontWeight: 500 }), line(semen, 24, { ...bold, letterSpacing: -.5 })])) : '');

// a mating that did not happen: its place, empty
const empty = (x, top, w, ...c) => abs(x, TOP + top, w, LOW - 8 - top, {}, abs(14, 14 - top, null, null, {}, ...c));
const edge = (left) => AT - left * HOUR;
const wait = (h, did, n) => card('', [[DONE, 0], [X.rest, edge(h) - 30], [X.next, 300]], past(edge(h), did, 1), next('next', { size: 54, ...n }, { round: 1 }));
const now = (did, n, left = 0) => card('Start', [[DONE, 0], ...(left ? [[X.rest, edge(left) - 26]] : []), [X.dark, AT]], left ? abs(edge(left) - 26, TOP, 60, LOW, { background: X.rest }) : '', past(edge(left), did, left), next('now', n, { round: left }));
const late = (h, did, n) => { const x = edge(h); return card('Start', [[DONE, 0], [DEEP, x], [X.late, AT]], past(x, did), abs(x, TOP, AT - x, LOW, { background: DEEP }), next('late', n)); };
const M = '2nd mating', J = 'JY001', LONG = 'JY001-0423';
const S = {
  first: card('Start', [[X.dark, 0]], next('now', { name: '1st mating', top: 24, big: 'Due now', size: 56 }, { x: 0 })),
  firstLate: late(24, [['In heat', ['Thu', '07:05'], 18]], { name: '1st mating', big: '1 day late', size: 31 }),
  firstRefused: card('', [[X.next, 300]], empty(8, 0, edge(9) - 8, line('Did not stand', 18, bold), line('07:00', 15, { fontWeight: 500, marginTop: 1 })), next('next', { name: 'Try again', big: '16:00', size: 50, foot: '1st mating' }, { round: 1 })),
  waitStart: wait(23, [['1st', '06:10']], { name: M + ' in', big: '23 h', foot: 'Tomorrow 06:10' }),
  waitEnd: wait(9, [['1st', 'Thu 16:10']], { name: M + ' in', big: '9 h', foot: 'Today 16:10' }),
  soon: now([['1st', 'Thu 08:40']], { name: M, big: 'Can start', sub: 'now, due 08:40', foot: 'Semen ' + J }, 1.5),
  second: now([['1st', 'Thu 07:00']], { name: M, big: 'Due now', semen: J }),
  secondLate: late(5, [['1st', 'Thu 09:00']], { name: M, big: '5 h late', sub: 'Due 09:00', foot: 'Semen ' + J }),
  replaced: now([['1st', 'Thu 07:00']], { name: M, big: 'Due now', size: 28, semen: 'JY004', was: 'JY001 used up' }),
  waitThird: wait(23, [['1st', 'Thu'], ['2nd', '06:10']], { name: '3rd mating in', big: '23 h', foot: 'Tomorrow 06:10' }),
  refused: card('', [[DONE, 0], [X.rest, AT]], past(AT, [['1st', 'Thu 07:00']]), empty(AT + 2, 8, 370 - AT - 10, line('No 2nd mating', 20, bold), line('Heat over', 30, { ...bold, marginTop: 2 }))),
  missed: card('', [[DONE, 0], [X.rest, AT]], past(AT, [['1st', 'Wed 06:00']]), empty(AT + 2, 8, 370 - AT - 10, line(M, 20, bold), line('Missed', 34, { ...bold, marginTop: 2 }), line('Bred once', 17, { marginTop: 32 }))),
  done: card('', [[DONE, 0], [X.rest, AT]], past(AT, [['1st', 'Thursday'], ['2nd', 'Today']]), next('next', { name: 'Return check in', big: '17 days', size: 38, foot: '11 Jan' })),
};
const E = {
  'wait 16 h': wait(16, [['1st', 'Thu 23:10']], { name: M + ' in', big: '16 h', foot: 'Today 23:10' }), 'wait 5 h': wait(5, [['1st', 'Thu 12:10']], { name: M + ' in', big: '5 h', foot: 'Today 12:10' }),
  '1 h': now([['1st', 'Thu 08:10']], { name: M + ' in', big: '1 h', semen: LONG }, 1), '2 h late': late(2, [['1st', 'Thu 09:00']], { name: M, big: '2 h late', semen: LONG }), '20 h late': late(20, [['1st', 'Wed 11:10']], { name: M, big: '20 h late', size: 33, semen: LONG }),
  'third due': now([['1st', 'Wed'], ['2nd', 'Thu 07:05']], { name: '3rd mating', big: 'Due now', semen: LONG }),
};
const rows = Object.entries(S).map(([n, m]) => put('Breeding', n, m, H)), more = Object.entries(E).map(([n, m]) => put('Breeding, extremes', n, m, H));
const PART = ['1st mating', 'The wait, and the 2nd mating', 'Late, other semen, a farm with three', 'It did not happen, or all is done'];
module.exports = process.env.LOOKS ? [...rows.map((r, i) => ({ ...r, v: PART[[0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3][i]] })), ...more] : rows;
module.exports.WHY = { Breeding: 'Measures the hours between two matings at one scale: what is done reaches towards the next mating, touches it when it is due, and the late hours grow back from it in amber; the next mating and its words never move. Killed: the mating that slides in from the right (its number shrank and left its place as the time ran out, and late covered the 1st mating), the share of 24 hours as a bar under words, and a line of time (a slider).' };
