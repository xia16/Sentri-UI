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
    const P = { place_lane: 1, add_run: 1, set_run: 1, split_run: 1, set_lane: 1, set_cont: 1, move_lane: 1, move_run: 1, add_end_row: 1, set_end_row: 1, draw_pen: 1, add_pillar: 1, set_pillar: 1, set_room_size: 1 };
    ops = [].concat(ops).map((o) => (o && P[o.op] && o.push == null ? Object.assign({ push: true }, o) : o));
    const res = this.E.applyOps(this.M(), ops, { mutate: true });
    if (res.changes.length) this.lastCh = res.changes[0];
    this.bump();
    return res;
  },
  // a room whose size was not given (open) never shrinks below the size it showed when it was opened; it still grows with its lanes
  flEnsureBase(rid, mn) {
    const r = rid ? this.roomById(rid) : this.flRoom(); if (!r || !this.E.roomOpen(r)) return;
    const g = this.E.roomGeom(r, this.tmap()); if (!g) return; mn = mn || {};
    const ops = [{ op: 'set_room', room: r.id, base: { w: Math.round(Math.max(g.W, mn.w || 0)), l: Math.round(Math.max(g.L, mn.l || 0)) } }];
    // a door nobody moved opens on the aisle nearest the middle, so it would jump when a lane is added: it is pinned where it stands
    const md = g.doors && g.doors.find((x) => x.main);
    if (md && !(Array.isArray(r.doors) && r.doors.length) && !(r.door && r.door.offset != null)) ops.push({ op: 'move_door', room: r.id, door: 'main', offset: Math.round(md.offset) });
    this.E.applyOps(this.M(), ops, { mutate: true });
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
  },
  // one user action: ops, rebuild, repaint
  flop(ops, label, key) {
    const r = this.flRoom();
    if (!r) return { problems: [], info: null };
    if (this.FL.based !== r.id) { this.FL.based = r.id; this.flEnsureBase(); }
    if (this.FL.msgUndo) { this.FL.msg = ''; this.FL.msgUndo = false; }
    if (label) this.say(label, key);
    const fp = () => { const g = this.E.roomGeom(r, this.tmap()); return r.at ? [r.at.x, r.at.z, g.W, g.L].join(',') : ''; }, fp0 = fp();
    const res = this.flRaw(ops);
    this.sync([r.id]);
    // a room that grew: the walkways Sentri suggested follow it (drawn ones stay)
    if (fp() !== fp0 && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true);
    this.FL.noteLane = null;
    this.flBump();
    if (res.problems.length) this.flMsg(res.problems[0]);
    else { const mv = res.changes.find((c) => / moved over to make room$/.test(c)); if (mv) this.flMsg(mv, true); }
    return res;
  },
  flMsg(t, undo) { this.FL.msg = t; this.FL.msgUndo = !!undo; this.flBump(); clearTimeout(this.flMsgT); if (!undo) this.flMsgT = setTimeout(() => { if (this.FL && this.FL.msg === t) { this.FL.msg = ''; this.FL.msgUndo = false; this.flBump(); } }, 2600); },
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
    return this.wpos(rm, x, this.Y.YF + (y == null ? 0.05 : y), z).clone();
  },
  flS(p) { const q = p.clone().project(this.camera); return { x: (q.x * 0.5 + 0.5) * this.W, y: (-q.y * 0.5 + 0.5) * this.H }; },
  flScr(rm, u, v, y) { return this.flS(this.flPt(rm, u, v, y)); },
  // centimetres per screen pixel along v (a) and u (b) near a point
  flScale(rm, u, v) { const a = this.flScr(rm, u, v), b = this.flScr(rm, u, v + 100), c = this.flScr(rm, u + 100, v); return { v: 100 / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), u: 100 / Math.max(1, Math.hypot(c.x - a.x, c.y - a.y)), vx: (b.x - a.x), vy: (b.y - a.y), ux: (c.x - a.x), uy: (c.y - a.y) }; },
  flGeom() { const r = this.flRoom(); return r ? this.E.roomGeom(r, this.tmap()) : null; },
  // the wall at the far end: for a room sized by hand it is the outline, not the length the pens need
  flWall(g) { const r = this.flRoom(); if (r && r.outline && r.outline.length) { const zs = r.outline.map((p) => p[1]); return Math.max.apply(0, zs) - Math.min.apply(0, zs); } return g.L; },
  // where a lane's runs sit along v: start, and each run's start/end
  flLane(g, i) {
    const ln = g.lanes[i]; if (!ln) return null;
    const s = g.v0 + (ln.voff || 0), runs = ln.runs.map((u) => ({ k: u.k, type: u.type, v0: s + u.off, v1: s + u.off + (u.span != null ? u.span : u.n * u.w), n: u.n, w: u.w, d: u.d, gap: u.gap, walk: u.walk, pattern: u.pattern }));
    const end = ln.empty ? s : (runs.length ? runs[runs.length - 1].v1 : s);
    const cont = ln.cont ? { v0: end + ln.cont.gap, gap: ln.cont.gap } : null;
    return { ln: ln, s: s, runs: runs, end: end, u0: ln.x0, u1: ln.x1, um: (ln.x0 + ln.x1) / 2, cont: cont };
  },
  flFit(g, lane, at) { // how many cm are left from a point of the lane up to the wall
    const L = this.flLane(g, lane); return L ? Math.max(0, this.flWall(g) - (at == null ? L.end : at)) : 0;
  },
  // where lane i may stretch to: the wall, or the start of a lane that stands in line behind it
  flLimit(g, i) {
    const L = this.flLane(g, i), root = g.lanes[i].root; let lim = this.flWall(g);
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
    const mine = this.M().types.filter((t) => !t.hidden && !known[t.id] && !known[t.preset] && !P.some((p) => p.name === t.name)).map((t) => ({ id: t.id, name: t.name, w: t.w, l: t.l, own: true, per: 1, uses: t.uses, preset: t.preset }));
    const gr = [];
    if (mine.length) gr.push({ name: 'Your pen types', items: mine });
    const rest = [{ name: 'Gestation', items: by(['gest', 'free', 'fstalls', 'gstalls', 'floorfed', 'esf', 'straw']) }, { name: 'Farrowing', items: by(['crate', 'diag', 'swing', 'twin', 'ffarrow']) }, { name: 'Nursery', items: by(['nursery', 'flatdeck']) }, { name: 'Finishing', items: by(['grow', 'wtf']) }, { name: 'Boars and gilts', items: by(['gilt', 'boar']) }, { name: 'Sick pigs', items: by(['sick']) }];
    // the room's own stage comes first (named by its section or the pens in it)
    const rr = this.flRoom(), sec = rr && rr.section ? (this.M().sections || []).find((s) => s.id === rr.section) : null, nm = ((sec && sec.name) || '') + ' ' + ((rr && rr.name) || '');
    const stage = /farrow/i.test(nm) ? 'Farrowing' : /gest/i.test(nm) ? 'Gestation' : /nurs/i.test(nm) ? 'Nursery' : /finish|grow/i.test(nm) ? 'Finishing' : /boar|gilt/i.test(nm) ? 'Boars and gilts' : /sick/i.test(nm) ? 'Sick pigs' : '';
    rest.sort((a, b) => (b.name === stage) - (a.name === stage));
    return gr.concat(rest);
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
    const key = 'T:' + t.id + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.wallH || 0, !!t.pair]);
    if (!this.flTh) return null;
    if (this.flTh[key] === undefined) { this.flTh[key] = null; setTimeout(() => { if (!this.alive) return; this.flTh[key] = this.flThumbOne(PEN_KIT.baseOf(t), PEN_KIT.specForType(t)); this.flBump(); }, 20); }
    return this.flTh[key];
  },

  // ----- close up: past one zoom step every pen of the room turns into its real model at once (never a mix of tiles and models);
  // the models rise out of the floor and sink back, one instanced set per pen size so a whole barn stays light -----
  flSpecFor(typeId) { const t = this.M().types.find((x) => x.id === typeId) || {}; return PEN_KIT.specForType(t); },
  flDtWant() { if (!this.cam || !this.ppm) return false; const k = this.ppm(), was = (this.flDtK || 0) > 0.5; return k >= (was ? 23 : 27); },
  // one pen size of one pen type, built once: its meshes flattened to (geometry, material, local matrices)
  flDtTemplate(p) {
    const T = this.T, t = this.M().types.find((x) => x.id === p.t) || {}, fr = p.front || [0, 1];
    const depth = fr[0] ? p.sx : p.sz, wide = fr[0] ? p.sz : p.sx, w = Math.max(40, Math.round(wide * 100)), l = Math.max(80, Math.round(depth * 100));
    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.wallH || 0, !!t.pair]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());
    if (C.has(key)) return C.get(key);
    let tp = null;
    try {
      const sp = PEN_KIT.specForType(t); sp.w = w; sp.l = l;
      const mid = (q) => !!sp.pair && !!q.shared && q.slot === 'right' && q.type !== 'swing', shF = (sp.feeders || []).filter(mid), shD = (sp.drinkers || []).filter(mid);
      const sp2 = shF.length || shD.length ? Object.assign({}, sp, { feeders: (sp.feeders || []).filter((q) => !mid(q)), drinkers: (sp.drinkers || []).filter((q) => !mid(q)) }) : sp;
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
    } catch (e) { console.error(e); }
    if (C.size > 80) { C.forEach((v) => { if (v) (v.geos || []).forEach((g) => { try { g.dispose(); } catch (x) { /* ignore */ } }); }); C.clear(); }
    C.set(key, tp); return tp;
  },
  flDtBuild(rm) {
    const T = this.T, dg = new T.Group(), sets = new Map(), pose = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), pos = new T.Vector3(), sc = new T.Vector3();
    rm.pens.forEach((p) => {
      if (p.shape != null || !p.t) return;
      const tp0 = this.flDtTemplate(p); if (!tp0) return;
      const tp = p.mirror && tp0.pairM ? tp0.pairM : tp0, fr = p.front || [0, 1];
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
      (rm.marks || []).forEach((m) => { const n = (m.userData.codes || []).length; for (let i = 0; i < n; i++) { m.getMatrixAt(i, mt); d.hid.push({ m: m, i: i, mt: mt.clone() }); m.setMatrixAt(i, zero); } m.instanceMatrix.needsUpdate = true; });
    } else if (k <= 0.5 && d.hid) { d.hid.forEach((s) => { s.m.setMatrixAt(s.i, s.mt); s.m.instanceMatrix.needsUpdate = true; }); d.hid = null; }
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
    this.flDt = null; this.dirty = true;
  },
  // the pen type of the document a tray item stands for; made when it is first used
  flType(pre) {
    const m = this.M();
    if (pre.own && m.types.some((x) => x.id === pre.id)) return pre.id;
    let t = m.types.find((x) => !x.hidden && !x.parts && (x.id === pre.id || x.preset === pre.id || x.name === pre.name));
    if (t) return t.id;
    const use = { Stalls: 'Gestation', 'Group gestation': 'Gestation', Farrowing: 'Farrowing', 'Growing pigs': pre.id === 'nursery' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing', 'Gilts, boars and sick pigs': pre.id === 'boar' ? 'Boars' : pre.id === 'sick' ? 'Sick' : 'Gilts' }[pre.group] || 'Gestation';
    const res = this.flRaw({ op: 'add_pen_type', id: pre.id, name: pre.name, uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [use], per: pre.per || 1, perPen: pre.id === 'wtf' ? { Nursery: pre.per || 1, Finishing: pre.per || 1 } : undefined, w: pre.w, l: pre.l, preset: pre.id });
    return res.problems.length ? null : pre.id;
  },
  flTypeName(id) { const t = this.M().types.find((x) => x.id === id); return t ? t.name : id; },
  // ----- the two things the tray does -----
  flDropOn(tg, pre) {
    const r = this.flRoom(), g = this.flGeom();
    const tid = this.flType(pre);
    if (!tid) return;
    if (this.FL.newType === tid) this.FL.newType = null;
    const L = this.flLane(g, tg.lane), pw = this.tmap()[tid].w || pre.w;
    const joinAt = tg.at != null && tg.at < L.runs.length;
    const at0 = tg.at == null ? L.end + (L.cont ? L.cont.gap : 0) : (L.runs[tg.at] ? L.runs[tg.at].v0 : L.end);
    const open = this.E.roomOpen(r), raw = Math.floor(this.flFit(g, tg.lane, joinAt ? L.end : at0) / pw), fit = Math.max(1, raw);
    const lastT = L.runs.length ? L.runs[L.runs.length - 1].type : null, grows = !joinAt && !L.cont && lastT === tid, step = this.flStep(tid);
    const n0 = this.flRoundN(joinAt || grows ? 1 : Math.min(fit, this.FL.lastN || (pw >= 300 ? 1 : 10)), step);
    const o = { op: 'add_run', room: r.id, lane: tg.lane, type: tid, n: n0 };
    if (joinAt) o.at = tg.at;
    const h0 = this.hist ? this.hist.past.length : 0, key = 'fl:add:' + Date.now(), label = 'Add ' + this.flTypeName(tid) + ' to lane ' + (g.lanes[tg.lane].name);
    const res = this.flop(o, label, key);
    if (res.problems.length) return;
    const info = res.info || {};
    const F = this.FL, same = !!(F.sel && F.sel.lane === info.lane); this.flAddEnd(); F.pk = null; F.pick = null; F.count = null; F.moveOn = false;
    // the pens appear in place: a lane already in view keeps the camera where it is (no zoom to fit the new length)
    F.sel = { lane: info.lane, run: info.run }; if (!same) F.zoom = true; F.selN++; F.stay = same;
    F.fresh = { lane: info.lane, run: info.run, max: open ? null : Math.max(0, (info.n || n0) - n0) + raw };
    F.focusReq = 'rn:' + info.run;
    this.flBump();
  },
  flSetN(n, live) {
    const c = this.FL.count, r = this.flRoom(); if (!c || !r) return;
    const cap = 100 - (c.base || 0);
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
    if (nl != null && o.continue) { this.FL.sel = { lane: nl, run: null }; this.FL.zoom = true; this.FL.pick = { lane: nl, at: null }; }
    else if (nl != null) { this.FL.sel = { lane: nl, run: null }; this.FL.zoom = true; this.FL.pick = null; this.FL.ren = true; this.FL.nameV = null; this.FL.focusReq = 'name'; } else { this.FL.sel = null; this.FL.zoom = false; }
    this.flBump(); this.reframe(500);
    return res;
  },
  flDelRun(lane, run) {
    const r = this.flRoom(), g = this.flGeom(), L = this.flLane(g, lane), n = L.runs[run] ? L.runs[run].n : 0, nm = g.lanes[lane].name;
    this.FL.sel = { lane: lane, run: null }; this.FL.fresh = null;
    this.flop({ op: 'remove_run', room: r.id, lane: lane, run: run }, 'Delete the pens');
    this.flMsg(n + (n === 1 ? ' pen' : ' pens') + ' removed from lane ' + nm, true);
  },
  flDelLane(lane) {
    const r = this.flRoom(), g = this.flGeom(), nm = g.lanes[lane].name, n = g.lanes[lane].n || 0;
    this.FL.sel = null; this.FL.zoom = false;
    this.flop({ op: 'remove_lane', room: r.id, lane: lane }, 'Delete lane ' + nm);
    this.flMsg('Lane ' + nm + ' removed' + (n ? ' · ' + n + (n === 1 ? ' pen' : ' pens') : ''), true); this.flReframe();
  },
  flReframe() { this.reframe(600); },
  // ----- selection and the camera -----
  flSelect(sel) {
    const F = this.FL;
    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    if (!sel || !F.sel || sel.lane !== F.sel.lane) F.moveOn = false;
    // the same lane picked again (another of its groups): the camera stays; a lane picked from the room zooms to it
    const same = !!(sel && F.sel && sel.lane === F.sel.lane);
    F.sel = sel; F.selN++; F.count = null; F.choice = null; this.flAddEnd(); F.pk = null; F.ren = false; F.gapEdit = null; F.rnTxt = null; F.noteLane = null; F.pick = null; F.fresh = null; F.stay = false;
    F.zoom = !!sel;
    this.flBump(); if (!same) this.reframe(650);
  },
  // the one card for something that is not a lane (a door, a device, the room's details): it takes the panel's place
  flPick(pk) {
    const F = this.FL; if (!F) return;
    if (F.msgUndo) { F.msg = ''; F.msgUndo = false; }
    F.pk = pk; F.sel = null; F.pick = null; F.choice = null; this.flAddEnd(); F.count = null; F.ren = false; F.moveOn = false; F.noteLane = null; F.fresh = null; F.gapEdit = null;
    F.zoom = false; F.selN++;
    this.flBump();
  },
  // is the picked thing still there (after an undo)?
  flPkLive(pk) {
    const r = this.flRoom(); if (!pk || !r) return false;
    if (pk.k === 'room') return true;
    const dv = this.Dv().room[r.id]; if (!dv) return false;
    if (pk.k === 'door') return !!(dv.doors || [])[pk.i];
    if (pk.k === 'dev') return (dv.devices || []).some((x) => x.id === pk.id);
    return false;
  },
  // leave Add (its spots, its ghost)
  flAddEnd() { const F = this.FL; if (!F) return; F.add = false; F.addDev = null; F.addQ = null; F.addKey = ''; if (this.dgh && this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } const gh = this.flEl && this.flEl.querySelector('[data-devgh]'); if (gh) gh.style.display = 'none'; },
  flClearAll() { const F = this.FL; F.sel = null; F.pk = null; F.pick = null; F.choice = null; this.flAddEnd(); F.count = null; F.ren = false; F.moveOn = false; F.zoom = false; F.fresh = null; F.gapEdit = null; F.selN++; },
  flFrame(u) {
    const sel = this.FL.sel, rm = this.flRm(), g = this.flGeom(); if (!sel || !rm || !g) return null;
    const L = this.flLane(g, sel.lane); if (!L || !L.ln) return null;
    let v0 = L.s, v1 = Math.max(L.end, L.s + 300); if (L.cont) v1 = Math.max(v1, L.cont.v0 + 300); if (L.ln.empty) v1 = Math.max(v1, this.flLimit(g, sel.lane));
    const vm = (v0 + v1) / 2, hv = Math.max((v1 - v0) / 2 + 160, 450), hu = Math.max((L.u1 - L.u0) / 2 + 220, 350);
    const T = this.T, box = new T.Box3(), pts = [];
    [[L.um - hu, vm - hv], [L.um + hu, vm - hv], [L.um - hu, vm + hv], [L.um + hu, vm + hv]].forEach((q) => { const p = this.flPt(rm, q[0], q[1], 0); pts.push(p); box.expandByPoint(p); const t = p.clone(); t.y += 1.2; pts.push(t); box.expandByPoint(t); });
    const th = (rm.r.rot || 0) * Math.PI / 180, TOP = 1.5702;
    return this.fitCam(box, (u.plan ? Math.PI / 2 : 1.22) + th, u.plan ? TOP : 0.9, { l: 28, t: 96, b: 96, r: 384 }, pts);
  },
  flUp() { // Back: one level up
    const F = this.FL; if (!F) return false;
    if (F.ed) { this.flEdEsc(); return true; }
    if (F.np) { F.np = null; this.flNpBack(); this.flBump(); return true; }
    if (F.pick) { F.pick = null; this.flBump(); return true; }
    if (F.moveOn) { F.moveOn = false; this.flBump(); return true; }
    if (F.count) { this.flCountClose(false); return true; }
    if (F.gapEdit) { this.flGapCommit(); return true; }
    if (F.add === 'dev' && F.addDev) { F.addDev = null; this.flAddEnd(); F.add = 'dev'; this.flBump(); return true; }
    if (F.choice || F.add) { F.choice = null; this.flAddEnd(); this.flBump(); return true; }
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
    if (F.add === 'door' && !(hit && hit.roomId)) { const sp = this.flDoorSpot(e, rm, -1, null, 160); if (sp) { this.flAddDoor(sp); return true; } if (outside) { this.flAddEnd(); this.flBump(); } return true; }
    if (F.add === 'dev' && F.addDev && this.devServes(F.addDev) !== 'pens' && inside && !(hit && hit.roomId)) { this.flAddDevAt(e); return true; }
    if (outside) {
      if (F.sel || F.pk || F.add || F.choice || F.pick) { const z = F.zoom; this.flClearAll(); this.flBump(); if (z) this.reframe(650); return true; }
      this.goUp(true); return true;
    }
    if (hit && hit.pen && hit.pen.lane != null && hit.pen.shape == null && !F.add) {
      const p = hit.pen;
      if (F.sel && F.sel.lane === p.lane) { F.sel = { lane: p.lane, run: p.run }; F.pick = null; F.fresh = null; this.flBump(); } else this.flSelect({ lane: p.lane, run: p.run });
      return true;
    }
    if (F.choice || F.add) { F.choice = null; this.flAddEnd(); this.flBump(); return true; }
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
    el.addEventListener('pointerdown', (e) => { const t = e.target.closest('[data-pre]'); if (t) this.flDragStart(e, t.getAttribute('data-pre')); const gp = e.target.closest('[data-gap]'); if (gp) this.flGapStart(e, gp); const gr = e.target.closest('[data-grip]'); if (gr) this.flGripStart(e, gr); });
    const ROOM_IN = { rmname: 1, rmw: 1, rml: 1, dvcode: 1 };
    el.addEventListener('input', (e) => {
      const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      if (k === 'n' && F.count) {
        const v = String(t.value).replace(/\D/g, '').slice(0, 3); F.count.txt = v;
        const n = parseInt(v, 10);
        if (n >= 1) { const cap = 100 - (F.count.base || 0); if (n > cap) { F.count.txt = String(cap); t.value = String(cap); } this.flSetN(n, true); }
      }
      if (k && k.indexOf('rn:') === 0) { F.rnTxt = String(t.value).replace(/\D/g, '').slice(0, 3); F.rnRun = +k.slice(3); }
      if (k === 'gapcm' && F.gapEdit) F.gapEdit.txt = String(t.value).replace(/\D/g, '').slice(0, 4);
      if (ROOM_IN[k]) this.flRoomIn(k, t.value, false);
      if (k === 'name') { const v = String(t.value).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); t.value = v; F.nameV = v; F.ren = true; const ex = el.querySelector('[data-nameex]'); if (ex) ex.textContent = v ? 'Its pens: ' + v + '1, ' + v + '2, ' + v + '3…' : 'Type a letter'; }
    });
    el.addEventListener('keydown', (e) => {
      const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      if (k === 'n') { if (e.key === 'Enter') { e.preventDefault(); this.flCountClose(false); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flCountClose(true); } else if (e.key === 'ArrowUp') { e.preventDefault(); this.flStepCount(1); } else if (e.key === 'ArrowDown') { e.preventDefault(); this.flStepCount(-1); } }
      if (k && k.indexOf('rn:') === 0) { if (e.key === 'Enter') { e.preventDefault(); this.flRunN(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.rnTxt = null; t.blur(); this.flBump(); } }
      if (ROOM_IN[k]) { if (e.key === 'Enter') { e.preventDefault(); t._done = true; this.flRoomIn(k, t.value, true); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t._done = true; F.rmIn = null; F.dvIn = null; t.blur(); this.flBump(); } }
      if (k === 'gapcm') { if (e.key === 'Enter') { e.preventDefault(); this.flGapCommit(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.gapEdit = null; this.flBump(); } }
      if (k === 'name') { if (e.key === 'Enter') { e.preventDefault(); this.flRename(t.value); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); F.ren = false; this.flBump(); } }
    });
    el.addEventListener('focusin', (e) => { const t = e.target; if (this.flRestoring || !t || !t.getAttribute || !t.getAttribute('data-fl-in')) return; t._fresh = true; try { t.select(); } catch (x) { /* ignore */ } });
    el.addEventListener('mouseup', (e) => { const t = e.target; if (t && t._fresh) { t._fresh = false; e.preventDefault(); } });
    el.addEventListener('focusout', (e) => {
      if (this.flRebuilding) return; const t = e.target; if (!t || !t.getAttribute) return; const k = t.getAttribute('data-fl-in'), F = this.FL;
      const keep = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-keep]');
      if (k === 'n' && F.count && !keep) setTimeout(() => { if (F.count && !(el.contains(document.activeElement) && document.activeElement.getAttribute('data-fl-in') === 'n')) this.flCountClose(false); }, 0);
      if (k && k.indexOf('rn:') === 0 && !keep) setTimeout(() => { if (F.rnTxt != null) this.flRunN(); }, 0);
      if (k === 'gapcm' && !keep) setTimeout(() => { if (F.gapEdit) this.flGapCommit(); }, 0);
      if (ROOM_IN[k] && !t._done && !keep) { const val = t.value; setTimeout(() => this.flRoomIn(k, val, true), 0); }
      if (ROOM_IN[k]) t._done = false;
      if (k === 'name' && !keep) setTimeout(() => { if (F.ren) this.flRename(t.value); }, 0);
    });
    if (!this.flKeyBound) { this.flKeyBound = true; document.addEventListener('pointerdown', (e) => this.flLaneDown(e), true); window.addEventListener('pointermove', (e) => this.flPtrMove(e)); }
    return true;
  },
  flRename(v) {
    const r = this.flRoom(), F = this.FL, sel = F.sel; if (!sel || !r) return;
    v = String(v || '').trim().toUpperCase(); F.ren = false;
    if (v) this.flop({ op: 'set_lane', room: r.id, lane: sel.lane, name: v }, 'Rename the lane');
    else this.flBump();
  },
  flStepCount(d) { const c = this.FL.count; if (!c) return; c.txt = null; this.flSetN(c.n + d); },
  // the run toolbar's own number field: typed, then Enter or click away
  flRunN() {
    const F = this.FL, r = this.flRoom(), sel = F.sel, run = F.rnRun != null ? F.rnRun : sel && sel.run; if (!sel || run == null) { F.rnTxt = null; return; }
    const txt = F.rnTxt; F.rnTxt = null; F.rnRun = null;
    const n = parseInt(txt, 10); if (!(n >= 1)) { this.flBump(); return; }
    const L0 = this.flLane(this.flGeom(), sel.lane), ru0 = L0 && L0.runs[run], nn = Math.min(100, this.flRoundN(n, ru0 ? this.flStep(ru0.type) : 1));
    if (ru0 && nn === ru0.n) { this.flBump(); return; }
    this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: nn }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN);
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
    this.flRaw({ op: 'set_run', room: r.id, lane: ge.lane, run: ge.run, gap: use }); this.sync([r.id]); ge.cm = use;
    this.flSig = ''; this.dirty = true;
  },
  flAct(a, el) {
    const F = this.FL, r = this.flRoom(), g = this.flGeom();
    const [k, v, w] = a.split(':');
    if (F.mv && F.mv.held) F.mv = null;
    if (F.msgUndo && k !== 'undo') { F.msg = ''; F.msgUndo = false; }
    if (k === 'rsz') {
      // the name and size in the top bar open the room's details; the details set its size or let it grow
      if (v === 'open') { if (F.pk && F.pk.k === 'room') { F.pk = null; this.flBump(); } else { F.rmIn = null; this.flPick({ k: 'room' }); } }
      else if (v === 'grow') { if (this.E.roomOpen(r)) return; const s = this.flSize(); this.flop([{ op: 'set_room', room: r.id, base: { w: s.W, l: s.L } }, { op: 'set_room_size', room: r.id, w: null }], 'Let the room grow'); this.flBump(); }
      else if (v === 'fix') { if (!this.E.roomOpen(r)) return; const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W, l: s.L, clear: true }, 'Give the room its own size'); this.flBump(); }
      else this.flRoomSize(v, +w);
      return;
    }
    if (k === 'wider') { const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true }, 'Make the room wider'); this.flBump(); return; }
    if (k === 'back') { this.flBack(); return; }
    if (k === 'selback') { if (!this.flUp()) this.flSelect(null); return; }
    if (k === 'home') { if (F.count) this.flCountClose(false); this.goScope('', '', { ms: 560 }); return; }
    if (this.flRoomAct && this.flRoomAct(k, v, w, el)) return;
    if (k === 'undo') { this.undoStep(); this.flAfterDoc(); return; }
    if (k === 'redo') { this.redoStep(); this.flAfterDoc(); return; }
    if (k === 'done') { F.sel = null; this.setVm('view'); return; }
    if (k === 'addlane' || k === 'adddoor' || k === 'adddev') {
      const want = { addlane: 'lane', adddoor: 'door', adddev: 'dev' }[k], was = F.add, zoomed = F.zoom;
      F.mv = null; this.flClearAll(); F.noteLane = null;
      if (was !== want) F.add = want;
      this.flBump();
      // Add lane frames the room with its spots (some may lie past a wall that grows); the others only leave a zoomed lane
      if (F.add === 'lane' || zoomed) this.reframe(500);
      return;
    }
    if (k === 'spot' && v === 'first') { this.flPlace({}, 'Add a lane'); return; }
    if (k === 'spot') { const lane = +v; if (w === 'in') { F.choice = { lane: lane, name: g.lanes[lane].name }; this.flAddEnd(); this.flBump(); } else this.flPlace({ beside: g.lanes[lane].name, side: w }, 'Add a lane beside lane ' + g.lanes[lane].name); return; }
    if (k === 'cont') { this.flPlace({ inline: F.choice.name, continue: true }, 'Carry on lane ' + F.choice.name); return; }
    if (k === 'newin') { this.flPlace({ inline: F.choice.name }, 'Add a lane in line after lane ' + F.choice.name); return; }
    if (k === 'endrow') { this.flPlace({ end: 'far' }, 'Add an end row'); return; }
    if (k === 'cminus') { this.flStepCount(-1); return; }
    if (k === 'cplus') { this.flStepCount(1); return; }
    if (k === 'cdone') { this.flCountClose(false); return; }
    if (k === 'nminus' || k === 'nplus') { const ae = document.activeElement; if (ae && ae.getAttribute && /^rn:/.test(ae.getAttribute('data-fl-in') || '')) { F.rnTxt = null; ae.blur(); } const sel = F.sel, run = v != null && v !== '' ? +v : sel.run, L = this.flLane(g, sel.lane), ru = L.runs[run]; if (!ru) return; const st = this.flStep(ru.type), nn = Math.max(st, Math.min(100, ru.n + (k === 'nplus' ? st : -st))); F.rnTxt = null; if (nn === ru.n) return; F.sel = { lane: sel.lane, run: run }; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: nn }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN); return; }
    if (k === 'pat') { const sel = F.sel, run = w != null && w !== '' ? +w : sel.run; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, pattern: v }, v === 'mirror-pairs' ? 'Mirror the pairs' : 'Same each time'); return; }
    if (k === 'delrun') { this.flDelRun(F.sel.lane, v != null && v !== '' ? +v : F.sel.run); return; }
    if (k === 'lane') { this.flSelect({ lane: +v, run: null }); return; }
    if (k === 'grp') { const run = +v; F.sel = { lane: F.sel.lane, run: run }; F.fresh = null; F.pick = null; this.flBump(); return; }
    if (k === 'pick') { if (v === 'close') F.pick = null; else { F.pick = { lane: F.sel.lane, at: w != null && w !== '' ? +w : null }; F.moveOn = false; } this.flBump(); return; }
    if (k === 'pickt') { const pk = F.pick; if (!pk) return; const pre = this.flPreFor(v); this.flDropOn({ lane: pk.lane, at: pk.at }, pre); return; }
    if (k === 'move') { F.moveOn = !F.moveOn; this.flBump(); return; }
    if (k === 'dellane') { this.flDelLane(F.sel.lane); return; }
    if (k === 'rename') { F.ren = true; F.focusReq = 'name'; this.flBump(); return; }
    if (k === 'turn') { const sel = F.sel, ln = r.lanes[sel.lane]; this.flop({ op: 'set_lane', room: r.id, lane: sel.lane, flip: !(ln && ln.flip) }, 'Turn the lane around'); return; }
    if (k === 'ed') { if (v === 'edit') { if (w != null && w !== '') F.sel = { lane: F.sel.lane, run: +w }; this.flEdEditPen(); } else this.flEdAct(v, w); return; }
    if (k === 'np') { if (v === 'open') this.flNpOpen(); else if (v === 'close') { F.np = null; this.flNpBack(); this.flBump(); } else if (v === 'pick') this.flNpPick(w); return; }
    if (k === 'soon') { this.flMsg('Coming next'); return; }
    if (k === 'fitroom') { const res = this.flop({ op: 'fit_room', room: r.id }, 'Make the room longer'); if (!res.problems.length) { F.sel = null; F.zoom = false; this.flBump(); this.reframe(500); } return; }
    if (k === 'gminus' || k === 'gplus') { const ge = F.gapEdit; if (!ge) return; const cur = parseInt(ge.txt != null ? ge.txt : ge.cm, 10) || 0; ge.txt = null; this.flSetGap(ge, cur + (k === 'gplus' ? 10 : -10), false); ge.cm = Math.max(40, cur + (k === 'gplus' ? 10 : -10)); this.flBump(); return; }
    if (k === 'gdone') { this.flGapCommit(); return; }
  },
  // after + or − in the run toolbar: once the farmer stops, ease the camera to fit the run again
  // a count changed: the pens come and go in place, the camera stays where it is (round 9, A5)
  flDebounceFrame() { },
  flBack() { if (this.flUp()) return; this.goUp(true); },
  // back from New pen type: to where it was opened (the lane and its Add pens)
  flNpBack() { const F = this.FL, b = F.npBack; F.npBack = null; if (b) { F.sel = b.sel; F.pick = b.pick; F.zoom = !!b.sel; this.reframe(300); } },
  flPreFor(id) { return PEN_KIT.PRESETS.find((p) => p.id === id) || { id: id, name: this.flTypeName(id), w: (this.M().types.find((t) => t.id === id) || {}).w || 100, l: (this.M().types.find((t) => t.id === id) || {}).l || 200, per: 1, own: true }; },
  flAfterDoc() { const F = this.FL, g = this.flGeom(); F.count = null; F.choice = null; F.gap = null; F.gapEdit = null; F.rnTxt = null; F.msg = ''; let gone = false; if (F.sel) { const L = g && this.flLane(g, F.sel.lane); if (!L || (F.sel.run != null && !L.runs[F.sel.run])) { F.sel = null; F.zoom = false; gone = true; } } if (F.pk && !this.flPkLive(F.pk)) { F.pk = null; } this.flBump(); if (gone) this.reframe(500); },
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
  flCanWider(r) { const s = this.flSize(r), ops = [{ op: 'set_room_size', room: r.id, w: s.W, l: s.L }, { op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true }]; return !this.E.applyOps(this.M(), ops).problems.length; },
  flPillV(edge, gap) { return edge - Math.min(gap / 2, 60); },
  flGapStart(ev, el) {
    const lane = +el.getAttribute('data-lane'), cont = el.getAttribute('data-cont') === '1', run = +el.getAttribute('data-run'), g = this.flGeom(), rm = this.flRm(); if (!g || !rm) return;
    const L = this.flLane(g, lane), ru = cont ? null : L.runs[run]; if (!cont && !ru) return;
    const gap0 = cont ? L.cont.gap : (ru.gap != null ? ru.gap : 0), x0 = ev.clientX, y0 = ev.clientY;
    // the handle stays under the pointer: the gap edge is found on the floor from where the pointer is
    const uP = this.flPillU(g, lane), edge0 = cont ? L.end + gap0 : ru.v0, a0 = this.flPillV(edge0, gap0), bb = this.flEl.getBoundingClientRect();
    const A = (v) => this.flScr(rm, uP, v), p0 = A(a0), off = { x: x0 - bb.left - p0.x, y: y0 - bb.top - p0.y };
    const solve = (cx, cy) => { let v = a0; const tx = cx - bb.left - off.x, ty = cy - bb.top - off.y; for (let k = 0; k < 5; k++) { const p = A(v), q = A(v + 100), dx = q.x - p.x, dy = q.y - p.y, n2 = dx * dx + dy * dy || 1; v += ((tx - p.x) * dx + (ty - p.y) * dy) / n2 * 100; } return v - a0; };
    const ge = { lane: lane, run: run, cont: cont, cm: gap0, txt: null, stamp: Date.now() };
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
  // a lane's letter: pressed and dragged sideways it moves the lane; just clicked it picks the lane (the hit area is wider than the circle)
  flLaneDown(e) {
    if (!this.flowOn() || e.button !== 0) return;
    if (this.flEl && this.flEl.contains(e.target)) return;
    const u = this.ui(), px = e.clientX, py = e.clientY; let L = null, bd = 1e9;
    this.labels.forEach((x) => { if (x.kind !== 'lane' || !x.el || x.roomId !== u.roomId || x.isEnd || x.el.style.display === 'none') return; const b = x.el.getBoundingClientRect(); if (!b.width) return; if (px >= b.left - 24 && px <= b.right + 24 && py >= b.top - 24 && py <= b.bottom + 24) { const d = Math.hypot(px - (b.left + b.right) / 2, py - (b.top + b.bottom) / 2); if (d < bd) { bd = d; L = x; } } });
    if (!L) return;
    // the wide hit area round a letter never takes a click that is on a pen (or its number): that picks the pen's run
    if (bd > 20) { const rm0 = this.flRm(), r0 = this.flRoom(), dv0 = r0 && this.Dv().room[r0.id], bb = this.flEl.getBoundingClientRect(); if (rm0 && dv0 && (dv0.pens || []).some((p) => { if (p.lane == null || p.shape != null) return false; const q = this.flScr(rm0, p.u, p.v, 0.4); return Math.hypot(q.x + bb.left - px, q.y + bb.top - py) < 17; })) return; }
    e.stopPropagation();
    const F = this.FL, g = this.flGeom(), rm = this.flRm(); if (!g || !rm) return;
    const Ln = this.flLane(g, L.lane); if (!Ln) return;
    const cols = g.lanes.filter((x) => !x.inline).length, many = cols > 1 && !!(F.moveOn && F.sel && F.sel.lane === L.lane);
    const sc = this.flScale(rm, Ln.um, Ln.s), ax = { x: sc.ux / 100, y: sc.uy / 100 }, n2 = ax.x * ax.x + ax.y * ax.y;
    const x0 = e.clientX, y0 = e.clientY; let moved = false, applied = 0, key = 'fl:mv:' + L.lane + ':' + Date.now();
    const r = this.flRoom(), laneI = L.lane;
    const near = () => { const g2 = this.flGeom(), me = g2.lanes[laneI], col = me.inline ? g2.lanes[me.root] : me, cs = g2.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cs.indexOf(col); const l = cs[p - 1], rr = cs[p + 1]; return { left: l ? Math.round(col.x0 - l.x1) : null, leftName: l ? l.name : '', right: rr ? Math.round(rr.x0 - col.x1) : null, rightName: rr ? rr.name : '' }; };
    const mv = (ev) => {
      if (!many) return;
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      moved = true;
      const by = Math.round((((ev.clientX - x0) * ax.x + (ev.clientY - y0) * ax.y) / (n2 || 1)) / 10) * 10, d = by - applied;
      if (!d) return;
      if (!this.FL.based) { this.FL.based = r.id; this.flEnsureBase(); }
      this.say('Move lane ' + g.lanes[laneI].name, key);
      const res = this.flRaw({ op: 'move_lane', room: r.id, lane: laneI, by: d });
      if (!res.problems.length && res.info) { applied = by; } else if (!res.problems.length) { /* clamped: stays where it is */ }
      this.sync([r.id]);
      F.mv = Object.assign({ lane: laneI }, near()); this.flSig = ''; this.dirty = true; this.flBump();
    };
    const up = () => {
      document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true);
      this.flNoPick = performance.now(); this.flLaneT = performance.now();
      F.mv = null;
      if (!moved) { if (!(F.sel && F.sel.lane === laneI)) this.flSelect({ lane: laneI, run: null }); } else this.flBump();
    };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true);
  },
  // ----- paint the overlay -----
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
    const sig = [F.rev, this.W, this.H, Math.round(cam.tx * 50), Math.round(cam.tz * 50), Math.round(cam.dist * 50), Math.round(cam.yaw * 500), Math.round(cam.pitch * 500), this.hist ? this.hist.cur.length : 0, this.hist ? this.hist.past.length + ':' + this.hist.future.length : '', F.mv ? F.mv.by : '', F.gap ? F.gap.cm : ''].join('|');
    if (sig === this.flSig && el.style.display !== 'none') return;
    this.flSig = sig; el.style.display = '';
    const ae = document.activeElement, keep = ae && el.contains(ae) && ae.getAttribute && ae.getAttribute('data-fl-in') ? { k: ae.getAttribute('data-fl-in'), v: ae.value, s: ae.selectionStart, e: ae.selectionEnd } : null;
    const sc0 = el.querySelector('[data-scroll]'), sTop = sc0 ? sc0.scrollTop : (this.flScrollTop || 0), sKey = sc0 ? sc0.getAttribute('data-scroll') : '';
    if (F.hold && F.hold.kind === 'drag' && !F.drag) F.drag = { pre: PEN_KIT.PRESETS.find((p) => p.id === F.hold.pre), x: this.W * 0.4, y: this.H * 0.5, x0: 0, y0: 0, on: true, over: null };
    const html = this.flHtml();
    this.flRebuilding = true; el.innerHTML = html; this.flRebuilding = false;
    // the card's scroll stays put while it is the same card (a count changed, a group added); another card opens at its top
    const sc1 = el.querySelector('[data-scroll]'); if (sc1) { if (sc1.getAttribute('data-scroll') === sKey) sc1.scrollTop = sTop; sc1.addEventListener('scroll', () => { this.flScrollTop = sc1.scrollTop; }); }
    if (F.hold && F.hold.kind === 'drag' && F.tg.length) { const t = F.tg[0], c = t.poly ? this.flBBox(t.poly) : null, cx = c ? (c.x0 + c.x1) / 2 : t.x, cy = c ? (c.y0 + c.y1) / 2 : t.y, b0 = el.getBoundingClientRect(); F.drag.x = cx + b0.left; F.drag.y = cy + b0.top; el.querySelectorAll('[data-tgt]').forEach((n) => this.flHot(n, n.getAttribute('data-tgt') === t.key)); }
    if (F.focusReq) {
      const i = el.querySelector('[data-fl-in="' + F.focusReq + '"]');
      if (i) { this.flRestoring = true; i.focus(); i.select(); this.flRestoring = false; const q = F.focusReq; setTimeout(() => { const j = el.querySelector('[data-fl-in="' + q + '"]'); if (j && document.activeElement === j) { j.select(); } }, 30); F.focusReq = ''; }
    } else if (keep) {
      const i = el.querySelector('[data-fl-in="' + keep.k + '"]');
      if (i) { this.flRestoring = true; i.focus(); i.value = keep.v; try { i.setSelectionRange(keep.s, keep.e); } catch (x) { /* ignore */ } this.flRestoring = false; }
    }
    if (F.drag && F.drag.on) { const gh = el.querySelector('[data-ghost]'), b = el.getBoundingClientRect(); if (gh) gh.style.transform = 'translate(' + Math.round(F.drag.x - b.left - 40) + 'px,' + Math.round(F.drag.y - b.top - 32) + 'px)'; }
  },
  flowHide() { if (this.flEl) { this.flEl.style.display = 'none'; this.flSig = ''; } if (this.flDt) this.flDetailClear(); if (this.flFd) this.flFade(false); },
  flHtml() {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), u = this.ui();
    if (!r || !rm) return '';
    if (F.ed) return this.flEdHtml();
    const g = this.flGeom(), dv = this.Dv().room[r.id], K = OVH.K, WB = this.W - 376;
    const ink = '#20291F', mut = '#6B7566', line = '#E3E6DD', tint = '#F3F4EF', hl = '#6F8F78';
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const btn = (a, inner, o) => '<button type="button" data-fl="' + a + '"' + (o && o.aria ? ' aria-label="' + o.aria + '"' : '') + (o && o.keep ? ' data-keep="1" onmousedown="event.preventDefault()"' : '') + ' style="pointer-events:auto; display:inline-flex; align-items:center; justify-content:' + ((o && o.just) || 'center') + '; gap:7px; height:' + ((o && o.h) || 44) + 'px; min-width:' + ((o && o.w) || 44) + 'px; padding:' + ((o && o.pad) || '0 12px') + '; border:0; border-radius:12px; background:' + ((o && o.bg) || 'transparent') + '; color:' + ((o && o.color) || ink) + '; font:inherit; font-size:14px; font-weight:' + ((o && o.fw) || 500) + '; cursor:pointer; white-space:nowrap">' + inner + '</button>';
    const ico = (d, s) => '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const card = (st, inner) => '<div data-rsv="1" style="position:absolute; pointer-events:auto; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); ' + st + '">' + inner + '</div>';
    const IC = { back: 'M15 5l-7 7 7 7', undo: 'M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13', plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14', trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', pen: 'M4 20h4L19 9l-4-4L4 16v4Z', turn: 'M4 12a8 8 0 1 0 2.4-5.7 M4 4v4.5h4.5', lane: 'M5 4v16 M19 4v16 M12 6v3 M12 11v3 M12 16v3', farm: 'M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6', size: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5', check: 'M5 12.5l4.5 4.5L19 7.5', close: 'M6 6l12 12 M18 6L6 18', grip: 'M8 9l4-4 4 4 M8 15l4 4 4-4', gripH: 'M9 8l-4 4 4 4 M15 8l4 4-4 4' };
    const hs = this.hist, canU = hs && hs.past.length, canR = hs && hs.future.length;
    const out = [], sv = [];
    const szz = this.flSize(r, g), fm = (v) => String(+(v / 100).toFixed(1)), open = this.E.roomOpen(r), sizeTxt = fm(szz.W) + ' × ' + fm(szz.L) + ' m';
    const dockOn = false;
    const inView = (x, y, w, h) => x - w / 2 >= 16 && x + w / 2 <= WB - 8 && y - h / 2 >= 84 && y + h / 2 <= this.H - 16 && !(x - w / 2 < 304 && y + h / 2 > 752) && !(dockOn && y + h / 2 > this.H - 172);
    const obst = this.flObst(rm, g), noPens = !dv || !dv.pens.length;
    const lanesAll = g.lanes.map((ln, i) => this.flLane(g, i));
    // top bar, the same at every level: Back · name ✎ · size · the level's Add buttons · Undo, Redo · Done (one Back: no Farm button)
    const det = !!(F.pk && F.pk.k === 'room'), sep = '<i style="width:1px; height:24px; background:' + line + '; margin:0 6px; flex-shrink:0"></i>';
    const addB = (k, a, label) => btn(a, ico(IC.plus, 17) + label, { bg: F.add === k ? '#E4EBDD' : 'transparent', pad: '0 12px' });
    out.push(card('left:12px; right:12px; top:12px; height:60px; display:flex; align-items:center; gap:2px; padding:0 8px;',
      btn('back', ico(IC.back), { aria: 'Back', bg: tint }) +
      '<button type="button" data-fl="rsz:open" aria-label="Room details: name and size" style="pointer-events:auto; display:inline-flex; align-items:center; gap:8px; height:44px; margin-left:6px; padding:0 12px; border:0; border-radius:12px; background:' + (det ? '#E4EBDD' : 'transparent') + '; color:' + ink + '; font:inherit; cursor:pointer; white-space:nowrap"><span style="font-size:17px; font-weight:600; letter-spacing:-.01em">' + esc(r.name) + '</span><span style="display:flex; color:' + mut + '">' + ico(IC.pen, 16) + '</span><span style="font-size:14px; color:' + mut + '">' + sizeTxt + '</span></button>' +
      sep + addB('lane', 'addlane', 'Add lane') + addB('door', 'adddoor', 'Add door') + addB('dev', 'adddev', 'Add device') + '<span style="flex:1"></span>' +
      btn('undo', ico(IC.undo), { aria: 'Undo' + (canU ? ' ' + hs.past[hs.past.length - 1].label : ''), color: canU ? ink : '#B5BCB3' }) + btn('redo', ico(IC.redo), { aria: 'Redo', color: canR ? ink : '#B5BCB3' }) +
      sep + btn('done', 'Done', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' })));
    const hintLane = F.noteLane != null && g.lanes[F.noteLane] && g.lanes[F.noteLane].empty && !F.drag && !(F.sel && F.sel.lane === F.noteLane);
    // the side panel shows only while something is picked (a lane, a group, a door, a device, the room's details) or added
    const selP = this.flPanel(r, g, lanesAll, { btn: btn, ico: ico, IC: IC, esc: esc, ink: ink, mut: mut, line: line, tint: tint });
    if (selP) out.push('<div data-rsv="1" data-panel="1" style="position:absolute; right:12px; top:84px; bottom:12px; width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' + selP + '</div>');
    if (g.lanes.length === 0 && F.add !== 'lane') out.push(card('left:' + Math.round((WB - 340) / 2) + 'px; top:50%; width:340px; padding:18px; text-align:center; transform:translateY(-50%); pointer-events:none', '<div style="font-size:15px; font-weight:600">An empty room</div><div style="font-size:13px; color:' + mut + '; margin-top:4px">Add a lane, then add pens to it</div>'));
    // the bottom line while adding: what to do, and Cancel (Esc too)
    const hint = (t) => '<div data-hint="1" style="position:absolute; left:312px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none; z-index:6"><div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 16px; display:flex; align-items:center; gap:12px; white-space:nowrap"><span style="font-size:14px; font-weight:600">' + t + '</span>' + btn('addcancel', 'Cancel', { bg: tint, pad: '0 16px' }) + '</div></div>';
    if (F.add === 'door') out.push(hint('Click a wall to put a door there'));
    if (F.add === 'dev' && F.addDev) out.push(hint(this.devServes(F.addDev) === 'pens' ? 'Pick the lane it serves' : 'Click in the room to place it'));
    // the tags on the room (pen codes, lane letters, doors, devices), in overlay pixels: a + of a spot never sits on one
    let tags = null;
    const onTag = (p) => { if (!tags) { tags = []; const bb = this.flEl.getBoundingClientRect(); this.labels.forEach((Lb) => { if (!Lb.el || !Lb.shown || Lb.roomId !== r.id || ['pen', 'lane', 'door', 'device'].indexOf(Lb.kind) < 0 || Lb.el.style.display === 'none') return; const b = Lb.el.getBoundingClientRect(); if (b.width) tags.push({ l: b.left - bb.left - 6, t: b.top - bb.top - 6, r: b.right - bb.left + 6, b: b.bottom - bb.top + 6 }); }); } return tags.some((t) => p.x + 22 > t.l && p.x - 22 < t.r && p.y + 22 > t.t && p.y - 22 < t.b); };
    const clearAlong = (u, v0, v1) => { const vm = (v0 + v1) / 2; let p = this.flScr(rm, u, vm); for (let k = 1; onTag(p) && k * 60 <= (v1 - v0) / 2 - 60; k++) { const a = this.flScr(rm, u, vm + k * 60), b = this.flScr(rm, u, vm - k * 60); if (!onTag(a)) { p = a; break; } if (!onTag(b)) { p = b; break; } } return p; };
    const dot = (x, y, a, aria, bg, sz) => '<button type="button" ' + a + ' aria-label="' + aria + '" style="position:absolute; left:' + Math.round(x - (sz || 44) / 2) + 'px; top:' + Math.round(y - (sz || 44) / 2) + 'px; width:' + (sz || 44) + 'px; height:' + (sz || 44) + 'px; border-radius:' + ((sz || 44) / 2) + 'px; border:2px dashed ' + hl + '; background:' + (bg || 'rgba(255,255,255,.9)') + '; color:#2E7D57; display:flex; align-items:center; justify-content:center; cursor:pointer; pointer-events:auto; padding:0">' + ico(IC.plus, 20) + '</button>';
    const pts = (a) => a.map((p) => Math.round(p.x) + ',' + Math.round(p.y)).join(' ');
    const strip = (poly, extra) => '<polygon points="' + pts(poly) + '" fill="rgba(255,255,255,.4)" stroke="' + hl + '" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round" ' + (extra || '') + '/>';
    F.tg = [];
    // an empty lane has a body: a dashed strip from its letter to the far wall; a lane that carries on, the next stretch
    g.lanes.forEach((ln, i) => {
      const L = lanesAll[i];
      if (ln.empty) sv.push(strip(this.flPoly(rm, L.u0, L.u1, L.s, this.flLimit(g, i))));
      else if (L.cont) sv.push(strip(this.flPoly(rm, L.u0, L.u1, L.cont.v0, Math.max(L.cont.v0 + 300, this.flLimit(g, i)))));
    });
    // drop targets while a pen type is dragged
    if (F.drag && F.drag.on) {
      const rings = [];
      g.lanes.forEach((ln, i) => {
        const L = lanesAll[i], lim = this.flLimit(g, i);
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
    if (F.add === 'lane' && !g.lanes.length) { const p = this.flScr(rm, 260, g.v0 + 400); sv.push(strip(this.flPoly(rm, 130, 370, g.v0, g.v0 + 800))); out.push(dot(p.x, p.y, 'data-fl="spot:first"', 'Place the first lane here')); }
    if (F.add === 'lane' && g.lanes.length) {
      // every spot is a dashed outline of the lane it would make; spots never overlap (the one that would is moved on or dropped)
      const taken = (i, side) => g.lanes.some((o, j) => j !== i && !o.inline && !g.lanes[i].inline && (side === 'right' ? (o.x0 >= g.lanes[i].x1 && o.x0 < g.lanes[i].x1 + 400) : (o.x1 <= g.lanes[i].x0 && o.x1 > g.lanes[i].x0 - 400)));
      const hand = !this.E.roomOpen(r), wallW = (r.outline && r.outline.length) ? Math.max.apply(0, r.outline.map((p) => p[0])) : g.W, wallL = this.flWall(g);
      // an open room: a spot past its walls is offered only where the room can grow to take it (tried on a copy of the document)
      const ok = (op) => { if (hand) return true; const key = this.dv + ':' + r.id; if (!this.flGrowOk || this.flGrowOk.key !== key) this.flGrowOk = { key: key, m: {}, why: '' }; const c = this.flGrowOk, k = JSON.stringify(op); if (c.m[k] == null) { const p = this.E.applyOps(this.M(), [Object.assign({ room: r.id, push: true }, op)]).problems[0] || ''; c.m[k] = p; if (p && !c.why) c.why = p.replace(/:.*$/, ''); } return !c.m[k]; };
      const acc = [], dots = [], qs = [];
      let maxEnd = 0;
      g.lanes.forEach((ln, i) => { const L = lanesAll[i], lim = this.flLimit(g, i); acc.push([L.u0, L.u1, L.s, ln.empty ? lim : (L.cont ? Math.max(L.cont.v0 + 300, Math.min(lim, L.cont.v0 + 300)) : L.end)]); });
      const clash = (q) => acc.some((a) => q[0] < a[1] + 20 && q[1] > a[0] - 20 && q[2] < a[3] + 20 && q[3] > a[2] - 20);
      // a spot is inside the room, or wholly past a wall that grows (clear of the wall's thickness): never across a wall
      const TWc = Math.round(((rm.gm && rm.gm.TW) || 0.25) * 100) + 30, inRoom = (q) => q[0] >= 20 && q[1] <= wallW - 20 && q[2] >= 0 && q[3] <= wallL - 20;
      // and its + never sits on a tag (a pen's code, a lane's letter, a door's name): it slides along the spot until it is clear
      const take = (q, attr, aria) => {
        if (clash(q)) return false;
        const alongV = (q[3] - q[2]) >= (q[1] - q[0]), um = (q[0] + q[1]) / 2, vm = (q[2] + q[3]) / 2, half = alongV ? (q[3] - q[2]) / 2 - 60 : (q[1] - q[0]) / 2 - 60;
        let p = this.flScr(rm, um, vm);
        for (let k = 1; onTag(p) && k * 60 <= half; k++) { const d = k * 60; let hit = null; [d, -d].some((x) => { const c = alongV ? this.flScr(rm, um, vm + x) : this.flScr(rm, um + x, vm); if (!onTag(c)) { hit = c; return true; } return false; }); if (hit) p = hit; }
        if (dots.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 58)) return false;
        acc.push(q); dots.push(p); qs.push(q);
        sv.push(strip(this.flPoly(rm, q[0], q[1], q[2], q[3]))); out.push(dot(p.x, p.y, attr, aria));
        return true;
      };
      g.lanes.forEach((ln, i) => {
        const L = lanesAll[i]; maxEnd = Math.max(maxEnd, L.cont ? L.cont.v0 + 300 : (ln.empty ? this.flLimit(g, i) : L.end));
        if (ln.inline) return;
        const len = Math.max(400, Math.min(900, (L.end - L.s))), v0 = L.s, v1 = L.s + len;
        // beside the outer lanes: in the room where it fits, else on the wall that grows (the room grows sideways to take it)
        if (!taken(i, 'right')) { const q = [L.u1 + 120, L.u1 + 360, v0, v1]; if (inRoom(q)) take(q, 'data-fl="spot:' + i + ':right"', 'Add a lane beside lane ' + ln.name + ', on the right'); else if (!hand && ok({ op: 'place_lane', beside: ln.name, side: 'right' })) take([wallW + TWc, wallW + TWc + 240, v0, v1], 'data-fl="spot:' + i + ':right"', 'Add a lane beside lane ' + ln.name + ', on the right: the room grows'); }
        if (!taken(i, 'left')) { const q = [L.u0 - 360, L.u0 - 120, v0, v1]; if (inRoom(q)) take(q, 'data-fl="spot:' + i + ':left"', 'Add a lane beside lane ' + ln.name + ', on the left'); else if (!hand && ok({ op: 'place_lane', beside: ln.name, side: 'left' })) take([-TWc - 240, -TWc, v0, v1], 'data-fl="spot:' + i + ':left"', 'Add a lane beside lane ' + ln.name + ', on the left: the room grows'); }
      });
      g.lanes.forEach((ln, i) => {
        const L = lanesAll[i], tail = !g.lanes.some((o) => o.inline && o.inline.of === ln.name && o !== ln);
        if (!tail || ln.empty || L.cont) return;
        // straight on after the lane: on free floor past its last pen (clear of its code), else past the far wall that grows
        const v0 = L.end + 160, v1 = Math.min(v0 + 400, wallL - 20);
        if (v1 - v0 >= 250) take([L.u0, L.u1, v0, v1], 'data-fl="spot:' + i + ':in"', 'Add a lane in line after lane ' + ln.name);
        else if (!hand && ok({ op: 'place_lane', inline: ln.name })) take([L.u0, L.u1, wallL + TWc, wallL + TWc + 400], 'data-fl="spot:' + i + ':in"', 'Add a lane in line after lane ' + ln.name + ': the room grows');
      });
      if (!g.ends.length) {
        // the row across the back: only on free floor inside the room, moved on past anything it would lie on
        let v0 = maxEnd + 160; const du = 200, du1 = Math.min(g.W, wallW) - 200;
        for (let k = 0; k < 4 && clash([du, du1, v0, v0 + 260]); k++) { const hit = acc.filter((a) => du < a[1] + 20 && du1 > a[0] - 20 && v0 < a[3] + 20 && v0 + 260 > a[2] - 20); v0 = Math.max.apply(0, hit.map((a) => a[3])) + 120; }
        if (du1 - du >= 300 && v0 + 260 <= wallL - 20) take([du, du1, v0, v0 + 260], 'data-fl="endrow"', 'Add a row across the back of the room');
      }
      // spots past the walls of an open room are framed too: the view takes them in once
      const past = qs.filter((q) => q[0] < 0 || q[1] > g.W || q[2] < 0 || q[3] > wallL), pk = past.length ? JSON.stringify(past.map((q) => q.map(Math.round))) : '';
      if (pk !== (F.addKey || '')) { F.addKey = pk; F.addQ = past.length ? past : null; if (past.length) this.reframe(500); }
      if (acc.length > g.lanes.length && !F.choice) out.push(hint('Pick a spot for the new lane'));
      if (acc.length === g.lanes.length && !F.choice) out.push('<div style="position:absolute; left:12px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none"><div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 16px; display:flex; align-items:center; gap:12px; white-space:nowrap"><span style="font-size:14px; font-weight:600">No room for another lane</span>' + (!hand ? '<span style="font-size:13px; color:' + mut + '; padding-right:10px">' + esc((this.flGrowOk && this.flGrowOk.why) || 'The room next to it is in the way') + '</span>' : this.flCanWider(r) ? btn('wider', 'Make the room wider', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' }) : '<span style="font-size:13px; color:' + mut + '; padding-right:10px">The room next to it is in the way</span>') + '</div></div>');
    }
    // Add device: a device that serves pens goes on a lane (a spot on each); the others follow the pointer and land where clicked
    if (F.add === 'dev' && F.addDev) {
      if (this.devServes(F.addDev) === 'pens') {
        g.lanes.forEach((ln, i) => { const L = lanesAll[i]; if (ln.empty || !L.runs.length) return; sv.push(strip(this.flPoly(rm, L.u0 - 10, L.u1 + 10, L.s - 10, L.end + 10))); const p = clearAlong(L.um, L.s, L.end); out.push(dot(p.x, p.y, 'data-fl="devlane:' + i + '"', 'Put it on lane ' + esc(ln.name))); });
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
    const pill = (i, k, cont, cm, live, p) => !inView(p.x, p.y, 44, 44) ? '' : '<div data-gap="1" data-rsv="1" data-lane="' + i + '"' + (cont ? ' data-cont="1"' : ' data-run="' + k + '"') + ' aria-label="Walkway. Drag to make it wider or narrower" style="position:absolute; left:' + Math.round(p.x - 22) + 'px; top:' + Math.round(p.y - 22) + 'px; width:44px; height:44px; box-sizing:border-box; display:flex; align-items:center; justify-content:center; border-radius:22px; background:#fff; box-shadow:0 2px 10px rgba(17,21,17,.22); color:' + (live ? '#2E7D57' : mut) + '; cursor:' + (horiz ? 'ew-resize' : 'ns-resize') + '; pointer-events:auto; touch-action:none; ' + (live ? 'outline:2px solid #2E7D57;' : '') + '">' + ico(horiz ? IC.gripH : IC.grip, 18) + '</div>';
    g.lanes.forEach((ln, i) => {
      const L = lanesAll[i];
      L.runs.forEach((ru, k) => {
        if (k === 0 || !(ru.gap >= 40)) return;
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
    if (F.sel && F.sel.run != null && !F.drag && !F.ed) { const L = lanesAll[F.sel.lane], ru = L && L.runs[F.sel.run]; if (ru) sv.push('<polygon points="' + pts(this.flPoly(rm, L.u0 - 12, L.u1 + 12, ru.v0 - 12, ru.v1 + 12)) + '" fill="none" stroke="#1F5D3E" stroke-width="3" stroke-linejoin="round"/>'); }
    if (F.moveOn && F.sel && !F.drag) { const L = lanesAll[F.sel.lane]; if (L) { const v1 = Math.max(L.end, L.s + 300); sv.push('<polygon points="' + pts(this.flPoly(rm, L.u0 - 18, L.u1 + 18, L.s - 18, v1 + 18)) + '" fill="rgba(46,125,87,.08)" stroke="#2E7D57" stroke-width="2.5" stroke-dasharray="8 6" stroke-linejoin="round"/>'); out.push(card('left:' + Math.round((WB - 300) / 2) + 'px; bottom:24px; padding:10px 16px; font-size:14px; font-weight:500; pointer-events:none; white-space:nowrap', 'Drag the letter ' + esc(L.ln.name) + ' to move the lane')); } }
    // the room is too short: only a hand-sized room says so
    const outN = dv ? dv.pens.filter((p) => p.outside || p.out).length : 0;
    if (outN && r.outline && r.outline.length) out.push(card('left:' + Math.round((WB - 330) / 2) + 'px; top:84px; padding:6px 6px 6px 16px; display:flex; align-items:center; gap:14px', '<span style="font-size:14px; font-weight:600">' + outN + ' don’t fit</span>' + btn('fitroom', 'Make the room longer', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' })));
    // the toast and the hint sit between the view bar (bottom left) and the panel, never over either
    if (F.msg) out.push('<div style="position:absolute; left:312px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none; z-index:7"><div style="pointer-events:' + (F.msgUndo ? 'auto' : 'none') + '; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:' + (F.msgUndo ? '6px 6px 6px 16px' : '10px 18px') + '; font-size:14px; font-weight:500; display:flex; align-items:center; gap:10px; white-space:nowrap"><span>' + esc(F.msg) + '</span>' + (F.msgUndo ? btn('undo', 'Undo', { pad: '0 14px', bg: tint, fw: 600 }) : '') + '</div></div>');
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
    const row = (left, right) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 6px 0 14px; gap:8px"><span style="font-size:14px">' + left + '</span>' + right + '</div>';
    const act = (a, icon, text, o) => btn(a, '<span style="display:flex; color:' + ((o && o.color) || mut) + '">' + ico(icon, 18) + '</span><span style="flex:1; text-align:left"><span style="display:block">' + text + '</span>' + (o && o.sub ? '<span style="display:block; font-size:12px; color:' + mut + '; font-weight:400; line-height:16px">' + o.sub + '</span>' : '') + '</span>' + (o && o.chev ? '<span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span>' : ''), { w: (o && o.w) || 328, h: (o && o.sub) ? 64 : 56, pad: '0 14px', just: 'flex-start', color: (o && o.color) || ink, aria: o && o.aria });
    const ck = F.np ? 'np' : F.pick && F.sel ? 'pick' : F.add === 'dev' ? 'adddev' : F.pk ? F.pk.k + ':' + (F.pk.i != null ? F.pk.i : F.pk.id || '') : F.sel ? 'lane:' + F.sel.lane : 'x';
    const body = (inner) => '<div data-scroll="' + ck + '" style="flex:1; overflow:auto; padding:0 12px 12px">' + inner + '</div>';
    const foot = (inner) => '<div style="padding:10px 12px 12px; border-top:1px solid ' + line + '">' + inner + '</div>';
    const field = (k, aria, val, w) => '<input data-fl-in="' + k + '" inputmode="' + (k === 'name' ? 'text' : 'numeric') + '" aria-label="' + aria + '"' + (k === 'name' ? ' maxlength="3"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + (k === 'name' ? '; text-transform:uppercase' : '') + '">';
    const textIn = (k, aria, val, w, ph) => '<input data-fl-in="' + k + '" inputmode="text" aria-label="' + aria + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; padding:0 12px; font:inherit; font-size:15px; pointer-events:auto; background:#fff; color:' + ink + '">';
    const thumbOf = (tid) => { const t = this.M().types.find((x) => x.id === tid), th = this.flTh || {}; if (t && t.parts) return this.flTypeThumb(t); return th[tid] || (t && t.base ? th[t.base] : null) || null; };
    const pic = (u, w, hh) => '<span style="width:' + w + 'px; height:' + hh + 'px; border-radius:8px; background:#EEF0E6 center/cover no-repeat' + (u ? ' url(' + u + ')' : '') + '; flex-shrink:0"></span>';
    const seg = (items, cur) => '<div style="padding:8px"><div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF">' + items.map((x) => '<button type="button" data-fl="' + x[0] + '"' + (x[2] ? ' aria-label="' + x[2] + '"' : '') + ' style="pointer-events:auto; flex:1; height:44px; padding:0 8px; border:0; border-radius:11px; background:' + (cur === x[0] ? '#fff' : 'transparent') + '; box-shadow:' + (cur === x[0] ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (cur === x[0] ? 600 : 500) + '; color:' + ink + '; cursor:pointer; white-space:nowrap">' + x[1] + '</button>').join('') + '</div></div>';
    const tileOf = (p, a, sub) => { const nw = F.newType && p.id === F.newType, st = this.flStep(p.id), sz = (p.w / 100).toFixed(2).replace(/\.?0+$/, '') + ' × ' + (p.l / 100).toFixed(2).replace(/\.?0+$/, '') + ' m'; return '<div role="button" data-hov="' + p.id + '" ' + a + ' style="pointer-events:auto;' + (nw ? ' background:#E4F0E8;' : '') + ' display:flex; align-items:center; gap:12px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:pointer; touch-action:none; user-select:none">' + pic(this.flThumbUrl(p), 56, 44) + '<span style="min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + esc(p.name) + '</span><span style="display:block; font-size:12px; color:' + (nw ? '#1F5D3E' : mut) + '; line-height:16px">' + (nw ? sub : (st === 2 ? 'Goes in by 2 · ' : '') + sz) + '</span></span></div>'; };
    // ----- Custom pen type: the one to start from -----
    if (F.np) {
      const list = this.flGroups().filter((gp) => gp.name !== 'Your pen types').map((gp) => lab(esc(gp.name)) + grp(gp.items.map((p) => tileOf(p, 'data-fl="np:pick:' + p.id + '"', ''))) ).join('');
      return head('Custom pen type', 'Start from the closest one', 'np:close') + body(list);
    }
    // ----- Add pens: the pen types; tap one (or drag it onto the lane) -----
    if (F.pick && F.sel) {
      const ln = g.lanes[F.pick.lane]; if (!ln) { F.pick = null; return ''; }
      const at = F.pick.at; let where = 'At the end of lane ' + esc(ln.name);
      if (!of(F.pick.lane).length) where = 'Lane ' + esc(ln.name);
      else if (at != null) { const x = of(F.pick.lane, at - 1), y = of(F.pick.lane, at); if (x.length && y.length) where = 'Between ' + esc(x[x.length - 1].code) + ' and ' + esc(y[0].code); }
      const list = this.flGroups().map((gp) => lab(esc(gp.name)) + grp(gp.items.map((p) => tileOf(p, 'data-fl="pickt:' + p.id + '" data-pre="' + p.id + '"', 'Just made')))).join('');
      return head('Add pens', where, 'pick:close') + body(list) + foot(btn('np:open', ico(IC.plus, 17) + 'Custom pen type', { bg: '#fff', pad: '0 14px', h: 44 }));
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
      const s = this.flSize(r, g), open = this.E.roomOpen(r), fm = (v) => String(+(v / 100).toFixed(1));
      const val = (k, v) => F.rmIn && F.rmIn.k === k ? F.rmIn.v : fm(v);
      const sz = (lab0, ax, v) => '<div style="display:flex; align-items:center; min-height:56px; padding:0 8px 0 14px; gap:6px"><span style="flex:1; font-size:14px">' + lab0 + '</span>' + btn('rsz:' + ax + ':-1', ico(IC.minus), { aria: 'One metre less', bg: tint, keep: 1 }) + '<input data-fl-in="rm' + ax + '" inputmode="decimal" aria-label="' + lab0 + ' in metres" value="' + esc(val('rm' + ax, v)) + '" style="width:68px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + '"><span style="font-size:14px; color:' + mut + '; width:14px">m</span>' + btn('rsz:' + ax + ':1', ico(IC.plus), { aria: 'One metre more', bg: tint, keep: 1 }) + '</div>';
      const nm = F.rmIn && F.rmIn.k === 'rmname' ? F.rmIn.v : r.name;
      return head('Room details', esc((dv && dv.code) || ''), 'selback') +
        body('<div style="height:6px"></div>' + grp([row('Name', textIn('rmname', 'Room name', nm, 200))]) +
          lab('Size') + grp([seg([['rsz:grow', 'Grows to fit', 'The room grows with its lanes'], ['rsz:fix', 'Set size', 'The room keeps the size you give it']], open ? 'rsz:grow' : 'rsz:fix'), sz('Across', 'w', s.W), sz('Along', 'l', s.L)]) +
          (g.lanes.length ? (dv && (dv.entry === 'left' || dv.entry === 'right') ? lab('Lane A is') + grp([seg([['rside:L', 'Nearest the door'], ['rside:R', 'Farthest from it']], r.aLeft === false ? 'rside:R' : 'rside:L')]) : lab('Lane A is on the') + grp([seg([['rside:L', 'Left'], ['rside:R', 'Right']], r.aLeft === false ? 'rside:R' : 'rside:L')])) : '') +
          '<div style="height:14px"></div>' + grp([act('rmdel', IC.trash, 'Delete room', { color: red })]));
    }
    // ----- a door: what it leads to, main or not, delete -----
    if (F.pk && F.pk.k === 'door') {
      const i = F.pk.i, d = dv && dv.doors[i]; if (!d) { F.pk = null; return ''; }
      const doorI = 'M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21 M4 21h16 M14.5 12.5h.01';
      let leads = '';
      const to = this.flDoorTo ? this.flDoorTo(r.id, i) : undefined;
      if (this.flDoorTo) {
        const ch = this.flDoorChoicesOf(r, i), same = (a, b) => !!a && !!b && a.kind === b.kind && (a.kind === 'out' || String(a.roomId || a.id || '') === String(b.roomId || b.id || ''));
        leads = lab('Leads to') + grp(ch.map((c, j) => { const on = same(c, to); return '<button type="button" data-fl="dto:' + j + '" aria-pressed="' + on + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:52px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:' + (on ? 600 : 400) + '; color:' + ink + '; text-align:left; cursor:pointer"><span style="flex:1">' + esc(c.label) + '</span><span style="display:flex; color:#2E7D57; visibility:' + (on ? 'visible' : 'hidden') + '">' + ico(IC.check, 18) + '</span></button>'; }));
      }
      const mainRow = d.main ? '<div style="display:flex; align-items:center; gap:10px; min-height:56px; padding:0 14px; font-size:14px; color:' + mut + '"><span style="display:flex">' + ico(doorI, 18) + '</span>Pens are numbered from this door</div>'
        : act('dmain', doorI, 'Make it the main door', { sub: 'The pens are numbered again from it' });
      const del = d.main ? act('ddel', IC.trash, 'Delete door', { color: off, sub: 'Make another door the main door first', aria: 'Delete door (not available: this is the main door)' }) : act('ddel', IC.trash, 'Delete door', { color: red });
      return head(d.main ? 'Main door' : 'Door', 'On the ' + esc(d.side) + ' wall', 'selback') +
        body((leads || '<div style="height:6px"></div>') + (leads ? '<div style="height:14px"></div>' : '') + grp([mainRow]) + '<div style="height:14px"></div>' + grp([del]));
    }
    // ----- a device: its code, the lanes it serves, delete -----
    if (F.pk && F.pk.k === 'dev') {
      const d = dv && (dv.devices || []).find((x) => x.id === F.pk.id); if (!d) { F.pk = null; return ''; }
      const code = F.dvIn != null ? F.dvIn : (d.code || '');
      let serves = '';
      if (d.serves === 'pens') {
        const lanes = g.lanes.filter((ln) => !ln.empty), has = (ln) => { const ps = of(ln.i != null ? ln.i : g.lanes.indexOf(ln)); const n = ps.filter((p) => d.pens.indexOf(p.code) >= 0).length; return !n ? 0 : n === ps.length ? 2 : 1; };
        const chip = (ln) => { const k = g.lanes.indexOf(ln), st = has(ln); return '<button type="button" data-fl="dvlane:' + k + '" aria-pressed="' + (st === 2) + '" aria-label="Lane ' + esc(ln.name) + (st === 1 ? ', some pens' : '') + '" style="pointer-events:auto; width:44px; height:44px; box-sizing:border-box; border-radius:22px; border:1.5px ' + (st === 1 ? 'dashed' : 'solid') + ' ' + (st ? '#121815' : '#C9CEC4') + '; background:' + (st === 2 ? '#121815' : '#fff') + '; color:' + (st === 2 ? '#fff' : ink) + '; font:inherit; font-size:15px; font-weight:600; cursor:pointer">' + esc(ln.name) + '</button>'; };
        serves = lab('Serves the pens of') + grp(['<div style="display:flex; flex-wrap:wrap; gap:8px; padding:10px 12px">' + lanes.map(chip).join('') + '</div>']);
      }
      return head(esc(this.flDevName(d.kind)), esc(d.where || ''), 'selback') +
        body('<div style="height:6px"></div>' + grp([row('Code', textIn('dvcode', 'Device code, as on its label', code, 178, 'On its label'))]) + serves + '<div style="height:14px"></div>' + grp([act('dvdel', IC.trash, 'Delete device', { color: red })]));
    }
    // ----- a lane: its groups in order, each one row (how many, edit, delete); drag a row by its handle to reorder -----
    if (F.sel) {
      const i = F.sel.lane, L = lanesAll[i], ln = L && L.ln; if (!ln) return '';
      const all = of(i), n = all.length, many = L.runs.length > 1;
      const gripI = 'M9 5.5h.01 M15 5.5h.01 M9 12h.01 M15 12h.01 M9 18.5h.01 M15 18.5h.01';
      const rowsH = L.runs.map((ru, k) => {
        const ps = of(i, k), on = F.sel.run === k, st = this.flStep(ru.type), side = st === 1 && this.flHasSide(ru.type), pat = ru.pattern || ln.pattern || 'same';
        const fresh = F.fresh && F.fresh.lane === i && F.fresh.run === k && F.fresh.max > ru.n;
        const grip = many ? '<span data-grip="' + k + '" role="button" aria-label="Drag to change the order" style="pointer-events:auto; flex-shrink:0; width:32px; align-self:stretch; display:flex; align-items:center; justify-content:center; color:' + mut + '; cursor:grab; touch-action:none; user-select:none"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="' + gripI + '"/></svg></span>' : '<span style="width:14px; flex-shrink:0"></span>';
        const sub = span(ps) + (st === 2 ? ' · in pairs' : '') + (fresh ? ' · up to ' + F.fresh.max + ' fit' : '');
        const top = '<button type="button" data-hov="' + esc(ru.type) + '" data-fl="grp:' + k + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:52px; padding:8px 0 4px; border:0; background:transparent; font:inherit; color:' + ink + '; text-align:left; cursor:pointer">' + pic(thumbOf(ru.type), 48, 36) + '<span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + esc(this.flTypeName(ru.type)) + '</span><span style="display:block; font-size:12px; color:' + mut + '; line-height:16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + sub + '</span></span></button>';
        const step = '<span style="display:inline-flex; align-items:center; gap:4px">' + btn('nminus:' + k, ico(IC.minus), { aria: st === 2 ? 'Two fewer' : 'One fewer', bg: tint, keep: 1, color: ru.n <= st ? off : ink }) + field('rn:' + k, 'How many pens', F.rnTxt != null && F.rnRun === k ? F.rnTxt : ru.n, 54) + btn('nplus:' + k, ico(IC.plus), { aria: st === 2 ? 'Two more' : 'One more', bg: tint, keep: 1 }) + '</span>';
        const tools = btn('ed:edit:' + k, ico(IC.pen), { aria: ru.n === 1 ? 'Edit this pen' : 'Edit these ' + ru.n + ' pens' }) + btn('delrun:' + k, ico(IC.trash), { aria: ru.n === 1 ? 'Delete this pen' : 'Delete these ' + ru.n + ' pens', color: red });
        const l2 = '<div style="display:flex; align-items:center; gap:4px; padding:0 0 10px">' + step + '<span style="flex:1"></span>' + tools + '</div>';
        const l3 = side && ru.n > 1 ? '<div style="margin:-6px -8px 0 -8px">' + seg([['pat:same:' + k, 'Same each time'], ['pat:mirror-pairs:' + k, 'Mirrored pairs']], 'pat:' + pat + ':' + k) + '</div>' : '';
        return '<div data-grow="' + k + '" style="display:flex; position:relative; background:' + (on ? '#EEF3EA' : '#fff') + ';' + (k ? ' border-top:1px solid ' + line + ';' : '') + '">' + grip + '<div style="flex:1; min-width:0; padding-right:8px">' + top + l2 + l3 + '</div></div>';
      });
      const listH = '<div data-grows="1" style="background:#fff; border-radius:14px; overflow:hidden">' + rowsH.join('') + '</div>';
      const turn = L.runs.length && this.flHasHead(L.runs[0].type) ? act('turn', IC.turn, 'Turn the lane around') : '';
      const mv = g.lanes.filter((x) => !x.inline).length > 1 && !ln.inline;
      const move = mv ? act('move', IC.gripH, F.moveOn ? 'Done moving' : 'Move the lane', { color: F.moveOn ? '#2E7D57' : null }) : '';
      // a new lane is named first (its pens are numbered from the name), then pens are added
      const nm = F.ren && F.nameV != null ? F.nameV : ln.name, ex = (x) => x ? 'Its pens: ' + esc(x) + '1, ' + esc(x) + '2, ' + esc(x) + '3…' : 'Type a letter';
      const nameRow = row('Name' + (L.runs.length ? '' : '<span data-nameex="1" style="display:block; font-size:12px; color:' + mut + '">' + ex(nm) + '</span>'), field('name', 'Lane name', nm, 76));
      const del = act('dellane', IC.trash, 'Delete lane ' + esc(ln.name), { color: red });
      const addB = btn('pick:open', ico(IC.plus, 17) + 'Add pens', { w: 328, h: 52, bg: L.runs.length ? '#fff' : ink, color: L.runs.length ? ink : '#fff', fw: 600 });
      return head('Lane ' + esc(ln.name), n ? n + (n === 1 ? ' pen' : ' pens') : 'No pens yet', 'selback') +
        body(L.runs.length ? lab('Pens, in order') + listH + '<div style="height:10px"></div>' + addB + lab('Lane') + grp([nameRow, move, turn, del].filter(Boolean))
          : '<div style="height:6px"></div>' + grp([nameRow]) + '<div style="height:12px"></div>' + addB + lab('Lane') + grp([move, turn, del].filter(Boolean)));
    }
    return '';
  },
  // ----- the room's own things: its details, its doors, its devices, the order of a lane's groups (round 9) -----
  // the keys of the room's cards; true when the key was one of these
  flRoomAct(k, v, w, el) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r) return false;
    const dv = this.Dv().room[r.id];
    if (k === 'addcancel') { F.choice = null; this.flAddEnd(); this.flBump(); return true; }
    if (k === 'devk') { F.addDev = F.addDev === v ? null : v; this.flBump(); return true; }
    if (k === 'devlane') { this.flAddDevLane(+v); return true; }
    if (k === 'dto') { this.flDoorSet(+v); return true; }
    if (k === 'dmain') { const i = F.pk && F.pk.i; if (i == null) return true; this.flop({ op: 'set_main_door', room: r.id, door: i }, 'Make this the main door'); const n = this.Dv().room[r.id], j = n ? n.doors.findIndex((x) => x.main) : -1; F.pk = { k: 'door', i: j >= 0 ? j : i }; this.flBump(); return true; }
    if (k === 'ddel') { this.flDoorDel(); return true; }
    if (k === 'dvdel') { this.flDevDel(); return true; }
    if (k === 'dvlane') { this.flDevLane(+v); return true; }
    if (k === 'rside') { const flip = v === 'R'; if ((r.aLeft === false) === flip) return true; this.flop({ op: 'set_room', room: r.id, aLeft: !flip }, 'Move lane A to the ' + (flip ? 'right' : 'left')); return true; }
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
    if (k === 'rmw' || k === 'rml') {
      if (!final) { F.rmIn = { k: k, v: val }; return; }
      F.rmIn = null; const m = parseFloat(String(val).replace(',', '.'));
      if (!(m > 0)) { this.flBump(); return; }
      const s = this.flSize(r), cm = Math.max(300, Math.min(30000, Math.round(m * 10) * 10)), W = k === 'rmw' ? cm : s.W, L = k === 'rml' ? cm : s.L;
      if (W === s.W && L === s.L) { this.flBump(); return; }
      F.based = r.id; this.flEnsureBase();
      this.flop({ op: 'set_room_size', room: r.id, w: W, l: L, clear: true }, 'Change the room size');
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
    const ln = this.flGeom().lanes[k];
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
  flDevDown(L, ev) {
    if (ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    const F = this.FL, r = this.flRoom(), rm = this.flRm(); if (!r || !rm || !L.devId || F.ed) return;
    const id = L.devId, kind = L.devKind, x0 = ev.clientX, y0 = ev.clientY, n = (this.flDvN = (this.flDvN || 0) + 1);
    let moved = false, last = '';
    const free = this.devServes(kind) !== 'pens';
    const mv = (e) => {
      if (!free) return;
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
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
      if (len < 220) return;
      const t = Math.max(0, Math.min(1, ((P[0] - a[0]) * dx + (P[1] - a[1]) * dz) / (len * len)));
      const dist = Math.hypot(P[0] - (a[0] + dx * t), P[1] - (a[1] + dz * t));
      if (!best || dist < best.dist) best = { i: i, dist: dist, a: a, len: len, t: t, tu: dx / len, tv: dz / len };
    });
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
    off = Math.max(110, Math.min(best.len - 110, Math.round(off / 10) * 10));
    const others = g.doors.filter((x, k) => k !== skip && x.wall === best.i), clash = (o) => others.some((x) => Math.abs(x.offset - o) < 200);
    if (clash(off)) {
      const alt = []; others.forEach((x) => { alt.push(x.offset - 200, x.offset + 200); });
      const ok = alt.filter((o) => o >= 110 && o <= best.len - 110 && !clash(o)).sort((p, q) => Math.abs(p - off) - Math.abs(q - off));
      if (!ok.length) return null; off = ok[0];
    }
    const out = !!(r.outline && r.outline.length);
    return { wall: best.i, wallName: out ? best.i : ['front', 'right', 'back', 'left'][best.i % 4], offset: Math.round(off), horiz: horiz, pu: best.a[0] + best.tu * off, pv: best.a[1] + best.tv * off, nu: sg * best.tv, nv: -sg * best.tu };
  },
  // Add door: the door shows on the wall under the pointer
  flDoorGhost(e) {
    const rm = this.flRm(), T = this.T; if (!rm) return;
    const sp = this.flDoorSpot(e, rm, -1, null, 160);
    if (!this.dgh) { this.dgh = new T.Mesh(this.unitBox, this.mat.ghost); this.dgh.renderOrder = 6; this.scene.add(this.dgh); }
    if (!sp) { if (this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } return; }
    const TW = rm.gm.TW, K = 0.01, lp = new T.Vector3(rm.X0 + sp.pu * K + sp.nu * TW / 2, this.Y.YF, rm.Z0 - sp.pv * K - sp.nv * TW / 2);
    rm.g.updateMatrixWorld(true);
    this.dgh.position.copy(rm.g.localToWorld(lp)); this.dgh.rotation.y = rm.g.rotation.y + Math.atan2(sp.nu, -sp.nv); this.dgh.scale.set(1.7, 0.9, TW + 0.5);
    this.dgh.visible = true; this.dirty = true;
  },
  flAddDoor(sp) {
    const r = this.flRoom(), dv = this.Dv().room[r.id], n0 = dv ? dv.doors.length : 0;
    const res = this.flop({ op: 'add_door', room: r.id, wall: sp.wallName, offset: sp.offset }, 'Add a door');
    if (res.problems.length) return;
    const n1 = this.Dv().room[r.id], j = n1 ? n1.doors.findIndex((x) => x.wall === sp.wall && Math.abs(x.offset - sp.offset) < 1) : -1;
    this.flAddEnd(); this.flPick({ k: 'door', i: j >= 0 ? j : n0 });
  },
  // a door: pressed and dragged it slides along its own wall; just clicked it opens its card
  flDoorDown(L, ev) {
    if (ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    const F = this.FL, r = this.flRoom(), rm = (L && L.rm) || this.flRm(); if (!r || !rm || F.ed || L.door == null) return;
    const i = L.door, d0 = rm.gm.doors[i], wallI = d0 ? d0.wall : null, x0 = ev.clientX, y0 = ev.clientY, n = (this.flDdN = (this.flDdN || 0) + 1);
    this.stopOrbit(); this.tw = null;
    let moved = false;
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      moved = true;
      const sp = this.flDoorSpot(e, rm, i, wallI); if (!sp) return;
      this.shield(sp.horiz ? 'ew-resize' : 'ns-resize');
      const cur = rm.gm.doors[i]; if (cur && Math.abs(cur.offset * 100 - sp.offset) < 1) return;
      this.say('Move the door', 'fl:door:' + r.id + ':' + n);
      this.flRaw({ op: 'move_door', room: r.id, door: i, wall: sp.wallName, offset: sp.offset }); this.sync([r.id]); this.dirty = true;
    };
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true);
      this.unshield(); this.flLaneT = performance.now();
      if (!(F.pk && F.pk.k === 'door' && F.pk.i === i)) this.flPick({ k: 'door', i: i }); else this.flBump();
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
  },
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
    this.flDoorSetTo(r.id, i, c); this.flBump();
  },
  // the Delete key: the thing whose card is open
  flDelKey() {
    const F = this.FL; if (!F || F.ed || F.np) return;
    if (F.pk && F.pk.k === 'door') { this.flDoorDel(); return; }
    if (F.pk && F.pk.k === 'dev') { this.flDevDel(); return; }
    if (F.sel && F.sel.run != null && !F.pick) { this.flDelRun(F.sel.lane, F.sel.run); return; }
    if (F.sel && !F.pick) this.flDelLane(F.sel.lane);
  },
  // pointer moves with nothing held: the ghost of the door or device being added follows
  flPtrMove(e) {
    const F = this.FL; if (!F || !F.add || !this.flowOn()) return;
    const c = this.renderer && this.renderer.domElement, over = e.target === c;
    if (F.add === 'door') { if (over) this.flDoorGhost(e); else if (this.dgh && this.dgh.visible) { this.dgh.visible = false; this.dirty = true; } return; }
    if (F.add === 'dev' && F.addDev && this.devServes(F.addDev) !== 'pens') {
      const gh = this.flEl && this.flEl.querySelector('[data-devgh]'), rm = this.flRm(); if (!gh || !rm) return;
      const uv = over ? this.uvAt(e, rm) : null, inside = !!uv && uv[0] >= 0 && uv[0] <= rm.gm.dW && uv[1] >= 0 && uv[1] <= rm.gm.dL;
      if (!inside) { gh.style.display = 'none'; return; }
      const b = this.flEl.getBoundingClientRect(); gh.style.display = 'flex'; gh.style.transform = 'translate(' + Math.round(e.clientX - b.left - 20) + 'px,' + Math.round(e.clientY - b.top - 20) + 'px)';
    }
  },
  // ----- the order of a lane's groups: by the handle in the lane card, or by dragging the group in the room -----
  flMoveRun(lane, run, to) {
    const F = this.FL, r = this.flRoom(); if (!r || run === to) { this.flBump(); return; }
    const ln = this.flGeom().lanes[lane];
    const res = this.flop({ op: 'move_run', room: r.id, lane: lane, run: run, to: to }, 'Change the order in lane ' + (ln ? ln.name : ''));
    if (!res.problems.length && res.info) { F.sel = { lane: lane, run: res.info.run }; F.stay = true; this.flBump(); }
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
  // in the room: a group of the picked lane, pressed and dragged along the lane, goes to another place in it
  flGrpDown(hit, e) {
    if (!this.flowOn() || e.button !== 0 || e.altKey || !hit || !hit.pen) return false;
    const F = this.FL, p = hit.pen; if (!F || F.ed || F.add || F.drag || F.np || F.count || !F.sel || F.sel.lane !== p.lane || p.shape != null || p.end != null || p.run == null) return false;
    const g = this.flGeom(), L = this.flLane(g, p.lane), rm = this.flRm(); if (!L || L.runs.length < 2 || !rm) return false;
    const vAt = (ev) => { const uv = this.uvAt(ev, rm); if (!uv) return null; return (rm.gm.vflip ? rm.gm.dL - uv[1] : uv[1]) * 100; };
    const v0 = vAt(e); if (v0 == null) return false;
    e.preventDefault(); this.stopOrbit(); this.tw = null;
    const k = p.run, ru = L.runs[k], len = ru.v1 - ru.v0, grab = v0 - ru.v0, x0 = e.clientX, y0 = e.clientY;
    const gd = F.gd = { lane: p.lane, run: k, on: false, at: ru.v0, len: len, to: k };
    const others = L.runs.filter((q, j) => j !== k);
    const mv = (ev) => {
      if (!gd.on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      const v = vAt(ev); if (v == null) return;
      if (!gd.on) { gd.on = true; this.shield('grabbing'); this.flBump(); }
      gd.at = Math.max(L.s - len / 2, Math.min(L.end - len / 2, v - grab));
      const c = gd.at + len / 2; let to = 0; others.forEach((q) => { if (c > (q.v0 + q.v1) / 2) to++; }); gd.to = to;
      this.flGdPaint();
    };
    const up = () => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true);
      this.unshield(); F.gd = null; this.flLaneT = performance.now();
      if (!gd.on) { F.sel = { lane: p.lane, run: k }; F.pick = null; F.fresh = null; this.flBump(); return; }
      if (gd.to !== k) this.flMoveRun(p.lane, k, gd.to); else this.flBump();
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
  flNextName(r) { const used = {}; this.E.roomGeom(r, this.tmap()).lanes.forEach((l) => { used[l.name] = 1; }); for (let i = 0; i < 26; i++) { const c = String.fromCharCode(65 + i); if (!used[c]) return c; } return '?'; },
  flCodeAt(r, ln, lane, run, j) { const p = (this.Dv().room[r.id].pens || []).filter((q) => q.lane === lane && q.run === run); return p[j] ? p[j].code : ''; },
  flSpec(type) { const t = this.M().types.find((x) => x.id === type); const id = t && (t.preset || t.id); const p = PEN_KIT.PRESETS.find((q) => q.id === id); return p ? p.spec : null; },
  flHasSide(type) { const t = this.M().types.find((x) => x.id === type); const id = t && PEN_KIT.baseOf(t); return ['crate', 'diag', 'swing', 'ffarrow', 'twin', 'gest', 'free'].indexOf(id) >= 0; },
  flHasHead(type) { const t = this.M().types.find((x) => x.id === type); const id = t && PEN_KIT.baseOf(t); return ['crate', 'diag', 'swing', 'ffarrow', 'twin', 'gest', 'free', 'fstalls'].indexOf(id) >= 0; },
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
