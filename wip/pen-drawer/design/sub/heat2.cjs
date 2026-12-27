// Heat and Return as pictures. Two sister tasks, one drawing: a sow is looked at twice a day for 7 days.
// PICK, the hill: fourteen bars, one for each check. The bars rise towards the day heat is expected; the black one is the check due now, the outlined one is the next.
// Every picture is drawn in the coordinates of the card, 370 x 166, behind the name and the button (bg of widget.cjs).
const { C, el, icon, card, phone, widget, WAIT } = require('../widget.cjs');
const INK = C.ink, Q = C.quiet, G = { b: '#5A6163', c: '#9BA2A1', d: '#C8CECC', e: '#E3E7E5', f: '#F1F3F2' };
const PALE = { past: '#B2B9B7', come: '#CCD3D1', band: '#CAD1CF' };   // the same steps on the pale card, when nothing is due

/* ---- the cases, today is 25 December. d = day of the 7, half = 0 morning or 1 afternoon, exp = days until heat is expected (null: not known), sign = when signs were seen, miss = checks missed in a row, wait = when it goes on ---- */
const MAIN = {
  heat: { t: 'Heat', d: 3, half: 0, exp: 0 },
  return: { t: 'Return', d: 3, half: 0, exp: 1 },
  signs: { t: 'Heat', d: 3, half: 0, exp: 0, sign: 'yesterday' },
  missed: { t: 'Heat', d: 3, half: 0, exp: 0, miss: 1 },
  'last check': { t: 'Heat', d: 7, half: 1, exp: -4 },
  'done, next at 16:00': { t: 'Heat', d: 3, half: 1, exp: 0, wait: '16:00' },
};
const MORE = {
  afternoon: { t: 'Heat', d: 3, half: 1, exp: 0 },
  'first day': { t: 'Return', d: 1, half: 0, exp: 3 },
  'day 6': { t: 'Heat', d: 6, half: 0, exp: -3 },
  'last day, morning': { t: 'Return', d: 7, half: 0, exp: -3 },
  'return, signs': { t: 'Return', d: 5, half: 0, exp: -1, sign: 'yesterday' },
  'signs this morning': { t: 'Return', d: 3, half: 1, exp: 1, sign: 'today' },
  'two missed': { t: 'Return', d: 2, half: 0, exp: 2, miss: 2 },
  'no expected date': { t: 'Heat', d: 2, half: 0, exp: null },
  'done, signs': { t: 'Heat', d: 3, half: 1, exp: 0, sign: 'today', wait: '16:00' },
  'done, next tomorrow': { t: 'Return', d: 5, half: 0, exp: -1, wait: 'Tomorrow' },
};
const MORNING_MISSED = { t: 'Heat', d: 3, half: 1, exp: 0, miss: 1 };
const DAYS = [1, 2, 3, 4, 5, 6, 7], at = (s) => (s.d - 1) * 2 + s.half, last = (s) => at(s) === 13, expDay = (s) => s.d + s.exp, date = (s, d) => 25 - s.d + d;
const when = (n) => n == null ? 'any day' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : n === -1 ? 'yesterday' : `${-n} days ago`;
// what check i of the fourteen is: done, sign, miss, now, next, come
const mark = (s, i) => { const now = at(s), next = s.wait ? now : now + 1; return i === next ? 'next' : i === now ? 'now' : i > now ? 'come' : s.sign && i === now - 1 ? 'sign' : s.miss && i >= now - s.miss ? 'miss' : 'done'; };

