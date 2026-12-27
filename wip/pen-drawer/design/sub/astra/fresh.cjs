'use strict';

const { C, OW, el, widget, card, TASKS } = require('../../widget.cjs');
const { heat, return: back, breeding, pregnancy, farrowing, sow, piglets, weaning } = TASKS;
const waiting = { t: TASKS.expected.t, b: 'First piglet' };

// The frame changes from an action to a time. Only the extra information gets a body.
function sample(task, n, height, body = '', when) {
  const h = height + 106;
  const frame = widget({ ...task, name: 24, tall: height, wait: !!when, when }, body);
  const v = task === waiting ? 'Farrowing waiting'
    : task === farrowing ? 'Farrowing running' : task.t;
  return { v, n, w: 410, h, m: card(frame, h) };
}
const later = (task, when, height = 0, body) => sample(task, 'Nothing due', height, body, when);

function type(text, size, weight = 700, color = C.ink, style = {}) {
  return el('span', {
    fontSize: size, fontWeight: weight, color, lineHeight: Math.round(size * 1.24) + 'px',
    letterSpacing: size >= 24 ? -size * .032 : -.15, whiteSpace: 'nowrap', ...style
  }, text);
}
const label = text => type(text, 17, 600, C.quiet);
const amber = text => type(text, 17, 700, C.lateInk, {
  background: C.late, padding: '0 5px 2px', borderRadius: 4
});
const place = (x, y, w, style, ...content) => el('div', {
  position: 'absolute', left: x, top: y, width: w, ...style
}, ...content);
const line = (y, ...content) => place(0, y, OW, {
  display: 'flex', alignItems: 'baseline', gap: 14
}, ...content);
const unit = (n, noun) => '<span data-pair style="display:flex;align-items:baseline;gap:7px">'
  + type(n, 34) + type(noun, 28, 600) + '</span>';

// A prediction has a quiet caption. A finding takes the same space as a single phrase.
const forecast = (caption, day) => line(0, label(caption)) + line(24, type(day, 34));
const finding = (what, when) => line(10, type(what, 20, 600), type(when, 34));
const litter = count => line(9, unit(count, 'piglets'));

// Today occupies one of the seven days. Both ends of the bracket follow
// the middle three columns, even when the word shifts the column widths.
function returnWindow(day) {
  const today = day - 18;
  const marks = Array.from({ length: 7 }, (_, i) =>
    i === today ? type('Today', 17)
      : el('span', { height: 6, borderRadius: 3, background: '#89928F' }));
  const edge = '2px solid #89928F';
  const plot = place(0, 42, OW, {
    display: 'grid', alignItems: 'center', gridTemplateColumns: 'repeat(7, 1fr)',
    gridTemplateRows: '21px 7px 20px', columnGap: 12, rowGap: 4
  }, ...marks,
  el('span', {
    gridColumn: '3 / 6', boxSizing: 'border-box', height: 7, borderRadius: '0 0 5px 5px',
    borderLeft: edge, borderRight: edge, borderBottom: edge
  }),
  type('Most likely', 15, 600, C.quiet, { gridColumn: '3 / 6', textAlign: 'center' }));

  return line(0, label('Window'), type('23 to 29 Dec', 28))
    + `<div role="img" aria-label="Today ${23 + today} Dec. Most likely 25 to 27 Dec.">${plot}</div>`;
}

function mating(id, previous) {
  const retired = previous ? '<span data-pair style="margin-left:auto;display:flex;gap:5px">'
    + type(previous, 15, 600, C.quiet, { textDecoration: 'line-through' })
    + type('used up', 15, 600, C.quiet) + '</span>' : '';
  return line(0, unit('2nd', 'mating'))
    + line(47, label('Semen'), type(id, 24, 700, C.ink, { letterSpacing: .25 }), retired);
}

function induced() {
  const right = { textAlign: 'right' };
  return line(0, amber('Overdue')) + line(24, type('3 days', 34))
    + place(156, 8, 170, right, label('Induced'))
    + place(156, 36, 170, right, type('yesterday 14:00', 20, 600));
}

