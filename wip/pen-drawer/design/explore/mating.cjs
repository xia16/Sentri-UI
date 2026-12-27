// Breeding and Pregnancy: the key fact of the card.
// Both are type only. What was drawn (the marks 1st and 2nd, a gray plate for the tube, the span of days up to the last day) said the same as the words beside it and was taken out.
const { C, el, widget, card, TASKS } = require('../widget.cjs');
const INK = C.ink, SOFT = C.quiet;
const LINE = { 15: 20, 17: 22, 20: 26, 24: 30, 28: 36, 34: 42 }, track = (s) => (s > 24 ? -.7 : s > 17 ? -.4 : -.1);
// words on one base line, from the left edge x or from the right edge
const at = (x, y, ...c) => el('div', { position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', display: 'flex', alignItems: 'baseline', gap: 10 }, ...c);
const end = (y, ...c) => el('div', { position: 'absolute', right: 0, top: y, whiteSpace: 'nowrap' }, ...c);
const word = (s, w, x, col = INK, o = {}) => el('span', { fontSize: s, lineHeight: `${LINE[s]}px`, fontWeight: w, letterSpacing: track(s), color: col, ...o }, x);
const big = (s, x) => word(s, 700, x), quiet = (s, x) => word(s, 500, x, SOFT);
const tube = (x) => word(34, 700, x, INK, { letterSpacing: 0 });   // held against the tube and compared sign by sign: the largest size, the signs not pushed together
const late = (x, s = 15) => word(s, 700, x, C.lateInk, { display: 'inline-block', padding: s > 15 ? '1px 9px' : '1px 8px', borderRadius: 8, background: C.late });
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const BREEDING = {
  '2nd mating, on time': { n: '2nd', semen: 'JY001' }, '1st mating': { n: '1st' }, '2 hours late': { n: '2nd', late: '2 h late', semen: 'JY001' }, 'A day late': { n: '2nd', late: '1 day late', semen: 'JY001' },
  'JY001 used up': { n: '2nd', semen: 'JY004', old: 'JY001' }, 'Long number': { n: '2nd', semen: 'JY001-0423' }, 'Long number, a day late': { n: '2nd', semen: 'JY001-0423', late: '1 day late' }, '1st done at 06:10': { n: '2nd', when: 'Tomorrow 06:10' },
};
const PREGNANCY = {
  Usual: { k: 'Last day', v: 'Sunday' }, 'Last day': { k: 'Last day', v: 'today', now: 1 }, Late: { late: '2 days late' }, 'First check was unclear': { found: 'Unclear', v: '3 days ago' },
  'Signs in her return window': { found: 'Signs of return', v: '18 Dec' }, 'Checked before day 24': { found: 'Too early to be sure' }, 'Unclear just recorded': { found: 'Unclear', v: 'today', when: 'In 3 days' }, 'In 4 days': { none: 1, when: 'In 4 days' },
};
/* ---- own zones: [height, what stands in it] ---- */
const TUBE = 92;   // the number always starts here, on every pen
const semen = (o, w) => (!o.old ? w : o.late ? `${o.old} used up` : `${w}, ${o.old} used up`);   // replaced and late at once: the word gives way to the amber one
const breeding = {
  'Breeding 1, mating and tube side by side, 136': [70, (o) => at(0, 8, quiet(15, 'Mating')) + at(0, 28, big(34, o.n)) + (o.semen ? at(TUBE, 8, quiet(15, semen(o, 'Semen'))) + at(TUBE, 28, tube(o.semen)) : '') + (o.late ? end(7, late(o.late)) : '')],
  'Breeding 2, the same in the normal height, words below, 124': [58, (o) => at(0, -4, big(34, o.n)) + at(0, 37, quiet(15, 'mating')) + (o.semen ? at(TUBE, -4, tube(o.semen)) + at(TUBE, 37, quiet(15, semen(o, 'semen'))) : '') + (o.late ? end(36, late(o.late)) : '')],
  'Breeding 3, only the number is large, 132': [66, (o) => o.semen ? at(0, 0, big(20, `${o.n} mating`), o.late ? late(o.late) : '') + at(0, 26, tube(o.semen), quiet(15, semen(o, 'semen'))) : at(0, 0, big(28, `${o.n} mating`))],
};
const pregnancy = {
  'Pregnancy 1, small, loud only when something was found, 100': [34, (o) => o.late ? at(0, 2, late(o.late, 17)) : o.found ? at(0, 0, big(24, o.found), o.v ? quiet(17, o.v) : '') : at(0, 4, o.now ? el('span', { display: 'flex', gap: 5 }, quiet(17, o.k), big(17, o.v)).replace('<span', '<span data-pair') : quiet(17, `${o.k} ${o.v}`))],
  'Pregnancy 2, plain, the size of the other cards, 124': [58, (o) => o.late ? at(0, 12, late(o.late, 28)) : o.found && !o.v ? at(0, 14, big(28, o.found)) : at(0, -4, quiet(17, o.k || o.found)) + at(0, 18, big(28, cap(o.v)))],
};
const cards = (task, versions, states) => Object.entries(versions).flatMap(([v, [height, own]]) => Object.entries(states).map(([n, o], i) => { const tall = o.none ? 0 : height;
  return { v: i < 4 ? v : `${v} (2)`, n, w: 410, h: tall + 106, m: card(widget({ ...task, tall, ...(o.when ? { b: undefined, when: o.when, wait: true } : {}) }, o.none ? '' : own(o)), tall + 106) }; }));
module.exports = [...cards(TASKS.breeding, breeding, BREEDING), ...cards(TASKS.pregnancy, pregnancy, PREGNANCY)];