/* ---- shapes and words ---- */
const n1 = (n) => +n.toFixed(2), attrs = (o) => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => `${k.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase())}="${typeof v === 'number' ? n1(v) : v}"`).join(' ');
const sheet = (h, ...c) => `<svg width="370" height="${h}" viewBox="0 0 370 ${h}" aria-hidden="true" style="position:absolute;left:0;top:0;display:block;overflow:hidden">${c.flat(9).join('')}</svg>`, svg = (...c) => sheet(166, ...c);
const dot = (cx, cy, r, fill, o = {}) => `<circle ${attrs({ cx, cy, r, fill, ...o })}/>`, ring = (cx, cy, r, stroke, w = 2, fill = 'none') => dot(cx, cy, r - w / 2, fill, { stroke, strokeWidth: w });
const box = (x, y, width, height, rx, fill, o = {}) => `<rect ${attrs({ x, y, width, height, rx, fill, ...o })}/>`, path = (d, o) => `<path ${attrs({ d, fill: 'none', ...o })}/>`;
const eye = (x, y, z, col, w = 2.1) => `<div style="position:absolute;left:${n1(x - z / 2)}px;top:${n1(y - z / 2)}px">${icon('eye', z, w, col)}</div>`;
// one line of words; a = l, m or r: x is its left end, its middle or its right end
const say = (x, y, t, z = 16, { a = 'l', w = 400, col = INK, ...o } = {}) => el('div', { position: 'absolute', top: y, ...(a === 'r' ? { right: 370 - x } : { left: x }), ...(a === 'm' ? { transform: 'translateX(-50%)' } : {}), fontSize: z, lineHeight: Math.round(z * 1.3) + 'px', fontWeight: w, letterSpacing: z > 40 ? -z / 22 : z > 19 ? -.6 : -.15, color: col, whiteSpace: 'nowrap', ...o }, t);
const two = (quiet, strong, col = INK, soft = Q) => `<span data-pair style="display:flex;gap:5px"><span style="color:${soft}">${quiet}</span><b style="font-weight:600;color:${col}">${strong}</b></span>`;
// the line of words under a picture: left what counts most, right the end
const counts = (s, y, z, col, soft) => s.sign ? eye(35, y + z * .65, 25, col) + say(55, y, two('Signs', s.sign, col, soft), z) : s.miss ? say(22, y - 2, s.miss > 1 ? s.miss + ' checks missed' : '1 check missed', z - 1, { w: 600, col: C.lateInk, background: C.late, padding: '2px 9px 3px', borderRadius: 9 }) : last(s) ? say(22, y, 'Last check', z, { w: 600, col }) : say(22, y, two('Expected', when(s.exp), col, soft), z);
const words = (s, y, col, soft, z = 18) => counts(s, y, z, col, soft) + say(348, y + Math.round((z - 16) * .7), two('Until', s.d === 7 ? 'today' : date(s, 7) + ' Dec', col, soft), 16, { a: 'r' });
const big = (s) => say(22, 91, 'Expected', 15, { col: Q }) + say(22, 111, when(s.exp).replace(/^./, (c) => c.toUpperCase()), 26, { w: 600 });
// a picture that stands on a dark ground with the words in it; pale when nothing is due
const GROUND = 124, above = (...c) => sheet(GROUND, ...c), ground = (s) => ({ plate: `linear-gradient(${s.wait ? WAIT : '#FFFFFF'} ${GROUND}px, ${s.wait ? PALE.band : INK} ${GROUND}px)` }), onGround = (s) => s.wait ? words(s, 134, INK, Q) : words(s, 134, '#FFFFFF', C.pale);

/* ================ PICK, the hill ================ */
const BAR = 19.4, NEAR = 3, FAR = (326 - 7 * (2 * BAR + NEAR)) / 6, LOW = 11, TOP = 53;
const barX = (i) => 22 + (i >> 1) * (2 * BAR + NEAR + FAR) + (i % 2) * (BAR + NEAR);
const barH = (s, i) => s.exp == null ? 32 : LOW + (TOP - LOW) * Math.exp(-(((i + .5) / 2 - expDay(s) + .5) ** 2) / 4);   // full height on the expected day, lower with every check away from it
const bar = (s, i) => { const m = mark(s, i), x = barX(i), y = GROUND - barH(s, i), o = m === 'next' ? 1.25 : 0, w = BAR - 2 * o, d = `M${n1(x + o)} ${GROUND + 2 * o}V${n1(y + o + 6)}a6 6 0 0 1 6 -6h${n1(w - 12)}a6 6 0 0 1 6 6V${GROUND + 2 * o}`;
  return path(d, m === 'next' ? { stroke: INK, strokeWidth: 2.5, fill: '#FFFFFF' } : { fill: { now: INK, sign: G.b, miss: C.late, done: s.wait ? PALE.past : G.d, come: s.wait ? PALE.come : G.e }[m] }); };
