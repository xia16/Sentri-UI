// ---------- Edit layout, joined flow, part B: one pen on its own in the same 3D view ----------
// Edit pen (a placed pen) and Custom pen type (from a preset) use this one editor. The room fades out, the pen stands alone,
// big. Parts are dragged on from a tray on the left and snap. The side panel holds one card: the pen type's (its name, size,
// what lives there, its parts), or, once a part is picked, that part's own card (its kind, its size, Turn, Remove).
// What it keeps on the pen type: parts [{ kind, at, pos?, turn?, n?, opt? }], w, l, wallH, pair, uses, perPen, base.
const FL_PARTS = [
  { k: 'feeder', name: 'Feeder', ic: 'M4 10h16l-2 8H6z M3 7h18' },
  { k: 'drinker', name: 'Drinker', ic: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z' },
  { k: 'lamp', name: 'Heat lamp', ic: 'M12 3v3 M8 16l2-9h4l2 9z M9 20h6' },
  { k: 'mat', name: 'Heat mat', ic: 'M6 8h14l2 9H4z M8 20h10' },
  { k: 'box', name: 'Creep box', ic: 'M4 10l8-6 8 6v9H4z M10 19v-6h4v6' },
  { k: 'gate', name: 'Gate', ic: 'M4 20V5 M20 20V5 M4 8h16 M4 14h16 M10 8v6 M14 8v6' },
  { k: 'stalls', name: 'Stalls', ic: 'M4 5h16v14H4z M9 5v14 M14 5v14' },
  { k: 'crate', name: 'Crate', ic: 'M7 3h10v18H7z M7 8h10 M7 16h10' }
];
const FL_USES = [['Gestation', 'Gestation'], ['Farrowing', 'Farrowing'], ['Nursery', 'Nursery'], ['Finishing', 'Finishing'], ['Gilts', 'Gilts'], ['Boars', 'Boars'], ['Sick', 'Sick pigs']];
const FL_WALL_CW = ['back', 'right', 'front', 'left'];     // turning a wall part: the next wall, clockwise seen from above
const FL_CORNER_CW = ['bl', 'br', 'fr', 'fl'];
const FL_BANK_ORDER = ['left', 'back', 'right', 'front', 'middle'];
// the creep box's shapes, each drawn as it sits in the pen's back-right corner
const FL_BOX_SHAPES = [['sq', 'Rectangle', 'M9 4h11v14H9z'], ['tri', 'Triangle', 'M20 4v14L6 4z']];
const FL_SL = 210, FL_SW = 65, FL_PENMAX = 1500;
const FL_AT = { left: 'Left wall', right: 'Right wall', back: 'Back wall', front: 'Front wall', middle: 'Middle', fl: 'Front left corner', fr: 'Front right corner', bl: 'Back left corner', br: 'Back right corner', center: 'Middle' };
// the kinds a feeder or a drinker comes in (what the 3D kit draws); a stall or a crate's head takes the trough kinds only
const FL_FEEDS = [['trough', 'Trough'], ['spaces', 'Trough with dividers'], ['dry', 'Dry hopper'], ['wetdry', 'Wet-dry feeder'], ['liquid', 'Liquid trough'], ['drop', 'Drop feeder']];
const FL_DRINKS = [['nipple', 'Nipple'], ['bowl', 'Bowl'], ['swing', 'Swinging nipple'], ['infeed', 'Water in the trough']];
Object.assign(Component.prototype, {
  // ======================= the document side: what a pen type keeps =======================
  // hook for the lane's pen count: a pair type goes in two at a time
  flTypeStep(typeId) { const t = (this.M().types || []).find((x) => x.id === typeId); return t && t.pair ? 2 : 1; },
  flEdUseOf(pre) { return ({ Stalls: 'Gestation', 'Group gestation': 'Gestation', Farrowing: 'Farrowing', 'Growing pigs': pre.id === 'nursery' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing', 'Gilts, boars and sick pigs': pre.id === 'boar' ? 'Boars' : pre.id === 'sick' ? 'Sick' : 'Gilts' })[pre.group] || 'Gestation'; },
  flEdBaseSpec(ed) { return PEN_KIT.mkSpec(ed.base, 1).spec; },
  flEdSpec(ed, parts, w, l) { const sp = PEN_KIT.specFromParts(this.flEdBaseSpec(ed), parts || ed.parts, w || ed.w, l || ed.l); if (ed.wallH > 0) sp.wallH = ed.wallH; return sp; },
  // is this pen a single stall (no room for banks, crates, creeps)
  flEdKind(ed) { return this.flEdBaseSpec(ed).kind; },
  flEdParts(ed) { // the parts the tray offers for this pen
    const kind = this.flEdKind(ed);
    if (kind === 'stall') return FL_PARTS.filter((p) => p.k === 'feeder' || p.k === 'drinker');
    return FL_PARTS.filter((p) => p.k !== 'crate' || kind === 'farrow');
  },
  // the kinds this pen can take for a feeder or drinker where it stands
  flEdHead(ed, p) { return this.flEdKind(ed) === 'stall' || (p.at === 'front' && ed.parts.some((q) => q.kind === 'crate' && !(q.opt && q.opt.twin))); },
  flEdKinds(ed, p) {
    const kind = this.flEdKind(ed), head = this.flEdHead(ed, p);
    if (p.kind === 'feeder') return head ? FL_FEEDS.filter((q) => q[0] === 'trough' || q[0] === 'liquid') : kind === 'farrow' ? FL_FEEDS.filter((q) => ['trough', 'dry', 'liquid'].indexOf(q[0]) >= 0) : FL_FEEDS;
    return head && p.at === 'front' ? FL_DRINKS.filter((q) => q[0] !== 'swing') : FL_DRINKS.filter((q) => q[0] !== 'infeed' && (!head || q[0] !== 'swing'));
  },
  // two-sided: a feeder or drinker in a side wall, which the pen beside it shares (not a stall, not one hung from above)
  flEdCanShare(ed, p) { const t = (p.opt && p.opt.type) || ''; return this.flEdKind(ed) !== 'stall' && (p.at === 'left' || p.at === 'right') && t !== 'swing' && t !== 'drop' && t !== 'infeed'; },
  flEdName(k) { const p = FL_PARTS.find((x) => x.k === k); return p ? p.name : k; },
  // where a part is, in words (in a pair the right wall is the one between the pens)
  flEdWhere(ed, p) { if (ed.pair && p.at === 'right') return 'Between the pens'; if (p.kind === 'crate') return p.at === 'center' ? 'Middle' : p.at === 'left' ? 'Left side' : 'Right side'; return FL_AT[p.at] || ''; },
  // a stall's own width and length in a bank (its own, or the model's)
  flEdSW(p) { return p && p.opt && p.opt.w > 0 ? p.opt.w : FL_SW; },
  flEdSL(p) { return p && p.opt && p.opt.l > 0 ? p.opt.l : FL_SL; },
  // the editor's state as one string: the undo list keeps these
  flEdState(ed) { return JSON.stringify([ed.parts, ed.w, ed.l, ed.uses, ed.per, ed.wallH, !!ed.pair]); },
  flEdRestore(ed, s) { const q = JSON.parse(s); ed.parts = q[0]; ed.w = q[1]; ed.l = q[2]; ed.uses = q[3]; ed.per = q[4]; ed.wallH = q[5]; ed.pair = !!q[6]; },
  flEdSnapshot(ed) { return this.flEdState(ed); },
  flEdTag(parts) { parts.forEach((p) => { if (!p.uid) { this.flEdUid = (this.flEdUid || 0) + 1; p.uid = this.flEdUid; } }); return parts; },
  // open the editor. o: { mode: 'new', base } | { mode: 'edit', typeId, lane, run, jr, code } ; o.instant: no fade (a held state)
  flEdOpen(o) {
    const F = this.FL, m = this.M(); let ed;
    if (o.mode === 'new') {
      const pre = PEN_KIT.PRESETS.find((p) => p.id === o.base); if (!pre) return;
      const sp = PEN_KIT.mkSpec(pre.id, 1).spec;
      ed = { mode: 'new', base: pre.id, typeId: null, name: '', nameTxt: '', w: pre.w, l: pre.l, wallH: sp.wallH || 100, pair: false, uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [this.flEdUseOf(pre)], per: pre.per || 1, parts: PEN_KIT.partsOfSpec(sp), from: pre.name };
    } else {
      const t = m.types.find((x) => x.id === o.typeId); if (!t) return;
      const base = PEN_KIT.baseOf(t), sp0 = PEN_KIT.specForType(t);
      const parts = t.parts ? JSON.parse(JSON.stringify(t.parts)) : PEN_KIT.partsOfSpec(sp0);
      ed = { mode: 'edit', base: base, typeId: t.id, name: t.name, w: t.w, l: t.l, wallH: t.wallH || sp0.wallH || 100, pair: !!t.pair, uses: t.uses.slice(), per: (t.perPen && t.perPen[t.uses[0]]) || 1, parts: parts, lane: o.lane, run: o.run, jr: o.jr || 0, code: o.code || '', span: o.span || '' };
    }
    this.flEdTag(ed.parts);
    { const rm0 = this.flRm(), pp = o.mode !== 'new' && !ed.pair && rm0 && rm0.pens.find((q) => q.code === o.code); ed.rot = pp && pp.front ? Math.atan2(pp.front[0], -pp.front[1]) - Math.PI / 2 : 0; }
    ed.sel = null; ed.card = null; ed.hist = []; ed.fut = []; ed.drag = null; ed.ask = null; ed.rev = 0; ed.saveAs = false; ed.asName = ''; ed.err = ''; ed.hide = false;
    ed.orig = this.flEdState(ed);
    // a pen with stalls fits them: its size along each row of stalls follows the stalls (shown at once, kept on Save)
    { const fs = this.flEdFitSize(ed.parts, ed.w, ed.l); ed.w = fs.w; ed.l = fs.l; }
    F.np = null; F.count = null; F.choice = null; F.add = false; F.drag = null; F.newType = null;
    const go = () => { F.ed = ed; this.flEdEnter(); this.flEdBump(); };
    if (o.instant) go(); else this.flEdVeil(go);
  },
  flEdBump() { const F = this.FL; if (!F) return; F.rev++; this.flSig = ''; this.dirty = true; },
  // a cross-fade: a veil in the ground colour comes up, the scene swaps behind it, the veil goes
  flEdVeil(cb) {
    let v = this.flVeil;
    if (!v || !v.isConnected) { v = document.createElement('div'); v.setAttribute('data-veil', '1'); v.style.cssText = 'position:absolute; inset:0; background:#ECEEE5; opacity:0; pointer-events:none; z-index:30; transition:opacity .2s ease'; this.ovEl.appendChild(v); this.flVeil = v; }
    v.style.pointerEvents = 'auto'; v.style.opacity = '1';
    clearTimeout(this.flVeilT);
    this.flVeilT = setTimeout(() => { try { cb(); } catch (e) { console.error(e); } this.dirty = true; setTimeout(() => { v.style.opacity = '0'; setTimeout(() => { v.style.pointerEvents = 'none'; }, 260); }, 90); }, 230);
  },
  // ======================= the scene: the farm steps aside, one pen stands alone =======================
  flEdEnter() {
    if (this.flE) return;
    const T = this.T, rm = this.flRm(); if (!T || !rm || !this.kit2) return;
    const c = rm.box.getCenter(new T.Vector3()), grp = new T.Group(); grp.position.set(c.x, 0, c.z); this.scene.add(grp);
    const E = this.flE = { group: grp, pen: null, pad: null, b: null, geos: [], spots: null, hl: null, hidden: [], clear: this.renderer.getClearColor(new T.Color()).clone(), ghosts: [], key: '' };
    this.scene.children.forEach((ch) => { if (ch !== grp && ch !== this.hemi && ch !== this.sun && ch !== this.sun.target && ch !== this.catcher) { E.hidden.push({ o: ch, v: ch.visible }); ch.visible = false; } });
    if (this.flDt) this.flDetailClear();
    if (this.labelsEl) this.labelsEl.style.visibility = 'hidden';
    if (this.flSnHide) this.flSnHide();
    let st = document.getElementById('fl-ed-style'); if (!st) { st = document.createElement('style'); st.id = 'fl-ed-style'; document.head.appendChild(st); }
    st.textContent = 'div:has(> span > [data-a="vw:toAngle"]) { display: none !important; }';
    this.renderer.setClearColor(0xECEEE5, 1);
    this.flEdContext(true);
    this.flEdBuild();
    const t = this.flEdCam(); this.tw = null; this.cam = Object.assign({}, t); this.applyCam(); this.dirty = true;
  },
  flEdLeave() {
    const E = this.flE; if (!E) return;
    this.flEdContext(false);
    this.flEdDisposePen(); this.flEdSpotsClear(); this.flEdHlClear();
    this.scene.remove(E.group);
    E.hidden.forEach((h) => { h.o.visible = h.v; });
    this.renderer.setClearColor(E.clear, 1);
    if (this.labelsEl) this.labelsEl.style.visibility = '';
    const st = document.getElementById('fl-ed-style'); if (st) st.textContent = '';
    this.flE = null; this.dirty = true; this.flDtRev = (this.flDtRev || 0) + 1; this.flSnKey = '';
  },
  // ======================= the room round the pen: greyed context =======================
  flEdContext(on) {
    const E = this.flE, T = this.T; if (!E || !T) return false;
    if (!on) {
      const c = E.ctx; if (!c) return false;
      c.mats.forEach((q) => { q[0].material = q[1]; });
      c.vis.forEach((q) => { q[0].visible = q[1]; });
      c.saved.forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });
      (c.lane || []).forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });
      c.ic.forEach((q) => { q[0].instanceColor = q[1]; });
      c.g.position.copy(c.pos); c.g.quaternion.copy(c.quat); c.g.scale.copy(c.scl); c.g.updateMatrixWorld(true);
      E.ctx = null; this.dirty = true; return true;
    }
    const ed = this.FL && this.FL.ed, rm = this.flRm();
    // a pair is shown as the pair on its own (its two pens, the shared wall between them), not in the room
    if (!ed || ed.mode !== 'edit' || ed.pair || !rm || !rm.g || !rm.g.parent) return false;
    const pp = (rm.pens || []).find((q) => q.code === ed.code); if (!pp) return false;
    const g = rm.g, c = E.ctx = { g: g, pos: g.position.clone(), quat: g.quaternion.clone(), scl: g.scale.clone(), mats: [], vis: [], saved: [], ic: [] };
    // the room shows again, and only the room: its ancestors are shown, their other children (other rooms, the site) stay hidden
    const chain = []; for (let o = g; o && o !== this.scene; o = o.parent) chain.push(o);
    chain.forEach((o) => { if (!o.visible) { c.vis.push([o, false]); o.visible = true; } const par = o.parent; if (par && par !== this.scene) par.children.forEach((sb) => { if (sb !== o && chain.indexOf(sb) < 0 && sb.visible) { c.vis.push([sb, true]); sb.visible = false; } }); });
    // the room is moved so the pen being edited lands on the editor's pen (the editor keeps its own square frame)
    const fr = pp.front || [0, 1], th = Math.atan2(fr[0], -fr[1]);
    const pose = new T.Matrix4().compose(new T.Vector3(pp.x, this.Y.YF + 0.12, pp.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), th), new T.Vector3(1, 1, 1));
    const want = new T.Matrix4().makeTranslation(E.group.position.x, 0, E.group.position.z).multiply(pose.invert());
    g.parent.updateMatrixWorld(true);
    new T.Matrix4().copy(g.parent.matrixWorld).invert().multiply(want).decompose(g.position, g.quaternion, g.scale);
    g.updateMatrixWorld(true);
    // the pen being edited steps aside (the editor draws it); see-through bits go, the rest turns a quiet grey
    const zero = new T.Matrix4().makeScale(0, 0, 0), mt = new T.Matrix4();
    (rm.marks || []).forEach((m) => { (m.userData.codes || []).forEach((code, i) => { if (code === ed.code) { m.getMatrixAt(i, mt); c.saved.push({ m: m, i: i, mt: mt.clone() }); m.setMatrixAt(i, zero); } }); m.instanceMatrix.needsUpdate = true; });
    { const al = pp.along || [1, 0], ax = al[0], az = -al[1], side = {};
      (rm.pens || []).forEach((q) => { if (q.lane !== pp.lane || q.code === ed.code || q.shape != null) return; const d = (q.x - pp.x) * ax + (q.z - pp.z) * az; if (Math.abs(d) > 0.01) side[q.code] = d < 0 ? -1 : 1; });
      c.w0 = ed.w; c.ax = ax; c.az = az; c.lane = [];
      if (rm.im && rm.im.isInstancedMesh) (rm.pens || []).forEach((q, i) => { if (side[q.code] && i < rm.im.count) { rm.im.getMatrixAt(i, mt); c.lane.push({ m: rm.im, i: i, mt: mt.clone(), s: side[q.code] }); } });
      (rm.marks || []).forEach((m) => { (m.userData.codes || []).forEach((code, i) => { if (side[code]) { m.getMatrixAt(i, mt); c.lane.push({ m: m, i: i, mt: mt.clone(), s: side[code] }); } }); }); }
    const grey = this.flEdGreyM || (this.flEdGreyM = (() => { const m = new T.MeshLambertMaterial({ color: 0xDCDDD5, transparent: true, opacity: 0.5, depthWrite: false }); /* per-pen colours do not tint it: the room reads as one quiet grey */ m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ''); }; m.customProgramCacheKey = () => 'fl-ed-grey'; return m; })()), greyL = this.flEdGreyL || (this.flEdGreyL = new T.LineBasicMaterial({ color: 0xC9CBC2, transparent: true, opacity: 0.5 }));
    g.traverse((o) => {
      if (!o.material || !(o.isMesh || o.isInstancedMesh || o.isLine || o.isLineSegments || o.isPoints || o.isSprite)) return;
      const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m0 || m0.visible === false || m0.colorWrite === false) return; // hit boxes and hidden helpers stay as they are
      if (o.isSprite || o.isPoints || (m0 && m0.transparent && (m0.opacity == null || m0.opacity < 0.6))) { if (o.visible) { c.vis.push([o, true]); o.visible = false; } return; }
      c.mats.push([o, o.material]); o.material = (o.isLine || o.isLineSegments) ? greyL : grey;
    });
    this.dirty = true; return true;
  },
  // half the change in width goes to each side: the pens before the pen move back, the pens after it move on
  flEdContextShift(W) {
    const c = this.flE && this.flE.ctx, T = this.T; if (!c || !c.lane || !c.lane.length) return;
    const d = (W - c.w0) * 0.01 / 2, mt = new T.Matrix4(), seen = new Set();
    c.lane.forEach((q) => { mt.makeTranslation(c.ax * q.s * d, 0, c.az * q.s * d).multiply(q.mt); q.m.setMatrixAt(q.i, mt); seen.add(q.m); });
    seen.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.boundingSphere) m.computeBoundingSphere(); });
    this.dirty = true;
  },
  // after a save the document rebuilds the room; it stays out of sight until the veil has swapped the views
  flEdContextHide() { const rm = this.flRm(); if (!rm || !rm.g) return; let o = rm.g; while (o.parent && o.parent !== this.scene) o = o.parent; if (o.parent === this.scene && this.flE && this.flE.hidden && !this.flE.hidden.some((h) => h.o === o)) this.flE.hidden.push({ o: o, v: o.visible }); o.visible = false; this.dirty = true; },
  flEdDisposePen() {
    const E = this.flE; if (!E) return;
    [E.pen, E.pen2, E.pen3].forEach((pn) => { if (pn) { E.group.remove(pn); pn.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); } });
    E.geos.forEach((g) => { try { g.dispose(); } catch (e) { /* ignore */ } }); E.geos = [];
    if (E.pad) { E.group.remove(E.pad); E.pad.geometry.dispose(); E.pad = null; }
    E.pen = null; E.pen2 = null; E.pen3 = null; E.b = null; E.b3 = null;
  },
  // the pen as it is now (or with the part that is being dragged on provisionally); a pair: its second pen beside it, mirrored
  flEdBuild() {
    const E = this.flE, ed = this.FL && this.FL.ed, T = this.T; if (!E || !ed) return;
    const d = ed.drag && ed.drag.on ? ed.drag : null, parts = d && d.parts ? d.parts : ed.parts, W = d && d.w ? d.w : ed.w, L = d && d.l ? d.l : ed.l;
    const key = JSON.stringify([parts, W, L, ed.base, ed.wallH, !!ed.pair]);
    if (E.key === key && E.pen) return;
    E.key = key; this.flEdDisposePen();
    const sp = this.flEdSpec(ed, parts, W, L), b = this.kit2.buildPen(sp), pen = new T.Group();
    pen.add(b.root); pen.scale.setScalar(0.01);
    const sh = (o) => { if (o.isMesh || o.isInstancedMesh) { o.castShadow = !(o.userData.ghost || o.userData.noshadow); o.receiveShadow = !o.userData.noshadow; } };
    pen.traverse(sh);
    const two = !!ed.pair, pw = (W + (E.ctx ? 4 : 70)) * 0.01 + (two ? W * 0.01 : 0);
    const pg = new T.BoxGeometry(pw, 0.09, (L + (E.ctx ? 4 : 70)) * 0.01), pad = new T.Mesh(pg, this.flEdPadMat()); pad.position.set(two ? W * 0.005 : 0, -0.045, 0); pad.receiveShadow = true;
    E.group.add(pad); E.group.add(pen); E.pad = pad; E.pen = pen; E.b = b; E.geos = b.geos.slice(); E.sp = sp;
    E.walls = (b.walls || []).slice();
    if (two) {
      // the second pen of the pair: the same build, mirrored across the wall they share (its own right wall stands on it).
      // A two-sided feeder or drinker on that wall is one unit for both pens: drawn once, astride the wall
      const mid = (q) => !!q.shared && q.slot === 'right' && q.type !== 'swing', shF = (sp.feeders || []).filter(mid), shD = (sp.drinkers || []).filter(mid);
      const sp2 = shF.length || shD.length ? Object.assign({}, sp, { feeders: (sp.feeders || []).filter((q) => !mid(q)), drinkers: (sp.drinkers || []).filter((q) => !mid(q)) }) : sp;
      if (sp2 !== sp) {
        shF.concat(shD).forEach((q) => { const g = b.fits && b.fits[q.id]; if (g) g.visible = false; });
        const b3 = this.kit2.buildPen(Object.assign({}, sp, { feeders: shF, drinkers: shD, creep: null }), { sharedOnly: true }), p3 = new T.Group(); p3.add(b3.root); p3.scale.setScalar(0.01); p3.position.x = W * 0.005; p3.traverse(sh);
        E.group.add(p3); E.pen3 = p3; E.b3 = b3; E.geos = E.geos.concat(b3.geos);
      }
      const b2 = this.kit2.buildPen(sp2), p2 = new T.Group(); p2.add(b2.root); p2.scale.set(-0.01, 0.01, 0.01); p2.position.x = W * 0.01; p2.traverse(sh);
      (b2.walls || []).forEach((w) => { if (w.userData.inward) w.userData.inward = new T.Vector3(-w.userData.inward.x, 0, w.userData.inward.z); E.walls.push(w); });
      E.group.add(p2); E.pen2 = p2; E.geos = E.geos.concat(b2.geos);
    }
    if (E.ctx) this.flEdContextShift(W);
    this.flEdHlUpdate(); this.dirty = true;
  },
  flEdPadMat() { return this.flEdPad || (this.flEdPad = new this.T.MeshStandardMaterial({ color: 0xDFDDD3, roughness: 1 })); },
  // near walls fade to see-through ghosts as you orbit
  flEdWalls() {
    const E = this.flE; if (!E || !E.walls || !E.walls.length) return false;
    const cp = this.camera.position, v = this.flEdV || (this.flEdV = new this.T.Vector3()); let ch = false;
    E.walls.forEach((w) => { w.updateWorldMatrix(true, false); w.getWorldPosition(v); const n = w.userData.inward, dy = w.userData.dyn; if (!n || !dy) return; const gh = ((cp.x - v.x) * n.x + (cp.z - v.z) * n.z) < 0; if (dy.ghost.visible !== gh) { dy.ghost.visible = gh; dy.solid.visible = !gh; ch = true; } });
    return ch;
  },
  // the camera on the pen (on both pens of a pair), inside the free part of the screen (parts tray left, the card right, bars)
  flEdCam() {
    const E = this.flE, ed = this.FL.ed, T = this.T; if (!E || !ed) return this.cam;
    const W = ed.w * 0.01, L = ed.l * 0.01, h = Math.max(1.4, (E.b ? E.b.h : 140) * 0.01), g = E.group.position, pts = [], box = new T.Box3(), x1 = ed.pair ? W * 1.5 : W / 2;
    [[-W / 2, -1], [x1, -1], [-W / 2, 1], [x1, 1]].forEach((q) => { [0, h].forEach((y) => { const p = new T.Vector3(g.x + q[0], y, g.z + q[1] * L / 2); pts.push(p); box.expandByPoint(p); }); });
    return this.fitCam(box, 0.55 + (ed.rot || 0), 0.9, { l: 272, t: 84, b: 100, r: 388 }, pts);
  },
  flEdHlClear() { const E = this.flE; if (E && E.hl) { this.scene.remove(E.hl); E.hl.geometry.dispose(); E.hl.material.dispose(); E.hl = null; } },
  // a green box round the picked part
  flEdHlUpdate() {
    const E = this.flE, ed = this.FL && this.FL.ed; if (!E) return; this.flEdHlClear();
    if (!ed || ed.sel == null || !E.b || (ed.drag && ed.drag.on)) return;
    const o = this.flEdObj(ed.sel); if (!o) return;
    E.group.updateMatrixWorld(true);
    const bx = new this.T.Box3().setFromObject(o); if (bx.isEmpty()) return; bx.expandByScalar(0.03);
    E.hl = new this.T.Box3Helper(bx, 0x2d7a4b); this.scene.add(E.hl);
  },
  // the model group a part of the list stands for
  flEdObj(i) {
    const E = this.flE, ed = this.FL.ed, p = ed.parts[i]; if (!E || !E.b || !p) return null;
    const f = E.b.fits;
    if (p.kind === 'lamp' || p.kind === 'mat' || p.kind === 'box') return f.creep || null;
    if (p.kind === 'crate') return f.crate || null;
    // a pair's two-sided unit on the wall between the pens is drawn once, astride it
    return (E.b3 && E.b3.fits && E.b3.fits['p' + i]) || f['p' + i] || null;
  },
  flEdIdxOfFid(fid) {
    const ed = this.FL.ed;
    if (/^p\d+$/.test(fid)) return +fid.slice(1);
    if (fid === 'creep') return ed.parts.findIndex((p) => p.kind === 'lamp' || p.kind === 'mat' || p.kind === 'box');
    if (fid === 'crate') return ed.parts.findIndex((p) => p.kind === 'crate');
    return -1;
  },
  // ======================= pointer on the pen =======================
  // a point of the screen on the pen's floor, in the pen's own centimetres (x across, z toward the front)
  flEdPt(cx, cy) {
    const E = this.flE; if (!E) return null;
    const T = this.T, c = this.renderer.domElement, r = c.getBoundingClientRect();
    const ndc = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(ndc, this.camera);
    const pl = new T.Plane(new T.Vector3(0, 1, 0), -0.06), p = new T.Vector3();
    if (!rc.ray.intersectPlane(pl, p)) return null;
    return { x: (p.x - E.group.position.x) * 100, z: (p.z - E.group.position.z) * 100 };
  },
  flEdPick(cx, cy) {
    const E = this.flE; if (!E || !E.pen) return -1;
    const T = this.T, c = this.renderer.domElement, r = c.getBoundingClientRect();
    const ndc = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(ndc, this.camera);
    const hits = rc.intersectObject(E.pen, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o && o !== E.pen) { if (o.userData && o.userData.fid) { const k = this.flEdIdxOfFid(o.userData.fid); if (k >= 0) return k; } o = o.parent; }
    }
    const ed = this.FL.ed; let best = -1, bd = 1e9; E.group.updateMatrixWorld(true);
    // a bank of stalls or a crate is mostly floor between its bars: a press on the floor inside it picks it
    const pt = this.flEdPt(cx, cy), g = E.group.position;
    if (pt) ed.parts.forEach((p, i) => { if (best >= 0 || (p.kind !== 'stalls' && p.kind !== 'crate')) return; const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return;
      if (pt.x >= (b.min.x - g.x) * 100 && pt.x <= (b.max.x - g.x) * 100 && pt.z >= (b.min.z - g.z) * 100 && pt.z <= (b.max.z - g.z) * 100) best = i; });
    if (best >= 0) return best;
    // a small part (a bowl, a nipple) is a 44 px target: the nearest one whose screen box, grown to 44 px, holds the tap
    ed.parts.forEach((p, i) => { const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; const q = this.flEdScrBox(b), mx = (q.x0 + q.x1) / 2, my = (q.y0 + q.y1) / 2, hw = Math.max(22, (q.x1 - q.x0) / 2), hh = Math.max(22, (q.y1 - q.y0) / 2);
      if (q.x1 - q.x0 > 60 && q.y1 - q.y0 > 60) return; // big parts are hit by their mesh
      if (Math.abs(cx - mx) <= hw && Math.abs(cy - my) <= hh) { const dd = Math.hypot(cx - mx, cy - my); if (dd < bd) { bd = dd; best = i; } } });
    return best;
  },
  // what the pen's models already cover (cm, pen coordinates), taken when a drag starts
  flEdBoxes(ed, skip) {
    const E = this.flE, T = this.T, out = []; if (!E || !E.b) return out;
    const g = E.group.position; E.group.updateMatrixWorld(true); const seen = new Set();
    ed.parts.forEach((p, i) => { if (i === skip) return; const o = this.flEdObj(i); if (!o || seen.has(o)) return; seen.add(o); const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; out.push({ x0: (b.min.x - g.x) * 100, x1: (b.max.x - g.x) * 100, z0: (b.min.z - g.z) * 100, z1: (b.max.z - g.z) * 100, kind: p.kind }); });
    return out;
  },
  // the nearest place along a wall where a part this long has the wall to itself (null: none)
  flEdFree(wall, a, len, half, ed, boxes) {
    const W = ed.w, L = ed.l, near = 36, busy = [];
    (boxes || []).forEach((b) => {
      if (wall === 'left' && b.x0 < -W / 2 + near) busy.push([b.z0, b.z1]);
      if (wall === 'right' && b.x1 > W / 2 - near) busy.push([b.z0, b.z1]);
      if (wall === 'back' && b.z0 < -L / 2 + near) busy.push([b.x0, b.x1]);
      if (wall === 'front' && b.z1 > L / 2 - near) busy.push([b.x0, b.x1]);
    });
    const lim = len / 2 - half - 6; if (lim < 0) return null;
    const ok = (c) => busy.every((q) => c + half + 4 <= q[0] || c - half - 4 >= q[1]);
    const c0 = Math.max(-lim, Math.min(lim, a));
    for (let s = 0; s <= 2 * lim + 5; s += 5) { if (ok(c0 + s) && c0 + s <= lim) return c0 + s; if (ok(c0 - s) && c0 - s >= -lim) return c0 - s; }
    return null;
  },
  // half the length a wall part takes along its wall (its own length when it has one)
  flEdHalf(ed, kind, len, own) {
    const o = (own && own.opt) || {};
    if (kind === 'gate') return (o.w > 0 ? Math.min(o.w, len - 12) : Math.min(90, len * 0.55)) / 2;
    if (kind === 'feeder') return o.l > 0 ? Math.min(o.l, len - 10) / 2 : (this.flEdKind(ed) === 'farrow' ? 40 : 55);
    return 26;
  },
  flEdSnap(kind, x, z, ed, idx, boxes) {
    const W = ed.w, L = ed.l, single = this.flEdKind(ed) === 'stall', own = idx != null && idx >= 0 ? ed.parts[idx] : null;
    if (kind === 'lamp' || kind === 'mat' || kind === 'box') return { at: (z < 0 ? 'b' : 'f') + (x < 0 ? 'l' : 'r') };
    if (kind === 'crate') { const tw = ed.parts.some((p) => p.kind === 'crate' && p.opt && p.opt.twin); return { at: tw ? 'center' : (x < -W * 0.17 ? 'left' : x > W * 0.17 ? 'right' : 'center') }; }
    const d = { left: x + W / 2, right: W / 2 - x, back: z + L / 2, front: L / 2 - z };
    let wall = single ? (kind === 'drinker' ? ['front', 'left', 'right'].sort((a, b) => d[a] - d[b])[0] : 'front') : Object.keys(d).sort((a, b) => d[a] - d[b])[0];
    if (single && kind === 'drinker' && wall === 'front') return { at: 'front', pos: x < 0 ? 25 : 75 };
    if (kind === 'stalls' && !single && Math.min(d.left, d.right, d.back, d.front) > 100 && Math.abs(x) < W * 0.22) return { at: 'middle', pos: this.flEdAlong('left', z, L, 'stalls', ed, idx), n: this.flEdBankN(ed, 'middle', idx) };
    const len = (wall === 'left' || wall === 'right') ? L : W, a = (wall === 'left' || wall === 'right') ? z : x;
    if (kind === 'stalls') return { at: wall, pos: this.flEdAlong(wall, a, len, 'stalls', ed, idx), n: this.flEdBankN(ed, wall, idx) };
    if (!single) {
      const crate = ed.parts.some((p) => p.kind === 'crate' && !(p.opt && p.opt.twin));
      // the head of a crate is its own feeder and drinker: one of each
      if (crate && wall === 'front' && (kind === 'feeder' || kind === 'drinker')) return ed.parts.some((p, i) => i !== idx && p.kind === kind && p.at === 'front') ? { full: 'The crate has one already' } : { at: 'front', pos: 50 };
      const half = this.flEdHalf(ed, kind, len, own);
      const c = this.flEdFree(wall, a, len, half, ed, boxes);
      if (c == null) return { full: 'No room for it on that wall' };
      return { at: wall, pos: this.flEdAlong(wall, c, len, kind, ed, idx) };
    }
    return { at: wall, pos: this.flEdAlong(wall, a, len, kind, ed, idx) };
  },
  // along-wall coordinate (cm from the wall's middle) to the percent the pen type keeps (the same sense as the 3D model's feeders)
  flEdAlong(wall, a, len, kind, ed, idx) {
    const sg = 1, own = idx != null && idx >= 0 ? ed.parts[idx] : null; // every wall counts its places the way the 3D model draws them
    if (kind === 'stalls') {
      const n = (own && own.n) || this.flEdBankN(ed, wall === 'middle' ? 'left' : wall, idx), avail = len - n * this.flEdSW(own) - 12;
      if (avail <= 6) return 50;
      let p = 100 * (0.5 + sg * a / avail); p = Math.max(0, Math.min(100, p)); if (p < 14) p = 0; else if (p > 86) p = 100; else p = Math.round(p / 5) * 5; return p;
    }
    const lim = kind === 'gate' ? this.flEdHalf(ed, 'gate', len, own) + 8 : 26, usable = Math.max(10, len - 2 * lim);
    const c = Math.max(-usable / 2, Math.min(usable / 2, a)); return Math.round((50 + sg * 100 * c / len) / 5) * 5;
  },
  flEdBankN(ed, wall, idx) {
    if (idx != null && idx >= 0 && ed.parts[idx] && ed.parts[idx].n) return ed.parts[idx].n;
    return 1; // stalls go in one at a time: drop another on the same wall, or + in its card, for more
  },
  // a stall dropped on a wall that has stalls joins their row, at the end nearer the pointer; the pen grows by a stall to fit
  // (while it is held, the row stands beside the place the new stall will take)
  flEdJoin(ed, snap, pt) {
    const j = ed.parts.findIndex((p) => p.kind === 'stalls' && p.at === snap.at); if (j < 0) return null;
    const b = ed.parts[j], n = b.n || 1, sw = this.flEdSW(b), side = b.at === 'left' || b.at === 'right' || b.at === 'middle';
    if ((n + 1) * sw + 12 > FL_PENMAX) return { err: 'The pen is as long as it can be' };
    const r = this.flEdBankRect(b, ed.w, ed.l), c = side ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, a = pt ? (side ? pt.z : pt.x) : c;
    const flip = (b.at === 'middle' || b.at === 'left' || b.at === 'front') ? -1 : 1, dir = a >= c ? 1 : -1;
    const nb = Object.assign({}, b, { n: n + 1 }), res = this.flEdPlace(ed, nb, j); if (!res.parts) return { err: res.err || '' };
    const r2 = this.flEdBankRect(nb, res.w, res.l), lo = side ? r2.z0 : r2.x0, hi = side ? r2.z1 : r2.x1, m = dir > 0 ? hi - sw / 2 : lo + sw / 2, ac = side ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2;
    const along2 = side ? res.l : res.w, oc = dir > 0 ? (lo + hi - sw) / 2 : (lo + sw + hi) / 2, an = along2 - n * sw - 12, dpos = an <= 0 ? 50 : Math.max(0, Math.min(100, Math.round((flip * oc / an + 0.5) * 1000) / 10));
    const show = ed.parts.map((p, k) => (k === j ? Object.assign({}, p, { pos: dpos }) : p));
    return { parts: res.parts, w: res.w, l: res.l, dir: dir, j: j, side: side, x: side ? ac : m, z: side ? m : ac, show: show };
  },
  // the list of parts with this part put in place (or moved): the rules of the pen
  flEdPlace(ed, part, idx) {
    let parts = ed.parts.map((p) => Object.assign({}, p));
    const kind = part.kind, heat = (k) => k === 'lamp' || k === 'mat' || k === 'box';
    if (idx != null && idx >= 0) parts.splice(idx, 1);
    if (heat(kind)) {
      const old = ed.parts.find((p) => p.kind === kind && p.opt); if (old && !part.opt) part = Object.assign({}, part, { opt: old.opt });
      if (kind === 'box') parts = parts.filter((p) => !heat(p.kind)); else parts = parts.filter((p) => p.kind !== 'box' && p.kind !== kind);
      parts.forEach((p) => { if (heat(p.kind)) p.at = part.at; });
      parts.push(Object.assign({}, part));
      // the crate stands on the other side of the creep
      const cr = parts.find((p) => p.kind === 'crate'), side = part.at[1] === 'l' ? 'left' : 'right';
      if (cr && cr.at === side && !(cr.opt && cr.opt.twin)) cr.at = side === 'left' ? 'right' : 'left';
    } else if (kind === 'crate') {
      parts = parts.filter((p) => p.kind !== 'crate'); parts.push(Object.assign({}, part));
      const he = parts.filter((p) => heat(p.kind));
      if (he.length && part.at !== 'center' && he[0].at[1] === (part.at === 'left' ? 'l' : 'r')) he.forEach((p) => { p.at = p.at[0] + (part.at === 'left' ? 'r' : 'l'); });
    } else if (this.flEdKind(ed) === 'stall' && (kind === 'feeder' || kind === 'drinker')) {
      // a stall has one of each: the one put on takes the old one's place; water in the trough stays at the trough
      parts = parts.filter((p) => p.kind !== kind);
      const np = Object.assign({}, part); if (kind === 'drinker' && np.at !== 'front' && np.opt && np.opt.type === 'infeed') np.opt = Object.assign({}, np.opt, { type: 'nipple' });
      parts.push(np);
    } else parts.push(Object.assign({}, part));
    if (kind === 'stalls') {
      // fittings on the wall the bank takes step to a wall that is free
      const bankWalls = parts.filter((p) => p.kind === 'stalls' && p.at !== 'middle').map((p) => p.at);
      parts.forEach((p) => { if ((p.kind === 'feeder' || p.kind === 'drinker' || p.kind === 'gate') && bankWalls.indexOf(p.at) >= 0) { const free = ['back', 'front', 'right', 'left'].find((wl) => bankWalls.indexOf(wl) < 0); if (free) p.at = free; } });
    }
    const fs = this.flEdFitSize(parts, ed.w, ed.l);
    if (!this.flEdBanksOk(parts, fs.w, fs.l)) return { parts: null, w: ed.w, l: ed.l, err: 'The stalls would stand on each other' };
    return { parts: parts, w: fs.w, l: fs.l };
  },
  flEdBanksOk(parts, w, l) {
    const rects = parts.filter((p) => p.kind === 'stalls').map((p) => this.flEdBankRect(p, w, l));
    for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) if (rects[a].x0 < rects[b].x1 + 6 && rects[a].x1 > rects[b].x0 - 6 && rects[a].z0 < rects[b].z1 + 6 && rects[a].z1 > rects[b].z0 - 6) return false;
    return true;
  },
  // the pen's smallest size for what stands in it: banks across need a depth and an alley, a crate its width and length
  flEdNeed(parts) {
    let w = 50, l = 80;
    const banks = parts.filter((p) => p.kind === 'stalls'), dep = (a) => banks.filter((p) => p.at === a).reduce((m, p) => Math.max(m, this.flEdSL(p)), 0);
    const across = banks.filter((p) => p.at === 'left' || p.at === 'right' || p.at === 'middle'), ends = banks.filter((p) => p.at === 'back' || p.at === 'front');
    const acrossD = (dep('left') ? dep('left') + 3 : 0) + (dep('right') ? dep('right') + 3 : 0) + (dep('middle') ? 2 * dep('middle') + 16 : 0), endsD = (dep('back') ? dep('back') + 3 : 0) + (dep('front') ? dep('front') + 3 : 0);
    // facing banks keep an alley their open rear gates do not fill; a row along a wall that a bank across also stands on runs past it
    if (across.length) { w = Math.max(w, acrossD + (across.length > 1 ? 170 : dep('middle') ? 120 : 70)); across.forEach((p) => { l = Math.max(l, (p.n || 1) * this.flEdSW(p) + 12 + endsD); }); }
    if (ends.length) { l = Math.max(l, endsD + (ends.length > 1 ? 120 : 70)); ends.forEach((p) => { w = Math.max(w, (p.n || 1) * this.flEdSW(p) + 12 + acrossD); }); }
    const cr = parts.find((p) => p.kind === 'crate');
    if (cr) { const o = cr.opt || {}; w = Math.max(w, o.twin ? 300 : (cr.turn ? 230 : 160) + Math.max(0, (o.w > 0 ? o.w : 60) - 60)); l = Math.max(l, o.twin ? 220 : Math.max(220, (o.l > 0 ? o.l : 210) + 10)); }
    return { w: Math.min(FL_PENMAX, w), l: Math.min(FL_PENMAX, l) };
  },
  // a size of the pen a row of stalls runs along follows the stalls (never set by hand): w for rows on the back or front wall,
  // l for rows on a side wall or in the middle
  flEdFitAx(parts) { const b = parts.filter((p) => p.kind === 'stalls'); return { w: b.some((p) => p.at === 'back' || p.at === 'front'), l: b.some((p) => p.at === 'left' || p.at === 'right' || p.at === 'middle') }; },
  flEdFitSize(parts, w, l) { const nd = this.flEdNeed(parts), fx = this.flEdFitAx(parts); return { w: fx.w ? nd.w : Math.max(w, nd.w), l: fx.l ? nd.l : Math.max(l, nd.l) }; },
  flEdBankRect(p, W, L) {
    const n = Math.max(1, p.n || 1), SW = this.flEdSW(p), SL = this.flEdSL(p), mid = p.at === 'middle', side = p.at === 'left' || p.at === 'right' || mid, along = side ? L : W, avail = Math.max(0, along - n * SW - 12);
    const t = (p.pos == null ? 50 : p.pos) / 100 - 0.5, c = ((mid || p.at === 'left' || p.at === 'front') ? -t : t) * avail, h = n * SW / 2;
    if (p.at === 'left') return { x0: -W / 2, x1: -W / 2 + 3 + SL, z0: c - h, z1: c + h };
    if (p.at === 'right') return { x0: W / 2 - 3 - SL, x1: W / 2, z0: c - h, z1: c + h };
    if (p.at === 'back') return { x0: c - h, x1: c + h, z0: -L / 2, z1: -L / 2 + 3 + SL };
    if (p.at === 'front') return { x0: c - h, x1: c + h, z0: L / 2 - 3 - SL, z1: L / 2 };
    return { x0: -(SL + 8), x1: SL + 8, z0: c - h, z1: c + h };
  },
  flEdDefaults(ed, kind) {
    const base = this.flEdBaseSpec(ed), fe = (base.feeders || []).find((f) => ['trough', 'dry', 'wetdry', 'liquid'].indexOf(f.type) >= 0), dr = (base.drinkers || []).find((d) => ['swing', 'infeed'].indexOf(d.type) < 0);
    if (kind === 'feeder') return { opt: { type: fe ? fe.type : 'trough', n: 1 } };
    if (kind === 'drinker') return { opt: { type: dr ? dr.type : (base.kind === 'farrow' || base.kind === 'stall' ? 'nipple' : 'bowl'), n: 1 } };
    if (kind === 'crate') return { opt: { swing: false, open: false } };
    if (kind === 'stalls') return { opt: { lock: false } };
    return {};
  },
  // ----- a part's size: the rows of its card, each in cm, held between what the model can draw and what the pen holds -----
  // { k, label, min, max, v } ; v is the part's own size, or the size the model draws it at when it has none of its own
  flEdSizes(ed, i) {
    const p = ed.parts[i]; if (!p) return [];
    const o = p.opt || {}, kind = this.flEdKind(ed), W = ed.w, L = ed.l, wh = ed.wallH || this.flEdBaseSpec(ed).wallH || 100;
    const row = (k, label, mn, mx, def) => { mn = Math.round(mn); mx = Math.max(mn, Math.round(mx)); return { k: k, label: label, min: mn, max: mx, v: Math.max(mn, Math.min(mx, Math.round(o[k] > 0 ? o[k] : def))) }; };
    const wallLen = p.at === 'left' || p.at === 'right' ? L : p.at === 'middle' ? W * 0.8 : W;
    if (p.kind === 'stalls') return [row('w', 'Stall width, cm', 50, 90, FL_SW), row('l', 'Stall length, cm', 160, 260, FL_SL), row('h', 'Height, cm', 60, 150, 100)];
    if (p.kind === 'crate') return o.twin ? [] : [row('w', 'Width, cm', 50, 70, 60), row('l', 'Length, cm', 180, Math.min(250, L - 20), 210), row('h', 'Height, cm', 80, 120, 100)];
    if (p.kind === 'feeder') {
      const t = o.type || 'trough'; if (this.flEdHead(ed, p)) return []; // a stall's or a crate's own trough is the stall's, the crate's
      const side = p.at === 'left' || p.at === 'right', cap = side && (t === 'trough' || t === 'liquid') ? (kind === 'farrow' ? 80 : 110) : 0;
      let dl;
      if (t === 'trough') dl = Math.max(34, Math.min(cap || 240, wallLen * 0.72));
      else if (t === 'liquid') dl = cap ? Math.max(34, Math.min(cap, wallLen * 0.72)) : Math.max(60, wallLen - 10);
      else if (t === 'spaces') dl = Math.min(wallLen - 10, 6 * 46);
      else if (t === 'dry') dl = Math.min(56, Math.max(40, Math.min(wallLen * 0.5, 70)));
      else return [];
      const rows = [row('l', 'Length, cm', 24, wallLen - 10, dl)];
      if (t === 'trough') rows.push(row('w', 'Width, cm', 20, 60, 30), row('h', 'Height, cm', 10, 40, 17));
      if (t === 'dry') rows.push(row('h', 'Height, cm', 40, 200, Math.max(66, Math.min(92, wh + 10))));
      return rows;
    }
    if (p.kind === 'drinker') {
      const t = o.type || ''; if (t === 'infeed') return [];
      const crateHead = p.at === 'front' && ed.parts.some((q) => q.kind === 'crate' && !(q.opt && q.opt.twin));
      return [row('h', 'Height, cm', 15, 110, kind === 'stall' ? 46 : crateHead ? (t === 'bowl' ? 52 : 46) : Math.max(26, Math.min(55, wh * 0.45)))];
    }
    if (p.kind === 'lamp') return [row('h', 'Height, cm', 30, 150, 84)];
    if (p.kind === 'mat') {
      const cr = ed.parts.find((q) => q.kind === 'crate' && !q.turn && !(q.opt && q.opt.twin)), sd = p.at[1] === 'l' ? -1 : 1;
      let mx = W / 2 - 6, dw = 50;
      if (cr) { const cw = Math.max(25, Math.min(35, ((cr.opt && cr.opt.w) || 60) / 2)), cx = cr.at === 'left' ? -(W / 2 - 75) : cr.at === 'right' ? W / 2 - 75 : 0, free = sd > 0 ? W / 2 - 3 - (cx + cw + 6) : (cx - cw - 6) + W / 2 - 3; mx = Math.max(24, free - 5); dw = Math.max(24, Math.min(50, free - 5)); }
      return [row('w', 'Width, cm', 24, mx, dw), row('l', 'Length, cm', 30, L - 20, Math.min(120, L - 20))];
    }
    if (p.kind === 'box') {
      const bd = this.flEdBoxDims(ed) || {}, tri = o.shape === 'tri', free = !ed.parts.some((q) => q.kind === 'crate') && kind === 'farrow';
      return [{ k: 'bw', label: tri ? 'Along the end, cm' : 'Width, cm', min: 30, max: Math.max(30, bd.mxW || 30), v: Math.round(bd.bw || 30) }, { k: 'bl', label: tri ? 'Along the side, cm' : 'Length, cm', min: 30, max: Math.max(30, bd.mxL || 30), v: Math.round(bd.bl || 30) }, row('h', 'Height, cm', 30, 80, free ? 46 : 44)];
    }
    if (p.kind === 'gate') return [row('w', 'Width, cm', 40, wallLen - 12, Math.min(90, wallLen * 0.55)), row('h', 'Height, cm', 40, 200, Math.max(40, Math.min(200, wh - 6)))];
    return [];
  },
  // set one size of the picked part (held to its limits; the pen re-fits a row of stalls)
  flEdPartSize(k, v) {
    const ed = this.FL.ed, i = ed.sel, p = ed.parts[i]; if (!p) return;
    const r = this.flEdSizes(ed, i).find((q) => q.k === k); if (!r) return;
    const want = Math.round(v), nv = Math.max(r.min, Math.min(r.max, want));
    if (nv < want) this.flEdMsg(r.max === r.min ? 'It is as big as it can be here' : 'There is room for ' + r.max + ' cm here'); else if (nv > want) this.flEdMsg('At least ' + r.min + ' cm');
    if (nv === r.v) { this.flEdBump(); return; }
    const parts = ed.parts.map((q) => Object.assign({}, q)); parts[i].opt = Object.assign({}, p.opt || {}, { [k]: nv });
    const fs = this.flEdFitSize(parts, ed.w, ed.l);
    if (!this.flEdBanksOk(parts, fs.w, fs.l)) { this.flEdMsg('The stalls would stand on each other'); return; }
    this.flEdCommit(parts, fs.w, fs.l, i);
  },
  // ======================= dragging a part on (from the tray) or round (a placed one) =======================
  flEdDragStart(e, kind, idx) {
    const F = this.FL, ed = F.ed; if (!ed || e.button !== 0) return;
    const pr = idx != null && idx >= 0 ? ed.parts[idx] : null;
    ed.drag = { kind: kind, idx: pr ? idx : -1, from: pr ? 'move' : 'tray', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, snap: null, key: '', parts: null, w: 0, l: 0 };
    e.preventDefault();
    const mv = (ev) => this.flEdDragMove(ev), up = (ev) => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); this.flEdDragEnd(ev); };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
  },
  flEdGhostEl() {
    let g = this.flGhost; if (g && g.isConnected) return g;
    g = document.createElement('div'); g.setAttribute('data-edghost', '1'); g.style.cssText = 'position:absolute; left:0; top:0; z-index:33; pointer-events:none; display:none; padding:6px 14px 6px 8px; background:#fff; border-radius:12px; box-shadow:0 8px 22px rgba(17,21,17,.25); align-items:center; gap:8px; font:500 13px/16px Geist, system-ui, sans-serif; color:#20291F; white-space:nowrap';
    this.ovEl.appendChild(g); this.flGhost = g; return g;
  },
  flEdGhostShow(d, x, y) {
    const g = this.flEdGhostEl(), p = FL_PARTS.find((q) => q.k === d.kind), b = this.ovEl.getBoundingClientRect();
    const ed0 = this.FL && this.FL.ed, rep = d.kind === 'box' && ed0 ? (ed0.parts.some((q) => q.kind === 'lamp') ? 'lamp' : ed0.parts.some((q) => q.kind === 'mat') ? 'mat' : '') : '';
    const held = !!d.gh3, tp = this.flEdGhT, icu = tp && tp.icon, card = 'padding:6px 14px 6px 8px; background:#fff; border-radius:12px; box-shadow:0 8px 22px rgba(17,21,17,.25);';
    const base = 'position:absolute; left:0; top:0; z-index:33; pointer-events:none; align-items:center; gap:8px; font:500 13px/16px Geist, system-ui, sans-serif; color:#20291F; white-space:nowrap; flex-direction:column;';
    const note = rep ? '<span style="' + card + ' font-size:12px; font-weight:400; color:#6B7566">Replaces the ' + rep + '</span>' : '';
    if (held) {
      if (!rep) { g.style.display = 'none'; return; }
      g.style.cssText = base + ' display:flex'; g.innerHTML = note;
      g.style.transform = 'translate(' + Math.round(x - b.left + 18) + 'px,' + Math.round(y - b.top + 18) + 'px)'; return;
    }
    if (icu) {
      g.style.cssText = base + ' display:flex'; g.innerHTML = '<span style="display:block; width:80px; height:64px; background:center/contain no-repeat url(' + icu + '); filter:drop-shadow(0 6px 10px rgba(17,21,17,.28))"></span>' + note;
      g.style.transform = 'translate(' + Math.round(x - b.left - 40) + 'px,' + Math.round(y - b.top - 32) + 'px)'; return;
    }
    g.style.cssText = base + card + ' flex-direction:row; display:flex';
    g.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2E7D57" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (p ? p.ic : '') + '"/></svg>' + (p ? p.name : '') + (rep ? '<span style="font-size:12px; font-weight:400; color:#6B7566; margin-left:2px">replaces the ' + rep + '</span>' : '');
    g.style.transform = 'translate(' + Math.round(x - b.left + 16) + 'px,' + Math.round(y - b.top + 16) + 'px)';
  },
  flEdDragMove(ev) {
    const F = this.FL, ed = F.ed, d = ed && ed.drag; if (!d) return;
    d.x = ev.clientX; d.y = ev.clientY;
    if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 5) { d.on = true; this.flEdSpotsMake(d.kind); if (d.from === 'move') { ed.sel = null; } if (this.flEdGhTplMake) this.flEdGhTplMake(d); this.flEdBump(); }
    if (!d.on) return;
    this.flEdDragAt(d.x, d.y);
    if (this.flEdGhGoal) this.flEdGhGoal(d, d.x, d.y);
    this.flEdGhostShow(d, d.x, d.y);
  },
  // the part's place for the pointer; the pen shows it there (provisionally)
  flEdDragAt(x, y) {
    const F = this.FL, ed = F.ed, d = ed.drag; if (!d) return;
    const inFree = x > 262 && x < 990 && y > 80;
    const pt = inFree ? this.flEdPt(x, y) : null, c = this.renderer.domElement.getBoundingClientRect();
    let snap = null;
    if (!d.boxes) d.boxes = this.flEdBoxes(ed, d.idx);
    if (pt && x - c.left > 0 && Math.abs(pt.x) < ed.w / 2 + 40 && Math.abs(pt.z) < ed.l / 2 + 40) snap = this.flEdSnap(d.kind, pt.x, pt.z, ed, d.idx, d.boxes);
    d.why = snap && snap.full ? snap.full : ''; if (snap && snap.full) snap = null;
    const jn = snap && d.kind === 'stalls' && !(d.idx >= 0) ? this.flEdJoin(ed, snap, pt) : null;
    const key = snap ? JSON.stringify([snap, jn && jn.dir, jn && jn.err]) : '';
    if (key === d.key) { d.why = d.keyWhy || d.why; return; }
    d.key = key; d.snap = snap; d.join = null; d.cparts = null;
    if (snap && jn && jn.err) { d.why = jn.err; d.snap = null; snap = null; d.parts = null; d.w = 0; d.l = 0; }
    else if (snap && jn) { d.parts = jn.show; d.cparts = jn.parts; d.w = jn.w; d.l = jn.l; d.join = jn; }
    else if (snap) {
      const part = Object.assign({ kind: d.kind }, d.idx >= 0 ? ed.parts[d.idx] : this.flEdDefaults(ed, d.kind), snap);
      if (d.kind === 'stalls' && snap.n == null) part.n = this.flEdBankN(ed, snap.at, d.idx);
      const res = this.flEdPlace(ed, part, d.idx); d.parts = res.parts; d.w = res.w; d.l = res.l; if (!res.parts) { d.why = res.err || ''; d.snap = null; snap = null; }
    } else { d.parts = d.idx >= 0 ? ed.parts.filter((p, i) => i !== d.idx) : null; d.w = 0; d.l = 0; }
    d.keyWhy = d.why;
    this.flEdSpotsHot(snap);
    this.flEdBuild(); this.flEdBump();
  },
  flEdDragEnd(ev) {
    const F = this.FL, ed = F.ed, d = ed && ed.drag; if (!d) return;
    const g = this.flGhost; if (g) g.style.display = 'none';
    this.flEdSpotsClear();
    ed.drag = null;
    if (!d.on) { // pressed on a placed part and let go: pick it
      if (d.from === 'move') this.flEdSelect(d.idx);
      this.flEdBump(); return;
    }
    if (!d.snap || !d.parts) { this.flEdMsg(d.why || (d.from === 'tray' ? 'Drop it on the pen' : 'Dropped off the pen: it stays where it was')); ed.key = ''; this.flE.key = ''; this.flEdBuild(); this.flEdBump(); return; }
    this.flEdCommit(d.cparts || d.parts, d.w || ed.w, d.l || ed.l, d.from === 'move' ? this.flEdIndexAfter(d) : null);
  },
  // where the dragged part ends up in the new list (the last: placed parts are appended)
  flEdIndexAfter(d) { return d.parts.length - 1; },
  // the parts changed by the farmer: kept on the undo list of the editor. The part left picked has its card open; the card
  // keeps the state it opened with (for its Cancel) while the same part stays picked
  flEdCommit(parts, w, l, sel) {
    const ed = this.FL.ed;
    ed.hist.push(this.flEdState(ed)); ed.fut = [];
    const keep = ed.card && ed.sel != null && ed.parts[ed.sel] ? ed.parts[ed.sel].uid : null;
    ed.parts = this.flEdTag(parts); ed.w = w; ed.l = l; ed.sel = sel == null ? (parts.length ? parts.length - 1 : null) : sel;
    if (ed.sel != null && ed.sel < 0) ed.sel = null;
    this.flEdCardFor(keep);
    this.flEdAfter(true);
  },
  // the card follows the picked part: a part picked anew opens its card on the state as it is now
  flEdCardFor(keepUid) {
    const ed = this.FL.ed, p = ed.sel != null ? ed.parts[ed.sel] : null;
    if (!p) { ed.card = null; return; }
    if (ed.card && keepUid != null && p.uid === keepUid) return;
    ed.card = { uid: p.uid, snap: this.flEdState(ed) };
  },
  flEdAfter(refit) {
    const ed = this.FL.ed; ed.err = '';
    if (this.flE) { this.flE.key = ''; this.flEdBuild(); }
    if (refit) { clearTimeout(this.flEdFitT); this.flEdFitT = setTimeout(() => { if (this.FL && this.FL.ed) { const t = this.flEdCam(); this.tweenTo(Object.assign({}, t, { yaw: this.cam.yaw, pitch: this.cam.pitch }), 450); } }, 350); }
    this.flEdBump();
  },
  flEdUndo(redo) {
    const ed = this.FL && this.FL.ed; if (!ed) return;
    const from = redo ? ed.fut : ed.hist, to = redo ? ed.hist : ed.fut; if (!from.length) return;
    to.push(this.flEdState(ed));
    this.flEdRestore(ed, from.pop()); ed.sel = null; ed.card = null;
    this.flEdAfter(true);
  },
  flEdSelect(i) { const ed = this.FL.ed; const was = ed.sel != null && ed.parts[ed.sel] ? ed.parts[ed.sel].uid : null; ed.sel = i == null || i < 0 ? null : i; this.flEdCardFor(was); this.flEdHlUpdate(); this.flEdBump(); },
  // the part card's own Back, Cancel and Save: Back and Save keep what was done in the card, Cancel puts it back as it was
  // when the card opened (one step on the undo list, so Undo brings the change back)
  flEdCardClose(how) {
    const ed = this.FL.ed, c = ed.card;
    if (how === 'cancel' && c && c.snap !== this.flEdState(ed)) { ed.hist.push(this.flEdState(ed)); ed.fut = []; this.flEdRestore(ed, c.snap); ed.sel = null; ed.card = null; this.flEdAfter(true); return; }
    ed.sel = null; ed.card = null; this.flEdHlUpdate(); this.flEdBump();
  },
  flEdMsg(t) { const ed = this.FL.ed; if (!ed) return; ed.msg = t; this.flEdBump(); clearTimeout(this.flEdMsgT); this.flEdMsgT = setTimeout(() => { if (this.FL && this.FL.ed && this.FL.ed.msg === t) { this.FL.ed.msg = ''; this.flEdBump(); } }, 2400); },
  // ----- the places a part may go, shown while it is dragged -----
  flEdSpotsClear() { const E = this.flE; if (E && E.spots) { E.group.remove(E.spots); E.spots.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); E.spots = null; this.dirty = true; } },
  flEdSpotsMake(kind) {
    const E = this.flE, ed = this.FL.ed, T = this.T; if (!E) return; this.flEdSpotsClear();
    const g = new T.Group(), W = ed.w * 0.01, L = ed.l * 0.01, single = this.flEdKind(ed) === 'stall';
    const mk = (w, d, x, z, at) => { const m = new T.Mesh(new T.BoxGeometry(w, 0.012, d), new T.MeshBasicMaterial({ color: 0x2E7D57, transparent: true, opacity: 0.22, depthWrite: false })); m.position.set(x, 0.075, z); m.userData.at = at; m.renderOrder = 5; g.add(m); return m; };
    const dsk = (r, x, z, at) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 0.012, 28), new T.MeshBasicMaterial({ color: 0x2E7D57, transparent: true, opacity: 0.22, depthWrite: false })); m.position.set(x, 0.075, z); m.userData.at = at; m.renderOrder = 5; g.add(m); };
    if (kind === 'lamp' || kind === 'mat' || kind === 'box') { [['bl', -1, -1], ['br', 1, -1], ['fl', -1, 1], ['fr', 1, 1]].forEach((q) => dsk(0.34, q[1] * (W / 2 - 0.4), q[2] * (L / 2 - 0.4), q[0])); }
    else if (kind === 'crate') { [['left', -1], ['center', 0], ['right', 1]].forEach((q) => mk(0.74, Math.min(L - 0.2, 2.2), q[1] * (W / 2 - 0.75), 0, q[0])); }
    else {
      const walls = single ? (kind === 'drinker' ? ['front', 'left', 'right'] : ['front']) : ['left', 'right', 'back', 'front'], t = 0.16;
      walls.forEach((w) => { if (w === 'left') mk(t, L - 0.3, -W / 2 + t, 0, w); else if (w === 'right') mk(t, L - 0.3, W / 2 - t, 0, w); else if (w === 'back') mk(W - 0.3, t, 0, -L / 2 + t, w); else mk(W - 0.3, t, 0, L / 2 - t, w); });
      if (kind === 'stalls' && !single) mk(Math.min(W * 0.4, 2.2), L * 0.7, 0, 0, 'middle');
    }
    E.group.add(g); E.spots = g; this.dirty = true;
  },
  flEdSpotsHot(snap) {
    const E = this.flE; if (!E || !E.spots) return;
    E.spots.children.forEach((m) => { m.material.opacity = snap && m.userData.at === snap.at ? 0.62 : 0.22; });
    this.dirty = true;
  },
  // ----- in a part's card: Turn, Remove, and for a row of stalls how many -----
  flEdCanTurn(p) { return !!p && !((p.kind === 'feeder' || p.kind === 'drinker' || p.kind === 'gate') && p.at === 'middle'); },
  flEdTurn(i) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || !this.flEdCanTurn(p)) return; const parts = ed.parts.map((q) => Object.assign({}, q)), q = parts[i]; let w = ed.w, l = ed.l, sel = i;
    if (p.kind === 'lamp' || p.kind === 'mat' || p.kind === 'box') { const at = p.at[0] + (p.at[1] === 'l' ? 'r' : 'l'); parts.forEach((x) => { if (x.kind === 'lamp' || x.kind === 'mat' || x.kind === 'box') x.at = at; }); const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at }), i); parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; sel = parts.length - 1; }
    else if (p.kind === 'crate') { if (q.turn) delete q.turn; else q.turn = 45; const fs = this.flEdFitSize(parts, w, l); w = fs.w; l = q.turn ? Math.max(fs.l, 270) : fs.l; }
    else if (p.kind === 'stalls') { const at = FL_BANK_ORDER[(FL_BANK_ORDER.indexOf(p.at) + 1) % 5]; const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at, pos: 50 }), i); if (!res.parts) { this.flEdMsg(res.err); return; } parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; sel = parts.length - 1; }
    else { q.at = FL_WALL_CW[(FL_WALL_CW.indexOf(p.at) + 1) % 4]; }
    this.flEdCommit(parts, w, l, sel);
  },
  flEdRemove(i, kind) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p) return;
    const parts = ed.parts.filter((q, k) => (kind ? !(q.kind === kind && (q.kind === 'lamp' || q.kind === 'mat' || q.kind === 'box')) : k !== i));
    this.flEdCommit(parts, ed.w, ed.l, -1); this.FL.ed.sel = null; this.FL.ed.card = null; this.flEdHlUpdate(); this.flEdBump();
  },
  flEdBank(i, d) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || p.kind !== 'stalls') return;
    const max = Math.max(1, Math.min(40, Math.floor((FL_PENMAX - 12) / this.flEdSW(p))));
    const n = Math.max(1, Math.min(max, (p.n || 1) + d)); if (n === p.n) { if (d > 0) this.flEdMsg('The pen is as long as it can be'); return; }
    const res = this.flEdPlace(ed, Object.assign({}, p, { n: n }), i);
    if (!res.parts) { this.flEdMsg(res.err); return; }
    this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1);
  },
  flEdSize(k, d) {
    const ed = this.FL.ed, fx = this.flEdFitAx(ed.parts);
    if (fx[k]) { this.flEdMsg('The pen fits its stalls'); return; }
    const nd = this.flEdNeed(ed.parts), mn = k === 'w' ? nd.w : nd.l, want = Math.min(FL_PENMAX, (k === 'w' ? ed.w : ed.l) + d), v = Math.max(mn, want);
    if (v > want) { const cr = ed.parts.some((p) => p.kind === 'crate'), bk = ed.parts.some((p) => p.kind === 'stalls'); this.flEdMsg('The ' + (cr && !bk ? 'crate' : 'stalls') + ' need ' + v + ' cm'); }
    if (v === (k === 'w' ? ed.w : ed.l)) return;
    ed.hist.push(this.flEdState(ed)); ed.fut = [];
    if (k === 'w') ed.w = v; else ed.l = v;
    this.flEdAfter(true);
  },
  // the wall height (a stall pen: the stall's height)
  flEdWallSet(v) {
    const ed = this.FL.ed, nv = Math.max(40, Math.min(150, Math.round(v)));
    if (nv !== Math.round(v)) this.flEdMsg(nv === 40 ? 'At least 40 cm' : 'At most 150 cm');
    if (nv === ed.wallH) { this.flEdBump(); return; }
    ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.wallH = nv; this.flEdAfter(true);
  },
  flEdPairSet() {
    const ed = this.FL.ed; if (ed.mode !== 'new' || !this.flEdPairs(ed)) return;
    ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.pair = !ed.pair; this.flEdAfter(true);
  },
  // a pair is made of pens with walls (not a single stall)
  flEdPairs(ed) { return this.flEdKind(ed) !== 'stall'; },
  flEdUse(u) {
    const ed = this.FL.ed, has = ed.uses.indexOf(u) >= 0; if (has && ed.uses.length === 1) return;
    ed.hist.push(this.flEdState(ed)); ed.fut = [];
    ed.uses = has ? ed.uses.filter((x) => x !== u) : ed.uses.concat(u); this.flEdBump();
  },
  flEdPer(d) { const ed = this.FL.ed; ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.per = Math.max(1, Math.min(200, ed.per + d)); this.flEdBump(); },
  // ======================= save, cancel, the question =======================
  flEdChanged(ed) { return this.flEdState(ed) !== ed.orig; },
  flEdCancel() {
    const F = this.FL, ed = F.ed; if (!ed) return;
    if (ed.drag) { ed.drag = null; this.flEdSpotsClear(); }
    this.flEdVeil(() => { this.flEdClose(); });
  },
  flEdClose() {
    const F = this.FL, ed = F.ed;
    this.flEdLeave(); F.ed = null; F.np = null;
    if (ed && ed.mode === 'edit' && F.selBack) { F.sel = { lane: F.selBack.lane, run: F.selBack.run }; F.zoom = true; }
    if (ed && ed.mode === 'new') this.flNpBack();
    F.selBack = null;
    this.flBump(); const t = this.presetFor(this.ui()); if (t) { this.tw = null; this.cam = Object.assign({}, t); this.applyCam(); } this.dirty = true;
  },
  flEdSlug(name) { const s = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'type', ids = this.M().types.map((t) => t.id); let id = s, k = 2; while (ids.indexOf(id) >= 0) { id = s + '-' + k; k++; } return id; },
  flEdPerPen(ed) { const o = {}; ed.uses.forEach((u) => { o[u] = ed.per; }); return o; },
  flEdSave() {
    const F = this.FL, ed = F.ed; if (!ed) return;
    if (ed.card) { this.flEdCardClose('save'); }
    if (ed.mode === 'new') {
      const nm = String(ed.nameTxt != null ? ed.nameTxt : ed.name).trim();
      if (!nm) { ed.nameErr = true; ed.err = ''; F.focusReq = 'edname'; this.flEdBump(); return; }
      if (this.M().types.some((t) => !t.hidden && t.name.toLowerCase() === nm.toLowerCase())) { ed.err = 'There is a pen type with that name'; this.flEdBump(); return; }
      const id = this.flEdSlug(nm);
      const op = { op: 'add_pen_type', id: id, name: nm, uses: ed.uses.slice(), perPen: this.flEdPerPen(ed), w: ed.w, l: ed.l, wallH: ed.wallH, base: ed.base, parts: ed.parts, mine: true };
      if (ed.pair) op.pair = true;
      const res = this.flop(op, 'Custom pen type ' + nm);
      if (res.problems.length) { ed.err = res.problems[0]; this.flEdBump(); return; }
      this.flEdVeil(() => { this.flEdLeave(); F.ed = null; F.newType = id; F.sel = null; F.zoom = false; this.flNpBack(); this.flBump(); this.reframe(0); const t = this.presetFor(this.ui()); if (t) { this.tw = null; this.cam = Object.assign({}, t); this.applyCam(); } F.hold = null; this.flTrayTop = true; });
      return;
    }
    if (!this.flEdChanged(ed)) { this.flEdCancel(); return; }
    this.flEdApplyTo('all');
  },
  // the edit is applied to the run (all) or round this pen (one); the copy of the type is hidden unless it is kept as a pen type
  flEdApplyTo(scope) {
    const F = this.FL, ed = F.ed; if (!ed) return;
    const r = this.flRoom(), keep = ed.saveAs, nm = String(ed.asName || '').trim();
    if (keep) {
      if (!nm) { ed.err = 'Name the pen type'; this.flEdBump(); return; }
      if (this.M().types.some((t) => !t.hidden && t.name.toLowerCase() === nm.toLowerCase())) { ed.err = 'There is a pen type with that name'; this.flEdBump(); return; }
    }
    const id = this.flEdSlug((keep ? nm : ed.name) + (keep ? '' : ' copy'));
    const ops = [{ op: 'copy_pen_type', type: ed.typeId, id: id, hidden: !keep, name: keep ? nm : undefined, w: ed.w, l: ed.l, wallH: ed.wallH, uses: ed.uses.slice(), perPen: this.flEdPerPen(ed), parts: ed.parts }];
    ops.push(scope === 'all' ? { op: 'set_run', room: r.id, lane: ed.lane, run: ed.run, type: id } : { op: 'split_run', room: r.id, lane: ed.lane, run: ed.run, at: ed.jr, type: id });
    const code = ed.code, label = scope === 'all' ? 'Change the pen type of the run' : 'Change pen ' + code;
    const res = this.flop(ops, label);
    if (res.problems.length) { ed.err = res.problems[0]; this.flEdBump(); return; }
    this.flEdContextHide();
    const info = res.info || {}, lane = ed.lane;
    this.flEdVeil(() => {
      this.flEdLeave(); F.ed = null; F.selBack = null; F.newType = null;
      F.sel = { lane: lane, run: info.run != null ? info.run : ed.run }; F.zoom = true; F.selN++;
      this.flBump(); const t = this.presetFor(this.ui()); if (t) { this.tw = null; this.cam = Object.assign({}, t); this.applyCam(); } this.dirty = true;
    });
  },
  // Custom pen type: the picker of the presets, then the editor
  flNpOpen() { const F = this.FL; F.npBack = F.sel ? { sel: F.sel, pick: F.pick } : null; F.np = { }; F.sel = null; F.zoom = false; F.count = null; F.choice = null; F.add = false; this.flBump(); this.reframe(300); },
  flNpPick(id) { const F = this.FL; F.np = null; this.flEdOpen({ mode: 'new', base: id }); },
  flEdEditPen(instant) {
    const F = this.FL, sel = F.sel; if (!sel || sel.run == null) return;
    const g = this.flGeom(), L = this.flLane(g, sel.lane), ru = L && L.runs[sel.run]; if (!ru) return;
    const r = this.flRoom(), jr = 0, code = this.flCodeAt(r, L.ln, sel.lane, sel.run, jr), last = ru.n > 1 ? this.flCodeAt(r, L.ln, sel.lane, sel.run, ru.n - 1) : '';
    F.selBack = Object.assign({}, sel);
    this.flEdOpen({ mode: 'edit', typeId: ru.type, lane: sel.lane, run: sel.run, jr: jr, code: code, span: last ? code + '–' + last : '', instant: instant === true });
  }
});

