# a plain page of phones for local checks: python -I mkpage.py out.html start1 start2 ...
import io, sys
out = sys.argv[1]; starts = sys.argv[2:]
css = io.open('unit33.all.css', encoding='utf-8').read() + io.open('unit34.css', encoding='utf-8').read()
js = io.open('unit34.js', encoding='utf-8').read()
js = js[:js.index('class Component extends DCLogic')]
hosts = '\n'.join(f'<div style="width:390px;flex:none"><p style="margin:0 0 8px;font:13px system-ui">{s}</p><div class="hf-host" data-start="{s}" data-v="A"></div></div>' for s in starts)
html = f'''<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
<style>body{{margin:0;background:#eceee8;font-family:'Plus Jakarta Sans',system-ui,sans-serif}}{css}</style></head><body>
<div style="display:flex;gap:40px;padding:30px;flex-wrap:wrap;width:{len(starts) * 430 + 60}px">{hosts}</div>
<script>{js}
document.querySelectorAll('.hf-host').forEach((h) => mountUnit(h));</script></body></html>'''
io.open(out, 'w', encoding='utf-8', newline='\n').write(html)
