// Farrowing, second exploration: the litter and the wait as pictures. 15 ideas, four of them finished; all in the tall card, 370 x 166.
// Every mark is a true number: a piglet at the minute it was recorded, a day until the due day. Amber only from day 116 (2 days past due); the wait since the last piglet is drawn, but never changes a colour.
const { C, el, card, widget, phone, pen } = require('../widget.cjs');
const INK = C.ink, LOW = '#EEF1F0', LIGHT = '#D3D9D7', DEAD = '#A9B1AF', SHADE = '#BFC8C5';

/* the states. due = days until the due day; l = minutes before 07:10 at which each piglet was recorded, negative = dead */
const S = {
  tomorrow: { due: 1, day: 'Saturday 26 Dec' }, today: { due: 0, day: 'Due today' }, 'one day past': { due: -1, day: 'Due yesterday' }, late: { due: -2, day: '2 days late' },
  'just started': { l: [2] }, running: { l: [180, 163, 141, 118, -97, 74, 53, 31, 12] }, 'long gap': { l: [275, 262, 243, 229, -214, 198, 183, 170, 152, 139, 126, -112, 98, 83, 67, 50] },
  'long numbers': { l: [270, 262, 250, 241, -229, 218, 209, 197, 188, 176, -168, 157, 149, 138, 131, 120, 112, -99, 91, 80] },
};
const HARD = { 'in 3 weeks': { due: 21, day: 'Friday 15 Jan' }, 'five days late': { due: -5, day: '5 days late' }, 'first one dead': { l: [-4] }, 'two so far': { l: [31, 9] } };
const born = (s) => s.l.map((x) => ({ m: Math.abs(x), dead: x < 0 })), alive = (s) => s.l.filter((x) => x > 0).length, dead = (s) => s.l.length - alive(s), since = (s) => Math.abs(s.l[s.l.length - 1]), from = (s) => Math.abs(s.l[0]);
const ago = (s) => { const m = since(s); return `last ${m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60}`} ago`; }, past = (s) => Math.max(0, -s.due), isLate = (s) => s.due <= -2;
const head = (s) => s.due > 0 ? { t: 'Farrowing', when: s.due > 1 ? `In ${s.due} days` : 'Tomorrow', wait: true } : { t: 'Farrowing', b: 'due' in s ? 'First piglet' : 'Count' };

/* drawing: everything in the pixels of the card, 370 x 166 */
const svg = (c) => `<svg width="370" height="166" viewBox="0 0 370 166" style="display:block" aria-hidden="true">${c}</svg>`;
const rect = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"></rect>`, disc = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}></circle>`, ring = (x, y, r, w, col = INK, f = 'none') => disc(x, y, r, f, `stroke="${col}" stroke-width="${w}"`);
const stroke = (d, w, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"></path>`, spoke = (cx, cy, r1, r2, a, w, col) => stroke(`M${cx + r1 * Math.sin(a)} ${cy - r1 * Math.cos(a)}L${cx + r2 * Math.sin(a)} ${cy - r2 * Math.cos(a)}`, w, col);
const T = (s, col = INK, w = 400, o = {}) => (t) => el('span', { fontSize: s, lineHeight: Math.round(s * 1.2) + 'px', whiteSpace: 'nowrap', color: col, fontWeight: w, letterSpacing: s > 20 ? -.8 : -.2, fontVariantNumeric: 'normal', ...o }, t);
const place = (side) => (x, y, ...c) => el('div', { position: 'absolute', [side]: side === 'left' ? x - 22 : 348 - x, top: y - 53, display: 'flex', alignItems: 'baseline', gap: 12 }, ...c), left = place('left'), right = place('right');
const S18 = T(18, INK, 600), Q16 = T(16, C.quiet);
const foot = (s, y = 132) => 'due' in s ? left(22, y, S18(s.day)) : left(22, y, S18(alive(s) + ' alive'), dead(s) ? Q16(dead(s) + ' dead') : '') + right(348, y + 1, Q16(ago(s)));

const stack = (s, x, y) => left(x, y, T(48, INK, 600, { letterSpacing: -2, lineHeight: '48px' })(alive(s))) + `<div style="position:absolute;left:${x - 22 + (alive(s) > 9 ? 64 : 41)}px;top:${y - 53 + (dead(s) ? 5 : 24)}px;display:flex;flex-direction:column">${T(16, INK, 600)('alive')}${dead(s) ? Q16(dead(s) + ' dead') : ''}</div>`;   // the large count with its words beside it

