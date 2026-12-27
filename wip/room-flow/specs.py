# Round 12. Every specimen is a preset of the one engine (room.js). P = a phone, N = the drawer alone, B = one part of it, S = a pen, MM = the small map, SH = a sheet alone.
# x = what the frame must show (checked by check.mjs): 'open' = the pen or pig that is open (None = nothing), 'has' = texts on screen, 'no' = texts that must not be there.
# Round 6's sheets are in git history (297b1c7b) and, as published, on the canvas.
def _x(d, open_, has, no):
    x = {}
    if open_ != 0: x['open'] = open_
    if has: x['has'] = has
    if no: x['no'] = no
    if x: d['expect'] = x
    return d
def P(id, cap, room='s1', do=None, open=0, has=None, no=None, **kw):
    start = {'room': room, 'still': 1}
    if do: start['do'] = do
    start.update(kw)
    return _x({'id': id, 'cap': cap, 'kind': 'phone', 'start': start}, open, has, no)
def _part(kind, part):
    def f(id, cap, room='s1', do=None, has=None, no=None, **kw):
        d = {'part': part, 'room': room}
        if do: d['do'] = do
        d.update(kw)
        return _x({'id': id, 'cap': cap, 'kind': kind, 'part': d}, 0, has, no)
    return f
N, B, S, MM, SH = _part('panel', 'panel'), _part('panel', 'bit'), _part('stall', 'stall'), _part('stall', 'mini'), _part('panel', 'sheet')
def X(n): return [['next']] * n
at = lambda s: [['stall', s]]
on = lambda t: [['enter', t]]
CL = [['close']]; FIN = [['finish'], ['finishGo']]
HEAT, BREED, RET, PREG, VAC, FAR, PROC = on('heat'), on('breed'), on('ret'), on('preg'), on('vac'), on('far'), on('proc')
IN = HEAT + at('A02') + [['heat', 'in']]; TO = IN + [['breed', 'A02']]
LANE_A = HEAT + at('A08') + [['heat', 'signs']] + X(6) + [['heat', 'in']] + X(2)             # along lane A: signs at A08, in heat at A14, and the end
rec = lambda a, *ev: [['record'], ['act', a]] + [list(e) for e in ev] + [['save']]
opt = lambda v: ('opt', v)
TEMP = lambda v: rec('temp', *[('key', c) for c in v])

def flow(room, frames):
    do, out = [], []
    for f in frames:
        do = do + f[2]; kw = f[3] if len(f) > 3 else {}
        out.append(P(f[0], f[1], room=room, do=list(do), **kw))
    return out

R = {'id': 'R', 'title': 'a. The room walk', 'lead': 'The walk is the room. The map stands behind everything, drawn to scale, and can be moved at any time. The card says what is on the pens; the production tasks are one short row under it.', 'groups': [
  {'label': 'Coming in', 'cells': [
    P('R1', 'Service 1. What is on the pens by kind, and the two tasks of the day.', open=None, has=['Service 1', 'Room walk', '54 pigs, batch 48', 'Fix', 'Watch', 'Feed', 'Asks', 'Heat check', 'Breeding', '1 late'], no=['Finish', 'Both sides', 'Start at']),
    P('R2', 'The small map grows while the room is moved by hand.', do=[['mini']], open=None, has=['Room walk']),
    P('R3', 'Turned round: for a worker who comes in by the other door.', do=[['turn']], open=None, has=['Service 2', 'B15'])]},
  {'label': 'What is behind a kind', 'cells': [
    P('R4', 'Watch: only its pens stay marked, and they are listed.', do=[['kind', 'watch']], open=None, has=['To watch', '2 left', 'Lame · day 3', 'Off feed · day 1']),
    P('R5', 'Feed: one change is one row with one tick. Under it only the pigs that get something else.', do=[['kind', 'feed']], open=None, has=['Feed changes', '1 left', 'Batch 48', '16 pigs', 'Previous 1.8 kg × 2', 'New 1.2 kg × 2', 'Confirm', 'Off feed · day 1']),
    P('R6', 'Asks.', do=[['kind', 'asks']], open=None, has=['Backfat sample', '0 of 5', 'Count the spare drinker nipples'])]},
  {'label': 'Feed', 'cells': [
    P('R7', 'Two changes in one room.', room='g1', do=[['kind', 'feed']], open=None, has=['Feed changes', '2 left', 'Batch 41', '29 pigs', 'Previous 1.2 kg × 2', 'New 1.3 kg × 2', '3 exceptions', 'Batch 38', '1 exception']),
    P('R8', 'Ticked: changed for all of them.', do=[['kind', 'feed'], ['fed', 'b48']], open=None, has=['All done', '16 pigs', 'Changed 07:10', 'Undo']),
    P('R9', 'On a pig of the change there is nothing to confirm. Only what is different about her is put down.', do=[['kind', 'feed']] + at('A10'), open='A10', has=['Batch 48 1.2 kg × 2', 'This pig 1.4 kg × 2', '+15% · Thin at weaning · 5 days left', 'Another amount', 'Couldn’t change']),
    P('R10', 'It could not be done: the reason is on her card, and a broken feeder is a fault as well.', do=[['kind', 'feed']] + at('A04') + [['feedfor', 'nofeed'], opt('why|Feeder broken'), ['save']], open='A04', has=['Not changed', 'Feeder broken', 'Undo'])]}]}
