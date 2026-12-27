// What the canvas page shows. rows: [task, [version for the owner, [[file, version, state, moment], ...]], ...]; the first version of a task is the one I would take.
const B = (v) => [['waitStart', '1st mating just done'], ['waitEnd', 'Most of the wait over'], ['second', '2nd mating due'], ['secondLate', '2nd mating late'], ['first', '1st mating due'], ['firstLate', '1st mating late']].map(([n, t]) => ['breeding', v, n, t]);
const L = (v, s) => s.map(([n, t]) => ['litter', v, n, t]), F = (v, s) => s.map(([n, t]) => ['farrowing', v, n, t]), C = (v, s) => s.map(([n, t]) => ['checks', v, n, t]), H = (v, s) => s.map(([n, t]) => ['heat', v, n, t]);
const HS = [['before', 'Weaned today'], ['expected', 'Heat likely'], ['noon', 'Checked this morning'], ['last', 'Likely days over']], RS = [['before', 'Weeks to wait'], ['middle', 'One of her days'], ['noon', 'Checked this morning'], ['last', 'Her last day']];
const FS = [['weeks', 'Weeks to wait'], ['days', 'Last days'], ['today', 'Due today'], ['overdue', 'Overdue']], FR = [['begun', 'Just begun'], ['between', 'Going well'], ['gap', 'A long gap'], ['oxytocin', 'Oxytocin given']];
const PS = [['before', 'First jobs tomorrow'], ['two', 'Two jobs open'], ['all', 'All jobs open'], ['some', 'Some done'], ['late', 'One late'], ['tagging', 'Tagging begun']], WS = [['before', 'Weeks to wait'], ['near', 'Close'], ['due', 'Weaning day'], ['late', 'Late']];
module.exports = {
  rows: [
    ['Breeding', [['two marks', B('Marks')], ['a line', B('Line')]]],
    ['Heat', [['her days', H('Days: Heat', HS)], ['a line', H('Line: Heat', HS)]]],
    ['Return', [['a line, then her days', [...H('Line: Return', RS.slice(0, 1)), ...H('Band: Return', RS.slice(1))]], ['a line', H('Line: Return', RS)]]],
    ['Pregnancy', [['a line, then the days', C('Pregnancy', [['before', 'Two days to wait'], ['due', 'Check due'], ['last', 'Last day'], ['late', 'Late']])]]],
    ['Farrowing', [['a line', F('Line', FS)], ['a ring', F('Ring', FS)], ['running', F('Line', FR)]]],
    ['Sow check', [['the days', C('Sow check', [['due', 'Check due'], ['helped', 'After a hard birth'], ['last', 'Last day']])]]],
    ['Piglet processing', [['the days', L('Days: Piglet processing', PS)], ['round marks', L('Marks: Piglet processing', PS)]]],
    ['Weaning', [['a line', L('Days: Weaning', WS)], ['a ring', L('Marks: Weaning', WS)]]],
  ],
  // [file, version, state, status of her pen, statuses around her, title]
  phones: [
    ['heat', 'Days: Heat', 'expected', 'Weaned 5 d', ['Weaned 5 d', 'Weaned 4 d', 'In heat'], 'Heat, due'],
    ['breeding', 'Marks', 'waitStart', 'Bred today', ['In heat', 'Bred 1 d', 'Weaned 5 d'], 'Breeding, waiting'],
    ['breeding', 'Marks', 'second', 'Bred 1 d', ['In heat', 'Bred 1 d', 'Weaned 5 d'], 'Breeding, due'],
    ['heat', 'Band: Return', 'middle', 'Bred 20 d', ['Bred 19 d', 'Bred 21 d', 'Bred 20 d'], 'Return, due'],
    ['farrowing', 'Line', 'weeks', 'Preg 62 d', ['Preg 61 d', 'Preg 63 d', 'Preg 62 d'], 'Farrowing, waiting'],
    ['farrowing', 'Line', 'between', 'Farrowing 3 h', ['Preg 113 d', 'Farrowing 1 h', 'Preg 116 d'], 'Farrowing, running'],
    ['litter', 'Days: Piglet processing', 'all', 'Litter 3 d', ['Litter 3 d', 'Litter 5 d', 'Litter 2 d'], 'Piglet processing, due'],
  ],
};
