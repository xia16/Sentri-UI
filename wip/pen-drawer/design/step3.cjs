// Step 3: a task that is not due. The owner did not like the black card, nor my four text cards ("just a bunch of text").
// So the wait itself is the picture (wait2.cjs): seven ways, each on four real waits, and three of them in the whole drawer.
const { card, phone, pen, H } = require('./widget.cjs'), { IDEAS, CASES } = require('./wait2.cjs');
const pens = (r) => [pen(10, r(-2), 'A05', '1376', 'Preg 112 d'), pen(10, r(-1), 'A04', '2457', 'Preg 113 d'), pen(10, r(0), 'A03', '3538', 'Preg 113 d', [['fix', 1], ['dose', 1]], 1), pen(10, r(1), 'A02', '4619', 'Preg 111 d'), pen(211, r(-2), 'B05', '3161', 'Litter 1 d'), pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]), pen(211, r(0), 'B03', '5323', 'Farrowing 1 h', [['warn', 0]]), pen(211, r(1), 'B02', '6404', 'Farrowing 3 h')];
const ORDER = ['Ring', 'Dots', 'Steps', 'Leaf', 'Week', 'Number', 'Bar'], boards = [];
ORDER.forEach((k, j) => Object.entries(CASES).forEach(([n, c], i) => boards.push({ f: `wait-${k.toLowerCase()}-${n}.dc.html`, title: `${j + 1} ${k}, ${c.t}`, x: i * 490, y: j * 254, w: 410, h: 164, m: card(IDEAS[k](c)) })));
['Ring', 'Dots', 'Leaf'].forEach((k, j) => boards.push({ f: `wait-drawer-${k.toLowerCase()}.dc.html`, title: `${k} in the drawer`, x: 4 * 490, y: j * 610, w: 390, h: H, m: phone(IDEAS[k](CASES.farrowing), { pens }) }));
module.exports = () => ({ page: { id: 'step3', name: 'Step 3, not due' }, boards, notes: { t: { x: 0, y: -230, text: 'A task that is not due: the wait is the picture', kind: 'title1', maxW: 2350 } } });