function running(count, age, note) {
  return line(-1, unit(count, 'alive'), note ? type(note, 17, 600, C.quiet, { marginLeft: 10 }) : '')
    + (age ? line(46, label('Counted'), type(age, 24, 600))
           : line(46, type('2 more to record', 20, 600)));
}

function assisted() {
  return line(10, type('Helped at birth', 28),
    el('span', { flex: 1, alignSelf: 'center', height: 24, borderRight: '1px solid #A8AFAD', marginRight: 7 }),
    type('12 piglets', 20, 600, C.quiet));
}

// Each stop pairs one group of jobs with its last day, earliest first.
function jobs(late = false) {
  function group(y, name, deadline, first = false) {
    const radius = first ? 5 : 3.5;
    const mid = y + (first ? 20 : 12);
    return place(0, y, 138, {}, first ? type(name, 28) : type(name, 17, 600))
      + place(145 - radius, mid - radius, radius * 2, {
        height: radius * 2, borderRadius: '50%', background: first ? C.ink : '#818A87'
      })
      + place(162, mid - 11, 164, {}, deadline);
  }
  return place(144, 20, 2, { height: 68, background: '#BBC3C0' })
    + group(0, 'Iron, tails', late ? amber('1 day late') : type('Last day tomorrow', 17, 600), true)
    + group(45, 'Coccidiosis', label(late ? 'Today' : 'Sunday'))
    + group(76, 'Castrate, ID', label(late ? 'Sunday' : 'Tuesday'));
}

function younger() {
  const edge = '2px solid #88928F';
  return line(-3, unit(9, 'piglets'))
    + place(9, 39, 16, { height: 13, borderLeft: edge, borderBottom: edge, borderRadius: '0 0 0 7px' })
    + place(37, 41, OW - 37, {}, type('3 of them only 17 days old', 20, 600));
}

module.exports = [
  sample(heat, 'Usual', 66, forecast('Expected', 'Today')),
  sample(heat, 'Signs yesterday', 66, finding('Signs', 'Yesterday')),
  later(heat, '16:00', 66, finding('Signs', 'Today')),

  sample(back, 'Usual', 100, returnWindow(20)),
  sample(back, 'Signs yesterday', 100, finding('Signs', 'Yesterday') + line(63, type('Window to 29 Dec', 20, 600, C.quiet))),
  later(back, 'In 3 days', 66, forecast('Window', '28 Dec to 3 Jan')),

  sample(breeding, 'Usual', 78, mating('JY001')),
  sample(breeding, 'Batch changed', 78, mating('JY004', 'JY001')),
  later(breeding, 'Tomorrow 06:10', 56, line(6, unit('2nd', 'mating'))),

  sample(pregnancy, 'Usual', 66, forecast('Check by', 'Sunday')),
  sample(pregnancy, 'Unclear', 66, finding('Unclear', '3 days ago')),
  later(pregnancy, 'In 4 days'),

  sample(waiting, 'Usual', 66, forecast('Due', 'Today')),
  sample(waiting, 'Overdue and induced', 66, induced()),
  later(waiting, 'In 52 days'),

  // The running task always has a count action, even if the last record is unfinished.
  sample(farrowing, 'Usual', 78, running(8, '12 min ago', '1 dead')),
  sample(farrowing, 'Oxytocin', 78, running(9, '1 h 10 min ago', 'Oxytocin 06:40')),
  sample(farrowing, 'Left open', 78, running(8)),

  sample(sow, 'Usual', 56, litter(12)),
  sample(sow, 'Helped at birth', 56, assisted()),
  later(sow, 'Tomorrow'),

  sample(piglets, 'Usual', 100, jobs()),
  sample(piglets, 'Late', 100, jobs(true)),
  later(piglets, 'Tomorrow', 56, line(6, type('Iron, tails', 34))),

  sample(weaning, 'Usual', 66, litter(12)),
  sample(weaning, 'Younger piglets', 66, younger()),
  later(weaning, 'In 3 days')
];
