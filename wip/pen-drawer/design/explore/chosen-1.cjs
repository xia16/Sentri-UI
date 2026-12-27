// THE CHOSEN SET: nine cards, one family. What they say is settled in info/INFO.md, how they are drawn in info/DESIGN.md.
//   node try.cjs explore/chosen.cjs <out>            draws every moment, one row per task
//   require('./chosen.cjs').CARDS.heat.usual         { n, zone, own, o }: widget(o, own) is the card, phone(widget(o, own), { tall: zone, wait: o.wait }) is the drawer
//   .HARD                                            the same for moments that INFO.md does not list: two things true at once, long numbers, days between
// Today is Friday 25 December 2026, 07:10.
const { C, el, widget, card, TASKS, OW } = require('../widget.cjs');
const INK = C.ink, SOFT = C.quiet;

/* ==================== THE GRAMMAR ====================
   KEY      34 bold, the largest thing on the card: the one thing about this animal. 28 on a pale card, on the low card, and where words leave no room for 34.
   UNIT     20 quiet, behind a number: "12 piglets", "8 alive". A finding has no unit, it is dark from end to end: "Helped at birth".
   WORD     17 quiet: over a day ("Expected"), or before a second value ("Counted").
   SECOND   20 dark: what else is true about her. Short: at the right edge, on the row of the key. A sentence, or a third thing: a row of its own under the key.
   TIME     how much time the work has left, always at the right edge: "Last day today", or late in amber. Only on the Pregnancy card, where it is the key itself, at the left.
   AMBER    one plate on a card, its edge on the text column. Overdue: behind the days, never behind the word.
   HEIGHT   by rows: one 132, two 148, three or the window 166. Pregnancy 108. A card of one line 66. */
const ROWS = [0, 66, 82, 100], LOW = 42;      // own heights (card = own height + 66)
const ALONE = 47, TOP = 34, NEXT = 73;        // base lines: a key alone in the middle; a key with rows under it, and the next row
const OVER = 22, DAY = 59;                    // a word, and the day under it

/* ---- words ---- */
const UP = (s) => Math.round(s * 1.038), DOWN = (s) => Math.round(s * .222);   // what Plus Jakarta Sans takes over and under its base line
const word = (size, weight, t, color = INK, o = {}, over = 0) => ({ up: UP(size) + over, html: el('span', { fontSize: size, lineHeight: `${UP(size) + DOWN(size)}px`, fontWeight: weight, letterSpacing: size > 24 ? -1 : size > 17 ? -.5 : -.15, color, whiteSpace: 'nowrap', ...o }, t) });
const after = (gap, w) => ({ ...w, html: el('span', { marginLeft: gap }, w.html) });
const key = (t, size = 34) => word(size, 700, t), unit = (t) => after(7, word(20, 500, t, SOFT)), quiet = (t) => word(17, 500, t, SOFT), second = (t) => word(20, 600, t);
const amber = (t, size = 17) => word(size, 700, t, C.lateInk, { background: C.late, borderRadius: 8, padding: '2px 8px 3px' }, 2);
const amberDays = (t) => word(34, 700, t, C.lateInk, { background: C.late, borderRadius: 8, padding: '0 8px 6px', lineHeight: '35px' }, -4);   // the same plate, close around a key
/* ---- a row of words on one base line: left from the edge of the name, right to the edge ---- */
const side = (ws) => `<div data-pair style="display: flex; align-items: baseline">${ws.map((w) => w.html).join('')}</div>`;
const row = (base, left, right) => el('div', { position: 'absolute', left: 0, top: base - Math.max(...[...left, ...(right || [])].map((w) => w.up)), width: OW, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }, side(left), right ? side(right) : '');
/* ---- the two shapes of a card. right = what stands at the right edge ---- */
const pair = (label, day, [rightLabel, right] = []) => ({ zone: ROWS[1], own: row(OVER, [quiet(label)], rightLabel && [rightLabel]) + row(DAY, [day], right && [right]) });   // a word, and its day under it
const stack = (first, right, under, underRight) => ({ zone: ROWS[under ? 2 : 1], own: under ? row(TOP, first, right) + row(NEXT, under, underRight) : row(ALONE, first, right) });   // the key, and at most one row under it
const time = (o, size) => (o.late ? [amber(o.late, size)] : o.last ? [word(17, 600, `Last day ${o.last}`)] : undefined);
const big = (o) => (o.when ? 28 : 34);

