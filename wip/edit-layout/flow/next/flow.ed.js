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
  { k: 'box', name: 'Creep box', sub: 'Warm place for piglets', ic: 'M4 10l8-6 8 6v9H4z M10 19v-6h4v6' },
  { k: 'gate', name: 'Gate', ic: 'M4 20V5 M20 20V5 M4 8h16 M4 14h16 M10 8v6 M14 8v6' },
  { k: 'wall', name: 'Wall', ic: 'M3 9h18v7H3z M9 9v7 M15 9v7' },
  { k: 'stalls', name: 'Stalls', ic: 'M4 5h16v14H4z M9 5v14 M14 5v14' },
  { k: 'area', name: 'Area', sub: 'To lie, dung or feed', ic: 'M4 8V5h3 M10 5h4 M17 5h3v3 M20 11v3 M20 17v2h-3 M14 19h-4 M7 19H4v-2 M4 14v-3' },
  { k: 'thing', name: 'Something else', ic: 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8' },
  { k: 'crate', name: 'Crate', ic: 'M7 3h10v18H7z M7 8h10 M7 16h10' }
];
// parts that lie on the floor with a width, a length and a place of their own
const FL_LOOSE = (p) => !!p && (p.kind === 'area' || p.kind === 'wall' || p.kind === 'thing');
const FL_AFLOORS = [['', 'Same as the pen'], ['bed', 'Bedding'], ['slats', 'Slats'], ['mesh', 'Wire mesh'], ['solid', 'Solid'], ['mat', 'Rubber mat'], ['out', 'Not in the pen']];
// what 'something else' looks like, what a gate is, how a row's rear gates are, what each side of the pen is
const FL_SHAPES = [['box', 'Block'], ['round', 'Round'], ['basket', 'Basket'], ['rail', 'Rail'], ['rack', 'Rack'], ['slope', 'Slope']];
const FL_GATES = [['bars', 'Bars'], ['solid', 'Solid'], ['pop', 'Pop hole'], ['open', 'Open']];
// a station's way out as the sow walks in; the troughs of a row of stalls
const FL_EXITS = [['left', 'Left'], ['ahead', 'Straight on'], ['right', 'Right']], FL_TROUGHS = [['own', 'One each'], ['long', 'One long'], ['none', 'None']];
const FL_REARS = [['none', 'None'], ['flap', 'Sow opens it'], ['lock', 'Locked']];
const FL_SIDES = [['front', 'Front'], ['back', 'Back'], ['left', 'Left'], ['right', 'Right']], FL_SIDE_K = [['bars', 'Bars'], ['solid', 'Solid'], ['open', 'None']];
const FL_USES = [['Gestation', 'Gestation'], ['Farrowing', 'Farrowing'], ['Nursery', 'Nursery'], ['Finishing', 'Finishing'], ['Gilts', 'Gilts'], ['Boars', 'Boars'], ['Sick', 'Sick pigs']];
const FL_WALL_CW = ['back', 'right', 'front', 'left'];     // turning a wall part: the next wall, clockwise seen from above
const FL_CORNER_CW = ['bl', 'br', 'fr', 'fl'];
const FL_BANK_ORDER = ['left', 'back', 'right', 'front'], FL_OPP = { left: 'right', right: 'left', front: 'back', back: 'front' }, FL_ALLEY = 300;
// the creep box's shapes, each drawn as it sits in the pen's back-right corner
const FL_BOX_SHAPES = [['sq', 'Rectangle', 'M9 4h11v14H9z'], ['cut', 'Cut corner', 'M7 4h13v15h-6L7 12z'], ['tri', 'Triangle', 'M20 4v14L6 4z']];
const FL_HEAT = (k) => k === 'lamp' || k === 'mat' || k === 'box';
const FL_WARM = (p) => FL_HEAT(p.kind) && p.at !== 'middle'; // in a corner: the lamp, mat and box there are one warm corner (one put out on the floor is on its own)
const FL_SL = 210, FL_SW = 65, FL_PENMAX = 6000;
const FL_AT = { left: 'Left wall', right: 'Right wall', back: 'Back wall', front: 'Front wall', middle: 'Free-standing', fl: 'Front left corner', fr: 'Front right corner', bl: 'Back left corner', br: 'Back right corner', center: 'Middle' };
// the kinds a feeder or a drinker comes in (what the 3D kit draws); a stall or a crate's head takes the trough kinds only
// the floors a pen comes with (and which make of pen can have it), and where the slats of a part-slatted one lie
const FL_FLOORS = [['slats', 'Slats', 'group farrow stall'], ['part', 'Part slats', 'group farrow stall'], ['mesh', 'Wire mesh', 'group farrow'], ['solid', 'Solid', 'group farrow stall'], ['bed', 'Bedding', 'group farrow'], ['raised', 'Raised deck', 'farrow group']];
const FL_SLATS = [['back', 'Back'], ['front', 'Front'], ['ends', 'Both ends'], ['middle', 'Middle'], ['left', 'Left'], ['right', 'Right']];
const FL_FEEDS = [['trough', 'Trough'], ['spaces', 'Trough with dividers'], ['dry', 'Dry hopper'], ['wetdry', 'Wet-dry feeder'], ['tube', 'Round feeder'], ['liquid', 'Liquid trough'], ['drop', 'Drop feeder'], ['esf', 'Feeding station']];
const FL_DRINKS = [['nipple', 'Nipple'], ['bowl', 'Bowl'], ['swing', 'Swinging nipple'], ['tank', 'Water trough'], ['infeed', 'Water in the trough']];
Object.assign(Component.prototype, {
  // ======================= the document side: what a pen type keeps =======================
  // hook for the lane's pen count: a pair type goes in two at a time
  flTypeStep(typeId) { const t = (this.M().types || []).find((x) => x.id === typeId); return t && t.pair ? 2 : 1; },
  flEdUseOf(pre) { return ({ Stalls: 'Gestation', 'Group gestation': 'Gestation', Farrowing: 'Farrowing', 'Growing pigs': pre.id === 'nursery' || pre.id === 'lid' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing', 'Gilts, boars and sick pigs': pre.id === 'boar' ? 'Boars' : pre.id === 'sick' ? 'Sick' : 'Gilts' })[pre.group] || 'Gestation'; },
  flEdBaseSpec(ed) { return PEN_KIT.mkSpec(ed.base, 1).spec; },
  flEdSpec(ed, parts, w, l) { const sp = PEN_KIT.specFromParts(this.flEdBaseSpec(ed), parts || ed.parts, w || ed.w, l || ed.l); if (ed.wallH > 0) sp.wallH = ed.wallH; if (ed.floor) PEN_KIT.floorOn(sp, ed.floor); if (ed.walls) PEN_KIT.wallsOn(sp, ed.walls); return sp; },
  // is this pen a single stall (no room for banks, crates, creeps)
  flEdKind(ed) { return this.flEdBaseSpec(ed).kind; },
  flEdParts(ed) { // the parts the tray offers for this pen
    const kind = this.flEdKind(ed);
    if (kind === 'stall') return FL_PARTS.filter((p) => p.k === 'feeder' || p.k === 'drinker');
    return FL_PARTS.filter((p) => (p.k !== 'crate' || kind === 'farrow') && true);
  },
  // the kinds this pen can take for a feeder or drinker where it stands
  flEdHead(ed, p) { return this.flEdKind(ed) === 'stall' || (!!p && p.at === this.flEdHeadAt(ed.parts)); },
  // the wall the crate's head is at (null: no crate, or the twin crate, which has its own); the crate's trough and drinker are there
  flEdHeadAt(parts) { const c = parts.find((q) => q.kind === 'crate' && !(q.opt && q.opt.twin)), w = parts.find(FL_WARM); return c ? PEN_KIT.crateHead(c.turn, w && w.at[1] === 'l' ? 'left' : 'right') : null; },
  // a crate that turned, or whose creep went to the other side, takes its trough and drinker along
  flEdHeadGo(parts, from) { const to = this.flEdHeadAt(parts); if (from && to && from !== to) ['feeder', 'drinker'].forEach((k) => { const q = parts.find((p) => p.kind === k && p.at === from); if (q && !parts.some((p) => p.kind === k && p.at === to)) { q.at = to; q.pos = 50; } }); return parts; },
  flEdKinds(ed, p) {
    const kind = this.flEdKind(ed), head = this.flEdHead(ed, p);
    if (p.kind === 'feeder') return head ? FL_FEEDS.filter((q) => q[0] === 'trough' || q[0] === 'liquid') : kind === 'farrow' ? FL_FEEDS.filter((q) => ['trough', 'dry', 'tube', 'liquid', 'drop'].indexOf(q[0]) >= 0) : FL_FEEDS;
    return head && (this.flEdKind(ed) !== 'stall' || p.at === 'front') ? FL_DRINKS.filter((q) => q[0] !== 'swing' && q[0] !== 'tank') : FL_DRINKS.filter((q) => q[0] !== 'infeed' && (!head || (q[0] !== 'swing' && q[0] !== 'tank')));
  },
  // may this part stand away from the walls: in a group pen a feeder, a drinker and a row of stalls can
  flEdFree1(ed, kind) { const k = this.flEdKind(ed); return (k === 'group' || (k === 'farrow' && !ed.parts.some((p) => p.kind === 'crate'))) && (kind === 'stalls' || kind === 'feeder' || kind === 'drinker' || kind === 'gate'); },
  // the wall on the pen's floor a gate held here goes into: its line, and the way it runs
  flEdInWall(ed, x, z, w, idx) {
    let best = null; const own = idx != null && idx >= 0 ? ed.parts[idx] : null;
    const lines = []; ed.parts.forEach((q) => { if (q === own || !q.opt) return; if (q.kind === 'wall') lines.push(q.opt); else if (q.kind === 'area' && q.opt.floor !== 'out') PEN_KIT.areaParts(q.opt, ed.w, ed.l).fences.forEach((f) => lines.push({ x: f.x, z: f.z, w: f.w, l: f.d })); });
    lines.forEach((o) => { const run = o.w > o.l, len = Math.max(o.w, o.l), an = (o.slant || 0) * Math.PI / 180, cs = Math.cos(an), sn = Math.sin(an), dx = x - (o.x || 0), dz = z - (o.z || 0), lu = cs * dx - sn * dz, lv = sn * dx + cs * dz, across = run ? lv : lu, along = run ? lu : lv, lim = Math.max(0, (len - w) / 2), c = Math.abs(along) > len / 2 && Math.abs(along) < len / 2 + w ? Math.sign(along) * (len / 2 + w / 2 + 2) : Math.max(-lim, Math.min(lim, along)), d = Math.hypot(across, along - c); if (Math.abs(across) <= 35 && d <= 60 && (!best || d < best.d)) best = { d: d, x: Math.round((o.x || 0) + c * (run ? cs : sn)), z: Math.round((o.z || 0) + c * (run ? -sn : cs)), side: run ? 'front' : 'right', slant: o.slant || 0 }; });
    return best;
  },
  // two-sided: a feeder or drinker in a side wall, which the pen beside it shares (not a stall, not one hung from above)
  flEdCanShare(ed, p) { const t = (p.opt && p.opt.type) || ''; return this.flEdKind(ed) !== 'stall' && (p.at === 'left' || p.at === 'right') && t !== 'swing' && t !== 'drop' && t !== 'infeed'; },
  flEdName(k) { const p = FL_PARTS.find((x) => x.k === k); return p ? p.name : k; },
  // what a part is called where it is listed: a feeder by its kind when it is a station, with how many there are
  flEdCalled(p) { const o = p.opt || {}, n = o.n || 1; return p.kind === 'feeder' && o.type === 'esf' ? (n > 1 ? n + ' feeding stations' : 'Feeding station') : p.kind === 'feeder' && o.type === 'drop' && n > 1 ? n + ' drop feeders' : p.kind === 'drinker' && o.type === 'tank' ? (n > 1 ? n + ' water troughs' : 'Water trough') : p.kind === 'thing' ? o.name || ({ rail: 'Rail', rack: 'Straw rack', slope: 'Slope' })[o.shape] || 'Something else' : p.kind === 'gate' ? ({ pop: 'Pop hole', open: 'Opening' })[o.kind] || 'Gate' : this.flEdName(p.kind); },
  // where a part is, in words (in a pair the right wall is the one between the pens)
  flEdWhere(ed, p) { if ((p.kind === 'feeder' || p.kind === 'drinker') && this.flEdHead(ed, p)) return ed.parts.some((q) => q.kind === 'crate') ? 'In the crate' : 'In the stall'; if (p.kind === 'stalls' && this.flEdRowsOf(p) > 1) return this.flEdRowsOf(p) + ' rows of ' + (p.n || 1); if (ed.pair && p.at === 'right') return 'Between the pens'; if (p.kind === 'crate') { const c = p.turn % 180 === 90; return p.turn % 90 ? 'At a slant' : p.opt && (p.opt.x != null || p.opt.z != null) && Math.abs(p.opt.x || p.opt.z || 0) < 30 ? 'Off the middle' : p.at === 'center' ? 'Middle' : c ? (p.at === 'left' ? 'Back' : 'Front') : p.at === 'left' ? 'Left side' : 'Right side'; } if (p.kind === 'thing') return p.opt ? (p.opt.w / 100).toFixed(2).replace(/\.?0+$/, '') + ' × ' + (p.opt.l / 100).toFixed(2).replace(/\.?0+$/, '') + ' m' : ''; if (p.kind === 'wall') return p.opt ? +(Math.max(p.opt.w, p.opt.l) / 100).toFixed(2) + ' m' : ''; if (p.kind === 'area') return p.opt ? (p.opt.n > 1 ? p.opt.n + ' bays · ' : '') + +(p.opt.w / 100).toFixed(2) + ' × ' + +(p.opt.l / 100).toFixed(2) + ' m' : ''; return FL_AT[p.at] || ''; },
  // how many stalls a list of parts holds: every row of a bank, both rows of one that stands back to back
  flEdStallN(parts) { return (parts || []).reduce((a, p) => a + (p.kind === 'stalls' ? (p.n || 1) * this.flEdRowsOf(p) : 0), 0); },
  flEdRowsOf(p) { const o = (p && p.opt) || {}; return p.at === 'middle' ? (o.single ? 1 : 2) : Math.max(1, o.rows || 1); },
  // a stall's own width and length in a bank (its own, or the model's)
  flEdSW(p) { return p && p.opt && p.opt.w > 0 ? p.opt.w : FL_SW; },
  flEdSL(p) { return p && p.opt && p.opt.l > 0 ? p.opt.l : FL_SL; },
  // the editor's state as one string: the undo list keeps these
  flEdState(ed) { return JSON.stringify([ed.parts, ed.w, ed.l, ed.uses, ed.per, ed.wallH, !!ed.pair, ed.floor, ed.auto || {}, ed.walls || null]); },
  flEdRestore(ed, s) { const q = JSON.parse(s); ed.parts = q[0]; ed.w = q[1]; ed.l = q[2]; ed.uses = q[3]; ed.per = q[4]; ed.wallH = q[5]; ed.pair = !!q[6]; ed.floor = q[7]; ed.auto = q[8] || {}; ed.walls = q[9] || null; },
  flEdSnapshot(ed) { return this.flEdState(ed); },
  flEdTag(parts) { parts.forEach((p) => { if (!p.uid) { this.flEdUid = (this.flEdUid || 0) + 1; p.uid = this.flEdUid; } }); return parts; },
  // open the editor. o: { mode: 'new', base, own: base is a pen type of the farm, start: only the list to start from } | { mode: 'edit', typeId, lane, run, jr, code } ; o.instant: no fade
  flEdOpen(o) {
    const F = this.FL, m = this.M(); let ed;
    const own = o.mode === 'new' && o.own && m.types.find((x) => x.id === o.base);
    if (own) {
      const sp = PEN_KIT.specForType(own);
      ed = { mode: 'new', base: PEN_KIT.baseOf(own), typeId: null, name: '', nameTxt: '', w: own.w, l: own.l, wallH: own.wallH || sp.wallH || 100, floor: Object.assign({}, own.floor || PEN_KIT.floorOfSpec(sp)), walls: Object.assign({}, own.walls || PEN_KIT.wallsOfSpec(sp)), pair: !!own.pair, uses: own.uses.slice(), per: (own.perPen && own.perPen[own.uses[0]]) || 1, parts: JSON.parse(JSON.stringify(own.parts || PEN_KIT.partsOfSpec(sp))), from: own.name };
    } else if (o.mode === 'new') {
      const pre = PEN_KIT.PRESETS.find((p) => p.id === o.base); if (!pre) return;
      const sp = PEN_KIT.mkSpec(pre.id, 1).spec;
      ed = { mode: 'new', base: pre.id, typeId: null, name: '', nameTxt: '', w: pre.w, l: pre.l, wallH: sp.wallH || 100, floor: PEN_KIT.floorOfSpec(sp), walls: PEN_KIT.wallsOfSpec(sp), pair: false, uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [this.flEdUseOf(pre)], per: pre.per || 1, parts: PEN_KIT.partsOfSpec(sp), from: pre.name };
    } else {
      const t = m.types.find((x) => x.id === o.typeId); if (!t) return;
      const base = PEN_KIT.baseOf(t), sp0 = PEN_KIT.specForType(t);
      const parts = t.parts ? JSON.parse(JSON.stringify(t.parts)) : PEN_KIT.partsOfSpec(sp0);
      ed = { mode: 'edit', base: base, typeId: t.id, name: t.name, w: t.w, l: t.l, wallH: t.wallH || sp0.wallH || 100, floor: t.floor || PEN_KIT.floorOfSpec(sp0), walls: t.walls ? Object.assign({}, t.walls) : PEN_KIT.wallsOfSpec(sp0), pair: !!t.pair, uses: t.uses.slice(), per: (t.perPen && t.perPen[t.uses[0]]) || 1, parts: parts, lane: o.lane, run: o.run, jr: o.jr || 0, code: o.code || '', span: o.span || '', only: !!o.only };
    }
    // a part kept as "in the middle" (an older pen, a pen type of ours) gets the place it is drawn at, so it can be moved and turned
    ed.parts.forEach((p) => {
      if (p.at !== 'middle' || FL_HEAT(p.kind)) return; const o = p.opt = Object.assign({}, p.opt || {}); if (o.x != null) return;
      const t = (p.pos == null ? 50 : p.pos) / 100 - 0.5;
      if (p.kind === 'stalls') { o.x = 0; o.z = Math.round(-t * Math.max(0, ed.l - (p.n || 1) * this.flEdSW(p) - 12)); o.side = 'right'; }
      else { o.x = (o.n || 1) > 1 ? 0 : Math.round(-t * ed.w * 0.8); o.z = o.type === 'esf' ? -95 : 30; o.side = 'back'; }
    });
    this.flEdTag(ed.parts);
    { const rm0 = this.flRm(), pp = o.mode !== 'new' && !ed.pair && rm0 && rm0.pens.find((q) => q.code === o.code); ed.yaw0 = null; if (pp && pp.front) { rm0.g.updateMatrixWorld(true); ed.yaw0 = this.cam.yaw - new this.T.Euler().setFromRotationMatrix(rm0.g.matrixWorld, 'YXZ').y - Math.atan2(pp.front[0], -pp.front[1]); } } // (how the pen is seen in the room right now, in its own frame)
    ed.sel = null; ed.card = null; ed.hist = []; ed.fut = []; ed.drag = null; ed.ask = null; ed.rev = 0; ed.saveAs = false; ed.asName = ''; ed.err = ''; ed.hide = false;
    ed.orig = this.flEdState(ed);
    // a pen is never smaller than its stalls (shown at once, kept on Save)
    { const nd = this.flEdNeed(ed.parts), fx = this.flEdFitAx(ed.parts), one = this.flEdKind(ed) === 'stall'; ed.w = (fx.w && one) || ed.w < nd.mw ? nd.w : ed.w; ed.l = (fx.l && one) || ed.l < nd.ml ? nd.l : ed.l; }
    F.np = null; F.count = null; F.choice = null; F.add = false; F.drag = null; F.newType = null;
    ed.start = !!o.start;
    const go = () => { F.ed = ed; if (ed.start) { F.sel = null; F.zoom = false; } if (this.flE) this.flEdSwap(); else this.flEdEnter(); this.flEdBump(); };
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
    this.flEdBuild(); grp.visible = !this.FL.ed.start;
    // it is first seen as it lay in the room, then turns with its front to the viewer
    const t = this.flEdCam(), y0 = this.FL.ed.yaw0; this.tw = null; this.cam = Object.assign({}, t, y0 != null ? { yaw: y0 } : {}); this.applyCam(); if (y0 != null) this.tweenTo(t, 600); this.dirty = true;
  },
  // the pen to start from is chosen: it comes into the empty screen
  flEdSwap() { const E = this.flE; E.key = ''; E.group.visible = true; this.flEdBuild(); this.tw = null; this.cam = Object.assign({}, this.flEdCam()); this.applyCam(); this.dirty = true; },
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
      c.mats.forEach((q) => { q[0].material = q[1]; }); c.cast.forEach((q) => { q[0].castShadow = q[1]; }); c.ord.forEach((q) => { q[0].renderOrder = q[1]; }); if (c.cut) { E.group.remove(c.cut); c.cut.geometry.dispose(); c.cut.material.dispose(); }
      c.vis.forEach((q) => { q[0].visible = q[1]; });
      c.saved.forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });
      (c.lane || []).forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });
      c.ic.forEach((q) => { q[0].instanceColor = q[1]; });
      c.g.position.copy(c.pos); c.g.rotation.copy(c.rot); /* (not its quaternion: a half turn read back from it is a half turn about the two other axes, and the next redraw turned the room round) */ c.g.scale.copy(c.scl); c.g.updateMatrixWorld(true);
      E.ctx = null; this.dirty = true; return true;
    }
    const ed = this.FL && this.FL.ed, rm = this.flRm();
    // a pair is shown as the pair on its own (its two pens, the shared wall between them), not in the room
    if (!ed || ed.mode !== 'edit' || ed.pair || !rm || !rm.g || !rm.g.parent) return false;
    const pp = (rm.pens || []).find((q) => q.code === ed.code); if (!pp) return false;
    const g = rm.g, c = E.ctx = { g: g, pos: g.position.clone(), rot: g.rotation.clone(), scl: g.scale.clone(), mats: [], cast: [], vis: [], saved: [], ic: [], ord: [] };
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
    const grey = this.flEdGreyM || (this.flEdGreyM = (() => { const m = new T.MeshLambertMaterial({ color: 0x7a7b75, emissive: 0xc9cac1 }); /* per-pen colours do not tint it: the room reads as one quiet grey */ m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ''); }; m.customProgramCacheKey = () => 'fl-ed-grey'; return m; })()), greyL = this.flEdGreyL || (this.flEdGreyL = new T.LineBasicMaterial({ color: 0xD5D7CD }));
    g.traverse((o) => {
      if (!o.material || !(o.isMesh || o.isInstancedMesh || o.isLine || o.isLineSegments || o.isPoints || o.isSprite)) return;
      const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m0 || m0.visible === false || m0.colorWrite === false) return; // hit boxes and hidden helpers stay as they are
      if (o.isSprite || o.isPoints || (m0 && m0.transparent && (m0.opacity == null || m0.opacity < 0.6))) { if (o.visible) { c.vis.push([o, true]); o.visible = false; } return; }
      c.cast.push([o, o.castShadow]); o.castShadow = false; // (nor does it throw a shadow into the pen)
      c.mats.push([o, o.material]); o.material = (o.isLine || o.isLineSegments) ? greyL : grey; c.ord.push([o, o.renderOrder]); o.renderOrder = -20;
    });
    // the room is drawn first and the pen on top of it: no wall of the room ever stands in front of the pen being edited
    const cut = c.cut = new T.Mesh(new T.PlaneGeometry(0.001, 0.001), new T.MeshBasicMaterial({ colorWrite: false, depthTest: false })); cut.frustumCulled = false; cut.renderOrder = -10; cut.onAfterRender = (r) => { r.clearDepth(); }; E.group.add(cut);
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
    const key = JSON.stringify([parts, W, L, ed.base, ed.wallH, !!ed.pair, ed.floor, ed.walls]);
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
    const W = ed.w * 0.01, L = ed.l * 0.01, h0 = (E.b ? E.b.h : 140) * 0.01, h = h0 > 2.2 ? h0 : 1.4, g = E.group.position, pts = [], box = new T.Box3(), x1 = ed.pair ? W * 1.5 : W / 2;
    [[-W / 2, -1], [x1, -1], [-W / 2, 1], [x1, 1]].forEach((q) => { [0, h].forEach((y) => { const p = new T.Vector3(g.x + q[0], y, g.z + q[1] * L / 2); pts.push(p); box.expandByPoint(p); }); });
    // (always from its front, the side on the walkway, so that left, right, front and back are where the words say)
    return this.fitCam(box, 0.42, 0.9, { l: 40, t: 96, b: 100, r: 400 }, pts);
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
    if (FL_WARM(p)) return this.flEdHeatFit(f, ed.parts, p);
    if (p.kind === 'crate') return f.crate || null;
    // a pair's two-sided unit on the wall between the pens is drawn once, astride it
    return (E.b3 && E.b3.fits && E.b3.fits['p' + i]) || f['p' + i] || null;
  },
  // the warm corners: the first one is the model's creep, any other its own object
  flEdHeatFit(f, parts, p) { const h0 = parts.find(FL_WARM); return (h0 && p.at !== h0.at ? f['creep-' + p.at] : f.creep) || null; },
  flEdIdxOfFid(fid) {
    const ed = this.FL.ed;
    if (/^creep-/.test(fid)) return ed.parts.findIndex((p) => FL_WARM(p) && p.at === fid.slice(6));
    if (/^p\d+$/.test(fid)) return +fid.slice(1);
    if (fid === 'creep') return ed.parts.findIndex(FL_WARM);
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
    if (this.FL.ed && this.FL.ed.start) return -1;
    const E = this.flE; if (!E || !E.pen) return -1;
    const T = this.T, c = this.renderer.domElement, r = c.getBoundingClientRect();
    const ndc = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(ndc, this.camera);
    const hits = rc.intersectObject(E.pen, true), ed = this.FL.ed; E.group.updateMatrixWorld(true);
    // a gate is a whole panel: a press between its bars is on the gate, not on what stands behind it
    { let gk = -1, gd = 1e9; const at = new T.Vector3(), whose = (h) => { let o = h.object; while (o && o !== E.pen) { if (o.userData && o.userData.fid) { const k = this.flEdIdxOfFid(o.userData.fid); if (k >= 0) return k; } o = o.parent; } return -1; }, h0 = hits.find((h) => whose(h) >= 0);
      ed.parts.forEach((p, i) => { if (p.kind !== 'gate') return; const o = this.flEdObj(i), b = o && new T.Box3().setFromObject(o); if (!b || b.isEmpty() || !rc.ray.intersectBox(b, at)) return; const d = at.distanceTo(rc.ray.origin); if (d < gd) { gd = d; gk = i; } });
      if (gk >= 0 && (!h0 || gd <= h0.distance + 0.12)) return gk; }
    const small = (far) => { let k = -1, d0 = 1e9; ed.parts.forEach((p, i) => { if (['drinker', 'thing', 'lamp', 'gate', 'feeder'].indexOf(p.kind) < 0) return; const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; const c0 = b.getCenter(new T.Vector3()); if (c0.distanceTo(this.camera.position) > far + 0.15) return; const q = this.flEdScrBox(b); if (q.x1 - q.x0 > 44 || q.y1 - q.y0 > 44) return; const dx = cx - (q.x0 + q.x1) / 2, dy = cy - (q.y0 + q.y1) / 2; if (Math.abs(dx) > Math.max(12, (q.x1 - q.x0) / 2) || Math.abs(dy) > Math.max(12, (q.y1 - q.y0) / 2)) return; const d = Math.hypot(dx, dy); if (d < d0) { d0 = d; k = i; } }); return k; };
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o && o !== E.pen) { if (o.userData && o.userData.fid) { const k = this.flEdIdxOfFid(o.userData.fid); if (k >= 0) { if (ed.parts[k] && (ed.parts[k].kind === 'wall' || ed.parts[k].kind === 'area')) { const s = small(hits[i].distance); if (s >= 0) return s; } return k; } } o = o.parent; }
    }
    let best = -1, bd = 1e9; E.group.updateMatrixWorld(true);
    // a bank of stalls or a crate is mostly floor between its bars: a press on the floor inside it picks it
    const pt = this.flEdPt(cx, cy), g = E.group.position;
    if (pt) ed.parts.forEach((p, i) => { if (best >= 0 || (p.kind !== 'stalls' && p.kind !== 'crate' && !FL_LOOSE(p))) return; const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return;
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
    ed.parts.forEach((p, i) => { if (i === skip || FL_LOOSE(p)) return; if (p.kind === 'stalls' && this.flEdRowsOf(p) > 1) { this.flEdBankRects(p, ed.w, ed.l).forEach((q) => out.push({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, kind: p.kind })); return; } /* (the alley between two rows is free) */ const o = this.flEdObj(i); if (!o || seen.has(o)) return; seen.add(o); const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; out.push({ x0: (b.min.x - g.x) * 100, x1: (b.max.x - g.x) * 100, z0: (b.min.z - g.z) * 100, z1: (b.max.z - g.z) * 100, kind: p.kind }); });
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
    const lim = len / 2 - half - 4; if (lim < 0) return null;
    const ok = (c) => busy.every((q) => c + half + 4 <= q[0] || c - half - 4 >= q[1]);
    const c0 = Math.max(-lim, Math.min(lim, a));
    for (let s = 0; s <= 2 * lim + 5; s += 5) { if (ok(c0 + s) && c0 + s <= lim) return c0 + s; if (ok(c0 - s) && c0 - s >= -lim) return c0 - s; }
    return null;
  },
  // a trough or liquid trough without a length of its own: how long it is and where it stands on its wall, as the pen is drawn (it stops at the gate)
  flEdTrough(ed, p, len) {
    const o = (p && p.opt) || {}, t = o.type || 'trough'; if (!p || p.kind !== 'feeder' || !FL_OPP[p.at] || o.l > 0 || (t !== 'trough' && t !== 'liquid')) return null;
    return PEN_KIT.troughBy(t, p.at !== 'front' ? (this.flEdKind(ed) === 'farrow' ? 80 : 110) : 0, p.pos, len, (ed.parts || []).filter((q) => q.kind === 'gate' && q.at === p.at).map((q) => { const h = this.flEdHalf(ed, 'gate', len, q); return [((q.pos == null ? 50 : q.pos) / 100 - 0.5) * Math.max(0, len - 2 * h - 12), h]; }));
  },
  // half the length a wall part takes along its wall (its own length when it has one)
  flEdHalf(ed, kind, len, own) {
    const o = (own && own.opt) || {};
    if (kind === 'gate') return (o.w > 0 ? Math.min(o.w, len - 12) : Math.min(90, len * 0.55)) / 2;
    if (kind === 'drinker' && o.type === 'tank') return Math.min(o.l || 100, len - 10) / 2;
    if (kind === 'feeder') { const tr = this.flEdKind(ed) !== 'stall' && own && own.at ? this.flEdTrough(ed, own, len) : null; if (tr) return tr.w / 2; const t = o.type || this.flEdDefaults(ed, 'feeder').opt.type; if (t === 'tube') return (o.l > 0 ? o.l : 60) / 2; return o.l > 0 ? Math.min(o.l, len - 10) / 2 : t === 'dry' ? 30 : t === 'wetdry' ? 37 : this.flEdKind(ed) === 'farrow' ? 40 : 55; }
    return 26;
  },
  // where the crate's middle is (cm from the pen's middle)
  flEdCrateAt(ed, c) { const o = c.opt || {}, t = c.turn || 0, half = (o.w > 0 ? Math.max(25, Math.min(50, o.w / 2)) : 30), e = ed.l / 2 - half - 18; return { x: o.x != null ? o.x : t % 180 ? 0 : c.at === 'left' ? -(ed.w / 2 - 75) : c.at === 'right' ? ed.w / 2 - 75 : 0, z: o.z != null ? o.z : t % 180 === 90 ? (c.at === 'left' ? -e : c.at === 'right' ? e : 0) : 0 }; },
  // how far a crate can shift along its own length, either way from the pen's middle
  flEdCrateRoom(ed, c) { const o = (c && c.opt) || {}, t = (c && c.turn) || 0, h = o.l > 0 ? Math.max(90, Math.min(140, o.l / 2)) : 105; return Math.max(0, (t % 180 === 90 ? ed.w : ed.l) / 2 - (t % 90 ? 60 : h + 4)); },
  flEdSnap(kind, x, z, ed, idx, boxes) {
    const W = ed.w, L = ed.l, single = this.flEdKind(ed) === 'stall', own = idx != null && idx >= 0 ? ed.parts[idx] : null;
    if (kind === 'lamp' || kind === 'mat' || kind === 'box') {
      // near a corner it goes in the corner; a lamp or a mat let go further out stays there
      const near = (v, S) => S / 2 - Math.abs(v) <= Math.max(60, Math.min(100, S * 0.22));
      if (kind === 'box' || (near(x, W) && near(z, L))) { const r = { at: (z < 0 ? 'b' : 'f') + (x < 0 ? 'l' : 'r') }; if (own && own.at === 'middle' && own.opt) { r.opt = Object.assign({}, own.opt); delete r.opt.x; delete r.opt.z; } return r; }
      const o = Object.assign({}, own ? own.opt : {}), d0 = ed.drag || {}, free = own && own.at === 'middle' && o.x != null; if (free && d0.gx == null) { const p0 = this.flEdPt(d0.x0, d0.y0); d0.gx = p0 ? p0.x - o.x : 0; d0.gz = p0 ? p0.z - (o.z || 0) : 0; }
      const w2 = kind === 'mat' ? (o.w > 0 ? o.w : 50) / 2 : 15, l2 = kind === 'mat' ? (o.l > 0 ? o.l : 120) / 2 : 15, at = (v, S, h) => { const m = Math.max(0, S / 2 - h - 3), r = Math.abs(v) < 8 ? 0 : Math.abs(v) > m - 12 ? Math.sign(v) * m : Math.round(v / 10) * 10; return Math.round(Math.max(-m, Math.min(m, r))); };
      delete o.shared; delete o.both; delete o.outside; o.x = at(x - (free ? d0.gx || 0 : 0), W, w2); o.z = at(z - (free ? d0.gz || 0 : 0), L, l2); return { at: 'middle', opt: o };
    }
    if (kind === 'area' || kind === 'wall' || kind === 'thing') {
      // it goes anywhere on the floor, against a wall or another area when it is near one; the hand keeps hold of it where it took it
      const d0 = ed.drag || {}, o = Object.assign({}, own ? own.opt : this.flEdDefaults(ed, kind).opt);
      if (own && d0.gx == null) { const p0 = this.flEdPt(d0.x0, d0.y0); d0.gx = p0 ? p0.x - (o.x || 0) : 0; d0.gz = p0 ? p0.z - (o.z || 0) : 0; }
      // a new inner wall let go at the side of an area lies along that side, as long as it is
      if (!own && kind === 'wall') { let b = null; ed.parts.forEach((q) => { if (q.kind !== 'area') return; const a = q.opt, dx = x - (a.x || 0), dz = z - (a.z || 0), hw = a.w / 2, hl = a.l / 2; if (Math.abs(dz) <= hl) [-1, 1].forEach((s) => { const d = Math.abs(dx - s * hw); if (d < 45 && (!b || d < b.d)) b = { d: d, o: { w: 5, l: Math.round(a.l), x: Math.round((a.x || 0) + s * hw), z: Math.round(a.z || 0) } }; }); if (Math.abs(dx) <= hw) [-1, 1].forEach((s) => { const d = Math.abs(dz - s * hl); if (d < 45 && (!b || d < b.d)) b = { d: d, o: { w: Math.round(a.w), l: 5, x: Math.round(a.x || 0), z: Math.round((a.z || 0) + s * hl) } }; }); }); if (b) return { at: 'floor', opt: Object.assign(o, b.o) }; }
      const lim = (v, s, S) => Math.max(-(S - s) / 2, Math.min((S - s) / 2, v)), near = Math.max(12, Math.min(30, Math.min(W, L) * 0.03));
      const pull = (v, s, S, k, sk) => { const c = [-(S - s) / 2, (S - s) / 2]; ed.parts.forEach((q, j) => { if (!FL_LOOSE(q) || j === idx) return; const a = q.opt; if (kind !== 'area' && q.kind === 'area') { c.push(a[k] - a[sk] / 2, a[k] + a[sk] / 2); } c.push(a[k] - a[sk] / 2 - s / 2, a[k] + a[sk] / 2 + s / 2, a[k]); }); const b = c.sort((p, q) => Math.abs(p - v) - Math.abs(q - v))[0]; return Math.abs(b - v) <= near ? b : Math.round(v / 10) * 10; };
      o.x = Math.round(lim(pull(x - (own ? d0.gx : 0), o.w, W, 'x', 'w'), o.w, W)); o.z = Math.round(lim(pull(z - (own ? d0.gz : 0), o.l, L, 'z', 'l'), o.l, L));
      if (kind !== 'area' && o.shape !== 'slope') delete o.side; else if (!own || (kind === 'thing' && !o.side)) { const g = { left: o.x - o.w / 2 + W / 2, right: W / 2 - o.x - o.w / 2, back: o.z - o.l / 2 + L / 2, front: L / 2 - o.z - o.l / 2 }, nr = Object.keys(g).sort((a, b) => g[a] - g[b])[0]; o.side = { left: 'right', right: 'left', back: 'front', front: 'back' }[nr]; }
      if (own && kind === 'area') this.flAreaIn(o, W, L);
      return { at: 'floor', opt: o };
    }
    if (kind === 'crate') { const c0 = ed.parts.find((p) => p.kind === 'crate'), tw = c0 && c0.opt && c0.opt.twin; if (tw) return { at: 'center' };
      // the crate goes against a side, in the middle, or anywhere between them (a crate across the pen: along its length)
      const t = (c0 && c0.turn) || 0, cr = t % 180 === 90, o = Object.assign({}, c0 && c0.opt), S = cr ? L : W, half = t % 90 ? 60 : (o.w > 0 ? o.w : 60) / 2, d0 = ed.drag || {}, q0 = cr ? this.flEdCrateAt(ed, c0).z : c0 ? this.flEdCrateAt(ed, c0).x : 0;
      if (own && d0.gx == null) { const p0 = this.flEdPt(d0.x0, d0.y0); d0.gx = p0 ? (cr ? p0.z : p0.x) - q0 : 0; }
      const v = (cr ? z : x) - (own ? d0.gx || 0 : 0), side = cr ? S / 2 - half - 18 : S / 2 - 75, m = Math.max(0, S / 2 - half - 6), k = cr ? 'z' : 'x', k2 = cr ? 'x' : 'z'; delete o.x; delete o.z;
      // (the way the crate runs there is only room to shift it when the pen is longer than the crate)
      const u0 = c0 ? this.flEdCrateAt(ed, c0)[k2] : 0; if (own && d0.gu == null) { const p0 = this.flEdPt(d0.x0, d0.y0); d0.gu = p0 ? (cr ? p0.x : p0.z) - u0 : 0; }
      const mu = this.flEdCrateRoom(ed, c0), u1 = (cr ? x : z) - (own ? d0.gu || 0 : 0), u = !own || mu < 10 ? (Math.abs(u0) <= mu ? u0 : 0) : Math.max(-mu, Math.min(mu, Math.abs(u1) < 8 ? 0 : Math.round(u1 / 5) * 5)), put = (r) => { if (Math.abs(u) > 1) { r.opt[k2] = u; if (r.opt[k] == null) r.opt[k] = r.at === 'center' ? 0 : r.at === 'left' ? -side : side; } else if (cr && r.opt[k] != null) r.opt.x = 0; return r; };
      const snap = t % 90 ? [[0, 'center']] : [[0, 'center'], [-side, 'left'], [side, 'right']], b = snap.filter((q) => Math.abs(q[0] - v) <= 12).sort((a, c) => Math.abs(a[0] - v) - Math.abs(c[0] - v))[0];
      if (b) return put({ at: b[1], opt: o }); const f = Math.round(Math.max(-m, Math.min(m, v)) / 5) * 5; o[k] = f; return put({ at: t % 90 ? 'center' : f < -8 ? 'left' : f > 8 ? 'right' : 'center', opt: o }); }
    // a row taken along its wall: the hand keeps hold of it where it took it, and it leaves its wall only when it is taken a good step off it
    let fx = x, fz = z, stick = '';
    if (kind === 'stalls' && own && own.at !== 'middle' && !single && ed.drag && ed.drag.x0 != null) {
      const p0 = this.flEdPt(ed.drag.x0, ed.drag.y0), R = this.flEdBankRect(own, W, L), dx = p0 ? x - p0.x : 0, dz = p0 ? z - p0.z : 0;
      if (p0) { fx = (R.x0 + R.x1) / 2 + dx; fz = (R.z0 + R.z1) / 2 + dz; const v = own.at === 'left' || own.at === 'right', off = Math.abs(v ? dx : dz); /* rows across the whole pen slide along it; they turn with Turn, never by a pull */ if (off < 70 || this.flEdRowsOf(own) > 1) { stick = own.at; if (v) z = fz; else x = fx; } }
    }
    const d = { left: x + W / 2, right: W / 2 - x, back: z + L / 2, front: L / 2 - z };
    let wall = single ? (kind === 'drinker' ? ['front', 'left', 'right'].sort((a, b) => d[a] - d[b])[0] : 'front') : stick || Object.keys(d).sort((a, b) => d[a] - d[b])[0];
    if (single && kind === 'drinker' && wall === 'front') return { at: 'front', pos: x < 0 ? 25 : 75 };
    // a gate held over a wall on the pen's floor goes into that wall, unless a wall of the pen itself is nearer
    if (kind === 'gate' && !single) { const o0 = Object.assign({}, own ? own.opt : this.flEdDefaults(ed, kind).opt), iw = this.flEdInWall(ed, x, z, o0.w > 0 ? o0.w : 80, idx); if (iw && Math.min(d.left, d.right, d.back, d.front) > 15 && iw.d < Math.min(d.left, d.right, d.back, d.front)) { Object.assign(o0, { x: iw.x, z: iw.z, side: iw.side }); if (iw.slant) o0.slant = iw.slant; else delete o0.slant; return { at: 'middle', opt: o0 }; } }
    const stn = kind === 'feeder' && ((own ? own.opt : this.flEdDefaults(ed, kind).opt) || {}).type === 'esf';
    if (this.flEdFree1(ed, kind) && stn) { const q = this.flEdSnapFree(kind, x, z, ed, idx, own); this.flEdStationIn(q.opt, W, L); return q; }
    if (this.flEdFree1(ed, kind) && Math.min(d.left, d.right, d.back, d.front) > Math.max(50, Math.min(kind === 'stalls' ? 110 : 65, Math.min(W, L) * 0.3)) && !stick && !(own && this.flEdRowsOf(own) > 1 && own.at !== 'middle')) return this.flEdSnapFree(kind, fx, fz, ed, idx, own);
    const len = (wall === 'left' || wall === 'right') ? L : W, a = (wall === 'left' || wall === 'right') ? z : x;
    // a part taken from the floor to a wall leaves its free place behind
    const offFloor = own && own.at === 'middle' && own.opt ? { opt: Object.keys(own.opt).reduce((o, k) => { if (['x', 'z', 'side', 'single', 'slant'].indexOf(k) < 0) o[k] = own.opt[k]; return o; }, {}) } : {};
    if (kind === 'stalls') return Object.assign({ at: wall, pos: this.flEdAlong(wall, a, len, 'stalls', ed, idx), n: this.flEdBankN(ed, wall, idx) }, offFloor);
    if (!single) {
      const hd = this.flEdHeadAt(ed.parts);
      // the head of a crate is its own feeder and drinker: one of each
      if (wall === hd && (kind === 'feeder' || kind === 'drinker')) return ed.parts.some((p, i) => i !== idx && p.kind === kind && p.at === hd) ? { full: 'The crate has one already' } : { at: hd, pos: 50 };
      let half = this.flEdHalf(ed, kind, len, own), c = this.flEdFree(wall, a, len, half, ed, boxes);
      const held = Math.max(-(len / 2 - half - 4), Math.min(len / 2 - half - 4, a));
      // a gate is in the wall, so a crate or a row may stand behind it: it only steps aside when that is a small step
      if (kind === 'gate' && (c == null || Math.abs(c - held) > 40)) { const g = this.flEdFree(wall, a, len, half, ed, (boxes || []).filter((b) => b.kind === 'gate')); if (g != null) c = g; }
      // a feeder with no length of its own goes into a shorter place too, as long as that place
      let l1 = 0; if (c == null && kind === 'feeder' && !(own && own.opt && own.opt.l > 0)) for (half -= 5; half >= 15 && c == null; half -= 5) { c = this.flEdFree(wall, a, len, half, ed, boxes); if (c != null) { l1 = half * 2; break; } }
      if (c == null && kind === 'drinker') c = this.flEdFree(wall, a, len, 12, ed, boxes);
      if (c == null) return { full: 'No room for it on that wall' };
      const got = Object.assign({ at: wall, pos: this.flEdAlong(wall, c, len, kind, ed, idx) }, offFloor);
      if (l1) got.opt = Object.assign({}, own ? own.opt : this.flEdDefaults(ed, kind).opt, got.opt || {}, { l: l1 });
      return got;
    }
    return { at: wall, pos: this.flEdAlong(wall, a, len, kind, ed, idx) };
  },
  // a place on the open floor: where the hand holds it, in line with the pen's middle or with another free part when near one
  flEdSnapFree(kind, x, z, ed, idx, own) {
    const W = ed.w, L = ed.l, d0 = ed.drag || {}, o = Object.assign({}, own ? own.opt : this.flEdDefaults(ed, kind).opt), wasFree = own && own.at === 'middle' && o.x != null;
    if (wasFree && d0.gx == null && d0.x0 != null) { const p0 = this.flEdPt(d0.x0, d0.y0); d0.gx = p0 ? p0.x - o.x : 0; d0.gz = p0 ? p0.z - (o.z || 0) : 0; }
    if (wasFree) { x -= d0.gx || 0; z -= d0.gz || 0; }
    const line = (v, k) => { const c = [0]; ed.parts.forEach((q, j) => { if (j !== idx && q.at === 'middle' && q.opt && q.opt[k] != null) c.push(q.opt[k]); }); const b = c.sort((p, q) => Math.abs(p - v) - Math.abs(q - v))[0]; return Math.abs(b - v) <= 25 ? b : Math.round(v / 10) * 10; };
    o.x = line(x, 'x'); o.z = line(z, 'z');
    // a row that comes from a wall keeps the way it is turned; a new one runs along the pen, back to back
    if (kind === 'stalls' && own && !wasFree) { o.side = FL_OPP[own.at] || 'right'; o.single = true; delete o.rows; }
    // a new row runs the way the pen's other rows run; the first one runs the long way of the pen
    const others = kind === 'stalls' && !o.side ? ed.parts.filter((q) => q.kind === 'stalls' && q !== own) : [], lead = others[others.length - 1], runX = lead ? (lead.at === 'middle' ? /front|back/.test((lead.opt || {}).side || '') : lead.at === 'front' || lead.at === 'back') : W > L * 1.15;
    if (!o.side) o.side = kind === 'stalls' ? (runX ? 'front' : 'right') : own && FL_OPP[own.at] ? FL_OPP[own.at] : 'front';
    if (kind === 'feeder' || kind === 'drinker') delete o.shared;
    const r = { at: 'middle', opt: o }; if (kind === 'stalls') r.n = this.flEdBankN(ed, 'middle', idx); return r;
  },
  // along-wall coordinate (cm from the wall's middle) to the percent the pen type keeps (the same sense as the 3D model's feeders)
  flEdAlong(wall, a, len, kind, ed, idx) {
    const own = idx != null && idx >= 0 ? ed.parts[idx] : null, r1 = (v) => Math.round(v * 10) / 10;
    if (kind === 'stalls') {
      // (a row's place counts from the other end on the front and left walls: see bankRows)
      const n = (own && own.n) || this.flEdBankN(ed, wall, idx), avail = len - n * this.flEdSW(own) - 12, sg = wall === 'front' || wall === 'left' ? -1 : 1;
      if (avail <= 6) return 50;
      const c = Math.abs(a) >= avail / 2 - 25 ? Math.sign(a) * avail / 2 : Math.abs(a) < 12 ? 0 : Math.round(a / 10) * 10; return r1(Math.max(0, Math.min(100, 50 + sg * 100 * c / avail)));
    }
    // steps of 10 cm from the wall's middle, and the middle itself; a gate keeps its place in the wall less its own width, as it is drawn
    const h = kind === 'gate' ? this.flEdHalf(ed, 'gate', len, own) + 6 : 26, use = Math.max(10, len - 2 * h), c0 = Math.max(-use / 2, Math.min(use / 2, a)), c = Math.abs(c0) < 14 ? 0 : Math.abs(c0) > use / 2 - 6 ? c0 : Math.round(c0 / 10) * 10;
    return r1(50 + 100 * c / (kind === 'gate' ? use : len));
  },
  // the place of a row that keeps its middle where it is while its count or its stalls' width changes
  flEdRowPos(p, q, W, L) {
    if (q.at === 'middle') return q; const v = q.at === 'left' || q.at === 'right', len = v ? L : W, r = this.flEdBankRects(p, W, L)[0], half = (q.n || 1) * this.flEdSW(q) / 2, lo = (v ? r.z0 : r.x0) + len / 2, hi = len / 2 - (v ? r.z1 : r.x1), avail = len - 2 * half - 12, c = Math.min(lo, hi) > 14 ? (v ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2) : lo <= hi ? lo - len / 2 + half : len / 2 - hi - half; // (against a wall it stays against that wall)
   
    q.pos = avail <= 6 ? 50 : Math.round(10 * Math.max(0, Math.min(100, 50 + (q.at === 'front' || q.at === 'left' ? -100 : 100) * c / avail))) / 10; return q;
  },
  flEdBankN(ed, wall, idx) {
    if (idx != null && idx >= 0 && ed.parts[idx] && ed.parts[idx].n) return ed.parts[idx].n;
    return 1; // stalls go in one at a time: drop another on the same wall, or + in its card, for more
  },
  // a stall dropped by a row of stalls joins it, at the end nearer the pointer; the pen grows by a stall to fit. Dropped well
  // away from every row it starts a new one. (While it is held, the row stands beside the place the new stall will take.)
  flEdJoin(ed, snap, pt) {
    if (!pt) return null;
    let j = -1, ri = 0, bd = 91;
    ed.parts.forEach((p, k) => { if (p.kind !== 'stalls') return; this.flEdBankRects(p, ed.w, ed.l).forEach((r, q) => { const dx = Math.max(r.x0 - pt.x, 0, pt.x - r.x1), dz = Math.max(r.z0 - pt.z, 0, pt.z - r.z1), dd = Math.hypot(dx, dz); if (dd < bd) { bd = dd; j = k; ri = q; } }); });
    if (j < 0) return null;
    const b = ed.parts[j], n = b.n || 1, sw = this.flEdSW(b), r = this.flEdBankRects(b, ed.w, ed.l)[ri], side = r.v, free = b.at === 'middle';
    if ((n + 1) * sw + 12 > FL_PENMAX) return { err: 'The pen is as long as it can be' };
    const c = side ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, a = side ? pt.z : pt.x, flip = (b.at === 'left' || b.at === 'front') ? -1 : 1, dir = a >= c ? 1 : -1;
    const nb = Object.assign({}, b, { n: n + 1 }); if (free) { const k = side ? 'z' : 'x'; nb.opt = Object.assign({}, b.opt, { [k]: (side ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2) + dir * sw / 2 }); }
    const res = this.flEdPlace(ed, nb, j); if (!res.parts) return { err: res.err || '' };
    const pj = res.parts[res.parts.length - 1], r2 = this.flEdBankRects(pj, res.w, res.l)[ri], lo = side ? r2.z0 : r2.x0, hi = side ? r2.z1 : r2.x1, m = dir > 0 ? hi - sw / 2 : lo + sw / 2, ac = side ? (r2.x0 + r2.x1) / 2 : (r2.z0 + r2.z1) / 2;
    const along2 = side ? res.l : res.w, oc = dir > 0 ? (lo + hi - sw) / 2 : (lo + sw + hi) / 2, an = along2 - n * sw - 12, dpos = an <= 0 ? 50 : Math.max(0, Math.min(100, Math.round((flip * oc / an + 0.5) * 1000) / 10));
    const show = ed.parts.map((p, k) => (k !== j ? p : free ? p : Object.assign({}, p, { pos: dpos })));
    return { parts: res.parts, w: res.w, l: res.l, dir: dir, j: j, ri: ri, side: side, x: side ? ac : m, z: side ? m : ac, show: show };
  },
  // the list of parts with this part put in place (or moved): the rules of the pen
  flEdPlace(ed, part, idx) {
    let parts = ed.parts.map((p) => Object.assign({}, p));
    const kind = part.kind, warmOut = FL_HEAT(kind) && part.at === 'middle', heat = (k) => !warmOut && FL_HEAT(k), head0 = this.flEdHeadAt(parts);
    if (idx != null && idx >= 0) parts.splice(idx, 1);
    if (heat(kind)) {
      // a corner is warm on its own: a lamp, a mat and a creep box go together, one of each. A part moved takes along the one it
      // shares its corner with
      const from = idx != null && idx >= 0 ? ed.parts[idx].at : null;
      if (from && from !== part.at && from !== 'middle') parts.forEach((p) => { if (FL_WARM(p) && p.at === from) p.at = part.at; });
      parts = parts.filter((p) => !(p.at === part.at && p.kind === kind));
      parts.push(Object.assign({}, part));
      // the crate stands on the other side of the creep, in the middle when both sides are warm
      const cr = parts.find((p) => p.kind === 'crate'), sides = parts.filter(FL_WARM).map((p) => p.at[1]);
      if (cr && !(cr.opt && (cr.opt.twin || cr.opt.x != null))) { if (sides.indexOf('l') >= 0 && sides.indexOf('r') >= 0) cr.at = 'center'; else { const side = part.at[1] === 'l' ? 'left' : 'right'; if (cr.at === side) cr.at = side === 'left' ? 'right' : 'left'; } }
    } else if (kind === 'crate') {
      parts = parts.filter((p) => p.kind !== 'crate'); parts.push(Object.assign({}, part));
      const he = part.opt && part.opt.x != null ? [] : parts.filter(FL_WARM), own1 = he.length && he.every((p) => p.at === he[0].at);
      if (own1 && part.at !== 'center' && he[0].at[1] === (part.at === 'left' ? 'l' : 'r')) he.forEach((p) => { p.at = p.at[0] + (part.at === 'left' ? 'r' : 'l'); });
    } else if (this.flEdKind(ed) === 'stall' && (kind === 'feeder' || kind === 'drinker')) {
      // a stall has one of each: the one put on takes the old one's place; water in the trough stays at the trough
      parts = parts.filter((p) => p.kind !== kind);
      const np = Object.assign({}, part); if (kind === 'drinker' && np.at !== 'front' && np.opt && np.opt.type === 'infeed') np.opt = Object.assign({}, np.opt, { type: 'nipple' });
      parts.push(np);
    } else parts.push(Object.assign({}, part));
    if (heat(kind) || kind === 'crate') this.flEdHeadGo(parts, head0);
    if (kind === 'stalls') {
      // fittings on the wall the bank takes stay where the row leaves them room, move along that wall, or step to a wall that is
      // free. A gate stays: a row can stand behind one
      const bankWalls = parts.filter((p) => p.kind === 'stalls' && p.at !== 'middle').reduce((a, p) => a.concat(p.at, this.flEdRowsOf(p) > 1 && this.flEdRowsOf(p) % 2 === 0 ? FL_OPP[p.at] : []), []), z0 = this.flEdFitSize(parts, ed.w, ed.l);
      const rows = parts.filter((p) => p.kind === 'stalls').reduce((a, p) => a.concat(this.flEdBankRects(p, z0.w, z0.l).map((r) => Object.assign({ kind: 'stalls' }, r))), []);
      parts.forEach((p) => {
        if ((p.kind !== 'feeder' && p.kind !== 'drinker') || bankWalls.indexOf(p.at) < 0) return;
        const v = p.at === 'left' || p.at === 'right', len = v ? z0.l : z0.w, half = Math.min(this.flEdHalf(ed, p.kind, len, p), p.opt && p.opt.l > 0 ? 1e9 : 30), c = this.flEdFree(p.at, ((p.pos == null ? 50 : p.pos) / 100 - 0.5) * len, len, half, z0, rows);
        if (c != null) { p.pos = Math.round(1000 * (c / len + 0.5)) / 10; return; }
        const free = ['back', 'front', 'right', 'left'].find((wl) => bankWalls.indexOf(wl) < 0); if (free) p.at = free;
      });
    }
    const fs = this.flEdFitSize(parts, ed.w, ed.l);
    this.flEdStick(parts, ed.w, ed.l, fs.w, fs.l);
    if (kind === 'stalls' && part.at === 'middle' && !this.flEdBanksOk(parts, fs.w, fs.l)) this.flEdClear(parts, parts.length - 1, fs);
    if (!this.flEdBanksOk(parts, fs.w, fs.l)) return { parts: null, w: ed.w, l: ed.l, err: 'The stalls would stand on each other' };
    return { parts: parts, w: fs.w, l: fs.l };
  },
  // a free row that would stand on another steps aside to the nearest clear floor, across its own length first; with none, the
  // pen gets wider by the row and an alley
  flEdClear(parts, i, fs) {
    const p = parts[i], o = p.opt = Object.assign({}, p.opt), v = o.side === 'left' || o.side === 'right' || !o.side, ks = v ? ['x', 'z'] : ['z', 'x'], o0 = Object.assign({}, o);
    const lim = { x: fs.w / 2, z: fs.l / 2 };
    for (let q = 0; q < 2; q++) { const k = ks[q]; for (let d = 10; d <= lim[k] * 2; d += 10) for (const sg of [1, -1]) { const t = (o0[k] || 0) + sg * d; if (Math.abs(t) > lim[k]) continue; Object.assign(o, o0, { [k]: t }); if (this.flEdBanksOk(parts, fs.w, fs.l)) { const r = this.flEdBankRect(p, fs.w, fs.l); o.x = Math.round((r.x0 + r.x1) / 2); o.z = Math.round((r.z0 + r.z1) / 2); return true; } } }
    Object.assign(o, o0); return this.flEdGrowRow(parts, i, fs);
  },
  // the pen gets wider by a free row and an alley: the row goes in where the last wall (or the row on it) stood, the rest keeps
  // its distance from the first wall
  flEdGrowRow(parts, i, fs) {
    const p = parts[i], o = p.opt, v = o.side !== 'front' && o.side !== 'back', k = v ? 'x' : 'z', S = v ? 'w' : 'l', dep = (o.single ? 1 : 2) * this.flEdSL(p) + (o.single ? 0 : 16), add = dep + FL_ALLEY, was = fs[S];
    if (was + add > FL_PENMAX) return false;
    const far = v ? 'right' : 'front', near = v ? 'left' : 'back', rd = parts.reduce((m, q) => (q.kind !== 'stalls' || q.at === 'middle' ? m : q.at === far ? Math.max(m, this.flEdSL(q) + 6) : q.at === near && this.flEdRowsOf(q) % 2 === 0 ? Math.max(m, this.flEdSL(q) + 6) : m), 0);
    const w0 = fs.w, l0 = fs.l; fs[S] = was + add; const pos0 = parts.map((q) => (q.opt && q.opt[k] != null ? q.opt[k] : null)); this.flEdStick(parts, w0, l0, fs.w, fs.l);
    parts.forEach((q, j) => { if (j !== i && pos0[j] != null && q.opt[k] === pos0[j] && (FL_LOOSE(q) || q.at === 'middle')) q.opt = Object.assign({}, q.opt, { [k]: Math.round(pos0[j] - add / 2) }); });
    parts[i].opt = Object.assign({}, parts[i].opt, { [k]: Math.round(-fs[S] / 2 + was - rd + dep / 2) });
    return this.flEdBanksOk(parts, fs.w, fs.l);
  },
  // when the pen's size changes, what stands against a wall stays against it: an area, a free row, a feeder on the floor; an
  // area from wall to wall stays from wall to wall
  flEdStick(parts, w0, l0, w1, l1, g) {
    if (w0 === w1 && l0 === l1) return parts;
    parts.forEach((p) => {
      const o = p.opt; if (!o || !(FL_LOOSE(p) || (p.at === 'middle' && o.x != null))) return;
      const n = Object.assign({}, o); if (FL_LOOSE(p) && p.kind !== 'wall') { n.w = Math.min(o.w, w0); n.l = Math.min(o.l, l0); } /* (never larger than the pen it lies in) */ const half = (k) => { if (FL_LOOSE(p)) return (k === 'x' ? n.w : n.l) / 2; if (p.kind !== 'stalls') return 30; const r = this.flEdBankRect(p, w0, l0); return k === 'x' ? (r.x1 - r.x0) / 2 : (r.z1 - r.z0) / 2; };
      [['x', 'w', w0, w1], ['z', 'l', l0, l1]].forEach((q) => {
        const k = q[0], A = q[2], B = q[3]; if (A === B) return; const h = half(k), c = o[k] || 0, lo = c - h + A / 2, hi = A / 2 - c - h, near = 14;
        if (FL_LOOSE(p) && lo <= near && hi <= near) { n[q[1]] = Math.max(40, Math.round(n[q[1]] + B - A)); n[k] = Math.round(Math.max(-(B - n[q[1]]) / 2, Math.min((B - n[q[1]]) / 2, c))); return; }
        let c1 = lo <= near && lo <= hi ? c - (B - A) / 2 : hi <= near ? c + (B - A) / 2 : c - (g || 0) * (B - A) / 2; /* (one side was pulled, g: what lies free stays where it is on the floor) */
        const m = Math.max(0, B / 2 - h); c1 = Math.max(-m, Math.min(m, c1)); n[k] = Math.round(c1);
      });
      p.opt = n;
    });
    return parts;
  },
  flEdBanksOk(parts, w, l) {
    const rects = []; parts.forEach((p) => { if (p.kind === 'stalls') this.flEdBankRects(p, w, l).forEach((r) => rects.push(Object.assign({ p: p }, r))); });
    for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) if (rects[a].p !== rects[b].p && rects[a].x0 < rects[b].x1 + 6 && rects[a].x1 > rects[b].x0 - 6 && rects[a].z0 < rects[b].z1 + 6 && rects[a].z1 > rects[b].z0 - 6) return false;
    return true;
  },
  // the pen's smallest size for what stands in it: banks across need a depth and an alley, a crate its width and length
  // w, l: the size a pen takes when it follows its parts, with room to walk. mw, ml: the least the parts stand in; a pen the
  // farmer made that small stays that small
  flEdNeed(parts) {
    const a = this.flEdNeedOf(parts, false), b = this.flEdNeedOf(parts, true); return { w: a.w, l: a.l, mw: Math.min(a.w, b.w), ml: Math.min(a.l, b.l) };
  },
  flEdNeedOf(parts, least) {
    let w = 50, l = 80; const E = least ? 0 : 12, A2 = least ? 60 : 170, A1 = least ? 0 : 70;
    // the rows across the pen (they run along its length) and the ones on its ends (they run along its width); facing rows keep an
    // alley their open rear gates do not fill; a row along a wall that a bank across also stands on runs past it
    const banks = parts.filter((p) => p.kind === 'stalls'), wl = banks.filter((p) => p.at !== 'middle'), dep = (p) => { const k = this.flEdRowsOf(p); return k * this.flEdSL(p) + (least ? 0 : 3) + PEN_KIT.BANK_BB * Math.floor((k - 1) / 2); };
    const need1 = (a, b) => { const on = [a, b].map((k) => wl.filter((p) => p.at === k)).filter((k) => k.length), top = (f) => on.reduce((m, k) => m + Math.max.apply(null, k.map(f)), 0), d = top(dep), al = top((p) => (this.flEdRowsOf(p) > 1 ? Math.ceil(this.flEdRowsOf(p) / 2) : 0)); return { on: on, d: d, s: on.length ? d + (al ? al * A2 + (this.flEdRowsOf(on[0][0]) % 2 === 0 ? 3 : 0) : on.length > 1 ? A2 : A1) : 0 }; }, run = (k) => k.reduce((m, p) => m + (p.n || 1) * this.flEdSW(p) + 6, -6);
    const X = need1('left', 'right'), Z = need1('back', 'front'); w = Math.max(w, X.s); l = Math.max(l, Z.s);
    // (rows on neighbouring walls that both run into their corner need the depth of the other; the least size leaves that to the farmer)
    X.on.forEach((k) => { l = Math.max(l, run(k) + E + (least ? 0 : Z.d)); }); Z.on.forEach((k) => { w = Math.max(w, run(k) + E + (least ? 0 : X.d)); });
    banks.forEach((p) => { if (p.at !== 'middle') return; const o = p.opt || {}, v = o.side !== 'front' && o.side !== 'back', al = (p.n || 1) * this.flEdSW(p) + E, ac = o.single ? this.flEdSL(p) + A1 : 2 * this.flEdSL(p) + 16 + (least ? 0 : 120); if (v) { w = Math.max(w, ac); l = Math.max(l, al); } else { w = Math.max(w, al); l = Math.max(l, ac); } });
    const cr = parts.find((p) => p.kind === 'crate');
    if (cr) {
      const o = cr.opt || {}, cw = o.w > 0 ? o.w : 60, cl = o.l > 0 ? o.l : 210, sk = (cr.turn || 0) % 90 !== 0, x = (cr.turn || 0) % 180 === 90;
      const a = least ? (o.twin ? 2 * cw + 60 : sk ? 150 : cw + 20) : (o.twin ? 300 : (sk ? 230 : 160) + Math.max(0, cw - 60)), b = least ? (o.twin ? cl : sk ? 170 : cl) : (o.twin ? 220 : Math.max(220, cl + 10));
      w = Math.max(w, x ? b : a); l = Math.max(l, x ? a : b);
    }
    return { w: Math.min(FL_PENMAX, w), l: Math.min(FL_PENMAX, l) };
  },
  // a size of the pen a row of stalls runs along follows the stalls (never set by hand): w for rows on the back or front wall,
  // l for rows on a side wall or in the middle
  flEdFitAx(parts) { const b = parts.filter((p) => p.kind === 'stalls'); return { w: b.some((p) => p.at === 'back' || p.at === 'front'), l: b.some((p) => p.at === 'left' || p.at === 'right') }; },
  // (a pen longer than its stalls keeps its size: a row of stalls in a big pen is a part of it, and the pen only grows when they no longer fit)
  flEdTight(ed) { const fx = this.flEdFitAx(ed.parts), nd = this.flEdNeed(ed.parts); if (this.flEdKind(ed) === 'stall') return { w: true, l: true }; return { w: fx.w && Math.abs(ed.w - nd.w) <= 1, l: fx.l && Math.abs(ed.l - nd.l) <= 1 }; },
  // (a pen that only grew because a part did not fit goes back to the size it had when the part gets smaller: ed.auto holds that size)
  flEdFitSize(parts, w, l) {
    const nd = this.flEdNeed(parts), fx = this.flEdFitAx(parts), ed = this.FL && this.FL.ed, t = ed ? this.flEdTight(ed) : { w: true, l: true }, au = (ed && ed.auto) || {};
    const f = (k, v) => { const own = au[k] != null && v === ed[k], b = own ? au[k] : v; if (fx[k] && t[k] && !own) return nd[k]; return b >= nd['m' + k] - 4 ? b : nd[k]; };
    return { w: f('w', w), l: f('l', l) };
  },
  flEdAutoOf(ed, parts, w, l) { const nd = this.flEdNeed(parts), fx = this.flEdFitAx(ed.parts), t = this.flEdTight(ed), au = ed.auto || {}, o = {}; [['w', w], ['l', l]].forEach((q) => { const k = q[0], own = au[k] != null, b = own ? au[k] : ed[k]; if (q[1] > b && q[1] === nd[k] && (own || !(fx[k] && t[k]))) o[k] = b; }); return o; },
  // the floor each row of a bank covers, and the floor the whole bank covers (cm, from the pen's middle)
  flEdBankRects(p, W, L) { return PEN_KIT.bankRows(PEN_KIT.bankOf(p, 0), W, L).map((r) => { const a = r.n * r.SW / 2, b = r.SL / 2; return r.v ? { x0: r.x - b, x1: r.x + b, z0: r.z - a, z1: r.z + a, v: true } : { x0: r.x - a, x1: r.x + a, z0: r.z - b, z1: r.z + b, v: false }; }); },
  flEdBankRect(p, W, L) { return this.flEdBankRects(p, W, L).reduce((q, r) => ({ x0: Math.min(q.x0, r.x0), x1: Math.max(q.x1, r.x1), z0: Math.min(q.z0, r.z0), z1: Math.max(q.z1, r.z1), v: r.v })); },
  flEdDefaults(ed, kind) {
    const base = this.flEdBaseSpec(ed), fe = (base.feeders || []).find((f) => ['trough', 'dry', 'wetdry', 'liquid'].indexOf(f.type) >= 0), dr = (base.drinkers || []).find((d) => ['swing', 'infeed'].indexOf(d.type) < 0);
    if (kind === 'feeder') return { opt: { type: fe ? fe.type : 'trough', n: 1 } };
    if (kind === 'drinker') return { opt: { type: dr ? dr.type : (base.kind === 'farrow' || base.kind === 'stall' ? 'nipple' : 'bowl'), n: 1 } };
    if (kind === 'crate') return { opt: { swing: false, open: false } };
    if (kind === 'stalls') return { opt: { lock: false } };
    // (a stretch of floor: solid in a slatted pen, else bedding; a fence round it is one press away)
    if (kind === 'area') { const fl = (ed.floor && ed.floor.kind) || base.floor || 'slats'; return { opt: { w: Math.round(Math.min(300, ed.w * 0.5) / 10) * 10, l: Math.round(Math.min(200, ed.l * 0.5) / 10) * 10, x: 0, z: 0, fence: 'none', floor: ['slats', 'part', 'mesh'].indexOf(fl) >= 0 ? 'solid' : 'bed' } }; }
    if (kind === 'thing') return { opt: { w: Math.min(100, ed.w - 6), l: Math.min(60, ed.l - 6), h: 80, x: 0, z: 0 } };
    if (kind === 'wall') return { opt: { w: Math.round(Math.min(200, ed.w * 0.6) / 10) * 10, l: 5, x: 0, z: 0 } };
    return {};
  },
  // ----- a part's size: the rows of its card, each in cm, held between what the model can draw and what the pen holds -----
  // { k, label, min, max, v } ; v is the part's own size, or the size the model draws it at when it has none of its own
  flEdSizes(ed, i) {
    const p = ed.parts[i]; if (!p) return [];
    const rows = this.flEdSizes0(ed, i), o = p.opt || {}; // what stands free can also stand slanted
    return p.kind === 'wall' || p.kind === 'thing' || ((p.kind === 'feeder' || p.kind === 'gate' || o.type === 'tank') && p.at === 'middle' && o.x != null) ? rows.concat([{ k: 'slant', label: 'Slant, °', min: -89, max: 89, v: o.slant || 0 }]) : rows;
  },
  flEdSizes0(ed, i) {
    const p = ed.parts[i]; if (!p) return [];
    const o = p.opt || {}, kind = this.flEdKind(ed), W = ed.w, L = ed.l, wh = ed.wallH || this.flEdBaseSpec(ed).wallH || 100;
    const row = (k, label, mn, mx, def) => { mn = Math.round(mn); mx = Math.max(mn, Math.round(mx)); return { k: k, label: label, min: mn, max: mx, v: Math.max(mn, Math.min(mx, Math.round(o[k] > 0 ? o[k] : def))) }; };
    const wallLen = p.at === 'left' || p.at === 'right' ? L : p.at === 'middle' ? W * 0.8 : W;
    if (p.kind === 'stalls') return [row('w', 'Stall width, cm', 35, 120, FL_SW), row('l', 'Stall length, cm', 40, 300, FL_SL)].concat(p.at === 'middle' && !o.single ? [row('gap', 'Between the rows, cm', 10, 400, 16)] : []).concat([row('h', 'Height, cm', 60, 150, 100)]);
    if (p.kind === 'crate') return o.twin ? [] : [row('w', 'Width, cm', 50, Math.max(70, Math.min(100, W - 40)), 60), row('l', 'Length, cm', 180, Math.min(280, Math.max(210, (p.turn || 0) % 180 === 90 ? W : (p.turn || 0) % 90 ? Math.max(W, L) : L)), 210), row('h', 'Height, cm', 80, 120, 100), Object.assign(row('turn', 'Turned, °', 0, 359, 0), { v: p.turn || 0 })];
    if (p.kind === 'feeder') {
      const t = o.type || 'trough'; if (kind === 'stall') return []; // a stall's own trough is the stall's
      if (this.flEdHead(ed, p)) return t === 'trough' ? [row('l', 'Length, cm', 24, 100, 46), row('w', 'Width, cm', 20, 60, 30)] : [];
      const side = p.at === 'left' || p.at === 'right', cap = side && (t === 'trough' || t === 'liquid') ? (kind === 'farrow' ? 80 : 110) : 0;
      let dl;
      const tr = this.flEdTrough(ed, p, wallLen); // (stops at the gate, as it is drawn)
      if (tr) dl = Math.round(tr.w);
      else if (t === 'trough') dl = Math.max(34, Math.min(cap || 240, wallLen * 0.72));
      else if (t === 'liquid') dl = cap ? Math.max(34, Math.min(cap, wallLen * 0.72)) : Math.max(60, wallLen - 10);
      else if (t === 'spaces') dl = Math.min(wallLen - 10, 6 * 46);
      else if (t === 'dry') dl = Math.min(56, Math.max(40, Math.min(wallLen * 0.5, 70)));
      else if (t === 'wetdry') { const dbl = (p.at === 'middle' && !o.one) || (o.shared && p.at !== 'middle'); return [row('l', 'Across, cm', 30, 140, 70), row('w', 'Depth, cm', 30, 240, (o.l > 0 ? o.l : 70) / 70 * (dbl ? 152 : 76))]; }
      else if (t === 'esf') return [row('l', 'Length, cm', 180, 450, 250), row('w', 'Width, cm', 45, 120, 60)];
      else if (t === 'tube') return [row('l', 'Across, cm', 30, 200, 60), row('h', 'Height, cm', 40, 200, 90)];
      else return [];
      const rows = [row('l', 'Length, cm', 24, wallLen - 4, dl)];
      if (t === 'liquid') rows.push(row('w', 'Width, cm', 15, 100, 28));
      if (t === 'trough') rows.push(row('w', 'Width, cm', 20, 100, 30), row('h', 'Height, cm', 10, 40, 17));
      if (t === 'dry') rows.push(row('w', 'Width, cm', 20, 200, (p.at === 'middle' && !o.one) || (o.shared && p.at !== 'middle') ? 76 : 40), row('h', 'Height, cm', 40, 200, Math.max(66, Math.min(92, wh + 10))));
      return rows;
    }
    if (p.kind === 'drinker') {
      const t = o.type || ''; if (t === 'infeed') return [];
      if (t === 'tank') return [row('l', 'Length, cm', 30, Math.min(400, (p.at === 'left' || p.at === 'right' ? L : p.at === 'middle' ? Math.max(W, L) : W) - 6), 100), row('w', 'Width, cm', 20, 120, 35), row('h', 'Height, cm', 12, 80, 30)];
      const crateHead = kind !== 'stall' && this.flEdHead(ed, p);
      return [row('h', 'Height, cm', 15, 110, kind === 'stall' ? 46 : crateHead ? (t === 'bowl' ? 52 : 46) : Math.max(26, Math.min(55, wh * 0.45)))];
    }
    if (p.kind === 'lamp') return [row('h', 'Height, cm', 30, 150, 84)];
    if (p.kind === 'mat') {
      if (p.at === 'middle') return [row('w', 'Width, cm', 24, W - 6, 50), row('l', 'Length, cm', 30, L - 6, 120)];
      const cr = ed.parts.find((q) => q.kind === 'crate' && !((q.turn || 0) % 180) && !(q.opt && q.opt.twin)), sd = p.at[1] === 'l' ? -1 : 1;
      let mx = W / 2 - 6, dw = 50;
      if (cr) { const cw = Math.max(25, Math.min(50, ((cr.opt && cr.opt.w) || 60) / 2)), cx = this.flEdCrateAt(ed, cr).x, free = sd > 0 ? W / 2 - 3 - (cx + cw + 6) : (cx - cw - 6) + W / 2 - 3; mx = Math.max(24, free - 5); dw = Math.max(24, Math.min(50, free - 5)); }
      return [row('w', 'Width, cm', 24, mx, dw), row('l', 'Length, cm', 30, L - 20, Math.min(120, L - 20))];
    }
    if (p.kind === 'box') {
      const bd = this.flEdBoxDims(ed, p) || {}, tri = o.shape === 'tri', free = !ed.parts.some((q) => q.kind === 'crate') && kind === 'farrow';
      return [{ k: 'bw', label: tri ? 'Along the end, cm' : 'Width, cm', min: 30, max: Math.max(30, bd.mxW || 30), v: Math.round(bd.bw || 30) }, { k: 'bl', label: tri ? 'Along the side, cm' : 'Length, cm', min: 30, max: Math.max(30, bd.mxL || 30), v: Math.round(bd.bl || 30) }, row('h', 'Height, cm', 30, 80, free ? 46 : 44)];
    }
    if (p.kind === 'area') { const n = o.n || 1, ax = this.flAreaAx(o); return [row('w', 'Width, m', 40, W - 6, 300), row('l', 'Length, m', 40, L - 6, 200)].map((r) => { if (n > 1 && r.k === ax) { r.v = Math.round(r.v / n); r.max = Math.max(40, Math.floor(r.max / n)); } return Object.assign(r, { m: true }); }).concat(o.floor === 'out' ? [] : [row('up', 'Raised, cm', 0, 220, 0)]).concat(o.cover ? [row('ch', 'Cover height, cm', 30, 220, Math.min(110, wh))] : []); }
    const an = (o.slant || 0) * Math.PI / 180, lim = (k) => { const S = k === 'w' ? W : L, T = k === 'w' ? L : W; return o.slant ? Math.min((S - 6) / Math.max(0.01, Math.cos(an)), (T - 6) / Math.max(0.01, Math.abs(Math.sin(an)))) : S - 6; };
    if (p.kind === 'thing') return [row('w', 'Width, cm', 5, lim('w'), 100), row('l', 'Length, cm', 5, lim('l'), 60), row('h', 'Height, cm', 2, 250, PEN_KIT.THING_H[o.shape || 'box']), row('up', 'Off the floor, cm', 0, 220, 0)];
    if (p.kind === 'wall') { const k = o.w > o.l ? 'w' : 'l'; return [Object.assign(row(k, 'Length, m', 30, lim(k), 200), { m: true }), row('h', 'Height, cm', 10, 250, Math.min(100, wh))]; }
    if (p.kind === 'gate') { const pop = o.kind === 'pop', run = o.side !== 'left' && o.side !== 'right', mx = p.at === 'middle' ? (o.slant ? Math.hypot(W, L) : run ? W : L) - 8 : wallLen; return [row('w', 'Width, cm', pop ? 25 : 40, mx, pop ? 45 : p.at === 'middle' ? 80 : Math.min(90, wallLen * 0.55))].concat(o.kind === 'open' ? [] : [row('h', 'Height, cm', pop ? 30 : 40, 200, pop ? 60 : Math.max(40, Math.min(200, wh - 6)))]); }
    return [];
  },
  // set one size of the picked part (held to its limits; the pen re-fits a row of stalls)
  // ----- where a part stands, in numbers: from the left and from the back of the pen to its near edge (a drinker and a lamp: to
  // their middle). A part in a wall has the one number along that wall -----
  flEdSpan(ed, p) {
    const o = p.opt || {}, W = ed.w, L = ed.l, r = (x, z, a, b) => ({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2 });
    if (this.flEdKind(ed) === 'stall') return null;
    if (FL_LOOSE(p)) { const b = o.slant ? PEN_KIT.slantBox(o.w, o.l, o.slant) : o; return r(o.x || 0, o.z || 0, b.w, b.l); }
    if (p.kind === 'crate') { if (o.twin) return null; const c = this.flEdCrateAt(ed, p); if ((p.turn || 0) % 90) return Object.assign(r(c.x, c.z, 0, 0), { mid: 60 }); const cr = (p.turn || 0) % 180 === 90, w = o.w > 0 ? o.w : 60; const l = o.l > 0 ? Math.max(180, Math.min(280, o.l)) : 210; return Object.assign(cr ? r(c.x, c.z, l, w) : r(c.x, c.z, w, l), this.flEdCrateRoom(ed, p) < 10 ? { only: cr ? 'z' : 'x' } : {}); }
    if (p.kind === 'stalls') { const b = this.flEdBankRect(p, W, L); return Object.assign({}, b, p.at === 'middle' ? {} : { only: p.at === 'left' || p.at === 'right' ? 'z' : 'x' }); }
    if (p.at === 'middle') {
      if (o.x == null) return null; const v = o.side !== 'left' && o.side !== 'right';
      if (p.kind === 'mat') return r(o.x, o.z || 0, o.w > 0 ? o.w : 50, o.l > 0 ? o.l : 120);
      if (p.kind === 'drinker' && o.type === 'tank') { const a = (o.n || 1) * ((o.l || 100) + 20) - 20, b = o.w || 35; return v ? r(o.x, o.z || 0, a, b) : r(o.x, o.z || 0, b, a); }
      if (p.kind === 'lamp' || p.kind === 'drinker') return r(o.x, o.z || 0, 0, 0);
      if (p.kind === 'gate') { const g = o.w > 0 ? o.w : o.kind === 'pop' ? 45 : 80; return v ? r(o.x, o.z || 0, g, 0) : r(o.x, o.z || 0, 0, g); }
      if (p.kind !== 'feeder') return null;
      const t = o.type || 'trough', b = this.flEdFreeRect(p), a = v ? b.x1 - b.x0 : b.z1 - b.z0, d = t === 'esf' ? o.l || 250 : t === 'wetdry' ? (o.w > 0 ? o.w : (o.l > 0 ? o.l : 70) / 70 * (o.one ? 76 : 152)) : t === 'dry' ? (o.w > 0 ? o.w : o.one ? 40 : 76) : t === 'tube' ? a : t === 'drop' ? 60 : o.w > 0 ? o.w : t === 'spaces' ? 32 : t === 'liquid' ? 28 : 30;
      if (t === 'esf') return this.flEdStationRect(o);
      return v ? r(o.x, o.z || 0, a, d) : r(o.x, o.z || 0, d, a);
    }
    if (FL_AT[p.at] && FL_OPP[p.at] && (p.kind === 'gate' || ((p.kind === 'feeder' || p.kind === 'drinker') && !this.flEdHead(ed, p))) && !(p.kind === 'drinker' && o.type === 'infeed') && !(o.n > 1 && p.pos == null)) {
      const v = p.at === 'left' || p.at === 'right', len = v ? L : W, h = p.kind === 'drinker' ? (o.type === 'tank' ? (o.l || 100) / 2 : 0) : this.flEdHalf(ed, p.kind, len, p), use = p.kind === 'gate' ? Math.max(10, len - 2 * (h + 6)) : len, tr = this.flEdTrough(ed, p, len), c = tr ? tr.s : ((p.pos == null ? 50 : p.pos) / 100 - 0.5) * use;
      return Object.assign(v ? r(0, c, 0, 2 * h) : r(c, 0, 2 * h, 0), { only: v ? 'z' : 'x', use: use });
    }
    return null;
  },
  flEdPlaceRows(ed, i) {
    const p = ed.parts[i], b = p && this.flEdSpan(ed, p); if (!b) return [];
    const row = (k, label, S, lo, hi) => ({ k: k, label: b.mid ? 'Middle ' + label[0].toLowerCase() + label.slice(1) : label, m: true, min: b.mid || 0, max: Math.max(0, Math.round(S - (hi - lo)) - (b.mid || 0)), v: Math.max(0, Math.round(lo + S / 2)) });
    return [b.only !== 'z' ? row('px', 'From the left, m', ed.w, b.x0, b.x1) : null, b.only !== 'x' ? row('pz', 'From the back, m', ed.l, b.z0, b.z1) : null].filter(Boolean);
  },
  flEdPartAt(k, v) {
    const ed = this.FL.ed, i = ed.sel, p = ed.parts[i], r = p && this.flEdPlaceRows(ed, i).find((q) => q.k === k); if (!r) return;
    const want = Math.round(v), nv = Math.max(r.min, Math.min(r.max, want)); if (nv < want) this.flEdMsg('The pen ends there'); if (nv === r.v) { this.flEdBump(); return; }
    const parts = ed.parts.map((q) => Object.assign({}, q)), q = parts[i], b = this.flEdSpan(ed, p), x = k === 'px', S = x ? ed.w : ed.l, half = p.kind === 'feeder' && p.at === 'middle' ? (x ? (p.opt.x || 0) - b.x0 : (p.opt.z || 0) - b.z0) : (x ? b.x1 - b.x0 : b.z1 - b.z0) / 2, c = nv + half - S / 2, r2 = (t) => Math.round(t * 100) / 100;
    if (p.kind === 'crate') { const at = this.flEdCrateAt(ed, p), n = { x: Math.round(at.x), z: Math.round(at.z), [x ? 'x' : 'z']: Math.round(c) }, u = (p.turn || 0) % 180 === 90 ? n.z : n.x; q.opt = Object.assign({}, p.opt, n); q.at = u < -8 ? 'left' : u > 8 ? 'right' : 'center'; }
    else if (FL_LOOSE(p) || p.at === 'middle') q.opt = Object.assign({}, p.opt, { [x ? 'x' : 'z']: Math.round(c) });
    else if (p.kind === 'stalls') { const av = S - (p.n || 1) * this.flEdSW(p) - 12; if (av <= 0) return; q.pos = r2(Math.max(0, Math.min(100, 50 + (p.at === 'front' || p.at === 'left' ? -1 : 1) * 100 * c / av))); }
    else q.pos = r2(Math.max(0, Math.min(100, 50 + 100 * c / b.use)));
    if (p.kind === 'stalls' && !this.flEdBanksOk(parts, ed.w, ed.l)) { this.flEdMsg('The stalls would stand on each other'); return; }
    this.flEdCommit(parts, ed.w, ed.l, i);
  },
  flEdPartSize(k, v) {
    if (k === 'px' || k === 'pz') return this.flEdPartAt(k, v);
    const ed = this.FL.ed, i = ed.sel, p = ed.parts[i]; if (!p) return;
    const r = this.flEdSizes(ed, i).find((q) => q.k === k); if (!r) return;
    const want = Math.round(v), nv = Math.max(r.min, Math.min(r.max, want)), sz = (c) => (r.m ? +(c / 100).toFixed(2) + ' m' : c + ' cm');
    if (k === 'slant' || (nv < want && want - nv <= 10 && r.max !== r.min)) ; else if (nv < want) this.flEdMsg(r.max === r.min ? 'It is as big as it can be here' : 'There is room for ' + sz(r.max) + ' here'); else if (nv > want) this.flEdMsg('At least ' + sz(r.min));
    if (nv === r.v) { this.flEdBump(); return; }
    const parts = ed.parts.map((q) => Object.assign({}, q)), tv = p.kind === 'area' && (p.opt.n || 1) > 1 && k === this.flAreaAx(p.opt) ? nv * p.opt.n : nv; parts[i].opt = Object.assign({}, p.opt || {}, { [k]: tv });
    if (p.kind === 'area') ed.typed = { i: i, k: k, v: tv };
    if ((k === 'up' || k === 'slant') && !tv) delete parts[i].opt[k];
    if (k === 'turn') { const q = parts[i], from = this.flEdHeadAt(ed.parts); delete q.opt.turn; if (nv) q.turn = nv; else delete q.turn; this.flEdHeadGo(parts, from); const f2 = this.flEdFitSize(parts, ed.w, ed.l); this.flEdCommit(parts, f2.w, f2.l, i); return; }
    // a row or a gate that gets wider keeps its middle where it is
    if (k === 'w' && p.kind === 'stalls') this.flEdRowPos(p, parts[i], ed.w, ed.l);
    if (k === 'w' && p.kind === 'gate' && p.at !== 'middle') { const len = p.at === 'left' || p.at === 'right' ? ed.l : ed.w, c = ((p.pos == null ? 50 : p.pos) - 50) / 100 * Math.max(0, len - r.v - 12); parts[i].pos = this.flEdAlong(p.at, c, len, 'gate', Object.assign({}, ed, { parts: parts }), i); }
    if (FL_LOOSE(p) && k !== 'h' && k !== 'up' && k !== 'ch' && k !== 'slant') this.flAreaGrow(parts[i].opt, k, p.opt[k], tv);
    let W0 = ed.w, L0 = ed.l;
    // rows of longer stalls keep their alley: the pen follows
    if (p.kind === 'stalls' && k === 'l' && p.at !== 'middle' && this.flEdRowsOf(p) > 1) { const v = p.at === 'left' || p.at === 'right', S = v ? W0 : L0, n = this.flEdRowsOf(p), al = PEN_KIT.bankAlley(n, S, this.flEdSL(p)), s1 = PEN_KIT.bankAcross(n, nv, al); if (v) W0 = Math.min(FL_PENMAX, s1); else L0 = Math.min(FL_PENMAX, s1); }
    const fs = this.flEdFitSize(parts, W0, L0); this.flEdStick(parts, ed.w, ed.l, fs.w, fs.l);
    if (!this.flEdBanksOk(parts, fs.w, fs.l)) { this.flEdMsg('The stalls would stand on each other'); return; }
    this.flEdCommit(parts, fs.w, fs.l, i);
  },
  // an area with bays: the way its bays follow each other (w: across the pen, l: along it)
  flAreaAx(o) { if (o.along) return o.along === 'x' ? 'w' : 'l'; const sd = o.side || 'front'; return (o.fence === 'open' ? sd === 'front' || sd === 'back' : o.w >= o.l) ? 'w' : 'l'; },
  // an area with one side open: that side is never the one against the wall of the pen
  flAreaIn(o, W, L) {
    if (o.fence !== 'open') return o; const sd = o.side || 'front', gap = (q) => (q === 'left' ? W / 2 + (o.x || 0) - o.w / 2 : q === 'right' ? W / 2 - (o.x || 0) - o.w / 2 : q === 'back' ? L / 2 + (o.z || 0) - o.l / 2 : L / 2 - (o.z || 0) - o.l / 2);
    if (gap(sd) <= 14 && gap(FL_OPP[sd]) > 60) o.side = FL_OPP[sd]; return o;
  },
  // an area grows away from the wall it stands against; one out on the floor keeps its left and back edge, the two its place is counted from
  flAreaGrow(a, k, was, nv) { const ed = this.FL.ed, c = k === 'w' ? 'x' : 'z', S = k === 'w' ? ed.w : ed.l, v0 = a[c] || 0, lo = v0 - was / 2 + S / 2, hi = S / 2 - v0 - was / 2; a[c] = Math.round(lo <= hi || hi > 14 ? v0 - was / 2 + nv / 2 : v0 + was / 2 - nv / 2); a[c] = Math.max(-(S - nv) / 2, Math.min((S - nv) / 2, a[c])); },
  // one more bay makes the row longer: the size of a bay stays, for as long as the pen has room
  flAreaBays(i, n) {
    const ed = this.FL.ed, p = ed.parts[i], o0 = p.opt || {}, was = Math.max(1, o0.n || 1), nn = Math.max(1, Math.min(60, n)); if (nn === was) return;
    const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[i].opt = Object.assign({}, o0), ax = this.flAreaAx(o0), S = (ax === 'w' ? ed.w : ed.l) - 6, one = Math.min(o0[ax], S) / was, own = was === 1 && ed.typed && ed.typed.i === i && ed.typed.k === ax && ed.typed.v === o0[ax], tot = own ? o0[ax] : Math.round(Math.min(S, one * nn)); /* (a length that was typed is divided into bays) */
    if (nn > 1) o.along = ax === 'w' ? 'x' : 'z'; else delete o.along;
    o.n = nn; o[ax] = tot; this.flAreaGrow(o, ax, Math.min(o0[ax], S), tot);
    if (!own && one * nn > S + 1) this.flEdMsg('The bays fill the pen');
    this.flEdCommit(parts, ed.w, ed.l, i);
  },
  // ======================= dragging a part on (from the tray) or round (a placed one) =======================
  // the picked part (a new one is picked where it lands) is what a drag moves, also where another part as big or bigger lies on the
  // same spot; a press without a drag still picks what is on top
  flEdHeld(cx, cy, top) {
    const ed = this.FL.ed, i = ed.sel, E = this.flE; if (i == null || i === top || !ed.parts[i] || !E || !E.pen) return -1;
    const T = this.T, o = this.flEdObj(i), t = this.flEdObj(top); if (!o || !t) return -1; E.group.updateMatrixWorld(true);
    const big = (q) => { const b = new T.Box3().setFromObject(q); return b.isEmpty() ? { a: 0, b: b } : { a: Math.max(0.3, b.max.x - b.min.x) * Math.max(0.3, b.max.z - b.min.z), b: b }; }, m = big(o), n = big(t);
    if (!m.a || m.a > n.a * 1.2) return -1;
    const c = this.renderer.domElement, r = c.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    if (rc.intersectObject(o, true).length) return i;
    const pt = FL_LOOSE(ed.parts[i]) && ed.parts[i].kind !== 'wall' ? this.flEdPt(cx, cy) : null, g = E.group.position;
    return pt && pt.x >= (m.b.min.x - g.x) * 100 && pt.x <= (m.b.max.x - g.x) * 100 && pt.z >= (m.b.min.z - g.z) * 100 && pt.z <= (m.b.max.z - g.z) * 100 ? i : -1;
  },
  flEdDragStart(e, kind, idx) {
    const F = this.FL, ed = F.ed; if (!ed || e.button !== 0) return;
    const top = idx, held = idx != null && idx >= 0 ? this.flEdHeld(e.clientX, e.clientY, idx) : -1; if (held >= 0) { idx = held; kind = ed.parts[held].kind; }
    const pr = idx != null && idx >= 0 ? ed.parts[idx] : null;
    ed.drag = { kind: kind, idx: pr ? idx : -1, top: top, from: pr ? 'move' : 'tray', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, snap: null, key: '', parts: null, w: 0, l: 0 };
    e.preventDefault(); this.flFinger(e);
    // (the right button pressed while it is dragged puts it back, as Esc does)
    const mv = (ev) => { if (!(ev.buttons & 2)) this.flEdDragMove(ev); else if (this.FL.ed && this.FL.ed.drag) this.flEdEsc(); }, off = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', gone, true); }, up = (ev) => { off(); this.flEdDragEnd(ev); }, gone = () => { off(); if (this.FL.ed && this.FL.ed.drag) this.flEdEsc(); };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', gone, true);
  },
  flEdGhostEl() {
    let g = this.flGhost; if (g && g.isConnected) return g;
    g = document.createElement('div'); g.setAttribute('data-edghost', '1'); g.style.cssText = 'position:absolute; left:0; top:0; z-index:33; pointer-events:none; display:none; padding:6px 14px 6px 8px; background:#fff; border-radius:12px; box-shadow:0 8px 22px rgba(17,21,17,.25); align-items:center; gap:8px; font:500 13px/16px Geist, system-ui, sans-serif; color:#20291F; white-space:nowrap';
    this.ovEl.appendChild(g); this.flGhost = g; return g;
  },
  flEdGhostShow(d, x, y) {
    const g = this.flEdGhostEl(), p = FL_PARTS.find((q) => q.k === d.kind), b = this.ovEl.getBoundingClientRect();
    const rep = '';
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
    if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 5) { d.on = true; this.flEdSpotsMake(d.kind); if (d.from === 'move') { d.sel0 = ed.sel === d.idx ? ed.sel : null; ed.sel = null; } if (this.flEdGhTplMake) this.flEdGhTplMake(d); this.flEdBump(); }
    if (!d.on) return;
    this.flEdDragAt(d.x, d.y);
    if (this.flEdGhGoal) this.flEdGhGoal(d, d.x, d.y);
    this.flEdGhostShow(d, d.x, d.y);
  },
  // the part's place for the pointer; the pen shows it there (provisionally)
  flEdDragAt(x, y) {
    const F = this.FL, ed = F.ed, d = ed.drag; if (!d) return;
    // anywhere between the tray and the card
    const c = this.renderer.domElement.getBoundingClientRect(), inFree = x - c.left > 6 && x - c.left < this.W - 366 && y > 80;
    if (d.wait) { if (!inFree) return; d.wait = false; }
    const pt = inFree ? this.flEdPt(x, y) : null;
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
    if (!d.on) { // pressed on a placed part and let go: pick it; on a part of the tray: it is in the hand, the next click puts it down
      if (d.from === 'move') this.flEdSelect(d.top); else if (!d.carry) { this.flEdCarry(d); return; }
      this.flEdBump(); return;
    }
    if (!d.snap || !d.parts) { this.flEdMsg(d.why || (d.from === 'tray' ? 'Drop it on the pen' : 'Dropped off the pen: it stays where it was')); ed.key = ''; this.flE.key = ''; this.flEdBuild(); this.flEdBump(); return; }
    this.flEdCommit(d.cparts || d.parts, d.w || ed.w, d.l || ed.l, d.from === 'move' ? this.flEdIndexAfter(d) : null);
  },
  flEdCarry(d) {
    const ed = this.FL.ed; ed.drag = d; d.carry = true; d.on = true; this.flEdSpotsMake(d.kind); if (this.flEdGhTplMake) this.flEdGhTplMake(d); this.flEdBump();
    // it shows in the pen at once, in the middle, until the pointer gets there
    { const E = this.flE, c = this.renderer.domElement.getBoundingClientRect(), q = E && this.flS(new this.T.Vector3(E.group.position.x, 0.06, E.group.position.z)); if (q) { this.flEdDragAt(c.left + q.x, c.top + q.y); d.wait = true; } this.flEdGhostShow(d, d.x0, d.y0); }
    const live = () => this.FL && this.FL.ed && this.FL.ed.drag === d, off = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerdown', dn, true); };
    const mv = (ev) => { if (!live()) { off(); return; } this.flEdDragMove(ev); };
    const dn = (ev) => {
      // (a right click does not place it, it puts it back: flLetGo)
      if (!live()) { off(); return; } if (ev.button !== 0 || ev.ctrlKey) return; off();
      if (ev.target !== this.renderer.domElement) { // a click on a card, a bar or the tray lets go of it
        const t = ev.target.closest && ev.target.closest('[data-edpart]'); this.flEdSpotsClear(); if (this.flGhost) this.flGhost.style.display = 'none'; ed.drag = null; this.flE.key = ''; this.flEdBuild(); this.flEdBump();
        if (t && t.getAttribute('data-edpart') === d.kind) { ev.preventDefault(); ev.stopPropagation(); } return;
      }
      ev.preventDefault(); ev.stopPropagation(); this.flEdDragMove(ev); this.flEdDragEnd(ev);
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerdown', dn, true);
  },
  // where the dragged part ends up in the new list (the last: placed parts are appended)
  flEdIndexAfter(d) { return d.parts.length - 1; },
  // stalls that come to stand in front of a gate: the gate steps aside, to the nearest place where it opens on the pen's floor (it stays when there is none)
  flEdGateOut(was, parts, w0, l0, w, l) {
    const banks = (ps, W, L) => ps.filter((p) => p.kind === 'stalls').reduce((a, p) => a.concat(this.flEdBankRects(p, W, L)), []), at = (p, W, L) => { const len = p.at === 'left' || p.at === 'right' ? L : W, half = this.flEdHalf({ w: W, l: L, parts: parts }, 'gate', len, p); return { len: len, half: half, c: ((p.pos == null ? 50 : p.pos) - 50) / 100 * Math.max(0, len - half * 2 - 12) }; };
    const free = (p, ps, W, L, more) => { const q = at(p, W, L); return { q: q, c: this.flEdFree(p.at, q.c, q.len, q.half, { w: W, l: L }, banks(ps, W, L).concat(more || [])) }; }, shut = (f) => f.c == null || Math.abs(f.c - f.q.c) > 10;
    const same = w === w0 && l === l0 && JSON.stringify(banks(was, w0, l0)) === JSON.stringify(banks(parts, w, l));
    parts.forEach((p, i) => {
      if (p.kind !== 'gate' || FL_WALL_CW.indexOf(p.at) < 0) return; const o = was.find((x) => x.uid != null && x.uid === p.uid);
      // (only when the stalls or the pen's size changed: a gate the farmer puts behind stalls stays there)
      if (!o || o.at !== p.at || same) return; const G = this.FL.ed.gateWas || (this.FL.ed.gateWas = {}), g = p.uid != null && G[p.uid], now = p.pos;
      if (g && g.to === p.pos) p.pos = g.from; /* (it steps back when its own place is free again) */ else if (g) delete G[p.uid];
      const home = p.pos; if (!shut(free(p, parts, w, l))) { if (g) delete G[p.uid]; return; }
      const more = parts.filter((x, k) => k !== i && x.at === p.at && (x.kind === 'feeder' || x.kind === 'drinker' || x.kind === 'gate')).map((x) => { const len = at(p, w, l).len, h = this.flEdHalf({ w: w, l: l, parts: parts }, x.kind, len, x), c = ((x.pos == null ? 50 : x.pos) - 50) / 100 * Math.max(0, len - h * 2 - 12); return p.at === 'left' || p.at === 'right' ? { x0: p.at === 'left' ? -w / 2 : w / 2 - 10, x1: p.at === 'left' ? -w / 2 + 10 : w / 2, z0: c - h, z1: c + h } : { x0: c - h, x1: c + h, z0: p.at === 'back' ? -l / 2 : l / 2 - 10, z1: p.at === 'back' ? -l / 2 + 10 : l / 2 }; });
      let f = free(p, parts, w, l, more); if (f.c == null) f = free(p, parts, w, l); if (f.c == null) { p.pos = now; return; }
      p.pos = this.flEdAlong(p.at, f.c, f.q.len, 'gate', { w: w, l: l, parts: parts }, i); if (p.uid != null) G[p.uid] = { from: home, to: p.pos };
    });
    return parts;
  },
  // an area made wider or longer takes the inner wall that lies along its side with it, and one as long as that side stays as long as it
  flEdWallsWith(ed, parts, w, l, i) {
    const A = i != null && ed.parts[i], B = i != null && parts[i]; if (!A || !B || A.kind !== 'area' || B.kind !== 'area' || A.uid !== B.uid || w !== ed.w || l !== ed.l || A.opt.slant || B.opt.slant || (A.opt.w === B.opt.w && A.opt.l === B.opt.l)) return parts;
    const a = A.opt, b = B.opt, edge = (o, c, s) => (o[c] || 0) + s * o[c === 'x' ? 'w' : 'l'] / 2;
    return parts.map((q, j) => {
      if (j === i || q.kind !== 'wall' || q.opt.slant) return q; const o = q.opt, c = o.w < o.l ? 'x' : 'z', m = c === 'x' ? 'z' : 'x', len = c === 'x' ? 'l' : 'w', c0 = o[c] || 0, m0 = (o[m] || 0) - o[len] / 2, m1 = (o[m] || 0) + o[len] / 2;
      const s = [-1, 1].find((k) => Math.abs(c0 - edge(a, c, k)) <= 12); if (!s || Math.min(m1, edge(a, m, 1)) - Math.max(m0, edge(a, m, -1)) < 0.5 * o[len]) return q;
      const n0 = Math.abs(m0 - edge(a, m, -1)) <= 12 ? m0 + edge(b, m, -1) - edge(a, m, -1) : m0, n1 = Math.abs(m1 - edge(a, m, 1)) <= 12 ? m1 + edge(b, m, 1) - edge(a, m, 1) : m1, r = Object.assign({}, o); r[c] = Math.round(c0 + edge(b, c, s) - edge(a, c, s)); r[len] = Math.round(n1 - n0); r[m] = Math.round((n0 + n1) / 2);
      return Object.assign({}, q, { opt: r });
    });
  },
  // the parts changed by the farmer: kept on the undo list of the editor. The part left picked has its card open; the card
  // keeps the state it opened with (for its Cancel) while the same part stays picked
  flEdCommit(parts, w, l, sel) {
    const ed = this.FL.ed;
    parts = this.flEdWallsWith(ed, parts, w, l, sel);
    ed.hist.push(this.flEdState(ed)); ed.fut = []; if (this.flEdKind(ed) === 'group') { parts = parts.map((p) => (p.kind === 'gate' ? Object.assign({}, p) : p)); this.flEdGateOut(ed.parts, parts, ed.w, ed.l, w, l); }
    { const a = this.flEdStallN(ed.parts), b = this.flEdStallN(parts); if (a !== b && b > 0 && (ed.per === a || (!a && ed.mode === 'new'))) ed.per = b; } // as many pigs as stalls stays as many as stalls
    const keep = ed.card && ed.sel != null && ed.parts[ed.sel] ? ed.parts[ed.sel].uid : null;
    ed.tray = false; ed.auto = this.flEdAutoOf(ed, parts, w, l); ed.parts = this.flEdTag(parts); ed.w = w; ed.l = l; ed.sel = sel == null ? (parts.length ? parts.length - 1 : null) : sel;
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
    if (refit && !this.flEdPulling) { clearTimeout(this.flEdFitT); this.flEdFitT = setTimeout(() => { if (this.FL && this.FL.ed) { const t = this.flEdCam(); this.tweenTo(Object.assign({}, t, { yaw: this.cam.yaw, pitch: this.cam.pitch }), 450); } }, 350); }
    this.flEdBump();
  },
  flEdUndo(redo) {
    const ed = this.FL && this.FL.ed; if (!ed || this.flPulling) return;
    const from = redo ? ed.fut : ed.hist, to = redo ? ed.hist : ed.fut; if (!from.length) return;
    // (a part in the hand is let go first, as with a click on the arrow in the bar: the pen was drawn with it, and the step undone stayed in the picture)
    if (ed.drag) { ed.drag = null; this.flEdSpotsClear(); if (this.flGhost) this.flGhost.style.display = 'none'; }
    to.push(this.flEdState(ed));
    this.flEdRestore(ed, from.pop()); ed.sel = null; ed.card = null;
    this.flEdAfter(true);
  },
  // a click beside the parts: it closes what is open; with nothing open it opens the floor or the walls, as a click on a part opens the part
  flEdBeside(cx, cy) {
    const ed = this.FL.ed; if (ed.start) return; if (ed.sel != null || ed.card || ed.tray) { this.flEdSelect(null); return; }
    const q = this.flEdPt(cx, cy), W = ed.w / 2, L = ed.l / 2, x1 = ed.pair ? W * 3 : W, stall = this.flEdKind(ed) === 'stall', E = this.flE; if (!q || !E) return;
    if (!stall && E.walls && E.walls.length) { const c = this.renderer.domElement.getBoundingClientRect(), rc = new this.T.Raycaster(); rc.setFromCamera(new this.T.Vector2(((cx - c.left) / c.width) * 2 - 1, -((cy - c.top) / c.height) * 2 + 1), this.camera); const at = new this.T.Vector3(), g = E.group.position, fl = rc.ray.origin.distanceTo(new this.T.Vector3(g.x + q.x / 100, 0, g.z + q.z / 100)); if (E.walls.some((w) => { const b = new this.T.Box3().setFromObject(w); return !b.isEmpty() && rc.ray.intersectBox(b, at) && at.distanceTo(rc.ray.origin) < fl + 0.05; })) { this.flEdAct('wallcard'); return; } }
    if (q.x > -W && q.x < x1 && q.z > -L && q.z < L) this.flEdAct('floorcard');
  },
  flEdSelect(i) { const ed = this.FL.ed; ed.tray = false; const was = ed.sel != null && ed.parts[ed.sel] ? ed.parts[ed.sel].uid : null; ed.sel = i == null || i < 0 ? null : i; this.flEdCardFor(was); this.flEdHlUpdate(); this.flEdBump(); },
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
    if (kind === 'lamp' || kind === 'mat' || kind === 'box') { [['bl', -1, -1], ['br', 1, -1], ['fl', -1, 1], ['fr', 1, 1]].forEach((q) => dsk(0.34, q[1] * (W / 2 - 0.4), q[2] * (L / 2 - 0.4), q[0])); if (kind !== 'box' && W > 2.2 && L > 2.2) mk(W - 1.6, L - 1.6, 0, 0, 'middle'); }
    else if (kind === 'area' || kind === 'wall' || kind === 'thing') { /* anywhere on the floor */ }
    else if (kind === 'crate') { [['left', -1], ['center', 0], ['right', 1]].forEach((q) => mk(0.74, Math.min(L - 0.2, 2.2), q[1] * (W / 2 - 0.75), 0, q[0])); }
    else {
      const walls = single ? (kind === 'drinker' ? ['front', 'left', 'right'] : ['front']) : ['left', 'right', 'back', 'front'], t = 0.16;
      walls.forEach((w) => { if (w === 'left') mk(t, L - 0.3, -W / 2 + t, 0, w); else if (w === 'right') mk(t, L - 0.3, W / 2 - t, 0, w); else if (w === 'back') mk(W - 0.3, t, 0, -L / 2 + t, w); else mk(W - 0.3, t, 0, L / 2 - t, w); });
      // (a gate goes in the middle only where there is something in the pen to put it in)
      const inner = kind !== 'gate' || ed.parts.some((p) => p.kind === 'wall' || p.kind === 'area' || (p.kind === 'gate' && p.at === 'middle'));
      if (inner && this.flEdFree1(ed, kind) && W > 1.6 && L > 1.6) mk(W - Math.min(W * 0.6, 2.2), L - Math.min(L * 0.6, 2.2), 0, 0, 'middle');
    }
    E.group.add(g); E.spots = g; this.dirty = true;
  },
  flEdSpotsHot(snap) {
    const E = this.flE; if (!E || !E.spots) return;
    E.spots.children.forEach((m) => { m.material.opacity = snap && m.userData.at === snap.at ? 0.62 : 0.22; });
    this.dirty = true;
  },
  // ----- in a part's card: Turn, Remove, and for a row of stalls how many -----
  flEdCanTurn(p) { return !!p && !((p.kind === 'feeder' || p.kind === 'drinker') && p.at === 'middle' && !(p.opt && p.opt.x != null)); },
  // a part in a wall can go to another wall: which ones (not a crate's own head, and not in a single stall)
  flEdWallable(ed, p) { return !!p && this.flEdKind(ed) !== 'stall' && ['left', 'right', 'front', 'back'].indexOf(p.at) >= 0 && (p.kind === 'gate' || ((p.kind === 'feeder' || p.kind === 'drinker') && !this.flEdHead(ed, p)) || (p.kind === 'stalls' && this.flEdRowsOf(p) === 1)); },
  flEdWall(i, at) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || p.at === at) return;
    const q = { back: [0, -ed.l / 2], front: [0, ed.l / 2], left: [-ed.w / 2, 0], right: [ed.w / 2, 0] }[at], s = this.flEdSnap(p.kind, q[0], q[1], ed, i, this.flEdBoxes(ed, i));
    if (!s || s.full || s.at !== at) { this.flEdMsg((s && s.full) || 'No room for it on that wall'); return; }
    const res = this.flEdPlace(ed, Object.assign({}, p, s), i); if (!res.parts) { this.flEdMsg(res.err || 'No room for it on that wall'); return; }
    this.flEdCommit(res.parts, res.w || ed.w, res.l || ed.l, res.parts.length - 1);
  },
  // the parts of a pen a quarter on (left wall to back wall to right wall), in a pen whose width and length are changed over; `i` is the bank that turns
  flEdTurned(parts, i) {
    // (the place of a row of stalls is counted round the pen, so it stays the same number; the other fittings count from the left and from the back)
    const nx = (v) => (FL_WALL_CW.indexOf(v) >= 0 ? FL_WALL_CW[(FL_WALL_CW.indexOf(v) + 1) % 4] : { fl: 'bl', bl: 'br', br: 'fr', fr: 'fl' }[v] || v), out = [];
    parts.forEach((p, k) => {
      const q = Object.assign({}, p, p.opt ? { opt: Object.assign({}, p.opt) } : {}), o = q.opt, onWall = FL_WALL_CW.indexOf(p.at) >= 0; out.push(q);
      if (k !== i && onWall && (p.kind === 'gate' || (p.kind === 'feeder' && p.at === 'front'))) return;
      if (p.kind === 'crate') return;
      q.at = nx(p.at); if (onWall && p.kind !== 'stalls' && p.pos != null && (p.at === 'left' || p.at === 'right')) q.pos = Math.round((100 - p.pos) * 100) / 100;
      if (!o || onWall) return;
      if (o.x != null || o.z != null) { const x = o.x || 0, z = o.z || 0; o.x = z ? -z : 0; o.z = x; }
      if (FL_LOOSE(p)) { const w = o.w; o.w = o.l; o.l = w; if (o.w == null) delete o.w; if (o.l == null) delete o.l; if (p.kind === 'area' || o.side) o.side = nx(o.side || 'front'); if (o.along) o.along = o.along === 'x' ? 'z' : 'x'; }
      else if (p.kind === 'mat') { const w = o.w; o.w = o.l; o.l = w; if (o.w == null) delete o.w; if (o.l == null) delete o.l; }
      else if (p.kind === 'stalls') { const sd = nx(o.side || 'right'); o.side = o.single ? sd : sd === 'left' || sd === 'right' ? 'right' : 'front'; }
      else if (!FL_HEAT(p.kind)) o.side = nx(o.side || 'front');
      if (o.hinge && p.kind === 'gate') o.hinge = nx(o.hinge);
    });
    return out;
  },
  flEdTurn(i) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || !this.flEdCanTurn(p)) return; const parts = ed.parts.map((q) => Object.assign({}, q)), q = parts[i]; let w = ed.w, l = ed.l, sel = i, turned = null, floor = null;
    if (p.at === 'middle' && FL_HEAT(p.kind)) { const o = q.opt = Object.assign({}, p.opt); if (p.kind === 'mat') { const ww = o.w > 0 ? o.w : 50; o.w = Math.min(w - 6, o.l > 0 ? o.l : 120); o.l = Math.min(l - 6, ww); } }
    else if (p.kind === 'lamp' || p.kind === 'mat' || p.kind === 'box') { const at = p.at[0] + (p.at[1] === 'l' ? 'r' : 'l'); const res = this.flEdPlace(ed, Object.assign({}, q, { at: at }), i); parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; sel = parts.length - 1; }
    else if (FL_LOOSE(p)) {
      // (a part cut to the pen by a turn has its own size and place again when it is turned on)
      const o = q.opt = Object.assign({}, p.opt), t0 = ed.turn0 && ed.turn0.len === ed.hist.length && ed.turn0.i === i && ed.turn0.w ? ed.turn0 : { x: o.x || 0, z: o.z || 0, w: o.w, l: o.l, k: 0 }, k1 = (t0.k || 0) + 1, odd = k1 % 2; turned = Object.assign({}, t0, { k: k1 });
      o.w = Math.min(odd ? t0.l : t0.w, w - 6); o.l = Math.min(odd ? t0.w : t0.l, l - 6); o.x = t0.x; o.z = t0.z; if (p.kind === 'area' || (p.kind === 'thing' && o.shape === 'slope')) o.side = FL_WALL_CW[(FL_WALL_CW.indexOf(o.side || 'front') + 1) % 4]; if (o.along) o.along = o.along === 'x' ? 'z' : 'x'; o.x = Math.max(-(w - o.w) / 2, Math.min((w - o.w) / 2, o.x || 0)); o.z = Math.max(-(l - o.l) / 2, Math.min((l - o.l) / 2, o.z || 0)); }
    else if (p.kind === 'crate') { const from = this.flEdHeadAt(parts), t = (Math.floor(((p.turn || 0) + 0.5) / 45) * 45 + 45) % 360; if (t) q.turn = t; else delete q.turn; if (p.opt && (p.opt.x != null || p.opt.z != null)) { const c = this.flEdCrateAt(ed, p); q.opt = Object.assign({}, p.opt, { x: Math.round(c.x), z: Math.round(c.z) }); } this.flEdHeadGo(parts, from); const fs = this.flEdFitSize(parts, w, l); w = fs.w; l = fs.l; }
    else if (p.at === 'middle' && (p.kind === 'feeder' || p.kind === 'drinker' || p.kind === 'gate')) { q.opt = Object.assign({}, p.opt, { side: FL_WALL_CW[(FL_WALL_CW.indexOf(p.opt.side || 'front') + 1) % 4] }); }
    else if (p.kind === 'stalls' && p.at === 'middle') {
      // (a row turned on, step by step, turns where it stood: a step that had to move it does not count)
      const o = q.opt = Object.assign({}, p.opt), s0 = o.side || 'right', t0 = ed.turn0 && ed.turn0.len === ed.hist.length && ed.turn0.i === i ? ed.turn0 : { x: o.x, z: o.z }; o.x = t0.x; o.z = t0.z; turned = t0; o.side = o.single ? FL_WALL_CW[(FL_WALL_CW.indexOf(s0) + 1) % 4] : (s0 === 'left' || s0 === 'right' ? 'front' : 'right');
      const res = this.flEdPlace(ed, q, i); if (!res.parts) { this.flEdMsg(res.err); return; } parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; sel = parts.length - 1;
    }
    else if (p.kind === 'stalls' && this.flEdRowsOf(p) > 1) {
      // rows across the pen turn with it: what was its width is its length
      // and what lies on the floor and hangs on the walls goes with them: the lying area, the slats, the drinkers. The gate and a trough at the front stay, they belong to the walkway
      const rest = this.flEdTurned(parts, i), at = FL_BANK_ORDER[(FL_BANK_ORDER.indexOf(p.at) + 1) % 4], res = this.flEdPlace(Object.assign({}, ed, { w: l, l: w, parts: rest }), rest[i], i);
      if (!res.parts || res.parts[res.parts.length - 1].at !== at) { this.flEdMsg(res.err || 'No room to turn it'); return; } parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; sel = parts.length - 1;
      if (ed.floor && FL_WALL_CW.indexOf(ed.floor.at) >= 0) floor = Object.assign({}, ed.floor, { at: FL_WALL_CW[(FL_WALL_CW.indexOf(ed.floor.at) + 1) % 4] });
    }
    else if (p.kind === 'stalls') { const at = FL_BANK_ORDER[(FL_BANK_ORDER.indexOf(p.at) + 1) % 4]; const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at, pos: 50 }), i); if (!res.parts) { this.flEdMsg(res.err); return; } parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; sel = parts.length - 1; }
    else { q.at = FL_WALL_CW[(FL_WALL_CW.indexOf(p.at) + 1) % 4]; }
    this.flEdCommit(parts, w, l, sel); if (floor) { this.FL.ed.floor = floor; this.flEdAfter(true); } if (turned) this.FL.ed.turn0 = Object.assign({}, turned, { i: sel, len: this.FL.ed.hist.length });
  },
  flEdRemove(i, kind) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p) return;
    const parts = ed.parts.filter((q, k) => k !== i);
    this.flEdCommit(parts, ed.w, ed.l, -1); this.FL.ed.sel = null; this.FL.ed.card = null; this.flEdHlUpdate(); this.flEdBump();
  },
  flEdBank(i, d) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || p.kind !== 'stalls') return;
    const max = Math.max(1, Math.min(80, Math.floor((FL_PENMAX - 12) / this.flEdSW(p))));
    const n = Math.max(1, Math.min(max, (p.n || 1) + d)); if (n === p.n) { if (d > 0) this.flEdMsg('The pen is as long as it can be'); return; }
    const res = this.flEdPlace(ed, this.flEdRowPos(p, Object.assign({}, p, { n: n }), ed.w, ed.l), i);
    if (!res.parts) { this.flEdMsg(res.err); return; }
    // (a longer row that had to step aside goes back to where it stood when it is turned next: see flEdTurn)
    const k = res.parts.length - 1, q = res.parts[k].opt || {}, was = ed.turn0 && ed.turn0.len === ed.hist.length && ed.turn0.i === i ? ed.turn0 : p.opt || {}, aside = p.at === 'middle' && was.x != null && Math.hypot(q.x - was.x, (q.z || 0) - (was.z || 0)) > 30;
    this.flEdCommit(res.parts, res.w, res.l, k); if (aside) this.FL.ed.turn0 = { x: was.x, z: was.z || 0, i: k, len: this.FL.ed.hist.length };
  },
  // rows of stalls across the pen: one more row faces the last one over an alley, or stands back to back with it; the alleys keep
  // their width (3 m to start with) and the pen follows
  flEdRowsSet(i, n) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || p.kind !== 'stalls' || p.at === 'middle') return;
    // a row already on the opposite wall, as long as this one, counts as one of the rows
    const oi = ed.parts.findIndex((q, j) => j !== i && q.kind === 'stalls' && q.at === FL_OPP[p.at] && this.flEdRowsOf(q) === 1 && (q.n || 1) === (p.n || 1)), join = oi >= 0 && this.flEdRowsOf(p) === 1 && n > 1;
    const k0 = this.flEdRowsOf(p) + (join ? 1 : 0), k = Math.max(1, Math.min(16, join ? n + 1 : n)); if (k === k0 && !join) return;
    const v = p.at === 'left' || p.at === 'right', S = v ? ed.w : ed.l, SL = this.flEdSL(p), al0 = PEN_KIT.bankAlley(k0, S, SL), al = k0 > 1 ? al0 : Math.max(FL_ALLEY, k > 1 ? al0 - SL : 0), s1 = PEN_KIT.bankAcross(k, SL, al);
    if (s1 > FL_PENMAX) { this.flEdMsg('The pen is as wide as it can be'); return; }
    const o = Object.assign({}, p.opt || {}); if (k > 1) o.rows = k; else delete o.rows;
    const rest = Object.assign({}, ed), st = ed.parts.map((q) => Object.assign({}, q)); this.flEdStick(st, ed.w, ed.l, v ? s1 : ed.w, v ? ed.l : s1);
    const me = Object.assign({}, st[i], { opt: o }); st.splice(i, 1); if (join) st.splice(oi > i ? oi - 1 : oi, 1);
    rest.parts = st; rest.w = v ? s1 : ed.w; rest.l = v ? ed.l : s1;
    const res = this.flEdPlace(rest, me, -1);
    if (!res.parts) { this.flEdMsg('Other stalls stand there'); return; }
    this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1);
  },
  flEdAlleyOf(ed, p) { return Math.round(PEN_KIT.bankAlley(this.flEdRowsOf(p), p.at === 'left' || p.at === 'right' ? ed.w : ed.l, this.flEdSL(p))); },
  flEdAlleySet(i, cm) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || !(cm > 0)) return;
    const v = p.at === 'left' || p.at === 'right', s1 = Math.min(FL_PENMAX, PEN_KIT.bankAcross(this.flEdRowsOf(p), this.flEdSL(p), Math.max(50, cm)));
    this.flEdSize(v ? 'w' : 'l', s1 - (v ? ed.w : ed.l));
  },
  // the floor a feeding station stands on: its walkway, and the feeder beside it when she walks straight on
  flEdStationRect(o) {
    const v = o.side !== 'left' && o.side !== 'right', cw = o.w > 0 ? o.w : 60, d = (o.l > 0 ? o.l : 250) / 2, a = cw / 2 + 4, more = ((o.n || 1) - 1) * Math.max(110, cw + 50) / 2, far = o.exit === 'ahead' ? cw / 2 + 40 : a, up = o.side === 'back' || o.side === 'right';
    const lo = -(up ? a : far) - more, hi = (up ? far : a) + more, x = o.x || 0, z = o.z || 0; return v ? { x0: x + lo, x1: x + hi, z0: z - d, z1: z + d } : { x0: x - d, x1: x + d, z0: z + lo, z1: z + hi };
  },
  // a station stands on the floor, never through a wall: one that is put near a wall goes against it
  flEdStationIn(o, W, L) {
    const b = this.flEdStationRect(o), fit = (lo, hi, S, c) => { const g = 3; if (hi - lo > S - 2 * g) return Math.round(c - (lo + hi) / 2); if (lo < -S / 2 + 25) return Math.round(c - S / 2 + g - lo); if (hi > S / 2 - 25) return Math.round(c + S / 2 - g - hi); return c; };
    o.x = fit(b.x0, b.x1, W, o.x || 0); o.z = fit(b.z0, b.z1, L, o.z || 0); return o;
  },
  // the floor a free feeder or drinker covers, turned as it stands
  flEdFreeRect(p) {
    const o = p.opt || {}, t = o.type || '', v = o.side !== 'left' && o.side !== 'right', n = o.n || 1, a = t === 'esf' ? (n - 1) * Math.max(110, (o.w || 60) + 50) + (o.w || 60) + 50 : p.kind === 'drinker' ? (t === 'tank' ? n * ((o.l || 100) + 20) - 20 : n * 40) : t === 'drop' ? n * 60 : t === 'tube' ? o.l || 60 : (t === 'dry' || t === 'wetdry') && !(o.l > 0) ? 70 : o.l > 0 ? o.l : t === 'liquid' ? 200 : 240, b = t === 'esf' ? o.l || 250 : t === 'wetdry' ? o.w || 150 : Math.max(70, o.w || 0);
    const w = v ? a : b, d = v ? b : a; return { x0: o.x - w / 2, x1: o.x + w / 2, z0: (o.z || 0) - d / 2, z1: (o.z || 0) + d / 2 };
  },
  // a second one like it, beside it: a free row or a station with an alley between, an area wall to wall with the first
  flEdCopy(i) {
    const ed = this.FL.ed, p = ed.parts[i]; if (!p || !p.opt) return; const o = Object.assign({}, p.opt), st = p.kind === 'stalls', area = FL_LOOSE(p);
    const r = st ? this.flEdBankRect(p, ed.w, ed.l) : area ? { x0: (o.x || 0) - o.w / 2, x1: (o.x || 0) + o.w / 2, z0: (o.z || 0) - o.l / 2, z1: (o.z || 0) + o.l / 2 } : this.flEdFreeRect(p);
    const wide = r.x1 - r.x0, deep = r.z1 - r.z0, gap = st ? FL_ALLEY : p.kind === 'wall' ? 150 : p.kind === 'thing' ? 40 : area ? 0 : 60, k = st ? (o.side === 'front' || o.side === 'back' ? 'z' : 'x') : wide <= deep ? 'x' : 'z', step = (k === 'x' ? wide : deep) + gap, S = k === 'x' ? ed.w : ed.l, c = o[k] || 0, h = (k === 'x' ? wide : deep) / 2;
    let w = ed.w, l = ed.l, at = c + step; const parts = ed.parts.map((q) => Object.assign({}, q));
    if (st) {
      const nb = Object.assign({}, p, { opt: o }), fs = { w: w, l: l }; delete nb.uid; parts.push(nb);
      const fits = (t) => { nb.opt = Object.assign({}, o, { [k]: t }); return Math.abs(t) + h <= S / 2 - 3 && this.flEdBanksOk(parts, w, l); };
      if (!fits(Math.round(c + step)) && !fits(Math.round(c - step))) { nb.opt = Object.assign({}, o); if (!this.flEdGrowRow(parts, parts.length - 1, fs)) { this.flEdMsg('The pen is as wide as it can be'); return; } }
      this.flEdCommit(parts, fs.w, fs.l, parts.length - 1); return;
    }
    const busy = (t) => { return ed.parts.some((q) => q.kind === p.kind && q.opt && Math.abs((q.opt[k] || 0) - t) < step - 2 && Math.abs((q.opt[k === 'x' ? 'z' : 'x'] || 0) - (o[k === 'x' ? 'z' : 'x'] || 0)) < 20); };
    // (another wall, gate, bowl or thing takes the floor there is: closer together, then the other way, and never a bigger pen)
    if (p.kind !== 'area') {
      const k2 = k === 'x' ? 'z' : 'x', H = { [k]: h, [k2]: (k === 'x' ? deep : wide) / 2 }, SZ = { x: ed.w, z: ed.l }, C = { x: o.x || 0, z: o.z || 0 };
      const same = ed.parts.filter((q) => q.kind === p.kind && q.opt && (q.opt.x != null || q.opt.z != null)), free = (q) => ['x', 'z'].every((a) => Math.abs(q[a]) + H[a] <= SZ[a] / 2 + 1) && !same.some((t) => Math.abs((t.opt.x || 0) - q.x) < 2 * H.x + 8 && Math.abs((t.opt.z || 0) - q.z) < 2 * H.z + 8);
      let to = null; [[k, gap], [k2, Math.min(gap, 60)]].forEach((a) => { for (let g = a[1]; g >= 10 && !to; g -= 10) for (let m = 1; m <= same.length + 1 && !to; m++) for (const sg of [1, -1]) { const q = Object.assign({}, C, { [a[0]]: C[a[0]] + sg * m * (2 * H[a[0]] + g) }); if (free(q)) { to = q; break; } } });
      if (!to) { this.flEdMsg('No floor left for another one'); return; }
      const nb = Object.assign({}, p, { opt: Object.assign({}, o, { x: Math.round(to.x), z: Math.round(to.z) }) }); delete nb.uid;
      const res = this.flEdPlace(Object.assign({}, ed, { parts: parts, w: w, l: l }), nb, -1); if (!res.parts) { this.flEdMsg(res.err || 'No room for it'); return; }
      this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1); return;
    }
    // a lying area open on one long side: the second row stands along the opposite wall and opens towards the first
    if (o.fence === 'open' && ((o.side || 'front') === 'left' || o.side === 'right') === (k === 'x')) {
      const to = -c, a2 = k === 'x' ? 'z' : 'x', half = (q) => (k === 'x' ? q.w : q.l) / 2, half2 = (q) => (k === 'x' ? q.l : q.w) / 2, hit = ed.parts.some((q) => q.kind === 'area' && q.opt && Math.abs((q.opt[k] || 0) - to) < h + half(q.opt) - 2 && Math.abs((q.opt[a2] || 0) - (o[a2] || 0)) < half2(o) + half2(q.opt) - 2);
      if (Math.abs(c) >= h + 40 && !hit) {
        const nb = Object.assign({}, p, { opt: Object.assign({}, o, { [k]: to, side: FL_OPP[o.side || 'front'] }) }); delete nb.uid;
        const res = this.flEdPlace(Object.assign({}, ed, { parts: parts, w: w, l: l }), nb, -1); if (res.parts) { this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1); return; }
      }
    }
    if (at + h > S / 2 + 1 || busy(at)) at = c - step;
    if (at - h < -S / 2 - 1 || busy(at)) { // no floor left beside it: the pen gets as much bigger
      let far = c; ed.parts.forEach((q) => { if (q.kind === p.kind && q.opt && q.opt[k] != null) far = Math.max(far, q.opt[k]); });
      const s1 = Math.min(FL_PENMAX, S + Math.max(0, Math.round(far + step + h - S / 2))); if (k === 'x') w = s1; else l = s1; this.flEdStick(parts, ed.w, ed.l, w, l);
      const d = parts[i].opt[k] - c; at = far + step + d; }
    const nb = Object.assign({}, parts[i], { opt: Object.assign({}, parts[i].opt, { [k]: Math.round(at) }) }); delete nb.uid;
    const res = this.flEdPlace(Object.assign({}, ed, { parts: parts, w: w, l: l }), nb, -1); if (!res.parts) { this.flEdMsg(res.err || 'No room for it'); return; }
    this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1);
  },
  flEdSize(k, d) {
    const ed = this.FL.ed, fx = this.flEdFitAx(ed.parts);
    if (fx[k] && this.flEdKind(ed) === 'stall') { this.flEdMsg('The pen fits its stalls'); return; }
    const nd = this.flEdNeed(ed.parts), mn = k === 'w' ? nd.mw : nd.ml, want = Math.min(FL_PENMAX, (k === 'w' ? ed.w : ed.l) + d), v = want >= mn - 4 ? want : mn;
    if (v > want) { const cr = ed.parts.some((p) => p.kind === 'crate'), bk = ed.parts.some((p) => p.kind === 'stalls'); this.flEdMsg('The ' + (cr && !bk ? 'crate needs ' : 'stalls need ') + +(v / 100).toFixed(2) + ' m'); }
    // (the size asked for is kept: the pen goes to it when what is in the way is turned, made smaller or taken out)
    const asked = v > want && want >= 60 ? want : null;
    if (v === (k === 'w' ? ed.w : ed.l)) { if (asked) ed.auto = Object.assign({}, ed.auto, { [k]: asked }); return; }
    ed.hist.push(this.flEdState(ed)); ed.fut = [];
    const w0 = ed.w, l0 = ed.l; if (ed.auto) { ed.auto = Object.assign({}, ed.auto); delete ed.auto[k]; } if (asked) ed.auto = Object.assign({}, ed.auto, { [k]: asked }); if (k === 'w') ed.w = v; else ed.l = v; ed.parts = this.flEdStick(ed.parts.map((p) => Object.assign({}, p)), w0, l0, ed.w, ed.l);
    this.flEdAfter(true);
  },
  // the wall height (a stall pen: the stall's height)
  flEdWallSet(v) {
    const ed = this.FL.ed, nv = Math.max(40, Math.min(150, Math.round(v)));
    if (nv !== Math.round(v)) this.flEdMsg(nv === 40 ? 'At least 40 cm' : 'At most 150 cm');
    if (nv === ed.wallH) { this.flEdBump(); return; }
    ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.wallH = nv; this.flEdAfter(true);
  },
  // the floor: its kind, and for a part-slatted one where the slats lie and how deep they are
  flEdFloorSet(o) {
    const ed = this.FL.ed, f = Object.assign({}, ed.floor, o), side = f.at === 'left' || f.at === 'right';
    if (f.kind === 'part') { const mx = Math.max(20, (side ? ed.w : ed.l) - 20), v = Math.round(f.d > 0 ? f.d : PEN_KIT.floorOfSpec(this.flEdSpec(Object.assign({}, ed, { floor: null }))).d || 100); f.at = f.at || 'back'; f.d = Math.max(20, Math.min(f.at === 'ends' ? Math.floor(mx / 2) : mx, v)); if (o.d != null && f.d !== v) this.flEdMsg(f.d < v ? 'At most ' + +(f.d / 100).toFixed(2) + ' m here' : 'At least 0.2 m'); }
    if (JSON.stringify(f) === JSON.stringify(ed.floor)) { this.flEdBump(); return; }
    ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.floor = f; this.flEdAfter(true);
  },
  flEdPairSet() {
    const ed = this.FL.ed; if (ed.mode !== 'new' || !this.flEdPairs(ed)) return;
    ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.pair = !ed.pair; this.flEdAfter(true);
  },
  // the same pen the other way round: what was on the left is on the right
  // the whole pen a quarter on: what was its width along the lane is its depth
  flEdTurnPen() {
    const ed = this.FL.ed, parts = this.flEdTurned(ed.parts, -1), z = Object.assign({}, ed, { w: ed.l, l: ed.w });
    this.flEdHeadGo(parts, this.flEdHeadAt(ed.parts)); const f = this.flEdFitSize(parts, z.w, z.l); this.flEdStick(parts, z.w, z.l, f.w, f.l);
    if (!this.flEdBanksOk(parts, f.w, f.l)) { this.flEdMsg('No room to turn it'); return; }
    const floor = ed.floor && FL_WALL_CW.indexOf(ed.floor.at) >= 0 ? Object.assign({}, ed.floor, { at: FL_WALL_CW[(FL_WALL_CW.indexOf(ed.floor.at) + 1) % 4] }) : ed.floor;
    this.flEdCommit(parts, f.w, f.l, -1); this.FL.ed.floor = floor; this.flEdAfter(true);
  },
  // offered where the pen has an inside to turn: rows of stalls, a lying area (a bare pen is turned by its two sizes)
  flEdTurnable(ed) { return this.flEdKind(ed) === 'group' && ed.parts.some((p) => p.kind === 'stalls' || p.kind === 'area'); },
  flEdMirror() {
    const ed = this.FL.ed; ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.parts = this.flEdTag(PEN_KIT.mirrorParts(ed.parts));
    if (ed.walls) ed.walls = Object.assign({}, ed.walls, { left: ed.walls.right, right: ed.walls.left });
    if (ed.floor && (ed.floor.at === 'left' || ed.floor.at === 'right')) ed.floor = Object.assign({}, ed.floor, { at: FL_OPP[ed.floor.at] });
    this.flEdAfter(false);
  },
  flEdLopsided(ed) { const k = (ps) => ps.map((p) => JSON.stringify([p.kind, p.at, Math.round(p.pos == null ? 50 : p.pos), p.turn || 0, p.n || 0, Object.keys(p.opt || {}).sort().map((a) => [a, p.opt[a] || 0])])).sort().join(); return k(ed.parts) !== k(PEN_KIT.mirrorParts(ed.parts)) || !!(ed.walls && ed.walls.left !== ed.walls.right) || /left|right/.test((ed.floor || {}).at || ''); },
  // the sides of a crate as the pen lies on the screen, whichever way the sow faces ([kept as, shown as])
  flEdCrateSides(ed, c) { const t = (Math.round((c.turn || 0) / 90) * 90) % 360, w = ed.parts.find(FL_WARM), cs = w && w.at[1] === 'l' ? -1 : 1, away = t === 180 ? ['Right', 'Left'] : t === 90 || t === 270 ? ((t === 90) === (cs > 0) ? ['Back', 'Front'] : ['Front', 'Back']) : ['Left', 'Right'], r = [['left', away[0]], ['right', away[1]]]; if (/Right|Front/.test(away[0])) r.reverse(); return [['both', 'Both']].concat(r); },
  // a pair is made of pens with walls (not a single stall)
  flEdPairs(ed) { return this.flEdKind(ed) !== 'stall'; },
  flEdUse(u) {
    const ed = this.FL.ed, has = ed.uses.indexOf(u) >= 0; if (has && ed.uses.length === 1) return;
    ed.hist.push(this.flEdState(ed)); ed.fut = [];
    ed.uses = has ? ed.uses.filter((x) => x !== u) : ed.uses.concat(u); this.flEdBump();
  },
  flEdPer(d) { const ed = this.FL.ed; ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.per = Math.max(1, Math.min(3000, ed.per + d)); this.flEdBump(); },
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
    // (what it asks for stands in the pen's own card: the list of parts closes, and a part in the hand is put back)
    if (ed.drag) this.flEdEsc(); ed.tray = false;
    if (ed.mode === 'new') {
      const nm = String(ed.nameTxt != null ? ed.nameTxt : ed.name).trim();
      if (!nm) { ed.nameErr = true; ed.err = ''; F.focusReq = 'edname'; this.flEdBump(); return; }
      if (this.M().types.some((t) => !t.hidden && t.name.toLowerCase() === nm.toLowerCase())) { ed.err = 'There is a pen type with that name'; this.flEdBump(); return; }
      const id = this.flEdSlug(nm);
      const op = { op: 'add_pen_type', id: id, name: nm, uses: ed.uses.slice(), perPen: this.flEdPerPen(ed), w: ed.w, l: ed.l, wallH: ed.wallH, floor: ed.floor, walls: ed.walls || undefined, base: ed.base, parts: ed.parts, mine: true };
      if (ed.pair) op.pair = true;
      const res = this.flop(op, 'Custom pen type ' + nm);
      if (res.problems.length) { ed.err = res.problems[0]; this.flEdBump(); return; }
      this.flEdVeil(() => { this.flEdLeave(); F.ed = null; F.newType = id; F.sel = null; F.zoom = false; this.flNpBack(); this.flBump(); this.reframe(0); const t = this.presetFor(this.ui()); if (t) { this.tw = null; this.cam = Object.assign({}, t); this.applyCam(); } F.hold = null; this.flTrayTop = true; });
      return;
    }
    if (!this.flEdChanged(ed)) { this.flEdCancel(); return; }
    this.flEdApplyTo(ed.only ? 'one' : 'all');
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
    const ops = [{ op: 'copy_pen_type', type: ed.typeId, id: id, hidden: !keep, name: keep ? nm : undefined, w: ed.w, l: ed.l, wallH: ed.wallH, floor: ed.floor, walls: ed.walls || undefined, uses: ed.uses.slice(), perPen: this.flEdPerPen(ed), parts: ed.parts }];
    ops.push(scope === 'all' ? { op: 'set_run', room: r.id, lane: ed.lane, run: ed.run, type: id } : { op: 'split_run', room: r.id, lane: ed.lane, run: ed.run, at: ed.jr, type: id });
    const from = ed.typeId, code = ed.code, label = scope === 'all' ? 'Change the pen type of the run' : 'Change pen ' + code;
    const res = this.flop(ops, label);
    if (res.problems.length) { ed.err = res.problems[0]; this.flEdBump(); return; }
    this.flEdContextHide();
    const info = res.info || {}, lane = ed.lane;
    this.flEdVeil(() => {
      this.flEdLeave(); F.ed = null; F.selBack = null; F.newType = null;
      F.sel = { lane: lane, run: info.run != null ? info.run : ed.run }; F.zoom = true; F.selN++; if (scope === 'all') this.flSame(r.id, from, id);
      this.flBump(); const t = this.presetFor(this.ui()); if (t) { this.tw = null; this.cam = Object.assign({}, t); this.applyCam(); } this.dirty = true;
    });
  },
  // Custom pen type: the editor's screen, first with the list to start from
  flNpOpen() { const F = this.FL; F.npBack = F.sel ? { sel: F.sel, pick: F.pick } : null; this.flEdOpen({ mode: 'new', base: PEN_KIT.PRESETS[0].id, start: true }); },
  flNpPick(id, own) { this.flEdOpen({ mode: 'new', base: id, own: own, instant: true }); },
  flEdEditPen(instant) {
    const F = this.FL, sel = F.sel; if (!sel || sel.run == null) return;
    const g = this.flGeom(), L = this.flLane(g, sel.lane), ru = L && L.runs[sel.run]; if (!ru) return;
    const r = this.flRoom(), one = this.flOne(), jr = one || 0, code = this.flCodeAt(r, L.ln, sel.lane, sel.run, jr), last = one == null && ru.n > 1 ? this.flCodeAt(r, L.ln, sel.lane, sel.run, ru.n - 1) : '';
    F.selBack = Object.assign({}, sel);
    this.flEdOpen({ mode: 'edit', typeId: ru.type, lane: sel.lane, run: sel.run, jr: jr, code: code, span: last ? code + '–' + last : '', only: one != null, instant: instant === true });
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
    el.addEventListener('pointerdown', (e) => { const h = e.button === 0 && e.target.closest && e.target.closest('[data-edpull]'); if (h && this.FL && this.FL.ed) this.flEdPull(e, h.getAttribute('data-edpull')); });
    el.addEventListener('pointerdown', (e) => { const t = e.target.closest && e.target.closest('[data-edpart]'); if (t && this.FL && this.FL.ed) this.flEdDragStart(e, t.getAttribute('data-edpart'), -1); });
    const num = (k) => k === 'edw' || k === 'edl' || k === 'edwh' || k === 'edper' || k === 'edbn' || k === 'edbay' || k === 'eddn' || k === 'edrows' || k === 'edalley' || k === 'edslat' || /^edp-/.test(k);
    el.addEventListener('input', (e) => {
      const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'), ed = this.FL && this.FL.ed; if (!ed || !k) return;
      if (k === 'edname') { ed.nameTxt = t.value.slice(0, 28); ed.err = ''; if (ed.nameErr) { ed.nameErr = false; this.flEdBump(); } }
      if (k === 'edas') { ed.asName = t.value.slice(0, 28); ed.err = ''; }
      if (k === 'edarea') { const p = ed.sel != null && ed.parts[ed.sel]; if (p && (p.kind === 'area' || p.kind === 'thing')) { p.opt = Object.assign({}, p.opt, { name: t.value.slice(0, 40) }); if (!p.opt.name) delete p.opt.name; this.flEdBump(); } }
      if (num(k)) { ed['t' + k] = t.value.replace(k === 'edp-slant' ? /[^\d-]/g : /[^\d.,]/g, '').slice(0, 5); }
    });
    el.addEventListener('keydown', (e) => {
      const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'), ed = this.FL && this.FL.ed; if (!ed || !k) return;
      if (e.key === 'Enter') { e.preventDefault(); if (num(k)) t.blur(); /* the blur sets it, and the field then shows what was kept */ else if (k === 'edas') this.flEdApplyTo(this.FL.ed && this.FL.ed.only ? 'one' : 'all'); else t.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.flEdEsc(); }
      if (e.key === 'Tab') { const all = Array.from(el.querySelectorAll('[data-fl-in]')), nx = all[all.indexOf(t) + (e.shiftKey ? -1 : 1)]; if (nx) { e.preventDefault(); this.FL.focusReq = nx.getAttribute('data-fl-in'); t.blur(); this.flEdBump(); } } // (to the next field, past its - and +)
    });
    el.addEventListener('focusout', (e) => { const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fl-in'), ed = this.FL && this.FL.ed; if (ed && !this.flRebuilding && k && num(k)) this.flEdNumSet(k, t.value); });
  },
  // ----- the dots: the edges of the pen, and of the picked part, that can be pulled -----
  // each: id, where it lies (cm, from the middle of the pen), the way it goes when it is pulled out
  flEdDots(ed) {
    const W = ed.w, L = ed.l, pr = ed.pair ? W : 0, out = [], add = (id, x, z, ox, oz) => out.push({ id: id, x: x, z: z, ox: ox, oz: oz, y: y0 }); let y0 = 0; if (ed.tray || (ed.drag && ed.drag.on)) return out;
    if (ed.card && ed.card.floor) { const f = ed.floor || {}; if (f.kind !== 'part') return out; const d = f.d || 100, a = f.at || 'back'; if (a === 'back' || a === 'ends') add('slat:b', 0, -L / 2 + d, 0, 1); else if (a === 'front') add('slat:f', 0, L / 2 - d, 0, -1); else if (a === 'left') add('slat:l', -W / 2 + d, 0, 1, 0); else if (a === 'right') add('slat:r', W / 2 - d, 0, -1, 0); return out; }
    if (ed.card && ed.card.walls) return out;
    const p = ed.sel != null ? ed.parts[ed.sel] : null, o = (p && p.opt) || {};
    if (!p) { const fx = this.flEdKind(ed) === 'stall' ? this.flEdFitAx(ed.parts) : {}, m = pr / 2;
      // (on a free stretch of each side: a gate or a trough stays free to be taken)
      const on = (at) => ed.parts.filter((q) => q.at === at).map((q) => { const b = this.flEdSpan(ed, q), v = at === 'left' || at === 'right'; return b ? [v ? b.z0 : b.x0, v ? b.z1 : b.x1] : null; }).filter(Boolean), clear = (at, len) => { const bs = on(at), far = (t) => Math.min.apply(null, bs.map((b) => Math.max(b[0] - t * len, t * len - b[1])).concat(999)), ts = [0.12, -0.12, 0.27, -0.27, 0.38, -0.38, 0]; return (ts.find((t) => far(t) > 35) != null ? ts.find((t) => far(t) > 35) : ts.slice().sort((p1, p2) => far(p2) - far(p1))[0]) * len; };
      if (!fx.w) { add('pen:l', -W / 2, clear('left', L), -1, 0); add('pen:r', W / 2 + pr, clear('right', L), 1, 0); } if (!fx.l) { add('pen:b', m + clear('back', W), -L / 2, 0, -1); add('pen:f', m + clear('front', W), L / 2, 0, 1); } return out; }
    if (o.slant || this.flEdKind(ed) === 'stall') return out;
    if (FL_LOOSE(p) || (p.kind === 'mat' && p.at === 'middle' && o.x != null)) {
      const w = o.w > 0 ? o.w : 50, l = o.l > 0 ? o.l : 120, x = o.x || 0, z = o.z || 0, only = p.kind === 'wall' ? (w > l ? 'w' : 'l') : ''; if (p.kind === 'thing') y0 = Math.min(140, (o.up || 0) + (o.h || 0)); if (p.kind === 'wall') y0 = (o.h || ed.wallH || 100) / 2;
      if (only !== 'l') { add('box:l', x - w / 2, z, -1, 0); add('box:r', x + w / 2, z, 1, 0); } if (only !== 'w') { add('box:b', x, z - l / 2, 0, -1); add('box:f', x, z + l / 2, 0, 1); } return out;
    }
    if (p.kind !== 'gate' && p.kind !== 'feeder' && !(p.kind === 'drinker' && o.type === 'tank')) return out;
    const k = p.kind === 'gate' ? 'w' : 'l', b = this.flEdSpan(ed, p); if (!b || ['esf', 'drop', 'tube', 'wetdry'].indexOf(o.type) >= 0 || (o.n > 1 && o.type !== 'spaces' && o.type !== 'dry') || !this.flEdSizes(ed, ed.sel).some((q) => q.k === k)) return out;
    if (p.at === 'middle') { const v = o.side === 'left' || o.side === 'right'; if (v) { add('len:b', (b.x0 + b.x1) / 2, b.z0, 0, -1); add('len:f', (b.x0 + b.x1) / 2, b.z1, 0, 1); } else { add('len:l', b.x0, (b.z0 + b.z1) / 2, -1, 0); add('len:r', b.x1, (b.z0 + b.z1) / 2, 1, 0); } return out; }
    if (b.only === 'z') { const x = p.at === 'left' ? -W / 2 : W / 2; add('len:b', x, b.z0, 0, -1); add('len:f', x, b.z1, 0, 1); } else if (b.only === 'x') { const z = p.at === 'back' ? -L / 2 : L / 2; add('len:l', b.x0, z, -1, 0); add('len:r', b.x1, z, 1, 0); }
    return out;
  },
  flEdDotAt(q, d) { const g = this.flE.group.position; return this.flS(new this.T.Vector3(g.x + q.x / 100 + q.ox * (d || 0), g.y + 0.03 + (q.y || 0) / 100, g.z + q.z / 100 + q.oz * (d || 0))); },
  flEdGrips(ed) {
    if (!this.flE || !this.flE.group || this.flE.leaving) return ''; const live = this.flEdPulling || '', used = [];
    // (round a small part the dots stand a little off it: its middle is what it is moved by)
    const all = this.flEdDots(ed), at = {}; all.forEach((q) => { at[q.id] = this.flEdDotAt(q); });
    all.forEach((q) => { const t = q.id.split(':'); if (t[0] !== 'box' && t[0] !== 'len') return; const o = at[t[0] + ':' + ({ l: 'r', r: 'l', b: 'f', f: 'b' })[t[1]]], p = at[q.id], n = this.flEdDotAt(q, 1); if (!o) return; const c = { x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 }; const dx = n.x - p.x, dy = n.y - p.y, dl = Math.hypot(dx, dy) || 1; q.c = { x: c.x + dx / dl * 46, y: c.y + dy / dl * 46, d: Math.hypot(p.x - c.x, p.y - c.y) }; });
    return all.filter((q) => !live || q.id === live).map((q) => { const p0 = at[q.id], n = this.flEdDotAt(q, 1), p = q.c && q.c.d < 46 ? q.c : p0; if (!live && (p.x < 20 || p.y < 92 || p.x > this.W - 380 || p.y > this.H - 20 || used.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < 30))) return ''; used.push(p); const t = q.id.split(':')[0]; return this.flGripH('data-edpull="' + q.id + '"', p, { x: n.x - p0.x, y: n.y - p0.y }, !!live, t === 'pen' ? 'Drag to change the size of the pen' : t === 'slat' ? 'Drag to change how deep the slats are' : 'Drag to change its size'); }).join('');
  },
  flEdPull(ev, id) {
    const ed = this.FL.ed, q = this.flEdDots(ed).find((x) => x.id === id); if (!q) return; const s0 = this.flEdState(ed), sel = ed.sel, card = ed.card, n0 = ed.hist.length, f0 = ed.fut;
    const G = this.flE.group.position, g0 = G.clone(), w0 = ed.w, l0 = ed.l, back = () => { G.copy(g0); };
    // Esc while the dot is held: the pen is as it was, and what the hand does until it lets go counts for nothing
    let off = false; this.flEdPullOff = () => { off = true; this.flEdPullOff = null; back(); this.flEdRestore(ed, s0); ed.sel = sel; ed.card = card; ed.hist.length = n0; ed.fut = f0; this.flEdPulling = ''; this.flEdAfter(false); };
    this.flEdgePull(ev, (x) => { const now = G.clone(); G.copy(g0); const p = this.flEdDotAt(q, x); G.copy(now); return p; }, (x) => { if (off) return; back(); this.flEdPulling = id; this.flEdRestore(ed, s0); ed.sel = sel; ed.card = card; this.flEdPullTo(id, x * 100); ed.hist.length = n0; ed.sel = sel; ed.card = card;
      if (id.slice(0, 4) === 'pen:') { const t = id.slice(4), dw = (ed.w - w0) / 200, dl = (ed.l - l0) / 200; if (t === 'r') G.x += dw; if (t === 'l') G.x -= dw * (ed.pair ? 3 : 1); if (t === 'f') G.z += dl; if (t === 'b') G.z -= dl; this.flE.group.updateMatrixWorld(true); this.dirty = true; }
      this.flEdHlUpdate(); this.flEdBump(); }, () => {
      this.flEdPulling = ''; this.flEdPullOff = null; ed.fut = f0; if (this.flEdState(ed) !== s0) { ed.hist.push(s0); ed.fut = []; this.flEdAfter(true); } else this.flEdBump(); });
  },
  // the pen or the part with that edge d cm further out. What is pulled stays under the pointer; the other edge stays where it is
  flEdPullTo(id, d) {
    const ed = this.FL.ed, t = id.split(':')[0], side = id.split(':')[1], ax = side === 'l' || side === 'r' ? 'w' : 'l', to = (v, st) => Math.round(v / st) * st;
    if (t === 'pen') {
      const nd = this.flEdNeed(ed.parts), mn = Math.max(60, ax === 'w' ? nd.mw : nd.ml), v = Math.max(mn, Math.min(FL_PENMAX, to(ed[ax] + d * (ed.pair && ax === 'w' ? 0.5 : 1), 10))), w0 = ed.w, l0 = ed.l;
      ed[ax] = v; ed.parts = this.flEdStick(ed.parts, w0, l0, ed.w, ed.l, side === 'r' || side === 'f' ? 1 : -1); this.flEdAfter(false); return;
    }
    if (t === 'slat') { const f = ed.floor, s2 = f.at === 'left' || f.at === 'right', mx = Math.max(20, (s2 ? ed.w : ed.l) - 20); ed.floor = Object.assign({}, f, { d: Math.max(20, Math.min(f.at === 'ends' ? Math.floor(mx / 2) : mx, to((f.d || 100) + d, 5))) }); this.flEdAfter(false); return; }
    const i = ed.sel, p = ed.parts[i];
    if (t === 'len') { const k = p.kind === 'gate' ? 'w' : 'l', z = this.flEdSizes(ed, i).find((x) => x.k === k), v = Math.max(z.min, Math.min(z.max, to(z.v + d, 5))), b0 = this.flEdSpan(ed, p); if (v === z.v) return; this.flEdPartSize(k, v);
      // (the end that is not pulled stays where it is)
      const b1 = b0 && this.flEdSpan(ed, ed.parts[i]), low = side === 'l' || side === 'b'; if (b1) { if (b0.only !== 'z' && ax === 'w') this.flEdPartAt('px', (low ? b0.x1 - (b1.x1 - b1.x0) : b0.x0) + ed.w / 2); else if (b0.only !== 'x' && ax === 'l') this.flEdPartAt('pz', (low ? b0.z1 - (b1.z1 - b1.z0) : b0.z0) + ed.l / 2); } return; }
    const o = Object.assign({}, p.opt), c = ax === 'w' ? 'x' : 'z', S = (ax === 'w' ? ed.w : ed.l) / 2 - 3, g = side === 'l' || side === 'b' ? -1 : 1, v0 = o[ax] > 0 ? o[ax] : ax === 'w' ? 50 : 120, c0 = o[c] || 0, far = c0 - g * v0 / 2, mn = p.kind === 'area' ? 40 * Math.max(1, o.n || 1) : p.kind === 'wall' ? 30 : p.kind === 'mat' ? 24 : 5;
    const v = Math.max(mn, Math.min(S - g * far, to(v0 + d, 5))); o[ax] = v; o[c] = Math.round(far + g * v / 2); const parts = ed.parts.map((x) => Object.assign({}, x)); parts[i].opt = o; this.flEdCommit(parts, ed.w, ed.l, i);
  },
  // what the direction line says here
  gdPen(F) {
    const ed = F.ed; if (!ed || ed.msg || ed.ask || (ed.drag && ed.drag.on && !ed.drag.carry)) return null;
    return { at: 'pen', pick: ed.start ? 'start' : ed.drag && ed.drag.carry ? 'carry' : ed.tray ? 'add' : ed.card && ed.card.floor ? (ed.floor && ed.floor.kind === 'part' ? 'slats' : 'none') : ed.card && ed.card.walls ? 'none' : ed.sel != null ? 'part' : '', dots: this.flEdDots(ed).length > 0, parts: ed.parts.length };
  },
  // a size typed in metres, in cm; a number no pen can have in metres was meant in cm (240 is 2.4 m)
  flCm(v, most) { const m = parseFloat(String(v).replace(',', '.')); return m > 0 ? Math.round(m >= most && !(m < 60 && m % 1) ? m : m * 100) : 0; },
  // a number typed in a field: the pen's width or length, the wall height, a size of the picked part
  flEdNumSet(k, v) {
    const ed = this.FL.ed, part = ed.parts[ed.sel], inM = k === 'edw' || k === 'edl' || k === 'edwh' || k === 'edslat' || /^edp-p[xz]$/.test(k) || (/^edp-[wl]$/.test(k) && part && (part.kind === 'area' || part.kind === 'wall')), n = inM ? this.flCm(v, k === 'edwh' ? 5 : k === 'edslat' ? 30 : /^edp-/.test(k) ? Math.max(ed.w, ed.l) / 100 + 0.5 : this.flEdKind(ed) === 'stall' ? 10 : this.flEdKind(ed) === 'farrow' ? 25 : 60) : parseInt(v, 10); ed['t' + k] = null;
    if (!(n > 0) && !(/^edp-(slant|up|turn)$/.test(k) && n === n && n <= 0) && !(/^edp-p[xz]$/.test(k) && parseFloat(v) === 0)) { this.flEdBump(); return; }
    if (k === 'edw' || k === 'edl') { const c = k === 'edw' ? 'w' : 'l'; this.flEdSize(c, Math.min(FL_PENMAX, n) - ed[c]); }
    else if (k === 'edwh') this.flEdWallSet(n);
    else if (k === 'edslat') this.flEdFloorSet({ d: n });
    else if (k === 'edper') { if (n !== ed.per) this.flEdPer(n - ed.per); }
    else if (k === 'edbn') { const p = ed.parts[ed.sel]; if (p) this.flEdBank(ed.sel, n - (p.n || 1)); }
    else if (k === 'edrows') { this.flEdRowsSet(ed.sel, n); }
    else if (k === 'edalley') { this.flEdAlleySet(ed.sel, this.flCm(v, 60)); }
    else if (k === 'eddn') { const p = ed.parts[ed.sel]; if (p) this.flEdAct('dn', n - (p.opt && (p.opt.type === 'spaces' || p.opt.type === 'dry') ? this.flEdPlaces(ed, p) : (p.opt && p.opt.n) || 1)); }
    else if (k === 'edbay') { const p = ed.parts[ed.sel]; if (p && p.kind === 'area' && n !== ((p.opt && p.opt.n) || 1)) this.flEdAct('bays', n - ((p.opt && p.opt.n) || 1)); }
    else this.flEdPartSize(k.slice(4), n);
    this.flEdBump();
  },
  // the creep box's size as the pen's model draws it (the farmer's own, held to what fits)
  flEdBoxDims(ed, p) { try { const sp = this.flEdSpec(ed, p ? ed.parts.filter((q) => q.at === p.at).concat(ed.parts.filter((q) => q.at !== p.at)) : null); /* (the first warm corner is the one the spec tells of) */ return sp.creep && sp.creep.kind === 'box' ? this.kit2.creepBoxDims(sp, this.kit2.creepAnchor(sp)) : null; } catch (e) { return null; } },
  flEdEsc() { const ed = this.FL.ed; if (this.flEdPulling && this.flEdPullOff) { this.flEdPullOff(); return; } if (ed.ask) { ed.ask = null; this.flEdBump(); return; } if (ed.drag) { ed.drag = null; this.flEdSpotsClear(); const g = this.flGhost; if (g) g.style.display = 'none'; this.flE.key = ''; this.flEdBuild(); this.flEdBump(); return; } if (ed.tray) { ed.tray = false; this.flEdBump(); return; } if (ed.sel != null || ed.card) { this.flEdCardClose('back'); return; } if (ed.mode === 'new') { if (!this.flEdChanged(ed)) this.flEdCancel(); return; } this.flEdSave(); },
  // how the rear of a row's stalls is: shut, opened by the sow, or open (short stalls have none to start with)
  // how many eat side by side at a trough with dividers: as set, or as many as its length holds
  flEdPlaces(ed, p) { const o = p.opt || {}; if (o.type === 'dry') { if (o.n > 0) return o.n; const l = (this.flEdSizes0(ed, ed.parts.indexOf(p)).find((q) => q.k === 'l') || { v: 56 }).v, two = (p.at === 'middle' && !o.one) || (o.shared && p.at !== 'middle'); return two ? Math.max(3, Math.round(l / 32) - 1) + 1 : Math.max(1, Math.round(l / 25) - 1) + 1; } const len = p.at === 'left' || p.at === 'right' ? ed.l : p.at === 'middle' ? 5000 : ed.w; return o.n > 1 ? o.n : Math.max(1, Math.min(o.l > 0 ? 40 : 6, Math.floor((o.l > 0 ? o.l : Math.min(len - 10, 276)) / 46))); },
  flEdRearOf(p) { const o = p.opt || {}; return o.rear || (o.lock ? 'lock' : this.flEdSL(p) < 150 ? 'none' : 'flap'); },
  flEdAct(v, w) {
    const F = this.FL, ed = F.ed; if (!ed) return;
    if (v === 'cancel') { if (ed.ask) { ed.ask = null; this.flEdBump(); } else if (ed.card) this.flEdCardClose('cancel'); else this.flEdCancel(); return; }
    if (v === 'save') { if (ed.card) this.flEdCardClose('save'); this.flEdSave(); return; }
    if (v === 'back') { this.flEdCardClose('back'); return; }
    if (v === 'keep') { this.flEdCardClose('save'); return; }
    if (v === 'leave') { this.flEdSave(); return; }
    if (v === 'exact') { this.exFlip(); this.flEdBump(); return; }
    if (v === 'addpart') { ed.sel = null; ed.card = null; ed.tray = !ed.tray; this.flEdHlUpdate(); this.flEdBump(); return; }
    if (v === 'part') { this.flEdSelect(+w); return; }
    if (v === 'undo') { this.flEdUndo(false); return; }
    if (v === 'redo') { this.flEdUndo(true); return; }
    if (v === 'turn') { this.flEdTurn(ed.sel); return; }
    if (v === 'wall') { this.flEdWall(ed.sel, w); return; }
    if (v === 'remove') { const p = ed.parts[ed.sel]; this.flEdRemove(ed.sel, p && (p.kind === 'lamp' || p.kind === 'mat') ? p.kind : (p && p.kind === 'box' ? 'box' : null)); return; }
    if (v === 'bminus') { this.flEdBank(ed.sel, -1); return; }
    if (v === 'bplus') { this.flEdBank(ed.sel, 1); return; }
    if (v === 'rows') { const p = ed.parts[ed.sel]; if (p) this.flEdRowsSet(ed.sel, this.flEdRowsOf(p) + (+w)); return; }
    if (v === 'alley') { const p = ed.parts[ed.sel]; if (p) this.flEdAlleySet(ed.sel, this.flEdAlleyOf(ed, p) + (+w)); return; }
    if (v === 'copy') { this.flEdCopy(ed.sel); return; }
    if (v === 'gate' || v === 'rear' || v === 'tshape' || v === 'swside' || v === 'hinge' || v === 'exit' || v === 'strough') {
      const p = ed.parts[ed.sel], K = { gate: ['gate', 'kind', 'bars'], rear: ['stalls', 'rear', null], tshape: ['thing', 'shape', 'box'], swside: ['crate', 'one', 'both'], hinge: ['crate', 'hinge', 'rear'], exit: ['feeder', 'exit', 'left'], strough: ['stalls', 'trough', 'own'] }[v]; if (!p || p.kind !== K[0]) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[ed.sel].opt = Object.assign({}, p.opt || {}); if ((v === 'rear' ? this.flEdRearOf(p) : o[K[1]] || K[2]) === w) return; if (w === K[2]) delete o[K[1]]; else o[K[1]] = w;
      if (v === 'rear') delete o.lock; if (v === 'gate') { delete o.h; if (w === 'pop' || o.w <= 60) delete o.w; }
      // another shape comes in its own size until it is given one
      if (v === 'tshape') { const D = { box: [100, 60], round: [60, 60], basket: [60, 60], rail: [100, 5], rack: [80, 14], slope: [100, 40] }, d = D[w], run = (o.w || 1) >= (o.l || 1), c0 = [o.x || 0, o.z || 0], w0 = o.w, l0 = o.l; delete o.h; o.w = Math.min(ed.w - 6, run ? d[0] : d[1]); o.l = Math.min(ed.l - 6, run ? d[1] : d[0]); [['x', w0, o.w, ed.w], ['z', l0, o.l, ed.l]].forEach((q, k) => { const c = c0[k], at = q[3] / 2 - Math.abs(c) - q[1] / 2 < 14 ? Math.sign(c) * (q[3] - q[2]) / 2 : c; o[q[0]] = Math.round(at); }); if (w === 'slope') { if (!o.side) { const g = { left: o.x - o.w / 2 + ed.w / 2, right: ed.w / 2 - o.x - o.w / 2, back: o.z - o.l / 2 + ed.l / 2, front: ed.l / 2 - o.z - o.l / 2 }; o.side = FL_OPP[Object.keys(g).sort((a, b) => g[a] - g[b])[0]]; } } else delete o.side; }
      this.flEdCommit(parts, ed.w, ed.l, ed.sel); return;
    }
    if (v === 'leaves') { const p = ed.parts[ed.sel]; if (!p || p.kind !== 'gate') return; const parts = ed.parts.map((q) => Object.assign({}, q)); parts[ed.sel].opt = Object.assign({}, p.opt || {}, { leaves: +w }); this.flEdCommit(parts, ed.w, ed.l, ed.sel); return; }
    if (v === 'ghinge') { const p = ed.parts[ed.sel]; if (!p || p.kind !== 'gate') return; const parts = ed.parts.map((q) => Object.assign({}, q)), H = PEN_KIT.GATE_HINGE[p.at === 'middle' ? (p.opt && p.opt.side) || 'front' : p.at], o = parts[ed.sel].opt = Object.assign({}, p.opt || {}); if (w === H[0]) delete o.hinge; else o.hinge = w; this.flEdCommit(parts, ed.w, ed.l, ed.sel); return; }
    if (v === 'mirror') { this.flEdMirror(); return; }
    if (v === 'quarter') { this.flEdTurnPen(); return; }
    if (v === 'nest') { const p = ed.parts[ed.sel]; if (!p || p.kind !== 'crate') return; const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[ed.sel].opt = Object.assign({}, p.opt); if (o.nest) delete o.nest; else o.nest = 'none'; this.flEdCommit(parts, ed.w, ed.l, ed.sel); return; }
    if (v === 'onesided') { const p = ed.parts[ed.sel]; if (!p || p.kind !== 'feeder') return; const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[ed.sel].opt = Object.assign({}, p.opt || {}); if (o.one) delete o.one; else o.one = true; this.flEdCommit(parts, ed.w, ed.l, ed.sel); return; }
    if (v === 'wallcard') { ed.sel = null; this.flEdHlUpdate(); ed.card = { walls: true, snap: this.flEdState(ed) }; this.flEdBump(); return; }
    if (v === 'side') { const q = String(w).split(','), nw = Object.assign({}, ed.walls || PEN_KIT.wallsOfSpec(this.flEdSpec(ed))); if (nw[q[0]] === q[1]) return; nw[q[0]] = q[1]; ed.hist.push(this.flEdState(ed)); ed.fut = []; ed.walls = nw; this.flEdAfter(false); return; }
    if (v === 'sides') {
      const p = ed.parts[ed.sel]; if (!p || p.kind !== 'crate') return; const parts = ed.parts.map((q) => Object.assign({}, q)); parts[ed.sel].opt = Object.assign({}, p.opt || {}, { swing: w !== 'fixed', open: w === 'open' }); this.flEdCommit(parts, ed.w, ed.l, ed.sel); return;
    }
    if (v === 'bars' || v === 'solid') { const p = ed.parts[ed.sel]; if (!p || (p.kind !== 'wall' && p.kind !== 'area') || !!p.opt.bars === (v === 'bars')) return; const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[ed.sel].opt = Object.assign({}, p.opt); if (v === 'bars') o.bars = true; else delete o.bars; this.flEdCommit(parts, ed.w, ed.l, ed.sel); return; }
    if (v === 'bb') { const p = ed.parts[ed.sel]; if (!p || p.at !== 'middle') return; const o = Object.assign({}, p.opt || {}); o.single = !o.single; if (!o.single) o.side = o.side === 'left' ? 'right' : o.side === 'back' ? 'front' : o.side; const res = this.flEdPlace(ed, Object.assign({}, p, { opt: o }), ed.sel); if (!res.parts) { this.flEdMsg(res.err); return; } this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1); return; }
    if (v === 'w') { this.flEdSize('w', +w); return; }
    if (v === 'l') { this.flEdSize('l', +w); return; }
    if (v === 'wh') { this.flEdWallSet((ed.wallH || 100) + (+w)); return; }
    if (v === 'pair') { this.flEdPairSet(); return; }
    if (v === 'floorcard') { ed.sel = null; this.flEdHlUpdate(); ed.card = { floor: true, snap: this.flEdState(ed) }; this.flEdBump(); return; }
    if (v === 'floor') { this.flEdFloorSet({ kind: w }); return; }
    if (v === 'slat') { this.flEdFloorSet({ at: w }); return; }
    if (v === 'slatd') { this.flEdFloorSet({ d: (ed.floor.d || 100) + (+w) }); return; }
    if (v === 'use') { this.flEdUse(w); return; }
    if (v === 'psz') { const k = String(w).split(',')[0], d = +String(w).split(',')[1], r = this.flEdSizes(ed, ed.sel).concat(this.flEdPlaceRows(ed, ed.sel)).find((q) => q.k === k); if (r) this.flEdPartSize(k, r.v + d); return; }
    if (v === 'shape') {
      const i = ed.sel, p = ed.parts[i]; if (!p || p.kind !== 'box') return;
      const cur = (p.opt && p.opt.shape) || 'sq'; if (cur === w) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), o = Object.assign({}, p.opt || {}); if (w === 'sq') delete o.shape; else o.shape = w;
      parts[i].opt = o; this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'afloor' || v === 'cover') {
      const i = ed.sel, p = ed.parts[i]; if (!p || p.kind !== 'area') return; const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[i].opt = Object.assign({}, p.opt);
      if (v === 'cover') { if (o.cover) delete o.cover; else o.cover = true; } else { if ((o.floor || '') === (w || '')) return; if (w) o.floor = w; else delete o.floor; }
      this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'fence' || v === 'bays') {
      const i = ed.sel, p = ed.parts[i]; if (!p || p.kind !== 'area') return;
      if (v === 'bays') { this.flAreaBays(i, ((p.opt && p.opt.n) || 1) + (+w)); return; }
      const parts = ed.parts.map((q) => Object.assign({}, q)), o = parts[i].opt = Object.assign({}, p.opt); o.fence = w; if (w === 'open' && o.along) { const sd = o.side || 'front', ok = o.along === 'x' ? sd === 'front' || sd === 'back' : sd === 'left' || sd === 'right'; if (!ok) o.side = o.along === 'x' ? ((o.z || 0) > 0 ? 'back' : 'front') : ((o.x || 0) > 0 ? 'left' : 'right'); }
      this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'kind' || v === 'share') {
      const i = ed.sel, p = ed.parts[i]; if (!p) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), q = parts[i], o = Object.assign({}, this.flEdDefaults(ed, p.kind).opt, p.opt || {});
      if (v === 'kind') { if (o.type === w) return; delete o.n; if (w !== 'esf') delete o.exit; o.type = w; if (!this.flEdCanShare(ed, Object.assign({}, q, { opt: o }))) delete o.shared; ['l', 'w', 'h'].forEach((k) => { delete o[k]; });
        // (a wall feeder that becomes a station comes off the wall: its head stays at that wall)
        if (w === 'esf' && FL_OPP[p.at] && this.flEdFree1(ed, 'feeder')) { const v = p.at === 'left' || p.at === 'right', a = ((p.pos == null ? 50 : p.pos) / 100 - 0.5) * (v ? ed.l : ed.w), S = (v ? ed.w : ed.l) / 2 - 128, sg = p.at === 'left' || p.at === 'back' ? -1 : 1; o.side = p.at; o.x = Math.round(v ? sg * S : a); o.z = Math.round(v ? a : sg * S); delete o.shared; this.flEdStationIn(o, ed.w, ed.l); q.at = 'middle'; delete q.pos; }
      } else o.shared = !o.shared;
      q.opt = o; this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'dn') { const i = ed.sel, p = ed.parts[i], dry = !!(p && p.opt && p.opt.type === 'dry'), sp = dry || !!(p && p.opt && p.opt.type === 'spaces'), was = !p ? 1 : sp ? this.flEdPlaces(ed, p) : (p.opt && p.opt.n) || 1, n = Math.max(sp && !dry ? 2 : 1, Math.min(sp ? 60 : 12, was + (+w))); if (!p || (p.kind !== 'drinker' && !(p.kind === 'feeder' && p.opt && (sp || p.opt.type === 'esf' || p.opt.type === 'drop'))) || (n === was && !(dry && !(p.opt.n > 0)))) return; /* (a number that is typed is kept, also when it is what the length gave) */ const parts = ed.parts.map((q) => Object.assign({}, q)); parts[i].opt = Object.assign({}, this.flEdDefaults(ed, p.kind).opt, p.opt || {}, { n: n }); this.flEdCommit(parts, ed.w, ed.l, i); return; }
    if (v === 'per') { this.flEdPer(+w); return; }
    if (v === 'all') { this.flEdApplyTo('all'); return; }
    if (v === 'one') { this.flEdApplyTo('one'); return; }
    if (v === 'as') { ed.saveAs = !ed.saveAs; ed.err = ''; if (ed.saveAs) F.focusReq = 'edas'; this.flEdBump(); return; }
  },
  // the walls in a word: one kind all round, or mixed
  flEdWallsWord(ed) { const w = ed.walls || {}, v = FL_SIDES.map((q) => w[q[0]]); return v.every((k) => k === v[0]) ? (FL_SIDE_K.find((q) => q[0] === v[0]) || FL_SIDE_K[0])[1] : 'Mixed'; },
  // the screen rectangle of a 3D box
  flEdScrBox(bx) {
    const T = this.T; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    [bx.min.x, bx.max.x].forEach((X) => [bx.min.y, bx.max.y].forEach((Y) => [bx.min.z, bx.max.z].forEach((Z) => { const s = this.flS(new T.Vector3(X, Y, Z)); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); })));
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  },
  flEdHtml() {
    const F = this.FL, ed = F.ed, H = this.flEdHelp(), esc = H.esc, ico = H.ico, btn = H.btn, card = H.card, IC = H.IC, ink = H.ink, mut = H.mut, line = H.line, tint = H.tint, green = H.green;
    this.flEdBind(); if (ed.start) return this.flNpHtml(H);
    const out = [], kind = this.flEdKind(ed), cm = (v) => Math.round(v);
    const hs = ed.hist.length, fu = ed.fut.length, name = ed.mode === 'new' ? 'Custom pen type' : (ed.span ? 'Pens ' + esc(ed.span) : 'Pen ' + esc(ed.code));
    const sub = ed.mode === 'new' ? 'from ' + esc(ed.from) : esc(ed.name);
    const isNew = ed.mode === 'new', sepV = '<span style="width:1px; height:26px; background:' + line + '; margin:0 6px"></span>';
    out.push(card('left:12px; right:12px; top:12px; height:60px; display:flex; align-items:center; gap:2px; padding:0 8px' + (isNew ? ' 0 18px' : '') + ';',
      (isNew ? '' : btn('ed:leave', ico(IC.back), { aria: 'Back to the room', bg: tint }) + '<span style="width:18px"></span>') + '<span style="font-size:17px; font-weight:600; letter-spacing:-.01em">' + name + '</span><span style="margin-left:8px; font-size:13px; color:' + mut + '">' + sub + '</span>' + '<span style="width:12px"></span>' + sepV + btn('ed:addpart', ico(IC.plus, 17) + 'Add part', { bg: ed.tray ? '#E4EBDD' : 'transparent' }) + '<span style="flex:1"></span>' +
      btn('ed:undo', ico(IC.undo), { aria: 'Undo', color: hs ? ink : '#B5BCB3' }) + btn('ed:redo', ico(IC.redo), { aria: 'Redo', color: fu ? ink : '#B5BCB3' }) + sepV + (isNew ? btn('ed:cancel', 'Cancel', { bg: tint, pad: '0 16px' }) + '<span style="width:8px"></span>' : '') + btn('ed:save', isNew ? 'Save' : 'Done', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' })));
    // the parts that can be added
    const parts = this.flEdParts(ed), tiles = !ed.tray ? '' : parts.map((p, i) => '<div data-edpart="' + p.k + '" role="button" aria-label="' + p.name + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; padding:0 12px; min-height:52px; box-sizing:border-box; cursor:grab; touch-action:none; user-select:none;' + (ed.drag && ed.drag.carry && ed.drag.kind === p.k ? ' background:#E4F0E8;' : '') + (i ? ' border-top:1px solid ' + line : '') + '"><span style="width:32px; height:32px; border-radius:9px; background:#EEF0E6; color:' + green + '; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + ico(p.ic, 18) + '</span><span style="font-size:14px; font-weight:500">' + p.name + (p.sub ? '<span style="display:block; font-size:12px; font-weight:400; color:' + mut + '">' + p.sub + '</span>' : '') + '</span></div>').join('');
    out.push(this.flEdGrips(ed));
    // the names of the areas, on them: the picked one first; a name that would lie on another moves a line up or down, or waits until its area is picked
    const tags = [], many = ed.parts.filter((p) => (p.kind === 'area' || p.kind === 'thing') && p.opt && p.opt.name).length > 5; if (this.flE && this.flE.group && !(ed.drag && ed.drag.on)) ed.parts.map((p, i) => i).sort((a, b) => (b === ed.sel) - (a === ed.sel)).forEach((i) => { const p = ed.parts[i]; if ((p.kind !== 'area' && p.kind !== 'thing') || !p.opt || !p.opt.name || (p.kind === 'thing' && i !== ed.sel && (many || ['rail', 'rack', 'slope'].indexOf(p.opt.shape) >= 0))) return; const nmT = p.opt.name.length > 24 ? p.opt.name.slice(0, 22).trim() + '…' : p.opt.name, q = PEN_KIT.areaParts(p.opt, ed.w, ed.l), g = this.flE.group.position, ty = g.y + 0.2 + (p.kind === 'thing' ? (p.opt.h || PEN_KIT.THING_H[p.opt.shape || 'box']) + (p.opt.up || 0) : (p.opt.up || 0) + (p.opt.cover ? p.opt.ch || Math.min(110, ed.wallH || 90) : 0)) / 100, pt = (x, z) => this.flS(new this.T.Vector3(g.x + x / 100, ty, g.z + z / 100)), far = p.kind === 'area' ? [[0, -1], [0, 1], [-1, 0], [1, 0]].map((e) => pt(q.x + e[0] * q.w / 2, q.z + e[1] * q.l / 2)).sort((m, n) => m.y - n.y)[0] : null, c0 = pt(q.x, q.z), s = far && c0.y - far.y > 34 ? { x: far.x + (c0.x - far.x) * 16 / (c0.y - far.y), y: far.y + 16 } : c0, hw = nmT.length * 3.4 + 11, dy = [0, -25, 25].find((d) => !tags.some((t) => Math.abs(t.x - s.x) < t.w + hw && Math.abs(t.y - s.y - d) < 24)); if (dy == null) return; s.y += dy; tags.push({ x: s.x, y: s.y, w: hw }); out.push('<div style="position:absolute; left:' + Math.round(s.x) + 'px; top:' + Math.round(s.y) + 'px; transform:translate(-50%,-50%); pointer-events:none; background:#fff; border-radius:9px; padding:3px 9px; font-size:12px; font-weight:600; white-space:nowrap; box-shadow:0 1px 3px rgba(17,21,17,.16)">' + esc(nmT) + '</div>'); });
    // which side is the front: the side on the walkway
    if (this.flE && this.flE.group) { const g = this.flE.group.position, q = this.flS(new this.T.Vector3(g.x + (ed.pair ? ed.w * 0.005 : 0), g.y + 0.1, g.z + ed.l * 0.005 + 0.55)); if (q.x > 24 && q.x < this.W - 376 && q.y > 84 && q.y < this.H - 20) out.push('<div data-edfront="1" style="position:absolute; left:' + Math.round(q.x) + 'px; top:' + Math.round(q.y) + 'px; transform:translate(-50%,-50%); pointer-events:none; font-size:13px; font-weight:600; color:#56615A; white-space:nowrap; text-shadow:0 0 3px #fff, 0 0 6px #fff">Front</div>'); }
    // the fields
    const sep = '<div style="border-top:1px solid ' + line + '"></div>', mt = (v) => String(+(v / 100).toFixed(2));
    const row = (label, inner, o) => { o = o || {}; return '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:56px; padding:0 8px 0 14px' + (o.off ? '; color:#9AA396' : '') + '"><span style="font-size:14px; min-width:0">' + label + '</span>' + inner + '</div>'; };
    const two = (a, b) => '<span style="display:block">' + a + '</span><span style="display:block; font-size:12px; color:' + mut + '">' + b + '</span>';
    // a stepper: − value + ; o.d the step, o.key a field to type in, o.off greyed (not available here)
    const step = (a, arg, val, aria, o) => { o = o || {}; const d = o.d || 10, at = (s) => 'ed:' + a + ':' + (arg != null ? arg + ',' : '') + s;
      return '<span style="display:inline-flex; align-items:center; flex-shrink:0">' + btn(at(-d), ico(IC.minus, 18), { aria: 'Less', bg: tint, h: 44, off: o.off }) + (o.key && !o.off ? '<input data-fl-in="' + o.key + '" inputmode="decimal" aria-label="' + esc(aria) + '" value="' + esc(val) + '" style="width:62px; height:44px; margin:0 4px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; text-align:center; font:inherit; font-size:14px; font-weight:600; color:' + ink + '; outline:none"/>' : '<span style="min-width:62px; text-align:center; font-size:14px; font-weight:600' + (o.off ? '; color:#9AA396' : '') + '">' + esc(val) + '</span>') + btn(at(d), ico(IC.plus, 18), { aria: 'More', bg: tint, h: 44, off: o.off }) + '</span>'; };
    const fld = (key, val, aria) => '<input data-fl-in="' + key + '" inputmode="decimal" aria-label="' + esc(aria) + '" value="' + esc(val) + '" style="width:154px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; text-align:center; font:inherit; font-size:16px; font-weight:600; color:' + ink + '; outline:none; flex-shrink:0"/>';
    const gap = '<div style="height:12px"></div>', exact = (sum, rows) => { const h = this.flExact('data-fl="ed:exact"', sum, rows); return h ? gap + h : ''; };
    const lab = (t) => '<div style="margin:12px 0 6px 4px; font-size:13px; color:' + mut + '">' + t + '</div>';
    const box = (inner) => '<div style="background:#fff; border-radius:14px; overflow:hidden">' + inner + '</div>';
    const chip = (a, on, inner, pad) => '<button type="button" data-fl="' + a + '" aria-pressed="' + on + '" style="pointer-events:auto; height:44px; padding:' + (pad || '0 14px') + '; display:inline-flex; align-items:center; gap:6px; border-radius:22px; border:1.5px solid ' + (on ? green : line) + '; background:' + (on ? '#E4F0E8' : '#fff') + '; color:' + (on ? '#1F5D3E' : ink) + '; font:inherit; font-size:14px; font-weight:' + (on ? 600 : 500) + '; cursor:pointer">' + inner + '</button>';
    const onOff = (a, on, aria, off) => btn(a, '<span style="width:44px; height:26px; box-sizing:border-box; border-radius:13px; padding:3px; display:flex; justify-content:' + (on ? 'flex-end' : 'flex-start') + '; background:' + (on ? '#2E7D57' : '#B9C0B4') + '"><span style="width:20px; height:20px; border-radius:10px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.25)"></span></span>', { w: 52, bg: 'transparent', aria: aria + (on ? ', on' : ', off'), off: off });
    // (while its part is dragged the card stays: a card that turns into another one under a drag is a surprise)
    const heldK = ed.drag && ed.drag.on && ed.drag.sel0 != null && ed.card ? ed.drag.sel0 : null, pk = ed.sel != null && ed.card && !(ed.drag && ed.drag.on) ? ed.parts[ed.sel] : heldK != null ? ed.parts[heldK] : null;
    let head = '', side = '';
    if (ed.tray) {
      head = '<div style="display:flex; align-items:center; gap:12px; padding:14px 14px 6px">' + btn('ed:addpart', ico(IC.back, 20), { aria: 'Back', bg: '#fff' }) + '<span style="font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">Add part</span></div>'; side = '<div style="margin-top:6px"></div>' + box(tiles);
    } else if (pk) {
      // ----- the picked part's own card -----
      const nm = pk.kind === 'feeder' || pk.kind === 'thing' || pk.kind === 'gate' ? this.flEdCalled(pk) : this.flEdName(pk.kind), heat = FL_WARM(pk), chips = (a, list, cur) => box('<div style="padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + list.map((q) => chip('ed:' + a + ':' + q[0], q[0] === cur, q[1])).join('') + '</div>');
      head = '<div style="display:flex; align-items:center; gap:12px; padding:14px 14px 6px">' + btn('ed:back', ico(IC.back, 20), { aria: 'Back', bg: '#fff' }) + '<span style="min-width:0"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">' + nm + '</span><span style="display:block; font-size:13px; color:' + mut + '; line-height:18px">' + esc(this.flEdWhere(ed, pk)) + '</span></span></div>';
      if (pk.kind === 'feeder' || pk.kind === 'drinker') {
        const ks = this.flEdKinds(ed, pk), cur = (pk.opt && pk.opt.type) || this.flEdDefaults(ed, pk.kind).opt.type;
        side += lab('Kind') + box('<div style="padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + ks.map((q) => chip('ed:kind:' + q[0], q[0] === cur, q[1])).join('') + '</div>' +
          (this.flEdCanShare(ed, pk) ? sep + row(two('Two-sided', ed.pair && pk.at === 'right' ? 'Shared by the two pens of the pair' : 'Through the wall, for the next pen too'), onOff('ed:share', !!(pk.opt && pk.opt.shared), 'Two-sided')) : pk.kind === 'feeder' && pk.at === 'middle' && (cur === 'dry' || cur === 'wetdry') ? sep + row('Two-sided', onOff('ed:onesided', !(pk.opt && pk.opt.one), 'Two-sided')) : ''));
      }
      if (((pk.kind === 'drinker' && kind !== 'stall') || (pk.kind === 'feeder' && pk.opt && (pk.opt.type === 'esf' || pk.opt.type === 'drop'))) && !this.flEdHead(ed, pk)) side += '<div style="margin-top:12px"></div>' + box(row('How many', step('dn', null, ed.teddn != null ? ed.teddn : String((pk.opt && pk.opt.n) || 1), 'How many', { d: 1, key: 'eddn' })));
      if (pk.kind === 'feeder' && pk.opt && pk.opt.type === 'dry' && kind !== 'stall') side += '<div style="margin-top:12px"></div>' + box(row((pk.at === 'middle' && !pk.opt.one) || (pk.opt.shared && pk.at !== 'middle') ? 'Places on each side' : 'Places', step('dn', null, ed.teddn != null ? ed.teddn : String(this.flEdPlaces(ed, pk)), 'Places', { d: 1, key: 'eddn' })));
      if (pk.kind === 'feeder' && pk.opt && pk.opt.type === 'spaces') side += '<div style="margin-top:12px"></div>' + box(row('Places', step('dn', null, ed.teddn != null ? ed.teddn : String(this.flEdPlaces(ed, pk)), 'Places', { d: 1, key: 'eddn' })));
      if (pk.kind === 'feeder' && pk.opt && pk.opt.type === 'esf') side += lab('Way out') + chips('exit', FL_EXITS, pk.opt.exit || 'left');
      if (pk.kind === 'box') { const cur = (pk.opt && pk.opt.shape) || 'sq'; side += lab('Shape') + box('<div style="padding:10px; display:flex; flex-wrap:wrap; gap:6px">' + FL_BOX_SHAPES.map((q) => chip('ed:shape:' + q[0], q[0] === cur, '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="' + q[2] + '"/></svg>' + q[1], '0 12px 0 9px')).join('') + '</div>'); }
      if (pk.kind === 'stalls') { const wallR = pk.at !== 'middle' && kind !== 'stall', nr = this.flEdRowsOf(pk); side += '<div style="margin-top:12px"></div>' + box((wallR ? row('Rows', step('rows', null, ed.tedrows != null ? ed.tedrows : String(nr), 'Rows of stalls', { d: 1, key: 'edrows' })) + sep : '') + row('Stalls in a row', '<span style="display:inline-flex; align-items:center; flex-shrink:0">' + btn('ed:bminus', ico(IC.minus, 18), { aria: 'One fewer stall', bg: tint, off: (pk.n || 1) <= 1 }) + '<input data-fl-in="edbn" inputmode="numeric" aria-label="Stalls in the row" value="' + esc(ed.tedbn != null ? ed.tedbn : (pk.n || 1)) + '" style="width:62px; height:44px; margin:0 4px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; text-align:center; font:inherit; font-size:14px; font-weight:600; color:' + ink + '; outline:none"/>' + btn('ed:bplus', ico(IC.plus, 18), { aria: 'One more stall', bg: tint }) + '</span>') + (wallR ? '' : sep + row('Back to back', onOff('ed:bb', !(pk.opt && pk.opt.single), 'Back to back')))); }
      if (pk.kind === 'stalls' && kind !== 'stall') side += lab('Rear gate') + chips('rear', FL_REARS, this.flEdRearOf(pk)) + lab('Trough') + chips('strough', FL_TROUGHS, (pk.opt && pk.opt.trough) || 'own');
      if (pk.kind === 'gate') { side += lab('Kind') + chips('gate', FL_GATES, (pk.opt && pk.opt.kind) || 'bars'); const o = pk.opt || {}, gw = 2 * this.flEdHalf(ed, 'gate', pk.at === 'left' || pk.at === 'right' ? ed.l : ed.w, pk); if (!o.kind || o.kind === 'bars' || o.kind === 'solid') side += lab('Leaves') + chips('leaves', [['1', 'One'], ['2', 'Two']], String(o.leaves || (gw >= 180 ? 2 : 1))); if ((!o.kind || o.kind === 'bars' || o.kind === 'solid') && (o.leaves || (gw >= 180 ? 2 : 1)) < 2) { const H = PEN_KIT.GATE_HINGE[pk.at === 'middle' ? o.side || 'front' : pk.at], two = [['left', 'Left'], ['right', 'Right'], ['back', 'Back'], ['front', 'Front']].filter((q) => H.indexOf(q[0]) >= 0); side += lab('Hinges') + chips('ghinge', two, o.hinge === H[1] ? H[1] : H[0]); } }
      if (pk.kind === 'area') {
        const o = pk.opt || {}, fe = o.fence || 'all', seg = (a, t) => '<button type="button" data-fl="ed:fence:' + a + '" aria-pressed="' + (fe === a) + '" style="pointer-events:auto; flex:1; height:44px; border:0; border-radius:11px; background:' + (fe === a ? '#fff' : 'transparent') + '; box-shadow:' + (fe === a ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (fe === a ? 600 : 500) + '; color:' + ink + '; cursor:pointer; white-space:nowrap">' + t + '</button>';
        side += '<div style="margin-top:10px"></div>' + box(row('Name', '<input data-fl-in="edarea" aria-label="Name of the area" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Lying area, nest" value="' + esc(o.name || '') + '" style="width:190px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; padding:0 12px; font:inherit; font-size:14px; font-weight:500; color:' + ink + '; outline:none"/>'));
        if (o.floor !== 'out') side += lab('Fence') + box('<div style="padding:8px"><div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF">' + seg('none', 'None') + seg('open', 'One side open') + seg('all', 'All round') + '</div></div>' + sep + row('Bays', step('bays', null, ed.tedbay != null ? ed.tedbay : String(o.n || 1), 'Bays side by side', { d: 1, key: 'edbay' })) + (fe !== 'none' || (o.n || 1) > 1 ? sep + '<div style="padding:10px; display:flex; gap:8px">' + chip('ed:solid', !o.bars, 'Solid') + chip('ed:bars', !!o.bars, 'Bars') + '</div>' : ''));
      }
      if (pk.kind === 'area') { const o = pk.opt || {}; side += lab('Floor') + box('<div style="padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + FL_AFLOORS.map((q) => chip('ed:afloor:' + q[0], (o.floor || '') === q[0], q[1])).join('') + '</div>' + (o.floor === 'out' ? '' : sep + row('Cover over it', onOff('ed:cover', !!o.cover, 'Cover over it')))); }
      if (pk.kind === 'thing') side += '<div style="margin-top:10px"></div>' + box(row('Name', '<input data-fl-in="edarea" aria-label="Name of the thing" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Straw rack, scale, ramp" value="' + esc((pk.opt && pk.opt.name) || '') + '" style="width:200px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; padding:0 12px; font:inherit; font-size:14px; font-weight:500; color:' + ink + '; outline:none"/>')) + lab('Shape') + chips('tshape', FL_SHAPES, (pk.opt && pk.opt.shape) || 'box');
      if (pk.kind === 'crate' && pk.opt && pk.opt.twin) side += box(row('Creep box between them', onOff('ed:nest', pk.opt.nest !== 'none', 'Creep box between them')));
      if (pk.kind === 'crate' && !(pk.opt && pk.opt.twin)) { const o = pk.opt || {}, cur = o.open ? 'open' : o.swing ? 'swing' : 'fixed'; side += lab('Sides') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + [['fixed', 'Fixed'], ['swing', 'Hinged'], ['open', 'Open']].map((q) => chip('ed:sides:' + q[0], q[0] === cur, q[1])).join('') + '</div>'; if (cur !== 'fixed') side += lab('Which side') + chips('swside', this.flEdCrateSides(ed, pk), o.one || 'both') + lab('Hinged at') + chips('hinge', [['rear', 'The rear'], ['front', 'The head']], o.hinge || 'rear'); }
      if (pk.kind === 'wall') { const br = !!(pk.opt && pk.opt.bars); side += '<div style="margin-top:10px"></div><div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + chip('ed:solid', !br, 'Solid') + chip('ed:bars', br, 'Bars') + '</div>'; }
      const pkI = ed.parts.indexOf(pk), /* (while it is dragged nothing is picked, and the card keeps its rows) */ sz = this.flEdSizes(ed, pkI), at = this.flEdPlaceRows(ed, pkI), one = (q) => row(q.label, fld('edp-' + q.k, ed['tedp-' + q.k] != null ? ed['tedp-' + q.k] : q.m ? mt(q.v) : q.v, q.label)), o1 = pk.opt || {}, by = (k) => sz.find((q) => q.k === k), sw = by('w') || by('bw'), sl = by('l') || by('bl'), u1 = sw && sw.m ? ' m' : ' cm';
      const alley = pk.kind === 'stalls' && pk.at !== 'middle' && kind !== 'stall' && this.flEdRowsOf(pk) > 1 ? [row('Alley, m', fld('edalley', ed.tedalley != null ? ed.tedalley : mt(this.flEdAlleyOf(ed, pk)), 'Alley between the rows, in metres'))] : [];
      const many = pk.kind === 'stalls' ? 'Each stall ' : pk.kind === 'area' && o1.n > 1 ? 'Each bay ' : '', sumT = pk.kind === 'wall' ? (sw || sl ? mt((sw || sl).v) + ' m' : '') : sw && sl ? many + (sw.m ? mt(sw.v) + ' × ' + mt(sl.v) : sw.v + ' × ' + sl.v) + u1 : sw || sl ? (sw || sl).v + u1 : '';
      side += exact(sumT, sz.map(one).concat(alley, at.map(one)));
      if (!sz.length && (pk.kind === 'feeder' || pk.kind === 'drinker')) { const hd = pk.kind === 'feeder' && this.flEdHead(ed, pk), on = ed.parts.some((q) => q.kind === 'crate') ? 'crate' : 'stall'; side += '<div style="margin:10px 4px 0; font-size:13px; color:' + mut + '">' + (hd ? 'Its size follows the ' + on : pk.kind === 'drinker' ? 'Part of the feeder' : 'Comes in one size') + '</div>'; }
      const wallsOn = this.flEdWallable(ed, pk), canTurn = this.flEdCanTurn(pk), act = (a, ic, t, o) => { o = o || {}; return '<button type="button" data-fl="' + a + '"' + (o.off ? ' aria-disabled="true"' : '') + ' style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:52px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:500; color:' + (o.color || ink) + '; cursor:pointer; text-align:left' + (o.off ? '; opacity:.4' : '') + '">' + ico(ic, 18) + t + '</button>'; };
      const loose = FL_LOOSE(pk) || (pk.at === 'middle' && o1.x != null && !FL_HEAT(pk.kind)), nS = (pk.n || 1) * this.flEdRowsOf(pk);
      side += gap + box([wallsOn || !canTurn ? '' : act('ed:turn', IC.turn, heat ? 'Move to the other side' : pk.kind === 'stalls' && pk.at !== 'middle' && this.flEdRowsOf(pk) > 1 ? 'Turn the pen a quarter' : loose || pk.at === 'middle' || pk.kind === 'crate' ? 'Turn' : 'Turn to the next wall'), loose ? act('ed:copy', 'M9 9h11v11H9z M5 15H4V4h11v1', 'Duplicate') : '',
        act('ed:remove', IC.trash, 'Delete ' + (pk.kind === 'thing' && !o1.name ? 'this' : pk.kind === 'area' ? 'area' : pk.kind === 'box' ? 'creep box' : pk.kind === 'stalls' ? (nS === 1 ? 'stall' : nS + ' stalls') : pk.kind === 'drinker' && o1.n > 1 ? o1.n + ' drinkers' : nm.charAt(0).toLowerCase() + nm.slice(1)), { color: '#B3382C' })].filter(Boolean).join(sep));
    } else if (ed.card && ed.card.floor && !(ed.drag && ed.drag.on)) {
      // ----- the floor's card -----
      const fl = ed.floor || { kind: 'part' }, wrap = (h) => '<div style="padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + h + '</div>';
      head = '<div style="display:flex; align-items:center; gap:12px; padding:14px 14px 6px">' + btn('ed:back', ico(IC.back, 20), { aria: 'Back', bg: '#fff' }) + '<span style="font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">Floor</span></div>';
      side += '<div style="margin-top:10px"></div>' + box(wrap(FL_FLOORS.filter((q) => q[2].indexOf(kind) >= 0 || q[0] === fl.kind).map((q) => chip('ed:floor:' + q[0], fl.kind === q[0], q[1])).join('')));
      if (fl.kind === 'part') side += lab('Slats') + box(wrap(FL_SLATS.map((q) => chip('ed:slat:' + q[0], (fl.at || 'back') === q[0], q[1])).join('')) + '') + exact(mt(fl.d || 100) + ' m', [row('Slats, m', fld('edslat', ed.tedslat != null ? ed.tedslat : mt(fl.d || 100), 'Slats in metres'))]);
    } else if (ed.card && ed.card.walls && !(ed.drag && ed.drag.on)) {
      // ----- the walls' card: what each side of the pen is -----
      head = '<div style="display:flex; align-items:center; gap:12px; padding:14px 14px 6px">' + btn('ed:back', ico(IC.back, 20), { aria: 'Back', bg: '#fff' }) + '<span style="font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">Walls</span></div>';
      const wl = ed.walls || {}; side += '<div style="margin-top:10px"></div>' + box(FL_SIDES.map((q, i) => (i ? sep : '') + row(ed.pair && q[0] === 'right' ? 'Between' : q[1], '<div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF; width:228px; flex-shrink:0">' + FL_SIDE_K.map((k) => '<button type="button" data-fl="ed:side:' + q[0] + ',' + k[0] + '" aria-pressed="' + (wl[q[0]] === k[0]) + '" style="pointer-events:auto; flex:1; height:44px; border:0; border-radius:11px; background:' + (wl[q[0]] === k[0] ? '#fff' : 'transparent') + '; box-shadow:' + (wl[q[0]] === k[0] ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (wl[q[0]] === k[0] ? 600 : 500) + '; color:' + ink + '; cursor:pointer">' + k[1] + '</button>').join('') + '</div>')).join(''));
    } else {
      // ----- the pen type's card -----
      if (ed.mode === 'new') side += '<div style="height:8px"></div>' + box(row('Name', '<input data-fl-in="edname" aria-label="Name" maxlength="28" autocomplete="off" spellcheck="false" placeholder="Required" value="' + esc(ed.nameTxt || '') + '" style="width:190px; height:44px; box-sizing:border-box; border:1.5px solid ' + (ed.nameErr ? '#B3382C' : line) + '; border-radius:12px; background:#fff; padding:0 12px; font:inherit; font-size:14px; font-weight:500; color:' + ink + '; outline:none"/>'));
      head = '<div style="padding:18px 18px 2px; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">' + (ed.mode === 'new' ? 'New pen type' : 'Pen details') + '</div>';
      const fx = kind === 'stall' ? this.flEdFitAx(ed.parts) : {}, fitR = (k) => row(k === 'w' ? 'Width, m' : 'Depth, m', '<span style="width:154px; text-align:center; font-size:14px; color:' + mut + '">' + mt(ed[k]) + '</span>');
      if (kind === 'group') side += '<div style="height:8px"></div>' + box(row('Pigs per pen', step('per', null, ed.tedper != null ? ed.tedper : String(ed.per), 'Pigs per pen', { d: 1, key: 'edper' })));
      if (this.flEdPairs(ed) && (ed.mode === 'new' || ed.pair)) { const can = ed.mode === 'new'; side += '<div style="margin-top:12px"></div>' + box(row(two('Built as a pair', can ? 'Two mirrored pens that share a wall' : 'Set when the pen type is made'), onOff('ed:pair', !!ed.pair, 'Built as a pair', !can), { off: !can })); }
      const lives = lab('Lives here') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + FL_USES.map((u) => chip('ed:use:' + u[0], ed.uses.indexOf(u[0]) >= 0, u[1])).join('') + '</div>';
      // the parts in the pen: each opens its own card
      const line1 = (a, ic, t, sub) => '<button type="button" data-fl="' + a + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:52px; padding:0 8px 0 12px; border:0; background:transparent; font:inherit; color:' + ink + '; cursor:pointer; text-align:left"><span style="width:32px; height:32px; border-radius:9px; background:#EEF0E6; color:' + green + '; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + ico(ic, 18) + '</span><span style="flex:1; min-width:0; font-size:14px; font-weight:500">' + t + '</span><span style="font-size:13px; color:' + mut + '; white-space:nowrap">' + sub + '</span><span style="color:#9AA396; display:inline-flex">' + ico(IC.chev, 18) + '</span></button>';
      side += (kind === 'group' || ed.mode === 'new' ? lab('In the pen') : '<div style="height:8px"></div>') + box(line1('ed:floorcard', 'M3 17l9-11 9 11z M7.5 17l6.5-8.5 M12 17l4-5.5', 'Floor', (FL_FLOORS.find((q) => q[0] === ed.floor.kind) || FL_FLOORS[1])[1]) + (kind === 'stall' ? '' : sep + line1('ed:wallcard', 'M3 7h18v11H3z M3 12.5h18 M9 7v5.5 M15 12.5V18', 'Walls', this.flEdWallsWord(ed))) + ed.parts.map((p, i) => [p, i, FL_PARTS.findIndex((x) => x.k === p.kind)]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(([p, i]) => { /* (always in the order of Add part, whatever was moved last) */ const f = FL_PARTS.find((x) => x.k === p.kind) || FL_PARTS[0], nS = p.kind === 'stalls' ? (p.n || 1) * this.flEdRowsOf(p) : 0, t = p.kind === 'stalls' ? (nS === 1 ? 'Stall' : nS + ' stalls') : p.kind === 'area' ? esc((p.opt && p.opt.name) || 'Area') : p.kind === 'drinker' && p.opt && p.opt.n > 1 ? p.opt.n + ' drinkers' : this.flEdCalled(p);
        return sep + '<button type="button" data-fl="ed:part:' + i + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:52px; padding:0 8px 0 12px; border:0; background:transparent; font:inherit; color:' + ink + '; cursor:pointer; text-align:left"><span style="width:32px; height:32px; border-radius:9px; background:#EEF0E6; color:' + green + '; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + ico(f.ic, 18) + '</span><span style="flex:1; min-width:0; font-size:14px; font-weight:500">' + t + '</span><span style="font-size:13px; color:' + mut + '; white-space:nowrap">' + esc(this.flEdWhere(ed, p)) + '</span><span style="color:#9AA396; display:inline-flex">' + ico(IC.chev, 18) + '</span></button>'; }).join('') + sep + line1('ed:addpart', IC.plus, 'Add part', ''));
      side += exact(mt(ed.w) + ' × ' + mt(ed.l) + ' m', [fx.w ? fitR('w') : row('Width, m', fld('edw', ed.tedw != null ? ed.tedw : mt(ed.w), 'Width in metres')), fx.l ? fitR('l') : row('Depth, m', fld('edl', ed.tedl != null ? ed.tedl : mt(ed.l), 'Length in metres')), row(kind === 'stall' ? 'Stall height, m' : 'Wall height, m', fld('edwh', ed.tedwh != null ? ed.tedwh : mt(ed.wallH || 100), kind === 'stall' ? 'Stall height in metres' : 'Wall height in metres'))]);
      // (turning or mirroring the whole pen comes after its numbers and its parts)
      { const rn = ed.mode === 'edit' && ed.lane != null && ((this.flGeom() || { lanes: [] }).lanes[ed.lane] || {}), ru0 = rn && rn.runs && rn.runs[ed.run], inPairs = !!ru0 && ru0.n > 1 && /mirror/.test(ru0.pattern || rn.pattern || ''); const b = (k, ic, t, sub) => '<button type="button" data-fl="' + k + '" style="pointer-events:auto; display:flex; align-items:center; gap:10px; width:100%; min-height:52px; padding:0 14px; border:0; background:transparent; font:inherit; font-size:14px; font-weight:500; color:' + ink + '; cursor:pointer; text-align:left">' + ico(ic, 18) + (sub ? '<span>' + t + '<span style="display:block; font-size:12px; font-weight:400; color:' + mut + '">' + sub + '</span></span>' : t) + '</button>', two2 = [this.flEdTurnable(ed) ? b('ed:quarter', IC.turn, 'Turn the pen a quarter') : '', this.flEdLopsided(ed) ? b('ed:mirror', 'M12 4v16 M8.5 8L4 12l4.5 4z M15.5 8l4.5 4-4.5 4z', 'Swap left and right', inPairs ? 'Every second pen is mirrored' : '') : ''].filter(Boolean); if (two2.length) side += '<div style="margin-top:12px"></div>' + box(two2.join(sep)); }
      side += lives;
    }
    const foot = !!(ed.card && !ed.tray), footer = !foot ? (ed.err ? '<div style="padding:8px 16px 12px; font-size:13px; color:#B3382C">' + esc(ed.err) + '</div>' : '') : (ed.err ? '<div style="padding:0 16px 8px; font-size:13px; color:#B3382C">' + esc(ed.err) + '</div>' : '') + '<div style="display:flex; gap:10px; padding:10px 12px 12px; border-top:1px solid ' + line + '">' + btn('ed:cancel', 'Cancel', { bg: '#fff', w: 0, pad: '0 20px', st: '; flex:1' }) + btn('ed:keep', 'Save', { bg: ink, color: '#fff', fw: 600, pad: '0 20px', st: '; flex:1' }) + '</div>';
    out.push('<div data-edcard="' + (ed.tray ? 'tray' : pk ? 'part' : 'type') + '" style="position:absolute; right:12px; top:84px; max-height:calc(100% - 96px); width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column">' + head + '<div data-scroll="e' + (ed.tray ? 'tray' : ed.sel != null ? ed.sel + ':' + ((ed.parts[ed.sel] || {}).kind || '') : ed.card && ed.card.floor ? 'floor' : ed.card && ed.card.walls ? 'walls' : '') + '" style="flex:0 1 auto; min-height:0; overflow:auto; padding:0 12px 12px">' + side + '</div>' + footer + '</div>');
    if (ed.msg) { const mx = Math.round((this.W - 376 - 320) / 2); out.push(card('left:' + mx + 'px; bottom:26px; width:320px; padding:10px 18px; font-size:14px; font-weight:500; text-align:center', esc(ed.msg))); }
    // the question, once, when the run has other pens
    if (ed.ask) {
      const a = ed.ask, tick = '<button type="button" data-fl="ed:as" role="checkbox" aria-checked="' + !!ed.saveAs + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:48px; padding:0 4px; border:0; background:transparent; font:inherit; font-size:14px; color:' + ink + '; cursor:pointer; text-align:left"><span style="width:24px; height:24px; border-radius:7px; border:1.5px solid ' + (ed.saveAs ? green : '#B5BCB3') + '; background:' + (ed.saveAs ? green : '#fff') + '; color:#fff; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0">' + (ed.saveAs ? ico(IC.check, 16) : '') + '</span>Save as a pen type</button>';
      const nm = ed.saveAs ? '<input data-fl-in="edas" aria-label="Pen type name" maxlength="28" placeholder="Name this pen type" value="' + esc(ed.asName || '') + '" style="width:100%; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; background:#fff; font:inherit; font-size:14px; color:' + ink + '; padding:0 12px; outline:none; margin:2px 0 6px"/>' : '';
      out.push('<div data-fl="ed:cancel" style="position:absolute; inset:0; pointer-events:auto; background:rgba(236,238,229,.55)"></div>' + card('left:' + Math.round((this.W - 376 - 380) / 2) + 'px; top:50%; width:380px; transform:translateY(-50%); padding:18px 18px 14px; z-index:3',
        '<div style="font-size:17px; font-weight:600; letter-spacing:-.01em; margin-bottom:8px">' + (a.n === 2 && a.otherCode ? 'Apply to ' + esc(a.otherCode) + ' too?' : 'Apply to the other ' + a.other + ' in this run?') + '</div>' +
        tick + nm + (ed.err ? '<div style="font-size:13px; color:#B3382C; padding:2px 4px 4px">' + esc(ed.err) + '</div>' : '') +
        '<div style="display:flex; gap:10px; margin-top:8px">' + btn('ed:all', a.n === 2 ? 'Apply to both' : 'Apply to all ' + a.n, { bg: ink, color: '#fff', fw: 600, st: '; flex:1' }) + btn('ed:one', 'Only ' + esc(a.code), { bg: tint, fw: 600, st: '; flex:1' }) + '</div>'));
    }
    return '<svg width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; pointer-events:none" aria-hidden="true"></svg>' + out.join('');
  },
  // Custom pen type: the types to start from, the farm's own too, on the editor's own screen
  flNpHtml(H) {
    const tint = H.tint;
    return H.card('left:12px; right:12px; top:12px; height:60px; display:flex; align-items:center; gap:2px; padding:0 8px 0 18px;', '<span style="font-size:17px; font-weight:600; letter-spacing:-.01em">Custom pen type</span><span style="flex:1"></span>' + H.btn('ed:cancel', 'Cancel', { bg: tint, pad: '0 16px' })) +
      '<div data-edcard="start" style="position:absolute; right:12px; top:84px; max-height:calc(100% - 96px); width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column">' + this.flPanel(this.flRoom(), this.flGeom(), [], H) + '</div>';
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