/* 1 STAIRS. Waiting: one step down for every day, flat on the due day, amber steps up when she is late. Running: one step up for every piglet at its time; a dead one is a light layer; the last tread is the wait. */
const FLOOR = 122, RISE = 62, PALE = '#DFE4E2', floor = (col) => rect(0, FLOOR, 370, 44, 0, col), sky = (col) => rect(0, 0, 370, FLOOR + 1, 0, col);
// one outline for all steps of a colour, so no seams between them: list = [[x where the step begins, its height above the floor], ...], end = x where the last one stops
const flight = (list, end, col) => list.length ? `<path d="M${list[0][0]} ${FLOOR + 9}${list.map(([x, up]) => `H${x}V${FLOOR - up}`).join('')}H${end}V${FLOOR + 9}Z" fill="${col}"></path>` : '';
const scene = (sky1, col, steps, a, b = '') => ({ bg: sky(sky1) + steps + floor(col), plate: `linear-gradient(${col}, ${col})`, own: left(22, 130, ...a) + b }), say24 = (col) => T(24, col, 600, { lineHeight: '26px' });
const down = (s) => {
  const pale = s.due > 0, n = Math.max(10, s.due + 6), w = 370 / (n + 1 + past(s)), h = Math.min(6, RISE / n), col = pale ? SHADE : INK;
  const all = Array.from({ length: n + 1 + past(s) }, (_, i) => ({ d: n - i, at: [i * w, Math.abs(n - i) * h] })), part = (f, end, c) => flight(all.filter(f).map((q) => q.at), end, c);   // d = days left
  const steps = part((q) => q.d >= Math.max(0, s.due), (n + 1 - Math.max(0, s.due)) * w, col) + part((q) => q.d < s.due, 370, LOW) + part((q) => q.d < 0 && !pale, 370, isLate(s) ? C.late : INK);
  return scene(pale ? PALE : '#FFFFFF', col, steps, [say24(pale ? INK : isLate(s) ? C.late : '#FFFFFF')(s.day)]);
};
const up = (s) => {
  const L = born(s), k = 370 / Math.max(20, from(s) * 1.065), h = Math.min(10, RISE / L.length), X = (m) => 370 - m * k;
  const light = L.map((p, i) => p.dead ? rect(X(p.m), FLOOR - (i + 1) * h, p.m * k, h, 0, DEAD) : '').join('');
  return scene('#FFFFFF', INK, flight(L.map((p, i) => [X(p.m), (i + 1) * h]), 370, INK) + light, [say24('#FFFFFF')(alive(s) + ' alive'), dead(s) ? T(16, DEAD)(dead(s) + ' dead') : ''], right(348, 134, T(16, '#FFFFFF')(ago(s))));
};
const stairs = (s) => 'due' in s ? down(s) : up(s);

/* 2 STRING OF BEADS. The thread is time and ends now: a bead for every piglet, open = dead, the bare end is the wait. Waiting: a small bead for every day, the large open one is the due day. */
const wave = (() => { const N = 740, p = Array.from({ length: N + 1 }, (_, i) => [i / 2, 91 + 25 * Math.sin((i / 2 - 60) / 370 * 2.2 * Math.PI + 2.6)]), len = [0]; for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(.5, p[i][1] - p[i - 1][1])); const at = (d) => p[Math.max(0, len.findIndex((x) => x >= d))]; return { p, len, at, end: len[N * 344 / 370] }; })();
const thread = (col) => stroke('M' + wave.p.filter((_, i) => wave.len[i] <= wave.end && i % 4 === 0).map(([x, y]) => `${x} ${y.toFixed(1)}`).join('L'), 4, col);
const beads = (s) => {
  if ('due' in s) {
    const pale = s.due > 0, n = Math.max(12, s.due + 4), pitch = wave.end / (n + .6), D = wave.end - past(s) * pitch, col = pale ? '#7C8583' : INK, dot = (d, r, f) => disc(...wave.at(d), r, f);
    return { bg: thread(pale ? SHADE : LIGHT) + Array.from({ length: n + 4 }, (_, i) => i + 1).filter((i) => D - i * pitch > 0).map((i) => dot(D - i * pitch, Math.min(5, pitch / 3.4), i >= s.due ? col : '#FFFFFF')).join('') + ring(...wave.at(D), 13, 4, INK, '#FFFFFF') + Array.from({ length: past(s) }, (_, i) => dot(D + (i + 1) * pitch, isLate(s) ? 8 : 5, isLate(s) ? C.late : INK)).join(''), own: foot(s) };
  }
  const k = Math.min(3, wave.end / (from(s) + 5)), r = Math.min(12, Math.max(7.5, k * 4.6));
  return { bg: thread(LIGHT) + born(s).map((p) => { const q = wave.at(wave.end - p.m * k); return p.dead ? ring(...q, r - 1.8, 3.6, INK, '#FFFFFF') : disc(...q, r, INK); }).join(''), own: foot(s) };
};

