# Explore round 1: the room's list (A step's rooms). Four versions x five states, static phones at 390.
import io, html, sys
e = html.escape
NOTE_LONG = 'Drinkers in pens B02 to B04 were slow at 05:30. I opened the valve at the end of the line; check the flow when you pass and tell me if any is still dripping or dry. The float in B03 sticks.'
S = {
 'typical': dict(label='Typical', room='Service 1', of=(1, 3), step='Check heat, then walk', note=('Lin', '06:12', 'Drinker in A03 drips. Mind the wet floor by the gate.'),
   tasks=[dict(kind='task', name='Heat check', desc='Batch 37 · Day 2 of 3', fig='44', unit='sows', state='todo'),
          dict(kind='walk', name='Room walk', state='todo', jobs=[
            dict(name='Backfat', lines=[('First litter, weekly', '16 to 18 mm')], done=0, total=5),
            dict(name='Feed change', lines=[('Batch 36, day 30', '2.6 to 3.0 kg')], done=0, total=3),
            dict(name='Monitor', reasons='Thin, off feed, lame', count=3)])]),
 'crowded': dict(label='Crowded', room='Gestation 2', of=(3, 3), step='Check heat, then walk', note=('M. Jansen', '05:41', NOTE_LONG),
   tasks=[dict(kind='task', name='Pregnancy check', desc='Batch 31 · Day 28', fig='24', unit='sows', state='todo'),
          dict(kind='walk', name='Room walk', state='todo', jobs=[
            dict(name='Temperature', lines=[('Off feed 2 days', 'under 39.5 °C')], done=0, total=1),
            dict(name='Feed change', lines=[('Batch 34, day 85', '2.7 to 3.0 kg'), ('Batch 33, day 100', '3.0 to 3.5 kg'), ('Batch 35, day 70', '2.4 to 2.6 kg')], done=0, total=3),
            dict(name='Backfat', lines=[('Bred last week', '16 to 18 mm')], done=0, total=12),
            dict(name='Monitor', reasons='Lame 3, off feed 2, thin 3', count=8)])]),
 'changed': dict(label='Part done (a colleague set 2 feeders)', room='Gestation 2', of=(3, 3), step='Check heat, then walk', note=None,
   tasks=[dict(kind='walk', name='Room walk', state='running', jobs=[
            dict(name='Temperature', lines=[('Off feed 2 days', 'under 39.5 °C')], done=1, total=1),
            dict(name='Feed change', lines=[('Batch 34, day 85', '2.7 to 3.0 kg'), ('Batch 33, day 100', '3.0 to 3.5 kg')], done=2, total=3, by='G.H'),
            dict(name='Backfat', lines=[('Bred last week', '16 to 18 mm')], done=4, total=12),
            dict(name='Monitor', reasons='Lame 3, off feed 2, thin 3', count=8)])]),
 'finished': dict(label='Finished, 3 open', room='Service 1', of=(1, 3), step='Check heat, then walk', note=None,
   tasks=[dict(kind='task', name='Heat check', desc='Batch 37 · Day 2 of 3', state='done', at='06:40', result='9 in heat · 2 signs'),
          dict(kind='walk', name='Room walk', state='open', at='07:10', open=3, jobs=[
            dict(name='Backfat', lines=[('First litter, weekly', '16 to 18 mm')], done=3, total=5),
            dict(name='Feed change', lines=[('Batch 36, day 30', '2.6 to 3.0 kg')], done=2, total=3),
            dict(name='Monitor', reasons='Thin, off feed, lame', count=3)])]),
 'empty': dict(label='No tasks', room='Gestation 3', of=(2, 3), step='Check heat, then walk', note=None, tasks=[]),
}
ORDER = ['typical', 'crowded', 'changed', 'finished', 'empty']

