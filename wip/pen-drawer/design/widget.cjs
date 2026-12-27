// The header as a widget. SHARED, the same for every production task: the name of the task top left, the action top right (or, when nothing is due, the word when it comes),
// the type sizes and the left edge. Everything under the name is the OWN ZONE, 326 wide, and belongs to the task. Two sizes, like iOS: the zone is 58 high (card 124) or, for a task that needs more, 100 (card 166). Never cram: take the tall one or leave something out.
const P = require('./parts.cjs'), { C, el, line, title, key, piece, H } = P;
const INK = () => C.ink, SOFT = () => C.quiet;   // the card is light in both states
const W = 370, OW = 326, OH = 58, TALL = 100, HEAD = 66, WAIT = '#DFE4E2';
// widget({ t: 'Heat', b: 'Check now' }, own)  or, not due:  widget({ t: 'Farrowing', when: 'Tomorrow', wait: true }, own). own = html, 326 x 58; widget({ ..., tall: true }, own) = 326 x 100.
// bg = html or svg behind everything, 370 x 124 (tall: 370 x 166), cut to the round corners of the card; ink = another colour for the name and the word on the right.
// name = size of the task's name (30 on the older pages, 24 in the chosen set, so that the key fact wins).
// tall: true = 100, or a number = any own height (the owner: "the widget is not a fixed height thing even though it should aim to be the same size")
const zone = (tall) => typeof tall === 'number' && (tall > 1 || tall === 0) ? tall : tall ? TALL : OH;
const widget = ({ t, b, when, wait, tall, bg, ink, plate, name = 30 }, own) => P.box(0, HEAD + zone(tall), { ...(tall === 0 ? { paddingTop: 10 } : {}), ...(wait ? { background: WAIT, boxShadow: 'none' } : {}), ...(plate ? { background: plate } : {}), ...(bg ? { position: 'relative', isolation: 'isolate' } : {}) }, bg ? `<div data-bg style="position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden">${bg}</div>` : '', line({ height: 46, alignItems: 'flex-start' }, title(0, t, name).replace(C.ink, ink || C.ink), wait ? el('span', { height: 42, marginTop: 1, paddingRight: 14, fontSize: 17, lineHeight: '42px', fontWeight: 600, letterSpacing: -.2, color: ink || C.ink, whiteSpace: 'nowrap' }, when) : key(b, { minWidth: 0, padding: '0 16px 1px', marginTop: 1 })), `<div data-own style="${P.css({ position: 'relative', width: OW, height: zone(tall) })}">${own}</div>`);
// one card on the gray ground, 410 x 164, for the sheets and the canvas
const card = (html, h = 164) =>   // 206 for a tall one
  el('div', { ...P.FONT, width: 410, height: h, boxSizing: 'border-box', padding: 20, background: C.ground, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased' }, html);
// the widget in the drawer with the map above and the daily tasks below, 390 x 520
const phone = (html, o = {}) => piece(HEAD + zone(o.tall), html, o.wait, o.pens, o.rows, o.page ? { ...o.ai, page: o.page } : o.ai);
// today is Friday 25 December 2026, 07:10. The shared part of each task:
const TASKS = {
  heat: { t: 'Heat', b: 'Check now' }, return: { t: 'Return', b: 'Check now' }, breeding: { t: 'Breeding', b: 'Start' }, pregnancy: { t: 'Pregnancy', b: 'Check now' },
  expected: { t: 'Farrowing', when: 'Tomorrow', wait: true }, farrowing: { t: 'Farrowing', b: 'Count' }, sow: { t: 'Sow check', b: 'Check now' },
  piglets: { t: 'Piglet processing', b: 'Record' }, weaning: { t: 'Weaning', b: 'Wean' },
};
module.exports = { ...P, INK, SOFT, W, OW, OH, TALL, HEAD, WAIT, widget, zone, card, phone, TASKS };
