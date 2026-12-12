// Walks every state the step's room can reach (breadth first, on the pure state machine) and checks the rules below in each.
// node walk.cjs <maxStates> <mode> ; writes walk-states-<mode>.json (one state per distinct screen) for the visual audit
//   room0 | room1 | room2 : one room alone, everything in it (list, passes, the room walk, drawers), on a few pens that cover every case
//   step                  : the three rooms together, only what the list and the bar do (no map taps)
//   acts                  : room 0 with the Actions drawer and an action picking pigs
const fs = require('fs'); const E = require('./core.cjs');
const MAX = +(process.argv[2] || 40000), MODE = process.argv[3] || 'room0', EXTRA = process.argv[4] && process.argv[4] !== '-' ? ':' + process.argv[4] : '', SK2 = (process.argv[5] || '').split(',').filter(Boolean), TAG = process.argv[6] || MODE;   // extra start tokens, extra things never tapped, a name for the output
const RI = /^room\d$/.test(MODE) ? +MODE[4] : 0, NOMAP = MODE === 'step';
const PENS = MODE === 'acts' ? ['C04', 'C08'] : ['C04', 'C05', 'C08', 'C11', 'D04', 'D09', 'B03'].concat(RI === 2 ? ['A01', 'A03'] : []), ACTS = ['treat', 'fault'];
const SKIP = MODE === 'acts' ? ['rnext', 'rprev', 'signs', 'ktick', 'wgo', 'askopen', 'lfold', 'jmore', 'wdo'] : NOMAP ? ['menu', 'signs', 'wgo'] : ['menu', 'signs', 'rnext', 'rprev'];
const penOf = (code) => E.ROOM0.pens.find((p) => p.code === code);
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '');
// two states are the same case when they differ only in WHICH pigs were recorded, not in how many, and the pig you stand at is in the same condition.
// Without this the walk would count every combination of answered sows as a new state and never end
const cnt = (o, f) => Object.keys(o || {}).filter((k) => o[k] && (!f || f(k, o[k]))).length;
const recOf = (st) => ({ heat: cnt(st.ans, (k, v) => v === 'heat'), no: cnt(st.ans, (k, v) => v === 'no'), counted: cnt(st.counted),
  did: [...E.TASKS.map((t) => t.id), ...E.walkOf(st).map((q) => q.id)].map((id) => cnt(st.did, (k) => k.startsWith(id + '/'))).join(','),
  seen: E.walkOf(st).map((q) => Object.keys(q.spots).filter((k) => st.seen[k]).length).join(','), tick: Object.keys(st.tick).filter((k) => st.tick[k]).sort().join(','), fin: Object.keys(st.fin).filter((k) => st.fin[k]).sort().join(',') });
const keyOf = (st) => { E.use(st); const k = st.at ? E.sKey(penOf(st.at.pen), E.stallIn(penOf(st.at.pen), st.at.n)) : null;
  return JSON.stringify([st.task, st.more, st.ask, st.sub, st.lmin, st.menu, st.act, cnt(st.apicks), st.level, st.alley, st.pen, st.tab, st.card, st.at, k && [st.ans[k], E.walkOf(st).map((q) => !!st.did[`${q.id}/${k}`]), st.task && st.did[`${st.task}/${k}`], st.seen[k]], recOf(st), (st.picks || []).length, st.counting, st.ri,
    E.STEP.rooms.map((_, i) => (i === st.ri || !st.stash[i] ? null : recOf({ ...st, ri: i, ...st.stash[i] }))), st.page, st.turned]); };
