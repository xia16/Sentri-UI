// Piglet processing: the own zone of the widget. The card says which jobs cannot wait and until when; Record lists all of them.
const { C, el, pen, widget, card, phone, TASKS } = require('../widget.cjs');

/* ---- the facts: job, first and last day of age (features/piglet-processing/PRD.md); today is 25 December, so a litter of day 3 was born on the 22nd ---- */
const JOBS = [['Iron', 2, 4], ['Tails', 2, 4], ['Coccidiosis', 3, 5], ['Castrate', 3, 7], ['ID', 3, 7]], TODAY = 25;
const day = (left) => left < 0 ? `${-left} day${left < -1 ? 's' : ''} late` : ['Today', 'Tomorrow'][left] || `${TODAY + left} Dec`;
const until = (g) => g.left < 0 ? day(g.left) : g.left ? 'Until ' + day(g.left).replace('T', 't') : 'Last day today';
const list = (jobs, s = ', ') => jobs.map((j, i) => i && j !== 'ID' ? j.toLowerCase() : j).join(s);
// open jobs with the same last day go together, never more than three groups: { jobs, left: days to the last day, soon: days to the first day }, the most urgent first
const open = (age, done) => Object.values(JOBS.filter(([j]) => !done.includes(j)).reduce((o, [j, a, z]) => { (o[z] = o[z] || { jobs: [], left: z - age, soon: a - age }).jobs.push(j); return o; }, {}));
// g = the groups that can be done today or, when there are none, those that start next (wait). What starts later than that is left out.
const litter = (n, age, done = []) => { const all = open(age, done), now = all.filter((g) => g.soon <= 0), soon = Math.min(...all.map((g) => g.soon)), wait = !now.length; return { n, wait, when: day(soon), g: wait ? all.filter((g) => g.soon === soon) : now }; };
const FOUR = ['Iron', 'Tails', 'Coccidiosis', 'Castrate'];
const MAIN = [litter('day 3', 3), litter('day 4, last day', 4), litter('day 5, three done', 5, ['Iron', 'Tails', 'Castrate']), litter('day 5, late', 5), litter('day 6, only ID', 6, FOUR), litter('day 2', 2), litter('day 1, not due', 1)];
const HARD = [litter('day 7, nothing done', 7), litter('day 14, nothing done', 14), litter('day 4, iron done', 4, ['Iron']), litter('day 3, iron and tails done', 3, ['Iron', 'Tails']), litter('day 3, ID done', 3, ['ID']), litter('day 9, two late', 9, FOUR.slice(0, 3)), litter('day 2, iron and tails done', 2, ['Iron', 'Tails'])];

/* ---- words ---- */
const txt = (t, s, h, o = {}) => el('span', { fontSize: s, lineHeight: h + 'px', color: C.ink, whiteSpace: 'nowrap', ...o }, t);
const soft = (t, s, h = 22) => txt(t, s, h, { color: C.quiet }), bold = (t, s, h = 22) => txt(t, s, h, { fontWeight: 600, letterSpacing: s > 20 ? -.6 : -.2 }), mid = (t, s, h = 22) => txt(t, s, h, { fontWeight: 500, letterSpacing: -.2 });
const late = (t, s, h = 22) => txt(t, s, h, { fontWeight: 600, letterSpacing: -.2, background: C.late, color: C.lateInk, borderRadius: 7, padding: '0 8px' });
const last = (g, t, s, h) => (g.left < 0 ? late : g.left ? soft : bold)(t, s, h);   // the last day: quiet, bold when it is today, amber when it has passed

/* ---- PICK, 58 high: a small label over a value, twice. Left the jobs that cannot wait and their last day. Right what else must be done today or, when nothing must, what else is open: one group by name, more as a number. ---- */
const pair = ({ g: [first, ...rest], wait, when }) => {
  const must = rest.filter((g) => g.left <= 0), shown = must.length ? must : rest, jobs = shown.flatMap((g) => g.jobs);
  const right = !jobs.length ? [] : [must.length ? bold('Also today', 16) : soft(wait ? 'Also ' + when.toLowerCase() : 'Also open', 16), mid(shown.length > 1 ? jobs.length + ' jobs' : list(jobs), 18, 30)];
  return el('div', { display: 'grid', gridAutoFlow: 'column', gridTemplateColumns: '190px auto', gridTemplateRows: '22px 30px', rowGap: 4, justifyContent: 'start', justifyItems: 'start', alignItems: 'baseline', paddingTop: 2 }, last(first, until(first), 16), bold(list(first.jobs, ' and '), 24, 30), ...right);
};
/* ---- Second, 100 high: a list, one row for each last day, the first one bigger ---- */
const rows = ({ g }) => el('div', { display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 3 }, ...g.map((x, i) => el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }, i ? mid(list(x.jobs), 16) : bold(list(x.jobs, ' and '), 24, 32), last(x, i ? day(x.left) : until(x), 16))));
/* ---- Third, 100 high: events as in a calendar, a thin bar in front of each, dark when it cannot wait ---- */
const event = (g, big) => el('div', { display: 'flex', gap: big ? 14 : 10 }, el('i', { width: 4, borderRadius: 2, flex: 'none', background: g.left <= 0 ? C.ink : '#C9CFCD' }), el('div', { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: big ? 5 : 1 }, ...(big ? [...g.jobs.map((j) => bold(j, 24, 30)), last(g, until(g), 16)] : [mid(list(g.jobs), 16, 21), last(g, day(g.left), 14, 20)])));
const events = ({ g: [first, ...rest] }) => el('div', { display: 'grid', gridTemplateColumns: '196px auto', alignItems: 'start', paddingTop: 5 }, event(first, 1), el('div', { display: 'flex', flexDirection: 'column', gap: 8 }, ...rest.map((g) => event(g))));

/* ---- the sheet ---- */
const own = (l, zone, tall) => widget({ ...TASKS.piglets, wait: l.wait, when: l.when, tall }, zone(l));
const draw = (v, zone, tall) => (l) => ({ v, n: l.n, w: 410, h: tall ? 206 : 164, m: card(own(l, zone, tall), tall ? 206 : 164) });
const pens = (r) => [pen(10, r(-2), 'A05', '1376', 'Litter 2 d'), pen(10, r(-1), 'A04', '2457', 'Litter 5 d'), pen(10, r(0), 'A03', '3538', 'Litter 3 d', [['fix', 1], ['dose', 1]], 1), pen(10, r(1), 'A02', '4619', 'Litter 3 d'), pen(211, r(-2), 'B05', '3161', 'Preg 113 d'), pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]), pen(211, r(0), 'B03', '5323', 'Farrowing 1 h', [['warn', 0]]), pen(211, r(1), 'B02', '6404', 'Farrowing 3 h')];
module.exports = [...MAIN.map(draw('PICK, label over value', pair)), ...HARD.map(draw('PICK, hard cases', pair)), { v: 'PICK in the drawer', n: 'day 3', w: 390, h: 520, m: phone(own(MAIN[0], pair), { pens }) },
  ...MAIN.map(draw('Second, list by last day', rows, 1)), ...MAIN.map(draw('Third, events with a bar', events, 1))];
