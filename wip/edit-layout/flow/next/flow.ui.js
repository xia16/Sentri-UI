// ---------- Edit layout, the joined flow: one room, one tray of pen types, drag onto a lane, say how many ----------
// Everything here only runs when flowOn(u): Edit layout inside a room, started from a lay* start or from the Farm view of such a start.
const ROWS_ICO = 'M4 5h10 M4 9h10 M4 13h6 M20 8v7a4 4 0 0 1-4 4h-3 M15.500 16.500L13 19l2.500 2.500';
// does a field of four sides (points [x, z], in order) lie on any part of a box { x0, z0, x1, z1 }? Pure.
function quadMeets(P, f) {
  const C = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]];
  return ![P, C].some((A) => A.some((a, k) => { const b = A[(k + 1) % 4], d = (q) => (b[1] - a[1]) * (q[0] - a[0]) - (b[0] - a[0]) * (q[1] - a[1]), p = P.map(d), c = C.map(d); return Math.max(...p) <= Math.min(...c) || Math.max(...c) <= Math.min(...p); }));
}
// the gaps in the row of a room that are wide enough for a copy of it, the nearest first: { back, gap: how far the copy stands from the room }. fs: the
// rooms { id, x0, x1, z0, z1 }, dn: the row runs along z, g: the way kept to a neighbour. Pure.
function dupHoles(fs, id, dn, g) {
  const a = dn ? 'z' : 'x', c = dn ? 'x' : 'z', me = fs.find((f) => f.id === id), w = me[a + '1'] - me[a + '0'], row = fs.filter((f) => Math.min(f[c + '1'], me[c + '1']) - Math.max(f[c + '0'], me[c + '0']) > 0.5).sort((p, q) => p[a + '0'] - q[a + '0']), out = [];
  for (let i = 1; i < row.length; i++) { const lo = row[i - 1][a + '1'], hi = row[i][a + '0']; if (hi - lo < w - 0.05) continue; const k = Math.min(g, (hi - lo - w) / 2 > 0 ? (hi - lo - w) / 2 : 0); if (lo >= me[a + '1'] - 0.05) out.push({ back: false, gap: Math.max(0, lo + k - me[a + '1']) }); else if (hi <= me[a + '0'] + 0.05) out.push({ back: true, gap: Math.max(0, me[a + '0'] - hi + k) }); }
  // (and past its last room on either side, where rooms stand right beside it: the ground there is free)
  const last = row[row.length - 1], one = row[0]; if (last !== me) out.push({ back: false, end: true, gap: last[a + '1'] + g - me[a + '1'] }); if (one !== me) out.push({ back: true, end: true, gap: me[a + '0'] - one[a + '0'] + g });
  return out.sort((p, q) => p.gap - q.gap);
}
// the first pens of a room with a set size: one more than fits behind the usual walkway, when 1.2 m at the door is still left. Pure.
// '12 nursery pens', '1 T-pen'. Pure.
// a store behind the last pens takes the whole gap when that is no longer than 6 m, else 2.4 m. Pure.
// the number of pigs that has as much floor each as before, when the pen got a quarter larger or smaller, or more; else 0. Pure.
// what happened to a room's size, for the line beside it: '1.8 m longer', '0.6 m wider', '1.8 m longer, 0.6 m wider'. a, b: [across, along] in cm as it lies
// on the farm, before and after. Pure.
function penWord(name, n) { const s = String(name).replace(/ \(.*\)$/, ''), c = s.indexOf(','), a = c < 0 ? s : s.slice(0, c); const w = /^[A-Z]([A-Z]|-)/.test(a) ? a : a.charAt(0).toLowerCase() + a.slice(1); return n + ' ' + (n === 1 || /s$/.test(a) ? w : /[bcdfghj-np-tvwxz]y$/i.test(w) ? w.slice(0, -1) + 'ies' : w + 's') + (c < 0 ? '' : s.slice(c)); }
function oneMore(n, len, w) { return n > 0 && len - (n + 1) * w >= 120 && len - (n + 1) * w < 240 ? n + 1 : n; }
function storeLen(free) { return free >= 120 && free <= 600 ? free : 240; }
// how many pens of another width stand where a group stood; free: the floor behind it, taken when it is less than one of the old pens. Pure.
function swapN(len, free, w0, w, step) { const n = Math.floor((len + (free > 0 && free < w0 ? free : 0) + 1) / w); return Math.max(step, n - n % step); }
// the stage a name speaks of ('Sick room' -> 'Sick pigs'), '' when it says nothing about it. Pure.
function stageOf(nm) {
  return /sick|hospital/i.test(nm) ? 'Sick pigs' : /farrow|lactat|litter/i.test(nm) ? 'Farrowing' : /gest|breed|mating|service|insemin|pregnan|dry sow|group|loose|sows?( \d+)?\s*$/i.test(nm) ? 'Breeding and gestation' : /nurs|wean/i.test(nm) ? 'Nursery' : /finish|grow|fatten/i.test(nm) ? 'Finishing' : /boar|gilt/i.test(nm) ? 'Boars and gilts' : /isolat/i.test(nm) ? 'Sick pigs' : '';
}
const USE_STAGE = { Gestation: 'Breeding and gestation', Farrowing: 'Farrowing', Nursery: 'Nursery', Finishing: 'Finishing', Boars: 'Boars and gilts', Gilts: 'Boars and gilts', Sick: 'Sick pigs' };
// the doors that a door on a wall can stand opposite of. w: the wall (site cm): a point of it, the way along it and the way out. Out of the room only over a corridor: at most 6 m, with no other room between
const doorsAcross = (sites, fps, w) => sites.filter((s) => !(s.room === w.room && s.k === w.k) && s.nx * w.nx + s.nz * w.nz < -0.98).map((s) => { const dx = s.x - w.x, dz = s.z - w.z; return { o: dx * w.tx + dz * w.tz, far: dx * w.nx + dz * w.nz, to: { x: s.x, z: s.z }, room: s.room }; }).filter((q) => {
  if (q.room === w.room) return q.far < -100;
  if (q.far < -40 || q.far > 600) return false;
  const x = (q.to.x - w.nx * q.far / 2) / 100, z = (q.to.z - w.nz * q.far / 2) / 100, hx = Math.max(0, Math.abs(w.nx) * q.far / 200 - 0.2), hz = Math.max(0, Math.abs(w.nz) * q.far / 200 - 0.2);
  return !fps.some((f) => f.id !== w.room && f.id !== q.room && f.x0 < x + hx && f.x1 > x - hx && f.z0 < z + hz && f.z1 > z - hz);
});
// the one of those places that holds a door that is pointed at that place: the nearest one within reach
const doorCatch = (stops, at, reach) => stops.filter((q) => Math.abs(q.o - at) <= reach).sort((p, q) => Math.abs(p.o - at) - Math.abs(q.o - at))[0] || null;
// from a point straight over the floor to the wall it meets first
const acrossTo = (cps, u, v, du, dv) => { let far = 1e9; cps.forEach((p, i) => { const q = cps[(i + 1) % cps.length], eu = q[0] - p[0], ev = q[1] - p[1], den = du * ev - dv * eu; if (Math.abs(den) < 1e-6) return; const s = ((p[0] - u) * ev - (p[1] - v) * eu) / den, k = ((p[0] - u) * dv - (p[1] - v) * du) / den; if (s > 1 && k >= 0 && k <= 1) far = Math.min(far, s); }); return far > 1e8 ? [u, v] : [u + du * far, v + dv * far]; };
// the pens of a lane in one line, those of one name together: '50 × Gestation stall'. Pure.
function runsSay(runs, nm) { const by = new Map(); runs.forEach((q) => { const k = nm(q.type); by.set(k, (by.get(k) || 0) + q.n); }); return [...by].map((q) => q[1] + ' × ' + q[0]).join(', '); }
// the pen types that stand most often on the farm, those for this stage first, a name only once (in the size there are most of). Pure.
function usedMost(rooms, types, stage, max) {
  const n = {}, by = {}; rooms.forEach((r) => (r.lanes || []).concat(r.ends || []).forEach((l) => (l.runs || []).forEach((u) => { n[u.type] = (n[u.type] || 0) + (u.n || 1); })));
  types.forEach((t) => { if (!n[t.id] || t.space) return; const b = by[t.name] || (by[t.name] = { t: t, top: 0, all: 0 }); b.all += n[t.id]; if (n[t.id] > b.top) { b.top = n[t.id]; b.t = t; } });
  const own = (b) => (stage && USE_STAGE[(b.t.uses || [])[0]] === stage ? 1 : 0); return Object.keys(by).map((k) => by[k]).sort((a, b) => own(b) - own(a) || b.all - a.all).slice(0, max).map((b) => b.t);
}
// a number as people type it: digits and marks of an input method, a decimal comma, a unit behind it. { v }: centimetres, or pieces where o.n is the word for one (or ''); { no }: why it can not be taken; {}: nothing was typed.
// o.lo, o.hi: the least and the most (o.soft: whoever asks looks at the most); o.in: the unit of the field ('m' when it is not given); o.cm: a plain number from here on is centimetres in a field in metres (240 is 2.4 m); o.zero: 0 goes too
const NUM_U = { m: 100, meter: 100, metre: 100, '\u7c73': 100, cm: 1, '\u5398\u7c73': 1, '\u516c\u5206': 1, mm: 0.1, '\u6beb\u7c73': 0.1 };
function numOf(t, o) {
  let s = String(t == null ? '' : t).normalize('NFKC').replace(/\s/g, '').replace(/\u3002/g, '.').replace(/[\u2212\u2013\u2014]/g, '-').toLowerCase(); if (!s) return {}; const pcs = o.n != null; if (pcs) s = s.replace(/^(\d{1,3})[.,](\d{3})(?!\d)/, '$1$2');
  const m = /^([+-]?)(\d*)(?:[.,](\d*))?([^\d.,+-]*)$/.exec(s), u = m && m[4], k = u && (NUM_U[u] || NUM_U[u.replace(/s$/, '')]), x = m && (m[2] || m[3]) ? +(m[1] + (m[2] || 0) + '.' + (m[3] || 0)) : NaN, cm = o.in === 'cm', deg = o.in === '\u00b0';
  if (x !== x || (pcs || deg ? k || (deg && u && u !== '\u00b0') : u && !k)) return { no: 'Type a number' }; if (pcs && x % 1) return { no: 'Type a whole number' };
  let v = pcs || deg ? x : Math.round(x * (k || (cm ? 1 : 100))); if (!u && !cm && !pcs && !deg && x >= o.cm && (x >= 60 || !(x % 1)) && x >= o.lo && x <= Math.min(o.hi, 3000)) v = Math.round(x);
  const say = (c) => (pcs ? c + (o.n && ' ' + o.n + (c === 1 ? '' : 's')) : deg ? c + o.in : cm ? c + ' cm' : +(c / 100).toFixed(2) + ' m'), z = o.zero && !v; if (!z) { if (v < o.lo) return { no: 'At least ' + say(o.lo) + (o.zero ? ', or 0 for none' : '') }; if (v > o.hi && !o.soft) return { no: 'At most ' + say(o.hi) }; } return { v: v };
}
// from which plain number on centimetres are meant in a field in metres that goes up to hi cm
const cmFrom = (hi) => Math.max(60, hi / 50), FL_WAY = { lo: 40, hi: 3000, cm: 60, zero: true }, FL_OFF = { lo: 0, hi: 3000, cm: 60 }, FL_NPEN = { n: 'pen', lo: 1, hi: 300 }, FL_NPIG = { n: 'pig', lo: 1, hi: 3000 }, FL_NROOM = { n: 'room', lo: 1, hi: 40 }, FL_COR = { lo: 60, hi: 2000, cm: 60 }, FL_XW = { lo: 40, hi: 1000, cm: 20 }, FL_APART = { lo: 0, hi: 10000, cm: 200 };
function pigsAsk(per, a0, a1) { const n = Math.round(per * a1 / a0); return a0 > 0 && Math.abs(a1 / a0 - 1) >= 0.25 && n > 0 && n !== per ? n : 0; }
// a finger that goes up or down on a row of a list scrolls the list; sideways it takes the row out of it. Pure.
function flSwipe(e, d) { return e.pointerType === 'touch' && Math.abs(e.clientY - d.y0) >= Math.abs(e.clientX - d.x0); }
function sizeSay(a, b) {
  // (turned by a quarter it has the same walls the other way round: no size changed)
  if (Math.abs(a[0] - b[1]) < 5 && Math.abs(a[1] - b[0]) < 5 && Math.abs(a[0] - a[1]) >= 5) return '';
  const say = (d, up, dn) => (Math.abs(d) < 5 ? '' : +(Math.abs(d) / 100).toFixed(1) + ' m ' + (d > 0 ? up : dn)); return [say(b[1] - a[1], 'longer', 'shorter'), say(b[0] - a[0], 'wider', 'narrower')].filter(Boolean).join(', ');
}
Object.assign(Component.prototype, {
  flEd() { const u = this.ui && this.ui(); return !!this.FLOWMODE && !!u && u.vm === 'edit'; },
  flowOn(u) { u = u || this.ui(); return !!this.FLOWMODE && u.vm === 'edit' && u.view === 'room' && !!u.ready; },
  // add: false | 'lane' | 'door' | 'dev' (what the top bar's Add is placing); pk: the one thing picked that is not a lane ({k:'door',i} | {k:'dev',id} | {k:'room'})
  flNew() { window.__flow = this; return { rev: 0, add: false, addDev: null, pk: null, sel: null, selN: 0, drag: null, count: null, choice: null, gap: null, gapEdit: null, mv: null, zoom: false, msg: '', msgUndo: false, tg: [], hold: null, noteLane: null, ren: false, countClosedAt: 0, based: '', focusReq: '', rnTxt: null, gd: null }; },
  // a pen type goes into a lane by this many pens at a time (2 for a pair type; the pen agent's flTypeStep)
  flStep(type) { const s = this.flTypeStep ? this.flTypeStep(type) : 1; return s >= 2 ? Math.round(s) : 1; },
  flRoundN(n, step) { return step > 1 ? Math.max(step, Math.round(n / step) * step) : Math.max(1, Math.round(n)); },
  flowReset() { const keep = this.FL && this.FL.hold; this.FL = this.flNew(); this.FL.hold = keep || null; this.flBump(); },
  // (the copies of a room were in view with it: when they are not wanted, the room is framed again as it was)
  flBump() { if (!this.FL) this.FL = this.flNew(); this.flContOff(); if (this.flDupS && !(this.FL.pk && this.FL.pk.dup)) { this.flDupS = false; this.flSeen = ''; if (this.ui().view === 'room') this.reframe(450); } this.FL.rev++; this.flSig = ''; this.dirty = true; const u = this.ui(), rm = (this.rooms || []).find((x) => x.id === u.roomId); if (rm) this.paintRoom(rm); },
  flRoom() { const u = this.ui(); return this.roomById(u.roomId); },
  flRm() { const u = this.ui(); return (this.rooms || []).find((x) => x.id === u.roomId); },
  // what the pens and walkways of a room take, across and along: what is tried out before a click has to give the same as the click (fit_walkways, was)
  flTakes(r) { const g = this.E.roomGeom(r, this.tmap()); return [g.dW, g.dL]; },
  // the document changes without the engine's own toast: a problem is said in one plain line
  flRaw(ops) {
    const r0 = this.flRoom(), shut = r0 && r0.base && [].concat(ops).some((o) => o && o.op === 'set_room' && o.base === null) ? { id: r0.id, base: r0.base, aisle: r0.aisle } : null; // (see flOpens)
    // in the flow a room that grows moves the rooms in its way over, as far as it grew (the gaps between them stay)
    const P = { place_lane: 1, add_run: 1, set_run: 1, split_run: 1, split_lane: 1, fill_lane: 1, set_walkway: 1, set_pen_size: 1, set_lane: 1, set_cont: 1, move_lane: 1, move_run: 1, add_end_row: 1, set_end_row: 1, draw_pen: 1, add_pillar: 1, set_pillar: 1, set_room_size: 1 };
    // (what is taken away makes the room smaller: the rooms that had moved over for it come back)
    const Q = { remove_lane: 1, remove_run: 1, remove_end_row: 1 };
    ops = [].concat(ops).map((o) => (o && (P[o.op] || Q[o.op]) && o.push == null ? Object.assign({ push: true }, o) : o));
    // a room with a set size keeps it: its walkways give way to what is added
    const big = {}, need = {}; ops.forEach((o) => { if (!o || !(P[o.op] || Q[o.op]) || o.op === 'move_lane' || o.op === 'set_walkway') return; const q = this.M().rooms.find((x) => x.id === o.room); if (q && (o.op === 'set_room_size' ? o.w != null : !this.E.roomOpen(q))) big[o.room] = big[o.room] || o.op === 'set_room_size' || o.op === 'place_lane' || o.op === 'remove_end_row' || o.op === 'remove_lane'; if (q && big[o.room] != null && !need[o.room]) need[o.room] = this.flTakes(q); });
    // (a wall that is pulled moves only itself: the engine sees to its walkways)
    ops.forEach((o) => { if (o && o.op === 'set_room_size' && o.side) delete big[o.room]; });
    if (!ops.some((o) => o && o.op === 'fit_walkways')) ops = ops.concat(Object.keys(big).map((id) => ({ op: 'fit_walkways', room: id, out: !big[id], was: need[id], soft: !ops.some((o) => o && o.op === 'set_room_size' && o.room === id) })));
    // rows never turn round by themselves: what a lane faced before a width, a door or another lane changed, it faces after
    const ids = [...new Set(ops.map((o) => o && o.room).filter(Boolean))], tm = this.tmap(), fc = {}, nm = {}, hd = {}, find = (id) => this.M().rooms.find((x) => x.id === id);
    ids.forEach((id) => { const q = find(id); if (!q) return; fc[id] = this.E.facings(q, tm); const n = this.E.rowNames(q); nm[id] = new Map(q.lanes.map((l, i) => [l, n[i]])); const g = this.E.roomGeom(q, tm); hd[id] = { open: this.E.roomOpen(q), g: g, at: g.doors.findIndex((x) => x.main) }; });
    const lie = () => { const M = this.M(); return JSON.stringify([M.rooms.map((q) => ids.indexOf(q.id) < 0 && [q.id, q.at]), M.sections, M.zones]); }, lay0 = lie(), res = this.E.applyOps(this.M(), ops, { mutate: true });
    // (one step made the room larger and the next one smaller again: nothing stands elsewhere, so nothing is said)
    if (res.changes.some((c) => /moved over to make room$/.test(c)) && lie() === lay0) res.changes = res.changes.filter((c) => !/moved over to make room$/.test(c));
    if (!res.problems.length) ids.forEach((id) => { const q = find(id); if (!q || !fc[id] || ops.some((o) => o && o.op === 'room_back' && o.room === id)) return; const now = this.E.facings(q, this.tmap()), names = this.E.roomGeom(q, this.tmap()).lanes; names.forEach((ln) => { /* (by the lane itself: a new one may have got the letter of a space) */ const row = q.lanes[ln.i], b = fc[id][nm[id].has(row) ? nm[id].get(row) : [...nm[id]].some((x) => x[1] === ln.name && q.lanes.indexOf(x[0]) >= 0) ? '' : ln.name]; if (!b || !now[ln.name] || b === now[ln.name] || ops.some((o) => o && o.op === 'set_lane' && (o.flip !== undefined && (o.lane === ln.i || o.lane === ln.name) || o.name))) return; if (row.flip) delete row.flip; else row.flip = true; }); });
    if (!res.problems.length) ids.forEach((id) => { const q = find(id); if (q && hd[id] && !ops.some((o) => o && o.room === id && o.side && o.op === 'set_room_size')) this.flSizeKeeps(q, hd[id], ops.some((o) => o && o.room === id && /^set_(room_size|outline)$/.test(o.op))); });
    if (res.changes.length) this.lastCh = res.changes[0]; if (shut && !res.problems.length) this.FL.closed = Object.assign(shut, { now: JSON.stringify(r0.aisle) });
    if (!res.problems.length && ops.some((o) => o && (o.pattern === 'mirror-pairs' || /^(fill_lane|add_run|set_pen_type|copy_pen_type|set_pen_size)$/.test(o.op)))) this.flShare(ids, ops.some((o) => o && /^(set|copy)_pen_type$/.test(o.op)));
    this.bump();
    return res;
  },
  // what a room keeps when its walls get a size of their own. The strip along a side wall, which nobody typed, goes on being a walkway: else the shallow pens of the lane
  // there would jump over to that wall. And the main door nobody placed stays where it stood, when the lanes begin where they did: the wider wall is no reason for it to go
  flSizeKeeps(q, h, sized) {
    const g = this.E.roomGeom(q, this.tmap()), au = q.aisle && q.aisle.auto;
    const own = (k, v) => { q.aisle = Object.assign({}, q.aisle, v != null ? { [k]: v } : null, { auto: Object.assign({}, q.aisle.auto) }); delete q.aisle.auto[k]; q.aisle.kept = Object.assign({}, q.aisle.kept, { [k]: q.aisle[k] }); };
    if (h.open && !this.E.roomOpen(q) && au) {
      g.lanes.forEach((l) => { const w = h.g.lanes.find((x) => x.name === l.name), k = l.hold < 0 ? 'left' : 'right'; if (w && w.hold !== l.hold && au[k] != null) own(k); });
      // (lanes that stood in the middle of a wider row across do not go to the wall for it)
      const x0 = Math.min(...h.g.lanes.map((l) => l.x0)), by = x0 - Math.min(...g.lanes.map((l) => l.x0)); if (by > 15 && au.left != null && Math.max(...g.lanes.map((l) => l.x1)) + by <= Math.max(...q.outline.map((p) => p[0])) + 1) {
        own('left', Math.round(x0));
        // (what that leaves along the other wall is all the strip there has: kept wider, the next thing added in the room would push every lane to the wall after all)
        const left = Math.max(0, Math.round(Math.max(...q.outline.map((p) => p[0])) - Math.max(...g.lanes.map((l) => l.x1)) - by)); if (q.aisle.right > left) { q.aisle.right = q.aisle.auto.right = left; delete q.aisle.kept.right; }
      }
    }
    const i = h.at, o = (q.doors || [])[i], a = h.g.doors[i], b = g.doors[i]; if (!sized || !o || !o.auto || !a || !b || a.side !== 'front' || b.side !== 'front' || Math.abs(o.offset - a.offset) > 1 || Math.abs(b.u - a.u) < 300) return;
    if (g.lanes.length === h.g.lanes.length && g.lanes.every((l, k) => Math.abs(l.x0 - h.g.lanes[k].x0) < 1)) delete o.auto;
  },
  // the side wall a pen's feeder stands on (or, without one there, its drinker): 'left', 'right', or '' when there is none or one on both
  flShareOf(t) {
    if (!t || t.pair || t.space) return ''; let sp, ps; try { sp = PEN_KIT.specForType(t); if (sp.kind === 'stall' || ['crate', 'diag', 'swing', 'ffarrow', 'twin'].indexOf(PEN_KIT.baseOf(t)) >= 0) return ''; ps = t.parts || PEN_KIT.partsOfSpec(sp); } catch (e) { return ''; }
    for (const re of [/feed|trough|tube|wetdry/i, /drink|water|nipple|bowl/i]) { const at = ps.filter((p) => re.test(String(p.kind || p.k || p.id)) && /^(left|right)$/.test(p.at)).map((p) => p.at); if (at.length) return at.every((x) => x === at[0]) ? at[0] : ''; }
    return '';
  },
  // pens in pairs share what stands on their side wall: its type says which side that is. A type that is also in another room only gets it when nothing turns round there
  flShare(ids, edited) {
    const M = this.M(), use = (r) => (r.lanes || []).concat(r.ends || []).reduce((a, l) => a.concat((l.runs || []).filter((u) => u.pattern === 'mirror-pairs').map((u) => u.type)), []);
    new Set([].concat(...M.rooms.filter((r) => ids.indexOf(r.id) >= 0 || edited).map(use))).forEach((id) => {
      const t = M.types.find((x) => x.id === id), want = this.flShareOf(t); if (!t || (t.share || '') === want) return;
      const rest = edited || t.share ? [] : M.rooms.filter((r) => ids.indexOf(r.id) < 0 && use(r).indexOf(id) >= 0), sig = () => { const D = this.E.derive(M); return rest.map((r) => D.room[r.id].pens.map((p) => (p.type === id && p.mirror ? 1 : 0)).join('')).join('|'); }, was = rest.length ? sig() : '';
      if (want) t.share = want; else delete t.share; if (rest.length && sig() !== was) delete t.share;
    });
  },
  // a room whose size was not given (open) never shrinks below the size it showed when it was opened; it still grows with its lanes
  flEnsureBase(rid, mn) {
    const r = rid ? this.roomById(rid) : this.flRoom(); if (!r || !this.E.roomOpen(r)) return;
    const g = this.E.roomGeom(r, this.tmap()); if (!g) return; mn = mn || {};
    const W = Math.round(Math.max(g.W, mn.w || 0)), L = Math.round(Math.max(g.L, mn.l || 0)), base0 = r.base, ops = [{ op: 'set_room', room: r.id, base: { w: W, l: L } }];
    // a door nobody moved opens on the aisle nearest the middle, so it would jump when a lane is added: it is pinned where it stands
    const md = g.doors && g.doors.find((x) => x.main);
    if (md && !(Array.isArray(r.doors) && r.doors.length) && !(r.door && r.door.offset != null)) ops.push({ op: 'move_door', room: r.id, door: 'main', offset: Math.round(md.offset), auto: true });
    this.E.applyOps(this.M(), ops, { mutate: true });
    // (held at the size it shows, some rooms would come out bigger: a lane that fills the whole room gets a walkway. Such a room is left as it is)
    const g2 = this.E.roomGeom(r, this.tmap()); if (g2.W > W + 1 || g2.L > L + 1) { if (base0) r.base = base0; else delete r.base; }
    if (r.base) (this.flBases = this.flBases || new Set()).add(r.id + JSON.stringify(r.base));
  },
  // the main door nobody moved is held where it stands now, so that what is done next moves it only when a lane comes to stand in front of it
  // (one that stands in a narrow walkway, less wide than usual, keeps to the place it came from)
  flDoorPin(r) {
    if (!r) return; const g = this.E.roomGeom(r, this.tmap()), i = g.doors.findIndex((x) => x.main), d = g.doors[i], own = Array.isArray(r.doors) && r.doors.length; if (!d || d.side !== 'front' || d.lim != null || (own ? !d.auto : r.door && r.door.offset != null)) return;
    if (!own || Math.abs(r.doors[i].offset - d.offset) >= 1) this.E.applyOps(this.M(), [{ op: 'move_door', room: r.id, door: 'main', offset: Math.round(d.offset), auto: true }], { mutate: true });
  },
  // how far the main door nobody moved stands from the place it is held at: 0, or more once a lane pushed it aside
  flDoorAway(r) { const i = (r.doors || []).findIndex((x) => x.main), o = r.doors && r.doors[i], d = o && o.auto && this.E.roomGeom(r, this.tmap()).doors[i]; return d ? d.offset - o.offset : 0; },
  // (flop asks only when something was moved or changed: a door that nobody placed is not missed where it was when a lane, a space or pens are added; one that somebody placed is flDoorsClear)
  // what a lane in front of the main door did to it: '' when it stands where it stood before (by0: flDoorAway then), else the words for it
  // (nb0: flDoorBeside then. A door that went along with its walkway, between the same lanes and as far from one of them, did not move for who looks at it)
  flDoorWent(r, by0, nb0) {
    const i = (r.doors || []).findIndex((x) => x.main), o = r.doors && r.doors[i], g = o && o.auto && this.E.roomGeom(r, this.tmap()), d = g && g.doors[i], by = d ? d.offset - o.offset - (by0 || 0) : 0; if (Math.abs(by) < 15) return '';
    const nb = nb0 && this.flDoorBeside(r); if (nb && nb.k === nb0.k && nb.k !== '-' && nb.a.some((x, j) => x != null && Math.abs(x - nb0.a[j]) < 15)) return '';
    return this.flDoorSay(g, d.u - by * (d.tu || 1), d.u);
  },
  // the lanes on both sides of the main door, by name, and how far it is from each (cm)
  flDoorBeside(r) {
    const i = (r.doors || []).findIndex((x) => x.main), o = r.doors && r.doors[i], g = o && o.auto && this.E.roomGeom(r, this.tmap()), d = g && g.doors[i]; if (!d) return null;
    const L = g.lanes.filter((l) => !l.inline), a = L.filter((l) => l.x1 <= d.u).sort((x, y) => y.x1 - x.x1)[0], b = L.filter((l) => l.x0 >= d.u).sort((x, y) => x.x0 - y.x0)[0]; return { k: (a ? a.name : '') + '-' + (b ? b.name : ''), a: [a ? d.u - a.x1 : null, b ? b.x0 - d.u : null] };
  },
  flDoorSay(g, u0, u) { return g.lanes.some((l) => { const m = (l.x0 + l.x1) / 2; return (m - u0) * (m - u) < 0; }) ? 'The door moved to the next walkway' : 'The door moved aside'; },
  // a lane was put in front of a door somebody placed there: that door steps aside, once. One that stood in front of a lane before (shut0) stays, as it does while a lane or a wall is dragged
  flDoorsClear(r, shut0) {
    let t = '';
    this.E.doorsShut(r, this.flGeom()).filter((x) => shut0.indexOf(x.i) < 0).forEach((y) => {
      // (asked again for each: the one before it may have taken the place)
      const g = this.flGeom(), x = this.E.doorsShut(r, g).find((z) => z.i === y.i); if (!x) return;
      if (!this.E.applyOps(this.M(), [Object.assign({ op: 'move_door', room: r.id, door: x.i, offset: x.offset }, x.w < g.doors[x.i].w - 1 ? { w: x.w } : {})], { mutate: true }).problems.length && !g.doors[x.i].auto) t = this.flDoorSay(g, x.u0, x.u); // (a door nobody put there goes along without a word)
    });
    return t;
  },
  // the room's walls in cm: across and along
  // a room's size is said as it lies on the farm, the way it was drawn: a door in another wall does not turn 28 × 17 m into 17 × 28 m
  flSw(r) { return Math.round((r.rot || 0) / 90) % 2 !== 0; },
  flSize(r, g) { r = r || this.flRoom(); g = g || this.flGeom(); let W = g.W; if (r && r.outline && r.outline.length) { const xs = r.outline.map((p) => p[0]); W = Math.max.apply(0, xs) - Math.min.apply(0, xs); } return { W: Math.round(W), L: Math.round(this.flWall(g)) }; },
  flRoomSize(axis, dm) {
    const r = this.flRoom(); if (!r) return;
    this.FL.based = r.id; this.flEnsureBase();
    const s = this.flSize(r), W = Math.max(60, s.W + (axis === 'w' ? dm * 100 : 0)), L = Math.max(60, s.L + (axis === 'l' ? dm * 100 : 0));
    if (W === s.W && L === s.L) return;
    this.flop({ op: 'set_room_size', room: r.id, w: W, l: L, side: this.E.sizeSide(this.M(), r, axis === 'w' ? 0 : 1), clear: true, push: true }, 'Change the room size', 'fl:size:' + this.FL.selN + ':' + axis);
    this.flBump();
  },
  // one user action: ops, rebuild, repaint
  // what a change did to other rooms: a doorway that ended, the rooms that made way
  flTold(res) { return res.changes.filter((c) => / moved over to make room$| no longer share a doorway$/.test(c)).reverse().join(' · '); },
  // (what was said about the step before goes when the next one starts)
  flMsgOld() { const F = this.FL; if (F.msgUndo) { F.msg = ''; F.msgUndo = false; } },
  flop(ops, label, key) {
    const r = this.flRoom();
    if (!r) return { problems: [], info: null };
    // (a name or a device changes nothing about the size: the room is not held for it)
    const still = [].concat(ops).every((o) => /^(rename|add_device|set_device|set_device_pens|move_device|remove_device)$/.test(o.op)); if (this.ui().toast) this.put({ toast: null });
    const shut = [].concat(ops).some((o) => o.op === 'set_room' && o.base === null) && r.base ? { id: r.id, base: r.base, aisle: r.aisle } : null, hull0 = this.hull, based0 = this.FL.based, was = based0 !== r.id ? JSON.stringify({ base: r.base, doors: r.doors, door: r.door }) : '';
    if (this.FL.based !== r.id && !still) { this.FL.based = r.id; this.flEnsureBase(); }
    const door0 = still || [].concat(ops).some((o) => /door|face_room|turn_rows|like_room/.test(o.op)) ? null : JSON.stringify([r.doors, r.door]); if (door0) this.flDoorPin(r); const off0 = door0 ? this.flDoorAway(r) : 0, nb0 = door0 && this.flDoorBeside(r), shut0 = [].concat(ops).some((o) => /^(place_lane|add_run|fill_lane)$/.test(o.op)) ? this.E.doorsShut(r, this.flGeom()).map((x) => x.i) : null;
    this.flMsgOld();
    if (label) this.say(label, key);
    const fp = () => { const g = this.E.roomGeom(r, this.tmap()); return r.at ? [r.at.x, r.at.z, g.W, g.L].join(',') + JSON.stringify((r.doors || []).filter((x) => !x.auto).map((x) => [x.wall, x.offset, x.to && !x.to.auto ? x.to.kind : ''])) + this.E.doorSites(this.M(), [r.id]).filter((s) => s.room === r.id).map((s) => Math.round(s.x) + ',' + Math.round(s.z)).join(';') /* (the main door goes along with the walkway by itself) */ : ''; }, fp0 = fp(), past = () => this.flPast(this.Dv().room[r.id]), past0 = past(), doors0 = !this.flPulling && this.flDrawn() ? this.pathOld() : null, in0 = this.flFitT || this.flAllIn();
    // (a number of pens that is dragged, or typed twice, is one step: the devices go by the pens there were before it, not by a small number on the way)
    { const l = [].concat(ops), o = l.length === 1 && l[0], top = this.hist && this.hist.past[this.hist.past.length - 1], q = this.svFrom; if (key && o && o.op === 'set_run' && o.n != null) { if (!q || q.key !== key || (top !== q.top && top.key !== key)) this.svFrom = { key: key, top: top, v: this.E.servesNow(this.M(), r.id) }; ops = Object.assign({ sv0: this.svFrom.v }, o); } else this.svFrom = null; }
    const res = this.flRaw(ops); if (shut && !res.problems.length) this.FL.closed = Object.assign(shut, { now: JSON.stringify(r.aisle) }); const stepped = shut0 && !res.problems.length ? this.flDoorsClear(r, shut0) : '';
    // (the room was moved on the farm to hold on to a wall there: in here nothing jumps, the view goes along.
    // Not while a ring changes the size of the pens: that starts from the first state at every step, so the shifts would add up and the ring would run away from the hand)
    if (res.slid && !res.problems.length && !/^(deep|wide)$/.test(this.FL.pull)) { this.slidBy = [res.slid.x / 100, res.slid.z / 100].map((v, i) => v + (this.slidBy || [0, 0])[i]); [this.cam, this.tw && this.tw.to, this.tw && this.tw.from, this.flE && this.flE.cam].forEach((c) => { if (c) { c.tx += res.slid.x / 100; c.tz += res.slid.z / 100; } }); }
    this.FL.szW = ''; // (what is said about the size is about this step: a step that changes none says nothing)
    this.sync(this.flAlso(r, res)); const grew = !res.problems.length && fp() !== fp0 ? this.plcGrew(hull0) : ''; { const n = past(); if (n !== past0 && !/^(pens|deep|wide|walk)$/.test(this.FL.pull)) this.reframe(450, n ? '' : 'fit'); } // (pens past a wall: they and the room are in view)
    // the whole room was in view and it grew: the view follows a moment after the last press, and only when the room no longer fits in it
    if (in0 && fp() !== fp0 && !/^(pens|deep|wide|walk)$/.test(this.FL.pull)) { clearTimeout(this.flFitT); this.flFitT = setTimeout(() => { this.flFitT = 0; if (this.FL && !this.FL.ed && this.flRoom() === r) this.reframe(450, 'fit'); }, 350); }
    // a room that grew, or a door added, moved or taken out: the walkways Sentri suggested follow, and the drawn ones with the end at a door that moved
    if (doors0 && !res.problems.length && fp() !== fp0) this.pathsMoved(doors0);
    if (fp() !== fp0 && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true);
    this.FL.noteLane = null;
    // (the picked group came to be the same as the one before it and joined it: that is the picked one now, not the next)
    { const s = this.FL.sel, o = [].concat(ops).pop(), q = res.info; if (!res.problems.length && s && s.run != null && q && q.run != null && o.op === 'set_run' && o.lane === s.lane && o.run === s.run && q.run !== s.run) { this.flJoined(s.lane, s.run, q.run); this.FL.sel = { lane: s.lane, run: q.run }; this.FL.fresh = null; } }
    this.flBump();
    if (res.problems.length && door0 && !was) { const w = JSON.parse(door0); ['doors', 'door'].forEach((k, i) => { if (w[i] == null) delete r[k]; else r[k] = w[i]; }); }
    if (res.problems.length) { if (was) { const w = JSON.parse(was); ['base', 'doors', 'door'].forEach((k) => { if (w[k] === undefined) delete r[k]; else r[k] = w[k]; }); this.FL.based = based0; } this.hlbl = ''; this.flMsg(res.problems[0]); }
    else { const mv = [grew, this.flTold(res)].filter(Boolean).join(' · '); if (mv) this.flMsg(mv, true); else { const t = stepped || (door0 && !shut0 && this.flDoorWent(r, off0, nb0)); if (t) this.flMsg(t); } }
    return res;
  },
  // a group that joined the one before it: after Undo that group is picked again, not the one it had joined, and after Redo the two of them
  flJoined(lane, from, to) { const F = this.FL, h = this.hist; if (h) F.joins = (F.joins || []).concat({ was: h.cur, lane: lane, from: from, to: to }).slice(-20); },
  flJoinBack(s) { const F = this.FL, h = this.hist, top = h && h.past[h.past.length - 1], q = h && s && s.run != null && (F.joins || []).slice().reverse().find((x) => x.lane === s.lane && (x.was === h.cur ? s.run === x.to : top && x.was === top.json && s.run === x.from)); return q ? { lane: s.lane, run: q.was === h.cur ? q.from : q.to } : null; },
  // the rooms a step is seen in: this one, and one behind a wall whose door it shares
  flAlso(r, res) { return [...new Set([r.id].concat(res.rebuild || []))]; },
  flDrawn() { return !!(this.pathsMoved && this.pathDoc && this.pathDoc().some((p) => !p.auto)); },
  flMsg(t, undo) { const F0 = this.FL, m0 = F0.msgA === this.actK && F0.msgUndo && !F0.msgAct && F0.msg; F0.msgA = this.actK; if (m0 && t.indexOf(m0) < 0 && (!undo || / moved over to make room$/.test(m0))) { t = m0 + ' · ' + t; undo = undo || true; } this.FL.msg = t; this.FL.msgUndo = !!undo; this.FL.msgAct = null; this.flBump(); clearTimeout(this.flMsgT); const go = () => { this.flMsgT = setTimeout(() => { if (this.FL && this.FL.msg === t) { this.FL.msg = ''; this.FL.msgUndo = false; this.flBump(); } }, 2600); }; if (!undo) go(); else if (undo !== 'own' && this.ownStep) this.ownStep(() => { const F = this.FL; if (!F || F.msg !== t || !F.msgUndo || F.msgAct) return; F.msgUndo = false; this.flBump(); go(); }); },
  // this very press took the cursor out of a field, and what was typed there was refused: what would hide the reason (Done, Back, Undo, a click beside the room) waits for the next press
  flRefused() { const F = this.FL, k = this.actK || 0, t = this.ui().toast; return !!((F && F.msg && !F.msgUndo && k - F.msgA <= 1) || (t && t.info && k - this.toastA <= 1)); },
  // after pens were edited: the same pens elsewhere in the room, or else in other rooms, can be changed with them in one click
  flSame(rid, from, to) {
    const F = this.FL, M = this.M(), cnt = (r) => (r.lanes || []).concat(r.ends || []).reduce((a, l) => a + (l.runs || []).reduce((b, u) => b + (u.type === from ? u.n : 0), 0), 0), here = cnt(M.rooms.find((r) => r.id === rid) || {}), far = here ? [] : M.rooms.filter((r) => r.id !== rid && cnt(r)); if (!here && !far.length) return;
    const n = here || far.reduce((a, r) => a + cnt(r), 0); this.flMsg(here ? here + (here === 1 ? ' more pen' : ' more pens') + ' of this kind in this room' : n + (n === 1 ? ' pen' : ' pens') + ' of this kind in ' + (far.length === 1 ? far[0].name : far.length === 2 ? far[0].name + ' and ' + far[1].name : far.length + ' other rooms'), true); F.msgAct = { far: !here, no: 'Leave them', left: () => { if (!here) { far.forEach((r) => this.twLeft(r.id)); return; } const r = this.roomById(rid); this.lnNo = this.lnNo || new Set(); if (r) (r.lanes || []).forEach((l, i) => { if ((l.runs || []).some((u) => u.type === from)) this.lnNo.add(rid + ':' + i); }); }, ids: here ? [rid] : far.map((r) => r.id), room: rid, from: from, to: to };
  },
  flSameGo() {
    const F = this.FL, a = F.msgAct; if (!a) return; F.msg = ''; F.msgUndo = false; F.msgAct = null; if (a.go) { a.go(); return; } const ops = [];
    // (from the last group of a lane to the first: groups that come to be the same join)
    this.M().rooms.filter((r) => a.ids.indexOf(r.id) >= 0).forEach((r) => (r.lanes || []).concat(r.ends || []).forEach((l, i) => { for (let k = (l.runs || []).length - 1; k >= 0; k--) if (l.runs[k].type === a.from) ops.push({ op: 'set_run', room: r.id, lane: i, run: k, type: a.to }); }));
    // (groups that come to be the same kind join: the picked one is where its first pen is)
    const s0 = F.sel, L0 = s0 && s0.run != null && this.flLane(this.flGeom(), s0.lane), at0 = L0 && L0.ln.runs[s0.run] ? L0.ln.runs[s0.run].i0 : null;
    if (!ops.length || this.flop(ops, 'Change the same pens too').problems.length) return; if (at0 != null && F.sel === s0) { const k = this.flLane(this.flGeom(), s0.lane).ln.runs.findIndex((q) => !q.space && q.i0 <= at0 && at0 < q.i0 + q.n); if (k >= 0 && k !== s0.run) F.sel = { lane: s0.lane, run: k }; } this.sync(a.ids); if (this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true);
    this.flSame(a.room, a.from, a.to); if (!F.msg) this.flMsg('Changed them all', true);
  },
  // back to the document as it was before step number h0 (no Redo left behind)
  flRevertTo(h0) {
    this.checkpoint();
    const h = this.hist; if (!h) return;
    while (h.past.length > h0) { const e = h.past.pop(); h.cur = e.json; }
    h.future = [];
    this.restoreDoc(h.cur);
    this.put({ hn: (this.ui().hn || 0) + 1 });
  },
  // ----- geometry: a point of the room (u across, v along, centimetres) on the screen -----
  flPt(rm, u, v, y) {
    const g = rm.gm;
    const x = -g.W / 2 + g.ou + u * 0.01, z = g.L / 2 - g.ov - (g.vflip ? g.dL - v * 0.01 : v * 0.01);
    return this.wpos(rm, x, this.Y.YF + (y == null ? 0.05 + (this.flLiftY || 0) : y), z).clone();
  },
  flS(p) { const q = this.eyeSees(p.clone()); return { x: (q.x * 0.5 + 0.5) * this.W, y: (-q.y * 0.5 + 0.5) * this.H }; },
  flScr(rm, u, v, y) { return this.flS(this.flPt(rm, u, v, y)); },
  // where a pen's number may step aside to: along its own pen, front to back, and a little sideways. It never lands on the pen beside it
  flPenAside(L) {
    const rm = this.flRm(), p = L && L.pen; if (!rm || !p || p.shape != null || rm.id !== L.roomId || !this.camera) return null;
    const at = (x, z) => this.flS(this.wpos(rm, p.x + x, this.Y.YF + 0.3, p.z + z).clone()), a = at(0, 0), du = at(p.sx / 2, 0), dv = at(0, p.sz / 2), deep = p.front && p.front[0], D = deep ? du : dv, S = deep ? dv : du, dx = D.x - a.x, dy = D.y - a.y, sx = S.x - a.x, sy = S.y - a.y, out = [];
    if (!(Math.hypot(dx, dy) > 14)) return [10, 16].reduce((l, k) => l.concat([[k, 0], [-k, 0], [0, k], [0, -k]]), []).concat([[24, 0], [0, 24], [0, -24], [40, 0], [-40, 0], [30, 20], [30, -20], [-30, 20], [-30, -20]]); // (a small step first: it stays beside its own pen)
    [0.3, 0.45, 0.6, 0.75, 0.9].forEach((k) => [0, 0.35, -0.35].forEach((s) => [k, -k].forEach((t) => out.push([dx * t + sx * s, dy * t + sy * s])))); const m = Math.hypot(sx, sy) || 1, n = Math.hypot(dx, dy); if (n < 44) [8, 16, 24, 32].forEach((k) => [1, -1].forEach((t) => out.push([dx * t * (1 + k / n), dy * t * (1 + k / n)]))); /* (past the end of its own pen, in the walkway, before it goes along the lane) */ return n > 24 ? out : out.concat([26, -26, 42, -42].map((t) => [sx / m * t, sy / m * t]), [[24, 0], [0, 24], [0, -24], [40, 0], [-40, 0], [30, 20], [30, -20], [-30, 20], [-30, -20]]); /* (a small pen: beside it too, as for the smallest) */
  },
  // how many px beside its own pen a point of the screen lies, 0 on it
  flPenOff(L, x, y) { const rm = this.flRm(), p = L.pen; return this.vwFar([[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => { const s = this.flS(this.wpos(rm, p.x + k[0] * p.sx / 2, this.Y.YF + 0.3, p.z + k[1] * p.sz / 2).clone()); return [s.x, s.y]; }), x, y); },
  // would a pen's number that steps aside to this point of the screen lie nearer to a pen of another lane? (A1 on lane B reads as the wrong pen)
  flPenLost(L, x, y) {
    const rm = this.flRm(), p = L && L.pen; if (!rm || !p || p.shape != null || rm.id !== L.roomId || !this.camera) return false;
    const S = (q) => this.flS(this.wpos(rm, q.x, this.Y.YF + 0.3, q.z).clone());
    // (it is asked for many places in one picture: where the pens stand on the screen is worked out once for each view)
    const e0 = S(rm.pens[0]), e1 = S(rm.pens[rm.pens.length - 1]), k = [e0.x, e0.y, e1.x, e1.y].join(); if (!rm.flSc || rm.flSc.k !== k || rm.flSc.p !== rm.pens) rm.flSc = { k: k, p: rm.pens, q: new Map(), at: new Map(rm.pens.map((q) => [q, S(q)])), w: this.E.cornersOf(rm.r, this.flGeom()).map((c) => this.flScr(rm, c[0], c[1])) };
    // (nor outside the walls: it reads as the number of nothing there. Over the wall itself is still in the room)
    const w = rm.flSc.w; if (!this.inPoly(w.map((s) => [s.x, s.y]), x, y) && !w.some((a, i) => { const b = w[(i + 1) % w.length], dx = b.x - a.x, dy = b.y - a.y, k = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * k - x, a.y + dy * k - y) < 14; })) return true;
    const C = rm.flSc.at, at = (q) => { const s = C.get(q); return Math.hypot(s.x - x, s.y - y); }, row = rm.pens.filter((q) => q.lane === p.lane && q.shape == null), own = Math.min(...row.map(at));
    // (nor far from its own pen: two steps, one away from a dot and one from a letter, are not added up)
    { const s = C.get(p), h = S({ x: p.x + p.sx / 2, z: p.z }), e = S({ x: p.x, z: p.z + p.sz / 2 }); if (s && Math.hypot(s.x - x, s.y - y) > 40 + Math.max(Math.hypot(h.x - s.x, h.y - s.y), Math.hypot(e.x - s.x, e.y - s.y))) return true; }
    // (nor on a pen of another lane, however large that one is)
    const Q = rm.flSc.q, quad = (q) => { let c = Q.get(q); if (!c) { const s = C.get(q); Q.set(q, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => { const s = S({ x: q.x + k[0] * q.sx / 2, z: q.z + k[1] * q.sz / 2 }); return [s.x, s.y]; })); c.far = Math.max(...c.map((k) => Math.hypot(k[0] - s.x, k[1] - s.y))); } return c; }, far = (q) => this.vwFar(quad(q), x, y);
    if (rm.pens.some((q) => q.lane !== p.lane && q.shape == null && at(q) <= quad(q).far && !far(q))) return true;
    // (nor on or beside the next pen of its own lane: C7 on pen C6 is the wrong number. Beside its own pen, in the walkway, it still says which one)
    { const me = far(p); if (me > 5 && row.some((q) => q !== p && at(q) < 160 && far(q) < me - 4)) return true; }
    return rm.pens.some((q) => q.lane !== p.lane && q.shape == null && at(q) < own);
  },
  // centimetres per screen pixel along v (a) and u (b) near a point
  flScale(rm, u, v) { const a = this.flScr(rm, u, v), b = this.flScr(rm, u, v + 100), c = this.flScr(rm, u + 100, v); return { v: 100 / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), u: 100 / Math.max(1, Math.hypot(c.x - a.x, c.y - a.y)), vx: (b.x - a.x), vy: (b.y - a.y), ux: (c.x - a.x), uy: (c.y - a.y) }; },
  // a room whose name says that no pigs stand in it (an office, a feed room, a loading ramp) and that has no pens: nobody asks for its pens
  flNoPigs(r) {
    if (!r || (r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length) || (r.pens || []).length) return false;
    return /\b(office|showers?|changing|feed|kitchen|canteen|stores?|storage|stock|wash|tech|electric|boiler|generator|workshop|garage|medicines?|pharmacy|lab|laundry|toilets?|lobby|entrance|corridor|hall|load(ing)?|unloading|ramp|dock|trucks?|lorry|vehicles?|scales?|weigh(ing)?|machinery|straw store|cold room|plant room|reception|parking|dispatch|manure|slurry|carcass|dead|compost|buero|lager|futter|dusche|kontor|foder|voer|kantoor|opslag|bureau|magasin|oficina|duchas|almac[eé]n)\b|büro|futter|lager|办公|淋浴|饲料|料房|仓库|消毒|药房|装猪|出猪台/i.test(r.name || '');
  },
  flGeom() { const r = this.flRoom(); return r ? this.E.roomGeom(r, this.tmap()) : null; },
  // every corner of the room stands in the free part of the screen
  flAllIn() {
    const rm = this.flRm(), g = this.flGeom(), u = this.ui(); if (!rm || !g || !this.camera || !this.W || u.view !== 'room') return false; const q = this.insets(u);
    // (from where the view is going, when it is on its way)
    const c0 = this.cam; if (this.tw) { this.cam = this.tw.to; this.applyCam(); this.camera.updateMatrixWorld(); this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert(); }
    const m = rm.gm, ps = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => this.flS(this.wpos(rm, k[0] * m.W / 2, this.Y.YF, k[1] * m.L / 2).clone())); /* (from wall to wall, not only where the pens stand) */ if (this.tw) { this.cam = c0; this.applyCam(); this.camera.updateMatrixWorld(); this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert(); }
    // (under the card that says pens don't fit there is nothing to spare: a corner's dot would lie beneath it)
    const up = q.t > 96 ? 4 : 30; return ps.every((p) => p.x > q.l - 30 && p.x < this.W - q.r + 30 && p.y > q.t - up && p.y < this.H - q.b + 30);
  },
  // the wall at the far end: for a room sized by hand it is the outline, not the length the pens need
  flWall(g) { const r = this.flRoom(); if (r && r.outline && r.outline.length) { const zs = r.outline.map((p) => p[1]); return Math.max.apply(0, zs) - Math.min.apply(0, zs); } return g.L; },
  // where a lane's runs sit along v: start, and each run's start/end
  flLane(g, i) {
    const ln = g.lanes[i]; if (!ln) return this.flRow(g, i - g.lanes.length);
    const s = g.v0 + (ln.voff || 0), runs = ln.runs.map((u) => ({ k: u.k, type: u.type, v0: s + u.off, v1: s + u.off + (u.span != null ? u.span : u.n * u.w), n: u.n, w: u.w, d: u.d, gap: u.gap, walk: u.walk, pattern: u.pattern, space: u.space, cross: u.cross }));
    const end = ln.empty ? s : (runs.length ? runs[runs.length - 1].v1 : s);
    const cont = ln.cont ? { v0: end + ln.cont.gap, gap: ln.cont.gap } : null;
    return { ln: ln, s: s, runs: runs, end: end, u0: ln.x0, u1: ln.x1, um: (ln.x0 + ln.x1) / 2, cont: cont };
  },
  // a row across the room (at the back, or by the door) read like a lane: v is how far along the row, from the side lane A is on
  flRow(g, k) {
    const e = (g.ends || [])[k]; if (!e) return null;
    const s = e.u0, runs = e.runs.map((u) => ({ k: u.k, type: u.type, v0: s + u.off, v1: s + u.off + (u.span != null ? u.span : u.n * u.w), n: u.n, w: u.w, d: u.d, gap: u.gap, walk: u.walk, pattern: u.pattern, space: u.space }));
    return { ln: e, row: true, s: s, runs: runs, end: runs.length ? runs[runs.length - 1].v1 : s, u0: e.v0, u1: e.v0 + e.depth, um: e.v0 + e.depth / 2, cont: null };
  },
  // the lane or the row at this place (rows come after the lanes)
  flLn(g, i) { return g.lanes[i] || (g.ends || [])[i - g.lanes.length] || null; },
  flRows(g) { return g.lanes.concat(g.ends || []); },
  // a point of a lane or a row on the floor of the room: c across it, a along it
  flUV(g, L, c, a) { return L.row ? [g.rev ? g.dW - a : a, c] : [c, a]; },
  flSpot(rm, g, L, c, a, y) { const q = this.flUV(g, L, c, a); return this.flScr(rm, q[0], q[1], y); },
  // a stretch of it on the screen, from a0 to a1, p cm wider all round
  // (d: only as deep as these pens are; shallower pens keep to one side of their lane, see ln.hold in the engine)
  flFacing(r) { const dv = this.Dv().room[r.id], e = dv && dv.entry, q = (((Math.round((r.rot || 0) / 90)) % 4) + 4) % 4; return (q + (e === 'right' ? 1 : e === 'back' ? 2 : e === 'left' ? 3 : 0)) % 4; },
  // a quarter turn that would push the rooms beside it away: half round instead when that moves nobody (in a row of rooms one wants the door on the other side). Not for a zone that moves over as a whole
  flTurnBy(r, by) { const M = this.M(), moves = (b) => { const a = this.E.applyOps(M, [{ op: 'turn_room', room: r.id, by: b }]); return a.problems.length > 0 || a.changes.some((c) => / moved over to make room$/.test(c)) && a.doc.rooms.some((x, i) => { const w = M.rooms[i].at, z = a.doc.zones.find((q) => q.id === this.zoneOfRoom(x)); return x.at && x.aside && x.aside.by === r.id && (x.at.x !== w.x || x.at.z !== w.z) && !(z && z.aside && z.aside.by === r.id); }); }; return by === 90 && moves(90) && !moves(180) ? 180 : by; },
  // nothing stands in it yet: its main door goes to any side and the walls stay
  flBare(r) { return !(r.lanes || []).length && !(r.ends || []).length && !(r.pens || []).length && !(r.pillars || []).length && !(r.outline && r.outline.length && r.outline.length !== 4) && !((this.Dv().room[r.id] || {}).devices || []).length && this.E.roomGeom(r, this.tmap()).doors.length < 2; }, // (its own doors: those of the room that is open were counted, and on the farm none is)
  flBand(rm, g, L, a0, a1, p, d) {
    p = p || 0; let c0 = L.u0, c1 = L.u1;
    if (d > 0 && d < c1 - c0 - 1 ) { const f = L.ln.hold || 1; if (f > 0) c0 = c1 - d; else c1 = c0 + d; }
    const x = [[c0 - p, a0 - p], [c1 + p, a0 - p], [c1 + p, a1 + p], [c0 - p, a1 + p]]; return x.map((q) => this.flSpot(rm, g, L, q[0], q[1])); },
  flFit(g, lane, at) { // how many cm are left from a point of the lane up to the wall (a row: what is left of the room's width)
    const L = this.flLane(g, lane); if (!L) return 0;
    if (L.row) return Math.max(0, (L.ln.wide || this.flSize(null, g).W) - 2 * Math.min(g.aisle.wall, 40) - (L.end - L.s));
    // (a room that grows: the walkway behind the pens has its place too, or the room would be longer for the last one)
    return Math.max(0, this.flFar(g, L.u0, L.u1, L.s) - (at == null ? L.end : at) - (this.E.roomOpen(this.flRoom()) && g.BACK > 0 ? g.BACK : 0));
  },
  // the sides of the picture at which lanes end near the wall: 'l', 'r', 'lr' or ''
  flEndSides(rm) { const g = this.flGeom(), out = {}; if (g) this.flRows(g).forEach((ln, i) => { const L = this.flLane(g, i); if (ln.empty || !L || this.flFit(g, i) > (L.row ? 500 : 250)) return; const p = (a) => { const q = this.flUV(g, L, L.um, a), w = this.flPt(rm, q[0], q[1], 0); return [w.x, w.z]; }, a = p(L.end - 100), b = p(L.end); if (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])) out[b[0] > a[0] ? 'r' : 'l'] = 1; }); return Object.keys(out).join(''); },
  // where the first lane across behind the end of lane i begins; without one that is far off
  flAcross(g, L) { return Math.min(1e9, ...(g.ends || []).map((e, k) => { const R = this.flRow(g, k), a = this.flUV(g, R, 0, R.s)[0], b = this.flUV(g, R, 0, Math.max(R.end, R.s + (R.ln.len || 0)))[0]; return e.v0 >= L.end - 1 && Math.min(a, b) < L.u1 && Math.max(a, b) > L.u0 ? e.v0 : 1e9; })); },
  // where lane i may stretch to: the wall, or the start of a lane that stands in line behind it
  flLimit(g, i) {
    const L = this.flLane(g, i); if (L.row) return L.s + L.ln.len;
    const root = g.lanes[i].root; let lim = this.flFar(g, L.u0, L.u1, L.s);
    g.lanes.forEach((o, j) => { if (j !== i && o.root === root) { const Q = this.flLane(g, j); if (Q.s > L.s && Q.s < lim + 1) lim = Math.min(lim, Q.s - 40); } });
    return lim;
  },
  flPoly(rm, u0, u1, v0, v1) { return [this.flScr(rm, u0, v0), this.flScr(rm, u1, v0), this.flScr(rm, u1, v1), this.flScr(rm, u0, v1)]; },
  flBBox(pts) { return { x0: Math.min.apply(0, pts.map((p) => p.x)), x1: Math.max.apply(0, pts.map((p) => p.x)), y0: Math.min.apply(0, pts.map((p) => p.y)), y1: Math.max.apply(0, pts.map((p) => p.y)) }; },
  flInPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; },
  // what a card must keep clear of: circles along every lane that has pens (and where it carries on), and the letters
  flObst(rm, g) {
    const out = [];
    g.lanes.forEach((ln, i) => {
      const L = this.flLane(g, i);
      if (!ln.empty) {
        const v1 = L.cont ? L.cont.v0 + 200 : L.end, a = this.flScr(rm, L.um, L.s), b = this.flScr(rm, L.um, v1), c0 = this.flScr(rm, L.u0, L.s), c1 = this.flScr(rm, L.u1, L.s);
        const half = Math.hypot(c1.x - c0.x, c1.y - c0.y) / 2 + 8, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 20));
        for (let k = 0; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, r: half });
      }
      const p = this.flScr(rm, L.um, L.s - 60); out.push({ x: p.x, y: p.y, r: 30 });
    });
    return out;
  },
  // the first of the candidate places (top-left corners) where a w x h card clears the obstacles; else the least covered
  flFree(w, h, cands, obst) {
    const W = this.W - 376 - 12 - w, H = this.H - 12 - h;
    let best = null;
    cands.forEach((c, i) => {
      const x = Math.max(12, Math.min(W, c.x)); let y = Math.max(84, Math.min(H, c.y));
      if (x < 304 && y + h > 752) y = Math.max(84, 752 - h);
      let cover = 0;
      obst.forEach((o) => { const dx = Math.max(x - o.x, 0, o.x - (x + w)), dy = Math.max(y - o.y, 0, o.y - (y + h)); if (Math.hypot(dx, dy) < o.r) cover += 1; });
      if (!best || cover < best.cover) best = { x: x, y: y, cover: cover, i: i };
    });
    return best;
  },
  // ----- the pen models of the tray -----
  flThumbUrl(p) { const th = this.flTh || {}; if (p.own) { const t = this.M().types.find((x) => x.id === p.id); if (t && t.parts) return this.flTypeThumb(t); return th[this.flThumbId(p)] || null; } return th[p.id] || null; },
  flThumbId(t) {
    const th = this.flTh || {}, k = t.preset || t.id; if (th[k] && !t.parts) return k;
    const use = (t.uses || [])[0] || '', big = (t.w || 0) >= 200;
    return ({ Gestation: big ? 'floorfed' : 'free', Farrowing: 'crate', Nursery: 'nursery', Finishing: 'grow', Boars: 'boar', Gilts: 'gilt', Sick: 'sick' })[use] || 'floorfed';
  },
  flGroups() {
    const P = PEN_KIT.PRESETS, by = (ids) => ids.map((id) => P.find((p) => p.id === id)).filter(Boolean);
    const known = {}; P.forEach((p) => { known[p.id] = 1; });
    const mine = this.M().types.filter((t) => !t.hidden && (t.mine || !known[t.id]) && !known[t.preset] && (t.mine || !P.some((p) => p.name === t.name)) && (t.id !== 'group' || this.M().rooms.some((q) => (q.lanes || []).concat(q.ends || []).some((l) => (l.runs || []).some((u) => u.type === t.id))))).map((t) => ({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.preset }));
    const gr = [], here = [], rm0 = this.flRoom();
    (rm0 ? this.flRows(this.flGeom()) : []).forEach((ln) => (ln.runs || []).forEach((u) => { const t = this.M().types.find((x) => x.id === u.type); if (t && !t.space && !here.some((h) => h.id === t.id)) here.push({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.preset || (known[t.id] ? t.id : t.base) }); }));
    // (two kinds that read the same say where they stand: their lanes, or their pens when they share a lane)
    { const ps = rm0 && here.length > 1 ? (((this.Dv().room[rm0.id] || {}).pens) || []).filter((q) => q.lane != null) : [], look = (h) => { const t = this.M().types.find((x) => x.id === h.id); return [h.name, h.w, h.l, (t.perPen || {})[(t.uses || [])[0]]].join('|'); }, on = (h) => [...new Set(ps.filter((q) => q.type === h.id).map((q) => q.lane))], few = (l) => l.slice(0, 3).join(', ') + (l.length > 3 ? '…' : '');
      here.forEach((h) => { const kin = here.filter((x) => x !== h && look(x) === look(h)), L = on(h); if (!kin.length || !L.length) return; if (!kin.some((x) => on(x).some((i) => L.indexOf(i) >= 0))) { h.inside = L.length > 1 ? 'lanes ' + few(L.map((i) => this.ltr(rm0, i))) : this.rowWord(rm0, L[0]); return; }
        const runs = []; ps.forEach((q, i) => { if (q.type !== h.id) return; const m = runs[runs.length - 1]; if (m && m.i === i - 1 && ps[i - 1].lane === q.lane) { m.i = i; m.b = q.code; } else runs.push({ i: i, a: q.code, b: q.code }); }); h.inside = few(runs.map((m) => (m.a === m.b ? m.a : m.a + '–' + m.b))); }); }
    // the room's own stage: what its name says, else its section, else the pens in it
    const rr = this.flRoom(), sec = rr && rr.section ? (this.M().sections || []).find((s) => s.id === rr.section) : null, stage = stageOf((rr && rr.name) || '') || stageOf((sec && sec.name) || '') || (here.length ? USE_STAGE[(here[0].uses || [])[0]] || '' : '');
    if (here.length) gr.push({ name: 'In this room', items: here });
    // (a room without pens starts with what the farm has most of)
    else { here.push.apply(here, usedMost(this.M().rooms, this.M().types, stage, 4).map((t) => ({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.preset || (known[t.id] ? t.id : t.base) }))); if (here.length) gr.push({ name: 'Most used on this farm', items: here }); }
    // a size given to pens elsewhere on the farm is offered again, once
    this.M().types.filter((t) => t.hidden && !t.space && !here.some((h) => h.id === t.id)).forEach((t) => { if (mine.concat(here).some((m) => m.name === t.name && m.w === t.w && m.l === t.l)) return; if (this.M().rooms.some((q) => (q.lanes || []).concat(q.ends || []).some((l) => (l.runs || []).some((u) => u.type === t.id)))) mine.push({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.base }); });
    for (let k = mine.length - 1; k >= 0; k--) if (here.some((h) => h.id === mine[k].id)) mine.splice(k, 1);
    if (mine.length) gr.push({ name: 'Your pen types', items: mine });
    const rest = [{ name: 'Breeding and gestation', items: by(['gest', 'free', 'floorfed', 'esf', 'straw', 'gstalls', 'fpen', 'tpen', 'lpen', 'short']) }, { name: 'Farrowing', items: by(['crate', 'diag', 'swing', 'twin', 'ffarrow']) }, { name: 'Nursery', items: by(['nursery', 'lid', 'flatdeck']) }, { name: 'Finishing', items: by(['grow', 'ltrough', 'ends', 'wtf']) }, { name: 'Boars and gilts', items: by(['gilt', 'boar']) }, { name: 'Sick pigs', items: by(['sick']) }];
    // the room's own stage comes first
    rest.forEach((q) => { q.fold = true; q.open = q.name === stage; });
    rest.sort((a, b) => (b.name === stage) - (a.name === stage));
    // (a stock pen already listed at the top is not listed twice)
    rest.forEach((q) => { q.items = q.items.filter((p) => !here.concat(mine).some((h) => h.w === p.w && h.l === p.l && (h.preset === p.id ? h.name === p.name || h.id === p.id : h.name === p.name && !(this.M().types.find((t) => t.id === h.id) || {}).parts))); });
    // (a room of a kind this farm has no pens for yet: the pens of that kind stand before the ones the farm has most of)
    const top = gr[0] && gr[0].name === 'Most used on this farm' && stage && rest[0].open && rest[0].items.length && !here.some((h) => USE_STAGE[(h.uses || [])[0]] === stage) ? [Object.assign(rest.shift(), { fold: false })] : [];
    return top.concat(gr, rest.filter((q) => q.items.length));
  },
  // one little picture of a pen model, drawn with the board's own renderer (never a second WebGL context)
  flThumbOne(id, sp) {
    const T = this.T, W = 112, H = 88, mr = this.renderer;
    if (!T || !mr) return null;
    try { this.kit2 = this.kit2 || PEN_KIT.PenKit(T); } catch (e) { console.error(e); return null; }
    if (!this.flTS) {
      const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0xd8dccb, 1.7));
      const dl = new T.DirectionalLight(0xfff3e2, 1.6); dl.position.set(-300, 600, 400); sc.add(dl);
      this.flTS = { sc: sc, cam: new T.PerspectiveCamera(30, W / H, 10, 40000), padM: new T.MeshStandardMaterial({ color: 0xe0ddd3, roughness: 1 }) };
    }
    const S = this.flTS, sc = S.sc, cam = S.cam, spec = JSON.parse(JSON.stringify(sp));
    if (id === 'swing') spec.crate.open = true;
    const ps = mr.getPixelRatio(), sz = mr.getSize(new T.Vector2()), cc = mr.getClearColor(new T.Color()), ca = mr.getClearAlpha();
    let url = null;
    try {
      const b = this.kit2.buildPen(spec), g = new T.Group(); g.add(b.root);
      const pg = new T.BoxGeometry(spec.w + 90, 6, spec.l + 90), pm = new T.Mesh(pg, S.padM); pm.position.y = -3; g.add(pm); sc.add(g);
      const rad = Math.hypot(spec.w, spec.l, b.h) / 2, d = rad / Math.tan(0.2618), th = (id === 'gest' || id === 'free') ? Math.PI + 0.6 : 0.55, ph = id === 'diag' ? 0.6 : 0.95;
      const ctr = new T.Vector3(0, b.h * 0.15, 0);
      cam.position.set(ctr.x + d * Math.sin(ph) * Math.sin(th), ctr.y + d * Math.cos(ph), ctr.z + d * Math.sin(ph) * Math.cos(th)); cam.lookAt(ctr);
      mr.setPixelRatio(1); mr.setSize(W, H, false); mr.setClearColor(0xeef0e6, 1);
      mr.render(sc, cam); url = mr.domElement.toDataURL('image/png');
      mr.setPixelRatio(ps); mr.setSize(sz.x, sz.y, false); mr.setClearColor(cc, ca);
      if (this.scene && this.camera) mr.render(this.scene, this.camera);
      sc.remove(g); b.geos.forEach((x) => x.dispose()); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); pg.dispose();
    } catch (e) { console.error(e); try { mr.setPixelRatio(ps); mr.setSize(sz.x, sz.y, false); mr.setClearColor(cc, ca); } catch (x) { /* ignore */ } }
    return url;
  },
  flThumbs() {
    if (this.flTh || !this.renderer || !this.T) return;
    this.flTh = {};
    const ids = PEN_KIT.PRESETS.map((p) => p.id); let i = 0;
    const next = () => {
      if (!this.alive) return;
      if (i >= ids.length) { this.flBump(); return; }
      const id = ids[i++];
      this.flTh[id] = this.flThumbOne(id, PEN_KIT.mkSpec(id, 1).spec);
      setTimeout(next, 0);
    };
    setTimeout(next, 60);
  },
  // the picture of one of your own types (made when first asked for)
  flTypeThumb(t) {
    const key = 'T:' + t.id + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.wallH || 0, !!t.pair, t.floor || 0]);
    if (!this.flTh) return null;
    if (this.flTh[key] === undefined) { this.flTh[key] = null; setTimeout(() => { if (!this.alive) return; this.flTh[key] = this.flThumbOne(PEN_KIT.baseOf(t), PEN_KIT.specForType(t)); this.flBump(); }, 20); }
    return this.flTh[key];
  },

  // ----- close up: past one zoom step every pen of the room turns into its real model at once (never a mix of tiles and models);
  // the models rise out of the floor and sink back, one instanced set per pen size so a whole barn stays light -----
  flSpecFor(typeId) { const t = this.M().types.find((x) => x.id === typeId) || {}; return PEN_KIT.specForType(t); },
  flDtWant() { if (!this.cam || !this.ppm) return false; const k = this.ppm(), was = (this.flDtK || 0) > 0.5; return k >= (was ? 11 : 21); }, // (a new 24 m room, framed whole, shows its pens as they are)
  // one pen size of one pen type, built once: its meshes flattened to (geometry, material, local matrices)
  flDtTemplate(p) {
    const T = this.T, t = this.M().types.find((x) => x.id === p.t) || {}, fr = p.front || [0, 1];
    const depth = fr[0] ? p.sx : p.sz, wide = fr[0] ? p.sz : p.sx, w = Math.max(40, Math.round(wide * 100)), l = Math.max(80, Math.round(depth * 100));
    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.wallH || 0, !!t.pair, t.floor || 0]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());
    if (C.has(key)) return C.get(key);
    let tp = null;
    try {
      const sp = PEN_KIT.specForType(t); sp.w = w; sp.l = l;
      const mid = (q) => !!sp.pair && !!q.shared && q.slot === 'right' && q.type !== 'swing', shF = (sp.feeders || []).filter(mid), shD = (sp.drinkers || []).filter(mid);
      const sp2 = shF.length || shD.length ? Object.assign({}, sp, { feeders: (sp.feeders || []).filter((q) => !mid(q)), drinkers: (sp.drinkers || []).filter((q) => !mid(q)) }) : sp;
      const wallF = (sp2.feeders || []).filter((q) => q.shared && (q.slot === 'left' || q.slot === 'right') && (q.type === 'dry' || q.type === 'wetdry' || q.type === 'tube')).concat((sp2.drinkers || []).filter((q) => q.shared && q.type === 'tank' && (q.slot === 'left' || q.slot === 'right')));
      const flat = (list) => {
        const by = new Map(), mt = new T.Matrix4();
        list.forEach(([b, off]) => {
          b.root.updateMatrixWorld(true);
          b.root.traverse((o) => {
            if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
            const k = o.geometry.uuid + '|' + o.material.uuid, mw = off ? off.clone().multiply(o.matrixWorld) : o.matrixWorld;
            let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [], cast: o.castShadow, recv: o.receiveShadow }; by.set(k, q); }
            if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(mw.clone().multiply(mt)); } } else q.ms.push(mw.clone());
          });
        });
        return { parts: Array.from(by.values()), geos: [].concat(...list.map((x) => x[0].geos)) };
      };
      const b = this.kit2.buildPen(sp2);
      if (sp2 === sp) tp = flat([[b]]);
      else {
        const b3 = this.kit2.buildPen(Object.assign({}, sp, { feeders: shF, drinkers: shD, creep: null }), { sharedOnly: true });
        tp = flat([[b], [b3, new T.Matrix4().makeTranslation(b.w / 2, 0, 0)]]);
        tp.pairM = flat([[b]]); tp.pairM.geos = [];
      }
      // a feeder in the wall between two pens is one feeder: the pen draws it whole when the next pen lies the same way, its own half when that one is its mirror image, and inside the pen when nothing stands beside it
      if (wallF.length && !tp.pairM && wallF.every((q) => q.slot === wallF[0].slot)) { tp.side = wallF[0].slot; ['whole', 'half'].forEach((k) => { const u = tp[k] = flat([[this.kit2.buildPen(sp2, { wall: k })]]); tp.geos = (tp.geos || []).concat(u.geos); u.geos = []; }); }
    } catch (e) { console.error(e); }
    if (C.size > 80) { C.forEach((v) => { if (v) (v.geos || []).forEach((g) => { try { g.dispose(); } catch (x) { /* ignore */ } }); }); C.clear(); }
    C.set(key, tp); return tp;
  },
  flDtBuild(rm) {
    const T = this.T, dg = new T.Group(), sets = new Map(), pose = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), pos = new T.Vector3(), sc = new T.Vector3();
    rm.pens.forEach((p) => {
      if (p.shape != null || !p.t) return;
      const tp0 = this.flDtTemplate(p); if (!tp0) return;
      const fr = p.front || [0, 1]; let tp = p.mirror && tp0.pairM ? tp0.pairM : tp0;
      if (tp0.whole && tp === tp0) { const sg = (tp0.side === 'left' ? -1 : 1) * (p.mirror ? -1 : 1), wd = fr[0] ? p.sz : p.sx, nx = p.x - fr[1] * wd * sg, nz = p.z - fr[0] * wd * sg, nb = rm.pens.find((k) => k !== p && k.t === p.t && Math.hypot(k.x - nx, k.z - nz) < wd * 0.4); if (nb) tp = !!nb.mirror === !!p.mirror ? tp0.whole : tp0.half; }
      let s = sets.get(tp); if (!s) { s = { tp: tp, n: [], m: [] }; sets.set(tp, s); }
      pos.set(p.x, 0, p.z); q.setFromAxisAngle(up, Math.atan2(fr[0], -fr[1])); sc.set(p.mirror ? -0.01 : 0.01, 0.01, 0.01);
      pose.compose(pos, q, sc);
      (p.mirror ? s.m : s.n).push(pose.clone());
    });
    const mx = new T.Matrix4().makeScale(-1, 1, 1), mt = new T.Matrix4();
    sets.forEach((s) => [[s.n, false], [s.m, true]].forEach((pair) => {
      const poses = pair[0], mir = pair[1]; if (!poses.length) return;
      // a mirrored set: the mesh carries the mirror (so faces still face out) and each pen undoes it
      s.tp.parts.forEach((pt) => {
        const im = new T.InstancedMesh(pt.geo, pt.mat, poses.length * pt.ms.length);
        let i = 0; poses.forEach((P) => pt.ms.forEach((L) => { mt.multiplyMatrices(P, L); if (mir) mt.premultiply(mx); im.setMatrixAt(i++, mt); }));
        if (mir) im.scale.set(-1, 1, 1);
        im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = !!pt.cast; im.receiveShadow = !!pt.recv; im.raycast = () => {};
        dg.add(im);
      });
    }));
    dg.position.y = this.Y.YF + 0.12; dg.scale.y = 0.001; dg.visible = false;
    return dg;
  },
  flDetail() {
    const rm = this.flRm(), on = !!(this.flowOn() && rm && this.T && this.kit2 && this.cam && !this.flE);
    const want = on && this.flDtWant();
    let d = this.flDt;
    if (d && (d.rm !== rm || d.pens !== (rm && rm.pens) || d.rev !== (this.flDtRev || 0))) { const k = this.flDtK; this.flDetailClear(); this.flDtK = rm && d.rm.id === rm.id ? k : 0; /* (the same room, built again: its pens stand as high as they did) */ d = null; }
    if (!d && want) { d = this.flDt = { rm: rm, pens: rm.pens, rev: this.flDtRev || 0, group: this.flDtBuild(rm), hid: null }; rm.g.add(d.group); }
    const now = performance.now(), dt = Math.min(0.06, (now - (this.flDtT || now)) / 1000); this.flDtT = now;
    const k0 = this.flDtK || 0, k = want ? Math.min(1, k0 + dt / 0.36) : Math.max(0, k0 - dt / 0.28);
    this.flDtK = k;
    if (!d) return;
    if (k !== k0 || d.k == null) {
      const e = want ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k);
      d.group.visible = k > 0.002; d.group.scale.y = Math.max(0.001, e); d.k = k; this.dirty = true;
    }
    // the flat marks (a bar for the trough, a cube for the drinker) step aside once the models are half up
    if (k > 0.5 && !d.hid) {
      const zero = new this.T.Matrix4().makeScale(0, 0, 0), mt = new this.T.Matrix4(); d.hid = [];
      (rm.marks || []).forEach((m) => { const n = (m.userData.codes || []).length; for (let i = 0; i < n; i++) { m.getMatrixAt(i, mt); d.hid.push({ m: m, i: i, mt: mt.clone() }); m.setMatrixAt(i, zero); } m.instanceMatrix.needsUpdate = true; }); this.paintRoom(rm);
    } else if (k <= 0.5 && d.hid) { d.hid.forEach((s) => { s.m.setMatrixAt(s.i, s.mt); s.m.instanceMatrix.needsUpdate = true; }); d.hid = null; this.paintRoom(rm); }
  },
  // ----- the other rooms recede: their own colours, see-through, casting no shadow (never a flat grey) -----
  flFade(on) {
    const rid = on ? this.ui().roomId : null, sig = rid ? rid + '|' + (this.rooms || []).map((r) => r.g ? r.g.id : 0).join(',') : '';
    const f = this.flFd; if (f && f.sig === sig) return;
    if (f) { f.sw.forEach((q) => { q[0].material = q[1]; q[0].castShadow = q[2]; }); this.flFd = null; this.dirty = true; }
    if (!sig) return;
    const C = this.flFdMats || (this.flFdMats = new Map()), sw = [];
    const fade = (m) => { let c = C.get(m.uuid); if (!c) { c = m.clone(); c.transparent = true; c.opacity = (m.opacity != null ? m.opacity : 1) * 0.32; c.depthWrite = false; C.set(m.uuid, c); } return c; };
    (this.rooms || []).forEach((rm) => {
      if (rm.id === rid || !rm.g) return;
      rm.g.traverse((o) => {
        if (!o.material || !(o.isMesh || o.isLine || o.isLineSegments)) return;
        const m0 = Array.isArray(o.material) ? null : o.material; if (!m0 || m0.visible === false || m0.colorWrite === false) return;
        sw.push([o, o.material, o.castShadow]); o.material = fade(m0); o.castShadow = false;
      });
    });
    this.flFd = { sig: sig, sw: sw }; this.dirty = true;
  },
  flDetailClear() {
    const d = this.flDt; this.flDtK = 0; if (!d) return;
    if (d.hid) d.hid.forEach((s) => { s.m.setMatrixAt(s.i, s.mt); s.m.instanceMatrix.needsUpdate = true; });
    if (d.group) { if (d.group.parent) d.group.parent.remove(d.group); d.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    this.flDt = null; this.dirty = true; if (d.hid && (this.rooms || []).indexOf(d.rm) >= 0) this.paintRoom(d.rm);
  },
  // the farm's own type that is put in for a ready-made pen of the list, once it has one
  flTypeLike(pre) { return this.M().types.find((x) => !x.hidden && !x.parts && (x.id === pre.id || x.preset === pre.id || x.name === pre.name)); },
  // the pen type of the document a tray item stands for; made when it is first used
  flType(pre) {
    const m = this.M();
    if (pre.own && m.types.some((x) => x.id === pre.id)) return pre.id;
    const t = this.flTypeLike(pre); if (t) return t.id;
    const use = { Stalls: 'Gestation', 'Group gestation': 'Gestation', Farrowing: 'Farrowing', 'Growing pigs': pre.id === 'nursery' || pre.id === 'lid' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing', 'Gilts, boars and sick pigs': pre.id === 'boar' ? 'Boars' : pre.id === 'sick' ? 'Sick' : 'Gilts' }[pre.group] || 'Gestation';
    // (a farm of before may have a pen type of its own with this name or id)
    let id = pre.id, nm = pre.name; for (let k = 2; m.types.some((t) => t.id === id || (!t.hidden && this.E.nameKey(t.name) === this.E.nameKey(nm))); k++) { id = pre.id + '-' + k; nm = pre.name + ' ' + k; }
    const res = this.flRaw({ op: 'add_pen_type', id: id, name: nm, uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [use], per: pre.per || 1, perPen: pre.id === 'wtf' ? { Nursery: pre.per || 1, Finishing: pre.per || 1 } : undefined, w: pre.w, l: pre.l, preset: pre.id });
    if (res.problems.length) { this.flMsg(res.problems[0]); return null; } return id;
  },
  flOnlySpace(ln) { return !!(ln && ln.runs && ln.runs.length === 1 && this.flIsSpace(ln.runs[0].type)); },
  flIsSpace(id) { const t = this.M().types.find((x) => x.id === id); return !!(t && t.space); },
  flTypeName(id) { const t = this.M().types.find((x) => x.id === id); return t ? t.name : id; },
  // ----- the two things the tray does -----
  flDropOn(tg, pre) {
    const r = this.flRoom(); let g = this.flGeom();
    let tid = this.flType(pre);
    if (!tid) return;
    if (this.FL.newType === tid) this.FL.newType = null;
    const key = this.flContKey(tg.lane) || 'fl:add:' + Date.now(), label = 'Add ' + this.flTypeName(tid) + ' to ' + this.rowWord(r, tg.lane);
    { const l = this.flWalkDepth(r, g, tg.lane, tid, pre), t = l && this.M().types.find((x) => x.id === tid), per = l && (this.flPigsFor(t, t.w, l) || (t.perPen || {})[t.uses[0]]);
      if (l) { const same = this.M().types.find((x) => x.hidden && x.w === t.w && x.l === l && x.name === t.name && (x.preset || x.base) === t.preset && (x.perPen || {})[t.uses[0]] === per); if (same) tid = same.id; else { this.say(label, key); const c = this.flRaw({ op: 'copy_pen_type', type: tid, hidden: true, name: t.name, w: t.w, l: l, perPen: Object.assign({}, t.perPen, { [t.uses[0]]: per }) }); if (!c.problems.length && c.info && c.info.type) tid = c.info.type; } } }
    // (in a room with a set size the walls are given up first: how many pens fit depends on it)
    // (the first lane of such a room was shown on the right: that is where its pens go, and the door stays)
    const onR = !this.E.roomOpen(r) && g.lanes.length === 1 && !(r.ends || []).length && g.lanes[0].empty && g.lanes[0].x0 > this.flSize(r, g).W - g.lanes[0].x1 + 20;
    let wo = this.flWallOps(r, g, tg.lane, tid); // (a wall that can not move, because another room stands there, does not stop the pens)
    // (a lane across is filled over the width it was shown with, before the room closes round the other lane)
    const rowFit = wo.length && tg.lane >= g.lanes.length ? this.flFit(g, tg.lane) : 0;
    if (wo.length) { this.say(label, key); this.flDoorPin(r); this.flRaw(wo); g = this.flGeom(); wo = []; }
    const L = this.flLane(g, tg.lane), pw = this.tmap()[tid].w || pre.w;
    const joinAt = tg.at != null && tg.at < L.runs.length;
    const at0 = tg.at == null ? L.end + (L.cont ? L.cont.gap : 0) : (L.runs[tg.at] ? L.runs[tg.at].v0 : L.end);
    const lastT = L.runs.length ? L.runs[L.runs.length - 1].type : null, grows = !joinAt && !L.cont && lastT === tid, step = this.flStep(tid);
    // (the walkway that comes before them takes its floor first)
    const gap = grows && !L.runs[L.runs.length - 1].pattern ? this.flCrossGap(g, tg.lane) : 0;
    const odd = this.flOddFit(r, tg.lane, L, tid), open = this.E.roomOpen(r), raw0 = Math.max(0, Math.floor((odd != null ? odd : Math.max(rowFit, this.flFit(g, tg.lane, joinAt ? L.end : at0 + gap))) / pw)), raw = odd == null && !open && !L.row && !L.runs.length && g.lanes.length === 1 && !(r.ends || []).length ? oneMore(raw0, this.flWall(g), pw) : raw0, fit = Math.max(1, raw);
    const n0 = this.flRoundN(joinAt || (grows && !gap) ? 1 : this.flStartN(g, tg.lane, L, at0 + gap, pw, fit), step);
    const o = { op: 'add_run', room: r.id, lane: tg.lane, type: tid, n: n0 };
    if (joinAt) o.at = tg.at; else if (gap) o.gap = gap;
    const held = typeof (r.lanes[tg.lane] || {}).hold === 'number', res = this.flop(wo.concat([o]), label, key);
    if (res.problems.length) return;
    const info = res.info || {}; if (held) this.flShutBoth(g.lanes[tg.lane].name, label, key);
    if (onR) { const g1 = this.flGeom(), by = Math.round(this.flSize(r, g1).W - g1.lanes[0].x1); if (by > 20) { const m0 = this.FL.msg; this.flop({ op: 'move_lane', room: r.id, lane: 0, by: by }, label, key); if (/^The door moved/.test(this.FL.msg) && this.FL.msg !== m0) this.FL.msg = ''; /* (the pens were put in, nobody moved a lane: the door that nobody put there goes along without a word) */ } /* (they look to the walkway that is left, not to the wall they stand at) */ if ((this.flRoom().lanes[0] || {}).flip) this.flop({ op: 'set_lane', room: r.id, lane: 0, flip: false }, label, key); }
    const F = this.FL, same = !!(F.sel && F.sel.lane === info.lane); this.flAddEnd(); F.pk = null; F.pick = null; F.count = null; F.xw = null;
    // the pens appear in place: a lane already in view keeps the camera where it is (no zoom to fit the new length)
    F.sel = { lane: info.lane, run: info.run }; if (!same) F.zoom = true; F.selN++; F.stay = same;
    F.fresh = { lane: info.lane, run: info.run, w: pw, max: open ? null : Math.max(0, (info.n || n0) - n0) + raw, auto: n0 };
    F.focusReq = 'rn:' + info.run;
    this.flBump();
  },
  // ready-made group pens put into a room with a set size leave a way to their gates: where they would stand from wall to wall they come out less deep
  // (as long as that is still such a pen, and only pens nobody has given a size). The depth they get, or 0 when they fit as they are
  flWalkDepth(r, g, lane, tid, pre) {
    const L = this.flLane(g, lane), me = g.lanes[lane], p0 = PEN_KIT.PRESETS.find((p) => p.id === pre.id), t = this.M().types.find((x) => x.id === tid);
    if (!L || !me || !p0 || !t || pre.own || L.row || me.inline || L.runs.length || this.E.roomOpen(r) || t.w !== p0.w || t.l !== p0.l || /^(gest|free|crate|diag|swing|twin|ffarrow)$/.test(p0.id)) return 0;
    const cols = g.lanes.filter((x) => !x.inline), rest = cols.filter((x) => x.i !== me.i).reduce((a, x) => a + (x.x1 - x.x0), 0), W = this.flSize(r, g).W, sp = PEN_KIT.specForType(t);
    if (cols.length > 2 || (sp.banks || []).length || (sp.stalls && sp.stalls.row) || W - rest - t.l >= 90) return 0;
    const l = Math.floor((W - rest - 120) / 10) * 10; return l >= t.l * 0.6 && l < t.l ? l : 0;
  },
  // the walkway between two groups of the same pens: as wide as one in another lane, else 1 m
  flCrossGap(g, lane) { let v = 0; g.lanes.forEach((l, i) => { if (i !== lane && !v) (l.runs || []).forEach((u, k) => { if (k && !v && u.gap >= 60) v = u.gap; }); }); return v || 100; },
  // a space that is no pen (a storeroom, a wash area, an office) in the lane: as deep as the lane, named at once
  flAddSpace() {
    const F = this.FL, pk = this.flPickAt(), g = this.flGeom(), L = pk && this.flLane(g, pk.lane); if (!L) return;
    const at = pk.at != null && pk.at < L.runs.length ? pk.at : null, res = this.flop(this.flSpaceOps(g, pk.lane, at), 'Add a space to ' + this.rowWord(this.flRoom(), pk.lane), this.flContKey(pk.lane));
    if (res.problems.length) { F.pick = null; return; } const same = !!(F.sel && F.sel.lane === pk.lane), run = at != null ? at : L.runs.length;
    this.flLaneT = performance.now(); // (the second click of a double click would let go of it again)
    this.flAddEnd(); F.pk = null; F.pick = null; F.count = null; F.xw = null; F.fresh = null; F.sel = { lane: pk.lane, run: run }; F.selN++; F.stay = same; if (!same) F.zoom = true; F.focusReq = 'sp:' + run; this.flBump();
  },
  // what puts it there. As deep as the pens before it; in an empty lane as the pens of the lane beside it, and no deeper than the floor that lane has in a room with a set size
  flSpaceOps(g, lane, at) {
    const r = this.flRoom(), L = this.flLane(g, lane), ru = L.runs[(at != null ? at : L.runs.length) - 1] || L.runs[0], by = g.lanes.filter((x) => x.i !== lane && x.runs.length).sort((a, b) => Math.abs(a.x0 + a.x1 - 2 * L.um) - Math.abs(b.x0 + b.x1 - 2 * L.um))[0], near = ru || (by && by.runs[0]), ts = this.M().types, t = near && ts.find((x) => x.id === near.type), use = t ? t.uses[0] : 'Gestation';
    const wd = at == null && L.runs.length ? storeLen(this.flStoreFree(g, lane, L)) : 240, dp = Math.min(near ? near.d : 300, !L.runs.length && !L.row && !this.E.roomOpen(r) ? Math.round(L.u1 - L.u0) : 1e9); let n = ts.filter((x) => x.space).length + 1; while (ts.some((x) => x.id === 'space-' + n + '-' + (this.FL.selN + 1))) n++; const id = 'space-' + n + '-' + (this.FL.selN + 1);
    return [{ op: 'add_pen_type', id: id, name: 'Space', uses: [use], perPen: { [use]: 1 }, w: wd, l: dp, space: true }, Object.assign({ op: 'add_run', room: r.id, lane: lane, type: id, n: 1 }, at != null ? { at: at } : {})];
  },
  // how much floor is free behind the last pens of a lane (cm), up to a lane that stands across behind it
  flStoreFree(g, i, L) { const a = L.cont ? L.cont.v0 : L.end; return L.row ? (this.E.roomOpen(this.flRoom()) ? Math.max(0, this.flSize(null, g).W - 2 * g.aisle.wall - (L.end - L.s)) : this.flFit(g, i)) /* (a room that grows keeps its walkways beside the lane) */ : this.flFillLen(g, i, L) - a; },
  // the lane across that stands behind a lane
  flRowPast(g, L) { const r = this.flRoom(); return L.row ? null : (g.ends || []).filter((e) => e.at === 'far' && e.v0 >= L.end && (g.rev ? g.dW - e.u0 - e.len : e.u0) < L.u1 && (g.rev ? g.dW - e.u0 : e.u0 + e.len) > L.u0).map((e) => ({ v0: e.v0, gap: (r.ends[e.k].gap != null ? r.ends[e.k].gap : 15) /* (END_GAP of the engine) */ })).sort((a, b) => a.v0 - b.v0)[0] || null; },
  // a lane with one space, where Add lane would put a lane (o: as for flPlace)
  flPlaceSpace(o, label) { const a = this.flSpaceTry(o); if (a.ops) this.flPlace(o, label, a.ops); else this.flMsg(a.bad); },
  flSpaceTry(o) {
    const r = this.flRoom(), a = this.E.applyOps(this.M(), [Object.assign({ op: 'place_lane', room: r.id, push: true }, o)]), rr = !a.problems.length && a.doc.rooms.find((x) => x.id === r.id);
    return rr ? { doc: a.doc, ops: this.flSpaceOps(this.E.roomGeom(rr, this.E.typesMap(a.doc)), a.info.lane) } : { bad: a.problems[0] };
  },
  // a space is short: at the back it may find floor in the room behind the shorter lanes, where a whole lane across would not. That floor in the room, or null: it goes past the wall
  flSpaceFar(g) {
    const r = this.flRoom(), key = this.dv + ':' + r.id; if (this.flFarK && this.flFarK.key === key) return this.flFarK.v; let v = null; const a = this.flSpaceTry({ end: 'far' }), b = a.ops && this.E.applyOps(a.doc, a.ops.concat(this.E.roomOpen(r) ? [] : [{ op: 'fit_walkways', room: r.id, was: this.flTakes(r), soft: true }])), rr = b && !b.problems.length && b.doc.rooms.find((x) => x.id === r.id);
    if (rr) { const g2 = this.E.roomGeom(rr, this.E.typesMap(b.doc)), L = this.flRow(g2, g2.ends.length - 1), c = this.flUV(g2, L, L.u0, L.s), d = this.flUV(g2, L, L.u1, L.end); if (L.u1 <= this.flWall(g)) v = [Math.min(c[0], d[0]), Math.max(c[0], d[0]), L.u0, L.u1]; }
    this.flFarK = { key: key, v: v }; return v;
  },
  flNameSpace(run, val) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), L = F.sel && this.flLane(g, F.sel.lane), ru = L && L.runs[run], nm = String(val || '').trim().slice(0, 28);
    if (!ru || !nm || nm === this.flTypeName(ru.type)) { this.flBump(); return; }
    const res = this.flop({ op: 'set_pen_size', room: r.id, lane: F.sel.lane, run: run, name: nm }, 'Name the ' + nm.toLowerCase()); if (!res.problems.length) this.flBump();
  },
  // Group pens (nursery, finishing, gilts, sick pigs) stand against the walls with the walkway between the lanes; stalls and
  // crates have a walkway along the wall. A new room takes that from the first pens put in it, and closes round its second
  // lane. A room whose walkways were set, or that has other pens already, is left as it is.
  flWallOps(r, g, lane, tid) {
    const t = this.M().types.find((x) => x.id === tid), id = t && PEN_KIT.baseOf(t), n = g.lanes.filter((x, i) => i !== lane && !x.empty).length;
    // a row across the room, like a second lane, ends the size an empty room starts with: the room closes round what is in it
    if (t && this.E.roomOpen(r) && lane >= g.lanes.length) return r.base && r.base.l === 2400 && (!r.base.w || r.base.w === 900) && g.lanes.some((x) => !x.empty) && (this.flLane(g, lane) || { runs: [] }).runs.length === 0 ? [Object.assign({ op: 'set_room', room: r.id, base: null }, r.aisle && r.aisle.right === 0 && g.lanes.filter((x) => !x.empty).length === 1 ? { aisle: Object.assign({}, r.aisle, { right: 120 }) } : {})] : [];
    if (!t || lane >= g.lanes.length || (r.ends || []).length || !g.lanes[lane].empty) return [];
    const own = ['gest', 'free', 'fstalls', 'fpen', 'crate', 'diag', 'swing', 'ffarrow', 'twin', 'esf'].indexOf(id) >= 0, out = {};
    // (a main door in a long wall keeps the walkway across the end it stands at: pens there would shut it)
    const md = g.doors.find((x) => x.main), sd = md && (md.side === 'left' || md.side === 'right') && (md.v < 200 ? 'front' : md.v > g.dL - 200 ? 'back' : ''), none = Object.assign({ wall: 0, left: 0, right: 0, front: 0, back: 0 }, sd ? { [sd]: Math.max(120, Math.round((md.w || 100) / 2 + (sd === 'front' ? md.v : g.dL - md.v))) } : {});
    // a room with a set size, nobody's walkways in it yet: the same, pens stand against the wall and the ends, the walkway is what is left
    if (!this.E.roomOpen(r)) { const a = r.aisle && typeof r.aisle === 'object' ? r.aisle : {}, au = a.auto || {}; return own || n || Object.keys(a).some((k) => typeof a[k] === 'number' && a[k] !== au[k]) ? [] : [{ op: 'set_room', room: r.id, aisle: none }]; }
    if (!own && !r.aisle && !n) out.aisle = none;
    if (n === 1 && r.base && r.base.l === 2400 && (!r.base.w || r.base.w === 900)) out.base = null;
    if (Object.keys(out).length) return [Object.assign({ op: 'set_room', room: r.id }, out)];
    return [];
  },
  // how many pens a new group starts with: as far as the longest lane beside it goes, else what fits in the room
  flStartN(g, lane, L, at, pw, fit) {
    if (!L.row) { let far = 0; g.lanes.forEach((o, i) => { if (i === lane || o.empty) return; const Q = this.flLane(g, i); if (!(Q.end <= L.s + 1)) far = Math.max(far, Q.end); }); if (far > at + pw * 0.6) return Math.max(1, Math.min(300, fit, Math.round((far - at) / pw))); /* (as long as the lane beside it, but the room never grows for the last pen) */ }
    return Math.max(1, Math.min(300, fit));
  },
  // the size of the pens of one group, typed in the lane's card: the pens of that group only (their type is copied, kept out of the list)
  // how many pigs one of these pens holds: for this group of pens, as with every other change to them
  // (that size again, or that many pigs: the pens are of the type they were of)
  flSizeOp(t, o) { const w = t.hidden && t.parts && !t.space && this.flTypeTwin(Object.assign({}, t, { w: o.w, l: o.l }, o.parts ? { parts: o.parts } : {}, o.per > 0 ? { perPen: Object.assign({}, t.perPen, { [t.uses[0]]: o.per }) } : {})); return w ? { op: 'set_run', room: o.room, lane: o.lane, run: o.run, type: w.id } : o; },
  // (+ and - that pass the number of the group beside it: with the next press the two are two groups again, and only the one that was picked goes on)
  flApart(run) {
    const F = this.FL, h = this.hist; this.checkpoint(); const top = h && h.past[h.past.length - 1], q = top && (F.joins || []).slice().reverse().find((x) => x.now === h.cur && x.was === top.json && x.lane === F.sel.lane && x.to === run); if (!q) return run;
    this.say('Pigs per pen in ' + this.rowWord(this.flRoom(), q.lane)); this.restoreDoc(q.two); F.sel = { lane: q.lane, run: q.one }; return q.one;
  },
  flPenPigs(run, n, at) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i), ru = L && L.runs[run], t = ru && this.M().types.find((x) => x.id === ru.type); if (!t) return;
    if ((t.perPen || {})[t.uses[0]] === n) { this.flBump(); return; }
    const was = this.hist && this.hist.cur, two = this.hjson(), c0 = L.runs.length, res = this.flop(this.flSizeOp(t, { op: 'set_pen_size', room: r.id, lane: i, run: run, w: t.w, l: t.l, per: n }), 'Pigs per pen in ' + this.rowWord(r, i));
    const one = res.info && (this.flRows(this.flGeom())[i] || {}).runs, less = one && one.length < c0; if (was && !res.problems.length && one && (less || was !== two)) F.joins = (F.joins || []).concat({ was: was, two: two, now: less && this.hjson(), lane: i, from: at != null ? at : run, one: run, to: res.info.run }).slice(-20);
    if (!res.problems.length && res.info) { F.sel = { lane: i, run: res.info.run }; this.flBump(); }
  },
  flPenSize(run, ax, cm, key) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i), ru = L && L.runs[run]; if (!ru) return;
    const t = this.M().types.find((x) => x.id === ru.type); if (!t) return;
    const a00 = t.w * t.l, per00 = (t.perPen || {})[(t.uses || [])[0]]; let v = Math.max(40, Math.min(FL_PENMAX, Math.round(cm)));
    // a pen with stalls in it gets as many stalls as its new length holds; nothing in a pen ever refuses a size
    const parts = JSON.parse(JSON.stringify(t.parts || PEN_KIT.partsOfSpec(PEN_KIT.specForType(t)))), fx = this.flEdFitAx(parts), single = PEN_KIT.baseOf(t) === 'gest' || PEN_KIT.baseOf(t) === 'free', extra = {};
    if (!single && fx[ax]) {
      const banks = parts.filter((p) => p.kind === 'stalls' && p.at !== 'middle' && ((p.at === 'back' || p.at === 'front') === (ax === 'w'))), sum = () => this.flEdStallN(parts), n0 = sum(), u0 = t.uses[0], per = (t.perPen || {})[u0];
      // the row fills the pen: it stays full; a few stalls in a big pen keep their number as long as they fit
      const full = Math.abs((ax === 'w' ? t.w : t.l) - this.flEdNeed(parts)[ax]) <= 1, holds = (p) => Math.max(1, Math.floor((v - 12) / this.flEdSW(p)));
      banks.forEach((p) => { p.n = full ? holds(p) : Math.min(p.n || 1, holds(p)); }); if (sum() !== n0) { extra.parts = parts; if (per === n0) extra.per = sum(); }
    }
    // what stands against a wall in the pen stays against it
    if (!single && (t.parts || parts.some((p) => p.kind === 'area' || p.kind === 'thing' || p.kind === 'wall'))) { const was = JSON.stringify(parts); this.flEdStick(parts, t.w, t.l, ax === 'w' ? v : t.w, ax === 'l' ? v : t.l); if (JSON.stringify(parts) !== was) extra.parts = parts; }
    // (and what the new size puts into another part steps aside, as in the pen editor)
    if (!single) { const e0 = F.ed, W = ax === 'w' ? v : t.w, H = ax === 'l' ? v : t.l; F.ed = { base: PEN_KIT.baseOf(t), w: t.w, l: t.l, parts: t.parts || PEN_KIT.partsOfSpec(PEN_KIT.specForType(t)) }; try { if (this.flEdBad(parts, W, H, -1)) extra.parts = this.flEdSettle(parts, W, H); } finally { F.ed = e0; } }
    if (v === (ax === 'w' ? t.w : t.l)) { this.flBump(); return; }
    // nobody has given a number of pigs yet: it goes with the floor, as many to the square metre as in the ready-made pen
    if (extra.per == null) { const n = this.flPigsFor(t, ax === 'w' ? v : t.w, ax === 'l' ? v : t.l); if (n) extra.per = n; }
    F.sel = { lane: i, run: run };
    const len0 = this.flFillLen(g, i, L) - ru.v0;
    const res = this.flop(this.flSizeOp(t, { op: 'set_pen_size', room: r.id, lane: i, run: run, w: ax === 'w' ? v : t.w, l: ax === 'l' ? v : t.l, parts: extra.parts, per: extra.per }), ru.space ? 'Size of ' + this.flTypeName(ru.type) : 'Pen size in lane ' + L.ln.name, key || 'fl:pz:' + Date.now());
    if (!res.problems.length && res.info) { F.sel = { lane: i, run: res.info.run }; if (ax === 'w' && F.pull !== 'wide') this.flRefill(i, res.info.run, len0); this.flBump(); if (extra.per == null && F.pull !== 'deep' && F.pull !== 'wide') this.flPigsAsk(i, res.info.run, a00, per00); }
    return res;
  },
  // the number of pigs was given by hand and stays; on a floor much larger or smaller than before one is asked whether it still holds
  flPigsAsk(i, run, a0, per) {
    const F = this.FL, L = this.flLane(this.flGeom(), i), ru = L && L.runs[run], t = ru && this.M().types.find((x) => x.id === ru.type); if (!t || !(per > 1) || (F.msg && !/^The door moved /.test(F.msg))) return; const n = pigsAsk(per, a0, t.w * t.l); if (!n || PEN_KIT.specForType(t).kind !== 'group') return;
    this.flMsg((n > per ? 'More' : 'Less') + ' floor, still ' + per + ' pigs per pen', true); F.msgAct = { far: true, no: 'Keep ' + per, tx: 'Make it ' + n, go: () => { F.sel = { lane: i, run: run }; this.flPenPigs(run, n); this.flBump(); } };
  },
  // the number of pigs for a group pen of this size, or 0 where the number was typed or goes by its stalls or its feeding station
  flPigsFor(t, w, l) {
    const base = PEN_KIT.baseOf(t), pre = PEN_KIT.PRESETS.find((p) => p.id === base), u = (t.uses || [])[0], per = (t.perPen || {})[u]; if (!pre || !(pre.per > 1) || !(per > 0) || /^(gest|free|crate|diag|swing|twin|ffarrow|boar)$/.test(base)) return 0;
    const sp = PEN_KIT.specForType(t); if ((sp.banks || []).length || (sp.stalls && sp.stalls.row) || (sp.feeders || []).some((f) => f.type === 'esf')) return 0;
    const at = (a, b) => Math.max(1, Math.round(pre.per * a * b / (pre.w * pre.l))); return per === at(t.w, t.l) ? at(w, l) : 0;
  },
  // how far a lane's pens reach when it is full: to the wall, or to a lane across that stands behind it
  flFillLen(g, i, L) { const e = this.flRowPast(g, L); return L.row ? L.s + (L.ln.wide || this.flSize(null, g).W) - 2 * Math.min(g.aisle.wall, 40) : Math.min(this.flLimit(g, i) - (this.E.roomOpen(this.flRoom()) && g.BACK > 0 ? g.BACK : 0), e ? e.v0 - e.gap : 1e9); },
  // the lane was filled when its pens were put in and nobody has typed a number since: with pens of another width it is full again
  flRefill(i, run, len0) {
    const F = this.FL, r = this.flRoom(), fr = F.fresh; if (!fr || !fr.auto || fr.lane !== i || fr.run !== run) return;
    const g = this.flGeom(), L = this.flLane(g, i), ru = L && L.runs[run]; if (!ru || run !== L.runs.length - 1 || ru.n !== fr.auto || ru.n < 2) return;
    const len = this.E.roomOpen(r) && len0 > 0 ? len0 : this.flFillLen(g, i, L) - ru.v0, n = /* (a room that grows has grown with them already: as long as it was) */ this.flRoundN(Math.max(1, Math.floor((len + 0.5) / ru.w)), this.flStep(ru.type));
    if (n === ru.n || n > 300 || (n < ru.n && ru.n <= 4)) return; /* (of a few big pens none goes: the room grows, or says that they do not fit) */ fr.auto = n; fr.w = ru.w; fr.max = n;
    this.flRaw({ op: 'set_run', room: r.id, lane: i, run: run, n: n }); this.sync([r.id]);
  },
  // how many pens and spaces stand past the walls of a room with a set size (dv: what derive says of it)
  flPast(dv) { return ((dv && dv.pens) || []).concat((dv && dv.spaces) || []).filter((p) => p.outside).length; },
  // the pens that stand outside the walls go; the ones that fit stay
  // the pens of a row along the back wall that stand out of the room, while the floor behind that row is free: the same pens as a row of their own there (null: that does not fit either)
  flFitBehind() {
    const r = this.flRoom(), dv = this.Dv().room[r.id], g = this.flGeom(), L0 = g.lanes.length, out = dv ? dv.pens.filter((p) => p.outside || p.out) : [], q = out[0]; if (!q || q.end == null || q.run == null || out.some((p) => p.end !== q.end || p.run !== q.run)) return null;
    const e = (r.ends || [])[q.end], ru = e && e.runs[q.run]; if (!ru || e.at === 'door' || q.end !== r.ends.length - 1 || !(ru.n > out.length)) return null;
    // (with a way to its gates; against the row before it only where there is no floor for that)
    const opsOf = (gap) => [{ op: 'set_run', room: r.id, lane: L0 + q.end, run: q.run, n: ru.n - out.length }, Object.assign({ op: 'add_end_row', room: r.id, at: 'far', type: ru.type, n: out.length }, gap ? { gap: gap } : {})], key = this.dv + JSON.stringify(opsOf(100)), F = this.FL;
    if (!F.behind || F.behind.key !== key) F.behind = { key: key, ops: [100, 0].map(opsOf).find((ops) => { const a = this.E.applyOps(this.M(), ops), n = a.problems.length ? null : (this.E.derive(a.doc).room[r.id] || {}).pens; return !!n && !n.some((p) => p.outside || p.out || p.overlap || p.bad); }) || null };
    return F.behind.ops ? { ops: F.behind.ops, lane: L0 + r.ends.length } : null;
  },
  // this room as it stood when Edit layout was opened, when its pens, size, doors, devices or name are different now; else as it stood before it was last
  // changed and saved (something that is tried for a week is put back on another day); else null
  flWas(r) { const w = (this.roomsIn || []).find((q) => q.id === r.id), b = (this.roomsWere || {})[r.id]; return this.flOther(w, r) ? w : this.flOther(b, r) ? b : null; },
  flOther(w, r) { const E = this.E; return !!w && w !== r && (w.name !== r.name || E.insideOf(w) !== E.insideOf(r) || E.doorsOf(w) !== E.doorsOf(r)); },
  // Edit layout is opened: the rooms as they are now, and of those that were changed the time before, how they were
  flRoomsIn() {
    const now = JSON.parse(JSON.stringify(this.M().rooms)), old = this.roomsWere || {}; this.roomsWere = {};
    now.forEach((r) => { const w = (this.roomsIn || []).find((q) => q.id === r.id), b = this.flOther(w, r) ? w : old[r.id]; if (b) this.roomsWere[r.id] = b; }); this.roomsIn = now; this.pathsIn = JSON.parse(JSON.stringify(this.M().paths || []));
  },
  // (a row along the back wall counts too: the button did nothing for it)
  flKeepFit() {
    const r = this.flRoom(), by = {}, dv0 = this.Dv().room[r.id] || {}; (dv0.pens || []).concat(dv0.spaces || []).forEach((p) => { if (!(p.outside || p.out) || p.lane == null || p.run == null) return; const k = p.lane + ':' + p.run; by[k] = (by[k] || 0) + 1; });
    const g = this.flGeom(), ops = Object.keys(by).map((k) => { const q = k.split(':').map(Number), ru = this.flLane(g, q[0]).runs[q[1]], st = this.flStep(ru.type), n = Math.floor((ru.n - by[k]) / st) * st; return { op: n > 0 ? 'set_run' : 'remove_run', room: r.id, lane: q[0], run: q[1], n: n > 0 ? n : undefined, by: q[1] }; }).sort((a, b) => b.by - a.by).map((o) => { delete o.by; return o; });
    if (this.flOdd(r)) {
      // (then the spaces that still stand outside, the last of a lane first)
      const keep = this.flOddKeep(), res = keep.length ? this.E.applyOps(this.M(), keep) : { doc: this.M(), problems: [] }, D = !res.problems.length && this.E.derive(res.doc).room[r.id];
      ops.splice(0, ops.length, ...keep, ...((D && D.spaces) || []).filter((p) => p.outside).sort((a, b) => b.lane - a.lane || b.run - a.run).map((p) => ({ op: 'remove_run', room: r.id, lane: p.lane, run: p.run })));
    }
    // a lane none of whose pens fit goes with them, the last lane first (an empty strip beside the room was left of it, and its letter on the farm)
    const none = [...new Set(ops.map((o) => o.lane))].filter((i) => this.flLane(g, i).runs.every((ru, k) => ops.some((o) => o.lane === i && o.run === k && o.op === 'remove_run'))).sort((a, b) => b - a), L0 = g.lanes.length;
    const all = ops.filter((o) => none.indexOf(o.lane) < 0).concat(none.map((i) => (i >= L0 ? { op: 'remove_end_row', room: r.id, end: i - L0 } : { op: 'remove_lane', room: r.id, lane: i })));
    if (none.length) { const F = this.FL; F.sel = null; F.pick = null; F.zoom = false; }
    // (the picked group goes too, or it is another one in its row by now)
    else if (this.FL.sel && this.FL.sel.run != null) { const s = this.FL.sel, off = all.filter((o) => o.op === 'remove_run' && o.lane === s.lane).map((o) => o.run); if (off.length) { this.FL.sel = { lane: s.lane, run: off.indexOf(s.run) >= 0 ? null : s.run - off.filter((k) => k < s.run).length }; this.FL.fresh = null; } }
    if (all.length) { this.flop(all, 'Keep the pens that fit', 'fl:keep:' + Date.now()); this.flBump(); }
  },
  // pens that stand out of a room with a set size: how wide the pens of that group would be so that all of them stand in it (null: that is no pen any more, or not a question of width)
  // the pens are as long as the room, only the walkway before the first one is in the way: the lanes that could start at the wall instead
  flFitFront() {
    const r = this.flRoom(), g = this.flGeom(), dv = this.Dv().room[r.id]; if (dv && this.flOdd(r)) return this.flOddFront(); if (!dv || r.outline.length !== 4) return null; const L = this.flWall(g), out = [], bad = new Set(dv.pens.concat(dv.spaces || []).filter((p) => p.outside || p.out).map((p) => p.lane));
    for (const i of bad) { const ln = g.lanes[i]; if (!ln || ln.inline) return null; const Q = this.flLane(g, i), w = this.flWalks(g, i).find((x) => x.side === 'front'), over = Q.end - this.flLimit(g, i); if (!w || g.ends.length || over <= 0 || w.cm < over - 0.5) return null; out.push({ lane: i, to: 0 }); }
    return out.length && L > 0 ? out : null;
  },
  // Exact numbers: one closed row, the same in every card, above what can be done with the thing. A thing is placed and made bigger on the map;
  // the numbers are there for whoever wants them. The size it has now stands in grey, so nobody opens it to read it; opened once it stays open
  // (opened on one kind of card it stays open there, and closed on the others)
  exKey() { const F = this.FL, ed = F && F.ed; if (this.ui().view !== 'room') return 'path'; return ed ? 'ed:' + (ed.sel != null && ed.parts[ed.sel] ? ed.parts[ed.sel].kind : ed.card && ed.card.floor ? 'floor' : ed.card && ed.card.walls ? 'walls' : 'pen') : !F ? '' : F.xw ? 'xw' : F.sel ? 'lane' : F.pk ? F.pk.k : ''; },
  exFlip(own) { const k = own || this.exKey(); this.exOn = this.exOn === k ? '' : k; return !!this.exOn; },
  flExact(attr, sum, rows, key, name) {
    const on = this.exOn === (key || this.exKey()), line = '#DFE4D8', mut = '#657060', sep = '<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>'; rows = rows.filter(Boolean); if (!rows.length) return '';
    return '<div data-exact="' + (on ? 1 : 0) + '" style="background:#fff; border-radius:14px; overflow:hidden"><button type="button" ' + attr + ' aria-expanded="' + on + '" style="pointer-events:auto; display:flex; align-items:center; gap:8px; width:100%; min-height:' + (name ? 48 : 52) + 'px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:' + (name ? 400 : 500) /* (among the rows of a group it is a label as they are) */ + '; color:#20291F; cursor:pointer; text-align:left"><span style="flex:1">' + (name || 'Exact sizes') + '</span>' + (on || !sum ? '' : '<span style="font-size:13px; font-weight:400; color:' + mut + '; white-space:nowrap">' + sum + '</span>') + '<span style="display:flex; color:' + mut + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (on ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg></span></button>' + (on ? rows.map((x) => sep + x).join('') : '') + '</div>';
  },
  // how many pigs these pens hold together: only where a pen holds more than one (else it is the number of pens again)
  flPlacesTx(pens) {
    const tm = this.tmap(), n = pens.reduce((a, p) => { const t = tm[p.type]; return a + ((t && !t.space && (t.perPen || {})[t.uses[0]]) || 0); }, 0);
    return n > pens.length ? ' · ' + String(n).replace(/\B(?=(\d{3})+$)/g, ',') + ' places' : '';
  },
  // the room as large as its pens and walkways need, and no larger. A new room starts at 9 by 24 m and can be too large for what is put in it
  flFitOps(r) { return [{ op: 'set_room', room: r.id, base: null }].concat(this.E.roomOpen(r) ? [] : [{ op: 'set_room_size', room: r.id, w: null }]); },
  flLoose(r) { if (!r.base) return false; const q = Object.assign({}, r); delete q.base; const tm = this.E.typesMap(this.M()), a = this.E.roomGeom(r, tm), b = this.E.roomGeom(q, tm); return a.W > b.W + 5 || a.L > b.L + 5; },
  // the size the room gets when it is made to hold every pen: said on the button, so nobody has to add it up
  flFitRoomTx(r, g) {
    const sp = (k) => Math.max(...r.outline.map((p) => p[k])) - Math.min(...r.outline.map((p) => p[k])), W0 = sp(0), L0 = sp(1), q = r.outline.length === 4 ? this.E.fitSize(r, this.E.typesMap(this.M())) : { W: W0, L: L0 }, W = q.W, L = q.L, m = (v) => String(+(v / 100).toFixed(1)), w = W > W0 + 0.5, l = L > L0 + 0.5;
    return r.outline.length !== 4 || (!w && !l) ? 'Make the room bigger' : 'Make the room ' + (w && l ? (this.flSw(r) ? m(L) + ' × ' + m(W) : m(W) + ' × ' + m(L)) + ' m' : w ? m(W) + (this.flSw(r) ? ' m long' : ' m wide') : m(L) + (this.flSw(r) ? ' m wide' : ' m long'));
  },
  flFitWide() {
    const F = this.FL, r = this.flRoom(), all = (this.Dv().room[r.id] || {}).pens || [], out = all.filter((p) => p.outside && p.lane != null); if (!out.length || out.some((p) => p.end != null || p.lane !== out[0].lane)) return null;
    const i = out[0].lane, g = this.flGeom(), L = this.flLane(g, i); if (!L || L.row || (this.flOdd(r) && out.some((p) => p.lane === i && p.j === 0))) return null; const k = F.sel && F.sel.lane === i && F.sel.run != null && L.runs[F.sel.run] ? F.sel.run : L.runs.length - 1, ru = L.runs[k], t = ru && !ru.space && this.M().types.find((x) => x.id === ru.type); if (!t || PEN_KIT.specForType(t).kind !== 'group') return null;
    const after = L.runs.slice(k + 1).reduce((a, q) => a + (q.w || 0) * (q.n || 1), 0), w = Math.floor((this.flFillLen(g, i, L) - ru.v0 - after + 0.5) / ru.n / 5) * 5; return w >= 100 && w >= ru.w * 0.5 && w < ru.w ? { lane: i, run: k, w: w, of: L.runs.filter((q) => !q.space).length < 2 ? 'the pens' : (ru.n === 1 ? 'pen ' : '') + this.penRanges(all.filter((p) => p.lane === i && p.run === k).map((p) => p.code)) } : null; /* (of: the lane has other pens as well, so these are named) */
  },
  // the farmer knows how many pens stand on a wall, not how wide each one is: the width that makes this group reach the end of the lane (null = it does, or nearly)
  flFillWide(g, i, L, k) {
    const ru = L.runs[k], t = ru && !ru.space && !ru.like && this.M().types.find((x) => x.id === ru.type); if (!t || !(ru.n > 0) || (L.row && !L.ln.wide)) return null; /* (a lane across keeps the walkways beside it) */ let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return null; } if (sp.kind !== 'group') return null;
    const w = Math.floor((ru.w + (this.flFillLen(g, i, L) - L.end) / ru.n + 0.01) / 5) * 5; return w >= ru.w + 10 && w <= ru.w * 3 ? w : null;
  },
  // which way the animals of a lane look, or its pens open: said on the button that turns them
  flFaces(g, i, L) {
    if (L.row) return ''; const face = this.E.facings(this.flRoom(), this.tmap())[g.lanes[i].name] * (g.rev ? -1 : 1); if (!face) return ''; const by = {}; let ru = null; L.runs.forEach((x) => { if (x.space || x.like) return; by[x.type] = (by[x.type] || 0) + x.n; if (!ru || by[x.type] > by[ru.type]) ru = x; }); const t = ru && this.M().types.find((x) => x.id === ru.type); if (!t) return ''; let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return ''; }
    const heads = sp.kind === 'stall' || !!sp.crate, front = (q) => q && q.slot === 'front', what = heads ? 'Heads' : (sp.gates || []).some(front) ? 'Gates' : (sp.feeders || []).some(front) ? 'Troughs' : ''; if (!what) return '';
    // (what they look at, past the walkway in front of them: the other lane, the wall, or the open side when a wall is nearer behind them)
    const W = this.flWalks(g, i), at = (k) => W.find((x) => x.side === k), a = at(face > 0 ? 'right' : 'left'), b = at(face > 0 ? 'left' : 'right'); if (!a || !b) return ''; return what + ' to ' + (a.to || (b.to || a.cm <= b.cm ? 'the wall' : 'the walkway'));
  },
  // an arrow from a point of the room to a strip of its floor, as it lies on the screen (left and right in words depend on where one stands)
  flArrowTo(rm, at, q) {
    const a = this.flScr(rm, at[0], at[1]), b = this.flScr(rm, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2), dx = b.x - a.x, dy = b.y - a.y;
    return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'M5 12h14 M13 6l6 6-6 6' : 'M19 12H5 M11 6l-6 6 6 6') : dy > 0 ? 'M12 5v14 M6 13l6 6 6-6' : 'M12 19V5 M6 11l6-6 6 6';
  },
  flEnter(t) { return t.replace(/\b(left|right) wall$/, '$1 wall as you enter'); }, // (left and right are those of who comes in by the main door, however the room lies on the screen)
  flWallNm(g, side) { const w = this.E.wallWord(g, side); return w.charAt(0).toUpperCase() + w.slice(1) + ' wall'; },
  // the walkways round a lane: what is on each side of it, how far away (cm), and that strip of floor
  flWalks(g, i) {
    const L = this.flLane(g, i), r = this.flRoom(), open = this.E.roomOpen(r), W = this.flSize(r, g).W, out = []; if (!L) return out;
    const wall = this.flWallNm(g, 'near'), of = (x) => ({ name: this.rowName(r, x.i), to: this.rowWord(r, x.i) }), len = Math.max(L.end, L.s + 300), nl = g.lanes.length, wr = this.flOdd(r) && !L.row ? this.E.wallsRound(r, g, L.u0, L.u1, L.s, len) : { left: 0, right: W, front: 0 };
    if (L.row) {
      const e = L.ln, door = e.at === 'door', eu = g.rev ? g.dW - e.u0 - e.len : e.u0, far = Math.max.apply(0, g.lanes.filter((l) => e.empty || (l.x0 < eu + e.len - 5 && l.x1 > eu + 5)).map((l) => this.flLane(g, l.i).end).concat([g.v0])), a = Math.min(L.s, L.end), b = Math.max(len, L.end);
      // a second row across the back stands behind the first
      const prev = door ? null : g.ends.filter((x) => x.at === 'far' && x.i !== e.i && x.v0 < e.v0).sort((x, y) => y.v0 - x.v0)[0];
      const strip = (v0, v1) => { const p = this.flUV(g, L, v0, a), q = this.flUV(g, L, v1, b); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), v0, v1]; };
      if (nl) out.push(door ? { side: 'lanes', name: 'The lanes', cm: g.v0 - L.u1, q: strip(L.u1, g.v0) } : prev ? Object.assign({ side: 'lanes', cm: L.u0 - prev.v0 - prev.depth, q: strip(prev.v0 + prev.depth, L.u0) }, of(prev)) : { side: 'lanes', name: 'The lanes', cm: L.u0 - far, q: strip(far, L.u0) });
      if (door) out.push({ side: 'front', name: wall, cm: L.u0, q: strip(0, L.u0) }); else if (open) out.push({ side: 'back', name: this.flWallNm(g, 'far'), cm: g.L - L.u1, q: strip(L.u1, g.L) });
      return out;
    }
    const ln = g.lanes[i], cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(ln.inline ? g.lanes[ln.root] : ln), A = cols[p - 1], B = cols[p + 1];
    out.push(Object.assign({ side: 'left', cm: L.u0 - (A ? A.x1 : wr.left), q: [A ? A.x1 : wr.left, L.u0, L.s, len] }, A ? of(A) : { name: this.flWallNm(g, 'left') }));
    out.push(Object.assign({ side: 'right', cm: (B ? B.x0 : wr.right) - L.u1, q: [L.u1, B ? B.x0 : wr.right, L.s, len] }, B ? of(B) : { name: this.flWallNm(g, 'right') }));
    const dr = g.ends.filter((e) => e.at === 'door').pop(), h = ln.inline ? g.lanes.find((x) => x.name === ln.inline.of) : null, f0 = h ? this.flLane(g, g.lanes.indexOf(h)).end : dr ? dr.v0 + dr.depth : wr.front;
    out.push(Object.assign({ side: 'front', cm: L.s - f0, q: [L.u0, L.u1, f0, L.s] }, h || dr ? of(h || dr) : { name: wall }));
    const last = Math.max.apply(0, g.lanes.map((l, k) => this.flLane(g, k).end));
    const wl = open ? g.L : this.flWall(g); if (!ln.empty && !g.ends.some((e) => e.at === 'far') && L.end >= last - 1 && (open || (!h && r.outline.length === 4))) out.push({ side: 'back', name: this.flWallNm(g, 'far'), cm: wl - L.end, q: [L.u0, L.u1, L.end, wl] });
    return out.map((x) => Object.assign(x, { cm: Math.max(0, Math.round(x.cm)) }));
  },
  // every walkway of the room: beside each lane, in front of and behind it, and between two groups of one lane
  flWalkList(g, zero) {
    const out = [], ls = g.lanes.filter((l) => !l.empty && !l.inline), W = this.flSize(this.flRoom(), g).W, by = (k) => { const v = ls.map((l) => { const x = this.flWalks(g, l.i).find((q) => q.side === k); return x ? x.cm : null; }); return ls.length > 1 && v.every((c) => c != null && Math.abs(c - v[0]) < 6); };
    // lanes that all start (or all end) at one line share the walkway along that wall: it is one walkway, and it moves them all
    const all = { front: by('front'), back: by('back') };
    this.flRows(g).forEach((ln) => {
      const i = ln.i, L = this.flLane(g, i); if (!L || ln.empty) return;
      L.runs.forEach((u, k) => { if (k && u.gap >= 40) { const at = [{ lane: i, run: k }].concat(this.flGapAlso(g, i, k)).sort((a, b) => a.lane - b.lane), nm = at.map((o) => this.flRows(g)[o.lane].name), last = nm.pop(); out.push({ pk: { k: 'walk', lane: i, run: k }, cm: u.gap, name: !nm.length ? 'Through lane ' + last : nm.length > 5 ? 'Through ' + at.length + ' lanes' : 'Through lanes ' + nm.join(', ') + ' and ' + last, q: this.flGapQ(g, i, k), qs: at.map((o) => this.flGapQ(g, o.lane, o.run)) }); } });
      this.flWalks(g, i).forEach((x) => { if (x.cm > 0 || zero) { if (!L.row && !ln.inline && all[x.side]) { if (ls[0] === ln) out.push({ pk: { k: 'walk', lane: i, side: x.side, all: 1 }, cm: x.cm, name: 'Between the lanes and ' + (x.to || 'the ' + x.name.toLowerCase()), q: ((w) => [w.left, w.right, x.q[2], x.q[3]])(this.flOdd(this.flRoom()) && x.q[3] - x.q[2] > 10 ? this.E.wallsRound(this.flRoom(), g, Math.min(...ls.map((l) => l.x0)), Math.max(...ls.map((l) => l.x1)), x.q[2], x.q[3]) : { left: 0, right: W }) }); return; } out.push({ pk: { k: 'walk', lane: i, side: x.side }, cm: x.cm, name: 'Between ' + this.rowWord(this.flRoom(), i) + ' and ' + (x.to || (/^The/.test(x.name) ? '' : 'the ') + x.name.toLowerCase()), q: x.q }); } });
    });
    return out;
  },
  // a point of the ground in the room's own numbers, cm: across it, and from the door end
  flUVAt(rm, x, z) {
    const v = new this.T.Vector3(x + this.off.x, 0, z + this.off.z); rm.g.worldToLocal(v); const gm = rm.gm, w0 = (gm.L / 2 - gm.ov - v.z) * 100;
    return [(v.x + gm.W / 2 - gm.ou) * 100, gm.vflip ? gm.dL * 100 - w0 : w0];
  },
  // the lane this point of the floor lies behind, when a metre and a half or more is free there
  flFreeEnd(rm, x, z) {
    const g = this.flGeom(), q = this.flUVAt(rm, x, z); for (let i = 0; i < g.lanes.length; i++) { const L = this.flLane(g, i); if (L && L.runs.length && q[0] > L.u0 - 30 && q[0] < L.u1 + 30 && q[1] > L.end && Math.min(this.flFit(g, i), this.flAcross(g, L) - L.end) >= 150 && q[1] < this.flAcross(g, L) && !g.lanes.some((o, k) => { const B = k !== i && this.flLane(g, k); return B && B.runs.length && B.s >= L.end && B.u0 < L.u1 && B.u1 > L.u0; })) return i; } return null;
  },
  // the lane without pens whose dashed strip lies under the pointer
  flEmptyAt(e) { const rm = this.flRm(), g = rm && this.flGeom(), b = this.flBox(), i = g ? this.flRows(g).findIndex((ln, k) => { const L = ln.empty && this.flLane(g, k); return L && this.flInPoly(e.clientX - b.left, e.clientY - b.top, this.flBand(rm, g, L, L.s, this.flLimit(g, k))); }) : -1; return i < 0 ? null : i; },
  flWalkAt(rm, x, z, e) {
    // (e: a click. It counts where the floor is seen, as under the pointer: the ground lies lower, so in 3D a narrow walkway was missed)
    const p = e && this.uvAt(e, rm), g = this.flGeom(), [u, w] = p ? [p[0] * 100, p[1] * 100] : this.flUVAt(rm, x, z);
    const h = this.flWalkList(g).filter((o) => u >= o.q[0] - 5 && u <= o.q[1] + 5 && w >= o.q[2] - 5 && w <= o.q[3] + 5)[0]; return h ? h.pk : null;
  },
  flWalkOf(g, pk, zero) { const s = JSON.stringify(pk); return this.flWalkList(g, zero).find((o) => JSON.stringify(o.pk) === s) || null; },
  // the walkway between the door wall and the lanes, when they all start on one line: also a number in the room's details
  flDoorWalk(g) { const w = this.flWalkList(g, true).find((x) => x.pk.side === 'front' && (x.pk.all || g.lanes.length === 1)); return w ? w.pk : null; },
  // the pens on either side of a walkway through a lane: from where to where they stand across it (shallower ones keep to one side), and the floor between them
  flGapSpan(L, k) { const d = Math.max(L.runs[k - 1].d, L.runs[k].d), thin = d < L.u1 - L.u0 - 1, f = L.ln.hold || 1; return [thin && f > 0 ? L.u1 - d : L.u0, thin && f < 0 ? L.u0 + d : L.u1]; },
  flGapQ(g, i, k) { const L = this.flLane(g, i), s = this.flGapSpan(L, k), a = this.flUV(g, L, s[0], L.runs[k - 1].v1), b = this.flUV(g, L, s[1], L.runs[k].v0); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; },
  // a walkway that goes across more lanes is one walkway: the same one in the other lanes. Put there in one go its pieces carry one number (cross), however far
  // each lane's pens let them stand apart; without that they are one where at least half of them meets
  flGapAlso(g, lane, run) {
    const n = g.lanes.length, all = g.lanes.map((q, k) => (k === lane || !q.inline ? this.flLane(g, k).runs : [])); if (lane >= n || !all[lane][run]) return [];
    const same = (a, b) => b.gap >= 40 && Math.abs(a.gap - b.gap) < 1 && (a.cross && b.cross ? a.cross === b.cross : Math.abs(a.v0 - b.v0) <= a.gap / 2), out = [{ lane: lane, run: run }];
    for (const o of out) all.forEach((L, k) => { if (out.some((x) => x.lane === k)) return; const a = all[o.lane][o.run], j = L.findIndex((u, i) => i > 0 && same(a, u)); if (j > 0) out.push({ lane: k, run: j }); });
    return out.slice(1);
  },
  flWalkOp(g, pk, cm) { const id = this.flRoom().id; return pk.run != null ? [{ lane: pk.lane, run: pk.run }].concat(this.flGapAlso(g, pk.lane, pk.run)).map((q) => ({ op: 'set_run', room: id, lane: q.lane, run: q.run, gap: cm })) : pk.all && pk.side === 'front' ? g.lanes.filter((l) => !l.empty && !l.inline).map((l) => ({ op: 'set_walkway', room: id, lane: l.i, side: 'front', to: cm })) : { op: 'set_walkway', room: id, lane: pk.lane, side: pk.side, to: cm }; },
  flWalkSet(cm, at) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), pk = at || F.pk, w = pk && pk.k === 'walk' && this.flWalkOf(g, pk, !!at); if (!w) return;
    cm = Math.max(0, Math.min(3000, Math.round(cm))); if (pk.run != null && cm < 40) cm = cm >= w.cm ? 40 : 0;
    if (cm === w.cm) { this.flBump(); return; }
    // (closed is a step of its own, not one with the widths typed before it)
    const shut = cm < 40, t = shut ? 'Delete the walkway' : 'Walkway at ' + this.rowWord(r, pk.lane), key = 'fl:ww:' + (F.pull === 'walk' ? this.flWwT : shut ? Date.now() : F.selN);
    const past = () => this.flPast(this.Dv().room[r.id]), p0 = past(); if (this.flop(this.flWalkOp(g, pk, cm), t, key).problems.length && shut) return;
    // (a room of another shape with a set size, and the pens stand past its walls for the number that was typed: the walls give way, as those of a rectangle do)
    if (F.pull !== 'walk' && pk.run == null && (r.outline || []).length > 4 && past() > p0) this.flop({ op: 'fit_room', room: r.id, push: true }, t, key);
    if (shut) this.flShutTurn(pk.lane, pk.side, t, key);
    this.flWalkRoom(pk, cm, t, key);
    if (!at && !this.flWalkOf(this.flGeom(), pk)) F.pk = null; if (shut) this.flWalkOff(pk.run != null); this.flBump();
  },
  // a walkway across that is picked goes along its lanes with the pointer, pen by pen, through all of them at once. see: only whether it is there to be dragged
  // (its lanes, null when it stays where it is: between two kinds of pens)
  flXwOf(g, pk) {
    if (!pk || pk.k !== 'walk' || pk.run == null) return null;
    const l = [{ lane: pk.lane, run: pk.run }].concat(this.flGapAlso(g, pk.lane, pk.run)).map((q) => { const R = (this.flLane(g, q.lane) || {}).runs || [], a = R[q.run - 1], b = R[q.run]; if (!a || !b || a.type !== b.type || a.space) return null; const k = this.flStep(a.type); return { lane: q.lane, run: q.run, k: k, w: a.w * k, lo: -Math.floor((a.n - 1) / k), hi: Math.floor((b.n - 1) / k), at: 0 }; });
    return l.every((q) => q) ? l : null;
  },
  flXwMove(e, see) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), pk = F.pk, g = rm && this.flGeom(), l = g && this.flXwOf(g, pk), uv = l && this.uvAt(e, rm), w = uv && this.flWalkOf(g, pk); if (!w || !(w.qs || [w.q]).some((q) => uv[0] * 100 > q[0] && uv[0] * 100 < q[1] && uv[1] * 100 > q[2] && uv[1] * 100 < q[3])) return false;
    if (see) return true;
    const L = this.flLane(g, pk.lane), v0 = (L.runs[pk.run - 1].v1 + L.runs[pk.run].v0) / 2, bb = this.flEl.getBoundingClientRect(), lo = Math.max(...l.map((q) => q.lo * q.w)), hi = Math.min(...l.map((q) => q.hi * q.w)), key = 'fl:xwm:' + Date.now();
    this.flEdgePull(e, (x) => { const p = this.flSpot(rm, g, L, L.um, v0 + x * 100); return { x: p.x + bb.left, y: p.y + bb.top }; }, (x) => {
      const d = Math.max(lo, Math.min(hi, x * 100)), to = l.map((q) => Math.max(q.lo, Math.min(q.hi, Math.round(d / q.w)))), at = l.map((q, i) => ({ lane: q.lane, run: q.run, by: (to[i] - q.at) * q.k })).filter((q) => q.by); F.pull = 'xwm'; if (at.length && !this.flop({ op: 'move_gap', room: r.id, at: at }, 'Move the walkway', key).problems.length) l.forEach((q, i) => { q.at = to[i]; }); this.flBump();
    }, () => { F.pull = ''; this.flBump(); return true; });
    return true;
  },
  flWalkOff(run) { this.flMsg(this.FL.msg || (run ? 'Joined: no walkway' : 'Walkway removed'), true); }, // (what happened elsewhere is said first)
  // a room with a set size, its lanes against both walls: a walkway given more than there is gets it from the far wall
  flWalkRoom(pk, cm, t, key) {
    const r = this.flRoom(); if (pk.run != null || !r || this.E.roomOpen(r) || !(r.outline && r.outline.length === 4)) return;
    const now = this.flWalkOf(this.flGeom(), pk, true); if (!now || now.cm >= cm - 5) return; const h = pk.side === 'left' || pk.side === 'right', s = this.flSize(r), side = this.flSideAt(h ? 'u' : 'v'), h0 = JSON.stringify(r); if (!side) return;
    const res = this.flop([{ op: 'set_room_size', room: r.id, w: s.W + (h ? cm - now.cm : 0), l: s.L + (h ? 0 : cm - now.cm), side: side, clear: true, push: true }].concat(this.flWalkOp(this.flGeom(), pk, cm)), t, key); void res; void h0;
  },
  // the wall of the farm (x0, x1, z0, z1) at the far end of the room, across it (u) or along it (v)
  flSideAt(k) {
    const rm = this.flRm(), g = this.flGeom(), s = this.flSize(), f = this.fp(this.flRoom()), p = this.flPt(rm, k === 'u' ? s.W : s.W / 2, k === 'v' ? s.L : s.L / 2, 0), x = p.x - this.off.x, z = p.z - this.off.z; void g;
    return [['x0', Math.abs(x - f.x0)], ['x1', Math.abs(f.x1 - x)], ['z0', Math.abs(z - f.z0)], ['z1', Math.abs(f.z1 - z)]].sort((a, b) => a[1] - b[1])[0][0];
  },
  flWalk(side, cm, typed) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i); if (!L) return;
    const w = this.flWalks(g, i).find((x) => x.side === side); if (!w) return;
    cm = Math.max(0, Math.min(3000, Math.round(cm))); F.wkOn = side;
    const col = L.row ? null : g.lanes[i].inline ? g.lanes[g.lanes[i].root] : g.lanes[i], cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(col), opp = { right: 'left', back: 'front' }[side];
    if (cm === w.cm) { this.flBump(); return; }
    // a room that grows with its pens: each number changes that walkway alone and the wall comes along, whichever wall it is. (Behind a lane that is
    // shorter than the others the wall cannot come: that lane moves back.) In a room with a set size the lane moves, and what this walkway loses
    // the one behind it gains.
    const past = side === 'back' && this.E.roomOpen(r) ? w.cm - Math.min.apply(0, g.lanes.map((x, k) => { const y = this.flWalks(g, k).find((q) => q.side === 'back'); return y ? y.cm : 1e9; })) : 0;
    const open = this.E.roomOpen(r), wall = !L.row && !g.lanes[i].inline && (side === 'back' || (side === 'right' && p === cols.length - 1));
    // (in a room with a set size, when the walkway behind has a width of its own too: one nobody gave a width gives way)
    const given = (k) => { const q = r.lanes[k]; return typeof q.gap === 'number' && q.gapAuto !== q.gap; }, between = cols.slice(1).map((x, k) => Math.max(x.i, cols[k].i));
    const free = !open && typed && side === 'right' && p > 0 && given(between[p - 1]) && between.some((k, j) => j < p - 1 && !given(k) && cols[j + 1].x0 - cols[j].x1 >= 40);
    if (wall && !free && !(open && cm >= past)) {
      const o = this.flWalks(g, i).find((x) => x.side === opp), by = Math.max(w.cm - cm, -(o ? o.cm : 0)), t = 'Move ' + this.rowWord(r, i), k = 'fl:wk:' + i + ':' + side + ':' + F.selN;
      if (by) this.flop(side === 'right' ? { op: 'move_lane', room: r.id, lane: i, by: by } : { op: 'set_walkway', room: r.id, lane: i, side: 'front', to: o.cm + by }, t, k);
      const now = this.flWalks(this.flGeom(), i).find((x) => x.side === side); /* the lane alone cannot give it: the lanes beside it do, or the room */ if (now && now.cm !== cm) this.flop({ op: 'set_walkway', room: r.id, lane: i, side: side, to: cm }, t, k);
      this.flBump(); return;
    }
    this.flop({ op: 'set_walkway', room: r.id, lane: i, side: side, to: cm }, 'Walkway beside ' + this.rowWord(r, i), 'fl:wk:' + i + ':' + side + ':' + F.selN);
    if (cm < 40) this.flShutTurn(i, side, 'Walkway beside ' + this.rowWord(r, i), 'fl:wk:' + i + ':' + side + ':' + F.selN);
  },
  // two lanes with no walkway left between them: one whose fronts opened into it turns to its other walkway (back to back), part of the same step
  flShutTurn(i, side, t, key) {
    if (side !== 'left' && side !== 'right') return;
    const r = this.flRoom(), g = this.flGeom(), me = g.lanes[i]; if (!r || !me) return;
    const cols = g.lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(me.inline ? g.lanes[me.root] : me), q = side === 'left' ? p - 1 : p, A = cols[q], B = cols[q + 1]; if (!A || !B || B.x0 - A.x1 >= 40) return;
    const face = this.E.facings(r, this.tmap()), rev = g.rev ? -1 : 1, wide = (l, s) => { const k = cols.indexOf(l), n = cols[k + s]; return s < 0 ? l.x0 - (n ? n.x1 : 0) : (n ? n.x0 : g.dW) - l.x1; };
    const ops = [[A, 1], [B, -1]].filter((x) => face[x[0].name] * rev === x[1] && wide(x[0], -x[1]) >= 40).map((x) => ({ op: 'set_lane', room: r.id, lane: x[0].i, flip: !(r.lanes[x[0].i] || {}).flip }));
    if (ops.length) this.flop(ops, t, key);
  },
  // a lane put into free floor that leaves a walkway on one side of it only: the lane it stands against does not open into it
  flShutBoth(name, t, key) { ['left', 'right'].forEach((s) => { const i = this.flGeom().lanes.findIndex((l) => l.name === name); if (i >= 0) this.flShutTurn(i, s, t, key); }); },
  // an empty lane can take the pens of the lane it stands beside, else the nearest one that has pens
  // the lanes that are not like the nearest one either
  flLikeAlt(g, i, o) {
    const r = this.flRoom(), sig = (l) => l.runs.map((u) => [u.type, u.n, u.gap || 0].join()).join('|'), seen = [sig(o)];
    return g.lanes.filter((l, k) => { if (k === i || l.empty || l.inline || this.rowSpace(r, k) || seen.indexOf(sig(l)) >= 0) return false; seen.push(sig(l)); return true; }).slice(0, 3);
  },
  flLikeOf(g, i) {
    const me = g.lanes[i]; if (!me || me.inline) return null;
    const r = this.flRoom(), mid = (l) => (l.x0 + l.x1) / 2, c = g.lanes.filter((l) => l !== me && !l.empty && !l.inline && !this.rowSpace(r, l.i)).sort((a, b) => Math.abs(mid(a) - mid(me)) - Math.abs(mid(b) - mid(me)));
    return c[0] || null;
  },
  flLike(k) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, o = i == null ? null : k != null && k !== '' ? g.lanes[+k] : this.flLikeOf(g, i); if (!o) return;
    const held = typeof (r.lanes[i] || {}).hold === 'number', t = 'Lane ' + g.lanes[i].name + ' like lane ' + o.name, key = 'fl:like:' + Date.now(), res = this.flop(this.flWallOps(r, g, i, o.runs[0].type).concat([{ op: 'fill_lane', room: r.id, lane: i, like: o.name }]), t, key); if (held && !res.problems.length) this.flShutBoth(g.lanes[i].name, t, key);
    if (!res.problems.length) { F.ren = false; F.pick = null; F.fresh = null; F.stay = false; this.flBump(); this.reframe(500); }
  },
  // does every lane of the room still have a walkway beside it, the new one too? One that had none before does not count
  flWaysLeft(g, g1, W) { const way = (x) => { const c = x.lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0), o = {}; c.forEach((l, k) => { o[l.name] = Math.max(l.x0 - (k ? c[k - 1].x1 : 0), (k < c.length - 1 ? c[k + 1].x0 : W) - l.x1) >= 40; }); return o; }, was = way(g), now = way(g1); return Object.keys(now).every((n) => now[n] || was[n] === false); },
  // where a copy of lane o goes: after the last lane, when that is where it fits and nobody loses a walkway. Else, in a room with a set size, where there is floor
  // for it: against the far wall with the walkway between (nobody moves, the letters stay in order), beside this lane, in a wide walkway, or on the other side of the room
  flDupSpot(r, g, o, cols, last) {
    if (this.E.roomOpen(r)) return last; const W = this.flSize(r, g).W;
    const nm = this.flNextName(r, o.i), fits = (to) => { const q = this.E.applyOps(this.M(), [Object.assign({ op: 'place_lane', room: r.id, name: nm }, to), { op: 'fill_lane', room: r.id, lane: nm, like: o.name }].concat(this.flDupWall(r, o, cols, to, nm), { op: 'fit_walkways', room: r.id, was: this.flTakes(r), soft: true })), x = q.doc && !q.problems.length && q.doc.rooms.find((y) => y.id === r.id), g1 = x && this.E.roomGeom(x, this.E.typesMap(q.doc)); if (!g1 || g1.dW > W + 1) return 0;
      // (the others by the letters they have now: a space may have given its letter to the copy)
      g1.lanes.filter((x) => (x.name !== nm ? true : (x.name = '+', false))).forEach((x, k) => { x.name = g.lanes[k].name; }); const ways = this.flWaysLeft(g, g1, W); if (to.wall && !ways) return 0; return cols.every((l) => Math.abs(g1.lanes.find((x) => x.name === l.name).x0 - l.x0) < 2) ? 3 : ways ? 2 : 1; };
    const one = fits(last); if (one >= 2) return last; const far = { beside: o.name, side: last.side === 'left' ? 'right' : 'left' }, near = [Object.assign({ wall: true }, last), { beside: o.name, side: last.side }].concat(cols.length < 2 ? [Object.assign({ wall: true }, far)] : [], far).concat(...cols.map((l) => [{ beside: l.name, side: 'right' }, { beside: l.name, side: 'left' }])), got = near.map(fits);
    for (const v of [3, 2]) { const k = got.indexOf(v); if (k >= 0) return near[k]; } return one ? last : near[got.indexOf(1)] || last;
  },
  // against the wall on the left: the new lane stands at 0 there and the first lane keeps its place (on the right the engine does this itself: place_lane with wall)
  flDupWall(r, o, cols, to, nm) { return !to.wall || to.side !== 'left' ? [] : [{ op: 'set_walkway', room: r.id, lane: nm, side: 'left', to: 0 }, { op: 'set_walkway', room: r.id, lane: nm, side: 'right', to: Math.min(...cols.map((l) => l.x0)) - o.x1 + o.x0 }]; },
  // the same lane again, after the last lane, so the letters stay in order: one step to undo, and the new lane is picked, so the next one is one press more
  flDupLane() {
    // (a row across the back: the same behind it, with a walkway between)
    { const F = this.FL, r = this.flRoom(), i = F.sel ? F.sel.lane : -1, k = i - (r.lanes || []).length, e = k >= 0 && (r.ends || [])[k]; if (e) { const nm = this.flNextName(r, i), ln = this.flRows(this.flGeom())[i], n = i - k + r.ends.length; if (this.flop([{ op: 'place_lane', room: r.id, end: 'far', name: nm }, { op: 'fill_lane', room: r.id, lane: n, like: ln.name }].concat(e.flip ? [{ op: 'set_lane', room: r.id, lane: n, flip: true }] : []), 'Duplicate lane ' + ln.name).problems.length) return; F.sel = { lane: n, run: 0 }; F.selN++; F.zoom = false; F.pick = null; F.fresh = null; F.stay = false; this.flBump(); this.reframe(500); return; } }
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), o = F.sel && g.lanes[F.sel.lane]; if (!o || o.empty) return;
    // rows often go in pairs (a wide walkway, then a narrow one; facing in, then out): the lane before the last says how the next one stands
    const back = r.aLeft === false, cols = g.lanes.filter((l) => !l.inline).sort((a, b) => (back ? b.x0 - a.x0 : a.x0 - b.x0)), n = cols.length, Z = cols[n - 1], A = cols[n - 2], AA = cols[n - 3], sig = (l) => JSON.stringify(l.runs.map((u) => [u.type, u.n]));
    const pair = A && !A.empty && sig(A) === sig(o) && sig(Z) === sig(o), gk = pair && AA ? r.lanes[Math.max(A.i, AA.i)] : null, gap = gk && gk.gap != null && gk.gapAuto !== gk.gap ? Math.round(back ? AA.x0 - A.x1 : A.x0 - AA.x1) : null, face = pair ? this.E.facings(r, this.tmap())[A.name] : r.lanes[o.i].flip ? -this.E.facings(r, this.tmap())[o.name] : 0 /* (a lane turned by hand: its copy mirrors it, as rows go in pairs) */, side = back ? 'left' : 'right';
    const nm = this.flNextName(r, o.i), t = 'Duplicate ' + this.rowWord(r, o.i), key = 'dup' + nm + (this.flDupN = (this.flDupN || 0) + 1), to = this.flDupSpot(r, g, o, cols, { beside: Z.name, side: side }), last = to.beside === Z.name && to.side === side;
    if (this.flop(Object.assign({ op: 'place_lane', room: r.id, name: nm }, to), t, key).problems.length) return; let told = ''; const keep = () => { if (/ moved over to make room$/.test(F.msg)) told = F.msg; }; keep();
    const g1 = this.flGeom(), j = g1.lanes.findIndex((l) => l.name === nm); if (j < 0) return;
    this.flop(this.flWallOps(r, g1, j, o.runs[0].type).concat([{ op: 'fill_lane', room: r.id, lane: j, like: o.name }], this.flDupWall(r, o, cols, to, nm), last && !to.wall && gap != null && gap >= 0 ? [{ op: 'set_walkway', room: r.id, lane: nm, side: back ? 'right' : 'left', to: gap }] : []), t, key); keep();
    if (!last || to.wall) { this.flShutBoth(nm, t, key); keep(); }
    if (last && face && !(to.wall && pair) && this.E.facings(r, this.tmap())[nm] === -face) this.flop({ op: 'set_lane', room: r.id, lane: j, flip: !r.lanes[j].flip }, t, key);
    F.sel = { lane: j, run: F.sel && F.sel.run != null ? F.sel.run : null }; F.selN++; F.zoom = false; F.ren = false; F.pick = null; F.fresh = null; F.stay = false; if (told && !F.msg) this.flMsg(told, true); /* (what the first of these steps moved is still said) */ this.flBump(); this.reframe(500);
  },
  flSetN(n, live) {
    const c = this.FL.count, r = this.flRoom(); if (!c || !r) return;
    const cap = 300 - (c.base || 0);
    n = Math.max(1, Math.min(cap, Math.round(n) || 1));
    if (n === c.n) return;
    const prev = c.n; c.n = n;
    this.say(c.label, c.key);
    const res = this.flRaw({ op: 'set_run', room: r.id, lane: c.lane, run: c.run, n: (c.base || 0) + n }); this.sync([r.id]);
    if (res.problems.length) { c.n = prev; this.flMsg(res.problems[0].replace(/:.*$/, '')); }
    if (live) { this.flSig = ''; this.dirty = true; const rm = this.flRm(); if (rm) this.paintRoom(rm); clearTimeout(this.flRfT); this.flRfT = setTimeout(() => { if (this.FL && this.FL.count) this.reframe(450); }, 450); } else this.flBump();
  },
  flCountClose(remove) {
    const c = this.FL.count; if (!c) return;
    const F = this.FL; if (!remove && c.n > 1) F.lastN = c.n; F.count = null; F.countClosedAt = performance.now();
    if (remove) { this.flRevertTo(c.h0); F.sel = null; F.zoom = false; this.flBump(); this.reframe(500); return; }
    this.flBump(); this.reframe(450);
  },
  // 'Continue lane A' waits for its pens: with the pens (or a space) it is one step, and when the list is left without any it is taken back
  flContP(lane, h0, key) { const F = this.FL; F.sel = { lane: lane, run: null }; F.zoom = false; F.pick = { lane: lane, at: null }; F.contP = { pick: F.pick, h0: h0, lane: lane, key: key }; },
  flContKey(lane) { const c = this.FL.contP; return c && c.lane === lane && c.key || ''; },
  flContOff() {
    const F = this.FL, c = F.contP; if (!c || F.pick === c.pick || F.np || F.ed) return; F.contP = null; const r = this.flRoom(), ln = r && (r.lanes || [])[c.lane]; if (!ln || !ln.cont) return;
    this.checkpoint(); if (this.hist.past.slice(c.h0).every((e) => /^(Carry on lane|Move the walkway)/.test(e.label))) this.flRevertTo(c.h0); else this.flop({ op: 'set_cont', room: r.id, lane: c.lane, gap: null }, 'Carry on lane ' + this.flGeom().lanes[c.lane].name);
  },
  // a lane across fits behind the lanes of a room with a set size, where only the + in line with one of them had a place
  flAcrossFits() { const r = this.flRoom(); if (this.E.roomOpen(r)) return false; const q = this.E.applyOps(this.M(), [{ op: 'place_lane', room: r.id, end: 'far' }]), x = q.doc && !q.problems.length && q.doc.rooms.find((y) => y.id === r.id); if (!x) return false; const g = this.E.roomGeom(x, this.E.typesMap(q.doc)), e = g.ends[g.ends.length - 1], a = this.flUV(g, { row: true }, e.v0, e.u0), b = this.flUV(g, { row: true }, e.v0 + e.depth, e.u0 + e.len); return (this.flOdd(r) || !e.wide) && b[1] <= this.flWall(this.flGeom()) - 5 && this.flInside(g, [Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1]], -2); },
  flPlace(o, label, sp) {
    const r = this.flRoom(), g = this.flGeom(), contK = o.continue ? 'fl:add:' + Date.now() : ''; if (contK) this.checkpoint(); const h0 = this.hist.past.length;
    // (the first lane of a wide room with its door in the long wall runs along that wall: the rows of a big room run its long way)
    const md = g.doors.find((x) => x.main), wide = this.flBare(r) && !this.E.roomOpen(r) && r.outline && g.W >= 1.4 * g.L && md && (md.side === 'front' || md.side === 'back');
    const ops = [Object.assign({ op: 'place_lane', room: r.id }, o)].concat(sp || []), long = wide && ops.concat({ op: 'turn_rows', room: r.id }), res = this.flop(long && !this.E.applyOps(this.M(), long).problems.length ? long : ops, label || 'Add a lane', contK);
    if (res.problems.length) return null;
    this.flAddEnd(); this.FL.choice = null; this.flLaneT = performance.now(); // (the second click of a double click would let go of it again)
    // (sp: with a space in it, which is picked with its name ready to be typed over)
    if (sp) { const F = this.FL; F.noteLane = null; F.pk = null; F.pick = null; F.count = null; F.xw = null; F.fresh = null; F.sel = { lane: sp[1].lane, run: 0 }; F.selN++; F.zoom = false; F.stay = false; F.focusReq = 'sp:0'; this.flBump(); this.reframe(500); return res; }
    const nl = res.info && res.info.lane;
    this.FL.noteLane = nl;
    // the card of a new lane starts with the pen types. Its name can wait: the lane has a letter
    // (the whole room stays in view: a short lane across a big room is not zoomed in on)
    if (nl != null && o.continue) this.flContP(nl, h0, contK);
    else if (nl != null) { this.FL.sel = { lane: nl, run: null }; this.FL.zoom = false; this.FL.pick = null; this.FL.ren = false; this.FL.nameV = null; } else { this.FL.sel = null; this.FL.zoom = false; }
    this.flBump(); this.reframe(500);
    return res;
  },
  // a click on a pen of the lane that is picked: its group; a pen of the group that is picked already: only that pen; the same one again: the whole group
  flPenClick(p) { const F = this.FL, j = F.sel.run === p.run && !F.pick ? this.flOneAt(p) : null, was = this.flOne(); F.sel = { lane: p.lane, run: p.run }; if (j != null && j !== was) F.sel.one = j; F.pick = null; F.fresh = null; F.rnTxt = null; this.flBump(); },
  flPenHit(e) { const r = this.flRoom(), rm = this.flRm(), uv = rm && this.uvAt(e, rm), D = r && this.Dv().room[r.id]; return uv && D ? D.pens.find((p) => p.shape == null && p.lane != null && Math.abs(uv[0] * 100 - p.u) <= p.su / 2 + 8 && Math.abs(uv[1] * 100 - p.v) <= p.sv / 2 + 8) || null : null; },
  // the space under the pointer, read like a pen
  flSpaceHit(e) { const r = this.flRoom(), rm = this.flRm(), uv = rm && this.uvAt(e, rm), D = r && this.Dv().room[r.id], s = uv && D && (D.spaces || []).find((p) => Math.abs(uv[0] * 100 - p.u) <= p.su / 2 && Math.abs(uv[1] * 100 - p.v) <= p.sv / 2); return s ? { lane: s.lane, run: s.run, end: s.end, jr: 0, space: s } : null; },
  // one pen out of its group: which one of the group a clicked pen is (null: there is only one, or they stand in pairs), and the one that is picked
  flOneAt(p) { const L = this.flLane(this.flGeom(), p.lane), ru = L && L.runs[p.run]; if (!ru || ru.space || ru.n < 2 || this.flStep(ru.type) === 2) return null; const r = this.flRoom(), j = (this.Dv().room[r.id].pens || []).filter((q) => q.lane === p.lane && q.run === p.run).findIndex((q) => q.code === p.code); return j < 0 ? null : j; },
  flOne() { const F = this.FL, s = F && F.sel; if (!s || s.one == null || s.run == null) return null; const L = this.flLane(this.flGeom(), s.lane), ru = L && L.runs[s.run]; return ru && !ru.space && ru.n > 1 && s.one < ru.n ? s.one : null; },
  flOneDel() {
    const F = this.FL, r = this.flRoom(), s = F.sel, j = this.flOne(), L = this.flLane(this.flGeom(), s.lane), ru = L.runs[s.run], code = this.flCodeAt(r, L.ln, s.lane, s.run, j);
    F.sel = { lane: s.lane, run: s.run }; F.fresh = null;
    if (!this.flop({ op: 'set_run', room: r.id, lane: s.lane, run: s.run, n: ru.n - 1, at: j }, 'Delete pen ' + code).problems.length) this.flMsg('Pen ' + code + ' removed, the others moved up', true);
  },
  // Add space: the end of every lane, and an empty lane. q: where that is in the room (as the places of Add lane are given), plus: there is free floor for it, so a + stands on it.
  // Of a full lane it is the walkway behind it, or else a strip past the wall: the room grows, or says that it does not fit. A lane that cannot get longer is left out
  flStoreEnds(g) {
    const r = this.flRoom(), rm = this.flRm(), key = this.dv + ':' + r.id; if (this.flEndK && this.flEndK.key === key) return this.flEndK.v; const TW = Math.round(((rm && rm.gm && rm.gm.TW) || 0.25) * 100) + 30;
    const v = this.flRows(g).map((ln, i) => {
      const L = this.flLane(g, i), on = L.runs.length > 0, far = L.row ? g.dW : this.flFar(g, L.u0, L.u1, L.s), lim = Math.min(L.row && on ? g.dW : this.flLimit(g, i), (this.flRowPast(g, L) || { v0: 1e9 }).v0), free = on ? this.flStoreFree(g, i, L) : 1e9; let a = !on ? L.s : L.cont ? L.cont.v0 : L.end + 8, b = lim - 8;
      if (free >= 120) b = Math.min(b, a + (on ? Math.min(free, storeLen(free)) - 16 : 240)); const shut = b - a < 50 && lim < far - 1; if (shut) { a = (L.end + lim) / 2 - 30; b = a + 60; } else if (b - a < 50) { a = far + TW; b = a + 200; }
      // (shut: another lane stands right behind it, which moves back for it, as it does for more pens)
      if (free < 120) { const t = this.E.applyOps(this.M(), this.flSpaceOps(g, i).map((o) => (o.room ? Object.assign({ push: true }, o) : o))), D = t.problems.length || !shut ? null : this.E.derive(t.doc).room[r.id], me = D && D.spaces.find((p) => p.lane === i && p.run === L.runs.length); if (t.problems.length || (D && (!me || D.pens.concat(D.spaces).some((p) => p !== me && Math.abs(p.u - me.u) < (p.su + me.su) / 2 - 1 && Math.abs(p.v - me.v) < (p.sv + me.sv) / 2 - 1)))) return null; }
      const c = this.flUV(g, L, L.u0, a), d = this.flUV(g, L, L.u1, b); const box = (c, d) => [Math.min(c[0], d[0]), Math.max(c[0], d[0]), Math.min(c[1], d[1]), Math.max(c[1], d[1])]; return { i: i, plus: free >= 120, q: box(c, d), r: free >= 120 ? box(c, this.flUV(g, L, L.u1, lim)) : null }; // (r: all of the free floor behind the lane, a click anywhere on it is for its end)
    }).filter(Boolean); this.flEndK = { key: key, v: v }; return v;
  },
  // a store in the place of a pen that is clicked (of pens in pairs: beside that group)
  flStoreAt(p) { const F = this.FL, L = this.flLane(this.flGeom(), p.lane), ru = L && L.runs[p.run], j = this.flOneAt(p); F.spH = null; if (!ru || ru.space) return; if (j == null && ru.n > 1) { F.pick = { lane: p.lane, at: p.run + 1 < L.runs.length ? p.run + 1 : null }; this.flAddSpace(); return; } this.flAddEnd(); F.zoom = false; this.flOneStore({ lane: p.lane, run: p.run }, j || 0); },
  // another kind of pen in the place of a group: as many as stand on the same floor. one: in the place of that pen of the group only, the others stay
  flSwap(lane, k, pre, one) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), L = this.flLane(g, lane), ru = L && L.runs[k], tid = ru && this.flType(pre); if (!tid) return; if (tid === ru.type) { F.pick = null; this.flBump(); return; }
    const pw = this.tmap()[tid].w || pre.w, step = this.flStep(tid), word = (id, n) => { const t = this.M().types.find((x) => x.id === id); return t && t.mine ? n + ' × ' + t.name : penWord(this.flTypeName(id), n); }, solo = one != null && one < ru.n, code = solo ? this.flCodeAt(r, L.ln, lane, k, one) : '', was = solo ? 'pen ' + code : word(ru.type, ru.n), free = k === L.runs.length - 1 && !solo ? this.flFillLen(g, lane, L) - L.end : 0, n = swapN(solo ? (ru.ws ? ru.ws[one] : ru.w) : ru.v1 - ru.v0, free, ru.w, pw, step), like = (q) => !!q && q.type === tid;
    const res = this.flop(solo ? [{ op: 'split_run', room: r.id, lane: lane, run: k, at: one, type: tid }].concat((one ? one === ru.n - 1 && like(L.runs[k + 1]) : like(L.runs[k - 1])) ? [] /* (it joins the pens of its kind beside it) */ : [{ op: 'set_run', room: r.id, lane: lane, run: k + (one ? 1 : 0), pattern: 'same', n: n }]) : { op: 'set_run', room: r.id, lane: lane, run: k, type: tid, pattern: 'same', n: n, swap: true }, solo ? 'Another kind of pen in the place of ' + code : 'Change the pens of lane ' + L.ln.name); if (res.problems.length) return; const door = /^The door moved/.test(F.msg || '') ? ' · t' + F.msg.slice(1) : ''; /* (deeper pens push the door along its wall: it is said with the pens) */
    F.pick = null; F.count = null; F.xw = null; F.sel = { lane: lane, run: res.info && res.info.run != null ? res.info.run : k }; if (!solo && F.sel.run !== k) this.flJoined(lane, k, F.sel.run); F.selN++; F.stay = true; F.fresh = { lane: lane, run: F.sel.run, w: pw, max: null, auto: n }; this.flBump(); this.flMsg(res.changes.find((c) => / moved over to make room$/.test(c)) /* (what happened elsewhere is said first: the pens can be seen) */ || word(tid, n) + ' in the place of ' + was + door, true);
  },
  // a store in the place of one pen: as wide and as deep as the pen was, so the others stay where they are
  flOneStore(s0, j0) {
    const F = this.FL, r = this.flRoom(), s = s0 || F.sel, j = s0 ? j0 : this.flOne(), L = this.flLane(this.flGeom(), s.lane), ru = L.runs[s.run], t = this.M().types.find((x) => x.id === ru.type), use = t ? t.uses[0] : 'Gestation', id = 'space-' + (this.M().types.filter((x) => x.space).length + 1) + '-' + (F.selN + 1);
    const only = this.lnSame(s.lane), res = this.flop([{ op: 'add_pen_type', id: id, name: 'Space', uses: [use], perPen: { [use]: 1 }, w: ru.ws ? ru.ws[j] : ru.w, l: ru.d, space: true }, { op: 'split_run', room: r.id, lane: s.lane, run: s.run, at: j, type: id }], 'A space in the place of pen ' + this.flCodeAt(r, L.ln, s.lane, s.run, j));
    if (res.problems.length) return; if (only) this.lnIn = null; const run = res.info && res.info.run != null ? res.info.run : s.run + (j ? 1 : 0); F.sel = { lane: s.lane, run: run }; F.selN++; F.stay = true; F.focusReq = 'sp:' + run; this.flBump();
  },
  // the middle of every lane of a room on the farm, in cm
  flMidOf(d, id) { const r = d.rooms.find((x) => x.id === id), g = this.E.roomGeom(r, this.E.typesMap(d)), out = []; g.lanes.forEach((l) => { out[l.i] = this.E.worldAt(r, g, (l.x0 + l.x1) / 2, g.v0); }); return out; },
  flStood(d, id, p) { return this.flMidOf(d, id).some((q) => q && Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 60); },
  // (what came with the last steps, nothing else done in between, and is deleted again: the room is as it was before them, its walls and walkways too)
  flTakeOut(ops, t) {
    const h = this.hist, id = this.flRoom().id, key = (d) => { const r = d.rooms.find((x) => x.id === id) || {}; return JSON.stringify([(r.lanes || []).concat(r.ends || []).map((l) => (l.runs || []).map((u) => [u.type, u.n, u.pattern])), (r.devices || []).map((x) => [x.id, x.pens])]); };
    // (of lanes that are alike the one that is deleted has to be the one that came, not one that stood there before)
    this.checkpoint(); const o = ops[0], L0 = this.flRoom().lanes || [], e0 = h && h.past[h.past.length - 1], mine = !(e0 && e0.pick === o.lane + ':' + this.FL.selN) && o.op === 'remove_lane' && L0.some((l, i) => i !== o.lane && JSON.stringify(l.runs) === JSON.stringify((L0[o.lane] || {}).runs)) ? this.flMidOf(this.M(), id)[o.lane] : null;
    const res = this.E.applyOps(this.M(), ops), to = key(res.doc); let now = key(this.M()), was = '';
    for (let i = 1; h && !was && !res.problems.length && i < 6 && h.past[h.past.length - i]; i++) { const j = h.past[h.past.length - i].json, k = key(JSON.parse(j)); if (k === now) break; now = k; if (k === to) { if (mine && this.flStood(JSON.parse(j), id, mine)) break; was = j; } }
    if (!was) return !this.flop(ops, t).problems.length; this.say(t); this.restoreDoc(was); return true;
  },
  flDelRun(lane, run) {
    const r = this.flRoom(), g = this.flGeom(), L = this.flLane(g, lane), n = L.runs[run] ? L.runs[run].n : 0, nm = L.ln.name, ty = L.runs[run] && this.M().types.find((x) => x.id === L.runs[run].type), sp = ty && ty.space;
    this.FL.sel = { lane: lane, run: null }; this.FL.fresh = null;
    if (!this.flTakeOut([{ op: 'remove_run', room: r.id, lane: lane, run: run }], 'Delete ' + (sp ? ty.name : 'the pens'))) return;
    this.flMsg((sp ? ty.name : n + (n === 1 ? ' pen' : ' pens')) + ' removed from lane ' + nm, true);
  },
  // a new room that had closed round its second lane has the size it began with again when that lane is deleted
  flOpens(r, lane) { const c = this.FL.closed; return c && c.id === r.id && this.FL.based === r.id && !r.base && this.E.roomOpen(r) && this.flRows(this.flGeom()).filter((l, i) => i !== lane && !l.empty).length === 1 ? [{ op: 'set_room', room: r.id, base: c.base, aisle: JSON.stringify(r.aisle) === c.now ? c.aisle || null : undefined }] : []; },
  flDelLane(lane) {
    const r = this.flRoom(), g = this.flGeom(), ln = this.flLn(g, lane), nm = ln.name, n = ln.n || 0, sp = this.rowName(r, lane), t = 'Delete ' + this.rowWord(r, lane), dn0 = (r.devices || []).length;
    this.FL.sel = null; this.FL.zoom = false;
    if (!this.flTakeOut([lane >= g.lanes.length ? { op: 'remove_end_row', room: r.id, end: lane - g.lanes.length } : { op: 'remove_lane', room: r.id, lane: lane }].concat(this.flOpens(r, lane)), t)) return;
    const dn = dn0 - (this.flRoom().devices || []).length; this.flMsg(sp + ' removed' + (n ? ' · ' + n + (n === 1 ? ' pen' : ' pens') + (dn > 0 ? ' and ' + dn + (dn === 1 ? ' device' : ' devices') : '') : ''), true); this.flReframe();
  },
  flReframe() { this.reframe(600); },
  // The picture stays where it is as long as what the step is about can be seen: a room that slid away at every click had to be found again
  // each time. It moves only when something lies outside the free part of the screen, or is too small to work on.
  flKeeps(u, to, why) {
    const F = this.FL, fo = this.fitOf; if (!F || F.ed || !fo || !this.flowOn(u) || u.view !== 'room' || !this.W) return false;
    const at = this.tw ? this.tw.to : this.cam, turn = Math.abs(Math.atan2(Math.sin(at.yaw - to.yaw), Math.cos(at.yaw - to.yaw)));
    if (F.pk && F.pk.dup) this.flDupS = true; if (this.flSeen !== u.roomId) { this.flSeen = u.roomId; return false; }
    if (turn > 0.02 && why !== 'sel' || Math.abs(at.pitch - to.pitch) > 0.02 && why !== 'sel' || at.dist > to.dist * 1.6) return false;
    const save = this.cam, v = new this.T.Vector3(), R = fo.rect; this.cam = at; this.applyCam(); this.camera.updateMatrixWorld(); this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9; fo.pts.forEach((p) => { v.copy(p).project(this.camera); const x = (v.x * 0.5 + 0.5) * this.W, y = (-v.y * 0.5 + 0.5) * this.H; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); });
    this.cam = save; this.applyCam();
    if (l >= R.l - 24 && r <= R.r + 12 && t >= R.t - 16 && b <= R.b + 24) return true;
    // (someone zoomed in by hand and picks what is in front of them: it stays in front of them)
    return why === 'sel' && Math.min(r, R.r) - Math.max(l, R.l) > 220 && Math.min(b, R.b) - Math.max(t, R.t) > 120;
  },
  // ----- selection and the camera -----
  // a mark that is pressed takes no cursor away: what is being typed is left here, before another card takes the place of its field
  flLeaveIn() { this.flSaveNow(); const a = document.activeElement; if (a && a.tagName === 'INPUT' && this.flEl && this.flEl.contains(a)) { this.flLeaving = true; a.blur(); this.flLeaving = false; } },
  // what was typed is saved a moment after its field is left, and in any case before the click that left it does something: with a finger the press, the leaving
  // and the click come in one go, and the number was lost or went to the lane picked next
  flSaveSoon(fn) { (this.flSaves || (this.flSaves = [])).push(fn); if (this.flLeaving) this.flSaveNow(); else setTimeout(() => this.flSaveNow(), 0); },
  flSaveNow() { const q = this.flSaves; this.flSaves = null; if (q) q.forEach((fn) => fn()); },
  flSelect(sel) {
    this.flLeaveIn(); const F = this.FL;
    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    if (!sel || !F.sel || sel.lane !== F.sel.lane) F.wkOn = null; F.xw = null;
    // the same lane picked again (another of its groups): the camera stays; a lane picked from the room zooms to it
    const same = !!(sel && F.sel && sel.lane === F.sel.lane);
    const same2 = this.lnLeave(sel);
    if (F.pk && F.pk.k === 'room' && !F.pk.dup) F.viaRoom = !!sel; else if (!F.sel && !(F.pk && F.viaRoom)) F.viaRoom = false;
    F.sel = sel; F.selN++; F.count = null; F.choice = null; this.flAddEnd(); F.pk = null; F.ren = false; F.gapEdit = null; F.rnTxt = null; F.noteLane = null; F.pick = null; F.fresh = null; F.stay = false;
    F.zoom = !!sel;
    this.lnEnter(sel); if (same2) this.lnAsk(same2);
    this.flBump(); if (!same) this.reframe(650, 'sel');
  },
  // the one card for something that is not a lane (a door, a device, the room's details): it takes the panel's place
  flPick(pk) {
    const F = this.FL; if (!F) return; this.flLeaveIn();
    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    F.viaRoom = !!(pk && pk.k !== 'room' && (F.viaRoom || (F.pk && F.pk.k === 'room' && !F.pk.dup)));
    const same2 = this.lnLeave(null); if (same2) setTimeout(() => { if (this.FL === F) this.lnAsk(same2); }, 0);
    F.pk = pk; F.sel = null; F.pick = null; F.choice = null; this.flAddEnd(); F.count = null; F.ren = false; F.xw = null; F.noteLane = null; F.fresh = null; F.gapEdit = null;
    F.zoom = false; F.selN++;
    this.flBump();
  },
  // a lane and a door are picked by their place in a list, and an undo can put another one there: the names of the lanes and the places of the doors, before and after it.
  // nowAt: where the one that was at i is now (as many as before: the same one with another name, or moved), or -1
  flPlaces() { const g = this.flGeom(), r = this.flRoom(); return { room: r ? JSON.stringify(Object.assign({}, r, { devices: 0 })) : '', devs: JSON.stringify((r && r.devices) || []), lanes: g ? g.lanes.concat(g.ends || []).map((l) => l.name) : [], runs: g ? g.lanes.concat(g.ends || []).map((l) => l.runs.map((q) => q.type)) : [], doors: g ? g.doors.map((d) => d.side + ' ' + Math.round(d.offset)) : [] }; },
  flNowAt(a, b, i) { return a[i] === b[i] ? i : b.indexOf(a[i]) >= 0 ? b.indexOf(a[i]) : a.length === b.length ? i : -1; },
  // is the picked thing still there (after an undo)?
  flPkLive(pk) {
    const r = this.flRoom(); if (!pk || !r) return false;
    if (pk.k === 'room') return true;
    if (pk.k === 'walk') return !!this.flWalkOf(this.flGeom(), pk);
    const dv = this.Dv().room[r.id]; if (!dv) return false;
    if (pk.k === 'door') return !!(dv.doors || [])[pk.i];
    if (pk.k === 'dev') return (dv.devices || []).some((x) => x.id === pk.id);
    return false;
  },
  // out of Add with nothing added: Add lane had made space in the view for its spots, so the room is framed as before
  flAddOff() { const F = this.FL, was = F.add === 'lane' || (F.add === 'space' && !!F.addQ); F.choice = null; this.flAddEnd(); this.flBump(); if (was) this.reframe(400); },
  // leave Add (its spots, its ghost)
  flAddEnd() { if (this.labelsEl) this.labelsEl.classList.remove('fmplace', 'fmdev'); const F = this.FL; if (!F) return; F.add = false; this.flDoorLine(null); F.addDev = null; F.addQ = null; F.addKey = ''; if (this.dgh && this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } const gh = this.flEl && this.flEl.querySelector('[data-devgh]'); if (gh) gh.style.display = 'none'; },
  flClearAll() { this.flLeaveIn(); const F = this.FL; F.sel = null; F.pk = null; F.pick = null; this.flContOff(); F.choice = null; this.flAddEnd(); F.count = null; F.ren = false; F.xw = null; F.zoom = false; F.fresh = null; F.gapEdit = null; F.selN++; },
  // from this far away the pens of the picked lane are large enough to be told apart and pulled: the view stays on the whole room
  flWideEnough(dist) {
    const g = this.flGeom(), L = g && this.FL.sel && this.flLane(g, this.FL.sel.lane), w = L && L.runs.length ? Math.min(...L.runs.filter((q) => q.n && !q.space).map((q) => q.w)) : 0; if (!(w > 0) || w === Infinity) return true;
    return w / 100 * (this.H || 800) / (2 * Math.tan((this.camera.fov || 40) * Math.PI / 360) * dist) >= 24;
  },
  flFrame(u) {
    const sel = this.FL.sel, rm = this.flRm(), g = this.flGeom(); if (!sel || !rm || !g) return null;
    const L = this.flLane(g, sel.lane); if (!L || !L.ln) return null;
    let v0 = L.s, v1 = Math.max(L.end, L.s + 300); if (L.cont) v1 = Math.max(v1, L.cont.v0 + 300); v1 = Math.max(v1, Math.min(L.row ? v1 : this.flLimit(g, sel.lane), 1e5)); /* (up to the wall: the pens that are added next stay in view) */
    const vm = (v0 + v1) / 2, hv = Math.max((v1 - v0) / 2 + 160, 450), hu = Math.max((L.u1 - L.u0) / 2 + 220, 350);
    const T = this.T, box = new T.Box3(), pts = [];
    [[L.um - hu, vm - hv], [L.um + hu, vm - hv], [L.um - hu, vm + hv], [L.um + hu, vm + hv]].map((q) => this.flUV(g, L, q[0], q[1])).forEach((q) => { const p = this.flPt(rm, q[0], q[1], 0); pts.push(p); box.expandByPoint(p); const t = p.clone(); t.y += 1.2; pts.push(t); box.expandByPoint(t); });
    const th = (rm.r.rot || 0) * Math.PI / 180, TOP = 1.5702;
    return this.fitCam(box, this.rmYaw(rm, u), u.plan ? TOP : 0.9, { l: 28, t: 96, b: 96, r: 384 }, pts);
  },
  // Cmd+Z with the cursor in a field: what is typed and not saved gives way to the text as it was when the field was entered, and the cursor stays. False: nothing was typed;
  // the cursor leaves the field, which would show and save the old text once the step is undone
  flUntype(t, redo) {
    const F = this.FL || {}, k = t.getAttribute('data-fl-in'), w = k && this.flInWas && this.flInWas.k === k ? this.flInWas.v : t.defaultValue;
    if (k !== 'n' && t.value !== w) {
      if (redo) return true;
      t.value = w; if (k) { t.dispatchEvent(new Event('input', { bubbles: true })); F.rmIn = F.dvIn = F.rnTxt = F.dupTxt = F.dupcTxt = F.dupgTxt = null; this.flBump(); } t.select(); return true;
    }
    F.rmIn = F.dvIn = null; F.ren = false; t._done = true; t.blur(); t._done = false; return false;
  },
  flUp() { // Back: one level up
    const F = this.FL; if (!F) return false;
    if (F.ed) { this.flEdEsc(); return true; }
    if (F.np) { F.np = null; this.flNpBack(); this.flBump(); return true; }
    if (F.pick) { F.pick = null; this.flBump(); return true; }
    if (F.xw) { F.xw = null; this.flBump(); return true; }
    if (F.count) { this.flCountClose(false); return true; }
    if (F.gapEdit) { this.flGapCommit(); return true; }
    if (F.add === 'dev' && F.addDev) { F.addDev = null; this.flAddEnd(); F.add = 'dev'; this.flBump(); return true; }
    if (F.choice || F.add) { this.flAddOff(); return true; }
    if (F.pk && (F.pk.dup || F.pk.shape)) { F.pk = { k: 'room' }; this.flBump(); return true; }
    // (a lane, a door or a device picked while the room's card was open: back to that card)
    const via = !!F.viaRoom; F.viaRoom = false;
    if (F.pk) { F.pk = via && F.pk.k !== 'room' ? { k: 'room' } : null; this.flBump(); return true; }
    if (F.sel) { this.flSelect(null); if (via) { F.pk = { k: 'room' }; this.flBump(); } return true; }
    return false;
  },
  flEsc() {
    const F = this.FL; if (!F) return false;
    if (F.count) { this.flCountClose(true); return true; }
    return this.flUp();
  },
  // a click on the model. Inside the room: a pen picks its lane and group; the floor closes the card. Anything outside the room
  // (the greyed rooms, the ground) goes up one level: a card closes first, then the farm. Never straight into another room.
  flowClick(e, d, hit, g) {
    const F = this.FL, now = performance.now();
    if (F.mv && F.mv.held) F.mv = null;
    if (F.drag || F.gd) return true;
    if (F.ed) return true;
    if (F.np) { F.np = null; this.flBump(); return true; }
    if (F.count || now - (F.countClosedAt || 0) < 450) { if (F.count) this.flCountClose(false); return true; }
    if (now - (this.flLaneT || 0) < 300) return true;
    if (F.gapEdit) { this.flGapCommit(); return true; }
    const rm = this.flRm();
    const inside = !!(rm && g && this.flParts(rm.r).some((f) => this.inside(f, g.x, g.z))), outside = !!(hit && hit.roomId) || !inside;
    // (the letter of a lane can stand past the wall by the door: while a thing is put down a click on it is one on the floor where the lane begins, not one beside the room)
    if (outside && (F.add === 'space' || (F.add === 'dev' && F.addDev))) { const p = this.dvLetterFloor(e); if (p) return this.flowClick(p.e, d, null, p.g); }
    // (Reshape walls: a click beside the room ends it, one in the room lets go of the corner)
    if (F.pk && F.pk.shape) { F.pk = outside ? { k: 'room' } : { k: 'room', shape: true, c: null }; this.flBump(); return true; }
    // placing: a door on the wall near the click, a device where it is clicked
    // (the outer half of a wall that stands against another room's shows the door too, so a click there puts it)
    if (F.add === 'door') { const sp = this.flDoorSpot(e, rm, -1, null, 160); if (sp) { this.flAddDoor(sp); return true; } if (this.dsFull) { this.flMsg('There is a door there already'); return true; } if (outside) { this.flAddEnd(); this.flBump(); } return true; }
    if (F.add === 'dev' && F.addDev && this.devServes(F.addDev) !== 'pens' && ((inside && !(hit && hit.roomId)) || this.flOnWall(e, rm))) { this.flAddDevAt(e); this.dvMark(e); return true; }
    if (F.add === 'space' && inside && !(hit && hit.roomId)) { const p = this.flPenHit(e); if (p) { this.flStoreAt(p); return true; } }
    { const s = (F.add === 'lane' || (F.add === 'space' && !this.flSpaceHit(e))) && !F.choice && g && rm ? this.fcSpotIn(this.flUVAt(rm, g.x, g.z)) : null; if (s) { this.flAct(s.fl); return true; } } // (the strip itself, also one past the wall)
    // a space: free floor takes the place nearest to it, which was lit under the pointer. Where nothing can go (a space that is there already) the step stays on
    if (F.add === 'space' && inside && !(hit && hit.roomId)) { const s = (F.spots || []).length && !(hit && hit.pen) && !this.flSpaceHit(e) ? this.fcSpotNear(this.flUVAt(rm, g.x, g.z)) : null; if (s) this.flAct(s.fl); return true; }
    if (outside) {
      if (F.sel || F.pk || F.add || F.choice || F.pick) { const z = F.zoom; this.flClearAll(); this.flBump(); if (z) this.reframe(650); return true; }
      this.goUp(true); return true;
    }
    if (this.dvTap(e, hit)) return true;
    if (!F.add && inside && g && !(hit && (hit.pen || hit.roomId)) && this.vwSpaceAt) { const s = this.vwSpaceAt(rm, g.x, g.z); if (s) hit = { pen: s }; }
    if (hit && hit.pen && hit.pen.lane != null && hit.pen.shape == null && !F.add) {
      const p = hit.pen;
      // (a pen of the group that is picked already: only that pen; the same one again: the whole group)
      if (F.sel && F.sel.lane === p.lane) this.flPenClick(p); else this.flSelect({ lane: p.lane, run: p.run });
      return true;
    }
    // a new lane: a click on free floor takes the spot nearest to it, not only its +
    if (F.add === 'lane' && !F.choice && inside && g && !(hit && hit.pen) && (F.spots || []).length) {
      this.flAct(this.fcSpotNear(this.flUVAt(rm, g.x, g.z)).fl); return true;
    }
    if (this.dvClick(e)) return true;
    if (F.choice || F.add) { this.flAddOff(); return true; }
    { const i = this.flEmptyAt(e); if (i != null) { if (!F.sel || F.sel.lane !== i) this.flSelect({ lane: i, run: null }); return true; } }
    // the floor between things is a walkway: with nothing else picked, a click on it picks it, and its card has its width
    const wk = inside && g && !F.pick && !(F.pk && F.pk.dup) ? this.flWalkAt(rm, g.x, g.z, e) : null;
    if (wk && !(F.pk && JSON.stringify(F.pk) === JSON.stringify(wk))) { F.rmIn = null; F.focusReq = 'ww'; this.flPick(wk); return true; }
    if (F.pk) { F.pk = null; this.flBump(); return true; }
    if (F.sel) { this.flSelect(null); return true; }
    // the free floor behind the last pens of a lane: what can stand there
    const fe = inside && g && !F.pick ? this.flFreeEnd(rm, g.x, g.z) : null; if (fe != null) { F.sel = { lane: fe, run: null }; F.pick = { lane: fe, at: null }; F.selN++; F.stay = true; this.flBump(); }
    return true;
  },
  // ----- the overlay -----
  // for the scenario scripts: where a pen is on the screen
  flPenScreen(code) { const r = this.flRoom(), rm = this.flRm(); if (!r || !rm) return null; const p = (this.Dv().room[r.id].pens || []).find((q) => q.code === code); if (!p) return null; const s = this.flScr(rm, p.u, p.v, 0.4), b = this.flEl.getBoundingClientRect(); return { x: s.x + b.left, y: s.y + b.top }; },
  flEnsure() {
    window.__flow = this; window.__PK = PEN_KIT;
    if (this.flEl && this.flEl.isConnected) return true;
    if (!this.ovEl) return false;
    const el = document.createElement('div');
    el.setAttribute('data-flow', '1');
    el.style.cssText = 'position:absolute; inset:0; pointer-events:none; z-index:31; font-family:\'Geist\', system-ui, sans-serif; color:#20291F; font-variant-numeric:tabular-nums';
    this.ovEl.appendChild(el); this.flEl = el; this.flSig = '';
    el.addEventListener('click', (e) => { const t = e.target.closest('[data-fl]'); if (!t) return; e.stopPropagation(); if (this.dvNo) return; if (t.hasAttribute('data-lanemark')) this.dvMark(e); this.flAct(t.getAttribute('data-fl'), t); });
    // a button that is being pressed stays where it is until the press is over: a redraw in between would lose the click
    el.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest('[data-fl]') && !e.target.closest('[data-pre],[data-gap],[data-grip],input')) this.flHeld = performance.now(); }, true);
    if (!this.flHeldBound) { this.flHeldBound = true; window.addEventListener('pointerdown', () => { this.flDown = true; }, true); ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { this.flDown = false; if (this.flAfterUp) { const f = this.flAfterUp; this.flAfterUp = null; setTimeout(f, 0); } if (this.flHeld) setTimeout(() => { this.flHeld = 0; this.dirty = true; }, 0); }, true)); }
    el.addEventListener('pointerdown', (e) => { const t = e.target.closest('[data-pre]'); if (t) this.flDragStart(e, t.getAttribute('data-pre')); const gp = e.button === 0 && e.target.closest('[data-gap]'); if (gp) this.flGapStart(e, gp); const gw = e.target.closest('[data-pull]'); if (gw && e.button === 0) { const q = gw.getAttribute('data-pull'); if (q === 'walk') this.flWalkStart(e); else if (q === 'pens') this.flPensStart(e); else if (this.flSpaceGrab(e, gw)) return; else if (q === 'deep') this.flSizeStart(e, 'l'); else if (q === 'wide') this.flSizeStart(e, 'w'); else if (q.indexOf('dev:') === 0) this.dvStart(e, q); else if (q.indexOf('wall:') === 0) this.flWallStart(e, q.slice(5)); else if (/^(corner|step):/.test(q)) this.flCornerStart(e, +q.split(':')[1]); else if (q.indexOf('mid:') === 0) this.flMidStart(e, +q.split(':')[1], +q.split(':')[2]); } const gr = e.target.closest('[data-grip]'); if (gr) this.flGripStart(e, gr); });
    const ROOM_IN = { rmname: 1, rmw: 1, rml: 1, dw: 1, drw: 1, dof: 1, dvcode: 1, ww: 1 }, RI = (k) => ROOM_IN[k] || /^(wk|pz|sp|gw|pp):/.test(k || '');
    el.addEventListener('input', (e) => {
      const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      if (k === 'n' && F.count) {
        const v = String(t.value).replace(/\D/g, '').slice(0, 3); F.count.txt = v;
        const n = parseInt(v, 10);
        if (n >= 1) { const cap = 100 - (F.count.base || 0); if (n > cap) { F.count.txt = String(cap); t.value = String(cap); } this.flSetN(n, true); }
      }
      if (k && k.indexOf('rn:') === 0) { F.rnTxt = String(t.value).slice(0, 12); F.rnRun = +k.slice(3); }
      // (the green copies follow the number while it is typed. What stood there before comes back with Esc, or when the number can not be)
      const D = /^dup[ncg]$/.test(k || '') && F.pk && F.pk.dup ? F.pk : null; if (D) { if (!F.dupWas) F.dupWas = { dup: D.dup, across: D.across, gap: D.gap, hole: D.hole, end: D.end }; F[{ dupn: 'dupTxt', dupc: 'dupcTxt', dupg: 'dupgTxt' }[k]] = String(t.value).slice(0, 12); const c = numOf(t.value, k === 'dupn' ? FL_NROOM : k === 'dupc' ? FL_COR : FL_APART).v; if (c != null) { this.flDupIn(k, c); this.flBump(); } }
      if ((k === 'xwn' || k === 'xww') && F.xw) { F.xw[k === 'xwn' ? 'nt' : 'wt'] = String(t.value).slice(0, 12); if (k === 'xwn') { if (F.xw.was == null) F.xw.was = F.xw.n; const n = numOf(t.value, this.flXwN()).v; if (n != null) F.xw.n = n; this.dirty = true; this.flBump(); } }
      if (k === 'gapcm' && F.gapEdit) F.gapEdit.txt = String(t.value).replace(/\D/g, '').slice(0, 4);
      // (not in the middle of a character that takes several keys: a redraw would break it off)
      if (RI(k)) { this.flRoomIn(k, t.value, false); if (/^(rmname|dvcode|sp:.*)$/.test(k) && !e.isComposing) this.flBump(); }
      if (k === 'name' && !e.isComposing) { const v = String(t.value).normalize('NFKC').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); t.value = v; F.nameV = v; F.ren = true; const ex = el.querySelector('[data-nameex]'); if (ex) ex.textContent = v ? 'Its pens: ' + v + '1, ' + v + '2, ' + v + '3…' : 'Type a letter'; }
    });
    el.addEventListener('compositionstart', (e) => { this.flComp = e.target; });
    el.addEventListener('compositionend', (e) => { this.flComp = null; if (e.target && e.target.getAttribute && e.target.getAttribute('data-fl-in') === 'name') e.target.dispatchEvent(new Event('input', { bubbles: true })); this.flBump(); });
    el.addEventListener('keydown', (e) => {
      const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      if (k === 'n') { if (e.key === 'Enter') { e.preventDefault(); this.flCountClose(false); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flCountClose(true); } else if (e.key === 'ArrowUp') { e.preventDefault(); this.flStepCount(1); } else if (e.key === 'ArrowDown') { e.preventDefault(); this.flStepCount(-1); } }
      if (k && k.indexOf('rn:') === 0) { if (e.key === 'Enter') { e.preventDefault(); this.flRunN(); const q = document.activeElement; if (q && q.getAttribute && q.getAttribute('data-fl-in') === k) q.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.rnTxt = null; t.blur(); this.flBump(); } }
      // (Enter presses the button, as in the card of a walkway: the green copies follow the number while it is typed, so one has seen where they will stand)
      if (k === 'dupn') { if (e.key === 'Enter') { e.preventDefault(); const c = numOf(t.value, FL_NROOM).v; this.flRoomAct('dup', 'set'); t.blur(); if (c != null && !e.repeat) this.keyPress('[data-fl="dup:go"]'); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.dupTxt = F.dupWas = null; this.flRoomAct('dup', 'close'); } }
      if (k === 'dupc') { if (e.key === 'Enter') { e.preventDefault(); this.flRoomAct('dup', 'set'); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flDupIn(''); t.blur(); this.flBump(); } }
      if (k === 'dupg') { if (e.key === 'Enter') { e.preventDefault(); this.flRoomAct('dup', 'set'); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flDupIn(''); t.blur(); this.flBump(); } }
      if (RI(k)) { if (e.key === 'Enter') { e.preventDefault(); t._done = true; if (this.flInSame(k, t.value)) { F.rmIn = null; this.flBump(); } else this.flRoomIn(k, t.value, true); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t._done = true; const same = k === 'rmname' && t.value === ((this.flRoom() || {}).name || ''); F.rmIn = null; F.dvIn = null; t.blur(); if (same) this.flAct('selback'); else this.flBump(); } }
      if (k === 'xwn' || k === 'xww') { if (e.key === 'Enter') { e.preventDefault(); this.flAct('xw:go'); if (F.xw) t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t.blur(); this.flAct('xw:close'); } }
      if (k === 'gapcm') { if (e.key === 'Enter') { e.preventDefault(); this.flGapCommit(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.gapEdit = null; this.flBump(); } }
      if (k === 'name') { if (e.key === 'Enter') { e.preventDefault(); this.flRename(t.value); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const l = F.sel && this.flLn(this.flGeom(), F.sel.lane); F.ren = false; if (l) t.value = l.name; t.blur(); this.flBump(); } }
    });
    el.addEventListener('focusin', (e) => { const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'); if (k && !(this.flRestoring && this.flInWas && this.flInWas.k === k)) this.flInWas = { k: k, v: t.value }; if (this.flRestoring || !t || !t.getAttribute || !t.getAttribute('data-fl-in')) return; t._fresh = true; if (performance.now() - (this.flMdAt || 0) > 60) t._auto = true; try { t.select(); } catch (x) { /* ignore */ } const wk = /^wk:(.*)$/.exec(t.getAttribute('data-fl-in')); if (wk && this.FL.wkOn !== wk[1]) { this.FL.wkOn = wk[1]; this.flBump(); } });
    // a field that opened with its number picked keeps it picked at the first click on it, so what is typed takes its place
    el.addEventListener('mousedown', (e) => { const t = e.target; this.flMdAt = performance.now(); if (t && (t._auto || /^(decimal|numeric)$/.test(t.inputMode || ''))) { t._auto = false; t._again = document.activeElement === t && t.selectionStart === 0 && t.selectionEnd === t.value.length; } }, true);
    el.addEventListener('mouseup', (e) => { const t = e.target; if (t && t._again) { t._again = false; const all = t.selectionStart === 0 && t.selectionEnd === t.value.length; if (all || t.selectionStart === t.selectionEnd) { e.preventDefault(); t.select(); } } if (t && t._fresh) { t._fresh = false; e.preventDefault(); } });
    el.addEventListener('focusout', (e) => {
      if (this.flRebuilding) return; const t = e.target, k = t && t.getAttribute ? t.getAttribute('data-fl-in') : null, was = this.flInSame(k, t && t.value), F = this.FL; this.flInV = this.flInWas; this.flInWas = null; if (!t || !t.getAttribute) return;
      const keep = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-keep]');
      if (k === 'n' && F.count && !keep) this.flSaveSoon(() => { if (F.count && !(el.contains(document.activeElement) && document.activeElement.getAttribute('data-fl-in') === 'n')) this.flCountClose(false); });
      if (k && k.indexOf('rn:') === 0 && !keep) this.flSaveSoon(() => { if (F.rnTxt != null) this.flRunN(); });
      if (k === 'gapcm' && !keep) this.flSaveSoon(() => { if (F.gapEdit) this.flGapCommit(); });
      // (a name nobody typed in is not saved: when something else had renamed the room meanwhile, leaving the field wrote the old name back)
      if (RI(k) && !t._done && !keep) { const val = t.value, own = k === 'rmname' || k === 'ww' || k.indexOf('sp:') === 0, typed = !was && (!own || !!(this.FL.rmIn && this.FL.rmIn.k === k)); if (was) this.FL.rmIn = null; const go = () => (typed ? this.flRoomIn(k, val, true) : this.flBump()); if (k === 'dvcode') go(); else this.flSaveSoon(go); }
      if (k === 'xwn' || k === 'xww') { this.flXwRead(); if (F.xw) this.flBump(); }
      if (k === 'dupn' && !keep) this.flSaveSoon(() => { if (F.dupTxt != null && F.pk && F.pk.dup) this.flRoomAct('dup', 'set'); });
      if (k === 'dupc' || k === 'dupg') this.flSaveSoon(() => { if ((F.dupcTxt != null || F.dupgTxt != null) && F.pk && F.pk.dup) this.flRoomAct('dup', 'set'); });
      if (RI(k)) t._done = false;
      if (k === 'name' && !keep) this.flSaveSoon(() => { if (F.ren) this.flRename(t.value); });
    });
    if (!this.flKeyBound) { this.flKeyBound = true; window.addEventListener('click', () => this.flSaveNow(), true); window.addEventListener('click', () => { this.actN = this.stepN || 0; }, true); /* (what was typed before is a step of its own) */
      // Esc while something is dragged in the room: it is let go and stands where it stood
      window.addEventListener('keydown', (e) => {
        const still = !this.flPulls(); if (e.key !== 'Escape' || !this.hist || (still && !(this.flPulling && this.FL && !this.FL.ed && this.ui().view === 'room'))) return; e.preventDefault(); e.stopImmediatePropagation(); const n = this.flPast0, gd = this.FL.gd, fu = this.hist.future.slice();
        // (pens held along their lane go to another place only when they are let go: with Esc to the one they came from)
        if (gd) gd.to = gd.run;
        document.body.dispatchEvent(new PointerEvent(still ? 'pointercancel' : 'pointerup', { bubbles: true, button: 0 })); this.checkpoint(); for (let i = 0; i < 3 && this.hist.past.length > n; i++) this.undoStep(); this.hist.future = fu; /* (Redo does not bring back what was given up) */ this.flAfterDoc();
      }, true);
      // a new room or lane gets the cursor in its name a moment after the click: what is typed in between is kept for it
      window.addEventListener('keydown', (e) => {
        const F = this.FL; if (e.metaKey || e.ctrlKey || e.altKey || !(this.flTa || (F && F.focusReq))) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return; if (this.flTa && performance.now() > this.flTa.until) { this.flTa = null; if (!F || !F.focusReq) return; }
        if (e.key.length !== 1 && e.key !== 'Backspace') return; const ta = this.flTa || (this.flTa = { s: '', until: performance.now() + 500 }); ta.s = e.key === 'Backspace' ? ta.s.slice(0, -1) : ta.s + e.key; e.preventDefault(); e.stopImmediatePropagation();
      }, true);
      // a number that is tapped twice (or tapped again at once) is still picked whole: what is typed takes its place and is never put behind it
      const num = (t) => t && t.tagName === 'INPUT' && this.ovEl && this.ovEl.contains(t) && /^[\d.,]+$/.test(t.value);
      document.addEventListener('focusin', (e) => { if (e.target && e.target.tagName === 'INPUT') e.target._at = performance.now(); }, true);
      document.addEventListener('mouseup', (e) => { const t = e.target; if (num(t) && performance.now() - (t._at || 0) < 900) { e.preventDefault(); t.select(); } });
      document.addEventListener('dblclick', (e) => { if (num(e.target)) { e.preventDefault(); e.target.select(); } });
      document.addEventListener('pointerdown', (e) => { const u = this.ui(), c = this.renderer && this.renderer.domElement; if (this.flowOn() && u.view === 'room' && this.dvTwice(e)) return; if (this.flowOn() && u.view === 'room' && e.button === 0 && this.FL && this.FL.add === 'dev' && this.FL.addDev) { const b = e.target.closest && e.target.closest('[data-fl^="devlane:"]'); if ((b || e.target === c || (this.labelsEl && this.labelsEl.contains(e.target))) && this.dvPaint(e, b ? +b.getAttribute('data-fl').split(':')[1] : this.dvLetter(e))) return; if (this.dvLetterNo(e)) return; } { const b = this.flowOn() && u.view === 'room' && e.button === 0 && e.target.closest && e.target.closest('[data-lanemark]'); if (b && this.dvPaint(e, +b.getAttribute('data-lanemark'))) return; } if (this.flowOn() && u.view === 'room' && e.button === 0 && e.target === c && this.FL) { if (this.FL.xw) { this.flXwDown(e); return; } if (this.FL.pk && this.FL.pk.dup && this.flDupDown(e)) return; if (!e.altKey && this.dvPicked()) { const q = this.dvLaneAt(e); if (q && q.s <= 0 && this.dvPaint(e, q.k, true)) return; } const w = this.flWallAt(e); if (w) { this.flWallStart(e, w.s); return; } if (this.flXwMove(e)) return; } this.flLaneDown(e); }, true); window.addEventListener('pointermove', (e) => this.flPtrMove(e)); }
    return true;
  },
  flRename(v) {
    const r = this.flRoom(), F = this.FL, sel = F.sel; if (!sel || !r) return;
    v = String(v || '').trim().toUpperCase(); F.ren = false;
    const ln = this.flLn(this.flGeom(), sel.lane);
    if (v && ln && v !== ln.name) this.flop({ op: 'set_lane', room: r.id, lane: sel.lane, name: v }, 'Rename the lane');
    // the box shows the name the lane has, also when the typed one was refused or empty
    const now = this.flLn(this.flGeom(), sel.lane), inp = this.flEl && this.flEl.querySelector('[data-fl-in="name"]'); if (now && inp) { inp.value = now.name; inp.setAttribute('value', now.name); }
    this.flBump();
  },
  flStepCount(d) { const c = this.FL.count; if (!c) return; c.txt = null; this.flSetN(c.n + d); },
  // the run toolbar's own number field: typed, then Enter or click away
  flRunN() {
    const F = this.FL, r = this.flRoom(), sel = F.sel, run = F.rnRun != null ? F.rnRun : sel && sel.run; if (!sel || run == null) { F.rnTxt = null; return; }
    const txt = F.rnTxt; F.rnTxt = null; F.rnRun = null;
    // the box always goes back to the number of pens that are there
    const inp = this.flEl && this.flEl.querySelector('[data-fl-in="rn:' + run + '"]'), show = () => { const L = this.flLane(this.flGeom(), sel.lane), u = L && L.runs[run]; if (inp && u) { inp.value = u.n; inp.setAttribute('value', u.n); if (document.activeElement === inp) try { inp.select(); } catch (x) { /* ignore */ } } };
    const n = this.flNum(txt, FL_NPEN); if (n == null) { show(); return; }
    const L0 = this.flLane(this.flGeom(), sel.lane), ru0 = L0 && L0.runs[run], nn = this.flRoundN(n, ru0 ? this.flStep(ru0.type) : 1);
    if (F.fresh) F.fresh.auto = 0; // (a number somebody typed is theirs, also when the lane had filled itself with just as many)
    if (ru0 && nn === ru0.n) { show(); this.flBump(); return; }
    this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: nn }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN); show(); if (nn !== n && !F.msg) this.flMsg('These pens stand in pairs', true);
  },
  flGapCommit() {
    const F = this.FL, ge = F.gapEdit, r = this.flRoom(); if (!ge || !r) { F.gapEdit = null; return; }
    F.gapEdit = null;
    const cm = parseInt(ge.txt != null ? ge.txt : ge.cm, 10);
    if (cm >= 0) this.flSetGap(ge, cm, true);
    this.flBump();
  },
  // set a gap by number: under a walkway it joins the runs (and a lane that carries on cannot join: 40 at least)
  flSetGap(ge, cm, final) {
    const r = this.flRoom(), key = 'fl:gap:' + ge.lane + ':' + (ge.cont ? 'c' : ge.run) + ':' + (this.FL.selN) + ':' + (ge.stamp || (ge.stamp = Date.now()));
    if (this.FL.msgUndo) { this.FL.msg = ''; this.FL.msgUndo = false; } // (what a line says with its Undo is about the step before this one)
    cm = Math.round(cm / 10) * 10;
    ge.key = key; ge.label = ge.cont ? 'Move the walkway' : cm < 40 && final ? 'Delete the walkway' : 'Walkway at ' + this.rowWord(r, ge.lane);
    if (ge.cont) { this.say('Move the walkway', key); this.flRaw({ op: 'set_cont', room: r.id, lane: ge.lane, gap: Math.max(40, cm) }); this.sync([r.id]); ge.cm = Math.max(40, cm); this.flSig = ''; this.dirty = true; return; }
    const use = cm < 40 ? (final ? 0 : 40) : cm; this.say(use ? 'Walkway at ' + this.rowWord(r, ge.lane) : 'Delete the walkway', key);
    this.flRaw([{ op: 'set_run', room: r.id, lane: ge.lane, run: ge.run, gap: use }].concat((ge.also || []).map((q) => ({ op: 'set_run', room: r.id, lane: q.lane, run: q.run, gap: use })))); this.sync([r.id]); ge.cm = use;
    this.flSig = ''; this.dirty = true;
  },
  flAct(a, el) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom();
    const [k, v, w] = a.split(':');
    if (F.mv && F.mv.held) F.mv = null;
    if (/^(done|back|home|undo|redo)$/.test(k) && this.flRefused()) return;
    // (the offer to change the same pens elsewhere waits until these pens fit, and is there again after that)
    if (/^fit(pens|wide|front|room)$/.test(k) && F.msgAct && F.msgAct.no && !this.flFitQ) { const q = [F.msg, F.msgUndo, F.msgAct]; this.flFitQ = true; try { this.flAct(a, el); } finally { this.flFitQ = false; } F.msg = q[0]; F.msgUndo = q[1]; F.msgAct = q[2]; clearTimeout(this.flMsgT); this.flBump(); return; }
    if (k === 'samego') { this.flSameGo(); return; }
    if (k === 'sameno') { if (F.msgAct && F.msgAct.left) F.msgAct.left(); F.msg = ''; F.msgUndo = false; F.msgAct = null; this.flBump(); return; }
    if (F.msgUndo && k !== 'undo') { F.msg = ''; F.msgUndo = false; }
    if (k === 'exact') { this.exFlip(v); this.flBump(); return; }
    if (k === 'rsz') {
      // the name and size in the top bar open the room's details; the details set its size or let it grow
      if (v === 'open') { if (F.pk && F.pk.k === 'room') { F.pk = null; this.flBump(); } else { F.rmIn = null; this.flPick({ k: 'room' }); /* (the cursor is not put into the name: the Delete key means the room then, and what is typed by chance does not rename it. A new room does get it) */ } }
      // (the walls close round the pens and follow them from now on; the pens and the door wall stay where they are)
      else if (v === 'grow') { if (this.flop(this.flFitOps(r), 'Fit the room to its pens').problems.length) return; F.based = r.id; this.flBump(); if (!this.flAllIn()) this.reframe(450, 'fit'); }
      else if (v === 'fix') { if (!this.E.roomOpen(r)) return; const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W, l: s.L, clear: true }, 'Give the room its own size'); this.flBump(); }
      else this.flRoomSize(v, +w);
      return;
    }
    if (k === 'lessdeep') { const g = this.flGeom(), l = this.flLessDeep(r, g), add = F.add; if (l) { F.sel = { lane: 0, run: 0 }; this.flPenSize(0, 'l', l); F.sel = null; F.add = add; this.flBump(); } return; }
    if (k === 'wider') { const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true }, 'Make the room wider'); this.flBump(); return; }
    if (k === 'back') { this.flBack(); return; }
    if (k === 'pgrp') { const gs = this.flGroups().filter((q) => q.fold), was = F.pgo, op = (q) => (was && was[q.name] != null ? was[q.name] : q.open), me = gs.find((q) => q.name === v), to = me && !op(me); F.pgo = {}; gs.forEach((q) => { F.pgo[q.name] = q === me ? to : to ? false : op(q); }); this.flBump(); return; }
    if (k === 'selback') { if (!this.flUp()) this.flSelect(null); return; }
    if (k === 'cardx') { for (let i = 0; i < 6 && this.flUp(); i++); return; } // (the cross of a card that has another one behind it closes both)
    if (k === 'home') { if (F.count) this.flCountClose(false); this.goScope('', '', { ms: 560 }); return; }
    if (this.flRoomAct && this.flRoomAct(k, v, w, el)) return;
    if (k === 'undo' || k === 'redo') { const was = this.flPlaces(); if (k === 'redo') this.redoStep(); else this.undoStep(); this.flAfterDoc(was); return; }
    if (k === 'done') { this.flClearAll(); F.hov = null; if (this.labelsEl) this.labelsEl.classList.remove('fmplace', 'fmdev'); this.dirty = true; this.setVm('view'); return; }
    if (k === 'twbeside') { this.twAsBeside(); return; }
    if (k === 'addlane' || k === 'adddoor' || k === 'adddev' || k === 'addspace') {
      const want = { addlane: 'lane', adddoor: 'door', adddev: 'dev', addspace: 'space' }[k], was = F.add, zoomed = F.zoom, kind = !!F.addDev;
      F.mv = null; this.flClearAll(); F.noteLane = null;
      if (want === 'lane' && !this.flRows(g).length) { this.flPlace({}, 'Add a lane'); return; }
      if (want === 'space' && !this.flRows(g).length) { this.flPlaceSpace({}, 'Add a space'); return; }
      if (was !== want || (want === 'dev' && kind)) F.add = want; // (a kind was chosen: Add device again goes back to the list)
      this.flBump(); if (F.add === 'space') [350, 900, 1500].forEach((ms) => setTimeout(() => { if (this.FL === F && F.add === 'space') this.flBump(); }, ms)); // (the numbers have found their places: no + on one of them)
      // Add lane frames the room with its spots (some may lie past a wall that grows); the others only leave a zoomed lane
      if (F.add === 'lane' || was === 'lane' || was === 'space' || zoomed) this.reframe(500);
      return;
    }
    if (F.add === 'space' && (k === 'spot' || k === 'endrow')) { const b = k === 'spot' && v !== 'first' ? g.lanes[+v] : null; this.flPlaceSpace(k === 'endrow' ? { end: v === 'door' ? 'door' : 'far' } : !b ? {} : Object.assign({ beside: b.name, side: w === 'left' ? w : 'right' }, w === 'near' ? { gap: g.aisle.between } : w === 'wall' ? { wall: true } : {}), 'Add a space'); return; }
    if (k === 'spot' && v === 'first') { this.flPlace({}, 'Add a lane'); return; }
    if (k === 'spot') { const lane = +v; if (w === 'in') { F.choice = { lane: lane, name: g.lanes[lane].name, across: !(F.spots || []).some((s) => s.fl === 'endrow:far') && this.flAcrossFits() }; this.flAddEnd(); this.flBump(); } else this.flPlace(Object.assign({ beside: g.lanes[lane].name, side: w === 'left' ? w : 'right' }, w === 'near' ? { gap: g.aisle.between } : w === 'wall' ? { wall: true } : {}), 'Add a lane beside ' + this.rowWord(this.flRoom(), lane)); return; }
    if (k === 'cont') { this.flPlace({ inline: F.choice.name, continue: true }, 'Carry on ' + this.rowWord(this.flRoom(), F.choice.lane)); return; }
    if (k === 'newac') { this.flPlace({ end: 'far', past: true }, 'Add a lane across the back'); return; }
    if (k === 'newin') { this.flPlace({ inline: F.choice.name }, 'Add a lane in line after ' + this.rowWord(this.flRoom(), F.choice.lane)); return; }
    if (k === 'endrow') { this.flPlace(v === 'door' ? { end: 'door' } : { end: 'far', past: !(this.flAcr && this.flAcr.g && this.flAcr.g.ends.length && this.flAcr.g.ends[this.flAcr.g.ends.length - 1].wide) }, v === 'door' ? 'Add a lane across, by the door' : 'Add a lane across the back'); return; }
    if (k === 'like') { this.flLike(v); return; }
    if (k === 'duplane') { this.flDupLane(); return; }
    if (k === 'cminus') { this.flStepCount(-1); return; }
    if (k === 'cplus') { this.flStepCount(1); return; }
    if (k === 'cdone') { this.flCountClose(false); return; }
    if (k === 'nminus' || k === 'nplus') { const tx = numOf(F.rnTxt, FL_NPEN).v || 0, tr = F.rnRun, ae = document.activeElement; if (ae && ae.getAttribute && /^rn:/.test(ae.getAttribute('data-fl-in') || '')) { F.rnTxt = null; ae.blur(); } const sel = F.sel, run = v != null && v !== '' ? +v : sel.run, L = this.flLane(g, sel.lane), ru = L.runs[run]; if (!ru) return; const st = this.flStep(ru.type), own = tx >= 1 && tr === run ? this.flRoundN(tx, st) : 0, nn = Math.max(st, Math.min(300, (own || ru.n) + (k === 'nplus' ? st : -st))); F.rnTxt = null; /* (a number that is typed and not saved yet is what is counted on from) */ if (own) { F.sel = { lane: sel.lane, run: run }; F.rnTxt = String(nn); F.rnRun = run; this.flRunN(); return; } if (nn === ru.n) return; F.sel = { lane: sel.lane, run: run }; const key = 'fl:n:' + sel.lane + ':' + run + ':' + F.selN, tx0 = 'Change how many pens', h = this.hist; this.checkpoint(); const top = h && h.past[h.past.length - 1], q = F.np0;
      // (+ and then -: as many as there were give the room back as it was, its walkways too)
      if (!q || q.key !== key || (top !== q.top && (!top || top.key !== key))) F.np0 = { key: key, top: top, n: ru.n, json: h && h.cur };
      else if (q.n === nn && q.json && top !== q.top) { this.say(tx0, key); this.restoreDoc(q.json); F.sel = { lane: sel.lane, run: run }; this.flBump(); return; }
      this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: nn }, tx0, key); return; }
    if (k === 'pat') { const sel = F.sel, run = w != null && w !== '' ? +w : sel.run; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, pattern: v }, v === 'mirror-pairs' ? 'Mirror the pairs' : 'Same each time'); return; }
    if (k === 'delrun') { this.flDelRun(F.sel.lane, v != null && v !== '' ? +v : F.sel.run); return; }
    if (k === 'lane') { this.flSelect({ lane: +v, run: null }); return; }
    if (k === 'grp') { const run = +v; F.sel = { lane: F.sel.lane, run: run }; F.fresh = null; F.pick = null; this.flBump(); return; }
    if (k === 'pick') { if (v === 'close') F.pick = null; else { F.pick = { lane: F.sel.lane, at: w != null && w !== '' ? +w : null }; F.xw = null; } this.flBump(); return; }
    if (k === 'pickt') { const pk = this.flPickAt(); if (!pk) return; const pre = this.flPreFor(v); if (pk.swap != null) this.flSwap(pk.lane, pk.swap, pre, pk.one); else this.flDropOn({ lane: pk.lane, at: pk.at }, pre); return; }
    if (k === 'stat') { F.pick = { lane: +v, at: null }; this.flAddSpace(); return; }
    if (k === 'towalk') { if (F.sel) this.flPick({ k: 'walk', lane: F.sel.lane, run: +v }); return; }
    if (k === 'swap') { F.pick = { lane: F.sel.lane, at: null, swap: +v, one: this.flOne() }; F.xw = null; this.flBump(); return; }
    if (k === 'walkdel') { this.flWalkSet(0); return; }
    if (k === 'onedel') { if (this.flOne() != null) this.flOneDel(); return; }
    if (k === 'onestore') { F.pick = null; if (v != null) this.flOneStore({ lane: F.sel.lane, run: +v }, 0); else if (this.flOne() != null) this.flOneStore(); return; }
    if (k === 'xw') {
      const L = F.sel && this.flLane(g, F.sel.lane); if (!L) return; const tot = L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0);
      this.flXwRead(); if (v === 'go' && this.flRefused()) { this.flBump(); return; }
      if (v === 'open') { const u = F.sel.run != null && L.ln.runs[F.sel.run], from = u && u.i0 != null ? u.i0 : 0, cnt = u ? u.n : tot; F.pick = null; F.xw = { lane: F.sel.lane, n: this.flXwFree(L, Math.max(1, Math.min(tot - 1, from + Math.round(cnt / 2)))), w: 100, all: !L.row }; }
      else if (v === 'close') F.xw = null;
      else if (v === 'all' && F.xw) F.xw.all = w === '1';
      else if (v === 'go' && F.xw) { const x = F.xw, L0 = g.L, only = !x.all && this.lnSame(x.lane), was = JSON.stringify([r.lanes, r.ends]); F.xw = null; F.selN++; let bad = this.flop({ op: 'split_lane', room: r.id, lane: x.lane, after: x.n, gap: x.w, all: x.all }, 'Add a walkway across').problems.length; if (!bad && was === JSON.stringify([r.lanes, r.ends])) { bad = 1; this.flMsg('There is a walkway there already'); } if (!bad && only) this.lnIn = null; if (bad) F.xw = x; else if (!F.msg && this.flGeom().L > L0 + 1) this.flMsg('The room is now ' + (Math.round(this.flGeom().L / 10) / 10) + (this.flSw(r) ? ' m wide' : ' m long'), true); F.sel = { lane: x.lane, run: null }; }
      this.flBump(); return;
    }
    if (k === 'ppn') { const L = this.flLane(g, F.sel.lane), ru = L && L.runs[+v], t = ru && this.M().types.find((x) => x.id === ru.type), tx = F.rmIn && F.rmIn.k === 'pp:' + v ? numOf(F.rmIn.v, FL_NPIG).v : 0, cur = tx >= 1 ? tx : t ? (t.perPen || {})[t.uses[0]] || 1 : 1, n = Math.max(1, Math.min(3000, cur + (w === '+' ? 1 : -1))), ae = document.activeElement; F.rmIn = null; /* (from the number that is typed, as with the pens) */ if (ae && ae.getAttribute && ae.getAttribute('data-fl-in') === 'pp:' + v) { ae._done = true; ae.value = n; ae.blur(); } if (t) this.flPenPigs(this.flApart(+v), n, +v); return; }
    if (k === 'ww') { const x = this.flWalkOf(g, F.pk); F.rmIn = null; if (x) this.flWalkSet(v === '+' ? (Math.floor(x.cm / 10) + 1) * 10 : (Math.ceil(x.cm / 10) - 1) * 10); return; }
    if (k === 'wk') { const x = this.flWalks(g, F.sel.lane).find((q) => q.side === v); F.rmIn = null; if (x) this.flWalk(v, w === '+' ? (Math.floor(x.cm / 10) + 1) * 10 : (Math.ceil(x.cm / 10) - 1) * 10); return; }
    if (k === 'dellane') { this.flDelLane(F.sel.lane); return; }
    if (k === 'rename') { F.ren = true; F.focusReq = 'name'; this.flBump(); return; }
    if (k === 'rmturn') { const by = (((+v - this.flFacing(r)) % 4) + 4) % 4 * 90; if (!by) return; if (this.flBare(r)) { this.flop({ op: 'face_room', room: r.id, to: +v }, 'Move the main door of ' + r.name); this.flBump(); return; } const go = this.flTurnBy(r, by), done = this.flop({ op: 'turn_room', room: r.id, by: go }, 'Turn ' + r.name); if (go !== by && !done.problems.length) this.flMsg('Turned half round, to stay between its neighbours', true); this.reframe && this.reframe(500); this.flBump(); return; }
    if (k === 'turn') { const sel = F.sel, ln = (r.lanes || []).concat(r.ends || [])[sel.lane]; this.flop({ op: 'set_lane', room: r.id, lane: sel.lane, flip: !(ln && ln.flip) }, 'Turn the pens around'); return; }
    if (k === 'ed') { if (v === 'edit') { if (w != null && w !== '' && F.sel.run !== +w) F.sel = { lane: F.sel.lane, run: +w }; this.flEdEditPen(); } else this.flEdAct(v, w); return; }
    if (k === 'np') { if (v === 'open') this.flNpOpen(); else if (v === 'pick') this.flNpPick(w, !!el && el.hasAttribute('data-own')); return; }
    if (k === 'soon') { this.flMsg('Coming next'); return; }
    if (k === 'fitpens') { this.flKeepFit(); return; }
    if (k === 'fillwide') { const g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i), w = L && this.flFillWide(g, i, L, +v); if (w) { F.sel = { lane: i, run: +v }; this.flPenSize(+v, 'w', w); } return; }
    if (k === 'fitbehind') { const q = this.flFitBehind(); if (q && !this.flop(q.ops, 'Put the pens in a row behind').problems.length) { F.sel = { lane: q.lane, run: 0 }; this.flBump(); } return; }
    if (k === 'fitfront') { const q = this.flFitFront(); if (q) this.flop(q.map((x) => ({ op: 'set_walkway', room: r.id, lane: x.lane, side: 'front', to: x.to })), 'Start at the wall'); return; }
    if (k === 'fitwide') { const q = this.flFitWide(); if (q) { F.sel = { lane: q.lane, run: q.run }; this.flPenSize(q.run, 'w', q.w); } return; }
    if (k === 'fitroom') { const res = this.flop({ op: 'fit_room', room: r.id, push: true }, 'Make the room bigger'); if (!res.problems.length) { /* (what was picked stays picked: its card is where one goes on) */ F.zoom = false; this.flBump(); this.reframe(500); } return; }
    if (k === 'gminus' || k === 'gplus') { const ge = F.gapEdit; if (!ge) return; const cur = parseInt(ge.txt != null ? ge.txt : ge.cm, 10) || 0; ge.txt = null; this.flSetGap(ge, cur + (k === 'gplus' ? 10 : -10), false); ge.cm = Math.max(40, cur + (k === 'gplus' ? 10 : -10)); this.flBump(); return; }
    if (k === 'gdone') { this.flGapCommit(); return; }
  },
  // after + or − in the run toolbar: once the farmer stops, ease the camera to fit the run again
  // a count changed: the pens come and go in place, the camera stays where it is (round 9, A5)
  flDebounceFrame() { },
  // from the door to the corner of its wall that is nearest when its card opens (it stays that corner while the card is open): { cm, to: which way it lies on
  // the screen, first: the corner its offset is counted from, len: the wall, w: the door }
  flDoorCorner(r, g, i) {
    const pk = this.FL.pk, d = g && g.doors[i]; if (!d || !d.side || !r.at || !pk || (r.outline && r.outline.length && r.outline.length !== 4)) return null;
    const side = d.side === 'left' || d.side === 'right', s = this.flSize(r, g), len = side ? s.L : s.W, w = d.w || 160, lo = d.offset - w / 2, hi = len - d.offset - w / 2;
    if (!pk.cor || pk.cor[0] !== i + d.side) pk.cor = [i + d.side, lo <= hi];
    const first = pk.cor[1], up = (d.side === 'back' || d.side === 'left') ? !first : first; // (the corner with the lower u, or v)
    const a = this.E.worldAt(r, g, side ? d.u : up ? 0 : s.W, side ? (up ? 0 : s.L) : d.v), b = this.E.worldAt(r, g, d.u, d.v), dx = a.x - b.x, dz = a.z - b.z;
    return { cm: Math.max(0, first ? lo : hi), first: first, len: len, w: w, to: Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz > 0 ? 0 : 2) };
  },
  // the two sides lane A can be on, as the room lies on the screen (0 down, 1 right, 2 up, 3 left), left before right and up before down
  flASides(r, g) {
    const a = this.E.worldAt(r, g, 0, g.L / 2), b = this.E.worldAt(r, g, g.W, g.L / 2);
    const lo = Math.abs(a.x - b.x) >= Math.abs(a.z - b.z) ? (a.x < b.x ? 3 : 1) : (a.z < b.z ? 2 : 0), hi = (lo + 2) % 4, L = r.aLeft !== false, low = !g.rev;
    const at = (q) => ({ to: q, on: (q === lo) === low, k: (q === lo) === low ? (L ? 'rside:L' : 'rside:R') : (L ? 'rside:R' : 'rside:L') });
    return [lo, hi].sort((x, y) => (x === 3 || x === 2 ? 0 : 1) - (y === 3 || y === 2 ? 0 : 1)).map(at);
  },
  // Back in the bar leaves the level you are in: the pen's editor, then the lane (with everything open in it), then the room.
  // A card that is not a level (the room's details, a door, a device, a walkway, something being added) closes on the way out.
  flBack() {
    const F = this.FL; if (F.ed || F.np) { this.flUp(); return; }
    if (F.count) this.flCountClose(false); if (F.gapEdit) this.flGapCommit();
    const lane = !!F.sel; // (the bar names the room, the lane's card has a Back of its own: this one leaves the room, whatever is open in it)
    F.pick = null; F.xw = null; if (F.choice || F.add) this.flAddOff(); F.pk = null;
    if (lane) this.flSelect(null);
    this.flBump(); this.goUp(true);
  },
  // back from New pen type: to where it was opened (the lane and its Add pens)
  flNpBack() { const F = this.FL, b = F.npBack; F.npBack = null; if (b) { F.sel = b.sel; F.pick = b.pick; F.zoom = !!b.sel; this.reframe(300); } },
  flPreFor(id) { return PEN_KIT.PRESETS.find((p) => p.id === id) || { id: id, name: this.flTypeName(id), w: (this.M().types.find((t) => t.id === id) || {}).w || 100, l: (this.M().types.find((t) => t.id === id) || {}).l || 200, per: 1, own: true }; },
  flAfterDoc(was) {
    const F = this.FL, g = this.flGeom(), join = this.flJoinBack(F.sel); F.count = null; F.choice = null; F.gap = null; F.gapEdit = null; F.rnTxt = null; F.msg = ''; let gone = false;
    // (the size the room is held at went back too. One it was held at here before goes on; else the next step holds it at what it shows, as the first one did)
    { const r = this.flRoom(); F.based = r && r.base && this.flBases && this.flBases.has(r.id + JSON.stringify(r.base)) ? r.id : ''; }
    if (was) {
      const now = this.flPlaces(), of = F.sel || (F.pk && F.pk.lane != null ? F.pk : null), i = of ? this.flNowAt(was.lanes, now.lanes, of.lane) : -1;
      if (of && i !== of.lane) { this.lnIn = null; const q = i < 0 ? null : Object.assign({}, of, { lane: i }); if (!F.sel) F.pk = q; else { F.sel = q; F.fresh = null; if (!q) { gone = F.zoom; F.zoom = false; } } }
      if (F.sel && F.sel.run != null) { const k = this.flNowAt(was.runs[of.lane] || [], now.runs[F.sel.lane] || [], F.sel.run); if (k !== F.sel.run) F.sel = { lane: F.sel.lane, run: k < 0 ? null : k }; } // (the group or the space that was picked, wherever it stands now)
      if (join) F.sel = join;
      if (F.pk && F.pk.k === 'door') { const j = this.flNowAt(was.doors, now.doors, F.pk.i); if (j !== F.pk.i) F.pk = j < 0 ? null : { k: 'door', i: j }; }
    }
    // (the pens that were picked are gone: their lane stays picked; the lane is gone: the room, and it comes into view when only the lane was)
    if (F.sel) { const L = g && this.flLane(g, F.sel.lane); if (!L) { gone = F.zoom; F.sel = null; F.zoom = false; } else if (F.sel.run != null && !L.runs[F.sel.run]) F.sel = { lane: F.sel.lane, run: null }; }
    if (F.pk && !this.flPkLive(F.pk)) F.pk = null;
    if (!F.pick) { const i = ((this.flRoom() || {}).lanes || []).findIndex((l) => l.cont); if (i >= 0) { const h = this.hist.past, k = h.map((e) => e.label.indexOf('Carry on lane')).lastIndexOf(0); if (k >= 0) { F.pk = null; this.flContP(i, k, h[k].key); } } }
    // (only a device came or went, and this step does not show it: back to the room at rest, where one sees what Undo did)
    if (was) { const now = this.flPlaces(), f = now.room === was.room && now.devs !== was.devs ? this.fcNow(this.ui()) : null; if (f && f.devices !== 'all') { gone = gone || F.zoom; this.flClearAll(); } }
    this.flBump(); if (gone) this.reframe(500);
  },
  // before and after an undo: the rooms as they are, and whether the room one is in is in view as a whole
  flViewWas() { const u = this.ui(), m = {}; this.M().rooms.forEach((r) => { m[r.id] = JSON.stringify([r.at, r.rot, r.outline, r.base, r.lanes, r.ends, r.doors]); }); return { m: m, all: u.view === 'room' && this.flAllIn(), px: this.flBig(), view: u.view, k: this.flZoomK(), in: this.M().rooms.filter((r) => r.at && this.flSeesBox(this.fp(r), true)).map((r) => r.id), g: u.view === 'room' ? {} : this.flGrounds() }; },
  // where the zones, the sections and the paths drawn by hand lie: boxes in m, by kind and id
  flGrounds() {
    const M = this.M(), m = {}; [['zone', M.zones], ['sec', M.sections]].forEach((k) => k[1].forEach((z) => { const b = this.rectOf(k[0], z.id); if (b && b.x1 > b.x0) m[k[0] + z.id] = [{ x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1 }]; }));
    this.pathDoc().forEach((p) => { if (p.auto) return; const h = this.pathWm(p) / 2; m['path' + p.id] = this.pathPts(p).slice(1).map((b, i) => { const a = this.pathPts(p)[i]; return { x0: Math.min(a.x, b.x) - h, x1: Math.max(a.x, b.x) + h, z0: Math.min(a.z, b.z) - h, z1: Math.max(a.z, b.z) + h }; }); }); return m;
  },
  // how far off the picture is, against the one that frames this level as a whole: 1 as framed, under 1 zoomed in, over 1 zoomed out
  flZoomK() { if (!this.cam || !this.siteBox) return 1; const f = this.fitOf, u = this.ui(), c = this.tw ? this.tw.to : this.cam, p = this.presetFor(u), d = (u.view === 'room' ? this.viewTurn(p, c.yaw, p.pitch) : p).dist; this.fitOf = f; return c.dist / d; },
  // how much of the free part of the screen the open room fills, along the way it fills most
  flBig() { const rm = this.flRm(); if (this.ui().view !== 'room' || !rm || !rm.gm || !this.camera) return 1; const m = rm.gm, I = this.insets(this.ui()), p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => this.flS(this.wpos(rm, k[0] * m.W / 2, this.Y.YF, k[1] * m.L / 2).clone())), s = (k) => Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k])); return Math.max(s('x') / Math.max(1, this.W - I.l - I.r), s('y') / Math.max(1, this.H - I.t - I.b)); },
  // the line that says what to do while a room or a zone is placed steps back when the pointer is on it, or draws near it: the ground under it is free to use
  flHintDim(e, draws) {
    const b = this.ovEl && this.ovEl.parentNode.querySelector('[data-hintbox]'); if (!b) return; const q = b.getBoundingClientRect(), m = draws ? 90 : 0;
    b.style.opacity = e.clientX > q.left - m && e.clientX < q.right + m && e.clientY > q.top - m && e.clientY < q.bottom + m ? '0.25' : '';
  },
  // is a room in sight as a whole on the farm, clear of the bars?
  flSees(r) { return !r || !r.at || this.flSeesBox(this.fp(r)); },
  // (a box on the farm in m; part: is any of it in sight?)
  flSeesBox(f, part) {
    const c = this.renderer.domElement.getBoundingClientRect(), I = this.insets(this.ui());
    if (part) { const l = c.left + I.l, t = c.top + I.t, r = c.right - I.r, b = c.bottom - I.b, v = [[l, t], [r, t], [r, b], [l, b]].map((q) => this.pathGroundXY(q[0], q[1], 0)); return v.every(Boolean) && quadMeets(v.map((q) => [q.x, q.z]), f); }
    return [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1]].every((q) => { const p = this.pathScr(q[0], q[1]); return p.x > c.left + I.l - 12 && p.x < c.right - I.r + 12 && p.y > c.top + I.t - 12 && p.y < c.bottom - I.b + 40; });
  },
  // what the open level shows, but not where a room stands: the open room with its pen types, or the open zone or section with its rooms ('' on the farm). And: was a step made (at, see histCam) in it?
  flHere() {
    const u = this.ui(), M = this.M(), room = (r) => JSON.stringify(Object.assign({}, r, u.view === 'room' ? { at: 0, section: 0, zone: 0, num: 0, aside: undefined } : {})), r = u.view === 'room' && this.roomById(u.roomId);
    if (r) { const s = room(r); return s + JSON.stringify(M.types.filter((t) => s.indexOf('"' + t.id + '"') >= 0)); } if (u.view === 'room' || !(u.zoneId || u.secId)) return '';
    return JSON.stringify([u.secId ? this.secById(u.secId) : [this.zoneById(u.zoneId), M.sections.filter((s) => s.zone === u.zoneId)], M.rooms.filter((q) => (u.secId ? q.section === u.secId : this.zoneOfRoom(q) === u.zoneId)).map(room)]);
  },
  flMadeHere(at) { const u = this.ui(), q = at ? at.split(',') : []; return u.view === 'room' ? q[2] === u.roomId : q[1] === 'farm' && q[3] === (u.zoneId || '') && q[4] === (u.secId || ''); },
  flStill(was) {
    const u = this.ui(); if (u.view !== was.view) return false;
    // (a room that was very long for a moment, a number typed wrong, is a dot on the screen once that is undone)
    if (u.view === 'room') { const px = this.flBig(); return (!was.all || this.flAllIn()) && !(px < 0.4 && was.px > px * 1.5); }
    const c = this.renderer.domElement.getBoundingClientRect(), I = this.insets(u), sees = (x, z) => { const p = this.pathScr(x, z); return p.x > c.left + I.l && p.x < c.right - I.r && p.y > c.top + I.t && p.y < c.bottom - I.b; };
    // (rooms that lay far off are gone again: what is left would be a patch in a corner)
    if (was.k < 1.25 && this.flZoomK() > 1.5) return false;
    const R = this.M().rooms.filter((r) => r.at && was.m[r.id] !== JSON.stringify([r.at, r.rot, r.outline, r.base, r.lanes, r.ends, r.doors])), part = (r) => this.flSeesBox(this.fp(r), true);
    // (no room is another one now: a zone, a section or a path that came, went or changed, or a room that went, was partly in sight or is)
    if (!R.length) { const g = this.flGrounds(), D = Object.keys(Object.assign({}, was.g, g)).filter((k) => JSON.stringify(g[k]) !== JSON.stringify(was.g[k])), O = Object.keys(was.m).filter((id) => !this.roomById(id)); return !(D.length + O.length) || O.some((id) => was.in.indexOf(id) >= 0) || D.some((k) => (g[k] || was.g[k]).some((b) => this.flSeesBox(b, true))); }
    if (R.every((r) => { const f = this.fp(r); return sees((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2); })) return true;
    // (zoomed in on some rooms of a section that was moved: those that were in sight still are)
    return R.some(part) && R.every((r) => was.m[r.id] && (was.in.indexOf(r.id) < 0 || part(r)));
  },
  // ----- dragging a pen type out of the tray -----
  flDragStart(e, id) {
    if (e.button !== 0) return;
    const pre = PEN_KIT.PRESETS.find((p) => p.id === id) || { id: id, name: this.flTypeName(id), w: (this.M().types.find((t) => t.id === id) || {}).w || 100, l: (this.M().types.find((t) => t.id === id) || {}).l || 200, per: 1, own: true };
    const F = this.FL;
    F.hold = null;
    F.drag = { pre: pre, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, over: null };
    e.preventDefault();
    const off = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', back, true); window.removeEventListener('keydown', esc, true); };
    // Esc puts the held pen back, and so does the right button, or a finger that is taken away by the system: nothing is added
    const back = () => { off(); const was = F.drag && F.drag.on; F.drag = null; this.dirty = true; if (was) this.flBump(); };
    const mv = (ev) => { if (ev.buttons & 2) back(); else this.flDragMove(ev); }, up = (ev) => { off(); this.flDragEnd(ev); };
    const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); back(); };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', back, true); window.addEventListener('keydown', esc, true);
  },
  flBox() { const b = this.flEl.getBoundingClientRect(); return b; },
  // rings (the end of a lane, a join) win over the stretches they sit on
  flTargetAt(x, y) {
    // (but not over another lane that is empty or lies across: what is let go on it goes into it)
    let best = (this.FL.tg || []).find((t) => t.own && this.flInPoly(x, y, t.own)) || null, bd = 1e9; const own = best;
    (this.FL.tg || []).forEach((t) => { if (t.poly || (own && t.lane !== own.lane)) return; const d = Math.hypot(x - t.x, y - t.y); if (d <= t.r && d < bd) { bd = d; best = t; } });
    if (best) return best;
    (this.FL.tg || []).forEach((t) => { if (t.poly && this.flInPoly(x, y, t.poly)) best = best || t; });
    return best;
  },
  // is this point on the map? What lies over the map there, a name or the icon of a device, is part of it
  flOnMap(x, y) { const e = document.elementFromPoint(x, y); return !!e && (e.tagName === 'CANVAS' || !!(this.labelsEl && this.labelsEl.contains(e))); },
  flDragMove(ev) {
    const F = this.FL, d = F.drag; if (!d) return;
    d.x = ev.clientX; d.y = ev.clientY; if (!d.on && flSwipe(ev, d)) return;
    // the view and the panel stay as they are: the drop spots show on every lane in sight
    if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 5) { d.on = true; F.count = null; this.flFinger(ev); this.flBump(); }
    if (!d.on) return;
    const b = this.flBox(), gh = this.flEl.querySelector('[data-ghost]');
    // over the panel: the icon; over the room: the pen itself. Only the room counts: a spot behind the panel or the top bar is not one
    const sc = this.flOnMap(d.x, d.y);
    const t = sc ? this.flTargetAt(d.x - b.left, d.y - b.top) : null;
    const key = t ? t.key : '';
    if (sc && !d.scene) d.enter = true;
    d.scene = sc; d.pose = sc ? this.flGhPose(d, t, d.x, d.y) : null;
    if (gh) { gh.style.transform = 'translate(' + Math.round(d.x - b.left - 40) + 'px,' + Math.round(d.y - b.top - 32) + 'px)'; gh.style.opacity = sc ? '0' : '1'; }
    this.dirty = true;
    if (key !== d.over) { d.over = key; this.flEl.querySelectorAll('[data-tgt]').forEach((n) => this.flHot(n, n.getAttribute('data-tgt') === key)); }
  },
  flHot(n, hot) {
    if (n.tagName && n.tagName.toLowerCase() === 'polygon') { n.setAttribute('fill', hot ? 'rgba(46,125,87,.22)' : (n.getAttribute('data-bg') || 'rgba(255,255,255,.5)')); n.setAttribute('stroke', hot ? '#2E7D57' : '#6F8F78'); return; }
    n.style.background = hot ? 'rgba(46,125,87,.28)' : 'rgba(255,255,255,.85)'; n.style.borderColor = hot ? '#2E7D57' : '#6F8F78';
  },
  flDragEnd(ev) {
    const F = this.FL, d = F.drag; F.drag = null;
    if (!d || !d.on) { this.flBump(); return; }
    const b = this.flBox(), sc = this.flOnMap(ev.clientX, ev.clientY), t = sc ? this.flTargetAt(ev.clientX - b.left, ev.clientY - b.top) : null;
    this.flBump();
    // let go over the panel: put back, nothing said; over the room but off a spot: say where it goes
    if (!t) { if (sc) this.flMsg('Drop it on a lane'); return; }
    this.flDropOn(t, d.pre);
    if (!this.FL.stay) this.reframe(400);
  },
  // ----- a gap between two stretches of a lane: drag it (a pixel is a centimetre), or click it and type -----
  // the gap handle stands in the free corridor beside its lane (the wider side), level with the moving edge of the gap
  // (k: beside the pens that walkway goes between, which can be less deep than others of the lane)
  flPillU(g, i, k) {
    const l0 = g.lanes[i], sp = k ? this.flGapSpan(this.flLane(g, i), k) : [l0.x0, l0.x1], ln = { x0: sp[0], x1: sp[1] }, cols = g.lanes.filter((o) => !o.inline && o !== l0), rl = cols.filter((o) => o.x0 >= ln.x1), ll = cols.filter((o) => o.x1 <= ln.x0);
    // a corridor between two lanes beats the one against a wall (a wall's top edge would run under the handle)
    const right = Math.min.apply(0, rl.map((o) => o.x0).concat([g.W])) - ln.x1, left = ln.x0 - Math.max.apply(0, ll.map((o) => o.x1).concat([0]));
    const rs = right - (rl.length ? 0 : 70), ls = left - (ll.length ? 0 : 70);
    return rs >= ls ? ln.x1 + Math.max(40, Math.min(right, 200)) / 2 : ln.x0 - Math.max(40, Math.min(left, 200)) / 2;
  },
  // can the room be made 4 m wider without touching the room beside it? (tried on a copy of the document)
  // one row of group pens so deep that no second row fits beside it: the depth both would have, with a walkway of 0.9 m between them (0: not that case)
  flLessDeep(r, g) {
    const ln = g.lanes.length === 1 && !g.ends.length && !(r.pillars || []).length && g.lanes[0], ru = ln && ln.runs.length === 1 && !ln.runs[0].space && ln.runs[0], t = ru && this.M().types.find((x) => x.id === ru.type); if (!t || !r.outline || !r.outline.length) return 0;
    let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return 0; } if (sp.kind !== 'group') return 0; const l = Math.floor((this.flSize(r, g).W - 90) / 2 / 10) * 10; return l < ru.d && l >= Math.max(200, ru.d * 0.6) ? l : 0;
  },
  flCanWider(r) { const s = this.flSize(r), ops = [{ op: 'set_room_size', room: r.id, w: s.W, l: s.L }, { op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true, push: true }]; return !this.E.applyOps(this.M(), ops).problems.length; },
  flPillV(edge, gap) { return edge - Math.min(gap / 2, 60); },
  flPillY(gap) { return this.flPillV(gap, gap); },
  flGapStart(ev, el) {
    const lane = +el.getAttribute('data-lane'), cont = el.getAttribute('data-cont') === '1', run = +el.getAttribute('data-run'), g = this.flGeom(), rm = this.flRm(); if (!g || !rm) return;
    const L = this.flLane(g, lane), ru = cont ? null : L.runs[run]; if (!cont && !ru) return;
    const gap0 = cont ? L.cont.gap : (ru.gap != null ? ru.gap : 0), x0 = ev.clientX, y0 = ev.clientY;
    // the handle stays under the pointer: the gap edge is found on the floor from where the pointer is
    const uP = L.row ? L.um : this.flPillU(g, lane, cont ? 0 : run), edge0 = cont ? L.end + gap0 : ru.v0, a0 = L.row ? edge0 : this.flPillV(edge0, gap0), way = this.flRowWay({ i: lane, k: run, L: L }, 10, (v) => (gap0 + v < 40 ? null : { op: 'set_run', gap: gap0 + v })), bb = this.flEl.getBoundingClientRect();
    const l0 = this.flUV(g, L, uP, a0), l1 = this.flUV(g, L, uP, a0 + 100), ln = this.flDotLine(this.flPt(rm, l0[0], l0[1]), this.flPt(rm, l1[0], l1[1])), A = (v) => { const p = ln((v - a0) / 100); return { x: p.x - bb.left, y: p.y - bb.top }; }, p0 = A(a0), off = { x: x0 - bb.left - p0.x, y: y0 - bb.top - p0.y };
    const solve = (cx, cy) => { let v = a0; const tx = cx - bb.left - off.x, ty = cy - bb.top - off.y; for (let k = 0; k < 5; k++) { const p = A(v), q = A(v + 100), dx = q.x - p.x, dy = q.y - p.y, n2 = dx * dx + dy * dy || 1; v += ((tx - p.x) * dx + (ty - p.y) * dy) / n2 * 100; } return v - a0; };
    const also = cont ? [] : this.flGapAlso(g, lane, run);
    const ge = { lane: lane, run: run, cont: cont, cm: gap0, txt: null, stamp: Date.now(), also: also };
    const rd = this.flRingD(ev); ev.preventDefault(); this.flFinger(ev);
    let moved = false, last = gap0, lay0 = null;
    this.FL.gapEdit = null;
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      if (!moved) { moved = true; lay0 = this.flLay0(this.flRoom()); }
      const x = solve(e.clientX, e.clientY), y = this.flPillY(gap0) + x, cm = Math.max(0, Math.round((L.row ? gap0 + way(x) : y < 60 ? 2 * y : y + 60) / 10) * 10); /* (along the room the dot lies in the middle of the walkway, and 60 cm from the pens behind it when it is wide) */
      if (cm === last) return; last = cm;
      this.FL.gap = { lane: lane, run: run, cont: cont, cm: cm };
      this.flSetGap(ge, cm, false);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      const F = this.FL;
      if (!moved) { F.gap = null; this.flBump(); this.flRingPen(ev, rd); return; }
      F.gap = null;
      if (!cont && last < 40) { this.flSetGap(ge, last, true); this.flMsg('Joined: no walkway', true); }
      { const t = ge.key && this.flLay1(lay0, ge.label, ge.key); if (t) this.flMsg(t, true); }
      this.flBump();
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
  },
  // ----- one white dot changes a size, whatever it belongs to: a wall of the room, a walkway, a pen, a path. It is the dot a path has on its points -----
  // it lies on the edge that moves; over it the pointer is an arrow the way it goes (d: a metre along that way, on the screen)
  flGripCur(d) { const a = ((Math.atan2(d.y, d.x) * 180 / Math.PI) % 180 + 180) % 180; return a < 22.5 || a >= 157.5 ? 'ew-resize' : a < 67.5 ? 'nwse-resize' : a < 112.5 ? 'ns-resize' : 'nesw-resize'; },
  flGripH(attr, p, d, live, aria, sign) {
    return '<div ' + attr + ' data-rsv="1" role="button" aria-label="' + aria + '" style="position:absolute; left:' + Math.round(p.x - 22) + 'px; top:' + Math.round(p.y - 22) + 'px; width:44px; height:44px; display:flex; align-items:center; justify-content:center; cursor:' + this.flGripCur(d) + '; pointer-events:auto; touch-action:none">' + (sign ? '<span style="width:' + (live ? 32 : 28) + 'px; height:' + (live ? 32 : 28) + 'px; box-sizing:border-box; border-radius:16px; background:#fff; border:2px solid #1F5D3E; color:#1F5D3E; box-shadow:0 0 0 1.5px #fff, 0 2px 8px rgba(17,21,17,.35); display:flex; align-items:center; justify-content:center">' + sign + '</span></div>' : '<span style="width:' + (live ? 22 : 18) + 'px; height:' + (live ? 22 : 18) + 'px; box-sizing:border-box; border-radius:11px; background:#fff; border:' + (live ? 5 : 4) + 'px solid #1F5D3E; box-shadow:0 0 0 1.5px #fff, 0 2px 8px rgba(17,21,17,.35)"></span></div>');
  },
  // pulls a grip: at(x) is where the edge lies on the page when it has moved x metres; set(x) is told how far it is
  // (over: a dot that goes over the ground both ways; it says where on the farm a point of the screen is)
  // (a dot is held anywhere in its 44 px, but only its middle is drawn. A click of the mouse beside it, on a pen, that pulls nothing, is a click on that pen: d is how far from the middle it was)
  flRingD(ev) { const h = ev.pointerType === 'mouse' && ev.target.closest && ev.target.closest('[data-pull],[data-gap]'), z = h && h.getBoundingClientRect(); return z ? Math.hypot(ev.clientX - z.left - z.width / 2, ev.clientY - z.top - z.height / 2) : 0; },
  flRingPen(ev, d) {
    const F = this.FL, p = d > 14 && this.flowOn() && !F.add && !F.ed && !F.np && !F.xw && !F.count && !(F.pk && F.pk.shape) && !this.dvPicked() && (this.flPenHit(ev) || this.flSpaceHit(ev)); if (!p || p.lane == null) return false;
    if (F.sel && F.sel.lane === p.lane) this.flPenClick(p); else this.flSelect({ lane: p.lane, run: p.run }); return true;
  },
  // a drag that goes in steps (st) keeps the one it is on (was) until the hand is a third of a step past its edge: a hand that trembles just there threw a wall to and fro between two sizes
  stepAt(v, was, st) { return was != null && Math.abs(v - was) <= st * 5 / 6 ? was : Math.round(v / st) * st; },
  // a drag that changes the room with flRaw, before it and after it. When the walls or the doors stand elsewhere, the paths go along and the ground of its zone, in the same
  // step back. Gives what to say: the rooms and zones that made way
  flLayS(r) { return JSON.stringify([this.fp(r), this.E.doorSites(this.M(), [r.id]).map((s) => [s.x, s.z])]); },
  flLay0(r) { const M = this.M(); return { id: r.id, s: this.flLayS(r), old: this.flDrawn() ? this.pathOld() : null, hull: this.hull, at: this.E.placesOf(M) }; },
  flLay1(b, label, key) {
    const r = b && this.roomById(b.id), M = this.M(); if (!r || this.flLayS(r) === b.s) return ''; const on = this.E.asideNames(M, b.at);
    this.say(label, key); if (b.old) this.pathsMoved(b.old); if (this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); else this.pathSeal(); return [on.length ? this.E.asideSay(on) : '', this.plcGrew(b.hull, { label: label, key: key })].filter(Boolean).join(' · ');
  },
  // a dot that was pulled away and back to where it began: when only the marks a pull leaves are new (the size the room is held at, the doors as they stood), the farm is what it was
  // and no step stays. n0: the steps there were
  flSameAgain(n0) {
    const h = this.hist; if (!h) return; const j = this.hjson(), plain = (s) => { const d = JSON.parse(s); d.rooms.forEach((r) => { delete r.base; if (!(r.doors || []).some((x) => !x.auto)) delete r.doors; }); return JSON.stringify(d); }, was = h.past.length > n0 ? h.past[n0].json : h.cur;
    if ((j === was && h.past.length === n0) || plain(j) !== plain(was)) return;
    h.past.length = n0; h.cur = was; JSON.parse(was).rooms.forEach((w) => { const r = this.roomById(w.id); if (r && JSON.stringify(r) !== JSON.stringify(w)) { Object.keys(r).forEach((k) => delete r[k]); Object.assign(r, w); } });
    if (this.FL) { this.FL.based = ''; this.flMsgOld(); this.FL.msg = ''; } this.bump(); this.sync('all'); this.flBump();
  },
  flEdgePull(ev, at, set, done, over) {
    const rd = this.flRingD(ev), rk = rd && ev.target.closest('[data-pull="pens"]'); ev.preventDefault(); ev.stopPropagation(); this.flFinger(ev); if (this.stopOrbit) this.stopOrbit(); this.tw = null; { const f = document.activeElement; if (f && f.tagName === 'INPUT') f.blur(); } // (a field that is being typed in would keep its old number while the dot is pulled)
    const x0 = ev.clientX, y0 = ev.clientY, p0 = at(0), off = { x: x0 - p0.x, y: y0 - p0.y }, q1 = at(1), cur = this.flGripCur({ x: q1.x - p0.x, y: q1.y - p0.y }), doors0 = this.flDrawn() ? this.pathOld() : null, hull0 = this.hull, n0 = this.hist ? this.hist.past.length : 0; let moved = false, v = 0; this.flPulling = true;
    // (whoever zoomed in to work on one place keeps that place)
    this.flIn0 = this.flAllIn(); this.flNear0 = this.flZoomK() < 0.85;
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return; if (!moved) { moved = true; this.shield(cur); }
      if (over) { set(over(e.clientX - off.x, e.clientY - off.y)); return; }
      let w = v; for (let k = 0; k < 6; k++) { const p = at(w), q = at(w + 1), dx = q.x - p.x, dy = q.y - p.y; w += Math.max(-20, Math.min(20, ((e.clientX - off.x - p.x) * dx + (e.clientY - off.y - p.y) * dy) / (dx * dx + dy * dy || 1))); }
      v = w; set(w);
    };
    // (gone: the finger that pressed it is needed for the zoom, or was taken away: that is no click)
    const up = (ev2) => { const gone = !moved && ev2.type === 'pointercancel'; document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); this.unshield(); if (!gone) this.flNoPick = this.flLaneT = performance.now(); this.flPulling = this.flHeld = false;
      // (what follows from the pull, such as a path that goes along, is part of the same step back)
      const top = this.hist && this.hist.past[this.hist.past.length - 1]; if (moved && top && String(top.key).indexOf('fl:') === 0 && this.pathDoc && this.pathDoc().length) this.say(top.label, top.key); const own = done(moved || (!gone && rk && this.flRingPen(ev, rd)), gone); if (moved && doors0 && own !== true) { const h = () => JSON.stringify(this.pathDoc().map((p) => (p.auto ? 1 : p.pts))), h0 = h(); this.pathsMoved(doors0); if (this.pathDoc().some((p) => p.auto) && h() !== h0) this.pathSuggest(true); /* (the drawn paths lie elsewhere now: the suggested ones are laid to them) */ } if (moved && own !== true) { const t = this.plcGrew(hull0, top); if (t && this.FL) this.flMsg(t, true); } if (!moved && !rk && !gone) this.flRingPen(ev, rd); if (moved) this.flSameAgain(n0); };
    // (a finger stays with the dot it touched, and that dot is drawn anew while it moves: the page itself holds the finger)
    if (ev.pointerType !== 'mouse') try { document.documentElement.setPointerCapture(ev.pointerId); } catch (e) { void e; }
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  },
  // the end of the picked row of pens: pulled out it has more pens, pushed in fewer
  flPensK() { const F = this.FL, s = F.sel, L = s && this.flLane(this.flGeom(), s.lane), k = !L ? null : s.run != null ? s.run : L.runs.length === 1 ? 0 : null, ru = k != null && L.runs[k]; return ru && !ru.like && ru.n > 0 ? { i: s.lane, k: k, L: L, ru: ru } : null; },
  flPensY(ru) { let hh = 90; if (ru.space) hh = 50; else try { const ty = this.M().types.find((x) => x.id === ru.type); hh = (ty && PEN_KIT.specForType(ty).wallH) || 90; } catch (e) { /* the usual height */ } return (0.1 + hh / 100) * Math.min(1, this.flDtK || 0); },
  // the grips of the picked group: a ring at its side (how deep the pens are), a ring at the end of its last pen, or of the last that shows (how wide they are) and a + just past that
  // end (how many). They keep off each other and off the walkways' own; the width asks for pens that are large enough to see, a pen alone has all three.
  // While one of them is pulled each stays at its place on the pens
  flGrips(rm, g, q, inView, busy) {
    const F = this.FL, L = q.L, ru = q.ru, y = this.flPensY(ru), at = (c, a) => this.flSpot(rm, g, L, c, a, y), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fr = L.ln.hold || 1, thin = ru.d < L.u1 - L.u0 - 1, c0 = thin && fr > 0 ? L.u1 - ru.d : L.u0, c1 = thin && fr < 0 ? L.u0 + ru.d : L.u1, E = ru.v1, one = (ru.v1 - ru.v0) / ru.n, um = (c0 + c1) / 2;
    const u1 = (p, z) => { const n = far(p, z) || 1; return { x: (z.x - p.x) / n, y: (z.y - p.y) / n }; }, e0 = at(um, E), da = u1(e0, at(um, E + 100)), out = {}, all = [], was = F.pull && this.flGrW && this.flGrW.i === q.i ? this.flGrW : null, now = was || { i: q.i }, e = this.flDeepEdge(q), dc = e ? u1(at(e.u, E), at(e.u + e.sg * 100, E)) : null;
    const spot = { wide: (k) => at(c0 + (c1 - c0) * k[0], ru.v0 + (k[1] == null ? ru.n : k[1]) * one), pens: (k) => { const p = at(c0 + (c1 - c0) * k[0], E); return { x: p.x + da.x * k[1], y: p.y + da.y * k[1] }; }, deep: (k) => { const p = at(e.u, ru.v0 + Math.min(k[2] == null ? 1e9 : k[2], (ru.v1 - ru.v0) * (k[2] == null ? k[0] : 0.9))); return { x: p.x + dc.x * k[1], y: p.y + dc.y * k[1] }; } };
    const free = (p, by) => inView(p.x, p.y, 44, 44) && !busy.some((o) => far(o, p) < 44) && !all.some((o) => far(o, p) < by), put = (n, k) => { now[n] = k; out[n] = spot[n](k); all.push(out[n]); };
    if (was) { ['wide', 'pens', 'deep'].forEach((n) => { if (was[n] && (n !== 'deep' || e)) put(n, was[n]); }); return out; }
    // the width ring: at the end of the last pen, or of the last one that shows when the end of a long lane is out of sight; beside the name of the pen where the pens are small
    let nw = ru.n; if (!L.row) { while (nw > 0 && !free(spot.wide([0.5, nw]), 0)) nw--; if (!nw) nw = ru.n; }
    const px = far(at(um, ru.v0 + nw * one), at(um, ru.v0 + (nw - 1) * one));
    const T = px < 80 ? (ru.space && e && e.sg > 0 ? [0.16, 0.5, 0.84] : [0.84, 0.16, 0.5]) : [0.5, 0.3, 0.7, 0.12, 0.88], /* (a space can be as small as a stall: the ring at its end keeps to the wall, away from the one at its front) */ wide = ru.n <= this.flStep(ru.type) || px >= 26, near = wide ? 48 : 30;
    if (wide) { const t = T.find((t) => free(spot.wide([t]), 0) && free(spot.pens([t, near]), 0)) || T.find((t) => free(spot.wide([t]), 0)); if (t != null) put('wide', [t]); else if (nw < ru.n) put('wide', [0.5, nw]); }
    { let k = null; const t0 = now.wide && now.wide.length < 2 ? now.wide[0] : null, ts = t0 == null ? T : [t0].concat(T.filter((t) => t !== t0)); if (!ru.space) /* (one space has no number) */ [near, 60, 76, 0, -30, -60].some((d) => ts.some((t) => (free(spot.pens([t, d]), 46) ? (k = [t, d], true) : false))); if (k) put('pens', k); }
    if (e) { let k = null; const ts = ru.n % 2 ? [0.5, 0.3, 0.7, 0.12] : [(Math.floor(ru.n / 2) + 0.5) / ru.n, 0.25, 0.75, 0.5, 0.12]; [[70, 0], [54, 0], [46, 0], [46, 16]].some((o) => ts.some((t) => (free(spot.deep([t, o[1]]), o[0]) ? (k = [t, o[1], (ru.v1 - ru.v0) * t], true) : false))); if (k) put('deep', k); /* (it stays there while pens are added: it would go over the names one by one) */ }
    out.da = da; out.dc = dc; this.flGrW = now; return out;
  },
  // ----- a dot goes as far as the hand that holds it -----
  // how much is changed (cm, in steps of st) when the dot goes x cm. A lane across grows to both sides while it stands in the middle of the room, and to one side once the room grows with it: so it is
  // tried on a copy of the farm, for the sizes on the way only, each of them once. ops(v): what makes it v cm more (null: that can not be), spot(g): the edge the dot lies on and a metre of the way it
  // goes, [u, v, du, dv], slide: the view goes along with a room that is moved on the farm. (An edge that stays because the other one gives way: the size goes with the hand)
  flDotWay(st, ops, spot, slide) {
    const E = this.E, r0 = this.flRoom(), s0 = JSON.stringify(this.M()), g0 = this.flGeom(), W = (r, g, u, v) => E.worldAt(r, g, u, g.vflip ? g.dL - v : v), q = spot(g0), A = W(r0, g0, q[0], q[1]), B = W(r0, g0, q[0] + q[2], q[1] + q[3]), m = new Map([[0, 0]]); let i = 0;
    const pos = (v) => {
      const o = ops(v); if (!o) return null; const d = JSON.parse(s0), a = E.applyOps(d, o.map((x) => Object.assign({ room: r0.id, push: true }, x)), { mutate: true }); if (a.problems.length) return null;
      const r = d.rooms.find((x) => x.id === r0.id), g = E.roomGeom(r, E.typesMap(d)), p = spot(g), C = W(r, g, p[0], p[1]), k = (slide && a.slid) || { x: 0, z: 0 }, e = ((C.x - A.x - k.x) * (B.x - A.x) + (C.z - A.z - k.z) * (B.z - A.z)) / 100; return e * v < 0 && Math.abs(e) > 60 ? v / 2 : v > 0 ? Math.max(e, v - e) : Math.min(e, v - e); /* (a short lane that goes to a free place elsewhere: the size goes on as it did) */
    };
    const at = (n) => { if (!m.has(n)) { let p = null; try { p = pos(n * st); } catch (e) { console.error(e); } m.set(n, p); } return m.get(n); };
    return (x) => {
      const d = x < at(i) ? -1 : 1, on = (k) => { const p = at(i + d * k); return p != null && (p - x) * d <= 0 && (p - at(i)) * d >= 0; }; let k = 1;
      while (k < 512 && on(k)) { i += d * k; k *= 2; } for (; k >= 1; k /= 2) if (on(k)) i += d * k;
      const a = at(i), b = at(i + d); return (i + d * (b == null || (b - a) * d < 0.01 ? Math.abs(x - a) / st : Math.min(1, (x - a) / (b - a)))) * st;
    };
  },
  // the same for the end of a lane across (a lane along the room ends where it is as long)
  flRowWay(q, st, op) {
    if (!q.L.row) return (x) => x; const r = this.flRoom(), fit = this.E.roomOpen(r) ? [] : [{ op: 'fit_walkways', out: true, was: this.flTakes(r), soft: true }], k = q.i - this.flGeom().lanes.length;
    return this.flDotWay(st, (v) => { const o = op(v); return o && [Object.assign({ lane: q.i, run: q.k }, o)].concat(fit); }, (g) => { const L = this.flRow(g, k), u = this.flUV(g, L, L.um, L.end); return [u[0], u[1], g.rev ? -100 : 100, 0]; }, q.slide);
  },
  // the line a dot goes along on the page: from the point a of the farm, b is a metre further
  flDotLine(a, b) { const s = this.slidBy || [0, 0], bb = this.flEl.getBoundingClientRect(); return (x) => { const n = this.slidBy || s, p = this.flS(new this.T.Vector3(a.x + (b.x - a.x) * x + n[0] - s[0], a.y, a.z + (b.z - a.z) * x + n[1] - s[1])); return { x: p.x + bb.left, y: p.y + bb.top }; }; },
  flPensStart(ev) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), q = this.flPensK(); if (!r || !rm || !q) return; const letGo = this.flHoldBase(r), st = this.flStep(q.ru.type), y = this.flPensY(q.ru), len = q.ru.v1 - q.ru.v0, one = len / q.ru.n, g0 = this.flGeom(), W = (x) => { const u = this.flUV(g0, q.L, q.L.um, q.ru.v1 + x); return this.flPt(rm, u[0], u[1], y).clone(); }, a = W(0), b = W(100), way = this.flRowWay(Object.assign({ slide: true }, q), one * st, (v) => { const n = Math.round((len + v) / one); return n < st || n > 300 ? null : { op: 'set_run', n: n }; }), key = 'fl:n:' + q.i + ':' + q.k + ':pull' + Date.now(), past = () => ((this.Dv().room[r.id] || {}).pens || []).filter((p) => p.outside).length, past0 = past();
    let n = q.ru.n, top = 300, any = false; const set = (v) => !this.flop({ op: 'set_run', room: r.id, lane: q.i, run: q.k, n: v }, 'Change how many pens', key).problems.length;
    this.flEdgePull(ev, this.flDotLine(a, b), (x) => {
      let v = Math.min(top, Math.max(st, this.stepAt((len + way(x * 100)) / one, n, st))); if (v === n) return; if (!any) { any = true; if (F.sel.run !== q.k) F.sel = { lane: q.i, run: q.k }; } F.pull = 'pens'; F.rnTxt = null;
      // (a room with a size of its own: the row ends at its wall)
      const was = n; if (!set(v)) { set(was); return; } while (v > was && past() > past0 && v - st >= st) { v -= st; top = v; set(v); } n = v; this.flBump();
    }, (moved, gone) => { F.pull = ''; if (!any) letGo(); if (!moved && !gone) { if (F.sel.run !== q.k) F.sel = { lane: q.i, run: q.k }; this.flAct('nplus:' + q.k); } this.flBump(); if (any && !this.flNear0) this.reframe(450, 'fit'); });
  },
  // the pens (or the space) of the picked group, as derive has them
  flRunOf(D, q) { return D.pens.concat(D.spaces || []).filter((p) => p.lane === q.i && p.run === q.k && p.shape == null); },
  // the front of the picked pens (or their back, when that is what gives way): pulled out they get deeper. Found by trying it on a copy
  flDeepEdge(q) {
    const r = this.flRoom(), g = this.flGeom(), ru = q.ru; if (!r || !g) return null; const ac = q.L.row ? 1 : 0, cu = (p) => (ac ? p.v : p.u);
    if (this.FL.pull && this.flDpV) { const o = this.flDpV, p = this.flRunOf(this.Dv().room[r.id], q)[0]; return p ? { u: cu(p) + o.sg * ru.d / 2, sg: o.sg, d: ru.d, front: o.front } : o; } const key = JSON.stringify(r) + q.i + ':' + q.k + ':' + ru.w + 'x' + ru.d; /* (a size can change in the pen type alone) */ if (this.flDpK === key) return this.flDpV; this.flDpK = key; let e = null;
    try {
      const M = this.M(), t = M.types.find((x) => x.id === ru.type), D = this.Dv().room[r.id], ps = this.flRunOf(D, q), f = ps[0] && (ru.space ? 1 : ps[0].front[ac]); /* (a space has no front: the side that gives way is found all the same) */
      if (f && (ru.space || ps.every((p) => p.front[ac] === f))) {
        const d = JSON.parse(JSON.stringify(M)), res = this.E.applyOps(d, [{ op: 'set_pen_size', room: r.id, lane: q.i, run: q.k, w: t.w, l: t.l + 50, push: true }].concat(this.E.roomOpen(r) ? [] : [{ op: 'fit_walkways', room: r.id, out: true, was: this.flTakes(r), soft: true }]), { mutate: true });
        if (!res.problems.length) {
          const D2 = this.E.derive(d).room[r.id], p2 = D2 && (ru.space ? this.flRunOf(D2, q)[0] : D2.pens.find((p) => p.code === ps[0].code)), at = (D0, p, dp, s) => { const c = cu(p) + s * f * dp / 2; return ac ? [p.u, c] : [c, p.v]; };
          if (p2) { const r2 = d.rooms.find((x) => x.id === r.id), g2 = this.E.roomGeom(r2, this.E.typesMap(d)), w = (rr, gg, uv) => this.E.worldAt(rr, gg, uv[0], uv[1]), move = (s) => { const a = w(r, g, at(D, ps[0], ru.d, s)), b = w(r2, g2, at(D2, p2, ru.d + 50, s)); return Math.hypot(b.x - a.x, b.z - a.z); }, s = move(1) >= move(-1) ? 1 : -1; e = { u: cu(ps[0]) + s * f * ru.d / 2, sg: s * f, d: ru.d, front: s > 0 }; }
        }
      }
    } catch (x) { console.error(x); }
    this.flDpV = e; return e;
  },
  // a ring of the picked group is pulled: ax 'l' its side, the pens get deeper; ax 'w' the end of its last pen, every pen of the group gets that width
  flSizeStart(ev, ax) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), q = this.flPensK(), w = ax === 'w', e = q && !w ? this.flDeepEdge(q) : null; if (!r || !rm || !q || (!w && !e)) return; const letGo = this.flHoldBase(r);
    const at0 = (w && this.flGrW && this.flGrW.i === q.i && this.flGrW.wide) || [], nth = at0.length > 1 ? at0[1] : q.ru.n; // (the ring stands at the end of this pen, counted from the first)
    const g = this.flGeom(), y = this.flPensY(q.ru), W = (x) => { const u = w ? this.flUV(g, q.L, q.L.um, q.ru.v0 + (q.ru.v1 - q.ru.v0) * nth / q.ru.n + x * 100) : this.flUV(g, q.L, e.u + e.sg * x * 100, (q.ru.v0 + q.ru.v1) / 2); return this.flPt(rm, u[0], u[1], y).clone(); }, a = W(0), b = W(1), M = this.M(), R0 = M.rooms.map((x) => JSON.stringify(x)), T0 = JSON.stringify(M.types), ty = M.types.find((x) => x.id === q.ru.type), key = 'fl:' + (w ? 'wide' : 'deep') + ':' + Date.now(), d0 = w ? q.ru.w : e.d; let last = d0, any = false, top = null;
    const per = w ? nth : 1, at = this.flDotLine(a, b);
    // (tidy steps of 10 or 5 cm, as long as the end of the row stays under the pointer with them)
    const p0 = at(0), p1 = at(1), px = Math.hypot(p1.x - p0.x, p1.y - p0.y), step = w ? [10, 5].find((s) => s / 100 * per * px <= 14) || 1 : 10, way = w ? this.flRowWay(q, step * nth, (v) => (d0 + v / nth < 40 ? null : { op: 'set_pen_size', w: d0 + v / nth, l: ty.l })) : (x) => x;
    const put = () => { const ids = []; M.rooms.forEach((x, i) => { if (JSON.stringify(x) === R0[i]) return; ids.push(x.id); Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, JSON.parse(R0[i])); }); M.types.splice(0, M.types.length, ...JSON.parse(T0)); return ids; };
    // (a room with a size of its own: the row ends at its wall)
    const room = () => {
      if (!w || this.E.roomOpen(r)) return 1e9; const out = (cm) => { const d = JSON.parse(JSON.stringify(M)), res = this.E.applyOps(d, [{ op: 'set_pen_size', room: r.id, lane: q.i, run: q.k, w: cm, l: ty.l, push: true }, { op: 'fit_walkways', room: r.id, out: true, was: this.flTakes(r), soft: true }], { mutate: true }); return res.problems.length ? 1e9 : this.flPast(this.E.derive(d).room[r.id]); }, n0 = out(d0); let lo = Math.round(d0), hi = lo + Math.ceil(3000 / q.ru.n); if (out(hi) <= n0) return 1e9;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (out(m) <= n0) lo = m; else hi = m; } return Math.max(Math.round(d0), Math.floor(lo / 5) * 5);
    };
    this.flEdgePull(ev, at, (x) => {
      if (top == null) top = room(); const cm = Math.min(top, Math.max(w ? 40 : 120, this.stepAt(d0 + way(x * 100) / per, last, step))); if (cm === last) return; last = cm; any = true; F.pull = w ? 'wide' : 'deep'; const ids = put(); F.sel = { lane: q.i, run: q.k };
      const did = this.flPenSize(q.k, ax, cm, key), more = [...new Set(ids.concat(M.rooms.filter((z, i) => JSON.stringify(z) !== R0[i]).map((z) => z.id)))].filter((id) => id !== r.id); if (!did) more.push(r.id); if (more.length) this.sync(more); this.dirty = true; this.flBump();
    }, () => { F.pull = ''; if (!any) letGo(); this.flBump(); if (any) { if (!this.flNear0) this.reframe(450, 'fit'); const t0 = JSON.parse(T0).find((x) => x.id === q.ru.type), L1 = F.sel && this.flLane(this.flGeom(), F.sel.lane), r1 = L1 && L1.runs[F.sel.run], t1 = r1 && this.M().types.find((x) => x.id === r1.type), p0 = t0 && (t0.perPen || {})[(t0.uses || [])[0]], p1 = t1 && (t1.perPen || {})[(t1.uses || [])[0]]; if (t0 && p0 === p1) this.flPigsAsk(F.sel.lane, F.sel.run, t0.w * t0.l, p0); } });
  },
  // the walls of the room as they lie on the farm: the two ends of each, and the way it goes when it is pulled out
  // (the walls themselves: pens that stand out past one do not take its ring along)
  flWallBox(r) { const b = this.E.wallBox(r, this.E.roomGeom(r, this.tmap())); return { x0: b.x0 / 100, x1: b.x1 / 100, z0: b.z0 / 100, z1: b.z1 / 100 }; },
  flWallEnds(s) { if (s[0] === 'e') return this.flEdgeEnds(+s.slice(1)); const f = this.flWallBox(this.flRoom()), x = s[0] === 'x', c = f[s]; return { a: x ? [c, f.z0] : [f.x0, c], b: x ? [c, f.z1] : [f.x1, c], out: x ? [s === 'x0' ? -1 : 1, 0] : [0, s === 'z0' ? -1 : 1] }; },
  // a point of the open room on the screen, on top of its walls (y: metres under that)
  flWallScr(x, z, y) { const c = this.renderer.domElement, b = c.getBoundingClientRect(), v = this.wallV || (this.wallV = new this.T.Vector3()), Y = this.Y; this.eyeSees(v.set(x + this.off.x, Y.YF + Y.WC - (y || 0), z + this.off.z)); return { x: (v.x * 0.5 + 0.5) * b.width + b.left, y: (-v.y * 0.5 + 0.5) * b.height + b.top }; },
  // where along a wall its grip lies: near the middle, in the free part of the screen, never on a door
  // (while the wall is pulled the dot keeps the place along it that it was taken at)
  flWallGrip(s) {
    const w = this.flWallEnds(s), len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), bb = this.flEl.getBoundingClientRect(), r0 = this.flRoom(), rm0 = this.flRm(), ds = [].concat(...this.flGeom().doors.map((x, i) => { const p = this.flDoorXZ(rm0, i); if (!p) return []; const a = this.flWallScr(p.x / 100, p.z / 100), f = this.flWallBox(r0), n0 = x.nu != null && this.flOdd(r0) ? [this.flFarm(x.u, x.v), this.flFarm(x.u + x.nu * 100, x.v + x.nv * 100)] : null, out = n0 ? ['', 0, n0[1][0] - n0[0][0], n0[1][1] - n0[0][1]] : [['x0', p.x / 100 - f.x0, -1, 0], ['x1', f.x1 - p.x / 100, 1, 0], ['z0', p.z / 100 - f.z0, 0, -1], ['z1', f.z1 - p.z / 100, 0, 1]].sort((m, n) => m[1] - n[1])[0], b = this.flWallScr(p.x / 100 + out[2] * 3, p.z / 100 + out[3] * 3); return [[a.x - bb.left, a.y - bb.top, 40, 30], [b.x - bb.left, b.y - bb.top, 76, 36]]; })).concat(this.FL.fb ? [this.FL.fb] : []); let best = null;
    const held = /^wall:/.test(this.FL.pull) && this.flWgT, at = this.flWgA = this.flWgA || {}; for (const t of held ? [held] : [0.5, 0.36, 0.64, 0.22, 0.78, 0.1, 0.9]) { const p = this.flWallScr(w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t), q = this.flWallScr(w.a[0] + (w.b[0] - w.a[0]) * t + w.out[0], w.a[1] + (w.b[1] - w.a[1]) * t + w.out[1]), x = p.x - bb.left, y = p.y - bb.top, o = { x: x, y: y, d: { x: q.x - p.x, y: q.y - p.y }, t: t, len: len }; if (held) return o; if (x < 30 || y < 84 || x > bb.width - (this.FL.pk || this.FL.sel ? 384 : 30) || y > bb.height - 30) continue; if (ds.some((e) => Math.abs(e[0] - x) < e[2] && Math.abs(e[1] - y) < e[3])) { best = best || o; continue; } at[s] = t; return o; }
    if (best) at[s] = best.t; return best;
  },
  // is the pointer in the opening of a door, of whichever one? (asked by the place on the nearest wall itself: flDoorSpot looks for a free place and steps aside from the doors)
  flDoorUnder(e, rm) {
    const uv = this.uvAt(e, rm); if (!uv) return false; const g = this.E.roomGeom(rm.r, this.tmap()), cps = this.E.cornersOf(rm.r, g), x = uv[0] * 100, y = uv[1] * 100; let b = null;
    cps.forEach((a, i) => { const c = cps[(i + 1) % cps.length], dx = c[0] - a[0], dy = c[1] - a[1], len = Math.hypot(dx, dy) || 1, o = Math.max(0, Math.min(len, ((x - a[0]) * dx + (y - a[1]) * dy) / len)), d = Math.hypot(x - a[0] - dx / len * o, y - a[1] - dy / len * o); if (!b || d < b.d) b = { i: i, o: o, d: d }; });
    return !!b && g.doors.some((q) => q.wall === b.i && Math.abs(q.offset - b.o) < q.w / 2 + 40);
  },
  // the wall under the pointer (not where a door is in it)
  flWallAt(e) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r || !r.at || !rm || (r.rot || 0) % 90) return null;
    if ((F.sel && (F.pick || F.xw)) || F.add || F.ed || F.np || F.drag || F.gd || F.choice || F.count || (F.pk && (F.pk.dup || !/^(room|walk|door)$/.test(F.pk.k)))) return null;
    let best = null; this.flSides(r).forEach((s) => { const w = this.flWallEnds(s), a = this.flWallScr(w.a[0], w.a[1]), b = this.flWallScr(w.b[0], w.b[1]), dx = b.x - a.x, dy = b.y - a.y, n2 = dx * dx + dy * dy || 1, t = ((e.clientX - a.x) * dx + (e.clientY - a.y) * dy) / n2; if (t < 0.02 || t > 0.98) return; let d = Math.hypot(e.clientX - a.x - dx * t, e.clientY - a.y - dy * t); const f = this.flWallScr(w.a[0], w.a[1], this.Y.WC), h = Math.hypot(f.x - a.x, f.y - a.y); /* (its face counts too, down to the floor) */ if (h > 1) { const k = ((e.clientX - a.x) * dy - (e.clientY - a.y) * dx) / ((f.x - a.x) * dy - (f.y - a.y) * dx || 1); if (k > 0 && k < 1) d = 0; } if (d < (F.sel ? 6 : 9) && (!best || d < best.d)) best = { s: s, d: d }; });
    if (!best || this.flDoorUnder(e, rm)) return null;
    const w = this.flWallEnds(best.s), a = this.flWallScr(w.a[0], w.a[1]), q = this.flWallScr(w.a[0] + w.out[0], w.a[1] + w.out[1]); return { s: best.s, cur: this.flGripCur({ x: q.x - a.x, y: q.y - a.y }) };
  },
  // a dot that is only clicked, not pulled, changes nothing: what was fixed for the pull (the size of the room, the place of its door) is let go again
  flHoldBase(r) { const F = this.FL, was = JSON.stringify(r), b0 = F.based; if (F.based !== r.id) { F.based = r.id; this.flEnsureBase(); } this.flDoorPin(r); this.flHeld = true; return () => { this.flHeld = false; if (JSON.stringify(r) === was) return; Object.keys(r).forEach((k) => delete r[k]); Object.assign(r, JSON.parse(was)); F.based = b0; this.sync([r.id]); this.dirty = true; }; },
  // a wall is pulled: only that wall moves. It stops where the pens would no longer fit, and a room in its way makes way
  flWallStart(ev, s) {
    const F = this.FL, r = this.flRoom(), g0 = this.flGeom(); if (!r || !g0) return; const letGo = this.flHoldBase(r); let did = false, grew = ''; this.flWgT = (this.flWgA || {})[s];
    const w = this.flWallEnds(s), a = w.a, o = w.out, m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], sz = this.flSize(r), ax = (s[0] === 'x') !== (Math.round((r.rot || 0) / 90) % 2 !== 0) ? 'w' : 'l', M = this.M(), all = M.rooms.concat(M.zones, M.sections), snap = all.map((q) => JSON.stringify(q)), key = 'fl:wall:' + r.id + ':' + Date.now(); let last = 0; void a;
    // (one wall of a room that is no rectangle: it catches on the line of the others)
    const odd = s[0] === 'e', wi = +s.slice(1), o0 = odd ? r.outline.map((p) => p.slice()) : null, lines = odd ? this.flEdgeLines(o0, wi).concat(0) : [];
    const put = () => { const ch = []; all.forEach((q, i) => { if (JSON.stringify(q) === snap[i]) return; ch.push(q.id); Object.keys(q).forEach((k) => delete q[k]); Object.assign(q, JSON.parse(snap[i])); }); return ch; };
    const past = () => this.flPast(this.Dv().room[r.id]), past0 = past();
    const go = (cm) => { const ch = put(); grew = ''; if (!cm) { this.bump(); return ch; } const t = odd ? this.E.moveWall(o0, wi, cm) : null; if (odd && !t) return null; const res = this.flRaw(odd ? { op: 'set_outline', room: r.id, outline: t, clear: true, push: true } : { op: 'set_room_size', room: r.id, w: sz.W + (ax === 'w' ? cm : 0), l: sz.L + (ax === 'l' ? cm : 0), side: s, clear: true, push: true }); grew = this.flTold(res); return res.problems.length || past() > past0 ? null : ch; };
    this.flEdgePull(ev, (x) => this.flWallScr(m[0] + o[0] * x, m[1] + o[1] * x), (x) => {
      let cm = odd ? this.E.catchOn(this.stepAt(x * 100, last, 10), lines, 15) : Math.max(this.stepAt(x * 100, last, 10), 60 - (ax === 'w' ? sz.W : sz.L)); if (cm === last) return; did = true; this.flMsgOld();
      this.say('Change the room size', key); let ok = go(cm), lo = last, hi = cm; if (!ok) { while (Math.abs(hi - lo) > 10) { const c = Math.round((lo + hi) / 20) * 10; if (c === lo || c === hi) break; if (go(c)) lo = c; else hi = c; } cm = lo; ok = go(cm) || []; }
      last = cm; F.pull = 'wall:' + (odd ? this.flEdgeAt(m[0] + o[0] * cm / 100, m[1] + o[1] * cm / 100, o) : s); const ids = new Set(ok); M.rooms.forEach((q, i) => { if (JSON.stringify(q) !== snap[i]) ids.add(q.id); }); ids.add(r.id); this.sync([...ids]); this.dirty = true; this.flBump();
    }, (moved, gone) => { F.pull = ''; if (!did) letGo(); if (moved && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); if (moved && grew) this.flMsg(grew, true); if (!moved && !gone && !(F.pk && F.pk.k === 'room')) { F.rmIn = null; this.flPick({ k: 'room' }); } this.flBump(); /* (a wall that went under the bar or off the screen comes back into sight) */ if (moved && this.flIn0 && !this.flAllIn()) this.reframe(450, 'fit'); });
  },
  // the edge of a walkway that moves when its width changes: found by trying it on a copy (a lane, the lane beside it, or the wall)
  flWalkEdge(pk) {
    const r = this.flRoom(), g = this.flGeom(), w = pk && pk.k === 'walk' && pk.run == null && this.flWalkOf(g, pk); if (!w) return null;
    const key = JSON.stringify(r) + JSON.stringify(pk); if (this.flWeK === key) return this.flWeV; this.flWeK = key; const sd = pk.side, h = sd === 'left' || sd === 'right', q = w.q; let e = null;
    try { const d = JSON.parse(JSON.stringify(this.M())), res = this.E.applyOps(d, [].concat(this.flWalkOp(g, pk, w.cm + 20)).map((o) => Object.assign({ push: true }, o)), { mutate: true }); /* (the rooms beside it make way, as they do when it is pulled) */ if (!res.problems.length) { const g2 = this.E.roomGeom(d.rooms.find((x) => x.id === r.id), this.E.typesMap(d)), k = pk.lane - g.lanes.length, A = k < 0 ? g.lanes[pk.lane] : g.ends[k], B = k < 0 ? g2.lanes[pk.lane] : g2.ends[k], dd = h ? B.x0 - A.x0 : k < 0 ? (B.voff || 0) + g2.v0 - (A.voff || 0) - g.v0 : B.v0 - A.v0, hold = this.FL.pull === 'walk' && this.flWeV, mine = hold ? hold.mine : Math.abs(dd) > 2, low = sd === 'left' || sd === 'front' || (sd === 'lanes' && A.at !== 'door') /* (the walkway lies before the lane) */, i0 = h ? 0 : 2, sg = hold ? hold.sg : mine ? Math.sign(dd) : low ? -1 : 1, near = q[low ? i0 + 1 : i0], far = q[low ? i0 : i0 + 1]; e = { h: h, mine: mine, low: low, at: mine ? near : far, sg: sg, m: h ? [q[2], q[3]] : [q[0], q[1]] }; } } catch (x) { console.error(x); }
    this.flWeV = e; return e;
  },
  flWalkEdgeP(e, x, t) { const rm = this.flRm(), c = e.m[0] + (e.m[1] - e.m[0]) * (t == null ? 0.5 : t), v = e.at + e.sg * x * 100; return e.h ? this.flScr(rm, v, c) : this.flScr(rm, c, v); },
  flWalkStart(ev) {
    const F = this.FL, pk = F.pk, e = this.flWalkEdge(pk), g0 = this.flGeom(), rm = this.flRm(), w = e && this.flWalkOf(g0, pk); if (!w) return; const r = this.flRoom(), s0 = this.flSize(r), max = this.flWalkMax(pk, w.cm), lo = Math.min(40, w.cm), k = pk.lane - g0.lanes.length, d = e.low ? 100 : -100; let last = w.cm, want = w.cm; this.flWwT = Date.now();
    const P = (x) => { const c = e.m[0] + (e.m[1] - e.m[0]) * (this.flWkT || 0.5), v = e.at + e.sg * x; return e.h ? this.flPt(rm, v, c) : this.flPt(rm, c, v); }, way = this.flDotWay(10, (v) => (w.cm + v < lo ? null : [].concat(this.flWalkOp(g0, pk, w.cm + v))), (g) => { const q = k < 0 ? g.lanes[pk.lane] : g.ends[k]; return e.h ? [e.low ? q.x0 : q.x1, 0, d, 0] : [0, k < 0 ? g.v0 + (q.voff || 0) : q.v0, 0, d]; }, true);
    this.flEdgePull(ev, this.flDotLine(P(0), P(100)), (x) => { want = this.stepAt(w.cm + way(x * 100), want, 10); want = want < 40 ? lo : want; const cm = Math.min(max, want); if (cm === last) return; last = cm; F.pull = 'walk'; F.pk = pk; this.flWalkSet(cm); }, () => {
      F.pull = ''; this.flBump(); if (last !== w.cm && !this.flNear0) this.reframe(450, 'fit'); if (want < max + 20) return;
      // (it was pulled further than the room has space: the room can be made wider for it)
      const h = e.h, more = (h ? s0.W : s0.L) + want - max, ch = (a) => String(Math.round(a / 10) / 10) + ' m'; this.flMsg('The room is ' + ch(h ? s0.W : s0.L) + (h ? ' wide' : ' long'), true); F.msgAct = { tx: 'Make it ' + ch(more), go: () => { F.pk = pk; this.flWalkSet(want); } }; this.flBump();
    });
  },
  // a room with a set size keeps it while a walkway is pulled: how wide the walkway gets on a copy, and the widest it can get without a bigger room
  flWalkTry(pk, cm) { const r = this.flRoom(), d = JSON.parse(JSON.stringify(this.M())); this.E.applyOps(d, [].concat(this.flWalkOp(this.flGeom(), pk, cm)).map((o) => Object.assign({ push: true }, o)), { mutate: true }); const w = this.flWalkOf(this.E.roomGeom(d.rooms.find((x) => x.id === r.id), this.E.typesMap(d)), pk, true); return w ? w.cm : 0; },
  flWalkMax(pk, cm) {
    const r = this.flRoom(); if (pk.run != null || this.E.roomOpen(r) || !(r.outline && r.outline.length === 4)) return 1e9; const ok = (c) => { try { return this.flWalkTry(pk, c) >= c - 5; } catch (x) { return false; } };
    let lo = cm, hi = cm + 1600; if (ok(hi)) return hi; while (hi - lo > 10) { const c = Math.round((lo + hi) / 20) * 10; if (c === lo || c === hi) break; if (ok(c)) lo = c; else hi = c; } return lo;
  },
  // a lane that stands behind others (a row across the room, a lane in line after another), dragged: how far it can go to what stands before it (lo) and to
  // what stands behind it (hi), the changes that put it 'by' cm further, and whether it is there now with everything else where it was
  flBehindGo(g, i) {
    const r = this.flRoom(), n = g.lanes.length, open = this.E.roomOpen(r), rows = g.ends, walk = (lane, side, to) => ({ op: 'set_walkway', room: r.id, lane: lane, side: side, to: Math.max(0, Math.round(to)) });
    const wall = (u0, u1, v) => (open ? g.L : this.flFar(g, u0, u1, v)), at = (q) => q.lanes.map((l) => q.v0 + (l.voff || 0)).concat(q.ends.map((e) => e.v0)), at0 = at(g), a = r.aisle && r.aisle.back, back = !open && typeof a === 'number' && (r.aisle.auto || {}).back !== a ? a : null;
    const gap = (e) => { const v = r.ends[e.k].gap; return typeof v === 'number' ? v : 15; }; // (15: what a row has that nobody gave a walkway, END_GAP in the engine)
    // (what gets narrower is said first: in a room with a set size the other walkways give way at every step)
    // (and the walkways that do not change are held as wide as they are, or they would share in what the wall behind loses)
    const top = g.lanes.filter((l) => !l.inline).sort((x, y) => (x.voff || 0) - (y.voff || 0))[0], dr = rows.find((e) => e.at === 'door'), hold = open || r.outline.length !== 4 ? [] : (dr ? [walk(dr.i, 'front', g.FRONT)] : top ? [walk(top.i, 'front', g.FRONT)] : []).concat(rows.filter((e) => e.i !== i).map((e) => walk(e.i, 'lanes', gap(e))));
    const both = (more, less) => (t) => { const q = [more(t)].concat(less ? less(t) : []); return hold.concat(t > 0 ? q.reverse() : q); }, ok = (t) => at(this.flGeom()).every((v, k) => Math.abs(v - at0[k] - (k === i ? t : 0)) < 3);
    if (i < n) { const me = g.lanes[i], nm = me.name, L = this.flLane(g, i), k = r.lanes.findIndex((l) => l.inline && l.inline.of === nm), next = g.lanes[k], lo = r.lanes[i].inline.gap, end = Math.min(wall(me.x0, me.x1, L.s), ...rows.map((e) => e.v0)); return { lo: typeof lo === 'number' ? lo : 120, hi: Math.max(0, (next ? g.v0 + next.voff : end) - L.end), ok: ok, ops: both((t) => walk(i, 'front', (typeof lo === 'number' ? lo : 120) + t), next ? (t) => walk(k, 'front', g.v0 + next.voff - L.end - t) : null) }; }
    const me = rows[i - n], line = rows.filter((e) => e.at === me.at).sort((x, y) => x.v0 - y.v0), p = line.indexOf(me), A = line[p - 1], B = line[p + 1], end = me.v0 + me.depth, u = [g.rev ? g.dW - me.u0 - me.len : me.u0, g.rev ? g.dW - me.u0 : me.u0 + me.len];
    if (me.at === 'door') { const lo = A ? me.v0 - A.v0 - A.depth : g.FRONT, hi = B ? B.v0 - end : n ? g.v0 - end : 0; return { lo: n ? lo : 0, hi: hi, ok: (t) => ok(t), ops: both((t) => (A ? walk(A.i, 'lanes', lo + t) : walk(i, 'front', lo + t)), (t) => walk(i, 'lanes', hi - t)) }; }
    if (!n && !A) return { lo: 0, hi: 0, ok: ok, ops: () => [] };
    const lo = gap(me), hi = Math.max(0, (B ? B.v0 : wall(u[0], u[1], me.v0)) - end);
    return { lo: lo, hi: hi, ok: ok, ops: both((t) => walk(i, 'lanes', lo + t), B ? (t) => walk(B.i, 'lanes', hi - t) : back != null ? (t) => ({ op: 'set_walkway', room: r.id, lane: i, side: 'back', to: Math.max(0, Math.round(hi - t)) }) : null) };
  },
  // the free floor behind a lane that ends before the longest one: up to the wall, or the lane across the room there, with the walkway in front of it (a lane in line after it goes along)
  flFloorPast(g, i) { const L = g.lanes.filter((x) => x.root === g.lanes[i].root).map((x) => this.flLane(g, x.i)).sort((a, b) => b.end - a.end)[0], p = this.flRowPast(g, L); return Math.max(0, Math.round(Math.min(this.flFit(g, L.ln.i), p ? p.v0 - p.gap - L.end : 1e9))); },
  // a lane's letter (and, once it is picked, its pens, when they are all of one group: a group of many goes along its lane): pressed and dragged it moves the lane, sideways or along the room; just clicked it picks the lane (the hit area is wider than the circle)
  // sp: a space that is alone in its lane, pressed beside one of its rings (flSpaceGrab)
  flLaneDown(e, sp) {
    if (!this.flowOn() || e.button !== 0 || (this.FL && (this.FL.ed || this.FL.add === 'door' || this.FL.add === 'dev'))) return; // (in the pen editor the room's letters are out of sight: they take no press)
    if (!sp && this.flEl && this.flEl.contains(e.target)) return;
    // (only a press on the map or on a name on it: the zoom buttons may lie over a letter)
    if (!sp && e.target !== (this.renderer && this.renderer.domElement) && !(this.labelsEl && this.labelsEl.contains(e.target))) return;
    // (a press on another name, such as a door's or a device's, is for that one, however near the letter is)
    if ([...this.labels.values()].some((x) => x.kind !== 'lane' && x.el && x.el.contains(e.target))) return;
    const u = this.ui(), px = e.clientX, py = e.clientY; let L = sp ? { lane: sp.lane } : null, bd = sp ? 0 : 1e9;
    if (!sp) this.labels.forEach((x) => { if (x.kind !== 'lane' || !x.el || x.roomId !== u.roomId || x.el.style.display === 'none') return; const b = x.el.getBoundingClientRect(); if (!b.width) return; if (px >= b.left - 24 && px <= b.right + 24 && py >= b.top - 24 && py <= b.bottom + 24) { const d = Math.hypot(px - (b.left + b.right) / 2, py - (b.top + b.bottom) / 2); if (d < bd) { bd = d; L = x; } } });
    if (L && bd > 20 && !(L.el && L.el.contains(e.target)) && ((this.FL && this.FL.hov) || this.flSpaceHit(e))) L = null; // (beside a letter, on a space or on a walkway that is lit: that is meant)
    if (!L && this.FL && this.FL.sel && !this.FL.pick && !this.FL.add && e.target === (this.renderer && this.renderer.domElement)) {
      const g1 = this.flGeom(), r1 = this.flRm(), L1 = g1 && r1 && this.flLane(g1, this.FL.sel.lane), b1 = this.flEl && this.flEl.getBoundingClientRect();
      if (L1 && L1.runs.length < 2 && b1) { const P = this.flBand(r1, g1, L1, L1.s, Math.max(L1.end, L1.s + 300), 18); let inn = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const A = P[a], B = P[b], x = px - b1.left, y = py - b1.top; if ((A.y > y) !== (B.y > y) && x < (B.x - A.x) * (y - A.y) / (B.y - A.y) + A.x) inn = !inn; } if (inn) { L = { lane: this.FL.sel.lane }; bd = 0; } }
    }
    let pen0 = null;
    if (!L && this.FL && !this.FL.pick && !this.FL.add && !this.dvPicked() && !this.FL.np && !this.FL.count && !e.altKey && e.target === (this.renderer && this.renderer.domElement)) {
      const p = this.flPenHit(e) || this.flSpaceHit(e), g1 = p && (p.end == null || p.space) && this.flGeom(), L1 = g1 && !(this.FL.sel && this.FL.sel.lane === p.lane) && this.flLane(g1, p.lane); if (L1 && L1.runs.length === 1 && (L1.row || this.flPullable(L1))) { L = { lane: p.lane }; bd = 0; pen0 = p; }
    }
    if (!L) return;
    // the wide hit area round a letter never takes a click that is on a pen (or its number): that picks the pen's run
    // (and past the letter itself never one that is on a door)
    if (L.el && this.doorAt) { const b = L.el.getBoundingClientRect(); if ((px < b.left || px > b.right || py < b.top || py > b.bottom) && this.doorAt(e) != null) { if (!L.el.contains(e.target)) return; e.stopPropagation(); this.flDoorDown({ rm: this.flRm(), door: this.doorAt(e) }, e); return; } }
    if (bd > 20) { const rm0 = this.flRm(), r0 = this.flRoom(), dv0 = r0 && this.Dv().room[r0.id], bb = this.flEl.getBoundingClientRect(); if (rm0 && dv0 && (dv0.pens || []).some((p) => { if (p.lane == null || p.shape != null) return false; const q = this.flScr(rm0, p.u, p.v, 0.4); return Math.hypot(q.x + bb.left - px, q.y + bb.top - py) < 17; })) return; }
    e.stopPropagation();
    const F = this.FL, g = this.flGeom(), rm = this.flRm(); if (!g || !rm) return;
    const Ln = this.flLane(g, L.lane); if (!Ln) return; this.flFinger(e);
    const sc = this.flScale(rm, Ln.um, Ln.s), ax = { x: sc.ux / 100, y: sc.uy / 100 }, n2 = ax.x * ax.x + ax.y * ax.y;
    const at0 = this.uvAt({ clientX: e.clientX, clientY: e.clientY }, rm);
    // along the room: as far as there is ground before and behind it
    const w0 = this.flWalks(g, L.lane), go = Ln.row || Ln.ln.inline ? this.flBehindGo(g, L.lane) : null, f0 = go ? { cm: go.lo } : w0.find((x) => x.side === 'front'), b0 = go ? { cm: go.hi } : w0.find((x) => x.side === 'back') || (Ln.runs.length ? { cm: this.flFloorPast(g, L.lane) } : null), det = sc.ux * sc.vy - sc.uy * sc.vx, can = f0 && b0 && Math.abs(det) > 1; let along = 0, lock = '', stU = 0, stV = 0;
    const x0 = e.clientX, y0 = e.clientY; let held = false, went0 = '', off0 = 0, lay0 = null, over = '', moved = false, fresh = false, applied = 0, key = 'fl:mv:' + L.lane + ':' + Date.now();
    const r = this.flRoom(), laneI = L.lane;
    const near = () => { const g2 = this.flGeom(), me = g2.lanes[laneI]; if (!me) return {}; const col = me.inline ? g2.lanes[me.root] : me, cs = g2.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cs.indexOf(col); const l = cs[p - 1], rr = cs[p + 1]; return { left: l ? Math.round(col.x0 - l.x1) : null, leftName: l ? l.name : '', right: rr ? Math.round(rr.x0 - col.x1) : null, rightName: rr ? rr.name : '' }; };
    const mv = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!moved) { moved = true; lay0 = this.flLay0(r); this.shield(Ln.row ? this.flRowCur(Ln) : 'grabbing'); if (!(F.sel && F.sel.lane === laneI)) { fresh = true; this.flPickQuiet({ lane: laneI, run: pen0 ? pen0.run : this.flOnlySpace(Ln) ? 0 : null }); } }
      const px = ev.clientX - x0, py = ev.clientY - y0; let by = Math.round(((px * ax.x + py * ax.y) / (n2 || 1)) / 10) * 10, al = 0;
      if (can) {
        // it keeps to the way it set off in, until it is taken a metre the other way too
        const at1 = this.uvAt(ev, rm); let du = 100 * (px * sc.vy - py * sc.vx) / det, dv = 100 * (py * sc.ux - px * sc.uy) / det;
        // (measured on the floor itself: a metre at the far end is fewer pixels than one near by)
        if (at0 && at1) { du = 100 * (at1[0] - at0[0]); dv = (rm.gm.vflip ? -100 : 100) * (at1[1] - at0[1]); }
        if (!lock) lock = Math.abs(du) >= Math.abs(dv) ? 'u' : 'v'; if (Math.abs(lock === 'u' ? dv : du) > 100) lock = 'uv'; if (Ln.row) lock = 'v'; // (a row across the room goes nearer or further only)
        by = lock === 'v' ? 0 : (stU = this.stepAt(du, stU, 10)); al = lock === 'u' ? 0 : Math.max(-f0.cm, Math.min(b0.cm, stV = this.stepAt(dv, stV, 10)));
      }
      if (Ln.row) by = 0; const d = by - applied;
      if (!d && al === along) return;
      const hold = !held && [this.FL.based, JSON.stringify({ base: r.base, doors: r.doors, door: r.door })]; if (!this.FL.based) { this.FL.based = r.id; this.flEnsureBase(); } if (!held) { held = true; this.flDoorPin(r); off0 = this.flDoorAway(r); }
      this.say('Move ' + this.rowWord(r, laneI), key);
      let went = false; if (d) { const res = this.flRaw({ op: 'move_lane', room: r.id, lane: laneI, by: d }); if (!res.problems.length && res.info) { applied += res.info.by; went = true; } /* (else it is against a wall: it stays where it is) */ }
      if (go) { const was = along; for (let t = al, k = 0; k < 7 && Math.abs(t - along) >= 10; k++, t = along + Math.round((t - along) / 20) * 10) if (!this.flRaw(go.ops(t)).problems.length && go.ok(t)) { along = t; break; } if (along !== was) went = true; else if (al !== along) this.flRaw(go.ops(along)); }
      else if (al !== along && !this.flRaw({ op: 'set_walkway', room: r.id, lane: laneI, side: 'front', to: f0.cm + al }).problems.length) { along = al; went = true; }
      // (it stands against a wall and did not move: nothing of the room is written down either)
      if (!went && hold) { held = false; this.FL.based = hold[0]; const w = JSON.parse(hold[1]); ['base', 'doors', 'door'].forEach((k) => { if (w[k] === undefined) delete r[k]; else r[k] = w[k]; }); this.bump(); this.hlbl = ''; }
      if (!went) return;
      this.sync([r.id]);
      F.mv = Object.assign({ lane: laneI }, near()); this.flSig = ''; this.dirty = true; this.flBump(); const t = this.flDoorWent(r, off0); if (t !== went0) { went0 = t; if (t) this.flMsg(t); else { F.msg = ''; this.flBump(); } }
    };
    const up = (ev) => {
      document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); if (!moved && ev.type === 'pointercancel') return;
      this.flNoPick = performance.now(); this.flLaneT = performance.now();
      F.mv = null; if (moved) { this.unshield(); F.mvd = { room: r.id, lane: laneI }; }
      if (!moved) { if (!(F.sel && F.sel.lane === laneI)) this.flSelect({ lane: laneI, run: pen0 ? pen0.run : this.flOnlySpace(Ln) ? 0 : null }); else { const p = bd ? null : this.flPenHit(e); if (p && p.lane === laneI) this.flPenClick(p); } } else {
        over = this.flLay1(lay0, 'Move ' + this.rowWord(r, laneI), key); if (over) this.flMsg(over, true); else if (went0) this.flMsg(went0); this.flBump(); if (fresh) this.reframe(650, 'sel');
      }
    };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  },
  // ----- paint the overlay -----
  // the parts of the overlay that did not change stay as they are: while the view moves only its labels are drawn again, not the bar and the card
  flPatch(el, html) {
    const plain = (n) => (n.nodeType === 1 ? n.outerHTML.replace(/animation-delay:\s*[^;"]*/g, '') : n.textContent || ''), t = document.createElement('template'); t.innerHTML = html;
    const old = Array.from(el.childNodes).map((n) => ({ n: n, h: plain(n) })), nu = Array.from(t.content.childNodes).map((n) => { const h = plain(n), i = old.findIndex((o) => !o.used && o.h === h); if (i < 0) return n; old[i].used = true; return old[i].n; });
    old.forEach((o) => { if (!o.used) o.n.remove(); });
    // (a field that stays shows what is stored, as a new one would)
    old.forEach((o) => { if (o.used && o.n.querySelectorAll) o.n.querySelectorAll('input').forEach((i) => { const v = i.getAttribute('value') || ''; if (i.value !== v) i.value = v; delete i._done; delete i._auto; delete i._again; }); });
    let at = el.firstChild; nu.forEach((n) => { if (n === at) at = at.nextSibling; else el.insertBefore(n, at); });
  },
  // before the picture is drawn: a room that was just built again has its models back, and the rooms around it stay faint
  // a finger stays with what it touched: the room that is dragged is drawn anew, its letter with it, so the page holds the finger instead
  flFinger(ev) { if (ev.pointerType && ev.pointerType !== 'mouse') try { document.body.setPointerCapture(ev.pointerId); } catch (e) { /* the finger is up already */ } },
  flPulls() { const F = this.FL; return !!F && (!!F.pull || !!(F.mv && !F.mv.held) || !!(F.gd && F.gd.on) || !!F.gap); },
  flowPre() { if (!this.FL || !this.kit2 || this.flE) return; const d = this.flDt, rm = this.flRm(); if (d && rm && d.rm !== rm && d.rm.id === rm.id) this.flDetail(); if (this.flFd) this.flFade(true); },
  // what is picked is there: a group that went with something else that was pressed (Remove it, pens that joined another group) leaves its lane picked, a lane that went leaves nothing
  flSelLive() {
    const F = this.FL, s = F.sel; if (!s || F.ed || F.np || F.drag || this.flPulls()) return; const g = this.flGeom(), L = g && this.flLane(g, s.lane); if (!g) return;
    if (!L) { F.sel = null; F.pick = null; F.zoom = false; } else if (s.run != null && !L.runs[s.run]) { F.sel = { lane: s.lane, run: null }; F.fresh = null; if (F.pick && F.pick.swap != null) F.pick = null; }
  },
  flowTick() {
    if (!this.flEnsure()) return;
    if (!this.FL) this.FL = this.flNew();
    if (this.hist && !this.flPulls()) this.flPast0 = this.hist.past.length;
    if (this.flGhTick) this.flGhTick();
    if (this.flHovBind) this.flHovBind();
    if (this.flEdGhTick) this.flEdGhTick();
    // every room is built once in the edit look, so an untouched room looks the same before and after any edit
    if (this.flEd() && !this.flAll && this.rooms && this.rooms.length) { this.flAll = true; this.sync('all'); this.dirty = true; }
    const F = this.FL, el = this.flEl, cam = this.cam;
    if (!this.flTh) this.flThumbs();
    if (!this.kit2 && this.T) { try { this.kit2 = PEN_KIT.PenKit(this.T); } catch (e) { /* ignore */ } }
    if (!this.flE) this.flDetail();
    this.flFade(true);
    this.flEdHold();
    if (this.flE && this.flEdWalls()) this.dirty = true;
    const sig = [F.rev, this.W, this.H, Math.round(cam.tx * 50), Math.round(cam.tz * 50), Math.round(cam.dist * 50), Math.round(cam.yaw * 500), Math.round(cam.pitch * 500), this.hist ? this.hist.cur.length : 0, this.hist ? this.hist.past.length + ':' + this.hist.future.length : '', F.mv ? F.mv.by : '', F.gap ? F.gap.cm : '', F.sel && F.sel.run != null ? Math.round((this.flDtK || 0) * 12) : ''].join('|');
    if (sig === this.flSig && el.style.display !== 'none') return;
    if (this.flHeld && performance.now() - this.flHeld < 1500) return;
    // (nor while a character is put together from several keys: a field that is drawn anew breaks it off, and the letters typed so far stay in it. The end of it draws)
    if (this.flComp && this.flComp === document.activeElement) return;
    this.flSelLive();
    this.flSig = sig; el.style.display = ''; this.dirty = true; // (one more picture: the names make way for the cards as they are now)
    const ae = document.activeElement, keep = ae && el.contains(ae) && ae.getAttribute && ae.getAttribute('data-fl-in') ? { k: ae.getAttribute('data-fl-in'), v: ae.value, s: ae.selectionStart, e: ae.selectionEnd, auto: ae._auto, again: ae._again } : null, cur = keep ? null : this.keyCur(el);
    const sc0 = el.querySelector('[data-scroll]'), sTop = sc0 ? sc0.scrollTop : (this.flScrollTop || 0), sKey = sc0 ? sc0.getAttribute('data-scroll') : '';
    if (F.hold && F.hold.kind === 'drag' && !F.drag) F.drag = { pre: PEN_KIT.PRESETS.find((p) => p.id === F.hold.pre), x: this.W * 0.4, y: this.H * 0.5, x0: 0, y0: 0, on: true, over: null };
    this.flUnderS = ''; const html = this.flHtml(); this.flUnder(this.flUnderS);
    this.flRebuilding = true; this.flPatch(el, html); this.flRebuilding = false;
    // the card's scroll stays put while it is the same card (a count changed, a group added); another card opens at its top
    const sc1 = el.querySelector('[data-scroll]'); if (sc1) { const k1 = sc1.getAttribute('data-scroll'); if (sKey === 'e' && k1 !== 'e') this.flListTop = sTop; if (k1 === sKey) { if (sc1.scrollTop !== sTop) sc1.scrollTop = sTop; } else if (k1 === 'e' && /^e./.test(sKey)) sc1.scrollTop = this.flListTop || 0; /* (Back from a part: the pen's list of parts as it was left) */ if (!sc1._sc) { sc1._sc = true; sc1.addEventListener('scroll', () => { this.flScrollTop = sc1.scrollTop; }); } }
    if (F.hold && F.hold.kind === 'drag' && F.tg.length) { const t = F.tg[0], c = t.poly ? this.flBBox(t.poly) : null, cx = c ? (c.x0 + c.x1) / 2 : t.x, cy = c ? (c.y0 + c.y1) / 2 : t.y, b0 = el.getBoundingClientRect(); F.drag.x = cx + b0.left; F.drag.y = cy + b0.top; el.querySelectorAll('[data-tgt]').forEach((n) => this.flHot(n, n.getAttribute('data-tgt') === t.key)); }
    if (F.focusReq) {
      const ta = this.flTa;       const i = el.querySelector('[data-fl-in="' + F.focusReq + '"]');
      if (i) { this.flRestoring = true; this.flInWas = null; i.focus(); i.select(); i._auto = true; this.flRestoring = false; const q = F.focusReq, v0 = i.value; setTimeout(() => { const j = el.querySelector('[data-fl-in="' + q + '"]'); if (j && document.activeElement === j && j.value === v0) { j.select(); } }, 30); /* (someone who types at once keeps the first letters) */ F.focusReq = '';
        if (ta && ta.s && performance.now() < ta.until) { i._auto = false; i.value = ta.s; i.dispatchEvent(new Event('input', { bubbles: true })); try { i.setSelectionRange(ta.s.length, ta.s.length); } catch (x) { /* a number field has none */ } } this.flTa = null; }
    } else if (keep) {
      const i = el.querySelector('[data-fl-in="' + keep.k + '"]');
      if (i) { this.flRestoring = true; i.focus(); i.value = keep.v; try { i.setSelectionRange(keep.s, keep.e); } catch (x) { /* ignore */ } i._auto = !!keep.auto; i._again = !!keep.again; this.flRestoring = false; }
    } else if (cur) this.keyPut(el, cur);
    if (F.drag && F.drag.on) { const gh = el.querySelector('[data-ghost]'), b = el.getBoundingClientRect(); if (gh) gh.style.transform = 'translate(' + Math.round(F.drag.x - b.left - 40) + 'px,' + Math.round(F.drag.y - b.top - 32) + 'px)'; }
  },
  // what lies under the numbers of the pens, not over them: the frame round the picked group
  flUnder(s) {
    if (!this.labelsEl || (!s && !this.flUnderEl)) return;
    if (!this.flUnderEl || !this.flUnderEl.isConnected) { const el = this.flUnderEl = document.createElement('div'); el.setAttribute('data-noreserve', '1'); el.style.cssText = 'position:absolute; inset:0; pointer-events:none'; this.labelsEl.parentNode.insertBefore(el, this.labelsEl); el._s = ''; }
    if (this.flUnderEl._s !== s) { this.flUnderEl._s = s; this.flUnderEl.innerHTML = s ? '<svg width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; overflow:visible" aria-hidden="true">' + s + '</svg>' : ''; }
  },
  flowHide() { this.flUnder(''); if (this.flSnHide) this.flSnHide(); if (this.flEl) { this.flEl.style.display = 'none'; this.flSig = ''; } if (this.flDt) this.flDetailClear(); if (this.flFd) this.flFade(false); },
  flHtml() {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), u = this.ui();
    if (!r || !rm) return '';
    if (F.ed) return this.flEdHtml();
    const g = this.flGeom(), dv = this.Dv().room[r.id], K = OVH.K, WB = this.W - 376;
    const ink = '#20291F', mut = '#657060', line = '#DFE4D8', tint = '#F6F7F1', hl = '#6F8F78';
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const btn = (a, inner, o) => '<button type="button" data-fl="' + a + '"' + (o && o.aria ? ' aria-label="' + o.aria + '"' : '') + (o && o.tip ? ' title="' + o.tip + '"' : '') + (o && o.keep ? ' data-keep="1" tabindex="-1" onmousedown="event.preventDefault()"' : '') + ' style="pointer-events:auto; display:inline-flex; align-items:center; justify-content:' + ((o && o.just) || 'center') + '; gap:' + ((o && o.gap) || 7) + 'px; height:' + ((o && o.h) || 44) + 'px; ' + (o && o.full ? 'width:100%; ' : o && o.grow ? 'flex:1 1 0; ' : o && o.pin ? 'flex:none; ' : '') + 'min-width:' + ((o && o.w) || 44) + 'px; padding:' + ((o && o.pad) || '0 12px') + '; border:0; border-radius:12px; background:' + (o && o.on ? '#EEF0EA; box-shadow:inset 0 0 0 1.5px #20291F' : (o && o.bg) || 'transparent') + '; color:' + ((o && o.color) || ink) + '; font:inherit; font-size:14px; font-weight:' + ((o && o.fw) || 500) + '; cursor:pointer; white-space:nowrap">' + inner + '</button>';
    const ico = (d, s) => '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const card = (st, inner) => '<div data-rsv="1" style="position:absolute; pointer-events:auto; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); ' + st + '">' + inner + '</div>';
    const IC = { back: 'M15 5l-7 7 7 7', copy: 'M9 9h11v11H9z M5 15H4V4h11v1', undo: 'M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13', plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14', trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', pen: 'M4 20h4L19 9l-4-4L4 16v4Z', turn: 'M4 12a8 8 0 1 0 2.4-5.7 M4 4v4.5h4.5', lane: 'M5 4v16 M19 4v16 M12 6v3 M12 11v3 M12 16v3', farm: 'M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6', size: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5', check: 'M5 12.5l4.5 4.5L19 7.5', close: 'M6 6l12 12 M18 6L6 18', grip: 'M8 9l4-4 4 4 M8 15l4 4 4-4', gripH: 'M9 8l-4 4 4 4 M15 8l4 4-4 4' };
    const hs = this.hist, canU = hs && hs.past.length, canR = hs && hs.future.length;
    const out = [], sv = [];
    const szz = this.flSize(r, g), fm = (v) => String(Math.round(v) % 10 === 5 ? Math.round(v) / 100 : Math.round(v / 10) / 10), open = this.E.roomOpen(r), sizeTxt = (this.flSw(r) ? fm(szz.L) + ' × ' + fm(szz.W) : fm(szz.W) + ' × ' + fm(szz.L)) + ' m';
    // the room's size changed by itself (more pens in a room that grows): its size in the bar lights up for a moment
    { const k = r.id + '|' + sizeTxt, now = performance.now(); if (F.szK && F.szK !== k && F.szK.split('|')[0] === r.id) { F.szAt = now; const old = F.szT && now - F.szT < 6000 && F.szD ? F.szD : F.szL; F.szD = old; F.szW = old && !F.pull && !F.drag ? sizeSay(old, this.flSw(r) ? [szz.L, szz.W] : [szz.W, szz.L]) : ''; F.szT = now; clearTimeout(this.flSzT); this.flSzT = setTimeout(() => { if (this.FL === F && F.szW) { F.szW = ''; this.flBump(); } }, 6100); } if (F.szK !== k) F.szL = this.flSw(r) ? [szz.L, szz.W] : [szz.W, szz.L]; F.szK = k; }
    const szGlow = F.szAt && performance.now() - F.szAt < 2400 ? '; border-radius:6px; padding:2px 6px; margin:0 -6px; animation:flSz 2.4s ease-out both; animation-delay:-' + Math.round(performance.now() - F.szAt) + 'ms' : '';
    const dockOn = false;
    const inView = (x, y, w, h) => x - w / 2 >= 16 && x + w / 2 <= WB - 8 && y - h / 2 >= 84 && y + h / 2 <= this.H - 16 && !(x - w / 2 < 304 && y + h / 2 > 752) && !(this.W < 1044 && y + h / 2 > this.H - 136) /* (the line that says what to do lies above the buttons in a narrow map) */ && !(dockOn && y + h / 2 > this.H - 172);
    const obst = this.flObst(rm, g), noPens = !dv || !dv.pens.length;
    const lanesAll = this.flRows(g).map((ln, i) => this.flLane(g, i));
    // top bar, the same at every level: Back · name ✎ · size · the level's Add buttons · Undo, Redo · Done (one Back: no Farm button)
    const slim = this.W < 1000, det = !!(F.pk && F.pk.k === 'room'), sep = '<i style="width:1px; height:24px; background:' + line + '; margin:0 ' + (slim ? 3 : 6) + 'px; flex-shrink:0"></i>';
    // (the name gives way in it, never a button. With the chat open the buttons stand closer. A size with fewer decimals keeps the space of two where there is any: one more pen does not push the buttons along)
    const addB = (k, a, label) => btn(a, ico(IC.plus, 17) + label, { on: F.add === k, pad: slim ? '0 6px' : '0 12px', gap: slim ? 4 : 7, pin: 1 });
    const szGap = (sizeTxt.match(/[\d.]+/g) || []).reduce((a, q) => a + (/\.\d\d/.test(q) ? 0 : /\./.test(q) ? 1 : 1.5), 0);
    // (the bar and the card lie over the marks on the floor, whatever is drawn after them)
    out.push(card('left:12px; right:12px; top:12px; height:60px; display:flex; align-items:center; gap:2px; padding:0 8px; z-index:4;',
      btn('back', ico(IC.back), { aria: 'Back', bg: tint, pin: 1 }) +
      '<button type="button" data-fl="rsz:open" aria-label="Room details: name, size, copies, delete" title="' + esc(r.name) + ' · Room details: name, size, copies, delete" style="pointer-events:auto; display:inline-flex; align-items:center; height:44px; min-width:0; ' + (slim ? 'gap:6px; padding:0 8px' : 'gap:8px; margin-left:6px; padding:0 12px') + '; border:0; border-radius:12px; background:' + (det ? '#EEF0EA; box-shadow:inset 0 0 0 1.5px #20291F' : 'transparent') + '; color:' + ink + '; font:inherit; cursor:pointer; white-space:nowrap"><span style="min-width:0; overflow:hidden; text-overflow:ellipsis; font-size:17px; line-height:24px; font-weight:600; letter-spacing:-.01em">' + esc(r.name) + '</span><span style="display:flex; flex:none; color:' + mut + '">' + ico(IC.pen, 16) + '</span><span style="flex:none; font-size:14px; color:' + mut + szGlow + '">' + sizeTxt + '</span></button><i style="flex:0 9999 ' + szGap + 'ch; font-size:14px"></i>' +
      sep + addB('lane', 'addlane', 'Add lane') + addB('door', 'adddoor', 'Add door') + addB('dev', 'adddev', 'Add device') + addB('space', 'addspace', 'Add space') + '<span role="status" style="flex:1; text-align:right; white-space:nowrap; font-size:14px; font-weight:500; color:#2E6B4C">' + (F.szW && !F.pull && this.W > 1040 + 9.5 * r.name.length ? F.szW + '&nbsp; ' : '') + '</span>' +
      btn('undo', ico(IC.undo), { pin: 1, aria: 'Undo' + (canU ? ' ' + esc(hs.past[hs.past.length - 1].label) : ''), tip: canU ? 'Undo: ' + esc(hs.past[hs.past.length - 1].label) : '', color: canU ? ink : '#B5BCB3' }) + btn('redo', ico(IC.redo), { pin: 1, aria: 'Redo', color: canR ? ink : '#B5BCB3' }) +
      sep + btn('done', 'Done', { bg: ink, color: '#fff', fw: 600, pad: '0 16px', pin: 1 })));
    const hintLane = F.noteLane != null && g.lanes[F.noteLane] && g.lanes[F.noteLane].empty && !F.drag && !(F.sel && F.sel.lane === F.noteLane);
    // the side panel shows only while something is picked (a lane, a group, a door, a device, the room's details) or added
    const selP = this.flPanel(r, g, lanesAll, { btn: btn, ico: ico, IC: IC, esc: esc, ink: ink, mut: mut, line: line, tint: tint });
    if (selP) out.push('<div data-rsv="1" data-panel="1" style="position:absolute; z-index:4; right:12px; top:84px; max-height:calc(100% - 96px); width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:20px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' + selP + '</div>');
    F.fb = null; if (!lanesAll.length && !F.add && !(F.pk && !F.pk.fresh && F.pk.k !== 'door') && !u.ed && !this.flNoPigs(r)) { // in the middle of the floor, away from its door; a small room keeps its walls in sight: above it, or beside it when there is no space above
      // (how wide it is where the button would stand: the box round a room that lies aslant is much wider. The first of these places that is on the map and on no door)
      const pl = this.flPoly(rm, 0, g.dW, 0, g.dL), b = this.flBBox(pl), ym = (b.y0 + b.y1) / 2, at = (y) => pl.map((p, i) => { const n = pl[(i + 1) % pl.length]; return (p.y - y) * (n.y - y) > 0 || p.y === n.y ? null : p.x + (n.x - p.x) * (y - p.y) / (n.y - p.y); }).filter((v) => v != null), mid = at(ym), side = (y) => { const xs = [-40, 0, 40].reduce((a, k) => a.concat(at(y + k)), []); return [[Math.min(...xs) - 140, y], [Math.max(...xs) + 140, y]]; }, xm = (Math.min(...mid) + Math.max(...mid)) / 2, small = b.y1 - b.y0 < 110 || Math.max(...mid) - Math.min(...mid) < 250;
      const eb = this.flEl.getBoundingClientRect(), ds = small ? g.doors.map((d, i) => { const p = this.flDoorXZ(rm, i), q = p && this.flWallScr(p.x / 100, p.z / 100); return q && [q.x - eb.left, q.y - eb.top]; }).filter(Boolean) : [], [x, y] = (small ? [[(b.x0 + b.x1) / 2, b.y0 - 44]].concat(side(ym), side(ym + 100), side(ym - 100)) : []).find((q) => q[0] >= 150 && q[0] <= WB - 130 && q[1] >= 130 && !ds.some((d) => Math.abs(d[0] - q[0]) < 160 && Math.abs(d[1] - q[1]) < 60)) || [Math.max(150, Math.min(WB - 150, xm)), Math.max(130, Math.min((this.H || 800) - 90, ym))];
      F.fb = [x, y, 141, 72]; // (the dots of the walls keep clear of it: flWallGrip)
      out.push('<div style="position:absolute; left:' + Math.round(x) + 'px; top:' + Math.round(y) + 'px; transform:translate(-50%, -50%); pointer-events:none">' + btn('addlane', ico(IC.plus, 18) + 'Add the first lane of pens', { bg: ink, color: '#fff', fw: 600, h: 52, pad: '0 22px 0 18px' }) + ((s) => (s ? '<div style="display:flex; justify-content:center; margin-top:8px">' + btn('twbeside', 'Same as ' + esc(s.name), { bg: '#E4EBDD', fw: 600, h: 44, pad: '0 18px', aria: 'Give this room the pens of ' + esc(s.name) }) + '</div>' : ''))(this.twBeside(r)) + '</div>');
    }
    // the bottom line while adding: what to do, and Cancel (Esc too)
    const stand = (a, z, html) => { const q = this.gdSpot(html, 312, 376, !!selP); return '<div ' + a + ' style="position:absolute; ' + q.css + ' display:flex; justify-content:center; pointer-events:none; z-index:' + z + '">' + q.html + '</div>'; };
    const hint = (t) => stand('data-hint="1"', 6, '<div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 14px; display:flex; align-items:center; gap:14px; white-space:nowrap">' + this.gdLine('click', t) + btn('addcancel', 'Cancel', { bg: tint, pad: '0 16px' }) + '</div>');
    if (F.add === 'door' && !F.msg) out.push(hint('Click a wall to put the door there')); // (why a click did nothing stands in its place for a while)
    if (F.add === 'dev' && F.addDev) out.push(hint(this.devServes(F.addDev) === 'pens' ? (F.dvDraft ? 'Let go at the last pen' : 'Drag along the pens the ' + this.flDevName(F.addDev).toLowerCase() + (F.addDev === 'camera' ? ' watches' : F.addDev === 'heat' ? ' warm' : F.addDev === 'scale' ? ' weighs' : ' serves') + ', or click a lane') : this.devServes(F.addDev) === 'room' ? 'Click a wall to put the ' + this.flDevName(F.addDev).toLowerCase() + ' there' : 'Click where the ' + this.flDevName(F.addDev).toLowerCase() + ' goes'));
    if (this.labelsEl) this.labelsEl.classList.toggle('fmplace', F.add === 'door' || F.add === 'space' || (F.add === 'dev' && !!F.addDev && this.devServes(F.addDev) !== 'pens'));
    if (this.labelsEl) this.labelsEl.classList.toggle('fmdev', F.add === 'dev' && !!F.addDev && this.devServes(F.addDev) === 'pens');
    // the tags on the room (pen codes, lane letters, doors, devices), in overlay pixels: a + of a spot never sits on one
    let tags = null;
    const onTag = (p, m = 22) => { if (!tags) { tags = []; const bb = this.flEl.getBoundingClientRect(); this.labels.forEach((Lb) => { if (!Lb.el || !Lb.shown || Lb.fcUp || Lb.roomId !== r.id || ['pen', 'lane', 'door', 'device'].indexOf(Lb.kind) < 0 || Lb.el.style.display === 'none') return; const b = Lb.el.getBoundingClientRect(); if (b.width) tags.push({ l: b.left - bb.left - 6, t: b.top - bb.top - 6, r: b.right - bb.left + 6, b: b.bottom - bb.top + 6 }); }); } return tags.some((t) => p.x + m > t.l && p.x - m < t.r && p.y + m > t.t && p.y - m < t.b); };
    const clearAlong = (u, v0, v1) => { const vm = (v0 + v1) / 2; let p = this.flScr(rm, u, vm); for (let k = 1; onTag(p) && k * 60 <= (v1 - v0) / 2 - 60; k++) { const a = this.flScr(rm, u, vm + k * 60), b = this.flScr(rm, u, vm - k * 60); if (!onTag(a)) { p = a; break; } if (!onTag(b)) { p = b; break; } } return p; };
    const lay = (h) => { this.flUnderS += h; }, offer = (poly, fl) => { const lit = !!fl && F.fcOn === fl; lay('<polygon points="' + pts(poly) + '" fill="rgba(46,125,87,' + (lit ? '.28' : '.1') + ')"' + (lit ? ' stroke="#1F5D3E" stroke-width="2.5" stroke-linejoin="round"' : '') + '/>'); }; // (the places offered lie on the floor: under the marks, and under the bars and menus)
    const dot = (x, y, a, aria, bg, sz) => '<button type="button" ' + a + ' aria-label="' + aria + '" style="position:absolute; left:' + Math.round(x - (sz || 44) / 2) + 'px; top:' + Math.round(y - (sz || 44) / 2) + 'px; width:' + (sz || 44) + 'px; height:' + (sz || 44) + 'px; border-radius:' + ((sz || 44) / 2) + 'px; border:0; background:transparent; color:#2E7D57; display:flex; align-items:center; justify-content:center; cursor:pointer; pointer-events:auto; touch-action:none; padding:0"><span style="width:32px; height:32px; box-sizing:border-box; border-radius:16px; border:1.5px solid #2E7D57; background:' + (bg || '#fff') + '; display:flex; align-items:center; justify-content:center">' + ico(IC.plus, 18) + '</span></button>';
    const pts = (a) => a.map((p) => Math.round(p.x) + ',' + Math.round(p.y)).join(' ');
    const strip = (poly, extra) => '<polygon points="' + pts(poly) + '" fill="rgba(255,255,255,.4)" stroke="' + hl + '" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round" ' + (extra || '') + '/>';
    F.tg = [];
    // Duplicate room: where the copies will stand, each with its name
    if (F.pk && F.pk.dup) { const bb = this.flEl.getBoundingClientRect(), G = this.flDupGhosts(r).map((q) => { const c = [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]].map((p) => { const s = this.pathScr(p[0], p[1]); return { x: s.x - bb.left, y: s.y - bb.top }; }); sv.push('<polygon points="' + pts(c) + '" fill="rgba(46,125,87,.12)" stroke="#2E7D57" stroke-width="2.5" stroke-dasharray="8 6" stroke-linejoin="round"/>');
      const n = /^(.*?)(\s*\d*)$/.exec(q.name); return { n: n, w: 38 + Math.min(240, n[1].length * 7.4) + n[2].length * 7.4, x: (c[0].x + c[2].x) / 2, y: (c[0].y + c[2].y) / 2 }; }).filter((m) => m.x > 40 && m.x < this.W - 400 && m.y > 90 && m.y < this.H - 40);
      // (names that would lie over each other: the numbers only, and of those as many as there is room for. The card has the whole names)
      const on = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && Math.abs(a.y - b.y) < 28, no = G.some((a, i) => G.some((b, j) => j > i && on(a, b))) && G.every((m) => m.n[2].trim()); if (no) G.forEach((m) => { m.w = 16 + m.n[2].trim().length * 8; });
      const put = []; G.forEach((m) => { if (no && put.some((q) => on(m, q))) return; put.push(m); out.push('<div style="position:absolute; left:' + Math.round(m.x) + 'px; top:' + Math.round(m.y) + 'px; transform:translate(-50%,-50%); height:24px; padding:0 8px; border-radius:7px; background:#1F5D3E; color:#fff; font-size:13px; font-weight:600; line-height:24px; white-space:nowrap; pointer-events:none; display:flex; align-items:center">' + (no ? m.n[2].trim() : this.tagSvg('', 'margin:0 4px 0 -2px') + '<span style="max-width:240px; overflow:hidden; text-overflow:ellipsis">' + esc(m.n[1]) + '</span><span style="white-space:pre">' + m.n[2] + '</span>') + '</div>'); }); }
    // an empty lane has a body: a dashed strip from its letter to the far wall; a lane that carries on, the next stretch
    this.flRows(g).forEach((ln, i) => {
      const L = lanesAll[i];
      if (ln.empty) lay(strip(this.flBand(rm, g, L, L.s, this.flLimit(g, i))));
      else if (L.cont) lay(strip(this.flPoly(rm, L.u0, L.u1, L.cont.v0, Math.max(L.cont.v0 + 300, this.flLimit(g, i)))));
    });
    // drop targets while a pen type is dragged
    if (F.drag && F.drag.on) {
      const rings = [];
      this.flRows(g).forEach((ln, i) => {
        const L = lanesAll[i], T = L.row ? 1e9 : this.flAcross(g, L), lim = Math.min(this.flLimit(g, i), T);
        if (L.row) { const poly = this.flBand(rm, g, L, L.s, Math.max(lim, L.end), 10), key = 'l' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly, own: this.flBand(rm, g, L, L.s, Math.max(lim, L.end), 0) }); /* (own: its floor without the edge drawn round it: a ring may stand on that) */ sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.35)" points="' + pts(poly) + '" fill="rgba(255,255,255,.35)" stroke="' + hl + '" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>'); return; }
        if (ln.empty) { const poly = this.flPoly(rm, L.u0, L.u1, L.s, lim), key = 'l' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly, own: poly }); sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.5)" points="' + pts(poly) + '" fill="rgba(255,255,255,.5)" stroke="' + hl + '" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>'); return; }
        if (L.cont) { const poly = this.flPoly(rm, L.u0, L.u1, L.cont.v0, Math.max(L.cont.v0 + 300, lim)), key = 'c' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly }); sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.5)" points="' + pts(poly) + '" fill="rgba(255,255,255,.5)" stroke="' + hl + '" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>'); return; }
        const ends = [];
        L.runs.forEach((ru, k) => { if (k > 0) ends.push({ at: k, v: ru.v0 }); });
        // (with a lane across right behind it: in the walkway before that one, or no mark while that one is empty, as it is the one that gets the pens)
        if (T > L.end + 380) ends.push({ at: null, v: L.end + 190 }); else if (!(g.ends || []).some((e) => e.empty && e.v0 === T)) ends.push({ at: null, v: (L.end + T) / 2 });
        const ps = ends.map((e) => this.flScr(rm, L.um, e.v));
        ends.forEach((e, q) => {
          let near = 1e9; ps.forEach((p2, q2) => { if (q2 !== q) near = Math.min(near, Math.hypot(ps[q].x - p2.x, ps[q].y - p2.y)); });
          const sz = Math.max(26, Math.min(44, Math.round(near - 6))), key = 'e' + i + ':' + (e.at == null ? 'end' : e.at);
          rings.push({ key: key, lane: i, at: e.at, x: ps[q].x, y: ps[q].y, sz: sz });
        });
        // the free stretch to the wall counts as the end of the lane
        if (lim - L.end > 60) { const poly = this.flPoly(rm, L.u0, L.u1, L.end, lim), key = 'f' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly }); sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.35)" points="' + pts(poly) + '" fill="rgba(255,255,255,.35)" stroke="' + hl + '" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round"/>'); }
      });
      rings.forEach((q) => { F.tg.push({ key: q.key, lane: q.lane, at: q.at, x: q.x, y: q.y, r: q.sz / 2 + 8 }); out.push('<div data-tgt="' + q.key + '" style="position:absolute; left:' + Math.round(q.x - q.sz / 2) + 'px; top:' + Math.round(q.y - q.sz / 2) + 'px; width:' + q.sz + 'px; height:' + q.sz + 'px; box-sizing:border-box; border:2px dashed ' + hl + '; border-radius:50%; background:rgba(255,255,255,.85); color:#2E7D57; display:flex; align-items:center; justify-content:center">' + ico(IC.plus, Math.min(20, q.sz - 14)) + '</div>'); });
      const d = F.drag;
      const icu = this.flIconUrl(d.pre);
      out.push('<div data-ghost="1" aria-hidden="true" style="position:absolute; left:0; top:0; width:80px; height:64px; pointer-events:none; z-index:5; opacity:' + (d.scene ? 0 : 1) + '; transition:opacity .12s; filter:drop-shadow(0 6px 10px rgba(17,21,17,.28))"><span data-gico="1" style="display:block; width:80px; height:64px; background:center/contain no-repeat' + (icu ? ' url(' + icu + ')' : '') + '"></span></div>');
    }
    // Add lane: the spots, each a green strip as long as the lane it would make, with a + in its middle
    const spA = F.add === 'space'; if (spA) F.spots = [];
    if ((F.add === 'lane' || spA) && !g.lanes.length) { const p = this.flScr(rm, 260, g.v0 + 400); offer(this.flPoly(rm, 130, 370, g.v0, g.v0 + 800), 'spot:first'); out.push(dot(p.x, p.y, 'data-fl="spot:first"', spA ? 'Put a space here' : 'Place a lane here')); if (spA) F.spots.push({ q: [130, 370, g.v0, g.v0 + 800], fl: 'spot:first' }); }
    // (only a lane across the room is there: the end of that one too)
    if (spA && !g.lanes.length) { this.flStoreEnds(g).forEach((s) => { const p = this.flScr(rm, (s.q[0] + s.q[1]) / 2, (s.q[2] + s.q[3]) / 2), fl = 'stat:' + s.i; F.spots.push({ q: s.q, r: s.r, fl: fl }); offer(this.flPoly(rm, s.q[0], s.q[1], s.q[2], s.q[3]), fl); out.push(dot(p.x, p.y, 'data-fl="' + fl + '"', 'Put a space at the end of ' + esc(this.rowWord(r, s.i)))); }); }
    if ((F.add === 'lane' || spA) && g.lanes.length) {
      // (spots never overlap: the one that would is moved on or dropped)
      const taken = (i, side) => g.lanes.some((o, j) => j !== i && !o.inline && !g.lanes[i].inline && (side === 'right' ? (o.x0 >= g.lanes[i].x1 && o.x0 < g.lanes[i].x1 + 400) : (o.x1 <= g.lanes[i].x0 && o.x1 > g.lanes[i].x0 - 400)));
      const hand = !this.E.roomOpen(r), wallW = (r.outline && r.outline.length) ? Math.max.apply(0, r.outline.map((p) => p[0])) : g.W, wallL = this.flWall(g), odd = this.flOdd(r);
      // an open room: a spot past its walls is offered only where the room can grow to take it (tried on a copy of the document)
      const ok = (op) => { if (hand) return true; const key = this.dv + ':' + r.id; if (!this.flGrowOk || this.flGrowOk.key !== key) this.flGrowOk = { key: key, m: {}, why: '' }; const c = this.flGrowOk, k = JSON.stringify(op); if (c.m[k] == null) { const p = this.E.applyOps(this.M(), [Object.assign({ room: r.id, push: true }, op)]).problems[0] || ''; c.m[k] = p; if (p && !c.why) c.why = p.replace(/:.*$/, ''); } return !c.m[k]; };
      const give = (op) => { if (!hand) return false; const key = this.dv + ':' + r.id; if (!this.flGive || this.flGive.key !== key) this.flGive = { key: key, m: {} }; const c = this.flGive.m, k = JSON.stringify(op); if (c[k] == null) { const q = this.E.applyOps(this.M(), [Object.assign({ room: r.id }, op), { op: 'fit_walkways', room: r.id, was: this.flTakes(r), soft: true }]), rr = q.doc && !q.problems.length && q.doc.rooms.find((x) => x.id === r.id); c[k] = rr ? (odd ? this.flOddOk(q.doc, rr) : this.E.roomGeom(rr, this.E.typesMap(q.doc)).dW <= wallW + 1 && (op.side !== 'left' || this.flWaysLeft(g, this.E.roomGeom(rr, this.E.typesMap(q.doc)), wallW))) : false; } return c[k]; };
      // in a room with a set size the outline is the lane as it will stand (placed on a copy)
      const lands = (op, q) => { if (!hand) return q; const key = this.dv + ':' + r.id; if (!this.flLand || this.flLand.key !== key) this.flLand = { key: key, m: {} }; const c = this.flLand.m, k = JSON.stringify(op); if (c[k] === undefined) { c[k] = null; try { const f1 = (ops) => this.E.applyOps(this.M(), ops), o1 = Object.assign({ room: r.id }, op), n = (f1([o1]).info || {}).lane, a = f1([o1, { op: 'fit_walkways', room: r.id, was: this.flTakes(r), soft: true }]), rr = !a.problems.length && a.doc.rooms.find((x) => x.id === r.id); if (rr && n != null) { const g2 = this.E.roomGeom(rr, this.E.typesMap(a.doc)), L2 = this.flLane(g2, n), v = this.flLimit(g2, n); if (L2 && v - L2.s > 200) c[k] = [L2.u0, L2.u1, L2.s, v]; } } catch (e) { console.error(e); } } return c[k] && inRoom([c[k][0] + 20, c[k][1] - 20, c[k][2], c[k][3] - 40]) && !clash(c[k]) ? c[k] : odd ? null : q; };
      const acc = [], dots = [], qs = [], outs = [], gaps = []; let mains = 0; F.spots = [];
      // (a strip in front of a door somebody put there is offered last, behind the free ones)
      const atDoor = (q) => q[2] <= g.v0 + 150 && g.doors.some((x) => x.side === g.entry && !x.auto && Array.isArray(r.doors) && r.doors.length && Math.min(q[1], x.u + x.w / 2) - Math.max(q[0], x.u - x.w / 2) > x.w / 4);
      // (a strip of free floor in the room runs all along it, as the lane would, unless something stands in it)
      const long = (q) => { if (!q) return q; const z = [q[0], q[1], q[2], (odd ? this.flFar(g, q[0], q[1], q[2]) : wallL) - 40]; return z[3] > q[3] && inRoom(z) && !clash(z) ? z : q; };
      let maxEnd = 0; const endAll = Math.min(wallL - 20, Math.max.apply(0, lanesAll.filter((L, i) => i < g.lanes.length).map((L) => L.end))); // (a new lane is drawn as long as the longest one)
      g.lanes.forEach((ln, i) => { const L = lanesAll[i], lim = this.flLimit(g, i); acc.push([L.u0, L.u1, L.s, ln.empty ? lim : (L.cont ? Math.max(L.cont.v0 + 300, Math.min(lim, L.cont.v0 + 300)) : L.end)]); });
      g.ends.forEach((e) => { const a = this.flUV(g, { row: true }, e.v0, e.u0), b = this.flUV(g, { row: true }, e.v0 + e.depth, e.u0 + e.len); acc.push([Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1]]); });
      const clash = (q) => acc.some((a) => q[0] < a[1] + 20 && q[1] > a[0] - 20 && q[2] < a[3] + 20 && q[3] > a[2] - 20);
      // a spot is inside the room, or wholly past a wall that grows (clear of the wall's thickness): never across a wall
      const TWc = Math.round(((rm.gm && rm.gm.TW) || 0.25) * 100) + 30, inRoom = (q) => q[0] >= 20 && q[1] <= wallW - 20 && q[2] >= 0 && q[3] <= wallL - 20 && this.flInside(g, q, -2);
      // its + stands in the middle, clear of the other +. gap: a walkway between two lanes. It is about a metre wide, a + in each lay on the pens on both sides and looked scattered (the owner,
      // 28 Dec): a walkway is lit and has its + only while the pointer is over it, and a click or a tap in it puts the lane there
      const take = (q, attr, aria, tight, gap) => {
        // (a room with a cut-off corner: only what stands wholly inside its walls)
        if (!q || (odd && !this.flInside(g, q, -2)) || (!tight && clash(q))) return false;        const alongV = (q[3] - q[2]) >= (q[1] - q[0]), um = (q[0] + q[1]) / 2, vm = (q[2] + q[3]) / 2, half = alongV ? (q[3] - q[2]) / 2 - 60 : (q[1] - q[0]) / 2 - 60;
        if (spA) { const s0 = hand ? q[2] : g.v0; acc.push(q); spPut(alongV ? [q[0], q[1], s0, hand ? Math.min(s0 + 240, wallL - 8) : s0 + 240] : [um - 120, um + 120, q[2], q[3]], q, /data-fl="([^"]+)"/.exec(attr)[1], aria.replace('Add a lane', 'Put a space'), (/endrow:door/.test(attr) && q[2] >= 190) || (!tight && !gap && !atDoor(q) && inRoom([q[0] + 20, q[1] - 20, q[2], q[3] - 20]) && q[3] - q[2] >= 0.6 * (wallL - g.v0)), gap); return true; }
        const near = (c) => dots.some((d) => Math.hypot(d.x - c.x, d.y - c.y) < 58), p0 = this.flScr(rm, um, vm); let p = p0;
        if (gap) { acc.push(q); gaps.push({ q: q, p: p0, attr: attr, aria: aria, fl: /data-fl="([^"]+)"/.exec(attr)[1] }); return true; }
        [near].some((no) => { p = p0; for (let k = 1; no(p) && k * 60 <= half; k++) { const d = k * 60; let hit = null; [d, -d].some((x) => { const c = alongV ? this.flScr(rm, um, vm + x) : this.flScr(rm, um + x, vm); if (!no(c)) { hit = c; return true; } return false; }); if (hit) p = hit; } return !no(p); });
        if (dots.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 58)) return false;
        acc.push(q); dots.push(p); qs.push(q); F.spots.push({ q: q, fl: /data-fl="([^"]+)"/.exec(attr)[1] });
        const shut = atDoor(q), main = !tight && !shut && inRoom([q[0] + 20, q[1] - 20, q[2], q[3] - 20]) && q[3] - q[2] >= 0.6 * (wallL - g.v0); if (main) mains++;
        offer(this.flPoly(rm, q[0], q[1], q[2], q[3]), F.spots[F.spots.length - 1].fl); outs.push([main || (/endrow:door/.test(attr) && q[2] >= 190), dot(p.x, p.y, attr, aria), shut]); // (free floor by the door is a good place as well)
        return true;
      };
      // straight on after a lane that stops short: the free floor past its last pen comes first
      const tailOf = (ln, i) => { const L = lanesAll[i]; return !(g.lanes.some((o) => o.inline && o.inline.of === ln.name && o !== ln) || ln.empty || L.cont); };
      // a space: what is lit is the floor it will stand on, a click anywhere in r takes it (the rest of the lane it would start). A + that would lie on another one or on a number, and those in
      // the walkways between two lanes, show while the pointer is over their place. First the end of each lane, and an empty lane: these are always there, also close to a number
      const spPut = (q, r, fl, aria, main, hide) => {
        const lit = F.fcOn === fl, s = [[0.5, 0.5], [0.5, 0.25], [0.5, 0.75], [0.2, 0.5], [0.8, 0.5]].map((c) => this.flScr(rm, q[0] + (q[1] - q[0]) * c[0], q[2] + (q[3] - q[2]) * c[1])), by = (x) => dots.some((d) => Math.hypot(d.x - x.x, d.y - x.y) < 36), end = /^stat:/.test(fl), p = s.find((x) => !onTag(x) && !by(x)) || (end && (s.find((x) => !onTag(x, 13) && !by(x)) || s.find((x) => !by(x)))), see = !!p && !hide, d = dot((p || s[0]).x, (p || s[0]).y, 'data-fl="' + fl + '"', aria);
        if (see) dots.push(p); if (main) mains++; F.spots.push({ q: q, r: r, fl: fl }); if (q[0] < 0 || q[1] > g.dW || q[2] < 0 || q[3] > wallL) qs.push(q);
        if (!hide || lit) offer(this.flPoly(rm, q[0], q[1], q[2], q[3]), fl); outs.push([main || lit, see || lit ? d : d.replace('pointer-events:auto', 'pointer-events:none').replace('padding:0">', 'padding:0; opacity:0">')]);
      };
      if (spA) this.flStoreEnds(g).forEach((s) => { const L = lanesAll[s.i]; acc.push(s.r || s.q); spPut(s.q, s.r, 'stat:' + s.i, (L.runs.length ? 'Put a space at the end of ' : 'Put a space in ') + esc(this.rowWord(r, s.i)), s.plus); });
      g.lanes.forEach((ln, i) => { if (spA || !tailOf(ln, i)) return; const L = lanesAll[i], v0 = L.end + 160, near = Math.min(v0 + 400, wallL - 20), v1 = hand || clash([L.u0, L.u1, v0, endAll]) ? near : Math.max(near, endAll); /* (a room with a set size: short, a lane across may fit behind it) */ if (v1 - v0 >= 250) take([L.u0, L.u1, v0, v1], 'data-fl="spot:' + i + ':in"', 'Add a lane in line after ' + esc(this.rowWord(r, i))); });
      g.lanes.forEach((ln, i) => {
        const L = lanesAll[i]; maxEnd = Math.max(maxEnd, L.cont ? L.cont.v0 + 300 : (ln.empty ? this.flLimit(g, i) : L.end));
        if (ln.inline) return;
        const len = Math.max(400, Math.min(900, (L.end - L.s))), v0 = L.s, v1 = L.s + len, upTo = Math.min(Math.max(v1, L.end), hand ? wallL - 8 : 1e9), nmL = esc(this.rowWord(r, i));
        // beside the outer lanes: in the room where it fits, else on the wall that grows (the room grows sideways to take it)
        if (!taken(i, 'right')) { const q = [L.u1 + 120, L.u1 + 360, v0, v1]; if (odd || inRoom(q)) {
          const op = { op: 'place_lane', beside: ln.name, side: 'right' }; take(long(lands(op, q)), 'data-fl="spot:' + i + ':right"', 'Add a lane beside ' + nmL + ', on the right');
          // (a room with a set size has two places where there is floor for both: beside this lane, and against the far wall)
          if (hand && r.outline.length === 4 && !g.lanes.some((o) => !o.inline && o.x0 >= ln.x1)) { const far = lands(Object.assign({ wall: true }, op), q); take(long(lands(Object.assign({ gap: g.aisle.between }, op), q)), 'data-fl="spot:' + i + ':near"', 'Add a lane beside ' + nmL); if (far !== q) take(far, 'data-fl="spot:' + i + ':wall"', 'Add a lane along the far wall'); }
        } else if (!hand && ok({ op: 'place_lane', beside: ln.name, side: 'right' })) take([wallW + TWc, wallW + TWc + 240, v0, Math.max(v1, endAll)], 'data-fl="spot:' + i + ':right"', 'Add a lane beside ' + nmL + ', on the right: the room grows'); else if (wallW - L.u1 >= 40 && give({ op: 'place_lane', beside: ln.name, side: 'right' })) take([L.u1 + 8, wallW - 8, v0, upTo], 'data-fl="spot:' + i + ':right"', 'Add a lane beside ' + nmL + ', on the right: the walkways get narrower', true); }
        else { // between two lanes: the + stands in their walkway, and the lanes past it move over
          const nx = lanesAll.filter((o, j) => j < g.lanes.length && j !== i && !g.lanes[j].inline && o.u0 >= L.u1).sort((p, q) => p.u0 - q.u0)[0];
          if (nx && nx.u0 - L.u1 >= 40 && (hand ? give({ op: 'place_lane', beside: ln.name, side: 'right' }) : ok({ op: 'place_lane', beside: ln.name, side: 'right' }))) take([L.u1 + 8, nx.u0 - 8, v0, upTo], 'data-fl="spot:' + i + ':right"', 'Add a lane between ' + nmL + ' and ' + esc(this.rowWord(r, nx.ln.i)), true, true);
        }
        if (!taken(i, 'left')) { const q = [L.u0 - 360, L.u0 - 120, v0, v1]; if (odd || inRoom(q)) take(long(lands({ op: 'place_lane', beside: ln.name, side: 'left' }, q)), 'data-fl="spot:' + i + ':left"', 'Add a lane beside ' + nmL + ', on the left'); else if (!hand && ok({ op: 'place_lane', beside: ln.name, side: 'left' })) take([-TWc - 240, -TWc, v0, Math.max(v1, endAll)], 'data-fl="spot:' + i + ':left"', 'Add a lane beside ' + nmL + ', on the left: the room grows'); else if (L.u0 >= 40 && give({ op: 'place_lane', beside: ln.name, side: 'left' })) take([8, L.u0 - 8, v0, upTo], 'data-fl="spot:' + i + ':left"', 'Add a lane beside ' + nmL + ', on the left: the walkways get narrower', true); }
      });
      // (not past the far wall: the same is a walkway across the lane, and of 157 real barns none had it)
      // a lane across the room: at the back (on free floor, else past the wall that grows) and by the door
      const has = (at) => g.ends.some((e) => e.at === at), across = [Math.max(20, Math.min(200, g.W / 6)), Math.min(g.W, wallW) - Math.max(20, Math.min(200, g.W / 6))];
      // (more than one row may stand there, one behind the other)
      const farS = spA ? this.flSpaceFar(g) : null; if (farS && !F.spots.some((s) => s.r && (farS[0] + farS[1]) / 2 > s.r[0] && (farS[0] + farS[1]) / 2 < s.r[1] && farS[2] > s.r[2])) spPut(farS, null, 'endrow:far', 'Put a space across the back of the room', true);
      if (!farS && g.ends.filter((e) => e.at === 'far').length < 6 && !g.ends.some((e) => e.at === 'far' && e.empty) && across[1] - across[0] >= 240) {
        let v0 = maxEnd + 60, done = false;
        for (let k = 0; k < 4 && clash([across[0], across[1], v0, v0 + 260]); k++) { const hit = acc.filter((a) => across[0] < a[1] + 20 && across[1] > a[0] - 20 && v0 < a[3] + 20 && v0 + 260 > a[2] - 20); v0 = Math.max.apply(0, hit.map((a) => a[3])) + 40; }
        if (v0 + 260 <= wallL - 20) done = take([across[0], across[1], v0, v0 + 260], 'data-fl="endrow:far"', 'Add a lane across the back of the room');
        // (no floor behind the longest lane of a room with a set size: beside that lane, behind the shorter ones)
        if (!done && hand && !odd) {
          const key = this.dv + ':' + r.id; if (!this.flAcr || this.flAcr.key !== key) { const q = this.E.applyOps(this.M(), [{ op: 'place_lane', room: r.id, end: 'far' }, { op: 'fit_walkways', room: r.id, was: this.flTakes(r), soft: true }]), rr = q.doc && !q.problems.length && q.doc.rooms.find((x) => x.id === r.id); this.flAcr = { key: key, g: rr ? this.E.roomGeom(rr, this.E.typesMap(q.doc)) : null }; }
          const g2 = this.flAcr.g, e = g2 && g2.ends[g2.ends.length - 1];
          if (e && e.wide) { const a = this.flUV(g2, { row: true }, e.v0, e.u0), b = this.flUV(g2, { row: true }, e.v0 + e.depth, e.u0 + e.len), u0 = Math.min(a[0], b[0]), u1 = Math.max(a[0], b[0]), dp = b[1] - a[1]; let v = a[1]; for (let k = 0; k < 4 && clash([u0, u1, v, v + dp]); k++) v = Math.max.apply(0, acc.filter((x) => u0 < x[1] + 20 && u1 > x[0] - 20 && v < x[3] + 20 && v + dp > x[2] - 20).map((x) => x[3])) + 40; if (v + dp <= wallL + 5) done = take([u0, u1, v + 8, v + dp - 8], 'data-fl="endrow:far"', 'Add a lane across, beside the longest lane'); }
        }
        if (!done && !hand && ok({ op: 'place_lane', end: 'far' })) { const far = Math.max.apply(0, acc.filter((a) => a[3] > wallL).map((a) => a[3]).concat([wallL + TWc - 40])); for (let k = 0; k < 5 && !done; k++) done = take([across[0], across[1], far + 40 + k * 130, far + 300 + k * 130], 'data-fl="endrow:far"', 'Add a lane across the back: the room grows'); }
      }
      // (in a room with a set size only where its lanes can still move up by a row and a walkway, or the floor in front of them holds both: then it stands there, and they stay)
      const lie = g.v0 >= 530 ? [190, 430] : [20, 170];
      if (!has('door') && (!hand || wallL - maxEnd >= 360 || g.v0 >= 530) && g.doors.some((x) => x.main && (x.side === 'front' || x.side === 'back')) && across[1] - across[0] >= 240 && ok({ op: 'place_lane', end: 'door' }) && !take([across[0], across[1], ...lie], 'data-fl="endrow:door"', 'Add a lane across, by the door') && !hand) take([across[0], across[1], -TWc - 220, -TWc], 'data-fl="endrow:door"', 'Add a lane across, by the door: the room grows');
      // spots past the walls of an open room are framed too: the view takes them in once
      const past = qs.filter((q) => q[0] < 0 || q[1] > g.W || q[2] < 0 || q[3] > wallL), pk = past.length ? JSON.stringify(past.map((q) => q.map(Math.round))) : '';
      if (pk !== (F.addKey || '')) { F.addKey = pk; F.addQ = past.length ? past : null; if (past.length) this.reframe(500); }
      // (with free floor in the room the other places are still there, but step back)
      outs.sort((a, b) => (a[2] ? 1 : 0) - (b[2] ? 1 : 0)).forEach((o) => out.push(mains && !o[0] ? o[1].replace('padding:0">', 'padding:0; opacity:.5">') : o[1]));
      // (without any other place the walkways are all there is: then each shows)
      gaps.forEach((s) => { F.spots.push({ q: s.q, fl: s.fl, gap: true }); const lit = F.fcOn === s.fl, all = !dots.length; if (lit || all) offer(this.flPoly(rm, s.q[0], s.q[1], s.q[2], s.q[3]), s.fl); out.push(lit || all ? dot(s.p.x, s.p.y, s.attr, s.aria) : dot(s.p.x, s.p.y, s.attr, s.aria).replace('pointer-events:auto', 'pointer-events:none; opacity:0')); });
      if (F.spots.length && !F.choice && !spA) out.push(hint(gaps.length && dots.length ? 'Click a +, or between two lanes' : 'Click a + to put the lane there'));
      if (!F.spots.length && !F.choice && !spA) out.push(stand('', 6, '<div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); box-sizing:border-box; min-height:56px; padding:6px 6px 6px 16px; display:flex; align-items:center; gap:12px; white-space:nowrap"><span style="font-size:14px; font-weight:600">No room for another lane</span>' + (!hand ? '<span style="font-size:13px; color:' + mut + '; padding-right:10px">' + esc((this.flGrowOk && this.flGrowOk.why) || 'The room next to it is in the way') + '</span>' : this.flLessDeep(r, g) ? btn('lessdeep', 'Make lane ' + esc(g.lanes[0].name) + ' ' + +(this.flLessDeep(r, g) / 100).toFixed(1) + ' m deep', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' }) + (this.flCanWider(r) ? btn('wider', 'Make the room wider', { bg: tint, fw: 600, pad: '0 16px' }) : '') : this.flCanWider(r) ? btn('wider', 'Make the room wider', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' }) : '<span style="font-size:13px; color:' + mut + '; padding-right:10px">The room next to it is in the way</span>') + '</div>'));
    }
    // Add space: any pen as well, the one under the pointer is lit
    if (F.add === 'space') {
      // (the line says what the map offers: no word of free floor where none is left)
      out.push(hint(!lanesAll.some((L) => L.runs.some((q) => !q.space)) ? 'Click where the space goes' : 'Click a pen to make it a space without pigs' + (F.spots.length ? ', or free floor' : '')));
      this.flRows(g).forEach((ln, i) => { const L = lanesAll[i]; if (!ln.empty && L.runs.length) offer(this.flBand(rm, g, L, L.s, L.end, 10)); });
      const h = F.spH; if (h) sv.push('<polygon points="' + pts(this.flPoly(rm, h.u - h.su / 2, h.u + h.su / 2, h.v - h.sv / 2, h.v + h.sv / 2)) + '" fill="rgba(46,125,87,.28)" stroke="#1F5D3E" stroke-width="2.5" stroke-linejoin="round"/>');
    }
    // Add device: a device that serves pens goes on a lane (a spot on each); the others follow the pointer and land where clicked
    if (F.add === 'dev' && F.addDev) {
      if (this.devServes(F.addDev) === 'pens') {
        // (a lane that has one on every pen shows that one instead of a +; a click on the lane still puts another there)
        const full = this.fcFull(F.addDev); if (!F.dvDraft) this.flRows(g).forEach((ln, i) => { const L = lanesAll[i]; if (ln.empty || !L.runs.some((u) => !u.space)) return; offer(this.flBand(rm, g, L, L.s, L.end, 10), 'devlane:' + i); if (full.has(i)) return; const p = L.row ? this.flSpot(rm, g, L, L.um, (L.s + L.end) / 2) : clearAlong(L.um, L.s, L.end); out.push(dot(p.x, p.y, 'data-fl="devlane:' + i + '"', 'Put it on lane ' + esc(ln.name))); });
      } else {
        const P = this.devPaths ? this.devPaths() : {};
        out.push('<div data-devgh="1" aria-hidden="true" style="position:absolute; left:0; top:0; width:40px; height:40px; box-sizing:border-box; border-radius:20px; border:2px dashed #2E7D57; background:rgba(255,255,255,.92); color:#1F5D3E; display:none; align-items:center; justify-content:center; pointer-events:none; z-index:5; box-shadow:0 2px 6px rgba(17,21,17,.18)">' + ico(P[F.addDev] || IC.plus, 18) + '</div>');
      }
    }
    this.dvMore(rm, inView, onTag, dot, (h) => h.replace('background:#fff', 'background:#2E7D57; color:#fff').replace(ico(IC.plus, 18), ico(IC.check, 18)), out);
    if (F.gd && F.gd.on) out.push(this.flGdHtml());
    // the choice at the end of a lane
    if (F.choice) {
      const i = g.lanes.findIndex((l) => l.name === F.choice.name), L = lanesAll[i], p = this.flScr(rm, L.um, L.end + 140), ac = F.choice.across;
      const nm = this.flNextName(r), nextN = L.runs.reduce((a, q) => a + (q.space ? 0 : q.n), 0) + 1, W0 = 264, H0 = ac ? 182 : 124;
      const pos = this.flFree(W0, H0, [{ x: p.x - W0 / 2, y: p.y + 34 }, { x: p.x - W0 / 2, y: p.y - H0 - 34 }, { x: p.x + 40, y: p.y - H0 / 2 }, { x: p.x - W0 - 40, y: p.y - H0 / 2 }], obst);
      const two = (t, s) => '<span style="text-align:left"><span style="display:block; font-weight:600">' + t + '</span><span style="display:block; font-size:12px; color:' + mut + '; font-weight:400">' + s + '</span></span>';
      out.push(card('left:' + Math.round(pos.x) + 'px; top:' + Math.round(pos.y) + 'px; width:' + W0 + 'px; padding:8px',
        btn('cont', two('Continue ' + esc(this.rowWord(r, F.choice.lane)), 'Walkway, then ' + (nextN > 1 ? esc(F.choice.name) + nextN + ' on' : 'the pens')), { w: 248, h: 52, pad: '0 12px', bg: tint, just: 'flex-start' }) + '<div style="height:6px"></div>' +
        btn('newin', two('New lane ' + esc(nm), 'Starts at ' + esc(nm) + '1'), { w: 248, h: 52, pad: '0 12px', bg: tint, just: 'flex-start' }) + (ac ? '<div style="height:6px"></div>' + btn('newac', two('New lane ' + esc(nm) + ' across', 'From side to side'), { w: 248, h: 52, pad: '0 12px', bg: tint, just: 'flex-start' }) : '')));
    }
    // a gap handle at each walkway of a lane, and at the walkway of a lane that has not got its pens yet
    const sc0 = this.flScale(rm, 300, g.v0 + 300), horiz = Math.abs(sc0.vx) > Math.abs(sc0.vy);
    const pillP = [], pill = (i, k, cont, cm, live, p) => (pillP.push(p), !inView(p.x, p.y, 44, 44)) ? '' : this.flGripH('data-gap="1" data-lane="' + i + '"' + (cont ? ' data-cont="1"' : ' data-run="' + k + '"'), p, i < g.lanes.length ? { x: sc0.vx, y: sc0.vy } : { x: sc0.ux, y: sc0.uy }, live, 'Walkway. Drag to make it wider or narrower');
    if (F.dl) { const b0 = this.flEl.getBoundingClientRect(), p = F.dl.map((q) => this.flWallScr(q.x / 100, q.z / 100, this.Y.WC)); this.flUnderS += '<line data-doorline="1" x1="' + (p[0].x - b0.left).toFixed(1) + '" y1="' + (p[0].y - b0.top).toFixed(1) + '" x2="' + (p[1].x - b0.left).toFixed(1) + '" y2="' + (p[1].y - b0.top).toFixed(1) + '" stroke="#2E7D57" stroke-width="1.5"/>'; }
    // the walls: a grip on each while the room's details are open, on the one under the pointer else
    if (!F.drag && !F.ed && r.at && !((r.rot || 0) % 90)) {
      if (F.add === 'door' || F.pull === 'door' || (F.add === 'dev' && F.addDev && this.devServes(F.addDev) === 'room')) { const b0 = this.flEl.getBoundingClientRect(); this.flSides(r).forEach((s) => { const w = this.flWallEnds(s), a = this.flWallScr(w.a[0], w.a[1]), b = this.flWallScr(w.b[0], w.b[1]); this.flUnderS += ('<line x1="' + (a.x - b0.left).toFixed(1) + '" y1="' + (a.y - b0.top).toFixed(1) + '" x2="' + (b.x - b0.left).toFixed(1) + '" y2="' + (b.y - b0.top).toFixed(1) + '" stroke="rgba(46,125,87,.28)" stroke-width="14" stroke-linecap="round"/><line x1="' + (a.x - b0.left).toFixed(1) + '" y1="' + (a.y - b0.top).toFixed(1) + '" x2="' + (b.x - b0.left).toFixed(1) + '" y2="' + (b.y - b0.top).toFixed(1) + '" stroke="#2E7D57" stroke-width="2" stroke-dasharray="8 6"/>'); }); }
      const wl = F.pk && F.pk.k === 'room' && !F.pk.dup && !(F.pk.shape && !F.pull) ? this.flSides(r) : F.pull && F.pull.indexOf('wall:') === 0 ? [F.pull.slice(5)] : F.hovW && !F.add && !F.pick ? [F.hovW.s] : [], b0 = this.flEl.getBoundingClientRect();
      if (F.pk && F.pk.shape && !F.add) { if (F.hovW && !F.pull) wl.push(F.hovW.s); this.flShapeDots(out, dot, WB); }
      wl.forEach((s) => { if (!this.flWallEnds(s)) return; const q = this.flWallGrip(s), w = this.flWallEnds(s), a = this.flWallScr(w.a[0], w.a[1]), b = this.flWallScr(w.b[0], w.b[1]), live = F.pull === 'wall:' + s; if (live || (F.hovW && F.hovW.s === s)) sv.push('<line x1="' + (a.x - b0.left).toFixed(1) + '" y1="' + (a.y - b0.top).toFixed(1) + '" x2="' + (b.x - b0.left).toFixed(1) + '" y2="' + (b.y - b0.top).toFixed(1) + '" stroke="#2E7D57" stroke-width="4" stroke-linecap="round"/>'); if (q && (!F.pull || live) && !(F.pk && F.pk.shape && !live)) out.push(this.flGripH('data-pull="wall:' + s + '"' + (F.pk || live ? '' : ' data-hv="1"'), q, q.d, live, 'Wall. Drag to make the room bigger or smaller')); });
    }
    if (F.pk && F.pk.k === 'walk' && !F.drag) { const e = this.flWalkEdge(F.pk); if (e) { let p = null; const held = F.pull === 'walk' && this.flWkT; for (const t of held ? [held] : [0.5, 0.35, 0.65, 0.2, 0.8]) { const q = this.flWalkEdgeP(e, 0, t); if (held || inView(q.x, q.y, 44, 44)) { this.flWkT = t; p = q; p.t = t; break; } } if (p) { const q = this.flWalkEdgeP(e, 1, p.t); out.push(this.flGripH('data-pull="walk"', p, { x: q.x - p.x, y: q.y - p.y }, F.pull === 'walk', 'Walkway. Drag to make it wider or narrower')); } } }
    lanesAll.forEach((L, i) => {
      L.runs.forEach((ru, k) => {
        if (k === 0 || !(ru.gap >= 40)) return;
        // the handle shows on the lane you are in, or on the walkway you picked: never on every lane at once
        if (!((F.sel && F.sel.lane === i) || (F.pk && F.pk.k === 'walk' && F.pk.lane === i && F.pk.run === k) || (F.gap && F.gap.lane === i))) return;
        const live = F.gap && F.gap.lane === i && F.gap.run === k && !F.gap.cont;
        out.push(pill(i, k, false, ru.gap, live, L.row ? this.flSpot(rm, g, L, L.um, ru.v0) : this.flScr(rm, this.flPillU(g, i, k), this.flPillV(ru.v0, ru.gap || 0)))); // (in a lane across it lies on the edge of the pens)
      });
      if (L.cont) out.push(pill(i, 0, true, L.cont.gap, F.gap && F.gap.lane === i && F.gap.cont, this.flScr(rm, this.flPillU(g, i), this.flPillV(L.end + L.cont.gap, L.cont.gap))));
    });
    // a new lane, waiting for pens: the hint lies on its body (no toolbar on top of it)
    if (hintLane) {
      const L = lanesAll[F.noteLane], p = this.flScr(rm, L.um, L.s + 420);
      out.push(card('left:' + Math.round(p.x - 90) + 'px; top:' + Math.round(p.y - 20) + 'px; width:180px; padding:8px 12px; text-align:center; font-size:13px; color:' + mut + '; pointer-events:none', 'Drag a pen type here'));
    }
    if (F.noteLane != null && !F.drag && g.lanes[F.noteLane] && !g.lanes[F.noteLane].empty && g.lanes[F.noteLane].cont && !(F.sel && F.sel.lane === F.noteLane)) {
      const L = lanesAll[F.noteLane], p = this.flScr(rm, L.um, L.cont.v0 + 200);
      out.push(card('left:' + Math.round(p.x - 90) + 'px; top:' + Math.round(p.y - 20) + 'px; width:180px; padding:8px 12px; text-align:center; font-size:13px; color:' + mut + '; pointer-events:none', 'Drag a pen type here'));
    }
    // how many: beside the run, kept where it opened while the number changes
    if (F.count) {
      const c = F.count, L = lanesAll[c.lane], ru = L && L.runs[c.run];
      if (ru) {
        const W0 = 264, H0 = 100, pr = this.flScr(rm, L.u1, ru.v0), pl = this.flScr(rm, L.u0, ru.v0), pe = this.flScr(rm, L.um, ru.v1);
        const pm = this.flScr(rm, L.um, ru.v0), cands = [{ x: pr.x + 44, y: pr.y - 10 }, { x: pl.x - 44 - W0, y: pl.y - 10 }, { x: pm.x - W0 / 2, y: pm.y + 70 }, { x: pm.x - W0 / 2, y: pm.y - H0 - 70 }, { x: pe.x - W0 / 2, y: pe.y + 70 }];
        let pos;
        if (c.side == null) { pos = this.flFree(W0, H0, cands, obst); c.side = pos.i; } else pos = this.flFree(W0, H0, [cands[c.side]], obst);
        out.push(card('left:' + Math.round(pos.x) + 'px; top:' + Math.round(pos.y) + 'px; width:' + W0 + 'px; padding:12px; z-index:6', '<div style="font-size:14px; font-weight:600; margin-bottom:8px; display:flex; justify-content:space-between; align-items:baseline">How many' + (c.base ? ' more' : '') + '?' + (c.raw === 0 ? '<span style="font-size:12px; font-weight:400; color:' + mut + '">None fit</span>' : c.fit > 1 ? '<span style="font-size:12px; font-weight:400; color:' + mut + '">up to ' + c.fit + (c.base ? ' more' : '') + ' fit</span>' : '') + '</div><div style="display:flex; align-items:center; gap:8px">' + btn('cminus', ico(IC.minus), { aria: 'One fewer', bg: tint, keep: 1 }) + '<input data-fl-in="n" inputmode="numeric" aria-label="How many pens" value="' + (c.txt != null ? esc(c.txt) : c.n) + '" style="width:72px; height:44px; box-sizing:border-box; border:1.5px solid #20291F; border-radius:12px; text-align:center; font:inherit; font-size:18px; font-weight:600; pointer-events:auto; background:#fff; color:#20291F">' + btn('cplus', ico(IC.plus), { aria: 'One more', bg: tint, keep: 1 }) + btn('cdone', ico(IC.check), { aria: 'Keep', bg: ink, color: '#fff', keep: 1 }) + '</div>'));
      }
    }
    if (F.sel && F.sel.run != null && !F.drag && !F.ed) { const L = lanesAll[F.sel.lane], ru = L && L.runs[F.sel.run]; if (ru) { this.flLiftY = this.flPensY(ru); /* (round the top of the pens: on the floor it ran on under the walls) */ const one = this.flOne(), a0 = one == null ? 0 : ru.offs ? ru.offs[one] : one * ru.w, bd = one == null ? this.flBand(rm, g, L, ru.v0, ru.v1, 5, ru.d) : this.flBand(rm, g, L, ru.v0 + a0, ru.v0 + a0 + (ru.ws ? ru.ws[one] : ru.w), 0, ru.d); this.flLiftY = 0; this.flUnderS = '<polygon points="' + pts(bd) + '" fill="none" stroke="#1F5D3E" stroke-width="3" stroke-linejoin="round"/>'; } }
    // the grips of the picked group of pens; while one is pulled a tag says what it makes
    if (F.sel && !F.drag && !F.ed && !F.add && !F.pick && !F.xw && !F.gap && this.flOne() == null) { const q = this.flPensK(); if (q) {
      const G = this.flGrips(rm, g, q, inView, pillP), P = F.pull, what = q.ru.space ? 'the space' : 'the pens', m = (x) => Math.round(x) / 100 + ' m', da = G.da || this.flGrDa, dc = G.dc || this.flGrDc; this.flGrDa = da; this.flGrDc = dc;
      if (G.wide) out.push(this.flGripH('data-pull="wide"', G.wide, da, P === 'wide', 'Drag to make ' + what + ' wider or narrower'));
      if (G.deep) out.push(this.flGripH('data-pull="deep"', G.deep, dc, P === 'deep', 'Drag to make ' + what + ' deeper or shallower'));
      if (G.pens && P !== 'wide') /* (the size that is pulled is told just there) */ out.push(this.flGripH('data-pull="pens"', G.pens, da, P === 'pens', 'Drag for more pens or fewer, click for one more', ico(IC.plus, 16)));
      const t = G[P]; if (t) out.push(this.dvTag(t.x, t.y - 24, P === 'pens' ? q.ru.n + (q.ru.n === 1 ? ' pen' : ' pens') : m(P === 'wide' ? q.ru.w : q.ru.d)));
    } }
    this.dvDraw(rm, g, pts, inView, sv, out);
    if (F.hov && !F.add && !F.pull && !(F.pk && JSON.stringify(F.pk) === JSON.stringify(F.hov))) { const w = this.flWalkOf(g, F.hov); if (w) (w.qs || [w.q]).forEach((q) => sv.push('<polygon points="' + pts(this.flPoly(rm, q[0], q[1], q[2], q[3])) + '" fill="rgba(46,125,87,.13)"/>')); }
    if (F.pk && F.pk.k === 'walk') { const w = this.flWalkOf(g, F.pk); if (w) (w.qs || [w.q]).forEach((q) => sv.push('<polygon points="' + pts(this.flPoly(rm, q[0], q[1], q[2], q[3])) + '" fill="rgba(46,125,87,.30)" stroke="#1F5D3E" stroke-width="2.5" stroke-linejoin="round"/>')); }
    if (F.xw && !F.drag) {
      // (in every lane the line lies where that lane will be cut)
      const xn = F.xw.hv != null ? F.xw.hv : F.xw.n; (F.xw.all ? this.E.splitCuts(g, F.xw.lane, xn) : [{ lane: F.xw.lane, after: xn }]).forEach((c) => { const q = lanesAll[c.lane], v = q ? this.flXwAt(q, c.after) : null; if (v != null) sv.push('<polygon data-xwline="' + c.lane + ':' + c.after + '" points="' + pts(this.flBand(rm, g, q, v - 12, v + 12)) + '" fill="' + hl + '" stroke="#fff" stroke-width="1.5"/>'); });
    }
    // (the walkway whose number is being typed is shown on the floor)
    if (F.wkOn && F.sel && this.exOn === 'lane' && !F.drag) { const wq = lanesAll[F.sel.lane] && this.flWalks(g, F.sel.lane).find((x) => x.side === F.wkOn); if (wq && wq.cm > 0) sv.push('<polygon points="' + pts(this.flPoly(rm, wq.q[0], wq.q[1], wq.q[2], wq.q[3])) + '" fill="rgba(46,125,87,.38)" stroke="none"/>'); }
    // the room is too short: only a hand-sized room says so
    const outP = dv ? dv.pens.filter((p) => p.outside || p.out).length : 0, outS = dv ? (dv.spaces || []).filter((p) => p.outside).length : 0, outN = outP + outS, outTx = [outP ? outP + (outP === 1 ? ' pen' : ' pens') : '', outS ? outS + (outS === 1 ? ' space' : ' spaces') : ''].filter(Boolean).join(' and ');
    const fb = outN && !outS && r.outline && r.outline.length ? this.flFitBehind() : null, ff = !fb && outN && r.outline && r.outline.length ? this.flFitFront() : null, fw = !fb && !ff && outN && !outS && r.outline && r.outline.length ? this.flFitWide() : null;
    if (outN && r.outline && r.outline.length) out.push(card('left:' + Math.round((WB - (fb || fw || ff ? 660 : 460)) / 2) + 'px; top:84px; padding:6px 6px 6px 16px; display:flex; align-items:center; gap:8px; white-space:nowrap', '<span style="font-size:14px; font-weight:600">' + outTx + (outN === 1 ? ' doesn’t fit' : ' don’t fit') + '</span>' + btn('fitpens', outN === 1 ? 'Remove it' : 'Remove them', { bg: tint, fw: 600, pad: '0 16px' }) + (fb ? btn('fitroom', this.flFitRoomTx(r, g), { aria: 'Make the room bigger', bg: tint, fw: 600, pad: '0 16px' }) + btn('fitbehind', 'Put ' + (outN === 1 ? 'it' : 'them') + ' behind lane ' + this.flLane(g, fb.lane - 1).ln.name, { bg: ink, color: '#fff', fw: 600, pad: '0 16px' }) : '') + (fw ? btn('fitwide', 'Make ' + fw.of + ' ' + +(fw.w / 100).toFixed(2) + ' m wide', { bg: tint, fw: 600, pad: '0 16px' }) : '') + (ff ? btn('fitfront', 'Start at the wall', { bg: tint, fw: 600, pad: '0 16px' }) : '') + (fb ? '' : btn('fitroom', this.flFitRoomTx(r, g), { aria: 'Make the room bigger', bg: ink, color: '#fff', fw: 600, pad: '0 16px' }))));
    // the toast and the hint sit between the view bar (bottom left) and the panel, never over either
    if (F.msg && !(outN && r.outline && r.outline.length && F.msgAct && F.msgAct.no)) out.push(stand('', 7, '<div style="pointer-events:' + (F.msgUndo ? 'auto' : 'none') + '; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); min-height:56px; padding:' + (F.msgUndo ? '6px 6px 6px 16px' : '6px 18px') + '; font-size:14px; font-weight:500; display:flex; align-items:center; gap:10px; white-space:nowrap"><span>' + esc(F.msg) + '</span>' + (F.msgAct ? /* (other rooms: said by name, and no button asks to be pressed. It comes in the place of the question about this room) */ (F.msgAct.no ? btn('sameno', F.msgAct.no, { pad: '0 14px', bg: tint, fw: 600 }) : '') + btn('samego', F.msgAct.tx || 'Change them too', { pad: '0 14px', bg: F.msgAct.far ? tint : ink, color: F.msgAct.far ? ink : '#fff', fw: 600 }) : F.msgUndo ? btn('undo', 'Undo', { pad: '0 14px', bg: tint, fw: 600 }) : '') + '</div>'));
    return '<svg width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; pointer-events:none; overflow:visible" aria-hidden="true">' + sv.join('') + '</svg>' + out.join('');
  },
  // the panel: one card at a time, only while something is picked or added. A lane (its groups in order), Add pens (the pen
  // types), a door, a device, the room's details, Add device (the kinds), Custom pen type (where to start from)
  // the head of a card, the same in every card of both modes (Farm view: head() in ACTLAYOUT.overlay): its name, a quieter line below, the cross at the right that closes it.
  // The arrow at the left stands only where there is a card before this one to go back to
  cdHead(btn, q) { const T = 'overflow:hidden; text-overflow:ellipsis; white-space:nowrap', X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>', L = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    return '<div data-head="1" style="flex:none; padding:12px 8px 4px ' + (q.back ? 12 : 16) + 'px; min-height:44px; display:flex; align-items:center; gap:12px">' + (q.back ? btn(q.back, L, { aria: 'Back', bg: '#fff', pin: 1 }) : '') + (q.own || '<span style="min-width:0; flex:1"><span style="display:block; font-size:18px; font-weight:600; letter-spacing:-.015em; line-height:24px; color:#20291F; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2">' + q.title + '</span>' + (q.sub ? '<span style="display:block; font-size:13px; color:#657060; line-height:18px; ' + T + '">' + q.sub + '</span>' : '') + '</span>') + (q.close ? btn(q.close, X, { aria: 'Close', color: '#657060', pin: 1 }) : '') + '</div>'; },
  flPanel(r, g, lanesAll, h) {
    const F = this.FL, btn = h.btn, ico = h.ico, IC = h.IC, esc = h.esc, ink = h.ink, mut = h.mut, line = h.line, tint = h.tint, red = '#B3382C', off = '#B5BCB3';
    const dv = this.Dv().room[r.id], pens = ((dv && dv.pens) || []).filter((q) => q.lane != null);
    const of = (lane, run) => pens.filter((q) => q.lane === lane && (run == null || q.run === run));
    const span = (ps) => !ps.length ? '' : ps.length === 1 ? esc(ps[0].code) : esc(ps[0].code) + '–' + esc(ps[ps.length - 1].code);
    // (the arrow where a card stands behind this one: a card of the room's own, or what was picked while the room's card was open)
    const via = !!F.viaRoom && !(F.pk && F.pk.k === 'room'), head = (title, sub, back) => this.cdHead(btn, !back ? { title: title, sub: sub } : back === 'selback' && !via ? { title: title, sub: sub, close: back } : { title: title, sub: sub, back: back, close: 'cardx' });
    const lab = (t) => '<div style="margin:14px 0 6px 4px; font-size:13px; font-weight:600; color:' + mut + '">' + t + '</div>';
    const grp = (rows, st) => '<div style="background:#fff; border-radius:14px; overflow:hidden;' + (st || '') + '">' + rows.join('<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>') + '</div>';
    // the numbers of a card stand in one column, all of one width; the unit is in the label. Minus and plus are for what is counted, a size is a plain field
    const VAL = 148, exact = (sum, rows) => this.flExact('data-fl="exact"', sum, rows), m2 = (x) => String(Math.round(x) / 100), gap14 = '<div style="height:12px"></div>', to4 = ['M12 5v14 M6 13l6 6 6-6', 'M5 12h14 M13 6l6 6-6 6', 'M12 19V5 M6 11l6-6 6 6', 'M19 12H5 M11 6l-6 6 6 6'], toI = (d) => '<span aria-hidden="true" style="display:inline-flex; vertical-align:-3px; margin-left:6px; color:' + mut + '">' + ico(d, 16) + '</span>';
    const row = (left, right) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 14px; gap:8px"><span style="font-size:14px">' + left + '</span>' + right + '</div>';
    const act = (a, icon, text, o) => btn(a, '<span style="display:flex; color:' + ((o && o.color) || mut) + '">' + ico(icon, 18) + '</span><span style="flex:1; text-align:left"><span style="display:block">' + text + '</span>' + (o && o.sub ? '<span style="display:block; font-size:12px; color:' + mut + '; font-weight:400; line-height:16px">' + o.sub + '</span>' : '') + '</span>' + (o && o.chev ? '<span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span>' : ''), { full: 1, h: (o && o.hh) || ((o && o.sub) ? 64 : 56), pad: (o && o.pad) || '0 14px', just: 'flex-start', color: (o && o.color) || ink, aria: o && o.aria });
    const ck = F.ed ? 'np' : F.pick && F.sel ? 'pick' : F.add === 'dev' ? 'adddev' : F.pk ? F.pk.k + ':' + (F.pk.i != null ? F.pk.i : F.pk.id || '') : F.sel ? 'lane:' + F.sel.lane + (of(F.sel.lane).length ? '' : ':e') : 'x';
    // (what stands between F marks stays below the part that scrolls, so nothing in the list can lie under it)
    const body = (inner) => { const i = inner.indexOf('<!--F-->'), j = i < 0 ? -1 : inner.indexOf('<!--/F-->', i), ft = j < 0 ? '' : inner.slice(i + 8, j), rest = j < 0 ? inner : inner.slice(0, i) + inner.slice(j + 9); return '<div data-scroll="' + ck + '" class="flsb" style="flex:0 1 auto; min-height:0">' + rest + '</div>' + ft; };
    const foot = (inner) => '<div style="padding:10px 12px 12px; border-top:1px solid ' + line + '">' + inner + '</div>';
    // what is done with a thing, at the end of its rows: buttons of one look (that of minus and plus) and, where the words allow it, of one width; no lines between them
    const duo = (list, bg) => ((l) => '<div style="display:grid; gap:8px; grid-template-columns:repeat(' + l.length + ', minmax(max-content, 1fr))">' + l.map((q) => btn(q[0], ico(q[1], 16) + q[2], { h: 44, fw: 500, pad: '0 8px', bg: bg || tint, color: q[4], aria: q[3] })).join('') + '</div>')(list.filter(Boolean));
    const field = (k, aria, val, w) => '<input data-fl-in="' + k + '" inputmode="' + (k === 'name' ? 'text' : /^(rn|dupn|xwn)/.test(k) ? 'numeric' : 'decimal') + '" aria-label="' + aria + '"' + (k === 'name' ? ' maxlength="3"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + (k === 'name' ? '; text-transform:uppercase' : '') + '">';
    // (a text that is not saved yet has a tick in its field: a click on it saves, as Enter does. was: the text as it is stored)
    const textIn = (k, aria, val, w, ph, was) => { const a = String(val).trim(), on = a !== String(was).trim() && (a || k === 'dvcode'); return '<span style="position:relative; display:inline-flex"><input data-fl-in="' + k + '" inputmode="text" aria-label="' + aria + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; padding:0 ' + (on ? 44 : 12) + 'px 0 12px; font:inherit; font-size:15px; pointer-events:auto; background:#fff; color:' + ink + '">' + (on ? '<span style="position:absolute; right:0; top:0">' + btn('txok:' + k, ico(IC.check, 18), { aria: 'Save', keep: 1 }) + '</span>' : '') + '</span>'; };
    const thumbOf = (tid) => { const t = this.M().types.find((x) => x.id === tid), th = this.flTh || {}; if (t && t.parts) return this.flTypeThumb(t); return th[tid] || (t && t.base ? th[t.base] : null) || (t ? th[this.flThumbId(t)] : null) || null; };
    const pic = (u, w, hh) => '<span style="width:' + w + 'px; height:' + hh + 'px; border-radius:8px; background:#EEF0E6 center/cover no-repeat' + (u ? ' url(' + u + ')' : '') + '; flex-shrink:0"></span>';
    // two pens side by side, the dark bar is what stands on their side wall (feeder, crate): the same way round, or facing in pairs
    const pairI = (m) => '<svg viewBox="0 0 34 16" width="34" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" style="flex-shrink:0; margin-right:8px; vertical-align:-3px"><path d="M1 1h32v14H1z M17 1v14"/><path stroke-width="3" d="' + (m ? 'M14 4v8 M20 4v8' : 'M4 4v8 M20 4v8') + '"/></svg>';
    const seg = (items, cur) => '<div style="padding:8px 14px"><div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF">' + items.map((x) => '<button type="button" data-fl="' + x[0] + '"' + (x[2] ? ' aria-label="' + x[2] + '"' : '') + ' style="pointer-events:auto; flex:1; height:44px; padding:0 8px; border:0; border-radius:11px; background:' + (cur === x[0] ? '#fff' : 'transparent') + '; box-shadow:' + (cur === x[0] ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (cur === x[0] ? 600 : 500) + '; color:' + ink + '; cursor:pointer; white-space:nowrap">' + x[1] + '</button>').join('') + '</div></div>';
    const tileOf = (p, a, sub, put) => { const perOf = () => { const t = p.own ? this.M().types.find((x) => x.id === p.id) : put && this.flTypeLike(p), n = t ? (t.perPen || {})[(t.uses || [])[0]] : p.per; return n > 1 && !/^\d/.test(p.inside || '') ? n + ' pigs' : ''; }, inside = [perOf(), p.inside || ''].filter(Boolean).join(' · '), nw = F.newType && p.id === F.newType, st = this.flStep(p.id), sz = (p.w / 100).toFixed(2).replace(/\.?0+$/, '') + ' × ' + (p.l / 100).toFixed(2).replace(/\.?0+$/, '') + ' m'; return '<div role="button" data-hov="' + p.id + '" ' + a + ' style="pointer-events:auto;' + (nw ? ' background:#E4F0E8;' : '') + ' display:flex; align-items:center; gap:12px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:pointer; touch-action:pan-y; user-select:none">' + pic(this.flThumbUrl(p), 56, 44) + '<span style="flex:1; min-width:0"><span style="display:flex; align-items:baseline; gap:8px"><span style="flex:1; min-width:0; font-size:14px; font-weight:500; line-height:18px">' + esc(p.name) + '</span><span style="font-size:12px; line-height:16px; color:' + mut + '; white-space:nowrap">' + sz + '</span></span>' + (nw && sub || st === 2 || inside ? '<span style="display:block; font-size:12px; color:' + (nw && sub ? '#1F5D3E' : mut) + '; line-height:16px">' + (nw && sub ? sub : (st === 2 ? 'Goes in by 2' + (inside ? ' · ' : '') : '') + esc(inside)) + '</span>' : '') + '</span></div>'; };
    // the stages: the room's own one is open, each of the others is one row that opens
    const groupsOf = (gs, tile) => { const flat = gs.filter((gp) => !gp.fold), fold = gs.filter((gp) => gp.fold);
      return flat.map((gp) => lab(esc(gp.name)) + grp(gp.items.map(tile))).join('') + (!fold.length ? '' : (flat.length ? lab('All pen types') : gap14) + grp([].concat(...fold.map((gp) => { const nm = esc(gp.name), op = F.pgo && F.pgo[gp.name] != null ? F.pgo[gp.name] : gp.open;
        return [btn('pgrp:' + nm, '<span style="flex:1; text-align:left; font-weight:' + (op ? 600 : 500) + '">' + nm + '</span><span style="display:flex; color:' + mut + '">' + ico(op ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', 16) + '</span>', { full: 1, h: 52, pad: '0 14px', just: 'flex-start', aria: nm + (op ? ', close' : ', open') }).replace('<button ', '<button aria-expanded="' + !!op + '" data-has="' + esc(gp.items.map((p) => p.name).join('|')) + '" ')].concat(op ? gp.items.map(tile) : []); })))); };
    // ----- Custom pen type: the one to start from (on the editor's screen: flNpHtml) -----
    if (F.ed) return head('Start from', '') + body(groupsOf(this.flGroups(), (p) => tileOf(p, 'data-fl="np:pick:' + p.id + '"' + (p.own ? ' data-own="1"' : ''), '', true)) + gap14 + grp([tileOf(PEN_KIT.PRESETS.find((p) => p.id === 'custom'), 'data-fl="np:pick:custom"', '', true)]));
    // ----- Add pens: the pen types; tap one (or drag it onto the lane) -----
    const penList = (bare) => { const L0 = bare && this.flLane(g, F.pick.lane), now = L0 && L0.runs[F.pick.swap] ? L0.runs[F.pick.swap].type : '', t0 = now && this.M().types.find((x) => x.id === now), pensL = groupsOf(this.flGroups().map((gp) => now ? Object.assign({}, gp, { items: gp.items.filter((p) => p.id !== now && !(t0 && p.id === t0.preset)) }) : gp).filter((gp) => gp.items.length), (p) => tileOf(p, 'data-fl="pickt:' + p.id + '" data-pre="' + p.id + '"', 'Just made', true));
      // (it stays in view under a long list)
      const spB = bare && (F.pick.one != null || of(F.pick.lane, F.pick.swap).length === 1) ? ['onestore' + (F.pick.one == null ? ':' + F.pick.swap : ''), IC.box || 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8', 'A space', 'A space without pigs in the place of this pen'] : null;
      const foot = '<!--F--><div style="flex:none; padding:8px 12px 12px; border-top:1px solid ' + line + '">' + duo([spB, ['np:open', IC.plus, 'Custom pen', 'Custom pen type']], '#fff') + '</div><!--/F-->';
      return pensL + foot; };
    if (F.pick && F.sel) {
      const ln = this.flLn(g, F.pick.lane); if (!ln) { F.pick = null; return ''; }
      const at = F.pick.at; let where = 'At the end of ' + esc(this.rowWord(r, F.pick.lane));
      if (!of(F.pick.lane).length) where = esc(this.rowName(r, F.pick.lane));
      else if (at != null) { const x = of(F.pick.lane, at - 1), y = of(F.pick.lane, at); if (x.length && y.length) where = 'Between ' + esc(x[x.length - 1].code) + ' and ' + esc(y[0].code); }
      if (F.pick.swap != null) { const was = of(F.pick.lane, F.pick.swap).filter((x, j) => F.pick.one == null || j === F.pick.one); return head('Another kind of pen', 'In the place of ' + span(was), 'pick:close') + body(penList(true)); }
      return head('Add pens', where, 'pick:close') + body(penList());
    }
    // ----- Add device: the kinds of smart device; pick one, then place it in the room -----
    if (F.add === 'dev' && !F.addDev) {
      // (what is in the room already is said: a sensor was looked for on the map after it had been added twice)
      const P = this.devPaths ? this.devPaths() : {}, cur = F.addDev, has = (k) => ((this.flRoom() || {}).devices || []).filter((x) => x.kind === k).length;
      const item = (k) => { const on = cur === k[0], no = this.flDevNo(k[0]); return '<button type="button" data-fl="devk:' + k[0] + '"' + (no ? ' aria-disabled="true"' : '') + ' style="' + (no ? 'opacity:.5; ' : '') + 'pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:58px; padding:8px 12px; border:0; background:' + (on ? '#E4EBDD' : 'transparent') + '; font:inherit; color:' + ink + '; text-align:left; cursor:pointer"><span style="flex-shrink:0; width:36px; height:36px; box-sizing:border-box; border-radius:18px; display:flex; align-items:center; justify-content:center; ' + (on ? 'background:#121815; color:#fff' : 'background:#fff; color:#4F5A52; border:1.5px dashed #8A938D') + '">' + ico(P[k[0]] || IC.plus, 17) + '</span><span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + esc(this.flDevName(k[0])) + '</span>' + (no ? '<span style="display:block; font-size:12px; line-height:16px; color:' + mut + '">Needs pens in a lane</span>' : '') + '</span>' + (has(k[0]) ? '<span data-fl-here="' + k[0] + '" style="flex-shrink:0; font-size:12px; color:' + mut + '">' + has(k[0]) + ' here</span>' : '') + '</button>'; };
      const list = this.flDevGroups().map((gp) => lab(esc(gp[0])) + grp(gp[1].map(item))).join('');
      return head('Add device', '', 'selback') + body(list);
    }
    // ----- the room's details: name, size (it grows to fit, or a size of its own) -----
    if (F.pk && F.pk.k === 'room') {
      const s = this.flSize(r, g), open = this.E.roomOpen(r), fm = (v) => String(+(v / 100).toFixed(2));
      const val = (k, v) => F.rmIn && F.rmIn.k === k ? F.rmIn.v : fm(v);
      const sz = (lab0, ax, v) => row(lab0 + ', m' + toI(((ax === 'w') !== (Math.round((r.rot || 0) / 90) % 2 !== 0)) ? 'M4 12h16 M8 8l-4 4 4 4 M16 8l4 4-4 4' : 'M12 4v16 M8 8l4-4 4 4 M8 16l4 4 4-4'), field('rm' + ax, lab0 + ' in metres', val('rm' + ax, v), VAL));
      const side = (t, sg) => '<div style="display:flex; align-items:center; padding-left:14px"><span style="flex:0 0 116px; font-size:14px">' + t + '</span><span style="flex:1; min-width:0">' + sg + '</span></div>';
      const nm = F.rmIn && F.rmIn.k === 'rmname' ? F.rmIn.v : r.name, dwl = this.flWallNm(g, 'near'), dwp = g.lanes.length ? this.flDoorWalk(g) : null, dwk = dwp && this.flWalkList(g, true).find((x) => x.pk.side === 'front' && x.pk.lane === dwp.lane);
      // more rooms like this one: how many, and they stand in a row beside it
      if (F.pk.dup) {
        const k = F.pk.dup, nms = this.flDupNames(r, k), S = this.flDupSeen(r), cor = !!F.pk.across, on = S.on, ac = S.ac;
        // the arrows point the way the copies go on the screen as it is turned now, and the numbers stand as the rooms will
        const tall = Math.abs(Math.sin(on)) > 0.8, arrow = (bk) => '<span style="display:flex; justify-content:center"><span style="display:flex; transform:rotate(' + Math.round((on + (bk ? Math.PI : 0)) * 180 / Math.PI) + 'deg)">' + ico('M5 12h14 M13 6l6 6-6 6', 18) + '</span></span>';
        const word = (a) => { const d = (((Math.round(a / (Math.PI / 2))) % 4) + 4) % 4; return ['right', 'down', 'left', 'up'][d]; }, first = (a) => Math.round(Math.cos(a) * 100) < 0 || (Math.abs(Math.cos(a)) < 0.01 && Math.sin(a) < 0);
        const numb = (own, opp) => { const go = on + (F.pk.back ? Math.PI : 0), rev = tall ? Math.sin(go) < 0 : Math.cos(go) < 0, a = rev ? own.slice().reverse() : own, b = rev ? opp.slice().reverse() : opp, flip = tall ? Math.cos(ac) < 0 : Math.sin(ac) < 0, p = flip ? b : a, q = flip ? a : b, cells = tall ? p.reduce((l, n, i) => l.concat(n, q[i]), []) : p.concat(q);
          return '<span style="display:inline-grid; grid-template-columns:repeat(' + (tall ? 2 : 3) + ', 13px); gap:0 ' + (tall ? 8 : 3) + 'px; font-size:12px; line-height:' + (tall ? 13 : 15) + 'px; font-variant-numeric:tabular-nums; text-align:center">' + cells.map((n) => '<span>' + n + '</span>').join('') + '</span>'; };
        return head('Duplicate room', esc(r.name), 'dup:close') + body('<div style="height:6px"></div>' + grp([row('How many', '<span style="display:inline-flex; align-items:center; gap:4px">' + btn('dup:less', ico(IC.minus), { aria: 'One fewer', bg: tint, keep: 1, color: k <= 1 ? off : ink }) + field('dupn', 'How many rooms to add', F.dupTxt != null ? F.dupTxt : k, VAL - 96) + btn('dup:more', ico(IC.plus), { aria: 'One more', bg: tint, keep: 1 }) + '</span>')]) +
          (r.at ? '<div style="height:12px"></div>' + grp([seg([['dup:row', 'In a row', 'The copies stand beside it'], ['dup:cor', 'Across a corridor', 'The copies stand on both sides of a corridor, their main doors on it']], F.pk.across ? 'dup:cor' : 'dup:row')].concat(cor && k > 2 ? [side('Numbers', seg([['dup:along', numb([1, 2, 3], [4, 5, 6]), 'One side of the corridor first, then the other'], ['dup:pairs', numb([1, 3, 5], [2, 4, 6]), 'To and fro over the corridor']], F.pk.pairs ? 'dup:pairs' : 'dup:along'))] : [])) +
            '<div style="height:12px"></div>' + ((c1, g1) => exact(cor ? esc(this.flDupOff(r)) || c1 + ' m' : F.pk.end ? 'at the end of the row' : esc(this.flDupNext(r)) || 'rooms ' + g1 + ' m apart', [cor ? row('Corridor, m', field('dupc', 'Corridor in metres', c1, VAL)) : '', cor && k === 1 ? '' : row('Between the rooms, m', field('dupg', 'Space between the rooms in metres', g1, VAL))]))(F.dupcTxt != null ? F.dupcTxt : +((F.pk.across || 0) / 100).toFixed(2), F.dupgTxt != null ? F.dupgTxt : +((F.pk.gap != null ? F.pk.gap : this.flDupGap(r)) / 100).toFixed(2)) : '') + (() => { const mv = r.at ? this.flDupMoves(r, F.pk.back) : []; return '<div style="padding:' + (mv.length ? 12 : 0) + 'px 14px 12px; font-size:13px; line-height:18px; color:' + mut + '">' + (mv.length ? (mv.length < 3 ? mv.map(esc).join(' and ') : mv.length + ' rooms') + (mv.length === 1 ? ' moves' : ' move') + ' over for ' + (k === 1 ? 'it' : 'them') : '') + '</div>'; })() +
          btn('dup:go', '<span style="text-align:center; min-width:0"><span style="display:block">' + (k === 1 ? 'Add 1 room' : 'Add ' + k + ' rooms') + '</span><span style="display:block; font-size:12px; font-weight:400; opacity:.78; line-height:16px; max-width:296px; overflow:hidden; text-overflow:ellipsis">' + esc(nms) + '</span></span>', { full: 1, h: 60, bg: ink, color: '#fff', fw: 600 }));
      }
      if (F.pk.shape) { const L = [F.pk.c != null && this.E.stepCorner(r.outline || [], F.pk.c) ? act('shape:del', IC.trash, 'Delete corner', { color: red }) : '', this.flOdd(r) ? act('shape:rect', 'M5 5h14v14H5Z', 'Make it a rectangle', {}) : ''].filter(Boolean); return head('Reshape walls', esc(r.name), 'shape:close') + (L.length ? body('<div style="height:6px"></div>' + grp(L)) : ''); }
      const nL = (r.lanes || []).concat(r.ends || []).filter((l) => (l.runs || []).some((u) => !this.flIsSpace(u.type))).length, nP = dv ? dv.pens.length : 0;
      return head(F.pk.fresh ? 'New room' : 'Room details', nP ? nL + (nL === 1 ? ' lane · ' : ' lanes · ') + nP + (nP === 1 ? ' pen' : ' pens') + this.flPlacesTx(dv.pens) : '', 'selback') +
        body('<div style="height:6px"></div>' + grp([row('Name', textIn('rmname', 'Room name', nm, VAL, '', r.name))]) +
          gap14 + exact((this.flSw(r) ? m2(s.L) + ' × ' + m2(s.W) : m2(s.W) + ' × ' + m2(s.L)) + ' m', (this.flSw(r) ? [sz('Width', 'l', s.L), sz('Length', 'w', s.W)] : [sz('Width', 'w', s.W), sz('Length', 'l', s.L)]).concat([dwk ? row(dwl === 'Door wall' ? 'Space at the door, m' : 'Space in front, m', field('dw', 'From the ' + dwl.toLowerCase() + ' to the pens in metres', val('dw', dwk.cm), VAL)) : '']).filter(Boolean)) +
          // (an empty room turns with its main door, dragged to another wall)
          gap14 + grp([r.at && !((r.rot || 0) % 90) ? act('shape:open', 'M4 4h9v7h7v9H4Z', 'Reshape walls', { hh: 52 }) : '', !nP || this.flOdd(r) || (open && !this.flLoose(r)) ? '' : act('rsz:grow', 'M8 4H4v4 M16 4h4v4 M8 20H4v-4 M16 20h4v-4', 'Fit to the pens', { hh: 52 }), r.at && !this.flBare(r) ? act('rmturn:' + (this.flFacing(r) + 1) % 4, IC.turn, 'Turn the room', { hh: 52 }) : '', nP && this.flRowsTurn(r) ? act('rowsturn', ROWS_ICO, 'Turn only the rows', { hh: 52 }) : '', nL > 1 ? act('rside:' + (r.aLeft === false ? 'L' : 'R'), 'M8 7l-4 4 4 4 M4 11h16 M16 9l4 4-4 4', 'Start lane ' + this.E.rowNames(r)[0] + ' on the other side', { hh: 52 }) : '', act('dup:open', IC.copy, 'Duplicate room', { hh: 52 }), this.M().rooms.some((q) => q !== r && q.at && !this.flBare(q)) ? act('likeroom', 'M4 5h7v14H4z M13 5h7v14h-7z M6.500 12h2 M15.500 12h2', 'Make this like another room', { hh: 52 }) : '', nP && this.twOthers(r).length ? act('likeothers', 'M4 5h7v14H4z M15 5h5v5h-5z M15 14h5v5h-5z', 'Make other rooms like this', { hh: 52 }) : '', this.flWas(r) ? act('rmback', IC.undo, 'Put it back as it was', { hh: 52, sub: (this.roomsIn || []).indexOf(this.flWas(r)) >= 0 ? 'When you opened Edit layout' : 'Before it was last changed' }) : '', act('rmdel', IC.trash, 'Delete room', { color: red, hh: 52 })].filter(Boolean)));
    }
    // ----- a door: what it leads to, main or not, delete -----
    // a walkway: what it runs between, and its width
    if (F.pk && F.pk.k === 'walk') {
      const w = this.flWalkOf(g, F.pk); if (!w) { F.pk = null; return ''; }
      return head('Walkway', esc(w.name), 'selback') + body('<div style="height:6px"></div>' + exact(m2(w.cm) + ' m', [row('Width, m', field('ww', 'Walkway width in metres', F.rmIn && F.rmIn.k === 'ww' ? F.rmIn.v : m2(w.cm), VAL))]) + gap14 + grp([act('walkdel', IC.trash, 'Delete walkway', { color: red })]));
    }
    if (F.pk && F.pk.k === 'door') {
      const i = F.pk.i, d = dv && dv.doors[i]; if (!d) { F.pk = null; return ''; }
      const doorI = 'M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21 M4 21h16 M14.5 12.5h.01';
      let leads = '';
      const to = this.flDoorTo ? this.flDoorTo(r.id, i) : undefined;
      if (this.flDoorTo) {
        const ch = this.flDoorChoicesOf(r, i), same = (a, b) => !!a && !!b && a.kind === b.kind && (a.kind === 'out' || String(a.roomId || a.id || '') === String(b.roomId || b.id || ''));
        if (ch.length > 1) leads = lab('Leads to') + grp(ch.map((c, j) => { const on = same(c, to); return '<button type="button" data-fl="dto:' + j + '" aria-pressed="' + on + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:52px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:' + (on ? 600 : 400) + '; color:' + ink + '; text-align:left; cursor:pointer"><span style="flex:1">' + esc(c.label) + '</span><span style="display:flex; color:#2E7D57; visibility:' + (on ? 'visible' : 'hidden') + '">' + ico(IC.check, 18) + '</span></button>'; }));
      }
      // (what a main door is stands under its name; the button to make this one it is only on the others)
      const mainRow = d.main ? '' : act('dmain', doorI, 'Make it the main door', { sub: 'The pens are numbered again from it' });
      const del = d.main && g.doors.length < 2 ? '' : d.main ? act('ddel', IC.trash, 'Delete door', { color: off, sub: 'Make another door the main door first', aria: 'Delete door (not available: this is the main door)' }) : act('ddel', IC.trash, 'Delete door', { color: red });
      return head(d.main ? 'Main door' : 'Door', d.main && (r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).some((u) => !(this.M().types.find((t) => t.id === u.type) || {}).space)) ? 'Pen numbers start at this end' : '', 'selback') +
        body((leads || '<div style="height:6px"></div>') + (leads ? gap14 : '') + exact(m2(d.w) + ' m', [row('Width, m', field('drw', 'Door width in metres', F.rmIn && F.rmIn.k === 'drw' ? F.rmIn.v : m2(d.w), VAL)), (() => { const c = this.flDoorCorner(r, g, i); return c ? row('To corner, m' + toI(to4[c.to]), field('dof', 'From the ' + ['lower', 'right', 'upper', 'left'][c.to] + ' corner of the wall to the door, in metres', F.rmIn && F.rmIn.k === 'dof' ? F.rmIn.v : m2(c.cm), VAL)) : ''; })()]) +
          (mainRow || del ? gap14 + grp([mainRow, del].filter(Boolean)) : ''));
    }
    // ----- a device: its code, the lanes it serves, delete -----
    if (F.pk && F.pk.k === 'dev') {
      const d = dv && (dv.devices || []).find((x) => x.id === F.pk.id); if (!d) { F.pk = null; return ''; }
      const code = F.dvIn && F.dvIn.id === d.id ? F.dvIn.v : (d.code || '');
      let serves = '';
      if (d.serves === 'pens') {
        const lanes = this.flRows(g).filter((ln) => of(ln.i).length), has = (ln) => { const ps = of(ln.i); const n = ps.filter((p) => d.pens.indexOf(p.code) >= 0).length; return !n ? 0 : n === ps.length ? 2 : 1; };
        const chip = (ln) => { const k = ln.i, st = has(ln); return '<button type="button" data-fl="dvlane:' + k + '" aria-pressed="' + (st === 2) + '" aria-label="Lane ' + esc(ln.name) + (st === 1 ? ', some pens' : '') + '" style="pointer-events:auto; width:44px; height:44px; box-sizing:border-box; border-radius:22px; border:1.5px solid ' + (st === 2 ? '#121815' : st ? '#2E7D57' : '#C9CEC4') + '; background:' + (st === 2 ? '#121815' : st ? '#DCE8D6' : '#fff') + '; color:' + (st === 2 ? '#fff' : ink) + '; font:inherit; font-size:15px; font-weight:600; cursor:pointer">' + esc(ln.name) + '</button>'; };
        serves = lab(d.kind === 'camera' ? 'Watches the pens of' : 'Serves the pens of') + grp(['<div style="display:flex; flex-wrap:wrap; gap:8px; padding:10px 12px">' + lanes.sort((p, q) => this.E.byLetter(p.name, q.name)).map(chip).join('') + '</div>']);
      }
      return head(esc(d.name), esc(d.kind === 'camera' ? (d.where || '').replace(/^Serves/, 'Watches') : this.flEnter(d.where || '')), 'selback') +
        body('<div style="height:6px"></div>' + grp([row('Code', textIn('dvcode', 'Device code, as on its label', code, 178, 'On its label', d.code || ''))]) + serves + '<div style="height:14px"></div>' + grp([act('dvdel', IC.trash, 'Delete device', { color: red })]));
    }
    // ----- a lane: its groups in order, each one row (how many, edit, delete); drag a row by its handle to reorder -----
    if (F.sel) {
      const i = F.sel.lane, L = lanesAll[i], ln = L && L.ln; if (!ln) return '';
      const all = of(i), n = all.length, many = L.runs.length > 1;
      const gripI = 'M9 5.5h.01 M15 5.5h.01 M9 12h.01 M15 12h.01 M9 18.5h.01 M15 18.5h.01';
      // (what fits the lane is offered under the numbers: a button that comes up between two fields would push the next one from under the pointer)
      let fillB = '';
      const rowsH = L.runs.map((ru, k) => {
        const spc = !!ru.space, one = F.sel.run === k ? this.flOne() : null, ps = of(i, k), pk1 = F.sel.run === k, on = pk1 || !many, st = this.flStep(ru.type), side = st === 1 && this.flHasSide(ru.type), pat = ru.pattern || ln.pattern || 'same';
        const fmax = F.fresh && F.fresh.max ? Math.floor(F.fresh.max * (F.fresh.w || ru.w) / ru.w) : 0, fresh = F.fresh && F.fresh.lane === i && F.fresh.run === k && fmax > ru.n;
        const grip = many ? '<span data-grip="' + k + '" role="button" aria-label="Drag to change the order" style="pointer-events:auto; flex-shrink:0; width:32px; height:60px; display:flex; align-items:center; justify-content:center; color:' + mut + '; cursor:grab; touch-action:none; user-select:none"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="' + gripI + '"/></svg></span>' : '<span style="width:14px; flex-shrink:0"></span>';
        const size = m2(ru.w) + ' × ' + m2(ru.d) + ' m', sub = (spc ? (on ? '' : size) : one != null ? 'Only pen ' + esc(ps[one].code) : span(ps) + (st === 2 ? ' · in pairs' : '') + (on ? '' : ' · ' + size));
        const top = '<button type="button"' + (spc ? '' : ' data-hov="' + esc(ru.type) + '"') + ' data-fl="' + (on && !spc ? 'swap:' + k + '" aria-label="' + (one == null ? '' : 'Pen ' + esc(ps[one].code) + ', ') + esc(this.flTypeName(ru.type)) + ', change to another kind' : many || spc ? 'grp:' + k + '" aria-expanded="' + on : 'ed:edit:' + k + '" aria-label="Edit ' + esc(this.flTypeName(ru.type))) + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:' + (on ? '56px; padding:8px 0 4px' : '60px; padding:8px 0') + '; border:0; background:transparent; font:inherit; color:' + ink + '; text-align:left; cursor:pointer">' + (spc ? '<span style="width:48px; height:36px; border-radius:8px; background:#EEF0E6; color:' + mut + '; flex-shrink:0; display:flex; align-items:center; justify-content:center">' + ico(IC.box || 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8', 18) + '</span>' : pic(thumbOf(ru.type), 48, 36)) + '<span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:' + (on ? 600 : 500) + '; line-height:18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + esc(this.flTypeName(ru.type)) + '</span>' + (sub ? '<span style="display:block; font-size:12px; color:' + mut + '; line-height:16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + sub + '</span>' : '') + '</span>' + (on && !spc ? '<span style="flex-shrink:0; display:flex; align-items:center; gap:4px; font-size:13px; font-weight:500">Change<span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span></span>' : on ? '' : '<span style="flex-shrink:0; display:flex; align-items:center; gap:4px; font-size:13px; color:' + mut + '">' + (spc ? '' : ru.n + (ru.n === 1 ? ' pen' : ' pens')) + ico('M6 9l6 6 6-6', 16) + '</span>') + '</button>';
        // the picked group: what is asked on the left, its number in one column on the right, all of one width; the others are one line each
        const COL = 148, num = (key, aria, v, w, mode) => '<input data-fl-in="' + key + '" inputmode="' + (mode || 'decimal') + '" aria-label="' + aria + '" value="' + esc(F.rmIn && F.rmIn.k === key ? F.rmIn.v : v) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + '">';
        const line1 = (lb, small, ctl) => '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:52px"><span style="flex:1; min-width:0; font-size:14px; line-height:18px">' + lb + (small ? '<span style="display:block; font-size:12px; line-height:16px; color:' + mut + '">' + small + '</span>' : '') + '</span><span style="flex-shrink:0; width:' + COL + 'px; display:flex; align-items:center; justify-content:space-between">' + ctl + '</span></div>';
        const ty = this.M().types.find((x) => x.id === ru.type), bs = ty ? PEN_KIT.baseOf(ty) : '', grpPen = !spc && ty && !/^(gest|free|crate|diag|swing|twin|ffarrow|boar)$/.test(bs || ''), per = grpPen ? (ty.perPen || {})[ty.uses[0]] || 0 : 0;
        const l2 = !on || one != null ? '' : spc ? line1('Name', '', textIn('sp:' + k, 'Its name', F.rmIn && F.rmIn.k === 'sp:' + k ? F.rmIn.v : this.flTypeName(ru.type), COL, 'Name', this.flTypeName(ru.type)))
          : line1('Pens', fresh ? 'up to ' + fmax + ' fit' : '', btn('nminus:' + k, ico(IC.minus), { aria: st === 2 ? 'Two fewer' : 'One fewer', bg: tint, keep: 1, color: ru.n <= st ? off : ink }) + field('rn:' + k, 'How many pens', F.rnTxt != null && F.rnRun === k ? F.rnTxt : ru.n, 52) + btn('nplus:' + k, ico(IC.plus), { aria: st === 2 ? 'Two more' : 'One more', bg: tint, keep: 1 }));
        // its size: across its front, and how deep it is
        const lp = on && grpPen && one == null ? line1('Pigs per pen', per > 1 ? (((x) => x < 1 ? x.toFixed(2) : Math.round(x * 10) / 10)(ru.w * ru.d / 10000 / per)) + ' m² each' : '', btn('ppn:' + k + ':-', ico(IC.minus), { aria: 'One pig fewer', bg: tint, keep: 1, color: per <= 1 ? off : ink }) + num('pp:' + k, 'Pigs per pen', per, 52, 'numeric') + btn('ppn:' + k + ':+', ico(IC.plus), { aria: 'One pig more', bg: tint, keep: 1 })) : '';
        // (for the picked group only, tucked away as the exact sizes of the lane are)
        const pzI = (ax, aria, v) => num('pz:' + ax + ':' + k, aria, m2(v), VAL), pairs = side && ru.n > 1 ? seg([['pat:same:' + k, pairI(0) + 'All the same', 'All the same way round'], ['pat:mirror-pairs:' + k, pairI(1) + 'In pairs', 'Mirrored in pairs: two and two share a side']], 'pat:' + pat + ':' + k) : '', lz = !on || one != null ? '' : '<div style="margin:0 -14px">' + this.flExact('data-fl="exact:group"', m2(ru.w) + ' × ' + m2(ru.d) + ' m' + (pairs && /mirror/.test(pat) ? ', in pairs' : ''), [row('Width, m', pzI('w', 'How wide ' + (ru.space ? 'the space' : 'a pen') + ' is along the lane, in metres', ru.w)), row('Depth, m', pzI('l', 'How deep ' + (ru.space ? 'the space' : 'a pen') + ' is, in metres', ru.d)), k > 0 ? row('Walkway before, m', num('gw:' + k, 'Walkway before these pens, in metres', m2(ru.gap || 0), VAL)) : '', pairs], 'group', spc ? 'Size' : 'Pen size') + '</div>';
        const fl = on && one == null ? this.flFillWide(g, i, L, k) : null; /* (a pen that takes more pigs when it is wider says so before the click) */ const fn = fl && ty ? this.flPigsFor(ty, fl, ty.l) : 0; if (fl) fillB = '<div style="height:8px"></div>' + btn('fillwide:' + k, 'Fill the gap: pens ' + m2(fl) + ' m wide' + (fn && fn !== (ty.perPen || {})[ty.uses[0]] ? ', ' + fn + ' pigs' : ''), { full: 1, h: 48, bg: '#DCE8D6', fw: 600, keep: 1 });
        // and what is done with the whole group
        // (a space in the place of one pen is one of the kinds behind Change)
        const foot2 = !on || (spc && L.runs.length === 1) ? '' : '<div style="padding:2px 0 10px">' + duo(one != null ? [['ed:edit:' + k, IC.pen, 'Edit pen', 'Edit only pen ' + esc(ps[one].code)], ['onedel', IC.trash, 'Delete pen', 'Delete only pen ' + esc(ps[one].code), red]]
          : [spc ? null : ['ed:edit:' + k, IC.pen, 'Edit pen', ru.n === 1 ? 'Edit this pen' : 'Edit these ' + ru.n + ' pens'], ['delrun:' + k, IC.trash, spc ? 'Delete' : ru.n === 1 ? 'Delete pen' : 'Delete ' + ru.n + ' pens', spc ? 'Delete ' + esc(this.flTypeName(ru.type)) : ru.n === 1 ? 'Delete this pen' : 'Delete these ' + ru.n + ' pens', red]]) + '</div>';
        const wdiv = k > 0 && ru.gap >= 40 ? '<button type="button" data-fl="towalk:' + k + '" aria-label="Walkway ' + m2(ru.gap) + ' m, change it" style="pointer-events:auto; display:flex; align-items:center; justify-content:space-between; width:100%; min-height:44px; border:0; font:inherit; text-align:left; cursor:pointer; padding:5px 14px 5px ' + (many ? 32 : 14) + 'px; font-size:13px; line-height:16px; color:' + mut + '; background:' + tint + '">Walkway ' + m2(ru.gap) + ' m' + ico('M9 5l7 7-7 7', 16) + '</button>' : '';
        return wdiv + '<div data-grow="' + k + '" style="display:flex; position:relative; background:#fff;' + (k ? ' border-top:1px solid ' + line + ';' : '') + '">' + grip + '<div style="flex:1; min-width:0; padding-right:14px">' + (spc && L.runs.length === 1 ? '' : top) + l2 + lp + lz + foot2 + '</div></div>';
      });
      const listH = '<div data-grows="1" style="background:#fff; border-radius:14px; overflow:hidden">' + rowsH.join('') + '<div style="border-top:1px solid ' + line + '">' + act('pick:open', IC.plus, 'Add pens', { hh: 48, pad: many ? '0 14px 0 7px' : '' }) + '</div></div>';
      const turn = /* (a space may stand before the pens) */ L.runs.some((q) => !this.flIsSpace(q.type)) ? ((w) => act('turn', IC.turn, n === 1 ? 'Turn the pen around' : many ? 'Turn all ' + n + ' pens around' : 'Turn the pens around', w ? { sub: 'Now ' + w.charAt(0).toLowerCase() + w.slice(1), hh: 56 } : { hh: 48 }))(this.flFaces(g, i, L)) /* (how they stand, not what the click will do) */ : '';
      const rowsB = g.lanes.length === 1 && !L.row && this.flRowsTurn(r) ? act('rowsturn', ROWS_ICO, 'Run the lane the other way', { hh: 48 }) : '';
      const xwB = n > 1 && this.flXwFree(L, 1) ? act('xw:open', 'M4 9h16 M4 15h16 M8 4v5 M16 4v5 M8 15v5 M16 15v5', 'Add a walkway across', { hh: 48 }) : '', dup = (L.runs.length && (L.row ? ((r.ends || [])[i - (r.lanes || []).length] || {}).at !== 'door' : !ln.inline) ? ['duplane', IC.copy, 'Duplicate lane'] : null), fmM = (v) => String(+(v / 100).toFixed(2));
      // moving: the lane is dragged by its letter, or the walkway to what stands on each side of it is typed (0 = against it)
      if (F.xw && F.xw.lane === i) {
        const x = F.xw, more = lanesAll.filter((q, k) => k !== i && k < g.lanes.length && q && q.runs.length).length > 0 && !L.row;
return head('Walkway across', 'Lane ' + esc(ln.name), 'xw:close') + body('<div style="height:6px"></div>' + (more ? grp([seg([['xw:all:0', 'This lane'], ['xw:all:1', 'All lanes']], 'xw:all:' + (x.all ? 1 : 0))]) + '<div style="height:12px"></div>' : '') + exact((x.wt != null ? x.wt : fmM(x.w)) + ' m', [row('After pen number', field('xwn', 'After which pen', x.nt != null ? x.nt : x.hv != null ? x.hv : x.n, VAL)), row('Width, m', field('xww', 'Width in metres', x.wt != null ? x.wt : fmM(x.w), VAL))]) + '<div style="height:12px"></div>' + btn('xw:go', 'Add the walkway', { full: 1, h: 52, bg: ink, color: '#fff', fw: 600 }));
      }
      // the exact numbers of a lane: how far it is to what stands round it (0 = against it)
      const inp = (k, aria, v) => field(k, aria, F.rmIn && F.rmIn.k === k ? F.rmIn.v : v, VAL);
      const sizes = this.flWalks(g, i).map((x) => row('To ' + esc(x.to || 'the ' + x.name.replace(/^The /, '').replace(/^(Left|Right|Front|Back) /, '').toLowerCase()) + ', m' + toI(this.flArrowTo(this.flRm(), this.flUV(g, L, L.um, (L.s + L.end) / 2), x.q)), inp('wk:' + x.side, 'Walkway to ' + esc(x.to || x.name.toLowerCase()) + ' in metres', m2(x.cm))));
      const exactB = exact('', sizes);
      const nm = F.ren && F.nameV != null ? F.nameV : ln.name, ex = (x) => x ? 'Its pens: ' + esc(x) + '1, ' + esc(x) + '2, ' + esc(x) + '3…' : 'Type a letter';
      // (its letter is the field in the head: a row of its own said it twice, and pushed the last rows of the card out of sight)
      const nameHead = this.cdHead(btn, { back: via ? 'selback' : '', close: via ? 'cardx' : 'selback', own: '<span style="display:flex; align-items:center; gap:8px; font-size:18px; font-weight:600; letter-spacing:-.015em">Lane' + field('name', 'Lane name', nm, 64) + '</span><span' + (L.runs.length ? '' : ' data-nameex="1"') + ' style="flex:1; min-width:0; font-size:13px; color:' + mut + '; line-height:18px">' + (L.runs.length ? (n ? n + (n === 1 ? ' pen' : ' pens') + this.flPlacesTx(all) : '').replace(/(\d) /g, '$1&nbsp;') : ex(nm)) + '</span>' });
      const st1 = L.runs.length === 1 && this.flIsSpace(L.runs[0].type), del = act('dellane', IC.trash, st1 ? 'Delete' : 'Delete lane', { color: red, hh: 48, aria: 'Delete ' + (st1 ? esc(this.flTypeName(L.runs[0].type)) : 'lane ' + esc(ln.name)) });
      // (the lane again, or gone: one row for the two, as Edit and Delete of its pens, so that a lane with a walkway across still shows all of its card)
      const both = dup ? '<div style="padding:2px 14px 10px">' + duo([dup, ['dellane', IC.trash, 'Delete lane', 'Delete lane ' + esc(ln.name), red]]) + '</div>' : del;
      // an empty lane beside one that has pens: the same again is one tap
      const lk = !L.runs.length && !L.row ? this.flLikeOf(g, i) : null, lkT = lk ? runsSay(lk.runs, (t) => this.flTypeName(t)) : '';
      const sameB = lk ? btn('like', '<span style="text-align:center; min-width:0"><span style="display:block">Same as lane ' + esc(lk.name) + '</span><span style="display:block; font-size:12px; font-weight:400; opacity:.78; line-height:16px; max-width:296px; overflow:hidden; text-overflow:ellipsis">' + esc(lkT) + '</span></span>', { full: 1, h: 60, bg: '#fff', fw: 600 }) + this.flLikeAlt(g, i, lk).map((q) => '<div style="height:8px"></div>' + btn('like:' + q.i, '<span style="min-width:0; overflow:hidden; text-overflow:ellipsis">Same as lane ' + esc(q.name) + '<span style="font-weight:400; color:' + mut + '"> · ' + esc(runsSay(q.runs, (t) => this.flTypeName(t))) + '</span></span>', { full: 1, h: 48, bg: '#fff', fw: 600, aria: 'Same as lane ' + esc(q.name) })).join('') : '';
      const store = L.runs.length === 1 && this.flIsSpace(L.runs[0].type); if (store) return head(esc(this.flTypeName(L.runs[0].type)), '', 'selback') + body('<div style="height:6px"></div>' + listH + (exactB && gap14 + exactB) + fillB + gap14 + grp([del]));
      return nameHead +
        body(L.runs.length ? '<div style="height:6px"></div>' + listH + (exactB && gap14 + exactB) + fillB + gap14 + grp(((q) => (dup && q.length ? q.slice(0, -1).concat(q[q.length - 1] + both) : q.concat(both)))([turn, rowsB, xwB].filter(Boolean)))
          : /* an empty lane: the lane beside it again and the pens to choose from, on one card */ (sameB ? '<div style="height:6px"></div>' + sameB : '') + penList() + (rowsB && gap14 + grp([rowsB])) + gap14 + grp([del]));
    }
    return '';
  },
  // ----- the room's own things: its details, its doors, its devices, the order of a lane's groups (round 9) -----
  // the keys of the room's cards; true when the key was one of these
  // the names the copies will have, and how far apart they stand: as the rooms beside it do, else wall to wall
  // the way the copies go (on) and the way over the corridor (ac), as angles on the screen now (0 right, a quarter turn down)
  // the rooms the copies will be, worked out on a copy of the farm: where they stand and what moves over for them
  flDupGhosts(r) {
    const F = this.FL, p = F && F.pk; if (!p || !p.dup || !r.at) return [];
    const gap = p.gap != null ? p.gap : this.flDupGap(r), op = this.dupOp(r, p.dup, false, gap, p.across || 0, { back: !!p.back, pairs: !!p.pairs }), key = this.dv + JSON.stringify(op);
    if (this.flDgK !== key) {
      this.flDgK = key; this.flDgV = [];
      try { const d = JSON.parse(JSON.stringify(this.M())), res = this.E.applyOps(d, [op], { mutate: true }), tm = this.E.typesMap(d); if (!res.problems.length) this.flDgV = (res.made || (res.info && res.info.made) || []).map((id) => d.rooms.find((q) => q.id === id)).filter((q) => q && q.at).map((q) => { const g = this.E.roomGeom(q, tm); return { name: q.name, x0: q.at.x / 100, z0: q.at.z / 100, x1: (q.at.x + g.fw) / 100, z1: (q.at.z + g.fl) / 100 }; }); } catch (e) { console.error(e); }
      if (this.flDgV.length && !this.flDupLive) this.reframe(450);
    }
    return this.flDgV;
  },
  // the rooms that have to move over for the copies, by name
  flDupMoves(r, back) {
    const p = this.FL.pk, gap = p.gap != null ? p.gap : this.flDupGap(r), op = this.dupOp(r, p.dup, false, gap, p.across || 0, { back: !!back, pairs: !!p.pairs }), key = this.dv + JSON.stringify(op), C = this.flDmC || (this.flDmC = {});
    if (C.dv !== this.dv) { this.flDmC = { dv: this.dv }; return this.flDupMoves(r, back); }
    if (!C[key]) { const was = {}; this.M().rooms.forEach((q) => { if (q.at) was[q.id] = q.at.x + ',' + q.at.z; }); try { const d = JSON.parse(JSON.stringify(this.M())); this.E.applyOps(d, [op], { mutate: true }); C[key] = d.rooms.filter((q) => q.at && was[q.id] && was[q.id] !== q.at.x + ',' + q.at.z).map((q) => q.name); } catch (e) { C[key] = []; } }
    return C[key];
  },
  // the copies go where the ground is free; an arrow that was pressed stays
  // (a gap in the row that is large enough, between two rooms, comes before pushing rooms that stand)
  flDupWay(r) {
    const p = this.FL.pk; if (!r.at || p.backSet) return; if (p.hole) { delete p.gap; p.hole = false; p.end = false; }
    const on = this.flDupMoves(r, false).length, bk = this.flDupMoves(r, true).length; p.back = on > bk; if (!Math.min(on, bk) || p.dup > 1 || p.across || p.gap != null) return;
    const h = dupHoles(this.M().rooms.filter((q) => q.at).map((q) => Object.assign({ id: q.id }, this.fp(q))), r.id, this.flFacing(r) % 2 === 1, this.flDupGap(r) / 100).find((q) => { p.gap = Math.round(q.gap * 100); const ok = !this.flDupMoves(r, q.back).length && this.flDupGhosts(r).length; if (!ok) delete p.gap; return ok; });
    if (h) { p.back = h.back; p.hole = true; p.end = !!h.end; }
  },
  // how far the first copy is from the room it stands next to, when that is another one than the room it is a copy of: '2.6 m from Room 5'; else ''
  flDupNext(r) {
    const g = this.flDupGhosts(r)[0]; if (!g) return ''; const d = (f) => Math.hypot(Math.max(0, f.x0 - g.x1, g.x0 - f.x1), Math.max(0, f.z0 - g.z1, g.z0 - f.z1)), me = d(this.fp(r)); let b = null;
    this.M().rooms.forEach((q) => { if (!q.at || q.id === r.id) return; const e = d(this.fp(q)); if (e < me - 0.05 && (!b || e < b.d)) b = { d: e, n: q.name }; }); return b ? (b.d < 0.05 ? 'beside ' : +b.d.toFixed(1) + ' m from ') + b.n : '';
  },
  // one copy across a corridor, and the ground there is taken: it stands elsewhere, and how far off that is: '0.5 m from Room 5'; else ''
  flDupOff(r) {
    const p = this.FL.pk, g = p.dup === 1 && this.flDupGhosts(r)[0], f = g && this.fp(r); if (!g) return ''; const x = this.flFacing(r) % 2, a = Math.max(f.x0 - g.x1, g.x0 - f.x1), b = Math.max(f.z0 - g.z1, g.z0 - f.z1);
    return Math.abs((x ? a : b) - p.across / 100) < 0.3 && (x ? b : a) < 0 ? '' : +Math.hypot(Math.max(0, a), Math.max(0, b)).toFixed(1) + ' m from ' + r.name;
  },
  flDupFrame(u) {
    const rm = this.flRm(), g = rm && this.flDupGhosts(rm.r); if (!g || !g.length) return null;
    const T = this.T, bx = rm.box.clone(), pts = []; g.forEach((q) => bx.expandByPoint(new T.Vector3(q.x0 + this.off.x, 0, q.z0 + this.off.z)).expandByPoint(new T.Vector3(q.x1 + this.off.x, 0, q.z1 + this.off.z)));
    // (with the rooms beside it and beside the copy: one places it among them, not next to one room alone)
    { const S = [this.fp(rm.r)].concat(g), c = this.flFacing(rm.r) % 2 ? 'x' : 'z', a = c === 'x' ? 'z' : 'x'; this.M().rooms.filter((q) => q.at && q.id !== rm.r.id).map((q) => this.fp(q)).filter((f) => S.some((s) => Math.min(f[c + '1'], s[c + '1']) - Math.max(f[c + '0'], s[c + '0']) > 0.5 && Math.max(f[a + '0'] - s[a + '1'], s[a + '0'] - f[a + '1']) < 3)).forEach((q) => bx.expandByPoint(new T.Vector3(q.x0 + this.off.x, 0, q.z0 + this.off.z)).expandByPoint(new T.Vector3(q.x1 + this.off.x, 0, q.z1 + this.off.z))); }
    [bx.min.y, bx.max.y].forEach((y) => [[bx.min.x, bx.min.z], [bx.max.x, bx.min.z], [bx.min.x, bx.max.z], [bx.max.x, bx.max.z]].forEach((p) => pts.push(new T.Vector3(p[0], y, p[1]))));
    return this.fitCam(bx, this.rmYaw(rm, u), u.plan ? 1.5702 : 0.9, this.insets(u), pts);
  },
  flDupSeen(r) {
    const f = this.fp(r), x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2, q = this.flFacing(r), a = this.pathScr(x, z), to = (dx, dz) => { const b = this.pathScr(x + dx, z + dz); return Math.atan2(b.y - a.y, b.x - a.x); };
    return { on: q % 2 ? to(0, 2) : to(2, 0), ac: q === 0 ? to(0, 2) : q === 1 ? to(2, 0) : q === 2 ? to(0, -2) : to(-2, 0) };
  },
  flDupNames(r, k) {
    const n = this.E.nextRoomNames(this.M(), r.section, r, k); return n[0] + (k > 1 ? ' to ' + n[k - 1] : '');
  },
  // where the pens picked from the list go: the place Add pens was pressed for, or the empty lane whose card shows the list
  // can the rows of this room run the other way (see turn_rows)
  flRowsTurn(r) { return !!r.at && (r.lanes || []).length > 0 && !(r.ends || []).length && !(r.pens || []).length && !(r.pillars || []).length && !(r.outline && r.outline.length && r.outline.length !== 4); },
  flPickAt() { const F = this.FL; return F.pick || (F.sel && F.sel.lane != null ? { lane: F.sel.lane, at: null } : null); },
  // Add a walkway across: the line follows the pointer from one pair of pens to the next, and a click puts the walkway there
  flXwAt(L, n) { let v = null; L.ln.runs.forEach((u) => { if (u.space || v != null || u.i0 == null) return; if (n > u.i0 && n <= u.i0 + u.n) { const j = n - u.i0 - 1; v = L.s + u.off + (u.offs ? u.offs[j] : j * u.w) + (u.ws ? u.ws[j] : u.w); } }); return v; },
  // the two pens the walkway goes between: their numbers stand beside the line, and the direction names them
  flXwPens() { const x = this.FL && this.FL.xw, L = x && this.flLane(this.flGeom(), x.lane), n = x ? (x.hv != null ? x.hv : x.n) : 0; return L ? { lane: x.lane, n: n, codes: [L.ln.name + n, L.ln.name + (n + 1)] } : null; },
  // a walkway goes there already; and the place to begin with: the one asked for, else the middle of the longest group, else any that is free (0: none is)
  flXwCut(L, n) { const R = L.ln.runs; return R.some((u, k) => k && u.gap >= 40 && !R[k - 1].space && R[k - 1].i0 + R[k - 1].n === n); },
  flXwFree(L, n) {
    if (!this.flXwCut(L, n)) return n; const q = L.ln.runs.filter((u) => !u.space).sort((a, b) => b.n - a.n)[0]; if (q && q.n > 1) return q.i0 + Math.round(q.n / 2);
    const tot = L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0); for (let k = 1; k < tot; k++) if (!this.flXwCut(L, k)) return k; return 0;
  },
  flXwNear(e) {
    const F = this.FL, x = F.xw, rm = this.flRm(), g = this.flGeom(), L = x && this.flLane(g, x.lane), uv = rm && L ? this.uvAt(e, rm) : null; if (!uv) return false; const au = uv[0] * 100, av = uv[1] * 100, v = L.row ? (g.rev ? g.dW - au : au) : av, w0 = L.row ? av : au, tot = L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0), off = () => { if (x.hv != null) { x.hv = null; this.dirty = true; this.flBump(); } return false; };
    // (only over the pens it goes through: the way to the card leads over the rest of the room)
    const on = (x.all && !L.row ? g.lanes.map((q, k) => this.flLane(g, k)).filter((q) => q && !q.row && q.runs.length) : [L]).some((q) => w0 > q.u0 - 25 && w0 < q.u1 + 25); if (!on || v < L.s - 60 || v > L.end + 60) return off();
    let best = null; for (let n = 1; n < tot; n++) { const w = this.flXwCut(L, n) ? null : this.flXwAt(L, n); if (w != null && (!best || Math.abs(w - v) < best.d)) best = { n: n, d: Math.abs(w - v) }; } if (!best) return off(); if (best.n !== x.hv) { x.hv = best.n; x.nt = null; this.dirty = true; this.flBump(); } return true;
  },
  flXwDown(e) {
    e.preventDefault(); e.stopPropagation(); if (this.stopOrbit) this.stopOrbit(); let ok = this.flXwNear(e);
    const mv = (q) => { if (this.FL.xw) ok = this.flXwNear(q); }, up = (q) => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); if (q.type === 'pointercancel') return; this.flNoPick = performance.now(); this.flLaneT = performance.now(); const x = this.FL.xw; if (ok && x) { if (x.hv != null) { x.n = x.hv; x.nt = null; } this.flAct('xw:go'); } };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  },
  // a corridor for new rooms is as wide as the farm's others: the width most metres of its ways have (1.5 m where there is none yet; a road is no corridor)
  flCorW() { const by = {}; (this.M().paths || []).forEach((p) => { const w = Math.round(this.pathWm(p) * 100), P = this.pathPts(p); if (w < 120 || w > 320) return; by[w] = (by[w] || 0) + P.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - P[i].x, q.z - P[i].z), 0); }); const k = Object.keys(by).sort((a, b) => by[b] - by[a])[0]; return k ? +k : 150; },
  // Duplicate room: a copy is dragged to where it goes (or its place is clicked): beside the room on either side, some way off, or over a corridor in front of the door. The other copies follow
  flDupPlaces(r) {
    const p = this.FL.pk, was = Object.assign({}, p), out = [], live = this.flDupLive; this.flDupLive = true;
    // (each place with the usual gap, and how far a copy goes when the gap is a metre more)
    const g0 = this.flDupGap(r), get = (o) => { Object.assign(p, o); return this.flDupGhosts(r).slice(); };
    const cw = this.flCorW(); [[0, false], [0, true], [p.across || cw, false], [p.across || cw, true]].forEach((q) => { const o = { across: q[0], back: q[1] }; out.push(Object.assign({}, o, { g: get(Object.assign({ gap: g0 }, o)), g1: get(Object.assign({ gap: g0 + 100 }, o)) })); });
    delete p.gap; Object.assign(p, was, { across: was.across || 0, back: !!was.back }); this.flDupLive = live; return out;
  },
  flDupTo(r, places, i, X, Z) {
    const p = this.FL.pk; if (!p) return; const dn = this.flFacing(r) % 2 === 1, g0 = this.flDupGap(r), at = (q) => { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; return dn ? [z, x] : [x, z]; }, P = dn ? [Z, X] : [X, Z], R = this.fp(r), mid = dn ? (R.x0 + R.x1) / 2 : (R.z0 + R.z1) / 2, half = (dn ? R.x1 - R.x0 : R.z1 - R.z0) / 2; let best = null;
    places.forEach((o) => {
      const q = o.g[i], q1 = o.g1[i]; if (!q) return; const a = at(q), k = q1 ? at(q1)[0] - a[0] : 0, m = Math.abs(k) > 0.2 && Math.abs(k) < 60 ? Math.max(-g0 / 100, (P[0] - a[0]) / k) : 0, w = o.across ? P[1] - a[1] : 0, d = Math.hypot(P[0] - a[0] - k * m, o.across && (Math.abs(a[1] - mid) >= 1 || Math.abs(w) > half) ? w * 0.6 : P[1] - a[1]) + Math.abs(m) * 0.15 - (!!o.across === !!p.across ? 0.5 : 0);
      // (a copy on the room's own side of the corridor stands where it does in a row: a hand that goes a little to the side means no corridor)
      if (!best || d < best.d - 1e-6) best = { d: d, o: o, a: a, m: m };
    }); if (!best) return;
    const o = best.o, ex = { across: o.across, back: o.back }; let gap = Math.round((g0 + best.m * 100) / 10) * 10; if (gap < 70) gap = 0; if (Math.abs(gap - g0) < 70) gap = g0; ex.gap = Math.min(10000, gap);
    if (o.across) { const sg = Math.sign(best.a[1] - mid) || 1; let w = Math.round((o.across / 100 + sg * (P[1] - best.a[1])) * 10) * 10; if (Math.abs(best.a[1] - mid) < 1) w = o.across; { const cw = this.flCorW(); if (Math.abs(w - cw) < 50) w = cw; } ex.across = Math.max(150, Math.min(2000, w)); }
    if ((p.across || 0) !== ex.across || !!p.back !== ex.back || p.gap !== ex.gap) { Object.assign(p, ex, { backSet: true, end: false }); this.FL.dupgTxt = null; this.FL.dupcTxt = null; this.flBump(); }
  },
  flDupOver(e) { const r = this.flRoom(), q = this.pathGround(e); return !r || !r.at || !q ? -1 : this.flDupGhosts(r).findIndex((g) => q.x >= g.x0 && q.x <= g.x1 && q.z >= g.z0 && q.z <= g.z1); },
  flDupDown(e) {
    const r = this.flRoom(), q0 = this.pathGround(e); if (!r || !r.at || !q0) return false; const i = this.flDupOver(e); if (i < 0) return false; e.preventDefault(); e.stopPropagation(); if (this.stopOrbit) this.stopOrbit(); this.tw = null;
    const g = this.flDupGhosts(r)[i], c = [(g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2], pl = this.flDupPlaces(r); let moved = false; this.flDupLive = true;
    const mv = (ev) => { if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return; if (!moved) { moved = true; this.shield('grabbing'); } const q = this.pathGround(ev, q0.y); if (q) this.flDupTo(r, pl, i, c[0] + q.x - q0.x, c[1] + q.z - q0.z); };
    const up = () => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); this.unshield(); this.flNoPick = performance.now(); this.flLaneT = performance.now(); const bb = this.flEl.getBoundingClientRect(), gs = this.flDupGhosts(r); this.flDupLive = false; if (moved && gs.some((g) => { const q = this.pathScr((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2), x = q.x - bb.left, y = q.y - bb.top; return x < 30 || y < 90 || x > bb.width - 390 || y > bb.height - 90; })) this.reframe(450); this.flBump(); };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true); return true;
  },
  // what is typed in the walkway across card, as it stands
  // after which pen a walkway across can come
  flXwN() { const x = this.FL.xw, L = x && this.flLane(this.flGeom(), x.lane); return { n: '', lo: 1, hi: Math.max(1, (L ? L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0) : 2) - 1) }; },
  flXwRead() {
    const x = this.FL.xw; if (!x) return;
    if (x.nt != null) { const n = this.flNum(x.nt, this.flXwN()); x.n = n != null ? n : x.was != null ? x.was : x.n; x.nt = x.was = null; }
    if (x.wt != null) { const c = this.flNum(x.wt, FL_XW); if (c != null) x.w = c; x.wt = null; }
  },
  // a number of the card Duplicate room is what was typed (c), or all of them as they were before that (k: '')
  flDupIn(k, c) {
    const F = this.FL, D = F.pk; if (!D) return;
    if (!k) { if (F.dupWas) Object.assign(D, F.dupWas); F.dupWas = F.dupTxt = F.dupcTxt = F.dupgTxt = null; if (D.dup) this.flDupWay(this.flRoom()); return; }
    if (k === 'dupn') { D.dup = c; this.flDupWay(this.flRoom()); } else if (k === 'dupc') { if (D.across) D.across = c; } else { D.gap = c; D.hole = D.end = false; }
  },
  flDupGap(r) {
    // copies stand along the wall the main door is in: across (east) or, when that door looks to a side, down (south)
    const dn = this.flFacing(r) % 2 === 1, a0 = dn ? 'z0' : 'x0', a1 = dn ? 'z1' : 'x1', c0 = dn ? 'x0' : 'z0', c1 = dn ? 'x1' : 'z1';
    // a door in the wall the copies stand beside opens on a yard, never into the next barn
    const gm = this.E.roomGeom(r, this.tmap()), yard = gm.doors.some((x) => ((r.rot || 0) / 90 + ['front', 'right', 'back', 'left'].indexOf(x.side)) % 2 === (dn ? 0 : 1)) ? 600 : 0;
    // and they keep the distance the rooms of the same name already keep
    const f = this.fp(r), base = (x) => x.name.replace(/\s*\d+[a-z]?$/i, '').toLowerCase(), row = [f];
    this.M().rooms.forEach((x) => { if (x === r || !x.at || base(x) !== base(r)) return; const q = this.fp(x); if (q[c1] <= f[c0] || q[c0] >= f[c1]) return; row.push(q); });
    // (the usual distance between them: one passage left open in a long row is not repeated)
    row.sort((p, q) => p[a0] - q[a0]); const ds = row.slice(1).map((q, i) => q[a0] - row[i][a1]).filter((d) => d > -0.01 && d < 8).sort((p, q) => p - q);
    // (barns, houses and sheds are buildings of their own: they stand 10 m apart until two of them say otherwise)
    // (the only one of its name: the distance the rooms of its section keep beside each other)
    if (!ds.length && r.section) { const all = [f]; this.M().rooms.forEach((x) => { if (x === r || !x.at || x.section !== r.section) return; const q = this.fp(x); if (q[c1] > f[c0] && q[c0] < f[c1]) all.push(q); }); all.sort((p, q) => p[a0] - q[a0]); all.slice(1).map((q, i) => q[a0] - all[i][a1]).filter((d) => d > -0.01 && d < 4).sort((p, q) => p - q).forEach((d) => ds.push(d)); }
    return Math.max(yard, ds.length ? Math.round(ds[(ds.length - 1) >> 1] * 100) : /\b(barn|house|shed|building)\b/i.test(r.name) ? 1000 : 0);
  },
  flRoomAct(k, v, w, el) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r) return false;
    if (k === 'dup') {
      const n = (x) => Math.max(1, Math.min(40, x)), rd = [['dupn', F.dupTxt, FL_NROOM], ['dupc', F.dupcTxt, FL_COR], ['dupg', F.dupgTxt, FL_APART]].filter((q) => q[1] != null), got = rd.map((q) => this.flNum(q[1], q[2]));
      if (got.some((c) => c == null)) this.flDupIn(''); else rd.forEach((q, i) => this.flDupIn(q[0], got[i])); F.dupWas = F.dupTxt = F.dupcTxt = F.dupgTxt = null; if (v === 'go' && this.flRefused()) { this.flBump(); return true; } /* (the press on Add left a number that can not be: the reason is read first) */
      if (v === 'row') { F.pk.across = 0; this.flDupWay(r); this.flBump(); return true; }
      if (v === 'cor') { F.pk.across = F.pk.across || this.flCorW(); this.flDupWay(r); this.flBump(); return true; }
      if (v === 'on' || v === 'back') { F.pk.back = v === 'back'; F.pk.backSet = true; this.flBump(); return true; }
      if (v === 'along' || v === 'pairs') { F.pk.pairs = v === 'pairs'; this.flBump(); return true; }
      if (v === 'open') { F.pk = { k: 'room', dup: 1 }; this.flDupWay(r); F.focusReq = 'dupn'; } else if (v === 'close') F.pk = { k: 'room' };
      else if (v === 'less' || v === 'more') { const ae = document.activeElement; if (ae && ae.getAttribute && ae.getAttribute('data-fl-in') === 'dupn') ae.blur(); /* (the field that has the cursor would keep its old number) */ F.pk.dup = n(F.pk.dup + (v === 'more' ? 1 : -1)); this.flDupWay(r); }
      else if (v === 'go') { const c = F.pk.dup, cor = F.pk.across || 0, gap = F.pk.gap != null ? F.pk.gap : this.flDupGap(r), o = { back: !!F.pk.back, pairs: !!F.pk.pairs }; this.flClearAll(); this.doDuplicate([r.id], c, false, gap, cor, o); return true; }
      this.flBump(); return true;
    }
    if (k === 'shape') return this.flShapeAct(v);
    const dv = this.Dv().room[r.id];
    if (k === 'addcancel') { this.flAddOff(); return true; }
    if (k === 'devk') { if (this.flDevNo(v)) return true; F.addDev = F.addDev === v ? null : v; this.flBump(); return true; }
    if (k === 'devlane') { this.flAddDevLane(+v); return true; }
    if (k === 'dto') { this.flDoorSet(+v); return true; }
    if (k === 'dmain') { const i = F.pk && F.pk.i; if (i == null) return true; this.flop({ op: 'set_main_door', room: r.id, door: i }, 'Make this the main door'); const n = this.Dv().room[r.id], j = n ? n.doors.findIndex((x) => x.main) : -1; F.pk = { k: 'door', i: j >= 0 ? j : i }; this.flBump(); return true; }
    if (k === 'dwall') { this.flDoorWall(v); return true; }
    if (k === 'ddel') { this.flDoorDel(); return true; }
    if (k === 'dvdel') { this.flDevDel(); return true; }
    if (k === 'txok') { const key = v + (w == null ? '' : ':' + w), t = this.flEl.querySelector('[data-fl-in="' + key + '"]'); if (t) { this.flRoomIn(key, t.value, true); t._done = true; t.blur(); } return true; }
    if (k === 'dvlane') { this.flDevLane(+v, w === 'off'); return true; }
    if (k === 'rside') { const flip = v === 'R'; if ((r.aLeft === false) === flip) return true; this.flop({ op: 'set_room', room: r.id, aLeft: !flip }, 'Move lane ' + this.E.rowNames(r)[0] + ' to the other side'); return true; }
    if (k === 'likeroom') { this.twPickStart(); return true; }
    if (k === 'rmback') { const w = this.flWas(r); if (!w) return true; const nm = r.name, all = (q) => JSON.stringify(Object.keys(q).filter((x) => x !== 'name' && x !== 'aside').sort().map((x) => [x, q[x]])), only = all(w) === all(r); this.flClearAll(); const res = this.flop({ op: 'room_back', room: r.id, was: w }, 'Put ' + nm + ' back as it was'); if (!res.problems.length) { this.twIn = null; /* (which rooms are like it is looked up anew: what it was made like in between is no change to pass on) */ const st = res.changes.filter((c) => / stays in /.test(c)); const n1 = this.roomById(r.id).name, kept = n1 !== w.name; /* (its old name belongs to another room by now) */ this.flMsg((kept && only ? '' : n1 + ' is as it was' + (kept ? ' · ' : '')) + (kept ? 'It is still called ' + n1 + ': another room is called ' + w.name + ' now' : '') + (st.length === 1 ? ' · ' + st[0] : st.length ? ' · ' + st.length + ' codes stay in other rooms' : ''), true); this.reframe(500); } this.flBump(); return true; }
    if (k === 'likeothers') { this.twMakeStart(); return true; }
    if (k === 'rowsturn') { const s = F.sel, cnt = () => this.flRoom().lanes.reduce((n, l) => n + (l.runs || []).reduce((m, x) => m + (x.space ? 0 : x.n || 0), 0), 0), n0 = cnt(); if (!this.flop({ op: 'turn_rows', room: r.id }, 'Turn the rows of ' + r.name).problems.length) { if (s) F.sel = { lane: s.lane, run: s.run }; this.reframe(500); /* (fewer pens fit the other way: that is said, with Undo beside it) */ const n1 = cnt(); if (n1 !== n0) this.flMsg('The rows are turned: ' + (n1 === 1 ? '1 pen fits' : n1 + ' pens fit') + ' this way, it had ' + n0, true); } this.flBump(); return true; }
    if (k === 'rmdel') { const id = r.id; this.flClearAll(); this.doDelete('room', [id]); return true; }
    return false;
  },
  // a number typed in the card of a room or a lane: null when it can not be taken. Then the line says why, and the old one stands again
  flNum(t, o) { const q = numOf(t, o); if (q.no) this.flMsg(q.no); else { if (!this.FL.msgUndo && !this.FL.msgAct) this.FL.msg = ''; if (q.v == null) this.flBump(); } return q.v == null ? null : q.v; },
  // the room's name, size and the device code typed in the cards (Enter or leaving the field)
  // the number of a field is still the one that stood there when the cursor came into it: Enter in it, or leaving it, asks for nothing (a walkway of 15 cm keeps them, though nobody can ask for one so narrow)
  flInSame(k, val) { const q = this.flInWas; return !!q && q.k === k && q.v === val && !/^(rmname|dvcode|sp:)/.test(k); },
  // (a number typed, and then the one that stood there before: all is as it was before the first one, what gave way for it too)
  flTyBack(k, v) {
    const F = this.FL, h = this.hist, W = this.flInWas || this.flInV; if (!h) return false; this.checkpoint(); const top = h.past[h.past.length - 1], at = JSON.stringify([F.sel && F.sel.lane, F.pk]), t = F.ty; F.ty = W && W.k === k ? { k: k, v: W.v, at: at, json: h.cur } : null;
    if (!t || !top || t.k !== k || t.at !== at || t.json !== top.json || t.v !== v || !W || W.v === v) return false;
    F.ty = null; F.rmIn = null; const s = F.sel, pk = F.pk; this.say(top.label, top.key); this.restoreDoc(t.json); F.sel = s; F.pk = pk; this.flBump(); return true;
  },
  flRoomIn(k, val, final) {
    const F = this.FL, r = this.flRoom(); if (!r) return;
    if (final && /^(rm[wl]|dr?w|dof|ww)$|^(wk|pz|gw):/.test(k) && this.flTyBack(k, String(val).trim())) return;
    if (k === 'rmname') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const nm = String(val || '').trim();
      if (nm && nm !== r.name) this.flop({ op: 'rename', room: r.id, name: nm }, 'Rename the room'); else this.flBump();
      return;
    }
    if (k === 'ww') { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const v = this.flNum(val, FL_WAY); if (v != null) this.flWalkSet(v); return; }
    if (k.indexOf('sp:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; this.flNameSpace(+k.slice(3), val); return; }
    if (k.indexOf('pz:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const q = k.split(':'), g = this.flGeom(), L = F.sel && this.flLane(g, F.sel.lane), ru = L && L.runs[+q[2]], t = ru && this.M().types.find((x) => x.id === ru.type), cm = this.flNum(val, { lo: 40, hi: FL_PENMAX, cm: t && !t.space && /^(gest|free|farrow)/.test(PEN_KIT.baseOf(t) || '') ? 10 : 100 }); if (cm != null) this.flPenSize(+q[2], q[1], cm); return; }
    if (k.indexOf('pp:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const n = this.flNum(val, FL_NPIG); if (n != null) this.flPenPigs(+k.slice(3), n); return; }
    if (k.indexOf('gw:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const v = this.flNum(val, FL_WAY), run = +k.slice(3), g = this.flGeom(), L = F.sel && this.flLane(g, F.sel.lane), ru = L && L.runs[run]; if (ru && v != null) { const cm = v; if (cm !== (ru.gap || 0)) { const res = this.flop(this.flWalkOp(g, { lane: F.sel.lane, run: run }, cm).reverse(), 'Walkway in lane ' + L.ln.name); if (!res.problems.length && res.info) F.sel = { lane: F.sel.lane, run: res.info.run }; if (!cm) this.flWalkOff(true); } } this.flBump(); return; }
    if (k.indexOf('wk:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const v = this.flNum(val, FL_OFF); if (v != null) this.flWalk(k.slice(3), v, true); return; }
    if (k === 'drw') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const v = this.flNum(val, { lo: 60, hi: 1200, cm: 60 }), i = F.pk && F.pk.k === 'door' ? F.pk.i : null, D = i != null && this.Dv().room[r.id].doors[i];
      if (D && v != null && Math.abs(v - D.w) >= 1) this.flop({ op: 'set_door', room: r.id, door: i, w: v }, 'Change the width of the door'); else this.flBump();
      return;
    }
    if (k === 'dof') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const i = F.pk && F.pk.k === 'door' ? F.pk.i : null, g = this.flGeom(), c = i != null && this.flDoorCorner(r, g, i), hi = c ? Math.max(0, c.len - c.w - 10) : 0, v = c ? this.flNum(val, { lo: 0, hi: hi, cm: cmFrom(hi) }) : null;
      if (v == null || Math.abs(v - c.cm) < 1) { this.flBump(); return; }
      const n0 = this.flNumFrom(), to = (w) => ({ op: 'move_door', room: r.id, door: i, offset: Math.round(c.first ? v + w / 2 : c.len - v - w / 2) });
      // (beside another door it gets narrower: the side that was typed stays where it was typed)
      let w = c.w; for (let j = 0; j < 8; j++) { const q = this.E.applyOps(this.M(), [to(w)]), r2 = q.doc && !q.problems.length && q.doc.rooms.find((x) => x.id === r.id), d2 = r2 && this.E.roomGeom(r2, this.tmap()).doors[i]; if (!d2 || Math.abs(d2.w - w) < 1) break; w = d2.w; }
      this.flop(to(w), 'Move the door'); this.flNumSay(n0); this.flBump(); return;
    }
    if (k === 'dw') { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const v = this.flNum(val, FL_OFF); if (v != null) this.flWalkSet(v, this.flDoorWalk(this.flGeom())); return; }
    if (k === 'rmw' || k === 'rml') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const cm = this.flNum(val, { lo: 60, hi: 30000 }); if (cm == null) return;
      const s = this.flSize(r), W = k === 'rmw' ? cm : s.W, L = k === 'rml' ? cm : s.L;
      if (W === s.W && L === s.L) { this.flBump(); return; }
      F.based = r.id; this.flEnsureBase();
      // (a new size is a new picture: the whole room comes into view)
      if (!this.flop({ op: 'set_room_size', room: r.id, w: W, l: L, side: this.E.sizeSide(this.M(), r, k === 'rmw' ? 0 : 1), clear: true, push: true }, 'Change the room size').problems.length) this.reframe(450);
      return;
    }
    if (k === 'dvcode') {
      if (final) { this.flCodeSave(); return; }
      const id = F.pk && F.pk.k === 'dev' ? F.pk.id : ''; if (F.dvIn && F.dvIn.id !== id) this.flCodeSave();
      if (id) F.dvIn = { id: id, v: String(val || '') };
    }
  },
  // the typed code goes to the device it was typed for, also when another thing is picked by now. That it is saved is said once the press that left the field is over: that press may have a message of its own
  flCodeSave() {
    const F = this.FL, r = this.flRoom(), q = F.dvIn; F.dvIn = null; const d = q && r && this.dvOf(q.id), code = d ? q.v.normalize('NFKC').trim() : '';
    if (!d || code === (d.code || '')) { this.flBump(); return; }
    const nm = this.flDevThe(d); if (this.flop({ op: 'set_device', room: r.id, device: d.id, code: code, model: d.model || '' }, code ? 'Give ' + nm + ' its code' : 'Take the code off ' + nm).problems.length) return;
    this.checkpoint(); const n = this.hist.past.length, tell = () => { if (this.flDown) { this.flAfterUp = tell; return; } if (this.FL === F && this.flowOn() && !F.msg && this.hist.past.length === n) this.flMsg('Code saved', 'own'); }; tell();
  },
  // ----- devices -----
  // a feeder device is the feed line (a pen's feeder is one of its parts: one name, one meaning)
  flDevName(kind) { const k = (this.devKinds ? this.devKinds() : []).find((x) => x.id === kind); return k ? k.name : 'Device'; },
  // a kind that goes along pens, in a room that has none in a lane
  flDevNo(kind) { const D = this.devServes(kind) === 'pens' && this.Dv().room[(this.flRoom() || {}).id]; return !!D && !D.pens.some((p) => p.shape == null); },
  // 'the camera', or 'camera 2' where there are more
  flDevThe(d) { const n = d.name.toLowerCase(); return (/ \d+$/.test(n) ? '' : 'the ') + n; },
  // 'a camera', 'an ammonia sensor', 'heat lamps'
  flDevA(kind) { const n = this.flDevName(kind).toLowerCase(); return (/s$/.test(n) ? '' : /^[aeiou]/.test(n) ? 'an ' : 'a ') + n; },
  // what Add device offers: every kind there is
  flDevGroups() {
    const have = {}; (this.devKinds ? this.devKinds() : []).forEach((x) => { have[x.id] = 1; });
    const G = [['Climate', [['climate'], ['fan'], ['temp'], ['nh3'], ['heat'], ['floor']]], ['Feed and water', [['feeder'], ['water']]], ['Watching', [['camera'], ['scale']]]];
    return G.map((g) => [g[0], g[1].filter((k) => have[k[0]])]).filter((g) => g[1].length);
  },
  flAddDevAt(e) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), kind = F.addDev; if (!r || !rm || !kind) return;
    const spot = this.deviceSpotAt(e, rm, kind); if (!spot || spot.pens) return;
    const res = this.flop(Object.assign({ op: 'add_device', room: r.id, kind: kind }, spot), 'Add ' + this.flDevA(kind));
    if (res.problems.length || !res.made || !res.made.length) return;
    this.flAddEnd(); this.flPick({ k: 'dev', id: res.made[res.made.length - 1] });
  },
  flAddDevLane(i, some) {
    const F = this.FL, r = this.flRoom(), kind = F.addDev, dv = this.Dv().room[r.id]; if (!kind || !dv) return;
    const pens = some || dv.pens.filter((p) => p.lane === i && p.shape == null).map((p) => p.code); if (!pens.length) return;
    const res = this.flop({ op: 'add_device', room: r.id, kind: kind, pens: pens }, 'Add ' + this.flDevA(kind));
    if (res.problems.length || !res.made || !res.made.length) return;
    this.flAddEnd(); this.flPick({ k: 'dev', id: res.made[res.made.length - 1] });
  },
  // a lane in the device card: one it serves, whole or in part, comes off, as the tick on the map does; one it does not serve comes on whole. The only lane is not taken off: served in part, a click makes it whole
  flDevLane(k, off) {
    const F = this.FL, r = this.flRoom(), dv = this.Dv().room[r.id], d = dv && F.pk && dv.devices.find((x) => x.id === F.pk.id); if (!d) return;
    const ps = dv.pens.filter((p) => p.lane === k && p.shape == null).map((p) => p.code), whole = ps.every((c) => d.pens.indexOf(c) >= 0), all = off || whole || (ps.some((c) => d.pens.indexOf(c) >= 0) && d.pens.some((c) => ps.indexOf(c) < 0));
    const next = all ? d.pens.filter((c) => ps.indexOf(c) < 0) : d.pens.concat(ps.filter((c) => d.pens.indexOf(c) < 0));
    if (!next.length) { this.flMsg('It serves one lane at least'); return; }
    const ln = this.flLn(this.flGeom(), k);
    this.flop({ op: 'set_device_pens', room: r.id, device: d.id, pens: this.dvOrder(next) }, (all ? 'Take lane ' : 'Add lane ') + (ln ? ln.name : '') + (all ? ' off ' : ' to ') + this.flDevThe(d));
  },
  flDevDel() {
    const F = this.FL, r = this.flRoom(), d = F.pk && F.pk.k === 'dev' ? F.pk.id : null; if (!r || !d) return;
    const x = (this.Dv().room[r.id].devices || []).find((q) => q.id === d), nm = x ? x.name : 'Device';
    F.pk = null;
    const res = this.flop({ op: 'remove_device', room: r.id, device: d }, 'Delete ' + (x ? this.flDevThe(x) : 'the device'));
    if (!res.problems.length) this.flMsg(nm + ' deleted', true);
  },
  // ----- doors -----
  // the place on a wall nearest the pointer (cm along the wall), two metres from another door; one wall only when given
  // (sh: how far the door in the hand stood from the pointer when it was taken, across and along the room: its name stands beside the wall, and the door came to stand under the pointer, a metre off)
  flDoorSpot(e, rm, skip, wallI, maxD, sh) {
    this.dsFull = false; if (!rm) return null;
    const uv = this.uvAt(e, rm); if (!uv) return null;
    const r = rm.r, g = this.E.roomGeom(r, this.tmap()), cps = this.E.cornersOf(r, g);
    const P = [uv[0] * 100 + (sh ? sh[0] : 0), uv[1] * 100 + (sh ? sh[1] : 0)], sg = this.E.polyArea(cps) >= 0 ? 1 : -1;
    let best = null;
    cps.forEach((a, i) => {
      if (wallI != null && i !== wallI) return;
      const b = cps[(i + 1) % cps.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 60) return;
      const t = Math.max(0, Math.min(1, ((P[0] - a[0]) * dx + (P[1] - a[1]) * dz) / (len * len)));
      const dist = Math.hypot(P[0] - (a[0] + dx * t), P[1] - (a[1] + dz * t));
      if (!best || dist < best.dist) best = { i: i, dist: dist, a: a, len: len, t: t, tu: dx / len, tv: dz / len };
    });
    // (a new door goes on the wall the pointer is ON: a wall stands 2 m high, so the floor behind the pointer can be nearer to the wall round the corner)
    if (skip < 0 && wallI == null) { const on = this.flWallUnder(e, rm, cps, sg); if (on) best = on; }
    if (!best || (maxD != null && best.dist > maxD)) return null;
    let off = best.t * best.len;
    const horiz = Math.abs(best.tv) < 0.2, nu = sg * best.tv, nv = -sg * best.tu, stops = this.flDoorStops(r, g, cps, best, nu, nv, skip);
    if (horiz) {
      // on the walls across the lanes a door lands on an aisle when it is near one
      const lanes = g.lanes.slice().sort((p, q) => p.x0 - q.x0), way = (p, q) => { if (q - p >= 60) stops.push({ o: ((p + q) / 2 - best.a[0]) / best.tu }); }; let at = 0;
      lanes.forEach((ln) => { way(at, ln.x0); at = ln.x1; }); way(at, g.dW);
    }
    const own = skip >= 0 ? g.doors[skip] : null, set = own ? (own.set != null ? own.set : own.wall === best.i ? own.lim : undefined) : undefined, wd = this.E.doorWide(best.len, set), ed = this.E.doorEdge(best.len, set); let wide = wd;
    const others = g.doors.filter((x, k) => k !== skip && x.wall === best.i), clash = (o) => others.some((x) => this.E.doorClash(x, { offset: o, w: wd }));
    // the catch is as short on the screen from near by as from far off: closer in, any place beside it can be had
    const px = (o) => this.flScr(rm, best.a[0] + best.tu * o, best.a[1] + best.tv * o), s0 = px(off), s1 = px(off + 50), held = doorCatch(stops.filter((q) => q.o >= ed && q.o <= best.len - ed && !clash(q.o)), off, Math.min(60, 500 / (Math.hypot(s1.x - s0.x, s1.y - s0.y) || 1)));
    const raw = held ? held.o : this.stepAt(off, own && own.wall === best.i ? own.offset : null, 10);
    off = Math.max(ed, Math.min(best.len - ed, raw));
    if (clash(off)) {
      const alt = []; others.forEach((x) => { const by = (x.w + wd) / 2 + 40; alt.push(x.offset - by, x.offset + by); });
      const ok = alt.filter((o) => o >= ed && o <= best.len - ed && !clash(o)).sort((p, q) => Math.abs(p - off) - Math.abs(q - off));
      // close by there is a place for a whole door; else it goes where the pointer is, as wide as the doors beside it leave room for
      const e0 = this.E.doorEdge(best.len, own && own.set != null ? own.set : 60), at = Math.max(e0, Math.min(best.len - e0, raw)), fit = this.E.doorFits(g.doors, best.i, best.len, at, own ? own.set : undefined, skip);
      if (ok.length && (!fit || Math.abs(ok[0] - raw) <= wd + 40)) off = ok[0]; else if (fit) { off = at; wide = Math.max(40, Math.min(wd, 2 * (Math.min.apply(null, others.map((x) => Math.abs(x.offset - at) - (x.set != null ? x.w / 2 : Math.min(x.w, 60) / 2))) - 20), 2 * Math.min(at, best.len - at) - 20)); } else { this.dsFull = true; return null; } // (the wall is taken there)
    }
    const out = !!(r.outline && r.outline.length), pu = best.a[0] + best.tu * off, pv = best.a[1] + best.tv * off;
    return { line: held && r.at ? [this.E.worldAt(r, g, pu, pv), held.to || this.E.worldAt.apply(null, [r, g].concat(acrossTo(cps, pu, pv, -nu, -nv)))] : null, wall: best.i, wallName: out ? best.i : ['front', 'right', 'back', 'left'][best.i % 4], offset: Math.round(off), w: wide, dist: best.dist, horiz: horiz, pu: pu, pv: pv, nu: nu, nv: nv };
  },
  // where a door on this wall catches (o: cm along it): opposite a door across the room or across a corridor (to: that door, site cm), and the middle of the wall
  flDoorStops(r, g, cps, w, nu, nv, skip) {
    const out = [];
    if (r.at) {
      const at = (u, v) => this.E.worldAt(r, g, u, v), a = at(w.a[0], w.a[1]), b = at(w.a[0] + w.tu, w.a[1] + w.tv), n = at(w.a[0] + nu, w.a[1] + nv), F = this.M().rooms.filter((q) => q.at).map((q) => Object.assign({ id: q.id }, this.fp(q))), me = F.find((f) => f.id === r.id);
      const near = F.filter((f) => f.x0 < me.x1 + 6 && f.x1 > me.x0 - 6 && f.z0 < me.z1 + 6 && f.z1 > me.z0 - 6);
      doorsAcross(this.E.doorSites(this.M(), near.map((f) => f.id)), near, { room: r.id, k: skip, x: a.x, z: a.z, tx: b.x - a.x, tz: b.z - a.z, nx: n.x - a.x, nz: n.z - a.z }).forEach((q) => out.push(q));
    }
    return out.concat({ o: w.len / 2 });
  },
  // the thin line that shows while a door is held by such a place
  flDoorLine(sp) { const F = this.FL, l = sp && sp.line || null, k = l ? l.map((p) => Math.round(p.x) + ',' + Math.round(p.z)).join() : ''; if (k === (F.dlK || '')) return; F.dlK = k; F.dl = l; this.flBump(); },
  // is the pointer on a wall of the room, or a little past one? (a wall full of doors counts too)
  flOnWall(e, rm) { return !!this.flDoorSpot(e, rm, -1, null, 160) || this.dsFull; },
  // the standing wall of the open room the pointer is on: the first one the line of sight meets
  flWallUnder(e, rm, cps, sg) {
    const T = this.T, b = this.renderer.domElement.getBoundingClientRect(), TW = rm.gm.TW, PAD = 0.08;
    this.ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.camera);
    rm.g.updateMatrixWorld(true);
    const p = rm.g.worldToLocal(this.ray.ray.origin.clone()), q = rm.g.worldToLocal(this.ray.ray.origin.clone().add(this.ray.ray.direction));
    // (u along the front wall, v to the back, h up; metres)
    const o = [p.x - rm.X0, rm.Z0 - p.z, p.y], d = [q.x - p.x, p.z - q.z, q.y - p.y];
    let best = null;
    cps.forEach((a, i) => {
      const c = cps[(i + 1) % cps.length], dx = c[0] - a[0], dv = c[1] - a[1], len = Math.hypot(dx, dv); if (len < 60) return;
      const tu = dx / len, tv = dv / len, nu = sg * tv, nv = -sg * tu, L = len / 100, au = a[0] / 100, av = a[1] / 100;
      const so = [(o[0] - au) * tu + (o[1] - av) * tv, (o[0] - au) * nu + (o[1] - av) * nv, o[2]], sd = [d[0] * tu + d[1] * tv, d[0] * nu + d[1] * nv, d[2]];
      const lo = [-TW - PAD, -PAD, this.Y.YF - PAD], hi = [L + TW + PAD, TW + PAD, this.Y.YF + this.Y.WC]; let t0 = 0, t1 = Infinity;
      for (let k = 0; k < 3; k++) { if (Math.abs(sd[k]) < 1e-9) { if (so[k] < lo[k] || so[k] > hi[k]) return; continue; } const x = (lo[k] - so[k]) / sd[k], y = (hi[k] - so[k]) / sd[k]; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); }
      if (t0 > t1) return;
      if (!best || t0 < best.at - 1e-6) best = { at: t0, i: i, dist: 0, a: a, len: len, t: Math.max(0, Math.min(1, (so[0] + sd[0] * t0) / L)), tu: tu, tv: tv };
    });
    return best;
  },
  // Add door: the door shows on the wall under the pointer
  flDoorGhost(e) {
    const rm = this.flRm(), T = this.T; if (!rm) return;
    const sp = this.flDoorSpot(e, rm, -1, null, 160); this.flDoorLine(sp);
    if (!this.dgh) { this.dgh = new T.Mesh(this.unitBox, this.mat.ghost); this.dgh.renderOrder = 6; this.scene.add(this.dgh); }
    if (!sp) { if (this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } return; }
    const TW = rm.gm.TW, K = 0.01, lp = new T.Vector3(rm.X0 + sp.pu * K + sp.nu * TW / 2, this.Y.YF, rm.Z0 - sp.pv * K - sp.nv * TW / 2);
    rm.g.updateMatrixWorld(true);
    this.dgh.position.copy(rm.g.localToWorld(lp)); this.dgh.rotation.y = rm.g.rotation.y + Math.atan2(sp.nu, -sp.nv); this.dgh.scale.set(sp.w / 100 + 0.1, 0.9, TW + 0.5);
    this.dgh.visible = true; this.dirty = true;
  },
  flAddDoor(sp) {
    const r = this.flRoom(), dv = this.Dv().room[r.id], n0 = dv ? dv.doors.length : 0;
    const res = this.flop({ op: 'add_door', room: r.id, wall: sp.wallName, offset: sp.offset }, 'Add a door');
    if (res.problems.length) return;
    const n1 = this.Dv().room[r.id], j = n1 && n1.doors.length > n0 ? n0 : -1;
    this.flAddEnd(); this.flPick({ k: 'door', i: j >= 0 ? j : n0 });
  },
  // the door into another wall: as near the middle as it opens on a walkway, else where there is space for it
  flDoorWall(wall) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.pk && F.pk.i, d = g && g.doors[i]; if (!d || d.side === wall) return;
    if (d.main && this.flBare(r)) { this.flop({ op: 'face_room', room: r.id, to: (((Math.round((r.rot || 0) / 90)) % 4) + ['front', 'right', 'back', 'left'].indexOf(wall)) % 4 }, 'Move the door to another wall'); this.flBump(); return; }
    const ps = this.Dv().room[r.id].pens, W = g.W, L = this.flWall(g), side = wall === 'left' || wall === 'right', len = side ? L : W, w = (d.w || 160) / 2;
    const at = (o) => (wall === 'front' ? [o, 60] : wall === 'back' ? [W - o, L - 60] : wall === 'right' ? [W - 60, o] : [60, L - o]);
    const shut = (o) => ps.some((p) => { const q = at(o); return Math.abs(p.u - q[0]) < p.su / 2 + (side ? 40 : w * 0.8) && Math.abs(p.v - q[1]) < p.sv / 2 + (side ? w * 0.8 : 40); });
    const at0 = (x) => (x.side === 'left' ? L - x.offset : x.offset);
    const all = []; for (let k = 0; k <= len / 2; k += 20) all.push(len / 2 + k, len / 2 - k);
    const list = all.filter((o) => o > w + 20 && o < len - w - 20);
    // in a long wall it comes at the end it was near before (in the walkway before the first pens, a doorway it had in the other long wall
    // stays level), and not on the pens' noses while there is a free place
    const v0 = d.side === 'front' ? 95 : d.side === 'back' ? L - 95 : at0(d), faced = (o) => ps.some((p) => { const q = at(o); return Math.abs(p.u - q[0]) < p.su / 2 + 200 && Math.abs(p.v - q[1]) < p.sv / 2 + w; });
    if (side) list.sort((a, b) => Math.abs(at(a)[1] - v0) - Math.abs(at(b)[1] - v0));
    const best = (side ? list.filter((o) => !shut(o) && !faced(o)) : []).concat(list.filter((o) => !shut(o)), list), n = Math.min(best.length, 120);
    for (let k = 0; k < n; k++) { const op = { op: 'move_door', room: r.id, door: i, wall: wall, offset: Math.round(best[k]) }, t = JSON.parse(JSON.stringify(this.M())); if (this.E.applyOps(t, [op], { mutate: true }).problems.length) continue; const n0 = this.flNumFrom(); this.flop(op, 'Move the door to another wall'); this.flNumSay(n0); this.flBump(); return; }
    this.flMsg('No space for a door in that wall');
  },
  // the pens are counted from the main door: when it goes to the other end of the room they get other numbers, and that is said
  flNumFrom() { const g = this.flGeom(), r = this.flRoom(), D = r && this.Dv().room[r.id]; return g && D && D.pens.length > 1 ? g.vflip + '|' + g.rev : ''; },
  flNumSay(n0) { const n = this.flNumFrom(); if (n0 && n && n !== n0) this.flMsg('The pens are now numbered from this door', true); },
  // a door: pressed and dragged it slides along its own wall; just clicked it opens its card
  flDoorDown(L, ev) {
    if (ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    // (the name of a door is easier to hit than it looks: above and below the word it leaves the press to the other door that is there)
    if (L.el && this.doorAt) { const b = L.el.getBoundingClientRect(), k = this.doorAt(ev); if (k != null && k !== L.door && Math.abs(ev.clientY - b.top - b.height / 2) > b.height / 2 - 9) L = { rm: L.rm, door: k }; }
    const F = this.FL, r = this.flRoom(), rm = (L && L.rm) || this.flRm(); if (!r || !rm || F.ed || L.door == null) return; this.flFinger(ev);
    const i = L.door, d0 = rm.gm.doors[i], wallI = d0 ? d0.wall : null, side0 = ((this.flGeom() || { doors: [] }).doors[i] || {}).side, x0 = ev.clientX, y0 = ev.clientY, n = (this.flDdN = (this.flDdN || 0) + 1), old = this.flDrawn() ? this.pathOld() : null;
    this.stopOrbit(); this.tw = null;
    let moved = false, last = null, also = []; const n0 = this.flNumFrom(), in0 = this.flAllIn();
    const sh = (() => { const q = d0 && this.uvAt({ clientX: x0, clientY: y0 }, rm), c = q && this.E.cornersOf(rm.r, this.E.roomGeom(rm.r, this.tmap())), a = c && c[d0.wall], b = c && c[(d0.wall + 1) % c.length]; if (!a) return null; const k = d0.offset * 100 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); return [a[0] + (b[0] - a[0]) * k - q[0] * 100, a[1] + (b[1] - a[1]) * k - q[1] * 100]; })();
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      // (with the card of another door open: the card is about the one in the hand)
      if (!moved) { F.pull = 'door'; if (F.pk && F.pk.k === 'door') F.pk = { k: 'door', i: i }; this.flBump(); } moved = true;
      // a door goes round a corner once the pointer is a metre nearer to the other wall (one that joins two rooms stays on its wall)
      const c0 = rm.gm.doors[i], at = c0 ? c0.wall : wallI, here = this.flDoorSpot(e, rm, i, at, null, sh), any = c0 && c0.to && c0.to.kind === 'room' ? null : this.flDoorSpot(e, rm, i, null, null, sh), sp = any && here && any.wall !== at && here.dist - any.dist > 100 ? any : here; if (!sp) return;
      this.shield(sp.horiz ? 'ew-resize' : 'ns-resize');
      this.flDoorLine(sp);
      const c1 = rm.gm.doors[i], cur = last || (c1 && [c1.wall, c1.offset * 100]); if (cur && cur[0] === sp.wall && Math.abs(cur[1] - sp.offset) < 1) return; last = [sp.wall, sp.offset];
      this.say('Move the door', 'fl:door:' + r.id + ':' + n);
      also = this.flAlso(r, this.flRaw({ op: 'move_door', room: r.id, door: i, wall: sp.wallName, offset: sp.offset })); this.sync([r.id]); this.dirty = true;
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); if (!moved && ev.type === 'pointercancel') return;
      this.unshield(); this.flLaneT = this.flNoPick = performance.now(); F.pull = ''; this.flDoorLine(null); if (also.length > 1) this.sync(also); // (the room behind the wall has this door too)
      { const c1 = this.flGeom().doors[i]; if (moved && d0 && c1 && c1.main && c1.side && c1.side !== side0 && this.flBare(r)) {
        // (an empty room: its lanes will run away from the door, and the door stays where it was let go)
        const at = this.flDoorXZ(rm, i); this.flRaw({ op: 'face_room', room: r.id, to: (((Math.round((r.rot || 0) / 90)) % 4) + ['front', 'right', 'back', 'left'].indexOf(c1.side)) % 4 }); this.sync([r.id]);
        const rm2 = this.flRm(), k2 = this.flGeom().doors.findIndex((x) => x.main), sp = at && k2 >= 0 ? this.flDoorOff(rm2, k2, at) : null; if (sp != null) { this.flRaw({ op: 'move_door', room: r.id, door: k2, offset: sp }); this.sync([r.id]); } this.dirty = true; } }
      // (the drawn paths that end at it go along, on to another wall too: part of the same step back)
      if (moved) { this.say('Move the door', 'fl:door:' + r.id + ':' + n); if (old) this.pathsMoved(old); }
      if (moved && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); else if (moved && this.pathSeal) this.pathSeal(); // (the suggested way to it follows)
      if (!(F.pk && F.pk.k === 'door' && F.pk.i === i)) this.flPick({ k: 'door', i: i }); else this.flBump();
      if (moved) this.flNumSay(n0);
      // (at another wall the letters and the name of the door stand at that side: the room is framed with them)
      if (moved && in0 && side0 !== (this.flGeom().doors[i] || {}).side) this.reframe(450, 'fit');
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
  },
  // where a door stands on the farm, and how far along its wall a point of the farm lies
  flDoorXZ(rm, i) { const g = this.E.roomGeom(rm.r, this.tmap()), d = g.doors[i], c = this.E.cornersOf(rm.r, g); if (!d || !c[d.wall]) return null; const a = c[d.wall], b = c[(d.wall + 1) % c.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = a[0] + (b[0] - a[0]) * d.offset / n, w = a[1] + (b[1] - a[1]) * d.offset / n; return this.E.worldAt ? this.E.worldAt(rm.r, g, u, w) : null; },
  flDoorOff(rm, i, at) { const g = this.E.roomGeom(rm.r, this.tmap()), d = g.doors[i], c = this.E.cornersOf(rm.r, g); if (!d || !c[d.wall] || !this.E.worldAt) return null; const p = this.E.worldAt(rm.r, g, c[d.wall][0], c[d.wall][1]), b = c[(d.wall + 1) % c.length], q = this.E.worldAt(rm.r, g, b[0], b[1]), n = Math.hypot(q.x - p.x, q.z - p.z) || 1, o = ((at.x - p.x) * (q.x - p.x) + (at.z - p.z) * (q.z - p.z)) / n; return Math.round(Math.max((d.w || 160) / 2 + 20, Math.min(n - (d.w || 160) / 2 - 20, o)) / 10) * 10; },
  flDoorDel() {
    const F = this.FL, r = this.flRoom(), i = F.pk && F.pk.k === 'door' ? F.pk.i : null, dv = this.Dv().room[r.id]; if (i == null || !dv || !dv.doors[i]) return;
    if (dv.doors[i].main) { this.flMsg('Make another door the main door first'); return; }
    F.pk = null;
    const res = this.flop({ op: 'remove_door', room: r.id, door: i }, 'Delete the door');
    if (!res.problems.length) this.flMsg('Door deleted', true);
  },
  // where a door can lead: the farm's own list when it gives one, else outside and the rooms nearest this one
  flDoorChoicesOf(r, i) {
    const fc = this.flDoorChoices || this.flDoorOptions;
    if (fc) { const c = fc.call(this, r.id, i); if (Array.isArray(c) && c.length) return c; }
    const D = this.Dv().room, me = D[r.id] && D[r.id].fp; if (!me) return [{ kind: 'out', label: 'Outside' }];
    const gap = (f) => Math.max(0, f.x0 - me.x1, me.x0 - f.x1) + Math.max(0, f.z0 - me.z1, me.z0 - f.z1);
    const near = this.M().rooms.filter((x) => x.id !== r.id && D[x.id] && D[x.id].fp).map((x) => ({ x: x, d: gap(D[x.id].fp) })).sort((a, b) => a.d - b.d).slice(0, 4);
    return [{ kind: 'out', label: 'Outside' }].concat(near.map((o) => ({ kind: 'room', roomId: o.x.id, label: o.x.name })));
  },
  flDoorSet(j) {
    const F = this.FL, r = this.flRoom(), i = F.pk && F.pk.k === 'door' ? F.pk.i : null; if (i == null || !this.flDoorSetTo) return;
    const c = this.flDoorChoicesOf(r, i)[j]; if (!c) return;
    this.flDoorSetTo(r.id, i, c); if (this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); this.flBump();
  },
  // the Delete key: the thing whose card is open
  flDelKey() {
    const F = this.FL, ed = F && F.ed; if (ed && ed.sel != null && !ed.drag && !this.flEdPulling) this.flEdAct('remove'); if (!F || ed || F.np) return;
    if (F.pk && F.pk.k === 'door') { this.flDoorDel(); return; }
    if (F.pk && F.pk.shape) { if (F.pk.c != null && this.E.stepCorner(this.flRoom().outline || [], F.pk.c)) this.flShapeAct('del'); return; }
    if (F.pk && F.pk.k === 'dev') { this.flDevDel(); return; }
    if (F.pk && F.pk.k === 'walk') { this.flWalkSet(0); return; }
    if (F.pk && F.pk.k === 'room' && !F.pk.dup) { this.flAct('rmdel'); return; }
    if (this.flOne() != null && !F.pick) { this.flOneDel(); return; }
    if (F.sel && F.sel.run != null && !F.pick && !this.flOnlySpace(this.flLane(this.flGeom(), F.sel.lane))) { this.flDelRun(F.sel.lane, F.sel.run); return; } // (a space on its own goes with its lane, as by the row in its card)
    if (F.sel && !F.pick) this.flDelLane(F.sel.lane);
  },
  // pointer moves with nothing held: the ghost of the door or device being added follows
  // the walkway under the pointer, when a click would pick it: shown, so it is seen that it can be picked
  flHovWalk(e, over) {
    const F = this.FL, rm = !F.add && !F.pick && !F.ed && !F.np && !F.drag && !F.gd && !F.choice && !F.count && !e.buttons && e.pointerType !== 'touch' && !(F.pk && F.pk.dup) && !this.dvPicked() ? this.flRm() : null;
    { const hw = over && !e.buttons && e.pointerType !== 'touch' && !this.IP && this.ui().view === 'room' ? this.flWallAt(e) : null; if ((hw && hw.s) !== (F.hovW && F.hovW.s)) { F.hovW = hw; const c = this.renderer && this.renderer.domElement; if (c) c.style.cursor = hw ? hw.cur : 'default'; this.flBump(); } }
    const uv = rm && over && !F.hovW ? this.uvAt(e, rm) : null; let pk = null;
    if (uv && uv[0] >= 0 && uv[0] <= rm.gm.dW && uv[1] >= 0 && uv[1] <= rm.gm.dL) { const u = uv[0] * 100, w = uv[1] * 100, h = this.flWalkList(this.flGeom()).filter((o) => u >= o.q[0] - 5 && u <= o.q[1] + 5 && w >= o.q[2] - 5 && w <= o.q[3] + 5)[0]; if (h) pk = h.pk; }
    const key = pk ? JSON.stringify(pk) : ''; if (key === (F.hov ? JSON.stringify(F.hov) : '')) return;
    F.hov = pk; const c = this.renderer && this.renderer.domElement; if (c) c.style.cursor = pk ? 'pointer' : 'default'; this.flBump();
  },
  flPtrMove(e) {
    const F = this.FL; if (!F || !this.flowOn()) return;
    const c = this.renderer && this.renderer.domElement, over = e.target === c; this.fcHover(e, over); if (F.xw && !e.buttons) { if (over) this.flXwNear(e); if (c) c.style.cursor = 'pointer'; return; } if (F.pk && F.pk.dup && !e.buttons && c) c.style.cursor = over && this.flDupOver(e) >= 0 ? 'grab' : 'default'; if (!F.add || F.hov) this.flHovWalk(e, over); if (!F.add) { if (c && over && !e.buttons && F.pk && F.pk.run != null && this.flXwMove(e, true)) c.style.cursor = 'grab'; return; }
    if (F.add === 'space') { const p = over ? this.flPenHit(e) : null; if (c) c.style.cursor = p || F.fcOn ? 'pointer' : 'default'; if ((p && p.code) !== (F.spH && F.spH.code)) { F.spH = p; this.flBump(); } return; }
    if (F.add === 'door') { if (over) this.flDoorGhost(e); else { this.flDoorLine(null); if (this.dgh && this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } } return; }
    if (F.add === 'dev' && F.addDev && this.devServes(F.addDev) !== 'pens') {
      const gh = this.flEl && this.flEl.querySelector('[data-devgh]'), rm = this.flRm(); if (!gh || !rm) return;
      // (it stands where a click puts it: on the floor, or on the wall it would hang on, also from a little past that wall)
      const uv = over ? this.uvAt(e, rm) : null, cps = uv && this.E.cornersOf(rm.r, this.E.roomGeom(rm.r, this.tmap())), sp = uv && (this.E.inPoly(cps, uv[0] * 100, uv[1] * 100) || this.flOnWall(e, rm)) ? this.deviceSpotAt(e, rm, F.addDev) : null;
      if (!sp) { gh.style.display = 'none'; return; }
      let gx = e.clientX, gy = e.clientY; if (sp.wall != null) { const w = this.E.edgeOf(cps, typeof sp.wall === 'number' ? sp.wall : ['front', 'right', 'back', 'left'].indexOf(sp.wall)), p = this.flWallScr(...this.flFarm(w.a[0] + w.tu * sp.offset, w.a[1] + w.tv * sp.offset)); gx = p.x; gy = p.y; }
      const b = this.flEl.getBoundingClientRect(); gh.style.display = 'flex'; gh.style.transform = 'translate(' + Math.round(gx - b.left - 20) + 'px,' + Math.round(gy - b.top - 20) + 'px)';
    }
  },
  // ----- the order of a lane's groups: by the handle in the lane card, or by dragging the group in the room -----
  flMoveRun(lane, run, to) {
    const F = this.FL, r = this.flRoom(); if (!r || run === to) { this.flBump(); return; }
    const ln = this.flLn(this.flGeom(), lane), sp = ((this.flLane(this.flGeom(), lane) || { runs: [] }).runs[run] || {}).space;
    const res = this.flop({ op: 'move_run', room: r.id, lane: lane, run: run, to: to }, 'Change the order in lane ' + (ln ? ln.name : ''));
    if (!res.problems.length && res.info) { F.sel = { lane: lane, run: res.info.run }; F.stay = true; /* (pens are counted along the lane: the ones that were not touched have other numbers now) */ if (!sp) /* (a space has no number: the pens keep theirs) */ this.flMsg('Pens in lane ' + (ln ? ln.name : '') + ' are numbered anew', true); }
  },
  flGripStart(e, el) {
    if (e.button !== 0) return;
    const F = this.FL, k = +el.getAttribute('data-grip'), list = this.flEl.querySelector('[data-grows]'); if (!list || !F.sel) return;
    const rows = Array.from(list.querySelectorAll('[data-grow]')), me = rows[k]; if (!me) return;
    e.preventDefault(); e.stopPropagation(); this.flFinger(e);
    const rects = rows.map((x) => x.getBoundingClientRect()), h = rects[k].height, y0 = e.clientY, lane = F.sel.lane;
    let to = k, moved = false;
    const mv = (ev) => {
      const dy = ev.clientY - y0; if (!moved && Math.abs(dy) < 4) return;
      if (!moved) { moved = true; me.style.zIndex = '2'; me.style.boxShadow = '0 6px 18px rgba(17,21,17,.18)'; me.style.background = '#fff'; document.body.style.cursor = 'grabbing'; }
      const lo = rects[0].top - rects[k].top, hi = rects[rects.length - 1].bottom - rects[k].bottom, cy = Math.max(lo, Math.min(hi, dy));
      me.style.transform = 'translateY(' + Math.round(cy) + 'px)';
      // up: past the middle of a row above with its top edge; down: past the middle of a row below with its bottom edge
      const top = rects[k].top + cy, bot = rects[k].bottom + cy; to = k;
      if (cy < 0) { for (let j = k - 1; j >= 0; j--) if (top < rects[j].top + rects[j].height / 2) to = j; } else { for (let j = k + 1; j < rects.length; j++) if (bot > rects[j].top + rects[j].height / 2) to = j; }
      rows.forEach((x, j) => { if (j === k) return; const sh = (k < to && j > k && j <= to) ? -h : (k > to && j >= to && j < k) ? h : 0; x.style.transition = 'transform .12s'; x.style.transform = sh ? 'translateY(' + sh + 'px)' : ''; });
    };
    const off = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', gone, true); window.removeEventListener('keydown', esc, true); document.body.style.cursor = ''; };
    const up = () => { off(); if (!moved) return; if (to !== k) this.flMoveRun(lane, k, to); else this.flBump(); };
    // (Esc: the group goes back to its place in the list)
    const esc = (ev) => { if (ev.key !== 'Escape' || !moved) return; ev.preventDefault(); ev.stopImmediatePropagation(); gone(); }, gone = () => { off(); this.flBump(); };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', gone, true); window.addEventListener('keydown', esc, true);
  },
  // a lane picked by pulling it: the camera waits until it is let go, so that nothing slides under the pointer
  flPickQuiet(sel) { const rf = this.rf; this.flSelect(sel); this.rf = rf; this.stopOrbit(); this.tw = null; },
  // pens nobody picked yet are pulled like a room on the farm, unless their lane fills the view: then a pull looks round
  flPullable(L) { if (!L || L.row || !L.runs || !L.runs.length) return false; const rm = this.flRm(), g = this.flGeom(), P = rm && g ? this.flBand(rm, g, L, L.s, Math.max(L.end, L.s + 300), 0) : []; let a = 0; P.forEach((q, i) => { const w = P[(i + 1) % P.length]; a += q.x * w.y - w.x * q.y; }); return P.length > 2 && Math.abs(a) / 2 < this.W * this.H * 0.4; },
  // in the room: a group, pressed and dragged along its lane, goes to another place in it
  // a space is small on the screen, and the 44 px around its rings cover it: pressed beside the ring, on the space itself and nearer to its middle, it is the space that moves (alone in
  // its lane with the whole lane)
  flSpaceGrab(e, ring) {
    const s = this.flSpaceOn(e, ring); if (!s) return false; e.preventDefault(); /* (else the words of the card are selected along the way, and the browser takes the next drag for its own) */ if (this.flPensK().L.runs.length === 1) { this.flLaneDown(e, s); return true; } return this.flGrpDown(null, e);
  },
  // the picked space, when that point of its ring's 44 px is the space's
  flSpaceOn(e, ring) {
    const s = this.flSpaceHit(e), q = s && this.flPensK(); if (!q || !q.ru.space || s.lane !== q.i || s.run !== q.k) return null;
    const b = ring.getBoundingClientRect(), bb = this.flEl.getBoundingClientRect(), m = this.flScr(this.flRm(), s.space.u, s.space.v), d = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2), c = Math.hypot(e.clientX - bb.left - m.x, e.clientY - bb.top - m.y);
    return d <= 7 || (d <= 14 && c >= d) ? null : s;
  },
  // the pointer over a space: a hand, or for one that is alone across the room, which goes to and from the door only, an arrow that way
  flSpaceCur(s) { const g = this.flGeom(), L = g && this.flLane(g, s.lane); return L && L.row && L.runs.length === 1 ? this.flRowCur(L) : 'grab'; },
  flRowCur(L) { const c = this.flScale(this.flRm(), (L.s + L.end) / 2, L.um); return this.flGripCur({ x: c.vx, y: c.vy }); },
  flGrpDown(hit, e) {
    if (!hit || (!hit.pen && !hit.roomId && hit.door == null)) { const s = this.flowOn() && this.flSpaceHit(e); if (s) hit = { pen: s }; } // (a space among them too)
    if (!this.flowOn() || e.button !== 0 || e.altKey || !hit || !hit.pen) return false;
    const F = this.FL, p = hit.pen; if (!F || F.ed || F.add || F.drag || F.np || F.count || F.pick || this.dvPicked() || p.shape != null || p.run == null) return false;
    const g = this.flGeom(), L = this.flLane(g, p.lane), rm = this.flRm(); if (!L || L.runs.length < 2 || !rm) return false;
    const mine = !!(F.sel && F.sel.lane === p.lane); if (!mine && (L.row ? !p.space : !this.flPullable(L))) return false;
    const vAt = (ev) => { const uv = this.uvAt(ev, rm); if (!uv) return null; if (L.row) return g.rev ? g.dW - uv[0] * 100 : uv[0] * 100; return (rm.gm.vflip ? rm.gm.dL - uv[1] : uv[1]) * 100; };
    const v0 = vAt(e); if (v0 == null) return false;
    e.preventDefault(); this.stopOrbit(); this.tw = null;
    const k = p.run, ru = L.runs[k], len = ru.v1 - ru.v0, grab = v0 - ru.v0, x0 = e.clientX, y0 = e.clientY;
    const gd = F.gd = { lane: p.lane, run: k, on: false, at: ru.v0, len: len, to: k };
    const others = L.runs.filter((q, j) => j !== k);
    const mv = (ev) => {
      if (!gd.on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      const v = vAt(ev); if (v == null) return;
      if (!gd.on) { gd.on = true; if (!mine) this.flPickQuiet({ lane: p.lane, run: k }); F.gd = gd; this.shield('grabbing'); this.flBump(); }
      gd.at = Math.max(L.s - len / 2, Math.min(L.end - len / 2, v - grab));
      const c = gd.at + len / 2; let to = 0; others.forEach((q) => { if (c > (q.v0 + q.v1) / 2) to++; }); gd.to = to;
      this.flGdPaint();
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      this.unshield(); F.gd = null; if (ev.type === 'pointercancel') { this.flBump(); return; } this.flLaneT = performance.now();
      if (!gd.on) { if (mine) this.flPenClick(p); else this.flSelect({ lane: p.lane, run: k }); return; }
      if (gd.to !== k) this.flMoveRun(p.lane, k, gd.to); else this.flBump();
      if (!mine) this.reframe(650, 'sel');
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    return true;
  },
  // the group being dragged: its outline glides along the lane, a bar marks where it will go (no rebuild of the overlay)
  flGdShapes() {
    const F = this.FL, gd = F && F.gd, rm = this.flRm(), g = this.flGeom(); if (!gd || !gd.on || !rm || !g) return null;
    const L = this.flLane(g, gd.lane); if (!L) return null;
    const others = L.runs.filter((q, j) => j !== gd.run), pts = (ps) => ps.map((q) => Math.round(q.x) + ',' + Math.round(q.y)).join(' ');
    let vb = null;
    if (gd.to !== gd.run) vb = gd.to === 0 ? others[0].v0 - 30 : gd.to >= others.length ? others[others.length - 1].v1 + 30 : (others[gd.to - 1].v1 + others[gd.to].v0) / 2;
    const at = (c, v) => this.flSpot(rm, g, L, c, v), a = vb == null ? null : at(L.u0 - 40, vb), b = vb == null ? null : at(L.u1 + 40, vb), e1 = gd.at + gd.len;
    return { ghost: pts([at(L.u0 - 8, gd.at), at(L.u1 + 8, gd.at), at(L.u1 + 8, e1), at(L.u0 - 8, e1)]), bar: a ? [a, b] : null };
  },
  flGdPaint() {
    const s = this.flGdShapes(), el = this.flEl && this.flEl.querySelector('[data-gd]'); if (!s || !el) { this.flSig = ''; return; }
    const pg = el.querySelector('polygon'), ln = el.querySelector('line');
    pg.setAttribute('points', s.ghost);
    if (s.bar) { ln.setAttribute('x1', Math.round(s.bar[0].x)); ln.setAttribute('y1', Math.round(s.bar[0].y)); ln.setAttribute('x2', Math.round(s.bar[1].x)); ln.setAttribute('y2', Math.round(s.bar[1].y)); ln.style.display = ''; } else ln.style.display = 'none';
  },
  flGdHtml() {
    const s = this.flGdShapes(); if (!s) return '';
    return '<svg data-gd="1" width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; pointer-events:none; overflow:visible; z-index:4" aria-hidden="true"><polygon points="' + s.ghost + '" fill="rgba(46,125,87,.16)" stroke="#2E7D57" stroke-width="2.5" stroke-dasharray="8 6" stroke-linejoin="round"/><line x1="0" y1="0" x2="0" y2="0" stroke="#1F5D3E" stroke-width="5" stroke-linecap="round" style="display:none"/></svg>';
  },
  // (i: the lane it will be a copy of. A copy of a space leaves the letters as they are)
  flNextName(r, i) { return this.E.nextLetter(this.M(), r, i != null && !!this.rowSpace(r, i)); },
  flCodeAt(r, ln, lane, run, j) { const p = (this.Dv().room[r.id].pens || []).filter((q) => q.lane === lane && q.run === run); return p[j] ? p[j].code : ''; },
  flSpec(type) { const t = this.M().types.find((x) => x.id === type); const id = t && (t.preset || t.id); const p = PEN_KIT.PRESETS.find((q) => q.id === id); return p ? p.spec : null; },
  // a pen with a left and a right that differ can be built mirrored: anything in it off its middle line, a floor or walls that are not the same on both sides
  flHasSide(type) {
    const t = this.M().types.find((x) => x.id === type); if (!t) return false; if (['crate', 'diag', 'swing', 'ffarrow', 'twin'].indexOf(PEN_KIT.baseOf(t)) >= 0) return true;
    let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return false; } if (sp.kind === 'stall') return false;
    const w = PEN_KIT.wallsOfSpec(sp), off = (p) => { const o = p.opt || {}; return /^(left|right|bl|br|fl|fr)$/.test(p.at) || (p.pos != null && Math.abs(p.pos - 50) > 2 && p.at !== 'middle') || Math.abs(o.x || 0) > 5 || !!o.slant || /left|right/.test(o.side || ''); };
    return w.left !== w.right || (sp.floor === 'part' && /left|right/.test(sp.slatAt || '')) || PEN_KIT.partsOfSpec(sp).concat(t.parts || []).some(off);
  },
  // the starts that hold a state still
  flowSetup(start, d) {
    const r = this.roomById('g2'), ops = [];
    const types = ['crate', 'gest', 'boar'];
    this.FL = this.flNew();
    const pre = (id) => PEN_KIT.PRESETS.find((p) => p.id === id);
    const mk = (id) => { const t = this.flType(pre(id)); return t; };
    // an empty room, nine metres wide and 24 long
    this.op({ op: 'set_lanes', room: 'g2', lanes: [] });
    this.op({ op: 'set_room', room: 'g2', base: { w: 0, l: 2400 } });
    const at = start.replace(/^lay/, '');
    const place = (o) => this.op(Object.assign({ op: 'place_lane', room: 'g2' }, o));
    const run = (lane, type, n, o) => this.op(Object.assign({ op: 'add_run', room: 'g2', lane: lane, type: mk(type), n: n }, o || {}));
    if (['lanes4', 'drag', 'count', 'spots', 'choice', 'gap', 'run', 'lane', 'short', 'mirror', 'inline', 'cont', 'gapedit', 'move', 'deleted', 'wide', 'edcrate', 'eddrag', 'edsel', 'edask', 'edsplit', 'edone', 'np', 'newtype', 'edgroup', 'edgrow', 'roomcrate', 'roomgroup'].indexOf(at) >= 0) {
      place({});
      if (at === 'drag') { /* A stays empty */ }
      if (at === 'count' || at === 'spots' || at === 'run' || at === 'lane' || at === 'mirror' || at === 'wide') run('A', 'crate', at === 'count' ? 12 : 8);
      if (at === 'spots' || at === 'run' || at === 'lane' || at === 'move' || at === 'deleted') { if (at === 'move' || at === 'deleted') run('A', 'crate', 8); place({ beside: 'A', side: 'right' }); run('B', 'crate', 8); }
      if (at === 'move') { place({ beside: 'B', side: 'right' }); run('C', 'crate', 8); }
      if (at === 'lanes4' || at === 'choice' || at === 'gap' || at === 'inline' || at === 'cont' || at === 'gapedit') { run('A', 'gest', 10); place({ beside: 'A', side: 'right' }); this.op({ op: 'add_run', room: 'g2', lane: 'B', type: mk('gest'), n: 10 }); place({ beside: 'B', side: 'right' }); this.op({ op: 'add_run', room: 'g2', lane: 'C', type: mk('gest'), n: 10 }); place({ beside: 'C', side: 'right' }); this.op({ op: 'add_run', room: 'g2', lane: 'D', type: mk('gest'), n: 10 }); }
      if (at === 'gap' || at === 'gapedit') { this.op({ op: 'add_run', room: 'g2', lane: 'D', type: mk('gest'), n: 8, gap: 150 }); }
      if (at === 'cont') { place({ inline: 'D', continue: true }); }
      if (/^(edcrate|eddrag|edsel|edask|edsplit|edone|np|newtype)$/.test(at)) run('A', 'crate', at === 'edone' ? 1 : 12);
      if (at === 'edgroup') run('A', 'gstalls', 2);
      if (at === 'edgrow') run('A', 'grow', 4);
      if (at === 'roomcrate' || at === 'roomgroup') { const ty = at === 'roomcrate' ? 'crate' : 'gstalls'; run('A', ty, at === 'roomcrate' ? 8 : 4); place({ beside: 'A', side: 'right' }); run('B', ty, at === 'roomcrate' ? 8 : 4); }
      if (at === 'newtype') { const sp0 = PEN_KIT.mkSpec('crate', 1).spec; this.op({ op: 'add_pen_type', id: 'our-crate', name: 'Our crate', uses: ['Farrowing'], perPen: { Farrowing: 1 }, w: 180, l: 240, base: 'crate', mine: true, parts: PEN_KIT.partsOfSpec(sp0) }); }
      if (at === 'mirror') this.op({ op: 'set_run', room: 'g2', lane: 'A', run: 0, pattern: 'mirror-pairs' });
    if (at === 'short') { this.op({ op: 'set_room_size', room: 'g2', w: 900, l: 2400 }); run('A', 'crate', 16); }
    }
    // the same empty room, its size given (9 x 24 m): lanes stay inside its walls
    if (at === 'sized') this.op({ op: 'set_room_size', room: 'g2', w: 900, l: 2400 });
    this.flEnsureBase('g2', { w: 900, l: 2400 });
    this.base = this.snapshot(); this.histReset();
    d.vm = 'edit'; d.view = 'room'; d.roomId = 'g2'; d.sel = null; d.pen = '';
    const F = this.FL;
    if (at === 'spots') F.add = 'lane';
    if (at === 'choice') F.choice = { lane: 3, name: 'D' };
    if (at === 'inline') { this.flEnsureBase('g2'); this.say('Add a lane in line after lane D', 'h'); const res = this.E.applyOps(this.M(), [{ op: 'place_lane', room: 'g2', inline: 'D' }], { mutate: true }); F.noteLane = res.info && res.info.lane; }
    if (at === 'count') { F.sel = { lane: 0, run: 0 }; F.zoom = true; F.fresh = { lane: 0, run: 0, max: 14 }; F.focusReq = 'rn:0'; }
    if (at === 'drag') F.hold = { kind: 'drag', pre: 'crate' };
    if (at === 'gap') F.hold = { kind: 'gap' };
    if (at === 'run') { F.sel = { lane: 0, run: 0 }; F.zoom = true; }
    if (at === 'lane') F.sel = { lane: 1, run: null };
    if (at === 'mirror') { F.sel = { lane: 0, run: 0, jr: 3 }; F.zoom = true; }
    if (at === 'wide') { F.sel = { lane: 0, run: 0 }; }
    if (/^ed(crate|drag|sel|ask|split|one)$/.test(at) || at === 'edgroup' || at === 'edgrow') { F.sel = { lane: 0, run: 0, jr: at === 'edone' ? 0 : 3 }; F.zoom = true; F.hold = { kind: 'ed', at: at }; }
    if (at === 'np') this.flNpOpen();
    if (at === 'newtype') { F.newType = 'our-crate'; F.sel = { lane: 0, run: null }; F.zoom = true; F.pick = { lane: 0, at: null }; }
    if (at === 'cont') F.noteLane = 3;
    if (at === 'move') F.mv = { lane: 1, left: 120, leftName: 'A', right: 120, rightName: 'C', held: true };
    if (at === 'deleted') { this.flEnsureBase('g2'); this.say('Delete lane B', 'h'); this.E.applyOps(this.M(), [{ op: 'remove_lane', room: 'g2', lane: 1 }], { mutate: true }); F.msg = 'Lane B removed · 8 pens'; F.msgUndo = true; }
  }
});
