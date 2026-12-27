// Breeding as a widget with a picture (second round). All drawings are 370 x 166 (tall) and use card coordinates: x and y from the top left corner of the card.
// True numbers only: which mating, the number of the semen batch, whole hours since the 1st mating (the 2nd is due after 24 h), and a batch that is used up.
const W = require('../widget.cjs'), { C, el, widget, card, phone, TASKS } = W;
const K = C.map, G1 = '#EDF0EE', G2 = '#D3DAD6', PALE = '#BCC5C1', A = C.late, AI = C.lateInk;
const S = {
  first: { n: 1, dose: 'JY001', h: 0 }, open: { n: 1, h: 0 }, second: { n: 2, dose: 'JY001', h: 24 }, late: { n: 2, dose: 'JY001', h: 26 }, wait: { n: 2, dose: 'JY001', h: 1, wait: 'Tomorrow 06:10' },
  other: { n: 2, dose: 'JY004', was: 'JY001', h: 24 }, long: { n: 2, dose: 'JY001-0423', h: 24 }, 'long-late': { n: 2, dose: 'JY004-0423', was: 'JY001-0423', h: 35 },
};
const nth = (s) => ['', '1st', '2nd'][s.n], late = (s) => Math.max(0, s.h - 24), isLong = (s) => (s.dose || '').length > 6;

/* ---- words and shapes ---- */
const svg = (c) => `<svg width="370" height="166" viewBox="0 0 370 166" aria-hidden="true" style="display: block">${c}</svg>`;
const T = (x, y, t, size, o = {}) => el('span', { position: 'absolute', left: x - 22, top: y - 53, fontSize: size, lineHeight: Math.round(size * 1.2) + 'px', whiteSpace: 'nowrap', color: C.ink, fontWeight: 600, letterSpacing: -size / 36, ...o }, t);
const TR = (x, y, t, size, o) => T(x, y, t, size, { left: 'auto', right: 348 - x, ...o }), TC = (x, y, t, size, o) => T(x, y, t, size, { transform: 'translateX(-50%)', ...o });   // right end at x; middle at x
const quiet = { color: C.quiet, fontWeight: 500, letterSpacing: 0 }, bold = { fontWeight: 700 }, on = (bg, color = '#FFFFFF') => ({ background: bg, color });
const amber = (x, y, t) => T(x, y, t, 15, { ...on(A, AI), lineHeight: '23px', padding: '0 8px', borderRadius: 8, letterSpacing: -.2 });
const number = (s, x, y, size, small) => T(x, y + (isLong(s) ? (size - small) * .6 : 0), s.dose || 'Not set', isLong(s) ? small : size, { ...bold, color: s.dose ? C.ink : C.quiet });
const circle = (x, y, r, fill, more = '') => `<circle cx="${+x.toFixed(1)}" cy="${+y.toFixed(1)}" r="${+r.toFixed(2)}" fill="${fill}" ${more}></circle>`;
const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${+w.toFixed(2)}" height="${+h.toFixed(2)}" rx="${+r.toFixed(2)}" fill="${fill}" ${more}></rect>`;
const hour = (s, i) => i >= 24 ? A : i < s.h ? K : s.wait ? PALE : G2;   // colour of hour i: late, passed, still to come

