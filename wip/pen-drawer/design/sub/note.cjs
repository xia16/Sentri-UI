// The entrance to the AI note: about the pig, never about one task, so it stands outside the header card. Whole drawers, 390 x 520.
// Pick: "Above her card". The map runs out into about 34 px of plain dark over the header; the note stands there, on the grid of the daily rows, without plate and key.
// Nothing below it moves, with or without a note. The word is "Assistant" (its name and its sign, spark, are the ones on Home) because AI means insemination on a pig farm.
const P = require('../widget.cjs'), { C, el, icon, pen, row, widget, TASKS, FONT, B0, HEAD, OH, TALL } = P;
const SPARK = 'm12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z';   // ux/design-system, Icon: spark
const spark = (s, col, full) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${full ? col : 'none'}" stroke="${col}" stroke-width="${full ? 1.2 : 1.6}" stroke-linejoin="round" aria-hidden="true" style="flex: none; display: block"><path d="${SPARK}"></path></svg>`;
const sign = (s, d) => spark(d, s.read ? C.pale : '#FFFFFF', !s.read), go = (d = 15) => icon('right', d, 2.1, C.pale);
const bare = (o, ...c) => el('button', { ...B0, background: 'transparent', color: '#FFFFFF', textAlign: 'left', display: 'flex', alignItems: 'center', ...o }, ...c);
const words = (s, o = {}) => el('span', { display: 'block', fontSize: 16, lineHeight: '21px', fontWeight: s.read ? 400 : 600, letterSpacing: -.2, color: s.read ? C.pale : '#FFFFFF', ...o }, s.note);
const lines = (s) => s.note.length > 37 ? 2 : 1;   // the Assistant writes at most two lines, about 66 signs; never cut with dots

/* ---- the three entrances: each returns where it goes in the drawer (over + lift, foot or map) ---- */
const DARK = 34;   // the plain dark over the header that is there on every pen; what the note needs beyond it is lift, taken from the map
const above = (s) => { const name = s.read ? 0 : 20, h = lines(s) * 21 + name, low = 12, tap = Math.max(44, h + low + 6);
  return { lift: Math.max(0, h + low - DARK + (name ? 2 : 0)), over: bare({ position: 'absolute', left: 0, top: -tap, width: 370, height: tap, padding: `${tap - low - h}px 17px ${low}px 21px`, gap: 11 }, sign(s, 22), el('span', { flex: 1 }, name ? el('span', { display: 'block', height: name, fontSize: 14, lineHeight: '19px', color: C.pale }, 'Assistant') : '', words(s)), go()) }; };
const FEW = { 'Eats less since Wednesday': 'Eats less', 'Foster 2 piglets out': 'Foster 2', 'Third litter in a row with many dead': 'Many dead', 'Thinner than at her last two weanings, may come in heat late': 'Thin' };
const mid = (o, ...c) => el('span', { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, ...o }, ...c);
const atNumber = (s) => ({ foot: el('span', { display: 'block' }, mid({ lineHeight: '23px' }, '3538', go(13)), mid({ marginTop: 1, fontSize: 15, lineHeight: '20px', letterSpacing: -.2, fontWeight: s.read ? 400 : 600, color: s.read ? C.pale : '#FFFFFF' }, sign(s, 14), FEW[s.note])) });
const atPen = (s) => ({ map: (edge) => el('div', { position: 'absolute', left: 10, top: edge - 82, width: 370 }, el('i', { position: 'absolute', left: 21, top: -5, width: 14, height: 14, borderRadius: 3, transform: 'rotate(45deg)', background: C.map }), bare({ position: 'relative', maxWidth: 350, height: lines(s) * 21 + 23, padding: '0 14px 1px 18px', gap: 11, borderRadius: 14, background: C.map }, sign(s, 20), words(s), go())) });

