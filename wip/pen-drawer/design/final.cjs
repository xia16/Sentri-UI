// The page the owner sees first: what each card says, then the nine cards, their moments, three of them in the drawer. The cards come from explore/chosen.cjs (CARDS).
const { C, el, FONT } = require('./widget.cjs'), INK = C.ink, SOFT = C.quiet, LINE = '#DDE3E0';
const KEY = [['Task', 'First thing you read', 'When something is up', 'Left out, and why'],
  ['Heat', 'Expected today', 'Signs yesterday · Expected 2 days ago', 'Check 5 of 14: the schedule, not her'],
  ['Return', 'Heat possible 23 to 29 Dec', 'Heat signs yesterday · Last day today', '“Most likely”: read as an even chance, it is 1 in 10'],
  ['Breeding', '2nd mating, semen JY001', '2 h late · Semen JY004, JY001 used up', 'Batch at the 1st mating: not in the data'],
  ['Pregnancy', 'Check by Sunday', 'Unclear 3 days ago · Signs of return 18 Dec', '28 days: the pen says it'],
  ['Farrowing, waiting', 'Due today', 'Overdue 2 days · Induced yesterday', 'Day 114: the pen says it'],
  ['Farrowing, running', '8 alive, counted 12 min ago', '1 dead · Oxytocin 30 min ago', '“Last piglet”: only counts have a time'],
  ['Sow check', 'Check by Sunday, nursing 12', 'Helped at birth · 3 born dead · 2 piglets died', 'Born yesterday: the pen says it'],
  ['Piglet processing', 'Iron, tails, by tomorrow', '1 day late · Iron for 2 weak piglets', 'Jobs already done'],
  ['Weaning', '12 piglets, due today', '3 of them only 17 days old · 2 days late', '21 days: the pen says it']];
const COL = [210, 330, 420, 390], ROW = 56, BW = COL.reduce((a, b) => a + b) + 56, TH = KEY.length * ROW + 40;
const table = el('div', { ...FONT, width: BW, height: TH, boxSizing: 'border-box', padding: '20px 28px', background: '#FFFFFF', color: INK, borderRadius: 26, fontVariantNumeric: 'tabular-nums' }, KEY.map((r, n) => el('div', { display: 'flex', height: ROW, alignItems: 'center', boxSizing: 'border-box', ...(n ? { borderTop: `1px solid ${LINE}` } : {}) }, r.map((c, i) => el('div', { width: COL[i], paddingRight: 16, boxSizing: 'border-box', fontSize: n ? (i === 1 ? 19 : 17) : 15, lineHeight: '23px', fontWeight: n && i === 1 ? 700 : n && i === 0 ? 600 : 500, letterSpacing: -.2, color: n && i < 2 ? INK : SOFT }, c)).join(''))).join(''));
const { widget, card, phone, pen } = require('./widget.cjs'), { CARDS, HARD, NAMES } = require('./explore/chosen.cjs');
const face = (c) => widget(c.o, c.own), slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
// the pens above the drawer: hers (A03) and her neighbours, in words that fit the task
const NEAR = { heat: ['Weaned 5 d', 'Weaned 5 d', 'Weaned 4 d', 'In heat'], return: ['Bred 20 d', 'Bred 19 d', 'Bred 21 d', 'Bred 20 d'], breeding: ['Bred 1 d', 'In heat', 'Bred 1 d', 'Weaned 5 d'], pregnancy: ['Bred 28 d', 'Bred 28 d', 'Bred 27 d', 'Bred 29 d'],
  waiting: ['Preg 114 d', 'Preg 113 d', 'Farrowing 1 h', 'Preg 116 d'], running: ['Farrowing 3 h', 'Preg 114 d', 'Litter 1 d', 'Preg 113 d'], sow: ['Litter 1 d', 'Litter 2 d', 'Farrowing 5 h', 'Litter 1 d'], piglets: ['Litter 3 d', 'Litter 3 d', 'Litter 5 d', 'Litter 2 d'], weaning: ['Litter 21 d', 'Litter 21 d', 'Litter 20 d', 'Litter 21 d'] };
const pens = (w) => (r) => [pen(10, r(-2), 'A05', '1376', w[1]), pen(10, r(-1), 'A04', '2457', w[2]), pen(10, r(0), 'A03', '3538', w[0], [['fix', 1], ['dose', 1]], 1), pen(10, r(1), 'A02', '4619', w[3]), pen(211, r(-2), 'B05', '3161', w[0]), pen(211, r(-1), 'B04', '4242', w[1]), pen(211, r(0), 'B03', '5323', w[2]), pen(211, r(1), 'B02', '6404', w[1])];
const drawer = (k, c = CARDS[k].usual) => phone(face(c), { pens: pens(NEAR[k]), tall: c.zone, wait: c.o.wait });
// all nine usual cards on one gray board, three columns; every row starts on one line
const KEYS = Object.keys(CARDS), GAPX = 24, NW = 3 * 370 + 2 * GAPX + 80, rowsOf = (list) => [0, 3, 6].map((i) => list.slice(i, i + 3)), rowH = (r) => Math.max(...r.map((c) => c.zone + 66));
const nine = (list) => { const rs = rowsOf(list), H = rs.reduce((a, r) => a + rowH(r) + 24, 56); return { w: NW, h: H, m: el('div', { ...FONT, width: NW, height: H, boxSizing: 'border-box', padding: 40, display: 'flex', flexDirection: 'column', gap: 24, background: C.ground, color: '#FFFFFF', borderRadius: 26, fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased' }, rs.map((r) => el('div', { display: 'flex', gap: GAPX, alignItems: 'flex-start', height: rowH(r) }, r.map((c) => el('div', { width: 370 }, face(c))).join(''))).join('')) }; };
const ODD = { heat: 'signs', return: 'last', breeding: 'late', pregnancy: 'unclear', waiting: 'over', running: 'oxytocin', sow: 'helped', piglets: 'late', weaning: 'young' };
const page = () => { const boards = [], put = (f, title, x, y, b) => boards.push({ f, title, x, y, ...b }), a = nine(KEYS.map((k) => CARDS[k].usual)), b = nine(KEYS.map((k) => CARDS[k][ODD[k]]));
  put('nine-usual.dc.html', 'The nine cards on a usual day', 0, 0, a); put('nine-odd.dc.html', 'The same nine when something is up', NW + 80, 0, b);
  let y = Math.max(a.h, b.h) + 200; KEYS.forEach((k, i) => put(`final-drawer-${k}.dc.html`, `${NAMES[k]}, in the drawer`, i * 450, y, { w: 390, h: 520, m: drawer(k) }));
  y += 520 + 200; put('final-list.dc.html', 'What each card says, and what it leaves out', 0, y, { w: BW, h: TH, m: table }); y += TH + 200;
  KEYS.forEach((k) => { const all = [...Object.entries(CARDS[k]), ...Object.entries(HARD[k] || {})].filter(([m]) => m !== 'usual'); let x = 0, max = 0;
    all.forEach(([m, c]) => { const h = c.zone + 106; put(`final-${k}-${m.toLowerCase()}.dc.html`, `${NAMES[k]}: ${c.n}`, x, y, { w: 410, h, m: card(face(c), h) }); x += 470; max = Math.max(max, h); }); y += max + 110; });
  return { page: { id: 'step8', name: 'Step 8, nine cards' }, boards, notes: { t: { x: 0, y: -230, text: 'One key fact about this pig per task. It is the largest thing on the card.', kind: 'title1', maxW: 2800 } } }; };
module.exports = { KEY, table, BW, TH, page, nine, drawer, face, KEYS, ODD };
