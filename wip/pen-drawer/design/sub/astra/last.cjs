// Comparison rows, all dates and observations from info/INFO.md.
const { C, el, widget, card, OW } = require('../../widget.cjs');
const { CARDS, NAMES } = require('../../explore/chosen.cjs');

const up = size => Math.round(size * 1.038);
const word = (label, size, weight, color = C.ink, style = {}) =>
  el('span', { fontSize: size, lineHeight: up(size) + Math.round(size * .222),
    letterSpacing: size >= 28 ? -.9 : size >= 20 ? -.4 : -.1, fontWeight: weight,
    color, whiteSpace: 'nowrap', ...style }, label);
const key = (t, size = 34) => word(t, size, 700);
const label = t => word(t, 17, 500, C.quiet);
const late = t => word(t, 17, 700, C.lateInk, { background: C.late, padding: '2px 8px 3px', borderRadius: 8 });
const pos = (left, top, width, extra, ...content) =>
  el('div', { position: 'absolute', left, top, width, ...extra }, ...content);
const line = (base, size, ...cells) => pos(0, base - up(size), OW,
  { display: 'flex', gap: 12, alignItems: 'baseline', justifyContent: 'space-between' }, ...cells);
const pair = (...cells) => '<div data-pair style="display:flex;gap:7px;align-items:baseline">' + cells.join('') + '</div>';
const zone = (height, ...parts) => ({ zone: height, own: parts.join('') });

// The dark mark takes one whole day, so the other days are countable.
const days = { first: 0, usual: 2, done: 2, after: 5 };
const day = OW / 7;
function range(now, wait) {
  if (now === 5) {
    return line(29, 28, pair(label('Window'), key('ends tomorrow', 28))) +
      line(57, 17, label('23 Dec'), label('29 Dec'));
  }
  const size = wait ? 24 : 28;
  return line(29, size, pair(label('Window'), key('23 to 29 Dec', size)));
}
function scale(now, wait) {
  const center = (now + .5) * day;
  const other = wait ? '#A2AEA9' : '#BCC7C2';
  const likely = pos(2 * day + 1.5, 40, 3 * day - 3, { height: 23, lineHeight: 22,
    background: wait ? '#C5CFCA' : '#DFE4E2', borderRadius: '5px 5px 0 0', textAlign: 'center' },
    word('Most likely', 15, 600));
  const marks = Array.from({ length: 7 }, (_, i) => pos(day * i + 1.5, 63, day - 3,
    { height: 8, borderRadius: 1, background: i === now ? C.ink : other }));
  const today = pos(Math.max(0, Math.min(OW - 57, center - 28.5)), 74, 57, { textAlign: 'center' }, key('Today', 20));
  return zone(100, range(now, wait), likely, ...marks, today);
}
function returnCard(k, present) {
  if (k === 'before') return present;
  if (k === 'signs') return zone(100, line(44, 34, key('Signs yesterday')),
    line(84, 20, pair(label('Window'), word('to 29 Dec', 20, 600))));
  if (k === 'last') return zone(100, line(36, 17, label('Window')), line(77, 34, key('Ends today')));
  return scale(days[k], present.o.wait);
}

// Give the active tube a line to itself. The time stays with the mating.
const batches = {
  usual: { id: 'JY001' }, first: {}, late: { id: 'JY001', delay: '2 h late' },
  lateDay: { id: 'JY001', delay: '1 day late' }, replaced: { id: 'JY004', old: 'JY001' },
  long: { id: 'JY001-0423' }, done: {}
};
function breeding(k, present) {
  const { id, delay, old } = batches[k];
  const size = present.o.wait ? 28 : 34;
  const stage = pair(key(k === 'first' ? '1st' : '2nd', size), word('mating', 20, 500, C.quiet));
  const context = delay ? late(delay) : old ? label(old + ' used up') : '';
  const tube = id ? pair(label('Semen'), word(id, 28, 600, C.ink, { letterSpacing: 0 })) : '';
  return zone(82, line(id ? 33 : 52, size, stage, context), tube && line(74, 28, tube));
}

// Keep secondary deadlines on the same baseline as their jobs.
// No guides for a single pair. Use them only where two rows compete.
const jobs = {
  usual: [['Iron, tails', 'tomorrow'], ['Coccidiosis', 'Sunday'], ['Castrate, ID', 'Tuesday']],
  some: [['Coccidiosis', 'today'], ['ID', 'Sunday']],
  late: [['Iron, tails', '1 day late'], ['Coccidiosis', 'today'], ['Castrate, ID', 'Sunday']],
  one: [['ID', 'tomorrow']]
};
const guide = el('div', { flex: 1, alignSelf: 'center', marginTop: 3, borderTop: '1.5px solid #B7C2BD' });
const jobHeight = 107; // Keep Record in place as one, two or three groups come up.
function laterJob([name, end], base, linked) {
  const today = end === 'today';
  const text = t => today ? word(t, 17, 600) : label(t);
  return line(base, 17, text(name), linked ? guide : '', text(today ? 'Last day today' : end));
}
function processing(k, present) {
  if (k === 'before') return present;
  if (k === 'weak') return zone(jobHeight, line(62, 28, key('Iron for 2 weak piglets', 28)));
  const [[name, end], ...rest] = jobs[k];
  const behind = end.endsWith('late');
  const headingY = [20, 10, 1][rest.length];
  const heading = behind ? '' : pos(0, headingY, OW, { textAlign: 'right' }, label('Last day'));
  const main = line(behind ? 35 : headingY + 43, 34, key(name), behind ? late(end) : word(end, 20, 600));
  const y = rest.length === 1 ? 89 : 73;
  return zone(jobHeight, heading, main, ...rest.map((job, i) => laterJob(job, y + 29 * i, rest.length > 1)));
}

const examples = {
  return: ['days left in the window', returnCard],
  breeding: ['active tube on its own line', breeding],
  piglets: ['follow the job to its deadline', processing]
};
function exportRows(task) {
  const [idea, draw] = examples[task];
  const states = Object.entries(CARDS[task]);
  const rows = [];
  for (let i = 0; i < states.length; i += 4) {
    const group = states.slice(i, i + 4);
    for (const version of ['present', idea]) {
      const v = NAMES[task] + ', ' + version + (i ? ' (2)' : '');
      for (const [k, present] of group) {
        const original = version === 'present';
        const { zone, own } = original ? present : draw(k, present);
        const o = { ...present.o, tall: zone };
        if (!original && task === 'return' && k === 'done') o.when = '16:00';
        const h = zone + 106;
        const n = k === 'usual' ? 'Usual' : present.n;
        rows.push({ v, n, w: 410, h, m: card(widget(o, own), h) });
      }
    }
  }
  return rows;
}
module.exports = Object.keys(examples).flatMap(exportRows);
