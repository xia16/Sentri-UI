// Breeding, six states, three forms of the picture. Head and facts as in h/set.cjs; only the zone under the head differs (in C the rows name the mating, so the head says something else).
// The fault mended here: in the set the pale green half stands for "time gone by" and for "this one now". Here a mating and the wait are two different things to look at, and the pale green is gone:
// a check = done, a green mark with its number (in C a full bar) = now, gray = not yet, and the only thing that grows is the wait of 24 hours.
const { C, el, css } = require('../parts.cjs');
const G = '#1F4436', T = '#ECEEEC', INK = '#1D2021', Q = '#64696A', PAD = 18, W = 370 - 2 * PAD, F = "'Plus Jakarta Sans', sans-serif", WS = '.08em';
const abs = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c), r2 = (n) => +n.toFixed(2);
const t = (s, x, o = {}) => el('span', { display: 'block', fontSize: s, lineHeight: { 13: '18px', 15: '20px', 17: '22px', 24: '30px' }[s], whiteSpace: 'nowrap', ...o }, x);
const name = (x) => el('h1', { margin: 0, fontSize: 24, lineHeight: '30px', fontWeight: 700, letterSpacing: -.5, wordSpacing: '.04em', whiteSpace: 'nowrap', color: INK }, x), sub = (x) => (String(x).startsWith('<') ? x : t(17, x, { color: Q }));
const chip = (x) => el('span', { display: 'inline-block', padding: '0 9px', borderRadius: 11, background: C.late, color: C.lateInk, fontSize: 15, lineHeight: '22px', fontWeight: 600, whiteSpace: 'nowrap' }, x);
const key = (x) => `<button style="${css({ fontFamily: F, border: 0, margin: 0, cursor: 'pointer', flex: 'none', minWidth: 104, height: 44, padding: '0 18px', borderRadius: 22, background: C.key, color: '#FFFFFF', fontSize: 17, lineHeight: '22px', fontWeight: 600, wordSpacing: WS, whiteSpace: 'nowrap' })}">${x}</button>`;
const left = (a, b) => el('div', { textAlign: 'right' }, t(24, a, { fontWeight: 600, letterSpacing: -.5, wordSpacing: '.02em', color: INK }), t(17, b, { color: Q, marginTop: 2 }));
const two = (a, b) => el('span', { display: 'flex', gap: 8 }, t(17, a, { color: Q }), chip(b));
const out = [], add = (v, n, a, b, right, h, body) => { const H = 16 + 54 + h + 18; out.push({ v, n, w: 370, h: H, m: el('section', { position: 'relative', zIndex: 2, width: 370, height: H, boxSizing: 'border-box', borderRadius: 28, padding: `16px ${PAD}px 18px`, background: '#FFFFFF', color: INK, fontFamily: F, fontVariantNumeric: 'normal', wordSpacing: WS, boxShadow: '0 6px 18px -6px rgba(0,0,0,.38)' },
  el('div', { display: 'flex', justifyContent: 'space-between', alignItems: right.startsWith('<button') ? 'center' : 'flex-start', height: 54 }, el('div', {}, name(a), el('div', { marginTop: 2 }, sub(b))), right), el('div', { position: 'relative', height: h }, body)) }); };

// the six states: words of the head, and for the picture what the 1st is, what the 2nd is, and how much of the 24 hours is gone
const START = key('Start'), STATES = [
  ['first', '1st mating', START, 'now', 'later', 0],
  ['firstLate', two('1st mating', '1 day late'), START, 'now', 'later', 0],
  ['waitStart', '2nd mating', left('23 h', 'Tomorrow 06:10'), 'done', 'later', 1 / 24],
  ['waitEnd', '2nd mating', left('9 h', 'Today 16:10'), 'done', 'later', 15 / 24],
  ['second', '2nd mating, JY001', START, 'done', 'now', 1],
  ['secondLate', two('2nd mating', '5 h late'), START, 'done', 'now', 1]];