ICON = {
 'right': '<path d="M9 6l6 6-6 6"/>', 'left': '<path d="M15 6l-6 6 6 6"/>', 'tick': '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 'eye': '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
 'turn': '<path d="M7 20V9a4 4 0 0 1 4-4h6"/><path d="M14 2l3 3-3 3"/>', 'down': '<path d="M6 9l6 6 6-6"/>',
 'msg': '<path d="M4 5h16v11H9l-5 4z"/>',
 'flag': '<path d="M6 21V4"/><path d="M6 4h11l-2 4 2 4H6"/>',
}
def ic(n, s=20, cls=''):
    return f'<svg class="ic {cls}" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[n]}</svg>'

def left(j): return j['total'] - j['done']

# ---------- shared phone shell ----------
def pens():
    out = []
    for i in range(6):
        out.append(f'<div class="pen" style="left:16px;top:{70+i*92}px;width:92px;height:80px"><span>A0{6-i}</span></div>')
        out.append(f'<div class="pen" style="left:150px;top:{70+i*92}px;width:110px;height:80px"><span>B0{6-i}</span></div>')
        out.append(f'<div class="pen sm" style="left:300px;top:{70+i*92}px;width:74px;height:80px"><span>C0{6-i}</span></div>')
    return '<div class="map"><div class="alley" style="left:116px"></div><div class="alley" style="left:268px"></div>' + ''.join(out) + '</div>'

def stepbar(s):
    n, t = s['of']
    return (f'<div class="bar"><button class="pg" aria-label="Previous room">{ic("left")}</button>'
            f'<div class="bt"><span class="bs">2</span><span class="bn">{e(s["step"])}</span><span class="bo">Room {n} of {t}</span></div>'
            f'<button class="pg" aria-label="Next room">{ic("right")}</button></div>')

def phone(s, card, name):
    return (f'<div class="phone" data-name="{name}">{pens()}<div class="top"><button class="pill">{ic("left",18)}Today</button><button class="pill sq">{ic("turn",18)}</button></div>'
            f'<div class="sheet">{card}</div>{stepbar(s)}</div>')

# ---------- version A: the ledger ----------
def a_card(s):
    h = [f'<div class="a-head"><h3>{e(s["room"])}</h3><button class="sq2" aria-label="Fold">{ic("down",18)}</button></div>']
    if s['note']:
        who, at, t = s['note']
        h.append(f'<div class="note"><div class="nw">{e(who)} · {at}</div><p>{e(t)}</p></div>')
    if not s['tasks']:
        h.append('<div class="a-empty">No tasks</div>')
    for t in s['tasks']:
        rows = []
        if t['kind'] == 'task':
            if t['state'] == 'done':
                fig = f'<span class="a-done">{ic("tick",18)}{t["at"]}</span>'
                sub = e(t['result'])
            else:
                fig = f'<span class="a-fig" data-figure>{t["fig"]}</span><span class="a-unit">{t["unit"]}</span>'
                sub = e(t['desc'])
            h.append(f'<div class="a-box" data-list><div class="a-task" data-item><div class="a-l"><div class="a-n" data-lead>{e(t["name"])}</div><div class="a-s" data-support>{sub}</div></div><div class="a-r">{fig}</div>{ic("right",18,"chev")}</div></div>')
            continue
        st = {'todo': '', 'running': '<span class="a-tag">Going</span>', 'open': f'<span class="a-open">{t.get("open",0)} open · {t.get("at","")}</span>'}[t['state']]
        rows.append(f'<div class="a-task" data-item><div class="a-l"><div class="a-n" data-lead>{e(t["name"])}</div></div><div class="a-r">{st}</div>{ic("right",18,"chev")}</div>')
        for j in t['jobs']:
            if 'count' in j:
                rows.append(f'<div class="a-job" data-item><div class="a-l"><div class="a-jn" data-lead>{e(j["name"])}</div><div class="a-s" data-support>{e(j["reasons"])}</div></div><div class="a-r"><span class="a-fig q" data-figure>{j["count"]}</span><span class="a-unit">to watch</span></div></div>')
                continue
            lines = ''.join(f'<div class="a-ln"><span>{e(w)}</span><span class="mono">{e(tg)}</span></div>' for w, tg in j['lines'])
            if left(j) == 0:
                fig = f'<span class="a-done">{ic("tick",18)}</span>'
            else:
                fig = f'<span class="a-fig" data-figure>{left(j)}</span><span class="a-unit">of {j["total"]} left</span>'
            by = f'<div class="a-s">{j["by"]} set {j["done"]}</div>' if j.get('by') else ''
            rows.append(f'<div class="a-job" data-item><div class="a-l"><div class="a-jn" data-lead>{e(j["name"])}</div>{lines}{by}</div><div class="a-r">{fig}</div></div>')
        h.append(f'<div class="a-box" data-list>{"".join(rows)}</div>')
    return ''.join(h)