W = {'id': 'W', 'title': 'b. Along the pens', 'lead': 'The keys at the bottom go to the next stall and the one before, every stall in its order. A step is felt in the hand and marks nothing.', 'groups': [
  {'label': 'Stall by stall', 'cells': [
    P('W1', 'Nothing on her: one quiet line, and the way on is the filled key.', do=at('A01'), open='A01', has=['4812', 'Bred 1 d']),
    P('W2', 'Up.', do=at('A01') + X(1), open='A02', has=['4835', 'Weaned 5 d']),
    P('W3', 'A stall that is empty is a stop as well.', room='s2', do=at('A08') + X(1), open='A09', has=['Empty stall'])]},
  {'label': 'At the end of a lane', 'cells': [
    P('W4', 'The ways on are drawn where they run. The nearest is strong, and is the key.', do=LANE_A, open=None, has=['End of lane A', '1 in heat, 1 with signs', 'Lane B', 'from B15', 'Lane C']),
    P('W5', 'On the walk the card names what still waits in this lane.', do=at('A14') + X(2), open=None, has=['End of lane A', 'Still open', 'Lame · day 3', 'Lane B', 'Lane C']),
    P('W6', 'Gone to lane B. The map has turned with the worker.', do=at('A14') + X(3), open='B15', has=['4732']),
    P('W7', 'A task that leaves something behind offers the way back.', do=BREED + at('A09') + X(7), open=None, has=['End of lane A', 'Back to A07']),
    P('W8', 'After the last lane.', do=at('D08') + X(2) + [['go', 'lane:C']] + X(15) + [['go', 'lane:B']] + X(15) + [['go', 'lane:A']] + X(15), open=None, has=['Service 1', 'Leave Service 1', '1 feed change left']),
    P('W9', 'The last lane of a check: what was found, and its end.', do=LANE_A + [['go', 'lane:B']] + X(15) + [['go', 'lane:C']] + X(15) + [['go', 'lane:D']] + X(15), open=None, has=['Heat check', '1 in heat, 1 with signs', 'Start breeding', 'Finish'])]}]}
