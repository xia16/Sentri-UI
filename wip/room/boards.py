# python -I boards.py <roundDir> [sizes.json]: one interactive canvas board (.dc.html) per sheet, plus RoomTry (two live rooms), into <roundDir>/boards.
# Without sizes.json it writes plain pages (boards/_plain/<id>.html) to be measured by size.mjs; with it, the final .dc.html files and boards.json.
import io, json, sys, html, os
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from specs import SHEETS
from gen import FONT, BD, cell, lines            # the same cells as the check page
out = os.path.join(sys.argv[1], 'boards'); sizes = json.load(io.open(sys.argv[2], encoding='utf8')) if len(sys.argv) > 2 else None
os.makedirs(os.path.join(out, '_plain'), exist_ok=True)
css = io.open(os.path.join(here, 'room.css'), encoding='utf8').read()
js = io.open(os.path.join(here, 'room.js'), encoding='utf8').read()
NAMES = {'O': 'RoomOptions', 'A': 'RoomStall', 'B': 'RoomStatus', 'C': 'RoomOverlays', 'D': 'RoomStepper', 'E': 'RoomPenCard', 'E2': 'RoomPenSheets', 'F': 'RoomBar', 'G': 'RoomFinish', 'F1': 'RoomFlowService1', 'F2': 'RoomFlowService2'}
def esc(o): return html.escape(json.dumps(o, ensure_ascii=False), quote=True)
def body_of(sh):
    parts = ['<h1>%s</h1><p class="lead">%s</p>' % (html.escape(sh['title']), html.escape(sh['lead']))]
    for g in sh['groups']:
        parts.append('<div class="grp"><h2>%s</h2>' % html.escape(g['label']))
        for ln in lines(g['cells']): parts.append('<div class="shot"><div class="line">%s</div></div>' % ''.join(cell(c) for c in ln))
        parts.append('</div>')
    return ''.join(parts)
TRY = {'id': 'TRY', 'title': 'Room: try it', 'lead': 'Two live rooms. Service 1: one batch, heat check and breeding. Service 2: two batches, return check and pregnancy check, and a treatment. Every key works: step pen to pen, switch Production and Walk, open a pen, Actions, Finish.'}
def try_body():
    return '<h1>%s</h1><p class="lead">%s</p><div class="grp"><div class="shot"><div class="line"><figure class="cell k-phone"><figcaption><b>Service 1</b>One batch</figcaption><div class="rm-host" data-start="%s"></div></figure><figure class="cell k-phone"><figcaption><b>Service 2</b>Two batches at different stages</figcaption><div class="rm-host" data-start="%s"></div></figure></div></div></div>' % (TRY['title'], html.escape(TRY['lead']), esc({'room': 's1'}), esc({'room': 's2'}))
BOARD_CSS = BD.replace('.bd .sheet{padding:48px 48px 24px}', '').replace('.bd{margin:0;background:#eceee8;color:#20291f;font-family:\'Plus Jakarta Sans\',system-ui,sans-serif}', '.bd{box-sizing:border-box;padding:48px;background:#eceee8;color:#20291f;font-family:\'Plus Jakarta Sans\',system-ui,sans-serif}') + '\n.bd h1,.bd h2,.bd p,.bd figure{margin-block:0}.bd .lead{margin-top:10px}.bd h2{margin-bottom:16px}.bd .cell figcaption{margin-bottom:10px}.bd .shot{margin-right:32px;vertical-align:top}'
SUF = os.environ.get('ROOM_SUFFIX', '')          # a later round lands beside the earlier one: its boards get their own file names
items = [(NAMES[s['id']] + SUF, s['title'], body_of(s)) for s in SHEETS] + [('RoomTry' + SUF, TRY['title'], try_body())]
index = []
for name, title, body in items:
    if not sizes:
        page = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>%s</title>%s<style>html,body{margin:0;background:#eceee8}%s</style><style>%s</style></head><body><div class="bd" id="root" style="display:inline-block">%s</div><script>class DCLogic {}</script><script>%s\ndocument.querySelectorAll(".rm-part").forEach(mountPart);document.querySelectorAll(".rm-host").forEach((h) => { h.setAttribute("data-init", "1"); mountRoom(h); });</script></body></html>' % (html.escape(title), FONT, BOARD_CSS, css, body, js)
        io.open(os.path.join(out, '_plain', name + '.html'), 'w', encoding='utf8', newline='\n').write(page)
        continue
    w, h = sizes[name]
    page = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>%s</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n%s\n<style>%s\n%s</style>\n</helmet>\n'
            '<div class="bd" style="width:%dpx;height:%dpx">\n%s\n</div>\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{"$preview":{"width":%d,"height":%d}}\'>\n%s\n</script>\n</body>\n</html>\n') % (html.escape(title), FONT.replace('&family', '&amp;family').replace('&display', '&amp;display'), BOARD_CSS, css, w, h, body, w, h, js)
    io.open(os.path.join(out, name + '.dc.html'), 'w', encoding='utf8', newline='\n').write(page)
    index.append({'name': name, 'title': title, 'w': w, 'h': h})
if sizes: json.dump(index, io.open(os.path.join(out, 'boards.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(items), 'boards ->', out, '(final)' if sizes else '(plain, to measure)')
