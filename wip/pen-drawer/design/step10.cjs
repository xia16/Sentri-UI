// Step 10: the owner's clean header D plus one visual taken from real widgets. First the drawers beside D, then every task in its states, in the order of a sow's life.
const { C, el, pen, piece, FONT } = require('./parts.cjs'), set = require('./w/set.cjs');
const get = (v, n) => { const c = set.find((x) => x.v === v && x.n === n); if (!c) throw new Error([v, n].join(' / ') + ' is not drawn'); return c; };
const MARKS = [['fix', 1], ['dose', 1]]; // the same two marks as in D: the drawer lists the medicine and the drinker
const PAD = 24, GAP = 28, LAB = 32, PH = 560;
const B = [['first', '1st mating due'], ['firstLate', '1st mating late'], ['waitStart', '1st mating just done'], ['waitEnd', 'Most of the wait over'], ['second', '2nd mating due'], ['secondLate', '2nd mating late']];
const DAYS = [['before', 'Days to wait'], ['expected', 'Heat expected'], ['noon', 'Checked this morning'], ['last', 'Expected days over']], RUN = [['begun', 'Just begun'], ['between', 'Going well'], ['gap', 'A long gap'], ['oxytocin', 'Oxytocin given']];
const P = [['before', 'First jobs tomorrow'], ['two', 'One group open'], ['all', 'All jobs open'], ['some', 'Some done'], ['late', 'One late']];
const ROWS = [
  ['Heat', [['Heat', 'Heat', DAYS]]],
  ['Breeding', [['Breeding 1, a line', 'Breeding line', B], ['Breeding 2, round marks', 'Breeding marks', B]]],
  ['Return', [['Return', 'Return', [['before', 'Weeks to wait'], ['middle', 'Heat possible'], ['noon', 'Checked this morning'], ['last', 'Last possible day']]]]],
  ['Pregnancy', [['Pregnancy', 'Pregnancy', [['before', 'Days to wait'], ['due', 'Check due'], ['last', 'Last day'], ['late', 'Late']]]]],
  ['Farrowing', [['Farrowing, before', 'Farrowing', [['weeks', 'Weeks to wait'], ['days', 'Last days'], ['today', 'Due today'], ['overdue', 'Overdue']]], ['Farrowing, running', 'Running numbers', RUN]]],
  ['Sow check', [['Sow check', 'Sow check', [['due', 'Check due'], ['helped', 'After a hard birth'], ['last', 'Last day']]]]],
  ['Piglet processing', [['Piglet processing 1, her days', 'Piglets days', P], ['Piglet processing 2, a list', 'Piglets rows', P]]],
  ['Weaning', [['Weaning', 'Weaning', [['before', 'Weeks to wait'], ['near', 'Days to wait'], ['due', 'Weaning day'], ['late', 'Late']]]]],
];
// [version, state, status of her pen, statuses around her, title]
const PHONES = [['Heat', 'expected', 'Weaned 5 d', ['Weaned 5 d', 'Weaned 4 d', 'In heat'], 'Heat, due'], ['Breeding line', 'waitEnd', '2nd in 9 h', ['In heat', 'Bred 1 d', 'Weaned 5 d'], 'Breeding, waiting'], ['Breeding line', 'second', 'Bred 1 d', ['In heat', 'Bred 1 d', 'Weaned 5 d'], 'Breeding, due'], ['Return', 'middle', 'Bred 20 d', ['Bred 19 d', 'Bred 21 d', 'Bred 20 d'], 'Return, due'], ['Farrowing', 'weeks', 'Preg 62 d', ['Preg 61 d', 'Preg 63 d', 'Preg 62 d'], 'Farrowing, waiting'], ['Running numbers', 'between', 'Farrowing 3 h', ['Preg 113 d', 'Farrowing 1 h', 'Preg 116 d'], 'Farrowing, running'], ['Piglets days', 'all', 'Litter 3 d', ['Litter 3 d', 'Litter 5 d', 'Litter 2 d'], 'Piglet processing, due']];
// one version: its states side by side on the gray of the drawer, the moment written over each
const strip = (v, list) => { const cs = list.map(([n, t]) => ({ ...get(v, n), t })), h = Math.max(...cs.map((c) => c.h)), w = PAD * 2 + cs.length * 370 + (cs.length - 1) * GAP; return { w, h: h + PAD * 2 + LAB, m: el('div', { ...FONT, position: 'relative', width: w, height: h + PAD * 2 + LAB, background: C.ground, color: '#FFFFFF', WebkitFontSmoothing: 'antialiased' }, ...cs.map((c, i) => el('div', { position: 'absolute', left: PAD + i * (370 + GAP), top: 18, width: 370 }, el('div', { height: LAB, fontSize: 15, lineHeight: '22px', color: C.pale, paddingLeft: 22, boxSizing: 'border-box', whiteSpace: 'nowrap' }, c.t), c.m))) }; };
const phone = (c, her, o) => { const pens = (r) => [pen(10, r(-2), 'A05', '1376', o[0]), pen(10, r(-1), 'A04', '2457', o[1]), pen(10, r(0), 'A03', '3538', her, MARKS, 1), pen(10, r(1), 'A02', '4619', o[2]), pen(211, r(-2), 'B05', '3161', o[1]), pen(211, r(-1), 'B04', '4242', o[2]), pen(211, r(0), 'B03', '5323', o[0]), pen(211, r(1), 'B02', '6404', o[1])]; return { w: 390, h: PH, m: piece(c.h, c.m, 0, pens, 0, { page: PH, seam: 1 }) }; };
module.exports = () => { const boards = [], notes = {}, note = (id, x, y, text, kind = 'title2') => { notes[id] = { x, y, text, kind, maxW: 2600 }; };
  const D = require('./step1.cjs')().boards.find((b) => b.title === 'D, your pick'); boards.push({ f: 'v-clean.dc.html', title: 'Your clean header', x: 0, y: PH - D.h, w: D.w, h: D.h, m: D.m.replace(/height: 104px; background: linear/, 'height: 105px; background: linear') });
  note('t', 0, -170, 'Your clean header, plus one visual', 'title1');
  PHONES.forEach(([v, n, her, others, title], i) => boards.push({ f: `v-phone-${i + 1}.dc.html`, title, x: 490 + i * 430, y: 0, ...phone(get(v, n), her, others) }));
  let y = PH + 260; for (const [name, vs] of ROWS) { const id = name.toLowerCase().replace(/ /g, '-'); note('r-' + id, 0, y - 120, name); vs.forEach(([title, v, list], i) => { const s = strip(v, list); boards.push({ f: `v-${id}-${i + 1}.dc.html`, title, x: 0, y, ...s }); y += s.h + 70; }); y += 150; }
  return { page: { id: 'step10', name: 'Step 10, one visual' }, boards, notes }; };