// the hour of the next check starts at its bar and runs to the right, so it never seems to name the black one; at the end of the week it runs to the left
const hour = (s, i) => { const end = i === 13, over = (end ? [i - 1, i] : [i, i + 1, i + 2]).filter((k) => k < 14); return say(barX(i) + (end ? BAR : 0), GROUND - Math.max(...over.map((k) => barH(s, k))) - 20, '16:00', 14, { a: end ? 'r' : 'l', w: 600 }); };
const hill = (s) => { const i = at(s); return above(DAYS.flatMap((d) => [bar(s, 2 * d - 2), bar(s, 2 * d - 1)])) + (s.wait || s.half ? '' : hour(s, i + 1)) + (s.sign ? eye(barX(i - 1) + BAR / 2, GROUND - barH(s, i - 1) - 11, 20, INK, 2.2) : '') + onGround(s); };

/* ================ Second, the path of the sun: the two checks of today at their hour ================ */
const sunX = (h) => 22 + (h - 5.5) / 13 * 326, sunY = (h) => GROUND - 64 * Math.sin((h - 5.5) / 13 * Math.PI), way = (a, b) => 'M' + Array.from({ length: 49 }, (_, i) => a + (b - a) * i / 48).map((h) => `${n1(sunX(h))} ${n1(sunY(h))}`).join('L');
const sun = (s) => { const g = s.wait ? WAIT : '#FFFFFF', A = 7.17, B = 16, now = s.half && !s.wait ? B : A, at2 = (h, r, f) => f(sunX(h), sunY(h), r), morning = mark(s, s.d * 2 - 2);
  return above(path(way(5.5, 18.5), { stroke: s.wait ? PALE.past : G.d, strokeWidth: 3.5 }), path(way(5.5, now), { stroke: INK, strokeWidth: 3.5 }), dot(sunX(now), sunY(now), s.wait ? 12 : 22, g),
    s.half ? [at2(A, 12, (x, y, r) => dot(x, y, r, g)), at2(A, 8, (x, y, r) => dot(x, y, r, morning === 'miss' ? C.late : INK))] : '', now === B ? '' : [at2(B, 15, (x, y, r) => dot(x, y, r, g)), at2(B, 11, (x, y, r) => ring(x, y, r, INK, 3, '#FFFFFF'))], s.wait ? '' : [dot(sunX(now), sunY(now), 18, INK), dot(sunX(now), sunY(now), 6, '#FFFFFF')])
    + (now === B || s.wait ? '' : say(348, sunY(B) - 19, '16:00', 15, { w: 600, a: 'r' })) + onGround(s); };

/* ================ Third, seven days with two lamps each ================ */
const lamps = (s) => { const w = 38, x = (d) => 22 + (d - 1) * 48, y = [77, 105]; return svg(DAYS.map((d) => { const c = x(d) + w / 2, today = d === s.d, past = d < s.d; return [box(x(d), 58, w, 66, 19, today ? INK : s.wait ? past ? PALE.band : '#EAEEEC' : past ? G.e : G.f), d === expDay(s) && !today ? box(x(d) - 3, 55, w + 6, 72, 22, 'none', { stroke: INK, strokeWidth: 2 }) : '',
  [0, 1].map((h) => { const m = mark(s, d * 2 - 2 + h); return m === 'now' ? dot(c, y[h], 11, '#FFFFFF') : m === 'miss' ? dot(c, y[h], 11, C.late) : m === 'sign' ? dot(c, y[h], 11, INK) : m === 'next' && today ? ring(c, y[h], 11, '#FFFFFF', 2) : dot(c, y[h], 4, past || today ? G.c : G.d); })]; })) + (s.sign ? eye(x((at(s) + 1) >> 1) + w / 2, y[(at(s) - 1) % 2], 15, '#FFFFFF', 2.3) : '') + words(s, 135, INK, Q, 17); };

/* ================ Fourth, the reel of dates ================ */
const reel = (s) => svg([0, 1].map((h) => { const m = mark(s, s.d * 2 - 2 + h), x = 22 + h * 39; return m === 'next' ? box(x + 1, 119, 34, 7, 3.5, '#FFFFFF', { stroke: INK, strokeWidth: 2 }) : box(x, 118, 36, 9, 4.5, m === 'now' ? INK : m === 'miss' ? C.late : m === 'sign' ? G.b : s.wait ? PALE.past : G.d); }))
  + DAYS.filter((d) => d >= s.d).map((d) => say(59 + (d - s.d) * 96, 41, date(s, d), 66, { a: 'm', w: 700, col: d === s.d ? INK : s.wait ? PALE.band : G.d })).join('') + words(s, 136, INK, Q, 17);

