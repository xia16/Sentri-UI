/* =====================================================================
   ROOM · the inside of a room of stalls · interactive prototype · Sentri · 17 Dec 2026 · round 6
   SCREENS
   - the room at rest: header (the place, the way it faces, turn), the map of the whole room (every alley, pans freely both ways), the room bar (the job in hand, three named keys, one main key).
   - a pen open: the pen card replaces the room bar: facts, her production job and one row for what the walk carries (Production) or the walk's rows (Walk), the rail.
   - what opens from them (level 2 sheets): finish, the room's tasks, the room's asks, semen, a watch, a feed exception, Actions, an action's form.
   - picking pigs for an action: the pick card replaces the room bar.
   STATE (one object): room, view (prod|walk), task, alley, flip, open, pos, look, hist, faced, seen, began, rec[stall], added[stall], semen, fin[task|walk], sheet, pick, hi, asks, req, clock, toast, turned.
   EVENTS (dispatch(type, a)): stall, next, back, close, view, task, turn, look, time, heat, ret, preg, pdays, mate, undo, tick, job, toprod, finish, finishGo,
     semen, opt, step, key, save, sheetBack, sheetX, phase, actions, act, pickGo, pickX, req, ask, asks, tasks, unjob, chip, unsay, hush, again, profile, exit.
   PURE LOGIC (no DOM): prodState, walkWords, walkJobs, taskOf, curTask, isStop, sig, isAhead, lay, order, ahead, behind, nextStop, reoffer, restStop, implicit, taskLeft, finishLists, staysOpen, unmarked, formOk.
   C = numbers, IC = icons, ROOMS = fixture shaped like the app's data, one render function per part, mountRoom(host).
   ===================================================================== */
