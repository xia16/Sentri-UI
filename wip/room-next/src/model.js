/* The model: what is true in the barn, and what every view may say about it.
   Everything is worked out from three things: the start data of a room, the log of what was recorded, and the clock.
   Undo only marks a log line, so no view can keep an old answer. No drawing in this file. */
const DAY = 1440;
const at = (d, hm) => { const [h, m] = hm.split(':').map(Number); return d * DAY + h * 60 + m; };
const dayOf = (t) => Math.floor(t / DAY);
const pad = (n) => String(n).padStart(2, '0');
const hm = (t) => { const m = ((t % DAY) + DAY) % DAY; return pad(Math.floor(m / 60)) + ':' + pad(Math.floor(m % 60)); };
const WD = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'];
const wd = (d) => WD[((d % 7) + 7) % 7];
const pl = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const last4 = (t) => String(t).slice(-4);

const M = { now: at(0, '07:10'), log: [], rooms: {}, me: 'You', seq: 1, walk: {}, off: null };   // off: since when this phone has no signal
let memo = new Map();
const fresh = () => { memo = new Map(); settle(); };
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const setNow = (t) => { M.now = t; fresh(); };
const today = () => dayOf(M.now);
const whenWord = (t) => { const d = dayOf(t) - today(); return d === 0 ? hm(t) : d === 1 ? 'tomorrow ' + hm(t) : d === -1 ? 'yesterday ' + hm(t) : d > 1 ? wd(dayOf(t)) + ' ' + hm(t) : pl(-d, 'day') + ' ago'; };
const inDays = (n) => n <= 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days';
const gapL = (min) => { const a = Math.round(Math.abs(min)); return a < 60 || a >= 180 ? a >= 2880 ? Math.floor(a / 1440) + ' days' : gap(a) : Math.floor(a / 60) + ' h' + (a % 60 ? ' ' + pad(a % 60) : ''); };   // how long since a piglet: the minutes count up to three hours
const gap = (min) => { const a = Math.abs(min); if (a < 60) return Math.max(1, Math.round(a)) + ' min'; const h = Math.round(a / 30) / 2; return a >= 600 ? Math.round(a / 60) + ' h' : (Math.floor(h) || '') + (h % 1 ? '\u00bd' : '') + ' h'; };   // half hours: 1 h 34 is not 2 h (blind reading, 23 December)

/* ---- log ---- */
function add(e) { const x = Object.assign({ id: M.seq++, t: M.now, who: M.me }, e); if (M.off != null && x.who === M.me) x.unsent = true; M.log.push(x); fresh(); return x; }
function undo(id, all) { const l = all ? M.log.filter((x) => x.grp === id) : M.log.filter((x) => x.id === id); l.forEach((e) => { e.gone = true; M.log.filter((x) => x.with === e.id).forEach((x) => { x.gone = true; }); }); fresh(); }   // all: a whole group answer. Otherwise one pig, also when she was answered with others
const whenDone = (e) => e.done != null ? e.done : e.t;   // done: typed later than it happened
/* what this phone knows now. The records of others come in over time, and not at all while there is no signal */
const known = (e) => !e.gone && e.t <= M.now && !(M.off != null && e.who !== M.me && e.t > M.off);
const live = () => once('live', () => M.log.filter(known).sort((a, b) => a.t - b.t || a.id - b.id));
const HIDE = ['round', 'visit', 'dose', 'walk', 'orph'];   // lines that are no record of their own
const unsent = (R) => M.log.filter((e) => e.unsent && !e.gone && !e.with && !HIDE.includes(e.do) && (!R || e.room === R.id));
/* Signal again. The farm keeps the earlier record (rule of Data sync). The later one is not accepted, unless both say the same. Two doses that were both given stay: that is what happened to the pig */
function online() {
  const from = M.off, out = []; M.off = null; if (from == null) return out;
  const theirs = (e) => M.log.find((x) => x.who !== M.me && !x.gone && x.t > from && x.t <= M.now && x.room === e.room && x.pig === e.pig && (x.do === e.do || MATED[x.do] && MATED[e.do]));
  M.log.filter((e) => e.unsent && !e.gone && e.pig && TOLD.includes(e.do)).forEach((e) => { const o = theirs(e); if (!o) return; const late = o.t <= e.t ? e : o;
    if (e.do === 'mate' && o.do === 'mate') return;   // two doses were used. Both stay, and her card says it
    if ((e.do === 'heat' || e.do === 'ret') && e.a !== o.a) { if ((late === e ? e : o).a === 'in') return; late.gone = true; if (late === e) { e.refused = o; out.push(e); } return; }   // signs first and in heat later is how a heat goes. In heat is never taken back by signs
    late.gone = true; if ((o.a !== e.a || o.do !== e.do) && late === e) { e.refused = o; out.push(e); } });
  M.log.forEach((e) => { delete e.unsent; }); fresh(); return out;
}
const MATED = { mate: 1, nostand: 1 };
/* a record of this phone that the farm did not take. It waits until somebody says which one is right */
const refusedAll = (R) => M.log.filter((e) => e.refused && !e.settled && (!R || e.room === R.id));
/* where the pig of a record is now, also when she moved since */
const herNow = (e) => { const w = e.pig && nowAt()[e.room + '|' + e.pig], Q = M.rooms[w ? w[0] : e.room], k = w ? w[1] : e.pig; return { Q, k: k && Q.pigs[k] ? k : null }; };
/* taken back or changed by somebody else than the one who wrote it: the line stays in her story */
function strike(id) { const e = M.log.find((x) => x.id === +id); undo(+id, 0); e.struck = { t: M.now, who: M.me }; M.log.filter((x) => x.with === e.id).forEach((x) => { x.gone = true; }); fresh(); return e; }
function unstrike(id) { const e = M.log.find((x) => x.id === +id); e.gone = false; delete e.struck; M.log.filter((x) => x.with === e.id).forEach((x) => { x.gone = false; }); fresh(); return e; }
/* who else is in the room now: somebody whose last line here is not older than 15 minutes */
const people = (R) => once('people' + R.id, () => { const m = {}; live().forEach((e) => { if (e.who !== M.me && e.room && e.do !== 'job') m[e.who] = e; }); return Object.values(m).filter((e) => e.room === R.id && M.now - e.t <= 15 && e.do !== 'visit').map((e) => ({ who: e.who, place: e.place || (e.pig && R.pigs[e.pig] ? R.pigs[e.pig].place : null), t: e.t, task: e.task || (TASK[e.do] ? e.do : null) })); });
/* the part of the room another person walked in this round */
const othersWalked = (R, id) => { const key = ROUND(id, M.now).key, m = {}; live().filter((e) => e.do === 'walk' && e.room === R.id && e.task === id && ROUND(id, e.t).key === key).forEach((e) => { const w = m[e.who] = m[e.who] || { seen: {} }; if (!w.prev) w.prev = R.at[e.place]; pass(w, R.at[e.place]); }); return Object.values(m).map((w) => w.seen); };
/* who looked at the sow in this place in this round. Only in a search: there a look without a word is a result */
const seenBy = (R, id) => once('sb' + R.id + id, () => {
  const o = {}; if (!TASK[id] || !TASK[id].search) return o; const key = ROUND(id, M.now).key, m = {};
  live().filter((e) => e.do === 'walk' && e.room === R.id && e.task === id && ROUND(id, e.t).key === key).forEach((e) => { const w = m[e.who] = m[e.who] || { seen: {}, at: {} }; if (!w.prev) w.prev = R.at[e.place]; pass(w, R.at[e.place]); w.at[e.place] = w.last = e.t; });
  Object.keys(m).forEach((who) => R.order.forEach((p) => { if (inWalk(m[who].seen, R.at[p]) && !o[p]) o[p] = { who, t: m[who].at[p] || m[who].last }; })); return o;
});
/* the stretch of a lane between the first and the last place that was opened there. Who walks past five stalls has passed all five */
function pass(w, P, look) {   // look: she was looked up by number or in a list. That is one place, not a walk past the ones before it
  if (P.type === 'none') return; const l = w.seen[P.lane] = w.seen[P.lane] || [], on = !look && w.prev && w.prev.lane === P.lane && l.find((r) => w.prev.y >= r[0] && w.prev.y <= r[1]);
  if (on) { on[0] = Math.min(on[0], P.y); on[1] = Math.max(on[1], P.y); } else if (!l.some((r) => P.y >= r[0] && P.y <= r[1])) l.push([P.y, P.y]); w.prev = look ? null : P;
}
const inWalk = (o, P) => (o[P.lane] || []).some((r) => P.y >= r[0] && P.y <= r[1]);
/* the sows of a round that nobody has passed: how many, and from where to where */
function notPassed(R, id) {
  const w = walkOf(R, id), all = othersWalked(R, id).concat(w ? [w.seen] : []), ok = (P) => all.some((o) => inWalk(o, P)), runs = []; let run = null, n = 0;
  R.lanes.forEach((L) => { run = null; L.list.forEach((p) => { const c = pigsIn(R, p).filter((k) => inTask(R, k, id).c === 'todo').reduce((s, k) => s + (R.pigs[k].n || 1), 0); if (ok(R.at[p])) { run = null; return; } if (!c) return; n += c; if (run) run[1] = p; else runs.push(run = [p, p]); }); });
  return { n, runs: runs.map(([a, b]) => a === b ? a : a + ' to ' + b), first: runs.length ? runs[0][0] : null, any: all.length > 0 };
}
const NOPEN = 'No pen';
const penless = (R) => Object.keys(R.pigs).filter((k) => R.at[R.pigs[k].place].type === 'none' && S(R, k).phase !== 'gone');
/* piglets whose sow died or left the crate: they stay in the crate until they are with another sow */
const orphans = (R, p) => live().filter((e) => e.do === 'orph' && e.room === R.id && e.place === p).reduce((n, e) => n + e.n, 0);
const orphanAt = (R) => once('orph' + R.id, () => [...new Set(live().filter((e) => e.do === 'orph' && e.room === R.id).map((e) => e.place))].filter((p) => orphans(R, p) > 0));
/* who left this place today: dead or moved. It can be taken back until the evening */
const leftToday = (R, p) => live().filter((e) => e.room === R.id && e.from === p && (e.do === 'gone' || e.do === 'move') && dayOf(e.t) === today()).pop() || null;
const recordsToday = (R) => live().filter((e) => e.room === R.id && dayOf(e.t) === today() && !HIDE.includes(e.do) && !e.with).filter((e, i, l) => !e.grp || l.findIndex((x) => x.grp === e.grp) === i);
/* Who stands where now. The start data never changes: a move or a death is a line in the log, and this puts every pig where the log says.
   A pig that came from another room keeps her story: 'was' holds the names she had there. */
