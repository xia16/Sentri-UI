# python -I compare.py : puts round 13 and the workflow study beside each other, each running, both brought to the same moment.
# before.html is the page round 13 served, untouched except that its own list is hidden and it listens for which moment to show. No network, no build step.
import io, os, re, json, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'compare'); os.makedirs(out, exist_ok=True)
subprocess.run([sys.executable, '-I', os.path.join(here, 'gen.py'), os.path.join(here, 'out', 'build')], check=True, stdout=subprocess.DEVNULL)
BARE = '''<style>.deck,.list{display:none!important}.try{padding:0!important;gap:0!important;display:block!important}html,body{background:#d9dfd3!important;overflow:hidden}.hold,.hold .rm{width:390px!important;height:844px!important}.hold .rm{border-radius:0!important;transform:none!important}</style>
<script>addEventListener('message', (e) => { const m = e.data || {}; if (!m.room) return; show(m.room); const h = document.querySelector('.rm-host'); (m.do || []).forEach((x) => { const i = x.indexOf(':'); i < 0 ? h.__do(x) : h.__do(x.slice(0, i), x.slice(i + 1)); }); }); parent.postMessage({ ready: 1 }, '*');</script>'''
def bare(src, dst):
    s = io.open(src, encoding='utf8').read(); i = s.rindex('</body>'); io.open(os.path.join(out, dst), 'w', encoding='utf8', newline='\n').write(s[:i] + BARE + s[i:]); return s
