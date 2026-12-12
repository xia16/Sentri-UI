/* ---------- a room of Today's step (st.rc): pure helpers ---------- */
const roomOf = (st) => (st.many && st.ri === 0 ? { ...STEP.rooms[0], ...STEP_MANY } : STEP.rooms[st.ri || 0]);
const todoOf = (st) => roomOf(st).todo.map(taskOf);
const walkOf = (st) => roomOf(st).walk;
const DUE = ROOM0.pens.reduce((a, p) => a + (p.kind === 'stall' ? (p.sow && p.sow.due ? 1 : 0) : (p.stalls ? p.stalls.filter((q) => q.sow && q.sow.due).length : 0) + (p.loose ? p.loose.filter((w) => w.due).length : 0)), 0);
// the room walk. A thing is open at a pen until it is recorded there (do) or the pen was opened (note); a thing ticked in the walk's card is closed everywhere
const thingsAt = (st, key) => walkOf(st).filter((q) => q.spots[key]).map((q) => ({ q, text: q.spots[key] }));
const isOpen = (st, q, key) => !st.tick[q.id] && (q.kind === 'do' ? !st.did[`${q.id}/${key}`] : !st.seen[key]);
const thingLeft = (st, q) => Object.keys(q.spots).filter((k) => isOpen(st, q, k)).length;
const stopKeys = (st) => [...new Set(walkOf(st).flatMap((q) => Object.keys(q.spots)))];   // every pen the walk stops at
const stopsLeft = (st) => stopKeys(st).filter((k) => thingsAt(st, k).some((h) => isOpen(st, h.q, k))).length;
// an ask is read, never ticked: it counts for nothing
const thingAll = (q) => Object.keys(q.spots).length;
const thingOpen = (st, q) => (q.kind === 'do' ? thingLeft(st, q) : 0);   // a pig to watch is never open and never done: it is only a number
const asksOf = (st) => walkOf(st).filter((q) => q.kind === 'ask');
// a thing is on a pen level where its place is a pen that holds a group: there is no one pig to stand at, the drawer is the pen's
const penLevel = (p) => p.kind === 'loose';
const unitOf = (q) => (Object.keys(q.spots).every((k) => penLevel(ROOM0.pens.find((p) => p.code === k.split(':')[0]))) ? STR.pensN : (n) => (n === 1 ? STR.oneSow : STR.sows(n)));
const walkAll = (st) => walkOf(st).reduce((a, q) => a + thingAll(q), 0);
const walkOpen = (st) => walkOf(st).reduce((a, q) => a + thingOpen(st, q), 0);
const navOpen = (st) => walkOf(st).reduce((a, q) => a + thingLeft(st, q), 0);   // where the arrows still lead: things to do, and pens to watch you have not stood at
// the walk is behind you when you say so, or when everything it had to record is recorded. A walk that only looks ends on your word alone
// where a task's marks are, across the room: a task opens with them in view, not at the edge of the screen
const markFocus = (st) => { const bs = ROOM.pens.flatMap((p) => (p.kind === 'stall' ? (p.sow && mark(st, p, null) ? [p.box] : []) : [...(p.stalls || []).filter((s) => mark(st, p, s)).map((s) => s.box), ...((st.task === 'walk' ? thingsAt(st, p.code).length : looseLeft(st, p)) ? [p.box] : [])]));
  if (!bs.length) return null; const W2 = C.W / C.FAR, [b0, b1] = bounds(st, C.FAR), x0 = Math.min(...bs.map((b) => b.x)), x1 = Math.max(...bs.map((b) => b.x + b.w));
  const whole = (vx) => bs.filter((b) => b.x >= vx + 4 && b.x + b.w <= vx + W2 - 4).length, fit = x1 - x0 <= W2 - 24 ? [Math.max(b0, Math.min(b1, (x0 + x1) / 2 - W2 / 2))] : [];
  let vx = fit.length && whole(fit[0]) >= whole(b0) ? fit[0] : b0;
  if (vx === b0) { const cut = bs.filter((b) => b.x < b0 + W2 - 4 && b.x + b.w > b0 + W2 - 4); if (cut.length) { const to = Math.max(...cut.map((b) => b.x + b.w)) + 10 - W2; if (to - b0 <= 48 / C.FAR) vx = Math.min(b1, to); } }
  return vx === b0 ? null : { x: vx + W2 / 2, y: 1e9 }; };   // marks wider than the screen: the room opens from its door, and the counts at the top say what is off to the side
// rooms in series: a door is named for the room it leads to, from the room you are in
const RDOOR = [{ g1: 'Gestation 1', g3: 'Service 2' }, { g1: 'Service 1', g3: 'Gestation 2' }, { g1: 'Gestation 1', g3: 'Gestation 3' }];
const doorName = (st, q) => (st.rc && (RDOOR[st.ri] || {})[q.id]) || q.name;
const walkDone = (st) => !!st.fin.walk || (walkOf(st).some((q) => q.kind === 'do') ? !walkOpen(st) : !stopKeys(st).length);
const heatWas = () => HEAT_LOG.reduce((a, r) => a + r.n, 0);   // found in heat in the earlier rounds of this check
const byWord = (t) => t.id === 'heat' || t.id === 'walk';   // these end when the worker says so; every other task ends by its records
const roomLeft = (st) => todoOf(st).filter((t) => !st.fin[t.id]).length + (walkOf(st).length && !walkDone(st) ? 1 : 0);
const RKEYS = ['ans', 'counted', 'did', 'tick', 'seen', 'fin', 'got', 'pdone', 'before'];
const freshRoom = () => ({ ans: {}, counted: {}, did: {}, tick: {}, seen: {}, fin: {}, ended: {}, got: {}, pdone: {}, before: {} });
const roomSt = (st, k) => (k === st.ri ? st : { ...st, ri: k, ...(st.stash[k] || freshRoom()) });
const stepLeft = (st) => STEP.rooms.reduce((a, _, k) => a + roomLeft(roomSt(st, k)), 0);
// what the map says at a stall: only what the task in hand is about. A pass of its own marks its pigs; the room walk marks every pen where
// something waits, whatever it is, with one badge per thing; with no task on, the map is the plain room
function rcMark(st, sow, key) { const t = taskOf(st.task); if (!t) return null;
  if (t.id === 'heat') return sow.due ? { a: st.ans[key], html: says(sow, st.ans[key]) } : null;
  if (t.id === 'walk') { const w = thingsAt(st, key); if (!w.length) return null;
    const open = w.filter((h) => isOpen(st, h.q, key)), live = w.filter((h) => h.q.kind !== 'do' || isOpen(st, h.q, key)), show = live.length ? live : w, bs = show.map((h) => kindB(h.q)).join(''), off = live.length ? '' : 'seen';
    return { a: live.length ? null : 'did', nav: open.length > 0, html: `<i class="k-l ${off}">${bs}${show.length > 1 ? '' : `<span>${show[0].text}</span>`}</i>`, big: `<i class="k-l multi ${off}">${bs}</i>`, dots: live.length ? bs : '' }; }
  const f = (t.spots || {})[key]; return !f ? null : st.did[`${t.id}/${key}`] ? { a: 'did', html: `<i class="heat">${svg(MARK.tick, 13, SAID.heat.ink, 2.8)}${t.said}</i>` } : { a: null, html: `<i>${f}</i>`, L: t }; }
