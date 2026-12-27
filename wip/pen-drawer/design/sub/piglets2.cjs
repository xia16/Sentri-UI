// Piglet processing, second round: pictures instead of text. 16 ideas (EXPLORED), four of them finished: a fan with signs (PICK), planes in time, days as dots, rings with signs.
const { C, el, pen, widget, card, phone, TASKS } = require('../widget.cjs');

/* ---- the facts: job, first and last day of age (features/piglet-processing/PRD.md); today is 25 December, so a litter of day 3 was born on the 22nd ---- */
const JOBS = [['Iron', 2, 4], ['Tails', 2, 4], ['Coccidiosis', 3, 5], ['Castrate', 3, 7], ['ID', 3, 7]], TODAY = 25;
const day = (left) => left < 0 ? `${-left} day${left < -1 ? 's' : ''} late` : ['today', 'tomorrow'][left] || `${TODAY + left} Dec`;
const until = (g) => g.left < 0 ? day(g.left) : g.left ? 'until ' + day(g.left) : 'last day today';
const list = (jobs) => jobs.map((j, i) => i && j !== 'ID' ? j.toLowerCase() : j).join(', ');
// open jobs with the same last day go together: { jobs, first, last, left: days to the last day, soon: days to the first day }, the most urgent first
const open = (age, done) => Object.values(JOBS.filter(([j]) => !done.includes(j)).reduce((o, [j, a, z]) => { (o[z] = o[z] || { jobs: [], first: a, last: z, left: z - age, soon: a - age }).jobs.push(j); return o; }, {}));
// g = the groups that can be done today or, when there are none, those that start next (wait)
const litter = (n, age, done = []) => { const all = open(age, done), now = all.filter((g) => g.soon <= 0), soon = Math.min(...all.map((g) => g.soon)), wait = !now.length; return { n, age, done, wait, when: day(soon).replace('t', 'T'), g: wait ? all.filter((g) => g.soon === soon) : now }; };
const FOUR = ['Iron', 'Tails', 'Coccidiosis', 'Castrate'];
const MAIN = [litter('day 3', 3), litter('day 4, last day', 4), litter('day 5, three done', 5, ['Iron', 'Tails', 'Castrate']), litter('day 5, late', 5), litter('day 6, only ID', 6, FOUR), litter('day 2', 2), litter('day 1, not due', 1)];
const HARD = [litter('day 7, nothing done', 7), litter('day 14, nothing done', 14), litter('day 4, iron done', 4, ['Iron']), litter('day 3, iron and tails done', 3, ['Iron', 'Tails']), litter('day 3, ID done', 3, ['ID']), litter('day 9, two late', 9, FOUR.slice(0, 3)), litter('day 2, iron and tails done', 2, ['Iron', 'Tails'])];

