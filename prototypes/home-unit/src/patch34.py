# builds unit34.js from unit33.js: every change is an asserted replacement, so a moved anchor fails loudly
import io, sys
s = io.open('unit33.js', encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:70])
    s = s.replace(a, b)
RC = io.open('rc34.js', encoding='utf-8').read()
HEAD = io.open('head34.txt', encoding='utf-8').read()
i = s.index('*/') + 2
s = HEAD + s[i:]
# numbers
rep("PEN_S: 2.1, TARGET: 5,", "PEN_S: 2.1, TARGET: 12,")   # the check's target, for the whole of it
rep("SPIN: 200, SWIPE: 40, BATCH: { heat: 6, of: 14 } };",
    "SPIN: 200, SWIPE: 40, BATCH: { heat: 6, of: 14, target: 10 },\n  SBAR: 70, JH: { top: 6, head: 50, gap: 8, strip: 44, note: 44, done: 58, pad: 14, carry: 36 }, RC: { head: 64, row: 56, prow: 68, gap: 10, pthing: 60, msg: 56, askLine: 20, askChars: 32, askMax: 6, bpad: 10, end: 16, max: 540 }, OV: { gap: 12, ppad: 12, pgap: 8, pan: 144, panS: 108, bgap: 10, orow: 56, panH: 222, stat: 38, bars: 68, cbox: 166 }, SUB: { head: 58, pad: 16, askPad: 4, askChars: 40, askLine: 24, step: 56, round: 64, endBody: 64, btn: 88 }, WALK: { base: 112, row: 64, gap: 12, ctx: 44, ans: 72, sub: 22 } };")
# words
rep("notDoneYet: 'Mark not done', closeDetails: 'Close the details', details: 'Details',\n};",
    "notDoneYet: 'Mark not done', closeDetails: 'Close the details', details: 'Details',\n"
    "  nOf: (a, b) => `${a} of ${b}`, openWord: 'open', endedWord: 'Ended', walkLeft: (n) => `Room walk is done here. ${n} still open`, nOpen: (n) => `${n} open`, leftN: (n) => `${n} left`, doneWord: 'done', sows: (n) => `${n} sows`, roomOf: (a, b) => `Room ${a} of ${b}`, prevRoom: 'Previous room', nextRoom: 'Next room', stepDone: 'Step done: back to Today',\n"
    "  openRoom: 'Open the list', foldRoom: 'Minimise the list', taskMore: (t) => `${t}: open the overview`, taskLess: 'Close the overview', thisRoom: 'This room', allRooms: 'All rooms', thisRound: 'this round', signsAgain: 'with signs, look again', targetWord: 'target', finish: 'Finish', reopen: 'Reopen', oneSow: '1 sow', finNote: (t) => `${t} is finished here`, roundFin: (t) => `${t}: this round is finished`,\n  byDay: 'By day', found: 'found', expected: 'expected', chartSay: 'Sows found in heat each day, against the number expected that day', lastRound: (day, at) => `in heat last round · ${day} ${at}`, expN: (n) => `${n} expected`, roomWord: 'Room', roundsTitle: 'Rounds', howSteps: (n) => `How it is done · ${n} steps`, howOpen: (w) => `${w}: how it is done`, howTitle: 'How it is done', closeCard: 'Close', roundsSay: (h, n) => `${h} in heat in ${n} rounds`, nMore: (n) => `${n} more`, noteWord: 'Note', tickSay: (t, on) => (on ? `${t}: mark not done` : `${t}: mark done`), formOpen: (t) => `${t}: open the record`,\n  endRow: (t) => `End ${t.toLowerCase()}`, roundsLeft: (n) => `${n} rounds left`, endTitle: (t) => `End ${t.toLowerCase()}?`, endSay: (n, t, left) => `${n} in heat, target ${t}. This round ends, and the ${left} rounds after it are cancelled.`, endDo: (t) => `End ${t.toLowerCase()}`, endNote: (t) => `Prototype: ${t} ends for this batch`,\n"
    "  todayNote: (n, t) => `Prototype: Today opens. Step ${n}${t ? `, ${t},` : ''} stays where it is`, stepNote: (n) => `Prototype: Today opens. Step ${n} is done`, readAsk: 'Read',\n"
    "  seenNote: (w) => `${w}: every pen looked at`, pensLeft2: (n, a) => (n === a ? STR.pensN(a) : `${n} of ${a} pens left`),\n};")
