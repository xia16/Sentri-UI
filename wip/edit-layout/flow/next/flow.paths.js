// ======================= paths on the site, and rooms in sequence (round 9) =======================
// A path is a walkway between rooms: points in cm, site coordinates (as a room's at), width w cm (default 120): document field
// `paths`. In Edit layout, at the farm, a zone or a section, every path can be picked (its card in the side panel: width,
// length, Delete), dragged to move it, reshaped by dragging its points, deleted. Add path in the top bar draws one freely,
// point by point. Sentri can also suggest them (More > Suggest paths): from each room's door, round the rooms, out to the road.
// Rooms are moved by pressing and holding them, then dragging; a room snaps against another so walls touch and doors line up.
// A door records what is on its other side (engine: door.to); the door card asks through flDoorTo / flDoorSetTo / flDoorOptions.
Object.assign(Component.prototype, {
  // the levels where paths are edited: Edit layout, outside a room
  pathLevel(u) { u = u || this.ui(); return !!(this.FLOWMODE && u.vm === 'edit' && u.view !== 'room' && u.ready && u.mode !== 'intro' && !this.IP); },
  // drawing a new path: a click on the map adds a point (the board asks this)
  pathOn(u) { return this.pathLevel(u) && !!this.pathDraw; },
  pathDoc() { return (this.M() && this.M().paths) || []; },
  PATH_W: 1.2,
  pathWm(p) { return ((p && p.w) || 120) / 100; },
  pathPts(p) { return p.pts.map((q) => ({ x: q[0] / 100, z: q[1] / 100 })); },
  // a door of the room leads into another room (a doorway): no path starts there
  pathDoorLinked(r, k) { const x = r && Array.isArray(r.doors) ? r.doors[k] : null; return !!(x && x.to && x.to.kind === 'room'); },
  // where each room is entered from the yard: its main door (or another door if the main one opens into another room),
  // at the wall and 1.8 m out from it (site metres). A room reached only through another room gets no path.
  pathDoors() {
    const o = this.off, out = [];
    (this.rooms || []).forEach((rm) => {
      if (!rm.gm) return;
      const ds = (rm.DR || []).filter((x) => !this.pathDoorLinked(rm.r, x.k)), d = ds.find((x) => x.main) || ds[0]; if (!d) return;
      const at = (k) => { const w = this.wpos(rm, d.px + d.nx * (rm.gm.TW + k), 0, d.pz + d.nz * (rm.gm.TW + k)); return { x: w.x - o.x, z: w.z - o.z }; };
      out.push({ rid: rm.id, door: at(0.05), a: at(1.8) });
    });
    return out;
  },
  // every door a path can start or end at (not the doorways between rooms): site metres, a little out from the wall
  pathDoorSpots() {
    if (this.pathDsK === this.dv && this.pathDs) return this.pathDs;
    const out = [];
    this.E.doorSites(this.M()).forEach((s) => { if (s.to && s.to.kind === 'room') return; out.push({ rid: s.room, k: s.k, main: s.main, x: s.x / 100 + s.nx * 0.05, z: s.z / 100 + s.nz * 0.05, sx: s.x / 100 + s.nx * 0.7, sz: s.z / 100 + s.nz * 0.7 }); });
    this.pathDsK = this.dv; this.pathDs = out;
    return out;
  },
  pathObstacles() { return this.M().rooms.map((r) => { const f = this.fp(r); return { x0: f.x0 - 0.45, z0: f.z0 - 0.45, x1: f.x1 + 0.45, z1: f.z1 + 0.45 }; }); },
  // the yard road along the front of the biggest zone (as the landscape draws it): its near edge
  pathRoad() {
    const zs = this.M().zones.map((z) => this.rectOf('zone', z.id)).filter((r) => r && !r.empty);
    if (!zs.length) return null;
    const big = zs.slice().sort((a, c) => (c.x1 - c.x0) * (c.z1 - c.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))[0];
    return { x0: big.x0 - 3.2, x1: big.x1 + 3.2, z: big.z1 + 7.2 - 2.5 };
  },
  // a way from A to B with straight legs only, round every room: an L, or a Z along a corridor; the shortest with the fewest bends
  pathRoute(A, B, obs) {
    const hits = (p, q, r) => Math.min(p.x, q.x) < r.x1 && Math.max(p.x, q.x) > r.x0 && Math.min(p.z, q.z) < r.z1 && Math.max(p.z, q.z) > r.z0;
    let best = null;
    const tryR = (pts) => {
      let len = 0;
      for (let i = 0; i < pts.length - 1; i++) { if (obs.some((r) => hits(pts[i], pts[i + 1], r))) return; len += Math.abs(pts[i + 1].x - pts[i].x) + Math.abs(pts[i + 1].z - pts[i].z); }
      const cost = len + 4 * (pts.length - 2);
      if (!best || cost < best.cost) best = { pts: pts, cost: cost };
    };
    tryR([A, { x: B.x, z: A.z }, B]); tryR([A, { x: A.x, z: B.z }, B]);
    obs.forEach((r) => {
      [r.z0 - 0.9, r.z1 + 0.9].forEach((zm) => tryR([A, { x: A.x, z: zm }, { x: B.x, z: zm }, B]));
      [r.x0 - 0.9, r.x1 + 0.9].forEach((xm) => tryR([A, { x: xm, z: A.z }, { x: xm, z: B.z }, B]));
    });
    if (!best) return null;
    return { pts: this.pathSimplify(best.pts), cost: best.cost };
  },
  pathSimplify(pts) {
    const o = [];
    pts.forEach((p) => { const l = o[o.length - 1]; if (l && Math.hypot(l.x - p.x, l.z - p.z) < 0.05) return; o.push({ x: p.x, z: p.z }); });
    for (let i = o.length - 2; i > 0; i--) { const a = o[i - 1], b = o[i], c = o[i + 1]; if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) < 1e-6) o.splice(i, 1); }
    return o;
  },
  // the suggestion: in each zone, a walkway joining its rooms' doors by the shortest ways (a tree), and one way out to the yard road
  // from the door nearest it. Zones are not joined to each other inside: they meet only at the road (quarantine stays apart).
  pathSuggestPts() {
    const ds = this.pathDoors(), obs = this.pathObstacles(), road = this.pathRoad(), Dv = this.Dv().room, out = [];
    const zr = {}; this.M().zones.forEach((z) => { const r = this.rectOf('zone', z.id); if (r && !r.empty) zr[z.id] = r; });
    const cl = (x) => Math.max(road.x0, Math.min(road.x1, x));
    const toRoad = (a, zk) => {
      if (!road) return null;
      const ob = obs.concat(Object.keys(zr).filter((k) => k !== zk).map((k) => zr[k]));
      const xs = [a.x]; ob.forEach((r) => xs.push(r.x0 - 0.9, r.x1 + 0.9));
      let best = null; xs.forEach((x) => { const rt = this.pathRoute(a, { x: cl(x), z: road.z }, ob); if (rt && (!best || rt.cost < best.cost)) best = rt; });
      return best;
    };
    const zones = {}; ds.forEach((d) => { const z = (Dv[d.rid] && Dv[d.rid].zone) || ''; (zones[z] = zones[z] || []).push(d); });
    Object.keys(zones).forEach((zk) => {
      const g = zones[zk], n = g.length, rr = g.map((d) => toRoad(d.a, zk));
      let root = 0; rr.forEach((r, i) => { if (r && (!rr[root] || r.cost < rr[root].cost)) root = i; });
      const inT = new Array(n).fill(false), best = new Array(n).fill(null), pair = {};
      const link = (i, j) => { const k = i < j ? i + ':' + j : j + ':' + i; if (!(k in pair)) pair[k] = this.pathRoute(g[i].a, g[j].a, obs); return pair[k]; };
      const add = (k) => { inT[k] = true; for (let i = 0; i < n; i++) { if (inT[i]) continue; const r = link(k, i); if (r && (!best[i] || r.cost < best[i].r.cost)) best[i] = { from: k, r: r }; } };
      if (rr[root]) out.push([g[root].door].concat(rr[root].pts)); else out.push([g[root].door, g[root].a]);
      add(root);
      for (let step = 1; step < n; step++) {
        let k = -1; for (let i = 0; i < n; i++) if (!inT[i] && best[i] && (k < 0 || best[i].r.cost < best[k].r.cost)) k = i;
        if (k < 0) { for (let i = 0; i < n; i++) if (!inT[i]) { k = i; break; } if (k < 0) break; out.push(rr[k] ? [g[k].door].concat(rr[k].pts) : [g[k].door, g[k].a]); add(k); continue; }
        const b = best[k], pts = b.r.pts[0] === g[k].a ? b.r.pts : b.r.pts.slice().reverse();
        out.push([g[k].door].concat(pts)); add(k);
      }
    });
    return out.map((pts) => this.pathSimplify(pts));
  },
  pathSuggest(quiet) {
    const ps = this.pathSuggestPts(), ops = [{ op: 'clear_auto_paths' }].concat(ps.map((pts) => ({ op: 'add_path', auto: true, pts: pts.map((p) => [Math.round(p.x * 100), Math.round(p.z * 100)]) })));
    if (!quiet) this.say(ps.length ? 'Suggest paths' : 'No paths to suggest', 'paths:' + Date.now());
    this.op(ops); this.pathSel = ''; this.pathSig = ''; this.pathUiSig = ''; this.dirty = true;
    return ps.length;
  },
  // ----- the top bar: one Add path (while drawing it reads Finish path); Suggest paths sits in More -----
  pathBarBtn(A, repaint) {
    const H = OVH, dr = this.pathDraw, n = dr ? dr.pts.length : 0;
    if (!dr) return this.ovBtn(H.icon(H.I.plus, 18) + 'Add path', A(() => { this.pathAct('draw'); repaint(); }), false);
    return this.ovBtn(H.icon(n >= 2 ? H.I.check : H.I.plus, 18) + (n >= 2 ? 'Finish path' : 'Add path'), A(() => { this.pathAct(n >= 2 ? 'finish' : 'cancel'); repaint(); }), true);
  },
  pathMoreItems() { return this.pathLevel() ? [{ label: 'Suggest paths', hint: 'From the room doors to the road', ico: 'M4 20c4 0 4-8 8-8s4-8 8-8', fn: () => this.pathAct('again') }] : []; },
  // ----- picking, drawing, dragging -----
  pathGroundXY(cx, cy) {
    const c = this.renderer && this.renderer.domElement; if (!c) return null;
    const b = c.getBoundingClientRect(), T = this.T, v = new T.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    const rc = this.pathRay || (this.pathRay = new T.Raycaster()); rc.setFromCamera(v, this.camera);
    const p = new T.Vector3(); return rc.ray.intersectPlane(this.gplane, p) ? { x: p.x - this.off.x, z: p.z - this.off.z } : null;
  },
  pathGround(e) { return this.pathGroundXY(e.clientX, e.clientY); },
  pathScr(x, z) { const c = this.renderer.domElement, b = c.getBoundingClientRect(), v = this.pathV || (this.pathV = new this.T.Vector3()); v.set(x + this.off.x, 0.4, z + this.off.z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * b.width + b.left, y: (-v.y * 0.5 + 0.5) * b.height + b.top }; },
  // the path under the pointer: within its drawn half width, and never less than 14 px
  pathAt(cx, cy) {
    let best = null, bd = 1e9;
    this.pathDoc().forEach((p) => {
      const pts = this.pathPts(p), s = pts.map((q) => this.pathScr(q.x, q.z)), w = this.pathWm(p);
      for (let i = 0; i < s.length - 1; i++) {
        const a = s[i], b = s[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy) / l2));
        const L = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z) || 1, half = (Math.sqrt(l2) / L) * w / 2;
        const d = Math.hypot(cx - (a.x + dx * t), cy - (a.y + dy * t));
        if (d <= Math.max(14, half + 4) && d < bd) { bd = d; best = p.id; }
      }
    });
    return best;
  },
  // a point lands on a door, on a point or the line of another path when the pointer is within 22 px of it; a click on a room
  // goes to its nearest door; otherwise a leg keeps straight (within 10 degrees of the last point)
  pathSnap(g, last, o) {
    o = o || {};
    const sc = this.pathScr(g.x, g.z), R = 22;
    let best = null, bd = R;
    this.pathDoorSpots().forEach((d) => { const s = this.pathScr(d.x, d.z), dd = Math.hypot(s.x - sc.x, s.y - sc.y); if (dd < bd) { bd = dd; best = { x: d.x, z: d.z, door: d }; } });
    if (!best) this.pathDoc().forEach((p) => {
      if (p.id === o.skip) return;
      const pts = this.pathPts(p);
      pts.forEach((q) => { const s = this.pathScr(q.x, q.z), dd = Math.hypot(s.x - sc.x, s.y - sc.y); if (dd < bd) { bd = dd; best = { x: q.x, z: q.z, join: p.id }; } });
      if (best) return;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((g.x - a.x) * dx + (g.z - a.z) * dz) / l2));
        const q = { x: a.x + dx * t, z: a.z + dz * t }, s = this.pathScr(q.x, q.z), dd = Math.hypot(s.x - sc.x, s.y - sc.y);
        if (dd < Math.min(bd, 16)) { bd = dd; best = { x: q.x, z: q.z, join: p.id }; }
      }
    });
    if (best) return best;
    if (o.room !== false) {
      const r = this.M().rooms.find((q) => { const f = this.fp(q); return g.x > f.x0 && g.x < f.x1 && g.z > f.z0 && g.z < f.z1; });
      if (r) { let bb = null, bdd = 1e9; this.pathDoorSpots().forEach((d) => { if (d.rid !== r.id) return; const dd = Math.hypot(d.x - g.x, d.z - g.z); if (dd < bdd) { bdd = dd; bb = d; } }); if (bb) return { x: bb.x, z: bb.z, door: bb }; }
    }
    const p = { x: g.x, z: g.z };
    if (last) { const dx = p.x - last.x, dz = p.z - last.z, a = Math.abs(Math.atan2(dz, dx)) % (Math.PI / 2); if (a < 0.175 || a > Math.PI / 2 - 0.175) { if (Math.abs(dx) > Math.abs(dz)) p.z = last.z; else p.x = last.x; } }
    return p;
  },
  // a click while drawing: a point. The last point clicked again finishes; a point on a door or another path (after the first) finishes too
  pathClick(e) {
    const dr = this.pathDraw; if (!dr) return true;
    const g = this.pathGround(e); if (!g) return true;
    const last = dr.pts[dr.pts.length - 1];
    if (last) { const s = this.pathScr(last.x, last.z); if (Math.hypot(s.x - e.clientX, s.y - e.clientY) < 22) { this.pathAct(dr.pts.length >= 2 ? 'finish' : 'none'); return true; } }
    const p = this.pathSnap(g, last);
    if (last && Math.hypot(p.x - last.x, p.z - last.z) < 0.3) return true;
    dr.pts.push({ x: p.x, z: p.z });
    if (dr.pts.length >= 2 && (p.door || p.join)) { this.pathAct('finish'); return true; }
    this.pathSig = ''; this.pathUiSig = ''; this.dirty = true; this.ovLast = null; if (this.ovPaint) this.ovPaint();
    return true;
  },
  pathFinish() {
    const dr = this.pathDraw; if (!dr) return;
    this.pathDraw = null; this.pathHover = null;
    if (dr.pts.length < 2) return;
    this.say('Add a path', 'path:' + Date.now());
    const res = this.op({ op: 'add_path', pts: dr.pts.map((p) => [Math.round(p.x * 100), Math.round(p.z * 100)]) });
    this.pathSel = res.info && res.info.id ? res.info.id : '';
  },
  pathDelete() {
    const id = this.pathSel; if (!id) return;
    this.say('Delete a path', 'path:' + Date.now());
    this.op({ op: 'remove_path', id: id }); this.pathSel = '';
    this.showToast('Path deleted');
  },
  pathSetW(w) {
    const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p) return;
    w = Math.max(60, Math.min(600, Math.round(w / 10) * 10));
    if (w === (p.w || 120)) { this.pathUiSig = ''; return; }
    this.say('Path width', 'path:w:' + p.id);
    this.op({ op: 'set_path', id: p.id, w: w });
  },
  pathAct(a) {
    if (a === 'draw') { this.pathDraw = { pts: [] }; this.pathSel = ''; this.pathHover = null; }
    else if (a === 'finish') this.pathFinish();
    else if (a === 'cancel') { this.pathDraw = null; this.pathHover = null; }
    else if (a === 'again') { this.pathDraw = null; this.pathSuggest(); }
    else if (a === 'delete') this.pathDelete();
    else if (a === 'unsel') this.pathSel = '';
    else if (a === 'wless' || a === 'wmore') { const p = this.pathDoc().find((q) => q.id === this.pathSel); if (p) this.pathSetW((p.w || 120) + (a === 'wless' ? -10 : 10)); }
    this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true; this.ovLast = null; if (this.ovPaint) this.ovPaint();
  },
  // the board asks on a plain click on the ground or a patch: a picked path is let go of first
  pathEsc() { if (this.pathDraw || !this.pathSel || !this.pathLevel()) return false; this.pathAct('unsel'); return true; },
  // the board asks on a press on the map, at the farm, a zone or a section: a press on a path is the path's (a click picks it, a drag moves it)
  pathDown(e) {
    const u = this.ui();
    if (!this.pathLevel(u) || this.pathDraw || e.button !== 0 || e.altKey || e.shiftKey || u.tool || u.nn || u.ed || u.selKind) return false;
    const id = this.pathAt(e.clientX, e.clientY); if (!id) return false;
    const p = this.pathDoc().find((q) => q.id === id), g0 = this.pathGround(e); if (!p || !g0) return false;
    this.pathPress({ kind: 'move', id: id, g0: g0, x0: e.clientX, y0: e.clientY, pts0: this.pathPts(p) });
    return true;
  },
  // one drag of a path or of one of its points, with window listeners (Esc puts it back)
  pathPress(D) {
    this.pathDrag = Object.assign(D, { moved: false, pts: null });
    const mv = (ev) => {
      const Q = this.pathDrag; if (!Q) return;
      if (!Q.moved && Math.hypot(ev.clientX - Q.x0, ev.clientY - Q.y0) < 4) return;
      if (!Q.moved) { Q.moved = true; this.pathSel = Q.id; this.pathUiSig = ''; this.pathMk = null; }
      const g = this.pathGround(ev); if (!g) return;
      if (Q.kind === 'move') { const dx = g.x - Q.g0.x, dz = g.z - Q.g0.z; Q.pts = Q.pts0.map((q) => ({ x: q.x + dx, z: q.z + dz })); }
      else {
        const pts = Q.pts0.slice(), i = Q.i, end = i === 0 || i === pts.length - 1, nb = pts[i - 1] || pts[i + 1];
        const s = this.pathSnap(g, nb, { skip: Q.id, room: end });
        pts[i] = { x: s.x, z: s.z }; Q.pts = pts;
      }
      this.pathSig = ''; this.dirty = true;
    };
    const off = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up, true); window.removeEventListener('keydown', esc, true); };
    const up = () => { off(); this.pathDrop(); };
    const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); off(); this.pathDrag = null; this.pathSig = ''; this.pathMk = null; this.dirty = true; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up, true); window.addEventListener('keydown', esc, true);
    this.pathSig = ''; this.pathMk = null; this.dirty = true;
  },
  pathDrop() {
    const D = this.pathDrag; this.pathDrag = null;
    this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true;
    if (!D) return;
    if (!D.moved || !D.pts) { if (D.kind === 'move') { this.pathSel = D.id; this.ovLast = null; if (this.ovPaint) this.ovPaint(); } return; }
    let pts = D.pts;
    // a point dropped on its neighbour goes (a path keeps two points)
    if (D.kind !== 'move' && pts.length > 2) { const i = D.i, a = pts[i - 1], b = pts[i + 1], q = pts[i]; if ((a && Math.hypot(a.x - q.x, a.z - q.z) < 0.6) || (b && Math.hypot(b.x - q.x, b.z - q.z) < 0.6)) pts = pts.filter((x, k) => k !== i); }
    this.say(D.kind === 'move' ? 'Move a path' : 'Reshape a path', 'path:' + Date.now());
    if (D.kind === 'move') { const dx = Math.round((pts[0].x - D.pts0[0].x) * 100), dz = Math.round((pts[0].z - D.pts0[0].z) * 100); if (dx || dz) this.op({ op: 'set_path', id: D.id, by: { x: dx, z: dz } }); }
    else this.op({ op: 'set_path', id: D.id, pts: pts.map((q) => [Math.round(q.x * 100), Math.round(q.z * 100)]) });
    this.pathSel = D.id;
  },
  pathRemovePt(i) {
    const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p || p.pts.length <= 2) return;
    this.say('Reshape a path', 'path:' + Date.now());
    this.op({ op: 'set_path', id: p.id, pts: p.pts.filter((x, k) => k !== i) });
    this.pathMk = null; this.pathSig = ''; this.pathUiSig = ''; this.dirty = true;
  },
  // ----- rooms: press and hold one to lift it, drag it, it snaps against the next room (walls touch, doors line up) -----
  flHoldStart(d0, c, alive) {
    const u = this.ui();
    if (this.pathDraw || u.vm !== 'edit' || u.mode === 'intro') return;
    this.flPress = d0;
    d0.holdT = setTimeout(() => {
      if (!alive() || d0.moved) return;
      d0.held = true; c.style.cursor = 'move';
      if (d0.kind === 'room' && d0.roomId) this.flHeld = { rid: d0.roomId, y: 0 };
      this.dirty = true;
    }, 260);
  },
  flHoldEnd(d) {
    const H = this.flHeld; this.flHeld = null; this.flPress = null;
    const rm = H && (this.rooms || []).find((x) => x.id === H.rid);
    if (rm && rm.g) { rm.g.position.y = 0; rm.g.updateMatrixWorld(true); }
    if (!d.moved) this.flSnap = null;
    this.pathMk = null; this.dirty = true;
  },
  flLift(rm) { const H = this.flHeld; if (!H || !rm || rm.id !== H.rid || !rm.g) return; rm.g.position.y = H.y; rm.g.updateMatrixWorld(true); },
  // called after each step of a room drag: within 1.5 m of another room it snaps against it, then slides so a door of each lines up
  flRoomSnap(d) {
    this.flSnap = null;
    const ids = d.drag ? d.drag.ids : [], r = ids.length === 1 ? this.roomById(ids[0]) : null, rm = r ? (this.rooms || []).find((x) => x.r === r) : null;
    if (rm) this.flLift(rm);
    if (!this.FLOWMODE || !r || !rm || !r.at) return;
    // the other rooms stand still during a drag: their walls are worked out once, at its first step
    const M = this.M();
    if (!d.flBx || d.flBx.id !== r.id) { const tm = this.tmap(), g = this.E.roomGeom(r, tm); d.flBx = { id: r.id, fw: g.fw, fl: g.fl, others: M.rooms.filter((q) => q !== r && q.at).map((q) => { const gq = this.E.roomGeom(q, tm); return { q: q, f: { x0: q.at.x, z0: q.at.z, x1: q.at.x + gq.fw, z1: q.at.z + gq.fl } }; }) }; }
    const F = { x0: r.at.x, z0: r.at.z, x1: r.at.x + d.flBx.fw, z1: r.at.z + d.flBx.fl }, others = d.flBx.others;
    const SN = 150, ov = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
    let best = null;
    const cand = (g, ax, s, o) => { if (Math.abs(g) < SN && (!best || Math.abs(g) < Math.abs(best.g))) best = { g: g, ax: ax, s: s, q: o.q, f: o.f }; };
    others.forEach((o) => {
      const f = o.f;
      if (ov(F.z0, F.z1, f.z0, f.z1) > 200) { cand(f.x0 - F.x1, 'x', 1, o); cand(f.x1 - F.x0, 'x', -1, o); }
      if (ov(F.x0, F.x1, f.x0, f.x1) > 200) { cand(f.z0 - F.z1, 'z', 1, o); cand(f.z1 - F.z0, 'z', -1, o); }
    });
    if (!best) return;
    let dx = best.ax === 'x' ? best.g : 0, dz = best.ax === 'z' ? best.g : 0, door = null;
    const ds = this.E.doorSites(M, [r.id, best.q.id]), onWall = (s, sg) => (best.ax === 'x' ? Math.abs(s.nx - sg) < 0.1 : Math.abs(s.nz - sg) < 0.1);
    const mine = ds.filter((s) => s.room === r.id && onWall(s, best.s)), theirs = ds.filter((s) => s.room === best.q.id && onWall(s, -best.s));
    let al = null;
    mine.forEach((a) => theirs.forEach((b) => { const dd = best.ax === 'x' ? b.z - a.z : b.x - a.x; if (Math.abs(dd) < 300 && (!al || Math.abs(dd) < Math.abs(al.dd))) al = { dd: dd, b: b }; }));
    if (al) { if (best.ax === 'x') dz = al.dd; else dx = al.dd; door = { x: al.b.x / 100, z: al.b.z / 100 }; }
    else {
      const e = best.ax === 'x' ? [best.f.z0 - F.z0, best.f.z1 - F.z1] : [best.f.x0 - F.x0, best.f.x1 - F.x1];
      const m = e.filter((v) => Math.abs(v) < 150).sort((p, q) => Math.abs(p) - Math.abs(q))[0];
      if (m != null) { if (best.ax === 'x') dz = m; else dx = m; }
    }
    const hit = (sx, sz) => others.some((o) => F.x0 + sx < o.f.x1 && F.x1 + sx > o.f.x0 && F.z0 + sz < o.f.z1 && F.z1 + sz > o.f.z0);
    if (hit(dx, dz)) { door = null; if (best.ax === 'x') dz = 0; else dx = 0; if (hit(dx, dz)) return; }
    r.at = { x: Math.round(r.at.x + dx), z: Math.round(r.at.z + dz) };
    this.placeRoom(rm); this.flLift(rm);
    this.flSnap = { room: r.id, other: best.q.id, door: door };
    this.pathMk = null; this.dirty = true;
  },
  // a snapped room may stand wall to wall: the drop keeps it there when it stands on no room
  flSnapOk(rs) {
    const S = this.flSnap; if (!S || rs.length !== 1 || rs[0].id !== S.room) return false;
    const tm = this.tmap(), box = (q) => { const g = this.E.roomGeom(q, tm); return { x0: q.at.x, z0: q.at.z, x1: q.at.x + g.fw, z1: q.at.z + g.fl }; }, a = box(rs[0]);
    return !this.M().rooms.some((q) => q !== rs[0] && q.at && (() => { const b = box(q); return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0; })());
  },
  // after a drop: the doors work out what is on their other side (part of the same undo step); a new doorway says so
  flRoomsDropped() {
    this.flSnap = null; this.flHeld = null; this.flPress = null;
    const res = this.op({ op: 'link_doors' }), m = (res.changes || []).find((c) => / share a doorway$/.test(c));
    if (m) this.showToast(m);
    this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true;
  },
  // ----- what is on the other side of a door: for the door card -----
  // null, or { kind: 'room' | 'path' | 'out', label, roomId?, door?, id?, main?, sub?, auto }
  flDoorTo(roomId, k) {
    if (!this.roomById(roomId)) return null;
    const s = this.E.doorSites(this.M(), [roomId])[k]; if (!s) return null;
    const t = this.E.doorTo(this.M(), roomId, k);
    if (t && t.kind === 'room') {
      const q = this.roomById(t.id), qd = q ? this.E.doorSites(this.M(), [q.id]).find((x) => x.id === t.door) : null;
      if (q && qd) return { kind: 'room', label: q.name, roomId: q.id, door: qd.k, main: qd.main, sub: qd.main ? 'Its main door' : '', auto: !!t.auto };
    }
    if (t && t.kind === 'path' && this.pathDoc().some((p) => p.id === t.id)) return { kind: 'path', label: 'A path', id: t.id, auto: !!t.auto };
    return { kind: 'out', label: 'Outside', auto: !(t && t.kind === 'out') };
  },
  // what it could lead to: the door across the wall (if any), the paths that reach it, the outside
  flDoorOptions(roomId, k) {
    return this.E.doorOptions(this.M(), roomId, k).map((o) => (o.kind === 'room' ? { kind: 'room', label: (this.roomById(o.id) || {}).name || 'Room', roomId: o.id, door: o.door, main: o.main } : o.kind === 'path' ? { kind: 'path', label: 'A path', id: o.id } : { kind: 'out', label: 'Outside' }));
  },
  // the farmer's choice (undoable; null lets it be worked out again). true when it took.
  flDoorSetTo(roomId, k, to) {
    const t = !to ? null : to.kind === 'room' ? { kind: 'room', room: to.roomId || to.room || to.id, door: to.door } : to.kind === 'path' ? { kind: 'path', id: to.id } : { kind: 'out' };
    this.say('Change where a door leads', 'door:to:' + Date.now());
    const res = this.op({ op: 'set_door_to', room: roomId, door: k, to: t });
    this.pathDsK = null; this.dirty = true;
    return !res.problems.length;
  },
  // ----- drawing them: flat walkways on the ground (a step up where they cross a zone or a section), round at the bends -----
  pathY(x, z) {
    const M = this.M(), Y = this.Y, inR = (r) => r && !r.empty && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
    if (M.sections.some((s) => inR(this.rectOf('sec', s.id)))) return Y.YS + 0.045;
    if (M.zones.some((zz) => inR(this.rectOf('zone', zz.id)))) return Y.YZ + 0.045;
    return 0.06;
  },
  // each leg split where it crosses the edge of a zone or a section, so every piece lies on one surface; a disc at every bend
  // (and at an end that meets another path), so bends of any angle are whole
  pathPieces(pts, w, others) {
    const M = this.M(), rects = M.sections.map((s) => this.rectOf('sec', s.id)).concat(M.zones.map((z) => this.rectOf('zone', z.id))).filter((r) => r && !r.empty), legs = [], discs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 0.01) continue;
      const ts = [0, 1];
      rects.forEach((r) => {
        [r.x0, r.x1].forEach((x) => { if (Math.abs(dx) > 1e-6) { const t = (x - a.x) / dx, z = a.z + dz * t; if (t > 0 && t < 1 && z >= r.z0 && z <= r.z1) ts.push(t); } });
        [r.z0, r.z1].forEach((z) => { if (Math.abs(dz) > 1e-6) { const t = (z - a.z) / dz, x = a.x + dx * t; if (t > 0 && t < 1 && x >= r.x0 && x <= r.x1) ts.push(t); } });
      });
      ts.sort((p, q) => p - q);
      for (let k = 0; k < ts.length - 1; k++) {
        const t0 = ts[k], t1 = ts[k + 1]; if (t1 - t0 < 1e-4) continue;
        const tm = (t0 + t1) / 2, mx = a.x + dx * tm, mz = a.z + dz * tm;
        legs.push({ x: mx, z: mz, len: L * (t1 - t0), ry: -Math.atan2(dz, dx), y: this.pathY(mx, mz), wd: w });
      }
    }
    const onOther = (q) => (others || []).some((o) => { for (let i = 0; i < o.length - 1; i++) { const a = o[i], b = o[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); if (Math.hypot(q.x - a.x - dx * t, q.z - a.z - dz * t) < 0.3) return true; } return false; });
    pts.forEach((q, i) => { if ((i > 0 && i < pts.length - 1) || onOther(q)) discs.push({ x: q.x, z: q.z, y: this.pathY(q.x, q.z), wd: w }); });
    return { legs: legs, discs: discs };
  },
  pathCamSig() { const c = this.camera; if (!c) return ''; const e = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14], p[0], p[5], this.W, this.H].map((v) => Math.round(v * 1000)).join(','); },
  pathsTick(u) {
    if (!this.T || !this.scene || !this.state) return;
    // the Paths board opens with the suggestion made (not an undo step)
    if (this.pathWant && this.rooms && this.rooms.length && this.rooms.every((rm) => rm.DR)) {
      this.pathWant = false;
      if (!this.pathDoc().length) { const ps = this.pathSuggestPts(); this.E.applyOps(this.M(), ps.map((pts) => ({ op: 'add_path', auto: true, pts: pts.map((q) => [Math.round(q.x * 100), Math.round(q.z * 100)]) })), { mutate: true }); if (this.histReset) this.histReset(); }
      this.ovLast = null; if (this.ovPaint) this.ovPaint(); this.dirty = true;
    }
    const lv = this.pathLevel(u), lvKey = lv ? (u.zoneId || '') + '/' + (u.secId || '') : '';
    // a level change, a task in the bar or a form in the pane closes the card and stops a drawing
    if (lvKey !== this.pathLvKey || (lv && (u.tool || u.nn || u.ed || u.cf || u.dupT || u.selKind))) {
      if (lvKey !== this.pathLvKey || this.pathDraw || this.pathSel) { this.pathLvKey = lvKey; if (this.pathDraw || this.pathSel) { this.pathDraw = null; this.pathSel = ''; this.pathDrag = null; this.ovLast = null; if (this.ovPaint) this.ovPaint(); } }
    }
    if (this.pathSel && !this.pathDoc().some((p) => p.id === this.pathSel)) this.pathSel = '';
    // the lifted room glides up while it is held
    if (this.flHeld) { const H = this.flHeld, rm = (this.rooms || []).find((x) => x.id === H.rid); if (rm && rm.g && Math.abs(H.y - 0.45) > 0.004) { H.y += (0.45 - H.y) * 0.3; rm.g.position.y = H.y; rm.g.updateMatrixWorld(true); this.dirty = true; } }
    // a quick drag on a room pans: say once how a room is moved
    { const P = this.flPress; if (P && P.moved && !P.held) { if (!this.flHoldTold && P.roomId) { this.flHoldTold = true; this.showToast('Press and hold a room to move it', false, true); } this.flPress = null; } }
    const show = u.view !== 'room', P = show ? this.pathDoc() : [], dr = lv ? this.pathDraw : null, D = lv ? this.pathDrag : null, sel = lv ? this.pathSel : '';
    const c = this.renderer && this.renderer.domElement;
    if (c && dr && c.style.cursor !== 'crosshair') c.style.cursor = 'crosshair';
    let hv = null;
    if (dr && this.pathHover) { const l = dr.pts[dr.pts.length - 1]; hv = this.pathSnap(this.pathHover, l); }
    this.pathHv = hv;
    const sig = JSON.stringify([P, sel, dr && dr.pts, hv && [Math.round(hv.x * 20), Math.round(hv.z * 20)], D && D.pts && D.pts.map((q) => [Math.round(q.x * 50), Math.round(q.z * 50)])]);
    if (sig !== this.pathSig) {
      this.pathSig = sig;
      const T = this.T;
      if (this.pathRoot) { this.pathRoot.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); this.scene.remove(this.pathRoot); this.pathRoot = null; }
      if (P.length || dr) {
        const root = new T.Group(); this.scene.add(root); this.pathRoot = root;
        const box = this.pathGeo || (this.pathGeo = new T.BoxGeometry(1, 0.05, 1)), disc = this.pathDisc || (this.pathDisc = new T.CylinderGeometry(0.5, 0.5, 0.05, 28));
        // pulled toward the camera more than the yard road and the ground decals (they sit 2 to 4 offset steps up), so a path on the road is never under it
        const mat = (c) => new T.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
        const mats = this.pathMats || (this.pathMats = { path: mat('#BFB59B'), sel: mat('#1F5D3E'), draft: mat('#2E7D57') });
        const G = { path: { legs: [], discs: [] }, sel: { legs: [], discs: [] }, draft: { legs: [], discs: [] } };
        const all = P.map((p) => (D && D.pts && p.id === D.id ? D.pts : this.pathPts(p)));
        P.forEach((p, i) => { const pc = this.pathPieces(all[i], this.pathWm(p), all.filter((x, k) => k !== i)), k = p.id === sel || (D && D.id === p.id && D.moved) ? 'sel' : 'path'; G[k].legs.push(...pc.legs); G[k].discs.push(...pc.discs); });
        if (dr && dr.pts.length) {
          const pc = this.pathPieces(dr.pts, this.PATH_W, all); G.draft.legs.push(...pc.legs); G.draft.discs.push(...pc.discs);
          if (dr.pts.length) G.draft.discs.push({ x: dr.pts[0].x, z: dr.pts[0].z, y: this.pathY(dr.pts[0].x, dr.pts[0].z), wd: this.PATH_W });
          if (hv) { const l = dr.pts[dr.pts.length - 1], rb = this.pathPieces([l, hv], this.PATH_W * 0.4, []); G.draft.legs.push(...rb.legs); }
        }
        const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), Pp = new T.Vector3(), S = new T.Vector3();
        Object.keys(G).forEach((k) => {
          [['legs', box], ['discs', disc]].forEach((gg) => {
            const list = G[k][gg[0]]; if (!list.length) return;
            const im = new T.InstancedMesh(gg[1], mats[k], list.length), lift = k === 'sel' ? 0.004 : k === 'draft' ? 0.008 : 0;
            list.forEach((pc, i) => { E.set(0, pc.ry || 0, 0); Q.setFromEuler(E); Pp.set(pc.x + this.off.x, pc.y + lift + (gg[0] === 'discs' ? 0.001 : 0), pc.z + this.off.z); if (gg[0] === 'legs') S.set(pc.len, 1, pc.wd); else S.set(pc.wd, 1, pc.wd); M4.compose(Pp, Q, S); im.setMatrixAt(i, M4); });
            im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {}; root.add(im);
          });
        });
      }
      this.dirty = true;
    }
    this.pathUi(u, lv);
  },
  // ----- the overlay: the card of a picked path (side panel), its point handles, the door spots and the hint while drawing -----
  pathUi(u, lv) {
    if (!this.ovEl) return;
    if (!this.pathEl || !this.pathEl.isConnected) {
      const el = document.createElement('div'); el.setAttribute('data-paths', '1');
      el.style.cssText = 'position:absolute; inset:0; pointer-events:none; z-index:32; font-family:\'Geist\', system-ui, sans-serif; color:#20291F';
      el.innerHTML = '<div data-pmarks="1" style="position:absolute; inset:0; pointer-events:none"></div><div data-pcard="1"></div><div data-phint="1"></div>';
      this.ovEl.appendChild(el); this.pathEl = el; this.pathUiSig = ''; this.pathMk = null;
      el.addEventListener('click', (e) => { const t = e.target.closest('[data-pa]'); if (!t) return; e.stopPropagation(); this.pathAct(t.getAttribute('data-pa')); });
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const h = e.target.closest('[data-ph],[data-pm]'); if (!h || e.button !== 0) return;
        e.preventDefault();
        const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p) return;
        const pts = this.pathPts(p);
        if (h.hasAttribute('data-ph')) this.pathPress({ kind: 'point', id: p.id, i: +h.getAttribute('data-ph'), x0: e.clientX, y0: e.clientY, pts0: pts });
        else { const i = +h.getAttribute('data-pm'), a = pts[i], b = pts[i + 1]; pts.splice(i + 1, 0, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); this.pathPress({ kind: 'point', ins: true, id: p.id, i: i + 1, x0: e.clientX, y0: e.clientY, pts0: pts }); }
      });
      el.addEventListener('dblclick', (e) => { const h = e.target.closest('[data-ph]'); if (!h) return; e.stopPropagation(); this.pathRemovePt(+h.getAttribute('data-ph')); });
      el.addEventListener('keydown', (e) => { const t = e.target; if (!t || t.getAttribute('data-pa-in') !== 'w') return; if (e.key === 'Enter') { e.preventDefault(); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t.value = String(this.pathWm(this.pathDoc().find((q) => q.id === this.pathSel))); t.blur(); } });
      el.addEventListener('change', (e) => { const t = e.target; if (!t || t.getAttribute('data-pa-in') !== 'w') return; const v = parseFloat(String(t.value).replace(',', '.')); if (isFinite(v) && v > 0) this.pathSetW(v * 100); else this.pathUiSig = ''; this.dirty = true; });
    }
    if (!this.pathKeys) {
      this.pathKeys = true;
      const c = this.renderer && this.renderer.domElement;
      if (c) c.addEventListener('pointermove', (e) => { if (!this.pathDraw || !this.pathOn()) return; this.pathHover = this.pathGround(e); this.dirty = true; });
      window.addEventListener('keydown', (e) => {
        if (!this.pathLevel()) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        const dr = this.pathDraw;
        if (e.key === 'Escape' && (dr || this.pathSel)) { e.preventDefault(); e.stopPropagation(); this.pathAct(dr ? 'cancel' : 'unsel'); }
        else if (e.key === 'Enter' && dr) { e.preventDefault(); e.stopPropagation(); this.pathAct(dr.pts.length >= 2 ? 'finish' : 'cancel'); }
        else if (e.key === 'Backspace' && dr && dr.pts.length) { e.preventDefault(); e.stopPropagation(); dr.pts.pop(); this.pathAct('none'); }
        else if ((e.key === 'Delete' || e.key === 'Backspace') && this.pathSel && !dr) { e.preventDefault(); e.stopPropagation(); this.pathAct('delete'); }
      }, true);
    }
    const ink = '#20291F', mut = '#6B7566', line = '#E3E6DD', tint = '#F3F4EF', red = '#B3382C', green = '#1F5D3E';
    const P = this.pathDoc(), sel = lv ? P.find((p) => p.id === this.pathSel) : null, dr = lv ? this.pathDraw : null, D = lv ? this.pathDrag : null;
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const ico = (d, s) => '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const btn = (a, inner, o) => '<button type="button" data-pa="' + a + '"' + (o && o.aria ? ' aria-label="' + o.aria + '"' : '') + ' style="pointer-events:auto; display:inline-flex; align-items:center; justify-content:' + ((o && o.just) || 'center') + '; gap:10px; height:' + ((o && o.h) || 44) + 'px; min-width:' + ((o && o.w) || 44) + 'px; ' + (o && o.full ? 'width:100%; ' : '') + 'padding:' + ((o && o.pad) || '0 12px') + '; box-sizing:border-box; border:0; border-radius:12px; background:' + ((o && o.bg) || 'transparent') + '; color:' + ((o && o.color) || ink) + '; font:inherit; font-size:14px; font-weight:' + ((o && o.fw) || 500) + '; cursor:pointer; white-space:nowrap">' + inner + '</button>';
    // ----- the card -----
    const len = sel ? this.pathPts(sel).reduce((a, q, i, arr) => a + (i ? Math.hypot(q.x - arr[i - 1].x, q.z - arr[i - 1].z) : 0), 0) : 0;
    const csig = JSON.stringify([!!sel && !dr && !(D && D.moved), sel && sel.id, sel && sel.auto, sel && sel.w, Math.round(len), !!(dr && !u.toast), dr && dr.pts.length]);
    if (csig !== this.pathUiSig) {
      this.pathUiSig = csig;
      const card = this.pathEl.querySelector('[data-pcard]'), hint = this.pathEl.querySelector('[data-phint]');
      if (sel && !dr && !(D && D.moved)) {
        const head = '<div style="padding:14px 14px 6px; display:flex; align-items:center; gap:12px">' + btn('unsel', ico('M15 5l-7 7 7 7'), { aria: 'Back', bg: '#fff' }) + '<span style="min-width:0; flex:1"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">Path</span>' + (sel.auto ? '<span style="display:block; font-size:13px; color:' + mut + '; line-height:18px">Suggested by Sentri</span>' : '') + '</span></div>';
        const row = (l, r) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 6px 0 14px; gap:8px"><span style="font-size:14px">' + l + '</span>' + r + '</div>';
        const wm = this.pathWm(sel), field = '<span style="display:inline-flex; align-items:center; gap:4px">' + btn('wless', ico('M5 12h14'), { aria: 'Narrower', bg: tint }) + '<span style="position:relative; display:inline-flex"><input data-pa-in="w" inputmode="decimal" aria-label="Width in metres" value="' + esc(String(wm)) + '" style="width:76px; height:44px; box-sizing:border-box; padding:0 24px 0 8px; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + '"><span style="position:absolute; right:10px; top:12px; font-size:14px; color:' + mut + '; pointer-events:none">m</span></span>' + btn('wmore', ico('M12 5v14 M5 12h14'), { aria: 'Wider', bg: tint }) + '</span>';
        const grp = (rows) => '<div style="background:#fff; border-radius:14px; overflow:hidden">' + rows.join('<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>') + '</div>';
        const body = grp([row('Width', field), row('Length', '<span style="font-size:14px; color:' + mut + '; padding-right:8px">' + Math.round(len) + ' m</span>')]) +
          '<div style="margin:10px 4px 0; font-size:13px; line-height:18px; color:' + mut + '">Drag the path or its points. Double-click a point to remove it.</div>';
        const del = '<div style="background:#fff; border-radius:14px; overflow:hidden">' + btn('delete', '<span style="display:flex">' + ico('M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', 18) + '</span><span style="flex:1; text-align:left">Delete path</span>', { full: 1, h: 56, pad: '0 14px', just: 'flex-start', color: red }) + '</div>';
        card.innerHTML = '<div style="position:absolute; right:12px; top:84px; bottom:12px; width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' + head +
          '<div style="flex:1; overflow:auto; padding:6px 12px 12px">' + body + '</div><div style="padding:0 12px 12px">' + del + '</div></div>';
      } else card.innerHTML = '';
      if (dr && !u.toast) {
        const n = dr.pts.length, txt = !n ? 'Click where the path starts · Esc cancels' : n === 1 ? 'Click to add points · Esc cancels' : 'Click the last point, or press Enter, to finish';
        const WB = this.W - (sel ? 376 : 0);
        hint.innerHTML = '<div style="position:absolute; left:' + Math.round(WB / 2) + 'px; bottom:24px; transform:translateX(-50%); padding:10px 16px; border-radius:16px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); font-size:14px; font-weight:500; white-space:nowrap; pointer-events:none">' + txt + '</div>';
      } else hint.innerHTML = '';
    }
    // ----- the marks on the map: point handles of the picked path, the door spots and points while drawing, a lined-up doorway -----
    const mk = [];
    if (sel && !dr) {
      const pts = D && D.pts && D.id === sel.id ? D.pts : this.pathPts(sel);
      pts.forEach((q, i) => mk.push({ k: 'pt', i: i, x: q.x, z: q.z }));
      if (!D || !D.moved) for (let i = 0; i < pts.length - 1; i++) { const a = this.pathScr(pts[i].x, pts[i].z), b = this.pathScr(pts[i + 1].x, pts[i + 1].z); if (Math.hypot(b.x - a.x, b.y - a.y) > 96) mk.push({ k: 'mid', i: i, x: (pts[i].x + pts[i + 1].x) / 2, z: (pts[i].z + pts[i + 1].z) / 2 }); }
    }
    if (dr) {
      this.pathDoorSpots().forEach((d, i) => mk.push({ k: 'spot', i: i, x: d.sx, z: d.sz }));
      dr.pts.forEach((q, i) => mk.push({ k: 'dot', i: i, x: q.x, z: q.z }));
      if (this.pathHv) mk.push({ k: this.pathHv.door || this.pathHv.join ? 'hovon' : 'hov', i: 0, x: this.pathHv.x, z: this.pathHv.z });
    }
    if (this.flSnap && this.flSnap.door) mk.push({ k: 'join', i: 0, x: this.flSnap.door.x, z: this.flSnap.door.z });
    const ms = mk.map((m) => m.k + m.i).join(',');
    const box = this.pathEl.querySelector('[data-pmarks]');
    if (ms !== this.pathMk) {
      this.pathMk = ms; this.pathMkCam = '';
      const dot = (s, bg, ring) => '<span style="width:' + s + 'px; height:' + s + 'px; border-radius:50%; box-sizing:border-box; background:' + bg + '; box-shadow:0 0 0 ' + ring + ', 0 1px 3px rgba(17,21,17,.3)"></span>';
      box.innerHTML = mk.map((m) => {
        const hit = m.k === 'pt' || m.k === 'mid';
        const inner = m.k === 'pt' ? dot(16, '#fff', '2.5px ' + green) : m.k === 'mid' ? dot(12, '#fff', '1.5px ' + green) : m.k === 'spot' ? dot(14, '#2E7D57', '2px #fff') : m.k === 'dot' ? dot(10, green, '2px #fff') : m.k === 'hovon' ? dot(20, '#2E7D57', '3px #fff') : m.k === 'hov' ? dot(14, '#fff', '2px ' + green) : dot(18, '#2E7D57', '3px #fff');
        return '<div ' + (m.k === 'pt' ? 'data-ph="' + m.i + '" aria-label="Point ' + (m.i + 1) + ' of the path"' : m.k === 'mid' ? 'data-pm="' + m.i + '" aria-label="Add a point here"' : '') + ' data-mk="1" style="position:absolute; left:0; top:0; width:44px; height:44px; margin:-22px 0 0 -22px; display:flex; align-items:center; justify-content:center; pointer-events:' + (hit ? 'auto; cursor:grab; touch-action:none' : 'none') + '; will-change:transform"></div>'.replace('></div>', '>' + inner + '</div>');
      }).join('');
    }
    // they follow the camera and the drag: only moved when either changed
    const cs = this.pathCamSig() + '|' + mk.map((m) => Math.round(m.x * 50) + ':' + Math.round(m.z * 50)).join(',');
    if (cs !== this.pathMkCam) { this.pathMkCam = cs; this.pathMkN = 3; }
    // placed again for a few frames after the view stops, so they settle with the name tags (moved by the board after this)
    if (this.pathMkN > 0) {
      this.pathMkN--;
      const els = box.children, b0 = box.getBoundingClientRect(), W = this.W, Hh = this.H, panel = !!(sel && !dr);
      // a door spot never sits on a name tag (the door still takes a click there, or a click on its room)
      const tags = dr && this.labels ? [...this.labels.values()].map((L) => L.el && L.el.offsetParent ? L.el.getBoundingClientRect() : null).filter((r) => r && r.width) : [];
      for (let i = 0; i < mk.length && i < els.length; i++) {
        const s = this.pathScr(mk[i].x, mk[i].z), x = s.x - b0.left, y = s.y - b0.top;
        const onTag = mk[i].k === 'spot' && tags.some((r) => s.x > r.left - 10 && s.x < r.right + 10 && s.y > r.top - 10 && s.y < r.bottom + 10);
        const hid = onTag || y < 84 || x < 6 || y > Hh - 6 || x > W - 6 || (panel && x > W - 376) || (x < 380 && y > Hh - 84);
        els[i].style.display = hid ? 'none' : 'flex';
        els[i].style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      }
    }
  }
});
