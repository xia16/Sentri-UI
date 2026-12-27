// Own zone (326 x 58) of the header widget for Breeding, in three looks. The hero is the number of the semen dose: it says which dose to take out of the cool box.
// Second: which mating it is. Third, one at a time and only when it is so: how late she is (amber), or that the batch of her 1st mating is used up.
const { C, el, widget, card, phone, TASKS } = require('../widget.cjs');
// n = which mating, dose = its batch (none = no batch planned), was = batch of the 1st mating that is used up, wait = not due
const STATES = {
  first: { n: 1, dose: 'JY001' }, open: { n: 1 }, second: { n: 2, dose: 'JY001' }, late: { n: 2, dose: 'JY001', late: '2 h late' }, wait: { n: 2, dose: 'JY001', wait: 'Tomorrow 06:10' },
  other: { n: 2, dose: 'JY004', was: 'JY001' }, long: { n: 2, dose: 'JY001-0423' }, 'long-late': { n: 2, dose: 'JY001-0423', late: '11 h late' }, 'long-other': { n: 2, dose: 'JY004-0423', was: 'JY001-0423' },
};
const nth = (s) => ['', '1st', '2nd'][s.n], usedUp = (s) => `${s.was} used up`;
const text = (t, size, lh, o = {}) => el('span', { display: 'block', fontSize: size, lineHeight: lh + 'px', whiteSpace: 'nowrap', color: C.quiet, ...o }, t);
const number = (s, size, lh, o = {}) => text(s.dose || 'Not set', size, lh, { fontWeight: 700, letterSpacing: -size / 32, color: s.dose ? C.ink : C.quiet, ...o });
const amber = (t, h = 26, o = {}) => el('span', { display: 'inline-block', height: h, padding: '0 10px', borderRadius: 9, fontSize: h > 24 ? 16 : 15, lineHeight: h - 1 + 'px', fontWeight: 600, letterSpacing: -.2, whiteSpace: 'nowrap', background: C.late, color: C.lateInk, ...o }, t);
const at = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c);

// PICK: one label, one number; the right end of the number's line is free for the one exception
const pick = (s) => at({ left: 0, top: 2 }, text(`Semen for ${nth(s)} mating`, 16, 20)) + at({ left: 0, top: 24 }, number(s, 32, 36))
  + (s.late ? at({ right: 0, top: 30 }, amber(s.late)) : s.was ? at({ right: 0, top: 39 }, text(usedUp(s), 14, 20)) : '');

// SECOND: a ring of two halves, one for each mating, like Batteries
const ring = (s) => { const r = 23, c = 2 * Math.PI * r, half = c / 2 - 8.5, rest = s.wait ? '#BFC7C4' : '#DCE1DF';
  const arc = (turn, col) => `<circle cx="26" cy="26" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${half} ${c - half}" transform="rotate(${turn + 10.6} 26 26)"></circle>`;
  return at({ left: 0, top: 7, width: 52, height: 52, textAlign: 'center' }, `<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true" style="position: absolute; left: 0; top: 0">${arc(90, s.n > 1 ? '#7C8283' : rest)}${arc(270, rest)}</svg>`, text(nth(s), 15, 51, { position: 'relative', color: C.ink, fontWeight: 700, letterSpacing: -.3 })); };
const second = (s) => ring(s) + at({ left: 66, top: 5 }, text(s.was ? `Semen dose, ${usedUp(s)}` : 'Semen dose', 14, 18), number(s, 28, 34)) + (s.late ? at({ right: 0, top: 27 }, amber(s.late)) : '');

// THIRD: the dose itself with the number on its label, as she holds it in her hand
const tube = (w, s) => `<svg width="${w + 24}" height="46" viewBox="0 0 ${w + 24} 46" aria-hidden="true" style="display: block"><path d="M12 0H${w - 6}C${w + 1} 0 ${w + 1} 16 ${w + 8} 16H${w + 20}Q${w + 24} 16 ${w + 24} 20V26Q${w + 24} 30 ${w + 20} 30H${w + 8}C${w + 1} 30 ${w + 1} 46 ${w - 6} 46H12Q0 46 0 34V12Q0 0 12 0Z" fill="${s.wait ? '#BEC7C3' : '#D5DBD9'}"></path><rect x="8" y="5" width="${w - 18}" height="36" rx="6" fill="#FFFFFF"></rect></svg>`;
const third = (s) => { const w = (s.dose || '').length > 6 ? 180 : 122, more = s.late || s.was, ink = { color: C.ink, fontWeight: 600, letterSpacing: -.2 };
  return at({ left: 0, top: 11 }, tube(w, s), at({ left: 8, top: 5, width: w - 18, textAlign: 'center' }, number(s, 24, 35)))
    + at({ right: 0, top: more ? 9 : 11, textAlign: 'right' }, text(`${nth(s)} mating`, 16, more ? 22 : 45, ink), s.late ? amber(s.late, 24, { marginTop: 4 }) : s.was ? text(usedUp(s), 14, 20, { marginTop: 4 }) : ''); };

const draw = (own, s) => widget(s.wait ? { t: TASKS.breeding.t, when: s.wait, wait: true } : TASKS.breeding, own(s));
const set = (v, own, names) => names.map((n) => ({ v, n, w: 410, h: 164, m: card(draw(own, STATES[n])) }));
const MAIN = ['first', 'open', 'second', 'late', 'wait', 'other'], HARD = ['long', 'long-late', 'long-other'];
module.exports = [
  ...set('PICK one number', pick, MAIN.concat(HARD)),
  { v: 'PICK in the drawer', n: 'second', w: 390, h: 520, m: phone(draw(pick, STATES.second)) },
  ...set('Second, ring', second, MAIN),
  ...set('Third, dose', third, MAIN),
];