function settle() {
  const mv = M.log.filter((e) => known(e) && (e.do === 'move' || (e.do === 'gone' && e.n))); if (!mv.length && !M.moved) return; M.moved = mv.length > 0;
  const all = Object.values(M.rooms).filter((R) => R.start); all.forEach((R) => { R.pigs = Object.assign({}, R.start); }); M.went = {};
  mv.forEach((e) => { const R = M.rooms[e.room], a = R.pigs[e.pig]; if (!a) return; if (e.do === 'gone') { R.pigs[e.pig] = Object.assign({}, a, { n: a.n - e.n }); return; }
    const Q = M.rooms[e.to], some = e.n && a.n && e.n < a.n, k = (Q === R ? e.pig : R.id + '/' + e.pig) + (some ? '~' + e.id : ''); if (some) R.pigs[e.pig] = Object.assign({}, a, { n: a.n - e.n }); else delete R.pigs[e.pig]; M.went[e.id] = [Q.id, k]; let to = e.place; if (!to) { to = NOPEN; for (let i = 2; Object.values(Q.pigs).some((x) => x.place === to); i++) to = NOPEN + ' ' + i; Q.at[to] = { id: to, type: 'none', lane: Q.lanes[0].id, li: 0, y: 0, len: 65, i: -1, py: 0, ph: 54 }; } Q.pigs[k] = Object.assign({}, a, { place: to, home: Q === R && a.home ? a.home : [R.id, a.place], slot: undefined, loose: 1, was: (a.was || []).concat(some ? [[R.id, e.pig, e.id]] : Q === R ? [] : [[R.id, e.pig]]) }, some ? { n: e.n } : {}); });
  all.forEach(fill);
}
function fill(R) { R.inn = {}; Object.keys(R.pigs).forEach((k) => { const a = R.pigs[k]; (R.inn[a.place] = R.inn[a.place] || []).push(k); }); Object.keys(R.inn).forEach((p) => R.inn[p].sort((a, b) => (R.pigs[a].slot || 99) - (R.pigs[b].slot || 99) || last4(R.pigs[a].tag) - last4(R.pigs[b].tag))); }
const evOf = (R, k) => once('ev' + R.id + '|' + k, () => { const names = [[R.id, k]].concat((R.pigs[k] || {}).was || []); return live().filter((e) => names.some(([q, n, until]) => e.room === q && (until == null || e.id < until) && (e.pig === n || (e.pigs && e.pigs.includes(n))))); });
const TOLD = ['heat', 'ret', 'mate', 'nostand', 'preg', 'vac', 'far', 'proc', 'abort', 'litter'];
/* what was recorded here today. It stands on the pen as a tick until midnight, whatever it was: "When I do an action on a pen, nothing changes on the room map" (owner, 20 December).
   Work that is still open has its own sign, and the answer of the task on the screen is the pen itself */
const ANSWER = { heat: 'heat', ret: 'ret', preg: 'preg', mate: 'breed', nostand: 'breed', vac: 'vac', far: 'far', proc: 'proc', paint: 'heat' };
const didPig = (R, k) => once('dp' + R.id + k, () => evOf(R, k).filter((e) => dayOf(e.t) === today() && saidDo.includes(e.do)));
const saidDo = Object.keys(ANSWER).concat('rec', 'litter', 'move', 'abort');
const didAt = (R, p, id, slot) => { const l = once('da!' + R.id + p + '|' + (slot || ''), () => { const ks = pigsIn(R, p).filter((k) => !slot || R.pigs[k].slot === slot); return ks.flatMap((k) => didPig(R, k)).concat(slot ? [] : live().filter((e) => e.room === R.id && e.do === 'rec' && e.place === p && dayOf(e.t) === today()), jobs(R).filter((j) => !j.open && j.today && (j.pig ? ks.includes(j.pig) : j.kind === 'feed' ? !slot && j.places.includes(p) : j.place === p && (!slot || j.slot === slot))).map((j) => j.today)); }); return l.filter((e) => !id || ANSWER[e.do] !== id && !(id === 'breed' && ['heat', 'ret'].includes(ANSWER[e.do]))); };   // heat and mating are one series: the mating says it all
/* feed of her own: it holds for the days somebody typed */
const ownFeed = (R, k) => { const e = evOf(R, k).filter((x) => x.do === 'rec' && x.own).pop(); return e && (!e.own.d || today() - dayOf(e.t) < e.own.d) ? e : null; };
const newest = (R, k) => evOf(R, k).filter((e) => TOLD.includes(e.do)).pop() || null;   // only the newest record of a pig can be undone

/* ---- the numbers of the farm (console set) ---- */
const F = { heatFrom: 3, heatTo: 7, exp: 5, second: 24 * 60, early: 120, grace: 120, retFrom: 18, retTo: 24, preg: 28, pregDays: 3, vac: 85, vacDays: 5, move: 110, watch: 112, farrow: 114, wean: 28, procFrom: 1, procTo: 5, noon: 720, same: 5, cycle: 21, stuck: 45, ready: 3, gap: 360 };   // A: 45 minutes without a piglet asks for somebody; a heat within 5 days is the same heat
const ORD = ['', '1st', '2nd', '3rd', '4th'];
const PROC = [{ id: 'iron', name: 'Iron, tails', day: 2, last: 4 }, { id: 'cast', name: 'Castrate', day: 4, last: 7 }];   // A: the farm sets the days
const ROUND = (id, t) => { const d = dayOf(t); if (id === 'heat') return (t % DAY) < F.noon ? { key: d + 'a', name: 'Morning', next: 'this afternoon' } : { key: d + 'p', name: 'Afternoon', next: 'tomorrow morning' }; return { key: String(d), name: '', next: 'tomorrow' }; };
const TASK = {
  heat: { name: 'Heat check', icon: 'Heat', search: 1, noun: 'pig', verb: 'to check', none: 'No heat seen', noneL: 'no heat seen' },
  breed: { name: 'Breeding', icon: 'Tube', noun: 'pig', verb: 'to breed' },
  ret: { name: 'Return check', icon: 'Return', search: 1, noun: 'pig', verb: 'to check', none: 'No return seen', noneL: 'no return seen' },
  preg: { name: 'Pregnancy check', icon: 'Preg', noun: 'pig', verb: 'to check' },
  vac: { name: 'Vaccination', icon: 'Syringe', noun: 'pig', verb: 'to vaccinate' },
  move: { name: 'Move to farrowing', icon: 'Move', noun: 'pig', verb: 'to move' },
  far: { name: 'Farrowing', icon: 'Pig', noun: 'pig', verb: 'to watch' },
  proc: { name: 'Piglet processing', icon: 'Snip', noun: 'litter', verb: 'to process' },
};
const TASKS = ['heat', 'breed', 'ret', 'preg', 'vac', 'move', 'far', 'proc'];
const taskName = (id) => { const r = ROUND(id, M.now); return r.name ? r.name + ' ' + TASK[id].name.toLowerCase() : TASK[id].name; };
const KIND = {
  treat: { name: 'Treat', icon: 'Treat', act: 1, did: 'Given' },
  fix: { name: 'Fix', icon: 'Tool', act: 1, did: 'Fixed' },
  feed: { name: 'Change feed', icon: 'Feed', act: 1, did: 'Changed' },
  ask: { name: 'Other', icon: 'Tasks', act: 1, did: 'Done' },
  watch: { name: 'Watch', icon: 'Eye', did: 'Recovered' },
  note: { name: 'Note', icon: 'Note', did: 'Done' },
};
const KINDS = ['treat', 'fix', 'feed', 'ask', 'watch', 'note'];

/* ---- one pig: replay her log ---- */
function S(R, k, until) {   // until: as she was before that record
  return once('S' + R.id + k + (until ? '<' + until.id : ''), () => {
    const a = R.pigs[k], s = Object.assign({ m: [], heats: 0, vac: {}, proc: {}, plan: 2 }, a.base, { m: (a.base.m || []).slice(), litter: a.litter || 0 });
    (until ? evOf(R, k).filter((e) => e.t < until.t || (e.t === until.t && e.id < until.id)) : evOf(R, k)).forEach((e) => {
      if (e.do === 'endheat') s.ended = e; if (['ret', 'preg', 'abort', 'mate'].includes(e.do) && e.a !== 'signs' && e.a !== 'yes' && e.a !== 'again') s.ended = null;   /* the end belongs to the sows that stood in the check. Found empty or bred later, she starts again */
      if (e.do === 'heat') { if (e.a === 'in') { s.signs = null; s.ended = null; const w = whenDone(e); s.hotAt = w; if (!s.gilt) s.ready = w; else { if (s.heatAt == null || dayOf(w) - dayOf(s.heatAt) > F.same) { s.heats++; s.heatAt = w; } if (s.heats >= 3) s.ready = s.ready || w; } } else if (e.a === 'signs') { s.signs = e.t; s.ended = null; } }   /* signs after the end: she is looked at again */
      if (e.do === 'round' && e.task === 'heat') { s.seen = e.t; }
      if (e.do === 'ret') { if (e.a === 'in') { s.phase = 'open'; s.ready = whenDone(e); s.back = dayOf(e.t); s.m = []; s.signs = null; } else s.signs = e.t; }
      if (e.do === 'mate' && s.m.length && whenDone(e) - s.m[s.m.length - 1] >= 0 && whenDone(e) - s.m[s.m.length - 1] < 240 && s.by && s.by.who !== e.who) { s.two = [s.by, e]; }
      else if (e.do === 'mate') { s.by = e; s.two = null; s.m = s.m.concat(whenDone(e)).sort((x, y) => x - y); s.phase = 'bred'; s.since = dayOf(s.m[0]); s.ready = null; s.lost = null; s.signs = null; s.closed = false; }
      if (e.do === 'nostand') s.closed = e.t;
      if (e.do === 'preg') { if (e.a === 'yes') { s.phase = 'preg'; s.recheck = null; } else if (e.a === 'no') { s.phase = 'open'; s.empty = dayOf(e.t); s.m = []; s.recheck = null; } else s.recheck = dayOf(e.t) + 7; }
      if (e.do === 'vac') { if (e.n) s.vacN = (s.vacN || 0) + e.n; if (e.out) s.vacOut = { n: Math.max(0, a.n - (s.vacN || 0)), w: e.out }; if (!e.n || e.out || s.vacN >= a.n) s.vac[dayOf(e.t)] = e.t; }
      if (e.do === 'far') { const row1 = () => { const w = whenDone(e), l = s.lastB || s.farStart; if (s.lastP == null) s.lastP = l == null ? w : l; if (l != null && w - l > F.gap) s.split = 1; if (!s.split) s.lastP = w; s.lastB = w; };   /* after a long gap it is a piglet that was found, and so are the ones typed with it */ if (e.a === 'start') { s.farStart = s.lastP = whenDone(e); s.lastB = null; s.split = 0; } if (e.a === 'born') { s.born = (s.born || 0) + e.n; row1(); } if (e.a === 'look') s.lookB = e.t; if (e.a === 'dead') { s.dead = (s.dead || 0) + (e.n || 1); row1(); } if (e.a === 'end') { s.phase = 'lact'; s.since = dayOf(whenDone(e)); s.litter = s.born || 0; } }
      if (e.do === 'litter') s.litter = Math.max(0, s.litter + e.n);
      if (e.do === 'abort') { s.phase = 'open'; s.empty = dayOf(e.t); s.ab = 1; s.m = []; s.recheck = null; s.farStart = null; }
      if (e.do === 'proc') { if (e.part) s.part = { id: e.a, w: e.part }; else { s.part = null; s.proc = Object.assign({}, s.proc, { [e.a]: e.t }); } }
      if (e.do === 'gone' && !e.n) { s.phase = 'gone'; s.why = e.a; }
    });
    if (s.ready && today() - dayOf(s.ready) >= F.ready) { s.lost = dayOf(s.ready); s.ready = null; s.signs = null; }   // a heat lasts two or three days. Not bred in time: the next one comes three weeks later
    s.d = today() - s.since; return s;
  });
}
const inRound = (R, k, id) => { const key = ROUND(id, M.now).key; return evOf(R, k).filter((e) => e.do === id && ROUND(id, e.t).key === key).pop(); };
const roundDone = (R, id) => once('rd' + R.id + id, () => { const key = ROUND(id, M.now).key; return live().find((e) => e.do === 'finish' && e.room === R.id && e.task === id && e.round === key); });
const secondDue = (s) => s.m[s.m.length - 1] + F.second;