/* 3 DOTS. Waiting: the 114 days, a white one is still to come, an amber one is too many. Running: a dot for every piglet, open = dead. */
const dots = (s) => {
  if ('due' in s) return { bg: Array.from({ length: 114 + past(s) }, (_, i) => disc(26.5 + (i % 24) * 13.78, 62 + Math.floor(i / 24) * 14.2, i > 113 ? 5.6 : 4.3, i > 113 && isLate(s) ? C.late : i < 114 - s.due ? INK : '#FFFFFF')).join(''), own: foot(s, 134) };
  const one = s.l.length <= 10; return { bg: born(s).map((p, i) => { const x = 36 + (i % 10) * 33.1, y = (one ? 88 : 74) + Math.floor(i / 10) * 33; return p.dead ? ring(x, y, 12, 4) : disc(x, y, 14, INK); }).join(''), own: foot(s, 134) };
};

/* 4 RIPPLES. Running: every birth is a ring, as wide as it is long ago; the disc in the middle is the wait. Waiting: a ring for every day around the due day. */
const CX = 322, CY = 166, REACH = 182;
const ripples = (s) => {
  if ('due' in s) { const n = Math.abs(s.due), k = Math.min(34, (REACH - 30) / Math.max(1, n)); return { bg: Array.from({ length: n }, (_, i) => ring(CX, CY, 30 + (i + 1) * (s.due < 0 ? Math.min(20, k) : k), s.due < 0 ? 8 : i + 1 === n ? 5 : 2.5, s.due > 0 ? (i + 1 === n ? INK : '#FFFFFF') : isLate(s) ? C.late : INK)).join('') + disc(CX, CY, 30, s.due > 0 ? '#FFFFFF' : INK), own: left(22, 132, S18(s.day)) }; }
  const k = Math.min(4, REACH / from(s)); return { bg: born(s).map((p) => ring(CX, CY, p.m * k, 3, p.dead ? LIGHT : INK)).join('') + disc(CX, CY, since(s) * k, INK), own: stack(s, 22, 103) };
};

