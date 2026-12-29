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
// how far the value v is from the nearest edge along a ('x' or 'z') of the boxes fs, null when none is within tol. In metres. Pure.
function yardEdge(a, v, fs, tol) { let b = null; fs.forEach((f) => [f[a + '0'], f[a + '1']].forEach((e) => { const d = Math.round((e - v) * 1000) / 1000; if (Math.abs(d) <= tol && (b == null || Math.abs(d) < Math.abs(b))) b = d; })); return b; }
// the boxes fs that a piece of ground b can stand in line with: each says how far away that still means something (far). Pure.
function yardNear(b, fs) { return fs.filter((f) => Math.max(f.x0 - b.x1, b.x0 - f.x1, 0) + Math.max(f.z0 - b.z1, b.z0 - f.z1, 0) <= f.far); }
// how far a whole box is pulled each way, by whichever of its two edges is nearer to a line: { x, z }, null where nothing pulls. Pure.
function yardHold(b, fs, tol) { const n = yardNear(b, fs), one = (a) => [b[a + '0'], b[a + '1']].map((v) => yardEdge(a, v, n, tol)).filter((d) => d != null).sort((p, q) => Math.abs(p) - Math.abs(q))[0]; const x = one('x'), z = one('z'); return { x: x == null ? null : x, z: z == null ? null : z }; }
// the lines the edges of b stand in now, at most one each way, along both pieces of ground: [[x0, z0, x1, z1]]. Pure.
function yardLines(b, fs) {
  const o = []; ['x', 'z'].forEach((a) => {
    const c = a === 'x' ? 'z' : 'x'; let l = null; yardNear(b, fs).forEach((f) => [a + '0', a + '1'].forEach((k) => {
      if (yardEdge(a, b[k], [f], 0.015) == null) return; const lo = Math.min(b[c + '0'], f[c + '0']), hi = Math.max(b[c + '1'], f[c + '1']), v = hi - lo + (f.far < 30 ? 1000 : 0); if (!l || v < l.v) l = { v: v, at: b[k], lo: lo, hi: hi };
    }));
    if (l) o.push(a === 'x' ? [l.at, l.lo, l.at, l.hi] : [l.lo, l.at, l.hi, l.at]);
  }); return o;
}
// does the box q ({ l, r, t, b }) come within m of a piece of ground without a dent, as its corners [x, y] on the screen? Pure.
function yardOnQuad(q, c, m) {
  const B = [[q.l - m, q.t - m], [q.r + m, q.t - m], [q.r + m, q.b + m], [q.l - m, q.b + m]], off = (A, C) => A.some((p, i) => { const n = A[(i + 1) % A.length], nx = n[1] - p[1], ny = p[0] - n[0], d = (s) => (s[0] - p[0]) * nx + (s[1] - p[1]) * ny, k = Math.sign(A.reduce((a, s) => a + d(s), 0)); return !!k && C.every((s) => d(s) * k <= 0); }); return !off(B, c) && !off(c, B);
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
  // what the edges of a zone or a section (k 'zone' or 'sec', id: the one in the hand, '' for a new one) line up with: the other grounds up to 60 m off, and walls of rooms, as those of a room do
  yardBy(k, id) {
    const M = this.M(), o = [], me = id && this.rectOf(k, id), own = k === 'zone' ? id : id ? (this.secById(id) || {}).zone : this.ui().zoneId, put = (b, far) => { if (b) o.push({ x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, far: far }); };
    M.zones.forEach((z) => { if (z.id !== own) put(this.rectOf('zone', z.id), 60); }); if (k !== 'zone') M.sections.forEach((q) => { if (q.id !== id) put(this.rectOf('sec', q.id), 60); });
    M.rooms.forEach((r) => { const f = r.at && this.fp(r); if (f && !(me && this.overlaps(f, me, 0))) put(f, 15); }); return o;
  },
  // the pull is as short as that of a room (12 px), and a gap of 1 m can be left at any zoom
  yardTol(b) { return Math.min(0.75, this.flPull((b.x0 + b.x1) * 50, (b.z0 + b.z1) * 50) / 100); },
  // the thin line, as for a room
  yardLine(b, fs) { const l = b ? yardLines(b, fs) : []; this.upL = l.length ? { k: 'y' + l.map((q) => q.map((v) => Math.round(v * 100)).join()).join('/'), l: l } : null; this.dirty = true; },
  // a zone or a section carried dx, dz (metres) from its place: the whole metres it goes, or the place where an edge meets a line
  yardCarry(d, dx, dz) {
    const rc = this.rectOf(d.pk === 'zone' ? 'zone' : 'sec', d.pid), o = { dx: d.kx = this.stepAt(dx, d.kx || 0, 1), dz: d.kz = this.stepAt(dz, d.kz || 0, 1) }; if (!rc) return o;
    const b = { x0: rc.x0 + dx, z0: rc.z0 + dz, x1: rc.x1 + dx, z1: rc.z1 + dz }, h = yardHold(b, d.yb || (d.yb = this.yardBy(d.pk === 'zone' ? 'zone' : 'sec', d.pid)), this.yardTol(b)), cm = (v) => Math.round(v * 100) / 100;
    return { dx: h.x == null ? o.dx : cm(dx + h.x), dz: h.z == null ? o.dz : cm(dz + h.z), held: h.x != null || h.z != null };
  },
  yardCur(i) { const z = this.yardOf(), rc = z && this.rectOf('zone', z.id), s = YARD_SIDES[i]; if (!rc) return 'grab'; const a = this.pathScr(rc.x0, rc.z0), q = s[0] === 'x' ? this.pathScr(rc.x1, rc.z0) : this.pathScr(rc.x0, rc.z1); return this.flGripCur({ x: q.x - a.x, y: q.y - a.y }); },
  // one edge is pulled: only that edge moves. It stops 3 m from the rooms of the zone, before another zone and before the yard road
  yardPull(ev, i) {
    const z = this.yardOf(), rc = z && this.rectOf('zone', z.id), s = YARD_SIDES[i]; if (!rc || !s) return;
    const M = this.M(), H0 = this.hull, was = JSON.stringify(z), d = s[1] === '0' ? -1 : 1, c = { x: (rc.x0 + rc.x1) / 2, z: (rc.z0 + rc.z1) / 2 }, key = 'fl:yard:' + z.id + ':' + Date.now(), at = (x) => (s[0] === 'x' ? this.pathScr(rc[s] + d * x, c.z) : this.pathScr(c.x, rc[s] + d * x)); let last = 0;
    const back = () => { Object.keys(z).forEach((k) => delete z[k]); Object.assign(z, JSON.parse(was)); };
    // (the ground is kept as a middle and a size in cm: an odd size would shift the edge on the other side by half a cm, onto a zone it touches)
    const even = (v) => { const e = Math.round(v * 100), o = Math.round(rc[s[0] + (s[1] === '0' ? '1' : '0')] * 100); return (e - o) % 2 ? e - d : e; };
    // (the yard road runs along another zone: this one keeps off it, as a new zone does, unless it lies on it already)
    const RD = this.pathRoad(), rd0 = RD && this.siteRoad().id !== z.id ? { x0: RD.x0, x1: RD.x1, z0: RD.z, z1: RD.z + 5 } : null, onRd = (q) => !!rd0 && q.x0 < rd0.x1 - 0.01 && q.x1 > rd0.x0 + 0.01 && q.z0 < rd0.z1 - 0.01 && q.z1 > rd0.z0 + 0.01, road = onRd(rc) ? null : rd0;
    const go = (m) => { back(); if (road && onRd(Object.assign({}, rc, { [s]: rc[s] + d * m }))) return false; this.say('Change the size of ' + z.name, key); const o = { op: 'set_zone_edge', zone: z.id, side: s, at: even(rc[s] + d * m) }, r = this.E.applyOps(M, [o], { mutate: true }); if (r.problems.length) back(); return !r.problems.length; };
    const show = () => { this.bump(); this.sync([]); this.disp = this.disp || {}; this.disp[z.id] = Object.assign({}, this.rectOf('zone', z.id)); this.buildPatches(); this.ovLast = null; if (this.ovPaint) this.ovPaint(); /* (the size in the bar goes along) */ this.dirty = true; };
    // Esc while the dot is held: the zone is as large as it was, there is no step to undo, and what the hand does until it lets go counts for nothing
    let off = false; this.yardEsc = () => { if (off) return; off = true; last = 0; const h = this.hist, top = h && h.past[h.past.length - 1]; back(); this.yardOn = false; this.upL = null; show(); this.hlbl = ''; if (top && top.key === key && top.json === this.hjson()) { h.past.pop(); h.cur = top.json; this.put({ hn: (this.ui().hn || 0) + 1 }); /* (the arrow at the top says the step before) */ } };
    // (whole metres from where the edge was, or the line of another piece of ground when that is near; before another zone it stops at that zone's edge)
    const by = this.yardBy('zone', z.id), a = s[0], N = Object.assign({}, rc), put = (v) => { N[s] = v; return N; }, line = () => { const q = this.rectOf('zone', z.id); this.yardLine(last && q, by); };
    const to = (x) => { const e = rc[s] + d * x, q = yardEdge(a, e, yardNear(put(e), by), this.yardTol(Object.assign({}, N, { [a + '0']: e, [a + '1']: e }))); return q == null ? this.stepAt(x, last, 1) : Math.round((x + d * q) * 100) / 100; };
    const stop = (m) => { const c = a === 'x' ? 'z' : 'x', l = this.M().zones.filter((q) => q.id !== z.id).map((q) => this.rectOf('zone', q.id)).concat(road || []).filter((f) => f && f[c + '0'] < rc[c + '1'] - 0.01 && f[c + '1'] > rc[c + '0'] + 0.01).map((f) => Math.round(d * (f[a + (d > 0 ? '0' : '1')] - rc[s]) * 100) / 100).filter((v) => v > 0 && v < m); return l.length ? Math.min(...l) : last; };
    this.flEdgePull(ev, at, (x) => { if (off) return; let m = to(x); if (m === last) return; if (!go(m)) { m = stop(m); if (!go(m)) { go(last); return; } if (m === last) return; } last = m; this.yardOn = true; show(); line(); },
      (moved) => { this.yardOn = false; this.yardEsc = null; this.upL = null; if (moved && last > 0) this.yardTake(z, H0, key); this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.ovLast = null; if (this.ovPaint) this.ovPaint(); this.dirty = true; if (moved && last) this.yardSeen(); return true; });
  },
  // an edge that was pulled under a bar or out of the map has its dot there: the view moves until the zone is in sight as a whole, and every dot can be taken
  yardSeen() {
    const b = this.renderer.domElement.getBoundingClientRect(), R = 14, bars = this.nmBarL || [];
    if (this.yardDots().some((d) => { const p = this.pathScr(d.x, d.z), x = p.x - b.left, y = p.y - b.top; return x < R || x > this.W - R || y < R || y > this.H - R || bars.some((q) => x > q.l - R && x < q.r + R && y > q.t - R && y < q.b + R); })) this.reframe(500);
  },
  // rooms and sections of no zone that now stand on its ground, or on a part of it, belong to it, as when they are put down there. hull: the grounds before
  yardTake(z, hull, key) {
    const t = this.plcTake({ zone: Object.assign({}, hull.zone, { [z.id]: null }) }); if (!t.got.length) return; this.say('Change the size of ' + z.name, key); this.bump(); this.sync([]); this.showToast([this.plcSays(t.got), t.say].filter(Boolean).join(' · '));
  },
  // the button for the first room stands on the ground it is for, also after the map was moved. Where that is small on the screen it stands beside it. It never lies on a name, a dot, a room or a bar
  yardFirst(u) {
    const el = this.pathEl && this.pathEl.querySelector('[data-pfirst] > div'), bt = el && el.firstElementChild, rc = bt && (u.secId ? this.rectOf('sec', u.secId) : u.zoneId ? this.rectOf('zone', u.zoneId) : null); if (!rc) return;
    const b = this.renderer.domElement.getBoundingClientRect(), W = el.offsetWidth, H = this.H || 600, w = bt.offsetWidth / 2, h = bt.offsetHeight / 2, me = bt.getBoundingClientRect(), on = (x, y) => ({ l: x - w, r: x + w, t: y - h, b: y + h });
    const no = [...this.labels.values()].map((L) => (L.el && L.el.offsetParent ? L.el.getBoundingClientRect() : null)).filter((r) => r && r.width > 1).map((r) => ({ l: r.left - b.left - 6, r: r.right - b.left + 6, t: r.top - b.top - 6, b: r.bottom - b.top + 6 }))
      .concat(this.yardDots(u).map((d) => { const p = this.pathScr(d.x, d.z), x = p.x - b.left, y = p.y - b.top; return { l: x - 18, r: x + 18, t: y - 18, b: y + 18 }; }), (this.nmBarL || []).filter((q) => Math.abs(q.l + 3 - me.left + b.left) + Math.abs(q.t + 3 - me.top + b.top) > 4).map((q) => ({ l: q.l - 6, r: q.r + 6, t: q.t - 6, b: q.b + 6 })));
    const cam = this.pathCamSig(), key = [cam, W, w, JSON.stringify(rc), no.map((q) => [q.l, q.r, q.t, q.b].map(Math.round).join()).join('/')].join('|'); if (key === this.yardFk && el.style.transform) return; this.yardFk = key;
    // (names step aside from the button as it does from them: a view at rest settles in a few pictures)
    const now = performance.now(); if (this.yardFc !== cam + W || now - this.yardFt > 1500) { this.yardFc = cam + W; this.yardFn = 0; } this.yardFt = now; if (++this.yardFn > 12) return;
    const four = (f) => [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map((q) => ({ x: q[0], z: q[1] })), on2 = (l) => l.map((s) => [s.x - b.left, s.y - b.top]), R = this.M().rooms.filter((r) => r.at).map((r) => on2(this.pathCut(four(this.fp(r))))).filter((q) => q.length), c = this.pathCut(four(rc)), g = on2(c.length ? c : four(rc).map((q) => this.pathScr(q.x, q.z)));
    // (of a ground that reaches behind the eye: the middle of what is seen)
    const see = (k, n) => g.map((q) => (c.cut ? Math.max(0, Math.min(n, q[k])) : q[k])), X = see(0, W), Y = see(1, H), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    const free = (x, y) => { const q = on(x, y); return q.l >= 8 && q.r <= W - 8 && q.t >= 8 && q.b <= H - 8 && !no.some((r) => r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t) && !R.some((r) => yardOnQuad(q, r, 6)); };
    const lim = (v, m, n) => Math.max(m, Math.min(n - m, v)), cx = lim((x0 + x1) / 2, w + 8, W), cy = lim((y0 + y1) / 2, h + 8, H), L = x1 - x0 < 2 * w + 110 || y1 - y0 < 2 * h + 108 ? [] : [0, 24, -24, 48, -48].map((m) => [cx + m, cy]);
    [14, 30, 50].forEach((m) => L.push([cx, y0 - h - m], [cx, y1 + h + m], [x1 + w + m, cy], [x0 - w - m, cy])); let at = L.find((q) => free(q[0], q[1]));
    if (!at) { let d0 = 1e9; for (let x = w + 8; x <= W - w - 8; x += 16) for (let y = h + 8; y <= H - h - 8; y += 16) { const d = Math.hypot(x - cx, y - cy); if (d < d0 && free(x, y)) { d0 = d; at = [x, y]; } } }
    // (not one free place in the whole view: Add room in the bar does the same)
    bt.style.visibility = at ? '' : 'hidden'; if (!at) return; const t = 'translate(' + Math.round(at[0] - W / 2) + 'px, calc(-50% + ' + Math.round(at[1] - H / 2) + 'px))'; if (el.style.transform !== t) { el.style.transform = t; this.dirty = true; }
  },
  yardSize(u) { const z = this.yardOf(u), rc = z && this.rectOf('zone', z.id); return rc ? yardSay(rc) : ''; }
});