// ======================= the screen of the editor =======================
Object.assign(Component.prototype, {
  flEdHelp() {
    if (this.flEdH) return this.flEdH;
    const ink = '#20291F', mut = '#6B7566', line = '#E3E6DD', tint = '#F3F4EF', green = '#2E7D57';
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const ico = (d, s) => '<svg viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const btn = (a, inner, o) => { o = o || {}; return '<button type="button" data-fl="' + a + '"' + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + (o.off ? ' aria-disabled="true"' : '') + ' style="pointer-events:auto; display:inline-flex; align-items:center; justify-content:center; gap:7px; height:' + (o.h || 44) + 'px; min-width:' + (o.w || 44) + 'px; padding:' + (o.pad || '0 12px') + '; border:0; border-radius:12px; background:' + (o.bg || 'transparent') + '; color:' + (o.color || ink) + '; font:inherit; font-size:14px; font-weight:' + (o.fw || 500) + '; cursor:pointer; white-space:nowrap' + (o.off ? '; opacity:.4' : '') + (o.st || '') + '">' + inner + '</button>'; };
    const card = (st, inner) => '<div style="position:absolute; pointer-events:auto; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); ' + st + '">' + inner + '</div>';
    const IC = { undo: 'M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13', plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14', trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', turn: 'M20 12a8 8 0 1 1-2.6-5.9 M20 4v5h-5', close: 'M6 6l12 12 M18 6L6 18', check: 'M5 12l5 5 9-10', back: 'M15 6l-6 6 6 6', chev: 'M9 6l6 6-6 6' };
    return (this.flEdH = { ink, mut, line, tint, green, esc, ico, btn, card, IC });
  },
  flEdBind() {
    const el = this.flEl; if (!el || el._edBound) return; el._edBound = true;
    el.addEventListener('pointerdown', (e) => { const t = e.target.closest && e.target.closest('[data-edpart]'); if (t && this.FL && this.FL.ed) this.flEdDragStart(e, t.getAttribute('data-edpart'), -1); });
    const num = (k) => k === 'edw' || k === 'edl' || k === 'edwh' || /^edp-/.test(k);
    el.addEventListener('input', (e) => {
      const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'), ed = this.FL && this.FL.ed; if (!ed || !k) return;
      if (k === 'edname') { ed.nameTxt = t.value.slice(0, 28); ed.err = ''; if (ed.nameErr) { ed.nameErr = false; this.flEdBump(); } }
      if (k === 'edas') { ed.asName = t.value.slice(0, 28); ed.err = ''; }
      if (num(k)) { ed['t' + k] = t.value.replace(/\D/g, '').slice(0, 4); }
    });
    el.addEventListener('keydown', (e) => {
      const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'), ed = this.FL && this.FL.ed; if (!ed || !k) return;
      if (e.key === 'Enter') { e.preventDefault(); if (num(k)) t.blur(); /* the blur sets it, and the field then shows what was kept */ else if (k === 'edas') this.flEdApplyTo('all'); else t.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flEdEsc(); }
    });
    el.addEventListener('focusout', (e) => { const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'), ed = this.FL && this.FL.ed; if (ed && !this.flRebuilding && k && num(k)) this.flEdNumSet(k, t.value); });
  },
  // a number typed in a field: the pen's width or length, the wall height, a size of the picked part
  flEdNumSet(k, v) {
    const ed = this.FL.ed, n = parseInt(v, 10); ed['t' + k] = null;
    if (!(n > 0)) { this.flEdBump(); return; }
    if (k === 'edw' || k === 'edl') { const c = k === 'edw' ? 'w' : 'l'; this.flEdSize(c, Math.min(FL_PENMAX, n) - ed[c]); }
    else if (k === 'edwh') this.flEdWallSet(n);
    else this.flEdPartSize(k.slice(4), n);
    this.flEdBump();
  },
  // the creep box's size as the pen's model draws it (the farmer's own, held to what fits)
  flEdBoxDims(ed) { try { const sp = this.flEdSpec(ed); return sp.creep && sp.creep.kind === 'box' ? this.kit2.creepBoxDims(sp, this.kit2.creepAnchor(sp)) : null; } catch (e) { return null; } },
  flEdEsc() { const ed = this.FL.ed; if (ed.ask) { ed.ask = null; this.flEdBump(); return; } if (ed.drag) { ed.drag = null; this.flEdSpotsClear(); const g = this.flGhost; if (g) g.style.display = 'none'; this.flE.key = ''; this.flEdBuild(); this.flEdBump(); return; } if (ed.sel != null) { this.flEdCardClose('back'); return; } this.flEdCancel(); },
  flEdAct(v, w) {
    const F = this.FL, ed = F.ed; if (!ed) return;
    if (v === 'cancel') { if (ed.ask) { ed.ask = null; this.flEdBump(); } else if (ed.card) this.flEdCardClose('cancel'); else this.flEdCancel(); return; }
    if (v === 'save') { if (ed.card) this.flEdCardClose('save'); else this.flEdSave(); return; }
    if (v === 'back') { this.flEdCardClose('back'); return; }
    if (v === 'part') { this.flEdSelect(+w); return; }
    if (v === 'undo') { this.flEdUndo(false); return; }
    if (v === 'redo') { this.flEdUndo(true); return; }
    if (v === 'turn') { this.flEdTurn(ed.sel); return; }
    if (v === 'remove') { const p = ed.parts[ed.sel]; this.flEdRemove(ed.sel, p && (p.kind === 'lamp' || p.kind === 'mat') ? p.kind : (p && p.kind === 'box' ? 'box' : null)); return; }
    if (v === 'bminus') { this.flEdBank(ed.sel, -1); return; }
    if (v === 'bplus') { this.flEdBank(ed.sel, 1); return; }
    if (v === 'w') { this.flEdSize('w', +w); return; }
    if (v === 'l') { this.flEdSize('l', +w); return; }
    if (v === 'wh') { this.flEdWallSet((ed.wallH || 100) + (+w)); return; }
    if (v === 'pair') { this.flEdPairSet(); return; }
    if (v === 'use') { this.flEdUse(w); return; }
    if (v === 'psz') { const k = String(w).split(',')[0], d = +String(w).split(',')[1], r = this.flEdSizes(ed, ed.sel).find((q) => q.k === k); if (r) this.flEdPartSize(k, r.v + d); return; }
    if (v === 'shape') {
      const i = ed.sel, p = ed.parts[i]; if (!p || p.kind !== 'box') return;
      const cur = (p.opt && p.opt.shape) || 'sq'; if (cur === w) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), o = Object.assign({}, p.opt || {}); if (w === 'sq') delete o.shape; else o.shape = w;
      parts[i].opt = o; this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'kind' || v === 'share') {
      const i = ed.sel, p = ed.parts[i]; if (!p) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), q = parts[i], o = Object.assign({}, this.flEdDefaults(ed, p.kind).opt, p.opt || {});
      if (v === 'kind') { if (o.type === w) return; o.type = w; if (!this.flEdCanShare(ed, Object.assign({}, q, { opt: o }))) delete o.shared; ['l', 'w', 'h'].forEach((k) => { delete o[k]; }); } else o.shared = !o.shared;
      q.opt = o; this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'per') { this.flEdPer(+w); return; }
    if (v === 'all') { this.flEdApplyTo('all'); return; }
    if (v === 'one') { this.flEdApplyTo('one'); return; }
    if (v === 'as') { ed.saveAs = !ed.saveAs; ed.err = ''; if (ed.saveAs) F.focusReq = 'edas'; this.flEdBump(); return; }
  },
  // the screen rectangle of a 3D box
  flEdScrBox(bx) {
    const T = this.T; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    [bx.min.x, bx.max.x].forEach((X) => [bx.min.y, bx.max.y].forEach((Y) => [bx.min.z, bx.max.z].forEach((Z) => { const s = this.flS(new T.Vector3(X, Y, Z)); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); })));
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  },
  flEdHtml() {
    const F = this.FL, ed = F.ed, H = this.flEdHelp(), esc = H.esc, ico = H.ico, btn = H.btn, card = H.card, IC = H.IC, ink = H.ink, mut = H.mut, line = H.line, tint = H.tint, green = H.green;
    this.flEdBind();
    const out = [], kind = this.flEdKind(ed), cm = (v) => Math.round(v);
    const hs = ed.hist.length, fu = ed.fut.length, name = ed.mode === 'new' ? 'Custom pen type' : (ed.span ? 'Pens ' + esc(ed.span) : 'Pen ' + esc(ed.code));
    const sub = ed.mode === 'new' ? 'from ' + esc(ed.from) : esc(ed.name);
    out.push(card('left:12px; right:12px; top:12px; height:60px; display:flex; align-items:center; gap:4px; padding:0 8px 0 18px;',
      '<span style="font-size:17px; font-weight:600; letter-spacing:-.01em">' + name + '</span><span style="margin-left:8px; font-size:13px; color:' + mut + '">' + sub + '</span><span style="flex:1"></span>' +
      btn('ed:undo', ico(IC.undo), { aria: 'Undo', color: hs ? ink : '#B5BCB3' }) + btn('ed:redo', ico(IC.redo), { aria: 'Redo', color: fu ? ink : '#B5BCB3' })));
    // the parts tray
    const parts = this.flEdParts(ed);
    const tiles = parts.map((p, i) => '<div data-edpart="' + p.k + '" role="button" aria-label="' + p.name + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; padding:0 12px; min-height:56px; box-sizing:border-box; cursor:grab; touch-action:none; user-select:none;' + (i ? ' border-top:1px solid ' + line : '') + '"><span style="width:36px; height:36px; border-radius:10px; background:#EEF0E6; color:' + green + '; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + ico(p.ic, 20) + '</span><span style="font-size:14px; font-weight:500">' + p.name + '</span></div>').join('');
    out.push('<div style="position:absolute; left:12px; top:84px; width:236px; max-height:' + (this.H - 96) + 'px; overflow:auto; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:12px 10px 10px"><div style="padding:2px 6px 8px; font-size:17px; font-weight:600; letter-spacing:-.01em">Parts</div><div style="background:#fff; border-radius:14px; overflow:hidden">' + tiles + '</div></div>');
    // the fields
    const sep = '<div style="border-top:1px solid ' + line + '"></div>';
    const row = (label, inner, o) => { o = o || {}; return '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:56px; padding:0 8px 0 14px' + (o.off ? '; color:#9AA396' : '') + '"><span style="font-size:14px; min-width:0">' + label + '</span>' + inner + '</div>'; };
    const two = (a, b) => '<span style="display:block">' + a + '</span><span style="display:block; font-size:12px; color:' + mut + '">' + b + '</span>';
    // a stepper: − value + ; o.d the step, o.key a field to type in, o.off greyed (not available here)
    const step = (a, arg, val, aria, o) => { o = o || {}; const d = o.d || 10, at = (s) => 'ed:' + a + ':' + (arg != null ? arg + ',' : '') + s;
      return '<span style="display:inline-flex; align-items:center; flex-shrink:0">' + btn(at(-d), ico(IC.minus, 18), { aria: 'Less', bg: tint, h: 44, off: o.off }) + (o.key && !o.off ? '<input data-fl-in="' + o.key + '" inputmode="numeric" aria-label="' + esc(aria) + '" value="' + esc(val) + '" style="width:62px; height:44px; box-sizing:border-box; border:0; background:transparent; text-align:center; font:inherit; font-size:14px; font-weight:600; color:' + ink + '; outline:none"/>' : '<span style="min-width:62px; text-align:center; font-size:14px; font-weight:600' + (o.off ? '; color:#9AA396' : '') + '">' + esc(val) + '</span>') + btn(at(d), ico(IC.plus, 18), { aria: 'More', bg: tint, h: 44, off: o.off }) + '</span>'; };
    const lab = (t) => '<div style="margin:12px 0 6px 4px; font-size:13px; color:' + mut + '">' + t + '</div>';
    const box = (inner) => '<div style="background:#fff; border-radius:14px; overflow:hidden">' + inner + '</div>';
    const chip = (a, on, inner, pad) => '<button type="button" data-fl="' + a + '" aria-pressed="' + on + '" style="pointer-events:auto; height:44px; padding:' + (pad || '0 14px') + '; display:inline-flex; align-items:center; gap:6px; border-radius:22px; border:1.5px solid ' + (on ? green : line) + '; background:' + (on ? '#E4F0E8' : '#fff') + '; color:' + (on ? '#1F5D3E' : ink) + '; font:inherit; font-size:14px; font-weight:' + (on ? 600 : 500) + '; cursor:pointer">' + inner + '</button>';
    const onOff = (a, on, aria, off) => btn(a, on ? 'On' : 'Off', { bg: on ? '#E4F0E8' : tint, color: on ? '#1F5D3E' : ink, fw: 600, pad: '0 16px', aria: aria, off: off });
    const pk = ed.sel != null && ed.card && !(ed.drag && ed.drag.on) ? ed.parts[ed.sel] : null;
    let head = '', side = '';
    if (pk) {
      // ----- the picked part's own card -----
      const nm = this.flEdName(pk.kind), heat = pk.kind === 'lamp' || pk.kind === 'mat' || pk.kind === 'box';
      head = '<div style="display:flex; align-items:center; gap:6px; padding:8px 12px 2px 6px">' + btn('ed:back', ico(IC.back, 20), { aria: 'Back' }) + '<span style="min-width:0"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">' + nm + '</span><span style="display:block; font-size:13px; color:' + mut + '; line-height:18px">' + esc(this.flEdWhere(ed, pk)) + '</span></span></div>';
      if (pk.kind === 'feeder' || pk.kind === 'drinker') {
        const ks = this.flEdKinds(ed, pk), cur = (pk.opt && pk.opt.type) || this.flEdDefaults(ed, pk.kind).opt.type;
        side += lab('Kind') + box('<div style="padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + ks.map((q) => chip('ed:kind:' + q[0], q[0] === cur, q[1])).join('') + '</div>' +
          (this.flEdCanShare(ed, pk) ? sep + row(two('Two-sided', ed.pair && pk.at === 'right' ? 'Shared by the two pens of the pair' : 'Through the wall, for the next pen too'), onOff('ed:share', !!(pk.opt && pk.opt.shared), 'Two-sided')) : ''));
      }
      if (pk.kind === 'box') { const cur = (pk.opt && pk.opt.shape) || 'sq'; side += lab('Shape') + box('<div style="padding:10px; display:flex; flex-wrap:wrap; gap:6px">' + FL_BOX_SHAPES.map((q) => chip('ed:shape:' + q[0], q[0] === cur, '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="' + q[2] + '"/></svg>' + q[1], '0 12px 0 9px')).join('') + '</div>'); }
      if (pk.kind === 'stalls') side += lab('In the row') + box(row('Stalls', '<span style="display:inline-flex; align-items:center; flex-shrink:0">' + btn('ed:bminus', ico(IC.minus, 18), { aria: 'One fewer stall', bg: tint, off: (pk.n || 1) <= 1 }) + '<span style="min-width:62px; text-align:center; font-size:14px; font-weight:600">' + (pk.n || 1) + '</span>' + btn('ed:bplus', ico(IC.plus, 18), { aria: 'One more stall', bg: tint }) + '</span>'));
      const sz = this.flEdSizes(ed, ed.sel);
      if (sz.length) side += lab(pk.kind === 'stalls' ? 'Each stall' : 'Size') + box(sz.map((r, k) => (k ? sep : '') + row(r.label, step('psz', r.k, ed['tedp-' + r.k] != null ? ed['tedp-' + r.k] : r.v, r.label, { d: 5, key: 'edp-' + r.k }))).join(''));
      else if (pk.kind === 'feeder' || pk.kind === 'drinker') { const hd = pk.kind === 'feeder' && this.flEdHead(ed, pk), on = ed.parts.some((q) => q.kind === 'crate') ? 'crate' : 'stall'; side += '<div style="margin:10px 4px 0; font-size:13px; color:' + mut + '">' + (hd ? 'Its size follows the ' + on : pk.kind === 'drinker' ? 'Part of the feeder' : 'Comes in one size') + '</div>'; }
      const canTurn = this.flEdCanTurn(pk), act = (a, ic, t, o) => { o = o || {}; return '<button type="button" data-fl="' + a + '"' + (o.off ? ' aria-disabled="true"' : '') + ' style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:52px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:500; color:' + (o.color || ink) + '; cursor:pointer; text-align:left' + (o.off ? '; opacity:.4' : '') + '">' + ico(ic, 18) + t + '</button>'; };
      side += '<div style="margin-top:12px"></div>' + box(act('ed:turn', IC.turn, heat ? 'Move to the other side' : 'Turn to the next wall', { off: !canTurn }));
      side += '<div style="margin-top:12px"></div>' + box(act('ed:remove', IC.trash, 'Remove ' + (pk.kind === 'box' ? 'the creep box' : pk.kind === 'stalls' ? ((pk.n || 1) === 1 ? 'the stall' : 'the ' + (pk.n || 1) + ' stalls') : 'the ' + nm.toLowerCase()), { color: '#B3382C' }));
    } else {
      // ----- the pen type's card -----
      if (ed.mode === 'new') side += lab('Name') + '<div style="background:#fff; border-radius:14px; display:flex; align-items:center; min-height:52px; padding:0 14px' + (ed.nameErr ? '; box-shadow:inset 0 0 0 1.5px #B3382C' : '') + '"><input data-fl-in="edname" aria-label="Name" maxlength="28" autocomplete="off" spellcheck="false" placeholder="Required" value="' + esc(ed.nameTxt || '') + '" style="flex:1; min-width:0; height:48px; box-sizing:border-box; border:0; padding:0; background:transparent; font:inherit; font-size:15px; font-weight:500; color:' + ink + '; caret-color:' + green + '; outline:none; text-overflow:ellipsis"/></div>' + (ed.nameErr ? '<div style="margin:6px 4px 0; font-size:13px; color:#B3382C">Name the pen type to save it</div>' : '');
      const fx = this.flEdFitAx(ed.parts), fit = (k) => two(k === 'w' ? 'Width, cm' : 'Length, cm', 'Fits the stalls');
      side += lab('Pen size') + box(row(fx.w ? fit('w') : 'Width, cm', step('w', null, ed.tedw != null ? ed.tedw : cm(ed.w), 'Width in cm', { key: 'edw', off: fx.w })) + sep + row(fx.l ? fit('l') : 'Length, cm', step('l', null, ed.tedl != null ? ed.tedl : cm(ed.l), 'Length in cm', { key: 'edl', off: fx.l })) + sep +
        row(kind === 'stall' ? 'Stall height, cm' : 'Wall height, cm', step('wh', null, ed.tedwh != null ? ed.tedwh : cm(ed.wallH || 100), kind === 'stall' ? 'Stall height in cm' : 'Wall height in cm', { key: 'edwh' })));
      if (this.flEdPairs(ed)) { const can = ed.mode === 'new'; side += '<div style="margin-top:12px"></div>' + box(row(two('Built as a pair', can ? 'Two mirrored pens that share a wall' : 'Set when the pen type is made'), onOff('ed:pair', !!ed.pair, 'Built as a pair', !can), { off: !can })); }
      side += lab('Lives here') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + FL_USES.map((u) => chip('ed:use:' + u[0], ed.uses.indexOf(u[0]) >= 0, u[1])).join('') + '</div>';
      if (kind === 'group') side += '<div style="margin-top:12px"></div>' + box(row('Pigs per pen', step('per', null, String(ed.per), 'Pigs per pen', { d: 1 })));
      // the parts in the pen: each opens its own card
      if (ed.parts.length) side += lab('In the pen') + box(ed.parts.map((p, i) => { const f = FL_PARTS.find((x) => x.k === p.kind) || FL_PARTS[0], t = p.kind === 'stalls' ? ((p.n || 1) === 1 ? 'Stall' : (p.n || 1) + ' stalls') : f.name;
        return (i ? sep : '') + '<button type="button" data-fl="ed:part:' + i + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:52px; padding:0 8px 0 12px; border:0; background:transparent; font:inherit; color:' + ink + '; cursor:pointer; text-align:left"><span style="width:32px; height:32px; border-radius:9px; background:#EEF0E6; color:' + green + '; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + ico(f.ic, 18) + '</span><span style="flex:1; min-width:0; font-size:14px; font-weight:500">' + t + '</span><span style="font-size:13px; color:' + mut + '; white-space:nowrap">' + esc(this.flEdWhere(ed, p)) + '</span><span style="color:#9AA396; display:inline-flex">' + ico(IC.chev, 18) + '</span></button>'; }).join(''));
    }
    const footer = (ed.err ? '<div style="padding:0 16px 8px; font-size:13px; color:#B3382C">' + esc(ed.err) + '</div>' : '') + '<div style="display:flex; gap:10px; padding:10px 12px 12px; border-top:1px solid ' + line + '">' + btn('ed:cancel', 'Cancel', { bg: '#fff', w: 0, pad: '0 20px', st: '; flex:1' }) + btn('ed:save', 'Save', { bg: ink, color: '#fff', fw: 600, pad: '0 20px', st: '; flex:1' }) + '</div>';
    out.push('<div data-edcard="' + (pk ? 'part' : 'type') + '" style="position:absolute; right:12px; top:84px; bottom:12px; width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column">' + head + '<div data-scroll="1" style="flex:1; overflow:auto; padding:0 12px 8px">' + side + '</div>' + footer + '</div>');
    if (ed.msg) { const mx = Math.round((this.W - 376 - 320) / 2 + 130); out.push(card('left:' + mx + 'px; bottom:26px; width:320px; padding:10px 18px; font-size:14px; font-weight:500; text-align:center', esc(ed.msg))); }
    // the question, once, when the run has other pens
    if (ed.ask) {
      const a = ed.ask, tick = '<button type="button" data-fl="ed:as" role="checkbox" aria-checked="' + !!ed.saveAs + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:48px; padding:0 4px; border:0; background:transparent; font:inherit; font-size:14px; color:' + ink + '; cursor:pointer; text-align:left"><span style="width:24px; height:24px; border-radius:7px; border:1.5px solid ' + (ed.saveAs ? green : '#B5BCB3') + '; background:' + (ed.saveAs ? green : '#fff') + '; color:#fff; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + (ed.saveAs ? ico(IC.check, 16) : '') + '</span>Save as a pen type</button>';
      const nm = ed.saveAs ? '<input data-fl-in="edas" aria-label="Pen type name" maxlength="28" placeholder="Name this pen type" value="' + esc(ed.asName || '') + '" style="width:100%; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; font:inherit; font-size:14px; color:' + ink + '; padding:0 12px; outline:none; margin:2px 0 6px"/>' : '';
      out.push('<div data-fl="ed:cancel" style="position:absolute; inset:0; pointer-events:auto; background:rgba(236,238,229,.55)"></div>' + card('left:' + Math.round((this.W - 376 - 380) / 2 + 130) + 'px; top:50%; width:380px; transform:translateY(-50%); padding:18px 18px 14px; z-index:3',
        '<div style="font-size:17px; font-weight:600; letter-spacing:-.01em; margin-bottom:8px">' + (a.n === 2 && a.otherCode ? 'Apply to ' + esc(a.otherCode) + ' too?' : 'Apply to the other ' + a.other + ' in this run?') + '</div>' +
        tick + nm + (ed.err ? '<div style="font-size:13px; color:#B3382C; padding:2px 4px 4px">' + esc(ed.err) + '</div>' : '') +
        '<div style="display:flex; gap:10px; margin-top:8px">' + btn('ed:all', a.n === 2 ? 'Apply to both' : 'Apply to all ' + a.n, { bg: ink, color: '#fff', fw: 600, st: '; flex:1' }) + btn('ed:one', 'Only ' + esc(a.code), { bg: tint, fw: 600, st: '; flex:1' }) + '</div>'));
    }
    return '<svg width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; pointer-events:none" aria-hidden="true"></svg>' + out.join('');
  },
  // Custom pen type: the presets to start from (the same pictures as the tray)
  flNpHtml(H) {
    const F = this.FL, esc = H.esc, ico = H.ico, btn = H.btn, IC = H.IC, ink = H.ink, mut = H.mut, line = H.line, tint = H.tint;
    const gs = this.flGroups().filter((g) => g.name !== 'Your pen types');
    const tile = (p) => { const tu = this.flThumbUrl(p); return '<div role="button" data-hov="' + p.id + '" data-fl="np:pick:' + p.id + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:pointer"><span style="width:56px; height:44px; border-radius:8px; background:#EEF0E6 center/cover no-repeat' + (tu ? ' url(' + tu + ')' : '') + '; flex-shrink:0"></span><span style="min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + esc(p.name) + '</span><span style="display:block; font-size:12px; color:' + mut + '; line-height:16px">' + (p.w / 100).toFixed(2).replace(/\.?0+$/, '') + ' × ' + (p.l / 100).toFixed(2).replace(/\.?0+$/, '') + ' m</span></span></div>'; };
    const body = gs.map((g) => '<div style="margin:12px 0 6px 4px; font-size:13px; color:' + mut + '">' + esc(g.name) + '</div><div style="background:#fff; border-radius:14px; overflow:hidden; display:grid; grid-template-columns:1fr 1fr">' + g.items.map(tile).join('') + '</div>').join('');
    return '<div data-np="1" style="position:absolute; left:12px; top:84px; bottom:12px; width:560px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; z-index:4"><div style="padding:14px 8px 4px 16px; display:flex; align-items:center; justify-content:space-between"><span style="font-size:17px; font-weight:600; letter-spacing:-.01em">Custom pen type</span>' + btn('np:close', ico(IC.close, 18), { aria: 'Close' }) + '</div><div style="padding:0 16px 4px; font-size:13px; color:' + mut + '">Start from the one that is closest</div><div data-scroll="2" style="flex:1; overflow:auto; padding:0 12px 12px">' + body + '</div></div>';
  },
  // hook for a list of pen types (Add pens, the type picker): the line a type shows under its name says a pair is a pair
  flTypeNote(typeId) { const t = (this.M().types || []).find((x) => x.id === typeId); return t && t.pair ? 'Pair: two pens built together' : ''; }
});

// held states: the editor opens by itself in the state a wrapper names. Also, each tick, the room's stall numbers
Object.assign(Component.prototype, {
  flEdHold() {
    if (this.flSnTick) this.flSnTick();
    const F = this.FL, h = F && F.hold; if (!h || h.kind !== 'ed' || h.done) return;
    if (!this.kit2 || !this.flRm() || !this.flTh) return;
    h.done = true;
    const at = h.at, heatIdx = (ed) => ed.parts.findIndex((p) => p.kind === 'lamp' || p.kind === 'mat' || p.kind === 'box');
    if (at === 'edgroup' || at === 'edgrow') F.sel = { lane: 0, run: 0, jr: 0 };
    this.flEdEditPen(true);
    const flip = (ed, i) => { const p = ed.parts[i]; return this.flEdPlace(ed, Object.assign({}, p, { at: p.at[0] + (p.at[1] === 'l' ? 'r' : 'l') }), i); };
    if (at === 'edsplit') { const ed = F.ed, i = heatIdx(ed), res = flip(ed, i); ed.parts = res.parts; ed.w = res.w; ed.l = res.l; ed.sel = null; this.flEdApplyTo('one'); return; }
    setTimeout(() => {
      const ed = this.FL && this.FL.ed; if (!ed) return;
      if (at === 'eddrag') { const E = this.flE, b = E ? new this.T.Box3().setFromObject(E.pen) : null; if (!b) return; const c = b.getCenter(new this.T.Vector3()), q = this.flS(new this.T.Vector3(c.x - (b.max.x - b.min.x) * 0.36, 0.1, c.z - (b.max.z - b.min.z) * 0.3)); ed.drag = { kind: 'lamp', idx: -1, from: 'tray', x: q.x, y: q.y, x0: 0, y0: 0, on: true, snap: null, key: '', parts: null, w: 0, l: 0 }; this.flEdSpotsMake('lamp'); this.flEdGhostShow(ed.drag, q.x + 20, q.y + 10); this.flEdDragAt(q.x, q.y); }
      if (at === 'edsel') this.flEdSelect(heatIdx(ed));
      if (at === 'edask') { const i = heatIdx(ed); if (i >= 0) { const res = flip(ed, i); this.flEdCommit(res.parts, res.w, res.l, null); ed.sel = null; ed.card = null; } this.flEdSave(); }
      this.flEdBump();
    }, 1100);
  }
});