/* how she is: one stage for one pig, the same words in every view (owner, 23 December: the map of the room says the general state, and no plan of a task on it).
   Never what somebody has to do, what is late, or what was seen: these have their own areas */
function stage(R, k, long) {
  const s = S(R, k), D = (n) => long ? pl(n, 'day') : n + ' d', on = (n) => today() - n; if (s.phase === 'gone') return s.why; if (s.phase === 'boar') return 'Boar'; if (s.phase === 'grow') return s.d ? 'Weaned ' + D(s.d) + (long ? ' ago' : '') : 'Weaned today';
  if (s.phase === 'bred') return s.d ? 'Bred ' + D(s.d) : 'Bred today'; if (s.phase === 'preg') return s.farStart ? 'Farrowing' : 'Pregnant ' + D(s.d); if (s.phase === 'lact') return s.d ? 'Farrowed ' + D(s.d) : 'Farrowed today';
  if (s.lost != null) return 'Heat ' + D(on(s.lost)) + ' ago'; if (s.ready) return dayOf(s.ready) < today() ? 'In heat, day ' + (on(dayOf(s.ready)) + 1) : 'In heat';
  if (s.ab) return s.empty === today() ? 'Aborted today' : 'Aborted ' + D(on(s.empty)) + (long ? ' ago' : ''); if (s.empty != null) return s.empty === today() ? 'Not pregnant' : (long ? 'Not pregnant, ' : 'Not preg. ') + D(on(s.empty)); if (s.young) return s.d ? 'Here ' + D(s.d) : 'Came today';
  if (s.gilt && s.heatAt != null && on(dayOf(s.heatAt)) < F.ready) return ORD[s.heats] + ' heat ' + ['today', 'yesterday', '2 d ago'][on(dayOf(s.heatAt))]; if (s.gilt) return 'Gilt ' + D(s.d); return s.d ? 'Weaned ' + D(s.d) : 'Weaned today';
}
/* the same with what is on her mind now: only where one line has to say it all, in a list or in her story */
function status(R, k, long) {
  const s = S(R, k), D = (n) => long ? pl(n, 'day') : n + ' d';
  if (s.phase === 'gone') return s.why;
  if (s.phase === 'boar') return 'Boar';
  if (s.phase === 'grow') return 'Weaned ' + D(s.d);
  if (!long && ['open', 'bred', 'preg'].includes(s.phase) && !s.ready && s.lost == null && !s.farStart && signsW(s)) return signsW(s);   // from the aisle: somebody saw something on her
  if (s.phase === 'bred') {
    const ms = mateState(s); if (ms && ms.c !== 'done') return long ? 'Bred ' + (s.m.length === 1 ? 'once' : 'twice') + ', ' + whenWord(s.m[s.m.length - 1]) : ms.w; if (ms && ms.missed) return '2nd missed';
    if (s.recheck != null) return s.recheck <= today() ? 'Recheck today' : 'Recheck in ' + D(s.recheck - today());
    return s.d === 0 ? 'Bred today' : 'Bred ' + D(s.d);
  }
  if (overBy(s)) return long ? 'Pregnant ' + pl(s.d, 'day') + ', ' + overBy(s) + ' overdue' : overBy(s) + ' d overdue';
  if (s.phase === 'preg') return s.farStart ? (long ? 'Farrowing, ' + (s.born || 0) + ' born' : quiet(s) > F.stuck ? 'No piglet ' + gapL(silent(s)) : (s.born || 0) + ' born so far') : 'Pregnant ' + D(s.d);
  if (s.phase === 'lact') return s.d === 0 ? 'Farrowed today' : 'Farrowed ' + D(s.d);
  if (s.lost != null) return long ? 'In heat ' + wd(s.lost) + ', not bred' : 'Heat ' + D(today() - s.lost) + ' ago';
  if (s.ready) return dayOf(s.ready) < today() ? 'Ready, day ' + (today() - dayOf(s.ready) + 1) : 'Ready to breed';
  if (s.ab) return s.empty === today() ? 'Aborted today' : 'Aborted ' + D(today() - s.empty);
  if (s.empty != null) return s.empty === today() ? 'Not pregnant' : 'Not preg. ' + D(today() - s.empty);
  if (s.young) return s.d ? 'Here ' + D(s.d) : 'Came today';
  if (s.gilt && s.heatAt != null && today() - dayOf(s.heatAt) < F.ready) return ORD[s.heats] + ' heat ' + ['today', 'yesterday', '2 d ago'][today() - dayOf(s.heatAt)];
  if (s.gilt) return 'Gilt ' + D(s.d);
  return 'Weaned ' + D(s.d);
}
/* days over the farrowing date */
const overBy = (s) => s.phase === 'preg' && !s.farStart && s.d > F.farrow ? s.d - F.farrow : 0;
const dayHm = (t) => dayOf(t) === today() ? hm(t) : wd(dayOf(t)) + ' ' + hm(t), doneW = (t) => t.ended ? 'Ended ' + dayHm(t.ended.t) : 'Finished ' + by(t.done);
const agoW = (min) => min < 1 ? 'just now' : gap(min) + ' ago';
const sinceW = (t) => today() - dayOf(t) > 1 ? wd(dayOf(t)) + ' ' + hm(t) : whenWord(t);
const lateWord = (w) => /late|Ready, day|No piglet|overdue| over$/.test(w);
const quiet = (s) => M.now - Math.max(s.lastB || s.farStart, s.lookB || 0), silent = (s) => M.now - (s.lastB || s.farStart);   // how long since the last piglet
const signsW = (s) => s.signs && today() - dayOf(s.signs) <= 1 ? (dayOf(s.signs) === today() ? 'Signs today' : 'Signs yesterday') : '';
const atW = (t) => dayOf(t) === today() ? 'at ' + hm(t) : whenWord(t);
function mateState(s) {
  if (!s.m.length || s.closed || s.m.length >= s.plan) return s.m.length ? { c: 'done' } : null;
  const n = s.m.length + 1, o = n === 2 ? '2nd' : '3rd', due = secondDue(s), left = due - M.now;
  if (left > F.early) return { c: 'wait', n, due, w: o + ' mating ' + (dayOf(due) === today() ? 'in ' + gap(left) : 'tomorrow') };
  if (left >= -F.grace) return { c: 'due', n, due, now: left <= 0, w: left < -30 ? o + ' since ' + hm(due) : o + ' mating ' + (left > 0 ? 'in ' + gap(left) : 'now') };
  if (left < -DAY) return { c: 'done', missed: dayOf(due) >= today() - 2 };
  return { c: 'late', n, due, w: o + ' mating since ' + (dayOf(due) === today() ? hm(due) : 'yesterday') };
}