/* ---- PICK, the trail: one dot for every hour since the 1st mating; the dots grow and run into the mating that is due ---- */
const CURVE = [[25, 146], [118, 154], [208, 163], [257, 132]];
const point = (t) => [0, 1].map((k) => (1 - t) ** 3 * CURVE[0][k] + 3 * (1 - t) ** 2 * t * CURVE[1][k] + 3 * (1 - t) * t * t * CURVE[2][k] + t ** 3 * CURVE[3][k]);
const dots = (n) => {   // n growing dots along the curve, the same air between every two
  const q = Array.from({ length: 1201 }, (_, i) => point(i / 1200)), len = [0]; q.slice(1).forEach((p, i) => len.push(len[i] + Math.hypot(p[0] - q[i][0], p[1] - q[i][1])));
  const all = len[1200], r = Array.from({ length: n }, (_, i) => 2.1 + 4.5 * (i / (n - 1)) ** 1.25), sum = 2 * r.reduce((a, b) => a + b) - r[0] - r[n - 1], f = Math.min(1, (all - 2 * (n - 1)) / sum), air = (all - sum * f) / (n - 1);
  let at = 0; return r.map((v, i) => { if (i) at += (r[i - 1] + v) * f + air; return [...q[Math.max(0, len.findIndex((l) => l >= Math.min(at, all) - .01))], v * f]; });
};
const trail = (s) => { const x = 315, y = 111, r = 46, l = late(s);
  return { bg: svg((s.n > 1 ? dots(Math.max(24, s.h)).map(([a, b, c], i) => circle(a, b, c, hour(s, i))).join('') : '') + (s.wait ? circle(x, y, r - 2, 'none', `stroke="${PALE}" stroke-width="4"`) : circle(x, y, r, l ? A : K))),
    own: number(s, 22, 55, 44, 36) + T(22, 107, s.was ? `${s.was} used up` : 'Semen', 16, quiet) + (s.n > 1 ? TR(240, 107, `${s.h} h`, 16) : '')
      + (l ? TC(x, 84, nth(s), 28, { ...bold, ...on(A, AI) }) + TC(x, 116, `${l} h late`, 15, on(A, AI)) : TC(x, 93, nth(s), 28, { ...bold, ...(s.wait ? {} : on(K)) })) }; };

/* ---- SECOND, two discs: the 1st and the 2nd mating; the one that is due stands in front and carries its dose ---- */
const discs = (s) => { const X = [102, 268], y = 152, r = 94, i = s.n - 1, x = X[i], l = late(s), f = l ? A : s.wait ? '#F6F8F6' : K, ink = l ? AI : s.wait ? C.ink : '#FFFFFF', back = s.wait ? PALE : i ? G2 : G1, word = i ? 86 : 284;
  return { bg: svg(circle(X[1 - i], y, r, back) + circle(x, y, r + 6, s.wait ? W.WAIT : '#FFFFFF') + circle(x, y, r, f)),
    own: TC(x, 75, l ? `2nd, ${l} h late` : nth(s), 17, on(f, ink)) + TC(x, isLong(s) ? 108 : 99, s.dose || 'Not set', isLong(s) ? 27 : 42, { ...bold, ...on(f, ink) }) + TC(word, s.was ? 90 : 108, i ? '1st' : '2nd', 18, { background: back }) + (s.was ? [s.was, 'used up'].map((t, j) => TC(word, 115 + j * 19, t, 14, { background: back, fontWeight: 500, letterSpacing: 0 })).join('') : '') }; };

/* ---- THIRD, the ramp: a bar for every hour, as high as the time that has passed ---- */
const ramp = (s) => { const n = Math.max(24, s.h), w = 326 / n * .66, l = late(s);
  return { bg: svg(Array.from({ length: n }, (_, i) => { const h = 7 + (i + 1) * 95 / n; return rect(22 + i * (326 - w) / (n - 1), 166 - h, w, h + 10, w / 2, hour(s, i)); }).join('')),
    own: number(s, 22, 53, 44, 32) + (l ? amber(20, 102, `${nth(s)}, ${l} h late`) : T(22, 104, `${nth(s)} mating`, 16, quiet)) }; };

/* ---- FOURTH, the dose: the tube she takes out of the cool box, with its label ---- */
const dose = (s) => { const f = s.wait ? 'none' : K, line = s.wait ? 'stroke="#7F8986" stroke-width="3" stroke-linejoin="round"' : '', l = late(s);
  return { bg: svg(`<path d="M-20 62H226C246 62 246 88 264 91L332 102.500V119.500L264 131C246 134 246 160 226 160H-20Z" fill="${f}" ${line}></path>` + rect(338, 98, 18, 26, 6, l ? A : f, l ? '' : line) + rect(-20, 74, 242, 74, 9, '#FFFFFF')),
    own: number(s, 22, 74, 40, 34) + T(22, 123, `${nth(s)} mating`, 15, quiet) + (l ? amber(124, 120.5, `${l} h late`) : '') }; };

