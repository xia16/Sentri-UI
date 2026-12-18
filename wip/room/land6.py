# python -I land6.py <canvas.json in> <boards.json> <canvas.json out>
# Adds the final version (round 6) as its own row above the earlier row on the page "Room: components".
# Touches no other page, and no board or note that is already there.
import io, json, sys
src, bj, out = sys.argv[1:4]
raw = io.open(src, encoding='utf-8').read()
d = json.loads(raw)
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
assert dump(d) == raw, 'the index does not round-trip: stop'
PAGE = 'room'
assert any(p['id'] == PAGE for p in d['pages']), 'the page is not there'
old_top = min(v['y'] for v in d['boards'].values() if v['page'] == PAGE)
old_note_top = min([v['y'] for v in d['notes'].values() if v['page'] == PAGE] or [old_top])
boards = json.load(io.open(bj, encoding='utf-8'))
names = [b['name'] + '.dc.html' for b in boards]
assert not [n for n in names if n in d['boards']], 'a board name is taken'
lead = ['RoomTry6', 'RoomFlowService16', 'RoomFlowService26']
first = [b for n in lead for b in boards if b['name'] == n] + [b for b in boards if b['name'] not in lead]
assert len(first) == len(boards)
tall = max(b['h'] for b in boards)
y = min(old_top, old_note_top) - 700 - tall            # the new row ends 700 px above whatever is there
y -= y % 100                                             # a round number
x = 0
for b in first:
    n = b['name'] + '.dc.html'
    d['boards'][n] = {'h': b['h'], 'page': PAGE, 'title': b['title'], 'w': b['w'], 'x': x, 'y': y}
    if b['name'].startswith('RoomTry'):
        d['boards'][n]['is_interactive'] = True          # without it the canvas gives the live board no Play, and nothing can be tapped
    d['order'].append(n)
    x += b['w'] + 240
nid = 'room-title-6'
assert nid not in d['notes']
d['notes'][nid] = {'kind': 'title1', 'maxW': 6000, 'page': PAGE, 'w': 240, 'x': 0, 'y': y - 300,
                   'text': 'Room: components. Final version (round 6, 18 Dec). The inside of a room of stalls: one free map with two views, the stepper, the pen card for every case, the room bar, finishing. The first board is live: tap through both rooms. Then the two flows end to end, then one sheet per component with every state. The row below is the earlier version (round 4).'}
d['noteOrder'].append(nid)
io.open(out, 'w', encoding='utf-8', newline='\n').write(dump(d))
# proof that nothing else moved
e = json.loads(io.open(out, encoding='utf-8').read())
o = json.loads(raw)
assert {k: v for k, v in e['boards'].items() if k not in names} == o['boards']
assert {k: v for k, v in e['notes'].items() if k != nid} == o['notes']
assert e['pages'] == o['pages']
assert e['order'][:len(o['order'])] == o['order'] and e['noteOrder'][:len(o['noteOrder'])] == o['noteOrder']
assert {k: v for k, v in e.items() if k not in ('boards', 'notes', 'order', 'noteOrder')} == {k: v for k, v in o.items() if k not in ('boards', 'notes', 'order', 'noteOrder')}
print('added', len(first), 'boards and 1 note on page', PAGE, 'at y', y, '; row width', x - 240, '; tallest', tall, '; bytes', len(raw), '->', len(dump(d)))
