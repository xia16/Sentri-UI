// ---------- Edit layout, the joined flow: one room, one tray of pen types, drag onto a lane, say how many ----------
// Everything here only runs when flowOn(u): Edit layout inside a room, started from a lay* start or from the Farm view of such a start.
Object.assign(Component.prototype, {
  flEd() { const u = this.ui && this.ui(); return !!this.FLOWMODE && !!u && u.vm === 'edit'; },
  flowOn(u) { u = u || this.ui(); return !!this.FLOWMODE && u.vm === 'edit' && u.view === 'room' && !!u.ready; },
  // add: false | 'lane' | 'door' | 'dev' (what the top bar's Add is placing); pk: the one thing picked that is not a lane ({k:'door',i} | {k:'dev',id} | {k:'room'})
  flNew() { window.__flow = this; return { rev: 0, add: false, addDev: null, pk: null, sel: null, selN: 0, drag: null, count: null, choice: null, gap: null, gapEdit: null, mv: null, zoom: false, msg: '', msgUndo: false, tg: [], hold: null, noteLane: null, ren: false, countClosedAt: 0, based: '', focusReq: '', rnTxt: null, gd: null }; },
  // a pen type goes into a lane by this many pens at a time (2 for a pair type; the pen agent's flTypeStep)
  flStep(type) { const s = this.flTypeStep ? this.flTypeStep(type) : 1; return s >= 2 ? Math.round(s) : 1; },
  flRoundN(n, step) { return step > 1 ? Math.max(step, Math.round(n / step) * step) : Math.max(1, Math.round(n)); },
  flowReset() { const keep = this.FL && this.FL.hold; this.FL = this.flNew(); this.FL.hold = keep || null; this.flBump(); },
  flBump() { if (!this.FL) this.FL = this.flNew(); this.FL.rev++; this.flSig = ''; this.dirty = true; const u = this.ui(), rm = (this.rooms || []).find((x) => x.id === u.roomId); if (rm) this.paintRoom(rm); },
  flRoom() { const u = this.ui(); return this.roomById(u.roomId); },
  flRm() { const u = this.ui(); return (this.rooms || []).find((x) => x.id === u.roomId); },
  // the document changes without the engine's own toast: a problem is said in one plain line
  flRaw(ops) {
    // in the flow a room that grows moves the rooms in its way over, as far as it grew (the gaps between them stay)
    const P = { place_lane: 1, add_run: 1, set_run: 1, split_run: 1, split_lane: 1, fill_lane: 1, set_walkway: 1, set_pen_size: 1, set_lane: 1, set_cont: 1, move_lane: 1, move_run: 1, add_end_row: 1, set_end_row: 1, draw_pen: 1, add_pillar: 1, set_pillar: 1, set_room_size: 1 };
    ops = [].concat(ops).map((o) => (o && P[o.op] && o.push == null ? Object.assign({ push: true }, o) : o));
    // a room with a set size keeps it: its walkways give way to what is added
    const big = {}; ops.forEach((o) => { if (!o || !P[o.op] || o.op === 'move_lane' || o.op === 'set_walkway') return; const q = this.M().rooms.find((x) => x.id === o.room); if (q && (o.op === 'set_room_size' ? o.w != null : !this.E.roomOpen(q))) big[o.room] = big[o.room] || o.op === 'set_room_size' || o.op === 'place_lane'; });
    if (!ops.some((o) => o && o.op === 'fit_walkways')) ops = ops.concat(Object.keys(big).map((id) => ({ op: 'fit_walkways', room: id, out: !big[id], soft: !ops.some((o) => o && o.op === 'set_room_size' && o.room === id) })));
    // rows never turn round by themselves: what a lane faced before a width, a door or another lane changed, it faces after
    const ids = [...new Set(ops.map((o) => o && o.room).filter(Boolean))], tm = this.tmap(), fc = {}, find = (id) => this.M().rooms.find((x) => x.id === id);
    ids.forEach((id) => { const q = find(id); if (q) fc[id] = this.E.facings(q, tm); });
    const res = this.E.applyOps(this.M(), ops, { mutate: true });
    if (!res.problems.length) ids.forEach((id) => { const q = find(id); if (!q || !fc[id]) return; const now = this.E.facings(q, this.tmap()), names = this.E.roomGeom(q, this.tmap()).lanes; names.forEach((ln) => { const b = fc[id][ln.name], row = q.lanes[ln.i]; if (!b || !now[ln.name] || b === now[ln.name] || ops.some((o) => o && o.op === 'set_lane' && (o.flip !== undefined && (o.lane === ln.i || o.lane === ln.name) || o.name))) return; if (row.flip) delete row.flip; else row.flip = true; }); });
    if (res.changes.length) this.lastCh = res.changes[0];
    if (!res.problems.length && ops.some((o) => o && (o.pattern === 'mirror-pairs' || /^(fill_lane|add_run|set_pen_type|copy_pen_type|set_pen_size)$/.test(o.op)))) this.flShare(ids, ops.some((o) => o && /^(set|copy)_pen_type$/.test(o.op)));
    this.bump();
    return res;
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
    const ops = [{ op: 'set_room', room: r.id, base: { w: Math.round(Math.max(g.W, mn.w || 0)), l: Math.round(Math.max(g.L, mn.l || 0)) } }];
    // a door nobody moved opens on the aisle nearest the middle, so it would jump when a lane is added: it is pinned where it stands
    const md = g.doors && g.doors.find((x) => x.main);
    if (md && !(Array.isArray(r.doors) && r.doors.length) && !(r.door && r.door.offset != null)) ops.push({ op: 'move_door', room: r.id, door: 'main', offset: Math.round(md.offset), auto: true });
    this.E.applyOps(this.M(), ops, { mutate: true });
  },
  // the room's walls in cm: across and along
  flSize(r, g) { r = r || this.flRoom(); g = g || this.flGeom(); let W = g.W; if (r && r.outline && r.outline.length) { const xs = r.outline.map((p) => p[0]); W = Math.max.apply(0, xs) - Math.min.apply(0, xs); } return { W: Math.round(W), L: Math.round(this.flWall(g)) }; },
  flRoomSize(axis, dm) {
    const r = this.flRoom(); if (!r) return;
    this.FL.based = r.id; this.flEnsureBase();
    const s = this.flSize(r), W = Math.max(60, s.W + (axis === 'w' ? dm * 100 : 0)), L = Math.max(60, s.L + (axis === 'l' ? dm * 100 : 0));
    if (W === s.W && L === s.L) return;
    this.flop({ op: 'set_room_size', room: r.id, w: W, l: L, clear: true, push: true }, 'Change the room size', 'fl:size:' + this.FL.selN + ':' + axis);
    this.flBump();
  },
  // one user action: ops, rebuild, repaint
  flop(ops, label, key) {
    const r = this.flRoom();
    if (!r) return { problems: [], info: null };
    const based0 = this.FL.based, was = based0 !== r.id ? JSON.stringify({ base: r.base, doors: r.doors, door: r.door }) : '';
    if (this.FL.based !== r.id) { this.FL.based = r.id; this.flEnsureBase(); }
    if (this.FL.msgUndo) { this.FL.msg = ''; this.FL.msgUndo = false; }
    if (label) this.say(label, key);
    const fp = () => { const g = this.E.roomGeom(r, this.tmap()); return r.at ? [r.at.x, r.at.z, g.W, g.L].join(',') + JSON.stringify((r.doors || []).filter((x) => !x.auto).map((x) => [x.wall, x.offset, x.to && !x.to.auto ? x.to.kind : ''])) : ''; }, fp0 = fp(), past = () => ((this.Dv().room[r.id] || {}).pens || []).filter((p) => p.outside).length, past0 = past(), doors0 = !this.flPulling && this.flDrawn() ? this.E.doorSites(this.M()) : null, in0 = this.flFitT || this.flAllIn();
    const res = this.flRaw(ops);
    // (the room was moved on the farm to hold on to a wall there: in here nothing jumps, the view goes along)
    if (res.slid && !res.problems.length) [this.cam, this.tw && this.tw.to, this.tw && this.tw.from].forEach((c) => { if (c) { c.tx += res.slid.x / 100; c.tz += res.slid.z / 100; } });
    this.sync([r.id]); { const n = past(); if (n !== past0 && this.FL.pull !== 'pens' && this.FL.pull !== 'deep') this.reframe(450, n ? '' : 'fit'); } // (pens past a wall: they and the room are in view)
    // the whole room was in view and it grew: the view follows a moment after the last press, and only when the room no longer fits in it
    if (in0 && fp() !== fp0 && this.FL.pull !== 'pens' && this.FL.pull !== 'deep') { clearTimeout(this.flFitT); this.flFitT = setTimeout(() => { this.flFitT = 0; if (this.FL && !this.FL.ed && this.flRoom() === r) this.reframe(450, 'fit'); }, 350); }
    // a room that grew, or a door added, moved or taken out: the walkways Sentri suggested follow, and the drawn ones with the end at a door that moved
    if (doors0 && !res.problems.length && fp() !== fp0) this.pathsMoved(doors0);
    if (fp() !== fp0 && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true);
    this.FL.noteLane = null;
    this.flBump();
    if (res.problems.length) { if (was) { const w = JSON.parse(was); ['base', 'doors', 'door'].forEach((k) => { if (w[k] === undefined) delete r[k]; else r[k] = w[k]; }); this.FL.based = based0; } this.hlbl = ''; this.flMsg(res.problems[0]); }
    else { const mv = res.changes.find((c) => / moved over to make room$/.test(c)); if (mv) this.flMsg(mv, true); }
    return res;
  },
  flDrawn() { return !!(this.pathsMoved && this.pathDoc && this.pathDoc().some((p) => !p.auto)); },
  flMsg(t, undo) { this.FL.msg = t; this.FL.msgUndo = !!undo; this.FL.msgAct = null; this.flBump(); clearTimeout(this.flMsgT); if (!undo) this.flMsgT = setTimeout(() => { if (this.FL && this.FL.msg === t) { this.FL.msg = ''; this.FL.msgUndo = false; this.flBump(); } }, 2600); },
  // after pens were edited: the same pens elsewhere in the room, or else in other rooms, can be changed with them in one click
  flSame(rid, from, to) {
    const F = this.FL, M = this.M(), cnt = (r) => (r.lanes || []).concat(r.ends || []).reduce((a, l) => a + (l.runs || []).reduce((b, u) => b + (u.type === from ? u.n : 0), 0), 0), here = cnt(M.rooms.find((r) => r.id === rid) || {}), far = here ? [] : M.rooms.filter((r) => r.id !== rid && cnt(r)); if (!here && !far.length) return;
    const n = here || far.reduce((a, r) => a + cnt(r), 0); this.flMsg(here ? here + (here === 1 ? ' more pen' : ' more pens') + ' of this kind in this room' : n + (n === 1 ? ' pen' : ' pens') + ' of this kind in ' + (far.length === 1 ? far[0].name : far.length === 2 ? far[0].name + ' and ' + far[1].name : far.length + ' other rooms'), true); F.msgAct = { far: !here, no: 'Leave them', ids: here ? [rid] : far.map((r) => r.id), room: rid, from: from, to: to };
  },
  flSameGo() {
    const F = this.FL, a = F.msgAct; if (!a) return; F.msg = ''; F.msgUndo = false; F.msgAct = null; if (a.go) { a.go(); return; } const ops = [];
    // (from the last group of a lane to the first: groups that come to be the same join)
    this.M().rooms.filter((r) => a.ids.indexOf(r.id) >= 0).forEach((r) => (r.lanes || []).concat(r.ends || []).forEach((l, i) => { for (let k = (l.runs || []).length - 1; k >= 0; k--) if (l.runs[k].type === a.from) ops.push({ op: 'set_run', room: r.id, lane: i, run: k, type: a.to }); }));
    if (!ops.length || this.flop(ops, 'Change the same pens too').problems.length) return; this.sync(a.ids); if (this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true);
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
  flS(p) { const q = p.clone().project(this.camera); return { x: (q.x * 0.5 + 0.5) * this.W, y: (-q.y * 0.5 + 0.5) * this.H }; },
  flScr(rm, u, v, y) { return this.flS(this.flPt(rm, u, v, y)); },
  // where a pen's number may step aside to: along its own pen, front to back, and a little sideways. It never lands on the pen beside it
  flPenAside(L) {
    const rm = this.flRm(), p = L && L.pen; if (!rm || !p || p.shape != null || rm.id !== L.roomId || !this.camera) return null;
    const at = (x, z) => this.flS(this.wpos(rm, p.x + x, this.Y.YF + 0.3, p.z + z).clone()), a = at(0, 0), du = at(p.sx / 2, 0), dv = at(0, p.sz / 2), deep = p.front && p.front[0], D = deep ? du : dv, S = deep ? dv : du, dx = D.x - a.x, dy = D.y - a.y, sx = S.x - a.x, sy = S.y - a.y, out = [];
    if (!(Math.hypot(dx, dy) > 24)) return null;
    [0.3, 0.45, 0.6, 0.75, 0.9].forEach((k) => [0, 0.35, -0.35].forEach((s) => [k, -k].forEach((t) => out.push([dx * t + sx * s, dy * t + sy * s])))); return out;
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
    return ps.every((p) => p.x > q.l - 30 && p.x < this.W - q.r + 30 && p.y > q.t - 30 && p.y < this.H - q.b + 30);
  },
  // the wall at the far end: for a room sized by hand it is the outline, not the length the pens need
  flWall(g) { const r = this.flRoom(); if (r && r.outline && r.outline.length) { const zs = r.outline.map((p) => p[1]); return Math.max.apply(0, zs) - Math.min.apply(0, zs); } return g.L; },
  // where a lane's runs sit along v: start, and each run's start/end
  flLane(g, i) {
    const ln = g.lanes[i]; if (!ln) return this.flRow(g, i - g.lanes.length);
    const s = g.v0 + (ln.voff || 0), runs = ln.runs.map((u) => ({ k: u.k, type: u.type, v0: s + u.off, v1: s + u.off + (u.span != null ? u.span : u.n * u.w), n: u.n, w: u.w, d: u.d, gap: u.gap, walk: u.walk, pattern: u.pattern, space: u.space }));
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
  // nothing stands in it yet: its main door goes to any side and the walls stay
  flBare(r) { return !(r.lanes || []).length && !(r.ends || []).length && !(r.pens || []).length && !(r.pillars || []).length && !(r.outline && r.outline.length && r.outline.length !== 4) && !((this.Dv().room[r.id] || {}).devices || []).length && this.flGeom().doors.length < 2; },
  flBand(rm, g, L, a0, a1, p, d) {
    p = p || 0; let c0 = L.u0, c1 = L.u1;
    if (d > 0 && d < c1 - c0 - 1 ) { const f = L.ln.hold || 1; if (f > 0) c0 = c1 - d; else c1 = c0 + d; }
    const x = [[c0 - p, a0 - p], [c1 + p, a0 - p], [c1 + p, a1 + p], [c0 - p, a1 + p]]; return x.map((q) => this.flSpot(rm, g, L, q[0], q[1])); },
  flFit(g, lane, at) { // how many cm are left from a point of the lane up to the wall (a row: what is left of the room's width)
    const L = this.flLane(g, lane); if (!L) return 0;
    if (L.row) return Math.max(0, this.flSize(null, g).W - 2 * Math.min(g.aisle.wall, 40) - (L.end - L.s));
    // (a room that grows: the walkway behind the pens has its place too, or the room would be longer for the last one)
    return Math.max(0, this.flWall(g) - (at == null ? L.end : at) - (this.E.roomOpen(this.flRoom()) && g.BACK > 0 ? g.BACK : 0));
  },
  // where lane i may stretch to: the wall, or the start of a lane that stands in line behind it
  flLimit(g, i) {
    const L = this.flLane(g, i); if (L.row) return L.s + L.ln.len;
    const root = g.lanes[i].root; let lim = this.flWall(g);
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
    const mine = this.M().types.filter((t) => !t.hidden && !known[t.id] && !known[t.preset] && !P.some((p) => p.name === t.name) && (t.id !== 'group' || this.M().rooms.some((q) => (q.lanes || []).concat(q.ends || []).some((l) => (l.runs || []).some((u) => u.type === t.id))))).map((t) => ({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.preset }));
    const gr = [], here = [], rm0 = this.flRoom();
    (rm0 ? this.flRows(this.flGeom()) : []).forEach((ln) => (ln.runs || []).forEach((u) => { const t = this.M().types.find((x) => x.id === u.type); if (t && !t.space && !here.some((h) => h.id === t.id)) here.push({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.preset || (known[t.id] ? t.id : t.base) }); }));
    if (here.length) gr.push({ name: 'In this room', items: here });
    // a size given to pens elsewhere on the farm is offered again, once
    this.M().types.filter((t) => t.hidden && !t.space && !here.some((h) => h.id === t.id)).forEach((t) => { if (mine.concat(here).some((m) => m.name === t.name && m.w === t.w && m.l === t.l)) return; if (this.M().rooms.some((q) => (q.lanes || []).concat(q.ends || []).some((l) => (l.runs || []).some((u) => u.type === t.id)))) mine.push({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.base }); });
    for (let k = mine.length - 1; k >= 0; k--) if (here.some((h) => h.id === mine[k].id)) mine.splice(k, 1);
    if (mine.length) gr.push({ name: 'Your pen types', items: mine });
    const rest = [{ name: 'Breeding and gestation', items: by(['gest', 'free', 'floorfed', 'esf', 'straw', 'gstalls', 'fpen', 'tpen', 'lpen', 'short']) }, { name: 'Farrowing', items: by(['crate', 'diag', 'swing', 'twin', 'ffarrow']) }, { name: 'Nursery', items: by(['nursery', 'lid', 'flatdeck']) }, { name: 'Finishing', items: by(['grow', 'ltrough', 'ends', 'wtf']) }, { name: 'Boars and gilts', items: by(['gilt', 'boar']) }, { name: 'Sick pigs', items: by(['sick']) }];
    // the room's own stage comes first (named by its section or the pens in it)
    const rr = this.flRoom(), sec = rr && rr.section ? (this.M().sections || []).find((s) => s.id === rr.section) : null, nm = ((sec && sec.name) || '') + ' ' + ((rr && rr.name) || '');
    const byUse = { Gestation: 'Breeding and gestation', Farrowing: 'Farrowing', Nursery: 'Nursery', Finishing: 'Finishing', Boars: 'Boars and gilts', Gilts: 'Boars and gilts', Sick: 'Sick pigs' };
    const stage = /farrow|lactat|litter/i.test(nm) ? 'Farrowing' : /gest|breed|mating|service|insemin|pregnan|dry sow|sows?( \d+)?\s*$/i.test(nm) ? 'Breeding and gestation' : /nurs|wean/i.test(nm) ? 'Nursery' : /finish|grow|fatten/i.test(nm) ? 'Finishing' : /boar|gilt/i.test(nm) ? 'Boars and gilts' : /sick|hospital|isolat/i.test(nm) ? 'Sick pigs' : here.length ? byUse[(here[0].uses || [])[0]] || '' : '';
    rest.forEach((q) => { q.fold = true; q.open = q.name === stage; });
    rest.sort((a, b) => (b.name === stage) - (a.name === stage));
    // (a stock pen already listed under this room is not listed twice)
    rest.forEach((q) => { q.items = q.items.filter((p) => !here.some((h) => h.preset === p.id && h.w === p.w && h.l === p.l)); });
    return gr.concat(rest.filter((q) => q.items.length));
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
    if (d && (d.rm !== rm || d.pens !== (rm && rm.pens) || d.rev !== (this.flDtRev || 0))) { const k = this.flDtK; this.flDetailClear(); this.flDtK = d.rm === rm ? k : 0; d = null; }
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
  // the pen type of the document a tray item stands for; made when it is first used
  flType(pre) {
    const m = this.M();
    if (pre.own && m.types.some((x) => x.id === pre.id)) return pre.id;
    let t = m.types.find((x) => !x.hidden && !x.parts && (x.id === pre.id || x.preset === pre.id || x.name === pre.name));
    if (t) return t.id;
    const use = { Stalls: 'Gestation', 'Group gestation': 'Gestation', Farrowing: 'Farrowing', 'Growing pigs': pre.id === 'nursery' || pre.id === 'lid' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing', 'Gilts, boars and sick pigs': pre.id === 'boar' ? 'Boars' : pre.id === 'sick' ? 'Sick' : 'Gilts' }[pre.group] || 'Gestation';
    const res = this.flRaw({ op: 'add_pen_type', id: pre.id, name: pre.name, uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [use], per: pre.per || 1, perPen: pre.id === 'wtf' ? { Nursery: pre.per || 1, Finishing: pre.per || 1 } : undefined, w: pre.w, l: pre.l, preset: pre.id });
    return res.problems.length ? null : pre.id;
  },
  flIsSpace(id) { const t = this.M().types.find((x) => x.id === id); return !!(t && t.space); },
  flTypeName(id) { const t = this.M().types.find((x) => x.id === id); return t ? t.name : id; },
  // ----- the two things the tray does -----
  flDropOn(tg, pre) {
    const r = this.flRoom(); let g = this.flGeom();
    let tid = this.flType(pre);
    if (!tid) return;
    if (this.FL.newType === tid) this.FL.newType = null;
    const key = 'fl:add:' + Date.now(), label = 'Add ' + this.flTypeName(tid) + ' to lane ' + g.lanes.concat(g.ends)[tg.lane].name;
    { const l = this.flWalkDepth(r, g, tg.lane, tid, pre), t = l && this.M().types.find((x) => x.id === tid), per = l && (this.flPigsFor(t, t.w, l) || (t.perPen || {})[t.uses[0]]);
      if (l) { const same = this.M().types.find((x) => x.hidden && x.w === t.w && x.l === l && x.name === t.name && (x.preset || x.base) === t.preset && (x.perPen || {})[t.uses[0]] === per); if (same) tid = same.id; else { this.say(label, key); const c = this.flRaw({ op: 'copy_pen_type', type: tid, hidden: true, name: t.name, w: t.w, l: l, perPen: Object.assign({}, t.perPen, { [t.uses[0]]: per }) }); if (!c.problems.length && c.info && c.info.type) tid = c.info.type; } } }
    // (in a room with a set size the walls are given up first: how many pens fit depends on it)
    // (the first lane of such a room was shown on the right: that is where its pens go, and the door stays)
    const onR = !this.E.roomOpen(r) && g.lanes.length === 1 && !(r.ends || []).length && g.lanes[0].empty && g.lanes[0].x0 > this.flSize(r, g).W - g.lanes[0].x1 + 20;
    let wo = this.flWallOps(r, g, tg.lane, tid); // (a wall that can not move, because another room stands there, does not stop the pens)
    if (wo.length) { this.say(label, key); this.flRaw(wo); g = this.flGeom(); wo = []; }
    const L = this.flLane(g, tg.lane), pw = this.tmap()[tid].w || pre.w;
    const joinAt = tg.at != null && tg.at < L.runs.length;
    const at0 = tg.at == null ? L.end + (L.cont ? L.cont.gap : 0) : (L.runs[tg.at] ? L.runs[tg.at].v0 : L.end);
    const open = this.E.roomOpen(r), raw = Math.floor(this.flFit(g, tg.lane, joinAt ? L.end : at0) / pw), fit = Math.max(1, raw);
    const lastT = L.runs.length ? L.runs[L.runs.length - 1].type : null, grows = !joinAt && !L.cont && lastT === tid, step = this.flStep(tid);
    const gap = grows && !L.runs[L.runs.length - 1].pattern ? this.flCrossGap(g, tg.lane) : 0, n0 = this.flRoundN(joinAt || (grows && !gap) ? 1 : this.flStartN(g, tg.lane, L, at0 + gap, pw, fit), step);
    const o = { op: 'add_run', room: r.id, lane: tg.lane, type: tid, n: n0 };
    if (joinAt) o.at = tg.at; else if (gap) o.gap = gap;
    const res = this.flop(wo.concat([o]), label, key);
    if (res.problems.length) return;
    const info = res.info || {};
    if (onR) { const g1 = this.flGeom(), by = Math.round(this.flSize(r, g1).W - g1.lanes[0].x1); if (by > 20) this.flop({ op: 'move_lane', room: r.id, lane: 0, by: by }, label, key); }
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
  // a store, a wash area or an office in the lane: as deep as the lane, named at once
  flAddSpace() {
    const F = this.FL, pk = this.flPickAt(), r = this.flRoom(), g = this.flGeom(), L = pk && this.flLane(g, pk.lane); if (!L) return;
    const ru = L.runs[(pk.at != null && pk.at < L.runs.length ? pk.at : L.runs.length) - 1] || L.runs[0], near = ru || (g.lanes.find((x) => x.runs && x.runs.length) || { runs: [] }).runs[0], t = near && this.M().types.find((x) => x.id === near.type), use = t ? t.uses[0] : 'Gestation';
    const at = pk.at != null && pk.at < L.runs.length ? pk.at : null, id = 'space-' + (this.M().types.filter((x) => x.space).length + 1) + '-' + (F.selN + 1), sp = this.M().types.find((x) => x.space && x.id === id);
    const res = this.flop([{ op: 'add_pen_type', id: sp ? undefined : id, name: 'Store', uses: [use], perPen: { [use]: 1 }, w: 240, l: near ? near.d : 300, space: true }, Object.assign({ op: 'add_run', room: r.id, lane: pk.lane, type: id, n: 1 }, at != null ? { at: at } : {})], 'Add a store to lane ' + L.ln.name);
    if (res.problems.length) return; const same = !!(F.sel && F.sel.lane === pk.lane), run = at != null ? at : L.runs.length;
    this.flAddEnd(); F.pk = null; F.pick = null; F.count = null; F.xw = null; F.fresh = null; F.sel = { lane: pk.lane, run: run }; F.selN++; F.stay = same; if (!same) F.zoom = true; F.focusReq = 'sp:' + run; this.flBump();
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
    if (!L.row) { let far = 0; g.lanes.forEach((o, i) => { if (i === lane || o.empty) return; const Q = this.flLane(g, i); if (!(Q.end <= L.s + 1)) far = Math.max(far, Q.end); }); if (far > at + pw * 0.6) return Math.max(1, Math.min(300, this.E.roomOpen(this.flRoom()) ? 300 : fit, Math.round((far - at) / pw))); }
    return Math.max(1, Math.min(300, fit));
  },
  // the size of the pens of one group, typed in the lane's card: the pens of that group only (their type is copied, kept out of the list)
  // how many pigs one of these pens holds: for this group of pens, as with every other change to them
  flPenPigs(run, n) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i), ru = L && L.runs[run], t = ru && this.M().types.find((x) => x.id === ru.type); if (!t) return;
    if ((t.perPen || {})[t.uses[0]] === n) { this.flBump(); return; }
    const res = this.flop({ op: 'set_pen_size', room: r.id, lane: i, run: run, w: t.w, l: t.l, per: n }, 'Pigs per pen in lane ' + L.ln.name);
    if (!res.problems.length && res.info) { F.sel = { lane: i, run: res.info.run }; this.flBump(); }
  },
  flPenSize(run, ax, cm, key) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i), ru = L && L.runs[run]; if (!ru) return;
    const t = this.M().types.find((x) => x.id === ru.type); if (!t) return;
    let v = Math.max(40, Math.min(FL_PENMAX, Math.round(cm)));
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
    if (v === (ax === 'w' ? t.w : t.l)) { this.flBump(); return; }
    // nobody has given a number of pigs yet: it goes with the floor, as many to the square metre as in the ready-made pen
    if (extra.per == null) { const n = this.flPigsFor(t, ax === 'w' ? v : t.w, ax === 'l' ? v : t.l); if (n) extra.per = n; }
    F.sel = { lane: i, run: run };
    const len0 = this.flFillLen(g, i, L) - ru.v0;
    const res = this.flop({ op: 'set_pen_size', room: r.id, lane: i, run: run, w: ax === 'w' ? v : t.w, l: ax === 'l' ? v : t.l, parts: extra.parts, per: extra.per }, 'Pen size in lane ' + L.ln.name, key || 'fl:pz:' + Date.now());
    if (!res.problems.length && res.info) { F.sel = { lane: i, run: res.info.run }; if (ax === 'w') this.flRefill(i, res.info.run, len0); this.flBump(); }
  },
  // the number of pigs for a group pen of this size, or 0 where the number was typed or goes by its stalls or its feeding station
  flPigsFor(t, w, l) {
    const base = PEN_KIT.baseOf(t), pre = PEN_KIT.PRESETS.find((p) => p.id === base), u = (t.uses || [])[0], per = (t.perPen || {})[u]; if (!pre || !(pre.per > 1) || !(per > 0) || /^(gest|free|crate|diag|swing|twin|ffarrow|boar)$/.test(base)) return 0;
    const sp = PEN_KIT.specForType(t); if ((sp.banks || []).length || (sp.stalls && sp.stalls.row) || (sp.feeders || []).some((f) => f.type === 'esf')) return 0;
    const at = (a, b) => Math.max(1, Math.round(pre.per * a * b / (pre.w * pre.l))); return per === at(t.w, t.l) ? at(w, l) : 0;
  },
  // how far a lane's pens reach when it is full
  flFillLen(g, i, L) { return L.row ? this.flSize(null, g).W - 2 * Math.min(g.aisle.wall, 40) - L.s : this.flLimit(g, i) - (this.E.roomOpen(this.flRoom()) && g.BACK > 0 ? g.BACK : 0); },
  // the lane was filled when its pens were put in and nobody has typed a number since: with pens of another width it is full again
  flRefill(i, run, len0) {
    const F = this.FL, r = this.flRoom(), fr = F.fresh; if (!fr || !fr.auto || fr.lane !== i || fr.run !== run) return;
    const g = this.flGeom(), L = this.flLane(g, i), ru = L && L.runs[run]; if (!ru || run !== L.runs.length - 1 || ru.n !== fr.auto || ru.n < 2) return;
    const len = this.E.roomOpen(r) && len0 > 0 ? len0 : this.flFillLen(g, i, L) - ru.v0, n = /* (a room that grows has grown with them already: as long as it was) */ this.flRoundN(Math.max(1, Math.floor((len + 0.5) / ru.w)), this.flStep(ru.type));
    if (n === ru.n || n > 300 || (n < ru.n && ru.n <= 4)) return; /* (of a few big pens none goes: the room grows, or says that they do not fit) */ fr.auto = n; fr.w = ru.w; fr.max = n;
    this.flRaw({ op: 'set_run', room: r.id, lane: i, run: run, n: n }); this.sync([r.id]);
  },
  // the pens that stand outside the walls go; the ones that fit stay
  flKeepFit() {
    const r = this.flRoom(), by = {}; ((this.Dv().room[r.id] || {}).pens || []).forEach((p) => { if (!p.outside || p.lane == null || p.end != null || p.run == null) return; const k = p.lane + ':' + p.run; by[k] = (by[k] || 0) + 1; });
    const g = this.flGeom(), ops = Object.keys(by).map((k) => { const q = k.split(':').map(Number), ru = this.flLane(g, q[0]).runs[q[1]], st = this.flStep(ru.type), n = Math.floor((ru.n - by[k]) / st) * st; return { op: n > 0 ? 'set_run' : 'remove_run', room: r.id, lane: q[0], run: q[1], n: n > 0 ? n : undefined, by: q[1] }; }).sort((a, b) => b.by - a.by).map((o) => { delete o.by; return o; });
    if (ops.length) { this.flop(ops, 'Keep the pens that fit', 'fl:keep:' + Date.now()); this.flBump(); }
  },
  // pens that stand out of a room with a set size: how wide the pens of that group would be so that all of them stand in it (null: that is no pen any more, or not a question of width)
  // the pens are as long as the room, only the walkway before the first one is in the way: the lanes that could start at the wall instead
  flFitFront() {
    const r = this.flRoom(), g = this.flGeom(), dv = this.Dv().room[r.id]; if (!dv || r.outline.length !== 4) return null; const L = this.flWall(g), out = [], bad = new Set(dv.pens.filter((p) => p.outside || p.out).map((p) => p.lane));
    for (const i of bad) { const ln = g.lanes[i]; if (!ln || ln.inline) return null; const Q = this.flLane(g, i), w = this.flWalks(g, i).find((x) => x.side === 'front'), over = Q.end - this.flLimit(g, i); if (!w || g.ends.length || over <= 0 || w.cm < over - 0.5) return null; out.push({ lane: i, to: 0 }); }
    return out.length && L > 0 ? out : null;
  },
  // Exact numbers: one closed row, the same in every card, above what can be done with the thing. A thing is placed and made bigger on the map;
  // the numbers are there for whoever wants them. The size it has now stands in grey, so nobody opens it to read it; opened once it stays open
  // (opened on one kind of card it stays open there, and closed on the others)
  exKey() { const F = this.FL, ed = F && F.ed; if (this.ui().view !== 'room') return 'path'; return ed ? 'ed:' + (ed.sel != null && ed.parts[ed.sel] ? ed.parts[ed.sel].kind : ed.card && ed.card.floor ? 'floor' : ed.card && ed.card.walls ? 'walls' : 'pen') : !F ? '' : F.xw ? 'xw' : F.sel ? 'lane' : F.pk ? F.pk.k : ''; },
  exFlip() { const k = this.exKey(); this.exOn = this.exOn === k ? '' : k; return !!this.exOn; },
  flExact(attr, sum, rows) {
    const on = this.exOn === this.exKey(), line = '#E3E6DD', mut = '#6B7566', sep = '<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>'; rows = rows.filter(Boolean); if (!rows.length) return '';
    return '<div data-exact="' + (on ? 1 : 0) + '" style="background:#fff; border-radius:14px; overflow:hidden"><button type="button" ' + attr + ' aria-expanded="' + on + '" style="pointer-events:auto; display:flex; align-items:center; gap:8px; width:100%; min-height:52px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:500; color:#20291F; cursor:pointer; text-align:left"><span style="flex:1">Exact sizes</span>' + (on || !sum ? '' : '<span style="font-size:13px; font-weight:400; color:' + mut + '; white-space:nowrap">' + sum + '</span>') + '<span style="display:flex; color:' + mut + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (on ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg></span></button>' + (on ? rows.map((x) => sep + x).join('') : '') + '</div>';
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
    const sp = (k) => Math.max(...r.outline.map((p) => p[k])) - Math.min(...r.outline.map((p) => p[k])), W0 = sp(0), L0 = sp(1), W = Math.max(W0, Math.round(g.dW)), L = Math.max(L0, Math.round(g.dL)), m = (v) => String(+(v / 100).toFixed(1)), w = W > W0 + 0.5, l = L > L0 + 0.5;
    return r.outline.length !== 4 || (!w && !l) ? 'Make the room bigger' : 'Make the room ' + (w && l ? m(W) + ' × ' + m(L) + ' m' : w ? m(W) + ' m wide' : m(L) + ' m long');
  },
  flFitWide() {
    const F = this.FL, r = this.flRoom(), out = ((this.Dv().room[r.id] || {}).pens || []).filter((p) => p.outside && p.lane != null); if (!out.length || out.some((p) => p.end != null || p.lane !== out[0].lane)) return null;
    const i = out[0].lane, g = this.flGeom(), L = this.flLane(g, i); if (!L || L.row) return null; const k = F.sel && F.sel.lane === i && F.sel.run != null && L.runs[F.sel.run] ? F.sel.run : L.runs.length - 1, ru = L.runs[k], t = ru && !ru.space && this.M().types.find((x) => x.id === ru.type); if (!t || PEN_KIT.specForType(t).kind !== 'group') return null;
    const after = L.runs.slice(k + 1).reduce((a, q) => a + (q.w || 0) * (q.n || 1), 0), w = Math.floor((this.flFillLen(g, i, L) - ru.v0 - after + 0.5) / ru.n / 5) * 5; return w >= 100 && w >= ru.w * 0.5 && w < ru.w ? { lane: i, run: k, w: w } : null;
  },
  // the farmer knows how many pens stand on a wall, not how wide each one is: the width that makes this group reach the end of the lane (null = it does, or nearly)
  flFillWide(g, i, L, k) {
    const ru = L.runs[k], t = ru && !ru.space && !ru.like && this.M().types.find((x) => x.id === ru.type); if (!t || !(ru.n > 0)) return null; let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return null; } if (sp.kind !== 'group') return null;
    const w = Math.floor((ru.w + (this.flFillLen(g, i, L) - L.end) / ru.n + 0.01) / 5) * 5; return w >= ru.w + 10 && w <= ru.w * 3 ? w : null;
  },
  // which way the animals of a lane look, or its pens open: said on the button that turns them
  flFaces(g, i, L) {
    if (L.row) return ''; const face = this.E.facings(this.flRoom(), this.tmap())[g.lanes[i].name] * (g.rev ? -1 : 1); if (!face) return ''; const ru = L.runs.find((x) => !x.space && !x.like), t = ru && this.M().types.find((x) => x.id === ru.type); if (!t) return ''; let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return ''; }
    const heads = sp.kind === 'stall' || !!sp.crate, front = (q) => q && q.slot === 'front', what = heads ? 'Heads' : (sp.gates || []).some(front) ? 'Gates' : (sp.feeders || []).some(front) ? 'Troughs' : ''; if (!what) return '';
    // (what they look at, past the walkway in front of them: the other lane, the wall, or the open side when a wall is nearer behind them)
    const W = this.flWalks(g, i), at = (k) => W.find((x) => x.side === k), a = at(face > 0 ? 'right' : 'left'), b = at(face > 0 ? 'left' : 'right'); if (!a || !b) return ''; const lane = /^Lane /.test(a.name);
    return what + ' to ' + (lane ? a.name.replace('Lane', 'lane') : /^Lane /.test(b.name) || a.cm <= b.cm ? 'the wall' : 'the walkway');
  },
  // an arrow from a point of the room to a strip of its floor, as it lies on the screen (left and right in words depend on where one stands)
  flArrowTo(rm, at, q) {
    const a = this.flScr(rm, at[0], at[1]), b = this.flScr(rm, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2), dx = b.x - a.x, dy = b.y - a.y;
    return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'M5 12h14 M13 6l6 6-6 6' : 'M19 12H5 M11 6l-6 6 6 6') : dy > 0 ? 'M12 5v14 M6 13l6 6 6-6' : 'M12 19V5 M6 11l6-6 6 6';
  },
  // the walkways round a lane: what is on each side of it, how far away (cm), and that strip of floor
  flWalks(g, i) {
    const L = this.flLane(g, i), r = this.flRoom(), open = this.E.roomOpen(r), W = this.flSize(r, g).W, out = []; if (!L) return out;
    const wall = g.doors.some((x) => x.main && x.side === (g.vflip ? 'back' : 'front')) ? 'Door wall' : 'Front wall', len = Math.max(L.end, L.s + 300), nl = g.lanes.length;
    if (L.row) {
      const e = L.ln, door = e.at === 'door', far = Math.max.apply(0, g.lanes.filter((l) => e.empty || (l.x0 < e.u0 + e.len - 5 && l.x1 > e.u0 + 5)).map((l) => this.flLane(g, l.i).end).concat([g.v0])), a = Math.min(L.s, L.end), b = Math.max(len, L.end);
      // a second row across the back stands behind the first
      const prev = door ? null : g.ends.filter((x) => x.at === 'far' && x.i !== e.i && x.v0 < e.v0).sort((x, y) => y.v0 - x.v0)[0];
      const strip = (v0, v1) => { const p = this.flUV(g, L, v0, a), q = this.flUV(g, L, v1, b); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), v0, v1]; };
      if (nl) out.push(door ? { side: 'lanes', name: 'The lanes', cm: g.v0 - L.u1, q: strip(L.u1, g.v0) } : prev ? { side: 'lanes', name: 'Lane ' + prev.name, cm: L.u0 - prev.v0 - prev.depth, q: strip(prev.v0 + prev.depth, L.u0) } : { side: 'lanes', name: 'The lanes', cm: L.u0 - far, q: strip(far, L.u0) });
      if (door) out.push({ side: 'front', name: wall, cm: L.u0, q: strip(0, L.u0) }); else if (open) out.push({ side: 'back', name: 'Back wall', cm: g.L - L.u1, q: strip(L.u1, g.L) });
      return out;
    }
    const ln = g.lanes[i], cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(ln.inline ? g.lanes[ln.root] : ln), A = cols[p - 1], B = cols[p + 1];
    out.push({ side: 'left', name: A ? 'Lane ' + A.name : 'Left wall', cm: L.u0 - (A ? A.x1 : 0), q: [A ? A.x1 : 0, L.u0, L.s, len] });
    out.push({ side: 'right', name: B ? 'Lane ' + B.name : 'Right wall', cm: (B ? B.x0 : W) - L.u1, q: [L.u1, B ? B.x0 : W, L.s, len] });
    const dr = g.ends.filter((e) => e.at === 'door').pop(), h = ln.inline ? g.lanes.find((x) => x.name === ln.inline.of) : null, f0 = h ? this.flLane(g, g.lanes.indexOf(h)).end : dr ? dr.v0 + dr.depth : 0;
    out.push({ side: 'front', name: h ? 'Lane ' + h.name : dr ? 'Lane ' + dr.name : wall, cm: L.s - f0, q: [L.u0, L.u1, f0, L.s] });
    const last = Math.max.apply(0, g.lanes.map((l, k) => this.flLane(g, k).end));
    const wl = open ? g.L : this.flWall(g); if (!ln.empty && !g.ends.some((e) => e.at === 'far') && L.end >= last - 1 && (open || (!h && r.outline.length === 4))) out.push({ side: 'back', name: 'Back wall', cm: wl - L.end, q: [L.u0, L.u1, L.end, wl] });
    return out.map((x) => Object.assign(x, { cm: Math.max(0, Math.round(x.cm)) }));
  },
  // every walkway of the room: beside each lane, in front of and behind it, and between two groups of one lane
  flWalkList(g, zero) {
    const out = [], ls = g.lanes.filter((l) => !l.empty && !l.inline), W = this.flSize(this.flRoom(), g).W, by = (k) => { const v = ls.map((l) => { const x = this.flWalks(g, l.i).find((q) => q.side === k); return x ? x.cm : null; }); return ls.length > 1 && v.every((c) => c != null && Math.abs(c - v[0]) < 6); };
    // lanes that all start (or all end) at one line share the walkway along that wall: it is one walkway, and it moves them all
    const all = { front: by('front'), back: by('back') };
    this.flRows(g).forEach((ln) => {
      const i = ln.i, L = this.flLane(g, i); if (!L || ln.empty) return;
      L.runs.forEach((u, k) => { if (k && u.gap >= 40) { const a = this.flUV(g, L, L.u0, L.runs[k - 1].v1), b = this.flUV(g, L, L.u1, u.v0); out.push({ pk: { k: 'walk', lane: i, run: k }, cm: u.gap, name: 'Through lane ' + ln.name, q: [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])] }); } });
      this.flWalks(g, i).forEach((x) => { if (x.cm > 0 || zero) { if (!L.row && !ln.inline && all[x.side]) { if (ls[0] === ln) out.push({ pk: { k: 'walk', lane: i, side: x.side, all: 1 }, cm: x.cm, name: 'Between the lanes and ' + (/wall$/.test(x.name) ? 'the ' + x.name.toLowerCase() : x.name.replace(/^Lane/, 'lane')), q: [0, W, x.q[2], x.q[3]] }); return; } const wall = /wall$/.test(x.name) ? 'the ' + x.name.toLowerCase() : x.name.replace(/^Lane/, 'lane').replace(/^The/, 'the'); out.push({ pk: { k: 'walk', lane: i, side: x.side }, cm: x.cm, name: 'Between lane ' + ln.name + ' and ' + wall, q: x.q }); } });
    });
    return out;
  },
  // a point of the ground in the room's own numbers, cm: across it, and from the door end
  flUVAt(rm, x, z) {
    const v = new this.T.Vector3(x + this.off.x, 0, z + this.off.z); rm.g.worldToLocal(v); const gm = rm.gm, w0 = (gm.L / 2 - gm.ov - v.z) * 100;
    return [(v.x + gm.W / 2 - gm.ou) * 100, gm.vflip ? gm.dL * 100 - w0 : w0];
  },
  flWalkAt(rm, x, z) {
    const g = this.flGeom(), [u, w] = this.flUVAt(rm, x, z);
    const h = this.flWalkList(g).filter((o) => u >= o.q[0] - 5 && u <= o.q[1] + 5 && w >= o.q[2] - 5 && w <= o.q[3] + 5)[0]; return h ? h.pk : null;
  },
  flWalkOf(g, pk, zero) { const s = JSON.stringify(pk); return this.flWalkList(g, zero).find((o) => JSON.stringify(o.pk) === s) || null; },
  // the walkway between the door wall and the lanes, when they all start on one line: also a number in the room's details
  flDoorWalk(g) { const w = this.flWalkList(g, true).find((x) => x.pk.side === 'front' && (x.pk.all || g.lanes.length === 1)); return w ? w.pk : null; },
  flWalkOp(g, pk, cm) { const id = this.flRoom().id; return pk.run != null ? { op: 'set_run', room: id, lane: pk.lane, run: pk.run, gap: cm } : pk.all && pk.side === 'front' ? g.lanes.filter((l) => !l.empty && !l.inline).map((l) => ({ op: 'set_walkway', room: id, lane: l.i, side: 'front', to: cm })) : { op: 'set_walkway', room: id, lane: pk.lane, side: pk.side, to: cm }; },
  flWalkSet(cm, at) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), pk = at || F.pk, w = pk && pk.k === 'walk' && this.flWalkOf(g, pk, !!at); if (!w) return;
    cm = Math.max(0, Math.min(3000, Math.round(cm))); if (pk.run != null && cm < 40) cm = cm >= w.cm ? 40 : 0;
    if (cm === w.cm) { this.flBump(); return; }
    const nm = this.flRows(g).find((l) => l.i === pk.lane).name;
    this.flop(this.flWalkOp(g, pk, cm), 'Walkway at lane ' + nm, 'fl:ww:' + F.selN); if (cm < 40) this.flShutTurn(pk.lane, pk.side, 'Walkway at lane ' + nm, 'fl:ww:' + F.selN);
    this.flWalkRoom(pk, cm, 'Walkway at lane ' + nm, 'fl:ww:' + F.selN);
    if (!at && !this.flWalkOf(this.flGeom(), pk)) F.pk = null; this.flBump();
  },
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
      const o = this.flWalks(g, i).find((x) => x.side === opp), by = Math.max(w.cm - cm, -(o ? o.cm : 0)), t = 'Move lane ' + L.ln.name, k = 'fl:wk:' + i + ':' + side + ':' + F.selN;
      if (by) this.flop(side === 'right' ? { op: 'move_lane', room: r.id, lane: i, by: by } : { op: 'set_walkway', room: r.id, lane: i, side: 'front', to: o.cm + by }, t, k);
      const now = this.flWalks(this.flGeom(), i).find((x) => x.side === side); /* the lane alone cannot give it: the lanes beside it do, or the room */ if (now && now.cm !== cm) this.flop({ op: 'set_walkway', room: r.id, lane: i, side: side, to: cm }, t, k);
      this.flBump(); return;
    }
    this.flop({ op: 'set_walkway', room: r.id, lane: i, side: side, to: cm }, 'Walkway beside lane ' + L.ln.name, 'fl:wk:' + i + ':' + side + ':' + F.selN);
    if (cm < 40) this.flShutTurn(i, side, 'Walkway beside lane ' + L.ln.name, 'fl:wk:' + i + ':' + side + ':' + F.selN);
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
  // an empty lane can take the pens of the lane it stands beside, else the nearest one that has pens
  // the lanes that are not like the nearest one either
  flLikeAlt(g, i, o) {
    const sig = (l) => l.runs.map((u) => [u.type, u.n, u.gap || 0].join()).join('|'), seen = [sig(o)];
    return g.lanes.filter((l, k) => { if (k === i || l.empty || l.inline || seen.indexOf(sig(l)) >= 0) return false; seen.push(sig(l)); return true; }).slice(0, 3);
  },
  flLikeOf(g, i) {
    const me = g.lanes[i]; if (!me || me.inline) return null;
    const mid = (l) => (l.x0 + l.x1) / 2, c = g.lanes.filter((l) => l !== me && !l.empty && !l.inline).sort((a, b) => Math.abs(mid(a) - mid(me)) - Math.abs(mid(b) - mid(me)));
    return c[0] || null;
  },
  flLike(k) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), i = F.sel && F.sel.lane, o = i == null ? null : k != null && k !== '' ? g.lanes[+k] : this.flLikeOf(g, i); if (!o) return;
    const res = this.flop(this.flWallOps(r, g, i, o.runs[0].type).concat([{ op: 'fill_lane', room: r.id, lane: i, like: o.name }]), 'Lane ' + g.lanes[i].name + ' like lane ' + o.name);
    if (!res.problems.length) { F.ren = false; F.pick = null; F.fresh = null; F.stay = false; this.flBump(); this.reframe(500); }
  },
  // the same lane again, after the last lane, so the letters stay in order: one step to undo, and the new lane is picked, so the next one is one press more
  flDupLane() {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), o = F.sel && g.lanes[F.sel.lane]; if (!o || o.empty) return;
    // rows often go in pairs (a wide walkway, then a narrow one; facing in, then out): the lane before the last says how the next one stands
    const back = r.aLeft === false, cols = g.lanes.filter((l) => !l.inline).sort((a, b) => (back ? b.x0 - a.x0 : a.x0 - b.x0)), n = cols.length, Z = cols[n - 1], A = cols[n - 2], AA = cols[n - 3], sig = (l) => JSON.stringify(l.runs.map((u) => [u.type, u.n]));
    const pair = A && !A.empty && sig(A) === sig(o) && sig(Z) === sig(o), gk = pair && AA ? r.lanes[Math.max(A.i, AA.i)] : null, gap = gk && gk.gap != null && gk.gapAuto !== gk.gap ? Math.round(back ? AA.x0 - A.x1 : A.x0 - AA.x1) : null, face = pair ? this.E.facings(r, this.tmap())[A.name] : r.lanes[o.i].flip ? -this.E.facings(r, this.tmap())[o.name] : 0 /* (a lane turned by hand: its copy mirrors it, as rows go in pairs) */, side = back ? 'left' : 'right';
    const nm = this.flNextName(r), t = 'Duplicate lane ' + o.name, key = 'dup' + nm + (this.flDupN = (this.flDupN || 0) + 1);
    if (this.flop({ op: 'place_lane', room: r.id, beside: Z.name, side: side }, t, key).problems.length) return;
    const g1 = this.flGeom(), j = g1.lanes.findIndex((l) => l.name === nm); if (j < 0) return;
    this.flop(this.flWallOps(r, g1, j, o.runs[0].type).concat([{ op: 'fill_lane', room: r.id, lane: j, like: o.name }], gap != null && gap >= 0 ? [{ op: 'set_walkway', room: r.id, lane: nm, side: back ? 'right' : 'left', to: gap }] : []), t, key);
    if (face && this.E.facings(r, this.tmap())[nm] === -face) this.flop({ op: 'set_lane', room: r.id, lane: j, flip: !r.lanes[j].flip }, t, key);
    F.sel = { lane: j, run: F.sel && F.sel.run != null ? F.sel.run : null }; F.selN++; F.zoom = false; F.ren = false; F.pick = null; F.fresh = null; F.stay = false; this.flBump(); this.reframe(500);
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
  flPlace(o, label) {
    const r = this.flRoom(), g = this.flGeom();
    const res = this.flop(Object.assign({ op: 'place_lane', room: r.id }, o), label || 'Add a lane');
    if (res.problems.length) return null;
    this.flAddEnd(); this.FL.choice = null;
    const nl = res.info && res.info.lane;
    this.FL.noteLane = nl;
    // a new lane is named first; a lane carried on keeps its name, so its pens come next
    // (the whole room stays in view: a short lane across a big room is not zoomed in on)
    if (nl != null && o.continue) { this.FL.sel = { lane: nl, run: null }; this.FL.zoom = false; this.FL.pick = { lane: nl, at: null }; }
    else if (nl != null) { this.FL.sel = { lane: nl, run: null }; this.FL.zoom = false; this.FL.pick = null; this.FL.ren = true; this.FL.nameV = null; this.FL.focusReq = 'name'; } else { this.FL.sel = null; this.FL.zoom = false; }
    this.flBump(); this.reframe(500);
    return res;
  },
  // a click on a pen of the lane that is picked: its group; a pen of the group that is picked already: only that pen; the same one again: the whole group
  flPenClick(p) { const F = this.FL, j = F.sel.run === p.run && !F.pick ? this.flOneAt(p) : null, was = this.flOne(); F.sel = { lane: p.lane, run: p.run }; if (j != null && j !== was) F.sel.one = j; F.pick = null; F.fresh = null; F.rnTxt = null; this.flBump(); },
  flPenHit(e) { const r = this.flRoom(), rm = this.flRm(), uv = rm && this.uvAt(e, rm), D = r && this.Dv().room[r.id]; return uv && D ? D.pens.find((p) => p.shape == null && p.lane != null && Math.abs(uv[0] * 100 - p.u) <= p.su / 2 + 8 && Math.abs(uv[1] * 100 - p.v) <= p.sv / 2 + 8) || null : null; },
  // one pen out of its group: which one of the group a clicked pen is (null: there is only one, or they stand in pairs), and the one that is picked
  flOneAt(p) { const L = this.flLane(this.flGeom(), p.lane), ru = L && L.runs[p.run]; if (!ru || ru.space || ru.n < 2 || this.flStep(ru.type) === 2) return null; const r = this.flRoom(), j = (this.Dv().room[r.id].pens || []).filter((q) => q.lane === p.lane && q.run === p.run).findIndex((q) => q.code === p.code); return j < 0 ? null : j; },
  flOne() { const F = this.FL, s = F && F.sel; if (!s || s.one == null || s.run == null) return null; const L = this.flLane(this.flGeom(), s.lane), ru = L && L.runs[s.run]; return ru && !ru.space && ru.n > 1 && s.one < ru.n ? s.one : null; },
  flOneDel() {
    const F = this.FL, r = this.flRoom(), s = F.sel, j = this.flOne(), L = this.flLane(this.flGeom(), s.lane), ru = L.runs[s.run], code = this.flCodeAt(r, L.ln, s.lane, s.run, j);
    F.sel = { lane: s.lane, run: s.run }; F.fresh = null;
    if (!this.flop({ op: 'set_run', room: r.id, lane: s.lane, run: s.run, n: ru.n - 1 }, 'Delete pen ' + code).problems.length) this.flMsg('Pen ' + code + ' removed, the others moved up', true);
  },
  // a store in the place of one pen: as wide and as deep as the pen was, so the others stay where they are
  flOneStore() {
    const F = this.FL, r = this.flRoom(), s = F.sel, j = this.flOne(), L = this.flLane(this.flGeom(), s.lane), ru = L.runs[s.run], t = this.M().types.find((x) => x.id === ru.type), use = t ? t.uses[0] : 'Gestation', id = 'space-' + (this.M().types.filter((x) => x.space).length + 1) + '-' + (F.selN + 1);
    const res = this.flop([{ op: 'add_pen_type', id: id, name: 'Store', uses: [use], perPen: { [use]: 1 }, w: ru.ws ? ru.ws[j] : ru.w, l: ru.d, space: true }, { op: 'split_run', room: r.id, lane: s.lane, run: s.run, at: j, type: id }], 'A store in the place of pen ' + this.flCodeAt(r, L.ln, s.lane, s.run, j));
    if (res.problems.length) return; const run = res.info && res.info.run != null ? res.info.run : s.run + (j ? 1 : 0); F.sel = { lane: s.lane, run: run }; F.selN++; F.stay = true; F.focusReq = 'sp:' + run; this.flBump();
  },
  flDelRun(lane, run) {
    const r = this.flRoom(), g = this.flGeom(), L = this.flLane(g, lane), n = L.runs[run] ? L.runs[run].n : 0, nm = L.ln.name, ty = L.runs[run] && this.M().types.find((x) => x.id === L.runs[run].type);
    this.FL.sel = { lane: lane, run: null }; this.FL.fresh = null;
    this.flop({ op: 'remove_run', room: r.id, lane: lane, run: run }, 'Delete the pens');
    this.flMsg((ty && ty.space ? ty.name : n + (n === 1 ? ' pen' : ' pens')) + ' removed from lane ' + nm, true);
  },
  flDelLane(lane) {
    const r = this.flRoom(), g = this.flGeom(), ln = this.flLn(g, lane), nm = ln.name, n = ln.n || 0;
    this.FL.sel = null; this.FL.zoom = false;
    this.flop(lane >= g.lanes.length ? { op: 'remove_end_row', room: r.id, end: lane - g.lanes.length } : { op: 'remove_lane', room: r.id, lane: lane }, 'Delete lane ' + nm);
    this.flMsg('Lane ' + nm + ' removed' + (n ? ' · ' + n + (n === 1 ? ' pen' : ' pens') : ''), true); this.flReframe();
  },
  flReframe() { this.reframe(600); },
  // The picture stays where it is as long as what the step is about can be seen: a room that slid away at every click had to be found again
  // each time. It moves only when something lies outside the free part of the screen, or is too small to work on.
  flKeeps(u, to, why) {
    const F = this.FL, fo = this.fitOf; if (!F || F.ed || !fo || !this.flowOn(u) || u.view !== 'room' || !this.W) return false;
    const at = this.tw ? this.tw.to : this.cam, turn = Math.abs(Math.atan2(Math.sin(at.yaw - to.yaw), Math.cos(at.yaw - to.yaw)));
    if (this.flSeen !== u.roomId) { this.flSeen = u.roomId; return false; }
    if (turn > 0.02 && why !== 'sel' || Math.abs(at.pitch - to.pitch) > 0.02 && why !== 'sel' || at.dist > to.dist * 1.6) return false;
    const save = this.cam, v = new this.T.Vector3(), R = fo.rect; this.cam = at; this.applyCam(); this.camera.updateMatrixWorld(); this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9; fo.pts.forEach((p) => { v.copy(p).project(this.camera); const x = (v.x * 0.5 + 0.5) * this.W, y = (-v.y * 0.5 + 0.5) * this.H; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); });
    this.cam = save; this.applyCam();
    if (l >= R.l - 24 && r <= R.r + 12 && t >= R.t - 16 && b <= R.b + 24) return true;
    // (someone zoomed in by hand and picks what is in front of them: it stays in front of them)
    return why === 'sel' && Math.min(r, R.r) - Math.max(l, R.l) > 220 && Math.min(b, R.b) - Math.max(t, R.t) > 120;
  },
  // ----- selection and the camera -----
  flSelect(sel) {
    const F = this.FL;
    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    if (!sel || !F.sel || sel.lane !== F.sel.lane) F.wkOn = null; F.xw = null;
    // the same lane picked again (another of its groups): the camera stays; a lane picked from the room zooms to it
    const same = !!(sel && F.sel && sel.lane === F.sel.lane);
    F.sel = sel; F.selN++; F.count = null; F.choice = null; this.flAddEnd(); F.pk = null; F.ren = false; F.gapEdit = null; F.rnTxt = null; F.noteLane = null; F.pick = null; F.fresh = null; F.stay = false;
    F.zoom = !!sel;
    this.flBump(); if (!same) this.reframe(650, 'sel');
  },
  // the one card for something that is not a lane (a door, a device, the room's details): it takes the panel's place
  flPick(pk) {
    const F = this.FL; if (!F) return;
    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    F.pk = pk; F.sel = null; F.pick = null; F.choice = null; this.flAddEnd(); F.count = null; F.ren = false; F.xw = null; F.noteLane = null; F.fresh = null; F.gapEdit = null;
    F.zoom = false; F.selN++;
    this.flBump();
  },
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
  flAddOff() { const F = this.FL, was = F.add === 'lane'; F.choice = null; this.flAddEnd(); this.flBump(); if (was) this.reframe(400); },
  // leave Add (its spots, its ghost)
  flAddEnd() { const F = this.FL; if (!F) return; F.add = false; F.addDev = null; F.addQ = null; F.addKey = ''; if (this.dgh && this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } const gh = this.flEl && this.flEl.querySelector('[data-devgh]'); if (gh) gh.style.display = 'none'; },
  flClearAll() { const F = this.FL; F.sel = null; F.pk = null; F.pick = null; F.choice = null; this.flAddEnd(); F.count = null; F.ren = false; F.xw = null; F.zoom = false; F.fresh = null; F.gapEdit = null; F.selN++; },
  flFrame(u) {
    const sel = this.FL.sel, rm = this.flRm(), g = this.flGeom(); if (!sel || !rm || !g) return null;
    const L = this.flLane(g, sel.lane); if (!L || !L.ln) return null;
    let v0 = L.s, v1 = Math.max(L.end, L.s + 300); if (L.cont) v1 = Math.max(v1, L.cont.v0 + 300); if (L.ln.empty) v1 = Math.max(v1, this.flLimit(g, sel.lane));
    const vm = (v0 + v1) / 2, hv = Math.max((v1 - v0) / 2 + 160, 450), hu = Math.max((L.u1 - L.u0) / 2 + 220, 350);
    const T = this.T, box = new T.Box3(), pts = [];
    [[L.um - hu, vm - hv], [L.um + hu, vm - hv], [L.um - hu, vm + hv], [L.um + hu, vm + hv]].map((q) => this.flUV(g, L, q[0], q[1])).forEach((q) => { const p = this.flPt(rm, q[0], q[1], 0); pts.push(p); box.expandByPoint(p); const t = p.clone(); t.y += 1.2; pts.push(t); box.expandByPoint(t); });
    const th = (rm.r.rot || 0) * Math.PI / 180, TOP = 1.5702;
    return this.fitCam(box, this.rmYaw(rm, u), u.plan ? TOP : 0.9, { l: 28, t: 96, b: 96, r: 384 }, pts);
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
    if (F.pk && F.pk.dup) { F.pk = { k: 'room' }; this.flBump(); return true; }
    if (F.pk) { F.pk = null; this.flBump(); return true; }
    if (F.sel) { this.flSelect(null); return true; }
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
    const inside = !!(rm && g && this.inside(this.fp(rm.r), g.x, g.z)), outside = !!(hit && hit.roomId) || !inside;
    // placing: a door on the wall near the click, a device where it is clicked
    // (the outer half of a wall that stands against another room's shows the door too, so a click there puts it)
    if (F.add === 'door') { const sp = this.flDoorSpot(e, rm, -1, null, 160); if (sp) { this.flAddDoor(sp); return true; } if (outside) { this.flAddEnd(); this.flBump(); } return true; }
    if (F.add === 'dev' && F.addDev && this.devServes(F.addDev) !== 'pens' && ((inside && !(hit && hit.roomId)) || (this.devServes(F.addDev) === 'room' && this.flDoorSpot(e, rm, -1, null, 160)))) { this.flAddDevAt(e); return true; }
    if (outside) {
      if (F.sel || F.pk || F.add || F.choice || F.pick) { const z = F.zoom; this.flClearAll(); this.flBump(); if (z) this.reframe(650); return true; }
      this.goUp(true); return true;
    }
    if (!F.add && inside && g && !(hit && (hit.pen || hit.roomId)) && this.vwSpaceAt) { const s = this.vwSpaceAt(rm, g.x, g.z); if (s) hit = { pen: s }; }
    if (hit && hit.pen && hit.pen.lane != null && hit.pen.shape == null && !F.add) {
      const p = hit.pen;
      // (a pen of the group that is picked already: only that pen; the same one again: the whole group)
      if (F.sel && F.sel.lane === p.lane) this.flPenClick(p); else this.flSelect({ lane: p.lane, run: p.run });
      return true;
    }
    // a new lane: a click on free floor takes the spot nearest to it, not only its +
    if (F.add === 'lane' && !F.choice && inside && g && !(hit && hit.pen) && (F.spots || []).length) {
      const u = this.flUVAt(rm, g.x, g.z), far = (q) => Math.hypot(Math.max(q[0] - u[0], 0, u[0] - q[1]), Math.max(q[2] - u[1], 0, u[1] - q[3])), s = F.spots.slice().sort((a, b) => far(a.q) - far(b.q))[0];
      this.flAct(s.fl); return true;
    }
    if (F.choice || F.add) { this.flAddOff(); return true; }
    // the floor between things is a walkway: with nothing else picked, a click on it picks it, and its card has its width
    const wk = inside && g && !F.pick && !(F.pk && F.pk.dup) ? this.flWalkAt(rm, g.x, g.z) : null;
    if (wk && !(F.pk && JSON.stringify(F.pk) === JSON.stringify(wk))) { F.rmIn = null; F.focusReq = 'ww'; this.flPick(wk); return true; }
    if (F.pk) { F.pk = null; this.flBump(); return true; }
    if (F.sel) { this.flSelect(null); return true; }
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
    el.addEventListener('click', (e) => { const t = e.target.closest('[data-fl]'); if (!t) return; e.stopPropagation(); this.flAct(t.getAttribute('data-fl'), t); });
    // a button that is being pressed stays where it is until the press is over: a redraw in between would lose the click
    el.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest('[data-fl]') && !e.target.closest('[data-pre],[data-gap],[data-grip],input')) this.flHeld = performance.now(); }, true);
    if (!this.flHeldBound) { this.flHeldBound = true; ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { if (this.flHeld) setTimeout(() => { this.flHeld = 0; this.dirty = true; }, 0); }, true)); }
    el.addEventListener('pointerdown', (e) => { const t = e.target.closest('[data-pre]'); if (t) this.flDragStart(e, t.getAttribute('data-pre')); const gp = e.target.closest('[data-gap]'); if (gp) this.flGapStart(e, gp); const gw = e.target.closest('[data-pull]'); if (gw && e.button === 0) { const q = gw.getAttribute('data-pull'); if (q === 'walk') this.flWalkStart(e); else if (q === 'pens') this.flPensStart(e); else if (q === 'deep') this.flDeepStart(e); else if (q.indexOf('wall:') === 0) this.flWallStart(e, q.slice(5)); } const gr = e.target.closest('[data-grip]'); if (gr) this.flGripStart(e, gr); });
    const ROOM_IN = { rmname: 1, rmw: 1, rml: 1, dw: 1, drw: 1, dof: 1, dvcode: 1, ww: 1 }, RI = (k) => ROOM_IN[k] || /^(wk|pz|sp|gw|pp):/.test(k || '');
    el.addEventListener('input', (e) => {
      const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      if (k === 'n' && F.count) {
        const v = String(t.value).replace(/\D/g, '').slice(0, 3); F.count.txt = v;
        const n = parseInt(v, 10);
        if (n >= 1) { const cap = 100 - (F.count.base || 0); if (n > cap) { F.count.txt = String(cap); t.value = String(cap); } this.flSetN(n, true); }
      }
      if (k && k.indexOf('rn:') === 0) { F.rnTxt = String(t.value).slice(0, 6); F.rnRun = +k.slice(3); }
      if (k === 'dupn') { F.dupTxt = String(t.value).replace(/\D/g, '').slice(0, 2); if (F.dupTxt !== t.value) t.value = F.dupTxt; const c = parseInt(F.dupTxt, 10); if (c >= 1 && F.pk) { F.pk.dup = Math.min(40, c); this.flBump(); } }
      if (k === 'dupc') F.dupcTxt = String(t.value).slice(0, 5); if (k === 'dupg') F.dupgTxt = String(t.value).slice(0, 5);
      if ((k === 'xwn' || k === 'xww') && F.xw) { F.xw[k === 'xwn' ? 'nt' : 'wt'] = String(t.value).slice(0, 6); if (k === 'xwn') { const n = parseInt(t.value, 10), L = this.flLane(this.flGeom(), F.xw.lane), tot = L ? L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0) : 2; if (n >= 1 && n < tot) F.xw.n = n; this.dirty = true; this.flBump(); } }
      if (k === 'gapcm' && F.gapEdit) F.gapEdit.txt = String(t.value).replace(/\D/g, '').slice(0, 4);
      if (RI(k)) this.flRoomIn(k, t.value, false);
      if (k === 'name') { const v = String(t.value).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); t.value = v; F.nameV = v; F.ren = true; const ex = el.querySelector('[data-nameex]'); if (ex) ex.textContent = v ? 'Its pens: ' + v + '1, ' + v + '2, ' + v + '3…' : 'Type a letter'; }
    });
    el.addEventListener('keydown', (e) => {
      const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      if (k === 'n') { if (e.key === 'Enter') { e.preventDefault(); this.flCountClose(false); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flCountClose(true); } else if (e.key === 'ArrowUp') { e.preventDefault(); this.flStepCount(1); } else if (e.key === 'ArrowDown') { e.preventDefault(); this.flStepCount(-1); } }
      if (k && k.indexOf('rn:') === 0) { if (e.key === 'Enter') { e.preventDefault(); this.flRunN(); const q = document.activeElement; if (q && q.getAttribute && q.getAttribute('data-fl-in') === k) q.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.rnTxt = null; t.blur(); this.flBump(); } }
      if (k === 'dupn') { if (e.key === 'Enter') { e.preventDefault(); this.flRoomAct('dup', 'set'); t.blur();  setTimeout(() => { const b = this.flEl && this.flEl.querySelector('[data-fl="dup:go"]'); if (b) b.focus({ preventScroll: true }); }, 60); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.dupTxt = null; this.flRoomAct('dup', 'close'); } }
      if (k === 'dupc') { if (e.key === 'Enter') { e.preventDefault(); this.flRoomAct('dup', 'set'); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.dupcTxt = null; t.blur(); this.flBump(); } }
      if (k === 'dupg') { if (e.key === 'Enter') { e.preventDefault(); this.flRoomAct('dup', 'set'); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.dupgTxt = null; t.blur(); this.flBump(); } }
      if (RI(k)) { if (e.key === 'Enter') { e.preventDefault(); t._done = true; this.flRoomIn(k, t.value, true); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t._done = true; F.rmIn = null; F.dvIn = null; t.blur(); this.flBump(); } }
      if (k === 'xwn' || k === 'xww') { if (e.key === 'Enter') { e.preventDefault(); this.flAct('xw:go'); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t.blur(); this.flAct('xw:close'); } }
      if (k === 'gapcm') { if (e.key === 'Enter') { e.preventDefault(); this.flGapCommit(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.gapEdit = null; this.flBump(); } }
      if (k === 'name') { if (e.key === 'Enter') { e.preventDefault(); this.flRename(t.value); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.ren = false; this.flBump(); } }
    });
    el.addEventListener('focusin', (e) => { const t = e.target; if (this.flRestoring || !t || !t.getAttribute || !t.getAttribute('data-fl-in')) return; t._fresh = true; if (performance.now() - (this.flMdAt || 0) > 60) t._auto = true; try { t.select(); } catch (x) { /* ignore */ } const wk = /^wk:(.*)$/.exec(t.getAttribute('data-fl-in')); if (wk && this.FL.wkOn !== wk[1]) { this.FL.wkOn = wk[1]; this.flBump(); } });
    // a field that opened with its number picked keeps it picked at the first click on it, so what is typed takes its place
    el.addEventListener('mousedown', (e) => { const t = e.target; this.flMdAt = performance.now(); if (t && (t._auto || /^(decimal|numeric)$/.test(t.inputMode || ''))) { t._auto = false; t._again = document.activeElement === t && t.selectionStart === 0 && t.selectionEnd === t.value.length; } }, true);
    el.addEventListener('mouseup', (e) => { const t = e.target; if (t && t._again) { t._again = false; const all = t.selectionStart === 0 && t.selectionEnd === t.value.length; if (all || t.selectionStart === t.selectionEnd) { e.preventDefault(); t.select(); } } if (t && t._fresh) { t._fresh = false; e.preventDefault(); } });
    el.addEventListener('focusout', (e) => {
      if (this.flRebuilding) return; const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      const keep = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-keep]');
      if (k === 'n' && F.count && !keep) setTimeout(() => { if (F.count && !(el.contains(document.activeElement) && document.activeElement.getAttribute('data-fl-in') === 'n')) this.flCountClose(false); }, 0);
      if (k && k.indexOf('rn:') === 0 && !keep) setTimeout(() => { if (F.rnTxt != null) this.flRunN(); }, 0);
      if (k === 'gapcm' && !keep) setTimeout(() => { if (F.gapEdit) this.flGapCommit(); }, 0);
      if (RI(k) && !t._done && !keep) { const val = t.value; setTimeout(() => this.flRoomIn(k, val, true), 0); }
      if (k === 'xwn' || k === 'xww') { this.flXwRead(); if (F.xw) this.flBump(); }
      if (k === 'dupn' && !keep) setTimeout(() => { if (F.dupTxt != null && F.pk && F.pk.dup) this.flRoomAct('dup', 'set'); }, 0);
      if (k === 'dupc' || k === 'dupg') setTimeout(() => { if ((F.dupcTxt != null || F.dupgTxt != null) && F.pk && F.pk.dup) this.flRoomAct('dup', 'set'); }, 0);
      if (RI(k)) t._done = false;
      if (k === 'name' && !keep) setTimeout(() => { if (F.ren) this.flRename(t.value); }, 0);
    });
    if (!this.flKeyBound) { this.flKeyBound = true;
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
      document.addEventListener('pointerdown', (e) => { const u = this.ui(), c = this.renderer && this.renderer.domElement; if (this.flowOn() && u.view === 'room' && e.button === 0 && e.target === c && this.FL) { if (this.FL.xw) { this.flXwDown(e); return; } if (this.FL.pk && this.FL.pk.dup && this.flDupDown(e)) return; const w = this.flWallAt(e); if (w) { this.flWallStart(e, w.s); return; } } this.flLaneDown(e); }, true); window.addEventListener('pointermove', (e) => this.flPtrMove(e)); }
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
    const n = /^\s*\d+\s*$/.test(txt || '') ? parseInt(txt, 10) : 0; if (!(n >= 1)) { show(); this.flBump(); return; }
    const L0 = this.flLane(this.flGeom(), sel.lane), ru0 = L0 && L0.runs[run], nn = Math.min(300, this.flRoundN(n, ru0 ? this.flStep(ru0.type) : 1));
    if (F.fresh) F.fresh.auto = 0; // (a number somebody typed is theirs, also when the lane had filled itself with just as many)
    if (ru0 && nn === ru0.n) { show(); this.flBump(); return; }
    this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: nn }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN); show();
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
    cm = Math.round(cm / 10) * 10;
    if (ge.cont) { this.say('Move the walkway', key); this.flRaw({ op: 'set_cont', room: r.id, lane: ge.lane, gap: Math.max(40, cm) }); this.sync([r.id]); ge.cm = Math.max(40, cm); this.flSig = ''; this.dirty = true; return; }
    this.say('Move the gap', key);
    const use = cm < 40 ? (final ? 0 : 40) : cm;
    this.flRaw([{ op: 'set_run', room: r.id, lane: ge.lane, run: ge.run, gap: use }].concat((ge.also || []).map((q) => ({ op: 'set_run', room: r.id, lane: q.lane, run: q.run, gap: use })))); this.sync([r.id]); ge.cm = use;
    this.flSig = ''; this.dirty = true;
  },
  flAct(a, el) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom();
    const [k, v, w] = a.split(':');
    if (F.mv && F.mv.held) F.mv = null;
    // (the offer to change the same pens elsewhere waits until these pens fit, and is there again after that)
    if (/^fit(pens|wide|front|room)$/.test(k) && F.msgAct && F.msgAct.no && !this.flFitQ) { const q = [F.msg, F.msgUndo, F.msgAct]; this.flFitQ = true; try { this.flAct(a, el); } finally { this.flFitQ = false; } F.msg = q[0]; F.msgUndo = q[1]; F.msgAct = q[2]; clearTimeout(this.flMsgT); this.flBump(); return; }
    if (k === 'samego') { this.flSameGo(); return; }
    if (k === 'sameno') { F.msg = ''; F.msgUndo = false; F.msgAct = null; this.flBump(); return; }
    if (F.msgUndo && k !== 'undo') { F.msg = ''; F.msgUndo = false; }
    if (k === 'exact') { this.exFlip(); this.flBump(); return; }
    if (k === 'rsz') {
      // the name and size in the top bar open the room's details; the details set its size or let it grow
      if (v === 'open') { if (F.pk && F.pk.k === 'room') { F.pk = null; this.flBump(); } else { F.rmIn = null; this.flPick({ k: 'room' }); } }
      // (the walls close round the pens and follow them from now on; the pens and the door wall stay where they are)
      else if (v === 'grow') { if (this.flop(this.flFitOps(r), 'Fit the room to its pens').problems.length) return; F.based = r.id; this.flBump(); if (!this.flAllIn()) this.reframe(450, 'fit'); }
      else if (v === 'fix') { if (!this.E.roomOpen(r)) return; const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W, l: s.L, clear: true }, 'Give the room its own size'); this.flBump(); }
      else this.flRoomSize(v, +w);
      return;
    }
    if (k === 'wider') { const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true }, 'Make the room wider'); this.flBump(); return; }
    if (k === 'back') { this.flBack(); return; }
    if (k === 'pgrp') { const gs = this.flGroups().filter((q) => q.fold), was = F.pgo, op = (q) => (was && was[q.name] != null ? was[q.name] : q.open), me = gs.find((q) => q.name === v), to = me && !op(me); F.pgo = {}; gs.forEach((q) => { F.pgo[q.name] = q === me ? to : to ? false : op(q); }); this.flBump(); return; }
    if (k === 'selback') { if (!this.flUp()) this.flSelect(null); return; }
    if (k === 'home') { if (F.count) this.flCountClose(false); this.goScope('', '', { ms: 560 }); return; }
    if (this.flRoomAct && this.flRoomAct(k, v, w, el)) return;
    if (k === 'undo') { this.undoStep(); this.flAfterDoc(); return; }
    if (k === 'redo') { this.redoStep(); this.flAfterDoc(); return; }
    if (k === 'done') { this.flClearAll(); F.hov = null; if (this.labelsEl) this.labelsEl.classList.remove('fmplace'); this.dirty = true; this.setVm('view'); return; }
    if (k === 'addlane' || k === 'adddoor' || k === 'adddev') {
      const want = { addlane: 'lane', adddoor: 'door', adddev: 'dev' }[k], was = F.add, zoomed = F.zoom;
      F.mv = null; this.flClearAll(); F.noteLane = null;
      if (want === 'lane' && !this.flRows(g).length) { this.flPlace({}, 'Add a lane'); return; }
      if (was !== want) F.add = want;
      this.flBump();
      // Add lane frames the room with its spots (some may lie past a wall that grows); the others only leave a zoomed lane
      if (F.add === 'lane' || was === 'lane' || zoomed) this.reframe(500);
      return;
    }
    if (k === 'spot' && v === 'first') { this.flPlace({}, 'Add a lane'); return; }
    if (k === 'spot') { const lane = +v; if (w === 'in') { F.choice = { lane: lane, name: g.lanes[lane].name }; this.flAddEnd(); this.flBump(); } else this.flPlace({ beside: g.lanes[lane].name, side: w }, 'Add a lane beside lane ' + g.lanes[lane].name); return; }
    if (k === 'cont') { this.flPlace({ inline: F.choice.name, continue: true }, 'Carry on lane ' + F.choice.name); return; }
    if (k === 'newin') { this.flPlace({ inline: F.choice.name }, 'Add a lane in line after lane ' + F.choice.name); return; }
    if (k === 'endrow') { this.flPlace({ end: v === 'door' ? 'door' : 'far' }, v === 'door' ? 'Add a lane across, by the door' : 'Add a lane across the back'); return; }
    if (k === 'like') { this.flLike(v); return; }
    if (k === 'duplane') { this.flDupLane(); return; }
    if (k === 'cminus') { this.flStepCount(-1); return; }
    if (k === 'cplus') { this.flStepCount(1); return; }
    if (k === 'cdone') { this.flCountClose(false); return; }
    if (k === 'nminus' || k === 'nplus') { const ae = document.activeElement; if (ae && ae.getAttribute && /^rn:/.test(ae.getAttribute('data-fl-in') || '')) { F.rnTxt = null; ae.blur(); } const sel = F.sel, run = v != null && v !== '' ? +v : sel.run, L = this.flLane(g, sel.lane), ru = L.runs[run]; if (!ru) return; const st = this.flStep(ru.type), nn = Math.max(st, Math.min(300, ru.n + (k === 'nplus' ? st : -st))); F.rnTxt = null; if (nn === ru.n) return; F.sel = { lane: sel.lane, run: run }; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: nn }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN); return; }
    if (k === 'pat') { const sel = F.sel, run = w != null && w !== '' ? +w : sel.run; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, pattern: v }, v === 'mirror-pairs' ? 'Mirror the pairs' : 'Same each time'); return; }
    if (k === 'delrun') { this.flDelRun(F.sel.lane, v != null && v !== '' ? +v : F.sel.run); return; }
    if (k === 'lane') { this.flSelect({ lane: +v, run: null }); return; }
    if (k === 'grp') { const run = +v; F.sel = { lane: F.sel.lane, run: run }; F.fresh = null; F.pick = null; this.flBump(); return; }
    if (k === 'pick') { if (v === 'close') F.pick = null; else { F.pick = { lane: F.sel.lane, at: w != null && w !== '' ? +w : null }; F.xw = null; } this.flBump(); return; }
    if (k === 'pickt') { const pk = this.flPickAt(); if (!pk) return; const pre = this.flPreFor(v); this.flDropOn({ lane: pk.lane, at: pk.at }, pre); return; }
    if (k === 'space') { this.flAddSpace(); return; }
    if (k === 'onedel') { if (this.flOne() != null) this.flOneDel(); return; }
    if (k === 'onestore') { if (this.flOne() != null) this.flOneStore(); return; }
    if (k === 'xw') {
      const L = F.sel && this.flLane(g, F.sel.lane); if (!L) return; const tot = L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0);
      this.flXwRead();
      if (v === 'open') { const u = F.sel.run != null && L.ln.runs[F.sel.run], from = u && u.i0 != null ? u.i0 : 0, cnt = u ? u.n : tot; F.pick = null; F.xw = { lane: F.sel.lane, n: Math.max(1, Math.min(tot - 1, from + Math.round(cnt / 2))), w: 100, all: !L.row }; }
      else if (v === 'close') F.xw = null;
      else if (v === 'all' && F.xw) F.xw.all = w === '1';
      else if (v === 'go' && F.xw) { const x = F.xw, L0 = g.L; F.xw = null; F.selN++; if (this.flop({ op: 'split_lane', room: r.id, lane: x.lane, after: x.n, gap: x.w, all: x.all }, 'Add a walkway across').problems.length) F.xw = x; else if (!F.msg && this.flGeom().L > L0 + 1) this.flMsg('The room is now ' + (Math.round(this.flGeom().L / 10) / 10) + ' m long', true); F.sel = { lane: x.lane, run: null }; }
      this.flBump(); return;
    }
    if (k === 'ppn') { const L = this.flLane(g, F.sel.lane), ru = L && L.runs[+v], t = ru && this.M().types.find((x) => x.id === ru.type), cur = t ? (t.perPen || {})[t.uses[0]] || 1 : 1; F.rmIn = null; if (t) this.flPenPigs(+v, Math.max(1, Math.min(999, cur + (w === '+' ? 1 : -1)))); return; }
    if (k === 'ww') { const x = this.flWalkOf(g, F.pk); F.rmIn = null; if (x) this.flWalkSet(v === '+' ? (Math.floor(x.cm / 10) + 1) * 10 : (Math.ceil(x.cm / 10) - 1) * 10); return; }
    if (k === 'wk') { const x = this.flWalks(g, F.sel.lane).find((q) => q.side === v); F.rmIn = null; if (x) this.flWalk(v, w === '+' ? (Math.floor(x.cm / 10) + 1) * 10 : (Math.ceil(x.cm / 10) - 1) * 10); return; }
    if (k === 'dellane') { this.flDelLane(F.sel.lane); return; }
    if (k === 'rename') { F.ren = true; F.focusReq = 'name'; this.flBump(); return; }
    if (k === 'rmturn') { const by = (((+v - this.flFacing(r)) % 4) + 4) % 4 * 90; if (!by) return; if (this.flBare(r)) { this.flop({ op: 'face_room', room: r.id, to: +v }, 'Move the main door of ' + r.name); this.flBump(); return; } this.flop({ op: 'turn_room', room: r.id, by: by }, 'Turn ' + r.name); this.reframe && this.reframe(500); this.flBump(); return; }
    if (k === 'turn') { const sel = F.sel, ln = (r.lanes || []).concat(r.ends || [])[sel.lane]; this.flop({ op: 'set_lane', room: r.id, lane: sel.lane, flip: !(ln && ln.flip) }, 'Turn the lane around'); return; }
    if (k === 'ed') { if (v === 'edit') { if (w != null && w !== '' && F.sel.run !== +w) F.sel = { lane: F.sel.lane, run: +w }; this.flEdEditPen(); } else this.flEdAct(v, w); return; }
    if (k === 'np') { if (v === 'open') this.flNpOpen(); else if (v === 'close') { F.np = null; this.flNpBack(); this.flBump(); } else if (v === 'pick') this.flNpPick(w); return; }
    if (k === 'soon') { this.flMsg('Coming next'); return; }
    if (k === 'fitpens') { this.flKeepFit(); return; }
    if (k === 'fillwide') { const g = this.flGeom(), i = F.sel && F.sel.lane, L = i != null && this.flLane(g, i), w = L && this.flFillWide(g, i, L, +v); if (w) { F.sel = { lane: i, run: +v }; this.flPenSize(+v, 'w', w); } return; }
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
  flAfterDoc() {
    const F = this.FL, g = this.flGeom(); F.count = null; F.choice = null; F.gap = null; F.gapEdit = null; F.rnTxt = null; F.msg = ''; let gone = false;
    // (the pens that were picked are gone: their lane stays picked; the lane is gone: the room, and it comes into view when only the lane was)
    if (F.sel) { const L = g && this.flLane(g, F.sel.lane); if (!L) { gone = F.zoom; F.sel = null; F.zoom = false; } else if (F.sel.run != null && !L.runs[F.sel.run]) F.sel = { lane: F.sel.lane, run: null }; }
    if (F.pk && !this.flPkLive(F.pk)) F.pk = null;
    this.flBump(); if (gone) this.reframe(500);
  },
  // before and after an undo: the rooms as they are, and whether the room one is in is in view as a whole
  flViewWas() { const u = this.ui(), m = {}; this.M().rooms.forEach((r) => { m[r.id] = JSON.stringify([r.at, r.rot, r.outline, r.base, r.lanes, r.ends, r.doors]); }); return { m: m, all: u.view === 'room' && this.flAllIn(), px: this.flBig(), view: u.view }; },
  // how much of the free part of the screen the open room fills, along the way it fills most
  flBig() { const rm = this.flRm(); if (this.ui().view !== 'room' || !rm || !rm.gm || !this.camera) return 1; const m = rm.gm, I = this.insets(this.ui()), p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => this.flS(this.wpos(rm, k[0] * m.W / 2, this.Y.YF, k[1] * m.L / 2).clone())), s = (k) => Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k])); return Math.max(s('x') / Math.max(1, this.W - I.l - I.r), s('y') / Math.max(1, this.H - I.t - I.b)); },
  // the line that says what to do while a room or a zone is placed steps back when the pointer is on it, or draws near it: the ground under it is free to use
  flHintDim(e, draws) {
    const b = this.ovEl && this.ovEl.parentNode.querySelector('[data-hintbox]'); if (!b) return; const q = b.getBoundingClientRect(), m = draws ? 90 : 0;
    b.style.opacity = e.clientX > q.left - m && e.clientX < q.right + m && e.clientY > q.top - m && e.clientY < q.bottom + m ? '0.25' : '';
  },
  // is a room in sight as a whole on the farm, clear of the bars?
  flSees(r) {
    if (!r || !r.at) return true; const c = this.renderer.domElement.getBoundingClientRect(), I = this.insets(this.ui()), f = this.fp(r);
    return [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1]].every((q) => { const p = this.pathScr(q[0], q[1]); return p.x > c.left + I.l - 12 && p.x < c.right - I.r + 12 && p.y > c.top + I.t - 12 && p.y < c.bottom - I.b + 40; });
  },
  flStill(was) {
    const u = this.ui(); if (u.view !== was.view) return false;
    // (a room that was very long for a moment, a number typed wrong, is a dot on the screen once that is undone)
    if (u.view === 'room') { const px = this.flBig(); return (!was.all || this.flAllIn()) && !(px < 0.4 && was.px > px * 1.5); }
    const c = this.renderer.domElement.getBoundingClientRect(), I = this.insets(u), sees = (x, z) => { const p = this.pathScr(x, z); return p.x > c.left + I.l && p.x < c.right - I.r && p.y > c.top + I.t && p.y < c.bottom - I.b; };
    return this.M().rooms.every((r) => { if (!r.at || was.m[r.id] === JSON.stringify([r.at, r.rot, r.outline, r.base, r.lanes, r.ends, r.doors])) return true; const f = this.fp(r); return sees((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2); });
  },
  // ----- dragging a pen type out of the tray -----
  flDragStart(e, id) {
    if (e.button !== 0) return;
    const pre = PEN_KIT.PRESETS.find((p) => p.id === id) || { id: id, name: this.flTypeName(id), w: (this.M().types.find((t) => t.id === id) || {}).w || 100, l: (this.M().types.find((t) => t.id === id) || {}).l || 200, per: 1, own: true };
    const F = this.FL;
    F.hold = null;
    F.drag = { pre: pre, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, over: null };
    e.preventDefault();
    const off = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('keydown', esc, true); };
    const mv = (ev) => this.flDragMove(ev), up = (ev) => { off(); this.flDragEnd(ev); };
    // Esc puts the held pen back: nothing is added
    const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); off(); const was = F.drag && F.drag.on; F.drag = null; this.dirty = true; if (was) this.flBump(); };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('keydown', esc, true);
  },
  flBox() { const b = this.flEl.getBoundingClientRect(); return b; },
  // rings (the end of a lane, a join) win over the stretches they sit on
  flTargetAt(x, y) {
    let best = null, bd = 1e9;
    (this.FL.tg || []).forEach((t) => { if (t.poly) return; const d = Math.hypot(x - t.x, y - t.y); if (d <= t.r && d < bd) { bd = d; best = t; } });
    if (best) return best;
    (this.FL.tg || []).forEach((t) => { if (t.poly && this.flInPoly(x, y, t.poly)) best = best || t; });
    return best;
  },
  flDragMove(ev) {
    const F = this.FL, d = F.drag; if (!d) return;
    d.x = ev.clientX; d.y = ev.clientY;
    // the view and the panel stay as they are: the drop spots show on every lane in sight
    if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 5) { d.on = true; F.count = null; this.flBump(); }
    if (!d.on) return;
    const b = this.flBox(), gh = this.flEl.querySelector('[data-ghost]');
    // over the panel: the icon; over the room: the pen itself. Only the room counts: a spot behind the panel or the top bar is not one
    const under = document.elementFromPoint(d.x, d.y), sc = !!(under && under.tagName === 'CANVAS');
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
    const b = this.flBox(), under = document.elementFromPoint(ev.clientX, ev.clientY), sc = !!(under && under.tagName === 'CANVAS'), t = sc ? this.flTargetAt(ev.clientX - b.left, ev.clientY - b.top) : null;
    this.flBump();
    // let go over the panel: put back, nothing said; over the room but off a spot: say where it goes
    if (!t) { if (sc) this.flMsg('Drop it on a lane'); return; }
    this.flDropOn(t, d.pre);
    if (!this.FL.stay) this.reframe(400);
  },
  // ----- a gap between two stretches of a lane: drag it (a pixel is a centimetre), or click it and type -----
  // the gap handle stands in the free corridor beside its lane (the wider side), level with the moving edge of the gap
  flPillU(g, i) {
    const ln = g.lanes[i], cols = g.lanes.filter((o) => !o.inline && o !== ln), rl = cols.filter((o) => o.x0 >= ln.x1), ll = cols.filter((o) => o.x1 <= ln.x0);
    // a corridor between two lanes beats the one against a wall (a wall's top edge would run under the handle)
    const right = Math.min.apply(0, rl.map((o) => o.x0).concat([g.W])) - ln.x1, left = ln.x0 - Math.max.apply(0, ll.map((o) => o.x1).concat([0]));
    const rs = right - (rl.length ? 0 : 70), ls = left - (ll.length ? 0 : 70);
    return rs >= ls ? ln.x1 + Math.max(40, Math.min(right, 200)) / 2 : ln.x0 - Math.max(40, Math.min(left, 200)) / 2;
  },
  // can the room be made 4 m wider without touching the room beside it? (tried on a copy of the document)
  flCanWider(r) { const s = this.flSize(r), ops = [{ op: 'set_room_size', room: r.id, w: s.W, l: s.L }, { op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true, push: true }]; return !this.E.applyOps(this.M(), ops).problems.length; },
  flPillV(edge, gap) { return edge - Math.min(gap / 2, 60); },
  flGapStart(ev, el) {
    const lane = +el.getAttribute('data-lane'), cont = el.getAttribute('data-cont') === '1', run = +el.getAttribute('data-run'), g = this.flGeom(), rm = this.flRm(); if (!g || !rm) return;
    const L = this.flLane(g, lane), ru = cont ? null : L.runs[run]; if (!cont && !ru) return;
    const gap0 = cont ? L.cont.gap : (ru.gap != null ? ru.gap : 0), x0 = ev.clientX, y0 = ev.clientY;
    // the handle stays under the pointer: the gap edge is found on the floor from where the pointer is
    const uP = this.flPillU(g, lane), edge0 = cont ? L.end + gap0 : ru.v0, a0 = this.flPillV(edge0, gap0), bb = this.flEl.getBoundingClientRect();
    const A = (v) => this.flScr(rm, uP, v), p0 = A(a0), off = { x: x0 - bb.left - p0.x, y: y0 - bb.top - p0.y };
    const solve = (cx, cy) => { let v = a0; const tx = cx - bb.left - off.x, ty = cy - bb.top - off.y; for (let k = 0; k < 5; k++) { const p = A(v), q = A(v + 100), dx = q.x - p.x, dy = q.y - p.y, n2 = dx * dx + dy * dy || 1; v += ((tx - p.x) * dx + (ty - p.y) * dy) / n2 * 100; } return v - a0; };
    // a walkway that goes across more lanes is one walkway: it gets wider in all of them
    const also = cont ? [] : g.lanes.map((q, k) => { const o = k !== lane && !q.inline ? this.flLane(g, k) : null; if (!o) return null; const j = o.runs.findIndex((u) => u.gap > 0 && Math.abs(u.gap - gap0) < 1 && Math.abs(u.v0 - ru.v0) < 5); return j > 0 ? { lane: k, run: j } : null; }).filter(Boolean);
    const ge = { lane: lane, run: run, cont: cont, cm: gap0, txt: null, stamp: Date.now(), also: also };
    ev.preventDefault();
    let moved = false, last = gap0;
    this.FL.gapEdit = null;
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      moved = true;
      const cm = Math.max(0, Math.round((gap0 + solve(e.clientX, e.clientY)) / 10) * 10);
      if (cm === last) return; last = cm;
      this.FL.gap = { lane: lane, run: run, cont: cont, cm: cm };
      this.flSetGap(ge, cm, false);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true);
      const F = this.FL;
      if (!moved) { F.gap = null; this.flBump(); return; }
      F.gap = null;
      if (!cont && last < 40) { this.flSetGap(ge, last, true); this.flMsg('Joined: no walkway'); }
      this.flBump();
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
  },
  // ----- one white dot changes a size, whatever it belongs to: a wall of the room, a walkway, a pen, a path. It is the dot a path has on its points -----
  // it lies on the edge that moves; over it the pointer is an arrow the way it goes (d: a metre along that way, on the screen)
  flGripCur(d) { const a = ((Math.atan2(d.y, d.x) * 180 / Math.PI) % 180 + 180) % 180; return a < 22.5 || a >= 157.5 ? 'ew-resize' : a < 67.5 ? 'nwse-resize' : a < 112.5 ? 'ns-resize' : 'nesw-resize'; },
  flGripH(attr, p, d, live, aria) {
    return '<div ' + attr + ' data-rsv="1" role="button" aria-label="' + aria + '" style="position:absolute; left:' + Math.round(p.x - 22) + 'px; top:' + Math.round(p.y - 22) + 'px; width:44px; height:44px; display:flex; align-items:center; justify-content:center; cursor:' + this.flGripCur(d) + '; pointer-events:auto; touch-action:none"><span style="width:' + (live ? 22 : 18) + 'px; height:' + (live ? 22 : 18) + 'px; box-sizing:border-box; border-radius:11px; background:#fff; border:' + (live ? 5 : 4) + 'px solid #1F5D3E; box-shadow:0 0 0 1.5px #fff, 0 2px 8px rgba(17,21,17,.35)"></span></div>';
  },
  // pulls a grip: at(x) is where the edge lies on the page when it has moved x metres; set(x) is told how far it is
  flEdgePull(ev, at, set, done) {
    ev.preventDefault(); ev.stopPropagation(); if (this.stopOrbit) this.stopOrbit(); this.tw = null; { const f = document.activeElement; if (f && f.tagName === 'INPUT') f.blur(); } // (a field that is being typed in would keep its old number while the dot is pulled)
    const x0 = ev.clientX, y0 = ev.clientY, p0 = at(0), off = { x: x0 - p0.x, y: y0 - p0.y }, q1 = at(1), cur = this.flGripCur({ x: q1.x - p0.x, y: q1.y - p0.y }), doors0 = this.flDrawn() ? this.E.doorSites(this.M()) : null; let moved = false, v = 0; this.flPulling = true;
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return; if (!moved) { moved = true; this.shield(cur); }
      let w = v; for (let k = 0; k < 6; k++) { const p = at(w), q = at(w + 1), dx = q.x - p.x, dy = q.y - p.y; w += Math.max(-20, Math.min(20, ((e.clientX - off.x - p.x) * dx + (e.clientY - off.y - p.y) * dy) / (dx * dx + dy * dy || 1))); }
      v = w; set(w);
    };
    const up = () => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); this.unshield(); this.flNoPick = performance.now(); this.flLaneT = performance.now(); this.flPulling = false;
      // (what follows from the pull, such as a path that goes along, is part of the same step back)
      const top = this.hist && this.hist.past[this.hist.past.length - 1]; if (moved && top && String(top.key).indexOf('fl:') === 0 && this.pathDoc && this.pathDoc().length) this.say(top.label, top.key); const own = done(moved); if (moved && doors0 && own !== true) this.pathsMoved(doors0); };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  },
  // the end of the picked row of pens: pulled out it has more pens, pushed in fewer
  flPensK() { const F = this.FL, s = F.sel, L = s && this.flLane(this.flGeom(), s.lane), k = !L || L.row ? null : s.run != null ? s.run : L.runs.length === 1 ? 0 : null, ru = k != null && L.runs[k]; return ru && !ru.space && !ru.like && ru.n > 0 ? { i: s.lane, k: k, L: L, ru: ru } : null; },
  flPensY(ru) { let hh = 90; try { const ty = this.M().types.find((x) => x.id === ru.type); hh = (ty && PEN_KIT.specForType(ty).wallH) || 90; } catch (e) { /* the usual height */ } return (0.1 + hh / 100) * Math.min(1, this.flDtK || 0); },
  flPensU(q, t) { const c = q.L.um, h = (q.L.u1 - q.L.u0) / 2; return c + h * (2 * t - 1); },
  flPensStart(ev) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), q = this.flPensK(); if (!r || !rm || !q) return; const T = this.T, st = this.flStep(q.ru.type), y = this.flPensY(q.ru), len = q.ru.v1 - q.ru.v0, one = len / q.ru.n, a = this.flPt(rm, q.L.um, q.ru.v1, y).clone(), b = this.flPt(rm, q.L.um, q.ru.v1 + 100, y).clone(), key = 'fl:n:' + q.i + ':' + q.k + ':pull' + Date.now(), bb = this.flEl.getBoundingClientRect(), past = () => ((this.Dv().room[r.id] || {}).pens || []).filter((p) => p.outside).length, past0 = past();
    let n = q.ru.n, top = 300, any = false; const set = (v) => { const res = this.flop({ op: 'set_run', room: r.id, lane: q.i, run: q.k, n: v }, 'Change how many pens', key); if (res.slid) [a, b].forEach((p) => { p.x += res.slid.x / 100; p.z += res.slid.z / 100; }); return !res.problems.length; };
    this.flEdgePull(ev, (x) => { const p = this.flS(new T.Vector3(a.x + (b.x - a.x) * x, a.y, a.z + (b.z - a.z) * x)); return { x: p.x + bb.left, y: p.y + bb.top }; }, (x) => {
      let v = Math.min(top, Math.max(st, Math.round((len + x * 100) / one / st) * st)); if (v === n) return; if (!any) { any = true; if (F.sel.run !== q.k) F.sel = { lane: q.i, run: q.k }; } F.pull = 'pens'; F.rnTxt = null;
      // (a room with a size of its own: the row ends at its wall)
      const was = n; if (!set(v)) { set(was); return; } while (v > was && past() > past0 && v - st >= st) { v -= st; top = v; set(v); } n = v; this.flBump();
    }, () => { F.pull = ''; this.flBump(); if (any) this.reframe(450, 'fit'); });
  },
  // the front of the picked pens (or their back, when that is what gives way): pulled out they get deeper. Found by trying it on a copy
  flDeepEdge(q) {
    const r = this.flRoom(), g = this.flGeom(), ru = q.ru; if (!r || !g || q.L.row || this.flStep(ru.type) === 2) return null;
    if (this.FL.pull === 'deep' && this.flDpV) { const o = this.flDpV, p = this.Dv().room[r.id].pens.find((x) => x.lane === q.i && x.run === q.k); return p ? { u: p.u + o.sg * ru.d / 2, sg: o.sg, d: ru.d, front: o.front } : o; } const key = JSON.stringify(r) + q.i + ':' + q.k; if (this.flDpK === key) return this.flDpV; this.flDpK = key; let e = null;
    try {
      const M = this.M(), t = M.types.find((x) => x.id === ru.type), base = PEN_KIT.baseOf(t), D = this.Dv().room[r.id], ps = D.pens.filter((p) => p.lane === q.i && p.run === q.k), f = ps[0] && ps[0].front[0], fx = this.flEdFitAx(JSON.parse(JSON.stringify(t.parts || PEN_KIT.partsOfSpec(PEN_KIT.specForType(t)))));
      if (f && ps.every((p) => p.front[0] === f) && !(fx.l && base !== 'gest' && base !== 'free')) {
        const d = JSON.parse(JSON.stringify(M)), res = this.E.applyOps(d, [{ op: 'set_pen_size', room: r.id, lane: q.i, run: q.k, w: t.w, l: t.l + 50, push: true }].concat(this.E.roomOpen(r) ? [] : [{ op: 'fit_walkways', room: r.id, out: true, soft: true }]), { mutate: true });
        if (!res.problems.length) {
          const D2 = this.E.derive(d).room[r.id], p2 = D2 && D2.pens.find((p) => p.code === ps[0].code), at = (D0, p, dp, s) => p.u + s * f * dp / 2;
          if (p2) { const r2 = d.rooms.find((x) => x.id === r.id), g2 = this.E.roomGeom(r2, this.E.typesMap(d)), w = (rr, gg, u, v) => this.E.worldAt(rr, gg, u, v), move = (s) => { const a = w(r, g, at(D, ps[0], ru.d, s), ps[0].v), b = w(r2, g2, at(D2, p2, ru.d + 50, s), p2.v); return Math.hypot(b.x - a.x, b.z - a.z); }, s = move(1) >= move(-1) ? 1 : -1; e = { u: ps[0].u + s * f * ru.d / 2, sg: s * f, d: ru.d, front: s > 0 }; }
        }
      }
    } catch (x) { console.error(x); }
    this.flDpV = e; return e;
  },
  flDeepStart(ev) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), q = this.flPensK(), e = q && this.flDeepEdge(q); if (!r || !rm || !e) return; const letGo = this.flHoldBase(r);
    const T = this.T, y = this.flPensY(q.ru), v = (q.ru.v0 + q.ru.v1) / 2, a = this.flPt(rm, e.u, v, y).clone(), b = this.flPt(rm, e.u + e.sg * 100, v, y).clone(), bb = this.flEl.getBoundingClientRect(), M = this.M(), R0 = M.rooms.map((x) => JSON.stringify(x)), T0 = JSON.stringify(M.types), key = 'fl:deep:' + Date.now(); let last = q.ru.d, any = false;
    const put = () => { const ids = []; M.rooms.forEach((x, i) => { if (JSON.stringify(x) === R0[i]) return; ids.push(x.id); Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, JSON.parse(R0[i])); }); M.types.splice(0, M.types.length, ...JSON.parse(T0)); return ids; };
    this.flEdgePull(ev, (x) => { const p = this.flS(new T.Vector3(a.x + (b.x - a.x) * x, a.y, a.z + (b.z - a.z) * x)); return { x: p.x + bb.left, y: p.y + bb.top }; }, (x) => {
      const cm = Math.max(120, Math.round((e.d + x * 100) / 10) * 10); if (cm === last) return; last = cm; any = true; F.pull = 'deep'; const ids = put(); F.sel = { lane: q.i, run: q.k };
      this.flPenSize(q.k, 'l', cm, key); this.sync([...new Set(ids.concat(M.rooms.filter((z, i) => JSON.stringify(z) !== R0[i]).map((z) => z.id), [r.id]))]); this.dirty = true; this.flBump();
    }, () => { F.pull = ''; if (!any) letGo(); this.flBump(); if (any) this.reframe(450, 'fit'); });
  },
  // the walls of the room as they lie on the farm: the two ends of each, and the way it goes when it is pulled out
  flWallEnds(s) { const f = this.fp(this.flRoom()), x = s[0] === 'x', c = f[s]; return { a: x ? [c, f.z0] : [f.x0, c], b: x ? [c, f.z1] : [f.x1, c], out: x ? [s === 'x0' ? -1 : 1, 0] : [0, s === 'z0' ? -1 : 1] }; },
  // a point of the open room on the screen, on top of its walls (y: metres under that)
  flWallScr(x, z, y) { const c = this.renderer.domElement, b = c.getBoundingClientRect(), v = this.wallV || (this.wallV = new this.T.Vector3()), Y = this.Y; v.set(x + this.off.x, Y.YF + Y.WC - (y || 0), z + this.off.z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * b.width + b.left, y: (-v.y * 0.5 + 0.5) * b.height + b.top }; },
  // where along a wall its grip lies: near the middle, in the free part of the screen, never on a door
  flWallGrip(s) {
    const w = this.flWallEnds(s), len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), bb = this.flEl.getBoundingClientRect(), r0 = this.flRoom(), rm0 = this.flRm(), ds = [].concat(...this.flGeom().doors.map((x, i) => { const p = this.flDoorXZ(rm0, i); if (!p) return []; const a = this.flWallScr(p.x / 100, p.z / 100), f = this.fp(r0), out = [['x0', p.x / 100 - f.x0, -1, 0], ['x1', f.x1 - p.x / 100, 1, 0], ['z0', p.z / 100 - f.z0, 0, -1], ['z1', f.z1 - p.z / 100, 0, 1]].sort((m, n) => m[1] - n[1])[0], b = this.flWallScr(p.x / 100 + out[2] * 3, p.z / 100 + out[3] * 3); return [[a.x - bb.left, a.y - bb.top, 40, 30], [b.x - bb.left, b.y - bb.top, 76, 36]]; })); let best = null;
    for (const t of [0.5, 0.36, 0.64, 0.22, 0.78, 0.1, 0.9]) { const p = this.flWallScr(w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t), q = this.flWallScr(w.a[0] + (w.b[0] - w.a[0]) * t + w.out[0], w.a[1] + (w.b[1] - w.a[1]) * t + w.out[1]), x = p.x - bb.left, y = p.y - bb.top, o = { x: x, y: y, d: { x: q.x - p.x, y: q.y - p.y }, t: t, len: len }; if (x < 30 || y < 100 || x > bb.width - (this.FL.pk || this.FL.sel ? 384 : 30) || y > bb.height - 30) continue; if (ds.some((e) => Math.abs(e[0] - x) < e[2] && Math.abs(e[1] - y) < e[3])) { best = best || o; continue; } return o; }
    return best;
  },
  // the wall under the pointer (not where a door is in it)
  flWallAt(e) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r || !r.at || !rm || (r.rot || 0) % 90 || (r.outline && r.outline.length && r.outline.length !== 4)) return null;
    if ((F.sel && (F.pick || F.xw)) || F.add || F.ed || F.np || F.drag || F.gd || F.choice || F.count || (F.pk && (F.pk.dup || !/^(room|walk|door)$/.test(F.pk.k)))) return null;
    let best = null; ['x0', 'x1', 'z0', 'z1'].forEach((s) => { const w = this.flWallEnds(s), a = this.flWallScr(w.a[0], w.a[1]), b = this.flWallScr(w.b[0], w.b[1]), dx = b.x - a.x, dy = b.y - a.y, n2 = dx * dx + dy * dy || 1, t = ((e.clientX - a.x) * dx + (e.clientY - a.y) * dy) / n2; if (t < 0.02 || t > 0.98) return; let d = Math.hypot(e.clientX - a.x - dx * t, e.clientY - a.y - dy * t); const f = this.flWallScr(w.a[0], w.a[1], this.Y.WC), h = Math.hypot(f.x - a.x, f.y - a.y); /* (its face counts too, down to the floor) */ if (h > 1) { const k = ((e.clientX - a.x) * dy - (e.clientY - a.y) * dx) / ((f.x - a.x) * dy - (f.y - a.y) * dx || 1); if (k > 0 && k < 1) d = 0; } if (d < (F.sel ? 6 : 9) && (!best || d < best.d)) best = { s: s, d: d }; });
    if (!best) return null; const sp = this.flDoorSpot(e, rm, 0, null); if (sp && (rm.gm.doors || []).some((x) => x.wall === sp.wall && Math.abs(x.offset * 100 - sp.offset) < (x.w || 1.6) * 50 + 40)) return null;
    const w = this.flWallEnds(best.s), a = this.flWallScr(w.a[0], w.a[1]), q = this.flWallScr(w.a[0] + w.out[0], w.a[1] + w.out[1]); return { s: best.s, cur: this.flGripCur({ x: q.x - a.x, y: q.y - a.y }) };
  },
  // a dot that is only clicked, not pulled, changes nothing: what was fixed for the pull (the size of the room, the place of its door) is let go again
  flHoldBase(r) { const F = this.FL, was = JSON.stringify(r), b0 = F.based; if (F.based !== r.id) { F.based = r.id; this.flEnsureBase(); } return () => { if (JSON.stringify(r) === was) return; Object.keys(r).forEach((k) => delete r[k]); Object.assign(r, JSON.parse(was)); F.based = b0; this.sync([r.id]); this.dirty = true; }; },
  // a wall is pulled: only that wall moves. It stops where the pens would no longer fit, and a room in its way makes way
  flWallStart(ev, s) {
    const F = this.FL, r = this.flRoom(), g0 = this.flGeom(); if (!r || !g0) return; const letGo = this.flHoldBase(r); let did = false;
    const w = this.flWallEnds(s), a = w.a, o = w.out, m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], sz = this.flSize(r), ax = (s[0] === 'x') !== (Math.round((r.rot || 0) / 90) % 2 !== 0) ? 'w' : 'l', M = this.M(), snap = M.rooms.map((q) => JSON.stringify(q)), key = 'fl:wall:' + r.id + ':' + Date.now(); let last = 0; void a;
    const put = () => { const ch = []; M.rooms.forEach((q, i) => { if (JSON.stringify(q) === snap[i]) return; ch.push(q.id); Object.keys(q).forEach((k) => delete q[k]); Object.assign(q, JSON.parse(snap[i])); }); return ch; };
    const past = () => ((this.Dv().room[r.id] || {}).pens || []).filter((p) => p.outside).length, past0 = past();
    const go = (cm) => { const ch = put(); if (!cm) { this.bump(); return ch; } const res = this.flRaw({ op: 'set_room_size', room: r.id, w: sz.W + (ax === 'w' ? cm : 0), l: sz.L + (ax === 'l' ? cm : 0), side: s, clear: true, push: true }); return res.problems.length || past() > past0 ? null : ch; };
    this.flEdgePull(ev, (x) => this.flWallScr(m[0] + o[0] * x, m[1] + o[1] * x), (x) => {
      let cm = Math.round(x * 10) * 10; cm = Math.max(cm, 60 - (ax === 'w' ? sz.W : sz.L)); if (cm === last) return; did = true;
      this.say('Change the room size', key); let ok = go(cm), lo = last, hi = cm; if (!ok) { while (Math.abs(hi - lo) > 10) { const c = Math.round((lo + hi) / 20) * 10; if (c === lo || c === hi) break; if (go(c)) lo = c; else hi = c; } cm = lo; ok = go(cm) || []; }
      last = cm; F.pull = 'wall:' + s; const ids = new Set(ok); M.rooms.forEach((q, i) => { if (JSON.stringify(q) !== snap[i]) ids.add(q.id); }); ids.add(r.id); this.sync([...ids]); this.dirty = true; this.flBump();
    }, (moved) => { F.pull = ''; if (!did) letGo(); if (moved && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); if (!moved && !(F.pk && F.pk.k === 'room')) { F.rmIn = null; this.flPick({ k: 'room' }); } this.flBump(); /* (a wall that went under the bar or off the screen comes back into sight) */ if (moved && !this.flAllIn()) this.reframe(450, 'fit'); });
  },
  // the edge of a walkway that moves when its width changes: found by trying it on a copy (a lane, the lane beside it, or the wall)
  flWalkEdge(pk) {
    const r = this.flRoom(), g = this.flGeom(), w = pk && pk.k === 'walk' && pk.run == null && this.flWalkOf(g, pk); if (!w || pk.lane >= g.lanes.length) return null;
    const key = JSON.stringify(r) + JSON.stringify(pk); if (this.flWeK === key) return this.flWeV; this.flWeK = key; const sd = pk.side, h = sd === 'left' || sd === 'right', q = w.q; let e = null;
    try { const d = JSON.parse(JSON.stringify(this.M())), res = this.E.applyOps(d, [].concat(this.flWalkOp(g, pk, w.cm + 20)).map((o) => Object.assign({ push: true }, o)), { mutate: true }); /* (the rooms beside it make way, as they do when it is pulled) */ if (!res.problems.length) { const g2 = this.E.roomGeom(d.rooms.find((x) => x.id === r.id), this.E.typesMap(d)), A = g.lanes[pk.lane], B = g2.lanes[pk.lane], dd = h ? B.x0 - A.x0 : (B.voff || 0) + g2.v0 - (A.voff || 0) - g.v0, mine = Math.abs(dd) > 2, sg = mine ? Math.sign(dd) : sd === 'left' || sd === 'front' ? -1 : 1, near = { left: q[1], right: q[0], front: q[3], back: q[2] }[sd], far = { left: q[0], right: q[1], front: q[2], back: q[3] }[sd]; e = { h: h, at: mine ? near : far, sg: sg, m: h ? [q[2], q[3]] : [q[0], q[1]] }; } } catch (x) { console.error(x); }
    this.flWeV = e; return e;
  },
  flWalkEdgeP(e, x, t) { const rm = this.flRm(), c = e.m[0] + (e.m[1] - e.m[0]) * (t == null ? 0.5 : t), v = e.at + e.sg * x * 100; return e.h ? this.flScr(rm, v, c) : this.flScr(rm, c, v); },
  flWalkStart(ev) {
    const F = this.FL, pk = F.pk, e = this.flWalkEdge(pk), w = e && this.flWalkOf(this.flGeom(), pk); if (!w) return; const bb = this.flEl.getBoundingClientRect(), e0 = Object.assign({}, e), r = this.flRoom(), s0 = this.flSize(r), max = this.flWalkMax(pk, w.cm); let last = w.cm, want = w.cm;
    this.flEdgePull(ev, (x) => { const p = this.flWalkEdgeP(e0, x); return { x: p.x + bb.left, y: p.y + bb.top }; }, (x) => { want = Math.max(40, Math.round((w.cm + x * 100) / 10) * 10); const cm = Math.min(max, want); if (cm === last) return; last = cm; F.pull = 'walk'; F.pk = pk; this.flWalkSet(cm); }, () => {
      F.pull = ''; this.flBump(); if (want < max + 20) return;
      // (it was pulled further than the room has space: the room can be made wider for it)
      const h = e0.h, more = (h ? s0.W : s0.L) + want - max, ch = (a) => String(Math.round(a / 10) / 10) + ' m'; this.flMsg('The room is ' + ch(h ? s0.W : s0.L) + (h ? ' wide' : ' long'), true); F.msgAct = { tx: 'Make it ' + ch(more), go: () => { F.pk = pk; this.flWalkSet(want); } }; this.flBump();
    });
  },
  // a room with a set size keeps it while a walkway is pulled: how wide the walkway gets on a copy, and the widest it can get without a bigger room
  flWalkTry(pk, cm) { const r = this.flRoom(), d = JSON.parse(JSON.stringify(this.M())); this.E.applyOps(d, [].concat(this.flWalkOp(this.flGeom(), pk, cm)).map((o) => Object.assign({ push: true }, o)), { mutate: true }); const w = this.flWalkOf(this.E.roomGeom(d.rooms.find((x) => x.id === r.id), this.E.typesMap(d)), pk, true); return w ? w.cm : 0; },
  flWalkMax(pk, cm) {
    const r = this.flRoom(); if (pk.run != null || this.E.roomOpen(r) || !(r.outline && r.outline.length === 4)) return 1e9; const ok = (c) => { try { return this.flWalkTry(pk, c) >= c - 5; } catch (x) { return false; } };
    let lo = cm, hi = cm + 1600; if (ok(hi)) return hi; while (hi - lo > 10) { const c = Math.round((lo + hi) / 20) * 10; if (c === lo || c === hi) break; if (ok(c)) lo = c; else hi = c; } return lo;
  },
  // a lane's letter (and, once it is picked, its pens, when they are all of one group: a group of many goes along its lane): pressed and dragged it moves the lane, sideways or along the room; just clicked it picks the lane (the hit area is wider than the circle)
  flLaneDown(e) {
    if (!this.flowOn() || e.button !== 0 || (this.FL && (this.FL.ed || this.FL.add === 'door' || this.FL.add === 'dev'))) return; // (in the pen editor the room's letters are out of sight: they take no press)
    if (this.flEl && this.flEl.contains(e.target)) return;
    // (only a press on the map or on a name on it: the zoom buttons may lie over a letter)
    if (e.target !== (this.renderer && this.renderer.domElement) && !(this.labelsEl && this.labelsEl.contains(e.target))) return;
    const u = this.ui(), px = e.clientX, py = e.clientY; let L = null, bd = 1e9;
    this.labels.forEach((x) => { if (x.kind !== 'lane' || !x.el || x.roomId !== u.roomId || x.isEnd || x.el.style.display === 'none') return; const b = x.el.getBoundingClientRect(); if (!b.width) return; if (px >= b.left - 24 && px <= b.right + 24 && py >= b.top - 24 && py <= b.bottom + 24) { const d = Math.hypot(px - (b.left + b.right) / 2, py - (b.top + b.bottom) / 2); if (d < bd) { bd = d; L = x; } } });
    if (!L && this.FL && this.FL.sel && !this.FL.pick && !this.FL.add && e.target === (this.renderer && this.renderer.domElement)) {
      const g1 = this.flGeom(), r1 = this.flRm(), L1 = g1 && r1 && this.flLane(g1, this.FL.sel.lane), b1 = this.flEl && this.flEl.getBoundingClientRect();
      if (L1 && !L1.row && L1.runs.length < 2 && b1) { const P = this.flBand(r1, g1, L1, L1.s, Math.max(L1.end, L1.s + 300), 18); let inn = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const A = P[a], B = P[b], x = px - b1.left, y = py - b1.top; if ((A.y > y) !== (B.y > y) && x < (B.x - A.x) * (y - A.y) / (B.y - A.y) + A.x) inn = !inn; } if (inn) { L = { lane: this.FL.sel.lane }; bd = 0; } }
    }
    let pen0 = null;
    if (!L && this.FL && !this.FL.pick && !this.FL.add && !this.FL.np && !this.FL.count && !e.altKey && e.target === (this.renderer && this.renderer.domElement)) {
      const p = this.flPenHit(e), g1 = p && p.end == null && this.flGeom(), L1 = g1 && !(this.FL.sel && this.FL.sel.lane === p.lane) && this.flLane(g1, p.lane); if (L1 && L1.runs.length === 1 && this.flPullable(L1)) { L = { lane: p.lane }; bd = 0; pen0 = p; }
    }
    if (!L) return;
    // the wide hit area round a letter never takes a click that is on a pen (or its number): that picks the pen's run
    if (bd > 20) { const rm0 = this.flRm(), r0 = this.flRoom(), dv0 = r0 && this.Dv().room[r0.id], bb = this.flEl.getBoundingClientRect(); if (rm0 && dv0 && (dv0.pens || []).some((p) => { if (p.lane == null || p.shape != null) return false; const q = this.flScr(rm0, p.u, p.v, 0.4); return Math.hypot(q.x + bb.left - px, q.y + bb.top - py) < 17; })) return; }
    e.stopPropagation();
    const F = this.FL, g = this.flGeom(), rm = this.flRm(); if (!g || !rm) return;
    const Ln = this.flLane(g, L.lane); if (!Ln) return;
    const sc = this.flScale(rm, Ln.um, Ln.s), ax = { x: sc.ux / 100, y: sc.uy / 100 }, n2 = ax.x * ax.x + ax.y * ax.y;
    const at0 = this.uvAt({ clientX: e.clientX, clientY: e.clientY }, rm);
    // along the room: as far as there is ground before and behind it
    const w0 = this.flWalks(g, L.lane), f0 = w0.find((x) => x.side === 'front'), b0 = w0.find((x) => x.side === 'back'), det = sc.ux * sc.vy - sc.uy * sc.vx, can = !g.lanes[L.lane].inline && f0 && b0 && Math.abs(det) > 1; let along = 0, lock = '';
    const x0 = e.clientX, y0 = e.clientY; let moved = false, fresh = false, applied = 0, key = 'fl:mv:' + L.lane + ':' + Date.now();
    const r = this.flRoom(), laneI = L.lane;
    const near = () => { const g2 = this.flGeom(), me = g2.lanes[laneI], col = me.inline ? g2.lanes[me.root] : me, cs = g2.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cs.indexOf(col); const l = cs[p - 1], rr = cs[p + 1]; return { left: l ? Math.round(col.x0 - l.x1) : null, leftName: l ? l.name : '', right: rr ? Math.round(rr.x0 - col.x1) : null, rightName: rr ? rr.name : '' }; };
    const mv = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!moved) { moved = true; this.shield('grabbing'); if (!(F.sel && F.sel.lane === laneI)) { fresh = true; this.flPickQuiet({ lane: laneI, run: pen0 ? pen0.run : null }); } }
      const px = ev.clientX - x0, py = ev.clientY - y0; let by = Math.round(((px * ax.x + py * ax.y) / (n2 || 1)) / 10) * 10, al = 0;
      if (can) {
        // it keeps to the way it set off in, until it is taken a metre the other way too
        const at1 = this.uvAt(ev, rm); let du = 100 * (px * sc.vy - py * sc.vx) / det, dv = 100 * (py * sc.ux - px * sc.uy) / det;
        // (measured on the floor itself: a metre at the far end is fewer pixels than one near by)
        if (at0 && at1) { du = 100 * (at1[0] - at0[0]); dv = (rm.gm.vflip ? -100 : 100) * (at1[1] - at0[1]); }
        if (!lock) lock = Math.abs(du) >= Math.abs(dv) ? 'u' : 'v'; if (Math.abs(lock === 'u' ? dv : du) > 100) lock = 'uv';
        by = lock === 'v' ? 0 : Math.round(du / 10) * 10; al = lock === 'u' ? 0 : Math.max(-f0.cm, Math.min(b0.cm, Math.round(dv / 10) * 10));
      }
      const d = by - applied;
      if (!d && al === along) return;
      if (!this.FL.based) { this.FL.based = r.id; this.flEnsureBase(); }
      this.say('Move lane ' + g.lanes[laneI].name, key);
      if (d) { const res = this.flRaw({ op: 'move_lane', room: r.id, lane: laneI, by: d }); if (!res.problems.length && res.info) applied += res.info.by; /* (else it is against a wall: it stays where it is) */ }
      if (al !== along && !this.flRaw({ op: 'set_walkway', room: r.id, lane: laneI, side: 'front', to: f0.cm + al }).problems.length) along = al;
      this.sync([r.id]);
      F.mv = Object.assign({ lane: laneI }, near()); this.flSig = ''; this.dirty = true; this.flBump();
    };
    const up = () => {
      document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true);
      this.flNoPick = performance.now(); this.flLaneT = performance.now();
      F.mv = null; if (moved) this.unshield();
      if (!moved) { if (!(F.sel && F.sel.lane === laneI)) this.flSelect({ lane: laneI, run: pen0 ? pen0.run : null }); else { const p = bd ? null : this.flPenHit(e); if (p && p.lane === laneI) this.flPenClick(p); } } else { this.flBump(); if (fresh) this.reframe(650, 'sel'); }
    };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true);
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
  flowTick() {
    if (!this.flEnsure()) return;
    if (!this.FL) this.FL = this.flNew();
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
    this.flSig = sig; el.style.display = ''; this.dirty = true; // (one more picture: the names make way for the cards as they are now)
    const ae = document.activeElement, keep = ae && el.contains(ae) && ae.getAttribute && ae.getAttribute('data-fl-in') ? { k: ae.getAttribute('data-fl-in'), v: ae.value, s: ae.selectionStart, e: ae.selectionEnd, auto: ae._auto, again: ae._again } : null;
    const sc0 = el.querySelector('[data-scroll]'), sTop = sc0 ? sc0.scrollTop : (this.flScrollTop || 0), sKey = sc0 ? sc0.getAttribute('data-scroll') : '';
    if (F.hold && F.hold.kind === 'drag' && !F.drag) F.drag = { pre: PEN_KIT.PRESETS.find((p) => p.id === F.hold.pre), x: this.W * 0.4, y: this.H * 0.5, x0: 0, y0: 0, on: true, over: null };
    this.flUnderS = ''; const html = this.flHtml(); this.flUnder(this.flUnderS);
    this.flRebuilding = true; this.flPatch(el, html); this.flRebuilding = false;
    // the card's scroll stays put while it is the same card (a count changed, a group added); another card opens at its top
    const sc1 = el.querySelector('[data-scroll]'); if (sc1) { const k1 = sc1.getAttribute('data-scroll'); if (sKey === 'e' && k1 !== 'e') this.flListTop = sTop; if (k1 === sKey) { if (sc1.scrollTop !== sTop) sc1.scrollTop = sTop; } else if (k1 === 'e' && /^e./.test(sKey)) sc1.scrollTop = this.flListTop || 0; /* (Back from a part: the pen's list of parts as it was left) */ if (!sc1._sc) { sc1._sc = true; sc1.addEventListener('scroll', () => { this.flScrollTop = sc1.scrollTop; }); } }
    if (F.hold && F.hold.kind === 'drag' && F.tg.length) { const t = F.tg[0], c = t.poly ? this.flBBox(t.poly) : null, cx = c ? (c.x0 + c.x1) / 2 : t.x, cy = c ? (c.y0 + c.y1) / 2 : t.y, b0 = el.getBoundingClientRect(); F.drag.x = cx + b0.left; F.drag.y = cy + b0.top; el.querySelectorAll('[data-tgt]').forEach((n) => this.flHot(n, n.getAttribute('data-tgt') === t.key)); }
    if (F.focusReq) {
      const ta = this.flTa;       const i = el.querySelector('[data-fl-in="' + F.focusReq + '"]');
      if (i) { this.flRestoring = true; i.focus(); i.select(); i._auto = true; this.flRestoring = false; const q = F.focusReq, v0 = i.value; setTimeout(() => { const j = el.querySelector('[data-fl-in="' + q + '"]'); if (j && document.activeElement === j && j.value === v0) { j.select(); } }, 30); /* (someone who types at once keeps the first letters) */ F.focusReq = '';
        if (ta && ta.s && performance.now() < ta.until) { i._auto = false; i.value = ta.s; i.dispatchEvent(new Event('input', { bubbles: true })); try { i.setSelectionRange(ta.s.length, ta.s.length); } catch (x) { /* a number field has none */ } } this.flTa = null; }
    } else if (keep) {
      const i = el.querySelector('[data-fl-in="' + keep.k + '"]');
      if (i) { this.flRestoring = true; i.focus(); i.value = keep.v; try { i.setSelectionRange(keep.s, keep.e); } catch (x) { /* ignore */ } i._auto = !!keep.auto; i._again = !!keep.again; this.flRestoring = false; }
    }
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
    const ink = '#20291F', mut = '#6B7566', line = '#E3E6DD', tint = '#F3F4EF', hl = '#6F8F78';
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const btn = (a, inner, o) => '<button type="button" data-fl="' + a + '"' + (o && o.aria ? ' aria-label="' + o.aria + '"' : '') + (o && o.keep ? ' data-keep="1" tabindex="-1" onmousedown="event.preventDefault()"' : '') + ' style="pointer-events:auto; display:inline-flex; align-items:center; justify-content:' + ((o && o.just) || 'center') + '; gap:7px; height:' + ((o && o.h) || 44) + 'px; min-width:' + ((o && o.w) || 44) + 'px; padding:' + ((o && o.pad) || '0 12px') + '; border:0; border-radius:12px; background:' + ((o && o.bg) || 'transparent') + '; color:' + ((o && o.color) || ink) + '; font:inherit; font-size:14px; font-weight:' + ((o && o.fw) || 500) + '; cursor:pointer; white-space:nowrap">' + inner + '</button>';
    const ico = (d, s) => '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const card = (st, inner) => '<div data-rsv="1" style="position:absolute; pointer-events:auto; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); ' + st + '">' + inner + '</div>';
    const IC = { back: 'M15 5l-7 7 7 7', copy: 'M9 9h11v11H9z M5 15H4V4h11v1', undo: 'M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13', plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14', trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', pen: 'M4 20h4L19 9l-4-4L4 16v4Z', turn: 'M4 12a8 8 0 1 0 2.4-5.7 M4 4v4.5h4.5', lane: 'M5 4v16 M19 4v16 M12 6v3 M12 11v3 M12 16v3', farm: 'M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6', size: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5', check: 'M5 12.5l4.5 4.5L19 7.5', close: 'M6 6l12 12 M18 6L6 18', grip: 'M8 9l4-4 4 4 M8 15l4 4 4-4', gripH: 'M9 8l-4 4 4 4 M15 8l4 4-4 4' };
    const hs = this.hist, canU = hs && hs.past.length, canR = hs && hs.future.length;
    const out = [], sv = [];
    const szz = this.flSize(r, g), fm = (v) => String(+(v / 100).toFixed(1)), open = this.E.roomOpen(r), sizeTxt = fm(szz.W) + ' × ' + fm(szz.L) + ' m';
    // the room's size changed by itself (more pens in a room that grows): its size in the bar lights up for a moment
    { const k = r.id + '|' + sizeTxt, now = performance.now(); if (F.szK && F.szK !== k && F.szK.split('|')[0] === r.id) F.szAt = now; F.szK = k; }
    const szGlow = F.szAt && performance.now() - F.szAt < 2400 ? '; border-radius:6px; padding:2px 6px; margin:0 -6px; animation:flSz 2.4s ease-out both; animation-delay:-' + Math.round(performance.now() - F.szAt) + 'ms' : '';
    const dockOn = false;
    const inView = (x, y, w, h) => x - w / 2 >= 16 && x + w / 2 <= WB - 8 && y - h / 2 >= 84 && y + h / 2 <= this.H - 16 && !(x - w / 2 < 304 && y + h / 2 > 752) && !(dockOn && y + h / 2 > this.H - 172);
    const obst = this.flObst(rm, g), noPens = !dv || !dv.pens.length;
    const lanesAll = this.flRows(g).map((ln, i) => this.flLane(g, i));
    // top bar, the same at every level: Back · name ✎ · size · the level's Add buttons · Undo, Redo · Done (one Back: no Farm button)
    const det = !!(F.pk && F.pk.k === 'room'), sep = '<i style="width:1px; height:24px; background:' + line + '; margin:0 6px; flex-shrink:0"></i>';
    const addB = (k, a, label) => btn(a, ico(IC.plus, 17) + label, { bg: F.add === k ? '#E4EBDD' : 'transparent', pad: '0 12px' });
    out.push(card('left:12px; right:12px; top:12px; height:60px; display:flex; align-items:center; gap:2px; padding:0 8px;',
      btn('back', ico(IC.back), { aria: 'Back', bg: tint }) +
      '<button type="button" data-fl="rsz:open" aria-label="Room details: name and size" style="pointer-events:auto; display:inline-flex; align-items:center; gap:8px; height:44px; margin-left:6px; padding:0 12px; border:0; border-radius:12px; background:' + (det ? '#E4EBDD' : 'transparent') + '; color:' + ink + '; font:inherit; cursor:pointer; white-space:nowrap"><span style="font-size:17px; font-weight:600; letter-spacing:-.01em">' + esc(r.name) + '</span><span style="display:flex; color:' + mut + '">' + ico(IC.pen, 16) + '</span><span style="font-size:14px; color:' + mut + szGlow + '">' + sizeTxt + '</span></button>' +
      sep + addB('lane', 'addlane', 'Add lane') + addB('door', 'adddoor', 'Add door') + addB('dev', 'adddev', 'Add device') + '<span style="flex:1"></span>' +
      btn('undo', ico(IC.undo), { aria: 'Undo' + (canU ? ' ' + hs.past[hs.past.length - 1].label : ''), color: canU ? ink : '#B5BCB3' }) + btn('redo', ico(IC.redo), { aria: 'Redo', color: canR ? ink : '#B5BCB3' }) +
      sep + btn('done', 'Done', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' })));
    const hintLane = F.noteLane != null && g.lanes[F.noteLane] && g.lanes[F.noteLane].empty && !F.drag && !(F.sel && F.sel.lane === F.noteLane);
    // the side panel shows only while something is picked (a lane, a group, a door, a device, the room's details) or added
    const selP = this.flPanel(r, g, lanesAll, { btn: btn, ico: ico, IC: IC, esc: esc, ink: ink, mut: mut, line: line, tint: tint });
    if (selP) out.push('<div data-rsv="1" data-panel="1" style="position:absolute; right:12px; top:84px; max-height:calc(100% - 96px); width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' + selP + '</div>');
    if (!lanesAll.length && !F.add && !(F.pk && !F.pk.fresh && F.pk.k !== 'door') && !u.ed && !this.flNoPigs(r)) { // in the middle of the floor, away from its door; a small room keeps its walls in sight: above it, or beside it when there is no space above
      const b = this.flBBox(this.flPoly(rm, 0, g.dW, 0, g.dL)), small = b.y1 - b.y0 < 190 || b.x1 - b.x0 < 300, up = small && b.y0 - 44 >= 130, by = small && !up && b.x0 >= 290, x = Math.max(150, Math.min(WB - 150, by ? b.x0 - 140 : (b.x0 + b.x1) / 2)), y = Math.max(130, Math.min((this.H || 800) - 90, up ? b.y0 - 44 : (b.y0 + b.y1) / 2));
      out.push('<div style="position:absolute; left:' + Math.round(x) + 'px; top:' + Math.round(y) + 'px; transform:translate(-50%, -50%); pointer-events:none">' + btn('addlane', ico(IC.plus, 18) + 'Add the first lane of pens', { bg: ink, color: '#fff', fw: 600, h: 52, pad: '0 22px 0 18px' }) + '</div>');
    }
    // the bottom line while adding: what to do, and Cancel (Esc too)
    const hint = (t) => '<div data-hint="1" style="position:absolute; left:312px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none; z-index:6"><div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 14px; display:flex; align-items:center; gap:14px; white-space:nowrap">' + this.gdLine('click', t) + btn('addcancel', 'Cancel', { bg: tint, pad: '0 16px' }) + '</div></div>';
    if (F.add === 'door') out.push(hint('Click a wall to put the door there'));
    if (F.add === 'dev' && F.addDev) out.push(hint(this.devServes(F.addDev) === 'pens' ? (F.addDev === 'camera' ? 'Click the lane it watches' : 'Click the lane it runs along') : this.devServes(F.addDev) === 'room' ? 'Click a wall to put it there' : 'Click where it goes'));
    if (this.labelsEl) this.labelsEl.classList.toggle('fmplace', F.add === 'door' || (F.add === 'dev' && !!F.addDev && this.devServes(F.addDev) !== 'pens'));
    // the tags on the room (pen codes, lane letters, doors, devices), in overlay pixels: a + of a spot never sits on one
    let tags = null;
    const onTag = (p) => { if (!tags) { tags = []; const bb = this.flEl.getBoundingClientRect(); this.labels.forEach((Lb) => { if (!Lb.el || !Lb.shown || Lb.roomId !== r.id || ['pen', 'lane', 'door', 'device'].indexOf(Lb.kind) < 0 || Lb.el.style.display === 'none') return; const b = Lb.el.getBoundingClientRect(); if (b.width) tags.push({ l: b.left - bb.left - 6, t: b.top - bb.top - 6, r: b.right - bb.left + 6, b: b.bottom - bb.top + 6 }); }); } return tags.some((t) => p.x + 22 > t.l && p.x - 22 < t.r && p.y + 22 > t.t && p.y - 22 < t.b); };
    const clearAlong = (u, v0, v1) => { const vm = (v0 + v1) / 2; let p = this.flScr(rm, u, vm); for (let k = 1; onTag(p) && k * 60 <= (v1 - v0) / 2 - 60; k++) { const a = this.flScr(rm, u, vm + k * 60), b = this.flScr(rm, u, vm - k * 60); if (!onTag(a)) { p = a; break; } if (!onTag(b)) { p = b; break; } } return p; };
    const dot = (x, y, a, aria, bg, sz) => '<button type="button" ' + a + ' aria-label="' + aria + '" style="position:absolute; left:' + Math.round(x - (sz || 44) / 2) + 'px; top:' + Math.round(y - (sz || 44) / 2) + 'px; width:' + (sz || 44) + 'px; height:' + (sz || 44) + 'px; border-radius:' + ((sz || 44) / 2) + 'px; border:2px dashed ' + hl + '; background:' + (bg || 'rgba(255,255,255,.9)') + '; color:#2E7D57; display:flex; align-items:center; justify-content:center; cursor:pointer; pointer-events:auto; padding:0">' + ico(IC.plus, 20) + '</button>';
    const pts = (a) => a.map((p) => Math.round(p.x) + ',' + Math.round(p.y)).join(' ');
    const strip = (poly, extra) => '<polygon points="' + pts(poly) + '" fill="rgba(255,255,255,.4)" stroke="' + hl + '" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round" ' + (extra || '') + '/>';
    F.tg = [];
    // Duplicate room: where the copies will stand, each with its name
    if (F.pk && F.pk.dup) { const bb = this.flEl.getBoundingClientRect(); this.flDupGhosts(r).forEach((q) => { const c = [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]].map((p) => { const s = this.pathScr(p[0], p[1]); return { x: s.x - bb.left, y: s.y - bb.top }; }); sv.push('<polygon points="' + pts(c) + '" fill="rgba(46,125,87,.12)" stroke="#2E7D57" stroke-width="2.5" stroke-dasharray="8 6" stroke-linejoin="round"/>');
      const m = { x: (c[0].x + c[2].x) / 2, y: (c[0].y + c[2].y) / 2 }; if (m.x > 40 && m.x < this.W - 400 && m.y > 90 && m.y < this.H - 40) out.push('<div style="position:absolute; left:' + Math.round(m.x) + 'px; top:' + Math.round(m.y) + 'px; transform:translate(-50%,-50%); height:24px; padding:0 8px; border-radius:7px; background:#1F5D3E; color:#fff; font-size:13px; font-weight:600; line-height:24px; white-space:nowrap; pointer-events:none; display:flex; align-items:center">' + this.tagSvg('', 'margin:0 4px 0 -2px') + esc(q.name) + '</div>'); }); }
    // an empty lane has a body: a dashed strip from its letter to the far wall; a lane that carries on, the next stretch
    this.flRows(g).forEach((ln, i) => {
      const L = lanesAll[i];
      if (ln.empty) sv.push(strip(this.flBand(rm, g, L, L.s, this.flLimit(g, i))));
      else if (L.cont) sv.push(strip(this.flPoly(rm, L.u0, L.u1, L.cont.v0, Math.max(L.cont.v0 + 300, this.flLimit(g, i)))));
    });
    // drop targets while a pen type is dragged
    if (F.drag && F.drag.on) {
      const rings = [];
      this.flRows(g).forEach((ln, i) => {
        const L = lanesAll[i], lim = this.flLimit(g, i);
        if (L.row) { const poly = this.flBand(rm, g, L, L.s, Math.max(lim, L.end), 10), key = 'l' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly }); sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.35)" points="' + pts(poly) + '" fill="rgba(255,255,255,.35)" stroke="' + hl + '" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>'); return; }
        if (ln.empty) { const poly = this.flPoly(rm, L.u0, L.u1, L.s, lim), key = 'l' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly }); sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.5)" points="' + pts(poly) + '" fill="rgba(255,255,255,.5)" stroke="' + hl + '" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>'); return; }
        if (L.cont) { const poly = this.flPoly(rm, L.u0, L.u1, L.cont.v0, Math.max(L.cont.v0 + 300, lim)), key = 'c' + i; F.tg.push({ key: key, lane: i, at: null, poly: poly }); sv.push('<polygon data-tgt="' + key + '" data-bg="rgba(255,255,255,.5)" points="' + pts(poly) + '" fill="rgba(255,255,255,.5)" stroke="' + hl + '" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>'); return; }
        const ends = [];
        L.runs.forEach((ru, k) => { if (k > 0) ends.push({ at: k, v: ru.v0 }); });
        ends.push({ at: null, v: L.end + 190 });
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
    // Add lane: the spots, each a dashed outline of the lane it would make
    F.dots = null;
    if (F.add === 'lane' && !g.lanes.length) { const p = this.flScr(rm, 260, g.v0 + 400); sv.push(strip(this.flPoly(rm, 130, 370, g.v0, g.v0 + 800))); out.push(dot(p.x, p.y, 'data-fl="spot:first"', 'Place a lane here')); }
    if (F.add === 'lane' && g.lanes.length) {
      // every spot is a dashed outline of the lane it would make; spots never overlap (the one that would is moved on or dropped)
      const taken = (i, side) => g.lanes.some((o, j) => j !== i && !o.inline && !g.lanes[i].inline && (side === 'right' ? (o.x0 >= g.lanes[i].x1 && o.x0 < g.lanes[i].x1 + 400) : (o.x1 <= g.lanes[i].x0 && o.x1 > g.lanes[i].x0 - 400)));
      const hand = !this.E.roomOpen(r), wallW = (r.outline && r.outline.length) ? Math.max.apply(0, r.outline.map((p) => p[0])) : g.W, wallL = this.flWall(g);
      // an open room: a spot past its walls is offered only where the room can grow to take it (tried on a copy of the document)
      const ok = (op) => { if (hand) return true; const key = this.dv + ':' + r.id; if (!this.flGrowOk || this.flGrowOk.key !== key) this.flGrowOk = { key: key, m: {}, why: '' }; const c = this.flGrowOk, k = JSON.stringify(op); if (c.m[k] == null) { const p = this.E.applyOps(this.M(), [Object.assign({ room: r.id, push: true }, op)]).problems[0] || ''; c.m[k] = p; if (p && !c.why) c.why = p.replace(/:.*$/, ''); } return !c.m[k]; };
      const give = (op) => { if (!hand) return false; const key = this.dv + ':' + r.id; if (!this.flGive || this.flGive.key !== key) this.flGive = { key: key, m: {} }; const c = this.flGive.m, k = JSON.stringify(op); if (c[k] == null) { const q = this.E.applyOps(this.M(), [Object.assign({ room: r.id }, op), { op: 'fit_walkways', room: r.id, soft: true }]), rr = q.doc && !q.problems.length && q.doc.rooms.find((x) => x.id === r.id); c[k] = rr ? this.E.roomGeom(rr, this.E.typesMap(q.doc)).dW <= wallW + 1 : false; } return c[k]; };
      // in a room with a set size the outline is the lane as it will stand (placed on a copy)
      const lands = (op, q) => { if (!hand) return q; const key = this.dv + ':' + r.id; if (!this.flLand || this.flLand.key !== key) this.flLand = { key: key, m: {} }; const c = this.flLand.m, k = JSON.stringify(op); if (c[k] === undefined) { c[k] = null; try { const f1 = (ops) => this.E.applyOps(this.M(), ops), o1 = Object.assign({ room: r.id }, op), n = (f1([o1]).info || {}).lane, a = f1([o1, { op: 'fit_walkways', room: r.id, soft: true }]), rr = !a.problems.length && a.doc.rooms.find((x) => x.id === r.id); if (rr && n != null) { const g2 = this.E.roomGeom(rr, this.E.typesMap(a.doc)), L2 = this.flLane(g2, n), v = this.flLimit(g2, n); if (L2 && v - L2.s > 200) c[k] = [L2.u0, L2.u1, L2.s, v]; } } catch (e) { console.error(e); } } return c[k] && inRoom([c[k][0] + 20, c[k][1] - 20, c[k][2], c[k][3] - 40]) && !clash(c[k]) ? c[k] : q; };
      const acc = [], dots = [], qs = [];
      let maxEnd = 0;
      g.lanes.forEach((ln, i) => { const L = lanesAll[i], lim = this.flLimit(g, i); acc.push([L.u0, L.u1, L.s, ln.empty ? lim : (L.cont ? Math.max(L.cont.v0 + 300, Math.min(lim, L.cont.v0 + 300)) : L.end)]); });
      g.ends.forEach((e) => { const a = this.flUV(g, { row: true }, e.v0, e.u0), b = this.flUV(g, { row: true }, e.v0 + e.depth, e.u0 + e.len); acc.push([Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1]]); });
      const clash = (q) => acc.some((a) => q[0] < a[1] + 20 && q[1] > a[0] - 20 && q[2] < a[3] + 20 && q[3] > a[2] - 20);
      // a spot is inside the room, or wholly past a wall that grows (clear of the wall's thickness): never across a wall
      const TWc = Math.round(((rm.gm && rm.gm.TW) || 0.25) * 100) + 30, inRoom = (q) => q[0] >= 20 && q[1] <= wallW - 20 && q[2] >= 0 && q[3] <= wallL - 20;
      // and its + never sits on a tag (a pen's code, a lane's letter, a door's name): it slides along the spot until it is clear
      const take = (q, attr, aria, tight) => {
        if (!tight && clash(q)) return false;
        const alongV = (q[3] - q[2]) >= (q[1] - q[0]), um = (q[0] + q[1]) / 2, vm = (q[2] + q[3]) / 2, half = alongV ? (q[3] - q[2]) / 2 - 60 : (q[1] - q[0]) / 2 - 60;
        const near = (c) => dots.some((d) => Math.hypot(d.x - c.x, d.y - c.y) < 58), bad = (c) => onTag(c) || near(c), p0 = this.flScr(rm, um, vm); let p = p0;
        // (in a narrow walkway between two rows of tags no place is clear: then it only keeps clear of the other +)
        [bad, near].some((no) => { p = p0; for (let k = 1; no(p) && k * 60 <= half; k++) { const d = k * 60; let hit = null; [d, -d].some((x) => { const c = alongV ? this.flScr(rm, um, vm + x) : this.flScr(rm, um + x, vm); if (!no(c)) { hit = c; return true; } return false; }); if (hit) p = hit; } return !no(p); });
        if (dots.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 58)) return false;
        acc.push(q); dots.push(p); qs.push(q); F.dots = dots; F.spots = (dots.length > 1 ? F.spots : []).concat([{ q: q, fl: /data-fl="([^"]+)"/.exec(attr)[1] }]);
        if (!tight) sv.push(strip(this.flPoly(rm, q[0], q[1], q[2], q[3]))); out.push(dot(p.x, p.y, attr, aria));
        return true;
      };
      // straight on after a lane that stops short: the free floor past its last pen comes first
      const tailOf = (ln, i) => { const L = lanesAll[i]; return !(g.lanes.some((o) => o.inline && o.inline.of === ln.name && o !== ln) || ln.empty || L.cont); };
      g.lanes.forEach((ln, i) => { if (!tailOf(ln, i)) return; const L = lanesAll[i], v0 = L.end + 160, v1 = Math.min(v0 + 400, wallL - 20); if (v1 - v0 >= 250) take([L.u0, L.u1, v0, v1], 'data-fl="spot:' + i + ':in"', 'Add a lane in line after lane ' + ln.name); });
      g.lanes.forEach((ln, i) => {
        const L = lanesAll[i]; maxEnd = Math.max(maxEnd, L.cont ? L.cont.v0 + 300 : (ln.empty ? this.flLimit(g, i) : L.end));
        if (ln.inline) return;
        const len = Math.max(400, Math.min(900, (L.end - L.s))), v0 = L.s, v1 = L.s + len;
        // beside the outer lanes: in the room where it fits, else on the wall that grows (the room grows sideways to take it)
        if (!taken(i, 'right')) { const q = [L.u1 + 120, L.u1 + 360, v0, v1]; if (inRoom(q)) take(lands({ op: 'place_lane', beside: ln.name, side: 'right' }, q), 'data-fl="spot:' + i + ':right"', 'Add a lane beside lane ' + ln.name + ', on the right'); else if (!hand && ok({ op: 'place_lane', beside: ln.name, side: 'right' })) take([wallW + TWc, wallW + TWc + 240, v0, v1], 'data-fl="spot:' + i + ':right"', 'Add a lane beside lane ' + ln.name + ', on the right: the room grows'); else if (wallW - L.u1 >= 40 && give({ op: 'place_lane', beside: ln.name, side: 'right' })) take([L.u1 + 8, wallW - 8, v0, Math.max(v1, L.end)], 'data-fl="spot:' + i + ':right"', 'Add a lane beside lane ' + ln.name + ', on the right: the walkways get narrower', true); }
        else { // between two lanes: the + stands in their walkway, and the lanes past it move over
          const nx = lanesAll.filter((o, j) => j < g.lanes.length && j !== i && !g.lanes[j].inline && o.u0 >= L.u1).sort((p, q) => p.u0 - q.u0)[0];
          if (nx && nx.u0 - L.u1 >= 40 && (hand ? give({ op: 'place_lane', beside: ln.name, side: 'right' }) : ok({ op: 'place_lane', beside: ln.name, side: 'right' }))) take([L.u1 + 8, nx.u0 - 8, v0, Math.max(v1, L.end)], 'data-fl="spot:' + i + ':right"', 'Add a lane between lane ' + ln.name + ' and lane ' + nx.ln.name, true);
        }
        if (!taken(i, 'left')) { const q = [L.u0 - 360, L.u0 - 120, v0, v1]; if (inRoom(q)) take(lands({ op: 'place_lane', beside: ln.name, side: 'left' }, q), 'data-fl="spot:' + i + ':left"', 'Add a lane beside lane ' + ln.name + ', on the left'); else if (!hand && ok({ op: 'place_lane', beside: ln.name, side: 'left' })) take([-TWc - 240, -TWc, v0, v1], 'data-fl="spot:' + i + ':left"', 'Add a lane beside lane ' + ln.name + ', on the left: the room grows'); }
      });
      // (not past the far wall: the same is a walkway across the lane, and of 157 real barns none had it)
      // a lane across the room: at the back (on free floor, else past the wall that grows) and by the door
      const has = (at) => g.ends.some((e) => e.at === at), across = [Math.max(20, Math.min(200, g.W / 6)), Math.min(g.W, wallW) - Math.max(20, Math.min(200, g.W / 6))];
      // (more than one row may stand there, one behind the other)
      if (g.ends.filter((e) => e.at === 'far').length < 6 && !g.ends.some((e) => e.at === 'far' && e.empty) && across[1] - across[0] >= 240) {
        let v0 = maxEnd + 60, done = false;
        for (let k = 0; k < 4 && clash([across[0], across[1], v0, v0 + 260]); k++) { const hit = acc.filter((a) => across[0] < a[1] + 20 && across[1] > a[0] - 20 && v0 < a[3] + 20 && v0 + 260 > a[2] - 20); v0 = Math.max.apply(0, hit.map((a) => a[3])) + 40; }
        if (v0 + 260 <= wallL - 20) done = take([across[0], across[1], v0, v0 + 260], 'data-fl="endrow:far"', 'Add a lane across the back of the room');
        if (!done && !hand && ok({ op: 'place_lane', end: 'far' })) { const far = Math.max.apply(0, acc.filter((a) => a[3] > wallL).map((a) => a[3]).concat([wallL + TWc - 40])); for (let k = 0; k < 5 && !done; k++) done = take([across[0], across[1], far + 40 + k * 130, far + 300 + k * 130], 'data-fl="endrow:far"', 'Add a lane across the back: the room grows'); }
      }
      // (in a room with a set size only where its lanes can still move up by a row and a walkway)
      if (!has('door') && (!hand || wallL - maxEnd >= 360) && g.doors.some((x) => x.main && (x.side === 'front' || x.side === 'back')) && across[1] - across[0] >= 240 && ok({ op: 'place_lane', end: 'door' }) && !take([across[0], across[1], 20, 170], 'data-fl="endrow:door"', 'Add a lane across, by the door') && !hand) take([across[0], across[1], -TWc - 220, -TWc], 'data-fl="endrow:door"', 'Add a lane across, by the door: the room grows');
      // spots past the walls of an open room are framed too: the view takes them in once
      const past = qs.filter((q) => q[0] < 0 || q[1] > g.W || q[2] < 0 || q[3] > wallL), pk = past.length ? JSON.stringify(past.map((q) => q.map(Math.round))) : '';
      if (pk !== (F.addKey || '')) { F.addKey = pk; F.addQ = past.length ? past : null; if (past.length) this.reframe(500); }
      if (dots.length && !F.choice) out.push(hint('Click a + to put the lane there'));
      if (!dots.length && !F.choice) out.push('<div style="position:absolute; left:12px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none"><div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 16px; display:flex; align-items:center; gap:12px; white-space:nowrap"><span style="font-size:14px; font-weight:600">No room for another lane</span>' + (!hand ? '<span style="font-size:13px; color:' + mut + '; padding-right:10px">' + esc((this.flGrowOk && this.flGrowOk.why) || 'The room next to it is in the way') + '</span>' : this.flCanWider(r) ? btn('wider', 'Make the room wider', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' }) : '<span style="font-size:13px; color:' + mut + '; padding-right:10px">The room next to it is in the way</span>') + '</div></div>');
    }
    // Add device: a device that serves pens goes on a lane (a spot on each); the others follow the pointer and land where clicked
    if (F.add === 'dev' && F.addDev) {
      if (this.devServes(F.addDev) === 'pens') {
        this.flRows(g).forEach((ln, i) => { const L = lanesAll[i]; if (ln.empty || !L.runs.length) return; sv.push(strip(this.flBand(rm, g, L, L.s, L.end, 10))); const p = L.row ? this.flSpot(rm, g, L, L.um, (L.s + L.end) / 2) : clearAlong(L.um, L.s, L.end); out.push(dot(p.x, p.y, 'data-fl="devlane:' + i + '"', 'Put it on lane ' + esc(ln.name))); });
      } else {
        const P = this.devPaths ? this.devPaths() : {};
        out.push('<div data-devgh="1" aria-hidden="true" style="position:absolute; left:0; top:0; width:40px; height:40px; box-sizing:border-box; border-radius:20px; border:2px dashed #2E7D57; background:rgba(255,255,255,.92); color:#1F5D3E; display:none; align-items:center; justify-content:center; pointer-events:none; z-index:5; box-shadow:0 2px 6px rgba(17,21,17,.18)">' + ico(P[F.addDev] || IC.plus, 18) + '</div>');
      }
    }
    if (F.gd && F.gd.on) out.push(this.flGdHtml());
    // the choice at the end of a lane
    if (F.choice) {
      const i = g.lanes.findIndex((l) => l.name === F.choice.name), L = lanesAll[i], p = this.flScr(rm, L.um, L.end + 140);
      const nm = this.flNextName(r), nextN = L.runs.reduce((a, q) => a + q.n, 0) + 1, W0 = 264, H0 = 124;
      const pos = this.flFree(W0, H0, [{ x: p.x - W0 / 2, y: p.y + 34 }, { x: p.x - W0 / 2, y: p.y - H0 - 34 }, { x: p.x + 40, y: p.y - H0 / 2 }, { x: p.x - W0 - 40, y: p.y - H0 / 2 }], obst);
      const two = (t, s) => '<span style="text-align:left"><span style="display:block; font-weight:600">' + t + '</span><span style="display:block; font-size:12px; color:' + mut + '; font-weight:400">' + s + '</span></span>';
      out.push(card('left:' + Math.round(pos.x) + 'px; top:' + Math.round(pos.y) + 'px; width:' + W0 + 'px; padding:8px',
        btn('cont', two('Continue lane ' + esc(F.choice.name), 'Walkway, then ' + esc(F.choice.name) + nextN + ' on'), { w: 248, h: 52, pad: '0 12px', bg: tint, just: 'flex-start' }) + '<div style="height:6px"></div>' +
        btn('newin', two('New lane ' + esc(nm), 'Starts at ' + esc(nm) + '1'), { w: 248, h: 52, pad: '0 12px', bg: tint, just: 'flex-start' })));
    }
    // a gap handle at each walkway of a lane, and at the walkway of a lane that has not got its pens yet
    const sc0 = this.flScale(rm, 300, g.v0 + 300), horiz = Math.abs(sc0.vx) > Math.abs(sc0.vy);
    const pillP = [], pill = (i, k, cont, cm, live, p) => (pillP.push(p), !inView(p.x, p.y, 44, 44)) ? '' : this.flGripH('data-gap="1" data-lane="' + i + '"' + (cont ? ' data-cont="1"' : ' data-run="' + k + '"'), p, { x: sc0.vx, y: sc0.vy }, live, 'Walkway. Drag to make it wider or narrower');
    // the walls: a grip on each while the room's details are open, on the one under the pointer else
    if (!F.drag && !F.ed && r.at && !((r.rot || 0) % 90) && !(r.outline && r.outline.length && r.outline.length !== 4)) {
      if (F.add === 'door' || F.pull === 'door' || (F.add === 'dev' && F.addDev && this.devServes(F.addDev) === 'room')) { const b0 = this.flEl.getBoundingClientRect(); ['x0', 'x1', 'z0', 'z1'].forEach((s) => { const w = this.flWallEnds(s), a = this.flWallScr(w.a[0], w.a[1]), b = this.flWallScr(w.b[0], w.b[1]); this.flUnderS += ('<line x1="' + (a.x - b0.left).toFixed(1) + '" y1="' + (a.y - b0.top).toFixed(1) + '" x2="' + (b.x - b0.left).toFixed(1) + '" y2="' + (b.y - b0.top).toFixed(1) + '" stroke="rgba(46,125,87,.28)" stroke-width="14" stroke-linecap="round"/><line x1="' + (a.x - b0.left).toFixed(1) + '" y1="' + (a.y - b0.top).toFixed(1) + '" x2="' + (b.x - b0.left).toFixed(1) + '" y2="' + (b.y - b0.top).toFixed(1) + '" stroke="#2E7D57" stroke-width="2" stroke-dasharray="8 6"/>'); }); }
      const wl = F.pk && F.pk.k === 'room' && !F.pk.dup ? ['x0', 'x1', 'z0', 'z1'] : F.pull && F.pull.indexOf('wall:') === 0 ? [F.pull.slice(5)] : F.hovW && !F.add && !F.pick ? [F.hovW.s] : [], b0 = this.flEl.getBoundingClientRect();
      wl.forEach((s) => { const q = this.flWallGrip(s), w = this.flWallEnds(s), a = this.flWallScr(w.a[0], w.a[1]), b = this.flWallScr(w.b[0], w.b[1]), live = F.pull === 'wall:' + s; if (live || (F.hovW && F.hovW.s === s)) sv.push('<line x1="' + (a.x - b0.left).toFixed(1) + '" y1="' + (a.y - b0.top).toFixed(1) + '" x2="' + (b.x - b0.left).toFixed(1) + '" y2="' + (b.y - b0.top).toFixed(1) + '" stroke="#2E7D57" stroke-width="4" stroke-linecap="round"/>'); if (q && (!F.pull || live)) out.push(this.flGripH('data-pull="wall:' + s + '"', q, q.d, live, 'Wall. Drag to make the room bigger or smaller')); });
    }
    if (F.pk && F.pk.k === 'walk' && !F.drag) { const e = this.flWalkEdge(F.pk); if (e) { let p = null; for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) { const q = this.flWalkEdgeP(e, 0, t); if (inView(q.x, q.y, 44, 44)) { p = q; p.t = t; break; } } if (p) { const q = this.flWalkEdgeP(e, 1, p.t); out.push(this.flGripH('data-pull="walk"', p, { x: q.x - p.x, y: q.y - p.y }, F.pull === 'walk', 'Walkway. Drag to make it wider or narrower')); } } }
    g.lanes.forEach((ln, i) => {
      const L = lanesAll[i];
      L.runs.forEach((ru, k) => {
        if (k === 0 || !(ru.gap >= 40)) return;
        // the handle shows on the lane you are in, or on the walkway you picked: never on every lane at once
        if (!((F.sel && F.sel.lane === i) || (F.pk && F.pk.k === 'walk' && F.pk.lane === i && F.pk.run === k) || (F.gap && F.gap.lane === i))) return;
        const live = F.gap && F.gap.lane === i && F.gap.run === k && !F.gap.cont;
        out.push(pill(i, k, false, ru.gap, live, this.flScr(rm, this.flPillU(g, i), this.flPillV(ru.v0, ru.gap || 0))));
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
    if (F.sel && F.sel.run != null && !F.drag && !F.ed) { const L = lanesAll[F.sel.lane], ru = L && L.runs[F.sel.run]; if (ru) { let hh = 90; try { const ty = this.M().types.find((x) => x.id === ru.type); hh = (ty && PEN_KIT.specForType(ty).wallH) || 90; } catch (e) { /* the usual height */ } this.flLiftY = (0.1 + hh / 100) * Math.min(1, this.flDtK || 0); /* (round the top of the pens: on the floor it ran on under the walls) */ const one = this.flOne(), a0 = one == null ? 0 : ru.offs ? ru.offs[one] : one * ru.w, bd = one == null ? this.flBand(rm, g, L, ru.v0, ru.v1, 5, ru.d) : this.flBand(rm, g, L, ru.v0 + a0, ru.v0 + a0 + (ru.ws ? ru.ws[one] : ru.w), 0, ru.d); this.flLiftY = 0; this.flUnderS = '<polygon points="' + pts(bd) + '" fill="none" stroke="#1F5D3E" stroke-width="3" stroke-linejoin="round"/>'; } }
    // the dot at the end of the picked row: more pens or fewer
    if (F.sel && !F.drag && !F.ed && !F.add && !F.pick && !F.xw && !F.gap && this.flOne() == null) { const q = this.flPensK(); if (q) { const y = this.flPensY(q.ru); const e0 = this.flScr(rm, q.L.um, q.ru.v1, y), e1 = this.flScr(rm, q.L.um, q.ru.v1 - (q.ru.v1 - q.ru.v0) / q.ru.n, y); /* (beside the name of the last pen where the pens are small) */ for (const t of Math.hypot(e0.x - e1.x, e0.y - e1.y) < 80 ? [0.84, 0.16, 0.5] : [0.5, 0.3, 0.7, 0.12, 0.88]) { const u = this.flPensU(q, t), p = this.flScr(rm, u, q.ru.v1, y), p1 = this.flScr(rm, u, q.ru.v1 + 100, y); if (!inView(p.x, p.y, 44, 44) || pillP.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 40)) continue; q.dot = p; out.push(this.flGripH('data-pull="pens"', p, { x: p1.x - p.x, y: p1.y - p.y }, F.pull === 'pens', 'Drag to add pens or take some away')); break; }
      const e = F.pull === 'pens' ? null : this.flDeepEdge(q); if (e) for (const t of q.ru.n % 2 ? [0.5, 0.3, 0.7] : [(Math.floor(q.ru.n / 2) + 0.5) / q.ru.n, 0.25, 0.75, 0.5, 0.12]) { const v = q.ru.v0 + (q.ru.v1 - q.ru.v0) * t, p = this.flScr(rm, e.u, v, y), p1 = this.flScr(rm, e.u + e.sg * 100, v, y); if (!inView(p.x, p.y, 44, 44) || Math.hypot(p.x - (q.dot || e0).x, p.y - (q.dot || e0).y) < 76 || pillP.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 44)) continue; out.push(this.flGripH('data-pull="deep"', p, { x: p1.x - p.x, y: p1.y - p.y }, F.pull === 'deep', 'Drag to make the pens deeper')); break; } } }
    if (F.hov && !F.add && !F.pull && !(F.pk && JSON.stringify(F.pk) === JSON.stringify(F.hov))) { const w = this.flWalkOf(g, F.hov); if (w) sv.push('<polygon points="' + pts(this.flPoly(rm, w.q[0], w.q[1], w.q[2], w.q[3])) + '" fill="rgba(46,125,87,.13)"/>'); }
    if (F.pk && F.pk.k === 'walk') { const w = this.flWalkOf(g, F.pk); if (w) sv.push('<polygon points="' + pts(this.flPoly(rm, w.q[0], w.q[1], w.q[2], w.q[3])) + '" fill="rgba(46,125,87,.30)" stroke="#1F5D3E" stroke-width="2.5" stroke-linejoin="round"/>'); }
    if (F.xw && !F.drag) {
      const L0 = lanesAll[F.xw.lane], v0 = L0 && !L0.row ? this.flXwAt(L0, F.xw.hv != null ? F.xw.hv : F.xw.n) : null;
      if (v0 != null) (F.xw.all ? lanesAll.filter((q, k) => k < g.lanes.length && q && q.runs.length) : [L0]).forEach((q) => { sv.push('<polygon points="' + pts(this.flPoly(rm, q.u0, q.u1, v0 - 12, v0 + 12)) + '" fill="' + hl + '" stroke="#fff" stroke-width="1.5"/>'); });
    }
    // (the walkway whose number is being typed is shown on the floor)
    if (F.wkOn && F.sel && this.exOn === 'lane' && !F.drag) { const wq = lanesAll[F.sel.lane] && this.flWalks(g, F.sel.lane).find((x) => x.side === F.wkOn); if (wq && wq.cm > 0) sv.push('<polygon points="' + pts(this.flPoly(rm, wq.q[0], wq.q[1], wq.q[2], wq.q[3])) + '" fill="rgba(46,125,87,.38)" stroke="none"/>'); }
    // the room is too short: only a hand-sized room says so
    const outN = dv ? dv.pens.filter((p) => p.outside || p.out).length : 0;
    const ff = outN && r.outline && r.outline.length ? this.flFitFront() : null, fw = !ff && outN && r.outline && r.outline.length ? this.flFitWide() : null;
    if (outN && r.outline && r.outline.length) out.push(card('left:' + Math.round((WB - (fw || ff ? 660 : 460)) / 2) + 'px; top:84px; padding:6px 6px 6px 16px; display:flex; align-items:center; gap:8px; white-space:nowrap', '<span style="font-size:14px; font-weight:600">' + outN + (outN === 1 ? ' pen doesn’t fit' : ' pens don’t fit') + '</span>' + btn('fitpens', outN === 1 ? 'Remove it' : 'Remove them', { bg: tint, fw: 600, pad: '0 16px' }) + (fw ? btn('fitwide', 'Make the pens ' + +(fw.w / 100).toFixed(2) + ' m wide', { bg: tint, fw: 600, pad: '0 16px' }) : '') + (ff ? btn('fitfront', 'Start at the wall', { bg: tint, fw: 600, pad: '0 16px' }) : '') + btn('fitroom', this.flFitRoomTx(r, g), { aria: 'Make the room bigger', bg: ink, color: '#fff', fw: 600, pad: '0 16px' })));
    // the toast and the hint sit between the view bar (bottom left) and the panel, never over either
    if (F.msg && !(outN && r.outline && r.outline.length && F.msgAct && F.msgAct.no)) out.push('<div style="position:absolute; left:312px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none; z-index:7"><div style="pointer-events:' + (F.msgUndo ? 'auto' : 'none') + '; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:' + (F.msgUndo ? '6px 6px 6px 16px' : '10px 18px') + '; font-size:14px; font-weight:500; display:flex; align-items:center; gap:10px; white-space:nowrap"><span>' + esc(F.msg) + '</span>' + (F.msgAct ? /* (other rooms: said by name, and no button asks to be pressed. It comes in the place of the question about this room) */ (F.msgAct.no ? btn('sameno', F.msgAct.no, { pad: '0 14px', bg: tint, fw: 600 }) : '') + btn('samego', F.msgAct.tx || 'Change them too', { pad: '0 14px', bg: F.msgAct.far ? tint : ink, color: F.msgAct.far ? ink : '#fff', fw: 600 }) : F.msgUndo ? btn('undo', 'Undo', { pad: '0 14px', bg: tint, fw: 600 }) : '') + '</div></div>');
    return '<svg width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; pointer-events:none; overflow:visible" aria-hidden="true">' + sv.join('') + '</svg>' + out.join('');
  },
  // the panel: one card at a time, only while something is picked or added. A lane (its groups in order), Add pens (the pen
  // types), a door, a device, the room's details, Add device (the kinds), Custom pen type (where to start from)
  flPanel(r, g, lanesAll, h) {
    const F = this.FL, btn = h.btn, ico = h.ico, IC = h.IC, esc = h.esc, ink = h.ink, mut = h.mut, line = h.line, tint = h.tint, red = '#B3382C', off = '#B5BCB3';
    const dv = this.Dv().room[r.id], pens = ((dv && dv.pens) || []).filter((q) => q.lane != null);
    const of = (lane, run) => pens.filter((q) => q.lane === lane && (run == null || q.run === run));
    const span = (ps) => !ps.length ? '' : ps.length === 1 ? esc(ps[0].code) : esc(ps[0].code) + '–' + esc(ps[ps.length - 1].code);
    const head = (title, sub, back, right) => '<div style="padding:14px 14px 6px; display:flex; align-items:center; gap:12px">' + (back ? btn(back, ico(IC.back), { aria: 'Back', bg: '#fff' }) : '') + '<span style="min-width:0; flex:1"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + title + '</span>' + (sub ? '<span style="display:block; font-size:13px; color:' + mut + '; line-height:18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + sub + '</span>' : '') + '</span>' + (right || '') + '</div>';
    const lab = (t) => '<div style="margin:14px 0 6px 4px; font-size:12px; color:' + mut + '">' + t + '</div>';
    const grp = (rows, st) => '<div style="background:#fff; border-radius:14px; overflow:hidden;' + (st || '') + '">' + rows.join('<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>') + '</div>';
    // the numbers of a card stand in one column, all of one width; the unit is in the label. Minus and plus are for what is counted, a size is a plain field
    const VAL = 154, exact = (sum, rows) => this.flExact('data-fl="exact"', sum, rows), m2 = (x) => String(Math.round(x) / 100), gap14 = '<div style="height:12px"></div>', to4 = ['M12 5v14 M6 13l6 6 6-6', 'M5 12h14 M13 6l6 6-6 6', 'M12 19V5 M6 11l6-6 6 6', 'M19 12H5 M11 6l-6 6 6 6'], toI = (d) => '<span aria-hidden="true" style="display:inline-flex; vertical-align:-3px; margin-left:6px; color:' + mut + '">' + ico(d, 16) + '</span>';
    const row = (left, right) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 8px 0 14px; gap:8px"><span style="font-size:14px">' + left + '</span>' + right + '</div>';
    const act = (a, icon, text, o) => btn(a, '<span style="display:flex; color:' + ((o && o.color) || mut) + '">' + ico(icon, 18) + '</span><span style="flex:1; text-align:left"><span style="display:block">' + text + '</span>' + (o && o.sub ? '<span style="display:block; font-size:12px; color:' + mut + '; font-weight:400; line-height:16px">' + o.sub + '</span>' : '') + '</span>' + (o && o.chev ? '<span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span>' : ''), { w: (o && o.w) || 328, h: (o && o.hh) || ((o && o.sub) ? 64 : 56), pad: '0 14px', just: 'flex-start', color: (o && o.color) || ink, aria: o && o.aria });
    const ck = F.np ? 'np' : F.pick && F.sel ? 'pick' : F.add === 'dev' ? 'adddev' : F.pk ? F.pk.k + ':' + (F.pk.i != null ? F.pk.i : F.pk.id || '') : F.sel ? 'lane:' + F.sel.lane + (of(F.sel.lane).length ? '' : ':e') : 'x';
    const body = (inner) => '<div data-scroll="' + ck + '" style="flex:0 1 auto; min-height:0; overflow:auto; padding:0 12px 12px">' + inner + '</div>';
    const foot = (inner) => '<div style="padding:10px 12px 12px; border-top:1px solid ' + line + '">' + inner + '</div>';
    const field = (k, aria, val, w) => '<input data-fl-in="' + k + '" inputmode="' + (k === 'name' ? 'text' : /^(rn|dupn|xwn)/.test(k) ? 'numeric' : 'decimal') + '" aria-label="' + aria + '"' + (k === 'name' ? ' maxlength="3"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + (k === 'name' ? '; text-transform:uppercase' : '') + '">';
    const textIn = (k, aria, val, w, ph) => '<input data-fl-in="' + k + '" inputmode="text" aria-label="' + aria + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; padding:0 12px; font:inherit; font-size:15px; pointer-events:auto; background:#fff; color:' + ink + '">';
    const thumbOf = (tid) => { const t = this.M().types.find((x) => x.id === tid), th = this.flTh || {}; if (t && t.parts) return this.flTypeThumb(t); return th[tid] || (t && t.base ? th[t.base] : null) || (t ? th[this.flThumbId(t)] : null) || null; };
    const pic = (u, w, hh) => '<span style="width:' + w + 'px; height:' + hh + 'px; border-radius:8px; background:#EEF0E6 center/cover no-repeat' + (u ? ' url(' + u + ')' : '') + '; flex-shrink:0"></span>';
    // two pens side by side, the dark bar is what stands on their side wall (feeder, crate): the same way round, or facing in pairs
    const pairI = (m) => '<svg viewBox="0 0 34 16" width="34" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" style="flex-shrink:0; margin-right:8px; vertical-align:-3px"><path d="M1 1h32v14H1z M17 1v14"/><path stroke-width="3" d="' + (m ? 'M14 4v8 M20 4v8' : 'M4 4v8 M20 4v8') + '"/></svg>';
    const seg = (items, cur) => '<div style="padding:8px"><div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF">' + items.map((x) => '<button type="button" data-fl="' + x[0] + '"' + (x[2] ? ' aria-label="' + x[2] + '"' : '') + ' style="pointer-events:auto; flex:1; height:44px; padding:0 8px; border:0; border-radius:11px; background:' + (cur === x[0] ? '#fff' : 'transparent') + '; box-shadow:' + (cur === x[0] ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (cur === x[0] ? 600 : 500) + '; color:' + ink + '; cursor:pointer; white-space:nowrap">' + x[1] + '</button>').join('') + '</div></div>';
    const tileOf = (p, a, sub) => { const nw = F.newType && p.id === F.newType, st = this.flStep(p.id), sz = (p.w / 100).toFixed(2).replace(/\.?0+$/, '') + ' × ' + (p.l / 100).toFixed(2).replace(/\.?0+$/, '') + ' m'; return '<div role="button" data-hov="' + p.id + '" ' + a + ' style="pointer-events:auto;' + (nw ? ' background:#E4F0E8;' : '') + ' display:flex; align-items:center; gap:12px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:pointer; touch-action:none; user-select:none">' + pic(this.flThumbUrl(p), 56, 44) + '<span style="flex:1; min-width:0"><span style="display:flex; align-items:baseline; gap:8px"><span style="flex:1; min-width:0; font-size:14px; font-weight:500; line-height:18px">' + esc(p.name) + '</span><span style="font-size:12px; line-height:16px; color:' + mut + '; white-space:nowrap">' + sz + '</span></span>' + (nw && sub || st === 2 || p.inside ? '<span style="display:block; font-size:12px; color:' + (nw && sub ? '#1F5D3E' : mut) + '; line-height:16px">' + (nw && sub ? sub : (st === 2 ? 'Goes in by 2' + (p.inside ? ' · ' : '') : '') + esc(p.inside || '')) + '</span>' : '') + '</span></div>'; };
    // the stages: the room's own one is open, each of the others is one row that opens
    const groupsOf = (gs, tile) => { const flat = gs.filter((gp) => !gp.fold), fold = gs.filter((gp) => gp.fold);
      return flat.map((gp) => lab(esc(gp.name)) + grp(gp.items.map(tile))).join('') + (!fold.length ? '' : (flat.length ? lab('All pen types') : gap14) + grp([].concat(...fold.map((gp) => { const nm = esc(gp.name), op = F.pgo && F.pgo[gp.name] != null ? F.pgo[gp.name] : gp.open;
        return [btn('pgrp:' + nm, '<span style="flex:1; text-align:left; font-weight:' + (op ? 600 : 500) + '">' + nm + '</span><span style="display:flex; color:' + mut + '">' + ico(op ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', 16) + '</span>', { w: 328, h: 52, pad: '0 14px', just: 'flex-start', aria: nm + (op ? ', close' : ', open') }).replace('<button ', '<button aria-expanded="' + !!op + '" data-has="' + esc(gp.items.map((p) => p.name).join('|')) + '" ')].concat(op ? gp.items.map(tile) : []); })))); };
    // ----- Custom pen type: the one to start from -----
    if (F.np) {
      const list = groupsOf(this.flGroups().filter((gp) => gp.name !== 'Your pen types'), (p) => tileOf(p, 'data-fl="np:pick:' + p.id + '"', ''));
      return head('Custom pen type', 'Start from the closest one', 'np:close') + body(list);
    }
    // ----- Add pens: the pen types; tap one (or drag it onto the lane) -----
    const penList = () => { const pensL = groupsOf(this.flGroups(), (p) => tileOf(p, 'data-fl="pickt:' + p.id + '" data-pre="' + p.id + '"', 'Just made')), none = gap14 + grp([act('np:open', IC.plus, 'Custom pen type', { hh: 52 }), act('space', IC.box || 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8', 'Store, wash area, office', { hh: 52 })]); return this.flNoPigs(r) ? none + pensL : pensL + none; };
    if (F.pick && F.sel) {
      const ln = this.flLn(g, F.pick.lane); if (!ln) { F.pick = null; return ''; }
      const at = F.pick.at; let where = 'At the end of lane ' + esc(ln.name);
      if (!of(F.pick.lane).length) where = 'Lane ' + esc(ln.name);
      else if (at != null) { const x = of(F.pick.lane, at - 1), y = of(F.pick.lane, at); if (x.length && y.length) where = 'Between ' + esc(x[x.length - 1].code) + ' and ' + esc(y[0].code); }
      return head('Add pens', where, 'pick:close') + body(penList());
    }
    // ----- Add device: the kinds of smart device; pick one, then place it in the room -----
    if (F.add === 'dev') {
      const P = this.devPaths ? this.devPaths() : {}, cur = F.addDev;
      const item = (k) => { const on = cur === k[0]; return '<button type="button" data-fl="devk:' + k[0] + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:60px; padding:8px 12px; border:0; background:' + (on ? '#E4EBDD' : 'transparent') + '; font:inherit; color:' + ink + '; text-align:left; cursor:pointer"><span style="flex-shrink:0; width:36px; height:36px; box-sizing:border-box; border-radius:18px; display:flex; align-items:center; justify-content:center; ' + (on ? 'background:#121815; color:#fff' : 'background:#fff; color:#4F5A52; border:1.5px dashed #8A938D') + '">' + ico(P[k[0]] || IC.plus, 17) + '</span><span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + esc(this.flDevName(k[0])) + '</span><span style="display:block; font-size:12px; color:' + mut + '; line-height:16px">' + esc(k[1]) + '</span></span></button>'; };
      const list = this.flDevGroups().map((gp) => lab(esc(gp[0])) + grp(gp[1].map(item))).join('');
      return head('Add device', '', 'selback') + body(list);
    }
    // ----- the room's details: name, size (it grows to fit, or a size of its own) -----
    if (F.pk && F.pk.k === 'room') {
      const s = this.flSize(r, g), open = this.E.roomOpen(r), fm = (v) => String(+(v / 100).toFixed(2));
      const val = (k, v) => F.rmIn && F.rmIn.k === k ? F.rmIn.v : fm(v);
      const sz = (lab0, ax, v) => row(lab0 + ', m' + toI(((ax === 'w') !== (Math.round((r.rot || 0) / 90) % 2 !== 0)) ? 'M4 12h16 M8 8l-4 4 4 4 M16 8l4 4-4 4' : 'M12 4v16 M8 8l4-4 4 4 M8 16l4 4 4-4'), field('rm' + ax, lab0 + ' in metres', val('rm' + ax, v), VAL));
      const side = (t, sg) => '<div style="display:flex; align-items:center; padding-left:14px"><span style="flex:0 0 116px; font-size:14px">' + t + '</span><span style="flex:1; min-width:0">' + sg + '</span></div>';
      const nm = F.rmIn && F.rmIn.k === 'rmname' ? F.rmIn.v : r.name, dwl = g.doors.some((x) => x.main && x.side === (g.vflip ? 'back' : 'front')) ? 'Door wall' : 'Front wall', dwp = g.lanes.length ? this.flDoorWalk(g) : null, dwk = dwp && this.flWalkList(g, true).find((x) => x.pk.side === 'front' && x.pk.lane === dwp.lane);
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
            '<div style="height:12px"></div>' + ((c1, g1) => exact(cor ? c1 + ' m' : g1 + ' m between', [cor ? row('Corridor, m', field('dupc', 'Corridor in metres', c1, VAL)) : '', cor && k === 1 ? '' : row('Gap, m', field('dupg', 'Space between the rooms in metres', g1, VAL))]))(F.dupcTxt != null ? F.dupcTxt : +((F.pk.across || 0) / 100).toFixed(2), F.dupgTxt != null ? F.dupgTxt : +((F.pk.gap != null ? F.pk.gap : this.flDupGap(r)) / 100).toFixed(2)) : '') + (() => { const mv = r.at ? this.flDupMoves(r, F.pk.back) : []; return '<div style="padding:' + (mv.length ? 12 : 0) + 'px 14px 12px; font-size:13px; line-height:18px; color:' + mut + '">' + (mv.length ? (mv.length < 3 ? mv.map(esc).join(' and ') : mv.length + ' rooms') + (mv.length === 1 ? ' moves' : ' move') + ' over for ' + (k === 1 ? 'it' : 'them') : '') + '</div>'; })() +
          btn('dup:go', '<span style="text-align:center; min-width:0"><span style="display:block">' + (k === 1 ? 'Add 1 room' : 'Add ' + k + ' rooms') + '</span><span style="display:block; font-size:12px; font-weight:400; opacity:.78; line-height:16px; max-width:296px; overflow:hidden; text-overflow:ellipsis">' + esc(nms) + '</span></span>', { w: 328, h: 60, bg: ink, color: '#fff', fw: 600 }));
      }
      const nL = (r.lanes || []).filter((l) => (l.runs || []).length).length, nP = dv ? dv.pens.length : 0;
      return head(F.pk.fresh ? 'New room' : 'Room details', nP ? nL + (nL === 1 ? ' lane · ' : ' lanes · ') + nP + (nP === 1 ? ' pen' : ' pens') + this.flPlacesTx(dv.pens) : '', 'selback') +
        body('<div style="height:6px"></div>' + grp([row('Name', textIn('rmname', 'Room name', nm, VAL))]) +
          gap14 + exact(m2(s.W) + ' × ' + m2(s.L) + ' m', [sz('Width', 'w', s.W), sz('Length', 'l', s.L), dwk ? row(dwl + ' to the pens, m', field('dw', dwl + ' to the pens in metres', val('dw', dwk.cm), VAL)) : '']) +
          // (an empty room turns with its main door, dragged to another wall)
          gap14 + grp([!nP || (open && !this.flLoose(r)) ? '' : act('rsz:grow', 'M8 4H4v4 M16 4h4v4 M8 20H4v-4 M16 20h4v-4', 'Fit to the pens', { hh: 52 }), r.at && !this.flBare(r) ? act('rmturn:' + (this.flFacing(r) + 1) % 4, IC.turn, 'Turn the room', { hh: 52 }) : '', nL > 1 ? act('rside:' + (r.aLeft === false ? 'L' : 'R'), 'M8 7l-4 4 4 4 M4 11h16 M16 9l4 4-4 4', 'Start lane A on the other side', { hh: 52 }) : '', act('dup:open', IC.copy, 'Duplicate room', { hh: 52 }), act('rmdel', IC.trash, 'Delete room', { color: red, hh: 52 })].filter(Boolean)));
    }
    // ----- a door: what it leads to, main or not, delete -----
    // a walkway: what it runs between, and its width
    if (F.pk && F.pk.k === 'walk') {
      const w = this.flWalkOf(g, F.pk); if (!w) { F.pk = null; return ''; }
      return head('Walkway', esc(w.name), 'selback') + body('<div style="height:6px"></div>' + exact(m2(w.cm) + ' m', [row('Width, m', field('ww', 'Walkway width in metres', F.rmIn && F.rmIn.k === 'ww' ? F.rmIn.v : m2(w.cm), VAL))]));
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
        body((leads || '<div style="height:6px"></div>') + (leads ? gap14 : '') + exact(m2(d.w) + ' m', [row('Width, m', field('drw', 'Door width in metres', F.rmIn && F.rmIn.k === 'drw' ? F.rmIn.v : m2(d.w), VAL)), (() => { const c = this.flDoorCorner(r, g, i); return c ? row('To corner, m' + toI(to4[c.to]), field('dof', 'From the ' + ['lower', 'right', 'upper', 'left'][c.to] + ' corner of the wall to the door, in metres', F.rmIn && F.rmIn.k === 'dof' ? F.rmIn.v : String(Math.round(c.cm / 10) / 10), VAL)) : ''; })()]) +
          (mainRow || del ? gap14 + grp([mainRow, del].filter(Boolean)) : ''));
    }
    // ----- a device: its code, the lanes it serves, delete -----
    if (F.pk && F.pk.k === 'dev') {
      const d = dv && (dv.devices || []).find((x) => x.id === F.pk.id); if (!d) { F.pk = null; return ''; }
      const code = F.dvIn != null ? F.dvIn : (d.code || '');
      let serves = '';
      if (d.serves === 'pens') {
        const lanes = this.flRows(g).filter((ln) => !ln.empty), has = (ln) => { const ps = of(ln.i); const n = ps.filter((p) => d.pens.indexOf(p.code) >= 0).length; return !n ? 0 : n === ps.length ? 2 : 1; };
        const chip = (ln) => { const k = ln.i, st = has(ln); return '<button type="button" data-fl="dvlane:' + k + '" aria-pressed="' + (st === 2) + '" aria-label="Lane ' + esc(ln.name) + (st === 1 ? ', some pens' : '') + '" style="pointer-events:auto; width:44px; height:44px; box-sizing:border-box; border-radius:22px; border:1.5px ' + (st === 1 ? 'dashed' : 'solid') + ' ' + (st ? '#121815' : '#C9CEC4') + '; background:' + (st === 2 ? '#121815' : '#fff') + '; color:' + (st === 2 ? '#fff' : ink) + '; font:inherit; font-size:15px; font-weight:600; cursor:pointer">' + esc(ln.name) + '</button>'; };
        serves = lab(d.kind === 'camera' ? 'Watches the pens of' : 'Serves the pens of') + grp(['<div style="display:flex; flex-wrap:wrap; gap:8px; padding:10px 12px">' + lanes.map(chip).join('') + '</div>']);
      }
      return head(esc(this.flDevName(d.kind)), esc(d.kind === 'camera' ? (d.where || '').replace(/^Serves/, 'Watches') : d.where || ''), 'selback') +
        body('<div style="height:6px"></div>' + grp([row('Code', textIn('dvcode', 'Device code, as on its label', code, 178, 'On its label'))]) + serves + '<div style="height:14px"></div>' + grp([act('dvdel', IC.trash, 'Delete device', { color: red })]));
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
        const size = m2(ru.w) + ' × ' + m2(ru.d) + ' m', sub = (spc ? (on ? '' : size) : span(ps) + (st === 2 ? ' · in pairs' : '') + (on ? '' : ' · ' + size));
        const top = '<button type="button" data-hov="' + esc(ru.type) + '" data-fl="grp:' + k + '" aria-expanded="' + on + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:' + (on ? 56 : 60) + 'px; padding:' + (on ? '8px 0 4px' : '8px 0') + '; border:0; background:transparent; font:inherit; color:' + ink + '; text-align:left; cursor:pointer">' + (spc ? '<span style="width:48px; height:36px; border-radius:8px; background:#EEF0E6; color:' + mut + '; flex-shrink:0; display:flex; align-items:center; justify-content:center">' + ico(IC.box || 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8', 18) + '</span>' : pic(thumbOf(ru.type), 48, 36)) + '<span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:' + (on ? 600 : 500) + '; line-height:18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + (one == null ? '' : 'Pen ' + esc(ps[one].code) + ' · ') + esc(this.flTypeName(ru.type)) + '</span>' + (sub ? '<span style="display:block; font-size:12px; color:' + mut + '; line-height:16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + sub + '</span>' : '') + '</span>' + (on || spc ? '' : '<span style="flex-shrink:0; font-size:13px; color:' + mut + '">' + ru.n + (ru.n === 1 ? ' pen' : ' pens') + '</span>') + '</button>';
        // the picked group: what is asked on the left, its number in one column on the right, all of one width; the others are one line each
        const COL = 154, num = (key, aria, v, w, mode) => '<input data-fl-in="' + key + '" inputmode="' + (mode || 'decimal') + '" aria-label="' + aria + '" value="' + esc(F.rmIn && F.rmIn.k === key ? F.rmIn.v : v) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + '">';
        const line1 = (lb, small, ctl) => '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:52px"><span style="flex:1; min-width:0; font-size:14px; line-height:18px">' + lb + (small ? '<span style="display:block; font-size:12px; line-height:16px; color:' + mut + '">' + small + '</span>' : '') + '</span><span style="flex-shrink:0; width:' + COL + 'px; display:flex; align-items:center; justify-content:space-between">' + ctl + '</span></div>';
        const ty = this.M().types.find((x) => x.id === ru.type), bs = ty ? PEN_KIT.baseOf(ty) : '', grpPen = !spc && ty && !/^(gest|free|crate|diag|swing|twin|ffarrow|boar)$/.test(bs || ''), per = grpPen ? (ty.perPen || {})[ty.uses[0]] || 0 : 0;
        const l2 = !on || one != null ? '' : spc ? line1('Name', '', textIn('sp:' + k, 'Its name', F.rmIn && F.rmIn.k === 'sp:' + k ? F.rmIn.v : this.flTypeName(ru.type), COL, 'Name'))
          : line1('Pens', fresh ? 'up to ' + fmax + ' fit' : '', btn('nminus:' + k, ico(IC.minus), { aria: st === 2 ? 'Two fewer' : 'One fewer', bg: tint, keep: 1, color: ru.n <= st ? off : ink }) + field('rn:' + k, 'How many pens', F.rnTxt != null && F.rnRun === k ? F.rnTxt : ru.n, 58) + btn('nplus:' + k, ico(IC.plus), { aria: st === 2 ? 'Two more' : 'One more', bg: tint, keep: 1 }));
        // its size: across its front, and how deep it is
        const lp = on && grpPen && one == null ? line1('Pigs per pen', per > 1 ? (((x) => x < 1 ? x.toFixed(2) : Math.round(x * 10) / 10)(ru.w * ru.d / 10000 / per)) + ' m² each' : '', btn('ppn:' + k + ':-', ico(IC.minus), { aria: 'One pig fewer', bg: tint, keep: 1, color: per <= 1 ? off : ink }) + num('pp:' + k, 'Pigs per pen', per, 58, 'numeric') + btn('ppn:' + k + ':+', ico(IC.plus), { aria: 'One pig more', bg: tint, keep: 1 })) : '';
        const fl = on && one == null ? this.flFillWide(g, i, L, k) : null; if (fl) fillB = gap14 + btn('fillwide:' + k, 'Fill the gap: pens ' + m2(fl) + ' m wide', { w: 328, h: 48, bg: '#fff', fw: 500, keep: 1 });
        const l3 = one != null ? '' : on && side && ru.n > 1 ? '<div style="margin:-4px -8px 0">' + seg([['pat:same:' + k, pairI(0) + 'All the same', 'All the same way round'], ['pat:mirror-pairs:' + k, pairI(1) + 'In pairs', 'Mirrored in pairs: two and two share a side']], 'pat:' + pat + ':' + k) + '</div>' : on ? '<div style="height:4px"></div>' : '';
        // and what is done with the whole group
        const foot2 = !on ? '' : one != null ? '<div style="border-top:1px solid ' + line + '; margin:4px -8px 0 0">' + btn('onestore', ico(IC.box || 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8', 16) + 'Put a store here', { w: many ? 296 : 314, h: 48, fw: 500, aria: 'Put a store in the place of pen ' + esc(ps[one].code) }) + '</div><div style="display:flex; border-top:1px solid ' + line + '; margin:0 -8px 0 0">' + btn('ed:edit:' + k, ico(IC.pen, 16) + 'Edit pen', { w: many ? 148 : 157, h: 48, fw: 500, aria: 'Edit only pen ' + esc(ps[one].code) }) + '<span style="width:1px; margin:12px 0; background:' + line + '"></span>' + btn('onedel', ico(IC.trash, 16) + 'Delete pen', { w: many ? 147 : 156, h: 48, fw: 500, aria: 'Delete only pen ' + esc(ps[one].code), color: red }) + '</div>' : '<div style="display:flex; border-top:1px solid ' + line + '; margin:0 -8px 0 0">' + (spc ? '' : btn('ed:edit:' + k, ico(IC.pen, 16) + 'Edit pen', { w: many ? 148 : 157, h: 48, fw: 500, aria: ru.n === 1 ? 'Edit this pen' : 'Edit these ' + ru.n + ' pens' }) + '<span style="width:1px; margin:12px 0; background:' + line + '"></span>') + btn('delrun:' + k, ico(IC.trash, 16) + (spc ? 'Delete' : ru.n === 1 ? 'Delete pen' : 'Delete pens'), { w: spc ? 296 : many ? 147 : 156, h: 48, fw: 500, aria: spc ? 'Delete ' + esc(this.flTypeName(ru.type)) : ru.n === 1 ? 'Delete this pen' : 'Delete these ' + ru.n + ' pens', color: red }) + '</div>';
        const wdiv = k > 0 && ru.gap >= 40 ? '<div style="padding:5px 14px 5px ' + (many ? 32 : 14) + 'px; font-size:12px; line-height:16px; color:' + mut + '; background:' + tint + '">Walkway ' + m2(ru.gap) + ' m</div>' : '';
        return wdiv + '<div data-grow="' + k + '" style="display:flex; position:relative; background:#fff;' + (k ? ' border-top:1px solid ' + line + ';' : '') + '">' + grip + '<div style="flex:1; min-width:0; padding-right:8px">' + top + l2 + lp + l3 + foot2 + '</div></div>';
      });
      const listH = '<div data-grows="1" style="background:#fff; border-radius:14px; overflow:hidden">' + rowsH.join('') + '<div style="border-top:1px solid ' + line + '">' + act('pick:open', IC.plus, 'Add pens', { hh: 48 }) + '</div></div>';
      const turn = L.runs.length && !this.flIsSpace(L.runs[0].type) ? ((w) => act('turn', IC.turn, 'Turn the lane around', w ? { sub: w, hh: 60 } : { hh: 52 }))(this.flFaces(g, i, L)) : '';
      const xwB = n > 1 ? act('xw:open', 'M4 9h16 M4 15h16 M8 4v5 M16 4v5 M8 15v5 M16 15v5', 'Add a walkway across', { hh: 52 }) : '', dup = (L.runs.length && !L.row && !ln.inline ? act('duplane', IC.copy, 'Duplicate lane', { hh: 52 }) : ''), fmM = (v) => String(+(v / 100).toFixed(2));
      // moving: the lane is dragged by its letter, or the walkway to what stands on each side of it is typed (0 = against it)
      if (F.xw && F.xw.lane === i) {
        const x = F.xw, more = lanesAll.filter((q, k) => k !== i && k < g.lanes.length && q && q.runs.length).length > 0 && !L.row;
return head('Walkway across', 'Lane ' + esc(ln.name), 'xw:close') + body('<div style="height:6px"></div>' + (more ? grp([seg([['xw:all:0', 'This lane'], ['xw:all:1', 'All lanes']], 'xw:all:' + (x.all ? 1 : 0))]) + '<div style="height:12px"></div>' : '') + exact((x.wt != null ? x.wt : fmM(x.w)) + ' m', [row('After pen number', field('xwn', 'After which pen', x.nt != null ? x.nt : x.n, VAL)), row('Width, m', field('xww', 'Width in metres', x.wt != null ? x.wt : fmM(x.w), VAL))]) + '<div style="height:12px"></div>' + btn('xw:go', 'Add the walkway', { w: 328, h: 52, bg: ink, color: '#fff', fw: 600 }));
      }
      // the exact numbers of a lane: the pens of the group that is open, then how far it is to what stands round the lane (0 = against it)
      const kO = !many ? 0 : F.sel.run, ruO = kO != null ? L.runs[kO] : null, inp = (k, aria, v) => field(k, aria, F.rmIn && F.rmIn.k === k ? F.rmIn.v : v, VAL), pw = ruO && !ruO.space ? 'Pen ' : '', cap = (t) => (pw ? pw + t : t.charAt(0).toUpperCase() + t.slice(1));
      const sizes = (!ruO ? [] : [row(cap('width, m'), inp('pz:w:' + kO, 'How wide a pen is along the lane, in metres', m2(ruO.w))), row(cap('depth, m'), inp('pz:l:' + kO, 'How deep a pen is, in metres', m2(ruO.d))), kO > 0 ? row('Walkway before, m', inp('gw:' + kO, 'Walkway before these pens, in metres', m2(ruO.gap || 0))) : ''])
        .concat(this.flWalks(g, i).map((x) => row('To ' + esc(/^Lane/.test(x.name) ? 'l' + x.name.slice(1) : 'the ' + x.name.replace(/^The /, '').replace(/^(Left|Right|Front|Back) /, '').toLowerCase()) + ', m' + toI(this.flArrowTo(this.flRm(), this.flUV(g, L, L.um, (L.s + L.end) / 2), x.q)), inp('wk:' + x.side, 'Walkway to ' + esc(x.name.toLowerCase()) + ' in metres', m2(x.cm)))));
      const exactB = exact(ruO ? m2(ruO.w) + ' × ' + m2(ruO.d) + ' m' : '', sizes);
      // a new lane is named first (its pens are numbered from the name), then pens are added
      const nm = F.ren && F.nameV != null ? F.nameV : ln.name, ex = (x) => x ? 'Its pens: ' + esc(x) + '1, ' + esc(x) + '2, ' + esc(x) + '3…' : 'Type a letter';
      const nameRow = row('Name' + (L.runs.length ? '' : '<span data-nameex="1" style="display:block; font-size:12px; color:' + mut + '">' + ex(nm) + '</span>'), field('name', 'Lane name', nm, 154));
      const del = act('dellane', IC.trash, 'Delete lane', { color: red, hh: 52, aria: 'Delete lane ' + esc(ln.name) });
      // an empty lane beside one that has pens: the same again is one tap
      const lk = !L.runs.length && !L.row ? this.flLikeOf(g, i) : null, lkT = lk ? lk.runs.map((q) => q.n + ' × ' + this.flTypeName(q.type)).join(', ') : '';
      const sameB = lk ? btn('like', '<span style="text-align:center; min-width:0"><span style="display:block">Same as lane ' + esc(lk.name) + '</span><span style="display:block; font-size:12px; font-weight:400; opacity:.78; line-height:16px; max-width:296px; overflow:hidden; text-overflow:ellipsis">' + esc(lkT) + '</span></span>', { w: 328, h: 60, bg: '#fff', fw: 600 }) + this.flLikeAlt(g, i, lk).map((q) => '<div style="height:8px"></div>' + btn('like:' + q.i, '<span style="min-width:0; overflow:hidden; text-overflow:ellipsis">Same as lane ' + esc(q.name) + '<span style="font-weight:400; color:' + mut + '"> · ' + esc(q.runs.map((u) => u.n + ' × ' + this.flTypeName(u.type)).join(', ')) + '</span></span>', { w: 328, h: 48, bg: '#fff', fw: 600, aria: 'Same as lane ' + esc(q.name) })).join('') : '';
      return head('Lane ' + esc(ln.name), n ? n + (n === 1 ? ' pen' : ' pens') + this.flPlacesTx(all) : L.runs.length ? '' : 'No pens yet', 'selback') +
        body(L.runs.length ? '<div style="height:6px"></div>' + grp([nameRow]) + gap14 + listH + gap14 + exactB + fillB + gap14 + grp([dup, turn, xwB, del].filter(Boolean))
          : /* an empty lane: its name, the lane beside it again, and the pens to choose from, on one card */ '<div style="height:6px"></div>' + grp([nameRow]) + (sameB ? gap14 + sameB : '') + penList() + gap14 + grp([del]));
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
  flDupWay(r) { const p = this.FL.pk; if (!r.at || p.backSet) return; p.back = this.flDupMoves(r, false).length > this.flDupMoves(r, true).length; },
  flDupFrame(u) {
    const rm = this.flRm(), g = rm && this.flDupGhosts(rm.r); if (!g || !g.length) return null;
    const T = this.T, bx = rm.box.clone(), pts = []; g.forEach((q) => bx.expandByPoint(new T.Vector3(q.x0 + this.off.x, 0, q.z0 + this.off.z)).expandByPoint(new T.Vector3(q.x1 + this.off.x, 0, q.z1 + this.off.z)));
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
  flPickAt() { const F = this.FL; return F.pick || (F.sel && F.sel.lane != null ? { lane: F.sel.lane, at: null } : null); },
  // Add a walkway across: the line follows the pointer from one pair of pens to the next, and a click puts the walkway there
  flXwAt(L, n) { let v = null; L.ln.runs.forEach((u) => { if (u.space || v != null || u.i0 == null) return; if (n > u.i0 && n <= u.i0 + u.n) { const j = n - u.i0 - 1; v = L.s + u.off + (u.offs ? u.offs[j] : j * u.w) + (u.ws ? u.ws[j] : u.w); } }); return v; },
  flXwNear(e) {
    const F = this.FL, x = F.xw, rm = this.flRm(), L = x && this.flLane(this.flGeom(), x.lane), uv = rm && L && !L.row ? this.uvAt(e, rm) : null; if (!uv) return false; const v = uv[1] * 100, w0 = uv[0] * 100, g = this.flGeom(), tot = L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0), off = () => { if (x.hv != null) { x.hv = null; this.dirty = true; this.flBump(); } return false; };
    // (only over the pens it goes through: the way to the card leads over the rest of the room)
    const on = (x.all ? g.lanes.map((q, k) => this.flLane(g, k)).filter((q) => q && !q.row && q.runs.length) : [L]).some((q) => w0 > q.u0 - 25 && w0 < q.u1 + 25); if (!on || v < L.s - 60 || v > L.end + 60) return off();
    let best = null; for (let n = 1; n < tot; n++) { const w = this.flXwAt(L, n); if (w != null && (!best || Math.abs(w - v) < best.d)) best = { n: n, d: Math.abs(w - v) }; } if (!best) return off(); if (best.n !== x.hv) { x.hv = best.n; this.dirty = true; this.flBump(); } return true;
  },
  flXwDown(e) {
    e.preventDefault(); e.stopPropagation(); if (this.stopOrbit) this.stopOrbit(); let ok = this.flXwNear(e);
    const mv = (q) => { if (this.FL.xw) ok = this.flXwNear(q); }, up = () => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); this.flNoPick = performance.now(); this.flLaneT = performance.now(); const x = this.FL.xw; if (ok && x) { if (x.hv != null) { x.n = x.hv; x.nt = null; } this.flAct('xw:go'); } };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  },
  // Duplicate room: a copy is dragged to where it goes (or its place is clicked): beside the room on either side, some way off, or over a corridor in front of the door. The other copies follow
  flDupPlaces(r) {
    const p = this.FL.pk, was = Object.assign({}, p), out = [], live = this.flDupLive; this.flDupLive = true;
    // (each place with the usual gap, and how far a copy goes when the gap is a metre more)
    const g0 = this.flDupGap(r), get = (o) => { Object.assign(p, o); return this.flDupGhosts(r).slice(); };
    [[0, false], [0, true], [p.across || 150, false], [p.across || 150, true]].forEach((q) => { const o = { across: q[0], back: q[1] }; out.push(Object.assign({}, o, { g: get(Object.assign({ gap: g0 }, o)), g1: get(Object.assign({ gap: g0 + 100 }, o)) })); });
    delete p.gap; Object.assign(p, was, { across: was.across || 0, back: !!was.back }); this.flDupLive = live; return out;
  },
  flDupTo(r, places, i, X, Z) {
    const p = this.FL.pk, dn = this.flFacing(r) % 2 === 1, g0 = this.flDupGap(r), at = (q) => { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; return dn ? [z, x] : [x, z]; }, P = dn ? [Z, X] : [X, Z]; let best = null;
    places.forEach((o) => {
      const q = o.g[i], q1 = o.g1[i]; if (!q) return; const a = at(q), k = q1 ? at(q1)[0] - a[0] : 0, m = Math.abs(k) > 0.2 && Math.abs(k) < 60 ? Math.max(-g0 / 100, (P[0] - a[0]) / k) : 0, w = o.across ? P[1] - a[1] : 0, d = Math.hypot(P[0] - a[0] - k * m, o.across ? w * 0.6 : P[1] - a[1]) + Math.abs(m) * 0.15;
      if (!best || d < best.d - 1e-6) best = { d: d, o: o, a: a, m: m };
    }); if (!best) return;
    const o = best.o, ex = { across: o.across, back: o.back }; let gap = Math.round((g0 + best.m * 100) / 10) * 10; if (gap < 70) gap = 0; if (Math.abs(gap - g0) < 70) gap = g0; ex.gap = Math.min(10000, gap);
    if (o.across) { const R = this.fp(r), mid = dn ? (R.x0 + R.x1) / 2 : (R.z0 + R.z1) / 2, sg = Math.sign(best.a[1] - mid) || 1; let w = Math.round((o.across / 100 + sg * (P[1] - best.a[1])) * 10) * 10; if (Math.abs(best.a[1] - mid) < 1) w = o.across; if (Math.abs(w - 150) < 50) w = 150; ex.across = Math.max(150, Math.min(2000, w)); }
    if ((p.across || 0) !== ex.across || !!p.back !== ex.back || p.gap !== ex.gap) { Object.assign(p, ex, { backSet: true }); this.FL.dupgTxt = null; this.FL.dupcTxt = null; this.flBump(); }
  },
  flDupOver(e) { const r = this.flRoom(), q = this.pathGround(e); return !r || !r.at || !q ? -1 : this.flDupGhosts(r).findIndex((g) => q.x >= g.x0 && q.x <= g.x1 && q.z >= g.z0 && q.z <= g.z1); },
  flDupDown(e) {
    const r = this.flRoom(), q0 = this.pathGround(e); if (!r || !r.at || !q0) return false; const i = this.flDupOver(e); if (i < 0) return false; e.preventDefault(); e.stopPropagation(); if (this.stopOrbit) this.stopOrbit(); this.tw = null;
    const g = this.flDupGhosts(r)[i], c = [(g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2], pl = this.flDupPlaces(r); let moved = false; this.flDupLive = true;
    const mv = (ev) => { if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return; if (!moved) { moved = true; this.shield('grabbing'); } const q = this.pathGround(ev); if (q) this.flDupTo(r, pl, i, c[0] + q.x - q0.x, c[1] + q.z - q0.z); };
    const up = () => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); this.unshield(); this.flNoPick = performance.now(); this.flLaneT = performance.now(); const bb = this.flEl.getBoundingClientRect(), gs = this.flDupGhosts(r); this.flDupLive = false; if (moved && gs.some((g) => { const q = this.pathScr((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2), x = q.x - bb.left, y = q.y - bb.top; return x < 30 || y < 90 || x > bb.width - 390 || y > bb.height - 90; })) this.reframe(450); this.flBump(); };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true); return true;
  },
  // what is typed in the walkway across card, as it stands
  flXwRead() {
    const x = this.FL.xw; if (!x) return; const L = this.flLane(this.flGeom(), x.lane), tot = L ? L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0) : 2;
    if (x.nt != null) { const n = parseInt(x.nt, 10); if (n >= 1) x.n = Math.max(1, Math.min(tot - 1, n)); x.nt = null; }
    if (x.wt != null) { const c = this.flCm(x.wt, 20); if (c > 0) x.w = Math.max(40, Math.min(1000, c)); x.wt = null; }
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
    return Math.max(yard, ds.length ? Math.round(ds[(ds.length - 1) >> 1] * 100) : 0);
  },
  flRoomAct(k, v, w, el) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r) return false;
    if (k === 'dup') {
      const n = (x) => Math.max(1, Math.min(40, x)); if (F.dupTxt != null) { const t = parseInt(F.dupTxt, 10); F.dupTxt = null; if (t >= 1 && F.pk) F.pk.dup = n(t); }
      if (F.dupcTxt != null) { const c = this.flCm(F.dupcTxt, 20); F.dupcTxt = null; if (c > 0 && F.pk && F.pk.across) F.pk.across = Math.max(60, Math.min(2000, Math.round(c))); }
      if (F.dupgTxt != null) { const c = parseFloat(F.dupgTxt.replace(',', '.')); F.dupgTxt = null; if (c >= 0 && F.pk) F.pk.gap = Math.min(10000, Math.round(c * 100)); }
      if (v === 'row') { F.pk.across = 0; this.flDupWay(r); this.flBump(); return true; }
      if (v === 'cor') { F.pk.across = F.pk.across || 150; this.flDupWay(r); this.flBump(); return true; }
      if (v === 'on' || v === 'back') { F.pk.back = v === 'back'; F.pk.backSet = true; this.flBump(); return true; }
      if (v === 'along' || v === 'pairs') { F.pk.pairs = v === 'pairs'; this.flBump(); return true; }
      if (v === 'open') { F.pk = { k: 'room', dup: 1 }; this.flDupWay(r); F.focusReq = 'dupn'; } else if (v === 'close') F.pk = { k: 'room' };
      else if (v === 'less' || v === 'more') { F.pk.dup = n(F.pk.dup + (v === 'more' ? 1 : -1)); this.flDupWay(r); }
      else if (v === 'go') { const c = F.pk.dup, cor = F.pk.across || 0, gap = F.pk.gap != null ? F.pk.gap : this.flDupGap(r), o = { back: !!F.pk.back, pairs: !!F.pk.pairs }; this.flClearAll(); this.doDuplicate([r.id], c, false, gap, cor, o); return true; }
      this.flBump(); return true;
    }
    const dv = this.Dv().room[r.id];
    if (k === 'addcancel') { this.flAddOff(); return true; }
    if (k === 'devk') { F.addDev = F.addDev === v ? null : v; this.flBump(); return true; }
    if (k === 'devlane') { this.flAddDevLane(+v); return true; }
    if (k === 'dto') { this.flDoorSet(+v); return true; }
    if (k === 'dmain') { const i = F.pk && F.pk.i; if (i == null) return true; this.flop({ op: 'set_main_door', room: r.id, door: i }, 'Make this the main door'); const n = this.Dv().room[r.id], j = n ? n.doors.findIndex((x) => x.main) : -1; F.pk = { k: 'door', i: j >= 0 ? j : i }; this.flBump(); return true; }
    if (k === 'dwall') { this.flDoorWall(v); return true; }
    if (k === 'ddel') { this.flDoorDel(); return true; }
    if (k === 'dvdel') { this.flDevDel(); return true; }
    if (k === 'dvlane') { this.flDevLane(+v); return true; }
    if (k === 'rside') { const flip = v === 'R'; if ((r.aLeft === false) === flip) return true; this.flop({ op: 'set_room', room: r.id, aLeft: !flip }, 'Move lane A to the other side'); return true; }
    if (k === 'rmdel') { const id = r.id; this.flClearAll(); this.doDelete('room', [id]); return true; }
    return false;
  },
  // the room's name, size and the device code typed in the cards (Enter or leaving the field)
  flRoomIn(k, val, final) {
    const F = this.FL, r = this.flRoom(); if (!r) return;
    if (k === 'rmname') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const nm = String(val || '').trim();
      if (nm && nm !== r.name) this.flop({ op: 'rename', room: r.id, name: nm }, 'Rename the room'); else this.flBump();
      return;
    }
    if (k === 'ww') { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const m = parseFloat(String(val).replace(',', '.')); if (m >= 0) this.flWalkSet(m * 100); else this.flBump(); return; }
    if (k.indexOf('sp:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; this.flNameSpace(+k.slice(3), val); return; }
    if (k.indexOf('pz:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const q = k.split(':'), g = this.flGeom(), L = F.sel && this.flLane(g, F.sel.lane), ru = L && L.runs[+q[2]], t = ru && this.M().types.find((x) => x.id === ru.type), cm = this.flCm(val, t && !t.space && /^(gest|free|farrow)/.test(PEN_KIT.baseOf(t) || '') ? 10 : 60); if (cm > 0) this.flPenSize(+q[2], q[1], cm); else this.flBump(); return; }
    if (k.indexOf('pp:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const n = parseInt(val, 10); if (n >= 1 && n <= 999) this.flPenPigs(+k.slice(3), n); else this.flBump(); return; }
    if (k.indexOf('gw:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const m = parseFloat(String(val).replace(',', '.')), run = +k.slice(3), g = this.flGeom(), L = F.sel && this.flLane(g, F.sel.lane), ru = L && L.runs[run]; if (ru && m >= 0) { let cm = Math.min(3000, Math.round(m * 20) * 5); if (cm < 40) cm = 0; if (cm !== (ru.gap || 0)) { const res = this.flop({ op: 'set_run', room: r.id, lane: F.sel.lane, run: run, gap: cm }, 'Walkway in lane ' + L.ln.name); if (!res.problems.length && res.info) F.sel = { lane: F.sel.lane, run: res.info.run }; } } this.flBump(); return; }
    if (k.indexOf('wk:') === 0) { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const m = parseFloat(String(val).replace(',', '.')); if (m >= 0) this.flWalk(k.slice(3), m * 100, true); else this.flBump(); return; }
    if (k === 'drw') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const m = parseFloat(String(val).replace(',', '.')), i = F.pk && F.pk.k === 'door' ? F.pk.i : null, D = i != null && this.Dv().room[r.id].doors[i];
      if (D && m > 0 && Math.abs(m * 100 - D.w) >= 1) this.flop({ op: 'set_door', room: r.id, door: i, w: Math.round(m * 100) }, 'Change the width of the door'); else this.flBump();
      return;
    }
    if (k === 'dof') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const m = parseFloat(String(val).replace(',', '.')), i = F.pk && F.pk.k === 'door' ? F.pk.i : null, g = this.flGeom(), c = i != null && this.flDoorCorner(r, g, i);
      if (!c || !(m >= 0) || Math.abs(m * 100 - c.cm) < 5) { this.flBump(); return; }
      const o = m * 100 + c.w / 2, n0 = this.flNumFrom(); this.flop({ op: 'move_door', room: r.id, door: i, offset: Math.round(c.first ? o : c.len - o) }, 'Move the door'); this.flNumSay(n0); this.flBump(); return;
    }
    if (k === 'dw') { if (!final) { F.rmIn = { k: k, v: val }; return; } F.rmIn = null; const m = parseFloat(String(val).replace(',', '.')); if (m >= 0) this.flWalkSet(m * 100, this.flDoorWalk(this.flGeom())); else this.flBump(); return; }
    if (k === 'rmw' || k === 'rml') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const m = parseFloat(String(val).replace(',', '.'));
      if (!(m > 0)) { this.flBump(); return; }
      const s = this.flSize(r), cm = Math.round(m * 100); if (cm < 60 || cm > 30000) { this.flMsg('A side of a room is 0.6 to 300 m'); return; } const W = k === 'rmw' ? cm : s.W, L = k === 'rml' ? cm : s.L;
      if (W === s.W && L === s.L) { this.flBump(); return; }
      F.based = r.id; this.flEnsureBase();
      // (a new size is a new picture: the whole room comes into view)
      if (!this.flop({ op: 'set_room_size', room: r.id, w: W, l: L, clear: true, push: true }, 'Change the room size').problems.length) this.reframe(450);
      return;
    }
    if (k === 'dvcode') {
      if (!final) { F.dvIn = val; return; }
      F.dvIn = null; const d = F.pk && F.pk.k === 'dev' && this.Dv().room[r.id] && this.Dv().room[r.id].devices.find((x) => x.id === F.pk.id); if (!d) return;
      const code = String(val || '').trim();
      if (code !== (d.code || '')) this.flop({ op: 'set_device', room: r.id, device: d.id, code: code, model: d.model || '' }, code ? 'Give the ' + this.flDevName(d.kind).toLowerCase() + ' its code' : 'Take the code off the ' + this.flDevName(d.kind).toLowerCase()); else this.flBump();
    }
  },
  // ----- devices -----
  // a feeder device is the feed line (a pen's feeder is one of its parts: one name, one meaning)
  flDevName(kind) { if (kind === 'feeder') return 'Feed line'; const k = (this.devKinds ? this.devKinds() : []).find((x) => x.id === kind); return k ? k.name : 'Device'; },
  // what Add device offers: the room's smart devices. Heat lamps and moving floors are fitted in pens (a pen part), not here
  flDevGroups() {
    const have = {}; (this.devKinds ? this.devKinds() : []).forEach((x) => { have[x.id] = 1; });
    const G = [['Climate', [['climate', 'One for the room'], ['fan', 'On a wall'], ['temp', 'Hangs where it measures'], ['nh3', 'Hangs where it measures']]], ['Feed and water', [['feeder', 'Runs along a lane'], ['water', 'Meters a lane’s water']]], ['Watching', [['camera', 'Watches a lane'], ['scale', 'Weighs in a lane']]]];
    return G.map((g) => [g[0], g[1].filter((k) => have[k[0]])]).filter((g) => g[1].length);
  },
  flAddDevAt(e) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), kind = F.addDev; if (!r || !rm || !kind) return;
    const spot = this.deviceSpotAt(e, rm, kind); if (!spot || spot.pens) return;
    const res = this.flop(Object.assign({ op: 'add_device', room: r.id, kind: kind }, spot), 'Add a ' + this.flDevName(kind).toLowerCase());
    if (res.problems.length || !res.made || !res.made.length) return;
    this.flAddEnd(); this.flPick({ k: 'dev', id: res.made[res.made.length - 1] });
  },
  flAddDevLane(i) {
    const F = this.FL, r = this.flRoom(), kind = F.addDev, dv = this.Dv().room[r.id]; if (!kind || !dv) return;
    const pens = dv.pens.filter((p) => p.lane === i && p.shape == null).map((p) => p.code); if (!pens.length) return;
    const res = this.flop({ op: 'add_device', room: r.id, kind: kind, pens: pens }, 'Add a ' + this.flDevName(kind).toLowerCase());
    if (res.problems.length || !res.made || !res.made.length) return;
    this.flAddEnd(); this.flPick({ k: 'dev', id: res.made[res.made.length - 1] });
  },
  // a lane in the device card: all its pens on, or all off (one lane stays at least)
  flDevLane(k) {
    const F = this.FL, r = this.flRoom(), dv = this.Dv().room[r.id], d = dv && F.pk && dv.devices.find((x) => x.id === F.pk.id); if (!d) return;
    const ps = dv.pens.filter((p) => p.lane === k && p.shape == null).map((p) => p.code), all = ps.every((c) => d.pens.indexOf(c) >= 0);
    const next = all ? d.pens.filter((c) => ps.indexOf(c) < 0) : d.pens.concat(ps.filter((c) => d.pens.indexOf(c) < 0));
    if (!next.length) { this.flMsg('It serves one lane at least'); return; }
    const ln = this.flLn(this.flGeom(), k);
    this.flop({ op: 'set_device_pens', room: r.id, device: d.id, pens: next }, (all ? 'Take lane ' : 'Add lane ') + (ln ? ln.name : '') + (all ? ' off the ' : ' to the ') + this.flDevName(d.kind).toLowerCase());
  },
  flDevDel() {
    const F = this.FL, r = this.flRoom(), d = F.pk && F.pk.k === 'dev' ? F.pk.id : null; if (!r || !d) return;
    const x = (this.Dv().room[r.id].devices || []).find((q) => q.id === d), nm = x ? this.flDevName(x.kind) : 'Device';
    F.pk = null;
    const res = this.flop({ op: 'remove_device', room: r.id, device: d }, 'Delete the ' + nm.toLowerCase());
    if (!res.problems.length) this.flMsg(nm + ' deleted', true);
  },
  // a device marker: pressed and dragged it moves (along a wall, or in the room); just clicked it opens its card
  // a device that belongs to pens (a camera, a feed line) hangs at its lane: dragged over another lane it belongs to that one. More than one lane is picked on its card
  flDevPens(id) { const r = this.flRoom(), dv = r && this.Dv().room[r.id], d = dv && (dv.devices || []).find((x) => x.id === id); return !!d && d.serves === 'pens'; },
  flDevDown(L, ev) {
    if (ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r || !rm || !L.devId || F.ed) return;
    const id = L.devId, kind = L.devKind, x0 = ev.clientX, y0 = ev.clientY, n = (this.flDvN = (this.flDvN || 0) + 1);
    let moved = false, last = '';
    const free = this.devServes(kind) !== 'pens';
    // the lane under the pointer, else the nearest one
    const laneAt = (e) => { const uv = this.uvAt(e, rm), g = this.flGeom(); if (!uv) return null; const u = uv[0] * 100, v = uv[1] * 100, d = (a, lo, hi) => Math.max(0, lo - a, a - hi); let b = null; g.lanes.concat(g.ends).forEach((q, k) => { const L = this.flLane(g, k); if (!L || !L.runs || !L.runs.some((x) => !x.space && x.n)) return; const s = Math.hypot(d(u, L.u0, L.u1), d(v, L.s, L.end)); if (!b || s < b.s) b = { k: k, s: s, nm: L.ln.name }; }); return b; };
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      if (!free) {
        if (!moved) { moved = true; this.shield('grabbing'); this.stopOrbit(); this.tw = null; }
        const q = laneAt(e), dv = this.Dv().room[r.id]; if (!q || last === String(q.k)) return; last = String(q.k);
        const ps = dv.pens.filter((p) => p.lane === q.k && p.shape == null).map((p) => p.code), d = dv.devices.find((x) => x.id === id); if (!ps.length || !d || (d.pens.length === ps.length && ps.every((c) => d.pens.indexOf(c) >= 0))) return;
        this.say('Move the ' + this.flDevName(kind).toLowerCase() + ' to lane ' + q.nm, 'fl:dev:' + id + ':' + n);
        this.flRaw({ op: 'set_device_pens', room: r.id, device: id, pens: ps }); this.sync([r.id]); this.dirty = true; this.flBump(); return;
      }
      if (!moved) { moved = true; this.shield('grabbing'); this.stopOrbit(); this.tw = null; }
      const spot = this.deviceSpotAt(e, rm, kind); if (!spot || spot.pens) return;
      const key = JSON.stringify(spot); if (key === last) return; last = key;
      this.say('Move the ' + this.flDevName(kind).toLowerCase(), 'fl:dev:' + id + ':' + n);
      this.flRaw(Object.assign({ op: 'move_device', room: r.id, device: id }, spot)); this.sync([r.id]); this.dirty = true;
    };
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true);
      this.unshield(); this.flLaneT = performance.now();
      if (!(F.pk && F.pk.k === 'dev' && F.pk.id === id)) this.flPick({ k: 'dev', id: id }); else this.flBump();
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
  },
  // ----- doors -----
  // the place on a wall nearest the pointer (cm along the wall), two metres from another door; one wall only when given
  flDoorSpot(e, rm, skip, wallI, maxD) {
    if (!rm) return null;
    const uv = this.uvAt(e, rm); if (!uv) return null;
    const r = rm.r, g = this.E.roomGeom(r, this.tmap()), cps = this.E.cornersOf(r, g);
    const P = [uv[0] * 100, uv[1] * 100], sg = this.E.polyArea(cps) >= 0 ? 1 : -1;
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
    const horiz = Math.abs(best.tv) < 0.2;
    if (horiz) {
      // on the walls across the lanes a door lands on an aisle when it is near one
      const lanes = g.lanes.slice().sort((p, q) => p.x0 - q.x0), stops = []; let at = 0;
      lanes.forEach((ln) => { if (ln.x0 - at >= 60) stops.push((at + ln.x0) / 2); at = ln.x1; });
      if (g.dW - at >= 60) stops.push((at + g.dW) / 2);
      const pu = best.a[0] + best.tu * off; let su = Math.round(pu / 10) * 10;
      stops.forEach((c0) => { if (Math.abs(c0 - pu) < 30) su = c0; });
      off = (su - best.a[0]) / best.tu;
    }
    const own = skip >= 0 ? g.doors[skip] : null, set = own ? (own.set != null ? own.set : own.wall === best.i ? own.lim : undefined) : undefined, wd = this.E.doorWide(best.len, set), ed = this.E.doorEdge(best.len, set), raw = Math.round(off / 10) * 10; let wide = wd;
    off = Math.max(ed, Math.min(best.len - ed, raw));
    const others = g.doors.filter((x, k) => k !== skip && x.wall === best.i), clash = (o) => others.some((x) => this.E.doorClash(x, { offset: o, w: wd }));
    if (clash(off)) {
      const alt = []; others.forEach((x) => { const by = (x.w + wd) / 2 + 40; alt.push(x.offset - by, x.offset + by); });
      const ok = alt.filter((o) => o >= ed && o <= best.len - ed && !clash(o)).sort((p, q) => Math.abs(p - off) - Math.abs(q - off));
      // close by there is a place for a whole door; else it goes where the pointer is, as wide as the doors beside it leave room for
      const e0 = this.E.doorEdge(best.len, own && own.set != null ? own.set : 60), at = Math.max(e0, Math.min(best.len - e0, raw)), fit = this.E.doorFits(g.doors, best.i, best.len, at, own ? own.set : undefined, skip);
      if (ok.length && (!fit || Math.abs(ok[0] - raw) <= 50)) off = ok[0]; else if (fit) { off = at; wide = Math.max(40, Math.min(wd, 2 * (Math.min.apply(null, others.map((x) => Math.abs(x.offset - at) - (x.set != null ? x.w / 2 : Math.min(x.w, 60) / 2))) - 20), 2 * Math.min(at, best.len - at) - 20)); } else return null;
    }
    const out = !!(r.outline && r.outline.length);
    return { wall: best.i, wallName: out ? best.i : ['front', 'right', 'back', 'left'][best.i % 4], offset: Math.round(off), w: wide, dist: best.dist, horiz: horiz, pu: best.a[0] + best.tu * off, pv: best.a[1] + best.tv * off, nu: sg * best.tv, nv: -sg * best.tu };
  },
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
      const lo = [-TW - PAD, -PAD, -PAD], hi = [L + TW + PAD, TW + PAD, this.Y.WH]; let t0 = 0, t1 = Infinity;
      for (let k = 0; k < 3; k++) { if (Math.abs(sd[k]) < 1e-9) { if (so[k] < lo[k] || so[k] > hi[k]) return; continue; } const x = (lo[k] - so[k]) / sd[k], y = (hi[k] - so[k]) / sd[k]; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); }
      if (t0 > t1) return;
      if (!best || t0 < best.at - 1e-6) best = { at: t0, i: i, dist: 0, a: a, len: len, t: Math.max(0, Math.min(1, (so[0] + sd[0] * t0) / L)), tu: tu, tv: tv };
    });
    return best;
  },
  // Add door: the door shows on the wall under the pointer
  flDoorGhost(e) {
    const rm = this.flRm(), T = this.T; if (!rm) return;
    const sp = this.flDoorSpot(e, rm, -1, null, 160);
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
    const F = this.FL, r = this.flRoom(), rm = (L && L.rm) || this.flRm(); if (!r || !rm || F.ed || L.door == null) return;
    const i = L.door, d0 = rm.gm.doors[i], wallI = d0 ? d0.wall : null, side0 = ((this.flGeom() || { doors: [] }).doors[i] || {}).side, at0 = this.flDoorXZ(rm, i), x0 = ev.clientX, y0 = ev.clientY, n = (this.flDdN = (this.flDdN || 0) + 1);
    this.stopOrbit(); this.tw = null;
    let moved = false; const n0 = this.flNumFrom();
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      if (!moved) { F.pull = 'door'; this.flBump(); } moved = true;
      // a door goes round a corner once the pointer is a metre nearer to the other wall (one that joins two rooms stays on its wall)
      const c0 = rm.gm.doors[i], at = c0 ? c0.wall : wallI, here = this.flDoorSpot(e, rm, i, at), any = c0 && c0.to && c0.to.kind === 'room' ? null : this.flDoorSpot(e, rm, i, null), sp = any && here && any.wall !== at && here.dist - any.dist > 100 ? any : here; if (!sp) return;
      this.shield(sp.horiz ? 'ew-resize' : 'ns-resize');
      const cur = rm.gm.doors[i]; if (cur && cur.wall === sp.wall && Math.abs(cur.offset * 100 - sp.offset) < 1) return;
      this.say('Move the door', 'fl:door:' + r.id + ':' + n);
      this.flRaw({ op: 'move_door', room: r.id, door: i, wall: sp.wallName, offset: sp.offset }); this.sync([r.id]); this.dirty = true;
    };
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true);
      this.unshield(); this.flLaneT = performance.now(); F.pull = '';
      { const c1 = this.flGeom().doors[i]; if (moved && d0 && c1 && c1.main && c1.side && c1.side !== side0 && this.flBare(r)) {
        // (an empty room: its lanes will run away from the door, and the door stays where it was let go)
        const at = this.flDoorXZ(rm, i); this.flRaw({ op: 'face_room', room: r.id, to: (((Math.round((r.rot || 0) / 90)) % 4) + ['front', 'right', 'back', 'left'].indexOf(c1.side)) % 4 }); this.sync([r.id]);
        const rm2 = this.flRm(), k2 = this.flGeom().doors.findIndex((x) => x.main), sp = at && k2 >= 0 ? this.flDoorOff(rm2, k2, at) : null; if (sp != null) { this.flRaw({ op: 'move_door', room: r.id, door: k2, offset: sp }); this.sync([r.id]); } this.dirty = true; } }
      if (moved && d0) this.flPathsWith(at0, this.flDoorXZ(this.flRm(), i), side0 === (this.flGeom().doors[i] || {}).side);
      if (moved && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); // (the suggested way to it follows)
      if (!(F.pk && F.pk.k === 'door' && F.pk.i === i)) this.flPick({ k: 'door', i: i }); else this.flBump();
      if (moved) this.flNumSay(n0);
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
  },
  // where a door stands on the farm, and how far along its wall a point of the farm lies
  // the drawn paths that end at a door go along with it when it slides along its wall: the end, and the corner before it, so the path stays square
  flPathsWith(a, b, same) {
    if (!a || !b || !same || !this.pathDoc) return; const mx = b.x - a.x, mz = b.z - a.z; if (Math.hypot(mx, mz) < 5) return; const ops = [];
    this.pathDoc().forEach((p) => {
      if (p.auto) return; const pts = p.pts.map((q) => q.slice()); let hit = false;
      [[0, 1], [pts.length - 1, pts.length - 2]].forEach((e) => {
        const q = pts[e[0]], n = pts[e[1]]; if (Math.hypot(q[0] - a.x, q[1] - a.z) > 130) return; hit = true;
        if (pts.length === 2) { const mid = [Math.round((q[0] + n[0]) / 2), Math.round((q[1] + n[1]) / 2)], m2 = [mid[0] + mx, mid[1] + mz], end = [q[0] + mx, q[1] + mz]; pts.splice(0, 2, ...(e[0] ? [n, mid, m2, end] : [end, m2, mid, n])); return; }
        q[0] += mx; q[1] += mz; if (Math.abs((q[0] - mx - n[0]) * mx + (q[1] - mz - n[1]) * mz) < Math.hypot(mx, mz) * 30) { n[0] += mx; n[1] += mz; }
      });
      if (hit) ops.push({ op: 'remove_path', id: p.id }, { op: 'add_path', id: p.id, pts: pts.map((q) => [Math.round(q[0]), Math.round(q[1])]), w: p.w });
    });
    if (ops.length) { const off = (this.M().pathsOff || []).slice(); this.op(ops); if (off.length) this.M().pathsOff = off; else delete this.M().pathsOff; this.pathSig = ''; this.pathUiSig = ''; }
  },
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
    const F = this.FL; if (!F || F.ed || F.np) return;
    if (F.pk && F.pk.k === 'door') { this.flDoorDel(); return; }
    if (F.pk && F.pk.k === 'dev') { this.flDevDel(); return; }
    if (this.flOne() != null && !F.pick) { this.flOneDel(); return; }
    if (F.sel && F.sel.run != null && !F.pick) { this.flDelRun(F.sel.lane, F.sel.run); return; }
    if (F.sel && !F.pick) this.flDelLane(F.sel.lane);
  },
  // pointer moves with nothing held: the ghost of the door or device being added follows
  // the walkway under the pointer, when a click would pick it: shown, so it is seen that it can be picked
  flHovWalk(e, over) {
    const F = this.FL, rm = !F.add && !F.pick && !F.ed && !F.np && !F.drag && !F.gd && !F.choice && !F.count && !e.buttons && e.pointerType !== 'touch' && !(F.pk && F.pk.dup) ? this.flRm() : null;
    { const hw = over && !e.buttons && e.pointerType !== 'touch' && !this.IP && this.ui().view === 'room' ? this.flWallAt(e) : null; if ((hw && hw.s) !== (F.hovW && F.hovW.s)) { F.hovW = hw; const c = this.renderer && this.renderer.domElement; if (c) c.style.cursor = hw ? hw.cur : 'default'; this.flBump(); } }
    const uv = rm && over && !F.hovW ? this.uvAt(e, rm) : null; let pk = null;
    if (uv && uv[0] >= 0 && uv[0] <= rm.gm.dW && uv[1] >= 0 && uv[1] <= rm.gm.dL) { const u = uv[0] * 100, w = uv[1] * 100, h = this.flWalkList(this.flGeom()).filter((o) => u >= o.q[0] - 5 && u <= o.q[1] + 5 && w >= o.q[2] - 5 && w <= o.q[3] + 5)[0]; if (h) pk = h.pk; }
    const key = pk ? JSON.stringify(pk) : ''; if (key === (F.hov ? JSON.stringify(F.hov) : '')) return;
    F.hov = pk; const c = this.renderer && this.renderer.domElement; if (c) c.style.cursor = pk ? 'pointer' : 'default'; this.flBump();
  },
  flPtrMove(e) {
    const F = this.FL; if (!F || !this.flowOn()) return;
    const c = this.renderer && this.renderer.domElement, over = e.target === c; if (F.xw && !e.buttons) { if (over) this.flXwNear(e); if (c) c.style.cursor = 'pointer'; return; } if (F.pk && F.pk.dup && !e.buttons && c) c.style.cursor = over && this.flDupOver(e) >= 0 ? 'grab' : 'default'; if (!F.add || F.hov) this.flHovWalk(e, over); if (!F.add) return;
    if (F.add === 'door') { if (over) this.flDoorGhost(e); else if (this.dgh && this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } return; }
    if (F.add === 'dev' && F.addDev && this.devServes(F.addDev) !== 'pens') {
      const gh = this.flEl && this.flEl.querySelector('[data-devgh]'), rm = this.flRm(); if (!gh || !rm) return;
      const wall = this.devServes(F.addDev) === 'room', uv = over ? this.uvAt(e, rm) : null, inside = !!uv && uv[0] >= 0 && uv[0] <= rm.gm.dW && uv[1] >= 0 && uv[1] <= rm.gm.dL;
      if (!inside) { gh.style.display = 'none'; return; }
      let gx = e.clientX, gy = e.clientY; if (wall) { const w = ['x0', 'x1', 'z0', 'z1'].map((q) => { const n = this.flWallEnds(q), a = this.flWallScr(n.a[0], n.a[1]), z = this.flWallScr(n.b[0], n.b[1]), dx = z.x - a.x, dy = z.y - a.y, t = Math.max(0.03, Math.min(0.97, ((gx - a.x) * dx + (gy - a.y) * dy) / (dx * dx + dy * dy || 1))); return { x: a.x + dx * t, y: a.y + dy * t }; }).sort((m, n) => Math.hypot(m.x - gx, m.y - gy) - Math.hypot(n.x - gx, n.y - gy))[0]; gx = w.x; gy = w.y; }
      const b = this.flEl.getBoundingClientRect(); gh.style.display = 'flex'; gh.style.transform = 'translate(' + Math.round(gx - b.left - 20) + 'px,' + Math.round(gy - b.top - 20) + 'px)';
    }
  },
  // ----- the order of a lane's groups: by the handle in the lane card, or by dragging the group in the room -----
  flMoveRun(lane, run, to) {
    const F = this.FL, r = this.flRoom(); if (!r || run === to) { this.flBump(); return; }
    const ln = this.flLn(this.flGeom(), lane);
    const res = this.flop({ op: 'move_run', room: r.id, lane: lane, run: run, to: to }, 'Change the order in lane ' + (ln ? ln.name : ''));
    if (!res.problems.length && res.info) { F.sel = { lane: lane, run: res.info.run }; F.stay = true; /* (pens are counted along the lane: the ones that were not touched have other numbers now) */ this.flMsg('Pens in lane ' + (ln ? ln.name : '') + ' are numbered anew', true); }
  },
  flGripStart(e, el) {
    if (e.button !== 0) return;
    const F = this.FL, k = +el.getAttribute('data-grip'), list = this.flEl.querySelector('[data-grows]'); if (!list || !F.sel) return;
    const rows = Array.from(list.querySelectorAll('[data-grow]')), me = rows[k]; if (!me) return;
    e.preventDefault(); e.stopPropagation();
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
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); document.body.style.cursor = '';
      if (!moved) return;
      if (to !== k) this.flMoveRun(lane, k, to); else this.flBump();
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
  },
  // a lane picked by pulling it: the camera waits until it is let go, so that nothing slides under the pointer
  flPickQuiet(sel) { const rf = this.rf; this.flSelect(sel); this.rf = rf; this.stopOrbit(); this.tw = null; },
  // pens nobody picked yet are pulled like a room on the farm, unless their lane fills the view: then a pull looks round
  flPullable(L) { if (!L || L.row || !L.runs || !L.runs.length) return false; const rm = this.flRm(), g = this.flGeom(), P = rm && g ? this.flBand(rm, g, L, L.s, Math.max(L.end, L.s + 300), 0) : []; let a = 0; P.forEach((q, i) => { const w = P[(i + 1) % P.length]; a += q.x * w.y - w.x * q.y; }); return P.length > 2 && Math.abs(a) / 2 < this.W * this.H * 0.4; },
  // in the room: a group, pressed and dragged along its lane, goes to another place in it
  flGrpDown(hit, e) {
    if (!this.flowOn() || e.button !== 0 || e.altKey || !hit || !hit.pen) return false;
    const F = this.FL, p = hit.pen; if (!F || F.ed || F.add || F.drag || F.np || F.count || F.pick || p.shape != null || p.end != null || p.run == null) return false;
    const g = this.flGeom(), L = this.flLane(g, p.lane), rm = this.flRm(); if (!L || L.runs.length < 2 || !rm) return false;
    const mine = !!(F.sel && F.sel.lane === p.lane); if (!mine && (L.row || !this.flPullable(L))) return false;
    const vAt = (ev) => { const uv = this.uvAt(ev, rm); if (!uv) return null; return (rm.gm.vflip ? rm.gm.dL - uv[1] : uv[1]) * 100; };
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
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true);
      this.unshield(); F.gd = null; this.flLaneT = performance.now();
      if (!gd.on) { if (mine) this.flPenClick(p); else this.flSelect({ lane: p.lane, run: k }); return; }
      if (gd.to !== k) this.flMoveRun(p.lane, k, gd.to); else this.flBump();
      if (!mine) this.reframe(650, 'sel');
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
    return true;
  },
  // the group being dragged: its outline glides along the lane, a bar marks where it will go (no rebuild of the overlay)
  flGdShapes() {
    const F = this.FL, gd = F && F.gd, rm = this.flRm(), g = this.flGeom(); if (!gd || !gd.on || !rm || !g) return null;
    const L = this.flLane(g, gd.lane); if (!L) return null;
    const others = L.runs.filter((q, j) => j !== gd.run), pts = (ps) => ps.map((q) => Math.round(q.x) + ',' + Math.round(q.y)).join(' ');
    let vb = null;
    if (gd.to !== gd.run) vb = gd.to === 0 ? others[0].v0 - 30 : gd.to >= others.length ? others[others.length - 1].v1 + 30 : (others[gd.to - 1].v1 + others[gd.to].v0) / 2;
    const a = vb == null ? null : this.flScr(rm, L.u0 - 40, vb), b = vb == null ? null : this.flScr(rm, L.u1 + 40, vb);
    return { ghost: pts(this.flPoly(rm, L.u0 - 8, L.u1 + 8, gd.at, gd.at + gd.len).map((q) => q)), bar: a ? [a, b] : null };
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
  flNextName(r) { const used = {}; this.flRows(this.E.roomGeom(r, this.tmap())).forEach((l) => { used[l.name] = 1; }); for (let i = 0; i < 702; i++) { const c = this.letter(i); if (!used[c]) return c; } return '?'; },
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
    if (at === 'np') { F.np = {}; }
    if (at === 'newtype') { F.newType = 'our-crate'; F.sel = { lane: 0, run: null }; F.zoom = true; F.pick = { lane: 0, at: null }; }
    if (at === 'cont') F.noteLane = 3;
    if (at === 'move') F.mv = { lane: 1, left: 120, leftName: 'A', right: 120, rightName: 'C', held: true };
    if (at === 'deleted') { this.flEnsureBase('g2'); this.say('Delete lane B', 'h'); this.E.applyOps(this.M(), [{ op: 'remove_lane', room: 'g2', lane: 1 }], { mutate: true }); F.msg = 'Lane B removed · 8 pens'; F.msgUndo = true; }
  }
});