/* ---- the other ideas, each once ---- */
const upright = (x, w, top, tip, f) => { const m = x + w / 2; return `<path d="M${m - tip * .7} ${top}h${tip * 1.4}l${tip * .5} ${tip * 1.8}h${-tip * 2.4}z" fill="${f}"></path>` + rect(x, top + tip * 1.8 + 4, w, 140, w / 7, f); };
const FONT5 = { J: '00111,00010,00010,00010,00010,10010,01100', Y: '10001,10001,01010,00100,00100,00100,00100', 0: '01110,10001,10001,10001,10001,10001,01110', 1: '00100,01100,00100,00100,00100,00100,01110' };
const clock = (cx, f, h) => circle(cx, 110, 46, f) + Array.from({ length: 12 }, (_, i) => `<path d="M${cx} 69v${i % 3 ? 4 : 8}" stroke="${h}" stroke-width="2" transform="rotate(${i * 30} ${cx} 110)"></path>`).join('') + `<path d="M${cx} 110V87" stroke="${h}" stroke-width="6" stroke-linecap="round" transform="rotate(215 ${cx} 110)"></path><path d="M${cx} 110V75" stroke="${h}" stroke-width="3.5" stroke-linecap="round" transform="rotate(60 ${cx} 110)"></path>` + circle(cx, 110, 4.5, h);
const block = (x, y, w, h, r, f, more = '') => `<div style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; height: ${h}px; border-radius: ${r}px; background: ${f}; ${more}"></div>`;
const MORE = {
  'cool box': () => ({ bg: svg(upright(22, 116, 60, 13, K) + rect(22, 104, 116, 42, 0, '#FFFFFF') + [152, 222, 292].map((x) => upright(x, 56, 92, 8, G2)).join('')), own: TC(80, 106, 'JY001', 31, bold) + ['JY002', 'JY003', 'JY004'].map((t, i) => TC(180 + i * 70, 131, t, 14, { background: G2 })).join('') + TR(348, 62, '2nd mating', 16, quiet) }),
  'day ring': () => ({ bg: svg(circle(285, 152, 66, 'none', `stroke="${K}" stroke-width="24"`)), own: TC(285, 120, '24 h', 25, bold) + T(22, 74, 'JY001', 44, bold) + T(22, 126, '2nd mating', 16, quiet) }),
  'dot board': () => { const lit = new Set(); 'JY001'.split('').forEach((c, k) => FONT5[c].split(',').forEach((r, j) => r.split('').forEach((b, i) => +b && lit.add(`${3 + k * 7 + i},${j + 1}`)))); let d = ''; for (let y = 0; y < 10; y++) for (let x = 0; x < 40; x++) d += lit.has(`${x},${y}`) ? circle(4.6 + x * 9.25, 86 + y * 9.25, 4.3, K) : circle(4.6 + x * 9.25, 86 + y * 9.25, 2.8, G2); return { bg: svg(d), own: T(22, 53, 'Semen, 2nd mating', 16, quiet) }; },
  'split flaps': () => ({ bg: svg('JY001'.split('').map((_, i) => rect(22 + i * 54, 68, 49, 76, 9, K)).join('')), own: 'JY001'.split('').map((c, i) => TC(46.5 + i * 54, 75, c, 52, on(K))).join('') + 'JY001'.split('').map((_, i) => block(i * 54, 52, 49, 2, 0, '#FFFFFF')).join('') + TR(348, 80, '2nd', 22, bold) + TR(348, 108, '24 h', 16, quiet) }),
  'filled up': () => ({ bg: block(0, 60, 370, 120, 0, K) + `<div style="position: absolute; inset: 0">${svg([1, 2, 3, 4, 5].map((i) => `<path d="M${i === 2 || i === 4 ? 340 : 352} ${60 + i * 17.700}H370" stroke="#FFFFFF" stroke-width="2"></path>`).join(''))}</div>`, own: T(22, 74, 'JY001', 52, { ...bold, ...on(K) }) + T(22, 134, '2nd mating', 16, on(K)) + TR(330, 66, '24 h', 16, on(K)) }),
  'two days': () => { const x = (h) => 64 + h * 12.7; return { bg: svg([0, 6, 12, 18].map((h) => `<path d="M${x(h)} 78V166" stroke="${G2}" stroke-width="1.5"></path>`).join('') + rect(x(7.2), 82, 96, 34, 9, G2) + rect(x(7.2), 122, 96, 34, 9, K)), own: [0, 6, 12, 18].map((h) => T(x(h) - 2, 57, `${h}:00`, 13, quiet)).join('') + T(22, 89, 'Thu', 16, quiet) + T(22, 129, 'Fri', 16) + T(x(7.2) + 12, 88, 'JY001', 18, { background: G2 }) + T(x(7.2) + 12, 128, 'JY001', 18, { ...bold, ...on(K) }) }; },
  'big two': () => ({ bg: `<div style="position: absolute; left: 14px; top: 34px; font-size: 196px; line-height: 196px; font-weight: 700; color: ${K}">2</div>`, own: T(150, 66, 'Semen', 16, quiet) + T(148, 86, 'JY001', 48, bold) }),
  'card stack': () => ({ bg: block(28, 58, 314, 90, 18, G2) + block(12, 88, 346, 110, 22, K, 'box-shadow: 0 0 0 5px #FFFFFF'), own: T(46, 63, '1st', 14, { background: G2 }) + TR(324, 63, 'JY001', 14, { background: G2 }) + T(30, 101, 'JY001', 42, { ...bold, ...on(K) }) + TR(340, 112, '2nd', 24, { ...bold, ...on(K) }) }),
  'punched card': () => ({ bg: '', own: block(158, 14, 78, 78, 39, C.ground, 'box-shadow: inset 0 5px 7px rgba(0,0,0,.5)') + block(248, 14, 78, 78, 39, 'transparent', `box-sizing: border-box; border: 3px dashed ${C.ink}`) + TC(309, 91, '2nd', 24, bold) + T(22, 72, 'JY001', 42, bold) + T(22, 122, 'Semen', 16, quiet) }),
  'same hour': () => ({ bg: svg(clock(68, G1, '#8B9491') + clock(170, K, '#FFFFFF')), own: T(234, 84, 'JY001', 38, bold) + T(236, 64, '2nd mating', 16, quiet) }),
  'dial': () => ({ bg: svg(Array.from({ length: 37 }, (_, i) => `<path d="M${185 + (i - 24) * 13} ${i % 6 ? 134 : 122}V166" stroke="${i < 24 ? K : G2}" stroke-width="${i % 6 ? 2 : 3}"></path>`).join('') + `<path d="M185 104V170" stroke="${K}" stroke-width="9" stroke-linecap="round"></path>`), own: T(22, 55, 'JY001', 40, bold) + T(200, 96, '24 h', 24, bold) + TR(348, 64, '2nd mating', 16, quiet) }),
};

/* ---- what the sheets and the canvas take ---- */
const draw = (own, s) => { const d = own(s); return widget({ ...(s.wait ? { t: TASKS.breeding.t, when: s.wait, wait: true } : TASKS.breeding), tall: true, bg: d.bg }, d.own); };
const one = (v, n, own, s) => ({ v, n, w: 410, h: 206, m: card(draw(own, s), 206) }), set = (v, own, names) => names.map((n) => one(v, n, own, S[n]));
module.exports = [
  ...Object.entries({ 'hour trail': trail, 'two discs': discs, 'hour ramp': ramp, 'the dose': dose, ...MORE }).map(([n, own]) => one('EXPLORED', n, own, S.second)),
  ...set('PICK hour trail', trail, Object.keys(S)),
  { v: 'PICK in the drawer', n: 'second', w: 390, h: 520, m: phone(draw(trail, S.second), { tall: true }) },
  ...set('Second two discs', discs, ['second', 'late', 'other', 'wait']), ...set('Third hour ramp', ramp, ['second', 'late', 'wait']), ...set('Fourth the dose', dose, ['second', 'late', 'wait']),
];