/* what she has in one task. c: todo, late, good, amber, wait, off. w: only what makes her different */
const OFF = { c: 'off', w: '' };
const expD = (n) => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? -n + ' days ago' : 'in ' + n + ' days';
const expW = (n) => n === 0 ? 'Expected today' : n < 0 ? -n + ' d overdue' : 'Expected ' + (n === 1 ? 'tomorrow' : 'in ' + n + ' d');
function inTask(R, k, id) {
  return once('T' + R.id + k + id, () => {
    const s = S(R, k), r = inRound(R, k, id), fin = roundDone(R, id); if (s.phase === 'gone') return OFF;
    const special = (o) => Object.assign({ c: 'todo', w: '' }, o);
    if (id === 'heat') {
      const b = r ? S(R, k, r) : s, e = b.lost != null ? b.lost + F.cycle : b.empty != null || b.back != null ? null : b.exp != null ? b.exp : b.gilt ? (b.heatAt != null ? dayOf(b.heatAt) + F.cycle : null) : b.since + F.exp, xo = e == null || r && signsW(b) ? null : e - today();
      if (r) return r.a === 'in' ? { c: 'good', w: s.gilt && !s.ready && s.phase === 'open' ? ORD[s.heats] + ' heat' : 'In heat', f: s.gilt && !s.ready && s.phase === 'open' ? 'heat counted' : 'in heat', ev: r, xo } : { c: 'amber', w: 'Signs', f: 'with signs', ev: r, xo };
      if (s.phase !== 'open' || s.ready || s.young || s.empty === today()) return OFF;   // found empty today: her heat check starts tomorrow
      if (s.gilt && s.heatAt != null && today() - dayOf(s.heatAt) < F.retFrom) return OFF;   // a heat lasts two or three days. It is counted once
      if (s.lost != null && today() - s.lost < F.retFrom) return OFF;
      if ((s.gilt || s.empty != null || s.back != null ? 4 : s.d) < F.heatFrom) return OFF;
      if (s.ended) return { c: 'off', w: TASK.heat.none, past: 1, ended: s.ended };
      if (fin) return { c: 'off', w: TASK.heat.none, past: 1, xo };
      if (signsW(s)) return special({ w: signsW(s), sp: 1, tone: 'amber', look: 0, sg: 1, xo });
      if (xo != null) return special({ w: expW(xo), long: xo < 0 ? 'Expected ' + pl(-xo, 'day') + ' ago' : 'Expected ' + expD(xo), xo, tone: xo < -1 ? 'amber' : '', look: xo < 0 ? 1 : xo === 0 ? 2 : null });
      if (s.gilt && s.heats) return special({ w: 'Had ' + pl(s.heats, 'heat'), long: 'Had ' + pl(s.heats, 'heat') + (typeof innerWidth !== 'undefined' && innerWidth < 340 ? '' : '. Bred at the 3rd') });
      return special({ long: s.gilt ? 'No heat seen yet' : s.empty != null ? 'Found empty ' + pl(today() - s.empty, 'day') + ' ago' : '' });
    }
    if (id === 'breed') {
      const last = evOf(R, k).filter((e) => e.do === 'mate' || e.do === 'nostand').pop();
      if (s.ready) return dayOf(s.ready) < today() ? { c: 'late', w: '1st mating ' + (today() - dayOf(s.ready)) + ' d late', long: 'In heat since ' + sinceW(s.ready), sp: 1, n: 1 } : { c: 'todo', w: '1st mating', long: 'In heat since ' + hm(s.ready), sp: 1, n: 1 };
      if (s.lost != null) return today() - s.lost < F.ready + 3 ? { c: 'off', w: 'Not bred' } : OFF;
      const ms = s.phase === 'bred' && mateState(s); if (!ms) return OFF;
      if (ms.c === 'done') return last && dayOf(last.t) === today() ? last.do === 'nostand' ? { c: 'amber', w: 'Not standing', f: 'not standing', ev: last } : { c: 'good', w: 'Bred', f: 'bred', ev: last } : ms.missed ? { c: 'off', w: '2nd missed' } : OFF;
      if (ms.c === 'wait') return { c: 'wait', w: ms.w, ev: last, due: ms.due, n: ms.n };
      return { c: ms.c === 'due' ? 'todo' : 'late', w: ms.w, long: ms.c === 'due' ? 'Due ' + whenWord(ms.due) : 'Was due ' + whenWord(ms.due), sp: 1, n: ms.n, due: ms.due, now: ms.now };
    }
    if (id === 'ret') {
      if (r) return r.a === 'in' ? { c: 'amber', w: 'Returned', f: 'returned', ev: r } : { c: 'amber', w: 'Signs', f: 'with signs', ev: r };
      if (s.phase !== 'bred' || s.d < F.retFrom || s.d > F.retTo) return OFF;
      if (fin) return { c: 'off', w: TASK.ret.none, past: 1 };
      if (signsW(s)) return special({ w: signsW(s), sp: 1, tone: 'amber', look: 0 });
      return special({});
    }
    if (id === 'preg') {
      if (r) return r.a === 'yes' ? { c: 'good', w: 'Pregnant', f: 'pregnant', ev: r } : r.a === 'no' ? { c: 'amber', w: 'Not pregnant', f: 'not pregnant', ev: r } : { c: 'amber', w: 'Recheck in 7 d', f: 'to recheck', ev: r };
      if (s.phase !== 'bred' || s.d < F.preg) return OFF;
      if (s.recheck != null) return s.recheck <= today() ? special({ w: 'Recheck', long: 'Second check', sp: 1 }) : OFF;
      const late = s.d - F.preg - F.pregDays + 1; return late > 0 ? { c: 'late', w: late + ' d late', sp: 1 } : special({});
    }
    if (id === 'vac') {
      const p = R.vac && R.vac.find((v) => v.batch === R.pigs[k].batch); if (!p) return OFF;
      const did = Object.keys(s.vac).length, half = s.vacN && !did; if (r && !half) return { c: 'good', w: s.vacOut && s.vacOut.n ? s.vacN + ' vaccinated' : 'Vaccinated', long: s.vacOut && s.vacOut.n ? s.vacOut.n + ' left out: ' + s.vacOut.w.toLowerCase() : '', f: 'vaccinated', ev: r }; if (did) { const q = Math.max(...Object.keys(s.vac).map(Number)), ago = today() - q; return ago > 0 && ago < 6 ? { c: 'off', w: 'Vaccinated ' + (ago === 1 ? 'yesterday' : wd(q)), did: s.vacOut && s.vacOut.n ? s.vacN + ' vaccinated, ' + s.vacOut.n + ' left out' : '' } : OFF; }
      const from = s.phase === 'preg' ? F.vac : s.phase === 'grow' ? 21 : s.young ? 0 : 1e6; if (s.d < from) return OFF; const late = s.d - from - (s.phase === 'grow' ? 1 : F.vacDays) + 1, since = s.d - from; if (half) return Object.assign({ c: late > 0 ? 'late' : 'todo', w: R.pigs[k].n - s.vacN + ' left', long: s.vacN + ' of ' + R.pigs[k].n + ' vaccinated', leftN: R.pigs[k].n - s.vacN, sp: 1 }, r ? { last: r } : {}); return late > 0 ? { c: 'late', w: late + ' d late', sp: 1 } : special(since > 0 ? { w: '', long: 'Due since ' + (since === 1 ? 'yesterday' : wd(today() - since)) } : {});
    }
    if (id === 'move') {   // from day 110 until she stands in a crate. A sow that starts in the wrong room is watched there
      if (s.phase !== 'preg' || s.d < F.move || s.farStart || (R.at[R.pigs[k].place] || {}).type === 'crate') return OFF;
      const l = s.d - F.watch; return l > 0 ? { c: 'late', w: l + ' d late', long: pl(l, 'day') + ' late' } : special({ w: '' });
    }
    if (id === 'far') {
      if (s.phase === 'lact' && r && r.a === 'end') return { c: 'good', w: pl(s.born || 0, 'piglet') + (s.dead ? ', ' + s.dead + ' dead' : ''), f: 'farrowed', ev: r };
      if (s.phase !== 'preg' || s.d < F.watch || !s.farStart && s.d < F.farrow - 1 && (R.at[R.pigs[k].place] || {}).type !== 'crate') return OFF;
      if (s.farStart) { const g = gapL(silent(s)), n = (s.born || 0) + ' born'; return quiet(s) > F.stuck ? { c: 'late', w: 'No piglet ' + g, long: 'No piglet for ' + g + (s.lookB > (s.lastB || 0) ? ', looked ' + dayHm(s.lookB) : '') + ' · ' + n, busy: 1, sp: 1, ev: r } : { c: 'busy', w: (s.lastB ? 'Piglet ' : 'Started ') + g + ' ago', long: n + (s.lastB ? ', last ' : ', started ') + g + ' ago' + (s.lookB > (s.lastB || 0) ? ', looked ' + hm(s.lookB) : ''), busy: 1, sp: 1, ev: r }; }
      const x = F.farrow - s.d; return special({ w: x > 0 ? x === 1 ? 'Due tomorrow' : 'Due in ' + x + ' d' : x === 0 ? 'Due today' : -x + ' d overdue', tone: x < 0 ? 'amber' : '' });
    }
    if (id === 'proc') {
      if (s.phase !== 'lact') return OFF; const step = PROC.find((x) => !s.proc[x.id] && s.d >= x.day), done = evOf(R, k).filter((e) => e.do === 'proc' && dayOf(e.t) === today()).pop();
      const part = s.part && step && s.part.id === step.id ? s.part.w : null; if (part) return special({ w: part, step, part, sp: 1 });
      if (step) { const late = s.d - step.last; return late > 0 ? { c: 'late', w: late + ' d late', long: step.name, step, sp: 1 } : special({ w: step.name, step }); }
      return done ? { c: 'good', w: 'Done', f: 'done', ev: done } : OFF;
    }
    return OFF;
  });
}
const OPEN = { todo: 1, late: 1, busy: 1 };
function said(R, k, id) { const x = inTask(R, k, id); if (id === 'proc' && x.c === 'todo' && !x.part && x.w === taskOf(R, id).step && taskOf(R, id).keys.every((q) => { const y = inTask(R, q, id); return !OPEN[y.c] || y.w === x.w; })) return Object.assign({}, x, { w: '' });   /* what nearly all need stands once, on the card with its number (owner: what all share is said once) */
  const t = x.xo != null && OPEN[x.c] ? taskOf(R, id) : null; if (!t || t.common == null) return x; return x.xo === t.common && x.xo > -2 && !x.sg ? Object.assign({}, x, { tone: '', look: null }) : x; }

/* the production task she has now, and if there is none, the next one that is planned */
/* one order for a pig, a pen and a room: a birth that is going on and what is late, then HURRY */
const dueAll = (R, k) => once('da' + R.id + k, () => { const hot = (id) => { const x = inTask(R, k, id); return x.busy ? 2 : x.c === 'late' ? 1 : 0; }; return TASKS.filter((id) => OPEN[inTask(R, k, id).c] && !(TASK[id].search && roundDone(R, id))).sort((a, b) => hot(b) - hot(a) || HURRY.indexOf(a) - HURRY.indexOf(b)); });
function dueTask(R, k) { return dueAll(R, k)[0] || null; }
/* what comes after the task that is due today */
function afterDue(R, k, id) {
  const s = S(R, k), d = s.d, x = inTask(R, k, id);
  if (id === 'breed') return x.n > 1 ? { id: 'ret', name: 'Return check', in: inDays(F.retFrom - d) } : { id: 'breed', name: '2nd mating', in: 'tomorrow' };
  if (id === 'ret') return { id: 'preg', name: 'Pregnancy check', in: inDays(F.preg - d) };
  if (id === 'heat') return { id: 'heat', name: 'Heat check', in: ROUND('heat', M.now).next };
  if (id === 'preg') return { id: 'vac', name: 'Vaccination', in: inDays(F.vac - d) };
  if (id === 'vac') return s.phase === 'preg' ? { id: 'move', name: 'Move to farrowing', in: inDays(F.move - d) } : nextTask(R, k);
  if (id === 'move') return { id: 'far', name: 'Farrowing', in: inDays(F.farrow - d) };
  if (id === 'far') return { id: 'proc', name: PROC[0].name, in: inDays(PROC[0].day) };
  return nextTask(R, k);
}
function nextTask(R, k) {
  const s = S(R, k), d = s.d; if (s.phase === 'gone' || s.phase === 'boar') return null;
  if (s.phase === 'open') {
    if (s.ready) return { id: 'breed', name: 'Breeding', in: 'today' };
    if (s.lost != null) return { id: 'heat', name: 'Heat check', in: inDays(F.retFrom - today() + s.lost) };
    if (s.young) return null; if (s.empty === today()) return { id: 'heat', name: 'Heat check', in: 'tomorrow' };
    if (s.gilt && s.heatAt != null && today() - dayOf(s.heatAt) < F.retFrom) return { id: 'heat', name: 'Heat check', in: inDays(F.retFrom - today() + dayOf(s.heatAt)) };
    if (s.ended) return { id: 'heat', name: 'Heat check ended', in: dayHm(s.ended.t) + ', no heat seen' };
    if (roundDone(R, 'heat') || inRound(R, k, 'heat')) return { id: 'heat', name: 'Heat check', in: ROUND('heat', M.now).next };
    return { id: 'heat', name: 'Heat check', in: inDays(F.heatFrom - d) };
  }
  if (s.phase === 'bred') {
    const ms = mateState(s); if (ms && ms.c === 'wait') return { id: 'breed', name: (ms.n === 2 ? '2nd' : '3rd') + ' mating', in: whenWord(ms.due) };
    if (d < F.retFrom) return { id: 'ret', name: 'Return check', in: inDays(F.retFrom - d) };
    if (d < F.retTo) return { id: 'ret', name: 'Return check', in: 'tomorrow' };
    if (s.recheck != null) return { id: 'preg', name: 'Pregnancy recheck', in: inDays(s.recheck - today()) };
    return { id: 'preg', name: 'Pregnancy check', in: inDays(F.preg - d) };
  }
  if (s.phase === 'preg') { const v = R.vac.find((x) => x.batch === R.pigs[k].batch) || d < F.vac; if (v && d < F.vac && !Object.keys(s.vac).length) return { id: 'vac', name: 'Vaccination', in: inDays(F.vac - d) }; if (d < F.move) return { id: 'move', name: 'Move to farrowing', in: inDays(F.move - d) }; return { id: 'far', name: 'Farrowing watch', in: inDays(F.watch - d) }; }
  if (s.phase === 'lact') { const st = PROC.find((x) => !s.proc[x.id]); if (st) return { id: 'proc', name: st.name, in: inDays(st.day - d) }; return { id: 'wean', name: 'Weaning', in: inDays(F.wean - d) }; }
  if (s.phase === 'grow') return { id: 'move', name: 'Move to finishing', in: inDays(56 - d) };
  return null;
}