/* ---- drawing: everything in the coordinates of the card, 370 x 166 ---- */
const INK = C.ink, MID = '#A8AFAD', PALE = '#E4E8E6', LINE = '#D3D8D6', H = 166;
const svg = (...c) => `<svg width="370" height="${H}" viewBox="0 0 370 ${H}" style="display:block" fill="none" aria-hidden="true">${c.join('')}</svg>`;
// a word: x = its left edge (a = 'l'), right edge ('r') or middle ('c'), y = its middle
const at = (x, y, t, s = 16, o = {}, a = 'l') => el('span', { position: 'absolute', ...(a === 'r' ? { right: 348 - x } : { left: x - 22 }), ...(a === 'c' ? { transform: 'translateX(-50%)' } : {}), top: y - 53 - Math.round(s * .65), fontSize: s, lineHeight: Math.round(s * 1.3) + 'px', color: INK, whiteSpace: 'nowrap', letterSpacing: s > 20 ? -.6 : -.2, fontWeight: 500, ...o }, t);
const b = { fontWeight: 600 }, q = { color: C.quiet, letterSpacing: 0, fontWeight: 400 }, white = { color: '#FFFFFF' }, last = (g) => g.left > 0 ? q : b;
const polar = (cx, cy, r, d) => [cx + r * Math.sin(d * Math.PI / 180), cy - r * Math.cos(d * Math.PI / 180)].map((v) => +v.toFixed(2));
const arc = (cx, cy, r, a, z, col, w) => { const [x, y] = polar(cx, cy, r, a), [X, Y] = polar(cx, cy, r, z); return z - a >= 359.9 ? `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${col}" stroke-width="${w}"/>` : `<path d="M${x} ${y}A${r} ${r} 0 ${z - a > 180 ? 1 : 0} 1 ${X} ${Y}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
const rect = (x, y, w, h, r, col) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col}"/>`, dot = (x, y, r, col, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" ${o}/>`;
// the signs of the five jobs, 24 x 24: needle, tail, drop, blade, tag
const SIGN = {
  Iron: 'M18 2l4 4M17 7l3-3M19 9L8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6',
  Tails: 'M2 16.5c4 2 7.2.4 9-3.2C12.9 9.5 16.4 6.6 19.6 8c3 1.4 2.6 5.8-.8 6.2-3.7.4-5-4.2-2.6-7.4 1.3-1.7 3.2-2.6 5.6-2.8',
  Coccidiosis: 'M12 21.5a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5s-3 3.5-3 5.5a7 7 0 0 0 7 7z',
  Castrate: 'M11 16.6V19a1 1 0 0 1-1 1H2L18.4 3.6a1.5 1.5 0 1 1 3 3l-9.7 9.7a1 1 0 0 1-1.4 0L8 14',
  ID: 'M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4zM7.5 7.45v.1' };
const sign = (j, cx, cy, s, col, w = 2) => `<g transform="translate(${cx - s / 2} ${cy - s / 2}) scale(${s / 24})"><path d="${SIGN[j]}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const TONE = [INK, MID, PALE], ON = [white, {}, {}];

/* ---- PICK, the fan: five jobs in the order of their last day, always in the same place. Dark = cannot wait, gray = open too, amber = late, faint = done, outline = not yet. ---- */
// one part of the fan between two angles; the gap to its neighbours is equally wide from the hub to the rim, the corners are round
const part = (cx, cy, r, R, a, z, gap, k, fill, edge) => { const o = (rr, m) => Math.asin((gap / 2 + m) / rr) * 180 / Math.PI, m = edge ? 1 : k, A = R - m, B = r + m, p = [polar(cx, cy, A, a + o(A, m)), polar(cx, cy, A, z - o(A, m)), polar(cx, cy, B, z - o(B, m)), polar(cx, cy, B, a + o(B, m))]; return `<path d="M${p[0]}A${A} ${A} 0 0 1 ${p[1]}L${p[2]}A${B} ${B} 0 0 0 ${p[3]}Z" fill="${fill}" stroke="${edge || fill}" stroke-width="${m * 2}" stroke-linejoin="round"/>`; };
const look = (l, j) => { const i = l.g.findIndex((g) => g.jobs.includes(j)), g = l.g[i]; return l.done.includes(j) ? ['#F0F3F2', '#B4BBB9'] : i < 0 ? ['none', '#9CA4A2', l.wait ? '#C3CAC8' : LINE] : l.wait ? ['#FFFFFF', INK] : g.left < 0 ? [C.late, C.lateInk] : !i || !g.left ? [INK, '#FFFFFF'] : ['#C6CCCA', INK]; };
const fan = (l) => { const cx = 250, cy = H + 4, R = 108, r = 43, g = l.g[0]; return { bg: svg(...JOBS.map(([j], i) => { const [fill, ink, edge] = look(l, j), a = -90 + i * 36; return part(cx, cy, r, R, a, a + 36, 3, 4, fill, edge) + sign(j, ...polar(cx, cy, 77, a + 18), 26, ink, 2); })), own: at(22, 100, list(g.jobs), 22, b) + at(22, 126, until(g), 16, last(g)) }; };

/* ---- Second, planes: one on the other, each reaching from the left edge of the card to the last day of its jobs; the first day is wider because it holds the words ---- */
const reach = (g) => 130 + 60 * Math.max(0, g.left), shade = (g, i) => g.left < 0 ? C.late : !i || !g.left ? INK : i === 1 ? '#B9C1BF' : '#E9EDEB', onto = (c) => c === INK ? white : {};
const planes = (l) => { const n = l.g.length, top = [[82], [112, 68], [112, 87, 62]][n - 1], x0 = l.wait ? 130 : -20, tx = l.wait ? 146 : 22;
  const plane = (g, i) => el('div', { position: 'absolute', left: x0, top: top[i], width: reach(g) - x0, height: 200, borderRadius: l.wait ? '18px 18px 0 0' : '0 18px 0 0', background: l.wait ? '#FFFFFF' : shade(g, i), boxShadow: `${l.wait ? '' : '0 0 0 1.5px #fff, '}0 0 10px rgba(0,0,0,.14)` });
  const front = (g) => { const c = onto(l.wait ? '' : shade(g, 0)), y = top[0] + (n === 1 ? 32 : 19); return at(tx, y, list(g.jobs), n === 1 && g.left > 0 ? 20 : 17, { ...b, ...c }) + at(tx, y + (n === 1 ? 25 : 20), g.left ? until(g) : 'today', n === 1 ? 16 : 14, c); };
  const behind = (g, i) => { const y = top[i] + (n === 2 ? 22 : 13), x = reach(g); return at(tx, y, list(g.jobs), 15, { ...b, ...onto(l.wait ? '' : shade(g, i)) }) + (x < 280 ? at(x + 11, y, day(g.left), 14, last(g)) : at(Math.min(348, x - 14), y, day(g.left), 14, {}, 'r')); };
  return { bg: l.g.map(plane).reverse().join(''), own: l.g.map((g, i) => i ? behind(g, i) : front(g)).join('') }; };

/* ---- Third, dots: one for each day that is left, the first one is today; a ring is a day on which nothing can be done yet ---- */
const dots = (l) => { const n = l.g.length, r = [19, 15, 13][n - 1], p = r * 2 + 5, Y = (i) => [[106], [84, 128], [75, 108, 141]][n - 1][i], X = (k) => 22 + r + k * p;
  const row = (g, i) => g.left < 0 ? dot(X(0), Y(i), r, C.late) : Array.from({ length: g.left + 1 }, (_, k) => l.wait && k < g.soon ? dot(X(k), Y(i), r - 1, 'none', `stroke="${MID}" stroke-width="2"`) : dot(X(k), Y(i), r, l.wait ? '#FFFFFF' : i && g.left ? '#C6CCCA' : INK)).join('');
  const words = (g, i) => { const x = X(Math.max(0, g.left)) + r + 12; return n === 1 ? at(x, Y(0) - 11, list(g.jobs), 20, b) + at(x, Y(0) + 13, until(g), 15, last(g)) : at(x, Y(i) - 1, list(g.jobs), i ? 16 : 20, i && g.left > 0 ? {} : b) + (i || l.wait ? '' : at(348, Y(0), until(g), 15, last(g), 'r')); };
  return { bg: svg(...l.g.map(row)), own: l.g.map(words).join('') }; };

/* ---- Fourth, rings: one for each open job, the arc is what is left of its days ---- */
const rings = (l) => { const jobs = l.g.flatMap((g, i) => g.jobs.map((j) => ({ j, g, hot: !i || g.left <= 0 }))), n = jobs.length, one = l.g.length === 1, two = n === 2 && !one;
  const R = one ? 34 : 24, Y = one ? 106 : two ? 106 : 93, X = one ? [59, 141] : two ? [49, 229] : n === 3 ? [62, 185, 308] : n === 4 ? [49, 135, 221, 307] : [49, 109, 182, 260, 321];
  const ring = ({ j, g, hot }, k) => { const f = Math.max(0, g.left + 1) / (g.last - g.first + 1); return dot(X[k], Y, R, g.left < 0 ? C.late : 'none', `stroke="${g.left < 0 ? C.late : l.wait ? '#FFFFFF' : PALE}" stroke-width="6"`) + (f && !l.wait ? arc(X[k], Y, R, 0, 360 * f, hot ? INK : MID, 6) : '') + sign(j, X[k], Y, one ? 32 : 26, INK, 2); };
  const words = one ? at(X[n - 1] + 52, Y - 12, list(l.g[0].jobs), 20, b) + at(X[n - 1] + 52, Y + 13, until(l.g[0]), 15, last(l.g[0])) : jobs.map(({ j, g, hot }, k) => two ? at(X[k] + 40, Y - 10, j, 16, b) + at(X[k] + 40, Y + 11, k ? day(g.left) : 'today', 14, last(g)) : at(X[k], 142, j, 14, hot ? b : q, 'c')).join('');
  return { bg: svg(...jobs.map(ring)), own: words }; };

/* ---- the other ideas, only for the usual state (day 3) ---- */
const IDEAS = {
  'Fan with signs': fan, 'Planes in time': planes, 'Days as dots': dots, 'Rings with signs': rings,
  'One huge number': (l) => ({ bg: svg(`<text x="350" y="194" text-anchor="end" font-size="186" font-weight="700" letter-spacing="-8" fill="${INK}">${l.g[0].left + 1}</text>`), own: at(22, 92, list(l.g[0].jobs), 24, b) + at(22, 121, 'days left', 18, q) }),
  'Stack of cards': () => ({ bg: svg(rect(26, 62, 318, 90, 14, PALE), rect(13, 87, 344, 90, 16, MID), rect(-1, 114, 372, 80, 20, INK)), own: at(42, 75, 'Castrate, ID', 14) + at(328, 75, '29 Dec', 14, q, 'r') + at(32, 101, 'Coccidiosis', 15, b) + at(338, 101, '27 Dec', 15, {}, 'r') + at(22, 140, 'Iron, tails', 20, { ...b, ...white }) + at(348, 140, 'until tomorrow', 16, white, 'r') }),
  'Circles of time': () => { const y = 236, R = [126, 189, 315]; return { bg: svg(dot(0, y, R[2], PALE), dot(0, y, R[1], MID), dot(0, y, R[0], INK), `<defs><path id="pc1" d="M0 ${y - 152}A152 152 0 0 1 152 ${y}"/><path id="pc2" d="M0 ${y - 246}A246 246 0 0 1 246 ${y}"/></defs><g font-size="16" font-weight="600" fill="${INK}"><text><textPath href="#pc1" startOffset="58">Coccidiosis</textPath></text><text><textPath href="#pc2" startOffset="212">Castrate, ID</textPath></text></g>`), own: at(22, 131, 'Iron', 17, { ...b, ...white }) + at(22, 151, 'Tails', 17, { ...b, ...white }) }; },
  'Signs, big and small': () => ({ bg: svg(sign('Iron', 55, 97, 62, INK, 2.1), sign('Tails', 134, 97, 62, INK, 2.1), sign('Coccidiosis', 226, 106, 30, C.quiet, 1.8), sign('Castrate', 280, 106, 30, C.quiet, 1.8), sign('ID', 332, 106, 30, C.quiet, 1.8)), own: at(22, 147, 'Iron, tails', 16, b) + at(105, 147, 'until tomorrow', 16, q) }),
  'Three rings': (l) => ({ bg: svg(...l.g.flatMap((g, i) => { const r = 44 - i * 14; return [dot(304, 108, r, 'none', `stroke="${PALE}" stroke-width="11"`), arc(304, 108, r, 0, 360 * (g.left + 1) / (g.last - g.first + 1), i ? MID : INK, 11)]; })), own: l.g.map((g, i) => at(22, 80 + i * 29, list(g.jobs), i ? 16 : 20, i ? {} : b) + at(148, 80 + i * 29, day(g.left), 15, q)).join('') }),
  'Rising levels': (l) => { const w = 370 / 3, f = l.g.map((g) => (l.age - g.first + 1) / (g.last - g.first + 1) * 104); return { bg: svg(...l.g.flatMap((g, i) => [rect(i * w + (i ? 1.5 : 0), 62, w - 1.5, 104, 0, PALE), rect(i * w + (i ? 1.5 : 0), H - f[i], w - 1.5, f[i], 0, i ? MID : INK)])), own: l.g.map((g, i) => at(i * w + (i ? 14 : 22), 79, list(g.jobs), 15, b) + at(i * w + (i ? 14 : 22), 154, day(g.left), 14, ON[i])).join('') }; },
  'Ruler with flags': (l) => { const u = 64, x0 = 22, X = (g) => x0 + (g.left + .7) * u; return { bg: svg(...Array.from({ length: 50 }, (_, k) => { const x = x0 - .3 * u + k * u / 8, big = !(k % 8); return x > 370 ? '' : `<path d="M${x} ${H}V${big ? 142 : 154}" stroke="${big ? C.quiet : MID}" stroke-width="${big ? 2 : 1.5}"/>`; }), dot(x0, 71, 6, INK), ...[[x0, 71], ...l.g.map((g, i) => [X(g), 66 + i * 26])].map(([x, y], i) => `<path d="M${x} ${H}V${y}" stroke="${i > 1 ? MID : INK}" stroke-width="3" stroke-linecap="round"/>`)), own: l.g.map((g, i) => i === 2 ? at(X(g) - 11, 125, list(g.jobs), 16, b, 'r') : at(X(g) + 11, 74 + i * 26, list(g.jobs), i ? 16 : 18, b)).join('') }; },
  'Steps going down': () => { const u = 74, h = 19; return { bg: svg(...[5, 5, 3, 2, 2].map((k, i) => rect(i * u, H - k * h, u + .5, k * h + 1, 0, i ? '#D5DAD8' : INK))), own: at(22, 150, 'Today', 15, white) + at(2 * u + 11, 84, 'Iron, tails', 18, b) + at(3 * u + 11, 119, 'Coccidiosis', 15) + at(348, 150, 'Castrate, ID', 15, {}, 'r') }; },
  'Path of the days': () => { const c = [185, 238, 162], A = (d) => -50 + (d - 2) * 100 / 6; return { bg: svg(arc(...c, -58, 58, LINE, 4), arc(...c, -58, A(3.3), INK, 6), dot(...polar(...c, A(3.3)), 11, INK, 'stroke="#fff" stroke-width="4"'), ...[5, 6, 8].map((d, i) => dot(...polar(...c, A(d)), 7, i ? MID : INK, 'stroke="#fff" stroke-width="3"'))), own: at(185, 102, 'Iron, tails', 18, b, 'c') + at(244, 79, 'Coccidiosis', 15) + at(292, 142, 'Castrate, ID', 15, {}, 'r') }; },
  'Bubbles': () => ({ bg: svg(dot(64, 122, 48, INK), dot(154, 104, 41, INK), dot(237, 122, 43, MID), dot(306, 92, 31, PALE), dot(338, 144, 20, PALE)), own: at(64, 120, 'Iron', 20, { ...b, ...white }, 'c') + at(154, 104, 'Tails', 20, { ...b, ...white }, 'c') + at(237, 121, 'Coccidiosis', 14, b, 'c') + at(306, 92, 'Castrate', 13, {}, 'c') + at(338, 144, 'ID', 14, {}, 'c') }),
  'Week with bars': (l) => ({ bg: svg(dot(34, 74, 13, INK), ...l.g.map((g, i) => rect(-20, 94 + i * 23, 22 + (g.left + 1) * 65 + 14, 19, 6, TONE[i]))), own: [25, 26, 27, 28, 29].map((d, i) => at(34 + i * 65, 74, d, 15, i ? q : { ...b, ...white }, 'c')).join('') + l.g.map((g, i) => at(22, 103.5 + i * 23, list(g.jobs), 14, { ...b, ...ON[i] })).join('') }),
  'Grid of days': (l) => ({ bg: svg(...l.g.flatMap((g, i) => Array.from({ length: 6 }, (_, k) => k + 2).map((d) => rect(152 + (d - 2) * 33, 63 + i * 32, 29, 28, 8, d < g.first || d > g.last ? '#F1F4F2' : d < l.age ? '#F1F4F2' : i ? MID : INK)))), own: l.g.map((g, i) => at(22, 77 + i * 32, list(g.jobs), i ? 16 : 18, i ? {} : b)).join('') }),
};

/* ---- the sheet ---- */
const own = (l, f) => { const p = f(l); return widget({ ...TASKS.piglets, wait: l.wait, when: l.when, tall: true, bg: p.bg }, p.own); };
const draw = (v, f) => (l) => ({ v, n: l.n, w: 410, h: 206, m: card(own(l, f), 206) }), three = [MAIN[0], MAIN[3], MAIN[6]];
const pens = (r) => [pen(10, r(-2), 'A05', '1376', 'Litter 2 d'), pen(10, r(-1), 'A04', '2457', 'Litter 5 d'), pen(10, r(0), 'A03', '3538', 'Litter 3 d', [['fix', 1], ['dose', 1]], 1), pen(10, r(1), 'A02', '4619', 'Litter 3 d'), pen(211, r(-2), 'B05', '3161', 'Preg 113 d'), pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]), pen(211, r(0), 'B03', '5323', 'Farrowing 1 h', [['warn', 0]]), pen(211, r(1), 'B02', '6404', 'Farrowing 3 h')];
module.exports = [...Object.entries(IDEAS).map(([n, f]) => ({ ...draw('EXPLORED', f)(MAIN[0]), n })), ...[...MAIN, ...HARD].map(draw('PICK fan with signs', fan)), { v: 'PICK in the drawer', n: 'day 3', w: 390, h: 520, m: phone(own(MAIN[0], fan), { tall: true, pens }) },
  ...three.map(draw('Second planes in time', planes)), ...three.map(draw('Third days as dots', dots)), ...three.map(draw('Fourth rings with signs', rings))];
