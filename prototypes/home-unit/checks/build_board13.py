# builds the canvas board HomeStepRoom9.dc.html (live phones + captions): python -I build_board.py [height]
import io, sys
css = io.open('unit33.all.css', encoding='utf-8').read() + io.open('unit34.css', encoding='utf-8').read()
js = io.open('unit34.js', encoding='utf-8').read()
H = int(sys.argv[1]) if len(sys.argv) > 1 else 5200
PW = 390; G = 64; N = 4; W = N * PW + (N - 1) * G + 96
ROWS = [
 ('1 · The room: what to expect before you go in', 'The passes in order, then one walk that carries everything else. The walk’s box is the primer: each thing with how far it is, the reason in a few words, and what to reach; the manager’s note whole.', [
   ('1', 'The list: a pass, then the primer', 'room:R'), ('2', 'Folded: only the step is left', 'room:R:min'),
   ('3', 'The next room: a line from the feed plan', 'room:R:r1'), ('4', 'A full room: the list scrolls', 'room:R:many')]),
 ('2 · Flow: the room walk', 'List → the walk → pen by pen → Finish. You were primed in the list, so at a pig a row is only tapped: a round tick, or › into its form.', [
   ('5', 'On: where to stop. The card: what it carries, Finish', 'task:walk:R'), ('6', 'A record, and a tick for her curve step', 'walk:C05:R:t-walk'),
   ('7', 'Recorded and ticked', 'walk:C05:R:t-walk:bfd:fd5'), ('8', 'A record, and a sow off her feed curve', 'walk:C08:R:t-walk')]),
 ('3 · Flow: the primer again, during the walk', 'The card’s strip opens the same rows as the list, as far as they are now. A thing opens how it is done, behind a quiet ?.', [
   ('9', 'The primer, part of the way', 'task:walk:R:bfd:fed:over'), ('10', 'A thing → how it is done', 'task:walk:R:over:sub-how-bf'),
   ('11', 'Finished with things skipped: 6 open', 'room:R:hd:rec:we'), ('12', 'A finished walk, opened again', 'task:walk:R:wd')]),
 ('4 · Flow: a round of the heat check', 'List → the check → sow by sow → Finish. At a sow: why she is in the check and what the last round found, then the two answers. Her pen is on the map, not said again.', [
   ('13', 'On: the check’s sows, its card', 'task:heat:R:rec'), ('14', 'A sow: why she is here. Signs given, In heat steps back', 'walk:D04:R:t-heat:rec'),
   ('15', 'Opened: expected and found, by day', 'task:heat:R:rec:over'), ('16', 'The ? in its head: how it is done', 'task:heat:R:rec:over:sub-how-heat')]),
 ('5 · A thing on a pen level, and another pass', 'Where the thing is the pen’s (a feeder), the walk stops at the pen itself. A pass with a record uses the same row, into its form. The arrows stay in the same place.', [
   ('17', 'Two curve changes: a line and a target each', 'room:R:r2'), ('18', 'On: the pens carry the badge', 'task:walk:R:r2'),
   ('19', 'At the pen: its curve step, a tick', 'walk:A03:R:r2:t-walk'), ('20', 'Another pass: the row into its form', 'walk:C11:R:r1:t-preg')]),
 ('6 · Ends', 'Finish is the worker’s word for a round or a walk. Ending the whole check is set apart, inside the opened check.', [
   ('21', 'A finished round: the tick, and what it found', 'room:R:hd:rec'), ('22', 'Ending the check', 'task:heat:R:rec:over:sub-end'),
   ('23', 'Everything finished here', 'room:R:alld'), ('24', 'The check ended for the batch: the flag, not the tick', 'room:R:hend:rec')]),
]
RANK = [
 ('The room’s list', 'Know what to expect in this room before going in.', 'The passes in order, each with what to expect of it. The room walk as a primer: each thing with how far it is (0/5), the reason in a few words, what to reach as a value of its own (a line for each where there are several); pigs to watch as a number only; the manager’s note whole, as a message.', 'How it is done, batch, section labels, a count for the walk as a whole.'),
 ('A pass on', 'Find the next sow and record her.', 'Only the check’s sows on the map. The round’s name, batch and day, in heat against the target, Finish.', 'The step’s bar, the walk’s marks, anything to watch.'),
 ('The whole check', 'Is the batch filling as expected?', 'In heat against the target. By day: what was found, as a bar on what was expected. Signs to look at again. The last round as one line. Apart from it, ending the check. A quiet ? in its head: how it is done.', 'The strip itself. Finish (that is the round’s). Earlier rounds one by one.'),
 ('The room walk on', 'See where to stop.', 'Every pen where something waits, one badge per thing. On the card one strip that names what the walk carries; it opens the primer again, as far as it is now. Finish.', 'Counts, a bar, ticks and the note: the primer has them.'),
 ('At a pig or a pen', 'Tap and go on.', 'One row per thing: what it is and why this pig or pen has it. A thing that is ticked off leads with a round tick; a thing with a record keeps its icon and ends in › into its form (a placeholder in this round). At the very bottom, always in the same place: back, the pig (into her profile), next.', 'Big buttons, the pen’s number again, how it is done, anything about pens you are not at.'),
 ('A pop-up', 'Read one thing whole.', 'The same header as every card: tile, name, one description, close on the right. Under it the steps of a thing, every round with who was found, or the question before ending.', 'Anything to tick.'),
]
nl = '\n'
col = lambda n, cap, start: f'<div class="hf-col" style="display:flex;flex-direction:column;gap:20px;width:390px;flex:none">\n<p style="margin:0;height:44px;display:flex;align-items:center;gap:12px;font-size:17px;white-space:nowrap">\n<span style="flex:none;min-width:36px;height:36px;padding:0 6px;box-sizing:border-box;border-radius:36px;background:#20291f;color:#fff;display:grid;place-items:center;font-size:15px">{n}</span>{cap}</p>\n<div>\n<div class="hf-host" data-start="{start}" data-v="A">\n</div>\n</div>\n</div>'
label = lambda t, s: f'<div style="padding-top:24px">\n<h2 style="margin:0;font-size:22px;font-weight:500">{t}</h2>\n<p style="margin:4px 0 0;font-size:15px;color:#4f5852">{s}</p>\n</div>'
row = lambda t, s, ps: f'{label(t, s)}\n<div class="hf-row" style="display:flex;gap:{G}px;padding-top:8px">\n{nl.join(col(*p) for p in ps)}\n</div>'
rank = lambda t, job, must, out: f'<div style="flex:1;min-width:0;background:#fff;border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:8px">\n<h3 style="margin:0;font-size:16px;font-weight:600">{t}</h3>\n<p style="margin:0;font-size:13.5px;line-height:19px;color:#657060">{job}</p>\n<p style="margin:0;font-size:14px;line-height:20px"><b style="font-weight:600">Shows.</b> {must}</p>\n<p style="margin:0;font-size:14px;line-height:20px;color:#4f5852"><b style="font-weight:600">Left out.</b> {out}</p>\n</div>'
body = f'''<div style="width:{W}px;height:{H}px;box-sizing:border-box;padding:48px;background:#eceee8;color:#20291f;font-family:'Plus Jakarta Sans',system-ui,sans-serif;display:flex;flex-direction:column;gap:22px">
<div>
<h1 style="margin:0;font-size:26px;font-weight:500">Inside a step: the room’s list, a pass, the room walk</h1>
<p style="margin:6px 0 0;font-size:15px;color:#4f5852;max-width:1560px">Round 13, a proposal. Every phone is live: tap through. Round 12 with three things changed. <b style="font-weight:600;color:#20291f">Feed has three levels:</b> a batch’s curve step is a line from the feed plan in the primer (3); a few pigs or pens on a curve of their own are stops with a tick (6, 19): the tick is the walk’s own, this stop is dealt with, and writes nothing to the feed plan; one pig off her curve, changed earlier through an action, is said where she is monitored, with how long it runs (8). Which of the first two a curve step arrives as is the farm’s setup, not the phone’s. <b style="font-weight:600;color:#20291f">A walk finished with things skipped</b> says how many are open and stays a way in; the tick is kept for a walk with nothing left (11). <b style="font-weight:600;color:#20291f">Ending the check</b> says what is cancelled (22), and an ended check reads differently from a finished round (24). After a fresh-eyes review: once one heat answer is given the other steps back, so two never look chosen (14); a pass’s row carries the task’s own description, batch and day (1, 3). <b style="font-weight:600;color:#20291f">From your notes of 12 Dec:</b> the Rounds page is gone, the last round is one line in the opened check (15); the two heat answers are equals until one is given, and the one given fills in with a tick (14); several feed-curve changes each get a line and a target of their own (17, 19); Monitor is a number, with nothing to complete: no 0/3, no tick, and it never counts as open (1, 3, 11, 17). <b style="font-weight:600;color:#20291f">The map:</b> a door’s name carries the way it leads and is named from the room you are in; the room walk opens with its marked lanes in view (5); what is off to the left is counted on the left; inside a group pen the stalls are larger.</p>
</div>
<div style="display:flex;gap:16px;align-items:stretch">
{nl.join(rank(*r) for r in RANK)}
</div>
{nl.join(row(*r) for r in ROWS)}
</div>'''
out = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Home: inside a step, round 13</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;family=IBM+Plex+Mono:wght@500;600&amp;display=swap" rel="stylesheet">
<style>/* the unit map's shared parts (round 33), then the step's room (round 13) */
{css}</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
{js}
</script>
</body>
</html>
'''
io.open('HomeStepRoom13.dc.html', 'w', encoding='utf-8', newline='\n').write(out)
print(W, H, len(out))