/* ---- the tasks of a room, worked out from its pigs ---- */
function tasks(R) {
  return once('tasks' + R.id, () => TASKS.map((id) => taskOf(R, id)).filter((t) => t.n || t.done || (t.missed || []).length || (t.lost || []).length));
}
/* the heat of a batch, day by day: how many came, and how many were expected on that morning. A sow keeps her day, also when she was bred or not used. Day 0 is today */
function heatDays(R, t) {
  return once('hd' + R.id, () => {
    const ks = Object.keys(R.pigs).filter((k) => t.batches.concat(t.endB || []).includes(R.pigs[k].batch) && !R.pigs[k].base.gilt && S(R, k).phase !== 'gone'), c = {}; ks.forEach((k) => { const b = R.pigs[k].base; if (b.phase === 'open' && b.since != null && b.empty == null && b.exp == null) c[b.since] = (c[b.since] || 0) + 1; });
    const wean = Object.keys(c).sort((a, b) => c[b] - c[a])[0], from = wean == null ? today() - 6 : +wean, d = {}, put = (n, f) => { (d[n] = d[n] || { d: n - today(), hot: 0, exp: 0 })[f]++; }; let hot = 0, open = 0; const s0 = (k) => S(R, k);
    const check = ks.filter((k) => t.keys.includes(k)), mine = wean == null ? ks.filter((k) => check.includes(k) || R.pigs[k].base.phase === 'open' || S(R, k).ended || evOf(R, k).some((e) => today() - dayOf(e.t) < 7 && (e.do === 'heat' || e.do === 'mate' && whenDone(e) === s0(k).m[0]))) : ks;
    mine.forEach((k) => { const s = S(R, k), b = R.pigs[k].base, again = Math.max(s.empty == null ? -1e9 : s.empty, s.back == null ? -1e9 : s.back), h0 = again > -1e9 ? (s.hotAt != null && dayOf(s.hotAt) >= again ? dayOf(s.hotAt) : null) : s.hotAt != null ? dayOf(s.hotAt) : s.lost != null ? s.lost : s.ready ? dayOf(s.ready) : s.phase === 'bred' && s.m[0] != null ? dayOf(s.m[0]) : null, h = h0 != null && h0 >= from ? h0 : null;
      const plan = s.empty != null || s.back != null ? null : b.exp != null ? b.exp : b.phase === 'open' && b.since != null && !(s.lost != null && h == null) ? b.since + F.exp : wean != null ? +wean + F.exp : null;
      if (h != null) { hot++; put(h, 'hot'); } else open++; if (plan != null && (h == null || h >= plan)) put(plan, 'exp'); });
    const l = Object.keys(d).map(Number), a = l.length ? Math.min(...l) : 0, b = l.length ? Math.max(today() + 1, ...l) : -1;
    const f = live().filter((e) => e.do === 'finish' && e.room === R.id && e.task === 'heat').pop(), last = f ? { t: f.t, n: Object.keys(R.pigs).filter((k) => evOf(R, k).some((e) => e.do === 'heat' && e.a === 'in' && ROUND('heat', e.t).key === f.round)).length } : null;
    return { n: mine.length, hot, open, over: t.keys.filter((k) => { const x = inTask(R, k, 'heat'); return OPEN[x.c] && x.xo <= -2; }).length, inCheck: t.ended ? t.end : t.keys.filter((k) => { const s = S(R, k); return s.phase === 'open' && !s.ready && !signsW(s); }).length, last, days: Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => d[a + i] || { d: a + i - today(), hot: 0, exp: 0 }) };
  });
}
/* the check of this batch ends, for the sows that stand in it now. Who shows signs stays in it: somebody has to look again */
function endCheck(R) { const t = taskOf(R, 'heat'), ks = t.keys.filter((k) => { const s = S(R, k); return s.phase === 'open' && !s.ready && !s.gilt && !signsW(s); }); return add({ do: 'endheat', room: R.id, task: 'heat', batches: t.batches, pigs: ks }); }
const FIXED = new WeakMap(), fixedIn = (R, key, f) => { const m = FIXED.get(R) || FIXED.set(R, {}).get(R); return key in m ? m[key] : m[key] = f(); };
function taskOf(R, id) {
  return once('task' + R.id + id, () => {
    const o = { id, n: 0, left: 0, late: 0, wait: 0, good: 0, amber: 0, exp: [], look: [], found: {}, batches: [], days: [], keys: [], next: null, busy: 0, common: null, commonN: 0 }, xs = {}, endK = [];
    Object.keys(R.pigs).forEach((k) => { const x = inTask(R, k, id), h = R.pigs[k].n || 1; if (x.c === 'off' && !x.past) return; if (x.ended) { endK.push(k); return; } const l = x.leftN || h; o.keys.push(k); o.n += h; if (OPEN[x.c]) o.left += l; if (x.c === 'late') o.late += l; if (x.leftN) o.good += h - l; if (x.c === 'wait') { o.wait += h; if (x.due && (!o.next || x.due < o.next)) o.next = x.due; } if (x.c === 'good') o.good += h; if (x.c === 'amber') o.amber += h; if (x.xo === 0) o.exp.push(k); if (x.xo != null) xs[x.xo] = (xs[x.xo] || 0) + 1; if (x.busy) o.busy++; if (OPEN[x.c] && x.look != null) o.look.push(k); if (x.f) o.found[x.f] = (o.found[x.f] || 0) + h; const b = R.pigs[k].batch; if (b && !o.batches.includes(b)) o.batches.push(b); o.days.push(S(R, k).d); });
    const st = TASK[id].search && o.n ? fixedIn(R, id + ROUND(id, M.now).key, () => { const t = Object.keys(xs).sort((a, b) => xs[b] - xs[a])[0]; return { top: t, xs, n: o.n, exp: o.exp.length, common: t != null && xs[t] > o.n / 2 ? +t : null }; }) : { xs, n: o.n }, top = st.top; o.n0 = st.n; o.exp0 = st.exp; if (st.common != null) { o.common = st.common; o.commonN = st.xs[top]; } if (top != null) { const now = o.exp.filter((k) => OPEN[inTask(R, k, id).c]).length; o.look = o.look.filter((k) => { const x = inTask(R, k, id); return x.sg || x.xo <= -2 || (x.xo === 0 && +top > 0 && now < 6); }); o.xs = st.xs; } if (TASK[id].search && o.n < 6) o.look = o.keys.filter((k) => OPEN[inTask(R, k, id).c]);   // what most share stands once, on the card
    if (id === 'proc') { const c = {}; o.keys.forEach((k) => { const x = inTask(R, k, id); if (x.c === 'todo' && !x.part) c[x.w] = (c[x.w] || 0) + 1; }); const w = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (w && c[w] > o.left / 2) o.step = w; o.steps = PROC.filter((q) => o.keys.some((k) => { const x = inTask(R, k, id); return OPEN[x.c] && x.step && x.step.id === q.id; })).map((q) => q.id); }
    o.look.sort((a, b) => (inTask(R, a, id).look == null ? 3 : inTask(R, a, id).look) - (inTask(R, b, id).look == null ? 3 : inTask(R, b, id).look) || (inTask(R, a, id).xo || 0) - (inTask(R, b, id).xo || 0) || R.at[R.pigs[a].place].i - R.at[R.pigs[b].place].i);
    paints(R, null, id).forEach((b) => { const w = 'painted, no number'; o.found[w] = (o.found[w] || 0) + b.left; });
    if (id === 'breed') o.lost = Object.keys(R.pigs).filter((k) => inTask(R, k, id).w === 'Not bred');
    if (id === 'breed') o.missed = Object.keys(R.pigs).filter((k) => inTask(R, k, id).w === '2nd missed');
    const fin = roundDone(R, id); o.done = fin && (TASK[id].search || !o.left) ? fin : null; if (o.done) o.left = 0;   /* only a search is over when she says so: silence means nothing seen. A pig that was not scanned or vaccinated stays on the list */
    if (endK.length) { o.endE = endK.map((k) => S(R, k).ended).sort((a, b) => b.t - a.t)[0]; o.endN = endK.length; o.endB = [...new Set(endK.map((k) => R.pigs[k].batch).filter(Boolean))]; }
    const inC = endK.length ? o.keys.filter((k) => { const s = S(R, k); return s.phase === 'open' && !s.ready; }).length : 0;   // who is still looked at: weaned later, or signs after the end
    if (endK.length && !o.left && (!inC || ROUND('heat', o.endE.t).key === ROUND('heat', M.now).key)) { o.again = inC; o.ended = o.endE; o.done = o.ended; o.end = endK.length; endK.forEach((k) => { o.keys.push(k); o.n++; const b = R.pigs[k].batch; if (b && !o.batches.includes(b)) o.batches.push(b); }); }   // the check of the batch is over. The sows that were not in heat stay in sight until somebody decides
    if (!TASK[id].search && !o.left && !o.wait && o.n) o.done = { t: Math.max(...o.keys.map((k) => { const e = inTask(R, k, id).ev; return e ? e.t : 0; })) };
    return o;
  });
}
const lateW = (t) => t.id === 'far' ? 'look at ' + t.late : t.late + ' late';   // a birth is not late: somebody has to look
const foundIn = (xs) => { const c = {}; xs.forEach(([x, n]) => { if (x.f) c[x.f] = (c[x.f] || 0) + n; }); return Object.keys(c).map((w) => c[w] + ' ' + w).join(', '); };
const batchLine = (t) => t.batches.length === 1 ? 'Batch ' + t.batches[0] : t.batches.length ? pl(t.batches.length, 'batch', 'batches') : '';
function taskLine(R, t) {   // the second line of a task's row
  if (t.ended) return (t.again ? t.again + ' with signs, look again ' + ROUND('heat', M.now).next + ' · ' : '') + doneW(t) + ' · ' + t.end + ' not in heat'; const past = t.endE ? ' · ' + t.endN + ' ended ' + (dayOf(t.endE.t) === today() ? hm(t.endE.t) : wd(dayOf(t.endE.t))) : '';
  if (t.done && t.done.id && TASK[t.id].search) return [foundWord(t) || TASK[t.id].none, 'next ' + (t.id === 'heat' ? ROUND('heat', M.now).next : 'tomorrow')].join(' · ');
  if (foundWord(t) && TASK[t.id].search) return [batchLine(t), foundWord(t)].join(' · ') + past;
  const p = [t.n <= 2 && t.keys.length ? t.keys.map((k) => (R.pigs[k].tag ? last4(R.pigs[k].tag) + ' in ' : '') + R.pigs[k].place).join(', ') : batchLine(t)].filter(Boolean), d = t.days.filter((x) => x != null).sort((a, b) => a - b), mid = d[Math.floor(d.length / 2)];
  if (t.id === 'heat' && mid && t.n > 2 && !missedRound(R) && !t.keys.some((k) => R.pigs[k].base.gilt || S(R, k).empty != null)) p.push('day ' + mid);
  if (t.id === 'ret') p.push('day ' + mid); if (t.id === 'preg' || t.id === 'move') p.push('day ' + mid);
  if (t.id === 'vac') { const v = R.vac.find((x) => t.batches.includes(x.batch)); if (v) p.unshift(v.what); }
  if (t.busy) p.push(t.busy + ' farrowing now'); if (t.late && overN(R, t)) p.push(`<em class="lt">${overN(R, t)} over</em>`); if ((t.lost || []).length) p.push(t.lost.length + ' not bred in time'); if ((t.missed || []).length) p.push(t.missed.length + ' missed the 2nd'); if (t.id === 'breed' && t.wait) p.push(t.wait + ' wait, next ' + (dayOf(t.next) === today() ? hm(t.next) : whenWord(t.next))); const w = walkOf(R, t.id); if (w && w.place && TASK[t.id].search) p.push('stopped at ' + w.place); if (t.id === 'heat' && missedRound(R)) p.push('<em class="lt">Morning not finished</em>');
  return p.join(' · ') + past;
}
const foundWord = (t) => Object.keys(t.found).map((w) => t.found[w] + ' ' + w).join(', ');
/* how far somebody walked in this round. A new round starts empty */
/* where to go on in a search: the last pen. In a task that counts down the map shows what is still due */
function goOn(R, id, past) {   // past: the sow in hand is left as she is, what comes after her?
     // the sow in hand if she has no answer yet, else the next one of the walk who is asked for
  const w = walkOf(R, id); if (!w || !w.place || !TASK[id].search) return null; past = past && !halfPen(R, id); const W = way(R), i = W.indexOf(w.place), sb = seenBy(R, id), asks = (p) => (p === w.place ? !past : !sb[p] && !inWalk(w.seen, R.at[p])) && pigsIn(R, p).some((k) => OPEN[inTask(R, k, id).c]);
  const p = W.slice(i).find(asks) || (Object.keys(sb).length && notPassed(R, id).first) || null; return p ? { p, same: p === w.place } : null;
}
/* everybody's stretches together cover every sow who is asked for */
const walkedAll = (R, id) => { const w = walkOf(R, id); return !!TASK[id] && !!TASK[id].search && !!(w && w.place || othersWalked(R, id).length) && !notPassed(R, id).n && !halfPen(R, id); };
/* a tap on the map is a look, unless it is the very next place. So no pen between two taps counts as walked */
const offWay = (R, id, p) => { const w = walkOf(R, id), W = way(R); return !!w && !!w.place && ![0, 1].includes(W.indexOf(p) - W.indexOf(w.place)); };
const walkOf = (R, id) => { const w = M.walk[R.id + id]; return w && w.round === ROUND(id, M.now).key && !roundDone(R, id) ? w : null; };
/* she opened a pen with stalls and has not come to the last pig in it that is asked for. Then she is not through with it */
function halfPen(R, id) {
  const w = walkOf(R, id), p = w && w.place; if (!p || !R.at[p].stalls || !TASK[id] || !TASK[id].search) return false; const l = pigsIn(R, p).filter((k) => OPEN[inTask(R, k, id).c]), sl = l.map((k) => R.pigs[k].slot).filter(Boolean), d = w.deep && w.deep[p] || [], n = d.filter((x) => x !== 'loose');
  return !!l.length && (sl.length > 0 && !(n.length && Math.max(...n) >= Math.max(...sl) && Math.min(...n) <= Math.min(...sl)) || sl.length < l.length && !d.includes('loose'));
}
function walked(R, id, p, look, spot) { const key = ROUND(id, M.now).key, o = M.walk[R.id + id], w = M.walk[R.id + id] = o && o.round === key ? o : { place: null, seen: {}, prev: null, round: key }; if (spot) { const d = (w.deep = w.deep || {})[p] = w.deep[p] || []; if (!d.includes(spot)) d.push(spot); } if (w.at === p + !!look) return; w.at = p + !!look; const W = way(R), back = w.place && W.indexOf(p) < W.indexOf(w.place) && inWalk(w.seen, R.at[p]); pass(w, R.at[p], look); if (!look && !back && R.at[p].type !== 'none') w.place = p; }   // only the walk moves the place where she stopped
function taskSide(R, t) {   // the one thing on the right of a task's row. A search says what was found, the others what is left
  if (t.done) return { tick: 1, w: t.done.t && dayOf(t.done.t) === today() && !t.ended ? hm(t.done.t) : '' };
  if (TASK[t.id].search || t.id === 'far') return { w: '' };
  if (!t.left && t.wait) return { w: '' };
  return { w: t.left + ' left', late: t.late };
}
/* a round nobody walked for a whole day is said, on Home and in the room. Before the first day everything was done */
const cameIn = (R, k) => { const e = evOf(R, k).filter((x) => x.do === 'move' && x.to === R.id && x.room !== R.id).pop(); return e ? dayOf(e.t) : null; };
const checkFrom = (R, k, id) => { const c = cameIn(R, k), f = checkFrom0(R, k, id); return c == null ? f : Math.max(c + 1, f == null ? c + 1 : f); };
const checkFrom0 = (R, k, id) => { const s = S(R, k); return id === 'ret' ? s.since + F.retFrom : s.gilt ? null : s.lost != null ? s.lost + F.retFrom : s.empty != null ? s.empty + 1 : s.since + F.heatFrom; };   // the first day somebody had to look at her
function stale(R, id) {
  return once('st' + R.id + id, () => { const t = taskOf(R, id); if (!TASK[id].search || !t.n || t.done) return ''; const f = live().filter((e) => (e.do === 'finish' || e.do === 'endheat') && e.room === R.id && e.task === id).pop(), last = f ? dayOf(f.t) : -1, l = t.keys.filter((k) => OPEN[inTask(R, k, id).c]).map((k) => checkFrom(R, k, id)).filter((x) => x != null), first = l.length ? Math.min(...l) : null; if (first == null && last < 0 && !f) return today() > 0 ? 'last done ' + wd(-1) : '';
    const from = Math.max(last + 1, first == null ? last + 1 : first); if (today() - from < 1) return ''; return last >= (first == null ? last : first) || !f && first <= -1 ? 'last done ' + (today() - last > 6 ? today() - last + ' days ago' : wd(last)) : 'not done since ' + (from === today() - 1 ? 'yesterday' : wd(from)); });
}
const missedRound = (R) => ROUND('heat', M.now).name === 'Afternoon' && taskOf(R, 'heat').keys.some((k) => cameIn(R, k) !== today() && OPEN[inTask(R, k, 'heat').c]) && !taskOf(R, 'heat').ended && !live().some((e) => (e.do === 'finish' && e.round === today() + 'a' || e.do === 'endheat' && ROUND('heat', e.t).key === today() + 'a') && e.room === R.id && e.task === 'heat');
/* what comes back today, when nothing is left now */
function comesBack(R) { const o = [], b = taskOf(R, 'breed'); const n2 = b.keys.filter((k) => { const x = inTask(R, k, 'breed'); return x.c === 'wait' && x.due && dayOf(x.due) === today(); }).length; if (n2) o.push({ t: b.next, w: (n2 > 1 ? pl(n2, 'mating') : 'mating') + ' from ' + hm(b.next) }); const h = taskOf(R, 'heat'); if (h.done && (!h.ended || h.again) && ROUND('heat', M.now).name === 'Morning') o.push({ t: today() * DAY + 840, w: 'heat check 14:00' }); return o.sort((a, b2) => a.t - b2.t); }