/* ---- the drawer: everything hangs on the bottom edge ---- */
const PH = 520, FOOT = 78, SEE = 126, fade = 'linear-gradient(to top, #35393A 10%, rgba(53,57,58,.97) 18%, rgba(53,57,58,.87) 29%, rgba(53,57,58,.63) 42%, rgba(53,57,58,.36) 57%, rgba(53,57,58,.16) 74%, rgba(53,57,58,.05) 89%, rgba(53,57,58,0) 100%)';
const LEFT = [['A02', '4619', 'Weaned 3 d'], 0, ['A04', '2457', 'Weaned 7 d'], ['A05', '1376', 'Weaned 4 d'], ['A06', '8295', 'Weaned 4 d']], RIGHT = [['B02', '6404', 'Farrowing 3 h'], ['B03', '5323', 'Farrowing 1 h', [['warn', 0]]], ['B04', '4242', 'Preg 116 d', [['eye', 0]]], ['B05', '3161', 'Preg 113 d', [['move', 1]]], ['B06', '7013', 'Preg 108 d']];
const field = (edge, s) => { const y = (i) => edge - 90 - i * 68; return [...LEFT.map((p, i) => pen(10, y(i), ...(p || ['A03', '3538', s.st, s.signs, 1]))), ...RIGHT.map((p, i) => pen(211, y(i), ...p)), el('div', { position: 'absolute', left: 177, top: y(1) + 22, width: 20, height: 20 }, icon('x', 20, 2.1, C.map))].join(''); };
const way = (w, ...c) => el('button', { ...B0, width: w, height: 56, borderRadius: 18, background: C.low, color: '#FFFFFF', fontSize: 20, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }, ...c);
const foot = (m) => el('div', { position: 'absolute', left: 10, bottom: 10, width: 370, display: 'flex' }, way(104, icon('down', 17, 2.1, '#FFFFFF'), 'A02'), el('button', { ...B0, flex: 1, height: 56, padding: 0, background: 'transparent', color: C.pale, fontSize: 17, fontWeight: 500 }, m || mid({ gap: 6 }, '3538', go())), way(138, 'A04', icon('up', 17, 2.1, '#FFFFFF')));
const listH = (r) => r.length ? 16 + Math.min(r.length * 52 - 4, SEE) : 0;
const list = (r) => r.length ? el('div', { marginTop: -26, height: listH(r) + 26, boxSizing: 'border-box', padding: '38px 4px 4px', borderRadius: 20, background: C.low }, el('div', { height: listH(r) - 16, overflow: 'hidden', borderRadius: 16 }, ...r.slice(0, 3).map((x) => el('div', { marginBottom: 4 }, x)))) : '';   // more than two rows: the list scrolls, the third looks in
const drawer = (s, at) => { const e = s.note ? at(s) : {}, lift = e.lift || 0, edge = PH - FOOT - listH(s.rows) - HEAD - (s.tall ? TALL : OH) - lift;
  return el('div', { ...FONT, position: 'relative', width: 390, height: PH, overflow: 'hidden', background: C.floor, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased' }, field(edge, s), el('div', { position: 'absolute', left: 0, top: edge - 104, width: 390, height: 104, background: fade }), e.map ? e.map(edge) : '',
    el('div', { position: 'absolute', left: 0, top: edge - 1, width: 390, height: PH - edge + 1, background: C.ground }, el('div', { position: 'absolute', left: 10, top: lift + 1, width: 370 }, s.head, list(s.rows), e.over || ''), foot(e.foot))); };

/* ---- the states. The facts in the header are only there to stand beside the note ---- */
const facts = (...f) => el('div', { display: 'flex', justifyContent: 'space-between', paddingTop: 2 }, ...f.map(([a, b]) => el('div', {}, el('div', { fontSize: 14, lineHeight: '18px', color: C.quiet }, a), el('div', { fontSize: 18, lineHeight: '24px', fontWeight: 600, letterSpacing: -.2, color: C.ink }, b))));
const DOSE = row('dose', 'Amoxicillin', 'Dose 2 of 3', '1 day late', 'Give'), DRINK = row('fix', 'Drinker broken', 'Day 2', '', 'Fix'), LEG = row('eye', 'Watch her leg', 'Until 27 Dec', '', 'Look'), MOVE = row('move', 'Move to B07', 'Today', '', 'Move'), BOTH = [['fix', 1], ['dose', 1]];
const heat = { head: widget(TASKS.heat, facts(['Expected', 'Today'], ['Until', '29 Dec'])), st: 'Weaned 5 d', signs: BOTH, rows: [DOSE, DRINK] };
const due = { head: widget(TASKS.expected, facts(['Mated', '113 days ago'])), st: 'Preg 113 d', signs: BOTH, rows: [DOSE, DRINK] };
const litter = { head: widget(TASKS.piglets, facts(['Until tomorrow', 'Iron, tails'])), st: 'Litter 3 d', signs: [['dose', 1]], rows: [DOSE] };
const tall = { ...litter, tall: 1, head: widget({ ...TASKS.piglets, tall: true }, facts(['Until tomorrow', 'Iron, tails']) + el('div', { height: 6 }) + facts(['Until 27 Dec', 'Coccidiosis'])) };
const [SHORT, FOSTER, THIRD, LONG] = Object.keys(FEW), MOST = 'Lies down more than the other sows in this row, most of all at night';
const main = [['no note', heat], ['short', { ...heat, note: SHORT }], ['long', { ...heat, note: LONG }], ['one daily task', { ...litter, note: FOSTER }], ['four daily tasks', { ...heat, rows: [DOSE, DRINK, LEG, MOVE], note: SHORT }], ['nothing due', { ...due, note: THIRD }], ['no daily task', { ...heat, signs: [], rows: [], note: SHORT }], ['read', { ...heat, note: SHORT, read: 1 }]];
const hard = [['read, long', { ...heat, note: LONG, read: 1 }], ['tall header', { ...tall, note: FOSTER }], ['longest, four tasks', { ...heat, rows: [DOSE, DRINK, LEG, MOVE], note: MOST }]];
const cards = (v, at, st) => st.map(([n, s]) => ({ v, n, w: 390, h: PH, m: drawer(s, at) }));
module.exports = [...cards('PICK Above her card', above, [...main, ...hard]), ...cards('PICK in the drawer', above, [['usual pen', { ...due, note: THIRD, rows: [DOSE], signs: [['dose', 1]] }]]), ...cards('Second A few words at her number', atNumber, main), ...cards('Third A bubble at her pen', atPen, main)];