# ---------- version B: rings ----------
def ring(done, total, label, cls=''):
    r, c = 17, 2 * 3.14159 * 17
    f = c * done / total if total else 0
    return (f'<div class="ring {cls}"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="{r}" class="trk"/>'
            f'<circle cx="22" cy="22" r="{r}" class="arc" stroke-dasharray="{f:.1f} {c:.1f}" transform="rotate(-90 22 22)"/></svg><span data-figure>{label}</span></div>')
def b_card(s):
    h = [f'<div class="b-head"><h3>{e(s["room"])}</h3><button class="sq2" aria-label="Fold">{ic("down",18)}</button></div>']
    if not s['tasks']:
        h.append('<div class="a-empty">No tasks</div>')
    for t in s['tasks']:
        items = []
        if t['kind'] == 'task':
            if t['state'] == 'done':
                items.append(f'<div class="b-row" data-item><div class="ring done">{ic("tick",20)}</div><div class="b-l"><div class="b-n" data-lead>{e(t["name"])}</div><div class="b-s" data-support>{e(t["result"])}</div></div><span class="b-t">{t["at"]}</span></div>')
            else:
                items.append(f'<div class="b-row" data-item>{ring(0,1,t["fig"],"big")}<div class="b-l"><div class="b-n" data-lead>{e(t["name"])}</div><div class="b-s" data-support>{e(t["desc"])}</div></div><span class="b-go">Start{ic("right",16)}</span></div>')
            h.append(f'<div class="b-box" data-list>{"".join(items)}</div>')
            continue
        hdr = {'todo': f'<span class="b-go">Start{ic("right",16)}</span>', 'running': f'<span class="b-go">Go on{ic("right",16)}</span>', 'open': f'<span class="b-open">{t.get("open")} open</span>'}[t['state']]
        h.append(f'<div class="b-gl"><span>{e(t["name"])}</span>{hdr}</div>')
        for j in t['jobs']:
            if 'count' in j:
                items.append(f'<div class="b-row" data-item><div class="ring eye">{ic("eye",20)}</div><div class="b-l"><div class="b-n" data-lead>{e(j["name"])} <span class="b-c" data-figure>{j["count"]}</span></div><div class="b-s" data-support>{e(j["reasons"])}</div></div></div>')
                continue
            lab = ic('tick', 18) if left(j) == 0 else str(left(j))
            r = ring(j['done'], j['total'], lab, 'done' if left(j) == 0 else '')
            if len(j['lines']) == 1:
                w, tg = j['lines'][0]
                body = f'<div class="b-n" data-lead>{e(j["name"])}</div><div class="b-s" data-support>{e(w)}</div>'
                right = f'<span class="b-tg mono">{e(tg)}</span>'
            else:
                body = f'<div class="b-n" data-lead>{e(j["name"])}</div>' + ''.join(f'<div class="b-ln"><span>{e(w)}</span><span class="mono">{e(tg)}</span></div>' for w, tg in j['lines'])
                right = ''
            if j.get('by'): body += f'<div class="b-s">{j["by"]} set {j["done"]}</div>'
            items.append(f'<div class="b-row" data-item>{r}<div class="b-l">{body}</div>{right}</div>')
        h.append(f'<div class="b-box" data-list>{"".join(items)}</div>')
    if s['note']:
        who, at, t = s['note']
        h.append(f'<div class="b-gl"><span>Note</span></div><div class="note w"><div class="nw">{e(who)} · {at}</div><p>{e(t)}</p></div>')
    return ''.join(h)