/* ---- doses in the cooler: label, boar by the last four digits, doses left, use-by day ---- */
const DOSES = [{ id: 'JY001', boar: '2051', left: 14, use: 3 }, { id: 'JY002', boar: '2063', left: 16, use: 2 }, { id: 'JY003', boar: '2047', left: 9, use: 1 }, { id: 'JY004', boar: '2038', left: 4, use: -1 }, { id: 'JY005', boar: '2051', left: 20, use: 6, from: 2 }, { id: 'JY006', boar: '2063', left: 20, use: 8, from: 4 }];
const useIn = (d) => d.use - today(), leftOf = (d) => d.left - dosesUsed(d.id), usable = (d) => useIn(d) >= 0 && leftOf(d) > 0, cooler = () => DOSES.filter((d) => (d.from || 0) <= today() && useIn(d) > -4);
const dosesUsed = (id) => once('du' + id, () => live().filter((e) => e.do === 'mate' && e.dose === id).length);
const doseBy = (id) => id === '?' ? { id: '?' } : DOSES.find((d) => d.id === id) || null, doseOk = (d) => !!d && (!d.boar || usable(d));
/* the dose for a sow. What she had before or what somebody picked for her comes first. Is it used up or too old, the dose picked last in this room is offered. A tube that was read is there, whatever the count says */
function doseFor(R, k) {
  return once('df' + R.id + k, () => { const pick = evOf(R, k).filter((e) => e.do === 'dose' || e.do === 'mate').pop(), own = doseBy(pick ? pick.dose || pick.a : R.pigs[k].dose), read = !!pick && pick.do === 'dose' && !!pick.read; if (!own || read || doseOk(own)) return { d: own, ok: !!own, read };
    const l = live().filter((e) => e.room === R.id && (e.do === 'dose' || e.do === 'mate') && dayOf(e.t) === today()).pop(), other = l && doseBy(l.dose || l.a); return other && other.boar && other.id !== own.id && usable(other) ? { d: other, ok: true, was: own } : { d: own, ok: false }; });
}
const doseOf = (R, k) => doseFor(R, k).d;
/* what to take along: only doses that are there and in date. The sows of today that get none are counted */
function bringOf(R, t) {
  return once('br' + R.id, () => { const left = {}, take = {}; let none = 0; const l = t.keys.filter((k) => { const x = inTask(R, k, 'breed'); return OPEN[x.c] || x.c === 'wait' && x.due && dayOf(x.due) === today(); }).sort((a, b) => !!OPEN[inTask(R, b, 'breed').c] - !!OPEN[inTask(R, a, 'breed').c]);
    l.forEach((k) => { const f = doseFor(R, k), d = f.d; if (!d) return; if (!d.boar || f.read) { if (d.boar && OPEN[inTask(R, k, 'breed').c]) take[d.id] = (take[d.id] || 0) + 1; return; } if (left[d.id] == null) left[d.id] = usable(d) ? leftOf(d) : 0; if (left[d.id] > 0) { left[d.id]--; if (OPEN[inTask(R, k, 'breed').c]) take[d.id] = (take[d.id] || 0) + 1; } else none++; }); return { take, none, other: cooler().some((d) => usable(d) && (left[d.id] == null || left[d.id] > 0)) }; });
}

/* ---- daily work ---- */
const ENDS = ['Vet said stop'], REST = ['Pig already better'];   // only the vet ends a course (A). Better already: not today, asked again tomorrow. The others leave the dose open

const rawJobs = () => once('raw', () => { const l = Object.values(M.rooms).flatMap((Q) => Q.jobs.map((j) => ({ Q, j })).concat(live().filter((e) => e.do === 'job' && e.room === Q.id).map((e) => ({ Q, j: Object.assign({ made: e.id, rep: e }, e.job) }))));
  /* some of a marked group moved: their course goes on where they are now, from the dose they had */
  for (let i = 0; i < l.length; i++) { const { j } = l[i]; if (j.num) live().filter((e) => e.do === 'move' && [].concat(e.of || []).includes(j.id) && (M.went || {})[e.id]).forEach((e) => { const [q, k] = M.went[e.id]; l.push({ Q: M.rooms[q], j: Object.assign({}, j, { id: j.id + '~' + e.id, num: e.n, pig: k, from0: (j.from0 || []).concat([[j.id, e.id]]) }) }); }); }
  return l; });