// a stop of the walk still has something open: the task's pig not answered or not done, or a pen not looked at yet
const openAt = (st, x) => { const p = ROOM.pen(x.pen); if (penLevel(p) && !x.n) return st.task === 'walk' && thingsAt(st, p.code).some((h) => isOpen(st, h.q, p.code));
  const s = stallIn(p, x.n), m = mark(st, p, s); return !!m && (m.nav != null ? m.nav : m.a == null || m.a === 'can'); };
// a pen of a lane where the walk stops: a stall with a mark, or a group pen with a thing of its own
const rcStop = (st, q) => (q.kind === 'stall' ? !!q.sow && !!mark(st, q, null) : penLevel(q) && st.task === 'walk' && thingsAt(st, q.code).length > 0);
const rcPenMark = (st, p) => { if (!st.rc || st.task !== 'walk') return ''; const w = thingsAt(st, p.code); if (!w.length) return ''; const live = w.filter((h) => h.q.kind !== 'do' || isOpen(st, h.q, p.code)), show = live.length ? live : w;
  return `<i class="k-l multi pen ${live.length ? '' : 'seen'}">${show.map((h) => kindB(h.q)).join('')}</i>`; };
// nothing is left after this stop: the last sow of the check is the one you stand at, or every stop of the walk is done
// what is still open in the task once you step on from this pig (stepping on from a sow of the check answers her "not in heat")
const leftAfter = (st) => { if (st.task === 'walk') return navOpen(st); if (st.task !== 'heat') return leftOf(st, st.task);
  const k = keyAt(st.at), p = ROOM.pen(st.at.pen), sow = sowOf(p, stallIn(p, st.at.n)); return leftOf({ ...st, ans: sow && sow.due && !st.ans[k] ? { ...st.ans, [k]: 'no' } : st.ans }, 'heat'); };
const endsHere = (st) => !!st.at && byWord(taskOf(st.task)) && leftAfter(st) === 0;
// the pens of one thing of the walk, in the order they are walked: the stalls of each lane from the door, then the group pens
const watchStops = (st, q) => { const ks = Object.keys(q.spots), out = []; ROOMS[0].pens.forEach((p) => { if (p.kind !== 'group' && ks.includes(p.code)) out.push({ pen: p.code, n: null }); }); ROOMS[0].pens.forEach((p) => (p.stalls || []).forEach((z) => { if (ks.includes(`${p.code}:${z.n}`)) out.push({ pen: p.code, n: z.n }); })); return out; };
// the first stop still open down the other side of this aisle, as the room will be drawn once it has turned
const otherSide = (st) => { const lane = ROOM.pen(st.at.pen).lane, o = ROOM.lanes.find((l) => l.alley === ROOM.lane(lane).alley && l.id !== lane); if (!o) return null;
  const q = ROOMS[st.turned ? 0 : 1].pens.filter((z) => z.lane === o.id && (z.kind === 'stall' ? z.sow : penLevel(z))).find((z) => openAt(st, { pen: z.code, n: null })); return q ? { pen: q.code, n: null } : null; };

/* ---------- heights (pure) ---------- */
// the step's bar shows with the room's list (open or folded), never with a task or a drawer. Folded, the bar is all there is at the bottom
const sbarOn = (st) => !!st.rc && !st.task && !st.act && !st.menu && !drawer(st);
const rcOpen = (st) => sbarOn(st) && !st.lmin;
const rcFold = (st) => sbarOn(st) && !!st.lmin;
// an ask is read in the primer and nowhere else, so it shows whole (the app measures the text; the prototype counts its letters)
const askLines = (q) => Math.min(C.RC.askMax, Math.ceil(q.note.length / C.RC.askChars));
// the primer: what the room walk carries in this room. A thing: its name and how far it is, then for which pigs and why, and what to reach where there is
// something to reach. An ask: what was written, and by whom. It shows in the room's list before the walk, and opens again from the walk's card
const PLINE = 28, linesOf = (q) => (q.lines && q.lines.length ? q.lines : [{ about: q.about, goal: q.goal }]);   // one line for each reason a thing has: several curve changes, several lines
const thingH = (q) => (q.kind === 'ask' ? C.RC.msg + askLines(q) * C.RC.askLine : C.RC.pthing + (linesOf(q).length - 1) * PLINE);
const primerH = (st) => walkOf(st).reduce((n, q) => n + thingH(q), 0);
const passH = (t) => (t.sub ? C.RC.prow : C.RC.row);
const rcOpenH = (st) => { const R = C.RC, a = todoOf(st), w = walkOf(st);   // the list
  return Math.min(R.max, R.head + a.reduce((n, t) => n + passH(t), 0) + (w.length ? (a.length ? R.gap : 0) + R.row + primerH(st) + R.bpad : 0) + R.end); };
