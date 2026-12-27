// "What is the purpose of putting a calendar thing here? ... this is a task screen inside a pig context. Should the most important information be the estimated return window?" (owner, 25 Dec)
// So: first the one thing about THIS pig that each task needs (KEY, a list to be corrected), then one card, Return, drawn around it.
// Return: mated 5 Dec, today 25 Dec = day 20. Window = days 18 to 24 = 23 to 29 Dec. Most sows return on day 21 = 26 Dec (derived from the mating date, not a field in the spec).
const { C, el, FONT, widget, card, phone, pen, TASKS, OW } = require('./widget.cjs');
const INK = C.ink, SOFT = C.quiet, PALE = '#DDE3E0', PALE_W = '#C5CDC9', PAST = '#A9B2AE';
const at = (x, y, w, h, o, t = '') => el('div', { position: 'absolute', left: x, top: y, width: w, height: h, ...o }, t);
const txt = (x, y, size, weight, t, color = INK, o = {}) => el('div', { position: 'absolute', left: x, top: y, fontSize: size, lineHeight: `${Math.round(size * 1.3)}px`, fontWeight: weight, letterSpacing: size > 17 ? -.4 : -.1, color, whiteSpace: 'nowrap', ...o }, t);
const right = (y, size, weight, t, color = SOFT) => txt(OW - 200, y, size, weight, t, color, { width: 200, textAlign: 'right' });
const T = TASKS.return, GAP = 4, SW = (OW - 6 * GAP) / 7, seg = (i) => i * (SW + GAP), date = (d) => `${d} Dec`;
// a label over or under a day; kept inside the card at both ends
const under = (i, y, t, weight = 700, color = INK) => { const c = seg(i) + SW / 2; return i === 0 ? txt(0, y, 15, weight, t, color) : i === 6 ? right(y, 15, weight, t, color) : txt(c - 60, y, 15, weight, t, color, { width: 120, textAlign: 'center' }); };
// the window: seven days, 23 to 29 December. now, likely, signs = index of the day
const windowBar = ({ now, likely, signs, wait, range = '23 to 29 Dec' }) => { const Y = 54;
  return txt(0, 0, 18, 500, 'Estimated window', SOFT) + right(0, 18, 700, range, INK)
    + Array.from({ length: 7 }, (_, i) => at(seg(i), Y, SW, 14, { borderRadius: 7, boxSizing: 'border-box', background: i === now ? INK : i < now ? PAST : wait ? PALE_W : PALE, ...(i === likely && i !== now ? { background: i < now ? PAST : '#FFFFFF', border: `2.5px solid ${INK}` } : {}) })).join('')
    + under(likely, Y - 23, 'Likely', 700, INK) + (now != null ? under(now, Y + 18, 'Today', 700, INK) : '') + (signs != null ? under(signs, Y + 18, 'Signs', 700, INK) : ''); };
const tall = (o, w = {}) => widget({ ...T, tall: 1, ...w }, windowBar(o));
const OPT = {
  'A, the window leads': widget(T, txt(0, -4, 17, 500, 'Estimated window', SOFT) + txt(0, 18, 28, 700, '23 to 29 Dec', INK, { letterSpacing: -.7 }) + right(24, 17, 500, 'Likely tomorrow')),
  'B, the window drawn': tall({ now: 2, likely: 3 }),
  'C, the likely day leads': widget(T, txt(0, -4, 17, 500, 'Likely', SOFT) + txt(0, 18, 28, 700, 'Tomorrow', INK, { letterSpacing: -.7 }) + right(24, 17, 500, 'Window 23 to 29 Dec')),
};
const STATES = {
  'Likely today': tall({ now: 3, likely: 3 }),
  'Signs seen on 24 Dec': tall({ now: 3, likely: 3, signs: 1 }),
  'Last day': tall({ now: 6, likely: 3 }),
  'Checked, next at 16:00': tall({ now: 2, likely: 3, wait: 1 }, { b: undefined, when: '16:00', wait: true }),
  'Opens in 3 days': tall({ likely: 3, wait: 1, range: '28 Dec to 3 Jan' }, { b: undefined, when: 'In 3 days', wait: true }),
};
const KEY = [['Task', 'Most important about this pig', 'Only when true', 'Left out'],
  ['Heat', 'Heat likely today, window 23 to 29 Dec', 'Signs yesterday · A check missed', 'Calendar, check 5 of 14'],
  ['Return', 'Return window 23 to 29 Dec, likely tomorrow', 'Signs yesterday · Last day', 'Calendar, “Morning check”'],
  ['Breeding', '2nd mating, semen JY001', '2 h late · Batch replaced', 'Clock times'],
  ['Pregnancy', 'Mated 28 days ago', 'Unclear on 22 Dec · Signs of return', 'Calendar'],
  ['Farrowing, waiting', 'Due tomorrow', '2 days late', 'Calendar'],
  ['Farrowing, running', 'Last piglet 12 min ago, 8 alive, 1 dead', '', 'Start time'],
  ['Sow check', 'Farrowed yesterday, 12 alive, 1 dead', 'Last day', 'Calendar'],
  ['Piglet processing', 'Iron and tails by tomorrow', '1 day late', 'Jobs already done'],
  ['Weaning', '12 piglets, 21 days old', '3 fostered · 2 days late', '']];
