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
   HEIGHT   by rows: one 132, two 148, three or the window 166. Piglet processing never under 148 while due. Pregnancy 108. A card of one line 66.
   NAME     24, so that the key wins (30 on the older pages). */
const ROWS = [0, 66, 82, 100], LOW = 42;      // own heights (card = own height + 66)
const ALONE = 47, TOP = 34, NEXT = 73;        // base lines: a key alone in the middle; a key with rows under it, and the next row
const OVER = 22, DAY = 59;                    // a word, and the day under it

/* ---- words ---- */
const UP = (s) => Math.round(s * 1.038), DOWN = (s) => Math.round(s * .222);   // what Plus Jakarta Sans takes over and under its base line
const word = (size, weight, t, color = INK, o = {}, over = 0) => ({ up: UP(size) + over, html: el('span', { fontSize: size, lineHeight: `${UP(size) + DOWN(size)}px`, fontWeight: weight, letterSpacing: size > 24 ? -1 : size > 17 ? -.5 : -.15, color, whiteSpace: 'nowrap', ...o }, t) });
const after = (gap, w) => ({ ...w, html: el('span', { marginLeft: gap }, w.html) });
const key = (t, size = 34) => word(size, 700, t), unit = (t) => after(7, word(20, 500, t, SOFT)), quiet = (t) => word(17, 500, t, SOFT), second = (t) => word(20, 600, t);
const amber = (t, size = 17) => word(size, 700, t, C.lateInk, { background: C.late, borderRadius: 8, padding: '2px 8px 3px' }, 2);
const amberDays = (t) => word(28, 700, t, C.lateInk, { background: C.late, borderRadius: 8, padding: '0 8px 5px', lineHeight: '29px' }, -3);   // the same plate, close around a key
/* ---- a row of words on one base line: left from the edge of the name, right to the edge ---- */
const side = (ws) => `<div data-pair style="display: flex; align-items: baseline">${ws.map((w) => w.html).join('')}</div>`;
const row = (base, left, right) => el('div', { position: 'absolute', left: 0, top: base - Math.max(...[...left, ...(right || [])].map((w) => w.up)), width: OW, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }, side(left), right ? side(right) : '');
/* ---- the two shapes of a card. right = what stands at the right edge ---- */
const pair = (label, day, [rightLabel, right] = []) => ({ zone: ROWS[1], own: row(OVER, [quiet(label)], rightLabel ? [rightLabel] : undefined) + row(DAY, [day], right && [right]) });   // a word, and its day under it
const stack = (first, right, under, underRight) => ({ zone: ROWS[under ? 2 : 1], own: under ? row(TOP, first, right) + row(NEXT, under, underRight) : row(ALONE, first, right) });   // the key, and at most one row under it
const time = (o, size) => (o.late ? [amber(o.late, size)] : o.last ? [word(17, 600, `Last day ${o.last}`)] : undefined);
const big = (o) => (o.when ? 28 : 34);

/* ==================== THE NINE TASKS ==================== */
// Heat. What is worked out has a word over it; what somebody saw is one full line.
const heat = (o) => (o.signs ? stack([key(`Signs ${o.signs}`, big(o))]) : pair('Expected', key(o.day, big(o))));

// Return. Her window, drawn: its two dates stand at its two ends, a pointer says where today lies in it. That is what words hide; without the drawing it would be lost.
// With signs the window no longer decides anything: no drawing, the same height, so that the button stays where it is.
// Most likely = days 20 to 22 after mating, the owner has not ruled on it. LIKELY = false takes it out, the rest stays as it is.
const LOOK = process.env.RETURN_LOOK || 'line', LIKELY = /usual|likely/.test(LOOK), ONEDAY = OW / 7, TONES = { due: ['#CDD5D2', '#97A59F'], wait: ['#BDC6C2', '#8F9D97'] };
const line = ([light]) => el('div', { position: 'absolute', left: 0, top: 43, width: OW, height: 8, borderRadius: 4, background: light });
const bar = ([light, dark]) => !LIKELY ? line([light, dark]) : el('div', { position: 'absolute', left: 0, top: 44, width: OW, height: 24, borderRadius: 6, overflow: 'hidden', background: light },
  LIKELY ? el('div', { position: 'absolute', left: 2 * ONEDAY, top: 0, width: 3 * ONEDAY, height: 24, background: dark, textAlign: 'center', fontSize: 15, lineHeight: '23px', fontWeight: 600, letterSpacing: -.1, color: INK }, LOOK === 'usual' ? 'Usual days' : 'Most likely') : '');