# ---------- version C: to do / to watch (the house's section labels) ----------
def c_card(s):
    h = [f'<div class="c-head"><h3>{e(s["room"])}</h3><button class="sq2" aria-label="Fold">{ic("down",18)}</button></div>']
    if s['note']:
        who, at, t = s['note']
        h.append(f'<div class="note"><div class="nw">{e(who)} · {at}</div><p>{e(t)}</p></div>')
    if not s['tasks']:
        h.append('<div class="a-empty">No tasks</div>'); return ''.join(h)
    todo, watch, done = [], [], []
    for t in s['tasks']:
        if t['kind'] == 'task':
            if t['state'] == 'done':
                done.append(f'<div class="c-row" data-item><div class="c-l"><div class="c-n" data-lead>{e(t["name"])}</div><div class="c-s" data-support>{e(t["result"])}</div></div><span class="c-done">{ic("tick",16)}{t["at"]}</span></div>')
            else:
                todo.append(f'<div class="c-row" data-item><div class="c-l"><div class="c-n" data-lead>{e(t["name"])}</div><div class="c-s" data-support>{e(t["desc"])}</div></div><span class="c-f" data-figure>{t["fig"]} <i>{t["unit"]}</i></span>{ic("right",18,"chev")}</div>')
            continue
        for j in t['jobs']:
            if 'count' in j:
                tags = ''.join(f'<span class="tag">{e(x.strip())}</span>' for x in j['reasons'].split(','))
                watch.append(f'<div class="c-row" data-item><div class="c-l"><div class="c-n" data-lead>{j["count"]} sows</div><div class="c-tags">{tags}</div></div>{ic("right",18,"chev")}</div>')
                continue
            if len(j['lines']) == 1:
                w, tg = j['lines'][0]
                sub = f'<div class="c-s" data-support>{e(w)} · <span class="mono">{e(tg)}</span></div>'
            else:
                sub = ''.join(f'<div class="c-ln"><span>{e(w)}</span><span class="mono">{e(tg)}</span></div>' for w, tg in j['lines'])
            if j.get('by'): sub += f'<div class="c-s">{j["by"]} set {j["done"]}</div>'
            fig = f'<span class="c-done">{ic("tick",16)}</span>' if left(j) == 0 else f'<span class="c-f" data-figure>{j["done"]}/{j["total"]}</span>'
            row = f'<div class="c-row" data-item><div class="c-l"><div class="c-n" data-lead>{e(j["name"])}</div>{sub}</div>{fig}</div>'
            (done if left(j) == 0 else todo).append(row)
        if t['state'] == 'open':
            todo.insert(0, f'<div class="c-row" data-item><div class="c-l"><div class="c-n" data-lead>Room walk ended</div><div class="c-s" data-support>{t["at"]} · {t["open"]} open</div></div>{ic("flag",18,"amber")}</div>')
    walk = next((t for t in s['tasks'] if t['kind'] == 'walk'), None)
    if todo: h.append(f'<div class="c-gl">To do</div><div class="c-box" data-list>{"".join(todo)}</div>')
    if watch: h.append(f'<div class="c-gl">To watch</div><div class="c-box" data-list>{"".join(watch)}</div>')
    if done: h.append(f'<div class="c-gl">Done</div><div class="c-box" data-list>{"".join(done)}</div>')
    if walk and walk['state'] in ('todo', 'running'):
        h.append(f'<button class="c-btn">{"Start the walk" if walk["state"]=="todo" else "Go on with the walk"}</button>')
    return ''.join(h)

