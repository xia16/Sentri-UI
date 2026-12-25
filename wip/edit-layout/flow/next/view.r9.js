// view.r9.js: round 9 for View (Home > Farm view, not Edit layout). Pasted into ActLayout3JS.dc.html between
// "// VIEW-R9-BEGIN" and "// VIEW-R9-END" by tools/r9_view_patch.cjs, which also adds the few one-line hooks that call it.
//  V1  labels that cannot be read or do not fit are not shown, in View and in Edit layout: one order (what you touch,
//      names, lane letters and doors, devices, the rooms around, pen codes), a little give so nothing flickers
//  V2  the room you are in shows the pen kit's own models at View's close zoom, the floor tinted by what the pen holds
//  V3  the new pigs (pigs.module.js) stand in those models; pigs never show in Edit layout
Object.assign(Component.prototype, {
  // ---------- when ----------
  vwOn(u) { u = u || this.ui(); return !!this.FLOWMODE && u.vm === 'view'; },
  // View's close look: the pen models and the pigs come in together, at the zoom Edit layout shows its models (27, back out at 23)
  vwNear() { if (!this.cam || !this.ppm) return false; const k = this.ppm(); this.vwNr = this.vwNr ? k > 23 : k >= 27; return this.vwNr; },

  // ---------- V1: labels ----------
  // which labels to show: items [{ key, rank, r: {l,t,r,b}, pin, was, edge }] in any order; returns the keys to show.
  // Lower rank first; a label shown last time keeps its place with 1 px to spare, a new one needs 6 px (no flicker);
  // a label with edge set that is not wholly on the board is not shown.
  vwPick(items, W, H) {
    const out = new Set(), placed = [];
    const hit = (a, m) => placed.some((b) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m * 0.5 && a.b > b.t - m * 0.5);
    const order = items.slice().sort((a, b) => (a.pin === b.pin ? 0 : a.pin ? -1 : 1) || a.rank - b.rank || (a.was === b.was ? 0 : a.was ? -1 : 1) || (a.i || 0) - (b.i || 0));
    order.forEach((it) => {
      const r = it.r;
      if (it.edge && (r.l < 2 || r.t < 2 || r.r > W - 2 || r.b > H - 2)) return;
      if (!it.pin && hit(r, it.was ? 1 : 6)) return;
      placed.push(r); out.add(it.key);
    });
    return out;
  },
  vwRank(L, u, roomView) {
    const k = L.kind, own = roomView && L.roomId === u.roomId;
    // (a pen code's "on" is only its larger look: it is pinned when it is hovered or picked)
    if ((L.on && k !== 'pen') || L.hot || k === 'ghost' || k === 'ground' || k === 'gm' || k === 'flag' || k === 'cam' || k === 'tick' || k === 'pend' || k === 'corner' || k === 'mid' || k === 'plus') return 0;
    if (k === 'zone' || k === 'sec') return 1;
    if (k === 'room') return roomView ? 6 : 1;
    if (k === 'lane') return own ? 2 : 5;
    if (k === 'door') return own ? 3 : 5;
    if (k === 'device' || k === 'odev') return own ? 4 : 5;
    if (k === 'space') return own ? 4 : 6;
    if (k === 'nopens' || k === 'drop') return 6;
    if (k === 'pen') return L.pen && (L.pen.jr === 0 || L.vwEnd) ? 7 : 8;
    return 6;
  },
  // the last pass of placeLabels: hides what does not fit, never shows what the earlier passes hid
  vwDeclutter(cands, rectOf, u, roomView) {
    if (!this.FLOWMODE) return;
    const W = this.W, H = this.H, items = [], byKey = new Map();
    // a room's lane letters are read as a set: when two of them touch, none of them shows
    const lanes = {};
    cands.forEach((L) => { if (L.vis && L.kind === 'lane' && !L.on) (lanes[L.roomId] = lanes[L.roomId] || []).push(L); });
    Object.keys(lanes).forEach((rid) => {
      const ls = lanes[rid], rs = ls.map(rectOf), m = ls.some((L) => L.vwWas) ? 0 : 4;
      const touch = rs.some((a, i) => rs.some((b, j) => j > i && a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m));
      if (!touch) return;
      // a hall with very many rows, in the room itself: every second, third ... letter, as many as have space
      const by = roomView && rid === u.roomId && ls.length > 8 ? ls.map((L, i) => ({ L: L, r: rs[i] })).sort((p, q) => p.L.lane - q.L.lane) : null;
      for (const st of by ? [2, 3, 4, 6, 8, 12] : []) {
        const k = by.filter((q, i) => i % st === 0); if (k.some((p, i) => i && p.r.l < k[i - 1].r.r + m && p.r.r > k[i - 1].r.l - m && p.r.t < k[i - 1].r.b + m && p.r.b > k[i - 1].r.t - m)) continue;
        by.forEach((q, i) => { if (i % st) q.L.vis = false; }); return;
      }
      ls.forEach((L) => { L.vis = false; });
    });
    cands.forEach((L, i) => {
      if (!L.vis) return;
      // while a new lane is placed, a lane's letter under one of the + spots steps aside (its pens still carry it)
      if (L.kind === 'door' && this.FL && this.FL.add === 'lane' && this.FL.dots) { const b = rectOf(L); if (this.FL.dots.some((d) => d.x > b.l - 34 && d.x < b.r + 34 && d.y > b.t - 24 && d.y < b.b + 24)) { L.vis = false; return; } }
      if (L.kind === 'lane' && this.FL && this.FL.add === 'lane' && this.FL.dots) { const b = rectOf(L); if (this.FL.dots.some((d) => d.x > b.l - 20 && d.x < b.r + 20 && d.y > b.t - 20 && d.y < b.b + 20)) { L.vis = false; return; } }
      if (L.kind === 'pen' && L.pen) { const n = this.vwRunN ? this.vwRunN(L) : 0; L.vwEnd = n > 0 && L.pen.jr === n - 1; }
      const rank = L.kind === 'room' && L.nm ? 0 : this.vwRank(L, u, roomView), pin = rank === 0; // (the names on the farm have found their places already)
      // pen codes of a run whose pens are only a few pixels apart say nothing: none of them shows (in the room that is edited only the first, the last and every fifth are there)
      if (!pin && L.kind === 'pen' && L.pen && this.vwStr && !(roomView && L.roomId === u.roomId && this.flowOn && this.flowOn(u))) { const px = this.vwStr[L.roomId + ':' + L.pen.lane + ':' + L.pen.run + '|p']; if (px != null && px < (L.vwWas ? 5.5 : 6.5)) { L.vis = false; return; } }
      // what you hover or picked, names (they slide in) and the ghost stay even at the edge; the rest show whole or not at all
      const edge = !(L.kind === 'zone' || L.kind === 'sec' || L.kind === 'ghost' || L.kind === 'ground' || L.kind === 'gm' || L.hot || (L.on && L.kind !== 'pen'));
      let r0 = rectOf(L); if (L.kind === 'door' && this.FLOWMODE && this.flowOn && this.flowOn(u) && L.h >= 44) r0 = { l: r0.l + 9, r: r0.r - 9, t: r0.t + 9, b: r0.b - 9 }; // (its touch edge is not seen: the name makes way only where the name itself would lie on another)
      items.push({ key: L.key, rank: rank, r: r0, pin: pin, was: !!L.vwWas, edge: edge, i: i });
      byKey.set(L.key, L);
    });
    const keep = this.vwPick(items, W, H);
    byKey.forEach((L, k) => {
      const on = keep.has(k);
      if (!on) L.vis = false;
      // a label that comes back fades in (only when it comes back: nothing runs while it stays)
      else if (!L.vwWas && !L.shown && L.el.animate && L.kind !== 'ghost') { try { L.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); } catch (e) { /* ignore */ } }
    });
    this.labels.forEach((L) => { L.vwWas = !!L.vis; });
  },
  vwRunN(L) {
    const rm = L.rm; if (!rm || !L.pen) return 0;
    const key = L.pen.lane + ':' + L.pen.run + ':' + L.pen.end;
    if (rm.vwRunP !== rm.pens) { rm.vwRunP = rm.pens; rm.vwRunC = {}; }
    const c = rm.vwRunC;
    if (c[key] == null) c[key] = rm.pens.filter((p) => p.lane === L.pen.lane && p.run === L.pen.run && p.end === L.pen.end).length;
    return c[key];
  },
  // pen code stride with a little give: a finer stride only when it clearly fits, a coarser one only when it clearly does not
  vwStrideOf(key, pitch, need) {
    const ks = [1, 2, 5, 10, 25, 50], fresh = ks.find((k) => k * pitch >= need) || 100;
    const S = this.vwStr || (this.vwStr = {}), prev = S[key];
    let s = fresh;
    if (prev && prev !== fresh) {
      if (prev < fresh && prev * pitch >= need * 0.88) s = prev;
      else if (prev > fresh && fresh * pitch < need * 1.12) s = prev;
    }
    S[key] = s; S[key + '|p'] = pitch;
    return s;
  },

  // ---------- V2: the pen kit's models in View ----------
  // one pen type at one size, flattened to parts (geometry, material, the matrices of its copies) plus where its pigs go
  vwTpl(p) {
    const T = this.T, t = this.M().types.find((x) => x.id === p.t) || {}, fr = p.front || [0, 1];
    const depth = fr[0] ? p.sx : p.sz, wide = fr[0] ? p.sz : p.sx, w = Math.max(40, Math.round(wide * 100)), l = Math.max(80, Math.round(depth * 100));
    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.preset || null]) + ':' + w + 'x' + l, C = this.vwCache || (this.vwCache = new Map());
    if (C.has(key)) return C.get(key);
    let tp = null;
    try {
      if (!this.kit2) this.kit2 = PEN_KIT.PenKit(T);
      const sp = PEN_KIT.specForType(t); sp.w = w; sp.l = l;
      const b = this.kit2.buildPen(sp), by = new Map(), mt = new T.Matrix4(), KM = this.kit2.M || {};
      // seen from above in View, the faint ceiling line and the hanging rods only get in the way of the pigs
      const skip = [KM.ceil, KM.rod, KM.ghost, KM.ghostLn].filter(Boolean);
      b.root.updateMatrixWorld(true);
      b.root.traverseVisible((o) => {
        if (!o.isMesh || Array.isArray(o.material) || skip.indexOf(o.material) >= 0) return;
        const floor = o.parent === b.root, k = o.geometry.uuid + '|' + o.material.uuid + (floor ? '|f' : '');
        let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [], floor: floor }; by.set(k, q); }
        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(o.matrixWorld.clone().multiply(mt)); } } else q.ms.push(o.matrixWorld.clone());
      });
      tp = { parts: Array.from(by.values()), geos: b.geos, lay: this.vwLay(b, sp), w: w, l: l };
    } catch (e) { console.error(e); }
    if (C.size > 60) { C.forEach((v) => { if (v) (v.geos || []).forEach((g) => { try { g.dispose(); } catch (x) { /* ignore */ } }); }); C.clear(); }
    C.set(key, tp); return tp;
  },
  // where the pigs go in one pen, in the kit's own frame (cm; the feed side is +z): a stall or crate each, the warm spot,
  // the feed points, and what pigs keep out of
  vwLay(b, sp) {
    const T = this.T, bx = new T.Box3(), pv = new T.Vector3(), out = { T0: b.T0 || 0, top: (b.T0 || 0) + (sp.wallH || 100), slots: [], feeds: [], blocks: [], heat: null };
    const F = b.fits || {}, LB = b.labels || {};
    const slot = (m, back) => { pv.setFromMatrixPosition(m); const d = new T.Vector3(0, 0, 1).transformDirection(m); out.slots.push({ x: pv.x - d.x * back, z: pv.z - d.z * back, dx: d.x, dz: d.z }); };
    if (sp.kind === 'stall') out.slots.push({ x: 0, z: -6, dx: 0, dz: 1 });
    else if (sp.crate && sp.crate.twin) [-105, 105].forEach((x) => out.slots.push({ x: x, z: -6, dx: 0, dz: 1 }));
    else if (F.crate) slot(F.crate.matrixWorld, 6);
    Object.keys(F).forEach((id) => {
      const g = F[id];
      if (!g) return;
      // a bank of stalls: each stall is one child group, its trough to its own +z
      if (LB[id] === 'Stalls') g.children.forEach((s) => { if (s.type === 'Group') slot(s.matrixWorld, 6); });
      if (id === 'crate' || LB[id] === 'Drinker') return;
      bx.setFromObject(g); if (bx.isEmpty()) return;
      out.blocks.push({ x0: bx.min.x, x1: bx.max.x, z0: bx.min.z, z1: bx.max.z });
      if (id === 'creep') out.heat = { x: (bx.min.x + bx.max.x) / 2, z: (bx.min.z + bx.max.z) / 2 };
    });
    (b.fpts || []).forEach((f) => { if (!f.col) out.feeds.push({ x: f.x, z: f.z }); });
    return out;
  },
  // the floor top of the models in View, metres above the room floor (they stand just on the flat tiles)
  vwBase() { return this.Y.YF + 0.05; },
  // from the kit's frame (cm) to the room's (m) for pen p: the same pose Edit layout's models use
  vwXf(p) {
    const fr = p.front || [0, 1], th = Math.atan2(fr[0], -fr[1]), c = Math.cos(th), s = Math.sin(th), mx = p.mirror ? -1 : 1;
    const pt = (x, z) => { const a = x * mx / 100, b = z / 100; return { x: p.x + a * c + b * s, z: p.z - a * s + b * c }; };
    const dir = (dx, dz) => { const a = dx * mx; return { x: a * c + dz * s, z: -a * s + dz * c }; };
    return { pt: pt, dir: dir };
  },
  vwKitBuild(rm) {
    const T = this.T, dg = new T.Group(), sets = new Map(), pose = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), pos = new T.Vector3(), sc = new T.Vector3();
    rm.pens.forEach((p, pi) => {
      if (p.shape != null || !p.t) return;
      const tp = this.vwTpl(p); if (!tp) return;
      const fr = p.front || [0, 1];
      let s = sets.get(tp); if (!s) { s = { tp: tp, n: [], m: [] }; sets.set(tp, s); }
      pos.set(p.x, 0, p.z); q.setFromAxisAngle(up, Math.atan2(fr[0], -fr[1])); sc.set(p.mirror ? -0.01 : 0.01, 0.01, 0.01);
      pose.compose(pos, q, sc);
      (p.mirror ? s.m : s.n).push({ P: pose.clone(), pi: pi });
    });
    const mx = new T.Matrix4().makeScale(-1, 1, 1), mt = new T.Matrix4(), floors = [], white = new T.Color('#FFFFFF');
    sets.forEach((s) => [[s.n, false], [s.m, true]].forEach((pair) => {
      const poses = pair[0], mir = pair[1]; if (!poses.length) return;
      s.tp.parts.forEach((pt) => {
        const im = new T.InstancedMesh(pt.geo, pt.mat, poses.length * pt.ms.length), who = [];
        let i = 0; poses.forEach((o) => pt.ms.forEach((L) => { mt.multiplyMatrices(o.P, L); if (mir) mt.premultiply(mx); im.setMatrixAt(i, mt); who[i] = o.pi; i++; }));
        if (mir) im.scale.set(-1, 1, 1);
        // the floor carries what the pen holds (the tile's colour); everything else keeps its own
        if (pt.floor) { for (let j = 0; j < i; j++) im.setColorAt(j, white); floors.push({ im: im, who: who }); }
        im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.raycast = () => {};
        dg.add(im);
      });
    }));
    dg.position.y = this.vwBase(); dg.scale.y = 0.001; dg.visible = false;
    // the frame round a hovered or picked pen rests on its walls (on the floor the walls would hide it)
    let top = 0; sets.forEach((s) => { top = Math.max(top, s.tp.lay.top || 0); });
    return { group: dg, floors: floors, top: top / 100 };
  },
  // the floor tint follows the tiles (paintRoom calls this after it colours them)
  vwKitPaint(rm) {
    const d = this.vwK;
    if (!d || d.rm !== rm || !rm.im || !rm.im.instanceColor) return;
    const T = this.T, c = this.vwC1 || (this.vwC1 = new T.Color()), w = this.vwC2 || (this.vwC2 = new T.Color('#FFFFFF'));
    d.floors.forEach((f) => {
      for (let j = 0; j < f.who.length; j++) { rm.im.getColorAt(f.who[j], c); c.lerpColors(w, c, 0.7); f.im.setColorAt(j, c); }
      if (f.im.instanceColor) f.im.instanceColor.needsUpdate = true;
    });
    this.dirty = true;
  },
  vwKitClear() {
    const d = this.vwK; this.vwK = null; this.vwFy = 0;
    if (!d) return;
    d.group.traverse((x) => { if (x.isInstancedMesh) x.dispose(); });
    if (d.group.parent) d.group.parent.remove(d.group);
    if (d.rm && d.rm.quiet) d.rm.quiet.visible = true;
    this.dirty = true;
  },
  // every drawn frame (cheap: nothing is built unless the room or the zoom changes)
  vwTick(u, dt) {
    const rm = this.vwOn(u) && u.view === 'room' && this.IP && this.rooms ? this.rooms.find((x) => x.id === u.roomId) : null;
    const want = !!(rm && this.T && this.vwNear());
    let d = this.vwK;
    if (d && (d.rm !== rm || d.pens !== (rm && rm.pens) || d.rm.dead)) { this.vwKitClear(); d = null; }
    if (!d && want) {
      const b = this.vwKitBuild(rm);
      d = this.vwK = { rm: rm, pens: rm.pens, group: b.group, floors: b.floors, top: b.top, k: 0, e: null };
      rm.g.add(b.group); this.vwKitPaint(rm);
    }
    if (!d) return;
    const k0 = d.k, k = want ? Math.min(1, k0 + (dt || 0.016) / 0.36) : Math.max(0, k0 - (dt || 0.016) / 0.28);
    if (k === k0 && d.e != null) return;
    const e = want ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k);
    d.k = k; d.e = e; d.group.visible = k > 0.002; d.group.scale.y = Math.max(0.001, e); if (d.rm.quiet) d.rm.quiet.visible = e < 0.5;
    // frames round a hovered or picked pen sit on the models' walls while they are up
    const fy = (this.vwBase() + d.top - this.Y.YF - 0.03) * e;
    if (Math.abs(fy - (this.vwFy || 0)) > 0.004 || k === 0 || k === 1) { this.vwFy = fy; if (rm && rm.hlH && this.pkRoom === rm.id) { rm.hlKey = ''; this.syncHl(); } }
    this.dirty = true;
  },

  // ---------- V3: the pigs in the models ----------
  // called by pigsBuild in View: places every pig of the room in its pen's model and sets where pen codes stand.
  // Returns false (the earlier stalls and rails then draw) outside View's flow.
  // spaces in a lane that are no pens (a store, a wash area): a plain floor with low walls round it, and its name
  vwSpaces(r, g, sps, X0, Z0, loc) {
    const T = this.T, Y = this.Y, K = 0.01, hw = 0.5, t = 0.07; this.vwSpM = this.vwSpM || { f: new T.MeshStandardMaterial({ color: '#DAD7CC', roughness: 1 }), w: new T.MeshStandardMaterial({ color: '#BDB9AC', roughness: 0.95 }) };
    (sps || []).forEach((s, k) => {
      const x = X0 + s.u * K, z = Z0 - s.v * K, sx = s.su * K - 0.04, sz = s.sv * K - 0.04;
      [[x, z, sx, 0.05, sz, 'f'], [x - sx / 2 + t / 2, z, t, hw, sz, 'w'], [x + sx / 2 - t / 2, z, t, hw, sz, 'w'], [x, z - sz / 2 + t / 2, sx, hw, t, 'w'], [x, z + sz / 2 - t / 2, sx, hw, t, 'w']].forEach((b) => {
        const m = new T.Mesh(this.unitBox, this.vwSpM[b[5]]); m.position.set(b[0], Y.YF, b[1]); m.scale.set(b[2], b[3], b[4]); m.receiveShadow = true; m.raycast = () => {}; g.add(m);
      });
      this.label('space:' + r.id + ':' + k, 'space', s.name, x, Y.YF + 0.3, z, loc);
    });
  },
  // the space under a floor point (metres, in the room), as a pen a click can pick
  vwSpaceAt(rm, gx, gz) {
    const dv = this.Dv().room[rm.id], v = new this.T.Vector3(gx + this.off.x, 0, gz + this.off.z); if (!dv || !(dv.spaces || []).length) return null; rm.g.worldToLocal(v);
    const s = dv.spaces.find((q) => Math.abs(v.x - rm.X0 - q.u * 0.01) < q.su * 0.005 && Math.abs(v.z - rm.Z0 + q.v * 0.01) < q.sv * 0.005); return s ? { lane: s.lane, run: s.run, jr: 0, space: s } : null;
  },
  vwFill(rm, o) {
    if (!this.vwOn() || !PIGS_MODULE.penFill) return false;
    const P = PIGS_MODULE, gm = o.gm, X0 = o.X0, cell = o.cell, base = this.vwBase(), y0 = o.y0;
    // pen codes: one column of codes in each aisle, as before
    gm.lanes.forEach((ln) => {
      const xA = X0 + ln.x0, xB = X0 + ln.x1;
      rm.pens.forEach((p) => { if (p.lane === ln.i) p.lx = o.labLeft[ln.i] ? xA + 0.32 : xB - 0.32; });
    });
    rm.pens.forEach((p) => { if (p.end != null) p.lz = p.z + p.sz / 2 + 0.5; });
    const rng = o.rng;
    rm.pens.forEach((p) => {
      const c = cell[p.code];
      o.setCur(p.code);
      if (!c || !c.kind || !p.t) return;
      const tp = this.vwTpl(p); if (!tp) return;
      const X = this.vwXf(p), lay = tp.lay, y = base + (lay.T0 || 0) / 100 + 0.004;
      const L = {
        y: y,
        slots: lay.slots.map((s) => { const a = X.pt(s.x, s.z), d = X.dir(s.dx, s.dz); return { x: a.x, z: a.z, yaw: P.yawTo(d.x, d.z) }; }),
        heat: lay.heat ? X.pt(lay.heat.x, lay.heat.z) : null,
        feeds: lay.feeds.map((f) => X.pt(f.x, f.z)),
        blocks: lay.blocks.map((b) => { const a = X.pt(b.x0, b.z0), b2 = X.pt(b.x1, b.z1); return { x0: Math.min(a.x, b2.x), x1: Math.max(a.x, b2.x), z0: Math.min(a.z, b2.z), z1: Math.max(a.z, b2.z) }; }),
        area: { x0: p.x - p.sx / 2 + 0.1, x1: p.x + p.sx / 2 - 0.1, z0: p.z - p.sz / 2 + 0.1, z1: p.z + p.sz / 2 - 0.1 }
      };
      P.penFill(o.field, rng, L, c, {});
      // while the models are down a lone pig shows on its flat tile: it stands that much lower
      const bk = o.bucket(); bk.dy = y - y0;
      // a group pen opens on its own (the pigs in rows, heads to the feed): it needs the pen's floor and feed side
      if (c.kind === 'weaners' || c.kind === 'gilts') {
        // heads to the feeder when it is at an end of the pen, else to the pen's front
        const fr = p.front || [1, 0], f0 = L.feeds[0], fx = f0 ? f0.x - p.x : 0, fz = f0 ? f0.z - p.z : 0;
        const head = f0 && Math.abs(fx) > Math.abs(fz) ? Math.sign(fx) : fr[0] ? Math.sign(fr[0]) : 1;
        bk.pen = { x: p.x, z: p.z, y: y, sx: p.sx - 0.05, sz: p.sz - 0.05, head: head, len: c.kind === 'weaners' ? P.CLASSES.weaner : P.CLASSES.sow * 0.88, feeder: c.kind === 'weaners' };
      }
    });
    return true;
  }
});
