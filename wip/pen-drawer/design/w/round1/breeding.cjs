// Breeding: two matings 24 hours apart, on the clean header D. Now is Fri 25 Dec 07:10 (secondLate: 14:00).
// In both versions the visual fills over the 24 hours to the 2nd mating; full = the mating is due. Late is said once, by the chip.
const { G, T, SOFT, INK, Q, el, abs, val, chip, fact, key, big, card } = require('./kit-round1.cjs');
const W = 334, late = (t) => el('div', { marginLeft: 2 }, chip(t)), S = {   // no = the mating to do, p = share of the 24 hours that is over; the chip stands exactly on the edge of its label
  first:      { no: 1, p: 1, right: key('Start'), due: val('Now'), from: 'Today 07:05' },
  firstLate:  { no: 1, p: 1, right: key('Start'), due: late('1 day late'), from: 'Yesterday 07:05' },
  waitStart:  { no: 2, p: 1 / 24, right: big('In 23 h'), due: val('Tomorrow 06:10'), from: 'Today 06:10' },
  waitEnd:    { no: 2, p: 15 / 24, right: big('In 9 h'), due: val('Today 16:10'), from: 'Yesterday 16:10' },
  second:     { no: 2, p: 1, right: key('Start'), due: val('Now'), from: 'Yesterday', semen: 'JY001' },
  secondLate: { no: 2, p: 1, right: key('Start'), due: late('5 h late'), from: 'Yesterday', semen: 'JY001' },
};
const F = (a, b, side) => fact(a, b, side, { gap: 2 });   // 2 px more than on D, so that the chip does not touch the label over it
const out = [], each = (v, h, f) => Object.entries(S).forEach(([n, s]) => out.push({ v, n, w: 370, h, m: card('Breeding', s.right, f(s), h) }));
const nth = (s) => ['', '1st', '2nd'][s.no] + ' mating';
const tick = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M5.5 12.5l4.3 4.3L18.5 8"></path></svg>`;
const mid = { display: 'flex', alignItems: 'center', justifyContent: 'center' };

// 1 Marks (Yazio, Strava): the two matings side by side. Done = a quiet tick; the ring of the one to do closes from the top over the 24 hours. Fact at 18 px from the marks, semen on the right edge
const arc = (p, c) => { const l = 2 * Math.PI * 23; return `<circle cx="26" cy="26" r="23" fill="none" stroke="${c}" stroke-width="6"${p < 1 ? ` stroke-linecap="round" stroke-dasharray="${(l * p).toFixed(2)} ${l.toFixed(2)}" transform="rotate(-90 26 26)"` : ''}></circle>`; };
const disc = (o, ...c) => el('div', { position: 'relative', width: 52, height: 52, flex: 'none', borderRadius: 26, ...o }, ...c);
const mark = (no, s) => no < s.no ? disc({ background: SOFT, ...mid }, tick(32, G)) : disc({}, `<svg width="52" height="52" style="display:block">${arc(1, T)}${no === s.no ? arc(s.p, G) : ''}</svg>`, abs({ inset: 0, ...mid }, el('span', { fontSize: 22, lineHeight: '26px', fontWeight: 700, color: no === s.no ? INK : Q }, String(no))));
each('Marks', 133, (s) => el('div', { position: 'relative', height: 52, marginTop: 8, display: 'flex', gap: 8 }, mark(1, s), mark(2, s), abs({ left: 130, top: 4 }, F(nth(s), s.due)), s.semen ? abs({ right: 0, top: 4 }, F('Semen', s.semen, 'right')) : ''));

// 2 Line (Lyft, Instacart): from what happened to the mating that is due. A tick = done, an open ring = to do. The facts stand under the ends, the empty room between them is even
const end = (x, o, c = '') => abs({ left: x, top: 0, width: 24, height: 24, borderRadius: 12, boxSizing: 'border-box', ...mid, ...o }, c), full = (s) => s.p === 1;
const line = (s) => el('div', { position: 'relative', height: 24 }, abs({ left: 12, top: 9, width: W - 24, height: 6, background: T }), abs({ left: 12, top: 9, width: full(s) ? W - 24 : 12 + (W - 48) * s.p, height: 6, borderRadius: '0 3px 3px 0', background: G }),
  end(0, { background: G }, tick(17, '#FFFFFF')), end(W - 24, { background: '#FFFFFF', border: `3px solid ${full(s) ? G : SOFT}` }));
each('Line', 154, (s) => el('div', { paddingTop: 8 }, line(s), el('div', { display: 'flex', justifyContent: 'space-between', height: 44, marginTop: 8 }, F(s.no === 1 ? 'In heat since' : '1st mating', s.from), s.semen ? F('Semen', s.semen) : '', F(nth(s), s.due, 'right'))));
module.exports = out;