bare(os.path.join(here, 'old', 'round13.html'), 'before.html'); s = bare(os.path.join(here, 'out', 'build', 'see.html'), 'after.html')
face = ''.join(re.findall(r'@font-face\s*{[^}]*}', s))
MOMENTS = json.load(io.open(os.path.join(here, 'moments.json'), encoding='utf8'))
ROOMS = [('g3', 'Gestation 3'), ('s1', 'Service 1'), ('s2', 'Service 2'), ('g1', 'Gestation 1'), ('gb', 'Gestation barn'), ('f1', 'Farrowing 1'), ('n1', 'Nursery 1'), ('q1', 'Quarantine 1'), ('sk', 'Sick room')]
CSS = '''*{box-sizing:border-box}html,body{margin:0;height:100%}body{background:#d9dfd3;color:#1f2b20;font:500 15px/21px 'Plus Jakarta Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.page{display:grid;grid-template-columns:264px minmax(0,1fr);height:100dvh}
aside{overflow:auto;padding:24px 14px 24px 20px;border-right:1px solid #c5cebd}h1{font-size:22px;line-height:28px;font-weight:650;letter-spacing:-.6px;margin:0 10px 18px}
h2{font-size:13px;line-height:18px;font-weight:600;color:#55644f;margin:18px 10px 6px}
button{font:inherit;color:inherit;border:0;background:none;text-align:left;cursor:pointer;border-radius:11px}button:focus-visible{outline:2px solid #2b5f3d;outline-offset:2px}
aside button{display:block;width:100%;padding:8px 10px;min-height:38px}aside button:hover{background:#cdd6c5}aside button[aria-pressed=true]{background:#fff;font-weight:600;color:#1f5233}
.rooms{display:grid;grid-template-columns:1fr 1fr;gap:2px}.rooms button{padding:8px 10px}
main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:20px 24px 16px}
.note{max-width:832px;width:100%;margin:0 auto 14px;min-height:63px;display:grid;grid-template-columns:1fr 1fr;gap:0 52px}.note b{display:block;font-weight:650;font-size:16px}.note p{margin:0;color:#45533f;text-wrap:pretty}
.pair{flex:1;min-height:0;display:flex;justify-content:center;gap:52px}.ph{position:relative;flex:none;border-radius:30px;overflow:hidden;box-shadow:0 0 0 1px #1f352026,0 18px 44px #1f352026}.ph iframe{display:block;border:0;width:390px;height:844px;transform-origin:0 0;background:#e9efe2}
.sw{display:none}
@media (max-width:1090px){.page{display:flex;flex-direction:column;height:auto;min-height:100dvh}aside{border:0;padding:12px 0 0;display:flex;overflow-x:auto;flex:none;scrollbar-width:none}aside h1,aside h2{display:none}aside div,aside .rooms{display:flex;gap:2px;padding:0 10px;flex:none}aside .rooms{border-left:1px solid #b9c4b0}aside button{width:auto;white-space:nowrap;min-height:44px}
 main{padding:10px 12px}.pair{gap:16px}.note{gap:0 16px}}
@media (max-width:760px){.sw{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#c9d2c1;border-radius:14px;padding:4px;margin:0 0 10px}.sw button{min-height:44px;text-align:center;font-weight:600}.sw button[aria-pressed=true]{background:#fff}.note{display:block;min-height:42px}.note b{display:none}.note>div,.ph{display:none}[data-side=before] .b,[data-side=after] .a{display:block}}'''
JS = '''const M=%s,F=[...document.querySelectorAll('iframe')],keys=[...document.querySelectorAll('aside button')],pg=document.querySelector('.page');let ready=0,cur='';
const fit=()=>{const w=innerWidth,one=w<=760,p=document.querySelector('.pair').getBoundingClientRect(),room=w<=1090?innerHeight-p.top-14:p.height,k=Math.min(1,Math.max(.6,Math.min(room/844,(p.width-(one?0:52))/(one?390:780))));document.querySelectorAll('.ph').forEach(e=>{e.style.width=390*k+'px';e.style.height=844*k+'px';e.firstElementChild.style.transform='scale('+k+')';});};
const go=(id)=>{const m=M.find(x=>x.id===id)||{id,room:id,before:[],after:[]};cur=m.id;keys.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));document.querySelector('.b p').textContent=m.was||'';document.querySelector('.a p').textContent=m.now||'';F[0].contentWindow.postMessage({room:m.room,do:m.before},'*');F[1].contentWindow.postMessage({room:m.room,do:m.after},'*');if(location.hash.slice(1)!==id)history.replaceState(null,'','#'+id);fit();};
const start=()=>go(M.some(x=>x.id===location.hash.slice(1))||keys.some(b=>b.dataset.id===location.hash.slice(1))?location.hash.slice(1):M[0].id);
addEventListener('message',e=>{if(e.data&&e.data.ready&&++ready===2)start();});keys.forEach(b=>b.addEventListener('click',()=>go(b.dataset.id)));addEventListener('resize',fit);addEventListener('hashchange',start);
document.querySelectorAll('.sw button').forEach(b=>b.addEventListener('click',()=>{pg.dataset.side=b.dataset.s;document.querySelectorAll('.sw button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fit();}));fit();
F[0].src='before.html';F[1].src='after.html';''' % json.dumps(MOMENTS, ensure_ascii=False)
btn = lambda i, n: '<button data-id="%s" aria-pressed="false">%s</button>' % (i, n)
html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Room walk: before and after</title><style>%s</style><style>%s</style></head><body><div class="page" data-side="after"><aside><h1>Room walk</h1><h2>The same moment in both</h2><div>%s</div><h2>Rooms, from the start</h2><div class="rooms">%s</div></aside><main><div class="sw"><button data-s="before" aria-pressed="false">Round 13</button><button data-s="after" aria-pressed="true">New</button></div><div class="note"><div class="b"><b>Round 13</b><p></p></div><div class="a"><b>New</b><p></p></div></div><div class="pair"><div class="ph b"><iframe title="Round 13"></iframe></div><div class="ph a"><iframe title="New"></iframe></div></div></main></div><script>%s</script></body></html>' % (face, CSS, ''.join(btn(m['id'], m['name']) for m in MOMENTS), ''.join(btn(*r) for r in ROOMS), JS)
io.open(os.path.join(out, 'index.html'), 'w', encoding='utf8', newline='\n').write(html); print(len(MOMENTS), 'moments ->', out)