# fixture: Heat check gets its round and its description; two tasks that the old to-do did not have; the step's rooms
rep("{ id: 'heat', name: 'Heat check', icon: 'Heat', day: 'Day 2 of 3', how: 'Stand-test with the boar · until Fri' },",
    "{ id: 'heat', name: 'Heat check', long: 'Heat check - Morning', sub: 'Batch 37 · Day 2 of 3', hue: 'breed', icon: 'Heat', day: 'Day 2 of 3', how: 'Stand-test with the boar · until Fri' },")
rep("{ id: 'preg', name: 'Pregnancy check', icon: 'Preg', said: 'Checked',", "{ id: 'preg', name: 'Pregnancy check', sub: 'Batch 35 · Day 28', hue: 'breed', word: 'checked', verb: 'Check', togo: (n) => `${n} to check`, icon: 'Preg', said: 'Pregnant',")
rep("  { id: 'vacc', name: 'Vaccination', icon: 'Jobs', said: 'Vaccinated', total: 12, left: (n) => `<b>${n}</b> to vaccinate`, spots: {}, loose: {} },\n];",
    "  { id: 'vacc', name: 'Vaccination', icon: 'Jobs', said: 'Vaccinated', total: 12, left: (n) => `<b>${n}</b> to vaccinate`, spots: {}, loose: {} },\n"
    "  // rc: only a step's room has it. The room walk carries the things done as you pass (the room's walk list); it has no pens of its own\n"
    "  { id: 'walk', rc: true, name: 'Room walk', hue: 'plain', icon: 'Walk', spots: {}, loose: {} },\n];\n" + io.open('step34.js', encoding='utf-8').read())
rep("const ordered = () => TASKS;", "const ordered = () => TASKS.filter((t) => !t.rc);")
# state
rep("picks: [], counting: false, tally: { heat: 0, signs: 0 }, view: null, framed: 0 };", "picks: [], counting: false, tally: { heat: 0, signs: 0 }, view: null, framed: 0, rc: false, ri: 0, stash: {}, sheld: false, sub: null };")
rep("  use(st); st.view = target(st, true); st.framed = dock(st);\n  if (a === 'walked')", "  rcStart(st, start);\n  use(st); st.view = target(st, true); st.framed = dock(st);\n  if (a === 'walked')")
# heights
rep("const hoverH = (st) => { if (st.act) return C.CARD; ", "const hoverH = (st) => { if (st.act) return C.CARD; if (st.rc) return rcH(st); ")
rep("const dock = (st) => (drawer(st) ? sheetH(st) : st.menu ? menuH(st) : C.GAP + hoverH(st)) + (st.sv && (drawer(st) || st.menu) ? C.GAP : 0);",
    "const dock = (st) => (drawer(st) ? sheetH(st) : st.menu ? menuH(st) : C.GAP + (st.rc && !st.act ? rcRest(st) : hoverH(st))) + (st.sv && (drawer(st) || st.menu) ? C.GAP : 0) + (sbarOn(st) ? C.SBAR : 0);")