# ---------- version D: tiles ----------
def d_card(s):
    h = [f'<div class="d-head"><h3>{e(s["room"])}</h3><button class="sq2" aria-label="Fold">{ic("down",18)}</button></div>']
    if not s['tasks']:
        h.append('<div class="a-empty">No tasks</div>')
    tiles = []
    for t in s['tasks']:
        if t['kind'] == 'task':
            if t['state'] == 'done':
                tiles.append(f'<div class="tile wide" data-item><div class="d-top"><span class="d-tick">{ic("tick",20)}</span><span class="d-at">{t["at"]}</span></div><div class="d-n" data-lead>{e(t["name"])}</div><div class="d-s" data-support>{e(t["result"])}</div></div>')
            else:
                tiles.append(f'<div class="tile wide" data-item><div class="d-top"><span class="d-big" data-figure>{t["fig"]}</span><span class="d-u">{t["unit"]}</span>{ic("right",20,"chev")}</div><div class="d-n" data-lead>{e(t["name"])}</div><div class="d-s" data-support>{e(t["desc"])}</div></div>')
            continue
        for j in t['jobs']:
            if 'count' in j:
                tiles.append(f'<div class="tile watch" data-item><div class="d-top"><span class="d-big" data-figure>{j["count"]}</span><span class="d-u">to watch</span></div><div class="d-n" data-lead>{e(j["name"])}</div><div class="d-s" data-support>{e(j["reasons"])}</div></div>')
                continue
            wide = len(j['lines']) > 1
            if left(j) == 0:
                top = f'<div class="d-top"><span class="d-tick">{ic("tick",20)}</span></div>'
            else:
                top = f'<div class="d-top"><span class="d-big" data-figure>{left(j)}</span><span class="d-u">of {j["total"]} left</span></div>'
            if wide:
                sub = ''.join(f'<div class="d-ln"><span>{e(w)}</span><span class="mono">{e(tg)}</span></div>' for w, tg in j['lines'])
            else:
                w, tg = j['lines'][0]
                sub = f'<div class="d-s" data-support>{e(w)}</div><div class="d-tg mono">{e(tg)}</div>'
            if j.get('by'): sub += f'<div class="d-s">{j["by"]} set {j["done"]}</div>'
            tiles.append(f'<div class="tile{" wide" if wide else ""}" data-item>{top}<div class="d-n" data-lead>{e(j["name"])}</div>{sub}</div>')
        if t['state'] == 'open':
            tiles.insert(len(tiles) - len(t['jobs']), f'<div class="tile wide open" data-item><div class="d-top"><span class="d-big" data-figure>{t["open"]}</span><span class="d-u">open</span></div><div class="d-n" data-lead>Room walk ended</div><div class="d-s" data-support>{t["at"]}</div></div>')
    if tiles: h.append(f'<div class="d-grid">{"".join(tiles)}</div>')
    walk = next((t for t in s['tasks'] if t['kind'] == 'walk'), None)
    if walk and walk['state'] in ('todo', 'running'):
        h.append(f'<button class="c-btn">{"Start the walk" if walk["state"]=="todo" else "Go on with the walk"}</button>')
    if s['note']:
        who, at, t = s['note']
        h.append(f'<div class="note w"><div class="nw">{e(who)} · {at}</div><p>{e(t)}</p></div>')
    return ''.join(h)


