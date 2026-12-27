// The test that was missing for step 9: the same facts on the clean header alone (text) and with the visual, side by side. Order changes from pair to pair.
const { key, big, card, facts, fact, val, chip, el } = require('./kit-round1.cjs'), { T } = {};
const g = (f, v, n) => require('./' + f + '.cjs').find((c) => c.v === v && c.n === n);
const clean = (name, right, list) => ({ w: 370, h: 113, m: card(name, right, el('div', { marginTop: 2 }, facts(list)), 113) });
const P = [
  ['Heat', clean('Heat', key('Check'), [['Expected', '24 or 25 Dec'], ['Last check', '27 Dec']]), g('heat', 'Days: Heat', 'expected')],
  ['Breeding, waiting', clean('Breeding', big('In 9 h'), [['1st mating', 'Yesterday 16:10'], ['2nd mating', 'Today 16:10']]), g('breeding', 'Marks', 'waitEnd')],
  ['Breeding, due', clean('Breeding', key('Start'), [['2nd mating', 'Now'], ['Semen', 'JY001']]), g('breeding', 'Marks', 'second')],
  ['Return', clean('Return', key('Check'), [['Heat possible', '23 to 29 Dec'], ['Today', '25 Dec']]), g('heat', 'Band: Return', 'middle')],
  ['Pregnancy', clean('Pregnancy', key('Check'), [['Check by', 'Sunday'], ['Bred', '27 Nov']]), g('checks', 'Pregnancy', 'due')],
  ['Farrowing, waiting', clean('Farrowing', big('In 52 days'), [['Bred', '24 Oct'], ['Due', '15 Feb']]), g('farrowing', 'Line', 'weeks')],
  ['Farrowing, running', clean('Farrowing', key('Count'), [['Alive', '3'], ['Counted', '50 min ago']]), g('farrowing', 'Line', 'gap')],
  ['Sow check', clean('Sow check', key('Check'), [['Check by', 'Sunday'], ['Piglets', '12']]), g('checks', 'Sow check', 'due')],
  ['Piglet processing', clean('Piglet processing', key('Record'), [['Iron, tails', 'By Sat'], ['Coccidiosis', 'By Sun'], ['Castrate, ear tag', 'By Tue']]), g('litter', 'Days: Piglet processing', 'all')],
  ['Weaning', clean('Weaning', big('In 15 days'), [['Planned', '9 Jan'], ['Piglets', '12']]), g('litter', 'Days: Weaning', 'before')],
];
module.exports = P.flatMap(([v, a, b], i) => (i % 3 === 1 ? [b, a] : [a, b]).map((c, j) => ({ v: `${i + 1}  ${v}`, n: 'AB'[j], w: 370, h: c.h, m: c.m.replace(/<h1 style="[^"]*">Piglet processing/, (x) => x.replace('font-size: 32px', 'font-size: 25px')) })));