// a card under the task's card: an ask read whole, how a thing is done, the rounds so far, ending the check. One at a time; Back closes it
const howOf = (st, id) => (walkOf(st).find((z) => z.id === id) || {}).how || HOW[id];
// the next pen where something is still open, other than where you stand
const farStop = (st) => walkOf(st).flatMap((q) => (q.kind === 'ask' ? [] : watchStops(st, q).filter((x) => isOpen(st, q, keyAt(x)) && keyAt(x) !== keyAt(st.at))))[0];
const rcSubH = (st) => { const U = C.SUB, [k, id] = (st.sub || '').split(':');
  if (st.ask) { const q = walkOf(st).find((z) => z.id === st.ask); return U.head + U.askPad + Math.ceil(q.note.length / U.askChars) * U.askLine + U.pad; }
  if (k === 'how') return U.head + howOf(st, id).steps.length * U.step + U.pad;
  return U.head + U.endBody + U.btn; };
// the task's card at rest. A pass: its strip and, where it ends by the worker's word, Finish. The room walk: nothing to count, so only what was asked for the room, and Finish
const rcJhH = (st) => { const J = C.JH, t = taskOf(st.task); return J.top + J.head + J.gap + J.strip + (byWord(t) ? J.done : 0) + J.pad; };
// a task with more to say than its strip opens: the heat check (its days, its rounds, its end) and the room walk (its primer)
const canOpen = (t) => !!t && (t.id === 'heat' || t.id === 'walk');
// opened (a pass only): the whole task, never taller than the max; past it the card scrolls. It has no Finish: what is in it is about the whole task, and its last row ends that
const rcOverH = (st) => { const O = C.OV, J = C.JH, base = J.top + J.head + O.pgap + J.pad;
  if (st.task === 'walk') return Math.min(C.RC.max, base + primerH(st) + O.ppad + O.gap);
  if (st.task === 'heat') return Math.min(C.RC.max, base + (st.hv === 'B' ? O.pan + O.bgap + O.cbox : O.panH) + (st.hv !== 'B' ? (signsN(st) ? O.stat : 0) + O.stat : 0) + O.bgap + O.orow + O.gap);
  return Math.min(C.RC.max, base + O.panS + O.bgap + O.orow + O.gap); };
const rcH = (st) => (!st.task ? (st.lmin ? 0 : rcOpenH(st)) : st.ask || st.sub ? rcSubH(st) : st.more ? rcOverH(st) : rcJhH(st));
// the map is framed for the card at rest: the open list and the overview lie over it and do not move it
const rcRest = (st) => (st.task ? rcJhH(st) : 0);
// what the drawer holds for the pig you stand at: the answers (Heat check), one button (another pass, until it is pressed), or one row for each thing of the walk
const rcAt = (st) => { const p = ROOM.pen(st.at.pen), s = stallIn(p, st.at.n), key = sKey(p, s), t = taskOf(st.task), sow = sowOf(p, s), walk = !!t && t.id === 'walk';
  const heat = !!t && t.id === 'heat' && !!sow && sow.due, job = !!t && !heat && !walk && !!(t.spots || {})[key], done = job && !!st.did[`${t.id}/${key}`];
  return { p, s, key, t, sow, heat, job, done, walk, things: walk ? thingsAt(st, key).map((h) => ({ ...h, done: h.q.kind === 'do' && !!st.did[`${h.q.id}/${key}`] })) : [] }; };
const rcSheetH = (st) => { const r = rcAt(st), K = C.WALK; if (st.sub) return rcSubH(st) + K.sub;
  return K.base + (r.walk ? r.things.length * K.row + K.gap : r.heat ? K.ctx + K.ans : r.job ? K.row + K.gap : 0); };

/* ---------- start ---------- */
function rcStart(st, start) { const tk = start.split(':'); if (!tk.includes('R')) return;
  st.rc = true; st.sv = true; st.src = 'home'; st.via = 'home'; st.solo = false; st.kset = null; st.pv = 'N'; st.hv = tk.includes('hvB') ? 'B' : 'A'; st.sub = null; st.fin = {}; st.ended = {}; st.lmin = tk.includes('min'); st.many = tk.includes('many');
  const r = tk.find((x) => /^r\d$/.test(x)); st.ri = r ? +r[1] : 0;
  const t = tk.find((x) => x.startsWith('t-')); st.task = tk[0] === 'task' ? tk[1] : t ? t.slice(2) : null;
  if (!tk.includes('rec')) { st.ans = {}; st.counted = {}; }   // "rec": some sows were answered earlier this morning
  if (tk.includes('fed')) { st.did['feedc/C04'] = true; }
  if (tk.includes('bfd')) { st.did['bf/C05'] = true; }
  if (tk.includes('fd5')) { st.did['feedc/C05'] = true; }
  if (tk.includes('hd')) st.fin.heat = true;
  if (tk.includes('wd')) { st.fin.walk = true; walkOf(st).forEach((q) => { if (q.kind !== 'ask') st.tick[q.id] = true; if (q.kind === 'note') Object.keys(q.spots).forEach((k) => (st.seen[k] = true)); if (q.kind === 'do') Object.keys(q.spots).forEach((k) => (st.did[`${q.id}/${k}`] = true)); }); }   // the walk is behind you
  if (tk.includes('hend')) { st.fin.heat = true; st.ended.heat = true; }   // the check was ended for the batch
  if (tk.includes('we')) { st.fin.walk = true; st.did['feedc/C04'] = true; st.did['bf/C10'] = true; }   // the walk was ended with things still open
  if (tk.includes('alld')) { todoOf(st).forEach((x) => (st.fin[x.id] = true)); st.fin.walk = true; walkOf(st).forEach((q) => { if (q.kind !== 'ask') st.tick[q.id] = true; if (q.kind === 'note') Object.keys(q.spots).forEach((k) => (st.seen[k] = true)); if (q.kind === 'do') Object.keys(q.spots).forEach((k) => (st.did[`${q.id}/${k}`] = true)); }); }
  if (tk.includes('over') && canOpen(taskOf(st.task))) st.more = true;
  if (tk.includes('ask')) { st.ask = walkOf(st).find((q) => q.kind === 'ask').id; st.task = 'walk'; }
  const sb = tk.find((x) => x.startsWith('sub-')); if (sb) st.sub = sb.slice(4).replace('-', ':');
  if (tk.includes('swapping')) st.sheld = true;
  if (st.at && st.task === 'walk') st.seen[keyAt(st.at)] = true;
  if (st.task && st.level === 'room') { const f = markFocus(st); if (f) st.focus = f; }
}