/* ================ the other ideas, for the usual state only ================ */
const skyline = (s) => { const w = 41, x = (d) => 22 + (d - 1) * 47.5, h = (d) => 34 + 44 * Math.exp(-((d - expDay(s)) ** 2) / 6), col = (d) => d === s.d ? INK : d < s.d ? G.d : G.e; return svg(DAYS.map((d) => [box(x(d), 166 - h(d), w, h(d) + 20, 11, col(d)), d === s.d ? [dot(x(d) + 13, 104, 5.5, '#FFFFFF'), ring(x(d) + 28, 104, 6, '#FFFFFF')] : ''])) + DAYS.map((d) => say(x(d) + w / 2, 139, date(s, d), 15, { a: 'm', w: 600, col: d === s.d ? '#FFFFFF' : '#4C5355', background: col(d) })).join('') + say(22, 57, two('Expected', when(s.exp)), 17); };
const punch = (s) => svg(DAYS.map((d) => [0, 1].map((h) => { const x = 36 + (d - 1) * 49.6, y = 76 + h * 34, m = mark(s, d * 2 - 2 + h); return m === 'now' ? [dot(x, y, 14, INK), dot(x, y, 5, '#FFFFFF')] : m === 'next' ? ring(x, y, 14, INK, 2.5) : dot(x, y, 12, m === 'done' ? G.c : G.e); }))) + DAYS.map((d) => say(36 + (d - 1) * 49.6, 134, date(s, d), 15, { a: 'm', w: d === s.d ? 700 : 400, col: d === s.d ? INK : Q })).join('');
const dial = (s) => { const cx = 262, cy = 150, r = 76; return svg(dot(cx, cy, 98, G.f), Array.from({ length: 14 }, (_, i) => { const a = (i - at(s)) / 7 * Math.PI - Math.PI / 2, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), m = mark(s, i); return m === 'now' ? dot(x, y, 16, INK) : m === 'next' ? ring(x, y, 11, INK, 2.5, '#FFFFFF') : dot(x, y, 10, m === 'done' ? G.c : G.d); })) + say(cx, 104, s.d, 40, { a: 'm', w: 600, background: G.f }) + big(s); };
const target = (s) => svg([4, 3, 2, 1].map((k) => dot(266, 128, 26 + k * 27, ['', G.d, '#D8DDDB', G.e, G.f][k])), dot(266, 128, 26, INK), dot(266 - s.exp * 27, 128, 9, '#FFFFFF')) + big(s);
const ruler = (s) => { const x0 = 84, st = 76; return svg(Array.from({ length: 36 }, (_, i) => { const u = (i - 12) / 6, x = x0 + u * st, day = i % 6 === 0; return s.d + u < .9 ? '' : box(x - 1, day ? 98 : 110, 2, day ? 28 : 16, 1, day ? INK : G.c); }), box(x0 - 2.5, 64, 5, 62, 2.5, INK), dot(x0, 66, 9, INK)) + DAYS.filter((d) => d > s.d - 1 && d < s.d + 4).map((d) => say(x0 + (d - s.d) * st, 134, date(s, d), 16, { a: 'm', w: d === s.d ? 700 : 400, col: d === s.d ? INK : Q })).join('') + say(x0 + 18, 56, two('Expected', when(s.exp)), 17); };
const halves = (s) => svg(box(0, 62, 206, 104, 0, INK), box(206, 62, 164, 104, 0, G.e)) + say(22, 75, 'Now', 32, { w: 600, col: '#FFFFFF', background: INK }) + say(22, 131, two('Expected', when(s.exp), '#FFFFFF', C.pale), 16, { background: INK }) + say(226, 75, '16:00', 32, { w: 600 }) + say(226, 131, two('Until', '29 Dec'), 16);
const fills = (s) => { const w = 370 * (at(s) + .5) / 14; return svg(box(0, 0, w, 166, 0, G.d), box(w - 4, 0, 4, 166, 0, INK), DAYS.slice(1).map((d) => box(370 / 7 * (d - 1) - 1, 156, 2, 10, 0, d <= s.d ? '#FFFFFF' : G.c))) + say(w + 18, 91, 'Expected', 15, { col: Q }) + say(w + 18, 111, 'Today', 26, { w: 600 }) + say(348, 118, two('Until', '29 Dec'), 16, { a: 'r' }); };
const pad = (s) => svg([4, 3, 2, 1].map((k) => box(206 + k * 14, 66 + k * 6, 98, 120, 13, [0, G.c, '#B2B9B7', G.d, G.e][k], { stroke: '#FFFFFF', strokeWidth: 3 })), box(206, 66, 98, 120, 13, INK)) + say(255, 73, 'Fri', 15, { a: 'm', col: C.pale, background: INK }) + say(255, 88, 25, 52, { a: 'm', w: 600, col: '#FFFFFF', background: INK }) + big(s);
const moon = (r, p, dark, light) => { const k = Math.cos(p * Math.PI) * r; return dot(0, 0, r, light) + path(`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${n1(Math.abs(k))} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z`, { fill: dark }); };
const moons = (s) => svg(DAYS.map((d) => { const off = Math.min(Math.abs(d - expDay(s)), 4), t = d === s.d; return `<g transform="translate(${n1(39 + (d - 1) * 48.7)} 90)${d > expDay(s) ? ' scale(-1 1)' : ''}">${moon(t ? 23 : 17, 1 - off / 4, t ? INK : G.c, G.e)}</g>`; })) + words(s, 135, INK, Q, 17);
const wedge = (cx, cy, r0, r1, a0, a1) => { const p = (r, a) => `${n1(cx + r * Math.cos(a))} ${n1(cy + r * Math.sin(a))}`; return `M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`; };
const fan = (s) => svg(DAYS.map((d) => { const st = Math.PI * .098, a = -Math.PI / 2 + (d - 4.5) * st, t = d === s.d; return path(wedge(185, 226, 96, t ? 172 : 158, a + .012, a + st - .012), { fill: t ? INK : d < s.d ? G.d : G.e }); })) + say(185, 137, two('Day', s.d + ' of 7'), 16, { a: 'm' });
const wave = (s) => { const x = (i) => 33 + i * 23.4, y = (i) => 90 + (i % 2 ? 18 : -18), P = Array.from({ length: 14 }, (_, i) => [x(i), y(i)]); return svg(path('M' + P.map(([a, b], i) => i ? `C${n1(a - 11.7)} ${P[i - 1][1]} ${n1(a - 11.7)} ${b} ${n1(a)} ${b}` : `${a} ${b}`).join(''), { stroke: G.e, strokeWidth: 8 }), P.map(([a, b], i) => { const m = mark(s, i); return m === 'now' ? dot(a, b, 14, INK) : m === 'next' ? ring(a, b, 9, INK, 2.5, '#FFFFFF') : dot(a, b, 7, m === 'done' ? G.c : G.d); })) + words(s, 135, INK, Q, 17); };

