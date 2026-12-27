// Step 4: the picks of the subagents as ONE set. One way of saying things for every task:
// a quiet label over a value; the first value is large (24), the others 17; three fixed columns (0, 152, 236).
// Amber always stands at the right end, where "until" stands otherwise. A long first value pushes the second column out, never closer.
const { C, el, widget, card, phone, TASKS } = require('./widget.cjs');
const COL = [0, 152, 236];
const cell = (x, [label, value, o = {}], big) => `<div style="position:absolute;left:${x}px;top:0;white-space:nowrap"><div style="font-size:14px;line-height:20px;height:20px;color:${C.quiet}">${label}</div><div style="font-size:${big ? 24 : 17}px;line-height:30px;height:30px;font-weight:${big ? 700 : 600};letter-spacing:${big ? -.6 : -.2}px;color:${C.ink}">${value}</div></div>`;
const late = (s) => `<div style="position:absolute;right:0;top:21px;height:28px;line-height:28px;padding:0 10px;border-radius:9px;background:${C.late};color:${C.lateInk};font-size:15px;font-weight:600;letter-spacing:-.1px;white-space:nowrap">${s}</div>`;
// facts(first, second | null, third | null, amber | '')
const facts = (a, b, c, amber) => cell(COL[0], a, 1) + (b ? cell(COL[1], b) : '') + (amber ? late(amber) : c ? cell(COL[2], c) : '');
const T = TASKS, w = (t, ...f) => widget(t, facts(...f));
const DUE = {
  heat: w(T.heat, ['Expected', 'Today'], ['Next', '16:00'], ['Until', '29 Dec']),
  breeding: w(T.breeding, ['Semen for 2nd mating', 'JY001'], null, ['1st mating', '24 h ago']),
  return: w(T.return, ['Expected', 'Tomorrow'], ['Next', '16:00'], ['Until', '29 Dec']),
  pregnancy: w(T.pregnancy, ['Until', '27 Dec']),
  farrowing: w(T.farrowing, ['Alive', '8'], ['Dead', '1'], ['Last piglet', '12 min ago']),
  sow: w(T.sow, ['Alive', '12'], ['Dead', '1'], ['Until', '27 Dec']),
  piglets: w(T.piglets, ['Until tomorrow', 'Iron, tails'], ['Also open', '3 jobs']),
  weaning: w(T.weaning, ['Piglets', '12']),
};
const ODD = {
  'heat, signs seen': w(T.heat, ['Yesterday', 'Signs of heat'], null, ['Until', '29 Dec']),
  'heat, one check missed': w(T.heat, ['Expected', 'Today'], ['Next', '16:00'], null, '1 missed'),
  'breeding, late': w(T.breeding, ['Semen for 2nd mating', 'JY001'], null, null, '2 h late'),
  'breeding, long number': w(T.breeding, ['Semen for 2nd mating', 'JY001-0423'], null, null, '11 h late'),
  'pregnancy, unclear before': w(T.pregnancy, ['First check', 'Unclear'], null, ['Until', '27 Dec']),
  'farrowing, long wait': w(T.farrowing, ['Alive', '14'], ['Dead', '2'], ['Last piglet', '50 min ago']),
  'piglets, late': w(T.piglets, ['First', 'Iron, tails'], ['Also today', '1 job'], null, '1 day late'),
  'weaning, late': w(T.weaning, ['Piglets', '12'], null, null, '2 days late'),
};
module.exports = { facts, DUE, ODD };