rep("const penDrawer = (st) => st.card === 'sow' && st.task === 'morning' && !!st.at;", "const penDrawer = (st) => !st.rc && st.card === 'sow' && st.task === 'morning' && !!st.at;")
rep("const sheetH0 = (st) => (penDrawer(st) ? ", "const sheetH0 = (st) => (st.rc && st.card === 'sow' && st.at ? rcSheetH(st) : penDrawer(st) ? ")
# the map
rep("  if (!st.task) return null;\n  if (st.task === 'heat') return sow.due ? { a: st.ans[key], html: says(sow, st.ans[key]) } : null;",
    "  if (st.rc) return rcMark(st, sow, key);\n  if (!st.task) return null;\n  if (st.task === 'heat') return sow.due ? { a: st.ans[key], html: says(sow, st.ans[key]) } : null;")
rep("Temp: 'M10 5a2", "Goal: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12v.01', Help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.7 9.6a2.4 2.4 0 1 1 3.5 2.1c-.8.4-1.2 1-1.2 1.8M12 16.7v.1', Walk: 'M6 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17.5h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7', Temp: 'M10 5a2")
# the walk: in a step's room it stops wherever something waits, the task's pigs and the pens to watch alike
rep("function side(st) { const p = ROOM.pen(st.at.pen);", "function side(st) { const p = ROOM.pen(st.at.pen);\n  if (st.rc) return st.at.n ? p.stalls.filter((s) => s.sow && mark(st, p, s)).map((s) => ({ pen: p.code, n: s.n })) : ROOM.pens.filter((q) => q.lane === p.lane && rcStop(st, q)).map((q) => ({ pen: q.code, n: null }));")
rep("function ahead(st) { const s = side(st), i = s.findIndex((x) => same(x, st.at)), to = s.slice(i + 1).find((x) => !st.ans[keyAt(x)]);\n  if (to) return { to };\n  if (st.at.n) { const n = looseLeft(st, ROOM.pen(st.at.pen)); return n ? { loose: n } : { out: true }; }\n  return { turn: true }; }",
    "function ahead(st) { const s = side(st), i = s.findIndex((x) => same(x, st.at)), to = s.slice(i + 1).find((x) => (st.rc ? openAt(st, x) : !st.ans[keyAt(x)]));\n  if (to) return { to };\n  if (st.at.n) { const n = looseLeft(st, ROOM.pen(st.at.pen)); return n ? { loose: n } : { out: true }; }\n  if (st.rc && !otherSide(st)) return { end: true };   // nothing waits down the other side either: the walk ends here, the room does not turn\n  return { turn: true }; }")
# a group pen with a thing of its own shows it, and is outlined while you stand at it
rep('name(p.code)}${cap(k)}</div>`;', 'name(p.code)}${rcPenMark(st, p) || cap(k)}</div>`;')
rep('inner, `class="p-pen" data-act=', 'inner, `class="p-pen ${st.rc && st.card === \'sow\' && st.at && !st.at.n && st.at.pen === p.code ? \'at\' : \'\'}" data-act=')
# the cards under a task dim the map like the overview does
rep("const acts = st.menu, det = !st.menu && !st.act && !!st.task && st.more;", "const acts = st.menu, det = !st.menu && !st.act && !!st.task && (st.more || (!!st.rc && !drawer(st) && !!(st.ask || st.sub)));")
rep("if (a === 'less') return [{ more: false, ask: null,", "if (a === 'less') return [{ more: false, ask: null, sub: null,")
# chrome: the step's bar
rep('<div class="hf-status">7:40</div><div class="u-toprow">', '<div class="hf-status">7:40</div>${sbarOn(st) ? rcBar(st) : \'\'}<div class="u-toprow">')
# the bottom card
rep("  if (!st.task) {   // no task open: the room's to-do", "  if (st.rc) return rcHover(st, sqr);\n  if (!st.task) {   // no task open: the room's to-do")
rep("  if (penDrawer(st)) { const s = stallIn(p, st.at.n), sow = sowOf(p, s);", "  if (st.rc && st.card === 'sow') return rcWalk(st, p, ans);\n  if (penDrawer(st)) { const s = stallIn(p, st.at.n), sow = sowOf(p, s);")
# events
rep("  if (a === 'zoom') return [{ level: 'aisle',", "  if (st.rc) { const r = rcEvent(st, a, pen, n, arg, rest); if (r !== undefined) return r; }\n  if (a === 'zoom') return [{ level: 'aisle',")
rep("lmin: !!st.sv, ...rest }, 'keep'];   // back to the room's to-do", "lmin: !!st.sv && !st.rc, ...rest }, 'keep'];   // back to the room's to-do")
rep("function reduce(st, a, pen, n, arg, tap) { const r = reduce0(st, a, pen, n, arg, tap); if (!r) return r;", "function reduce1(st, a, pen, n, arg, tap) { const r = reduce0(st, a, pen, n, arg, tap); if (!r) return r;")
rep("function reduce0(st, a, pen, n, arg, tap) {", RC + "\nfunction reduce0(st, a, pen, n, arg, tap) {")
# mount: the classes the step's cards need, and the move between two rooms
rep("el.root.classList.toggle('w1', !!st.sv); el.hover.classList.toggle('sheet', det || acts);",
    "el.root.classList.toggle('w1', !!st.sv); el.hover.classList.toggle('sheet', det || acts || rcOpen(st)); el.root.classList.toggle('sb', sbarOn(st)); el.root.classList.toggle('rcopen', rcOpen(st)); el.root.classList.toggle('rcfold', rcFold(st)); el.root.classList.toggle('rc', !!st.rc);")