// what can be tapped in a state: every element with data-act that is drawn, live and not disabled
function taps(st) { E.use(st); const D = E.drawer(st), det = !st.menu && !st.act && !!st.task && (st.more || (!D && !!(st.ask || st.sub))), out = [];
  const scan = (html, where) => { const re = /<(button|div|span|a)\b([^>]*\bdata-act="[^"]*"[^>]*)>/g; let m;
    while ((m = re.exec(html))) { const at = m[2], g = (n) => (at.match(new RegExp(`\\b${n}="([^"]*)"`)) || [])[1]; if (/\bdisabled\b/.test(at) || !g('data-act')) continue;
      out.push({ a: g('data-act'), pen: g('data-pen') || null, n: g('data-n') ? +g('data-n') : null, arg: g('data-a') || null, where }); } };
  if (det) { scan(E.renderHover(st), 'hover'); out.push({ a: 'less', where: 'scrim' }); return out.filter((e) => !SKIP.includes(e.a)); }
  scan(E.renderMap(st), 'map'); scan(E.renderChrome(st), 'chrome');
  if (D) scan(E.renderCard(st), 'card'); else scan(E.renderHover(st), 'hover');
  if (st.level === 'room') { out.push({ a: 'zoom', tap: { fx: 100, fy: 600 }, where: 'map' }); out.push({ a: 'zoom', tap: { fx: 600, fy: 600 }, where: 'map' }); }
  return out.filter((e) => { if (NOMAP && (e.where === 'map' || e.where === 'card')) return false; if (e.where === 'map' && e.pen && !PENS.includes(e.pen)) return false;
    if (e.where === 'map' && e.a === 'stall' && e.pen === 'B03' && e.n !== 2 && e.n !== 1) return false; if (e.a === 'tick' && e.n > 2) return false;
    if (e.a === 'act' && !ACTS.includes(e.arg)) return false; if (['edge', 'turn', 'tplus', 'tminus', 'mode'].includes(e.a) || SKIP.includes(e.a) || SKIP.includes(e.arg) || (e.a === 'pick' && SK2.includes(e.arg))) return false; return true; }); }
