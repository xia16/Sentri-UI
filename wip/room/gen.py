# python -I gen.py <outDir>: the round's check page (all.html), one standalone page per phone (solo/), and manifest.json
import io, json, sys, html, os
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from specs import SHEETS
css = io.open(os.path.join(here, 'room.css'), encoding='utf8').read()
js = io.open(os.path.join(here, 'room.js'), encoding='utf8').read()
FONT = '<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">'
BD = '''.bd{margin:0;background:#eceee8;color:#20291f;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.bd .sheet{padding:48px 48px 24px}
.bd h1{font:500 34px/42px 'Plus Jakarta Sans';letter-spacing:-.8px;margin:0}
.bd .lead{font:400 17px/26px 'Plus Jakarta Sans';color:#465143;max-width:1000px;margin:10px 0 0}
.bd .grp{margin-top:40px}
.bd h2{font:500 20px/28px 'Plus Jakarta Sans';margin:0 0 16px}
.bd .shot{display:inline-block;padding:0 0 28px}
.bd .lh{display:none}
.bd .line{display:flex;gap:32px;align-items:flex-start}
.bd .cell{margin:0;width:390px;flex:none}
.bd .cell.k-stall{width:200px}
.bd .cell figcaption{font:400 14px/20px 'Plus Jakarta Sans';color:#465143;margin:0 0 10px;min-height:40px}
.bd .cell.k-stall figcaption{min-height:60px}
.bd .cell figcaption b{font:600 13px/20px 'IBM Plex Mono';color:#20291f;margin-right:8px}
.bd .cell[data-pick] figcaption b{background:#20291f;color:#fff;padding:2px 6px;border-radius:5px}
.bd.review .shot{display:block;padding:18px 20px 22px;width:max-content}
.bd.review .lh{display:block;font:500 15px/22px 'Plus Jakarta Sans';margin:0 0 12px}'''
def esc(o): return html.escape(json.dumps(o, ensure_ascii=False), quote=True)
def cell(c):
    k = c['kind']
    spec = '<div class="rm-host" data-start="%s"></div>' % esc(c['start']) if k == 'phone' else '<div class="rm-part" data-part="%s"></div>' % esc(c['part'])
    pick = ' data-pick' if 'PICKED' in c['cap'] else ''
    exp = ' data-expect="%s"' % esc(c['expect']) if c.get('expect') else ''
    return '<figure class="cell k-%s" data-id="%s" data-kind="%s"%s%s><figcaption><b>%s</b>%s</figcaption>%s</figure>' % (k, c['id'], k, pick, exp, c['id'], html.escape(c['cap']), spec)
def lines(cells):
    res, cur, w = [], [], 0
    for c in cells:
        cw = 200 if c['kind'] == 'stall' else 390
        if cur and (w + cw > 1240 or (cur[0]['kind'] == 'stall') != (c['kind'] == 'stall')): res.append(cur); cur, w = [], 0
        cur.append(c); w += cw + 32
    if cur: res.append(cur)
    return res
def main(out):
    os.makedirs(os.path.join(out, 'solo'), exist_ok=True)
    manifest, body = [], []
    for sh in SHEETS:
        parts = ['<section class="sheet" data-sheet="%s"><h1>%s</h1><p class="lead">%s</p>' % (sh['id'], html.escape(sh['title']), html.escape(sh['lead']))]
        n = 0
        for g in sh['groups']:
            parts.append('<div class="grp"><h2>%s</h2>' % html.escape(g['label']))
            for ln in lines(g['cells']):
                n += 1; sid = '%s-%02d' % (sh['id'], n)
                parts.append('<div class="shot" data-shot="%s"><p class="lh">%s · %s</p><div class="line">%s</div></div>' % (sid, html.escape(sh['title']), html.escape(g['label']), ''.join(cell(c) for c in ln)))
                for c in ln: manifest.append({'id': c['id'], 'kind': c['kind'], 'sheet': sh['id'], 'shot': sid, 'cap': c['cap'], 'group': g['label']})
            parts.append('</div>')
        parts.append('</section>')
        body.append(''.join(parts))
    BOOT = "document.querySelectorAll('.rm-part').forEach(mountPart);document.querySelectorAll('.rm-host').forEach((h) => { h.setAttribute('data-init', '1'); mountRoom(h); });"
    page = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Room: components</title>%s<style>%s</style><style>%s</style></head><body class="bd review">%s<script>class DCLogic {}</script><script>%s\n%s</script></body></html>' % (FONT, BD, css, ''.join(body), js, BOOT)
    io.open(os.path.join(out, 'all.html'), 'w', encoding='utf8', newline='\n').write(page)
    for sh in SHEETS:
        for g in sh['groups']:
            for c in g['cells']:
                if c['kind'] != 'phone': continue
                solo = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=390"><title>%s</title>%s<style>html,body{margin:0;background:#edf1e7}.rm{border-radius:0!important;box-shadow:none!important}</style><style>%s</style></head><body><div class="rm-host" data-start="%s"></div><script>class DCLogic {}</script><script>%s\n%s</script></body></html>' % (c['id'], FONT, css, esc(c['start']), js, BOOT)
                io.open(os.path.join(out, 'solo', c['id'] + '.html'), 'w', encoding='utf8', newline='\n').write(solo)
    live = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Room: live</title>%s<style>html,body{margin:0;background:#eceee8}.two{display:flex;gap:48px;padding:32px}</style><style>%s</style></head><body><div class="two"><div class="rm-host" id="s1" data-start="%s"></div><div class="rm-host" id="s2" data-start="%s"></div></div><script>class DCLogic {}</script><script>%s\n%s</script></body></html>' % (FONT, css, esc({'room': 's1'}), esc({'room': 's2'}), js, BOOT)
    io.open(os.path.join(out, 'live.html'), 'w', encoding='utf8', newline='\n').write(live)
    json.dump(manifest, io.open(os.path.join(out, 'manifest.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(len(manifest), 'specimens,', sum(1 for m in manifest if m['kind'] == 'phone'), 'phones,', len(set(m['shot'] for m in manifest)), 'review images ->', out)

if __name__ == '__main__': main(sys.argv[1])
