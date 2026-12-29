const P=require('./pp.cjs');const R=String.raw;
P('flow.ui.js',[
// 1 size fixed at first edit
[R`  flEnsureBase() {
    const r = this.flRoom(); if (!r || (r.outline && r.outline.length)) return;
    const g = this.flGeom(); if (!g) return; const b = r.base || {};
    if ((b.w || 0) >= g.W - 1 && (b.l || 0) >= g.L - 1) return;
    this.E.applyOps(this.M(), [{ op: 'set_room', room: r.id, base: { w: Math.round(g.W), l: Math.round(g.L) } }], { mutate: true });
  },`,
R`  flEnsureBase(rid) {
    const r = rid ? this.roomById(rid) : this.flRoom(); if (!r || (r.outline && r.outline.length)) return;
    const g = this.E.roomGeom(r, this.tmap()); if (!g) return;
    this.E.applyOps(this.M(), [{ op: 'set_room_size', room: r.id, w: Math.round(g.W), l: Math.round(g.L) }], { mutate: true });
  },
  // the room's walls in cm: across and along
  flSize(r, g) { r = r || this.flRoom(); g = g || this.flGeom(); let W = g.W; if (r && r.outline && r.outline.length) { const xs = r.outline.map((p) => p[0]); W = Math.max.apply(0, xs) - Math.min.apply(0, xs); } return { W: Math.round(W), L: Math.round(this.flWall(g)) }; },
  flRoomSize(axis, dm) {
    const r = this.flRoom(); if (!r) return;
    this.FL.based = r.id; this.flEnsureBase();
    const s = this.flSize(r), W = Math.max(300, s.W + (axis === 'w' ? dm * 100 : 0)), L = Math.max(300, s.L + (axis === 'l' ? dm * 100 : 0));
    if (W === s.W && L === s.L) return;
    this.flop({ op: 'set_room_size', room: r.id, w: W, l: L, clear: true }, 'Change the room size', 'fl:size:' + this.FL.selN + ':' + axis);
    this.flBump();
  },`],
// 2 toast
[R`this.flMsgT = setTimeout(() => { if (this.FL && this.FL.msg === t) { this.FL.msg = ''; this.FL.msgUndo = false; this.flBump(); } }, undo ? 6000 : 2600); },`,
 R`if (!undo) this.flMsgT = setTimeout(() => { if (this.FL && this.FL.msg === t) { this.FL.msg = ''; this.FL.msgUndo = false; this.flBump(); } }, 2600); },`],
[R`    if (label) this.say(label, key);
    const res = this.flRaw(ops);`, R`    if (this.FL.msgUndo) { this.FL.msg = ''; this.FL.msgUndo = false; }
    if (label) this.say(label, key);
    const res = this.flRaw(ops);`],
[R`    F.sel = sel; F.selN++; F.count = null;`, R`    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    F.sel = sel; F.selN++; F.count = null;`],
// 3 back from a run goes to the room
[R`if (F.sel && F.sel.run != null) { this.flSelect({ lane: F.sel.lane, run: null }); return true; }`, R`if (F.sel && F.sel.run != null) { this.flSelect(null); return true; }`],
// flFree: keep clear of the 3D | Plan controls
[R`      const x = Math.max(12, Math.min(W, c.x)), y = Math.max(84, Math.min(H, c.y));`, R`      const x = Math.max(12, Math.min(W, c.x)); let y = Math.max(84, Math.min(H, c.y));
      if (x < 304 && y + h > 752) y = Math.max(84, 752 - h);`],
// count: prefill and remember
[R`    const fit = joinAt ? 1 : Math.max(1, Math.floor(this.flFit(g, tg.lane, at0) / pw));
    const o = { op: 'add_run', room: r.id, lane: tg.lane, type: tid, n: fit };`,
R`    const fit = joinAt ? 1 : Math.max(1, Math.floor(this.flFit(g, tg.lane, at0) / pw));
    const n0 = joinAt ? 1 : Math.min(fit, this.FL.lastN || (pw >= 300 ? 1 : 10));
    const o = { op: 'add_run', room: r.id, lane: tg.lane, type: tid, n: n0 };`],
[R`    const F = this.FL; F.count = null; F.countClosedAt = performance.now();`, R`    const F = this.FL; if (!remove && c.n > 1) F.lastN = c.n; F.count = null; F.countClosedAt = performance.now();`],
[R`'<div style="font-size:14px; font-weight:600; margin-bottom:8px">How many?</div>`, R`'<div style="font-size:14px; font-weight:600; margin-bottom:8px; display:flex; justify-content:space-between; align-items:baseline">How many?' + (c.fit > 1 ? '<span style="font-size:12px; font-weight:400; color:' + mut + '">up to ' + c.fit + ' fit</span>' : '') + '</div>`],
// full lane: make room wider
[R`  flFrame(u) {`, R`  flFrame(u) {`],
]);