rep("m.textContent = (MORN.parts.find((q) => q.id === st.ask) || {}).note || '';", "m.textContent = ((st.rc ? walkOf(st) : MORN.parts).find((q) => q.id === st.ask) || {}).note || '';")
rep("function spin(patch, note) { cancelAnimationFrame(raf); clearTimeout(spinT); spinning = true; el.map.classList.remove('in', 'back', 'held'); el.map.classList.add('out');",
    "function spin(patch, note, k = '') { cancelAnimationFrame(raf); clearTimeout(spinT); spinning = true; el.map.classList.remove('in', 'sin', 'back', 'held', 'sheld'); el.map.classList.add(k + 'out');")
rep("spinT = setTimeout(() => { draw(); el.map.classList.remove('out'); el.map.classList.add('in'); void el.map.offsetWidth; el.map.classList.add('back'); el.map.classList.remove('in'); spinning = false;",
    "spinT = setTimeout(() => { draw(); el.map.classList.remove(k + 'out'); el.map.classList.add(k + 'in'); void el.map.offsetWidth; el.map.classList.add('back'); el.map.classList.remove(k + 'in'); spinning = false;")
rep("if (!r) return; if (r[1] === 'turn') return spin(r[0], r[2]);", "if (!r) return; if (r[1] === 'turn') return spin(r[0], r[2]); if (r[1] === 'swap') return spin(r[0], r[2], 's');")
rep("draw(); drawCard(); if (st.held) el.map.classList.add('held');", "draw(); drawCard(); if (st.held) el.map.classList.add('held'); if (st.sheld) el.map.classList.add('sheld'); host.__st = st; host.__act = act; host.__set = (x) => { cancelAnimationFrame(raf); Object.keys(st).forEach((k) => delete st[k]); Object.assign(st, x); use(st); st.view = target(st, true); st.framed = dock(st); draw(); drawCard(); el.toast.hidden = true; };")
# inside a pen the gate's arc is cut by the screen edge: it is left out there (the frame still shows where the pen is)
rep('opacity:${k}" aria-hidden="true"><path d="M0 15V0A15', 'opacity:${inside ? 0 : k}" aria-hidden="true"><path d="M0 15V0A15')
# round 13f, the map. Inside a pen the stalls are larger, so a status has room. A count of what waits off to the left sits on the left. A door's name is a tag with the way it leads, not a heading
rep("edge('left', C.W - (b.right ? 132 : 68), 41)", "edge('left', 172, 41)")
rep("PEN_S: 2.1", "PEN_S: 2.5")
rep("""const tag = (q, y) => at(cx - 60, y, 120, 24, `text-align:center;font-size:13px;line-height:24px;white-space:nowrap;color:${HUE.quiet};opacity:${away}`, q.name, 'class="m-door"');
      if (lo) h += tag(lo, sy(v, ROOM.bottom) + 6); if (hi) h += tag(hi, sy(v, r.y) - 30);""",
    """const tag = (q, y, up) => at(cx - 80, y, 160, 24, `display:flex;justify-content:center;opacity:${away}`, `<span class="m-door-in">${svg(up ? MARK.up : MARK.down, 13, HUE.quiet, 2.4)}${doorName(st, q)}</span>`, 'class="m-door"');
      if (cx > 56 && cx < C.W - 56) { if (lo) h += tag(lo, sy(v, ROOM.bottom) + 6, false); if (hi) h += tag(hi, sy(v, r.y) - 30, true); }""")