/* ==================== THE NINE TASKS ==================== */
// Heat. What is worked out has a word over it; what somebody saw is one full line.
const heat = (o) => (o.signs ? stack([key(`Signs ${o.signs}`, big(o))]) : pair('Expected', key(o.day, big(o))));

// Return. Her window, drawn: its two dates stand at its two ends, a pointer says where today lies in it. That is what words hide; without the drawing it would be lost.
// With signs the window no longer decides anything: no drawing, the same height, so that the button stays where it is.
// Most likely = days 20 to 22 after mating, the owner has not ruled on it. LIKELY = false takes it out, the rest stays as it is.
const LIKELY = true, ONEDAY = OW / 7, TONES = { due: ['#CDD5D2', '#97A59F'], wait: ['#BDC6C2', '#8F9D97'] };
const bar = ([light, dark]) => el('div', { position: 'absolute', left: 0, top: 47, width: OW, height: 24, borderRadius: 6, overflow: 'hidden', background: light },
  LIKELY ? el('div', { position: 'absolute', left: 2 * ONEDAY, top: 0, width: 3 * ONEDAY, height: 24, background: dark, textAlign: 'center', fontSize: 15, lineHeight: '23px', fontWeight: 600, letterSpacing: -.1, color: INK }, 'Most likely') : '');
const today = (i) => { const x = (i + .5) * ONEDAY, at = i === 0 ? { left: 0 } : i === 6 ? { right: 0 } : { left: x - 40, width: 80, textAlign: 'center' };
  return `<svg width="14" height="8" viewBox="0 0 14 8" style="position:absolute;left:${x - 7}px;top:74px;display:block"><path d="M7 0L14 8H0Z" fill="${INK}"/></svg>` + el('div', { position: 'absolute', top: 80, fontSize: 17, lineHeight: '22px', fontWeight: 700, letterSpacing: -.15, color: INK, ...at }, 'Today'); };
const ends = () => row(TOP, [key('23 Dec', 28)], [key('29 Dec', 28)]) + el('div', { position: 'absolute', left: 0, right: 0, top: TOP - UP(17), textAlign: 'center' }, quiet('Window').html);
const returns = (o) => o.window ? pair('Window', key(o.window, 28)) : { zone: ROWS[3], own: o.signs ? row(ALONE, [key(`Signs ${o.signs}`)]) + row(82, [quiet('Window to 29 Dec')])
  : (o.ends ? row(TOP, [quiet('Window'), after(7, key(`ends ${o.ends}`, 28))]) : ends()) + bar(TONES[o.when ? 'wait' : 'due']) + today(o.now) };

// Breeding. Which mating, and which tube. The number is held against the tube at arm's length: 28, its signs not pushed together, and it starts at the same place in every pen.
const TUBE = 106, put = (base, w) => el('div', { position: 'absolute', left: TUBE, top: base - w.up }, w.html);
const breeding = (o) => { const p = pair('Mating', key(o.n, big(o)), [o.late && amber(o.late, 15), o.old && quiet(`${o.old} used up`)]);
  return o.semen ? { ...p, own: p.own + put(OVER, quiet('Semen')) + put(DAY, word(28, 700, o.semen, INK, { letterSpacing: 0 })) } : p; };