const today = (i) => { const x = (i + .5) * ONEDAY, at = i === 0 ? { left: 0 } : i === 6 ? { right: 0 } : { left: x - 40, width: 80, textAlign: 'center' };
  return `<svg width="14" height="8" viewBox="0 0 14 8" style="position:absolute;left:${x - 7}px;top:${LIKELY ? 71 : 54}px;display:block"><path d="M7 0L14 8H0Z" fill="${INK}"/></svg>` + el('div', { position: 'absolute', top: LIKELY ? 77 : 60, fontSize: 20, lineHeight: '26px', fontWeight: 700, letterSpacing: -.5, color: INK, ...at }, 'Today'); };
// inlaid: seven days, one mark each; the word Today stands in the place of its own mark. The same height as the other cards.
const INLAID = LOOK === 'inlaid' || LOOK === 'inlaidline', WORD = 56, GAP = LOOK === 'inlaid' ? 6 : 0;
const inlaid = (i, tone) => el('div', { position: 'absolute', left: 0, top: 40, width: OW, height: 26, display: 'flex', alignItems: 'center', gap: GAP }, [0, 1, 2, 3, 4, 5, 6].map((d) => (d === i ? el('div', { width: WORD, margin: i === 0 ? '0 4px 0 0' : i === 6 ? '0 0 0 4px' : '0 4px', fontSize: 20, lineHeight: '26px', fontWeight: 700, letterSpacing: -.5, color: INK, textAlign: i === 0 ? 'left' : i === 6 ? 'right' : 'center' }, 'Today')
  : el('div', { flex: 1, height: 8, borderRadius: GAP ? 4 : `${d === 0 || d === i + 1 ? 4 : 0}px ${d === 6 || d === i - 1 ? 4 : 0}px ${d === 6 || d === i - 1 ? 4 : 0}px ${d === 0 || d === i + 1 ? 4 : 0}px`, background: tone }, ''))).join(''));
const ends = () => row(31, [word(24, 600, '23 Dec')], [word(24, 600, '29 Dec')]) + el('div', { position: 'absolute', left: 0, right: 0, top: 31 - UP(17), textAlign: 'center' }, quiet('Window').html);
const returns = (o) => o.window ? pair('Window', key(o.window, 28)) : { zone: ROWS[INLAID && !o.signs ? 1 : INLAID ? 2 : LIKELY ? 3 : 2], own: o.signs ? row(LIKELY ? ALONE : TOP, [key(`Signs ${o.signs}`)]) + row(LIKELY ? 86 : NEXT, [quiet('Window'), after(7, second(o.ends ? `ends ${o.ends}` : 'to 29 Dec'))])
  : (o.ends ? row(31, [quiet('Window'), after(7, key(`ends ${o.ends}`, 24))], [quiet('29 Dec')]) : ends()) + (INLAID ? inlaid(o.now, o.when ? '#A9B5B0' : '#B9C5C0') : bar(TONES[o.when ? 'wait' : 'due']) + today(o.now)) };

