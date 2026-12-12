# wraps rl1.html (static phones) into a canvas board: python -I wrap.py <height> <head.html>
import io, re, sys
H = int(sys.argv[1]); head = io.open(sys.argv[2], encoding='utf-8').read() if len(sys.argv) > 2 else ''
src = io.open('rl1.html', encoding='utf-8').read()
css = io.open('style.css', encoding='utf-8').read()
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
S = '.rl1'
def scope(sel):
    sel = sel.strip()
    if sel == 'body': return S
    if sel == '*': return f'{S}, {S} *'
    return f'{S} {sel}'
rules = []
for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
    rules.append(', '.join(scope(x) for x in m.group(1).split(',')) + '{' + m.group(2).strip() + '}')
body = src[src.index('<div class="board">'):src.rindex('</body>')]
W = 2300
out = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Explore: the room's list, round 1</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;family=IBM+Plex+Mono:wght@500;600&amp;display=swap" rel="stylesheet">
<style>{chr(10).join(rules)}
.rl1 .hd{{padding:48px 48px 8px;max-width:1700px}}
.rl1 .hd h1{{margin:0;font-size:34px;line-height:42px;font-weight:600}}
.rl1 .hd p{{margin:10px 0 0;font-size:18px;line-height:28px;color:#3f4a3d}}
.rl1 .hd .v{{margin-top:20px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}}
.rl1 .hd .c{{background:#fff;border-radius:18px;padding:18px 20px}}
.rl1 .hd .c h3{{margin:0;font-size:16px;font-weight:600}}
.rl1 .hd .c p{{margin:6px 0 0;font-size:15px;line-height:22px}}
</style>
</helmet>
<div class="rl1" style="width:{W}px;height:{H}px;background:#eceee8;overflow:hidden">{head}{body}</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
io.open('ExploreRoomList1.dc.html', 'w', encoding='utf-8', newline='\n').write(out)
print('ok', len(out))