// Pregnancy. The calmest card: low, one quiet row. Loud only when something was found, on the last day, or late.
const pregnancy = (o) => ({ zone: LOW, own: row(31, o.found ? [key(o.found, 28), ...(o.day ? [after(10, quiet(o.day))] : [])] : o.late ? [amber(o.late)] : o.last === 'today' ? [key('Last day today', 28)] : [quiet('Last day'), after(7, second(o.last))], o.found && time(o)) });

// Farrowing, waiting.
const waiting = (o) => (o.over ? pair('Overdue', amberDays(o.over), o.induced && [quiet('Induced'), second(o.induced)]) : pair('Due', key(o.due)));

// Farrowing, running. The number, and how old it is: 24, because she decides on both.
const running = (o) => stack([key(o.n), unit('alive'), ...(o.dead ? [after(16, word(17, 600, `${o.dead} dead`, SOFT))] : [])], o.oxytocin && [quiet('Oxytocin'), after(7, word(17, 600, o.oxytocin))],
  o.open ? [word(24, 700, `${o.open} more`), after(7, quiet('to record'))] : [quiet('Counted'), after(7, word(24, 700, o.counted))]);

// Sow check. One other fact stands at the right; a third thing goes under the key.
const piglets = (n) => [key(n), unit('piglets')];
const sow = (o) => { const first = o.found ? [key(o.found, 28)] : piglets(o.n), other = o.found ? o.n && [second(o.n), after(6, quiet('piglets'))] : o.died && [second(`${o.died} died`)];
  return other && time(o) ? stack(first, time(o), other) : stack(first, time(o) || other || undefined); };

// Piglet processing. The open jobs in the order of their last day: jobs left, days right in one column. "Last day" is said once; the days under it are read after it.
const job = (g, i, base) => { const now = !i || g[i].end === 'today' || g[i].late, says = g.findIndex((x) => x.end) === i, say = (t) => word(17, now ? 600 : 500, t, now ? INK : SOFT);
  return row(base, [i ? say(g[i].jobs) : key(g[i].jobs, g[i].jobs.length > 11 ? 28 : 34)], [g[i].late ? (i ? say(g[i].late) : amber(g[i].late)) : say(says ? `Last day ${g[i].end}` : g[i].end[0].toUpperCase() + g[i].end.slice(1))]); };
const LINES = [[ALONE], [TOP, NEXT], [TOP, 70, 97]];
const processing = (o) => o.weak ? stack([key('Iron'), after(7, second(`for ${o.weak} weak piglets`))]) : o.jobs ? stack([key(o.jobs, big(o))])
  : { zone: ROWS[o.g.length], own: o.g.map((_, i) => job(o.g, i, LINES[o.g.length - 1][i])).join('') };

// Weaning.
const weaning = (o) => stack(piglets(o.n), time(o), o.young ? [second(`${o.young} of them only 17 days old`)] : o.cull && [quiet('Sow'), after(7, second('cull recommended'))]);

