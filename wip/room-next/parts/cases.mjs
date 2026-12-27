/* Every case of one pen and one drawer. Each case is made by recording what a worker records, in a small room with the sow 1728 in stall A02, and is then drawn by the app itself.
   [id, what is true, how it is made (runs in the page), the task it belongs to, the kind of daily work it belongs to] */
export const GROUPS = [
  { name: 'What she is', note: 'No work today. The general map says how she is, nothing else.', cases: [
    ['S01', 'Weaned 2 days ago', 'W(2)', 'heat'], ['S02', 'Gilt, no heat yet', "sow1({ phase: 'open', gilt: 1, since: -150 })", 'heat'], ['S03', 'Bred 5 days ago', 'B(5)', 'ret'], ['S04', 'Pregnant 48 days', 'P(48)', 'vac'],
    ['S05', 'Found empty 3 days ago', "B(28); say({ do: 'preg', a: 'no' }); setNow(at(3, '07:10'))", 'heat'], ['S06', 'With her litter, nothing due', 'L(8)', 'proc'], ['S07', 'Boar', "sow1({ phase: 'boar', since: -900 }, { tag: 'JY00104', parity: 0 })", 'heat'], ['S08', 'Empty stall', 'none1()', 'heat'],
    ['S09', 'No ear tag', "sow1({ phase: 'open', since: -2 }, { tag: '' })", 'heat'] ] },
  { name: 'Heat check', note: 'Twice a day. The task says what to expect, the answer colours her pen until the round is finished.', cases: [
    ['H01', 'Expected today', 'W(5)', 'heat'], ['H02', 'Expected tomorrow', 'W(4)', 'heat'], ['H03', 'Her day has passed', 'W(7)', 'heat'], ['H04', 'Signs yesterday', "sow1({ phase: 'open', since: -5, signs: at(-1, '14:20') })", 'heat'], ['H05', 'Gilt, 1 heat so far', "sow1({ phase: 'open', gilt: 1, since: -205, heats: 1 })", 'heat'],
    ['H06', 'Marked: in heat', "W(5); say({ do: 'heat', a: 'in' })", 'heat'], ['H07', 'Marked: signs', "W(5); say({ do: 'heat', a: 'signs' })", 'heat'], ['H08', 'Tom marked her first', "W(5); say({ do: 'heat', a: 'in', who: 'Tom' })", 'heat'], ['H09', 'Round finished, no mark', "W(5); finishRound(R, 'heat')", 'heat'], ['H10', 'Not in this check', 'B1()', 'heat'] ] },
  { name: 'Breeding', note: 'Two matings, about 24 hours apart. The time between them is a wait, not work.', cases: [
    ['B01', 'In heat, not bred', "W(5); say({ do: 'heat', a: 'in' })", 'breed'], ['B02', 'In heat since yesterday', "W(5); say({ do: 'heat', a: 'in' }); setNow(at(1, '07:10'))", 'breed'], ['B03', '1st mating just recorded', "W(5); say({ do: 'heat', a: 'in' }); say({ do: 'mate', dose: 'JY001' })", 'breed'],
    ['B04', '2nd mating later today', "B1('14:30')", 'breed'], ['B05', '2nd mating in 1 hour', "B1('08:20')", 'breed'], ['B05b', 'Her hour has passed', "B1('05:10')", 'breed'], ['B06', '2nd mating is late', "B1('05:10'); setNow(at(0, '14:00'))", 'breed'], ['B07', '2nd mating recorded', "B1('07:05'); say({ do: 'mate', dose: 'JY001' })", 'breed'], ['B08', 'Did not stand', "B1('07:05'); say({ do: 'nostand' })", 'breed'], ['B09', '2nd mating missed', "B1('07:05'); setNow(at(2, '07:10'))", 'breed'] ] },
  { name: 'Return check', note: 'Day 18 to 24 after breeding.', cases: [
    ['R01', 'In the check', 'B(20)', 'ret'], ['R02', 'Marked: returned', "B(20); say({ do: 'ret', a: 'in' })", 'ret'], ['R03', 'Marked: signs', "B(20); say({ do: 'ret', a: 'signs' })", 'ret'], ['R04', 'Round finished, no mark', "B(20); finishRound(R, 'ret')", 'ret'] ] },
  { name: 'Pregnancy check', note: 'From day 25.', cases: [
    ['P01', 'To check', 'B(28)', 'preg'], ['P02', 'Late', 'B(33)', 'preg'], ['P03', 'Pregnant', "B(28); say({ do: 'preg', a: 'yes' })", 'preg'], ['P04', 'Not pregnant', "B(28); say({ do: 'preg', a: 'no' })", 'preg'], ['P05', 'Look again in 7 days', "B(28); say({ do: 'preg', a: 'again' })", 'preg'], ['P06', 'The second look is due', "B(28); say({ do: 'preg', a: 'again' }); setNow(at(7, '07:10'))", 'preg'] ] },
  { name: 'Vaccination and moving', note: '', cases: [
    ['V01', 'To vaccinate', 'P(85)', 'vac'], ['V02', 'Late', 'P(92)', 'vac'], ['V03', 'Vaccinated', "P(85); say({ do: 'vac' })", 'vac'], ['M01', 'To move', 'near(110)', 'move'], ['M02', 'Late', 'near(113)', 'move'] ] },
  { name: 'Farrowing and litter', note: 'Blue only here: something is going on now.', cases: [
    ['F01', 'Due in 2 days', 'near(112)', 'far'], ['F02', 'Over the date', 'near(117)', 'far'], ['F03', 'Giving birth', "near(114); birth(8, '06:55')", 'far'], ['F04', 'No piglet for 55 minutes', "near(114); birth(8, '06:15')", 'far'], ['F05', 'Finished', "near(114); birth(12, '07:00'); say({ do: 'far', a: 'end' })", 'far'],
    ['L01', 'Iron and tails due', 'L(2)', 'proc'], ['L02', 'Their last day has passed', 'L(6)', 'proc'], ['L03', 'Done', "L(2); say({ do: 'proc', a: 'iron' })", 'proc'] ] },
  { name: 'Daily work', note: 'All kinds look and behave alike. Only a dose or a feed change has a day, so only they can be late.', cases: [
    ['D01', 'Lame, day 4', "W(2, [lame1(-3)])", 'heat', 'watch'], ['D02', 'A dose', "W(2, [dose1(0, 1)])", 'heat', 'treat'], ['D03', 'A dose, 1 day late', "W(2, [dose1(0, 1)]); setNow(at(1, '07:10'))", 'heat', 'treat'], ['D04', 'A dose, just given', "W(2, [dose1(0, 1)]); say({ do: 'did', job: 'x1' })", 'heat', 'treat'], ['D05', 'Dose not given', "W(2, [dose1(0, 1)]); say({ do: 'skip', job: 'x1', a: 'Medicine is out' })", 'heat', 'treat'],
    ['D06', 'Drinker broken', "W(2, [fix1(-1)])", 'heat', 'fix'], ['D07', 'Drinker, just fixed', "W(2, [fix1(-1)]); say({ do: 'did', job: 'x3' })", 'heat', 'fix'], ['D08', 'A feed change', "B1('08:20', [feed1()])", 'breed', 'feed'], ['D09', 'Her own amount', "B1('08:20', [feed1('2.8 kg, thin')])", 'breed', 'feed'], ['D10', 'A note', "W(2, [note1()])", 'heat', 'note'] ] },
  { name: 'Several at once', note: 'The hard ones: what gives way when there is too much.', cases: [
    ['X01', 'Two things, and her task', "W(5, [dose1(0, 1), lame1(-3)])", 'heat', 'treat'], ['X02', 'Three things, and her task', "W(5, [dose1(0, 1), lame1(-3), fix1(0)])", 'heat', 'fix'], ['X03', 'Six things, and her task', "W(5, [dose1(0, 1), dose2(), lame1(-3), fix1(0), note1(), feed1()])", 'heat', 'treat'], ['X04', 'Two medicines, one given', "W(5, [dose1(0, 1), dose2()]); say({ do: 'did', job: 'x1' })", 'heat', 'treat'],
    ['X05', 'Late dose and late task', "B(33, [dose1(0, 1)]); setNow(at(1, '07:10'))", 'preg', 'treat'], ['X06', 'Broken thing, empty stall', 'none1([fix1(0)])', 'heat', 'fix'] ] },
  { name: 'Long words', note: 'Names from the medicine cupboard and from people are not as short as ours.', cases: [
    ['Z01', 'Long medicine name, late', "W(2, [Object.assign(dose1(0, 1), { title: 'Oxytetracycline LA 20 mL' })]); setNow(at(1, '07:10'))", 'heat', 'treat'], ['Z02', 'A long note', "W(5, [Object.assign(note1(), { title: 'She bites when you come from the left side, go in from the right and keep the board in front of you.' })])", 'heat', 'note'],
    ['Z03', 'A long repair', "W(5, [Object.assign(fix1(-1), { title: 'Slats broken at the back left corner', line: 'Reported by Marta, board laid over it' })])", 'heat', 'fix'], ['Z04', 'Own feed with a long reason', "B1('08:10', [feed1('2.8 kg, thin after a long illness')])", 'breed', 'feed'], ['Z05', 'Two watches and a long one', "W(5, [Object.assign(lame1(-12), { title: 'Swollen left hind leg' }), Object.assign(lame1(0), { id: 'x9', title: 'Off feed' })])", 'heat', 'watch'] ] },
];
/* group pens and pens without tags: from the sample rooms, by route. [id, what, room and place, task, kind] */
export const PENS = [
  ['G01', '130 pigs, one stage', 'h2', 'B03', 'vac', 'watch'], ['G02', 'Two stages, the task is for three of them', 'h2', 'A01', 'preg', 'treat'], ['G03', 'Stalls and loose, the pen itself is broken', 'h2', 'A02', 'preg', 'fix'], ['G04', 'Two loose pigs', 'h2', 'A03', 'preg', 'watch'], ['G05', 'Gilts, some with a heat so far', 'q1', 'A01', 'heat', 'watch'], ['G06', 'Sick pen, four pigs', 'sk', 'A03', null, 'treat'], ['G07', 'Nursery pen, no ear tags', 'n1', 'A05', 'vac', 'treat'],
];
/* the same drawer for everything that can be in hand. [name, route] */
export const DRAWERS = [
  ['A pig', 's1 open:B02'], ['A pig, her task is on', 's1 task:heat open:A05'], ['A pig, a kind of work is on', 's1 kind:watch open:B02'], ['A pig, just answered', 's1 task:heat open:A05 ans:in'],
  ['A group pen', 'h2 open:A01'], ['A group pen, its task is on', 'h2 task:preg open:A01'], ['A pen without tags', 'n1 open:A05'], ['A pen without tags, a kind of work is on', 'n1 kind:treat open:A05'],
  ['The room', 's1'], ['The room, a task is on', 's1 task:heat'], ['The room, a kind of work is on', 'h1 kind:fix'], ['The room, one feed step', 's1 kind:feed'], ['The room, two feed steps', 'g1 kind:feed'], ['The room, morning not finished', 's1 at:0/14:10'], ['A pig that is not in the task', 's1 task:heat open:B02'], ['A pig, a side job answered in a task', 's1 task:heat open:A05 did:j1'],
  ['Choosing pigs', 's2 task:preg open:B04 close select pig:B04 pig:B05'], ['The room, all done', 'sk time:1 ALLDONE'], ['A task, all done', 's1 task:heat finish-task dofinish:task task:heat'], ['The whole room as a plan', 's1 wide'],
];