C = {'id': 'C', 'title': 'c. Her card', 'lead': 'The first tap shows the pig. Choose a category for an observation or an action and use the header to return.', 'groups': [
  {'label': 'A sow off her feed', 'cells': [
    P('C1', 'Monitor opens her feed observation.', room='f1', do=at('B20') + [['tab', 'ill']], open='B20', has=['Off feed', 'Other work', 'Left half her feed yesterday', 'How much did she eat today?', 'All', 'Some', 'Nothing'], no=['Recovered', 'Feed 2.25']),
    P('C2', 'Some: what usually helps is the filled key.', room='f1', do=at('B20') + [['tab', 'ill']] + [['how', 'w2|Some']], open='B20', has=['Ate some', 'Undo', 'Temperature', 'Less feed', 'Treat']),
    P('C3', 'All of it: she is no longer watched.', room='f1', do=at('B20') + [['tab', 'ill']] + [['how', 'w2|All']], open='B20', has=['Ate all of it', 'No longer watched']),
    P('C4', 'Another thing of the walk on the same sow: it is the next key.', do=at('B02') + [['tab', 'ill']] + [['how', 'w4|All']], open='B02', has=['Ate all of it', 'Next: note']),
    P('C5', 'Then the note.', do=at('B02') + [['tab', 'ill']] + [['how', 'w4|All'], ['tab', 'n:n1']], open='B02', has=['Ear tag torn. Check it holds.', 'Done']),
    P('C6', 'A temperature above normal makes the treatment the next step.', do=at('B02') + [['tab', 'ill']] + [['how', 'w4|Nothing']] + TEMP('40.6'), open='B02', has=['Ate nothing', 'Temperature 40.6 °C · above normal', 'Treat'])]},
  {'label': 'Other things on a pen', 'cells': [
    P('C7', 'Lame.', do=at('A05') + [['tab', 'ill']], open='A05', has=['Lame', 'Heat', 'How does she walk today?', 'Sound', 'Better', 'Same', 'Worse']),
    P('C8', 'Worse.', do=at('A05') + [['tab', 'ill']] + [['how', 'w1|Worse']], open='A05', has=['Worse', 'Treat', 'Temperature', 'Hospital pen']),
    P('C9', 'A fault.', do=at('B09') + [['tab', 'f:f1']], open='B09', has=['Drinker not working', 'Reported yesterday', 'Fixed', 'Not yet']),
    P('C10', 'A dose.', room='s2', do=at('A07') + [['tab', 'dose']], open='A07', has=['Amoxicillin 10 mL', 'Given', 'Not given']),
    P('C11', 'Piglets are counted.', room='f1', do=at('B15') + [['tab', 'lit']], open='B15', has=['Scours', 'How many today?', '4 yesterday', 'Record 4']),
    P('C12', 'Just found lame.', do=at('A02') + rec('condition', opt('what|Lame')), open='A02', has=['Lame', 'Seen today', 'Treat', 'Undo']),
    P('C13', 'The stage is primary and heat check is one tap away.', do=at('A02'), open='A02', has=['Weaned 5 days ago', 'Heat check']),
    P('C14', 'Dead: nothing waits for her any more.', do=at('A05') + rec('death', opt('cause|Found dead')), open='A05', has=['Dead', 'Found dead', 'Undo'])]}]}