const COL = [230, 460, 330, 240], ROW = 56, BW = COL.reduce((a, b) => a + b) + 56;
const table = el('div', { ...FONT, width: BW, height: KEY.length * ROW + 40, boxSizing: 'border-box', padding: '20px 28px', background: '#FFFFFF', color: INK, borderRadius: 26, fontVariantNumeric: 'tabular-nums' }, KEY.map((r, n) => el('div', { display: 'flex', height: ROW, alignItems: 'center', ...(n ? { borderTop: `1px solid ${PALE}`, boxSizing: 'border-box' } : {}) }, r.map((c, i) => el('div', { width: COL[i], paddingRight: 16, boxSizing: 'border-box', fontSize: n ? (i === 1 ? 19 : 17) : 15, lineHeight: '23px', fontWeight: n && i === 1 ? 700 : n && i === 0 ? 600 : 500, letterSpacing: -.2, color: n && i < 2 ? INK : SOFT }, c)).join(''))).join(''));
const pens = (r) => [pen(10, r(-2), 'A05', '1376', 'Bred 20 d'), pen(10, r(-1), 'A04', '2457', 'Bred 19 d'), pen(10, r(0), 'A03', '3538', 'Bred 20 d', [['fix', 1], ['dose', 1]], 1), pen(10, r(1), 'A02', '4619', 'Bred 21 d'), pen(211, r(-2), 'B05', '3161', 'Bred 20 d'), pen(211, r(-1), 'B04', '4242', 'Bred 18 d'), pen(211, r(0), 'B03', '5323', 'Bred 20 d'), pen(211, r(1), 'B02', '6404', 'Bred 22 d')];
const isTall = (m) => /height: ?166px/.test(m), slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
module.exports = [...Object.entries(OPT), ...Object.entries(STATES)].map(([n, m], i) => ({ v: i < 3 ? 'options' : 'states', n, w: 410, h: isTall(m) ? 206 : 164, m: card(m, isTall(m) ? 206 : 164) }));
Object.assign(module.exports, { OPT, STATES, table, BW });
module.exports.page = () => { const boards = [{ f: 'key-list.dc.html', title: 'What matters most, task by task (please correct)', x: 0, y: 0, w: BW, h: KEY.length * ROW + 40, m: table }]; let y = KEY.length * ROW + 40 + 200;
  Object.entries(OPT).forEach(([n, m], i) => boards.push({ f: `return-${slug(n)}.dc.html`, title: `Return: ${n}`, x: i * 470, y, w: 390, h: 520, m: phone(m, { pens, tall: isTall(m) }) }));
  y += 520 + 200; Object.entries(STATES).forEach(([n, m], i) => boards.push({ f: `return-state-${slug(n)}.dc.html`, title: `B: ${n}`, x: (i % 3) * 490, y: y + Math.floor(i / 3) * 296, w: 410, h: 206, m: card(m, 206) }));
  return { page: { id: 'step7', name: 'Step 7, what matters most' }, boards, notes: { t: { x: 0, y: -230, text: 'First the information: one thing per task, about this pig', kind: 'title1', maxW: 2800 } } }; };