const each = (v, h, draw) => STATES.forEach(([n, b, right, one, sec, p]) => add(v, n, 'Breeding', b, right, h, draw(one, sec, p)));
const check = (s, col, w = 2.6) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M5 12.5l4.6 4.6L19 7.6"></path></svg>`;
// one mating as a round mark, the size of today's date in the calendar cards: green with its number when it is up, green with a check when it is done, gray while it is not up yet
const mark = (x, y, R, n, st) => abs({ left: x, top: y, width: R, height: R, borderRadius: R / 2, background: st === 'later' ? T : G, display: 'flex', alignItems: 'center', justifyContent: 'center' }, st === 'done' ? check(R * .6, '#FFFFFF') : t(17, n, { color: st === 'now' ? '#FFFFFF' : Q, fontWeight: 600 }));
const track = (x, y, w, p) => abs({ left: x, top: y, width: w, height: 8, borderRadius: 4, background: T, overflow: 'hidden' }, p ? el('div', { width: Math.max(8, r2(w * p)), height: 8, borderRadius: 4, background: G }) : '');

/* A  Two stops and the way between them, as a parcel or a flight is followed: the stops are the matings, the line is the wait */
{ const R = 40, y = 14, x0 = R - 1, w = W - 2 * x0; each('A  Two stops', y + R, (one, sec, p) => abs({ left: x0, top: y + R / 2 - 4, width: w, height: 8, background: T }, p ? el('div', { width: r2(w * p + (p < 1 ? 4 : 0)), height: 8, borderRadius: p < 1 ? '0 4px 4px 0' : 0, background: G }) : '')
  + mark(0, y, R, '1', one) + mark(W - R, y, R, '2', sec)); }

/* B  Two marks, one of them a ring, as the battery widget shows a device that is charging: the ring round the 2 closes while the hours go by; when it is time the whole mark is green, as in A */
{ const R = 52, y = 14, S = 6, r = (R - S) / 2, len = 2 * Math.PI * r, c = (col, d) => `<circle cx="${R / 2}" cy="${R / 2}" r="${r}" stroke="${col}" stroke-width="${S}"${d ? ` stroke-linecap="round" stroke-dasharray="${d}"` : ''}></circle>`;
  const ring = (x, n, st, p) => (st !== 'later' || !p ? mark(x, y, R, n, st) : abs({ left: x, top: y, width: R, height: R }, `<svg width="${R}" height="${R}" viewBox="0 0 ${R} ${R}" fill="none" aria-hidden="true" style="display:block;transform:rotate(-90deg)">${c(T)}${c(G, `${r2(len * p)} ${r2(len)}`)}</svg>`)
    + abs({ left: x, top: y, width: R, height: R, display: 'flex', alignItems: 'center', justifyContent: 'center' }, t(17, n, { color: Q, fontWeight: 600 })));
  each('B  Ring round the 2', y + R, (one, sec, p) => ring(0, '1', one, 0) + ring(R + 14, '2', sec, p)); }

/* C  Two named rows, as the screen time widget and the piglet card draw them: a full bar means it is time, as on the farrowing and weaning cards. The rows name the matings, so the head does not */
{ const RW = 28, X0 = W - 200, SUB = { first: 'Due today', firstLate: chip('1 day late'), waitStart: 'Next mating', waitEnd: 'Next mating', second: 'Semen JY001', secondLate: two('JY001', '5 h late') };
  STATES.forEach(([n, , right, one, sec, p]) => add('C  Two named rows', n, 'Breeding', SUB[n], right, 14 + 2 * RW - 4, [['1st mating', one, one === 'now' ? 1 : 0], ['2nd mating', sec, p]].map(([l, st, q], i) => { const y = 14 + i * RW, on = st === 'now' || (i === 1 && one === 'done'); return abs({ left: 0, top: y + 2 }, t(15, l, { color: on ? INK : Q, fontWeight: on ? 600 : 400 })) + (st === 'done' ? abs({ left: X0 - 4, top: y }, check(24, G)) : track(X0, y + 8, 200, q)); }).join(''))); }
module.exports = out;