/* ---------- render: the step's bar, the room's list, the task's card, the walk's drawer ---------- */
// the step's bar: the rooms on its two arrows, the step in the middle. With the list folded the middle also names the room and opens the list again
function rcBar(st) { const R = STEP.rooms, i = st.ri, last = i === R.length - 1, none = roomLeft(st) === 0, all = stepLeft(st) === 0;
  const right = last ? `<button class="sb-sq ${all ? 'go' : ''}" data-act="sfinish" aria-label="${STR.stepDone}" ${all ? '' : 'disabled'}>${svg(all ? MARK.tick : MARK.right, 20, 'currentColor', 2.4)}</button>`
    : `<button class="sb-sq ${none ? 'go' : ''}" data-act="rnext" aria-label="${STR.nextRoom}, ${R[i + 1].name}">${svg(MARK.right, 20, 'currentColor', 2.4)}</button>`;
  const say = `<span class="sb-t"><i class="sb-num">${STEP.n}</i><b>${STEP.title}</b></span>`;
  const mid = st.lmin ? `<button class="sb-mid" data-act="lopen" aria-label="${STR.openRoom}">${say}<em>${R[i].name} · ${STR.nOf(i + 1, R.length)}${svg(MARK.up, 14, '#566052', 2.4)}</em></button>` : `<span class="sb-mid">${say}<em>${STR.roomOf(i + 1, R.length)}</em></span>`;
  return `<div class="sb-bar" style="top:${C.H - 76}px"><button class="sb-sq" data-act="rprev" aria-label="${STR.prevRoom}" ${i ? '' : 'disabled'}>${svg(MARK.left, 20, 'currentColor', 2.4)}</button>${mid}${right}</div>`; }
const tHue = (t) => AREA[t.hue || 'plain'];
// how far a task is in this room: the strip's figure, its bar, and one result
function rcStrip(st, t) {
  if (t.id === 'heat') { const hh = inHeat(st), sg = signsN(st), all = heatWas() + hh; return { fig: `<b>${all}</b><span> ${STR.inHeat}${sg ? ` · ${STR.signsOf(sg)}` : ''}</span>`, frac: Math.min(1, all / C.TARGET), stat: STR.target(C.TARGET), short: hh ? `${hh}` : '' }; }
  const all = totalOf(t), left = st.fin[t.id] ? 0 : leftOf(st, t.id), done = all - left;
  return { fig: `<b>${done}</b><span> / ${all} ${t.word || 'done'}</span>`, frac: all ? done / all : 0, stat: left ? '' : svg(MARK.tick, 16, '#2f6b3f', 2.8), short: `${done}/${all}` }; }
const rcSq = (act, label, mark) => `<button class="q-x2" data-act="${act}" aria-label="${label}">${svg(MARK[mark], 22, HUE.ink, 2)}</button>`;
// the cards under a task: how a thing is done (its steps), the rounds so far with who was found, ending the check
const subTile = (hue, icon) => `<span class="jh-tile" style="background:${AREA[hue][0]};color:${AREA[hue][1]}">${svg(MARK[icon], 20, 'currentColor', 1.9)}</span>`;
const subHead = (tile, title, small, act = 'subback') => `<div class="jh-head sx-head">${tile}<span class="jh-say"><b>${title}</b>${small ? `<small>${small}</small>` : ''}</span><button class="jh-x" data-act="${act}" aria-label="${STR.closeCard}">${svg(MARK.close, 20, HUE.ink, 2)}</button></div>`;
function rcSub(st) { const [k, id] = (st.sub || '').split(':');
  if (k === 'how') { const q = walkOf(st).find((z) => z.id === id) || taskOf(id);
    return `${subHead(subTile(q.hue || 'plain', q.icon), q.name, STR.howTitle)}<div class="sx-steps">${howOf(st, id).steps.map((x, i) => `<div class="sx-step"><i>${i + 1}</i><span>${x}</span></div>`).join('')}</div>`; }
  const t = taskOf(st.task);
  return `${subHead(subTile('plain', 'Flag'), STR.endTitle(t.name), t.sub)}<p class="sx-p">${STR.endSay(heatWas() + inHeat(st), C.TARGET, HEAT_LEFT)}</p><div class="q-foot"><button class="s-done wide" data-act="endtask">${STR.endDo(t.name)}</button></div>`; }