const C = { STEP_GUARD_MS: 450, TICK_GUARD_MS: 600, SHEET_GUARD_MS: 500, TOAST_MS: 2400, TOAST_UNDO_MS: 5000, DUE_GRACE_MIN: 60, MAX_CLIPS: 2, HOLD_MS: 850, ARM_MIN_MS: 400, ARM_MS: 5000 };
const IC = {
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', close: 'M6 6l12 12M18 6L6 18', dots: 'M5.5 12h.01M12 12h.01M18.5 12h.01',
  tick: 'M5 12.5l4.5 4.5L19 7', turn: 'M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4', aUp: 'M12 19V5M6 11l6-6 6 6',
  door: 'M6 21V4h12v17M4 21h16M14.5 12.5h.01', clock: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4l3 2', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  flag: 'M6 21V4M6 4.5h11l-2.6 4.2 2.6 4.3H6', swap: 'M8 9.5l4-4 4 4M8 14.5l4 4 4-4', aRight: 'M5 12h14M13 6l6 6-6 6', uturn: 'M7 20V10a5 5 0 0 1 10 0v7M13 13l4 4 4-4',
  Walk: 'M8.2 3.5c1.7 0 2.6 1.9 2.6 4.3 0 2.2-.9 3.7-2.3 3.7S6 10 6 7.8c0-2.4.6-4.3 2.2-4.3zM6.6 14h3.4v1.2a1.7 1.7 0 0 1-3.4 0zM15.8 8c-1.7 0-2.6 1.9-2.6 4.3 0 2.2.9 3.7 2.3 3.7s2.5-1.5 2.5-3.7c0-2.4-.6-4.3-2.2-4.3zM14 18.5h3.4v1.2a1.7 1.7 0 0 1-3.4 0z',
  Tasks: 'M4 6.5l1.5 1.5L8 5.5M11.5 7H20M4 12.5l1.5 1.5L8 11.5M11.5 13H20M4 18.5l1.5 1.5L8 17.5M11.5 19H20', bksp: 'M9 6h11v12H9l-5-6zM12.5 9.5l5 5M17.5 9.5l-5 5',
  Heat: 'M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.6 2 2.5 2.3C11.2 8 11.3 5.5 12 3z',
  Tube: 'M9 3h6M10 3v12a2 2 0 0 0 4 0V3M10 10h4M12 19v2', Return: 'M4 12a8 8 0 1 0 3-6.2M4 4v4.5h4.5', Preg: 'M12 4L4.5 16.5c4.8 2.6 10.2 2.6 15 0zM8.7 11.4c2.1 1 4.5 1 6.6 0',
  Treat: 'M18 2l4 4M17 7l3-3M19 9L8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6', Eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  Tool: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
  Feed: 'M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5', Note: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  Ruler: 'M3.5 16.5l13-13 4 4-13 13zM7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2', Thermo: 'M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0zM12 9v8', Scale: 'M5 7h14l1.5 13h-17zM9 7a3 3 0 0 1 6 0M12 12l2-2',
  Move: 'M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4', Cross: 'M12 4v16M6 9h12', Chat: 'M4 5h16v11H10l-5 4v-4H4z', Drop: 'M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z',
};
const ic = (n, s, w, f) => `<svg${f ? ' class="f"' : ''} width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24" stroke-width="${w || 1.8}" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
/* one mark per status, one meaning each: the job's own icon is to do now, a clock is later, a tick is a good result, a filled cross is a result that is a no, a bang is late */
const noX = (z) => `<svg width="${z}" height="${z}" viewBox="0 0 15 15" class="f" aria-hidden="true"><path fill-rule="evenodd" d="M7.5 0a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM4.5 5.6l1.1-1.1 1.9 1.9 1.9-1.9 1.1 1.1-1.9 1.9 1.9 1.9-1.1 1.1-1.9-1.9-1.9 1.9-1.1-1.1 1.9-1.9z"/></svg>`;
const MARK = { wait: ic('clock', 17, 2.2), done: ic('tick', 17, 2.8), no: noX(17), late: '<svg width="17" height="17" viewBox="0 0 14 14" aria-hidden="true" stroke-width="2.6"><path d="M7 2.5v6M7 11.5h.01"/></svg>' };
const JOBIC = { heat: 'Heat', mate: 'Tube', ret: 'Return', preg: 'Preg' };
const markOf = (ps) => ps.c === 'due' ? ic(JOBIC[ps.job] || 'Heat', 17, 2.2) : MARK[ps.c] || '';
/* walk jobs by kind: family tint, icon, key name; ends = has an end the worker ticks; rec = a record made today, shown only */
const KIND = { fault: { f: 'routine', i: 'Tool', n: 'Fix', ends: 1, must: 1 }, watch: { f: 'health', i: 'Eye', n: 'Watch' }, feed: { f: 'routine', i: 'Feed', n: 'Feed' }, dose: { f: 'health', i: 'Treat', n: 'Dose', ends: 1, must: 1 }, note: { f: 'routine', i: 'Note', n: 'Note', ends: 1 },
  backfat: { f: 'measure', i: 'Ruler', n: 'Backfat', rec: 1 }, temp: { f: 'measure', i: 'Thermo', n: 'Temperature', rec: 1 }, treat: { f: 'health', i: 'Treat', n: 'Treatment', rec: 1 }, weigh: { f: 'measure', i: 'Scale', n: 'Weight', rec: 1 }, other: { f: 'routine', i: 'Note', n: 'Record', rec: 1 } };
const URG = ['dose', 'fault', 'watch', 'note', 'feed'];
const MED = { Amoxicillin: 10, Meloxicam: 5, Oxytocin: 2 };             // the usual dose comes with the medicine                 // the order jobs are shown in: what cannot wait comes first
const T = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const HM = (min) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
const pad = (n) => String(n).padStart(2, '0');
const last4 = (tag) => String(tag).slice(-4);

/* ---------- fixture: two rooms, shaped like the app's data. Alleys are listed as built, left to right, pen 1 at the near door ---------- */
function mkTags(n, base, mul, add, fixed) { const used = new Set(Object.values(fixed)), out = []; let i = 0; while (out.length < n) { const v = String(base + ((i * mul + add) % 200)); i++; if (!used.has(v)) { used.add(v); out.push(v); } } return out; }
function mkService1() {
  const fixed = { A01: '4812', A02: '4835', A03: '4851', A04: '4790', A05: '4866', A06: '4803', B01: '4877', B02: '4829', B03: '4840', B04: '4858', C04: '4884' };
  const m2 = { A01: '08:20', A04: '08:31', A07: '06:55', A10: '09:02', A13: '09:10', B02: '08:44', B05: '07:05', B08: '08:50', B12: '09:15', C03: '09:20', C07: '09:26', C11: '05:10', D03: '09:31', D06: '09:40' };
  const m3 = { C13: '09:45', D08: '06:50' }, plan3 = { A13: 1, B08: 1 };                     // a third mating is planned for a few
  const later = { A06: 2, A11: 2, B14: 3, C09: 2, C14: 3, D02: 2, D05: 2 };
  const stalls = []; ['A', 'B', 'C'].forEach((r) => { for (let i = 1; i <= 15; i++) stalls.push(r + pad(i)); }); for (let i = 1; i <= 9; i++) stalls.push('D' + pad(i));
  const spare = mkTags(stalls.length, 4700, 37, 11, fixed); const pigs = {}, walk = {};
  const feed = () => ({ id: 'fd', k: 'feed', title: 'Feed 2.4 kg a day', desc: '2 × 1.2 kg · was 3.6 kg', from: 3.6, to: 2.4 });
  stalls.forEach((s, i) => { const p = { tag: '10' + (fixed[s] || spare[i]), batch: '48', parity: (i * 7) % 6 + 1 };
    if (m2[s]) { p.prod = { k: 'm2', at: m2[s], plan: plan3[s] ? 3 : 2 }; p.facts = 'Bred 1 d'; p.last = 'Mating 1 yesterday ' + m2[s]; walk[s] = [feed()]; }
    else if (m3[s]) { p.prod = { k: 'm3', at: m3[s], plan: 3 }; p.facts = 'Bred 2 d'; p.last = 'Mating 2 yesterday ' + m3[s]; walk[s] = [feed()]; }
    else { const d = later[s]; p.prod = { k: 'heat', in: d || 0 }; p.facts = 'Weaned ' + (d ? 5 - d : 5) + ' d'; }
    p.fact = p.facts; pigs[s] = p; });
  pigs.A03.last = 'Signs yesterday';
  (walk.A05 = walk.A05 || []).push({ id: 'w1', k: 'watch', title: 'Lame · day 3', desc: 'Left hind · no treatment' });
  (walk.B09 = walk.B09 || []).push({ id: 'f1', k: 'fault', title: 'Drinker not working', desc: 'Reported yesterday · Lena' });
  walk.B02.push({ id: 'n1', k: 'note', title: 'Ear tag torn. Check it holds.', desc: 'Marta · Mon', ini: 'M' }, { id: 'w4', k: 'watch', title: 'Off feed · day 1', desc: 'Left half her feed yesterday' });
  return { id: 's1', name: 'Service 1', time: '07:10', n: 15, near: 'Corridor', far: 'Service 2',
    alleys: [{ left: 'A', right: 'B' }, { left: 'C', right: 'D' }],
    tasks: [{ id: 'heat', batch: '48', name: 'Heat check - Morning', day: 'Day 5 of 7', ic: 'Heat', kinds: ['heat', 'm1', 'm2', 'm3'], ask: 'Finish heat check?', said: 'Heat check finished', next: '15:30' }],
    semen: [{ id: 'Duroc', doses: 44 }, { id: 'Landrace', doses: 16 }], stage: 'In service',
    reqs: [{ id: 'bf', act: 'backfat', name: 'Backfat sample', batch: '48', desc: 'target 16–19 mm', n: 5 }], asks: [{ id: 'a1', who: 'Marta', ini: 'M', when: '06:40', text: 'Count the spare drinker nipples in the cupboard by the door.' }],
    pigs, walk };
}
function mkService2() {
  const stalls = []; ['A', 'B'].forEach((r) => { for (let i = 1; i <= 14; i++) if (r + pad(i) !== 'A09') stalls.push(r + pad(i)); });
  const spare = mkTags(stalls.length, 4500, 53, 7, {}); const pigs = {}, walk = {};
  stalls.forEach((s, i) => { const b46 = s[0] === 'A' || +s.slice(1) <= 3; const p = { tag: '10' + spare[i], batch: b46 ? '46' : '45', parity: (i * 5) % 6 + 1 };
    if (b46) { p.bred = 20; p.prod = { k: 'ret' }; } else { p.bred = 28; p.prod = { k: 'preg' }; }
    pigs[s] = p; });
  pigs.B12.bred = 26; pigs.B12.prod.in = 2; pigs.B13.bred = 30; pigs.B13.prod.late = 2; pigs.A07.tag = '104702';
  pigs.B14.bred = 41; pigs.B14.batch = '44'; pigs.B14.prod = { k: 'none', w: 'Pregnant · day 41' };
  Object.values(pigs).forEach((p) => { p.facts = 'Bred ' + p.bred + ' d'; p.fact = p.prod.k === 'none' ? 'Pregnant ' + p.bred + ' d' : p.facts; });
  walk.A07 = [{ id: 'd1', k: 'dose', title: 'Amoxicillin 10 mL', desc: 'Dose 2 of 3 · injection' }, { id: 'w2', k: 'watch', title: 'Lame · day 2', desc: 'Right front · on treatment' }];
  walk.B06 = [{ id: 'w3', k: 'watch', title: 'Thin · day 6', desc: 'Feed +15% · 5 days left' }];
  walk.B11 = [{ id: 'f2', k: 'fault', title: 'Feeder blocked', desc: 'Reported 08:10 · Tom' }];
  walk.A12 = [{ id: 'd2', k: 'dose', title: 'Meloxicam 5 mL', desc: 'Dose 1 of 2 · injection' }];
  return { id: 's2', name: 'Service 2', time: '09:05', n: 14, near: 'Service 1', far: 'Gestation 1',
    alleys: [{ left: 'A', right: 'B' }],
    tasks: [{ id: 'ret', batch: '46', name: 'Return check', day: 'Day 3 of 7', ic: 'Return', kinds: ['ret'], ask: 'Finish return check?', said: 'Return check finished', next: 'in 1 d' },
      { id: 'preg', batch: '45', name: 'Pregnancy check', day: 'Day 1 of 3', ic: 'Preg', kinds: ['preg'], ask: 'Finish pregnancy check?', said: 'Pregnancy check finished' }],
    semen: [{ id: 'Duroc', doses: 44 }, { id: 'Landrace', doses: 16 }], stage: 'In gestation', reqs: [], asks: [], pigs, walk };
}
const ROOMS = { s1: mkService1(), s2: mkService2() };

/* ---------- pure logic (no DOM) ---------- */
const rget = (st, s) => st.rec[s] || {};
const taskOf = (R, p) => R.tasks.find((t) => t.kinds.includes(p.prod.k)) || null;
const curTask = (R, st) => R.tasks.find((t) => t.id === st.task) || R.tasks[0];
const finKey = (R, st) => st.view === 'walk' ? 'walk' : curTask(R, st).id;
function prodState(R, st, s) {                       // what this pig needs in production, and when: { job, n, c, w }
  const p = R.pigs[s]; if (!p) return { job: 'empty', c: 'empty', w: 'Empty' };        // c: due = do now · late · wait = later, and says when · done = a good result · no = a result that is a no · fact
  const r = rget(st, s), k = p.prod.k, t = taskOf(R, p), nx = t && t.next;
  if (k === 'heat' || k === 'm1') {
    if (r.m1) return { job: 'mated', n: 1, c: 'wait', w: 'Mating 2 in 1 d' };
    if (k === 'm1' || (r.heat && r.heat.a === 'in')) return { job: 'mate', n: 1, c: 'due', w: 'Ready to breed' };
    if (r.heat && r.heat.a === 'signs') return { job: 'heat', c: 'wait', w: 'Signs · next ' + nx };
    if (r.heat && r.heat.a === 'no') return { job: 'heat', c: 'wait', w: 'Heat due ' + nx };
    if (p.prod.in) return { job: 'heat', c: 'wait', w: 'Heat due in ' + p.prod.in + ' d' };
    return { job: 'heat', c: 'due', w: 'Heat due today' };
  }
  if (k === 'm2' || k === 'm3') { const n = +k[1];
    if (r['m' + n]) return n < (p.prod.plan || n) ? { job: 'mated', n, c: 'wait', w: 'Mating ' + (n + 1) + ' in 1 d' } : { job: 'mated', n, c: 'done', w: 'Bred · ' + n + ' matings' };
    const d = st.clock - T(p.prod.at);
    if (d < 0) return { job: 'mate', n, c: 'wait', w: 'Mating ' + n + ' at ' + p.prod.at };
    if (d <= C.DUE_GRACE_MIN) return { job: 'mate', n, c: 'due', w: 'Mating ' + n + ' due now' };
    return { job: 'mate', n, c: 'late', w: 'Mating ' + n + ' late ' + Math.round(d / 60) + ' h' };
  }
  if (k === 'ret') {
    if (r.ret && r.ret.a === 'returned') return { job: 'ret', c: 'no', w: 'Returned to heat' };
    if (r.ret && r.ret.a === 'signs') return { job: 'ret', c: 'wait', w: 'Signs · next ' + nx.replace('in ', '') };
    if (r.ret && r.ret.a === 'no') return { job: 'ret', c: 'wait', w: 'Next check ' + nx };
    return { job: 'ret', c: 'due', w: 'Return check due' };
  }
  if (k === 'preg') {
    if (r.preg && r.preg.a === 'yes') return { job: 'preg', c: 'done', w: 'Pregnant · day ' + p.bred };
    if (r.preg && r.preg.a === 'no') return { job: 'preg', c: 'no', w: 'Not pregnant' };
    if (r.preg && r.preg.a === 'recheck') return { job: 'preg', c: 'wait', w: 'Recheck in ' + r.preg.days + ' d' };
    if (p.prod.in) return { job: 'preg', c: 'wait', w: 'Preg check in ' + p.prod.in + ' d' };
    if (p.prod.late) return { job: 'preg', c: 'late', w: 'Preg check late' };
    return { job: 'preg', c: 'due', w: 'Preg check due' };
  }
  return { job: 'none', c: 'fact', w: p.prod.w || '' };
}
function walkWords(R, st, s) {                       // the walk shows where she is in production, as a fact
  const p = R.pigs[s]; if (!p) return 'Empty'; const r = rget(st, s);
  if (r.m1 || r.m2 || r.m3) return 'Bred today'; if (r.heat && r.heat.a === 'in') return 'In heat today';
  if (r.preg && r.preg.a === 'yes') return 'Pregnant ' + p.bred + ' d'; if (r.preg && r.preg.a === 'no') return 'Not pregnant'; if (r.ret && r.ret.a === 'returned') return 'Returned to heat';
  return p.fact;
}
function walkJobs(R, st, s) { const r = rget(st, s).w || {}, conf = st.fin.walk;
  const own = (st.added[s] || []).some((j) => j.dev);   // her own feed amount replaces the plan's feed row
  return (R.walk[s] || []).filter((j) => !(own && j.k === 'feed')).concat(st.added[s] || []).map((j) => { const o = Object.assign({}, j, r[j.id] || {}); if (j.k === 'feed' && conf && !o.ex) { o.done = true; o.t = conf; } o.open = !!KIND[j.k].ends && !o.done; return o; }); }
const kindOf = (j) => j.as || j.k;
const chipWord = (j) => { const k = kindOf(j), t = j.title.replace(' a day', '').replace('Temperature', 'Temp'); return j.k === 'feed' ? (j.ex ? 'Feed not changed' : 'Feed change') : k === 'dose' ? (j.done ? 'Dose given' : 'Dose due') : k === 'note' ? 'Note' : k === 'fault' ? (j.done ? t.split(' ')[0] + ' fixed' : t) : k === 'watch' ? t.split(' · ')[0] : t; };
function isStop(R, st, s, view) {                    // does this pen need something in this view?
  if (view === 'prod') { const p = R.pigs[s]; if (!p || taskOf(R, p) !== curTask(R, st)) return false; const c = prodState(R, st, s).c; return c === 'due' || c === 'late'; }
  return walkJobs(R, st, s).some((j) => j.open || (!KIND[j.k].ends && !KIND[j.k].rec && !j.done));
}
const sig = (R, st, s, view) => view === 'prod' ? prodState(R, st, s).w : walkJobs(R, st, s).map((j) => j.id + (j.open ? '!' : '')).join();
const isAhead = (R, st, s) => isStop(R, st, s, st.view) && st.seen[st.view + s] !== sig(R, st, s, st.view) && (!st.fin[finKey(R, st)] || staysOpen(R, st, s));   // a pen is offered once per status: walk past it and it waits for Finish. After Finish only what stays open is offered
const alleyOf = (R, s) => R.alleys.findIndex((a) => a.left === s[0] || a.right === s[0]);
const alleyName = (a) => a.left + ' · ' + a.right;
function lay(R, flip) {                              // the whole room as it is drawn: every alley side by side, ahead is up. Turned round, everything is rotated half a turn.
  const cols = R.alleys.map((a, i) => ({ ai: i, left: flip ? a.right : a.left, right: flip ? a.left : a.right })), rows = [];
  for (let i = 1; i <= R.n; i++) rows.push(flip ? i : R.n + 1 - i);        // top to bottom
  if (flip) cols.reverse();
  return { cols, rows, far: flip ? R.near : R.far, near: flip ? R.far : R.near };
}
function order(R, ai, flip) { const a = R.alleys[ai], o = []; for (let i = 1; i <= R.n; i++) { const n = flip ? R.n + 1 - i : i; o.push((flip ? a.right : a.left) + pad(n), (flip ? a.left : a.right) + pad(n)); } return o; }   // one alley in walking order, facing `flip`
function ahead(R, st) {                              // the next pen that needs something, as [stall, facing]. The walk snakes: up one alley, back down the next; a one-alley room is walked back the way it came
  const cur = st.open || st.pos, n = R.alleys.length, here = order(R, st.alley, st.flip), i = cur ? here.indexOf(cur) : -1;
  let seq = here.slice(i + 1).map((s) => [s, st.flip]), ai = st.alley, f = st.flip;
  for (let k = 0; k <= n; k++) { ai = (ai + 1) % n; f = !f; seq = seq.concat(order(R, ai, f).map((s) => [s, f])); }
  if (!st.open && st.pos && isAhead(R, st, st.pos)) return [st.pos, st.flip];                       // the pen the worker stands at, if it is open again
  return seq.find((x) => x[0] !== cur && isAhead(R, st, x[0])) || null;
}
const nextStop = (R, st) => { const a = ahead(R, st); return a ? a[0] : null; };
function reoffer(R, st) {                            // nothing ahead and the round not finished: the pens Finish would leave open are offered again, in walking order
  if (st.fin[finKey(R, st)] || ahead(R, st)) return null; const s2 = Object.assign({}, st, { seen: Object.assign({}, st.seen) });
  everyStall(R, s2).forEach((s) => { if (staysOpen(R, s2, s)) delete s2.seen[s2.view + s]; }); return ahead(R, s2);
}
const restStop = (R, st) => { const a = ahead(R, st) || reoffer(R, st); return a ? a[0] : null; };   // where the main key goes at rest
function behind(R, st) {                             // the nearest pen behind, in this alley, that needs something (where Previous goes when nothing was visited yet)
  const cur = st.open; if (!cur) return null; const here = order(R, st.alley, st.flip);
  for (let k = here.indexOf(cur) - 1; k >= 0; k--) if (isStop(R, st, here[k], st.view)) return here[k];
  return null;
}
function implicit(R, st, s) {                        // options sheet only (stepping, option B): a Next key that records "nothing seen" on the pen it leaves
  const p = R.pigs[s]; if (st.opt.rail !== 'rec' || st.view !== 'prod' || !p || taskOf(R, p) !== curTask(R, st)) return null; const ps = prodState(R, st, s);
  if (ps.job === 'heat' && ps.c === 'due') return { key: 'heat', cap: 'No heat' };
  if (ps.job === 'ret' && ps.c === 'due') return { key: 'ret', cap: 'No signs' };
  return null;
}
const unmarked = (R, st) => Object.keys(R.pigs).filter((s) => { const ps = prodState(R, st, s); return taskOf(R, R.pigs[s]) === curTask(R, st) && (ps.job === 'heat' || ps.job === 'ret') && ps.c === 'due'; });   // a check by exception: Finish records these as nothing seen
const staysOpen = (R, st, s) => st.view === 'prod' ? isStop(R, st, s, 'prod') && !['heat', 'ret'].includes(prodState(R, st, s).job) : walkJobs(R, st, s).some((j) => j.open);   // what a Finish would leave undone on this pen
function taskLeft(R, st, t) {                        // the one figure of a task: what is left to do now ({ n, w }), or when its next thing is ({ at, w }), or nothing
  const ss = Object.keys(R.pigs).filter((s) => t.kinds.includes(R.pigs[s].prod.k)), ps = ss.map((s) => prodState(R, st, s)), fin = !!st.fin[t.id];
  const now = (job) => ps.filter((x) => x.job === job && (x.c === 'due' || x.c === 'late')).length;
  if (t.id === 'heat') { const n = now('mate'); if (n) return { n, w: 'to breed' }; const at = ps.filter((x) => x.job === 'mate' && x.c === 'wait').map((x) => x.w.slice(-5)).sort()[0]; return at ? { at, w: 'next mating' } : null; }
  if (t.id === 'preg') { const n = now('preg'); return n ? { n, w: 'to check' } : null; }
  return null;
}
const listStalls = (ss) => ss.length <= 3 ? ss.join(', ') : ss.slice(0, 2).join(', ') + ' and ' + (ss.length - 2) + ' more';
const everyStall = (R, st) => Object.keys(R.pigs).concat(Object.keys(R.walk), Object.keys(st.added)).filter((s, i, a) => a.indexOf(s) === i).sort();
function finishLists(R, st) {                        // what Finish records by itself, and what it leaves open: { records, open }
  const all = everyStall(R, st), records = [], open = []; let verb = '', left = 0;
  if (st.view === 'prod') {
    const t = curTask(R, st), by = (f) => all.filter((s) => R.pigs[s] && taskOf(R, R.pigs[s]) === t && f(prodState(R, st, s))), now = (x) => x.c === 'due' || x.c === 'late', un = unmarked(R, st);
    const blind = un.filter((s) => st.seen['prod' + s] === undefined).length, as = t.id === 'heat' ? 'not in heat' : 'not returned';   // how many of them were never opened: Finish still records them, and says so
    if (un.length) { records.push({ i: t.ic, f: 'prod', title: un.length + ' as ' + as, desc: 'Every pig due today that is not marked' }); verb = 'Record ' + un.length + ' as ' + as;
      if (blind) records.push({ warn: 1, title: blind === un.length ? 'You did not open any of the ' + un.length : 'You did not open ' + blind + ' of the ' + un.length }); }   // the caution has a row of its own
    [[by((x) => x.job === 'mate' && x.n === 1), 'ready to breed', 'Tube'], [by((x) => x.job === 'mate' && x.n === 2 && now(x)), 'due for mating 2', 'Tube'], [by((x) => x.job === 'mate' && x.n === 3 && now(x)), 'due for mating 3', 'Tube'], [by((x) => x.job === 'preg' && now(x)), 'not checked', t.ic]]
      .forEach(([ss, word, i]) => { if (ss.length) { open.push({ i, f: 'prod', title: ss.length + ' ' + word, desc: listStalls(ss) }); left += ss.length; } });
    const later = by((x) => x.job === 'mate' && x.c === 'wait');
    if (later.length) open.push({ i: 'clock', f: '', title: later.length + ' matings later today', desc: 'From ' + later.map((s) => R.pigs[s].prod.at).sort()[0] });
  } else {
    let feeds = 0;
    all.forEach((s) => walkJobs(R, st, s).forEach((j) => { if (j.k === 'feed' && !j.ex && !j.done) feeds++; if (j.open) open.push({ i: KIND[j.k].i, f: KIND[j.k].f, must: KIND[j.k].must, free: j.k === 'note', title: j.title, desc: (R.pigs[s] ? last4(R.pigs[s].tag) + ' · ' : '') + s }); }));
    if (feeds) { records.push({ i: 'Feed', f: 'routine', title: feeds + ' feed changes', desc: 'As changed to plan' }); verb = 'Confirm ' + feeds + ' feed changes'; }
    R.reqs.forEach((q) => { if ((st.req[q.id] || 0) < q.n) open.push({ i: 'Ruler', f: 'measure', title: q.name, desc: (st.req[q.id] || 0) + ' of ' + q.n }); });
    R.asks.forEach((q) => { if (!st.asks[q.id]) open.push({ ini: q.ini, free: 1, title: q.text, desc: q.who + ' · ' + q.when }); });
  }
  if (st.view !== 'prod') left = open.length;
  return { records, open, verb, left };
}

/* ---------- actions: one list; each is a small form. A choice starts empty; a measurement is typed (pad) and starts empty; Record waits ---------- */
const ACTS = [
  { id: 'condition', n: 'Condition', f: 'health', i: 'Eye', fields: [{ id: 'what', l: 'What you see', o: ['Off feed', 'Lame', 'Thin', 'Coughing'] }, { id: 'care', l: 'Care', o: ['Monitor', 'Treat in place', 'Hospital pen'] }] },
  { id: 'treat', n: 'Treatment', f: 'health', i: 'Treat', fields: [{ id: 'med', l: 'Medicine', o: ['Amoxicillin', 'Meloxicam', 'Oxytocin'] }, { id: 'dose', after: 'med', l: 'Dose', u: 'mL', min: 1, max: 30, step: 1, def: 10 }] },
  { id: 'temp', n: 'Temperature', f: 'measure', i: 'Thermo', fields: [{ id: 'v', l: 'Temperature', s: 'Normal 38.0–39.5 °C', u: '°C', min: 35, max: 43, pad: 1, dec: 1 }] },
  { id: 'backfat', n: 'Backfat', f: 'measure', i: 'Ruler', fields: [{ id: 'v', l: 'Backfat', s: 'Target 16–19 mm', u: 'mm', min: 5, max: 40, pad: 1 }] },
  { id: 'weigh', n: 'Weight', f: 'measure', i: 'Scale', fields: [{ id: 'v', l: 'Weight', u: 'kg', min: 80, max: 400, pad: 1 }] },
  { id: 'feedadj', n: 'Adjust feed', f: 'routine', i: 'Feed', fields: [{ id: 'v', l: 'Feed a day', u: 'kg', min: 0.4, max: 6, step: 0.2, def: 2.4 }, { id: 'days', l: 'For', o: ['3 days', '7 days', 'Until changed'] }] },
  { id: 'fault', n: 'Fault', f: 'routine', i: 'Tool', pen: 1, fields: [{ id: 'dev', l: 'What', o: ['Drinker', 'Feeder', 'Gate'] }, { id: 'how', l: 'Fault', o: ['Not working', 'Leaking', 'Blocked'] }] },
  { id: 'note', n: 'Pen note', f: 'routine', i: 'Note', pen: 1, fields: [{ id: 'text', l: 'Note', o: ['Check her again tomorrow', 'Keep an eye on feed', 'Ask the vet'] }] },
  { id: 'move', n: 'Move', f: 'routine', i: 'Move', fields: [{ id: 'to', l: 'To', o: ['Service 2', 'Gestation 1', 'Hospital pen'] }] },
  { id: 'death', n: 'Death', f: 'health', i: 'Cross', fields: [{ id: 'cause', l: 'Cause', o: ['Found dead', 'Put down', 'Unknown'] }] },
  { id: 'heatseen', n: 'Heat seen', f: 'prod', i: 'Heat', stage: 1, fits: (p) => p.prod.k === 'heat' || p.prod.k === 'ret', fields: [{ id: 'a', l: 'Heat', o: ['In heat', 'Signs'] }] },
  { id: 'mating', n: 'Mating', f: 'prod', i: 'Tube', stage: 1, fits: (p) => ['heat', 'm1', 'm2', 'm3', 'ret'].includes(p.prod.k), fields: [{ id: 'semen', l: 'Semen', o: ['Duroc', 'Landrace'] }] },
  { id: 'returned', n: 'Returned', f: 'prod', i: 'Return', stage: 1, fits: (p) => !['heat', 'm1', 'm2', 'm3'].includes(p.prod.k), fields: [{ id: 'a', l: 'Return to heat', o: ['Returned', 'Signs'] }] },
  { id: 'abort', n: 'Abortion', f: 'prod', i: 'Drop', stage: 1, fits: (p) => !['heat', 'm1', 'm2', 'm3'].includes(p.prod.k), fields: [{ id: 'a', l: 'Seen', o: ['Aborted', 'Discharge'] }] },
];
const ACT = (id) => ACTS.find((a) => a.id === id);
const defVals = (a) => { const v = {}; a.fields.forEach((f) => { v[f.id] = f.o || f.pad ? '' : f.def; }); return v; };
const padOk = (f, v) => v !== '' && !/\.$/.test(v) && +v >= f.min && +v <= f.max;
const formOk = (a, v) => a.fields.every((f) => f.o ? !!v[f.id] : f.pad ? padOk(f, v[f.id]) : true);
const fmtVal = (f, v) => f.o ? v : f.pad ? v + ' ' + f.u : (f.step < 1 ? (+v).toFixed(1) : v) + ' ' + f.u;

/* ---------- state and events ---------- */
function initState(o) { const R = ROOMS[o.room || 's1']; return { room: R.id, view: o.view || 'prod', task: o.task || R.tasks[0].id, alley: 0, flip: false, open: null, pos: null, look: null, hist: [], faced: {}, seen: {}, began: {}, rec: {}, added: {}, semen: R.semen[0].id, fin: {}, sheet: null, pick: null, hi: null, asks: {}, req: {}, clock: T(o.time || R.time), toast: null, tid: 0, opt: o.opt || {} }; }
function reduce(st, type, a) {
  const R = ROOMS[st.room], rec = (s) => st.rec[s] || (st.rec[s] = {}), stamp = () => HM(st.clock++), say = (t, undo, sub, icon) => { st.toast = t; st.tsub = sub || ''; st.ticon = icon || 'tick'; st.tundo = undo || null; st.tid++; }, made = []; st.turned = false; if (type !== 'unsay') { st.toast = null; st.tundo = null; }   // a notice is said once: the next tap clears it
  const leave = () => { if (st.open) st.seen[st.view + st.open] = sig(R, st, st.open, st.view); };            // a pen is seen in the status it is left in
  // the room turns when the worker sets off (a pen opens facing the other way) or by the turn key; never while they stand still
  const again = () => everyStall(R, st).forEach((s) => { if (staysOpen(R, st, s)) delete st.seen[st.view + s]; });   // what stays open is offered again
  const openStall = (s, keep, face) => { leave(); if (!keep && st.open && st.open !== s) st.hist.push(st.open); if (face !== undefined) { if (!!face !== st.flip) st.turned = true; st.flip = !!face; } st.alley = alleyOf(R, s); st.open = s; st.pos = s; st.look = null; st.began[finKey(R, st)] = 1; st.faced[s] = st.flip; st.seen[st.view + s] = sig(R, st, s, st.view); };   // the room turns itself: ahead is always up
  const addJob = (s, j) => { const o = Object.assign({ id: 'x' + (st.tid++) }, j); (st.added[s] = st.added[s] || []).push(o); made.push([s, o.id]); };
  switch (type) {
    case 'stall': {
      if (st.pick) { const p = st.pick, act = ACT(p.act); if (!R.pigs[a] && !act.pen) return; if (p.single) { st.sheet = { t: 'form', act: p.act, ss: [a], val: defVals(act), req: p.req, from: 'pick' }; return; } const i = p.sel.indexOf(a); if (i < 0) p.sel.push(a); else p.sel.splice(i, 1); return; }
      if (st.open === a) { leave(); st.open = null; st.hist = []; return; } openStall(a); return; }
    case 'next': { const cur = st.open, im = cur && implicit(R, st, cur); if (im) rec(cur)[im.key] = { a: 'no', t: stamp(), by: 'step' }; const nx = ahead(R, st); if (nx) openStall(nx[0], false, nx[1]); return; }   // stepping on records nothing
    case 'back': { const p = st.hist.pop() || behind(R, st); if (p) openStall(p, true, st.faced[p]); return; }
    case 'close': leave(); st.open = null; st.hist = []; return;
    case 'view': leave(); st.view = a; st.hi = null; if (st.open) st.seen[a + st.open] = sig(R, st, st.open, a); return;
    case 'toprod': st.view = 'prod'; st.hi = null; { const p = R.pigs[st.open], t = p && taskOf(R, p); if (t) st.task = t.id; } return;
    case 'task': leave(); st.task = a; st.open = null; st.hist = []; st.sheet = null; return;
    case 'tasks': st.sheet = { t: 'tasks' }; return;
    case 'asks': st.sheet = { t: 'asks' }; return;
    case 'turn': st.flip = !st.flip; st.turned = true; return;
    case 'look': st.look = a; st.alley = alleyOf(R, a); return;                // bring a pen into view (the still frames on the sheets)
    case 'time': st.clock = T(a); return;                                       // the clock moves on (the flows)
    case 'heat': case 'ret': case 'preg': rec(st.open)[type] = { a, t: stamp(), days: 3 }; return;
    case 'pdays': { const r = rec(st.open); if (r.preg) r.preg.days = Math.max(1, Math.min(14, r.preg.days + (+a))); return; }
    case 'mate': rec(st.open)['m' + a] = { t: stamp(), semen: st.semen }; return;
    case 'undo': delete rec(st.open)[a]; return;
    case 'unjob': { const s = st.open, r = rec(s), ad = st.added[s] || [], i = ad.findIndex((j) => j.id === a);          // a record made here today is taken back
      if (i >= 0) { const j = ad[i]; ad.splice(i, 1); if (j.req) st.req.bf = Math.max(0, (st.req.bf || 0) - 1); } else if (r.w) delete r.w[a]; return; }
    case 'tick': { const r = rec(st.open); r.w = r.w || {}; if (r.w[a] && r.w[a].done) delete r.w[a]; else r.w[a] = { done: true, t: stamp() }; return; }
    case 'job': { const j = walkJobs(R, st, st.open).find((x) => x.id === a); if (!j || (j.k !== 'watch' && j.k !== 'feed')) return; st.sheet = { t: j.k, s: st.open, id: a, val: j.k === 'feed' ? { pick: '' } : {} }; return; }
    case 'semen': st.sheet = { t: 'semen', val: { pick: st.semen } }; return;
    case 'opt': { const sh = st.sheet; if (!sh) return; const i = a.indexOf('|'), k = a.slice(0, i), v = a.slice(i + 1);
      if (sh.t === 'semen') { sh.val.pick = v; return; }                                                                    // it changes every mating from here on, so it waits for its key
      if (sh.t === 'watch') { const r = rec(sh.s), t = stamp(); r.w = r.w || {}; r.w[sh.id] = v === 'Recovered' ? { done: true, t, desc: 'Recovered · ' + t, ans: 1 } : { desc: v + ' · ' + t, ans: 1 }; st.sheet = null; return; }   // her row says it
      if (sh.t === 'feed') { sh.val.pick = sh.val.pick === v ? '' : v; return; }
      sh.val[k] = v; if (k === 'med') sh.val.dose = MED[v] || sh.val.dose; return; }
    case 'step': { const sh = st.sheet; if (!sh) return; const [k, d] = a.split('|');
      const f = ACT(sh.act).fields.find((x) => x.id === k); sh.val[k] = Math.round(Math.max(f.min, Math.min(f.max, sh.val[k] + f.step * (+d))) * 10) / 10; return; }
    case 'key': { const sh = st.sheet; if (!sh || sh.t !== 'form') return; const f = ACT(sh.act).fields.find((x) => x.pad); if (!f) return; let v = sh.val[f.id];
      if (a === 'del') v = v.slice(0, -1); else if (a === '.') { if (f.dec && v && !v.includes('.')) v += '.'; } else if (v.includes('.') ? v.split('.')[1].length < f.dec : v.length < 3) v = (v === '0' ? '' : v) + a;
      sh.val[f.id] = v; return; }
    case 'sheetBack': st.sheet = st.sheet && st.sheet.from === 'actions' ? { t: 'actions', s: st.sheet.ss[0] } : null; return;   // Back = up a level
    case 'sheetX': if (st.sheet && st.sheet.t === 'finish') { leave(); again(); } st.sheet = null; return;   // the square button closes; not finishing offers the open pens again
    case 'phase': if (st.sheet) st.sheet.phase = a; return;                                                                       // a held frame of the hold (the sheets)
    case 'save': { const sh = st.sheet; if (!sh) return; if (sh.t === 'semen') { st.semen = sh.val.pick; st.sheet = null; return; } const t = stamp();
      if (sh.t === 'feed') { const v = sh.val; if (!v.pick) return; const r = rec(sh.s); r.w = r.w || {};                                   // reasons only; her row says it, so no notice
        r.w[sh.id] = { desc: 'Not changed · ' + v.pick.toLowerCase(), ex: 1 }; if (v.pick === 'Feeder broken') addJob(sh.s, { k: 'fault', title: 'Feeder broken', desc: 'Reported ' + t + ' · you' }); }
      if (sh.t === 'form') { const act = ACT(sh.act), v = sh.val, f0 = act.fields[0], val = fmtVal(f0, v[f0.id]); if (!formOk(act, v)) return;
        sh.ss.forEach((s) => { const r = rec(s);
          if (act.id === 'condition') addJob(s, { k: 'watch', title: v.what + ' · day 1', desc: v.care + ' · ' + t });
          else if (act.id === 'fault') addJob(s, { k: 'fault', title: v.dev + ' ' + v.how.toLowerCase(), desc: 'Reported ' + t + ' · you' });
          else if (act.id === 'note') addJob(s, { k: 'note', title: v.text, desc: 'You · ' + t, ini: 'Y' });
          else if (act.id === 'heatseen') r.heat = { a: v.a === 'In heat' ? 'in' : 'signs', t };
          else if (act.id === 'returned') r.ret = { a: v.a === 'Returned' ? 'returned' : 'signs', t };
          else if (act.id === 'feedadj') addJob(s, { k: 'watch', dev: 1, title: 'Feed ' + val + ' a day', desc: 'For ' + v.days.toLowerCase() + ' · set ' + t });       // a one-pig deviation is watched, never a step of the walk
          else addJob(s, { k: KIND[act.id] ? act.id : 'other', title: act.n + (f0.o ? ' · ' + val : ' ' + val), desc: 'You · ' + t, kf: act.f, ki: act.i, req: act.id === 'backfat' && R.reqs.length ? 1 : 0 }); });
        if (act.id === 'backfat' && R.reqs.length) st.req.bf = (st.req.bf || 0) + sh.ss.length;                                                             // a sample request fills itself as the readings come in
        const one = !st.pick && sh.ss.length === 1 && st.open === sh.ss[0] && made.length;
        const shown = one && (st.view === 'walk' || cardSeq(walkJobs(R, st, sh.ss[0])).slice(0, 2).some((j) => made.some((m) => m[1] === j.id)));   // in the walk it is a row with Undo; in Production it is named on the card's walk row unless two open jobs come before it                                         // the record shows on the open card: that is the confirmation
        if (!shown) say(f0.pad ? act.n + ' ' + val : act.n + ' recorded', made.length ? made.slice() : null, sh.ss.length > 1 ? sh.ss.length + ' pigs' : R.pigs[sh.ss[0]] ? last4(R.pigs[sh.ss[0]].tag) + ' · ' + sh.ss[0] : sh.ss[0]);
        if (st.pick && !st.pick.single) st.pick = null; if (st.pick && sh.req && st.req.bf >= R.reqs[0].n) st.pick = null; }
      st.sheet = null; return; }
    case 'finish': st.sheet = { t: 'finish' }; return;
    case 'finishGo': { const t = stamp(), key = finKey(R, st), task = curTask(R, st);
      if (st.view === 'prod') unmarked(R, st).forEach((s) => { rec(s)[prodState(R, st, s).job] = { a: 'no', t, by: 'finish' }; });
      leave(); st.fin[key] = t; st.sheet = null; st.open = null; st.hist = []; again();
      if (st.view === 'prod') { const nx = R.tasks.find((x) => !st.fin[x.id]), f = taskLeft(R, st, task); if (nx) { st.task = nx.id; if (f && f.n) say(task.name + ' ended', null, f.n + ' ' + f.w, 'flag'); else say(task.said); } } return; }   // the stamp says it; a notice only when another task takes over and the stamp is out of sight
    case 'actions': st.sheet = { t: 'actions', s: st.open }; return;
    case 'act': { const sh = st.sheet, act = ACT(a); if (sh && sh.s) st.sheet = { t: 'form', act: a, ss: [sh.s], val: defVals(act), from: 'actions' }; else { st.sheet = null; st.pick = { act: a, sel: [] }; st.open = null; } return; }
    case 'pickGo': if (st.pick && st.pick.sel.length) st.sheet = { t: 'form', act: st.pick.act, ss: st.pick.sel.slice(), val: defVals(ACT(st.pick.act)), from: 'pick' }; return;
    case 'pickX': st.pick = null; return;
    case 'req': st.view = 'walk'; st.open = null; st.sheet = null; st.pick = { act: 'backfat', single: true, req: true, sel: [] }; return;
    case 'ask': if (st.asks[a]) delete st.asks[a]; else st.asks[a] = stamp(); return;
    case 'chip': st.hi = st.hi === a ? null : a; return;
    case 'hush': return;                                                       // a tap on the notice puts it away
    case 'unsay': (st.tundo || []).forEach(([s, id]) => { const ad = st.added[s] || [], i = ad.findIndex((j) => j.id === id); if (i >= 0) { if (ad[i].req) st.req.bf = Math.max(0, (st.req.bf || 0) - 1); ad.splice(i, 1); } }); st.tundo = null; st.toast = null; return;   // the notice's Undo takes back the record it has just said
    case 'again': again(); { const nx = ahead(R, st); if (nx) openStall(nx[0], false, nx[1]); } return;                    // nothing ahead, round not finished: back to the first pen Finish would leave open
    case 'profile': say('Not in this prototype', null, 'Her profile', 'none'); return;
    case 'exit': if (st.opt.fin === 'leave' && !st.fin[finKey(R, st)]) st.sheet = { t: 'finish', leave: 1 }; else say('Not in this prototype', null, 'Home', 'none'); return;
  }
}

/* ---------- render: one function per part ---------- */
const tile = (i, f, cls, must) => `<span class="rm-tl${cls ? ' ' + cls : ''}"${f ? ` data-f="${f}"` : ''}${must ? ' data-must' : ''}>${ic(i, cls === 'lg' ? 22 : 18)}</span>`;   // must = solid: it has to be done
const chev = () => `<svg class="ch" width="14" height="14" viewBox="0 0 24 24" stroke-width="2.4" aria-hidden="true"><path d="${IC.right}"/></svg>`;
const urg = (j) => URG.indexOf(kindOf(j)) < 0 ? 9 : URG.indexOf(kindOf(j));
const cardSeq = (jobs) => jobs.slice().sort((x, y) => (x.done || KIND[kindOf(x)].rec ? 10 : 0) + urg(x) - (y.done || KIND[kindOf(y)].rec ? 10 : 0) - urg(y));   // the order a card names its walk jobs in: open before done or recorded, then by urgency
function Stall(R, st, s, side, nx) {                 // the stall is the same in every moment: tag, code, one status line; jobs clip on the gate. Moments only add a ring, a tint or a tick badge
  const p = R.pigs[s], view = st.view, ps = prodState(R, st, s), sel = st.open === s, picked = st.pick && st.pick.sel.includes(s);
  const rank = (j) => (j.done ? 10 : 0) + (!j.done && KIND[kindOf(j)].must ? -40 : 0) + (st.hi && kindOf(j) === st.hi ? -20 : 0) + urg(j), jobs = walkJobs(R, st, s).filter((j) => !(j.k === 'feed' && j.done && !j.ex)).sort((x, y) => rank(x) - rank(y));   // on the gate: what is open first; the kind chosen in the key before the rest
  let c = ps.c, words = ps.w, mark = markOf(ps), clips = '';
  if (view === 'walk' && p) { c = 'fact'; words = walkWords(R, st, s); mark = ''; }
  if (!p) { c = 'empty'; mark = ''; }
  const oth = view === 'prod' && p && (c === 'due' || c === 'late') && R.tasks.length > 1 && taskOf(R, p) !== curTask(R, st);   // two batches: only the task in hand fills its pens; the other task's due pens keep their words and wait their turn
  if (view === 'walk' && jobs.length) {
    const cut = jobs.length > C.MAX_CLIPS, both = cut && !jobs[1].done && (!!KIND[kindOf(jobs[1])].must || kindOf(jobs[1]) === st.hi), shown = cut && !both ? jobs.slice(0, C.MAX_CLIPS - 1) : jobs.slice(0, C.MAX_CLIPS);   // what must be done is never behind +N: it shows first, and two of them take both places
    clips = shown.map((j) => { const K = KIND[kindOf(j)]; return j.done || K.rec ? `<span data-f="done">${ic('tick', 16, 2.6)}</span>` : `<span data-f="${K.f}"${K.must ? ' data-must' : ''}>${ic(K.i, 19, 2)}</span>`; }).join('') + (cut && !both ? `<span data-f="more">+${jobs.length - shown.length}</span>` : '');   // solid = must be done; pale = to know about; a tick = done or recorded today; +N = the quiet rest
  }
  const hi = view === 'walk' && st.hi && jobs.some((j) => kindOf(j) === st.hi && !j.done);
  const name = (p ? last4(p.tag) + ', ' : '') + s + ', ' + words + (view === 'walk' && jobs.length ? ', ' + jobs.map((j) => j.title).join(', ') : '') + (picked ? ', selected' : '') + (nx === s ? ', next' : '');
  return `<button class="rm-st${side === 'r' ? ' r' : ''}" data-act="stall" data-a="${s}" data-c="${c}"${oth ? ' data-oth' : ''}${sel ? ' data-sel' : ''}${picked ? ' data-pick' : ''}${nx === s && !sel ? ' data-next' : ''}${hi ? ` data-hi="${KIND[st.hi].f}"` : ''}${view === 'walk' ? ' data-gut' : ''}${clips ? ' data-clips' : ''} aria-label="${name}">`
    + `<span class="rm-st-id">${picked ? `<span class="rm-pk">${ic('tick', 14, 3.2)}</span>` : ''}${p ? `<b>${last4(p.tag)}</b>` : ''}<i>${s}</i></span><span class="rm-st-ln">${mark}<span>${words}</span></span>${clips ? `<span class="rm-cl">${clips}</span>` : ''}</button>`;
}
function MapHTML(R, st) {                            // one free map of the whole room: it pans both ways, and the stepper pans it. At rest the pen the main key goes to is ringed
  const L = lay(R, st.flip), door = (cls, i, name) => `<div class="rm-door ${cls}"><i></i><b>${ic(i, 15, 2)}${name}</b><i></i></div>`, nx = !st.open && !st.pick && !st.opt.bar ? restStop(R, st) : null;
  return `<div class="rm-room">` + L.cols.map((c) => `<div class="rm-al" data-ai="${c.ai}">${door('far', 'aUp', L.far)}<div class="rm-pairs">${L.rows.map((n) => `<div class="rm-pair" data-n="${n}">${Stall(R, st, c.left + pad(n), 'l', nx)}${Stall(R, st, c.right + pad(n), 'r', nx)}</div>`).join('')}</div>${door('near', 'door', L.near)}</div>`).join('') + `</div>`;
}
function Header(R, st) {                             // the place, and one line: which alley of how many, and the door ahead. A turn shows in it
  const L = lay(R, st.flip), n = R.alleys.length;
  return `<div class="rm-hd-r"><button class="rm-sq" data-act="exit" aria-label="Leave the room">${ic('left', 20, 1.8)}</button><div class="rm-ti"><h1>${R.name}</h1><p${st.turned ? ' data-turned role="status"' : ''}>${st.turned ? ic('uturn', 15, 2.4) : ''}<span>${st.turned ? `Turned round · facing ${L.far}` : n > 1 ? `Alley <b data-al>${st.alley + 1}</b> of ${n} · facing ${L.far}` : `Facing ${L.far}`}</span></p></div><button class="rm-sq" data-act="turn" aria-label="Turn the map round">${ic('uturn', 20, 1.8)}</button></div>`;
}
function NextKey(R, st) {                            // the key that moves on. It records nothing. With nothing ahead it is where the round is finished.
  const cur = st.open, im = cur ? implicit(R, st, cur) : null, nx = nextStop(R, st), fin = st.fin[finKey(R, st)];
  if (!nx && !im) return fin || st.opt.fin === 'leave' ? `<button class="rm-key" disabled aria-label="No pig ahead">${ic('up', 26, 2)}</button>` : `<button class="rm-key go" data-act="finish">${ic('flag', 22, 2)}<span>Finish</span></button>`;
  const cap = im ? im.cap : nx && alleyOf(R, nx) !== st.alley ? 'Alley ' + (alleyOf(R, nx) + 1) : '';
  return `<button class="rm-key" data-act="next" aria-label="${im ? im.cap + ', then the next pig' : 'Next pig' + (cap ? ', ' + cap.toLowerCase() : '')}">${ic('up', 26, 2)}${cap ? `<span>${cap}</span>` : ''}</button>`;
}
const tickMark = () => `<span class="rm-tk"><i>${ic('tick', 18, 2.8)}</i></span>`;
function jobRow(R, st, s, j) {                       // one job of the walk, in one of three shapes: a tick-off (round tick; once done: tick tile, when, Undo), a row that opens a sheet (chevron), a record made today (tick tile, when, Undo)
  const k = kindOf(j), K = KIND[k], verb = k === 'fault' ? 'Fixed' : k === 'dose' ? 'Given' : 'Done', must = K.must && !j.done;
  const doneT = `<span class="rm-tl" data-f="done">${ic('tick', 18, 2.4)}</span>`, und = (act, w) => `<button class="rm-und" data-act="${act}" data-a="${j.id}">${w || 'Undo'}</button>`;
  const cp = (title, desc, cls) => `<span class="rm-cp"><b${cls ? ` class="${cls}"` : ''}>${title}</b><span>${desc}</span></span>`;
  if (j.k === 'feed' && !j.ex) { const [per, was] = j.desc.split(' · '), [cnt, amt] = per.split(' × '), day = j.title.replace('Feed ', '');      // a planned feed change: the amount for each feed leads, then how many feeds; nothing to tick; one key for when it could not be done, gone once Finish has confirmed it
    return `<div class="rm-rw">${j.done ? doneT : tile(K.i, K.f)}${cp('Feed ' + amt + ' × ' + cnt, day + ' · ' + (j.done ? 'confirmed ' + j.t : was))}${j.done ? '' : und('job', 'Couldn’t')}</div>`; }
  if (K.ends) return j.done ? `<div class="rm-rw">${doneT}${cp(j.title, verb + ' ' + j.t, k === 'note' ? 'w v' : '')}${und('tick')}</div>`
    : `<button class="rm-rw" data-act="tick" data-a="${j.id}" aria-pressed="false" aria-label="${j.title}. ${verb}">${j.ini ? `<span class="rm-tl av">${j.ini}</span>` : tile(K.i, K.f, '', must)}${cp(j.title, j.desc, k === 'note' ? 'w v' : '')}${tickMark()}</button>`;
  if (K.rec || (j.done && j.ans)) return `<div class="rm-rw">${doneT}${cp(j.title, j.desc)}${und('unjob')}</div>`;                       // a record made here today, or a watch that ended today
  if (j.ex || j.ans) return `<div class="rm-rw">${tile(K.i, K.f)}${cp(j.title, j.desc)}${und('unjob')}</div>`;                                 // answered today; the watch goes on
  return `<button class="rm-rw" data-act="job" data-a="${j.id}">${tile(K.i, K.f)}${cp(j.title, j.desc)}${chev()}</button>`;                   // › goes into a sheet
}
const got = (title, desc, key, kind) => `<div class="rm-rw"><span class="rm-tl" data-f="${kind || 'done'}">${kind === 'no' ? noX(20) : ic(kind === 'later' ? 'clock' : 'tick', 18, 2.4)}</span><span class="rm-cp"><b>${title}</b><span>${desc}</span></span><button class="rm-und" data-act="undo" data-a="${key}">Undo</button></div>`;   // every recorded answer reads the same: what, when, Undo. A tick is a good result, a cross a no, a clock an answer that waits
const stepKeys = (act, a, val, less, more, off) => `<div class="rm-stp"><button data-act="${act}" data-a="${a}-1" aria-label="${less}"${off ? ' disabled' : ''}>${ic('minus', 20, 2.2)}</button><b>${val}</b><button data-act="${act}" data-a="${a}1" aria-label="${more}"${off ? ' disabled' : ''}>${ic('plus', 20, 2.2)}</button></div>`;
function ProdBlock(R, st, s, ps) {
  const p = R.pigs[s], atFin = (w, x) => x && x.a === 'no' && x.by === 'finish' ? `<div class="rm-rows"><div class="rm-rw">${tile('clock', '')}<span class="rm-cp"><b class="v">${w}</b><span>${x.t} · at Finish</span></span></div></div>` : '';   // what Finish recorded for her shows on her card
  const out = `<div class="rm-rw">${tile('clock', '')}<span class="rm-cp"><b class="v">Rebreed queued</b><span>Out of batch ${p.batch}</span></span></div>`;   // a no has a next step (the old flow: out of batch, rebreed queued)
  const r = rget(st, s), an = (act, a, label, i) => `<button class="rm-an" data-act="${act}" data-a="${a}">${i === 'no' ? noX(22) : i ? ic(i, 20, i === 'tick' ? 2.4 : 1.8, i === 'Heat' && a !== 'signs') : ''}${label}</button>`;
  const sem = `<button class="rm-rw" data-act="semen">${tile('Drop', '')}<span class="rm-cp"><b>${st.semen}</b><span>Semen · ${R.semen.find((x) => x.id === st.semen).doses} doses in the cooler</span></span>${chev()}</button>`;
  if (ps.job === 'heat') return r.heat && r.heat.a === 'signs' ? `<div class="rm-rows">${got('Signs', r.heat.t, 'heat', 'later')}</div>` : atFin('Not in heat', r.heat) + `<div class="rm-ans">${an('heat', 'in', 'In heat', 'Heat')}${an('heat', 'signs', 'Signs', 'Heat')}</div>`;
  if (ps.job === 'mate') return `<div class="rm-rows">${ps.n === 1 && r.heat ? got('In heat', r.heat.t, 'heat') : ''}${sem}</div><button class="rm-btn${ps.c === 'wait' ? ' s' : ''}" data-act="mate" data-a="${ps.n}">Record mating ${ps.n}${ps.c === 'wait' ? ' early' : ''}</button>`;   // a mating that is not due yet can be recorded: the key says it is early
  if (ps.job === 'mated') { const m = r['m' + ps.n]; return `<div class="rm-rows">${got('Mating ' + ps.n, m.t + ' · ' + m.semen, 'm' + ps.n)}${ps.c === 'wait' ? `<div class="rm-rw">${tile('clock', '')}<span class="rm-cp"><b class="v">Mating ${ps.n + 1}</b><span>Tomorrow ${m.t}</span></span></div>` : ''}</div>`; }
  if (ps.job === 'ret') return r.ret && r.ret.a !== 'no' ? `<div class="rm-rows">${r.ret.a === 'returned' ? got('Returned to heat', r.ret.t, 'ret', 'no') + out : got('Signs', r.ret.t, 'ret', 'later')}</div>` : atFin('Not returned', r.ret) + `<div class="rm-ans">${an('ret', 'returned', 'In heat', 'Heat')}${an('ret', 'signs', 'Signs', 'Heat')}</div>`;
  if (ps.job === 'preg') { const g = r.preg;
    if (!g) return `<div class="rm-ans three">${an('preg', 'yes', 'Pregnant', 'tick')}${an('preg', 'no', 'Not pregnant', 'no')}${an('preg', 'recheck', 'Recheck', 'clock')}</div>`;
    return `<div class="rm-rows">${g.a === 'yes' ? got('Pregnant', g.t, 'preg') : g.a === 'no' ? got('Not pregnant', g.t, 'preg', 'no') + out : got('Recheck', g.t, 'preg', 'later')}${g.a === 'recheck' ? `<div class="rm-rw">${tile('clock', '')}<span class="rm-cp"><b class="v">Check again in</b></span>${stepKeys('pdays', '', g.days + ' d', 'One day less', 'One day more')}</div>` : ''}</div>`; }
  return '';
}
function PenCard(R, st, s) {
  const p = R.pigs[s], ps = prodState(R, st, s), jobs = walkJobs(R, st, s).sort((x, y) => urg(x) - urg(y)), prod = st.view === 'prod', t = p && taskOf(R, p);   // rows keep their place when one is ticked
  const facts = p ? `<span>${R.tasks.length > 1 ? 'Batch ' + p.batch + ' · ' : ''}Parity ${p.parity}${prod ? ' · ' + p.facts : ''}</span>${p.last ? `<small>${p.last}</small>` : ''}` : '<span>No pig in this stall</span>';   // one line of facts; what happened last sits under it
  const block = p && prod ? ProdBlock(R, st, s, ps) : '';
  const seq = cardSeq(jobs), lead = seq[0], LK = lead && KIND[kindOf(lead)];
  const also = prod && lead ? `<div class="rm-rows al"><button class="rm-rw" data-act="view" data-a="walk" aria-label="${seq.map((j) => j.title).join(', ')}. Show in the room walk">${lead.done || LK.rec ? `<span class="rm-tl" data-f="done">${ic('tick', 18, 2.4)}</span>` : tile(LK.i, LK.f, '', LK.must)}<span class="rm-cp"><b>${seq.slice(0, 2).map(chipWord).join(' · ') + (seq.length > 2 ? ' +' + (seq.length - 2) : '')}</b><span>Room walk</span></span>${chev()}</button></div>` : '';   // Production: what the walk carries on this pen is one row under her job, the mirror of the walk card's Production row; a tap shows it in the walk
  const prow = p && !prod && t ? `<button class="rm-rw" data-act="toprod">${tile(ps.job === 'mate' || ps.job === 'mated' ? 'Tube' : t.ic, ps.c === 'due' || ps.c === 'late' ? 'prod' : '')}<span class="rm-cp"><b>${ps.w}</b><span>Production</span></span>${chev()}</button>` : '';
  const rows = prod ? '' : jobs.map((j) => jobRow(R, st, s, j)).join('') + prow;   // the walk's jobs by urgency; production is the last row, a way into the other view
  const none = p && !block && !rows && !also ? `<p class="rm-note">Nothing planned here</p>` : '';
  const status = p ? (prod ? markOf(ps) + ps.w : walkWords(R, st, s)) : 'Empty';
  const idb = `<b>${p ? last4(p.tag) : s}${p ? `<i>${s}</i>` : ''}</b>`, sline = `<span data-c="${prod ? ps.c : 'fact'}">${status}</span>`;
  const mid = p ? `<button class="rm-mid" data-act="profile" aria-label="${last4(p.tag)}, ${s}, open her profile">${idb}${sline}</button>` : `<div class="rm-mid">${idb}${sline}</div>`;
  const tools = `<button class="rm-sq" data-act="actions" aria-label="Actions for this ${p ? 'pig' : 'stall'}">${ic('dots', 22, 2.6)}</button><button class="rm-sq" data-act="close" aria-label="Close">${ic('close', 20, 1.8)}</button>`;
  const body = block + (rows ? `<div class="rm-rows">${rows}</div>` : '') + also + none;
  if (st.opt.rail === 'head')                          // options sheet only (stepping, option A): Astra's small arrows by the tag, nothing at the bottom
    return `<div class="rm-top"><button class="rm-sm" data-act="back"${st.hist.length ? '' : ' disabled'} aria-label="Previous pig">${ic('left', 18, 2)}</button><div class="rm-mid">${idb}${sline}</div><button class="rm-sm" data-act="next" aria-label="Next pig">${ic('right', 18, 2)}</button><button class="rm-sq" data-act="close" aria-label="Close">${ic('close', 20, 1.8)}</button></div><div class="rm-facts">${facts}</div>${body}`;
  return `<div class="rm-top pc"><div class="rm-facts">${facts}</div>${tools}</div>${body}`
    + `<div class="rm-rail"><button class="rm-key" data-act="back"${st.hist.length || behind(R, st) ? '' : ' disabled'} aria-label="Previous pig">${ic('down', 26, 2)}</button>${mid}${NextKey(R, st)}</div>`;
}
/* the room bar at rest: the job in hand, three named keys that never move, one main key */
const key3 = (act, a, i, label, cls) => `<button class="rm-k${cls ? ' ' + cls : ''}" data-act="${act}"${a ? ` data-a="${a}"` : ''}>${ic(i, 20, i === 'dots' ? 2.8 : 1.9)}<span>${label}</span></button>`;
function JobHead(R, st) {                            // the old Job header: tile, name, one description (batch and day), and one figure: what is left, or when the next thing is
  if (st.view === 'walk') { const open = R.reqs.filter((q) => (st.req[q.id] || 0) < q.n).length + R.asks.filter((q) => !st.asks[q.id]).length, any = R.reqs.length + R.asks.length;
    return `<div class="rm-job">${tile('Walk', '', 'lg')}<span class="rm-cp"><b>Room walk</b></span>${any ? `<button class="rm-pill" data-act="asks"${open ? '' : ' data-done'}>${open ? open + (open === 1 ? ' ask' : ' asks') : 'Asks done'}${chev()}</button>` : ''}</div>`; }   // what has no pen (a sample, a manager's ask) is one key, never rows in the bar
  const t = curTask(R, st), many = R.tasks.length > 1, f = taskLeft(R, st, t), clear = st.fin[t.id] && !(f && f.n);
  const inner = `${clear ? `<span class="rm-tl lg" data-f="done">${ic('tick', 22, 2.4)}</span>` : tile(t.ic, 'prod', 'lg')}<span class="rm-cp"><b>${t.name}${many ? ic('swap', 18, 2.2) : ''}</b><span>Batch ${t.batch} · ${t.day}</span></span>${f ? `<span class="rm-fig"><b>${f.n || f.at}</b><span>${f.w}</span></span>` : ''}`;   // two batches: a picker mark after the name; the figure keeps its place
  return many ? `<button class="rm-job" data-act="tasks" aria-label="${t.name}, batch ${t.batch}${f ? ', ' + (f.n || f.at) + ' ' + f.w : ''}. Change task">${inner}</button>` : `<div class="rm-job">${inner}</div>`;   // two batches: the header opens into the room's tasks
}
function KeyRow(R, st) {                             // the walk's key: one chip per kind of job on the pens, on one row that scrolls sideways. A chip only highlights its pens
  const kinds = {}; everyStall(R, st).forEach((s) => walkJobs(R, st, s).forEach((j) => { const k = kindOf(j); if (KIND[k].rec || j.done || (j.ex && !j.as)) return; kinds[k] = (kinds[k] || 0) + 1; }));
  const chips = URG.filter((k) => kinds[k]).map((k) => `<button class="rm-ch" data-f="${KIND[k].f}" data-act="chip" data-a="${k}" aria-pressed="${st.hi === k}" aria-label="${KIND[k].n}, ${kinds[k]}">${tile(KIND[k].i, KIND[k].f, '', KIND[k].must)}<i>${kinds[k]}</i><span>${KIND[k].n}</span></button>`).join('');
  return chips ? `<div class="rm-kr" role="group" aria-label="On the pens">${chips}</div>` : '';
}
function RoomBar(R, st) {
  const prod = st.view === 'prod', key = finKey(R, st), fin = st.fin[key], ah = nextStop(R, st), re = ah ? null : (reoffer(R, st) || [null])[0], nx = ah || re, began = st.began[key] || fin, word = fin || re ? 'Go to' : began ? 'Continue at' : 'Start at';
  const must = prod ? everyStall(R, st).reduce((n, s) => n + walkJobs(R, st, s).filter((j) => !j.done && KIND[kindOf(j)].must).length, 0) : 0;   // what the walk holds that must be done today
  const toWalk = prod && !nx && must > 0;              // nothing ahead in this round and the walk still holds what must be done: the main key goes there, and Finish waits
  const sw = prod ? `<button class="rm-k${must && !toWalk ? ' two' : ''}" data-act="view" data-a="walk" aria-label="Room walk${must ? ', ' + must + ' to do' : ''}">${ic('Walk', 20, 1.9)}<span>Room walk${must && !toWalk ? `<small>${must} to do</small>` : ''}</span></button>` : key3('view', 'prod', 'Tasks', 'Production');   // the key that leads to the walk says, in words, what waits there
  if (st.opt.bar === 'astra')                          // options sheet only: Astra's row. The view, add, Finish; a pen is opened from the map
    return JobHead(R, st) + `<div class="rm-keys astra">${sw}<button class="rm-plus" data-act="actions" aria-label="Actions">${ic('plus', 24, 2)}</button>${key3('finish', '', 'flag', 'Finish')}</div>`;
  const finK = fin ? `<div class="rm-stamp"${nx ? ' data-open' : ''}>${nx ? ic('flag', 16, 2) : ic('tick', 16, 2.8)}<span>${prod ? 'Round' : 'Walk'} ${nx ? 'ended' : 'finished'}</span><b>${fin}</b></div>` : st.opt.fin === 'leave' ? '<span></span>' : key3('finish', '', 'flag', prod ? 'Finish' : 'Finish walk', nx || toWalk ? '' : 'go');   // Finish has one place. Dark only when there is nothing left to go to. Afterwards the stamp: finished with a tick when nothing is left, ended with a flag when something is
  const go = nx ? `<button class="rm-go" data-act="${re ? 'again' : 'next'}" aria-label="${word} ${nx}${R.pigs[nx] ? ', ' + last4(R.pigs[nx].tag) : ''}"><span>${word} ${nx}</span>${ic('aRight', 22, 2)}</button>`
    : toWalk ? `<button class="rm-go" data-act="view" data-a="walk" aria-label="Room walk, ${must} to do"><span>Room walk · ${must} to do</span>${ic('aRight', 22, 2)}</button>` : '';   // the main key: under the thumb, where the stepper's Next will be. It always goes to the next thing
  return JobHead(R, st) + (prod ? '' : KeyRow(R, st)) + `<div class="rm-keys">${sw}${key3('actions', '', 'dots', 'Actions')}${finK}</div>` + go;
}
function PickCard(R, st) { const p = st.pick, a = ACT(p.act), n = p.sel.length;                      // the card that asks for pigs: the action's name, the count, an arrow next to the text; the whole card is the way in
  const copy = `${tile(a.i, a.f, 'lg')}<span class="rm-cp"><b>${p.req ? 'Backfat sample' : a.n}</b><span>${p.single ? (st.req.bf || 0) + ' of ' + R.reqs[0].n + ' · select a pig' : n ? n + ' selected' : 'Select ' + (a.pen ? 'pens' : 'pigs')}</span></span>`;
  return `<div class="rm-pick">${p.single ? `<div class="rm-in">${copy}</div>` : `<button class="rm-in" data-act="pickGo"${n ? '' : ' disabled'} aria-label="${a.n}, ${n} selected. Continue">${copy}<svg class="ch" width="24" height="24" viewBox="0 0 24 24" stroke-width="2.4" aria-hidden="true"><path d="${IC.right}"/></svg></button>`}<button class="rm-sq" data-act="pickX" aria-label="Stop selecting">${ic('close', 20, 1.8)}</button></div>`; }
const radio = (k, v, on, desc) => `<button class="rm-rw" role="radio" aria-checked="${!!on}" data-act="opt" data-a="${k}|${v}"><span class="rm-cp"><b class="v">${v}</b>${desc ? `<span>${desc}</span>` : ''}</span><span class="rm-rd"></span></button>`;   // a choice that waits for Record
const pickRow = (k, v, on, desc, now) => `<button class="rm-rw" data-act="opt" data-a="${k}|${v}"${on ? ' aria-current="true"' : ''}><span class="rm-cp"><b class="v">${v}</b>${desc ? `<span>${desc}</span>` : ''}</span>${on ? `<span class="rm-now">${now}</span>` : ''}</button>`;                   // a choice that commits by itself: a plain row, never a radio
const stepper = (k, label, sub, val, off) => `<div class="rm-fld"${off ? ' data-off' : ''}><b>${label}${sub ? `<small>${sub}</small>` : ''}</b>${stepKeys('step', k + '|', val, 'Less', 'More', off)}</div>`;
const padField = (f, v, name) => `<div class="rm-card rm-num"><div class="rm-val"${v ? '' : ' data-empty'}><small>${(f.l !== name ? f.l : '') + (f.s ? (f.l !== name ? ' · ' : '') + f.s : '')}</small><b>${v || '–'}<i>${f.u}</i></b></div><div class="rm-pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', f.dec ? '.' : '', '0', 'del'].map((k) => k === '' ? '<span></span>' : `<button data-act="key" data-a="${k}"${k === 'del' ? ' aria-label="Delete"' : k === '.' ? ' aria-label="Point"' : ''}>${k === 'del' ? ic('bksp', 24, 1.8) : k}</button>`).join('')}</div></div>`;   // a measurement is typed, never stepped, and opens empty
const sheetWrap = (title, line, body, foot) => `<div class="rm-grab"></div><div class="rm-shh"><h2>${title}</h2>${line ? `<p>${line}</p>` : ''}<button class="rm-sq" data-act="sheetX" aria-label="Close">${ic('close', 20, 1.8)}</button></div><div class="rm-shb">${body}</div><div class="rm-shf${foot ? '' : ' none'}">${foot}</div>`;
const backBtn = () => `<button class="rm-btn s" data-act="sheetBack">${ic('left', 16, 2)}Back</button>`;
const holdBtn = (act, label, phase) => `<button class="rm-btn rm-hold" data-hold="${act}"${phase ? ` data-phase="${phase}"` : ''}><i></i><span>${label}</span><small>${phase === 'armed' ? 'PRESS AGAIN TO FINISH' : 'HOLD TO FINISH'}</small></button>`;   // the house hold-to-commit: 850 ms, release cancels
function SheetHTML(R, st) {
  const sh = st.sheet, who = (s) => (R.pigs[s] ? last4(R.pigs[s].tag) + ' · ' : '') + s;
  if (sh.t === 'finish') { const L = finishLists(R, st), walk = st.view === 'walk', t = curTask(R, st);                    // the question, what Finish will record, what stays open; a hold when it records, a plain key when it records nothing
    const bang = '<svg width="18" height="18" viewBox="0 0 14 14" stroke-width="2.4" aria-hidden="true"><path d="M7 2.5v6M7 11.5h.01"/></svg>';
    const row = (x) => `<div class="rm-rw"${x.warn ? ' data-warn' : ''}>${x.warn ? `<span class="rm-tl" data-f="late">${bang}</span>` : x.ini ? `<span class="rm-tl av">${x.ini}</span>` : tile(x.i, x.f, '', x.must)}<span class="rm-cp"><b${x.free ? ' class="w v"' : ''}>${x.title}</b>${x.desc ? `<span>${x.desc}</span>` : ''}</span></div>`;
    const grp = (label, list) => list.length ? `<div><p class="rm-gl">${label}</p><div class="rm-card">${list.map(row).join('')}</div></div>` : '';
    const foot = sh.leave ? holdBtn('finishGo', 'Finish and leave', sh.phase) : L.verb ? holdBtn('finishGo', L.verb, sh.phase) : `<button class="rm-btn" data-act="finishGo">${L.left ? 'Finish with ' + L.left + ' open' : 'Finish'}</button>`;
    return sheetWrap(sh.leave ? 'Leave ' + R.name + '?' : walk ? 'Finish the room walk?' : t.ask, '', grp('Finishing will record', L.records) + grp('Stays open', L.open), foot); }
  if (sh.t === 'tasks') { const cur = curTask(R, st), trow = (t) => { const f = taskLeft(R, st, t), fin = st.fin[t.id], on = t === cur;                    // the room's production tasks, one per batch: the one in hand in its own group, a tap on another takes it in hand
      return `<button class="rm-rw" data-act="task" data-a="${t.id}"${on ? ' aria-current="true"' : ''}>${fin && !(f && f.n) ? `<span class="rm-tl" data-f="done">${ic('tick', 18, 2.4)}</span>` : tile(t.ic, 'prod')}<span class="rm-cp"><b>${t.name}</b><span>Batch ${t.batch} · ${t.day}</span></span><span class="rm-side">${f ? (f.n || f.at) + ' ' + f.w : fin ? 'Finished ' + fin : ''}</span>${on ? '' : chev()}</button>`; };
    return sheetWrap('Tasks', R.name, `<div><p class="rm-gl">In hand</p><div class="rm-card">${trow(cur)}</div></div><div><p class="rm-gl">Also in this room</p><div class="rm-card">${R.tasks.filter((t) => t !== cur).map(trow).join('')}</div></div>`, ''); }
  if (sh.t === 'asks') return sheetWrap('Asks', R.name, `<div class="rm-card">${R.reqs.map((q) => `<button class="rm-rw" data-act="req">${tile('Ruler', 'measure')}<span class="rm-cp"><b>${q.name}</b><span>Batch ${q.batch} · ${q.desc}</span></span><span class="rm-side">${st.req[q.id] || 0} of ${q.n}</span>${chev()}</button>`).join('')
    + R.asks.map((q) => st.asks[q.id] ? `<div class="rm-rw"><span class="rm-tl" data-f="done">${ic('tick', 18, 2.4)}</span><span class="rm-cp"><b class="w v">${q.text}</b><span>${q.who} · ${q.when} · done ${st.asks[q.id]}</span></span><button class="rm-und" data-act="ask" data-a="${q.id}">Undo</button></div>`
      : `<button class="rm-rw" data-act="ask" data-a="${q.id}" aria-pressed="false" aria-label="${q.text} Done"><span class="rm-tl av">${q.ini}</span><span class="rm-cp"><b class="w v">${q.text}</b><span>${q.who} · ${q.when}</span></span>${tickMark()}</button>`).join('')}</div>`, '');   // what has no pen: a counted sample goes to a pig; an ask is ticked off
  if (sh.t === 'semen') { const same = sh.val.pick === st.semen;                    // it changes every mating from here on: a choice that waits, and a key that says what it changes to
    return sheetWrap('Semen', 'For the matings from here on', `<div class="rm-card" role="radiogroup">${R.semen.map((x) => radio('semen', x.id, x.id === sh.val.pick, x.doses + ' doses in the cooler' + (x.id === st.semen ? ' · in use' : ''))).join('')}</div>`, `<button class="rm-btn" data-act="save"${same ? ' disabled' : ''}>${same ? 'Change' : 'Change to ' + sh.val.pick}</button>`); }
  if (sh.t === 'watch') { const j = walkJobs(R, st, sh.s).find((x) => x.id === sh.id), an = (v) => `<button class="rm-an" data-act="opt" data-a="how|${v}">${v}</button>`;                    // answers are keys, like the answers in the pen card: a tap records, the row then offers Undo
    return sheetWrap(j.title, who(sh.s), `<div><p class="rm-gl">How is she today</p><div class="rm-ans three">${['No change', 'Better', 'Worse'].map(an).join('')}</div></div><div><p class="rm-gl">Ends the watch</p><div class="rm-ans">${an('Recovered')}</div></div>`, ''); }
  if (sh.t === 'feed') { const j = (R.walk[sh.s] || []).find((x) => x.id === sh.id), v = sh.val;   // feed is confirmed by exception: this sheet is only for when it could not be done. Reasons only; another amount is the Adjust feed action
    return sheetWrap('Couldn’t change feed', who(sh.s) + ' · plan ' + j.to + ' kg a day', `<div class="rm-card" role="radiogroup">${['Feeder broken', 'Feed ran out', 'Other reason'].map((x) => radio('pick', x, v.pick === x)).join('')}</div>`, `<button class="rm-btn" data-act="save"${v.pick ? '' : ' disabled'}>Record</button>`); }
  if (sh.t === 'actions') { const p = sh.s ? R.pigs[sh.s] : null, ok = (a) => sh.s ? (p ? (!a.fits || a.fits(p)) : !!a.pen) : (!a.fits || Object.values(R.pigs).some(a.fits));
    const grid = (list) => `<div class="rm-card"><div class="rm-grid">${list.map((a) => `<button class="rm-act" data-act="act" data-a="${a.id}"${ok(a) ? '' : ' disabled'}>${tile(a.i, a.f)}<span>${a.n}</span></button>`).join('')}</div></div>`;
    return sheetWrap('Actions', sh.s ? who(sh.s) : R.name, `<div>${grid(ACTS.filter((a) => !a.stage))}</div>${sh.s && !p ? '' : `<div><p class="rm-gl">${R.stage}</p>${grid(ACTS.filter((a) => a.stage))}</div>`}`, ''); }   // a stall with no pig has no stage
  if (sh.t === 'form') { const a = ACT(sh.act), name = sh.req ? 'Backfat sample' : a.n, many = sh.ss.length > 1;
    const body = a.fields.map((f) => f.o ? `<div><p class="rm-gl">${f.l}</p><div class="rm-card" role="radiogroup">${f.o.map((v) => radio(f.id, v, sh.val[f.id] === v)).join('')}</div></div>` : f.pad ? padField(f, sh.val[f.id], a.n) : `<div class="rm-card">${f.after && !sh.val[f.after] ? stepper(f.id, f.l, '', '– ' + f.u, 1) : stepper(f.id, f.l, f.s || (many && f.after ? 'Each pig' : ''), fmtVal(f, sh.val[f.id]))}</div>`).join('');   // a field that follows another (a dose after its medicine) shows once the first is chosen
    const subj = many ? sh.ss.length + ' pigs · ' + listStalls(sh.ss.map((s) => R.pigs[s] ? last4(R.pigs[s].tag) : s)) : who(sh.ss[0]);
    return sheetWrap(name, subj, body, (sh.from ? backBtn() : '') + `<button class="rm-btn" data-act="save"${formOk(a, sh.val) ? '' : ' disabled'}>Record</button>`); }
  return '';
}
const PanelHTML = (R, st) => st.pick ? PickCard(R, st) : st.open ? PenCard(R, st, st.open) : RoomBar(R, st);
function PhoneHTML(R, st) {
  const under = st.sheet && st.sheet.t !== 'actions' ? ' inert' : '';      // a sheet with a scrim is modal: what is under it is out of reach
  return `<div class="rm-sb"><b>${HM(st.clock)}</b><span><svg width="17" height="11" viewBox="0 0 17 11" class="f"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.7" y="5" width="3" height="6" rx="1"/><rect x="9.4" y="2.5" width="3" height="8.5" rx="1"/><rect x="14" y="0" width="3" height="11" rx="1"/></svg><svg width="24" height="11" viewBox="0 0 24 11"><rect x=".5" y=".5" width="20" height="10" rx="3" stroke-width="1" opacity=".4"/><rect x="2" y="2" width="17" height="7" rx="1.6" fill="currentColor" stroke="none"/></svg></span></div>`
    + `<header class="rm-hd"${under}>${Header(R, st)}</header><div class="rm-map"${under}${st.open && !st.pick ? ' data-act="close"' : ''}>${MapHTML(R, st)}</div>`
    + (st.toast ? `<div class="rm-toast" role="status" data-act="hush"${st.tundo ? ' data-undo' : ''}>${st.ticon === 'none' ? '' : `<span class="rm-tg" data-i="${st.ticon}">${ic(st.ticon, 16, 2.8)}</span>`}<span class="rm-tt"><b>${st.toast}</b>${st.tsub ? `<span>${st.tsub}</span>` : ''}</span>${st.tundo ? '<button class="rm-tu" data-act="unsay">Undo</button>' : ''}</div>` : '')   // one notice, the house toast: a box floating above the panel, only when what was done is not visible where the worker lands. Undo is a full key
    + `<section class="rm-pn"${st.sheet ? ' data-under inert' : ''} aria-label="${st.pick ? 'Select' : st.open ? 'Pen' : 'Room'}">${PanelHTML(R, st)}</section>`
    + (st.sheet ? `${st.sheet.t === 'actions' ? '' : '<div class="rm-scrim" data-act="sheetX"></div>'}<section class="rm-sh" data-t="${st.sheet.t}" role="dialog" aria-label="${st.sheet.t}">${SheetHTML(R, st)}</section>` : '');
}