# ---------- version A2: the ledger, refined ----------
def a2_card(s):
    h = [f'<div class="a-head"><h3>{e(s["room"])}</h3><button class="sq2" aria-label="Fold">{ic("down",18)}</button></div>']
    if s['note']:
        who, at, t = s['note']
        more = '<span class="more">More</span>' if len(t) > 90 else ''
        h.append(f'<div class="note"><div class="nw">{e(who)} · {at}</div><p class="clamp">{e(t)}</p>{more}</div>')
    if not s['tasks']:
        h.append('<div class="a-empty">No tasks</div>')
    for t in s['tasks']:
        rows = []
        if t['kind'] == 'task':
            if t['state'] == 'done':
                fig = f'<span class="a-done">{ic("tick",18)}{t["at"]}</span>'; sub = e(t['result'])
            else:
                fig = f'<span class="a-fig" data-figure>{t["fig"]}</span><span class="a-unit">{t["unit"]}</span>'; sub = e(t['desc'])
            h.append(f'<div class="a-box" data-list><div class="a-task" data-item><div class="a-l"><div class="a-n" data-lead>{e(t["name"])}</div><div class="a-s" data-support>{sub}</div></div><div class="a-r">{fig}</div>{ic("right",18,"chev")}</div></div>')
            continue
        st = {'todo': '', 'running': '<span class="a-tag">Going</span>', 'open': f'<span class="a-open">{t.get("open",0)} open</span>'}[t['state']]
        sub2 = f'<div class="a-s" data-support>Ended {t["at"]}</div>' if t['state'] == 'open' else ''
        rows.append(f'<div class="a-task" data-item><div class="a-l"><div class="a-n" data-lead>{e(t["name"])}</div>{sub2}</div><div class="a-r">{st}</div>{ic("right",18,"chev")}</div>')
        for j in t['jobs']:
            if 'count' in j:
                rows.append(f'<div class="a-job" data-item><div class="a-l"><div class="a-jn" data-lead>{e(j["name"])}</div><div class="a-s" data-support>{e(j["reasons"])}</div></div><div class="a-r"><span class="a-watch">{ic("eye",16)}{j["count"]}</span></div></div>')
                continue
            if len(j['lines']) == 1:
                w, tg = j['lines'][0]
                sub = f'<div class="a-s" data-support>{e(w)} · <span class="tv">{e(tg)}</span></div>'
            else:
                sub = ''.join(f'<div class="a-s">{e(w)} · <span class="tv">{e(tg)}</span></div>' for w, tg in j['lines'])
            if j.get('by'): sub += f'<div class="a-s">{j["done"]} set by {j["by"]}</div>'
            fig = f'<span class="a-done">{ic("tick",18)}</span>' if left(j) == 0 else f'<span class="a-fig" data-figure>{left(j)}</span><span class="a-unit">left</span>'
            rows.append(f'<div class="a-job" data-item><div class="a-l"><div class="a-jn" data-lead>{e(j["name"])}</div>{sub}</div><div class="a-r">{fig}</div></div>')
        h.append(f'<div class="a-box" data-list>{"".join(rows)}</div>')
    return ''.join(h)

# ---------- version A3: the ledger, after the scan test ----------
def tv(name, tg):
    if name == 'Feed change': return tg.replace(' to ', ' → ')
    return 'target ' + tg
