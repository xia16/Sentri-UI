// flow.yard.js: the ground of a zone (round 31). It is as large as it was drawn, and its four edges are pulled like the walls of a room.
// Until now the drawn size was thrown away: every zone came out at 48 x 32 m, and shrank to a strip round its first room.

const YARD_SIDES = ['x0', 'x1', 'z0', 'z1'];
// the size of a piece of ground as one says it: '48 × 32 m'. rc in metres. Pure.
function yardSay(rc) { return Math.round(rc.x1 - rc.x0) + ' × ' + Math.round(rc.z1 - rc.z0) + ' m'; }
// where the first room (w wide, l long, its door on the side of z1) goes on the ground rc of a zone: 3 m from the corner that leaves the ground in one piece for the
// copies beside it and for a second row across a corridor. In the middle the way it does not fit, null when a room stands there. In metres. Pure.
function yardCorner(rc, w, l, fs) {
  const at = (lo, hi, n) => (hi - lo < n + 5.99 ? Math.round((lo + hi - n) * 50) / 100 : Math.round((lo + 3) * 100) / 100), p = { x: at(rc.x0, rc.x1, w), z: at(rc.z0, rc.z1, l) };
  return fs.some((f) => p.x < f.x1 && p.x + w > f.x0 && p.z < f.z1 && p.z + l > f.z0) ? null : p;
}
Object.assign(Component.prototype, {
  // the zone in view (none while something is being added or a room of it is open)
  yardOf(u) { u = u || this.ui(); return this.FLOWMODE && u.vm === 'edit' && u.view === 'farm' && u.zoneId && !u.secId && !u.tool && !this.plcPick ? this.zoneById(u.zoneId) : null; },
  // the dots in the middle of its edges, for the marks of flow.paths.js: while its card is open, or while it has no rooms. An edge whose middle is off
  // the screen, or under a name, has its dot further along it
  yardDots(u) {
    const z = this.yardOf(u), rc = z && this.rectOf('zone', z.id); if (!rc || (!(this.plc && this.plc.kind === 'zone') && this.M().rooms.some((r) => this.zoneOfRoom(r) === z.id))) return [];
    if (this.yardOn && this.yardT) return YARD_SIDES.map((s, i) => { const x = s[0] === 'x', t = this.yardT[i]; return { k: 'yd', i: i, x: x ? rc[s] : rc.x0 + (rc.x1 - rc.x0) * t, z: x ? rc.z0 + (rc.z1 - rc.z0) * t : rc[s] }; });
    const key = this.pathCamSig() + JSON.stringify(rc) + (this.plc ? 1 : 0); if (this.yardK === key && this.yardV) return this.yardV; this.yardK = key; this.yardT = [];
    const tags = [...this.labels.values()].map((L) => (L.el && L.el.offsetParent ? L.el.getBoundingClientRect() : null)).filter((r) => r && r.width);
    const W = (this.W || 950) - (this.plc ? 376 : 0), H = this.H || 600, b = this.renderer.domElement.getBoundingClientRect();
    return (this.yardV = YARD_SIDES.map((s, i) => { const x = s[0] === 'x'; let p = null; this.yardT[i] = 0.5; for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75, 0.16, 0.84]) { const q = x ? { x: rc[s], z: rc.z0 + (rc.z1 - rc.z0) * t } : { x: rc.x0 + (rc.x1 - rc.x0) * t, z: rc[s] }, c = this.pathScr(q.x, q.z), cx = c.x - b.left, cy = c.y - b.top; if (!p) p = q; if (cx > 20 && cx < W - 20 && cy > 104 && cy < H - 90 && !tags.some((r) => c.x > r.left - 14 && c.x < r.right + 14 && c.y > r.top - 14 && c.y < r.bottom + 14)) { p = q; this.yardT[i] = t; break; } } return { k: 'yd', i: i, x: p.x, z: p.z }; }));
  },
  yardCur(i) { const z = this.yardOf(), rc = z && this.rectOf('zone', z.id), s = YARD_SIDES[i]; if (!rc) return 'grab'; const a = this.pathScr(rc.x0, rc.z0), q = s[0] === 'x' ? this.pathScr(rc.x1, rc.z0) : this.pathScr(rc.x0, rc.z1); return this.flGripCur({ x: q.x - a.x, y: q.y - a.y }); },
  // one edge is pulled: only that edge moves. It stops 3 m from the rooms of the zone, and before another zone
  yardPull(ev, i) {
    const z = this.yardOf(), rc = z && this.rectOf('zone', z.id), s = YARD_SIDES[i]; if (!rc || !s) return;
    const M = this.M(), was = JSON.stringify(z), d = s[1] === '0' ? -1 : 1, c = { x: (rc.x0 + rc.x1) / 2, z: (rc.z0 + rc.z1) / 2 }, key = 'fl:yard:' + z.id + ':' + Date.now(), at = (x) => (s[0] === 'x' ? this.pathScr(rc[s] + d * x, c.z) : this.pathScr(c.x, rc[s] + d * x)); let last = 0;
    const back = () => { Object.keys(z).forEach((k) => delete z[k]); Object.assign(z, JSON.parse(was)); };
    const go = (m) => { back(); this.say('Change the size of ' + z.name, key); const o = { op: 'set_zone_edge', zone: z.id, side: s, at: Math.round((rc[s] + d * m) * 100) }, r = this.E.applyOps(M, [o], { mutate: true }); if (r.problems.length) back(); return !r.problems.length; };
    const show = () => { this.bump(); this.sync([]); this.disp = this.disp || {}; this.disp[z.id] = Object.assign({}, this.rectOf('zone', z.id)); this.buildPatches(); this.ovLast = null; if (this.ovPaint) this.ovPaint(); /* (the size in the bar goes along) */ this.dirty = true; };
    // Esc while the dot is held: the zone is as large as it was, there is no step to undo, and what the hand does until it lets go counts for nothing
    let off = false; this.yardEsc = () => { if (off) return; off = true; last = 0; const h = this.hist, top = h && h.past[h.past.length - 1]; back(); this.yardOn = false; show(); this.hlbl = ''; if (top && top.key === key && top.json === this.hjson()) { h.past.pop(); h.cur = top.json; } };
    this.flEdgePull(ev, at, (x) => { const m = Math.round(x); if (off || m === last) return; if (!go(m)) { go(last); return; } last = m; this.yardOn = true; show(); },
      (moved) => { this.yardOn = false; this.yardEsc = null; if (moved && last > 0) this.yardTake(z); this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.ovLast = null; if (this.ovPaint) this.ovPaint(); this.dirty = true; return true; });
  },
  // rooms of no zone that now stand on its ground belong to it, as when they are dragged onto it
  yardTake(z) {
    const b = this.rectOf('zone', z.id), M = this.M(), rs = M.rooms.filter((r) => { if (r.section || r.zone || !r.at) return false; const f = this.fp(r); return f.x0 > b.x0 && f.x1 < b.x1 && f.z0 > b.z0 && f.z1 < b.z1; }); if (!rs.length) return;
    rs.forEach((r) => { r.zone = z.id; }); this.bump(); this.sync([]); this.showToast((rs.length === 1 ? rs[0].name + ' is' : rs.length + ' rooms are') + ' now in ' + z.name);
  },
  // the button for the first room stands on the ground it is for, also after the map was moved
  yardFirst(u) {
    const el = this.pathEl && this.pathEl.querySelector('[data-pfirst] > div'), z = el && this.yardOf(u), rc = z && this.rectOf('zone', z.id); if (!el) return; let tx = 0, ty = 0;
    if (rc) { const b = this.renderer.domElement.getBoundingClientRect(), c = this.pathScr((rc.x0 + rc.x1) / 2, (rc.z0 + rc.z1) / 2), W = el.offsetWidth, H = this.H || 600; tx = Math.max(110, Math.min(W - 110, c.x - b.left)) - W / 2; ty = Math.max(130, Math.min(H - 130, c.y - b.top)) - H / 2; }
    const t = 'translate(' + Math.round(tx) + 'px, calc(-50% + ' + Math.round(ty) + 'px))'; if (el.style.transform !== t) el.style.transform = t;
  },
  yardSize(u) { const z = this.yardOf(u), rc = z && this.rectOf('zone', z.id); return rc ? yardSay(rc) : ''; }
});
