// Pregnancy check and Sow check: a check that may be done on three days. The three days are one band, as in Heat; before it opens, the line from Breeding.
const { G, T, SOFT, el, abs, txt, val, chip, fact, facts, key, big, card, daysRow } = require('./kit-round1.cjs');
const H = 154, out = [], add = (v, n, m, h = H) => out.push({ v, n, w: 370, h, m });
const tick = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M5.5 12.5l4.3 4.3L18.5 8"></path></svg>`;
const end = (x, o, c = '') => abs({ left: x, top: 0, width: 24, height: 24, borderRadius: 12, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', ...o }, c);
const wait = (name, right, p, a, b) => card(name, big(right), el('div', { paddingTop: 8 }, el('div', { position: 'relative', height: 24 }, abs({ left: 12, top: 9, width: 310, height: 6, background: T }), abs({ left: 12, top: 9, width: 12 + 286 * p, height: 6, borderRadius: '0 3px 3px 0', background: G }), end(0, { background: G }, tick), end(310, { background: '#FFFFFF', border: `3px solid ${SOFT}` })), facts([a, b], { marginTop: 8 })), H);
const D3 = { w: 65, end: '' }, FSS = [['Fri', '25'], ['Sat', '26'], ['Sun', '27']], WTF = [['Wed', '23'], ['Thu', '24'], ['Fri', '25']];
const more = (a, b) => ({ ...D3, end: abs({ right: 0, top: 33 }, fact(a, b, 'right')) });
const due = (name, days, win, today, label, o = D3) => card(name, key('Check'), daysRow(days, win, today, label, o), H);
add('Pregnancy', 'before', wait('Pregnancy', 'In 2 days', 26 / 28, ['Bred', '29 Nov'], ['Check', 'Sunday']));
add('Pregnancy', 'due', due('Pregnancy', FSS, [0, 2], 0, 'Check by Sunday'));
add('Pregnancy', 'last', due('Pregnancy', WTF, [0, 2], 2, 'Last day'));
add('Pregnancy', 'late', due('Pregnancy', [['Mon', '21'], ['Tue', '22'], ['Wed', '23'], ['', ''], ['Fri', '25']], [0, 2], 4, '', { w: 65, end: abs({ left: 2, top: -5 }, chip('2 days late')) }));
add('Sow check', 'due', due('Sow check', FSS, [0, 2], 0, 'Check by Sunday', more('Piglets', '12')));
add('Sow check', 'helped', due('Sow check', FSS, [0, 2], 0, 'Check by Sunday', more('Birth', 'Helped')));
add('Sow check', 'last', due('Sow check', WTF, [0, 2], 2, 'Last day', more('Piglets', '12')));
module.exports = out;