/* pigs that are painted but have no name yet: three stood with the boar, the tags are read later */
const paints = (R, p, id) => once('pt' + R.id, () => live().filter((e) => e.do === 'paint' && e.room === R.id).map((e) => ({ e, left: e.n - live().filter((x) => x.named === e.id).reduce((n, x) => n + (x.n || 1), 0) })).filter((b) => b.left > 0)).filter((b) => (!p || b.e.place === p) && (!id || b.e.task === id));
const PAINTS = ['Blue', 'Red', 'Green'];
/* several groups in one pen without numbers: moved in from elsewhere, another age */
const stageAt = (R, p) => { const w = [...new Set(pigsIn(R, p).map((k) => stage(R, k)))]; return w.length > 1 ? w.length + ' ages' : w[0] || ''; };
const herd = (R, k) => !!(R.pigs[k] && R.pigs[k].n);
const inUse = (R, p) => jobsAt(R, p).filter((j) => j.open && j.paint).map((j) => j.paint).concat(paints(R, p).map((b) => b.e.paint));
/* who a job is about: one pig, some of a pen, or all of it */
const some = (j) => pl(j.num, 'pig') + (j.paint ? ', ' + j.paint.toLowerCase() : '');
const whose = (R, j) => !j.pig ? (j.num ? some(j) : '') : j.num ? some(j) : R.pigs[j.pig].tag ? last4(R.pigs[j.pig].tag) : pl(R.pigs[j.pig].n, 'pig');
const nowAt = () => once('nowAt', () => { const m = {}; if (M.moved) Object.values(M.rooms).forEach((R) => Object.keys(R.pigs).forEach((k) => (R.pigs[k].was || []).forEach(([q, n, until]) => { if (until == null) m[q + '|' + n] = [R.id, k]; }))); return m; });
function jobs(R) {
  return once('jobs' + R.id, () => {
    const all = rawJobs().map(({ Q, j }) => { const w = j.pig && nowAt()[Q.id + '|' + j.pig]; return w ? (w[0] === R.id ? Object.assign({}, j, { pig: w[1] }) : null) : Q === R ? j : null; }).filter(Boolean);
    return all.map((j) => {
      const x = Object.assign({}, j), mine = live().filter((e) => (e.job === j.id || (j.from0 || []).some(([id, until]) => e.job === id && e.id < until)) && (e.do === 'did' || e.do === 'skip'));
      if (j.num) x.num = j.num - live().filter((e) => [].concat(e.of || []).includes(j.id) && (e.do === 'gone' || e.do === 'move')).reduce((n, e) => n + e.n, 0) - (j.kind === 'watch' ? mine.filter((e) => e.n).reduce((n, e) => n + e.n, 0) : 0); x.day = today() - (j.since == null ? 0 : j.since) + 1;
      if (j.kind === 'treat') {
        const did = mine.filter((e) => e.do === 'did'), given = did.filter((e, i) => !did.slice(0, i).some((q) => dayOf(q.t) === dayOf(e.t))), last = did[did.length - 1], twin = last && did.slice(0, -1).find((q) => dayOf(q.t) === dayOf(last.t)), sk = mine[mine.length - 1] && mine[mine.length - 1].do === 'skip' ? mine[mine.length - 1] : null, ends = sk && ENDS.includes(sk.a);
        const lastDay = last ? dayOf(last.t) : j.last != null ? j.last : (j.n || 1) > 1 || j.since == null ? -1 : j.since - 1;
        x.n = (j.n || 1) + given.length; x.last = last; const had = did.filter((e) => dayOf(e.t) === today()).reduce((n, e) => n + (e.n || x.num || 1), 0), prior = {}; did.filter((e) => dayOf(e.t) < today()).forEach((e) => { const q = dayOf(e.t); prior[q] = (prior[q] || 0) + (e.n || x.num || 1); }); const days = Object.keys(prior), short = x.num ? days.reduce((n, q) => n + Math.max(0, x.num - prior[q]), 0) : 0, catchUp = short > 0 && (j.n || 1) - 1 + days.length >= j.of, need = catchUp ? Math.min(x.num, short - Math.max(0, days.length - (j.of - (j.n || 1) + 1)) * x.num) : x.num, part = x.num && had && had < need || catchUp && need > 0 && !had; x.had = had; x.missed = short; x.catchUp = catchUp && need > 0; if (part) x.leftN = need - had; x.twice = !part && twin && dayOf(last.t) === today() && had > (x.num || 1) ? [twin, last] : null; x.over = (x.n > j.of && !x.leftN) || !!ends; if (x.leftN) x.n--; x.late = !x.over && lastDay != null && today() - lastDay > 1 ? today() - lastDay - 1 : 0;
        x.open = !x.over && (!!x.leftN || !(last && dayOf(last.t) === today())); x.today = last && dayOf(last.t) === today() ? last : null;
        if (ends) { x.skip = sk; x.today = dayOf(sk.t) === today() ? sk : null; } else if (sk) { x.tried = sk; if (REST.includes(sk.a) && dayOf(sk.t) === today()) { x.open = false; x.skip = sk; x.today = sk; } }   // not caught, or no medicine: it stays open, and the line says so
      }
      else { const ds = mine.filter((e) => e.do === 'did'), d = ds[ds.length - 1]; x.open = !d; x.today = d && dayOf(d.t) === today() ? d : null;
        if (j.sample) { const g = {}; live().filter((e) => e.room === R.id && e.do === 'rec' && e.what === j.sample.what && dayOf(e.t) >= j.since && (R.pigs[e.pig] || {}).batch === j.sample.batch).forEach((e) => { g[e.pig] = e; }); x.got = g; const l = Object.values(g); if (x.open && l.length >= j.sample.n) { x.open = false; x.today = l.sort((a, b) => a.id - b.id)[j.sample.n - 1]; } }
        if (j.kind === 'watch' && j.num) x.open = x.num > 0 && !ds.some((e) => !e.n);
        if (j.kind === 'feed') { const pls = j.places.some((p) => R.at[p] && pigsIn(R, p).length) ? j.places.filter((p) => !R.at[p] || pigsIn(R, p).length || ds.length) : j.places; x.of = pls.length; const left = ds.length ? ds.reduce((l, e) => e.left ? l.filter((p) => e.left.includes(p)) : [], j.places) : pls; x.open = left.length > 0; if (x.open) x.places = left; if (x.open && x.day > 1) x.late = x.day - 1; } }
      if (x.today && (j.cnt || j.miss)) x.title = x.today.a === 'ok' ? 'Number set to ' + j.cnt.have : j.title.replace(' missing', ' found'); if (j.pig && S(R, j.pig).phase === 'gone') x.open = false; if (j.num && x.num <= 0) { x.open = false; x.today = null; }
      x.place = j.pig ? R.pigs[j.pig].place : j.place; return x;
    }).filter((x) => x.open || x.today).concat(penless(R).map((k) => ({ id: 'np' + k, kind: 'ask', own: ['form', 'move'], pig: k, place: R.pigs[k].place, title: 'Needs a pen', line: 'Came from ' + (R.pigs[k].home ? M.rooms[R.pigs[k].home[0]].name : R.name), open: true, day: 1 })),
      paints(R).map((b) => ({ id: 'pt' + b.e.id, kind: 'ask', own: ['name', b.e.id], place: b.e.place, paint: b.e.paint, title: pl(b.left, 'pig') + (b.e.task === 'ret' ? ' returned' : ' in heat') + ', no number yet', line: 'Painted ' + (b.e.paint ? b.e.paint.toLowerCase() + ' ' : '') + by(b.e), open: true, day: today() - dayOf(b.e.t) + 1 })),
      orphanAt(R).map((p) => ({ id: 'or' + p, kind: 'ask', own: ['form', 'foster'], hot: 1, place: p, title: pl(orphans(R, p), 'piglet') + ', no sow', line: 'Foster them today', open: true, day: 1 })));
  });
}
/* every job she ever had, also the ones that are over: for her story */
const everJobs = (R, k) => rawJobs().filter(({ Q, j }) => { if (!j.pig) return false; const w = nowAt()[Q.id + '|' + j.pig]; return w ? w[0] === R.id && w[1] === k : Q === R && j.pig === k; }).map((x) => x.j);
const openJobs = (R, kind) => jobs(R).filter((j) => j.open && (!kind || j.kind === kind));
const jobTitle = (j) => j.kind === 'watch' ? j.title + ' · day ' + j.day : j.title;
const by = (e) => (e.about ? e.about[0].toLowerCase() + e.about.slice(1) : dayOf(whenDone(e)) === today() ? hm(whenDone(e)) : whenWord(whenDone(e))) + (e.who === M.me ? '' : ', ' + e.who);
const jobLine = (j) => j.leftN ? j.had + ' of ' + j.num + ' given ' + by(j.last) + ', ' + j.leftN + ' left · dose ' + j.n + ' of ' + j.of : j.twice ? 'Given twice today: ' + j.twice.map((e) => hm(e.t) + ' ' + (e.who === M.me ? 'you' : e.who)).join(', ') : j.kind === 'treat' && !j.open && !j.skip && j.today ? 'Given ' + by(j.today) + (j.over ? ', last dose' : ', next tomorrow') : j.kind === 'treat' ? 'Dose ' + Math.min(j.n, j.of) + ' of ' + j.of + (j.n === 1 && j.late ? ', not started' : '') + (j.tried ? ' · ' + (dayOf(j.tried.t) === today() ? hm(j.tried.t) : whenWord(j.tried.t).split(' ')[0]) + ' ' + ({ 'Could not catch her': 'not caught', 'Medicine is out': 'medicine out', 'Pig already better': 'already better' }[j.tried.a] || j.tried.a.toLowerCase()) : j.how ? ' · ' + j.how : '') : (j.slot && j.line ? j.line.replace(/^Stall \d+(, ?|$)/, '').replace(/^./, (c) => c.toUpperCase()) : j.line) || (j.rep && j.kind === 'fix' ? 'Reported ' + by(j.rep) : j.rep && j.kind === 'note' ? (j.rep.who === M.me ? 'You' : j.rep.who) : '');
const RANK = { treat: 0, watch: 1, fix: 2, feed: 3, ask: 4, note: 5 };
const jobsOf = (R, k) => jobs(R).filter((j) => j.pig === k && j.kind !== 'feed').sort((a, b) => RANK[a.kind] - RANK[b.kind]);
const jobsAt = (R, p) => jobs(R).filter((j) => j.place === p && j.kind !== 'feed').sort((a, b) => RANK[a.kind] - RANK[b.kind]);
const kindsIn = (R) => KINDS.map((k) => ({ k, n: openJobs(R, k).length })).filter((x) => x.n);
/* rows of a list in walking order; doses are grouped by medicine */
const byWalk = (R) => (a, b) => (a.place ? R.at[a.place].i : -1) - (b.place ? R.at[b.place].i : -1) || (a.slot || 0) - (b.slot || 0);

