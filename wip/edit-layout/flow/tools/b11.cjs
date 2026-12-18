const P=require('./pp.cjs');const R=String.raw;
P('flow.ui.js',[
[R`  flEnsureBase(rid) {
    const r = rid ? this.roomById(rid) : this.flRoom(); if (!r || (r.outline && r.outline.length)) return;
    const g = this.E.roomGeom(r, this.tmap()); if (!g) return;
    this.E.applyOps(this.M(), [{ op: 'set_room_size', room: r.id, w: Math.round(g.W), l: Math.round(g.L) }], { mutate: true });`,
R`  flEnsureBase(rid, mn) {
    const r = rid ? this.roomById(rid) : this.flRoom(); if (!r || (r.outline && r.outline.length)) return;
    const g = this.E.roomGeom(r, this.tmap()); if (!g) return; mn = mn || {};
    this.E.applyOps(this.M(), [{ op: 'set_room_size', room: r.id, w: Math.round(Math.max(g.W, mn.w || 0)), l: Math.round(Math.max(g.L, mn.l || 0)) }], { mutate: true });`],
[R`    this.flEnsureBase('g2');
    this.base = this.snapshot(); this.histReset();`, R`    this.flEnsureBase('g2', { w: 900, l: 2400 });
    this.base = this.snapshot(); this.histReset();`],
]);