const step = (st, e) => { E.use(st); const r = E.reduce(st, e.a, e.pen, e.n, e.arg, e.tap); if (!r) return null; return { st: { ...st, ...r[0] }, how: r[1], note: r[2] }; };
const html = (st) => { E.use(st); return { map: E.renderMap(st), chrome: E.renderChrome(st), hover: E.renderHover(st), card: E.drawer(st) ? E.renderCard(st) : '' }; };
// the rules
function rules(st) { const bad = [], H = html(st), D = E.drawer(st), free = !st.act && !st.menu, all = H.map + H.chrome + (D ? H.card : H.hover);
  const say = (m) => bad.push(m), walk = st.task === 'walk', pass = !!st.task && !walk;
  if (/undefined|NaN|\[object/.test(strip(all))) say('a word is missing in the screen');
  const bar = H.chrome.includes('sb-bar'), list = !st.task && free && !D;
  if (bar !== list) say('the step bar and the room list must come and go together');
  if (st.task && bar) say('a task is on and the step bar is still there');
  if (list && st.lmin && H.hover !== '') say('folded: something besides the step bar is at the bottom');
  if (list && st.lmin && !/data-act="lopen"/.test(H.chrome)) say('folded: no way to open the list again');
  if (list && !st.lmin && !/q-head2/.test(H.hover)) say('the list is open without its head');
  if (st.task && free && !D && !st.ask && !st.sub && !/class="jh/.test(H.hover)) say('a task is on without its Job header');
  if (st.task && free && !D && /rc-box|sb-bar/.test(H.hover)) say('the list shows under a task');
  if (free && !walk && /k-l/.test(H.map)) say('marks of the room walk are on the map outside the walk');
  if (pass && D && /data-act="wdo"/.test(H.card)) say('a pass is on and its drawer shows rows of the room walk');
  if (st.rc && D && st.card === 'sow' && /u-pen|u-ans ink|wk-do|data-act="how"/.test(H.card)) say('the drawer repeats the pen, has a big button, or carries how it is done');
  if (walk && D && st.card === 'sow' && !st.sub) E.thingsAt(st, E.sKey(penOf(st.at.pen), E.stallIn(penOf(st.at.pen), st.at.n))).forEach((h) => { const q = h.q, seg = H.card.split('wk-thing').find((x) => x.includes(`data-a="${q.id}"`)) || '';
    if (q.kind === 'do' && !q.form && !/wk-ck/.test(seg)) say(`${q.id}: ticked off here, and has no round tick`); if (q.kind === 'do' && q.form && /wk-ck/.test(seg)) say(`${q.id}: has a record, and shows a tick`); });
  if (walk && D && st.card === 'sow' && !st.sub && !/wk-thing/.test(H.card)) say('the walk opened a pig where nothing waits');
  if (D && st.card === 'sow' && !st.sub && !(H.card.indexOf('u-steps low') > Math.max(H.card.lastIndexOf('u-two'), H.card.lastIndexOf('wk-thing'), H.card.lastIndexOf('u-ctx')) && H.card.indexOf('u-steps low') === H.card.lastIndexOf('u-steps'))) say('the arrows are not the last thing in the drawer');
  if (st.rc && free && />Done</.test(strip(H.hover))) say('a task card still says Done');
  if (st.more && !st.task) say('the overview is open with no task');
  if (st.ask && !walk) say('an ask is open outside the walk');
  if (st.sub && !st.task) say('a card under a task is open with no task');
  if (st.sub && st.ask) say('two cards under a task at once');
  if (st.ask) say('an ask card is open: the note is read in the primer and nowhere else');
  const primed = (list && !st.lmin) || (walk && st.more && free && !D && !st.sub);
  if (primed) E.walkOf(st).forEach((q) => { const hv = strip(H.hover); if (q.kind === 'ask') { if (!hv.includes(q.note)) say('the primer does not show the note whole'); return; }
    const m = hv.match(new RegExp(`<b>${q.name}</b><em><span><b>(\\d+)</b>/(\\d+)`)), all = E.thingAll(q), done = all - E.thingOpen(st, q); if (q.kind === 'do' && (!m || +m[1] !== done || +m[2] !== all)) say(`${q.id}: the primer does not say ${done}/${all}`);
    if (q.about && !hv.includes(q.about)) say(`${q.id}: the primer does not say why`); if (q.goal && !hv.includes(q.goal)) say(`${q.id}: the primer does not say what to reach`);
    (q.lines || []).forEach((l) => { if (!hv.includes(l.about) || !hv.includes(l.goal)) say(`${q.id}: a line of the primer is missing`); });
    if (q.kind === 'note') { const i = hv.indexOf(`<b>${q.name}`), j = hv.indexOf('pr-sub', i), top = i < 0 ? '' : hv.slice(i, j); if (/\/\d|#2f6b3f/.test(top) || !top.includes(`<b>${Object.keys(q.spots).length}</b>`)) say(`${q.id}: a pig to watch shows progress or a tick, or not its number`); } });
  if (D && !st.at && st.card === 'sow') say('a pig drawer with no pig');
  // counts agree
  const todo = E.todoOf(st), fins = todo.filter((t) => st.fin[t.id]).length;
  if (list && !st.lmin) { const ticks = (H.hover.match(/q-row (?:pw )?fin/g) || []).length; if (ticks !== fins) say(`list shows ${ticks} done passes, state has ${fins}`); }
  if (free) todo.forEach((t) => { if (t.id !== 'heat' && !st.fin[t.id] && E.leftOf(st, t.id) === 0) say(`${t.id} has nothing left and is not done`); if (t.id !== 'heat' && st.fin[t.id] && E.leftOf(st, t.id) !== 0) say(`${t.id} is done with pigs left`); });
  E.walkOf(st).forEach((q) => { const ks = Object.keys(q.spots); if (!ks.length || q.kind !== 'do') return;
    const allDone = ks.every((k) => st.did[`${q.id}/${k}`]);
    if (allDone && !st.tick[q.id]) say(`${q.id}: every pen done and not ticked`);
    if (q.kind === 'do' && st.tick[q.id] && !allDone) say(`${q.id}: ticked with pens not recorded`);
    if (st.tick[q.id] && E.thingLeft(st, q) !== 0) say(`${q.id}: ticked and still counted as open`); });
  if (pass && st.task === 'heat' && free && !D && !st.sub) { const m = strip(H.hover).match(/<b>(\d+)<\/b><(?:span|small)> ?in heat/i), want = E.HEAT_LOG.reduce((x, r) => x + r.n, 0) + E.inHeat(st); if (!m || +m[1] !== want) say('the heat figure is not the earlier rounds plus this round'); if (st.more && /jh-strip/.test(H.hover)) say('the strip is drawn again under the opened card'); }
  if (walk && free && !D && !st.sub && !st.more && /jh-bar|jh-fig|q-box|hp-bar|jh-note|pr-thing/.test(H.hover)) say('the walk card at rest shows a count, a bar, a note or the primer');
  if (walk && free && !D && !st.sub && !st.more && !/data-act="jmore"/.test(H.hover)) say('the walk card has no way to open the primer again');
  if (list && !st.lmin && E.walkOf(st).length) { const o = E.walkOpen(st), b0 = H.hover.indexOf('class="rc-box'), b1 = H.hover.indexOf('class="pr-', b0), box = b0 < 0 ? '' : H.hover.slice(b0, b1 < 0 ? undefined : b1);
    if (st.fin.walk && o && !new RegExp(`<b>${o}</b> open`).test(box)) say(`a finished walk with ${o} open does not say so`);
    if (o && /<span class="q-fig">\s*<svg[^>]*#2f6b3f/.test(box)) say('the walk box shows a tick with things open'); }
  if (list && !st.lmin && E.walkOf(st).length) { const tick = /rc-box fin/.test(H.hover); if (tick !== E.walkDone(st)) say('the walk box: a tick without Finish and with things open, or none when finished'); }
  return bad; }
// a way back: from any state, the room's list (no task, no drawer, no menu) within a few taps
const HOME = (st) => !st.task && !st.act && !st.menu && !E.drawer(st) && !st.ask && !st.sub;
const sig = (st) => { E.use(st); const D = E.drawer(st), k = D && st.at ? E.sKey(penOf(st.at.pen), E.stallIn(penOf(st.at.pen), st.at.n)) : null;
  return [st.ri, st.task || '-', st.more ? 'over' : '', st.ask ? 'ask' : '', st.sub || '', st.lmin ? 'min' : '', st.menu ? 'menu' : '', st.act || '', st.level, D ? st.card : '', k ? (st.ans[k] || '') + E.thingsAt(st, k).map((h) => h.q.id[0] + (st.did[`${h.q.id}/${k}`] ? '+' : '')).join('') : '', st.fin[st.task] ? 'fin' : '',
    E.roomLeft(st) === 0 ? 'roomdone' : '', st.fin.walk ? 'wfin' : '', Object.keys(st.ended || {}).filter((x) => st.ended[x]).join('+'), Object.keys(st.tick).filter((x) => st.tick[x]).length, st.turned ? 'turned' : ''].join('|'); };
const start = E.initial(`room:R:r${RI}${EXTRA}`); const seen = new Map([[keyOf(start), { st: start, path: [], depth: 0 }]]);
let depth = 0, quiet = 0, q = [start], dead = new Map(), viol = new Map(), edges = 0, notes = new Set(); const sigs = new Map();
// RAND=<taps>: instead of the breadth-first walk, a long random one over everything at once (both tasks interleaved), the rules checked after every tap
if (process.env.RAND) { const n = +process.env.RAND; let st = start, steps = 0, path = [], seed = +(process.env.SEED || 12345), moved = 0; const bad = new Map(), keys = new Set(), rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < n; i++) { if (steps++ > 800) { st = start; steps = 0; path = []; } const ts = taps(st); if (!ts.length) { st = start; steps = 0; path = []; continue; }
    const e = ts[Math.floor(rnd() * ts.length)], r = step(st, e); if (!r) continue; st = r.st; moved++; keys.add(keyOf(st)); path.push(`${e.a}${e.arg ? ':' + e.arg : ''}${e.pen ? '@' + e.pen : ''}`);
    rules(st).forEach((m) => { if (!bad.has(m)) bad.set(m, path.slice(-30).join(' > ')); }); }
  console.log(`[${TAG}] random walk: ${n} taps tried, ${moved} took effect, ${keys.size} different states met, a fresh start every 800 taps`);
  console.log(bad.size ? 'RULES BROKEN:\n' + [...bad].map(([m, p]) => `  ${m}\n     after: ${p}`).join('\n') : 'rules: none broken'); process.exit(0); }
while (q.length && seen.size < MAX) { const next = [];
  for (const st of q) { const me = seen.get(keyOf(st)); const b = rules(st); b.forEach((m) => { if (!viol.has(m)) viol.set(m, me.path); });
    const s = sig(st); if (!sigs.has(s)) sigs.set(s, { st, path: me.path });
    for (const e of taps(st)) { edges++; const r = step(st, e); const lab = `${e.a}${e.arg ? ':' + e.arg : ''}${e.pen ? '@' + e.pen + (e.n ? '.' + e.n : '') : ''}`;
      if (!r && e.where === 'map' && e.a === 'stall') { const p = penOf(e.pen); E.use(st); if (!E.mark(st.act || st.menu ? { ...st, task: null } : st, p, E.stallIn(p, e.n))) { quiet++; continue; } }
      if (!r) { if (!dead.has(lab)) dead.set(lab, { n: 0, eg: me.path.concat(lab).join(' > '), sig: sig(st) }); dead.get(lab).n++; continue; }
      if (r.note) notes.add(r.note);
      const k = keyOf(r.st); if (!seen.has(k)) { seen.set(k, { st: r.st, path: me.path.concat(lab), depth: me.depth + 1 }); next.push(r.st); if (seen.size >= MAX) break; } }
    if (seen.size >= MAX) break; }
  q = next; if (next.length) depth++; }
let far = 0; const stuck = [];
for (const [s, v] of sigs) { let f = [v.st], ok = HOME(v.st), d = 0; const vis = new Set([keyOf(v.st)]);
  while (!ok && d < 4) { d++; const nf = []; for (const x of f) for (const e of taps(x)) { if (!['close', 'dismiss', 'less', 'actx', 'back', 'askback', 'subback', 'menu', 'pageback', 'lopen'].includes(e.a)) continue; const r = step(x, e); if (!r) continue; const k = keyOf(r.st); if (vis.has(k)) continue; vis.add(k); if (HOME(r.st)) ok = true; nf.push(r.st); } f = nf; }
  far = Math.max(far, d); if (!ok) stuck.push(s + '  via ' + v.path.join(' > ')); }
console.log(`[${TAG}] states ${seen.size}${seen.size >= MAX ? ' (cap reached at depth ' + depth + ')' : ' (every reachable state, deepest ' + depth + ' taps)'} · taps tried ${edges} · distinct screens ${sigs.size} · deepest way back ${far} taps`);
console.log(viol.size ? 'RULES BROKEN:\n' + [...viol].map(([m, p]) => `  ${m}\n     after: ${p.join(' > ') || '(start)'}`).join('\n') : 'rules: none broken');
console.log(stuck.length ? 'NO WAY BACK:\n  ' + stuck.join('\n  ') : 'way back: every screen reaches the list');
console.log(`taps on a pig nothing waits for (nothing happens, by the unit's own rule): ${quiet}`);
console.log(dead.size ? 'TAPS THAT DO NOTHING:\n' + [...dead].map(([l, v]) => `  ${l} x${v.n}  e.g. ${v.eg}  [${v.sig}]`).join('\n') : 'no dead taps');
console.log('NOTES SHOWN:\n  ' + [...notes].filter((n) => !/form opens/.test(n)).join('\n  '));
fs.writeFileSync(__dirname + `/walk-states-${TAG}.json`, JSON.stringify([...sigs].map(([s, v]) => ({ sig: s, path: v.path, st: { ...v.st, view: null } }))));