function rcHover(st, sqr) {
  const R = roomOf(st), things = walkOf(st), WK = taskOf('walk'), chev = svg(MARK.right, 18, '#566052', 2.2), okTick = svg(MARK.tick, 18, '#2f6b3f', 2.8);
  const bdg = (q, c) => `<span class="k-b ${c}" style="background:${tHue(q)[0]};color:${tHue(q)[1]}">${svg(MARK[q.icon], c === 'lg' ? 20 : 15, 'currentColor', 2)}</span>`;
  const say = (q, name) => `${bdg(q, 'lg')}<span class="s-say"><span class="s-n">${name}</span></span>`;
  // the primer's rows. live (opened from the walk's card): a thing opens how it is done, behind a quiet "?"; in the list the whole box is the way in
  const prog = (q) => { const all = thingAll(q), done = all - thingOpen(st, q); if (q.kind !== 'do') return `<em><span><b>${all}</b></span></em>`; return `<em>${done === all ? svg(MARK.tick, 15, '#2f6b3f', 2.8) : ''}<span><b>${done}</b>/${all}</span></em>`; };
  const pthing = (q, live) => { const h = `style="height:${thingH(q)}px"`;
    // an ask reads like a message: who wrote it and when, then the words in a bubble
    if (q.kind === 'ask') return `<span class="pr-msg" ${h}><i class="pr-av ${q.sys ? 'sys' : ''}">${q.sys ? svg(MARK[q.icon], 19, '#6a5124', 2) : q.from.split(/[ .]+/).map((x) => x[0]).join('')}</i><span class="pr-t"><small>${q.from} · ${q.when}</small><span class="pr-note">${q.note}</span></span></span>`;
    // a thing: its icon, its name and how far it is; under the name the reason in a few words, and what to reach as a value of its own
    const body = `${bdg(q, 'lg')}<span class="pr-t"><span class="pr-top"><b>${q.name}${live && q.how ? svg(MARK.Help, 18, '#7b8676', 2) : ''}</b>${prog(q)}</span>${linesOf(q).map((l) => `<span class="pr-sub"><small>${l.about || ''}</small>${l.goal ? `<i class="pr-goal">${svg(MARK.Goal, 14, '#4f5a4b', 2)}${l.goal}</i>` : ''}</span>`).join('')}</span>`, cls = `pr-thing${linesOf(q).length > 1 ? ' multi' : ''}`;
    return live && q.how ? `<button class="${cls}" data-act="how" data-a="${q.id}" aria-label="${STR.howOpen(q.name)}" ${h}>${body}</button>` : `<span class="${cls}" ${h}>${body}</span>`; };
  const primer = (live) => things.map((q) => pthing(q, live)).join('');
  if (st.ask) { const q = things.find((z) => z.id === st.ask);   // the whole ask: what was written, who wrote it and when. It is read, not ticked
    return `${subHead(subTile('plain', 'Note'), q.from, q.when, 'askback')}<p class="sx-p ask">${q.note}</p>`; }
  if (st.sub) return rcSub(st);
  if (!st.task) {
    if (st.lmin) return '';   // folded: the step's bar is all there is
    // a pass of its own opens its task. Its row says one thing on the right: how big the job is until it has begun, then how far it is
    const trow = (t) => { const fin = !!st.fin[t.id], fig = t.id === 'heat' ? (fin || inHeat(st) ? `<b>${heatWas() + inHeat(st)}</b> ${STR.inHeat}` : STR.sows(DUE)) : rcStrip(st, t).short.replace(/^(\d+)/, '<b>$1</b>'), gone = !!(st.ended || {})[t.id], ab = gone ? `${(t.sub || '').split(' · ')[0]} · ${STR.endedWord}` : t.sub || '';
      return `<button class="q-row ${ab ? 'pw' : ''} ${fin ? 'fin' : ''}" data-act="pick" data-a="${t.id}" aria-label="${STR.openTask(gone ? t.name : t.long || t.name)}">${bdg(t, 'lg')}<span class="s-say"><span class="s-n">${gone ? t.name : t.long || t.name}</span>${ab ? `<small class="s-ab">${ab}</small>` : ''}</span><span class="q-fig">${gone ? svg(MARK.Flag, 17, '#566052', 2) : fin ? okTick : ''}<span>${fig}</span>${fin ? '' : chev}</span></button>`; };
    // the room walk: one box, one way in. This is the only place that says what the walk carries and how much of each is left, so you know what to take along
    const wfin = walkDone(st), todo = todoOf(st);
    const box = things.length ? `<button class="rc-box ${wfin ? 'fin' : ''}" data-act="pick" data-a="walk" aria-label="${STR.openTask(WK.name)}"><span class="q-row">${say(WK, WK.name)}<span class="q-fig">${!wfin ? chev : walkOpen(st) ? `<span><b>${walkOpen(st)}</b> ${STR.openWord}</span>${chev}` : okTick}</span></span>${primer(false)}</button>` : '';
    return `<div class="q-head2 bar"><span></span><span class="q-ttl"><b>${R.name}</b></span>${sqr('lfold', STR.foldRoom, 'down')}</div><div class="rc-list">${todo.length ? `<div class="h-white">${todo.map(trow).join('')}</div>` : ''}${box}</div>`;
  }
  // a task is on: its card, and nothing else at the bottom. Finish is the worker's word for this round here; what was skipped stays as it is
  const t = taskOf(st.task), fin = !!st.fin[t.id], name = t.long || t.name;
  const head = (act, label, mark, extra = '') => `<div class="jh-head"><span class="jh-tile" style="background:${tHue(t)[0]};color:${tHue(t)[1]}">${svg(MARK[t.icon], 20, 'currentColor', 1.9)}</span><span class="jh-say"><b>${name}</b>${t.sub ? `<small>${t.sub}</small>` : ''}</span>${extra}<button class="jh-x" data-act="${act}" aria-label="${label}">${svg(MARK[mark], 20, HUE.ink, 2)}</button></div>`;
  const foot = byWord(t) ? `<div class="jh-foot">${fin ? `<button class="jh-undo" data-act="unfin">${STR.reopen}</button>` : `<button class="s-done wide" data-act="finish">${STR.finish}</button>`}</div>` : '';
  // the room walk: no count and no bar (the map is where it shows), nothing to tick, and no note (it was read in the list). Its strip names what the walk
  // carries, and opens the primer again: the same rows as in the list, as far as they are now
  if (t.id === 'walk') { const ns = things.filter((q) => q.kind !== 'ask').map((q) => q.name), all = ns.join(' · '), carry = !ns.length ? STR.noteWord : all.length <= C.JH.carry ? all : `${ns.slice(0, 2).join(' · ')} · ${STR.nMore(ns.length - 2)}`;
    if (!st.more) return `<div class="jh">${head('close', STR.closeTask(name), 'close')}<button class="jh-strip carry" data-act="jmore" aria-label="${STR.taskMore(name)}"><span class="jh-carry">${carry}</span>${svg(MARK.up, 16, '#566052', 2.4)}</button>${foot}</div>`;
    return `<div class="jh open">${head('less', STR.taskLess, 'down')}<div class="jo-body"><div class="pr-box">${primer(true)}</div><div class="jo-gap"></div></div></div>`; }
  const S = rcStrip(st, t);
  const inner = `<span class="jh-fig">${S.fig}</span><span class="jh-bar"><i style="width:${(S.frac * 100).toFixed(0)}%"></i></span>${S.stat ? `<span class="jh-stat">${S.stat}</span>` : ''}`;
  if (!st.more || !canOpen(t)) return `<div class="jh">${head('close', STR.closeTask(name), 'close')}${canOpen(t) ? `<button class="jh-strip" data-act="jmore" aria-label="${STR.taskMore(name)}">${inner}${svg(MARK.up, 16, '#566052', 2.4)}</button>` : `<span class="jh-strip">${inner}</span>`}${foot}</div>`;
  // A pass, opened: the whole task, in the order it is asked about.
  // 1 the panel: how far it is against what is expected, drawn by day (expected as an empty column, found filled in; today dark), and the signs to look at again
  // 2 one box of rows, each opening its own card: the last round (the rounds), how it is done (its steps), ending the check
  const num = (n) => `<b>${n}</b>`;
  const orow = (icon, hue, title, sub, act, arg, cls = '') => `<button class="ob-row ${cls}" data-act="${act}" data-a="${arg}">${icon}<span class="ob-say"><b>${title}</b><small>${sub}</small></span>${chev}</button>`;
  const tile = (mk, hue) => `<span class="k-b lg" style="background:${AREA[hue][0]};color:${AREA[hue][1]}">${svg(MARK[mk], 20, 'currentColor', 2)}</span>`;
  const heatOver = () => { const hh = inHeat(st), sg = signsN(st), all = heatWas() + hh, T = C.TARGET, v = st.hv || 'A', sum = (a) => a.reduce((x, y) => x + y, 0);
    const days = HEAT_DAYS.map((d) => ({ ...d, parts: d.now ? [hh] : d.next ? [] : HEAT_LOG.filter((r) => r.day === d.day).map((r) => r.n) })), top = Math.max(...days.map((d) => Math.max(d.exp, sum(d.parts)))), px = (n) => Math.round(n / top * C.OV.bars);
    const col = (d) => { const f = sum(d.parts); return `<span class="hc-col ${d.now ? 'now' : d.next ? 'next' : ''}"><span class="hc-n">${d.next ? '' : num(f)}</span><span class="hc-bars" style="height:${C.OV.bars}px"><i class="hc-exp" style="height:${px(d.exp)}px"></i>${f ? `<i class="hc-found" style="height:${Math.max(4, px(f))}px"></i>` : ''}</span><span class="hc-day">${d.now ? STR.today : d.day}</span><span class="hc-exp-n">${STR.expN(d.exp)}</span></span>`; };
    const chart = `<div class="hc-cols" role="img" aria-label="${STR.chartSay}">${days.map(col).join('')}</div>`;
    const sgn = `<i class="hp-sw signs">${svg(MARK.Signs, 12, SAID.signs.ink, 2.4)}</i>`, signs = sg ? `<div class="hp-stat one">${sgn}${num(sg)}<span>${STR.signsAgain}</span></div>` : '';
    const last = HEAT_LOG[HEAT_LOG.length - 1];
    const lastL = `<div class="hp-stat one"><i class="hp-sw last">${svg(MARK.Morning, 12, '#4f5a4b', 2.2)}</i>${num(last.n)}<span>${STR.lastRound(last.day, last.at)}</span></div>`;
    const rows = `<div class="hbox">${orow(tile('Flag', 'plain'), '', STR.endRow(t.name), STR.roundsLeft(HEAT_LEFT), 'subopen', 'end')}</div>`;
    if (v === 'B') { const R = 48, L = 2 * Math.PI * R, gap = 3, ttop = Math.max(T, all); let at = 0;   // to compare: the ring, with the chart in a box of its own under it
      const stat = (mark, n, label) => `<div class="hp-stat">${mark}${num(n)}<span>${label}</span></div>`, sw = (c) => `<i class="hp-sw ${c}"></i>`;
      const arc = (n, c) => { if (!n) return ''; const len = Math.max(1, n / ttop * L - gap), o = `<circle class="${c}" cx="56" cy="56" r="${R}" stroke-dasharray="${len.toFixed(1)} ${(L - len).toFixed(1)}" stroke-dashoffset="${(-at).toFixed(1)}"/>`; at += n / ttop * L; return o; };
      return `<div class="hp ring"><span class="hp-g"><svg viewBox="0 0 112 112" width="112" height="112" aria-hidden="true"><circle class="trk" cx="56" cy="56" r="${R}"/><g transform="rotate(-90 56 56)">${HEAT_LOG.map((r) => arc(r.n, 'was')).join('')}${arc(hh, 'now')}</g></svg><span class="hp-mid">${num(all)}<small>${STR.inHeat}</small></span></span><div class="hp-stats">${stat(sw('now'), hh, STR.thisRound)}${sg ? stat(sgn, sg, STR.signsAgain) : ''}${stat(sw('trk'), T, STR.targetWord)}</div></div><div class="hb-gap"></div><div class="hbox hc-box">${chart}</div><div class="hb-gap"></div>${rows}<div class="jo-gap"></div>`; }
    return `<div class="hp chartp"><div class="hp-top">${num(all)}<span>${STR.inHeat}</span><em>${STR.target(T)}</em></div>${chart}${signs}${lastL}</div><div class="hb-gap"></div>${rows}<div class="jo-gap"></div>`; };
  // another pass: its figure, large, over a thick bar; how it is done
  const hero = `<div class="hp"><div class="hp-top">${S.fig}</div><div class="hp-bar" aria-hidden="true"><u style="flex:1"><i style="width:${(S.frac * 100).toFixed(0)}%"></i></u></div></div><div class="hb-gap"></div>`;
  const body = t.id === 'heat' ? heatOver() : `${hero}<div class="jo-gap"></div>`;
  // how it is done: a quiet "?" in the opened card's head, nowhere on the way
  return `<div class="jh open">${head('less', STR.taskLess, 'down', HOW[t.id] ? `<button class="jh-q" data-act="how" data-a="${t.id}" aria-label="${STR.howOpen(t.name)}">${svg(MARK.Help, 22, '#6f7a6a', 2)}</button>` : '')}<div class="jo-body">${body}</div></div>`;
}
// one drawer for a pig: the two arrows and who she is. Under that, what this task needs here and nothing else: why she is in the check and its answers
// (Heat check); the one button of another pass; or, on the room walk, one row for each thing that waits at this pen, with its button where something is recorded
function rcWalk(st, p, ans) {
  if (st.sub) return `<div class="hf-card u-walk rc-walk rc-subc">${rcSub(st)}</div>`;
  const r = rcAt(st), { s, sow, key, t } = r, a = st.ans[key], nx = ahead(st), bk = behind(st);
  const last = !!(nx.end || nx.out), fin = last && endsHere(st), more = last && !fin ? leftAfter(st) : 0, far = more && st.task === 'walk' ? farStop(st) : null, label = nx.loose ? STR.looseN(nx.loose) : fin ? STR.finish : far ? far.pen : more ? (st.task === 'walk' ? STR.roomWord : STR.leftN(more)) : '';
  const next = label ? `<button class="u-arrow word ${fin ? '' : 'nav'}" data-act="next">${svg(nx.loose ? MARK.arrowUp : far ? MARK.arrowRight : fin ? MARK.tick : MARK.zoomOut, 18, fin ? '#fff' : HUE.ink, 2.4)}${label}</button>` : `<button class="u-arrow" data-act="next" data-way="${way(st, false)}" aria-label="${STR.next}" ${last ? 'disabled' : ''}>${svg(MARK['arrow' + way(st, false)], 26, HUE.ink, 2.4)}</button>`;
  const okT = svg(MARK.tick, 16, '#2f6b3f', 2.8), go = svg(MARK.right, 20, '#566052', 2.2);
  // the heat check: why she is in it, and what the last round found. Then its two answers
  const ctx = r.heat ? `<div class="u-ctx"><span>${sow.why}</span>${sow.last ? `<em>${STR.signsYesterday}</em>` : ''}</div>` : '';
  const act = r.heat ? `<div class="u-two">${[['heat', 'Heat'], ['signs', 'Signs']].map(([id, mk]) => `<button class="u-ans q-${id} ${a === id ? 'on' : ''}" data-act="answer" data-a="${id}">${a === id ? svg(MARK.tick, 18, 'currentColor', 2.6) : svg(MARK[mk], 18, SAID[id].ink, 2.2)}${STR[id]}</button>`).join('')}</div>` : '';
  // one row for each thing that waits here: what it is, and why this pig (or pen) has it. You are primed before you come in, so a row is only tapped:
  // a thing that is ticked off leads with a round tick in place of its icon; a thing with a record keeps its icon and ends in a "›" into its form
  // (not drawn in this round); a pen to look at has neither
  const row = (q, title, line, done, doer, val) => { const tickable = q.kind === 'do' && !q.form, form = q.kind === 'do' && !!q.form;
    const say = `${tickable ? `<i class="wk-ck ${done ? 'on' : ''}">${done ? svg(MARK.tick, 18, '#fff', 3) : ''}</i>` : kindB(q)}<span class="wk-t"><b>${title}</b>${done && form ? `<small class="wk-ok">${okT}${q.said}</small>` : `<small${val ? ' class="wk-sv"' : ''}>${val ? `<span>${line}</span><i class="wk-val">${svg(MARK.Feed, 15, '#6a5124', 2)}${val}</i>` : line}</small>`}</span>${form ? go : ''}`;
    return q.kind === 'note' ? `<div class="wk-thing">${say}</div>` : `<button class="wk-thing ${done ? 'done' : ''}" data-act="${doer}" data-a="${q.id}" aria-label="${tickable ? STR.tickSay(title, done) : STR.formOpen(q.name)}">${say}</button>`; };
  const rows = r.walk ? r.things.map((h) => row(h.q, h.q.kind === 'note' ? h.q.name : ((h.q.per || {})[key] || h.q).at || h.q.name, ((h.q.per || {})[key] || h.q).why || h.text, h.done, 'wdo', (h.q.more || {})[key])).join('')
    : r.job ? row({ ...t, kind: 'do', form: true, hue: t.hue || 'plain' }, t.name, t.spots[key], r.done, 'tdo') : '';
  // where you stand, between the arrows: the pig (into her profile), or the pen itself where the thing is the pen's. Her pen is not said again: the map shows it
  const who = sow ? `<button class="u-who" data-act="profile" aria-label="${STR.profile}, ${last4(sow.tag)}"><span class="u-sowtag">${last4(sow.tag)}${svg(MARK.right, 18, '#8a9484', 2.4)}</span></button>`
    : `<span class="u-who still"><span class="u-sowtag">${p.code}</span></span>`;
  return `<div class="hf-card u-walk rc-walk">${ctx}${act}${rows ? `<div class="wk-rows">${rows}</div>` : ''}<div class="u-steps low"><button class="u-arrow" data-act="prev" data-way="${way(st, true)}" aria-label="${STR.back}" ${bk ? '' : 'disabled'}>${svg(MARK['arrow' + way(st, true)], 26, HUE.ink, 2.4)}</button>${who}${next}</div></div>`;
}