/* ---- places ---- */
const TYPE = {   // cm along the aisle
  stall: { len: 65 }, crate: { len: 180 }, boar: { len: 250 }, sick: { len: 300 }, nurs: { len: 200 },
  pen: { len: 0 },
};
const penLen = (n) => Math.min(2400, Math.max(240, Math.round(n * 225 / 55) * 10));   // 2.25 m2 a sow, lanes 5.5 m deep
function build(R) {   // turns the short room list into places with a position. y counts from the near door
  R.at = {}; R.order = []; let i = 0; R.lanes.forEach((L, li) => {
    let y = 0; L.li = li; L.list = [];
    L.runs.forEach((r) => { const [type, n, o] = r; for (let j = 0; j < n; j++) { const id = L.id + pad(L.list.length + 1), len = type === 'pen' ? penLen(o.size) : TYPE[type].len; const p = Object.assign({ id, type, lane: L.id, li, y, len, i: 0 }, o || {}); R.at[id] = p; L.list.push(id); y += len; } });
    L.len = y;
  });
  R.len = Math.max(...R.lanes.map((l) => l.len));
  /* the way she walks: up one side of the aisle, back down the other, on to the next aisle */
  R.lanes.forEach((L, li) => { const ids = li % 2 ? L.list.slice().reverse() : L.list; ids.forEach((id) => { R.at[id].i = i++; R.order.push(id); }); });
  R.start = R.pigs; fill(R);
  /* drawn size. A place for one pig is always 68 high (the owner found 58 crammed), so a row of stalls is true to itself. Pens are pressed: a pen for 130 is larger than a pen for 14,
     but not nine times, or she scrolls through empty floor */
  const low = typeof matchMedia === 'function' && matchMedia('(max-width: 500px) and (max-height: 700px)').matches, st = low ? 56 : 68;   // on the smallest phone a tall stall would leave three rows in sight
  const one = { stall: st, crate: st, nurs: st, boar: 84, sick: 124 };
  R.lanes.forEach((l) => { let y = 0; l.list.forEach((id) => { const p = R.at[id]; p.py = y; p.ph = one[p.type] || Math.max(p.stalls ? (p.stalls > 12 ? 290 : 204) : 98, p.stalls && p.stalls <= 12 && p.size <= 14 ? 0 : 4.2 * Math.sqrt(p.len)); y += p.ph; }); l.h = y; });
  R.h = Math.max(...R.lanes.map((l) => l.h));
  /* a small room is drawn larger, all of it by the same measure, so that it fills the screen: it stands under its door and never hangs in the middle of nothing */
  const grow = Math.min(1.35, 460 / R.h); if (grow > 1) { R.lanes.forEach((l) => { l.h *= grow; l.list.forEach((id) => { R.at[id].py *= grow; R.at[id].ph *= grow; }); }); R.h *= grow; }
  return R;
}
const pigsIn = (R, p) => (R.inn[p] || []).filter((k) => S(R, k).phase !== 'gone');
/* what a place asks for now, whatever the task: the due production work of its pigs, and its daily work */
const dueAt = (R, p) => once('due' + R.id + p, () => { const ids = [], js = jobsAt(R, p).filter((j) => j.open); let late = js.some((j) => j.late); (R.inn[p] || []).forEach((k) => { const id = dueTask(R, k); if (id) { if (!ids.includes(id)) ids.push(id); if (inTask(R, k, id).c === 'late') late = true; } }); const orph = orphans(R, p); return { ids, js, late: late || orph > 0, c: late || orph ? 'late' : ids.length || js.some((j) => KIND[j.kind].act) ? 'todo' : 'off' }; });   // something to look at is a sign, not work: her pen stays flat
const feedAt = (R, p) => jobs(R).find((j) => j.kind === 'feed' && j.open && j.places.includes(p)) || null;
const isGroup = (R, p) => R.at[p].type === 'pen' || R.at[p].type === 'sick';
const headIn = (R, p) => pigsIn(R, p).reduce((n, k) => n + (R.pigs[k].n || 1), 0);
/* what a room or a pen holds, in one line: the largest group first */
const PH = { open: 'Weaned', bred: 'Bred', preg: 'Pregnant', lact: 'Farrowed', grow: 'Weaned' };
function holds(R, ks) {
  const g = {}; ks.forEach((k) => { const s = S(R, k), w = s.phase === 'boar' ? 'Boar' : s.gilt && s.phase === 'open' ? 'Gilts' : s.empty != null && s.phase === 'open' ? 'Not pregnant' : PH[s.phase]; if (!w) return; const o = g[w] = g[w] || { n: 0, d: [] }; o.n += R.pigs[k].n || 1; if (s.d != null) o.d.push(s.d); });
  return Object.entries(g).sort((a, b) => b[1].n - a[1].n).map(([w, o]) => { const a = Math.min(...o.d), b = Math.max(...o.d); return { w, n: o.n, line: w === 'Boar' || w === 'Gilts' || w === 'Not pregnant' || !o.d.length ? (w === 'Boar' && o.n > 1 ? 'Boars' : w) : w + ' ' + (a === b ? pl(a, 'day') : a + ' to ' + b + ' days') }; });
}
const HURRY = ['far', 'breed', 'heat', 'preg', 'proc', 'move', 'vac', 'ret'];
/* what is due in a pen in the walk, one line for each task, late first */
const dueIn = (R, p) => once('di' + R.id + p, () => { const o = {}; pigsIn(R, p).forEach((k) => TASKS.forEach((id) => { const x = inTask(R, k, id), n = x.leftN || R.pigs[k].n || 1; if (OPEN[x.c] && !roundDone(R, id)) { o[id] = o[id] || { id, n: 0, late: 0 }; o[id].n += n; if (x.c === 'late') o[id].late += n; } })); return Object.values(o).sort((a, b) => (b.late > 0) - (a.late > 0) || HURRY.indexOf(a.id) - HURRY.indexOf(b.id)); });
/* a place in a task. A pen never speaks with the answer of one pig: it says how many, and what */
function placeIn(R, p, id) {
  return once('P' + R.id + p + id, () => {
    const ks = pigsIn(R, p), xs = ks.map((k) => [inTask(R, k, id), inTask(R, k, id).leftN || R.pigs[k].n || 1]), blank = paints(R, p, id), n = (f) => xs.reduce((s, [x, c]) => s + (f(x) ? c : 0), 0);
    if (!isGroup(R, p)) return xs.length ? (xs.find(([x]) => OPEN[x.c]) || xs[0])[0] : OFF;
    const left = n((x) => OPEN[x.c]), late = n((x) => x.c === 'late'), wait = xs.filter(([x]) => x.c === 'wait'), good = n((x) => x.c === 'good'), amber = n((x) => x.c === 'amber'), of = n((x) => x.c !== 'off' || x.past), found = [foundIn(xs), blank.length ? blank.reduce((s, b) => s + b.left, 0) + ' painted, no number' : ''].filter(Boolean).join(', '), o = { left, blank: blank.length, late, of, found, all: headIn(R, p) };
    if (left) return Object.assign(o, { c: late ? 'late' : 'todo', w: '' });
    if (wait.length) return Object.assign(o, { c: 'wait', w: wait.length + ' waits, ' + wait[0][0].w });
    if (!of) return Object.assign(o, OFF);
    return Object.assign(o, { c: amber && amber === of && xs.every(([x]) => x.c === 'off' || x.f === (xs.find(([y]) => y.f) || [{}])[0].f) ? 'amber' : good && good === of ? 'good' : 'off', w: found || TASK[id].none || '', said: 1 });
  });
}
/* the words most pigs of a pen share, for the one line above them */
function shared(R, p) { const c = {}; pigsIn(R, p).forEach((k) => { const w = status(R, k); c[w] = (c[w] || 0) + (R.pigs[k].n || 1); }); const best = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return best ? { w: best, n: c[best], of: headIn(R, p) } : null; }

/* ---- the stops of the walk: every place, every stall in a pen, and the loose pigs of a pen as one stop ---- */
/* Up one side of an aisle, back down the other, then the next aisle. It starts where she starts: at the side of the aisle she opens first, and at the end of the room she comes in by.
   Who starts in the last aisle works back to the first, and takes the nearer side of each aisle first */
const lanesWay = (R) => once('lw' + R.id, () => { const t = (M.turned || {})[R.id] || { s: 0, side: 0 }, n = Math.ceil(R.lanes.length / 2), all = Array.from({ length: n }, (_, i) => i), seq2 = all.slice(t.s).concat(all.slice(0, t.s).reverse()), out = [];
  seq2.forEach((a, i) => { const l = [R.lanes[2 * a], R.lanes[2 * a + 1]].filter(Boolean); if (i ? a < seq2[i - 1] : t.side) l.reverse(); l.forEach((L, j) => out.push({ L, up: (j === 0) !== !!t.far })); }); return out; });
const wayUp = (R, li) => lanesWay(R).find((x) => x.L.li === li).up;
const way = (R) => once('way' + R.id, () => lanesWay(R).flatMap(({ L, up }) => up ? L.list : L.list.slice().reverse()));
function setWay(R, p, farDoor) { const P = R.at[p], L = R.lanes[P.li], i = L.list.indexOf(p), e = farDoor ? L.list.length - 1 - i : i, T = (M.turned || {})[R.id], start = e < Math.max(2, L.list.length * .2); if (i < 0 || !start && T && !T.prov) return;
  /* a pen in the middle of a row, opened first: she goes away from the door, until a second pen shows that she comes back or a beginning of a row says better. The first press of Next makes it hold */
  const far = !start && T && T.p !== p && R.at[T.p].li === P.li ? i < L.list.indexOf(T.p) : farDoor; M.turned = Object.assign({}, M.turned, { [R.id]: Object.assign({ s: Math.floor(P.li / 2), side: P.li % 2, far: far ? 1 : 0 }, start ? {} : { prov: 1, p }) }); ['lw', 'way', 'stops'].concat(TASKS.map((t) => 'stops' + R.id + t)).forEach((k) => { memo.delete(k + R.id); memo.delete(k); }); }
function stops(R, id) {
  return once('stops' + R.id + (id || ''), () => { const out = []; way(R).forEach((p) => { const P = R.at[p]; if (isGroup(R, p)) { for (let s = 1; s <= (P.stalls || 0); s++) out.push({ place: p, slot: s }); if (!P.stalls || pigsIn(R, p).some((k) => !R.pigs[k].slot)) out.push({ place: p, loose: 1 }); } else out.push({ place: p }); }); return out; });
}
const inSlot = (R, p, s) => pigsIn(R, p).find((k) => R.pigs[k].slot === s) || null;

/* ---- Finish ---- */
function finishRound(R, id) { const t = taskOf(R, id), ks = t.keys.filter((k) => inTask(R, k, id).c === 'todo'), key = ROUND(id, M.now).key; const e = add({ do: 'finish', room: R.id, task: id, round: key, n: ks.length, exp: t.exp.length }); add({ do: 'round', task: id, room: R.id, pigs: ks, with: e.id }); return e; }
const lastIn = (R) => live().filter((e) => e.room === R.id && e.who).sort((a, b) => a.t - b.t).pop();
const visit = (R) => live().filter((e) => e.do === 'visit' && e.room === R.id).pop();
/* late has one answer for every view: some of it is over its time, or nobody walked a round that was due */
const overN = (R, t) => t.id === 'far' ? t.keys.filter((k) => overBy(S(R, k))).length : 0;
const isLate = (R, t) => !t.done && (t.late > 0 || !!stale(R, t.id) || overN(R, t) > 0 || t.id === 'heat' && !!missedRound(R));
const lateSay = (R, t) => t.done ? '' : [t.late ? lateW(t) : '', stale(R, t.id), overN(R, t) ? overN(R, t) + ' overdue' : '', t.id === 'heat' && !stale(R, 'heat') && missedRound(R) ? 'morning not finished' : ''].filter(Boolean).join(', ');   // the same words in the small card, on the plan, in Finish and on Home
const inOrder = (R, l) => l.slice().sort((a, b) => !!a.done - !!b.done || (overN(R, b) > 0) - (overN(R, a) > 0) || isLate(R, b) - isLate(R, a));   // the same order on the card of the room, behind its name, and in Finish
function leftIn(R) {   // what is open in the room now
  const o = []; inOrder(R, tasks(R)).forEach((t) => { if (t.left) o.push({ task: t.id, n: t.left, w: taskName(t.id), late: t.late, busy: t.busy, t }); }); kindsIn(R).forEach((x) => { if (KIND[x.k].act) o.push({ kind: x.k, n: x.n, w: KIND[x.k].name, late: openJobs(R, x.k).filter((j) => j.late).length }); }); return o;
}
/* a batch can stand in several rooms: the app adds them up */
function batchRooms(id, batches) { return Object.values(M.rooms).filter((R) => !R.hard).map((R) => { const ks = Object.keys(R.pigs).filter((k) => batches.includes(R.pigs[k].batch) && inTask(R, k, id).c !== 'off'); const t = taskOf(R, id); return { R, n: ks.length, left: t.done ? 0 : ks.filter((k) => OPEN[inTask(R, k, id).c]).length, done: !!t.done }; }).filter((x) => x.n); }
/* look up a pig or a pen: this room first, then the others */
function lookup(R, q) {
  q = q.trim().toUpperCase(); if (!q) return { here: [], else: [] }; const hit = (Q) => { const out = []; Q.order.forEach((p) => { if (p.startsWith(q)) out.push({ R: Q, place: p, pig: isGroup(Q, p) ? null : pigsIn(Q, p)[0] || null, rank: p === q ? 0 : 1 }); }); if (/^\d+$/.test(q)) Object.keys(Q.pigs).forEach((k) => { const a = Q.pigs[k]; if (!a.tag) return; const gone = S(Q, k).phase === 'gone', l = last4(a.tag), r = l === q || a.tag === q ? 0 : l.startsWith(q) ? 1 : l.includes(q) ? 2 : -1; if (r >= 0 && !(gone && r > 0)) out.push({ R: Q, place: a.place, pig: k, rank: r, gone }); }); return out.sort((a, b) => a.rank - b.rank || Q.at[a.place].i - Q.at[b.place].i); };
  return { here: hit(R), else: Object.values(M.rooms).filter((Q) => Q !== R && !Q.hard).flatMap(hit).sort((a, b) => a.rank - b.rank) };
}
