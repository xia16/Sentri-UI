// flow.shape.js: a room that is no rectangle (round 34). Reshape walls, in the details of a room: every corner has a dot. Dragged into the room the corner is cut off there,
// which makes an L in one drag; the corners of a step move with their two walls and go when they are dragged onto the next one. The + on a wall moves a part of that wall:
// a notch, or a part that stands out. What a drag does to the line of the walls is worked out in layout.engine.js (dragCorner, cutWall, moveWall, dropCorner).
Object.assign(Component.prototype, {
  flOdd(r) { return !!(r && r.outline && r.outline.length > 4); },
  // the walls as flWallEnds takes them: the four sides on the farm, or one by one when a corner is cut off
  flSides(r) { return this.flOdd(r) ? r.outline.map((_, i) => 'e' + i) : ['x0', 'x1', 'z0', 'z1']; },
  // a point of the open room on the farm, in metres
  flFarm(u, v) { const p = this.E.worldAt(this.flRoom(), this.flGeom(), u, v); return [p.x / 100, p.z / 100]; },
  flEdgeEnds(i) {
    const g = this.flGeom(), o = this.E.cornersOf(this.flRoom(), g); if (!o[i]) return null; const e = this.E.edgeOf(o, i), T = g.TW, u = e.a[0] + e.nu * T, v = e.a[1] + e.nv * T, a = this.flFarm(u, v), q = this.flFarm(u + e.nu * 100, v + e.nv * 100);
    return { a: a, b: this.flFarm(u + e.tu * e.len, v + e.tv * e.len), out: [q[0] - a[0], q[1] - a[1]] };
  },
  // the wall that lies at this point now: a wall that is dragged past another one gets another number
  flEdgeAt(x, z, out) { let b = null; this.E.cornersOf(this.flRoom(), this.flGeom()).forEach((_, i) => { const w = this.flEdgeEnds(i); if (w.out[0] * out[0] + w.out[1] * out[1] < 0.9) return; const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], t = Math.max(0, Math.min(1, ((x - w.a[0]) * dx + (z - w.a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - w.a[0] - dx * t, z - w.a[1] - dz * t); if (!b || d < b.d) b = { d: d, i: i }; }); return b ? 'e' + b.i : ''; },
  // how far the walls that run the same way lie from wall i, cm: a wall that is moved catches on them
  flEdgeLines(o, i) { const e = this.E.edgeOf(o, i); return o.map((p) => (p[0] - e.a[0]) * e.nu + (p[1] - e.a[1]) * e.nv).filter((d) => Math.abs(d) > 1); },
  // how far a lane may go on behind s: the wall there
  flFar(g, u0, u1, s) { const r = this.flRoom(); return this.flOdd(r) ? this.E.wallsRound(r, g, u0, u1, s, s + 10).back : this.flWall(g); },
  // how long an empty lane is for pens of this kind, where they start behind a cut-off corner; else null
  flOddFit(r, lane, L, tid) {
    if (!this.flOdd(r) || L.row || L.runs.length) return null; const c = this.E.applyOps(this.M(), [{ op: 'add_run', room: r.id, lane: lane, type: tid, n: 1 }]), q = !c.problems.length && c.doc.rooms.find((x) => x.id === r.id); if (!q) return null;
    const g = this.E.roomGeom(q, this.E.typesMap(c.doc)); return this.flFit(g, lane, this.flLane(g, lane).s);
  },
  // does everything stand inside, on this copy of the farm, the new lane without pens too?
  flOddOk(doc, r) { const g = this.E.roomGeom(r, this.E.typesMap(doc)); return !this.E.derive(doc).room[r.id].outside && g.lanes.every((l) => !l.empty || this.flInside(g, [l.x0, l.x1, g.v0 + l.voff, g.v0 + l.voff + 200], -2)); },
  // is this stretch of floor (as a lane is counted, m cm wider all round) inside the walls?
  flInside(g, q, m) { const r = this.flRoom(); if (!this.flOdd(r)) return true; const f = (v) => (g.vflip ? g.dL - v : v); return !this.E.outOf(r.outline, [[q[0] - m, f(q[2] - m)], [q[1] + m, f(q[2] - m)], [q[1] + m, f(q[3] + m)], [q[0] - m, f(q[3] + m)]]); },
  // pens in a corner that was cut off at the start of their lane: where the lane can start instead, at the wall behind it. Only when all pens stand inside then
  flOddFront() {
    const F = this.FL, r = this.flRoom(), key = this.dv + ':' + r.id; if (F.oddF && F.oddF.key === key) return F.oddF.q; const g = this.flGeom(), dv = this.Dv().room[r.id], q = []; F.oddF = { key: key, q: null };
    g.lanes.forEach((ln, i) => { const ps = dv.pens.filter((p) => p.lane === i && p.end == null).sort((a, b) => a.j - b.j), L = this.flLane(g, i); if (ln.inline || !ps.length || !ps[0].outside) return; const at = r.outline.map((p) => (g.vflip ? g.dL - p[1] : p[1])).filter((v) => v > L.s && v < L.end && this.flInside(g, [L.u0, L.u1, v, v + ps[0].w], -2)).sort((a, b) => a - b)[0]; if (at != null) q.push({ lane: i, to: at }); });
    if (q.length) { const res = this.E.applyOps(this.M(), q.map((x) => ({ op: 'set_walkway', room: r.id, lane: x.lane, side: 'front', to: x.to }))); if (!res.problems.length && !this.E.derive(res.doc).room[r.id].outside) F.oddF.q = q; }
    return F.oddF.q;
  },
  // the pens that do not stand inside go, the others stay where they are: those at the start of a lane, and else all from the first one on
  flOddKeep() {
    const r = this.flRoom(), id = r.id, ops = []; let M = this.M();
    for (let k = 0; k < 6; k++) {
      const g = this.E.roomGeom(M.rooms.find((x) => x.id === id), this.E.typesMap(M)), ps = this.E.derive(M).room[id].pens, now = [];
      g.lanes.concat(g.ends).forEach((ln, i) => {
        const mine = ps.filter((p) => p.lane === i && p.shape == null).sort((a, b) => a.j - b.j); if (!mine.some((p) => p.outside)) return; const L = this.flLane(g, i), ok = mine.findIndex((p) => !p.outside), first = L.runs[0], st = this.flStep(first.type), lead = !L.row && !ln.inline && ok > 0 && ok < first.n ? Math.ceil(ok / st) * st : 0;
        if (lead > 0 && lead < first.n) { const p = mine[lead], v = g.vflip ? g.dL - p.v : p.v; now.push({ op: 'set_run', room: id, lane: i, run: 0, n: first.n - lead, front: true }, { op: 'set_walkway', room: id, lane: i, side: 'front', to: Math.round(v - p.w / 2) }); return; }
        const f = mine.findIndex((p) => p.outside); let i0 = L.runs.reduce((a, u) => a + (u.space ? 0 : u.n), 0);
        for (let j = L.runs.length - 1; j >= 0; j--) { const u = L.runs[j]; if (u.space) continue; i0 -= u.n; const s = this.flStep(u.type), n = Math.max(0, Math.min(u.n, Math.floor((f - i0) / s) * s)); if (n < u.n) now.push(n ? { op: 'set_run', room: id, lane: i, run: j, n: n } : { op: 'remove_run', room: id, lane: i, run: j }); }
      });
      if (!now.length) break; const res = this.E.applyOps(M, now); if (res.problems.length) break; M = res.doc; ops.push(...now);
    }
    return ops;
  },
  flShapeAct(v) {
    const F = this.FL, r = this.flRoom();
    if (v === 'open') F.pk = { k: 'room', shape: true, c: null }; else if (v === 'close') F.pk = { k: 'room' };
    else if (v === 'del') { const c = F.pk && F.pk.c; if (c == null) return true; const res = this.flop({ op: 'remove', room: r.id, corner: c, push: true }, 'Delete a corner'); if (!res.problems.length && F.pk) F.pk.c = null; }
    else if (v === 'rect') { const s = this.flSize(r), o = r.outline, u = Math.min(...o.map((p) => p[0])), w = Math.min(...o.map((p) => p[1])); this.flop({ op: 'set_outline', room: r.id, outline: [[u, w], [u + s.W, w], [u + s.W, w + s.L], [u, w + s.L]], clear: true, push: true }, 'Make the room a rectangle'); F.pk.c = null; }
    this.flBump(); return true;
  },
  // Reshape walls with pens that do not fit: the card that says so lies over the back of the room, and there are corners there to drag
  flTop() { const p = this.FL && this.FL.pk, r = p && p.shape && this.flRoom(), d = r && this.Dv().room[r.id]; return d && d.outside ? 180 : 96; },
  // the dots on the corners and the + on the walls
  flShapeDots(out, dot, WB) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom(), o = this.E.cornersOf(r, g), bb = this.flEl.getBoundingClientRect(), T = g.TW / 2, C = [], see = (p) => p.x >= 16 && p.x <= WB - 8 && p.y >= 84 && p.y <= this.H - 16;
    if (F.pk.c != null && F.pk.c >= o.length) F.pk.c = null;
    o.forEach((_, i) => { const e = this.E.edgeOf(o, i), h = this.E.edgeOf(o, (i + o.length - 1) % o.length), n = [e.nu + h.nu, e.nv + h.nv], f = this.flFarm(o[i][0] + n[0] * T, o[i][1] + n[1] * T), q = this.flFarm(o[i][0] + n[0] * 100, o[i][1] + n[1] * 100), a = this.flWallScr(f[0], f[1]), b = this.flWallScr(q[0], q[1]); C.push({ x: a.x - bb.left, y: a.y - bb.top, d: { x: b.x - a.x, y: b.y - a.y } }); });
    // (the corners of a small step lie on each other on the screen: their dots stand 30 px apart, so that each can be taken)
    if (!F.pull) for (let k = 0, on = true; on && k < 60; k++) { on = false; C.forEach((a, i) => C.slice(i + 1).forEach((c) => { let x = c.x - a.x, y = c.y - a.y, d = Math.hypot(x, y); if (d >= 29.5) return; if (d < 1) { x = 1; y = 0.5; d = 1.1; } const m = (30 - d) / 2 / d; a.x -= x * m; a.y -= y * m; c.x += x * m; c.y += y * m; on = true; })); }
    if (!F.pull) o.forEach((_, i) => { const a = C[i], b = C[(i + 1) % C.length], p = Math.hypot(a.x - b.x, a.y - b.y) < 110 ? null : this.flWallGrip('e' + i); if (p && see(p) && !C.some((c) => Math.hypot(c.x - p.x, c.y - p.y) < 46)) out.push(dot(p.x, p.y, 'data-pull="mid:' + i + ':' + p.t + '"', 'Move a part of this wall')); });
    C.forEach((c, i) => { const live = F.pull === 'corner' ? F.pk.c === i : !F.pull && F.pk.c === i; if (see(c) && (!F.pull || live)) out.push(this.flGripH('data-pull="' + (this.E.stepCorner(o, i) ? 'step' : 'corner') + ':' + i + '"', c, c.d, live, 'Corner ' + (i + 1) + ' of the room')); });
  },
  // a dot is dragged over the ground: set gets how far, in cm across the room and along it, and gives the new walls (null: they can't be so). What was
  // the room before the drag is put back every time, so a drag is one step back and the walls never remember where the pointer went
  flShapePull(ev, i, set, done) {
    const F = this.FL, r = this.flRoom(); if (!r || !r.at) return; const letGo = this.flHoldBase(r), g = this.flGeom(), o0 = this.E.cornersOf(r, g).map((p) => p.slice()), M = this.M(), all = M.rooms.concat(M.zones, M.sections), snap = all.map((q) => JSON.stringify(q)), key = 'fl:shape:' + r.id + ':' + Date.now();
    const P = this.flFarm(o0[i][0], o0[i][1]), A = this.flFarm(o0[i][0] + 100, o0[i][1]), B = this.flFarm(o0[i][0], o0[i][1] + 100), U = [A[0] - P[0], A[1] - P[1]], V = [B[0] - P[0], B[1] - P[1]], last = { s: JSON.stringify(o0), t: o0 }; let did = false, off = false, grew = '';
    const put = () => { const ch = []; all.forEach((q, k) => { if (JSON.stringify(q) === snap[k]) return; ch.push(q.id); Object.keys(q).forEach((x) => delete q[x]); Object.assign(q, JSON.parse(snap[k])); }); return ch; };
    const go = (t) => { grew = ''; if (JSON.stringify(t) === JSON.stringify(o0)) { this.bump(); return true; } const res = this.flRaw({ op: 'set_outline', room: r.id, outline: t, clear: true, push: true }); grew = this.flTold(res); return !res.problems.length; };
    const use = (t) => {
      const s = t && JSON.stringify(t); if (!t || s === last.s) return false; did = true; this.flMsgOld(); this.say('Reshape the walls', key); const ids = new Set(put()); let ok = go(t); if (ok) { last.s = s; last.t = t; } else { put(); go(last.t); }
      M.rooms.forEach((q, k) => { if (JSON.stringify(q) !== snap[k]) ids.add(q.id); }); ids.add(r.id); this.sync([...ids]); this.dirty = true; return ok;
    };
    const at = (d) => this.flWallScr(P[0] + (d.x || 0), P[1] + (d.z || 0));
    // (Esc while the button is down: the walls are as they were, and there is no step to undo)
    const esc = (e) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); off = true; if (!did) return; const h = this.hist, top = h && h.past[h.past.length - 1]; use(o0); letGo(); did = false; F.pk.c = null; this.hlbl = ''; if (top && top.key === key && top.json === this.hjson()) { h.past.pop(); h.cur = top.json; } this.flBump(); };
    document.addEventListener('keydown', esc, true);
    this.flEdgePull(ev, (x) => at({ x: x || 0, z: x || 0 }), (d) => { if (off) return; F.pull = 'corner'; const t = set(o0, (d.x * U[0] + d.z * U[1]) * 100, (d.x * V[0] + d.z * V[1]) * 100); use(t); F.pk.c = this.flShapeCorner(o0, t || last.t); this.flBump(); }, (moved) => {
      document.removeEventListener('keydown', esc, true); F.pull = ''; if (!moved) done(o0, use); if (!did) letGo(); else if (this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true); if (did && grew) this.flMsg(grew, true); this.flBump(); if (did && this.flIn0 && !this.flAllIn()) this.reframe(450, 'fit');
    }, (x, y) => { const d = { x: 0, z: 0 }; for (let k = 0; k < 8; k++) { const p = at(d), a = at({ x: d.x + 0.5, z: d.z }), b = at({ x: d.x, z: d.z + 0.5 }), m = [(a.x - p.x) * 2, (b.x - p.x) * 2, (a.y - p.y) * 2, (b.y - p.y) * 2], q = m[0] * m[3] - m[1] * m[2] || 1, ex = x - p.x, ey = y - p.y, lim = (v) => Math.max(-15, Math.min(15, v)); d.x += lim((ex * m[3] - ey * m[1]) / q); d.z += lim((ey * m[0] - ex * m[2]) / q); } return d; });
  },
  // a step of 10 cm, or a line near it: kept until the hand is a third of a step past the edge
  flStepOn(v, was, L) { return was != null && Math.abs(v - was) <= 8 ? was : this.E.catchOn(v, L, 15); },
  // the corner under the pointer after a drag: the one that is new, the inner one of a step first
  flShapeCorner(o0, t) { const o = this.E.cornersOf(this.flRoom(), this.flGeom()), is = (p) => !o0.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1); if (!t || t.length !== o.length || t.length < 5) return null; const k = t.map((p, i) => i).filter((i) => is(t[i])), c = k.find((i) => this.E.innerCorner(t, i)); return c != null ? c : k.length ? k[0] : null; },
  flCornerStart(ev, i) {
    const F = this.FL, on = F.pk && F.pk.c; F.pk = { k: 'room', shape: true, c: i };
    let u0, v0; this.flShapePull(ev, i, (o, du, dv) => { const c = o[i], L = (k) => o.map((p) => p[k]); return this.E.dragCorner(o, i, [u0 = this.flStepOn(c[0] + du, u0, L(0)), v0 = this.flStepOn(c[1] + dv, v0, L(1))]); }, () => { F.pk.c = on === i ? null : i; });
  },
  flMidStart(ev, i, t0) {
    const F = this.FL; F.pk = { k: 'room', shape: true, c: null }; const E = this.E;
    const cut = (o, by, cm) => { const e = E.edgeOf(o, i), w = Math.round(Math.max(60, e.len / 2) / 10) * 10; let a = Math.max(0, Math.min(e.len - w, Math.round((e.len * t0 - w / 2 + by) / 10) * 10)); if (a < 40) a = 0; if (e.len - w - a < 40) a = e.len - w; return E.cutWall(o, i, a, a + w, cm); };
    let b0, c0; this.flShapePull(ev, i, (o, du, dv) => { const e = E.edgeOf(o, i); return cut(o, b0 = this.stepAt(du * e.tu + dv * e.tv, b0, 10), c0 = this.flStepOn(du * e.nu + dv * e.nv, c0, this.flEdgeLines(o, i).concat(0))); }, (o, use) => {
      // (only clicked: a notch of a metre, where no pens stand if there is such a place on this wall)
      const r = this.flRoom(), past = () => ((this.Dv().room[r.id] || {}).pens || []).filter((p) => p.outside).length, n = past(), l = E.edgeOf(o, i).len; [0, -l, l, 0].some((by) => use(cut(o, by, -100)) && past() <= n); F.pk.c = null;
    });
  }
});