// Breeding. Which mating, and which tube. The number is held against the tube at arm's length: 28, its signs not pushed together, and it starts at the same place in every pen.
const TUBE = 106, put = (base, w) => el('div', { position: 'absolute', left: TUBE, top: base - w.up }, w.html);
const PHRASE = process.env.BREEDING_LOOK === 'phrase';
const breeding = (o) => { if (PHRASE) return stack([key(`${o.n} mating`, big(o))], o.late && [amber(o.late)], o.semen && [quiet('Semen'), after(8, word(24, 600, o.semen, INK, { letterSpacing: 0 }))], o.old && [quiet(`${o.old} used up`)]);
   const crowded = o.old || (o.semen || '').length > 6, p = pair(o.when ? 'Mating' : 'Mating due', key(o.n, big(o)), crowded ? [o.late && amber(o.late, 15), o.old && quiet(`${o.old} used up`)] : [undefined, o.late && amber(o.late)]);   // late stands on the row of the key; above it only when that row is full
  return o.semen ? { ...p, own: p.own + put(OVER, quiet('Semen')) + put(DAY, word(28, 600, o.semen, INK, { letterSpacing: 0 })) } : p; };

// Pregnancy. The calmest card: low, one quiet row. Loud only when something was found, on the last day, or late.
const found = (o) => [key(o.found, 28), ...(o.day ? [after(10, quiet(o.day))] : [])];
const pregnancy = (o) => o.found && time(o) && o.found.length > 8 ? stack([key(o.found, 28)], undefined, [quiet(o.day)], time(o))   // a long finding with a time: two rows
  : { zone: LOW, own: row(31, o.found ? found(o) : o.late ? [amber(o.late, 24)] : o.last === 'today' ? [key('Last day today', 28)] : [quiet('Check by'), after(7, second(o.last))], o.found && time(o)) };

// Farrowing, waiting.
const waiting = (o) => (o.over ? pair('Overdue', amberDays(o.over), o.induced && [quiet('Induced'), second(o.induced)]) : pair('Due', key(o.due), o.induced && [quiet('Induced'), second(o.induced)]));

// Farrowing, running. The number, and how old it is: 24, because she decides on both.
const alive = (o) => [key(o.n), unit('alive'), ...(o.dead ? [after(16, word(20, 500, `${o.dead} dead`, SOFT))] : [])];
const gave = (o) => [quiet('Oxytocin'), after(7, word(17, 600, o.oxytocin))];
const running = (o) => (o.oxytocin && o.dead ? { zone: ROWS[3], own: row(TOP, alive(o)) + row(70, [quiet('Counted'), after(7, word(24, 700, o.counted))]) + row(97, gave(o)) } : stack(alive(o), o.oxytocin && !o.dead && gave(o),
  o.open ? [word(24, 700, `${o.open} more`), after(7, quiet('to record'))] : [quiet('Counted'), after(7, word(24, 700, o.counted))]));

// Sow check. How many she feeds: that is what her udder has to do. What went wrong at the birth takes its place; the live ones then stand at the right.
const piglets = (n) => [key(n), unit('piglets')];
const sow = (o) => { if (!o.found) return { zone: ROWS[1], own: row(OVER, [quiet('Nursing')], o.died && time(o) ? [word(17, 600, `${o.died} died`)] : undefined) + row(DAY, piglets(o.n), time(o) || (o.died ? [second(`${o.died} died`)] : undefined)) };
  const first = [key(o.found, 28)], live = o.n && [second(o.n), after(6, quiet('alive'))];
  return live && time(o) ? stack(first, time(o), live) : stack(first, time(o) || live || undefined); };

// Piglet processing. The open jobs in the order of their last day: jobs left, days right in one column. "By" on every row: a bare "Sunday" was read as the day to do it.
const job = (g, i, base) => { const now = !i || g[i].end === 'today' || g[i].late, say = (t) => word(17, now ? 600 : 500, t, now ? INK : SOFT), by = g[i].end === 'today' ? 'Last day today' : `By ${g[i].end}`;
  return row(base, [i ? say(g[i].jobs) : key(g[i].jobs, g[i].jobs === 'Coccidiosis' && by.length < 13 ? 34 : /^C/.test(g[i].jobs) ? 28 : 34)], [g[i].late ? (i ? say(g[i].late) : amber(g[i].late)) : say(by)]); };