E = {'id': 'E', 'title': 'd. Heat check and breeding', 'lead': 'Only what is seen is tapped. A sow of the check is a white pen, every other pen steps back; one in heat turns green, one with signs amber. Finish records the rest.', 'groups': [
  {'label': 'The heat check', 'cells': [
    P('E1', 'Laid over the walk.', do=HEAT, open=None, has=['Heat check', 'None in heat yet', '9 expected', 'Finish'], no=['Room walk', '31 left', 'Breeding']),
    P('E2', 'A sow: two answers, and up when there is nothing to see.', do=HEAT + at('A03'), open='A03', has=['No heat seen yet', 'In heat', 'Signs', '4851']),
    P('E3', 'In heat.', do=IN, open='A02', has=['In heat', 'Start breeding', 'Undo']),
    P('E4', 'Signs.', do=HEAT + at('A03') + [['heat', 'signs']], open='A03', has=['Signs of heat', 'Check again 15:30']),
    P('E5', 'What was found.', do=LANE_A + CL, open=None, has=['1 in heat', '1 with signs']),
    P('E6', 'Finish.', do=LANE_A + [['finish']], has=['Finish heat check?', '1 in heat', '1 with signs', 'No heat seen in the other 29', 'Hold to finish'], no=['did not open'])]},
  {'label': 'Breeding', 'cells': [
    P('E7', 'The task at rest: due, late and later today.', do=BREED, open=None, has=['Breeding', '4 matings left', '1 late', '12 later']),
    P('E8', 'Her dose is on the card, so one tap records the mating.', do=TO, open='A02', has=['Mating 1 of 2', 'In heat since', 'JY001', 'Boar 2051 · Duroc', 'Change', 'Record mating', 'Scan']),
    P('E9', 'Recorded.', do=TO + [['mate']], open='A02', has=['Mating 1 done', 'mating 2 tomorrow', 'Undo'], no=['Back to heat check']),
    P('E10', 'A scan of another dose asks first.', do=TO + [['scan'], ['scanned', 'JY003']], open='A02', has=['JY003 is not her dose', 'JY001 is planned for her', 'Scan again', 'Use JY003']),
    P('E11', 'Late.', do=BREED + at('C11'), open='C11', has=['Mating 2 of 2', '26 h since mating 1', 'Record mating']),
    P('E12', 'Before its time.', do=BREED + at('B02'), open='B02', has=['Mating 2 at 08:44', 'Record early', 'Scan'])]},
  {'label': 'Choosing a dose', 'cells': [
    P('E13', 'Her planned dose first, the others by the date they have to be used.', do=TO + [['dose']], has=['Dose for 4835', 'Planned for her', 'JY001', 'Others in the cooler', 'use by tomorrow', 'past its date']),
    P('E14', 'Scan. The scan is the confirmation.', do=TO + [['scan']], has=['Scan the dose', 'Enter by hand']),
    P('E15', 'A label nobody has seen: asked once, then known.', do=TO + [['scan'], ['scanned', 'JY118'], ['key', '2'], ['key', '0']], has=['JY118 is new', 'Boar number', 'Breed', 'Use JY118'])]}]}
F = {'id': 'F', 'title': 'e. Piglets', 'lead': 'What a litter is due for goes by its age. Everything due is ticked; what is not done today is taken off; one key records the rest.', 'groups': [
  {'label': 'Processing', 'cells': [
    P('F1', 'The task at rest.', room='f1', do=PROC, open=None, has=['Piglet processing', 'left', 'Farrowed 3 d']),
    P('F2', 'A litter of three days.', room='f1', do=PROC + at('B20'), open='B20', has=['10 piglets', '3 days old', 'Iron', 'Dock tail', 'Castrate', 'Coccidiosis', 'Not all', 'Record 4 jobs']),
    P('F3', 'One job not today.', room='f1', do=PROC + at('B20') + [['item', 'Castrate']], open='B20', has=['Record 3 jobs']),
    P('F4', 'Done.', room='f1', do=PROC + at('B20') + [['once', '']], open='B20', has=['10 piglets done', 'Undo']),
    P('F5', 'Fewer piglets: how many, and one reason.', room='f1', do=PROC + at('B20') + [['act', 'procfew']], has=['Not all 10', 'Piglets done', 'Record 4 jobs, 9 piglets']),
    P('F6', 'One job still to do.', room='f1', do=PROC + at('B20') + [['item', 'Castrate'], ['once', ''], ['item', 'Castrate']], open='B20', has=['10 piglets', 'Record castrate']),
    P('F10', 'A piglet that died and the jobs of the others are one record.', room='f1', do=PROC + at('B01') + [['act', 'procfew'], ['opt', 'why|Dead'], ['save', '']], open='B01', has=['1 piglet dead', '11 piglets done', 'Undo']),
    P('F11', 'The end, with one litter left out: it has its name, and the key leads back to it.', room='f1', do=PROC + at('B01') + [e for i in range(1, 27) for e in ([['once', '']] if i != 4 else []) + X(1)], open=None, has=['End of the piglet processing', '1 left', 'B04', 'Back', 'to B04', 'Finish'])]},
  {'label': 'Farrowing', 'cells': [
    P('F7', 'The task at rest.', room='f1', do=FAR, open=None, has=['Farrowing', '9 sows left', 'Due today']),
    P('F8', 'Under way.', room='f1', do=FAR + at('A03'), open='A03', has=['Farrowing now', 'Since 05:40', 'Piglets born', 'Farrowing finished']),
    P('F9', 'Ended.', room='f1', do=FAR + at('A03') + [['far', 'end']], open='A03', has=['Farrowed', '8 piglets', 'Undo'])]}]}
