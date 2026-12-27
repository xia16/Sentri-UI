// Step 11: the same facts and pictures as Step 10, drawn by Apple's Human Interface Guidelines. Every phone stands under its Step 10 phone, then all states.
const { C, el, pen, piece, FONT } = require('./parts.cjs'), old = require('./w/set.cjs'), set = require('./h/set.cjs'), drawer = require('./h/drawer.cjs');
const find = (s, v, n) => { const c = s.find((x) => x.v === v && x.n === n); if (!c) throw new Error([v, n].join(' / ') + ' is not drawn'); return c; };
const MARKS = [['fix', 1], ['dose', 1]], PAD = 24, GAP = 28, LAB = 32, PH = 580;
const PHONES = [['Heat', 'expected', 'Heat', 'Weaned 5 d', ['Weaned 5 d', 'Weaned 4 d', 'In heat'], 'Heat, due'], ['Breeding', 'waitEnd', 'Breeding line', '2nd in 9 h', ['In heat', 'Bred 1 d', 'Weaned 5 d'], 'Breeding, waiting'], ['Breeding', 'second', 'Breeding line', 'Bred 1 d', ['In heat', 'Bred 1 d', 'Weaned 5 d'], 'Breeding, due'], ['Return', 'middle', 'Return', 'Bred 20 d', ['Bred 19 d', 'Bred 21 d', 'Bred 20 d'], 'Return, due'], ['Farrowing', 'weeks', 'Farrowing', 'Preg 62 d', ['Preg 61 d', 'Preg 63 d', 'Preg 62 d'], 'Farrowing, waiting'], ['Running', 'between', 'Running numbers', 'Farrowing 3 h', ['Preg 113 d', 'Farrowing 1 h', 'Preg 116 d'], 'Farrowing, running'], ['Piglet processing', 'all', 'Piglets days', 'Litter 3 d', ['Litter 3 d', 'Litter 5 d', 'Litter 2 d'], 'Piglet processing, due']];
const pens = (her, o) => (r) => [pen(10, r(-2), 'A05', '1376', o[0]), pen(10, r(-1), 'A04', '2457', o[1]), pen(10, r(0), 'A03', '3538', her, MARKS, 1), pen(10, r(1), 'A02', '4619', o[2]), pen(211, r(-2), 'B05', '3161', o[1]), pen(211, r(-1), 'B04', '4242', o[2]), pen(211, r(0), 'B03', '5323', o[0]), pen(211, r(1), 'B02', '6404', o[1])];
const RUN = [['begun', 'Just begun'], ['between', 'Going well'], ['gap', 'A long gap'], ['oxytocin', 'Oxytocin given']];
const ROWS = [
  ['Heat', [['before', 'Days to wait'], ['expected', 'Heat expected'], ['noon', 'Checked this morning'], ['last', 'Expected days over']]],
  ['Breeding', [['first', '1st mating due'], ['firstLate', '1st mating late'], ['waitStart', '1st mating just done'], ['waitEnd', 'Most of the wait over'], ['second', '2nd mating due'], ['secondLate', '2nd mating late']]],
  ['Return', [['before', 'Weeks to wait'], ['middle', 'Heat possible'], ['noon', 'Checked this morning'], ['last', 'Last possible day']]],
  ['Pregnancy', [['before', 'Days to wait'], ['due', 'Check due'], ['last', 'Last day'], ['late', 'Late']]],
  ['Farrowing', [['weeks', 'Weeks to wait'], ['days', 'Last days'], ['today', 'Due today'], ['overdue', 'Overdue']]],
  ['Running', RUN, 'Farrowing, running'],
  ['Sow check', [['due', 'Check due'], ['helped', 'After a hard birth'], ['last', 'Last day']]],
  ['Piglet processing', [['before', 'First jobs tomorrow'], ['two', 'One group open'], ['all', 'All jobs open'], ['some', 'Some done'], ['late', 'One late']]],
  ['Weaning', [['before', 'Weeks to wait'], ['near', 'Days to wait'], ['due', 'Weaning day'], ['late', 'Late']]],
];
const strip = (v, list) => { const cs = list.map(([n, t]) => ({ ...find(set, v, n), t })), h = Math.max(...cs.map((c) => c.h)), w = PAD * 2 + cs.length * 370 + (cs.length - 1) * GAP; return { w, h: h + PAD * 2 + LAB, m: el('div', { ...FONT, position: 'relative', width: w, height: h + PAD * 2 + LAB, background: C.ground, color: '#FFFFFF', WebkitFontSmoothing: 'antialiased' }, ...cs.map((c, i) => el('div', { position: 'absolute', left: PAD + i * (370 + GAP), top: 18, width: 370 }, el('div', { height: LAB, fontSize: 15, lineHeight: '22px', color: C.pale, paddingLeft: 18, boxSizing: 'border-box', whiteSpace: 'nowrap' }, c.t), c.m))) }; };
module.exports = () => { const boards = [], notes = {}, note = (id, x, y, text, kind = 'title2') => { notes[id] = { x, y, text, kind, maxW: 2600 }; };
  note('t', 0, -170, "Drawn by Apple's guide", 'title1'); note('o', 0, PH + 90, 'Before, Step 10');
  PHONES.forEach(([v, n, ov, her, others, title], i) => { const c = find(set, v, n), o = find(old, ov, n), x = i * 430; boards.push({ f: `h-phone-${i + 1}.dc.html`, title, x, y: 0, w: 390, h: PH, m: drawer(c.h, c.m, pens(her, others), PH) }, { f: `h-old-${i + 1}.dc.html`, title: title + ', before', x, y: PH + 200, w: 390, h: PH, m: piece(o.h, o.m, 0, pens(her, others), 0, { page: PH, seam: 1 }) }); });
  let y = PH * 2 + 460; for (const [v, list, name = v] of ROWS) { const id = name.toLowerCase().replace(/,? /g, '-'), s = strip(v, list); note('r-' + id, 0, y - 110, name); boards.push({ f: `h-${id}.dc.html`, title: name, x: 0, y, ...s }); y += s.h + 210; }
  return { page: { id: 'step11', name: "Step 11, Apple's guide" }, boards, notes }; };
