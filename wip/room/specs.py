# The sheets: every specimen is a preset of the one engine (room.js). P = a phone, N = the bottom panel alone, H = a level-2 sheet alone, S = stalls alone.
# x = what the frame must show (checked by check.mjs): 'open' = the pen that is open (None = at rest), 'has' = texts on screen, 'no' = texts that must not be there.
def _x(d, open_, has, no):
    x = {}
    if open_ != 0: x['open'] = open_
    if has: x['has'] = has
    if no: x['no'] = no
    if x: d['expect'] = x
    return d
def P(id, cap, room='s1', view='prod', do=None, open=0, has=None, no=None, **kw):
    start = {'room': room, 'view': view, 'still': 1}
    if do: start['do'] = do
    start.update(kw)
    return _x({'id': id, 'cap': cap, 'kind': 'phone', 'start': start}, open, has, no)
def N(id, cap, room='s1', view='prod', do=None, open=0, has=None, no=None, **kw):
    part = {'part': 'panel', 'room': room, 'view': view}
    if do: part['do'] = do
    part.update(kw)
    return _x({'id': id, 'cap': cap, 'kind': 'panel', 'part': part}, open, has, no)
def S(id, cap, s, room='s1', view='prod', do=None, side='l', has=None, **kw):
    part = {'part': 'stall', 'room': room, 'view': view, 's': s, 'side': side}
    if do: part['do'] = do
    part.update(kw)
    return _x({'id': id, 'cap': cap, 'kind': 'stall', 'part': part}, 0, has, None)
def X(n): return [['next']] * n
st = lambda s: [['stall', s]]
CL = [['close']]
FIN = [['finish'], ['finishGo']]

# pieces reused by the sheets
S1_MID = X(2) + [['heat', 'in'], ['mate', '1']] + X(2) + [['heat', 'signs']] + X(2)       # B01 left unmarked, A02 in heat and bred, A03 unmarked, B03 signs, B04 unmarked, at A05
S1_OPEN = st('A02') + [['heat', 'in']] + CL                                                # one sow in heat and not bred yet
S1_BRED = st('B05') + [['mate', '2']] + st('A07') + [['mate', '2']] + st('C11') + [['mate', '2']] + st('D08') + [['mate', '3']] + CL   # every mating that is due, done
S2_WALK = [['next'], ['next'], ['tick', 'd1'], ['next'], ['tick', 'f2'], ['next'], ['tick', 'd2']]                                    # the Service 2 walk with everything ticked, at A12
NOTE = st('A02') + [['actions'], ['act', 'note'], ['opt', 'text|Ask the vet'], ['save']]
SAMPLE = [['req'], ['stall', 'A03'], ['key', '1'], ['key', '7'], ['save'], ['pickX']]
PICK2 = [['actions'], ['act', 'treat'], ['stall', 'A03'], ['stall', 'B03']]
S2_CLEAR = [['view', 'walk']] + S2_WALK + CL + [['view', 'prod']] + X(16) + CL                              # Service 2 with every must-do of the walk done, then every return-check pen stepped past
OWN = st('A01') + [['actions'], ['act', 'feedadj'], ['step', 'v|1'], ['opt', 'days|7 days'], ['save']]
DEVIATION = st('A03') + [['actions'], ['act', 'feedadj'], ['step', 'v|1'], ['opt', 'days|7 days'], ['save']]

def flow(room, frames):
    do, out = [], {}
    for f in frames:
        do = do + f[2]
        kw = f[3] if len(f) > 3 else {}
        out[f[0]] = P(f[0], f[1], room=room, do=list(do), **kw)
    return out

