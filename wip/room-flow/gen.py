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
.bd .grp>h2{font:500 20px/28px 'Plus Jakarta Sans';margin:0 0 16px}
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
    live = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Room: live</title>%s<style>html,body{margin:0;background:#eceee8}.two{display:flex;gap:48px;padding:32px}</style><style>%s</style></head><body><div class="two"><div class="rm-host" id="s1" data-start="%s"></div><div class="rm-host" id="s2" data-start="%s"></div></div><script>class DCLogic {}</script><script>%s\n%s</script></body></html>' % (FONT, css, esc({'room': 's1'}), esc({'room': 's2'}), js, "const want = location.hash.slice(1); if (ROOMS[want]) document.querySelector('.rm-host').setAttribute('data-start', JSON.stringify({ room: want }));" + BOOT)
    io.open(os.path.join(out, 'live.html'), 'w', encoding='utf8', newline='\n').write(live)
    # live.html#g1 puts another room on the first phone
    # see.html: one live phone and the list of rooms, with the fonts inside the file, sized to the window, so it can be looked at with no network
    import base64, re
    vf = os.path.join(here, '..', '..', 'vendor', 'fonts'); url = html.unescape(re.search(r'href="([^"]+)"', FONT).group(1)); man = json.load(io.open(os.path.join(vf, 'manifest.json'), encoding='utf8'))
    face = io.open(os.path.join(vf, {html.unescape(k): v for k, v in man['css'].items()}[url]), encoding='utf8').read()
    face = ''.join(b for b in re.findall(r'@font-face\s*{[^}]*}', face) if 'U+0000-00FF' in b)                 # the Latin letters are all this page uses
    face = re.sub(r'url\((https:[^)]+)\)', lambda m: 'url(data:font/woff2;base64,%s)' % base64.b64encode(open(os.path.join(vf, man['files'][m.group(1)]), 'rb').read()).decode(), face)
    SEE = '''html,body{margin:0;background:#eceee8;overflow-x:hidden}.try{display:flex;gap:32px;padding:14px;justify-content:center;align-items:flex-start}.hold{flex:none}.hold .rm{transform-origin:0 0}
.list{display:flex;flex-direction:column;gap:6px;width:236px;padding-top:4px}.list button{font:500 15px/20px 'Plus Jakarta Sans',sans-serif;color:#20291f;text-align:left;border:0;background:transparent;border-radius:12px;padding:9px 14px;cursor:pointer}.list button span{display:block;font:400 13px/18px 'Plus Jakarta Sans',sans-serif;color:#657060}.list button[aria-pressed="true"]{background:#fff;box-shadow:0 0 0 1px #dfe4d8}.list button:focus-visible{outline:2px solid #20291f}
@media (max-width:700px){.try{flex-direction:column;align-items:center;gap:12px;padding:10px}.list{flex-direction:row;width:100%;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:none}.list button{flex:none}.list button span{display:none}}
@media (min-width:300px) and (max-width:700px){.try{padding:0;gap:0}.list{padding:0;min-height:48px;align-items:center}.list button{padding:10px 14px;min-height:44px}.hold .rm{border-radius:0}}'''
    SEE += """
.deck{max-height:calc(100dvh - 24px);overflow:auto;display:flex;flex-direction:column;gap:17px;width:238px;font-family:'Plus Jakarta Sans',sans-serif;color:#223623}
.deck h1{font-size:22px;letter-spacing:-.85px;line-height:28px;font-weight:630;margin:5px 10px 2px}
.deck .round{display:block;font-size:13px;letter-spacing:0;font-weight:480;color:#566452}
.deck .list{padding:0;gap:3px}.deck .list button{padding:8px 12px;border-radius:13px}
.deck .examples{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:15px 4px 0;border-top:1px solid #cdd6c7}
.deck .examples h2{grid-column:1/-1;margin:0 4px 5px;font-size:14px;font-weight:560;color:#465541}
.deck a{padding:12px 6px;text-decoration:none;border-radius:12px;font-size:14px;font-weight:540;background:#e0e8d9;color:#25442d;text-align:center}
.deck a:focus-visible,.deck a:hover,.deck a[aria-current=true]{background:#315c40;color:white}
.deck .list button[aria-pressed=true]{color:#235236}
.deck .list button[aria-pressed=true] b{font-weight:660!important}
@media(max-width:700px){.deck{width:100%;min-width:0}.deck .list{width:100%;gap:4px}.deck .list button{padding:9px 15px}.deck h1,.deck .examples{display:none}}
@media(min-width:701px) and (max-height:790px){.deck{gap:10px}.deck .list button{padding-block:6px}.deck h1{font-size:19px;margin:0 10px}.deck .examples{padding-top:10px}}
@media(min-width:701px) and (max-height:710px){.deck .list button span{display:none}.deck .list button{min-height:40px}.deck h1 span{display:inline;margin-left:8px}}
"""
    ROOMLIST = [('s1', 'Service 1', 'Stalls, one batch'), ('s2', 'Service 2', 'Stalls, two batches'), ('g1', 'Gestation 1', '200 stalls, 6 boar pens'), ('gb', 'Gestation barn', '20 group pens, a row of stalls'), ('g3', 'Gestation 3', 'Pens with stalls inside, mixed lanes'), ('f1', 'Farrowing 1', '52 crates with litters'), ('n1', 'Nursery 1', '52 pens, no ear tags'), ('q1', 'Quarantine 1', 'Gilt pens, one lane'), ('sk', 'Sick room', 'Sick pens, one large')]
    switch = '''const hold = document.querySelector('.hold'), keys = [...document.querySelectorAll('.list button')]; let kill = null;
const fit = () => { const wide = innerWidth > 700, k = Math.min(1, (innerWidth - (wide ? 310 : 12)) / 390, Math.max(.72, (innerHeight - (wide ? 28 : 76)) / 844)), r = hold.firstElementChild; if(!wide){r.style.transform='none';r.style.width=hold.style.width=Math.min(412,innerWidth)+'px';r.style.height=hold.style.height=Math.max(508,innerHeight-48)+'px';return;}r.style.width='390px';r.style.height='844px';r.style.transform = 'scale(' + k + ')'; hold.style.width = 390 * k + 'px'; hold.style.height = 844 * k + 'px'; };
const scenes={
  mixed:{room:'s1',do:[['stall','B09']]},
  quiet:{room:'s1',do:[['stall','A01']]},
  monitor:{room:'g1',do:[['enter','ret'],['stall','A12']]},
  issues:{room:'s1',do:[['stall','B02']]},
  gilts:{room:'q1',do:[['stall','A01']]},
  doses:{room:'sk',do:[['kind','dose']]},
  housing:{room:'g3',do:[['stall','A01']]},
  feed:{room:'g1',do:[['kind','feed']]},
  turn:{room:'s1',do:[['stall','A15'],['next']]}
};
const show = (name) => {
 const start=Object.hasOwn(scenes,name)?scenes[name]:{room:Object.hasOwn(ROOMS,name)?name:'s1'},id=start.room;
 document.querySelectorAll('.examples a').forEach(b=>b.setAttribute('aria-current',String(b.hash==='#'+name)));
 if (kill) kill(); hold.innerHTML = '<div class="rm-host" data-init="1"></div>'; const h = hold.firstElementChild; h.setAttribute('data-start', JSON.stringify(start)); fit(); kill = mountRoom(h); keys.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.room === id))); };
hold.addEventListener('click', e=>{if(!e.target.closest('[data-act="home"]'))return;e.stopPropagation();const here=[...keys].find(b=>b.getAttribute('aria-pressed')==='true');here.focus();here.scrollIntoView({block:'nearest',inline:'center'});here.animate([{boxShadow:'inset 0 0 0 2px #235d3b'},{boxShadow:'inset 0 0 0 2px transparent'}],{duration:900});},true);
const visit=name=>{ if (location.hash==='#'+name)show(name);else location.hash=name; };
keys.forEach(b=>b.addEventListener('click',()=>visit(b.dataset.room)));
document.querySelectorAll('.examples a').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();visit(b.hash.slice(1));}));
addEventListener('resize',fit); addEventListener('hashchange',()=>show(location.hash.slice(1))); show(location.hash.slice(1));'''
    see = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sentri · Room walk · workflow study</title><style>%s</style><style>%s</style><style>%s</style></head><body><div class="try"><aside class="deck"><h1>Room walk<span class="round">Workflow study</span></h1><nav class="list" aria-label="Rooms">%s</nav><nav class="examples" aria-label="Examples"><h2>Try a moment</h2><a href="#monitor">Return check</a><a href="#issues">Daily tags</a><a href="#doses">Doses</a><a href="#feed">Feed change</a><a href="#gilts">Group pen</a><a href="#turn">Lane turn</a></nav></aside><div class="hold"></div></div><script>class DCLogic {}</script><script>%s\n%s</script></body></html>' % (face, SEE, css, ''.join('<button data-room="%s"><b style="font-weight:500">%s</b><span>%s</span></button>' % r for r in ROOMLIST), js, switch)
    assert 'fonts.g' not in see
    io.open(os.path.join(out, 'see.html'), 'w', encoding='utf8', newline='\n').write(see)
    json.dump(manifest, io.open(os.path.join(out, 'manifest.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(len(manifest), 'specimens,', sum(1 for m in manifest if m['kind'] == 'phone'), 'phones,', len(set(m['shot'] for m in manifest)), 'review images ->', out)

if __name__ == '__main__': main(sys.argv[1])