/* every sheet that comes up over a room: name, route */
export const SHEETS = [
  ['A dose', 's1 open:D04 job:j4'], ['Watch', 's1 open:B02 job:j3'], ['Fix', 's1 open:B11 job:j2'], ['A note', 's1 open:B02 job:j5'], ['Feed, no pen in hand', 's1 kind:feed job:j6'], ['Feed, a pen with its own amount', 's1 open:A10 job:j6'],
  ['Why not given', 's1 open:D04 why:j4'], ['Finish a round', 's1 task:heat finish-task'], ['Finish, pigs not passed', 's2 task:preg finish-task'], ['Other work in this room', 'h1 switch'], ['Everything open in a pen', 'h2 open:A02 all'], ['The batch at a glance', 's1 task:heat heatlog'],
  ['Today', 's1 task:heat open:A03 ans:in today'], ['One pig', 's1 open:B02 profile:B02'], ['Choose the dose', 's1 task:breed open:A01 dose:A01'], ['Missed', 's1 task:breed at:2/06:30 missed'], ['Waits for signal', 's1 off task:heat open:A03 ans:in saved'],
  ['Form: treat', 's1 open:B02 form:treat'], ['Form: move', 's1 open:B02 form:move'], ['Form: foster', 'f1 open:B12 form:foster'], ['Form: mating', 's1 open:B02 form:mated'], ['Form: painted', 'q1 task:heat open:A01 form:paint'], ['Record', 's1 open:B02 record'],
];
/* the same moment before and now: name, route in round 5, route now */
export const PAIRS = [
  ['The pig card, room map', 's1 open:A13'], ['The pig card, breeding', 's1 task:breed open:A13'], ['The pig card, heat check', 's1 task:heat open:A13'], ['The heat check of the room', 's1 task:heat'], ['The feed sheet', 's1 kind:feed job:j6'], ['Finish', 's1 task:heat finish-task'], ['The room', 's1'], ['The whole room', 's1 wide'], ['Farrowing', 'f1 task:far open:A18'], ['Search', 's1 q:B0'], ['Rooms', 'home'],
];

