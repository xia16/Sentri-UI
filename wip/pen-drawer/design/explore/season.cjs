// Heat and Return: the two checks around a mating. Heat is one day, so it is said in words. Return is a stretch of days, so it is drawn: where today lies in it is what words hide.
// Today is Friday 25 December 2026. The Return sow was mated on 5 December: window = day 18 to 24 = 23 to 29 December, most likely day 20 to 22 = 25 to 27 December.
const { C, el, widget, card, TASKS, OW } = require('../widget.cjs');
const INK = C.ink, SOFT = C.quiet, LH = { 15: 20, 17: 22, 24: 30, 28: 34, 34: 40 };
/* ---- words: x, y inside the own zone (326 wide) ---- */
const txt = (x, y, size, weight, t, color = INK, o = {}) => el('div', { position: 'absolute', left: x, top: y, fontSize: size, lineHeight: `${LH[size]}px`, fontWeight: weight, letterSpacing: size > 24 ? -.9 : size > 17 ? -.6 : -.1, color, whiteSpace: 'nowrap', ...o }, t);
const middle = (c, y, size, weight, t, color) => txt(c - 60, y, size, weight, t, color, { width: 120, textAlign: 'center' });
const right = (y, size, weight, t, color, gap = 0) => txt(0, y, size, weight, t, color, { width: OW - gap, textAlign: 'right' });
const pair = (label, value, size = 34) => txt(0, -3, 15, 500, label, SOFT) + txt(0, 18, size, 700, value);   // the quiet word, and its value under it
const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);
// one row per version, two rows from the fifth card on
const row = (v, cards) => cards.map((c, i) => ({ v: i < 4 ? v : `${v} (2)`, w: 410, ...c }));
const at16 = { b: undefined, when: '16:00', wait: true }, in3 = { b: undefined, when: 'In 3 days', wait: true };

/* ==== HEAT, 124 high ==== */
const HEAT = [['Usual, weaned 5 days', 'Expected', 'Today'], ['Weaned 4 days', 'Expected', 'Today or tomorrow'], ['Weaned 3 days, first day', 'Expected', 'Tomorrow'], ['Weaned 7 days, nothing seen', 'Expected', '2 days ago'],
  ['Signs seen yesterday', 'Signs', 'Yesterday'], ['Signs just recorded', 'Signs', 'Today', at16], ['Morning done, nothing seen', 'Expected', 'Today', at16], ['Gilt, no date', 'Expected', 'Any day']];
const heatRow = (v, draw) => row(v, HEAT.map(([n, label, value, wait]) => ({ n, h: 164, m: card(widget({ ...TASKS.heat, ...wait }, draw(label, value))) })));
// what is worked out has a quiet word over it; what somebody saw is one full line
const heatDay = (label, value) => label === 'Signs' ? txt(0, 18, 34, 700, `Signs ${lower(value)}`) : pair(label, value);
const heatFound = (label, value) => label === 'Signs' ? pair(`Seen ${lower(value)}`, 'Signs') : pair(label, value);
const heatPhrase = (label, value) => `<div data-pair>${txt(0, 12, 24, 700, el('span', { marginRight: 6, ...(label === 'Signs' ? {} : { fontWeight: 500, color: SOFT }) }, label) + lower(value))}</div>`;

/* ==== RETURN, 166 high ==== */
const RETURN = [['Usual, 3rd of 7 days', { now: 2 }], ['First day, 23 December', { now: 0 }], ['After the likely days, 28 December', { now: 5, ends: 'tomorrow' }], ['Last day, 29 December', { now: 6, ends: 'today' }],
  ['Signs seen yesterday', { now: 2, signs: true }], ['Morning done', { now: 2, wait: at16 }], ['Mated 10 December', { wait: in3 }], ['Middle day, 26 December', { now: 3 }]];
const SHADE = { due: { window: '#CDD5D2', likely: '#97A59F', gone: '#DDE3E1' }, wait: { window: '#BDC6C2', likely: '#8F9D97', gone: '#CCD3D0' } };
const returnRow = (v, tall, draw) => row(v, RETURN.map(([n, o]) => { const drawn = tall && o.now != null, own = drawn ? 100 : 58;   // the window has not begun: nowhere to put today, so nothing is drawn
  return { n, h: own + 106, m: card(widget({ ...TASKS.return, tall: drawn, ...o.wait }, o.now == null ? pair('Window', '28 Dec to 3 Jan', 28) : draw(o, SHADE[o.wait ? 'wait' : 'due'])), own + 106) }; }));
const DAY = OW / 7, middleOf = (i) => (i + .5) * DAY;
// the row over the window: its two dates stand at its two ends. On the last day the end is said in words; signs take the place of the dates
const dates = (o) => o.signs ? txt(0, 0, 28, 700, 'Signs yesterday') : o.ends === 'today' ? txt(0, 7, 17, 500, 'Window', SOFT) + right(0, 28, 700, 'Ends today') : txt(0, 0, 28, 700, '23 Dec') + middle(OW / 2, 7, 17, 500, 'Window', SOFT) + right(0, 28, 700, '29 Dec');
// the window itself, seven days in one piece. fill = [from day, to day, colour]. Square inside and no shadow, so that it does not look like a switch or a slider
const BAR = 41, inBar = BAR + 3;
const stretch = (ground, fill) => el('div', { position: 'absolute', left: 0, top: BAR, width: OW, height: 26, borderRadius: 6, overflow: 'hidden', background: ground }, fill ? el('div', { position: 'absolute', left: fill[0] * DAY, top: 0, width: (fill[1] - fill[0]) * DAY, height: 26, background: fill[2] }) : '');
const today = (i) => { const c = middleOf(i); return `<svg width="14" height="8" viewBox="0 0 14 8" style="position:absolute;left:${c - 7}px;top:${BAR + 29}px;display:block"><path d="M7 0L14 8H0Z" fill="${INK}"/></svg>` + (i === 0 ? txt(0, BAR + 37, 15, 700, 'Today') : i === 6 ? right(BAR + 37, 15, 700, 'Today') : middle(c, BAR + 37, 15, 700, 'Today')); };
const toEnd = () => right(inBar, 15, 600, 'Window to 29 Dec', INK, 10);
const returnLikely = (o, s) => dates(o) + (o.signs ? stretch(s.window) + toEnd() : stretch(s.window, [2, 5, s.likely]) + middle(OW / 2, inBar, 15, 600, 'Most likely')) + today(o.now);
const returnLeft = (o, s) => dates(o) + stretch(s.gone, [o.now + .5, 7, s.likely]) + (o.signs ? toEnd() : '') + today(o.now);
const returnPlain = (o) => o.signs ? pair('Signs', 'Yesterday', 28) + right(24, 17, 500, 'Window to 29 Dec', SOFT) : o.ends === 'today' ? pair('Window', 'Ends today', 28) : pair('Window', '23 to 29 Dec', 28) + right(24, 17, 500, `Ends ${o.ends || 'Tuesday'}`, SOFT);

module.exports = [
  ...heatRow('Heat 1, the day', heatDay), ...heatRow('Heat 2, signs lead', heatFound), ...heatRow('Heat 3, one line', heatPhrase),
  ...returnRow('Return 1, today against the likely days', true, returnLikely), ...returnRow('Return 2, what is left', true, returnLeft), ...returnRow('Return 3, type only', false, returnPlain)];