# round 13g, the map at rest. What still waits counts by the walk's own memory (a pig to watch you have stood at no longer counts), a pen-level thing in a pen counts too;
# the aisle comes to rest with a gap between rows at the search row, so no card is cut through its text
rep("const stallsLeft = (st, p) => stallsOf(p).filter(([q, s]) => { const m = mark(st, q, s); return m && !m.a; }).length;",
    "const stallsLeft = (st, p) => stallsOf(p).filter(([q, s]) => { const m = mark(st, q, s); return m && (m.nav != null ? m.nav : !m.a); }).length;")
rep("for (const p of ROOM.pens) { const n = dueIn(st, p); if (!n) continue; const cx",
    "for (const p of ROOM.pens) { const n = dueIn(st, p) + (st.rc && st.task === 'walk' && penLevel(p) && thingsAt(st, p.code).some((h) => isOpen(st, h.q, p.code)) ? 1 : 0); if (!n) continue; const cx")
rep("  return { s: 1, x: v.x, y: clamp(y, topY(st), max) };\n}",
    "  y = clamp(y, topY(st), max);\n  if (st.rc && y < max) { const end = y + win - 20, es = ROOM.pens.filter((p) => v.lanes.includes(p.lane)).map((p) => p.box.y + p.box.h + 4), e = es.reduce((a, b) => (Math.abs(b - end) < Math.abs(a - end) ? b : a), 1e9); if (Math.abs(e - end) <= 40) y = clamp(e - win + 20, topY(st), max); }\n  return { s: 1, x: v.x, y };\n}")
# the room's foot leaves room for the door names above the search row
rep('y1 = ROOM.bottom + 44 - (floatTop(st) - C.TOP) / s', 'y1 = ROOM.bottom + (st.rc ? 72 : 44) - (floatTop(st) - C.TOP) / s')
# round 13h: the primer breathes. A thing's row is taller, a second reason sits a clear line below the first, and the list may stand a little taller before it scrolls
rep('pthing: 60', 'pthing: 72')
rep('end: 16, max: 540 }', 'end: 16, max: 580 }')
# a pen cut by the left screen edge keeps its chip whole on screen
rep('''if (kp < 0.98) inner += `<div class="p-mid over" style="opacity:${1 - kp}">''', '''if (kp < 0.98) inner += `<div class="p-mid over" style="${st.level === 'room' && x < 8 ? `padding-left:${2 * (8 - x)}px;` : ''}opacity:${1 - kp}">''')
rep('''<div class="p-mid" style="opacity:${1 - kp}">${d ? pin(''', '''<div class="p-mid" style="${st.level === 'room' && x < 8 ? `padding-left:${2 * (8 - x)}px;` : ''}opacity:${1 - kp}">${d ? pin(''')
io.open('unit34.js', 'w', encoding='utf-8', newline='\n').write(s)
print('ok', len(s))