/* the same pen while it is being used: name, route, pen */
export const USE = [
  ['Nothing done', 's1 task:heat', 'A05'], ['In the drawer', 's1 task:heat open:A05', 'A05'], ['Just closed', 's1 task:heat open:A05 close', 'A05'], ['Picked', 's1 task:heat select pig:A05', 'A05'], ['Not pickable', 's1 task:heat select pig:A05', 'A04'], ['Marked', 's1 task:heat open:A05 ans:in close', 'A05'], ['Marked, in the drawer', 's1 task:heat open:A05 ans:in', 'A05'], ['Marked with no signal', 's1 off task:heat open:A05 ans:in close', 'A05'],
  ['Room turned round', 's1 task:heat flip', 'A05'], ['Next morning', 's1 at:1/07:00 task:heat', 'A05'], ['Round finished', 's1 task:heat finish-task dofinish:task', 'A05'],
];

/* where the look is not settled: name, route, words under A, words under B, the style that turns A into B */
export const ALTS = [
  ['The sign of the task', 's1 task:heat', 'On every pen that is due', 'Only in the header', '.pl .r2 .li { display: none !important; }'],
  ['Late on the room map', 'f1 open:A19', 'Amber words and signs, every pen the same card', 'An amber edge round the pen too', '.pl:has(.mk.due), .pl:has(.t-late) { box-shadow: 0 0 0 2px var(--late-mark) !important; }'],
];