/* ---------- events of a step's room (pure). undefined: not ours, the unit's own events take it ---------- */
function rcEvent(st, a, pen, n, arg, rest) {
  const t = taskOf(st.task), look = (k) => (st.task === 'walk' ? { seen: { ...st.seen, [k]: true } } : {});   // on the room walk, opening a pen is the look
  if (a === 'leave') return [{}, null, STR.todayNote(STEP.n, t && !st.fin[t.id] ? t.long || t.name : '')];
  if (st.act || st.menu) return undefined;
  // a card under the task is open: it closes by its Back (or by the shade); any other tap only closes it
  if (a === 'subback') return [{ sub: null }, 'keep'];
  if (a === 'askback') return [{ ask: null }, 'keep'];
  if (a === 'endtask') return [{ fin: { ...st.fin, [t.id]: true }, ended: { ...st.ended, [t.id]: true }, task: null, more: false, sub: null, level: 'room', pen: null, alley: 0, from: null, focus: null, focusY: null, ...rest }, 'reset', STR.endNote(t.name)];
  if ((st.sub || st.ask) && a !== 'less') return [{ sub: null, ask: null }, 'keep'];
  if (a === 'how' || a === 'subopen') return [{ sub: a === 'how' ? `how:${arg}` : arg }, 'keep'];
  if (a === 'open' && st.task === 'walk' && penLevel(ROOM.pen(pen)) && thingsAt(st, pen).length) return [{ card: 'sow', at: { pen, n: null }, from: null, picks: [], ...look(pen) }, 'keep'];   // a pen with a thing of its own: its drawer, without going in
  if (a === 'stall') { const p = ROOM.pen(pen), s = stallIn(p, n); if (!mark(st, p, s)) return null;
    return [{ card: 'sow', at: { pen, n }, from: null, picks: [], ...look(sKey(p, s)) }, 'keep']; }
  if (a === 'open' && st.task !== 'heat') { const p = ROOM.pen(pen), s = p.stalls && p.stalls.find((q) => q.sow && openAt(st, { pen, n: q.n }));   // into a pen: the first pig with something waiting has her drawer up
    return [{ level: 'pen', pen, from: null, tab: p.kind === 'loose' ? 'loose' : 'stalls', counting: false, ...(s ? { card: 'sow', at: { pen, n: s.n }, picks: [], ...look(sKey(p, s)) } : rest) }, 'keep']; }
  if (a === 'next') { const k = keyAt(st.at), p0 = ROOM.pen(st.at.pen), sow0 = sowOf(p0, stallIn(p0, st.at.n));
    const ans = st.task === 'heat' && sow0 && sow0.due && !st.ans[k] ? { ...st.ans, [k]: 'no' } : st.ans, s2 = { ...st, ans }, nx = ahead(s2);   // stepping on from a sow of the check means "not in heat"; from a pen you only looked at it means nothing
    if (nx.to) return [{ ans, at: nx.to, ...look(keyAt(nx.to)) }, 'keep'];
    if (nx.loose) return [{ ans, tab: 'loose', card: 'loose', at: null, picks: [], counting: false }, 'keep'];
    if ((nx.out || nx.end) && endsHere(st)) return [{ ans, fin: { ...st.fin, [t.id]: true }, task: null, more: false, level: 'room', pen: null, alley: 0, from: null, focus: null, focusY: null, ...rest }, 'reset', t.id === 'heat' ? STR.roundFin(t.name) : STR.finNote(t.name)];   // the last stop of all: Finish ends the task here, and the room is back
    if ((nx.end || nx.out) && t.id === 'walk') { const to = farStop(s2);   // nothing more along this aisle: on to the next pen still open, wherever it is; with only an ask left, to the walk's list
      if (!to) return [{ ans, level: 'room', pen: null, alley: 0, from: null, focus: null, focusY: null, ...rest }, 'reset'];
      const p = ROOM.pen(to.pen); return [{ ans, card: 'sow', at: to, picks: [], from: null, focusY: null, ...look(keyAt(to)), ...(to.n ? { level: 'pen', pen: to.pen, tab: 'stalls', alley: 0 } : { level: 'aisle', pen: null, alley: ROOM.lane(p.lane).alley }) }, 'reset']; }
    if (nx.out) return [{ ans, level: 'aisle', pen: null, from: st.pen, focusY: null, ...rest }, 'reset'];
    if (nx.end) return leftAfter(st) ? [{ ans, level: 'room', pen: null, alley: 0, from: null, focus: null, focusY: null, ...rest }, 'reset'] : null;   // nothing more along this aisle: out to the room, where the rest shows
    const to = otherSide(s2); return [{ ans, turned: !st.turned, from: null, focusY: null, ...(to ? { at: to, ...look(keyAt(to)) } : rest) }, 'turn']; }
  if (a === 'tdo') return [{ did: { ...st.did, [`${t.id}/${keyAt(st.at)}`]: true } }, null, STR.fillNote(t.name)];
  if (a === 'wdo') { const q = walkOf(st).find((x) => x.id === arg), k = `${arg}/${keyAt(st.at)}`;   // a record: its form (not drawn). A tick: on, and off again
    return q.form ? [{ did: { ...st.did, [k]: true } }, null, STR.fillNote(q.name)] : [{ did: { ...st.did, [k]: !st.did[k] } }, null]; }
  if (a === 'askopen') return [{ ask: arg }, 'keep'];
  if (a === 'finish') return [{ fin: { ...st.fin, [t.id]: true }, task: null, more: false, level: 'room', pen: null, alley: 0, from: null, focus: null, focusY: null, ...rest }, 'reset', t.id === 'heat' ? STR.roundFin(t.name) : STR.finNote(t.name)];   // by the worker's word: what is still open stays open and shows in the list
  if (a === 'jmore') return canOpen(t) ? [{ more: true }, null] : null;
  if (a === 'rnext' || a === 'rprev') { const to = st.ri + (a === 'rnext' ? 1 : -1); if (to < 0 || to >= STEP.rooms.length) return null;   // the room you leave keeps its records; the one you enter opens on its list
    const keep = {}; RKEYS.forEach((k) => (keep[k] = st[k]));
    return [{ ...(st.stash[to] || freshRoom()), stash: { ...st.stash, [st.ri]: keep }, ri: to, task: null, more: false, ask: null, sub: null, lmin: false, level: 'room', alley: 0, pen: null, from: null, focus: null, focusY: null, turned: false, ...rest }, 'swap']; }
  if (a === 'sfinish') return stepLeft(st) ? null : [{}, null, STR.stepNote(STEP.n)];
  return undefined;
}
// after any tap in a step's room: a thing of the walk whose pens are all recorded or opened ticks itself; a task that ended leaves the list open
function reduce(st, a, pen, n, arg, tap) { const r = reduce1(st, a, pen, n, arg, tap); if (!r || !st.rc) return r;
  const nx = { ...st, ...r[0] }, tick = { ...nx.tick }; let any = false;
  walkOf(nx).forEach((q) => { const ks = Object.keys(q.spots); if (!ks.length || tick[q.id]) return;
    if (q.kind === 'do' && ks.every((k) => nx.did[`${q.id}/${k}`])) { tick[q.id] = true; any = true; } });
  walkOf(nx).forEach((q) => { if (q.kind === 'do' && tick[q.id] && !Object.keys(q.spots).every((k) => nx.did[`${q.id}/${k}`])) { tick[q.id] = false; any = true; } });   // a tick taken back: the thing is open again
  if (any) r[0] = { ...r[0], tick };
  if (st.task && 'task' in r[0] && !r[0].task) r[0] = { ...r[0], lmin: false, more: false };
  if (a === 'pick' && r[0].task && nx.level === 'room') { r[0] = { ...r[0], focus: markFocus(nx) }; r[1] = 'reset'; }   // the map is laid out again for the task: its marks in view, the room's foot clear of the search row
  return r; }