K = flow('s1', [
 ('K1', 'In the room. One batch, one job. The main key starts at the first pen that is due; that pen is ringed.', [], dict(open=None, has=['Heat check - Morning', 'Batch 48 · Day 5 of 7', 'to breed', 'Start at B01'])),
 ('K2', 'The first pen. Two answers; nothing behind yet.', X(1), dict(open='B01', has=['Heat due today', 'In heat', 'Signs'])),
 ('K3', 'Next. Nothing was recorded for B01: its stall still says due today. By rule a heat check marks only In heat and Signs; Finish records the rest.', X(1), dict(open='A02')),
 ('K4', 'In heat: she is ready to breed. The answer became a row with Undo.', [['heat', 'in']], dict(open='A02', has=['Ready to breed', 'In heat', 'Undo', 'Duroc', 'Record mating 1'])),
 ('K5', 'Mating 1 recorded: what, when, Undo, and when mating 2 is.', [['mate', '1']], dict(open='A02', has=['Mating 2 in 1 d', 'Mating 1', 'Tomorrow'])),
 ('K6', 'Two pens on: signs at B03. She is looked at again at 15:30.', X(2) + [['heat', 'signs']], dict(open='B03', has=['Signs · next 15:30'])),
 ('K7', 'B05: a mating 2 that is due now. The feed change she also carries is one row under her job.', X(3), dict(open='B05', has=['Mating 2 due now', 'Record mating 2', 'Feed change', 'Room walk'])),
 ('K8', 'Recorded. Two matings were planned: she is bred.', [['mate', '2']], dict(open='B05', has=['Bred · 2 matings'])),
 ('K9', 'The end of the alley. The Next key names the alley it goes to.', X(2) + [['mate', '2']] + X(11), dict(open='B15', has=['Alley 2'])),
 ('K10', 'Alley 2, walked back. The room turned itself and the header says so: ahead is still up.', [['time', '07:24']] + X(1), dict(open='C15', has=['facing Corridor', 'Turned round'])),
 ('K11', 'C11: a mating that is late.', X(2), dict(open='C11', has=['Mating 2 late 2 h'])),
 ('K12', 'D08: a third mating, due now.', [['mate', '2']] + X(3), dict(open='D08', has=['Mating 3 due now', 'Record mating 3'])),
 ('K13', 'Mating 3 recorded.', [['mate', '3']], dict(open='D08', has=['Bred · 3 matings'])),
 ('K14', 'C04 is in heat and left for later: she stays to do.', X(6) + [['heat', 'in']], dict(open='C04', has=['Ready to breed'])),
 ('K15', 'The last pen. With nothing ahead the Next key is Finish.', X(3), dict(open='C01', has=['Finish'])),
 ('K16', 'Finish asks once: what finishing will record, what stays open, and a hold whose key says what it records.', [['time', '07:42'], ['finish']], dict(has=['Finish heat check?', 'Finishing will record', '28 as not in heat', 'Every pig due today that is not marked', '1 ready to breed', '12 matings later today', 'Record 28 as not in heat', 'HOLD TO FINISH'])),
 ('K17', 'Ended with one sow left to breed. The stamp stands where Finish was and says so, with a flag; the main key goes to her.', [['finishGo']], dict(open=None, has=['Round ended', 'to breed', 'Go to C04'], no=['Round finished'])),
 ('K18', 'The room walk: the same map. Stalls say her stage; jobs sit on the gates.', [['time', '07:48'], ['view', 'walk']], dict(open=None, has=['Room walk', '2 asks', 'Fix', 'Watch', 'Note', 'Start at A01'])),
 ('K19', 'A01: a feed change. The amount for each feed leads; nothing to tick, and one key for when it could not be done. The map turned as the walk set off.', X(1), dict(open='A01', has=['Feed 1.2 kg × 2', '2.4 kg a day · was 3.6 kg', 'Couldn’t', 'Turned round'])),
 ('K20', 'B02: three jobs on one pen by urgency; her production is the last row.', X(1), dict(open='B02', has=['Ear tag torn. Check it holds.', 'Off feed · day 1', 'Feed 1.2 kg × 2', 'Production'])),
 ('K21', 'A condition: how is she today. Answer keys; a tap records it.', [['job', 'w4']], dict(has=['Off feed · day 1', 'No change', 'Better', 'Worse', 'Recovered'])),
 ('K22', 'Recorded: her row keeps the answer, with Undo. The row is the confirmation, so nothing else is said.', [['opt', 'how|Better']], dict(open='B02', has=['Better ·', 'Undo'])),
 ('K23', 'B09: a fault to fix. The whole row is the tick.', X(6), dict(open='B09', has=['Drinker not working', 'Reported yesterday · Lena'])),
 ('K24', 'Fixed: a tick, the time, and Undo. The row has not moved.', [['tick', 'f1']], dict(open='B09', has=['Fixed 07:', 'Undo'])),
 ('K25', 'What has no pen is behind one key: the asks.', CL + [['asks']], dict(has=['Asks', 'Backfat sample', '0 of 5', 'Count the spare drinker nipples'])),
 ('K26', 'The sample asks for a pig.', [['req']], dict(open=None, has=['Backfat sample', '0 of 5 · select a pig'])),
 ('K27', 'A measurement is typed. The pad opens empty and Record waits.', st('A03'), dict(has=['Backfat sample', '4851 · A03', 'Target 16–19 mm', 'Record', 'Back'])),
 ('K28', '17 mm.', [['key', '1'], ['key', '7']], dict(has=['17'])),
 ('K29', 'Counted: 1 of 5. The reading is said back right above the card, with a full Undo key.', [['save']], dict(toast=1, has=['1 of 5', 'Backfat 17 mm', '4851 · A03', 'Undo'])),
 ('K30', 'The last pen of the walk: Finish.', [['pickX'], ['ask', 'a1']] + X(10), dict(open='C03', has=['Finish', 'Feed 1.2 kg × 2'])),
 ('K31', 'Finishing confirms the feed changes once and lists what stays open.', [['time', '08:06'], ['finish']], dict(has=['Finish the room walk?', '16 feed changes', 'As changed to plan', 'Ear tag torn. Check it holds.', 'Backfat sample', '1 of 5', 'Confirm 16 feed changes'])),
 ('K32', 'Ended with the note still open. The feed bowls have left the gates and the key; the main key goes to the note.', [['finishGo']], dict(open=None, has=['Walk ended', 'Go to B02'], no=['Walk finished'])),
])
L = flow('s2', [
 ('L1', 'In the room. Two batches at different stages, one job in hand: the return check. Its due pens are filled blue; the pregnancy check’s due pens keep their words on white. A picker mark after the name opens the room’s tasks.', [], dict(open=None, has=['Return check', 'Batch 46 · Day 3 of 7', 'Start at A01'], no=['Pregnancy check', '2 tasks'])),
 ('L2', 'Its name opens the room’s tasks: the one in hand, then the other.', [['tasks']], dict(has=['Tasks', 'Return check', 'Pregnancy check', 'Batch 45 · Day 1 of 3', '9 to check'])),
 ('L3', 'The first pen. The facts name her batch. The return check asks the same two answers as the heat check.', [['sheetX']] + X(1), dict(open='A01', has=['Batch 46', 'Return check due', 'In heat', 'Signs'])),
 ('L4', 'A02 is in heat again: returned to heat, a result that is a no. Her stall takes the amber of a pen that needs someone, and her card says what happens next.', X(2) + [['ret', 'returned']], dict(open='A02', has=['Returned to heat', 'Undo', 'Rebreed queued', 'Out of batch 46'])),
 ('L5', 'Signs at A03.', X(2) + [['ret', 'signs']], dict(open='A03', has=['Signs · next 1 d'])),
 ('L6', 'A07: her check. What the walk carries is one row under her answers; the dose that is due leads with the solid tile it has on the gate. A tap shows them in the walk.', X(5), dict(open='A07', has=['In heat', 'Signs', 'Dose due · Lame', 'Room walk'])),
 ('L7', 'The last pen of batch 46: Finish.', X(6), dict(open='A14', has=['Finish'])),
 ('L8', 'Finish says what it records for the pigs not marked.', [['time', '09:27'], ['finish']], dict(has=['Finish return check?', '14 as not returned', 'Record 14 as not returned'])),
 ('L9', 'The pregnancy check takes over, said once above the bar. Batch 45 is walked back from here; the map stays as it is until the worker sets off.', [['finishGo']], dict(open=None, toast=1, has=['Return check finished', 'Pregnancy check', 'Start at B13'], no=['Turned round'])),
 ('L10', 'B13: a check that is late. The map turned as the worker set off; the header says so.', [['time', '09:31']] + X(1), dict(open='B13', has=['Preg check late', 'Pregnant', 'Not pregnant', 'Recheck', 'Turned round'])),
 ('L11', 'Pregnant.', [['preg', 'yes']], dict(open='B13', has=['Pregnant · day 30', 'Undo'])),
 ('L12', 'B11: not pregnant, and what happens next.', X(1) + [['preg', 'no']], dict(open='B11', has=['Not pregnant', 'Rebreed queued', 'Out of batch 45'])),
 ('L13', 'B10: check again, in days set by minus and plus.', X(1) + [['preg', 'recheck']], dict(open='B10', has=['Recheck in 3 d', 'Check again in'])),
 ('L14', 'The last pen. B05 was stepped past.', X(1) + [['preg', 'yes']] + X(1) + [['preg', 'yes']] + X(1) + [['preg', 'yes']] + X(1) + [['preg', 'yes']] + X(2) + [['preg', 'yes']], dict(open='B04', has=['Pregnant · day 28', 'Finish'])),
 ('L15', 'Finish: the one not checked stays open. Nothing is recorded, so the key is plain and says what it leaves.', [['time', '09:50'], ['finish']], dict(has=['Finish pregnancy check?', '1 not checked', 'B05', 'Finish with 1 open'], no=['HOLD TO FINISH'])),
 ('L16', 'The round is ended with one left to check: the stamp and the figure say so, and the main key goes to her.', [['finishGo']], dict(open=None, has=['Round ended', 'to check', 'Go to B05'], no=['Round finished', 'Pregnancy check finished'])),
 ('L17', 'The room walk: two doses, two to watch, one to fix.', [['time', '09:52'], ['view', 'walk']], dict(open=None, has=['Room walk', 'Dose', 'Fix', 'Watch'])),
 ('L18', 'B06: a condition to monitor.', X(1), dict(open='B06', has=['Thin · day 6', 'Feed +15% · 5 days left'])),
 ('L19', 'A07: the dose first, then the condition.', X(1), dict(open='A07', has=['Amoxicillin 10 mL', 'Dose 2 of 3 · injection', 'Lame · day 2'])),
 ('L20', 'Given: a tick, the time, and Undo.', [['tick', 'd1']], dict(open='A07', has=['Given 09:', 'Undo'])),
 ('L21', 'How is she today.', [['job', 'w2']], dict(has=['Lame · day 2', '4702 · A07', 'Better'])),
 ('L22', 'Recorded. Her row keeps the answer, with Undo.', [['opt', 'how|Better']], dict(open='A07', has=['Better ·', 'Undo'])),
 ('L23', 'B11: a feeder to fix.', X(1), dict(open='B11', has=['Feeder blocked', 'Reported 08:10 · Tom'])),
 ('L24', 'Fixed. A12 has a dose that is left for later.', [['tick', 'f2']] + X(1), dict(open='A12', has=['Meloxicam 5 mL', 'Finish'])),
 ('L25', 'Finish: the dose not given stays open, still with its solid tile. Nothing is recorded, so the key is plain.', [['time', '10:08'], ['finish']], dict(has=['Finish the room walk?', 'Meloxicam 5 mL', 'A12', 'Finish with 1 open'], no=['HOLD TO FINISH'])),
 ('L26', 'Ended with the dose not given: it is still offered.', [['finishGo']], dict(open=None, has=['Walk ended', 'Go to A12'], no=['Walk finished'])),
])
def cells(d, a, b): return [d[k] for k in list(d)[a:b]]

