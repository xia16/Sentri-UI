module.exports=[
// geom keeps what the flow needs
["lanes: g.lanes.map((l) => ({ i: l.i, name: l.name, gap: l.gap, x0: l.x0 * k,","lanes: g.lanes.map((l) => ({ voff: (l.voff || 0) * k, inline: l.inline, empty: l.empty, cont: l.cont, root: l.root, i: l.i, name: l.name, gap: l.gap, x0: l.x0 * k,"],
// frame tick
["    this.renderer.render(this.scene, this.camera);\n    this.placeLabels();\n    this.placeToast();","    this.renderer.render(this.scene, this.camera);\n    this.placeLabels();\n    if (this.flowOn && this.flowOn(u)) this.flowTick(); else if (this.flowHide) this.flowHide();\n    this.placeToast();"],
// click
["      if (d.onLabel) this.unshield();\n      const u = this.ui();\n      if (d.kind === 'room') {","      if (d.onLabel) this.unshield();\n      const u = this.ui();\n      if (this.flowOn(u) && d.kind !== 'orbit' && !d.moved && d.btn === 0 && this.flowClick(e, d, pick(e), ground(e))) return;\n      if (d.kind === 'room') {"],
// back and esc
["  goUp(hard) {\n    if (this.gpS && this.gpS()) { this.gpAct('esc'); return; }","  goUp(hard) {\n    if (!hard && this.flowOn() && this.flUp()) return;\n    if (this.gpS && this.gpS()) { this.gpAct('esc'); return; }"],
["  esc() {\n    const u = this.ui();\n    if (this.cancelTask()) return;","  esc() {\n    const u = this.ui();\n    if (this.flowOn(u) && this.flEsc()) return;\n    if (this.cancelTask()) return;"],
["    this.hoverRoom = ''; this.hoverChip = null; this.hoverPen = null;\n    this.updateSel(n);\n    this.sizeGrid();\n    if (this.IP) { this.put(this.viewClear()); this.pigsEnter(id); }","    this.hoverRoom = ''; this.hoverChip = null; this.hoverPen = null;\n    this.updateSel(n);\n    this.sizeGrid();\n    if (this.FLOWMODE) this.flowReset();\n    if (this.IP) { this.put(this.viewClear()); this.pigsEnter(id); }"],
// panel suppressed
["  edTopBar(u) {\n    if (this.edMapTask(u)) return '';","  edTopBar(u) {\n    if (this.flowOn(u)) return '';\n    if (this.edMapTask(u)) return '';"],
// pick lane
["  pickLane(roomId, i) {\n    const r = this.roomById(roomId);","  pickLane(roomId, i) {\n    if (this.flowOn()) { if (performance.now() - (this.flNoPick || 0) > 250) this.flSelect({ lane: i, run: null }); return; }\n    const r = this.roomById(roomId);"],
// paint
["      rm.im.setColorAt(i, c);\n    });","      if (this.flowOn(u) && rm.id === u.roomId) { const F = this.FL, sl = F && F.sel && F.sel.lane === p.lane && (F.sel.run == null || F.sel.run === p.run); c.set(p.out || p.bad ? '#E3A79C' : sl ? '#A9B88F' : '#CCD3BF'); if (this.hoverPen && this.hoverPen.code === p.code) c.offsetHSL(0, 0, -0.03); }\n      rm.im.setColorAt(i, c);\n    });"],
// labels
["      else if (k === 'room') want = !(roomView && L.roomId === u.roomId);","      else if (k === 'room') want = !(roomView && L.roomId === u.roomId) && !(roomView && this.flowOn(u));"],
["      else if (k === 'pen') {\n        if (nearRooms[L.roomId]) {","      else if (k === 'pen' && roomView && this.flowOn(u) && L.roomId === u.roomId) { want = L.pen.shape == null && (L.pen.j + 1) % 5 === 0; }\n      else if (k === 'pen') {\n        if (nearRooms[L.roomId]) {"],
// insets
["    if (this.ovEdOn && this.ovEdOn(u) && u.view === 'room' && this.edMapTask && this.edMapTask(u)) {","    if (this.flowOn && this.flowOn(u)) { return { l: 28, t: 96, b: 64, r: 384 }; }\n    if (this.ovEdOn && this.ovEdOn(u) && u.view === 'room' && this.edMapTask && this.edMapTask(u)) {"],
// camera
["  presetFor(u) {\n    const TOP = 1.5702;\n    if (u.view === 'room') {","  presetFor(u) {\n    const TOP = 1.5702;\n    if (u.view === 'room' && this.flowOn(u) && this.FL && this.FL.zoom) { const ff = this.flFrame(u); if (ff) return ff; }\n    if (u.view === 'room') {"],
// start
["  eff(start) {\n","  eff(start) {\n    if (/^lay/.test(start)) return start === 'layfarm' ? 'saved' : 'lane';\n"],
["    const start = this.props.start || 'saved';\n    this.applied = start;","    const start = this.props.start || 'saved';\n    this.applied = start;\n    this.FLOWMODE = /^lay/.test(start); this.FL = null; this.flEl = null; this.flTh = null;"],
["    if (e === 'lane') { this.roomById('g2').lanes[2] = { runs: [{ type: 'gest', n: 12 }, { type: 'group', n: 10 }] }; }","    if (e === 'lane') { this.roomById('g2').lanes[2] = { runs: [{ type: 'gest', n: 12 }, { type: 'group', n: 10 }] }; }\n    if (this.FLOWMODE) { if (start === 'layfarm') { d.vm = 'edit'; this.FL = this.flNew(); } else this.flowSetup(start, d); }"],
];