O = {'id': 'O', 'title': 'f. Other tasks', 'lead': 'The same card for every check and job.', 'groups': [
  {'label': 'Checks', 'cells': [
    P('O1', 'Pregnancy check.', room='s2', do=PREG + at('B04'), open='B04', has=['Is she pregnant?', 'Pregnant', 'Not pregnant', 'Recheck']),
    P('O2', 'Not pregnant.', room='s2', do=PREG + at('B04') + [['preg', 'no']], open='B04', has=['Not pregnant', 'rebreed queued', 'Undo']),
    P('O3', 'Recheck, in days.', room='s2', do=PREG + at('B04') + [['preg', 'recheck']], open='B04', has=['Recheck', 'Check again in', '3 d']),
    P('O10', 'In a pen without stalls the arrows go from pig to pig, by their tags.', room='gb', do=PREG + X(1) + [['preg', 'yes']] + X(1) + [['preg', 'no']] + X(1) + [['preg', 'recheck']] + X(1), open='A01#4349', has=['Is she pregnant?', 'Pregnant', 'Not preg.', '4349']),
    P('O4', 'Return check: in heat again.', room='s2', do=RET + at('A02') + [['ret', 'returned']], open='A02', has=['Returned to heat', 'Out of batch 46']),
    P('O5', 'A pen of a check: the sows are on the map.', room='g3', do=RET + at('A01'), open='A01', has=['Return check', 'Tap a sow back in heat']),
    P('O6', 'One of them, in her stall.', room='g3', do=RET + at('A01#9212'), open='A01#9212', has=['No heat seen yet', '9212'])]},
  {'label': 'A job for a whole pen', 'cells': [
    P('O7', 'Vaccination.', room='q1', do=VAC + at('A05'), open='A05', has=['8 to vaccinate', 'Record vaccination, all 8']),
    P('O8', 'Done.', room='q1', do=VAC + at('A05') + [['all']], open='A05', has=['Vaccinated', '8 pigs', 'Undo']),
    P('O9', 'Finish says what stays open.', room='s2', do=PREG + [['finish']], has=['Finish pregnancy check?', 'not checked'])]}]}
M = {'id': 'M', 'title': 'g. Every kind of room, to scale', 'lead': 'Every pen has its real proportions, and a room has one scale. A room of small pens is drawn larger than a room of big ones, so that both fit the hand. Nothing on an aisle is ever smaller than a fingertip.', 'groups': [
  {'label': 'On the walk', 'cells': [
    P('M1', 'Gestation 1: 200 stalls in four lanes, and boar pens.', room='g1', open=None, has=['203 pigs', 'Return check', 'Pregnancy check']),
    P('M2', 'The boar pens. Boars are numbers.', room='g1', do=at('E01') , open='E01', has=['2051', 'E01', 'Collected']),
    P('M3', 'Gestation barn: groups of fourteen.', room='gb', open=None, has=['A03', '14 pigs']),
    P('M4', 'Gestation 3: ten stalls in a pen, and stalls across the aisle from it.', room='g3', open=None, has=['83 pigs', 'A01', '10 pigs']),
    P('M5', 'Farrowing 1: the sow, and her litter under her.', room='f1', open=None, has=['Farrowing', 'Piglet processing', 'piglets']),
    P('M6', 'Nursery 1: pigs without tags. The pen is what is counted.', room='n1', open=None, has=['10 pigs', 'Vaccination']),
    P('M7', 'Quarantine 1: one lane of group pens.', room='q1', open=None, has=['8 pigs']),
    P('M8', 'Sick room: no production task.', room='sk', open=None, has=['14 pigs', 'C01', 'Dose', 'Watch', 'Empty']),
    P('M9', 'Service 2.', room='s2', open=None, has=['27 pigs', 'Return check', 'Pregnancy check'])]},
  {'label': 'Closer', 'cells': [
    P('M10', 'A group pen comes closer when it is opened, until every sow in it can be hit.', room='gb', do=at('A02') + [['tab', 'ill']], open='A02#4103', has=['4103', 'Thin', 'How does she look today?']),
    P('M11', 'Each stall on the cross aisle opens directly.', room='gb', do=RET + at('C05') + CL, open=None, has=['Return check']),
    P('M13', 'A tap on a cross aisle opens the stall directly.', room='gb', do=at('C05'), open='C05', has=['C05', 'Off feed']),
    P('M14', 'A task laid over the walk shows where it begins, also when that is at the far end.', room='gb', do=RET, open=None, has=['Return check', 'None returned yet', 'C01']),
    P('M12', 'A pen with stalls inside.', room='g3', do=at('A01'), open='A01', has=['A01', '10 pigs', '2726'])]}]}