const LINES = [[55], [TOP, NEXT], [TOP, 70, 97]];
const processing = (o) => o.weak ? { zone: ROWS[2], own: row(55, [key(`Iron for ${o.weak} weak piglets`, 28)]) } : o.jobs ? stack([key(o.jobs, big(o))])
  : { zone: ROWS[Math.max(2, o.g.length)], own: o.g.map((_, i) => job(o.g, i, LINES[o.g.length - 1][i])).join('') };

// Weaning.
const weaning = (o) => { const young = o.young && [second(`${o.young} of them only 17 days old`)], cull = o.cull && [quiet('Sow'), after(7, second('cull recommended'))];
  return young && cull ? { zone: ROWS[3], own: row(TOP, piglets(o.n), time(o)) + row(68, young) + row(97, cull) } : stack(piglets(o.n), time(o), young || cull || undefined); };

/* ==================== THE MOMENTS, as in INFO.md ==================== */
const at16 = { when: 'Next check 16:00' }, iron = { jobs: 'Iron, tails' }, cocci = { jobs: 'Coccidiosis' }, rest = { jobs: 'Castrate, ID' }, id = { jobs: 'ID' };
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
  waiting: ['Farrowing, waiting', waiting, { t: 'Farrowing', b: 'Start' }, {
    usual: ['Usual', { due: 'Today' }], tomorrow: ['Tomorrow', { due: 'Tomorrow' }], day115: ['Day 115', { due: 'Yesterday' }], over: ['Day 116', { over: '2 days' }],
    induced: ['Overdue and induced', { over: '3 days', induced: 'Yesterday 14:00' }], before: ['Weeks before', { line: 1, when: 'In 52 days' }] }],
  running: ['Farrowing, running', running, TASKS.farrowing, {
    usual: ['Usual', { n: 8, dead: 1, counted: '12 min ago' }], begun: ['Just begun', { n: 1, counted: 'just now' }], gap: ['A long gap early', { n: 3, counted: '50 min ago' }], end: ['Late in the birth', { n: 14, dead: 2, counted: '50 min ago' }],
    oxytocin: ['Oxytocin given', { n: 9, counted: '1 h 10 min ago', oxytocin: '30 min ago' }], night: ['Over night', { n: 13, counted: 'yesterday 23:10' }], open: ['Left open', { n: 8, open: 2 }] }],
  sow: ['Sow check', sow, TASKS.sow, {
    usual: ['Usual', { n: 12 }], helped: ['Helped at birth', { found: 'Helped at birth', n: 12 }], born: ['Three stillborn', { found: '3 born dead', n: 11 }], died: ['Lost some since', { n: 10, died: 2 }],
    last: ['Last day', { n: 12, last: 'today' }], late: ['Late', { n: 12, late: '1 day late' }], before: ['Tomorrow', { line: 1, when: 'Tomorrow' }], beforeHelped: ['Tomorrow, helped at birth', { found: 'Helped at birth', when: 'Tomorrow' }] }],
  piglets: ['Piglet processing', processing, TASKS.piglets, {   // the 5 day old litter: castrate and ID end on day 7, that is Sunday (INFO.md says Tuesday, which is right only for the litter of day 3)
    usual: ['Usual, day 3', { g: [{ ...iron, end: 'tomorrow' }, { ...cocci, end: 'Sunday' }, { ...rest, end: 'Tuesday' }] }], some: ['Day 5, three jobs done', { g: [{ ...cocci, end: 'today' }, { ...id, end: 'Sunday' }] }],
    late: ['Day 5, 1 day late', { g: [{ ...iron, late: '1 day late' }, { ...cocci, end: 'today' }, { ...rest, end: 'Sunday' }] }], one: ['Day 6, only ID left', { g: [{ ...id, end: 'tomorrow' }] }],
    weak: ['Two weak piglets without iron', { weak: 2 }], before: ['Tomorrow', { ...iron, when: 'Tomorrow' }] }],
  weaning: ['Weaning', weaning, TASKS.weaning, {
    usual: ['Usual', { n: 12 }], young: ['Three younger ones', { n: 9, young: 3 }], late: ['Late', { n: 12, late: '2 days late' }], cull: ['The sow leaves the herd', { n: 12, cull: 1 }], before: ['In 3 days', { line: 1, when: 'In 3 days' }] }],
};
// not in INFO.md: two things true at once, the longest words, days between
const MORE = {
  return: { middle: ['Middle day, 26 December', { now: 3 }], signsLast: ['Signs, last day', { signs: 'yesterday', ends: 'today' }] },
  breeding: { longLate: ['Long number, a day late', { n: '2nd', semen: 'JY001-0423', late: '1 day late' }], replacedLate: ['Used up and late', { n: '2nd', semen: 'JY004', old: 'JY001', late: '1 day late' }] },
  pregnancy: { unclearLate: ['Unclear and late', { found: 'Unclear', day: '5 days ago', late: '2 days late' }], signsLate: ['Signs of return, late', { found: 'Signs of return', day: '18 Dec', late: '2 days late' }], signsLast: ['Signs of return, last day', { found: 'Signs of return', day: '18 Dec', last: 'today' }] },
  waiting: { two: ['Two days before', { due: 'In 2 days' }], inducedNow: ['Due today, induced', { due: 'Today', induced: 'Yesterday 14:00' }], long: ['Overdue 12 days', { over: '12 days', induced: 'Yesterday 14:00' }] },
  running: { all: ['Oxytocin and two dead', { n: 14, dead: 2, counted: '1 h 10 min ago', oxytocin: '30 min ago' }] },
  sow: { helpedLate: ['Helped at birth, late', { found: 'Helped at birth', n: 12, late: '1 day late' }], diedLast: ['Lost some, last day', { n: 10, died: 2, last: 'today' }] },
  piglets: { all: ['Day 14, all late', { g: [{ ...iron, late: '10 days late' }, { ...cocci, late: '9 days late' }, { ...rest, late: '7 days late' }] }], pairLast: ['Day 6, castrate and ID', { g: [{ ...rest, end: 'tomorrow' }] }], day4: ['Day 4, iron and tails done', { g: [{ ...cocci, end: 'tomorrow' }, { ...rest, end: 'Monday' }] }] },
  weaning: { youngLate: ['Late and three younger', { n: 9, young: 3, late: '2 days late' }], both: ['Three younger, sow leaves', { n: 9, young: 3, cull: 1, late: '2 days late' }] },
};
const build = ([, draw, task], moments) => Object.fromEntries(Object.entries(moments).map(([k, [n, o]]) => { const { zone, own } = o.line ? { zone: 0, own: '' } : draw(o);
  return [k, { n, zone, own, o: { ...task, name: 24, tall: zone, ...(o.when ? { b: undefined, when: o.when, wait: true } : {}) } }]; }));
const CARDS = Object.fromEntries(Object.entries(SET).map(([k, t]) => [k, build(t, t[3])])), HARD = Object.fromEntries(Object.entries(MORE).map(([k, m]) => [k, build(SET[k], m)]));
const rows = (cards, name, add = '') => Object.entries(cards).flatMap(([k, m]) => Object.values(m).map(({ n, zone, own, o }, i) => ({ v: `${name(k)}${add}${i > 3 ? ' (2)' : ''}`, n, w: 410, h: zone + 106, m: card(widget(o, own), zone + 106) })));
module.exports = [...rows(CARDS, (k) => SET[k][0]), ...rows(HARD, (k) => SET[k][0], ', not in INFO.md')];
Object.assign(module.exports, { CARDS, HARD, NAMES: Object.fromEntries(Object.entries(SET).map(([k, t]) => [k, t[0]])) });