/* ---- hand over ---- */
const draw = (s, own) => widget({ t: s.t, ...(s.wait ? { when: s.wait, wait: true } : { b: 'Check now' }), tall: true, ...(own === hill || own === sun ? ground(s) : {}), bg: own(s) }, '');
const show = (v, list, own) => Object.entries(list).map(([n, s]) => ({ v, n, w: 410, h: 206, m: card(draw(s, own), 206) }));
const IDEAS = { 'Hill of checks': hill, 'Path of the sun': sun, 'Seven days, two lamps': lamps, 'Reel of dates': reel, 'Skyline of days': skyline, 'Punch card': punch, 'Dial of beads': dial, 'Target': target, 'Ruler and needle': ruler, 'Two halves of today': halves, 'The card fills up': fills, 'Tear-off pad': pad, Moons: moons, 'Fan of seven': fan, 'Wave of checks': wave };
const few = (odd) => ({ heat: MAIN.heat, ...odd, 'done, next at 16:00': MAIN['done, next at 16:00'] });
module.exports = [...Object.entries(IDEAS).flatMap(([n, f]) => show('EXPLORED', { [n]: MAIN.heat }, f)), ...show('PICK hill of checks', { ...MAIN, ...MORE }, hill),
  ...['heat', 'signs', 'done, next at 16:00'].map((n) => ({ v: 'PICK in the drawer', n, w: 390, h: 520, m: phone(draw(MAIN[n], hill), { tall: true, wait: MAIN[n].wait }) })),
  ...show('Second path of the sun', few({ 'morning missed': MORNING_MISSED }), sun), ...show('Third seven days, two lamps', few({ 'return, missed': { ...MAIN.return, miss: 1 } }), lamps), ...show('Fourth reel of dates', few({ 'last check': MAIN['last check'] }), reel)];