H = {'id': 'H', 'title': 'h. What opens', 'lead': 'Level 2: the tint, white cards, a centred title and a square key to close.', 'groups': [
  {'label': 'Record', 'cells': [
    P('H1', 'From a pig: what is about her, and what is about her stall.', do=at('A02') + [['record']], has=['Record', '4835 · A02', 'This pig', 'Temperature', 'This stall', 'Fault']),
    P('H2', 'From the room, for several: what it is first, then the pigs.', do=[['record'], ['act', 'treat']] + at('A02') + at('A03'), open=None, has=['Treatment', '2 pigs', 'Continue, 2 pigs']),
    P('H3', 'Then the form.', do=[['record'], ['act', 'treat']] + at('A02') + at('A03') + [['pickGo'], ['opt', 'med|Amoxicillin']], has=['Treatment', '2 pigs', 'Amoxicillin', '10 mL']),
    P('H4', 'A measurement is typed.', do=at('A03') + [['record'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['key', '.'], ['key', '4']], has=['Temperature', '39.4', 'Add pigs', 'Record']),
    P('H5', 'Picking in a group pen.', room='gb', do=[['record'], ['act', 'temp']] + at('A03') + [['pickAll']], open=None, has=['Temperature', '14 pigs', 'None in A03', 'Continue, 14 pigs', 'Other pens']),
    P('H6', 'Finished: back in the walk.', do=HEAT + FIN, open=None, toast=1, has=['Room walk', 'Heat check finished'])]}]}
K = {'id': 'K', 'title': 'i. The parts', 'lead': 'Every part is one function with one job, used wherever it is needed.', 'groups': [
  {'label': 'A stall', 'cells': [
    S('K1', 'On the walk', s='A02'), S('K2', 'Something to do', s='A05'), S('K3', 'Open', s='A05', do=at('A05')), S('K4', 'Answered', s='A05', do=at('A05') + [['how', 'w1|Better']] + CL), S('K5', 'Not well', s='A05', do=at('A05') + [['how', 'w1|Worse']] + CL),
    S('K6', 'In the heat check', s='A02', do=HEAT), S('K7', 'In heat', s='A02', do=IN + CL), S('K8', 'Signs', s='A03', do=HEAT + at('A03') + [['heat', 'signs']] + CL), S('K9', 'Not in this task', s='A04', do=HEAT), S('K10', 'Empty', room='s2', s='A09')]},
  {'label': 'A crate and a pen', 'cells': [
    S('K11', 'Crate, with a litter', room='f1', s='B21'), S('K12', 'Processing due', room='f1', s='B21', do=PROC), S('K13', 'Group pen from afar', room='q1', s='A03'), S('K14', 'Nursery pen', room='n1', s='A02')]},
  {'label': 'The small map', 'cells': [MM('K15', 'Service 1'), MM('K16', 'Gestation barn', room='gb'), MM('K17', 'Farrowing 1, processing', room='f1', do=PROC)]},
  {'label': 'Parts of the card', 'cells': [
    B('K18', 'Pig and work', sel='.pig-content', room='f1', do=at('B20')), B('K19', 'After an answer', sel='.pig-content', do=at('B02') + [['tab','ill'],['how', 'w4|All'],['summary']]), B('K20', 'Answers', sel='.rm-ks', do=at('A05') + [['tab','ill']]),
    B('K21', 'Main key and others', sel='.rm-ks', do=at('A05') + [['how', 'w1|Worse']]), B('K22', 'A result', sel='.rm-hl', do=IN), B('K23', 'Jobs of a litter', sel='.rm-jbs', room='f1', do=PROC + at('B20') + [['item', 'Castrate']]),
    B('K24', 'The way on', sel='.rm-rail', do=at('A01')), B('K25', 'The way on while something is asked', sel='.rm-rail', do=at('A05')), B('K26', 'At the end of a lane', sel='.rm-rail', do=at('A15') + X(1)),
    B('K30', 'The way on with nothing open', sel='.rm-rail'), B('K27', 'Kinds on the walk', sel='.rm-kk'), B('K28', 'Production tasks', sel='.rm-strip'), B('K29', 'A task is open', sel='.rm-top', do=HEAT)]}]}
F1 = {'id': 'F1', 'title': 'Flow 1. Farrowing 1: the room walk', 'lead': '', 'groups': [{'label': 'Farrowing 1', 'cells': flow('f1', [
  ('L1', 'In the door.', [], dict(open=None, has=['Room walk', 'Farrowing', 'Piglet processing'])),
  ('L2', 'A tap on a crate.', at('B19'), dict(open='B19', has=['8337'])),
  ('L3', 'Up. Two buzzes: something waits here.', X(1), dict(open='B20', has=['Monitor'])),
  ('L4', 'Monitor, then Some.', [['tab', 'ill'], ['how', 'w2|Some']], dict(open='B20', has=['Ate some', 'Temperature'])),
  ('L5', 'Her temperature.', [['act', 'temp'], ['key', '3'], ['key', '8'], ['key', '.'], ['key', '9']], dict(has=['38.9'])),
  ('L6', 'Recorded.', [['save']], dict(open='B20', has=['Temperature 38.9 °C'])),
  ('L7', 'On.', X(1), dict(open='B21')),
])}]}
F2 = {'id': 'F2', 'title': 'Flow 2. Service 1: the heat check, a sow in heat, breeding, and back', 'lead': '', 'groups': [{'label': 'Service 1', 'cells': flow('s1', [
  ('J1', 'In the door.', [], dict(open=None, has=['Room walk', 'Heat check'])),
  ('J2', 'Heat check.', HEAT, dict(open=None, has=['None in heat yet'])),
  ('J3', 'The first sow.', at('A01'), dict(open='A01')),
  ('J4', 'Up.', X(1), dict(open='A02', has=['No heat seen yet'])),
  ('J5', 'In heat.', [['heat', 'in']], dict(open='A02', has=['In heat', 'Start breeding'])),
  ('J6', 'Breeding, with her dose.', [['breed', 'A02']], dict(open='A02', has=['Mating 1 of 2', 'Record mating'])),
  ('J7', 'Recorded.', [['mate']], dict(open='A02', has=['Mating 1 done'])),
  ('J8', 'Up: the next sow of the heat check.', X(1), dict(open='A03', has=['No heat seen yet'])),
  ('J9', 'The end of the lane.', X(13), dict(open=None, has=['End of lane A'])),
  ('J10', 'Lane B.', [['go', 'lane:B']], dict(open='B15')),
  ('J11', 'Finish.', CL + [['finish']], dict(has=['Finish heat check?', 'Hold to finish'])),
  ('J12', 'Back in the walk.', [['finishGo']], dict(open=None, has=['Room walk'])),
])}]}
SHEETS = [R, W, C, E, F, O, M, H, K, F1, F2]