def a3_card(s):
    h = [f'<div class="a-head"><h3>{e(s["room"])}</h3><button class="sq2" aria-label="Fold">{ic("down",18)}</button></div>']
    if s['note']:
        who, at, t = s['note']
        more = '<span class="more">Read all</span>' if len(t) > 90 else ''
        h.append(f'<div class="note3">{ic("msg",18)}<div><p class="clamp">{e(t)}</p><div class="nw">{e(who)} · {at}{" · " + more if more else ""}</div></div></div>')
    if not s['tasks']:
        h.append('<div class="a-empty">No tasks</div>')
    for t in s['tasks']:
        rows = []
        if t['kind'] == 'task':
            if t['state'] == 'done':
                fig = f'<span class="a-done">{ic("tick",18)}{t["at"]}</span>'; sub = e(t['result'])
            else:
                fig = f'<span class="f3" data-figure>{t["fig"]}<i>{t["unit"]}</i></span><span class="go3">Start</span>'; sub = e(t['desc'])
            h.append(f'<div class="a-box" data-list><div class="a-task" data-item><div class="a-l"><div class="a-n" data-lead>{e(t["name"])}</div><div class="a-s" data-support>{sub}</div></div><div class="a-r">{fig}</div>{ic("right",18,"chev")}</div></div>')
            continue
        st = {'todo': '<span class="go3">Start</span>', 'running': '<span class="go3">Go on</span>', 'open': ''}[t['state']]
        sub2 = f'<div class="a-s" data-support>Ended {t["at"]} · {t["open"]} open</div>' if t['state'] == 'open' else ''
        rows.append(f'<div class="a-task" data-item><div class="a-l"><div class="a-n" data-lead>{e(t["name"])}</div>{sub2}</div><div class="a-r">{st}</div>{ic("right",18,"chev")}</div>')
        for j in t['jobs']:
            if 'count' in j:
                rows.append(f'<div class="a-job" data-item><div class="a-l"><div class="a-jn" data-lead>{e(j["name"])}</div><div class="a-s" data-support>{e(j["reasons"])}</div></div><div class="a-r"><span class="f3 w" data-figure>{ic("eye",16)}{j["count"]}<i>to watch</i></span></div></div>')
                continue
            if len(j['lines']) == 1:
                w, tg = j['lines'][0]
                sub = f'<div class="a-s" data-support>{e(w)} · <span class="tv">{e(tv(j["name"], tg))}</span></div>'
            else:
                sub = ''.join(f'<div class="a-s">{e(w)} · <span class="tv">{e(tv(j["name"], tg))}</span></div>' for w, tg in j['lines'])
            if j.get('by'): sub += f'<div class="a-s">{j["done"]} set by {j["by"]}</div>'
            word = 'open' if t['state'] == 'open' else 'left'
            fig = f'<span class="a-done">{ic("tick",18)}</span>' if left(j) == 0 else f'<span class="f3{" amb" if word == "open" else ""}" data-figure>{left(j)}<i>{word}</i></span>'
            rows.append(f'<div class="a-job" data-item><div class="a-l"><div class="a-jn" data-lead>{e(j["name"])}</div>{sub}</div><div class="a-r">{fig}</div></div>')
        h.append(f'<div class="a-box" data-list>{"".join(rows)}</div>')
    return ''.join(h)

V = [
 ('A3', 'The ledger, after the scan test', 'A2 with what three cold readers tripped on fixed: every figure carries its word on the same line (5 left, 44 sows, 8 to watch) at one quiet size, so the job names lead; after a walk ends the figures say open, adding up to the open count; the note is a quiet message, not a grey block.', a3_card),
 ('A2', 'The ledger, refined', 'A with the target moved into the line under the name (one figure column, plain type), a long note folded to two lines, Monitor marked with an eye so its number never reads as work left, and the sheet allowed to rise higher.', a2_card),
 ('A', 'The ledger', 'Plain rows, no icons. Each job says what is left as a figure on the right; why and target sit under the name. Tasks are white boxes.', a_card),
 ('B', 'Rings', 'A ring per job fills as it is done, with what is left inside. Targets sit on the right as a value; Monitor is an eye with a number, never a ring.', b_card),
 ('C', 'To do, to watch', 'The house look: small labels over white grouped cards. Jobs are sorted by what you do with them, not by task. One button starts the walk.', c_card),
 ('D', 'Tiles', 'One tile per job, the figure left to do large on top. Wide tiles for anything with lines. Monitor is a quiet tile.', d_card),
]
CSS = io.open('style.css', encoding='utf-8').read()
def page(versions, title):
    rows = []
    for k, name, idea, fn in versions:
        ph = ''.join(f'<figure><div class="cap">{S[sk]["label"]}</div>{phone(S[sk], fn(S[sk]), k+"-"+sk)}</figure>' for sk in ORDER)
        rows.append(f'<section class="ver"><h2>{k} · {e(name)}</h2><p>{e(idea)}</p><div class="phones">{ph}</div></section>')
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{e(title)}</title><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet"><style>{CSS}</style></head><body><div class="board">{"".join(rows)}</div></body></html>'
which = sys.argv[1].split(',') if len(sys.argv) > 1 else ['A','B','C','D','A2']
io.open('rl1.html', 'w', encoding='utf-8', newline='\n').write(page([next(v for v in V if v[0]==k) for k in which], 'The room’s list, round 1'))
print('ok')
