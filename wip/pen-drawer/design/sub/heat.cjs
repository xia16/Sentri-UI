// Heat and Return, two sister tasks with one drawing: a sow is looked at twice a day for 7 days.
// Always the same three facts: when heat is expected, when the next check is, when it ends. The one that counts most stands large; below it, small, the next check on the left and the end on the right.
// Signs seen before, or a missed check, push the expected day out. On the last day the end is the large one and the expected day takes its place.
// Every fact is a quiet word and a strong one, so the eye goes from strong word to strong word.
const { C, css, el, icon, card, phone, widget } = require('../widget.cjs');

/* ---- the cases, today is 25 December. d = day of the 7, half = 0 morning or 1 afternoon, exp = days until heat is expected, sign = when signs were seen, miss = how many checks in a row were missed, wait = when it goes on ---- */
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
  'first day': { t: 'Heat', d: 1, half: 0, exp: 2 },
  'last day, morning': { t: 'Return', d: 7, half: 0, exp: -3 },
  'day 6': { t: 'Heat', d: 6, half: 0, exp: -3 },
  'return, signs': { t: 'Return', d: 5, half: 0, exp: -1, sign: 'yesterday' },
  'return, signs this morning': { t: 'Return', d: 3, half: 1, exp: 1, sign: 'today' },
  'missed this morning': { t: 'Heat', d: 3, half: 1, exp: 0, miss: 1 },
  'two missed': { t: 'Return', d: 2, half: 0, exp: 2, miss: 2 },
  'no expected date': { t: 'Heat', d: 2, half: 0, exp: null },
  'done, signs': { t: 'Heat', d: 3, half: 1, exp: 0, sign: 'today', wait: '16:00' },
  'done, next tomorrow': { t: 'Return', d: 4, half: 2, exp: 0, wait: 'Tomorrow' },
};
const at = (s) => (s.d - 1) * 2 + s.half, lastDay = (s) => s.d === 7, lastCheck = (s) => at(s) === 13;
const when = (n) => n == null ? 'any day' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : n === -1 ? 'yesterday' : `${-n} days ago`;

/* ---- the facts: [quiet word, strong word] ---- */
const expected = (s) => ['Expected', when(s.exp)], endOnTop = (s) => lastDay(s) && !s.sign && !s.miss;
const large = (s) => s.sign ? [s.sign, `Signs of ${s.t.toLowerCase()}`] : endOnTop(s) ? ['', lastCheck(s) ? 'Last check' : 'Last day'] : expected(s);
const missed = (s) => s.miss > 1 ? `${s.miss} checks missed` : '1 check missed';   // short, so the plate never runs under the button
const next = (s) => s.wait || lastCheck(s) ? null : ['Next', s.half ? 'tomorrow' : '16:00'];
const end = (s) => endOnTop(s) ? expected(s) : ['Until', lastDay(s) ? 'today' : `${32 - s.d} Dec`];

/* ---- how a fact is written ---- */
const abs = (o, ...c) => el('div', { position: 'absolute', whiteSpace: 'nowrap', ...o }, ...c);
const fact = (f, o = {}, turn) => { if (!f) return ''; const w = [f[0] && `<span>${f[0]}</span>`, `<b style="font-weight: 600; color: ${C.ink}">${f[1]}</b>`]; return `<span data-pair style="${css({ display: 'flex', gap: 5, fontSize: 16, lineHeight: '22px', letterSpacing: -.1, color: C.quiet, whiteSpace: 'nowrap', ...o })}">${(turn ? w.reverse() : w).join('')}</span>`; };
const late = (t, z) => el('div', { padding: '0 10px 1px', borderRadius: 9, background: C.late, color: C.lateInk, fontSize: z, lineHeight: '29px', fontWeight: 600, letterSpacing: -.4 }, t);
const hero = (s, z) => { const o = { fontSize: z, lineHeight: '28px', letterSpacing: -.5, gap: 6 }; return s.sign ? el('div', { display: 'flex', gap: 9 }, el('i', { margin: '1px 0 0 -1px' }, icon('eye', 27, 2.1, C.ink)), fact(large(s), o, 1)) : s.miss ? late(missed(s), z) : fact(large(s), o); };

/* PICK, words: the large fact, the next check, the end */
const words = (s) => abs({ left: 0, top: 1 }, hero(s, 22)) + abs({ left: 0, top: 35 }, fact(next(s))) + abs({ [endOnTop(s) && !next(s) ? 'left' : 'right']: 0, top: 35 }, fact(end(s)));

/* Second, week: the end is drawn, seven days of two checks each */
const DONE = '#A9AFAE', coming = (s) => s.wait ? '#C5CBC9' : '#DDE1E0';
const tick = (s, i) => i >= at(s) ? i === at(s) && !s.wait ? C.ink : coming(s) : i >= at(s) - (s.miss || 0) ? C.late : DONE;
const week = (s) => abs({ left: 0, top: 1 }, hero(s, 22)) + abs({ left: 0, top: 42, display: 'flex', gap: 6 }, ...Array.from({ length: 7 }, (_, d) => el('span', { display: 'flex', gap: 2 }, ...[0, 1].map((h) => el('i', { width: 15, height: 8, borderRadius: 4, background: tick(s, d * 2 + h) }))))) + abs({ right: 0, top: 35 }, fact(['', lastDay(s) ? 'Today' : `${32 - s.d} Dec`]));

/* Third, ring: the day of the seven, so the end needs no words */
const part = (s, d) => d > s.d ? coming(s) : d === s.d ? s.wait ? DONE : C.ink : s.miss && d === s.d - 1 ? C.late : DONE;
const ring = (s) => { const r = 25.5, all = 2 * Math.PI * r, one = all / 7, gap = 8.5, mid = (top, z, l, o, t) => abs({ left: 0, top, width: 56, textAlign: 'center', fontSize: z, lineHeight: l + 'px', ...o }, t);
  return `<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true" style="position: absolute; left: 0; top: 1px">${Array.from({ length: 7 }, (_, i) => `<circle cx="28" cy="28" r="${r}" fill="none" stroke="${part(s, i + 1)}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(one - gap).toFixed(2)} ${(all - one + gap).toFixed(2)}" stroke-dashoffset="${(-i * one - gap / 2).toFixed(2)}" transform="rotate(-90 28 28)"></circle>`).join('')}</svg>`
    + mid(10, 20, 21, { fontWeight: 600, color: C.ink }, s.d) + mid(31, 13, 15, { color: C.quiet }, 'of 7') + abs({ left: 72, top: s.wait ? 15 : 1 }, hero(s, s.miss ? 18 : 20)) + abs({ left: 72, top: 35 }, s.wait ? '' : fact(next(s) || end(s))); };

const draw = (s, own) => widget(s.wait ? { t: s.t, when: s.wait, wait: true } : { t: s.t, b: 'Check now' }, own(s));
const show = (v, list, own) => Object.entries(list).map(([n, s]) => ({ v, n, w: 410, h: 164, m: card(draw(s, own)) }));
module.exports = [...show('PICK words', { ...MAIN, ...MORE }, words), { v: 'PICK in the drawer', n: 'heat', w: 390, h: 520, m: phone(draw(MAIN.heat, words)) }, ...show('Second week', MAIN, week), ...show('Third ring', MAIN, ring)];