/* ==================== THE MOMENTS, as in INFO.md ==================== */
const small = (t) => el('span', { fontSize: 15 }, t);   // the longest name leaves 8 px to a word of 17
const at16 = { when: '16:00' }, iron = { jobs: 'Iron, tails' }, cocci = { jobs: 'Coccidiosis' }, rest = { jobs: 'Castrate, ID' }, id = { jobs: 'ID' };
const SET = {
  heat: ['Heat', heat, TASKS.heat, {
    usual: ['Usual, weaned 5 days', { day: 'Today' }], day4: ['Weaned 4 days', { day: 'Today or tomorrow' }], first: ['Weaned 3 days, first day', { day: 'Tomorrow' }], past: ['Weaned 7 days, nothing seen', { day: '2 days ago' }],
    signs: ['Signs seen yesterday', { signs: 'yesterday' }], signsNow: ['Signs just recorded', { signs: 'today', ...at16 }], done: ['Morning done, nothing seen', { day: 'Today', ...at16 }], gilt: ['Gilt or found empty, no date', { day: 'Any day' }] }],
  return: ['Return', returns, TASKS.return, {
    usual: ['Usual, 3rd of her 7 days', { now: 2 }], first: ['First day, 23 December', { now: 0 }], after: ['After the likely days, 28 December', { now: 5, ends: 'tomorrow' }], last: ['Last day, 29 December', { now: 6, ends: 'today' }],
    signs: ['Signs seen yesterday', { signs: 'yesterday' }], done: ['Morning done', { now: 2, ...at16 }], before: ['Mated 10 December', { window: '28 Dec to 3 Jan', when: 'In 3 days' }] }],
  breeding: ['Breeding', breeding, TASKS.breeding, {
    usual: ['2nd mating, on time', { n: '2nd', semen: 'JY001' }], first: ['1st mating', { n: '1st' }], late: ['2 hours late', { n: '2nd', semen: 'JY001', late: '2 h late' }], lateDay: ['A day late', { n: '2nd', semen: 'JY001', late: '1 day late' }],
    replaced: ['JY001 used up', { n: '2nd', semen: 'JY004', old: 'JY001' }], long: ['Long number', { n: '2nd', semen: 'JY001-0423' }], done: ['1st done at 06:10', { n: '2nd', when: 'Tomorrow 06:10' }] }],
  pregnancy: ['Pregnancy', pregnancy, TASKS.pregnancy, {
    usual: ['Usual, mated 27 November', { last: 'Sunday' }], last: ['Last day', { last: 'today' }], late: ['Late', { late: '2 days late' }], unclear: ['First check was unclear', { found: 'Unclear', day: '3 days ago' }],
    signs: ['Signs in her return window', { found: 'Signs of return', day: '18 Dec' }], early: ['Checked before day 24', { found: 'Too early to be sure' }], unclearNow: ['Unclear just recorded', { found: 'Unclear', day: 'today', when: 'In 3 days' }], before: ['In 4 days', { line: 1, when: 'In 4 days' }] }],
  waiting: ['Farrowing, waiting', waiting, { t: 'Farrowing', b: 'First piglet' }, {
    usual: ['Usual', { due: 'Today' }], tomorrow: ['Tomorrow', { due: 'Tomorrow' }], day115: ['Day 115', { due: 'Yesterday' }], over: ['Day 116', { over: '2 days' }],
    induced: ['Overdue and induced', { over: '3 days', induced: 'Yesterday 14:00' }], before: ['Weeks before', { line: 1, when: 'In 52 days' }] }],
  running: ['Farrowing, running', running, TASKS.farrowing, {
    usual: ['Usual', { n: 8, dead: 1, counted: '12 min ago' }], begun: ['Just begun', { n: 1, counted: 'just now' }], gap: ['A long gap early', { n: 3, counted: '50 min ago' }], end: ['Late in the birth', { n: 14, dead: 2, counted: '50 min ago' }],
    oxytocin: ['Oxytocin given', { n: 9, counted: '1 h 10 min ago', oxytocin: '06:40' }], night: ['Over night', { n: 13, counted: 'yesterday 23:10' }], open: ['Left open', { n: 8, open: 2 }] }],
  sow: ['Sow check', sow, TASKS.sow, {
    usual: ['Usual', { n: 12 }], helped: ['Helped at birth', { found: 'Helped at birth', n: 12 }], born: ['Three stillborn', { found: '3 born dead', n: 11 }], died: ['Lost some since', { n: 10, died: 2 }],
    last: ['Last day', { n: 12, last: 'today' }], late: ['Late', { n: 12, late: '1 day late' }], before: ['Tomorrow', { line: 1, when: 'Tomorrow' }], beforeHelped: ['Tomorrow, helped at birth', { found: 'Helped at birth', when: 'Tomorrow' }] }],
  piglets: ['Piglet processing', processing, TASKS.piglets, {   // the 5 day old litter: castrate and ID end on day 7, that is Sunday (INFO.md says Tuesday, which is right only for the litter of day 3)
    usual: ['Usual, day 3', { g: [{ ...iron, end: 'tomorrow' }, { ...cocci, end: 'Sunday' }, { ...rest, end: 'Tuesday' }] }], some: ['Day 5, three jobs done', { g: [{ ...cocci, end: 'today' }, { ...id, end: 'Sunday' }] }],
    late: ['Day 5, 1 day late', { g: [{ ...iron, late: '1 day late' }, { ...cocci, end: 'today' }, { ...rest, end: 'Sunday' }] }], one: ['Day 6, only ID left', { g: [{ ...id, end: 'tomorrow' }] }],
    weak: ['Two weak piglets without iron', { weak: 2 }], before: ['Tomorrow', { ...iron, when: small('Tomorrow') }] }],
  weaning: ['Weaning', weaning, TASKS.weaning, {
    usual: ['Usual', { n: 12 }], young: ['Three younger ones', { n: 9, young: 3 }], late: ['Late', { n: 12, late: '2 days late' }], cull: ['The sow leaves the herd', { n: 12, cull: 1 }], before: ['In 3 days', { line: 1, when: 'In 3 days' }] }],
};
// not in INFO.md: two things true at once, the longest words, days between
const MORE = {
  return: { middle: ['Middle day, 26 December', { now: 3 }] },
  breeding: { longLate: ['Long number, a day late', { n: '2nd', semen: 'JY001-0423', late: '1 day late' }], replacedLate: ['Used up and late', { n: '2nd', semen: 'JY004', old: 'JY001', late: '1 day late' }] },
  pregnancy: { unclearLate: ['Unclear and late', { found: 'Unclear', day: '5 days ago', late: '2 days late' }] },
  waiting: { two: ['Two days before', { due: 'In 2 days' }], inducedDue: ['Overdue 12 days', { over: '12 days', induced: 'Yesterday 14:00' }] },
  running: { all: ['Oxytocin and two dead', { n: 14, dead: 2, counted: '1 h 10 min ago', oxytocin: '06:40' }] },
  sow: { helpedLate: ['Helped at birth, late', { found: 'Helped at birth', n: 12, late: '1 day late' }], diedLast: ['Lost some, last day', { n: 10, died: 2, last: 'today' }] },
  piglets: { all: ['Day 14, all late', { g: [{ ...iron, late: '10 days late' }, { ...cocci, late: '9 days late' }, { ...rest, late: '7 days late' }] }], pairLast: ['Day 6, castrate and ID', { g: [{ ...rest, end: 'tomorrow' }] }] },
  weaning: { youngLate: ['Late and three younger', { n: 9, young: 3, late: '2 days late' }] },
};
const build = ([, draw, task], moments) => Object.fromEntries(Object.entries(moments).map(([k, [n, o]]) => { const { zone, own } = o.line ? { zone: 0, own: '' } : draw(o);
  return [k, { n, zone, own, o: { ...task, tall: zone, ...(o.when ? { b: undefined, when: o.when, wait: true } : {}) } }]; }));
const CARDS = Object.fromEntries(Object.entries(SET).map(([k, t]) => [k, build(t, t[3])])), HARD = Object.fromEntries(Object.entries(MORE).map(([k, m]) => [k, build(SET[k], m)]));
const rows = (cards, name, add = '') => Object.entries(cards).flatMap(([k, m]) => Object.values(m).map(({ n, zone, own, o }, i) => ({ v: `${name(k)}${add}${i > 3 ? ' (2)' : ''}`, n, w: 410, h: zone + 106, m: card(widget(o, own), zone + 106) })));
module.exports = [...rows(CARDS, (k) => SET[k][0]), ...rows(HARD, (k) => SET[k][0], ', not in INFO.md')];
Object.assign(module.exports, { CARDS, HARD, NAMES: Object.fromEntries(Object.entries(SET).map(([k, t]) => [k, t[0]])) });