SHEETS = [
 {'id': 'O', 'title': 'Options first: stepping, and finishing', 'lead': 'Three real options for each of the two parts in doubt, on live phones. The pick carries the tag. Stepping: C, because the thumb never leaves one spot and a slip of the thumb records nothing. The walk and finishing: C, because a main key takes the worker from pen to pen without the map, Finish has one named place that never moves, and it turns dark only when the walking is over.',
  'groups': [
   {'label': 'Stepping pen to pen', 'cells': [
     P('O1', 'A. Arrows by the tag in the card header (Astra’s). 40 px, at the top, away from the thumb.', do=st('A02'), opt={'rail': 'head'}, open='A02'),
     P('O2', 'B. A rail at the bottom whose Next key also records "No heat" for the pen it leaves. One tap a pig, but a slip records a result.', do=st('A02'), opt={'rail': 'rec'}, open='A02', has=['No heat']),
     P('O3', 'C. PICKED. Previous and Next: two keys 72 by 64 at the very bottom, her tag between them. Next only moves.', do=st('A02'), open='A02', no=['No heat']),
     P('O4', 'C, one tap later. The keys have not moved; A02 was not marked and still says due today. By rule a check marks only what is seen; Finish records the rest.', do=st('A02') + X(1), open='A03'),
   ]},
   {'label': 'The walk and finishing', 'cells': [
     P('O5', 'A. Astra’s row: the view, add, Finish. Calm, but a pen is only opened from the map, and nothing says where to go next.', opt={'bar': 'astra'}, open=None),
     P('O6', 'B. Leaving the room finishes. No Finish key, but the back arrow now means two things.', do=[['exit']], opt={'fin': 'leave'}, has=['Leave Service 1?']),
     P('O7', 'C. PICKED. One job, three named keys, one main key. The main key walks the round: Start at, then Continue at.', open=None, has=['Start at B01', 'Room walk', 'Actions', 'Finish']),
     P('O8', 'C. Finish keeps its place. With nothing left to go to, the main key goes and Finish is the dark key.', room='s2', do=S2_CLEAR, open=None, has=['Finish'], no=['Continue at', 'Start at', 'Go to']),
     P('O9', 'C. Finish asks once and is confirmed by a hold, so a bounce of the thumb cannot close a round.', do=S1_MID + CL + [['finish']], has=['Finish heat check?', 'HOLD TO FINISH']),
   ]},
  ]},
 {'id': 'A', 'title': 'a. The stall', 'lead': 'One stall in every moment: her tag top left (last four digits), the pen code top right, one status line with one mark. Jobs that are not production sit on the stall’s own gate: solid when it must be done (a dose, a fault), pale when it is to know about or to read, a green tick when done or recorded today. What must be done always shows first, and so does the kind chosen in the key; +N counts only the quiet rest. In the walk every stall keeps the gate gutter, so tags and codes hold one edge. A moment only adds a ring, a tint or a tick; nothing inside moves.',
  'groups': [
   {'label': 'Production view: one mark and one fill per status', 'cells': [
     S('A1', 'To do now: the mark is the job’s own icon', 'A02', has=['4835', 'A02', 'Heat due today']), S('A2', 'To do now: in heat, to breed', 'A02', do=S1_OPEN, has=['Ready to breed']), S('A3', 'Late', 'C11', has=['Mating 2 late 2 h']),
     S('A4', 'Later today, with the time', 'A01', has=['Mating 2 at 08:20']), S('A5', 'Later, in days', 'A06', has=['Heat due in 2 d']), S('A6', 'A good result', 'B05', side='r', do=st('B05') + [['mate', '2']] + CL, has=['Bred · 2 matings']),
     S('A7', 'A result that is a no: amber, it needs someone', 'A02', room='s2', do=st('A02') + [['ret', 'returned']] + CL, has=['Returned to heat']), S('A8', 'Nothing planned', 'B14', room='s2', side='r', has=['Pregnant · day 41']), S('A9', 'Empty stall', 'A09', room='s2', has=['A09', 'Empty']),
   ]},
   {'label': 'Walk view: her stage in words, jobs as discs on the gate', 'cells': [
     S('A10', 'No job', 'A02', view='walk', has=['Weaned 5 d']), S('A11', 'Feed change: to know about', 'A01', view='walk', has=['Bred 1 d']), S('A12', 'To watch', 'A05', view='walk'), S('A13', 'To fix: solid, it must be done', 'B09', view='walk', side='r'),
     S('A14', 'A dose: solid', 'A12', room='s2', view='walk'), S('A15', 'A pen note: pale, it is read', 'A02', view='walk', do=NOTE + CL), S('A16', 'A sample taken today: a tick', 'A03', view='walk', do=SAMPLE),
     S('A17', 'Two jobs: the dose above', 'A07', room='s2', view='walk'), S('A18', 'Three jobs: the most urgent and +2', 'B02', view='walk', side='r', has=['+2']), S('A19', 'A job done', 'B09', view='walk', side='r', do=st('B09') + [['tick', 'f1']] + CL),
     S('A31', 'A one-pig feed deviation: watched', 'A03', view='walk', do=DEVIATION + CL), S('A32', 'A feed change confirmed at Finish: nothing is left on the gate', 'A01', view='walk', do=FIN),
   ]},
   {'label': 'Moments', 'cells': [
     S('A20', 'Open: the ink ring', 'A02', do=st('A02')), S('A21', 'Open, in the walk', 'A05', view='walk', do=st('A05')), S('A30', 'Next: the pen the main key goes to', 'B01', side='r', next=1), S('A22', 'Picked for an action: a darker fill and a tick', 'A03', do=[['actions'], ['act', 'condition'], ['stall', 'A03']]),
     S('A23', 'Its kind chosen in the key: its tint, no ring', 'A05', view='walk', do=[['chip', 'watch']]), S('A33', 'Chosen in the key: that job shows first', 'B02', view='walk', side='r', do=[['chip', 'feed']]), S('A34', 'A must-do and the chosen kind both show', 'B02', view='walk', side='r', do=st('B02') + [['actions'], ['act', 'fault'], ['opt', 'dev|Drinker'], ['opt', 'how|Leaking'], ['save'], ['close'], ['chip', 'feed']]), S('A24', 'Right side of the alley: mirrored', 'B01', side='r'), S('A25', 'Open and late', 'C11', do=st('C11')),
   ]},
   {'label': 'In place', 'cells': [
     P('A26', 'At rest', open=None), P('A27', 'A pen open', do=st('A03'), open='A03'), P('A28', 'Picking pigs for an action: the card turns into the dark key', do=PICK2, has=['2 selected']), P('A29', 'The walk', view='walk', do=st('A05'), open='A05'),
   ]},
  ]},
 {'id': 'B', 'title': 'b. Status words and colours', 'lead': 'Blue is to do now. Amber needs someone: late, or a result that is a no. White is everything that is not for now, and it says when. Five marks, one meaning each: the job’s own icon is to do now (a flame for heat, a tube for a mating, an arrow for the return check, a scan for the pregnancy check), a clock is later, a tick is a good result, a filled cross is a result that is a no, an exclamation mark is late. No line is longer than 18 characters. A result that is a no takes the amber of a pen that needs someone, with its cross: she is out of her batch and someone decides what is next.',
  'groups': [
   {'label': 'The five marks', 'cells': [
     S('B1', 'The job’s icon: to do now', 'B01', side='r'), S('B2', 'Clock: later, and when', 'A01'), S('B3', 'Tick: a good result', 'B05', side='r', do=st('B05') + [['mate', '2']] + CL),
     S('B4', 'Filled cross: a result that is a no', 'A02', room='s2', do=st('A02') + [['ret', 'returned']] + CL), S('B5', 'Exclamation mark: late', 'C11'),
   ]},
   {'label': 'Heat check', 'cells': [
     S('B6', 'Due now', 'A02', has=['Heat due today']), S('B7', 'Due later, with when', 'B14', side='r', has=['Heat due in 3 d']), S('B8', 'Signs: looked at again next round', 'B03', side='r', do=st('B03') + [['heat', 'signs']] + CL, has=['Signs · next 15:30']),
     S('B9', 'In heat, said as what it means: the mark is the mating tube', 'A02', do=S1_OPEN, has=['Ready to breed']), S('B10', 'Not marked, after Finish: only the next time', 'B01', side='r', do=FIN, has=['Heat due 15:30']),
   ]},
   {'label': 'Breeding: mating 1, 2 and 3', 'cells': [
     S('B11', 'Mating 1 done', 'A02', do=S1_OPEN + st('A02') + [['mate', '1']] + CL, has=['Mating 2 in 1 d']), S('B12', 'Mating 2 waiting', 'A01', has=['Mating 2 at 08:20']), S('B13', 'Mating 2 due', 'B05', side='r', has=['Mating 2 due now']),
     S('B14', 'Mating 2 late', 'C11', has=['Mating 2 late 2 h']), S('B15', 'Bred', 'B05', side='r', do=st('B05') + [['mate', '2']] + CL, has=['Bred · 2 matings']),
     S('B16', 'A third is planned', 'B08', side='r', do=st('B08') + [['mate', '2']] + CL, has=['Mating 3 in 1 d']), S('B17', 'Mating 3 waiting', 'C13', has=['Mating 3 at 09:45']), S('B18', 'Mating 3 due', 'D08', side='r', has=['Mating 3 due now']),
     S('B19', 'Bred, three matings', 'D08', side='r', do=st('D08') + [['mate', '3']] + CL, has=['Bred · 3 matings']),
   ]},
   {'label': 'Return check', 'cells': [
     S('B20', 'Due now', 'A01', room='s2', has=['Return check due']), S('B21', 'Signs', 'A03', room='s2', do=st('A03') + [['ret', 'signs']] + CL, has=['Signs · next 1 d']),
     S('B22', 'Returned', 'A02', room='s2', do=st('A02') + [['ret', 'returned']] + CL, has=['Returned to heat']), S('B23', 'Not marked, after Finish', 'A01', room='s2', do=FIN, has=['Next check in 1 d']),
   ]},
   {'label': 'Pregnancy check', 'cells': [
     S('B24', 'Due now', 'B05', room='s2', side='r', has=['Preg check due']), S('B25', 'Due later', 'B12', room='s2', side='r', has=['Preg check in 2 d']), S('B26', 'Late', 'B13', room='s2', side='r', has=['Preg check late']),
     S('B27', 'Pregnant', 'B05', room='s2', side='r', do=st('B05') + [['preg', 'yes']] + CL, has=['Pregnant · day 28']), S('B28', 'Not pregnant', 'B06', room='s2', side='r', do=st('B06') + [['preg', 'no']] + CL, has=['Not pregnant']),
     S('B29', 'Recheck', 'B07', room='s2', side='r', do=st('B07') + [['preg', 'recheck']] + CL, has=['Recheck in 3 d']), S('B30', 'Nothing planned', 'B14', room='s2', side='r', has=['Pregnant · day 41']),
   ]},
   {'label': 'The same words and marks in the pen card', 'cells': [
     N('B31', 'To do now', do=st('B05'), open='B05', has=['Mating 2 due now']), N('B32', 'Late', do=st('C11'), open='C11', has=['Mating 2 late 2 h']), N('B33', 'Later', do=st('A01'), open='A01', has=['Mating 2 at 08:20']),
     N('B34', 'A good result', do=st('B05') + [['mate', '2']], open='B05', has=['Bred · 2 matings']), N('B35', 'A result that is a no', room='s2', do=st('A02') + [['ret', 'returned']], open='A02', has=['Returned to heat']),
   ]},
  ]},
 {'id': 'C', 'title': 'c. Two views of one map', 'lead': 'Production: what is to do now, or when the next to-do is. Walk: where each pig is in production, in words, and a disc for every job that is not production. Never both at once. The map is the whole room: it pans freely, both ways, and there are no tabs. In a wide room the header says which alley of how many, and which door is ahead. In a wide room the next alley peeks at the edge of the screen. With two batches only the task in hand fills its due pens blue; the other task’s due pens keep their words and icon on white, and the bar names the one in hand.',
  'groups': [
   {'label': 'Service 1, the same pens', 'cells': [
     P('C1', 'Production', do=S1_MID + CL, open=None), P('C2', 'Walk', do=S1_MID + CL + [['view', 'walk']], open=None, has=['Bred today']), P('C3', 'Walk, one kind chosen in the key: the chip and its pens take its tint, and the pens show that job first', view='walk', do=[['chip', 'feed']], open=None),
   ]},
   {'label': 'A wide room is one map', 'cells': [
     P('C4', 'Alley 1 of 2: alley 2 peeks at the right edge', do=[['look', 'A08']], open=None, has=['facing Service 2']), P('C5', 'Panned half way: rows B and C stand back to back', do=[['look', 'A08']], pan=179, open=None), P('C6', 'Alley 2 of 2: alley 1 peeks at the left edge; row D is shorter, its last stalls are empty', do=[['look', 'C08']], open=None),
   ]},
   {'label': 'Service 2, two batches: each pen says its own job, with that job’s icon', 'cells': [
     P('C7', 'Production, return check in hand: its due pens are filled; the pregnancy check’s keep their words on white. The Room walk key says what waits there', room='s2', open=None, has=['3 to do'], no=['2 tasks']), P('C8', 'Pregnancy check in hand: the fill moves to its pens; the bar names the job', room='s2', do=[['task', 'preg']], open=None, has=['Pregnancy check', 'to check']), P('C9', 'Walk', room='s2', view='walk', open=None),
   ]},
   {'label': 'One pig in both views', 'cells': [
     P('C10', 'Production: her job, then one row for what the walk carries', do=st('B02'), open='B02', has=['Record mating 2 early', 'Off feed']), P('C11', 'Walk: the jobs by urgency, then production as the last row', view='walk', do=st('B02'), open='B02', has=['Mating 2 at 08:44', 'Production']),
   ]},
  ]},
 {'id': 'D', 'title': 'd. The stepper', 'lead': 'Previous and Next are the main control: two keys 72 by 64 at the very bottom, always in the same spot, her tag between them. Next only moves and records nothing. At rest the main key stands in the same place and says where it goes. The map is never needed to move on; it follows. When the room turns, the header says so and names the door ahead. A rule and 26 px keep the keys that record apart from the keys that move.',
  'groups': [
   {'label': 'The rail, pen open', 'cells': [
     N('D1', 'First pen: nothing behind, Previous is empty', do=X(1), open='B01'), N('D2', 'A pen behind needs something: Previous goes there', do=st('A03'), open='A03'), N('D3', 'After an answer the keys are the same', do=X(2) + [['heat', 'in']], open='A02'),
     N('D4', 'The next pen is in the other alley: the key names it', do=st('B15'), open='B15', has=['Alley 2']), N('D5', 'Nothing ahead: the key is Finish', room='s2', do=X(16), open='A14', has=['Finish']),
     N('D6', 'Finished and nothing ahead: Next stays in its place, greyed', room='s2', view='walk', do=S2_WALK + FIN + st('A12'), open='A12', no=['Finish']), N('D7', 'The walk: the same rail', view='walk', do=X(2), open='B02'),
   ]},
   {'label': 'At rest: the main key', 'cells': [
     N('D8', 'Before the first pen: Start at', open=None, has=['Start at B01']), N('D9', 'Mid-round: Continue at', do=S1_MID + CL, open=None, has=['Continue at B05', 'Finish']), N('D10', 'Nothing ahead in the round, and the walk holds three must-do jobs: the main key goes there and Finish waits', room='s2', do=X(16) + CL, open=None, has=['Room walk · 3 to do', 'Finish'], no=['Continue at', 'Start at']), N('D21', 'Nothing left to go to: no main key; Finish is the dark key', room='s2', do=S2_CLEAR, open=None, has=['Finish'], no=['Continue at', 'Start at', 'to do']),
     N('D11', 'Ended with five left to breed: the stamp says ended, the figure what is left, the main key where', do=S1_OPEN + FIN, open=None, has=['Round ended', '5', 'to breed', 'Go to A02']), N('D12', 'Finished, nothing due: the figure says when the next thing is; the main key goes to the walk’s must-do job', do=S1_BRED + FIN, open=None, has=['Round finished', '08:20', 'next mating'], no=['Continue at', 'Go to']),
   ]},
   {'label': 'Four steps, thumb in one place', 'cells': [
     P('D13', 'Start', do=X(1), open='B01'), P('D14', 'Next', do=X(2), open='A02'), P('D15', 'In heat, mating 1, Next', do=X(2) + [['heat', 'in'], ['mate', '1']] + X(1), open='A03'), P('D16', 'Previous: back at A02, her answer is there with Undo', do=X(2) + [['heat', 'in'], ['mate', '1']] + X(1) + [['back']], open='A02', has=['Mating 1', 'Undo']),
   ]},
   {'label': 'Turning and alleys', 'cells': [
     P('D17', 'Heading for Service 2: the header names the door ahead', open=None, has=['facing Service 2']), P('D18', 'Turned by hand (the key top right): the whole room turns half a turn; the header says so until the next tap', do=[['turn']], open=None, has=['Turned round · facing Corridor']), P('D19', 'The end of an alley: the key names the next one', do=st('B15'), open='B15', has=['Alley 2']),
     P('D20', 'One tap later: alley 2, walked back. The room turned itself; the header says so.', do=st('B15') + X(1), open='C15', has=['facing Corridor']),
   ]},
  ]},
 {'id': 'E', 'title': 'e. The pen card', 'lead': 'One skeleton for every case: her facts, Actions and close on top; then, in Production, her production job and under it one row for what the walk carries on this pen, led by the most urgent job with the tile it has on the gate; in the Walk, one row per job by urgency, then production as the last row. Each view has one row that leads to the other. A result that is a no says what happens next. An answer becomes a row that says what was recorded, when, and Undo. A tick-off is the whole row with a round tick and, once done, a tick, the time and Undo; a chevron opens a sheet. The room bar is never shown under it and the map stays in view.',
  'groups': [
   {'label': 'Heat check and breeding', 'cells': [
     P('E1', 'Heat due today', do=st('A02'), open='A02', has=['In heat', 'Signs']), P('E2', 'In heat: ready to breed', do=st('A02') + [['heat', 'in']], open='A02', has=['Record mating 1']), P('E3', 'Mating 1 recorded', do=st('A02') + [['heat', 'in'], ['mate', '1']], open='A02', has=['Mating 1', 'Undo']),
     P('E4', 'Signs: an answer that waits, so a clock', do=st('B03') + [['heat', 'signs']], open='B03', has=['Signs', 'Undo']), P('E5', 'Heat due in 2 d: never blocked', do=st('A06'), open='A06', has=['In heat']), P('E6', 'Not marked, after Finish: her card says what Finish recorded, and she is still answerable', do=FIN + st('B01'), open='B01', has=['Heat due 15:30', 'In heat', 'Not in heat', 'at Finish']),
   ]},
   {'label': 'Mating 2 and mating 3', 'cells': [
     P('E7', 'Mating 2 waiting: allowed early, and the key says so', do=st('A01'), open='A01', has=['Record mating 2 early']), P('E8', 'Mating 2 due now', do=st('B05'), open='B05', has=['Record mating 2'], no=['early']), P('E9', 'Mating 2 late', do=st('C11'), open='C11', has=['Mating 2 late 2 h']),
     P('E10', 'Mating 2 recorded: bred', do=st('B05') + [['mate', '2']], open='B05', has=['Bred · 2 matings']), P('E11', 'Mating 2 recorded, a third planned', do=st('B08') + [['mate', '2']], open='B08', has=['Mating 3 in 1 d', 'Tomorrow']),
     P('E12', 'Mating 3 due now', do=st('D08'), open='D08', has=['Record mating 3']), P('E13', 'Mating 3 recorded', do=st('D08') + [['mate', '3']], open='D08', has=['Bred · 3 matings']),
   ]},
   {'label': 'Return check and pregnancy check', 'cells': [
     P('E14', 'Return check: the same two answers as the heat check', room='s2', do=st('A02'), open='A02', has=['In heat', 'Signs']), P('E15', 'Returned: a no, and what happens next', room='s2', do=st('A02') + [['ret', 'returned']], open='A02', has=['Returned to heat', 'Undo', 'Rebreed queued']), P('E16', 'Signs', room='s2', do=st('A03') + [['ret', 'signs']], open='A03'),
     P('E17', 'Pregnancy check: three answers, each with its mark', room='s2', do=[['task', 'preg']] + st('B05'), open='B05', has=['Pregnant', 'Not pregnant', 'Recheck']), P('E18', 'Pregnant', room='s2', do=[['task', 'preg']] + st('B05') + [['preg', 'yes']], open='B05'),
     P('E19', 'Not pregnant', room='s2', do=[['task', 'preg']] + st('B06') + [['preg', 'no']], open='B06', has=['Not pregnant', 'Rebreed queued', 'Out of batch 45']), P('E20', 'Recheck, the days by minus and plus', room='s2', do=[['task', 'preg']] + st('B07') + [['preg', 'recheck'], ['pdays', '1']], open='B07', has=['Recheck in 4 d']),
     P('E21', 'Late', room='s2', do=[['task', 'preg']] + st('B13'), open='B13', has=['Preg check late']),
   ]},
   {'label': 'The walk’s jobs, one at a time', 'cells': [
     P('E22', 'Feed change: the amount for each feed leads; nothing to tick; one key for when it could not be done', view='walk', do=st('A01'), open='A01', has=['Feed 1.2 kg × 2', '2.4 kg a day · was 3.6 kg', 'Couldn’t']), P('E23', 'A fault to fix: the whole row is the tick', view='walk', do=st('B09'), open='B09'), P('E24', 'Fixed: a tick, the time, and Undo', view='walk', do=st('B09') + [['tick', 'f1']], open='B09', has=['Fixed 07:', 'Undo']),
     P('E25', 'A condition to monitor', view='walk', do=st('A05'), open='A05', has=['Lame · day 3']), P('E26', 'A treatment dose', room='s2', view='walk', do=st('A12'), open='A12', has=['Meloxicam 5 mL', 'Dose 1 of 2 · injection']), P('E27', 'Dose given: the same shape', room='s2', view='walk', do=st('A12') + [['tick', 'd2']], open='A12', has=['Given 09:', 'Undo']),
     P('E28', 'A pen note', view='walk', do=NOTE, open='A02', has=['Ask the vet']), P('E29', 'Backfat taken today: a row with Undo', view='walk', do=SAMPLE + st('A03'), open='A03', has=['Backfat 17 mm', 'Undo']),
     P('E36', 'A feed change after Finish: confirmed, the amounts stay, and the key has gone', view='walk', do=FIN + st('A01'), open='A01', has=['Feed 1.2 kg × 2', '2.4 kg a day · confirmed 07:'], no=['Couldn’t']),
   ]},
   {'label': 'Several jobs on one pen, nothing planned, empty', 'cells': [
     P('E30', 'Several, Production: her job, then one row for what the walk carries: the two most urgent by name, the rest as +1', do=st('B02'), open='B02', has=['Record mating 2 early', 'Off feed · Note +1', 'Room walk']), P('E31', 'Several, Walk: the jobs by urgency, then production as the last row', view='walk', do=st('B02'), open='B02'), P('E32', 'Several, Production: one row under her answers; the dose that is due leads with the solid tile it has on the gate. A tap shows them in the walk', room='s2', do=st('A07'), open='A07', has=['Dose due · Lame', 'Room walk', 'In heat']),
     P('E33', 'A one-pig feed amount is watched, never a step of the walk', view='walk', do=DEVIATION, open='A03', has=['Feed 2.6 kg a day', 'For 7 days']), P('E37', 'Her own amount replaces the plan’s feed row', view='walk', do=OWN, open='A01', has=['Feed 2.6 kg a day', 'For 7 days'], no=['Feed 1.2 kg × 2']),
     P('E34', 'Nothing planned', room='s2', do=st('B14'), open='B14', has=['Nothing planned here']), P('E35', 'An empty stall', room='s2', do=st('A09'), open='A09', has=['No pig in this stall']),
   ]},
  ]},
 {'id': 'E2', 'title': 'e. What opens from the pen card', 'lead': 'A level-2 sheet: the tint, white cards, a centred title, the square button closes. Two kinds of answer, told apart at a glance: an answer that records on a tap is a key, like the answers in the pen card, and its row then offers Undo; a choice that waits has radio circles and one key under it. A number that is measured is typed on a keypad; a number that is set is stepped with minus and plus. Back shows when there is a level to go back to.',
  'groups': [
   {'label': 'From a row', 'cells': [
     P('F1', 'Semen changes every mating from here on: a choice that waits, and a key that says what it changes to', do=st('A02') + [['heat', 'in'], ['semen'], ['opt', 'semen|Landrace']], has=['Semen', 'Duroc', 'Landrace', 'in use', 'Change to Landrace']), P('F2', 'A condition: how is she today. Answer keys: a tap records, and her row then offers Undo. Recovered ends the watch and stands apart', view='walk', do=st('A05') + [['job', 'w1']], has=['Lame · day 3', 'How is she today', 'Recovered']),
     P('F3', 'Behind the Couldn’t key: why the feed was not changed. Reasons only; the chosen row is tinted', view='walk', do=st('A01') + [['job', 'fd'], ['opt', 'pick|Feed ran out']], has=['Couldn’t change feed', 'Feeder broken', 'Feed ran out', 'Other reason'], no=['A different amount']),
     P('F4', 'Another amount for this pig is its own action: Adjust feed', view='walk', do=st('A01') + [['actions'], ['act', 'feedadj'], ['step', 'v|1'], ['opt', 'days|7 days']], has=['Adjust feed', '2.6 kg', 'Record', 'Back']),
     P('F5', 'Recorded: her own amount replaces the plan’s row. By rule a one-pig amount shows as a watch, so it opens like one', view='walk', do=OWN, open='A01', has=['Feed 2.6 kg a day', 'For 7 days'], no=['Feed 1.2 kg × 2']),
   ]},
   {'label': 'Actions on this pig', 'cells': [
     P('F6', 'Actions: one list; the stage’s own under a label', do=st('C04') + [['actions']], has=['Actions', '4884 · C04', 'In service']), P('F7', 'A stall with no pig: pen actions only, and no stage group', room='s2', do=st('A09') + [['actions']], has=['Actions', 'A09'], no=['In gestation']),
     P('F8', 'A form opens empty; Record waits', do=st('C04') + [['actions'], ['act', 'condition']], has=['Condition', 'What you see', 'Care', 'Back']), P('F9', 'Chosen: Record is ready', do=st('C04') + [['actions'], ['act', 'condition'], ['opt', 'what|Lame'], ['opt', 'care|Monitor']]),
     P('F14', 'A treatment opens on the medicine; the dose waits in its place, greyed', do=st('C04') + [['actions'], ['act', 'treat']], has=['Treatment', 'Medicine', 'Dose', '– mL']), P('F10', 'The dose comes with its medicine, to step', do=st('C04') + [['actions'], ['act', 'treat'], ['opt', 'med|Amoxicillin']], has=['Treatment', 'Medicine', 'Dose', '10 mL']),
   ]},
   {'label': 'A measurement', 'cells': [
     P('F11', 'The keypad opens empty and shows the normal range', do=st('C04') + [['actions'], ['act', 'temp']], has=['Temperature', 'Normal 38.0–39.5 °C']), P('F12', 'Typed', do=st('C04') + [['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['key', '.'], ['key', '4']], has=['39.4']),
     P('F13', 'Recorded from Production: her card names it on its walk row, and that is the confirmation', do=st('C04') + [['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['key', '.'], ['key', '4'], ['save']], open='C04', has=['Temp 39.4 °C', 'Room walk'], no=['Undo']), P('F16', 'Recorded where the card cannot name it (three walk jobs come first): said once right above the card, with a full Undo key', do=st('B02') + [['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['key', '.'], ['key', '4'], ['save']], open='B02', toast=1, has=['Temperature 39.4 °C', '4829 · B02', 'Undo']),
     P('F15', 'Her card, in the walk: the reading is a row with Undo, and the row is the confirmation', do=st('C04') + [['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['key', '.'], ['key', '4'], ['save'], ['view', 'walk']], open='C04', has=['Temperature 39.4 °C', 'Undo']),
   ]},
  ]},
 {'id': 'F', 'title': 'f. The room bar at rest', 'lead': 'Three parts, one purpose each. The job in hand: its name, batch and day, and one figure, what is left. Three named keys that never move: the other view, Actions, Finish. One main key under the thumb, where the stepper’s Next will be: Start at, then Continue at, and the pen it names is ringed on the map. While a pen is still open to do the main key goes there; when the round has nothing ahead but the walk still holds what must be done, it goes to the walk; with nothing left to go to it goes and Finish is the dark key. Afterwards a stamp stands where Finish was: finished with a tick when nothing is left, ended with a flag when something is. In Production the Room walk key says in words what must be done there. With two batches one job is shown; a picker mark after its name opens the room’s tasks. In the walk the key is one row of chips, the count before the name; four fit whole and a fifth scrolls; the chosen chip takes its tint and edge, and what has no pen is behind one key.',
  'groups': [
   {'label': 'One batch (Service 1)', 'cells': [
     N('G1', 'On arrival', open=None, has=['Heat check - Morning', 'Batch 48 · Day 5 of 7', 'to breed', 'Room walk', '1 to do', 'Actions', 'Finish', 'Start at B01']), N('G2', 'Mid-round', do=S1_MID + CL, open=None, has=['Continue at B05']), N('G3', 'One in heat, not bred yet: five to breed', do=S1_OPEN, open=None, has=['5', 'to breed']),
     N('G24', 'Every due pen stepped past, four matings left: the main key goes back to the first of them, and Finish waits its turn', do=X(35) + CL, open=None, has=['Go to', 'Finish', 'to breed'], no=['Continue at']), N('G4', 'Ended with five left to breed: the stamp says ended, with a flag', do=S1_OPEN + FIN, open=None, has=['Round ended', 'to breed', 'Go to A02']), N('G5', 'Finished, nothing due: the stamp has its tick, the figure is when the next thing is, and the main key goes to the walk', do=S1_BRED + FIN, open=None, has=['Round finished', '08:20', 'next mating']),
   ]},
   {'label': 'One batch, the walk', 'cells': [
     N('G6', 'The key on one row, all four chips whole, the count before the name; what has no pen behind one key', view='walk', open=None, has=['Room walk', '2 asks', 'Fix', 'Watch', 'Note', 'Feed', 'Production', 'Finish walk', 'Start at A01']), N('G7', 'One ask done', view='walk', do=[['ask', 'a1']], open=None, has=['1 ask']),
     N('G8', 'One kind chosen in the key', view='walk', do=[['chip', 'watch']], open=None), N('G9', 'Ended early: the stamp says ended; feed is confirmed and has left the key; what stays open is still offered', view='walk', do=FIN, open=None, has=['Walk ended', 'Go to B02']),
   ]},
   {'label': 'What has no pen: the asks', 'cells': [
     P('G25', 'A counted sample goes to a pig; a manager’s ask is ticked off', view='walk', do=[['asks']], has=['Asks', 'Backfat sample', '0 of 5', 'Count the spare drinker nipples']), P('G23', 'Ticked: a tick, the time, and Undo', view='walk', do=[['asks'], ['ask', 'a1']], has=['done 07:10', 'Undo']),
     P('G19', 'The sample: tap a pig', view='walk', do=[['asks'], ['req']], has=['Backfat sample', '0 of 5 · select a pig']),
   ]},
   {'label': 'Two batches at different stages (Service 2)', 'cells': [
     N('G10', 'Return check in hand. A picker mark after its name: the name opens the room’s tasks', room='s2', open=None, has=['Return check', 'Batch 46 · Day 3 of 7', '3 to do', 'Start at A01'], no=['Pregnancy check', '2 tasks']), N('G11', 'Pregnancy check in hand', room='s2', do=[['task', 'preg']], open=None, has=['Pregnancy check', 'Batch 45 · Day 1 of 3', 'to check']),
     N('G12', 'Return check finished: the pregnancy check takes over', room='s2', do=X(16) + FIN, open=None, has=['Pregnancy check', 'Start at B13']), N('G13', 'Both ended, the pregnancy check with nine open: the stamp and the figure say so', room='s2', do=X(16) + FIN + FIN, open=None, has=['Round ended', 'to check', 'Go to']),
     N('G14', 'Walk', room='s2', view='walk', open=None, has=['Dose', 'Fix', 'Watch']),
   ]},
   {'label': 'The room’s tasks', 'cells': [
     P('G26', 'The task in hand in its own group; a tap on another takes it in hand', room='s2', do=[['tasks']], has=['Tasks', 'In hand', 'Return check', 'Also in this room', 'Pregnancy check', '9 to check']), P('G27', 'After the return check: finished, and when', room='s2', do=X(16) + FIN + [['tasks']], has=['Finished 09:']),
   ]},
   {'label': 'Actions from the room: the action first, then the pigs', 'cells': [
     P('G15', 'Actions on the room', do=[['actions']], has=['Actions', 'Service 1']), P('G16', 'The card asks for pigs', do=[['actions'], ['act', 'treat']], has=['Treatment', 'Select pigs']), P('G17', 'Two selected: the card itself turns into the dark key (by rule there is no Continue button)', do=PICK2, has=['2 selected']),
     P('G18', 'The form, for both: the medicine first. Back returns to the pigs', do=PICK2 + [['pickGo']], has=['Treatment', '2 pigs · 4851, 4840', 'Back', 'Dose']), P('G28', 'The dose comes with the medicine, for each pig', do=PICK2 + [['pickGo'], ['opt', 'med|Meloxicam']], has=['5 mL', 'Each pig']),
   ]},
   {'label': 'In place', 'cells': [
     P('G20', 'One batch, mid-round', do=S1_MID + CL, open=None, has=['Continue at B05']), P('G21', 'Two batches', room='s2', do=X(3) + [['ret', 'returned']] + CL, open=None, has=['Return check', 'Continue at']), P('G22', 'The walk', view='walk', open=None), P('G29', 'Nothing ahead in the round: the main key goes to the walk’s must-do jobs', room='s2', do=X(16) + CL, open=None, has=['Finish', 'Room walk · 3 to do']),
   ]},
  ]},
 {'id': 'G', 'title': 'g. Finishing', 'lead': 'Finish closes a round, not the work: what is skipped stays open and is still offered. Finish has one place in the bar, and at the last pen the Next key becomes Finish. The sheet holds the question, what finishing will record by itself, what stays open, and one key. When finishing records something the key is a hold and says what it records; when it records nothing the key is plain and says what it leaves open. After it a stamp stands where Finish was and says what is finished, the figure says what is left, and the feed bowls of a finished walk leave the gates. By rule a heat or return check marks only what is seen, so Finish records every due pig that is not marked: the sheet says how many, and on a row of its own how many of them were never opened.',
  'groups': [
   {'label': 'A round', 'cells': [
     P('H1', 'Where stepping ends, the Next key is Finish', room='s2', do=X(16), open='A14', has=['Finish']), P('H2', 'Ended early. What finishing will record; that none of the 30 was opened, on a row of its own; what stays open; the key says what it records', do=S1_OPEN + [['finish']], has=['Finish heat check?', 'Finishing will record', '30 as not in heat', 'You did not open any of the 30', 'Record 30 as not in heat', 'Stays open', '1 ready to breed', '3 due for mating 2', '1 due for mating 3', 'HOLD TO FINISH']),
     P('H3', 'Holding: the button fills in 850 ms; letting go cancels', do=S1_OPEN + [['finish'], ['phase', 'mid']], has=['HOLD TO FINISH']), P('H4', 'With a keyboard or a screen reader: one press arms, a second commits', do=S1_OPEN + [['finish'], ['phase', 'armed']], has=['PRESS AGAIN TO FINISH']),
     P('H5', 'Ended: the stamp stands where Finish was and says so; five are left to breed', do=S1_OPEN + FIN, open=None, has=['Round ended', 'to breed']),
   ]},
   {'label': 'Two batches', 'cells': [
     P('H6', 'Return check, every pen opened: what it records is on the key', room='s2', do=X(16) + [['finish']], has=['Finish return check?', '16 as not returned', 'Every pig due today that is not marked', 'Record 16 as not returned']), P('H7', 'The pregnancy check takes over: one notice, right above the bar; the map does not turn until the worker sets off', room='s2', do=X(16) + FIN, open=None, toast=1, has=['Return check finished', 'Pregnancy check']),
     P('H8', 'Pregnancy check, ended early: nothing is recorded and what is not checked stays open, so the key is plain and says what it leaves', room='s2', do=[['task', 'preg']] + X(1) + [['preg', 'yes']] + CL + [['finish']], has=['Finish pregnancy check?', '8 not checked', 'Finish with 8 open'], no=['HOLD TO FINISH']),
   ]},
   {'label': 'The room walk', 'cells': [
     P('H9', 'Feed is confirmed once, here', view='walk', do=X(3) + CL + [['finish']], has=['Finish the room walk?', '16 feed changes', 'As changed to plan', 'Drinker not working', 'Backfat sample', 'Confirm 16 feed changes']), P('H10', 'Ended: the feed bowls have left the gates and the key; what stayed open is offered', view='walk', do=X(3) + CL + FIN, open=None, has=['Walk ended', 'Go to']),
     P('H11', 'Nothing to record and nothing open: the question and one plain key', room='s2', view='walk', do=S2_WALK + [['finish']], has=['Finish the room walk?'], no=['Stays open', 'HOLD TO FINISH']), P('H12', 'Finished and nothing left: the stamp, with its tick', room='s2', view='walk', do=S2_WALK + FIN, open=None, has=['Walk finished'], no=['Continue at']),
   ]},
  ]},
 {'id': 'F1', 'title': 'Flow 1. Service 1: one batch, heat check and breeding, then the room walk', 'lead': 'End to end at 390 by 844, one continuous script: every frame is the one before it plus the taps in its caption. Batch 48, day 5 of 7, from 07:10.',
  'groups': [
   {'label': 'The morning round, alley 1', 'cells': cells(K, 0, 9)},
   {'label': 'Alley 2, and finishing the round', 'cells': cells(K, 9, 17)},
   {'label': 'The room walk', 'cells': cells(K, 17, 32)},
  ]},
 {'id': 'F2', 'title': 'Flow 2. Service 2: two batches, return check and pregnancy check, plus a treatment', 'lead': 'End to end at 390 by 844, one continuous script. Batch 46 on day 3 of its return check, batch 45 on day 1 of its pregnancy check, from 09:05.',
  'groups': [
   {'label': 'Return check, batch 46', 'cells': cells(L, 0, 9)},
   {'label': 'Pregnancy check, batch 45', 'cells': cells(L, 9, 16)},
   {'label': 'The room walk, with the treatment doses', 'cells': cells(L, 16, 26)},
  ]},
]