function fadeRow(kr, x) {                             // one side-scrolling row of chips: it keeps its place, brings the chosen chip into view, and fades where it goes on
  if (x !== undefined) { kr.scrollLeft = x; const on = kr.querySelector('[aria-pressed="true"]'); if (on) { if (on.offsetLeft + on.offsetWidth > kr.scrollLeft + kr.clientWidth - 16) kr.scrollLeft = on.offsetLeft + on.offsetWidth - kr.clientWidth + 16; if (on.offsetLeft < kr.scrollLeft + 16) kr.scrollLeft = Math.max(0, on.offsetLeft - 16); } }
  kr.toggleAttribute('data-more', kr.scrollLeft + kr.clientWidth < kr.scrollWidth - 2); kr.toggleAttribute('data-less', kr.scrollLeft > 2);
}

/* ---------- mount: one state, events in, parts out ---------- */
function mountRoom(host) {
  let o = {}; try { o = JSON.parse(host.getAttribute('data-start') || '{}'); } catch (e) { o = {}; }
  const still = !!o.still, st = initState(o); let lastSheet = '', lastStep = -1e9, lastTick = -1e9, sheetAt = -1e9, toastT = 0, holdT = 0, armedAt = 0, lastOpen = null, lastFlip = null;
  (o.do || []).forEach((e) => reduce(st, e[0], e[1])); if (!o.toast) st.toast = null;
  host.classList.add('rm');
  const q = (s) => host.querySelector(s);
  function draw() {
    const R = ROOMS[st.room], old = q('.rm-map'), keepY = old ? old.scrollTop : null, keepX = old ? old.scrollLeft : 0, okr = q('.rm-kr'), krX = okr ? okr.scrollLeft : 0;
    host.innerHTML = PhoneHTML(R, st); host.setAttribute('data-view', st.view);
    const map = q('.rm-map'), room = q('.rm-room'), hd = q('.rm-hd'), pn = q('.rm-pn'), sh = q('.rm-sh');
    map.style.top = (42 + hd.offsetHeight) + 'px'; const under = map.offsetTop + map.clientHeight - pn.offsetTop; room.style.paddingBottom = (under + 8) + 'px';   // under = how much of the map the panel covers
    const focus = st.look || st.open || (st.pick ? null : restStop(R, st)) || st.pos, al = map.querySelector(`.rm-al[data-ai="${focus ? alleyOf(R, focus) : st.alley}"]`), pairs = al.querySelector('.rm-pairs'), row = focus ? al.querySelector(`.rm-pair[data-n="${+focus.slice(1)}"]`) : null;
    const vis = map.clientHeight - under, maxY = Math.max(0, map.scrollHeight - map.clientHeight), maxX = Math.max(0, map.scrollWidth - map.clientWidth);
    let wantY = row ? Math.max(0, Math.min(maxY, pairs.offsetTop + row.offsetTop - (st.open || st.look ? (vis - 66) / 2 : vis - 66 - 96))) : maxY;     // an open pen sits mid-map; at rest the next pen sits low, the way ahead above it
    const r = (((wantY + vis) - (pairs.offsetTop + pairs.firstElementChild.offsetTop + 69)) % 72 + 72) % 72; wantY = Math.max(0, Math.min(maxY, r <= 36 ? wantY - r : wantY + 72 - r));   // the panel's edge falls between two rows, never across a pen
    const wantX = Math.max(0, Math.min(maxX, al.offsetLeft));
    if (keepY === null || still || st.flip !== lastFlip) { map.scrollTop = wantY; map.scrollLeft = wantX; if (still && o.pan) map.scrollLeft = o.pan; }
    else { map.scrollTop = keepY; map.scrollLeft = keepX; if (st.open !== lastOpen && row) map.scrollTo({ top: wantY, left: wantX, behavior: 'smooth' }); }   // the map is free to pan; a step brings its pen into view
    lastOpen = st.open; lastFlip = st.flip;
    const kr = q('.rm-kr'), toast = q('.rm-toast'); if (toast) toast.style.bottom = (host.clientHeight - pn.offsetTop + 10) + 'px';
    if (kr) { fadeRow(kr, krX); kr.onscroll = () => fadeRow(kr); }
    map.onscroll = () => { const el = q('[data-al]'); if (!el) return; let best = null; map.querySelectorAll('.rm-al').forEach((x) => { if (!best || Math.abs(x.offsetLeft - map.scrollLeft) < Math.abs(best.offsetLeft - map.scrollLeft)) best = x; }); el.textContent = String(+best.getAttribute('data-ai') + 1); }; map.onscroll();   // the header's alley number follows the map as it is panned
    if (sh && st.sheet.t === 'actions') sh.style.maxHeight = (host.clientHeight - 42 - hd.offsetHeight - 8) + 'px';        // the drawer with no shade stops under the header
    const key = st.sheet ? st.sheet.t : ''; if (sh && key !== lastSheet) { if (!still) sh.classList.add('in'); sheetAt = performance.now(); armedAt = 0; } lastSheet = key;
    if (st.toast && !still) { clearTimeout(toastT); toastT = setTimeout(() => { st.toast = null; st.tundo = null; const e = q('.rm-toast'); if (e) e.remove(); }, st.tundo ? C.TOAST_UNDO_MS : C.TOAST_MS); }
  }
  const onClick = (e) => { const hold = e.target.closest('[data-hold]');
    if (hold && host.contains(hold)) { if (e.detail !== 0) return; const now = performance.now();                 // a key press or a screen reader: one press arms, a second one commits
      if (armedAt && now - armedAt > C.ARM_MIN_MS && now - armedAt < C.ARM_MS) { armedAt = 0; reduce(st, hold.getAttribute('data-hold')); draw(); } else { armedAt = now; hold.setAttribute('data-phase', 'armed'); hold.querySelector('small').textContent = 'PRESS AGAIN TO FINISH'; } return; }
    const el = e.target.closest('[data-act]'); if (!el || !host.contains(el) || el.disabled) return; const act = el.getAttribute('data-act'), now = performance.now();
    if (act === 'next') { if (now - lastStep < C.STEP_GUARD_MS) return; lastStep = now; }
    if (act === 'tick' || act === 'ask') { if (now - lastTick < C.TICK_GUARD_MS) return; lastTick = now; }   // a glove bounce ticks once               // a glove bounce steps once
    if ((act === 'save' || act === 'finishGo') && now - sheetAt < C.SHEET_GUARD_MS) return;                                     // and never confirms a sheet it has just opened
    reduce(st, act, el.getAttribute('data-a')); draw(); };
  const onDown = (e) => { const el = e.target.closest('[data-hold]'); if (!el || !host.contains(el) || performance.now() - sheetAt < C.SHEET_GUARD_MS) return;
    el.setAttribute('data-phase', 'holding'); clearTimeout(holdT); holdT = setTimeout(() => { reduce(st, el.getAttribute('data-hold')); draw(); }, C.HOLD_MS); };
  const onUp = () => { clearTimeout(holdT); const el = q('[data-hold][data-phase="holding"]'); if (el) el.removeAttribute('data-phase'); };   // letting go early cancels
  host.addEventListener('click', onClick); host.addEventListener('pointerdown', onDown); ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => host.addEventListener(n, onUp)); draw();
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (host.getAttribute('data-init')) draw(); });
  host.__st = st; host.__do = (t, a) => { reduce(st, t, a); draw(); };
  return () => { clearTimeout(toastT); clearTimeout(holdT); host.removeEventListener('click', onClick); host.removeEventListener('pointerdown', onDown); ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => host.removeEventListener(n, onUp)); host.removeAttribute('data-init'); host.innerHTML = ''; };
}
/* single parts for the component sheets, drawn by the same functions: a stall, the bottom panel, a sheet */
function mountPart(el) { let o = {}; try { o = JSON.parse(el.getAttribute('data-part') || '{}'); } catch (e) { o = {}; }
  const st = initState(o); (o.do || []).forEach((e) => reduce(st, e[0], e[1])); const R = ROOMS[st.room]; el.classList.add('rm', 'rm-bare');
  if (o.part === 'stall') { el.classList.add(o.side === 'r' ? 'rm-bare-r' : 'rm-bare-l'); el.innerHTML = Stall(R, st, o.s, o.side || 'l', o.next ? o.s : null); }
  if (o.part === 'panel') { el.innerHTML = `<section class="rm-pn">${PanelHTML(R, st)}</section>`; const kr = el.querySelector('.rm-kr'); if (kr) fadeRow(kr, 0); }
  if (o.part === 'sheet') el.innerHTML = `<section class="rm-sh">${SheetHTML(R, st)}</section>`;
  el.__st = st; el.setAttribute('data-init', '1'); }

class Component extends DCLogic {
  renderVals() { return {}; }
  componentDidMount() { this.bt = setTimeout(() => this.boot(), 0); }
  componentWillUnmount() { clearTimeout(this.bt); (this.kills || []).forEach((k) => k && k()); }
  boot() { document.querySelectorAll('.rm-part:not([data-init])').forEach(mountPart);
    const hosts = [...document.querySelectorAll('.rm-host')].filter((h) => !h.getAttribute('data-init'));
    this.kills = hosts.map((h) => { h.setAttribute('data-init', '1'); return mountRoom(h); }); }
}