/* the other ideas, only in the usual state */
const R = S.running, B = born(R);
const lineUp = (y) => left(22, y, T(24, INK, 600)('8 alive'), Q16('1 dead')), word = (x, y, t, s, col = INK, w = 600, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${s}" font-weight="${w}" letter-spacing="${s > 40 ? -s / 24 : 0}" fill="${col}" style="color:${col}">${t}</text>`;
const OTHER = {
  'clock of births': () => ({ bg: disc(300, 109, 49, LOW) + B.map((p) => spoke(300, 109, 36, 47, (430 - p.m) / 360 * Math.PI, 4, p.dead ? DEAD : INK)).join('') + spoke(300, 109, 0, 22, 430 / 360 * Math.PI, 4.5, INK) + spoke(300, 109, 0, 32, Math.PI / 3, 4.5, INK), own: stack(R, 22, 103) }),
  'dots by half hour': () => { const c = Array.from({ length: 10 }, () => []); B.forEach((p) => c[9 - Math.floor((p.m + 20) / 30)].push(p)); return { bg: c.map((q, i) => { const x = 38 + i * 32.6; return q.length ? q.map((p, j) => p.dead ? ring(x, 126 - j * 19, 6.8, 2.4) : disc(x, 126 - j * 19, 8, INK)).join('') : disc(x, 126, 3, LIGHT); }).join('') + [3, 4, 5, 6, 7].map((t, i) => word(38 + (i * 2 + 1) * 32.6, 152, t + ':00', 13, C.quiet, 400)).join(''), own: lineUp(56) }; },
  'burst': () => ({ bg: B.map((p, i) => spoke(300, 110, 30, 43, i / B.length * 2 * Math.PI, 13, p.dead ? LIGHT : INK)).join('') + word(300, 121, 8, 32), own: left(22, 112, S18('12 min')) + left(22, 134, Q16('since last piglet')) }),
  'giant number': () => ({ bg: word(296, 184, 8, 168, INK, 700), own: left(22, 112, S18('12 min')) + left(22, 134, Q16('since last piglet')) }),
  'minute dial': () => ({ bg: Array.from({ length: 60 }, (_, i) => spoke(300, 109, 37, 48, i / 30 * Math.PI, 2.5, i <= 12 ? INK : LIGHT)).join('') + word(300, 113, 12, 26) + word(300, 129, 'min', 13, C.quiet, 400), own: stack(R, 22, 103) }),
  'bars of waits': () => { const g = B.slice(1).map((p, i) => B[i].m - p.m).concat(12); return { bg: g.map((m, i) => rect(131 + i * 24.5, 166 - m * 3.9, 21, m * 3.9 + 20, 7, i < 8 ? LIGHT : INK)).join(''), own: stack(R, 22, 103) }; },
  'white marks on black': () => ({ plate: `linear-gradient(${INK}, ${INK})`, bg: rect(0, 0, 370, 92, 0, '#FFFFFF') + B.map((p) => rect(370 - p.m * 1.92, p.dead ? 134 : 92, 5, 80, 0, '#FFFFFF')).join(''), own: lineUp(54) }),
  'flip board': () => ({ bg: [0, 8].map((n, i) => rect(22 + i * 52, 66, 47, 80, 10, INK) + word(45.5 + i * 52, 125, n, 54, '#FFFFFF') + rect(22 + i * 52, 105, 47, 2, 0, '#FFFFFF')).join(''), own: left(136, 126, T(16, INK, 600)('alive'), Q16('1 dead')) + right(348, 126, Q16('last 12 min ago')) }),
  'split capsule': () => ({ bg: rect(22, 62, 286, 56, 20, INK) + rect(312, 62, 36, 56, 18, LIGHT) + word(44, 101, 8, 32, '#FFFFFF', 600, 'start') + word(330, 97, 1, 18), own: left(22, 130, S18('alive')) + right(348, 131, Q16('dead')) }),
  'hour spiral': () => { const P = (m) => { const a = (430 - m) / 30 * Math.PI, r = 9 + (184 - m) / 60 * 12; return [300 + r * Math.sin(a), 110 - r * Math.cos(a)]; }; return { bg: stroke('M' + Array.from({ length: 181 }, (_, i) => P(180 - i).map((v) => v.toFixed(1)).join(' ')).join('L'), 3, LIGHT) + B.map((p) => p.dead ? ring(...P(p.m), 5, 2.6, INK, '#FFFFFF') : disc(...P(p.m), 6.3, INK)).join(''), own: stack(R, 22, 103) }; },
};

/* the cards */
const make = (s, { bg, own, plate }) => widget({ ...head(s), tall: true, bg: svg(bg), plate }, own);
const one = (v, n, s, d) => ({ v, n, w: 410, h: 206, m: card(make(s, d), 206) }), show = (v, f, set) => Object.entries(set).map(([n, s]) => one(v, n, s, f(s))), some = (...k) => Object.fromEntries(k.map((n) => [n, S[n]]));
const room = (word) => (r) => [pen(10, r(-2), 'A05', '1376', 'Litter 2 d'), pen(10, r(-1), 'A04', '2457', 'Farrowing 1 h'), pen(10, r(0), 'A03', '3538', word, [], 1), pen(10, r(1), 'A02', '4619', 'Preg 114 d'), pen(211, r(-2), 'B05', '3161', 'Preg 113 d'), pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]), pen(211, r(0), 'B03', '5323', 'Litter 1 d'), pen(211, r(1), 'B02', '6404', 'Litter 3 d')];
const drawer = (n, word) => ({ v: 'PICK in the drawer', n, w: 390, h: 520, m: phone(make(S[n], stairs(S[n])), { tall: true, wait: S[n].due > 0, pens: room(word) }) });
const FOUR = { stairs, 'string of beads': beads, 'a dot for each': dots, ripples };
module.exports = [
  ...Object.entries(FOUR).map(([n, f]) => one('EXPLORED', n, R, f(R))), one('EXPLORED', 'the 114 days', S.tomorrow, dots(S.tomorrow)), ...Object.entries(OTHER).map(([n, f]) => one('EXPLORED', n, R, f())),
  ...show('PICK stairs', stairs, { ...S, ...HARD }), drawer('running', 'Farrowing 3 h'), drawer('late', 'Preg 116 d'), drawer('tomorrow', 'Preg 113 d'),
  ...show('Second string of beads', beads, some('running', 'late', 'tomorrow')), ...show('Third a dot for each', dots, some('running', 'late', 'tomorrow')), ...show('Fourth ripples', ripples, some('running', 'late', 'tomorrow')),
];
