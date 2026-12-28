// ======================= paths on the site, and rooms in sequence (round 9) =======================
// A path is a walkway between rooms: points in cm, site coordinates (as a room's at), width w cm (default 120): document field
// `paths`. In Edit layout, at the farm, a zone or a section, every path can be picked (its card in the side panel: width,
// length, Delete), dragged to move it, reshaped by dragging its points, deleted. Add path in the top bar draws one freely,
// point by point. Sentri can also suggest them (Add path > Suggest paths): from each room's door, round the rooms, out to the road.
// Rooms are moved by dragging them, or their name (one that fills the view: by its name); a room snaps against another so walls touch and doors line up.
// A door records what is on its other side (engine: door.to); the door card asks through flDoorTo / flDoorSetTo / flDoorOptions.
// a door's middle stays this far from the end of its wall, cm
const DOOR_HALF = 100;
// how near the wall of the next room pulls a room against it, in cm: 75 cm at most, so that a passage of 1 m can be left at any zoom
const snapGap = (tol) => Math.min(75, tol);
// where the ground of a new zone or section goes. box: as it is pointed at or drawn, in m; free: the rooms that belong to none yet, [{ id, f }]; ids: rooms that count as
// touched already; held: what is there, [{ name, b: its ground, in: the box round its rooms, or null, far: the margin stays off them too }]; pad: how far a ground reaches past its rooms; from: where the drawing
// began, or null for a click; at: the pointer. Gives { x0, z0, x1, z1, ids: the rooms it takes in, no: the name of what is in its way, or '' }. Pure.
function groundAt(box, free, ids, held, pad, from, at) {
  const E9 = 0.01, hit = (a, b) => a.x0 < b.x1 - E9 && a.x1 > b.x0 + E9 && a.z0 < b.z1 - E9 && a.z1 > b.z0 + E9, inn = (p, b) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
  const say = (b, l, no) => ({ x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, ids: l.map((q) => q.id), no: no || '' }), round = (l) => ({ x0: Math.min(...l.map((q) => q.f.x0)), z0: Math.min(...l.map((q) => q.f.z0)), x1: Math.max(...l.map((q) => q.f.x1)), z1: Math.max(...l.map((q) => q.f.z1)) });
  let got = free.filter((q) => (ids || []).indexOf(q.id) >= 0 || hit(box, q.f));
  if (got.length) {
    // (a room that lies in between the ones it takes in comes too)
    let b = round(got); for (let k = 0; k < 40; k++) { const m = free.filter((q) => got.indexOf(q) >= 0 || hit(b, q.f)); if (m.length === got.length) break; got = m; b = round(got); }
    // (two sections of one building stand wall to wall: their margins may lie on each other, their rooms not. A zone keeps its whole margin)
    const no = held.find((h) => hit(h.far ? { x0: b.x0 - pad, z0: b.z0 - pad, x1: b.x1 + pad, z1: b.z1 + pad } : b, h.in || h.b)); return say({ x0: b.x0 - pad, z0: b.z0 - pad, x1: b.x1 + pad, z1: b.z1 + pad }, got, no && no.name);
  }
  const no = held.find((h) => hit(box, h.b)); if (!no) return say(box, []);
  if (from) {
    // (drawn: it stops at the ground that is there, on the side where the drawing began)
    const on = held.find((h) => inn(from, h.b)); if (on) return say(box, [], on.name);
    let b = box; for (let k = 0; k < 40; k++) {
      const h = held.find((q) => hit(b, q.b)); if (!h) break; const o = [];
      if (from.x >= h.b.x1 - E9) o.push({ x0: h.b.x1 }); if (from.x <= h.b.x0 + E9) o.push({ x1: h.b.x0 }); if (from.z >= h.b.z1 - E9) o.push({ z0: h.b.z1 }); if (from.z <= h.b.z0 + E9) o.push({ z1: h.b.z0 });
      b = o.map((c) => Object.assign({}, b, c)).sort((p, q) => (q.x1 - q.x0) * (q.z1 - q.z0) - (p.x1 - p.x0) * (p.z1 - p.z0))[0]; if (!b) return say(box, [], h.name);
    }
    return b.x1 - b.x0 < 6 - E9 || b.z1 - b.z0 < 6 - E9 ? say(box, [], no.name) : say(b, []);
  }
  // (clicked: it moves aside, to the nearest ground that is free. Not so far that it leaves the pointer: then the place is taken)
  const all = held.map((h) => h.b).concat(free.map((q) => q.f)), w = box.x1 - box.x0, l = box.z1 - box.z0, X = [box.x0], Z = [box.z0]; all.forEach((o) => { X.push(o.x0 - w, o.x1); Z.push(o.z0 - l, o.z1); });
  let best = null; X.forEach((x) => Z.forEach((z) => { const c = Math.hypot(x - box.x0, z - box.z0); if (best && c >= best.c) return; const b = { x0: x, z0: z, x1: x + w, z1: z + l }; if (!all.some((o) => hit(b, o))) best = { c: c, b: b }; }));
  const p = at || { x: box.x0 + w / 2, z: box.z0 + l / 2 }, off = best && Math.hypot(Math.max(best.b.x0 - p.x, 0, p.x - best.b.x1), Math.max(best.b.z0 - p.z, 0, p.z - best.b.z1)); return best && off < 3 ? say(best.b, []) : say(box, [], (held.find((h) => inn(p, h.b)) || no).name);
}
Object.assign(Component.prototype, {
  // the levels where paths are edited: Edit layout, outside a room
  pathLevel(u) { u = u || this.ui(); return !!(this.FLOWMODE && u.vm === 'edit' && u.view !== 'room' && u.ready && u.mode !== 'intro' && !this.IP); },
  // drawing a new path: a click on the map adds a point (the board asks this)
  pathOn(u) { return this.pathLevel(u) && !!this.pathDraw; },
  pathDoc() { return (this.M() && this.M().paths) || []; },
  PATH_W: 1.2,
  pathWm(p) { return this.pathWl && p && this.pathWl.id === p.id ? this.pathWl.w : ((p && p.w) || 120) / 100; },
  pathPts(p) { const l = this.pathWl, by = l && l.id === p.id && l.by ? l : null; return p.pts.map((q) => { const t = { x: q[0] / 100, z: q[1] / 100 }; if (by && Math.abs(t[by.c] - by.at) < 0.05) t[by.c] += by.by; return t; }); },
  // a door of the room leads into another room (a doorway): no path starts there
  pathDoorLinked(r, k) { const x = r && Array.isArray(r.doors) ? r.doors[k] : null; return !!(x && x.to && x.to.kind === 'room'); },
  // a room without pens, with one door that nobody has placed: its door can still go anywhere along its wall
  pathDoorFree(r) { return !!r && !(r.door && r.door.offset != null) && (!Array.isArray(r.doors) || (r.doors.length === 1 && !!r.doors[0].auto)) && !(r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length); },
  // where the rooms are entered: every door that does not open into another room, at the wall (site metres). out: the farmer
  // said it leads outside. A room reached only through another room has none.
  // free: where along its wall the door may go, when the room has no pens yet and nobody has placed its door
  pathDoors() {
    // (from the layout itself, not from what is drawn: a door that has just slid counts where it is now)
    const out = [];
    this.E.doorSites(this.M()).forEach((s) => {
      if (s.to && s.to.kind === 'room') return;
      const q = { id: s.room + ':' + s.k, rid: s.room, main: !!s.main, out: !!(s.to && s.to.kind === 'out' && !s.to.auto), door: { x: s.x / 100 + s.nx * 0.05, z: s.z / 100 + s.nz * 0.05 }, nx: Math.round(s.nx), nz: Math.round(s.nz), w: (s.w || 160) / 100 };
      if (this.pathDoorFree(this.roomById(s.room))) { const side = Math.abs(s.nx) > 0.5, at = (v) => ((side ? s.z : s.x) + (side ? s.tz : s.tx) * (v - s.offset)) / 100, a = at(DOOR_HALF), b = at(s.len - DOOR_HALF); if (Math.abs(b - a) > 0.5) q.free = [Math.min(a, b), Math.max(a, b)]; }
      out.push(q);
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
  // the zone the road comes to, and where: the biggest one that has no other zone in front of it. Chosen once: a room added or made bigger
  // does not move the road, as long as that zone is there and the road is free
  siteRoad() {
    const zs = this.M().zones.map((z) => ({ id: z.id, r: this.rectOf('zone', z.id) })).filter((q) => q.r && !q.r.empty); if (!zs.length) return null;
    const free = (q, x) => !zs.some((p) => p !== q && p.r.z1 > q.r.z1 && x + 4 > p.r.x0 && x - 4 < p.r.x1), was = this._road, k = was && zs.find((q) => q.id === was.id);
    if (k && was.x > k.r.x0 && was.x < k.r.x1 && (was.shut || free(k, was.x))) return { id: k.id, r: k.r, x: was.x };
    const big = zs.slice().sort((a, c) => (c.r.x1 - c.r.x0) * (c.r.z1 - c.r.z0) - (a.r.x1 - a.r.x0) * (a.r.z1 - a.r.z0)), mid = (q) => (q.r.x0 + q.r.x1) / 2;
    let hit = null; big.some((q) => { const x = [mid(q), q.r.x0 + 7, q.r.x1 - 7].find((v) => v > q.r.x0 && v < q.r.x1 && free(q, v)); if (x == null) return false; hit = { q: q, x: x }; return true; });
    const q = hit ? hit.q : big[0], x = hit ? hit.x : mid(q); this._road = { id: q.id, x: x, shut: !hit }; return { id: q.id, r: q.r, x: x };
  },
  // the yard road along the front of the biggest zone (as the landscape draws it): its near edge
  pathRoad() {
    const zs = this.M().zones.map((z) => this.rectOf('zone', z.id)).filter((r) => r && !r.empty);
    if (!zs.length || !this.sample) return null; // (the grounds of the sample farm; on a farm of one's own the roads are the ones that were drawn)
    const q = this.siteRoad(), big = q ? q.r : zs[0];
    // (dx0, dx1: the drive that comes in from the gate, below the yard road)
    return Object.assign({ x0: big.x0 - 3.2, x1: big.x1 + 3.2, z: big.z1 + 7.2 - 2.5 }, q ? { dx0: q.x - 3.1, dx1: q.x + 3.1 } : {});
  },
  pathSimplify(pts) {
    const o = [];
    pts.forEach((p) => { const l = o[o.length - 1]; if (l && Math.hypot(l.x - p.x, l.z - p.z) < 0.05) return; o.push({ x: p.x, z: p.z }); });
    for (let i = o.length - 2; i > 0; i--) { const a = o[i - 1], b = o[i], c = o[i + 1]; if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) < 1e-6) o.splice(i, 1); }
    return o;
  },
  // what a room takes of the ground, in metres: the rectangles its walls make, so that a way may lead to a door in the corner that is cut off
  flParts(r) { const p = r.outline && r.outline.length > 4 ? this.E.fpOf(r, this.E.roomGeom(r, this.tmap())).p : null; return p ? p.map((q) => ({ x0: q.x0 / 100, x1: q.x1 / 100, z0: q.z0 / 100, z1: q.z1 / 100 })) : [this.fp(r)]; },
  flPartsAll() { return [].concat(...this.M().rooms.filter((r) => r.at).map((r) => this.flParts(r))); },
  // the same for the net of ways: the part its main door is in has the name of the room
  flPartsNet() {
    const D = this.pathDoors(), S = (q, d) => { const x = d.door.x - d.nx * 0.3, z = d.door.z - d.nz * 0.3; return x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1; };
    return [].concat(...this.M().rooms.map((r) => { const P = this.flParts(r), d = P.length > 1 ? D.find((t) => t.rid === r.id && t.main) : null, m = d ? Math.max(0, P.findIndex((q) => S(q, d))) : 0; return P.map((q, i) => ({ id: i === m ? r.id : r.id + '#' + i, rid: r.id, x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1 })); }));
  },
  // the paths Sentri suggests, one net per zone (flow.net.js): [{ pts, w }]. A gap between two rows of rooms is a corridor
  // (stay: the suggested ones that are to stay as they are: only what is missing beside them)
  pathSuggestPts(stay, prev) {
    const road = this.pathRoad(), Dv = this.Dv().room, M = this.M(), out = [], zr = {}, zones = {};
    M.zones.forEach((z) => { const r = this.rectOf('zone', z.id); if (r && !r.empty) zr[z.id] = r; });
    const rects = this.flPartsNet(), zone0 = (id) => (Dv[id] && Dv[id].zone) || '';
    // two zones whose rooms stand within 8 m of each other are wings of one building: one net joins them. A zone further off
    // (quarantine, a second site) has its own, and reaches the road round the outside of the others
    const wing = {}, wingOf = (z) => { while (wing[z]) z = wing[z]; return z; }, zoneOf = (id) => wingOf(zone0(id));
    // (where no road runs past to join them, buildings up to 40 m apart are joined by a way of their own; quarantine never is)
    const apart = {}; M.zones.forEach((z) => { apart[z.id] = /quarantine|isolation/i.test(z.name || ''); }); const reach = (p, q) => road || apart[p] || apart[q] ? 8 : 40;
    // (rooms in no zone that stand beside one belong with it)
    rects.forEach((a, i) => rects.slice(i + 1).forEach((b) => { let p = wingOf(zone0(a.rid)), q = wingOf(zone0(b.rid)); if (p === q || Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)) > reach(p, q)) return; if (!p) { p = q; q = ''; } wing[q] = p; }));
    Object.keys(zr).forEach((k) => { const w = wingOf(k); if (w === k || !zr[w]) return; const a = zr[w], b = zr[k]; zr[w] = Object.assign({}, a, { x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1) }); delete zr[k]; });
    this.pathDoors().forEach((d) => { if (this.pathSkip && this.pathSkip.has(d.rid)) return; const k = zoneOf(d.rid); (zones[k] = zones[k] || []).push({ id: d.id, room: d.rid, main: d.main, out: d.out, x: d.door.x, z: d.door.z, nx: d.nx, nz: d.nz, w: d.w, free: stay && stay.length && this.pathOnOne(d.door, stay) ? null : d.free }); });
    // the ways drawn by hand are there already, and rooms joined by a doorway are reached together
    const have = this.pathDoc().filter((p) => !p.auto).map((p) => ({ pts: this.pathPts(p), w: this.pathWm(p) })).concat(stay || []), links = []; this.E.doorSites(M).forEach((s) => { if (s.to && s.to.kind === 'room') links.push([s.room, s.to.id]); });
    out.moved = [];
    // (a way keeps 3 m off the buildings of another net, as it does off another zone: not past their doors)
    Object.keys(zones).forEach((k) => {
      const mine = rects.filter((r) => zoneOf(r.rid) === k), far = rects.filter((r) => zoneOf(r.rid) !== k && !zr[zoneOf(r.rid)]).map((r) => ({ id: r.id, x0: r.x0 - 3, z0: r.z0 - 3, x1: r.x1 + 3, z1: r.z1 + 3 })).concat(Object.keys(zr).filter((q) => q !== k).map((q) => zr[q]));
      farmNet({ rooms: mine, doors: zones[k], links: links, have: have, roads: road ? [road] : [], keepOut: far, prev: prev || [] }).forEach((p, i, a) => { out.push(p); if (!i) out.moved.push.apply(out.moved, a.moved || []); });
    });
    return out;
  },
  // a way the farmer deleted does not come back by itself while rooms are moved about (Suggest paths brings it back). Only a way that
  // runs along where the deleted one lay is that one: one that crosses it is not, and neither are the few steps from a door to a way drawn
  // by hand, when what was deleted ran on much further
  pathNotOff(ps, gone) {
    const off = (this.M().pathsOff || []).map((p) => this.pathPts(p)); if (!off.length) return ps;
    const len = (t) => t.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - t[i].x, b.z - t[i].z), 0), hand = this.pathDoc().filter((p) => !p.auto).map((p) => ({ pts: this.pathPts(p), w: this.pathWm(p) }));
    const on = (q, o) => o.some((a, i) => { const b = o[i + 1]; if (!b) return false; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l / l)); return Math.abs(q.ux * dx + q.uz * dz) / l > 0.7 && Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) < 0.8; });
    const gap = (e, h) => Math.min(...h.pts.slice(1).map((b, i) => { const a = h.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((e.x - a.x) * dx + (e.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - e.x, a.z + dz * t - e.z); })) - h.w / 2;
    const dots = (t) => { const D = []; t.slice(1).forEach((b, i) => { const a = t[i], l = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(l / 0.5)); for (let m = 0; m < k; m++) D.push({ x: a.x + (b.x - a.x) * (m + 0.5) / k, z: a.z + (b.z - a.z) * (m + 0.5) / k, ux: (b.x - a.x) / (l || 1), uz: (b.z - a.z) / (l || 1), l: l / k, leg: i }); }); return D; };
    const ok = (t) => {
      const D = dots(t), steps = len(t) <= 12 && hand.some((h) => gap(t[0], h) <= 0.3 || gap(t[t.length - 1], h) <= 0.3);
      const as = off.filter((o) => !(steps && D.filter((q) => on(q, o)).reduce((v, q) => v + q.l, 0) < 0.7 * len(o)));
      return D.filter((q) => as.some((o) => on(q, o))).length < D.length * 0.6;
    };
    // (one that runs on over a way drawn by hand is two or more: its steps from the door at either end to that way are looked at by themselves)
    const upTo = (t) => { const D = dots(t), k = D.findIndex((q) => hand.some((h) => gap(q, h) <= 0)); return k < 1 ? null : t.slice(0, D[k].leg + 1).concat({ x: D[k].x, z: D[k].z }); }, left = [];
    ps.forEach((p) => { if (ok(p.pts)) { left.push(p); return; } if (hand.length) [p.pts, p.pts.slice().reverse()].map(upTo).forEach((t) => { if (t && ok(t)) left.push(Object.assign({}, p, { pts: t })); }); });
    // (`gone` holds the suggested ways there were that did not stay. A farmer who has deleted ways is laying them out:
    // a long way does not come back along another line. It has to lead to a door that no way reaches and whose way nobody deleted, or to take
    // over from one that did not stay)
    if (gone) {
      const kept = hand.concat(ps.stay || []), DS = this.pathDoors().map((d) => ({ x: d.door.x, z: d.door.z })), at = (q, t, r) => gap(q, { pts: t, w: 0 }) <= r, need = DS.filter((d) => !kept.some((h) => gap(d, h) <= 0.7) && (!off.some((o) => at(d, o, 0.8)) || gone.some((o) => gap(d, o) <= 0.7)));
      for (let i = left.length - 1; i >= 0; i--) { const t = left[i].pts, ends = [t[0], t[t.length - 1]]; if (len(t) <= 12 && ends.some((e) => hand.some((h) => gap(e, h) <= 0.3))) continue; if (need.some((d) => at(d, t, 0.8)) || gone.some((o) => [o.pts[0], o.pts[o.pts.length - 1]].some((e) => ends.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 0.8)))) continue; left.splice(i, 1); }
    }
    // (a step from a door to a way that was deleted leads nowhere: it goes as well)
    const spots = this.pathDoors().map((d) => ({ x: d.door.x, z: d.door.z })), road = this.pathRoad();
    for (let i = left.length - 1; i >= 0; i--) { const t = left[i].pts; if (len(t) <= 3 && [t[0], t[t.length - 1]].some((e) => !spots.some((d) => Math.hypot(d.x - e.x, d.z - e.z) < 0.3) && !hand.concat(left.filter((q) => q !== left[i])).some((h) => gap(e, h) <= 0.3) && !(road && Math.abs(e.z - road.z) < 1))) left.splice(i, 1); }
    left.moved = ps.moved; return left;
  },
  // the suggested ways that stay as they are when one is drawn or changed by hand (farmKeep in flow.net.js)
  pathStay(was) { const road = this.pathRoad(), M = this.M(); return farmKeep(was, this.pathDoc().filter((p) => !p.auto).map((p) => ({ pts: this.pathPts(p), w: this.pathWm(p) })), this.pathDoors().map((d) => ({ room: d.rid, x: d.door.x, z: d.door.z })), road ? [road] : [], this.flPartsAll()); },
  // a point within a step of one of these ways
  pathOnOne(q, ways) { return ways.some((p) => p.pts.some((b, i) => { const a = p.pts[i - 1]; if (!a) return false; const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) <= p.w / 2 + 0.7; })); },
  pathOps(ps) { return ps.map((p) => { const o = { op: 'add_path', auto: true, pts: p.pts.map((q) => [Math.round(q.x * 100), Math.round(q.z * 100)]) }, w = Math.round(p.w * 100); if (w !== 120) o.w = Math.max(60, Math.min(2000, w)); return o; }); },
  // a room set up without pens yet whose only door stands against a neighbour's wall: the door slides along its own wall to the
  // nearest place that opens on free ground. Gives the ops, and the rooms that have no such place
  pathFreeDoors(quiet) {
    const ops = [], joined = [], M0 = this.M(); let M = M0, S = this.E.doorSites(M); // (each room's door is worked out on the layout as the doors before it have left it)
    const take = (g) => { g.forEach((q) => ops.push(q)); M = this.E.applyOps(M, g).doc; S = this.E.doorSites(M); }, F = M.rooms.filter((q) => q.at).map((q) => Object.assign({ id: q.id }, this.fp(q)));
    const shut = (s, dl) => { const x = s.x / 100 + s.tx * dl / 100, z = s.z / 100 + s.tz * dl / 100, w = 0.55, a = [x - Math.abs(s.tx) * w, x + Math.abs(s.tx) * w], b = [z - Math.abs(s.tz) * w, z + Math.abs(s.tz) * w]; a[s.nx > 0.5 ? 1 : 0] += s.nx * 0.6; b[s.nz > 0.5 ? 1 : 0] += s.nz * 0.6; return F.some((f) => f.id !== s.room && a[0] < f.x1 - 0.02 && a[1] > f.x0 + 0.02 && b[0] < f.z1 - 0.02 && b[1] > f.z0 + 0.02); };
    M0.rooms.forEach((r) => {
      const mine = S.filter((s) => s.room === r.id); if (mine.length !== 1 || (mine[0].to && mine[0].to.kind === 'room') || !shut(mine[0], 0)) return;
      if ((r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length)) return;
      if (quiet && Array.isArray(r.doors) && r.doors.some((x) => !x.auto)) return; // (while rooms are being moved only a door nobody placed slides)
      const s = mine[0]; for (let d = 10; d < s.len; d += 10) { const k = [d, -d].find((v) => s.offset + v >= 80 && s.offset + v <= s.len - 80 && !shut(s, v)); if (k != null) { take([{ op: 'move_door', room: r.id, door: s.k, offset: Math.round(s.offset + k), auto: quiet || undefined }]); return; } }
      // no free ground along that wall at all: the room is entered through the room it stands against (one doorway, both sides)
      if (quiet) return;
      const thru = (v) => { const x = (s.x + s.tx * v) / 100 + s.nx * 0.3, z = (s.z + s.tz * v) / 100 + s.nz * 0.3, e = 1.36, n = F.find((f) => f.id !== s.room && x - Math.abs(s.tx) * e > f.x0 && x + Math.abs(s.tx) * e < f.x1 && z - Math.abs(s.tz) * e > f.z0 && z + Math.abs(s.tz) * e < f.z1); return n && !S.some((t) => t.room === n.id && Math.hypot(t.x / 100 - x + s.nx * 0.3, t.z / 100 - z + s.nz * 0.3) < 2.1) ? n : null; };
      for (let d = 0; d < s.len; d += 10) { const v = [d, -d].find((q) => s.offset + q >= 110 && s.offset + q <= s.len - 110 && thru(q)); if (v != null) { const g = (v ? [{ op: 'move_door', room: r.id, door: s.k, offset: Math.round(s.offset + v) }] : []).concat({ op: 'join_door', room: r.id, door: s.k }); if (this.E.applyOps(M, g).problems.length) return; const nm = M.rooms.find((q) => q.id === thru(v).id).name; take(g); joined.push([r.name, nm]); return; } }
    });
    this.pathJoined = joined;
    return ops;
  },
  // the doors nobody placed that the ways came to somewhere else along their wall
  pathDoorOps(mv) {
    if (!mv.length) return []; const S = this.E.doorSites(this.M());
    return mv.map((m) => { const s = S.find((q) => q.room + ':' + q.k === m.id); if (!s) return null; const by = (m.x * 100 - s.x) * s.tx + (m.z * 100 - s.z) * s.tz, to = Math.round(s.offset + by); return Math.abs(by) < 5 ? null : { op: 'move_door', room: s.room, door: s.k, offset: to, auto: true }; }).filter(Boolean);
  },
  // ways that follow a change by themselves are for the rooms that changed: one that had no way before, and has not moved, gets none
  // unasked (it would come out of nowhere, and may run a long way round); Suggest paths looks at every room
  pathLone() {
    const out = new Set(); let d = null; try { d = this.hist && this.hist.cur ? JSON.parse(this.hist.cur) : null; } catch (e) { d = null; } if (!d || !(d.paths || []).length) return out;
    const ways = d.paths.map((p) => ({ w: this.pathWm(p), pts: this.pathPts(p) })), at = (S) => { const m = {}; S.forEach((s) => { (m[s.room] = m[s.room] || []).push(s); }); return m; }, was = at(this.E.doorSites(d)), now = at(this.E.doorSites(this.M()));
    Object.keys(was).forEach((id) => { const a = was[id], b = now[id]; if (!b || a.length !== b.length || a.some((s, i) => Math.hypot(s.x - b[i].x, s.z - b[i].z) > 5 || (s.to && s.to.kind === 'room'))) return; if (!a.some((s) => this.pathOnOne({ x: s.x / 100, z: s.z / 100 }, ways))) out.add(id); });
    return out;
  },
  pathSuggest(quiet, refit, all0) {
    this.pathSkip = quiet && !all0 ? this.pathLone() : null;
    const was = quiet ? this.pathDoc().filter((p) => p.auto).map((p) => ({ pts: this.pathPts(p), w: this.pathWm(p) })) : [];
    const fd = this.pathFreeDoors(quiet); if (fd.length) { if (!quiet) this.say('Suggest paths', 'paths:' + Date.now()); this.op(fd); }
    const J = this.pathJoined || [];
    const stay = refit ? this.pathStay(was) : [], all = this.pathSuggestPts(stay, was), hand = this.pathDoc().filter((p) => !p.auto).map((p) => ({ pts: this.pathPts(p), w: this.pathWm(p) })), F = this.flPartsAll(), gone = quiet ? was.filter((p) => !stay.some((q) => Math.abs(q.pts[0].x - p.pts[0].x) + Math.abs(q.pts[0].z - p.pts[0].z) + Math.abs(q.pts[q.pts.length - 1].x - p.pts[p.pts.length - 1].x) + Math.abs(q.pts[q.pts.length - 1].z - p.pts[p.pts.length - 1].z) < 0.1)) : null, ps = farmOnce(stay.concat(quiet ? this.pathNotOff(Object.assign(all, { stay }), gone) : all), hand, this.pathDoors().map((d) => ({ x: d.door.x, z: d.door.z }))); ps.forEach((p, i) => { ps[i] = Object.assign({}, p, { pts: farmReach(p.pts, hand.concat(ps.filter((q) => q !== p)), F) }); }); const md = this.pathDoorOps(all.moved || []), ops = [{ op: 'clear_auto_paths', all: !quiet || undefined }].concat(md, this.pathOps(ps));
    if (!quiet && !fd.length) this.say(ps.length ? 'Suggest paths' : 'No paths to suggest', 'paths:' + Date.now());
    this.op(ops); this.pathSel = ''; this.pathSig = ''; this.pathUiSig = ''; this.dirty = true;
    // a door that slid along its wall: the opening is drawn where it is now
    const ids = [...new Set(fd.concat(md).map((o) => o.room))]; if (ids.length && this.sync) this.sync(ids.concat((fd.length ? this.E.doorSites(this.M(), ids).map((q) => (q.to && q.to.kind === 'room' ? q.to.id : '')).filter((q) => q && ids.indexOf(q) < 0) : [])));
    // said on the farm, where the drawing is: how many ways that made, and for how many rooms (Undo takes all of them back)
    if (!quiet) { const nr = this.pathDoors().map((d) => d.rid).filter((q, i, l) => l.indexOf(q) === i).length, jt = J.length === 1 ? J[0][0] + ' now opens into ' + J[0][1] : J.length ? J.length + ' rooms now open into the room beside them' : ''; this.showToast([ps.length ? ps.length + (ps.length === 1 ? ' path' : ' paths') + ' added for ' + nr + (nr === 1 ? ' room' : ' rooms') : '', jt].filter(Boolean).join(' · ') || 'Every room has a path already', false, !ps.length && !jt); }
    return ps.length;
  },
  // after a way is drawn, moved or reshaped: the suggested ones fit themselves round it (part of the same undo step)
  // rooms were added, copied or taken out: where Sentri has suggested ways, the new rooms get theirs at once, in the same undo step
  // (now: copies across a corridor ask for one, so it is laid also when there was no way yet)
  pathFollow(now) { if (this.FLOWMODE && this.pathDoc && (now || this.pathDoc().some((p) => p.auto))) this.pathSuggest(true, false, !!now); },
  pathRefit() { if (!this.pathDoc().some((p) => p.auto)) return; const id = this.pathSel; this.pathSuggest(true, true); this.pathSel = this.pathDoc().some((p) => p.id === id) ? id : ''; },
  // ----- the top bar: one Add path (while drawing it is lit); Suggest paths is offered before the first point -----
  pathBarBtn(A, repaint) {
    const H = OVH, dr = this.pathDraw, n = dr ? dr.pts.length : 0;
    if (!dr) return this.ovBtn(H.icon(H.I.plus, 18) + 'Add path', A(() => { this.pathAct('draw'); repaint(); }), false);
    return this.ovBtn(H.icon(H.I.plus, 18) + 'Add path', A(() => { this.pathAct(n >= 2 ? 'finish' : 'cancel'); repaint(); }), false, { background: '#E4EBDD' });
  },
  // ----- the card of the farm, a zone or a section: its name, and Delete at the bottom. The same card as a room's details;
  // what is typed counts at once, and Undo takes it back -----
  plcRooms(c) { return this.M().rooms.filter((r) => c.kind === 'farm' || (c.kind === 'sec' ? r.section === c.id : this.zoneOfRoom(r) === c.id)); },
  // the places of these rooms for each stage, in the order a pig goes through them: one number for sows, piglets and finishers together says little
  plcUses(rooms) { const D = this.Dv(), tm = this.tmap(), by = {}, O = ['Gestation', 'Farrowing', 'Nursery', 'Finishing', 'Gilts', 'Boars', 'Sick'], at = (u) => (O.indexOf(u) < 0 ? 99 : O.indexOf(u)); rooms.forEach((r) => ((D.room[r.id] || {}).pens || []).forEach((p) => { const t = tm[p.type], u = t && !t.space && (t.uses || [])[0], n = u ? (t.perPen || {})[u] || 0 : 0; if (n) by[u] = (by[u] || 0) + n; })); return Object.keys(by).sort((a, b) => at(a) - at(b)).map((u) => ({ name: u, n: by[u] })); },
  plcScope() { const u = this.ui(); return u.view !== 'farm' ? null : u.secId ? { kind: 'sec', id: u.secId } : u.zoneId ? { kind: 'zone', id: u.zoneId } : { kind: 'farm', id: '' }; },
  plcOf(c) { return !c ? null : c.kind === 'sec' ? this.secById(c.id) : c.kind === 'zone' ? this.zoneById(c.id) : this.M(); },
  plcOpen(fresh) { const c = this.plcScope(); if (!c) return; if (this.plc && !fresh) { this.plc = null; } else { this.plc = Object.assign({ fresh: !!fresh, focus: !!fresh }, c); this.pathSel = ''; this.pathDraw = null; } this.pathUiSig = ''; this.dirty = true; if (!fresh && this.reframe) this.reframe(400); },
  plcSet(k, val) {
    const c = this.plc, o = this.plcOf(c); if (!o) return; const v = String(val || '').trim();
    if (k === 'name' && v && v !== (o.name || '')) this.rename(c.kind, c.id, v);
    if (k === 'code' && c.kind === 'sec') { const cd = v.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase(); if (cd && cd !== o.code) { this.say('Change the code of ' + o.name); o.code = cd; this.autoCode.delete(o.id); this.bump(); this.buildPatches(); this.touch({}); } }
    this.pathUiSig = ''; this.dirty = true;
  },
  // a new zone or section is there at once, where it was put down, and its card opens with the name ready to type
  // the rooms a new zone (or section) can take in: the ones that are in none yet
  plcFree(k) { const z = this.ui().zoneId || ''; return this.M().rooms.filter((r) => r.at && !r.section && (!this.zoneOfRoom(r) || (k !== 'zone' && this.zoneOfRoom(r) === z))); },
  // the sections a new zone can take in: the ones that are in none, each as a whole with its rooms
  plcFreeSecs(k) { return k !== 'zone' ? [] : this.M().sections.filter((s) => !s.zone).map((s) => ({ s: s, rs: this.M().rooms.filter((r) => r.at && r.section === s.id) })).filter((q) => q.rs.length); },
  // the grounds a new one does not go over: the other zones (3 m off for a section: its own zone reaches that far past it), and for a section the other sections too
  plcHeld(k) {
    const z = this.ui().zoneId || '', M = this.M(), rs = (l) => (l.length ? this.bbox(l) : null), one = (kind, o, l) => { const b = this.rectOf(kind, o.id); return b ? { name: o.name, b: kind === 'zone' && k !== 'zone' ? { x0: b.x0 - 3, z0: b.z0 - 3, x1: b.x1 + 3, z1: b.z1 + 3 } : b, in: rs(l.filter((r) => r.at)), far: k === 'zone' } : null; };
    return M.zones.filter((o) => k === 'zone' || o.id !== z).map((o) => one('zone', o, M.rooms.filter((r) => this.zoneOfRoom(r) === o.id))).concat(M.sections.filter((o) => k !== 'zone' || (!o.zone && !M.rooms.some((r) => r.at && r.section === o.id))).map((o) => one('sec', o, M.rooms.filter((r) => r.section === o.id)))).filter(Boolean);
  },
  // Add zone or Add section, the ground under the pointer: it takes in every room it touches that is in none yet, and lies beside the others (groundAt)
  plcHover(k, g, g0) {
    const Q = this.plcFreeSecs(k), L = this.plcFree(k).map((r) => ({ id: r.id, f: this.fp(r) })).concat(Q.map((q) => ({ id: 'sec:' + q.s.id, f: this.bbox(q.rs) }))), S = this.edGhostSize('', k), pad = k === 'zone' ? 3 : 2; let box, ids = [];
    if (g0) {
      const to = (a) => (Math.abs(g[a] - g0[a]) < 6 ? g0[a] + (g[a] < g0[a] ? -6 : 6) : g[a]), x = to('x'), z = to('z'), a = this.pathScr(g0.x, g0.z), e = this.pathScr(g.x, g.z); box = { x0: Math.min(x, g0.x), z0: Math.min(z, g0.z), x1: Math.max(x, g0.x), z1: Math.max(z, g0.z) };
      // (the ground lies aslant on the screen: what the hand went round there counts as well as what lies in the box on the ground)
      ids = L.filter((q) => { const s = this.pathScr((q.f.x0 + q.f.x1) / 2, (q.f.z0 + q.f.z1) / 2); return s.x > Math.min(a.x, e.x) && s.x < Math.max(a.x, e.x) && s.y > Math.min(a.y, e.y) && s.y < Math.max(a.y, e.y); }).map((q) => q.id);
    } else box = { x0: Math.round(g.x - S[0] / 2), z0: Math.round(g.z - S[1] / 2), x1: Math.round(g.x - S[0] / 2) + S[0], z1: Math.round(g.z - S[1] / 2) + S[1] };
    const b = groundAt(box, L, ids, this.plcHeld(k), pad, g0 || null, g), got = Q.filter((q) => b.ids.indexOf('sec:' + q.s.id) >= 0), n = b.ids.length + got.reduce((a, q) => a + q.rs.length - 1, 0);
    // (the ground of a section reaches 2 m past its rooms, and the zone 3 m past that)
    got.forEach((q) => { const f = this.bbox(q.rs); Object.assign(b, this.union(b, { x0: f.x0 - 5, z0: f.z0 - 5, x1: f.x1 + 5, z1: f.z1 + 5 })); });
    this.plcBox = { x0: b.x0, z0: b.z0, w: b.x1 - b.x0, l: b.z1 - b.z0, ids: b.ids, no: b.no, name: b.no ? b.no + ' is in the way' : n ? (k === 'zone' ? 'New zone · ' : 'New section · ') + n + (n === 1 ? ' room' : ' rooms') : '' };
    this.ghostAt = { x: b.x0, z: b.z0 }; return true;
  },
  // which rooms are in it: a click on a room puts it in, or takes it out
  plcToggle(id) {
    const c = this.plc, o = this.plcOf(c), r = this.roomById(id); if (!o || !r || c.kind === 'farm') return; const k = c.kind === 'sec' ? 'section' : 'zone', inn = c.kind === 'sec' ? r.section === o.id : this.zoneOfRoom(r) === o.id;
    this.say(inn ? 'Take ' + r.name + ' out of ' + o.name : 'Put ' + r.name + ' in ' + o.name); const sc = !inn && k === 'zone' && this.secById(r.section);
    const J = JSON.stringify([this.M().zones, this.M().sections, this.M().rooms.map((q) => [q.at, q.section, q.zone, q.num])]), was = inn ? null : this.plcOn();
    // (a section that is in no zone comes in as a whole)
    const whole = !!sc && !sc.zone; if (whole) { sc.zone = o.id; this.bump(); } else this.op(Object.assign({ op: 'set_room', room: id }, inn ? (k === 'section' ? { section: '' } : { zone: '' }) : k === 'section' ? { section: o.id } : { zone: o.id }));
    if (inn && k === 'section' && o.zone) this.op({ op: 'set_room', room: id, zone: o.zone });
    const no = was && (this.refit(), this.plcOn().find((q) => !was.some((w) => w.k === q.k)));
    if (no) {
      // (rooms of another zone would stand on this one's ground, or the other way round: its whole section comes, a few metres aside if need be, or it stays where it was)
      const M = this.M(), back = () => { const w = JSON.parse(J); M.zones.forEach((z, i) => { Object.keys(z).forEach((q) => delete z[q]); Object.assign(z, w[0][i]); }); M.sections.forEach((s, i) => { Object.keys(s).forEach((q) => delete s[q]); Object.assign(s, w[1][i]); }); M.rooms.forEach((q, i) => ['at', 'section', 'zone', 'num'].forEach((n, j) => { const v = w[2][i][j]; if (v == null) delete q[n]; else q[n] = v; })); this.refit(); }; back();
      const sites = this.pathOld(), at = { x: r.at.x, z: r.at.z }, res = sc && this.E.applyOps(M, [{ op: 'move_section', section: sc.id, dx: 0, dz: 0, zone: o.id }], { mutate: true });
      if (res && !res.problems.length && Math.hypot(r.at.x - at.x, r.at.z - at.z) <= 1000) { this.sync('all'); this.pathsMoved(sites); const n = res.changes.find((c) => / to stay clear of /.test(c)); this.plcPicked(sc.name + ' is now in ' + o.name + (n ? ', moved clear of ' + n.split(' to stay clear of ')[1] : '')); return; }
      back(); this.sync('all'); this.showToast(this.zoneById(no.z.find((q) => q !== (k === 'zone' ? o.id : o.zone)) || no.z[0]).name + ' is in the way. Drag ' + r.name + ' to ' + o.name + ' instead', false, true); return;
    }
    this.plcPicked(whole ? sc.name + ' is now in ' + o.name : '');
  },
  plcPicked(t) { this.bump(); this.sync('all'); this.pathUiSig = ''; this.dirty = true; if (t) this.showToast(t, true); },
  // the rooms that stand in between the rooms of another zone: { k: 'room/that zone', z: the two zones }
  plcOn() { const M = this.M(), o = []; M.zones.forEach((z) => { const l = M.rooms.filter((r) => r.at && this.zoneOfRoom(r) === z.id), b = l.length && this.bbox(l); if (b) M.rooms.forEach((r) => { const q = r.at && this.zoneOfRoom(r); if (q && q !== z.id && this.overlaps(this.fp(r), b, -0.05)) o.push({ k: r.id + '/' + z.id, z: [z.id, q] }); }); }); return o; },
  // a room whose middle is on the grass, but part of its floor on the ground of a zone (or of a section, z: in that zone): the one it stands on, which
  // then grows round it. The largest part counts. '' when it stands on none, or when that ground would then lie over another zone
  plcEdge(k, f, z) {
    const on = (b) => (b && !b.empty ? Math.max(0, Math.min(f.x1, b.x1) - Math.max(f.x0, b.x0)) * Math.max(0, Math.min(f.z1, b.z1) - Math.max(f.z0, b.z0)) : 0), M = this.M(), g = k === 'zone' ? 3 : 5;
    const l = (k === 'zone' ? M.zones : M.sections.filter((s) => (s.zone || '') === (z || ''))).map((q) => ({ id: q.id, b: this.rectOf(k, q.id) })).map((q) => Object.assign(q, { on: on(q.b) })).filter((q) => q.on > 0.3).sort((p, q) => q.on - p.on)[0]; if (!l) return '';
    const zid = k === 'zone' ? l.id : z || '', at = k === 'zone' ? l.b : this.rectOf('zone', zid) || l.b, n = this.union(at, { x0: f.x0 - g, z0: f.z0 - g, x1: f.x1 + g, z1: f.z1 + g });
    return M.zones.some((q) => { const b = q.id !== zid && this.rectOf('zone', q.id); return b && this.overlaps(n, b, 0) && !this.overlaps(at, b, 0); }) ? '' : l.id;
  },
  // the section, or else the zone, a new room comes into where it is put down. f: its floor
  plcInto(f, u) {
    const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2, s = this.secUnder(x, z, u), zn = this.zoneAt(x, z); if (s || zn || u.zoneId) return { sec: s, zone: s ? '' : zn ? zn.id : u.zoneId };
    const id = this.plcEdge('zone', f), sc = this.plcEdge('sec', f, id); return { sec: sc, zone: sc ? '' : id };
  },
  // the grounds of zones that lie over each other, as 'a/b'
  plcOver() { const Z = this.M().zones, o = []; Z.forEach((a, i) => Z.slice(i + 1).forEach((b) => { const p = this.rectOf('zone', a.id), q = this.rectOf('zone', b.id); if (p && q && this.overlaps(p, q, -0.05)) o.push(a.id + '/' + b.id, b.id + '/' + a.id); })); return o; },
  // one room was put down. The ground of a zone is a rectangle round its rooms, so it can now lie over another zone. Then the room joins the zone it touches or stands on, or
  // stays in its own, whichever moves it less, and steps aside until the two grounds are clear of each other, as a section that is dragged does. over: the grounds that lay over
  // each other before (those stay as they were); from: the zone it was in; s: where its middle was. Gives what to say, or ''
  plcSettle(r, over, from, s) {
    const M = this.M(), f = this.fp(r), own = this.zoneOfRoom(r), was = { section: r.section, zone: r.zone }, c = this.cen(r), H = {}, on = (b, p) => !!b && !!p && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1, back = () => ['section', 'zone'].forEach((k) => { if (was[k] === undefined) delete r[k]; else r[k] = was[k]; });
    r.section = ''; delete r.zone; this.refit(); M.zones.forEach((z) => { const b = this.rectOf('zone', z.id); if (b) H[z.id] = { x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1 }; }); back();
    const others = M.rooms.filter((q) => q !== r && q.at).map((q) => this.fp(q)), touch = (b) => (b ? Math.max(0, Math.min(f.x1, b.x1) - Math.max(f.x0, b.x0)) * Math.max(0, Math.min(f.z1, b.z1) - Math.max(f.z0, b.z0)) : 0);
    // the least step aside at which the ground of this zone, with the room in it, lies over no other one
    const to = (id, g) => {
      const z = this.zoneById(id), h = z.size || M.rooms.some((q) => q !== r && q.at && this.zoneOfRoom(q) === id) ? H[id] : null, rest = M.zones.filter((q) => q.id !== id && H[q.id] && over.indexOf(id + '/' + q.id) < 0 && !(h && this.overlaps(h, H[q.id], -0.05))); let no = '';
      for (const o of this.offsets()) {
        const b = { x0: f.x0 + o[0], z0: f.z0 + o[1], x1: f.x1 + o[0], z1: f.z1 + o[1] }, p = { x0: b.x0 - g, z0: b.z0 - g, x1: b.x1 + g, z1: b.z1 + g }, G = h ? this.union(h, p) : p, hit = rest.find((q) => this.overlaps(G, H[q.id], -0.05));
        if (hit) { no = no || hit.name; continue; } if (!o[2] || !others.some((q) => this.overlaps(b, q, 1.2))) return { id: id, dx: o[0], dz: o[1], d: Math.sqrt(o[2]), no: no };
      }
      return { id: id, d: 1e9, no: no };
    };
    const stay = own ? to(own, was.section ? 5 : 3) : null, mid = M.zones.find((q) => q.id !== own && on(H[q.id], c) && ((!own && !was.section) || !on(H[q.id], s))), edge = !own && !was.section && !mid && this.plcEdge('zone', f); // (one of a section in no zone goes only where it is put on purpose)
    let go = mid ? to(mid.id, 3) : edge ? to(edge, 3) : null;
    if (!mid && stay && stay.d > 0) { const l = M.zones.filter((q) => q.id !== own && (touch(H[q.id]) > 0.3 || q.name === stay.no)).map((q) => to(q.id, 3)).sort((p, q) => p.d - q.d)[0]; if (l && l.d < stay.d) go = l; }
    if (go && go.d > 1e8 && stay && stay.d < 1e8) go = null;
    const w = go || stay, at = w && this.zoneById(w.id); if (go) { r.section = ''; r.zone = go.id; } if (w && w.d > 0 && w.d < 1e8) this.setAt(r, f.x0 + w.dx, f.z0 + w.dz); this.refit(); if (!w) return '';
    const now = w.id !== from; if (w.d > 1e8) return (now ? r.name + ' is now in ' + at.name + ', which' : at.name) + ' now lies over ' + w.no;
    return now ? r.name + ' is now in ' + at.name + (w.d ? ', moved clear of ' + w.no : '') : w.d ? r.name + ' landed ' + Math.round(w.d * 10) / 10 + ' m from where you dropped it, to stay clear of ' + w.no : '';
  },
  // a room dragged onto the ground of another zone belongs to that one from then on
  plcLand(rs, starts, over, hull) {
    if (!this.FLOWMODE) return; const m = this.M(), told = [];
    if (rs.length === 1 && over) { const f = this.fp(rs[0]), s = starts[0]; if (hull) this.hull = hull; /* (a zone or section whose last room leaves stays where it was) */ this.plcTold = this.plcSettle(rs[0], over, s.zn, { x: s.x + (f.x1 - f.x0) / 2, z: s.z + (f.z1 - f.z0) / 2 }); if (this.plcTold) { this.bump(); this.showToast(this.plcTold, true); } return; }
    rs.forEach((r, i) => { const f = this.fp(r), c = { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }, s = starts[i] && { x: c.x - f.x0 + starts[i].x, z: c.z - f.z0 + starts[i].z }, own = this.zoneOfRoom(r), on = (b, p) => b && !b.empty && p && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
      const z = m.zones.find((q) => { if (q.id === own) return false; const b = this.rectOf('zone', q.id); return on(b, c) && (!own || !on(b, s)); /* (one that is in no zone yet belongs to the ground it is put down on, also when it was moved within it) */ }) || (!own && this.zoneById(this.plcEdge('zone', f))); if (!z) return; r.section = ''; r.zone = z.id; told.push(r.name + ' is now in ' + z.name); });
    this.plcTold = told.length === 1 ? told[0] : ''; if (told.length) { this.bump(); this.showToast(told.length === 1 ? told[0] : told.length + ' rooms are now in another zone', true); }
  },
  plcDrop(k, at) {
    const u = this.ui(), m = this.M(), list = k === 'zone' ? m.zones : m.sections, word = k === 'zone' ? 'Zone ' : 'Section ';
    let n = list.length + 1; while (list.some((x) => x.name === word + n)) n++;
    if (this.plcBox && this.plcBox.no) return; // (it says what is in the way: nothing is put down there)
    const ids = this.plcBox ? this.plcBox.ids : [], sz = this.edGhostSize(k), size = ids.length ? undefined : { w: Math.max(600, Math.round(sz[0]) * 100), h: Math.max(600, Math.round(sz[1]) * 100) };
    this.say('Add a ' + word.trim().toLowerCase()); this.hideGhost();
    this.op(k === 'zone' ? { op: 'add_zone', name: word + n, at: at, size: size } : { op: 'add_section', name: word + n, zone: u.zoneId || undefined, at: at, size: size });
    const x = list[list.length - 1]; if (k !== 'zone') this.autoCode.add(x.id);
    const secs = ids.filter((id) => id.indexOf('sec:') === 0).map((id) => this.secById(id.slice(4))), rids = ids.filter((id) => id.indexOf('sec:') !== 0); secs.forEach((s) => { s.zone = x.id; });
    if (rids.length) this.op(rids.map((id) => Object.assign({ op: 'set_room', room: id }, k === 'zone' ? { zone: x.id } : { section: x.id })));
    this.put({ tool: '', nn: null }); this.sync(); this.plc = { kind: k === 'zone' ? 'zone' : 'sec', id: x.id }; this.goScope(k === 'zone' ? x.id : (x.zone || ''), k === 'zone' ? '' : x.id, { ms: 800 });
    this.plcOpen(true);
  },
  // ----- picking, drawing, dragging -----
  pathGroundXY(cx, cy) {
    const c = this.renderer && this.renderer.domElement; if (!c) return null;
    const b = c.getBoundingClientRect(), T = this.T, v = new T.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    const rc = this.pathRay || (this.pathRay = new T.Raycaster()); rc.setFromCamera(v, this.camera);
    const p = new T.Vector3(); return rc.ray.intersectPlane(this.gplane, p) ? { x: p.x - this.off.x, z: p.z - this.off.z } : null;
  },
  // a path that was just picked and lies under its own card: the view slides (and goes out a little when it is too long) until it stands beside the card
  pathBeside(p) {
    const el = this.pathEl.querySelector('[data-pcard] > div'), cr = el && el.getBoundingClientRect(), c = this.renderer && this.renderer.domElement; if (!cr || !this.cam) return;
    const b = c.getBoundingClientRect(), pts = this.pathPts(p), L = b.left + 40, R = cr.left - 40, was = this.cam, S = []; if (R - L < 240) return;
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= 8; k++) S.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * k / 8, z: pts[i].z + (pts[i + 1].z - pts[i].z) * k / 8 });
    const see = () => S.map((q) => this.pathScr(q.x, q.z)), under = (q) => q.x > cr.left - 16 && q.x < b.right && q.y > b.top + 84 && q.y < cr.bottom + 16;
    const cam = this.cam = Object.assign({}, this.tw ? this.tw.to : was); this.applyCam(); const go = see().some(under);
    for (let n = 0; go && n < 6; n++) {
      const Q = see(), hi = Q.reduce((a, q) => (q.x > a.x ? q : a)), lo = Q.reduce((a, q) => Math.min(a, q.x), 1e9), w = (hi.x - lo) / (R - L);
      if (w > 1.02) { cam.dist = Math.min(cam.dist * w, this.maxDist()); this.applyCam(); continue; }
      const d = hi.x - R; if (Math.abs(d) < 3) break; const g0 = this.pathGroundXY(hi.x - d, hi.y), g1 = this.pathGroundXY(hi.x, hi.y); if (!g0 || !g1) break;
      cam.tx += g1.x - g0.x; cam.tz += g1.z - g0.z; this.applyCam();
    }
    this.cam = was; this.applyCam(); if (go) this.tweenTo(cam, 450);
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
  // pixels to a metre on the ground at this place
  pathPxM(x, z) { const a = this.pathScr(x, z), b = this.pathScr(x + 1, z), c = this.pathScr(x, z + 1); return Math.max(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(c.x - a.x, c.y - a.y)) || 1; },
  // is a line all but level (or upright), so that it is laid level: hardly off on the screen (12 px), or over a long line up to 24 px if it
  // is under two degrees. A road 170 m long that runs 8 m aside is meant to slant, also when that is 22 px with the whole farm in view
  pathNearLevel(a, b) {
    const dx = Math.abs(b.x - a.x), dz = Math.abs(b.z - a.z), s = Math.min(dx, dz), t = Math.atan2(s, Math.max(dx, dz)), v = s * this.pathPxM(b.x, b.z);
    return t < 0.175 && (v <= 12 || (v <= 24 && t < 0.03));
  },
  pathSnap(g, last, o) {
    o = o || {};
    const sc = this.pathScr(g.x, g.z), R = Math.max(9, Math.min(22, 1.8 * this.pathPxM(g.x, g.z))); // (22 px, but never far across the ground when the whole farm is on the screen)
    let best = null, bd = R;
    // (what the line has just left does not pull the next point back: the door it starts at, the way it starts on)
    const back = (d, id, q) => !!last && (d ? last.at && last.door && Math.hypot(d.x - last.x, d.z - last.z) < 0.05 : last.join === id && Math.hypot(q.x - last.x, q.z - last.z) < 2.5);
    // in the gap between two rows of rooms the way runs down the middle of it (its doors are on it anyway)
    const hl = !o.skip && this.pathHalls().find((h) => { const c = h.ax === 'x' ? 'z' : 'x'; return g[c] > h.lo - 0.1 && g[c] < h.hi + 0.1 && g[h.ax] > h.s0 - 1.2 && g[h.ax] < h.s1 + 1.2; });
    // (right on a door's own green dot: that door, also in a narrow gap, where the way would run down the middle. Between the two, the nearer one)
    if (!o.skip) {
      const mid = hl ? this.pathScr(hl.ax === 'x' ? g.x : hl.mid, hl.ax === 'x' ? hl.mid : g.z) : null, md = mid ? Math.hypot(mid.x - sc.x, mid.y - sc.y) : 99;
      const dot = this.pathDoorSpots().map((d) => { const s = this.pathScr(d.sx, d.sz); return { d: d, v: Math.hypot(s.x - sc.x, s.y - sc.y) }; }).filter((q) => (q.v <= 6 || (q.v <= 10 && q.v < md)) && !back(q.d)).sort((p, q) => p.v - q.v)[0]; if (dot) return { x: dot.d.x, z: dot.d.z, door: dot.d };
    }
    // (straight across the gap instead: from wall to wall. The point before it was in the middle: it goes back to its own wall)
    if (hl && last && last.raw) {
      const c = hl.ax === 'x' ? 'z' : 'x', by = g[c] - last.raw[c]; if (last.raw[c] > hl.lo - 0.3 && last.raw[c] < hl.hi + 0.3 && Math.abs(by) > Math.max(0.6, (hl.hi - hl.lo) * 0.5) && Math.abs(g[hl.ax] - last[hl.ax]) < Math.max(0.6, Math.abs(by) * 0.35)) { const q = { x: last.x, z: last.z, wall: true, from: { x: last.x, z: last.z } }; q[c] = by > 0 ? hl.hi - 0.05 : hl.lo + 0.05; q.from[c] = by > 0 ? hl.lo + 0.05 : hl.hi - 0.05; return q; }
    }
    // (a gap wider than a corridor has room for a way along its side: pointed well off the middle, the way lies there)
    const side = hl && hl.hi - hl.lo > 3.2 && ((v) => v > 0.6 && v * this.pathPxM(g.x, g.z) > 24)(Math.abs(g[hl.ax === 'x' ? 'z' : 'x'] - hl.mid));
    if (hl && !side) { const c = hl.ax === 'x' ? 'z' : 'x', q = { x: g.x, z: g.z, raw: { x: g.x, z: g.z }, hall: hl }; q[c] = hl.mid; const e = Math.abs(g[hl.ax] - hl.s0) <= Math.abs(g[hl.ax] - hl.s1) ? hl.s0 : hl.s1; if (Math.abs(g[hl.ax] - e) < 1.2) q[hl.ax] = e; /* (the nearer end: in a short gap the far one took both clicks) */ const j = last && Math.abs(last[c] - hl.mid) > 0.3 && this.pathDoorSpots().find((d) => { const t = this.pathScr(d.x, d.z); return Math.hypot(t.x - sc.x, t.y - sc.y) < R; }); if (j) { if ((j[c] - hl.mid) * (hl.mid - last[c]) > 0) return { x: j.x, z: j.z, door: j }; /* (over the passage to a door on its far side) */ q.door = j; } return q; }
    this.pathDoorSpots().forEach((d) => { if (back(d)) return; const s = this.pathScr(d.x, d.z), dd = Math.hypot(s.x - sc.x, s.y - sc.y); if (dd < bd) { bd = dd; best = { x: d.x, z: d.z, door: d }; } });
    if (!best) this.pathDoc().forEach((p) => {
      if (p.id === o.skip) return;
      const pts = this.pathPts(p);
      pts.forEach((q) => { const s = this.pathScr(q.x, q.z), dd = Math.hypot(s.x - sc.x, s.y - sc.y); if (dd < bd && !back(null, p.id, q)) { bd = dd; best = { x: q.x, z: q.z, join: p.id }; } });
      if (best) return;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((g.x - a.x) * dx + (g.z - a.z) * dz) / l2));
        const q = { x: a.x + dx * t, z: a.z + dz * t }, s = this.pathScr(q.x, q.z), dd = Math.hypot(s.x - sc.x, s.y - sc.y);
        if (dd < Math.min(bd, 16, R) && !back(null, p.id, q)) { bd = dd; best = { x: q.x, z: q.z, join: p.id }; }
      }
    });
    if (best) return best;
    if (o.room !== false) {
      const r = this.M().rooms.find((q) => this.flParts(q).some((f) => g.x > f.x0 && g.x < f.x1 && g.z > f.z0 && g.z < f.z1));
      if (r) { let bb = null, bdd = 1e9; this.pathDoorSpots().forEach((d) => { if (d.rid !== r.id) return; const dd = Math.hypot(d.x - g.x, d.z - g.z); if (dd < bdd) { bdd = dd; bb = d; } }); 
        // (a click by a wall that is far from the door means that wall: the path ends there)
        const f = this.fp(r), ws = [[g.x - f.x0, f.x0 - 0.05, null], [f.x1 - g.x, f.x1 + 0.05, null], [g.z - f.z0, null, f.z0 - 0.05], [f.z1 - g.z, null, f.z1 + 0.05]].sort((a, b) => a[0] - b[0])[0];
        if (bb && bdd > 4 && ws[0] < 1.5) { const q = { x: ws[1] != null ? ws[1] : g.x, z: ws[2] != null ? ws[2] : g.z, wall: r.id }; if (last) { if (ws[1] == null && Math.abs(q.x - last.x) < 1.2) q.x = last.x; if (ws[2] == null && Math.abs(q.z - last.z) < 1.2) q.z = last.z; } return q; }
        if (bb) return { x: bb.x, z: bb.z, door: bb }; }
    }
    const p = { x: g.x, z: g.z }; if (side && !last) p.raw = { x: g.x, z: g.z };
    // (not when that would run back through the room whose door it starts at)
    if (last && !(last.dk && last.dk.nx * (p.x - last.x) + last.dk.nz * (p.z - last.z) < -0.5)) { const dx = p.x - last.x, dz = p.z - last.z, lr = last.hall && last.raw && Math.abs(last.raw[last.hall.ax] - last[last.hall.ax]) < 1.25 ? Object.assign({ x: last.x, z: last.z }, { [last.hall.ax]: last.raw[last.hall.ax] }) : last; if (this.pathNearLevel(last, p) || this.pathNearLevel(lr, p) || this.pathNearLevel(last.at || last, g)) {
      // (a way that starts on another way: its start slides along that one, so that the line lies where it is pointed and not where the start was caught)
      // (the same for a start in a corridor nobody has laid yet: along that corridor)
      const lv = Math.abs(dx) > Math.abs(dz), h = last.hall, st = (last.join || h) && Math.min(Math.abs(dx), Math.abs(dz)) > 0.05 ? (lv ? { x: last.x, z: p.z } : { x: p.x, z: last.z }) : null; if (st && (last.join ? this.pathOnWay(last.join, st) : (h.ax === 'z') === lv && st[h.ax] > h.s0 - 1.3 && st[h.ax] < h.s1 + 1.3)) { p.from = st; return p; }
      if (Math.abs(dx) > Math.abs(dz)) p.z = last.z; else p.x = last.x; } }
    return p;
  },
  // is a place on a way: anywhere on it, up to 30 cm from its edge
  pathOnWay(id, q) { const o = this.pathDoc().find((t) => t.id === id), t = o ? this.pathPts(o) : [], lim = o ? Math.max(0.06, this.pathWm(o) / 2 - 0.3) : 0; return t.some((a, i) => { const b = t[i + 1]; if (!b) return false; const ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((q.x - a.x) * ex + (q.z - a.z) * ez) / l2)); return Math.hypot(a.x + ex * u - q.x, a.z + ez * u - q.z) < lim; }); },
  // the last leg to a door or another path. All but straight: the free point before it steps into line. Through a room: it goes
  // straight on to the front of the door and turns in there. Anything else stays as it was drawn
  pathSquare(dr, last, p, g) {
    // (a start near the end of a corridor took that end. The line goes off across the corridor: it starts where it was pointed)
    if (last.hall && last.raw) { const k = last.hall.ax, c = k === 'x' ? 'z' : 'x'; if (Math.abs(p[c] - last[c]) > Math.abs(p[k] - last[k]) && Math.abs(last.raw[k] - last[k]) < 1.25) last[k] = last.raw[k]; }
    const F = this.flPartsAll();
    const clear = (a, b) => !F.some((f) => { let t0 = 0, t1 = 1; ['x', 'z'].forEach((k) => { const lo = f[k + '0'] + 0.05, hi = f[k + '1'] - 0.05, D = b[k] - a[k]; if (Math.abs(D) < 1e-6) { if (a[k] <= lo || a[k] >= hi) t1 = -1; return; } const u = (lo - a[k]) / D, v = (hi - a[k]) / D; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }); return (t1 - t0) * Math.hypot(b.x - a.x, b.z - a.z) > 0.1; });
    const dx = p.x - last.x, dz = p.z - last.z, v = Math.abs(dz) > Math.abs(dx), pp = dr.pts[dr.pts.length - 2];
    // an end that lies on another path may slide along that path, or sideways as far as that path is wide, to make the leg straight
    const slant = Math.min(Math.abs(dx), Math.abs(dz)), on = (id, q) => this.pathOnWay(id, q);
    // door to door in two clicks: round the rooms, not under their walls (not where a corridor runs between them: that is laid along its middle)
    if (last.dk && !pp && (p.door || p.road) && !p.hall && !last.hall) {
      if (p.road && p.road.nx && last.dk.nz) { const z0 = last.z + last.dk.nz * 0.8; if (Math.abs(p.z - z0) < 3) p.z = z0; } /* (anywhere on the road will do: straight on, no kink at its edge) */
      const t = p.door ? this.E.doorSites(this.M(), [p.door.rid])[p.door.k] : p.road, r = t && farmRound({ x: last.x, z: last.z, nx: last.dk.nx, nz: last.dk.nz }, { x: p.x, z: p.z, nx: t.nx, nz: t.nz }, this.PATH_W, F);
      if (r) { r.forEach((q) => dr.pts.push(q)); return; }
    }
    if (slant > 0.01 && slant < 0.18 * Math.max(Math.abs(dx), Math.abs(dz)) && slant < 6) {
      if (p.join && last.hold) { const q = v ? { x: last.x, z: p.z } : { x: p.x, z: last.z }; if (on(p.join, q) && clear(last, q)) { p.x = q.x; p.z = q.z; return; } }
      if (last.join && !pp) { const q = v ? { x: p.x, z: last.z } : { x: last.x, z: p.z }; if (on(last.join, q) && clear(q, p)) { last.x = q.x; last.z = q.z; return; } }
    }
    if (!last.hold && (this.pathNearLevel(last, p) || (g && this.pathNearLevel(last.at || last, g))) && Math.min(Math.abs(dx), Math.abs(dz)) < 0.18 * Math.max(Math.abs(dx), Math.abs(dz)) && (!pp || (v ? Math.abs(pp.z - last.z) < 0.05 : Math.abs(pp.x - last.x) < 0.05))) {
      const q = v ? { x: p.x, z: last.z } : { x: last.x, z: p.z }; if (clear(q, p)) { last.x = q.x; last.z = q.z; return; }
    }
    // both ends are held and the line between them would run a little askew for its whole length: straight on, and in at the end
    if (last.hold && slant >= 0.6 && slant < 0.18 * Math.max(Math.abs(dx), Math.abs(dz)) && (p.door || p.join) && (this.pathNearLevel(last, p) || (g && this.pathNearLevel(last.at || last, g)))) { // (one that was pointed aslant from door to door stays aslant)
      const q = v ? { x: last.x, z: p.z } : { x: p.x, z: last.z }; if (clear(last, q) && clear(q, p)) { dr.pts.push(q); return; } }
    if (clear(last, p)) return;
    // (from a door round the corner of its own room: a few steps straight out first)
    if (last.dk && !pp) {
      const s = last.dk, f = { x: last.x + s.nx * 0.85, z: last.z + s.nz * 0.85 }, c = Math.abs(s.nx) > 0.5 ? { x: f.x, z: p.z } : { x: p.x, z: f.z };
      if (clear(f, c) && clear(c, p)) { dr.pts.push(f, c); return; }
    }
    if (!p.door) return;
    const s = this.E.doorSites(this.M(), [p.door.rid])[p.door.k]; if (!s) return;
    const f = { x: p.x + s.nx * 0.85, z: p.z + s.nz * 0.85 }, ways = [[{ x: last.x, z: f.z }, f], [{ x: f.x, z: last.z }, f]].filter((w) => clear(last, w[0]) && clear(w[0], w[1]));
    if (ways.length) ways[0].forEach((q) => dr.pts.push({ x: q.x, z: q.z }));
  },
  // the next leg of the way that is drawn, to p, the place the pointer means (g): the click takes what the preview shows. It goes straight out of a door and round the rooms (farmLeg).
  // { pts: the points up to p, p, no: '' or the name of the room there is no way round }
  pathLeg(dr, p0, g) {
    const pts = dr.pts.map((q) => Object.assign({}, q)), n = pts.length, last = pts[n - 1], p = Object.assign({}, p0); if (!last) return { pts: pts, p: p, no: '' };
    if (p.from) { last.x = p.from.x; last.z = p.from.z; delete last.raw; last.hold = true; }
    else if (p.door || p.join || p.wall || p.road || (last.dk && n === 1)) this.pathSquare({ pts: pts }, last, p, g);
    const s = p.door && this.E.doorSites(this.M(), [p.door.rid])[p.door.k], R = this.M().rooms.filter((q) => q.at), l = farmLeg(pts.slice(n - 1).concat([p]), n === 1 ? last.dk : null, s ? { nx: Math.round(s.nx), nz: Math.round(s.nz) } : null, this.PATH_W, R.map((q) => this.fp(q)));
    return l.pts ? { pts: pts.slice(0, n).concat(l.pts.map((q) => ({ x: q.x, z: q.z }))), p: p, no: '' } : { pts: pts.slice(0, n), p: p, no: R[l.no].name };
  },
  // a point on the yard road: the way ends at the road's edge, straight on from the last point when that is where it was heading
  pathToRoad(g, last, p) {
    const R = this.pathRoad(); if (!R || !last || p.door || p.join || p.wall || p.hall) return p;
    // (the drive from the gate: to its nearer edge, level when it was all but level)
    if (R.dx0 != null && g.x > R.dx0 - 0.4 && g.x < R.dx1 + 0.4 && g.z > R.z + 5.2) {
      if (last.x > R.dx0 - 0.4 && last.x < R.dx1 + 0.4) return p; const lf = last.x < R.dx0, q = { x: lf ? R.dx0 + 0.1 : R.dx1 - 0.1, z: p.z, road: { nx: lf ? -1 : 1, nz: 0 } }; if (Math.abs(q.z - last.z) < 0.25 * Math.abs(q.x - last.x)) q.z = last.z; if (q.z < R.z + 5) q.z = R.z + 5; return q;
    }
    if (g.x < R.x0 || g.x > R.x1 || g.z < R.z - 0.4 || g.z > R.z + 5.2) return p;
    if (last.z > R.z - 0.4 && last.z < R.z + 5.2) return p; // (it started on the road)
    const over = last.z > R.z + 2.5, q = { x: p.x, z: over ? R.z + 4.9 : R.z + 0.1, road: { nx: 0, nz: over ? 1 : -1 } }; if (Math.abs(q.x - last.x) < 0.25 * Math.abs(q.z - last.z)) q.x = last.x; return q;
  },
  // what a way joins: the names for its card ("Room 4 to Nursery 1", "Quarantine 1 to the road")
  pathEnds(p) {
    const P = this.pathPts(p), R = this.pathRoad(), M = this.M(), all = this.pathDoc();
    const at = (q) => { const d = this.pathDoorSpots().map((s) => ({ s: s, d: Math.hypot(s.x - q.x, s.z - q.z) })).sort((a, b) => a.d - b.d)[0]; if (d && d.d < 0.8) return (M.rooms.find((r) => r.id === d.s.rid) || {}).name || ''; if (all.some((o) => o.id !== p.id && this.pathOnWay(o.id, q))) return 'a path'; if (R && q.x > R.x0 - 0.5 && q.x < R.x1 + 0.5 && q.z > R.z - 0.5 && q.z < R.z + 5.5) return 'the road'; if (R && R.dx0 != null && q.x > R.dx0 - 0.5 && q.x < R.dx1 + 0.5 && q.z > R.z) return 'the road'; return ''; };
    let a = at(P[0]), b = at(P[P.length - 1]); if (/^(a path|the road)$/.test(a) && b && !/^(a path|the road)$/.test(b)) { const t = a; a = b; b = t; }
    return a && b ? a.charAt(0).toUpperCase() + a.slice(1) + ' to ' + b : a || b ? 'From ' + (a || b) : '';
  },
  // a click while drawing: a point. The last point clicked again finishes; a point on a door or another path (after the first) finishes too
  pathClick(e) {
    const dr = this.pathDraw; if (!dr) return true;
    const g = this.pathGround(e); if (!g) return true;
    const last = dr.pts[dr.pts.length - 1];
    // (clicked again: where the point is, or where the click was that a door or a way pulled away. A click beside it is the next point)
    if (last) { const off = (q) => { const s = this.pathScr(q.x, q.z); return Math.hypot(s.x - e.clientX, s.y - e.clientY); }, d = off(last); if (d < 9 || (d < 22 && off(last.at || last) < 9)) { this.pathAct(dr.pts.length >= 2 ? 'finish' : 'none'); return true; } }
    const q0 = this.pathToRoad(g, last, this.pathSnap(g, last));
    if (last && Math.hypot(q0.x - last.x, q0.z - last.z) < 0.3) return true;
    const leg = this.pathLeg(dr, q0, g), p = leg.p; if (leg.no) { this.pathHover = g; this.pathSig = ''; this.pathUiSig = ''; this.dirty = true; return true; } // (no way round that room: the preview is red and the line says so. What is drawn stays)
    dr.pts = leg.pts;
    const s0 = p.door && this.E.doorSites(this.M(), [p.door.rid])[p.door.k];
    dr.pts.push({ x: p.x, z: p.z, hold: !!(p.door || p.join || p.wall || p.road), door: !!p.door, dk: s0 ? { nx: s0.nx, nz: s0.nz } : undefined, join: p.join, at: { x: g.x, z: g.z }, raw: !last ? p.raw : undefined, hall: !last && !p.door ? p.hall : undefined, hl: p.door || p.join ? undefined : p.hall });
    if (dr.pts.length >= 2 && (p.door || p.join || p.road)) { this.pathAct('finish'); return true; }
    this.pathSig = ''; this.pathUiSig = ''; this.dirty = true; this.ovLast = null; if (this.ovPaint) this.ovPaint();
    return true;
  },
  // how wide a way being drawn is: straight down a corridor it is as wide as the corridor
  pathDraftW(pts) { const h = pts.length === 2 && this.pathHalls().find((q) => this.pathIsHall(pts, q.w, [q])); return h ? Math.min(6, Math.floor(h.w * 100 + 0.05) / 100) : this.PATH_W; },
  // an end that was pointed at the far side of a passage it runs across goes to that wall: a point in a passage lies in its middle,
  // which is right for a bend and leaves a way to a door over there short of it
  pathToWall(P) {
    const n = P.length - 1; [[0, 1], [n, n - 1]].forEach(([i, j]) => {
      const e = P[i], b = P[j], h = e.hl; if (!h || !e.at) return; const c = h.ax === 'x' ? 'z' : 'x', d = e[c] - b[c]; if (Math.abs(e[c] - h.mid) > 0.05 || Math.abs(d) < 0.5 || Math.abs(d) < Math.abs(e[h.ax] - b[h.ax])) return;
      if ((e.at[c] - h.mid) * Math.sign(d) > (h.hi - h.lo) * 0.3) e[c] = d > 0 ? h.hi - 0.05 : h.lo + 0.05;
    });
  },
  // a suggested way whose lane was deleted ends in front of the door that lane went on to: it runs on to that door's wall. So does
  // the way `mine`, which was made wider and now stands before a door it was beside
  pathToDoors(mine) {
    const D = this.pathDoorSpots().map((d) => ({ x: d.x, z: d.z, nx: Math.sign(Math.round(d.sx * 100 - d.x * 100)), nz: Math.sign(Math.round(d.sz * 100 - d.z * 100)) })), all = this.pathDoc(), ops = [], road = this.pathRoad();
    all.filter((p) => (mine ? p.id === mine : p.auto)).forEach((p) => {
      const P = this.pathPts(p), n = P.length - 1, w = this.pathWm(p); let ch = false;
      [[0, 1], [n, n - 1]].forEach(([i, j]) => {
        const e = P[i], b = P[j], l = Math.hypot(e.x - b.x, e.z - b.z) || 1, ux = (e.x - b.x) / l, uz = (e.z - b.z) / l; if (D.some((d) => Math.hypot(d.x - e.x, d.z - e.z) < 0.3) || (road && Math.abs(e.z - road.z) < 1) || all.some((o) => o.id !== p.id && this.pathOnWay(o.id, e))) return;
        const g = D.map((d) => ({ d, on: (e.x - d.x) * d.nx + (e.z - d.z) * d.nz, by: Math.abs((e.x - d.x) * d.nz) + Math.abs((e.z - d.z) * d.nx) })).filter((q) => ux * q.d.nx + uz * q.d.nz < -0.95 && q.on > 0.05 && q.on <= 1.5 && q.by <= w / 2 + 0.6).sort((a, c) => a.by - c.by)[0];
        if (g) { e.x += ux * g.on; e.z += uz * g.on; ch = true; }
      });
      if (ch) ops.push({ op: 'set_path', id: p.id, keep: !!p.auto, pts: P.map((q) => [Math.round(q.x * 100), Math.round(q.z * 100)]) });
    });
    if (ops.length) this.op(ops);
  },
  pathFinish() {
    const dr = this.pathDraw; if (!dr) return;
    this.pathDraw = null; this.pathHover = null;
    if (dr.pts.length < 2) return;
    this.say('Add a path', 'path:' + Date.now());
    this.pathToWall(dr.pts);
    const w = this.pathDraftW(dr.pts), pts = this.pathTidy(farmReach(dr.pts, this.pathDoc().map((q) => ({ pts: this.pathPts(q), w: this.pathWm(q) })), this.flPartsAll()), w);
    const res = this.op({ op: 'add_path', pts: pts.map((p) => [Math.round(p.x * 100), Math.round(p.z * 100)]), w: Math.round(w * 100) });
    this.pathSel = res.info && res.info.id ? res.info.id : '';
    this.pathRefit();
  },
  // a way drawn by hand, put straight (farmTidy in flow.net.js): an end on a door or on another way stays where it is
  // the corners that make a slanted leg square: one or two of them, clear of the rooms and straight out of a door at either end where that is possible
  pathCorner(a, b, da, db, F) {
    const cut = (p, q) => F.some((f) => Math.min(p.x, q.x) < f.x1 - 0.05 && Math.max(p.x, q.x) > f.x0 + 0.05 && Math.min(p.z, q.z) < f.z1 - 0.05 && Math.max(p.z, q.z) > f.z0 + 0.05), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    // (the way it leaves a door: along the door's normal and away from it)
    const off = (d, p, q) => (d && ((q.x - p.x) * d.nx + (q.z - p.z) * d.nz) < 0.3 ? 1 : 0), all = [[{ x: a.x, z: b.z }], [{ x: b.x, z: a.z }], [{ x: a.x, z: mz }, { x: b.x, z: mz }], [{ x: mx, z: a.z }, { x: mx, z: b.z }]];
    const cost = (c) => { const L = [a].concat(c, [b]); return L.slice(1).filter((q, i) => cut(L[i], q)).length * 10 + (off(da, a, L[1]) + off(db, b, L[L.length - 2])) * 3 + c.length; };
    return all.map((c) => ({ c: c, v: cost(c) })).sort((p, q) => p.v - q.v)[0].c;
  },
  // rooms that were moved take the ends of the drawn paths at their doors along; the rest of such a path stays as it was drawn, and goes round
  // what now stands in its way. A path between two rooms that moved together moves with them. One that is at no such door, and that a room now
  // stands on, goes round that room. old: the doors and the rooms before the move (pathOld)
  // (G: the grounds of the zones and sections as they lay then)
  pathOld() { const s = this.E.doorSites(this.M()), M = this.M(); s.F = this.flPartsAll(); s.G = M.zones.map((z) => ['zone', z.id]).concat(M.sections.map((q) => ['sec', q.id])).map((q) => { const b = this.rectOf(q[0], q[1]); return b && { k: q[0], id: q[1], x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1 }; }).filter(Boolean); return s; },
  // the drawn paths that lie wholly on the ground of a zone or section that was moved as a whole, and how far each goes along with it: a map of path id to { x, z }.
  // Not one that ends at the door of a room that stayed, or on another path that stays
  pathsCarried(old, N) {
    const out = new Map(), G = (old.G || []).map((g) => { const b = this.rectOf(g.k, g.id), x = b ? b.x0 - g.x0 : 0, z = b ? b.z0 - g.z0 : 0; return b && Math.hypot(x, z) > 0.05 && Math.abs(b.x1 - g.x1 - x) < 0.02 && Math.abs(b.z1 - g.z1 - z) < 0.02 ? Object.assign({}, g, { x: x, z: z }) : null; }).filter(Boolean); if (!G.length) return out;
    const D = this.pathDoc().filter((p) => !p.auto), ends = (p) => { const P = this.pathPts(p); return [P[0], P[P.length - 1]]; };
    D.forEach((p) => { const P = this.pathPts(p), g = G.find((q) => P.every((t) => t.x > q.x0 - 0.05 && t.x < q.x1 + 0.05 && t.z > q.z0 - 0.05 && t.z < q.z1 + 0.05)); if (g) out.set(p.id, { x: g.x, z: g.z }); });
    const held = (p, v) => ends(p).some((e) => old.some((s) => { const t = N.get(s.room + ':' + s.k); return Math.hypot(s.x / 100 - e.x, s.z / 100 - e.z) < 0.35 && t && Math.hypot((t.x - s.x) / 100 - v.x, (t.z - s.z) / 100 - v.z) > 0.05; }) || D.some((o) => o.id !== p.id && !out.has(o.id) && this.pathOnWay(o.id, e)));
    for (let more = true; more;) { more = false; D.forEach((p) => { const v = out.get(p.id); if (v && held(p, v)) { out.delete(p.id); more = true; } }); }
    return out;
  },
  // out of the door this end of a path is at, or null
  pathDoorAt(p, S) { const s = S.find((d) => Math.hypot(d.x / 100 - p.x, d.z / 100 - p.z) < 0.35); return s ? { nx: s.nx, nz: s.nz } : null; },
  pathsMoved(old, but) {
    if (!old || !this.pathDoc().some((p) => !p.auto)) return;
    const N = new Map(this.E.doorSites(this.M()).map((s) => [s.room + ':' + s.k, s])), F = this.flPartsAll(), ops = [], same = (a, b) => ['x0', 'x1', 'z0', 'z1'].every((k) => Math.abs(a[k] - b[k]) < 0.02), on = old.F ? F.filter((f) => !old.F.some((q) => same(f, q))) : [], cuts = (L, R) => L.slice(1).some((q, i) => farmCut(L[i], q, -0.05, R) >= 0);
    const by = (q) => { let b = null; old.forEach((s) => { const d = Math.hypot(s.x / 100 - q.x, s.z / 100 - q.z), t = N.get(s.room + ':' + s.k); if (t && d < 1.3 && (!b || d < b.d)) b = { d: d, x: (t.x - s.x) / 100, z: (t.z - s.z) / 100, nx: t.nx, nz: t.nz }; }); return b && Math.hypot(b.x, b.z) > 0.05 ? b : null; };
    const with0 = this.pathsCarried(old, N);
    this.pathDoc().forEach((p) => {
      if (p.auto || p.id === but) return; const go = with0.get(p.id); if (go) { ops.push({ op: 'set_path', id: p.id, by: { x: Math.round(go.x * 100), z: Math.round(go.z * 100) } }); return; }
      const P0 = this.pathPts(p), A = by(P0[0]), B = by(P0[P0.length - 1]), w = this.pathWm(p); let pts = P0.map((q) => ({ x: q.x, z: q.z }));
      if (!A && !B) { /* nothing takes it along */ } else if (A && B && Math.hypot(A.x - B.x, A.z - B.z) < 0.05) pts.forEach((q) => { q.x += A.x; q.z += A.z; });
      else {
        [[A, 0], [B, 1]].forEach((e) => {
          const m = e[0]; if (!m) return; const i = e[1] ? pts.length - 1 : 0, k = e[1] ? i - 1 : 1, was = pts.map((q) => ({ x: q.x, z: q.z })), q = pts[i], b = pts[k], up = Math.abs(q.x - b.x) <= Math.abs(q.z - b.z); q.x += m.x; q.z += m.z;
          if (pts.length === 2) { const S = (o, x) => ({ x: o.x, z: o.z, nx: x ? x.nx : 0, nz: x ? x.nz : 0 }); pts = [pts[0]].concat(farmRound(S(pts[0], A), S(pts[1], B), w, F) || [], [pts[1]]); return; }
          if (up) b.x += m.x; else b.z += m.z; const Q = { id: p.id, pts0: was }, L = pts.length; pts = this.pathRoundLegs(pts, i, Q); if (pts.length === L && L > 3) pts = this.pathRoundLegs(pts, k, Q);
        });
        // (a path drawn square stays square)
        const slant = (a, b) => Math.min(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) > 0.3;
        if (!P0.some((q, i) => i && slant(P0[i - 1], q))) for (let i = pts.length - 1; i > 0; i--) if (slant(pts[i - 1], pts[i])) pts.splice(i, 0, ...this.pathCorner(pts[i - 1], pts[i], i === 1 ? A : null, i === pts.length - 1 ? B : null, F));
        const n = pts.length - 1; pts = this.pathTidy(pts.map((q, i) => ({ x: q.x, z: q.z, hold: i === 0 || i === n, door: i === 0 ? !!A : i === n ? !!B : false })), w);
        // (the old corner lies past the new one: no dead end stays behind there. One that was drawn stays)
        if (farmBack(P0, 0.5).length === farmPlain(P0).length) pts = farmBack(pts);
      }
      const off = on.length && !cuts(P0, old.F) && this.pathOff(p.id, pts, w, F, on); if (off) pts = off; else if (!A && !B) return;
      ops.push({ op: 'set_path', id: p.id, pts: pts.map((q) => [Math.round(q.x * 100), Math.round(q.z * 100)]) });
    });
    if (ops.length) { this.op(ops); this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true; }
  },
  // round the rooms (farmOff in flow.net.js), and off a wall that now stands on its edge. on: the rooms that grew or were moved
  pathOff(id, pts, w, F, on) {
    const S = this.E.doorSites(this.M()), n = pts.length - 1, D = [pts[0], pts[n]].map((p) => this.pathDoorAt(p, S)), off = farmOff(pts, D[0], D[1], w, F, on); if (off) return off;
    // (the steps out of a door lie along that door's own wall)
    const cut = (a, b, da, db) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, t = (d) => (d ? Math.min(l / 2, w / 2 + 0.1) / l : 0), at = (k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }); return farmCut(at(t(da)), at(1 - t(db)), w / 2 - 0.05, on || F) >= 0; };
    if (!pts.slice(1).some((q, i) => cut(pts[i], q, i ? null : D[0], i === n - 1 ? D[1] : null))) return null;
    return farmTidy(pts.map((p, i) => ({ x: p.x, z: p.z, hold: (i === 0 || i === n) && !!(D[i ? 1 : 0] || this.pathDoc().some((o) => o.id !== id && this.pathOnWay(o.id, p))), door: (i === 0 || i === n) && !!D[i ? 1 : 0] })), w, F);
  },
  pathTidy(pts, w) { return farmTidy(pts, w, this.flPartsAll()); },
  pathDelete() {
    const id = this.pathSel; if (!id) return;
    this.say('Delete a path', 'path:' + Date.now());
    this.op({ op: 'remove_path', id: id }); this.pathSel = ''; this.pathToDoors();
    this.showToast('Path deleted');
  },
  // the dot that changes a path's width: on its edge, a quarter along its longest piece (none when the piece is too short on the screen for one more dot)
  pathWDot(p, pts) {
    let k = 0, L = 0; for (let i = 0; i < pts.length - 1; i++) { const n = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z); if (n > L) { L = n; k = i; } } if (!L) return null;
    const a = pts[k], b = pts[k + 1], h = this.pathWm(p) / 2, sa = this.pathScr(a.x, a.z), sb = this.pathScr(b.x, b.z); if (Math.hypot(sa.x - sb.x, sa.y - sb.y) < 150) return null;
    // (the edge that is nearer to the eye: a wall never hides it)
    const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, m = { x: a.x + (b.x - a.x) * 0.27, z: a.z + (b.z - a.z) * 0.27 }, s1 = this.pathScr(m.x + nx, m.z + nz), s2 = this.pathScr(m.x - nx, m.z - nz), g = s1.y >= s2.y ? 1 : -1; this.pathWCur = this.flGripCur ? this.flGripCur({ x: s1.x - s2.x, y: s1.y - s2.y }) : 'ns-resize';
    return { x: m.x + nx * g * h, z: m.z + nz * g * h, mx: m.x, mz: m.z, nx: nx * g, nz: nz * g };
  },
  // a corridor and the rooms along it. side: 1 or -1, the side whose rooms give way (they go along with its wall, as the pens beside a walkway do;
  // what stands behind them within a corridor's width goes too). null for a way that has no rooms on both sides
  pathHall(p, side) {
    const P = this.pathPts(p); let k = 0, L = 0; P.forEach((q, i) => { if (!i) return; const n = Math.hypot(q.x - P[i - 1].x, q.z - P[i - 1].z); if (n > L) { L = n; k = i; } }); if (!L) return null;
    const a = P[k - 1], b = P[k], ax = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z', c = ax === 'x' ? 'z' : 'x', S0 = ax + '0', S1 = ax + '1', C0 = c + '0', C1 = c + '1'; if (Math.abs(a[c] - b[c]) > 0.1) return null;
    const s0 = Math.min(a[ax], b[ax]), s1 = Math.max(a[ax], b[ax]), H = this.pathHalls().filter((h) => h.ax === ax && a[c] > h.lo - 0.1 && a[c] < h.hi + 0.1 && Math.min(s1, h.s1) - Math.max(s0, h.s0) > 1); if (!H.length) return null;
    const lo = Math.max(...H.map((h) => h.lo)), hi = Math.min(...H.map((h) => h.hi)), gap = hi - lo; if (gap < 0.5 || H.reduce((n, h) => n + Math.min(s1, h.s1) - Math.max(s0, h.s0), 0) < 0.5 * L) return null;
    const R = this.M().rooms.filter((q) => q.at).map((q) => Object.assign({ id: q.id }, this.fp(q))), r0 = Math.min(...H.map((h) => h.s0)), r1 = Math.max(...H.map((h) => h.s1)), over = (q, m) => q[S0] < m[S1] - 0.05 && q[S1] > m[S0] + 0.05;
    const far = (q) => (side > 0 ? q[C0] - hi : lo - q[C1]), back = (q, m) => (side > 0 ? q[C0] - m[C1] : m[C0] - q[C1]), set = R.filter((q) => far(q) > -0.3 && far(q) < 3 && q[S1] > r0 + 0.05 && q[S0] < r1 - 0.05);
    const grow = (T, ok) => { for (let more = true; more;) { more = false; R.forEach((q) => { if (T.indexOf(q) < 0 && ok(q, T)) { T.push(q); more = true; } }); } return T; };
    grow(set, (q, T) => T.some((m) => over(q, m) && back(q, m) > -0.3 && back(q, m) < 6)); if (!set.length) return null;
    // the rooms that have to move when that side's wall goes d metres out (or comes in): [] when something that does not go along is in the way
    const move = (d) => { const hit = (q, m) => over(q, m) && q[C0] < m[C1] + side * d - 0.02 && q[C1] > m[C0] + side * d + 0.02, T = d > 0 ? grow(set.slice(), (q, T) => far(q) > -0.3 && T.some((m) => hit(q, m))) : set.slice(); return R.some((q) => T.indexOf(q) < 0 && T.some((m) => hit(q, m) && !hit2(q, m))) ? [] : T; }, hit2 = (q, m) => over(q, m) && q[C0] < m[C1] - 0.02 && q[C1] > m[C0] + 0.02;
    const w0 = this.pathWm(p), full = w0 > gap - 0.15;
    // the corridor w metres wide: d, how far the rooms go; by, how far the middle of the way goes. Wider than the gap: they give way. Narrower: only when
    // the edge of a way that lies wall to wall is pulled in, the wall comes along; a smaller number typed makes the way narrower and leaves the rooms
    return { c: c, at: a[c], gap: gap, full: full, side: side, w0: w0, to: (w, pulled) => { const d = full && pulled ? w - gap : Math.max(0, w - gap), T = Math.abs(d) < 0.05 ? [] : move(d); return T.length ? { w: w, d: d * side, rooms: T, by: (side > 0 ? lo + w / 2 : hi - w / 2) - a[c] } : { w: w, d: 0, rooms: [], by: 0 }; } };
  },
  // rooms put d metres on from where they stood (B: where they stood)
  pathHallPut(B, c, d) { B.forEach((q) => { const r = this.roomById(q.id), rm = (this.rooms || []).find((x) => x.r === r); if (!r) return; this.setAt(r, q.x0 + (c === 'x' ? d : 0), q.z0 + (c === 'z' ? d : 0)); if (rm) this.placeRoom(rm); }); },
  // the side of the way that is nearer to the eye (its width dot is there)
  pathWSide(p) { const q = this.pathWDot(p, this.pathPts(p)); return q ? Math.sign(Math.round((Math.abs(q.nx) > Math.abs(q.nz) ? q.nx : q.nz) * 100)) || 1 : 1; },
  pathWPull(ev) {
    const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p) return; const pts = this.pathPts(p), q = this.pathWDot(p, pts), w0 = this.pathWm(p); if (!q) return; this.pathHeld = 0;
    const side = this.pathWSide(p), hp = this.pathHall(p, side); let held = [];
    if (hp) {
      const at0 = this.pathPts(p), back = () => { this.pathHallPut(held, hp.c, 0); held = []; }, slack = hp.full ? 0 : Math.max(0, (hp.gap - w0) / 2); void at0;
      this.flEdgePull(ev, (x) => this.pathScr(q.mx + q.nx * (w0 / 2 + x), q.mz + q.nz * (w0 / 2 + x)), (x) => {
        let w = hp.full ? w0 + x : x < slack ? w0 + 2 * x : hp.gap + x - slack; w = Math.max(0.6, Math.min(20, Math.round(w * 10) / 10)); if (this.pathWl && this.pathWl.w === w) return;
        const m = hp.to(w, true); held.filter((r) => m.rooms.indexOf(r) < 0).forEach((r) => this.pathHallPut([r], hp.c, 0)); held = m.rooms.slice(); this.pathHallPut(held, hp.c, m.d);
        this.pathWl = { id: p.id, w: w, c: hp.c, at: hp.at, by: m.by }; this.pathSig = ''; this.dirty = true;
      }, () => { const l = this.pathWl; back(); this.pathWl = null; if (l && l.w !== w0) this.pathSetW(l.w * 100, side); this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true; return true; });
      return;
    }
    this.flEdgePull(ev, (x) => this.pathScr(q.mx + q.nx * (w0 / 2 + x), q.mz + q.nz * (w0 / 2 + x)), (x) => { const w = Math.max(0.6, Math.min(20, Math.round((w0 + 2 * x) * 10) / 10)); if (this.pathWl && this.pathWl.w === w) return; this.pathWl = { id: p.id, w: w }; this.pathSig = ''; this.dirty = true; }, () => { const l = this.pathWl; this.pathWl = null; if (l && l.w !== w0) this.pathSetW(l.w * 100); this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true; });
  },
  pathSetW(w, side) {
    const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p) return;
    w = Math.max(60, Math.min(2000, Math.round(w)));
    if (w === (p.w || 120)) { this.pathUiSig = ''; return; }
    this.say('Path width', 'path:w:' + p.id);
    let hp = this.pathHall(p, side || 1); if (hp && !side && w / 100 > hp.gap) hp = this.pathHall(p, this.pathWSide(p));
    const m = hp && hp.to(w / 100, !!side); if (m && m.rooms.length) { this.pathHallSet(p, w, hp, m); return; }
    this.op([{ op: 'set_path', id: p.id, w: w }].concat(this.pathWidthKeep(p, w)));
    // (made wider, a way along a wall moves off that wall and not under the room)
    const q = this.pathDoc().find((x) => x.id === p.id), a = this.pathPts(q), n = a.length - 1, tidy = (held) => this.pathTidy(a.map((t, i) => ({ x: t.x, z: t.z, hold: (i === 0 || i === n) && held(t) })), w / 100);
    // (an end in the open goes along; one on a door stays; one on another way may slide on it, but not come off it)
    const door = (t) => this.pathDoorSpots().some((d) => Math.hypot(d.x - t.x, d.z - t.z) < 0.3), ons = (t) => this.pathDoc().filter((o) => o.id !== p.id && this.pathOnWay(o.id, t)).map((o) => o.id);
    let b = tidy(door); if ([[a[0], b[0]], [a[n], b[b.length - 1]]].some(([t, u]) => ons(t).some((id) => !this.pathOnWay(id, u)))) b = tidy(() => true); if (JSON.stringify(b.map((t) => [Math.round(t.x * 100), Math.round(t.z * 100)])) !== JSON.stringify(q.pts)) this.op({ op: 'set_path', id: p.id, pts: b.map((t) => [Math.round(t.x * 100), Math.round(t.z * 100)]) });
    this.pathToDoors(p.id); this.pathRefit(); // (a door it came away from gets its few steps to the way)
  },
  // a way with doors along one side only keeps to that wall when its width changes: made narrower it would come away from
  // the doors, made wider it would run into the rooms. With doors on both sides, or none, it changes about its middle (one side with three times
  // the doors of the other counts as the only one). In a corridor, with rooms along both sides and less than half a metre to spare
  // on either, it stays in the middle; with more to spare its doors would no longer open on it, and it keeps to them.
  pathWidthKeep(p, w) {
    const w0 = p.w || 120, pts = p.pts.map((q) => q.slice()), ds = this.pathDoors().map((d) => ({ x: d.door.x * 100, z: d.door.z * 100, n: [d.nx, d.nz] })), ops = [], cut = [], halls = this.pathHalls();
    for (let i = 1; i < p.pts.length; i++) {
      const a = p.pts[i - 1], b = p.pts[i], v = Math.abs(b[0] - a[0]) < 2 ? 1 : Math.abs(b[1] - a[1]) < 2 ? 0 : -1; if (v < 0) continue; // v 1: runs along z
      const c = v ? 0 : 1, lo = Math.min(a[v], b[v]) - 60, hi = Math.max(a[v], b[v]) + 60, side = {};
      ds.forEach((d) => { const at = [d.x, d.z], o = at[c] - a[c]; if (at[v] < lo || at[v] > hi || Math.abs(o) > w0 / 2 + 40 || Math.abs(o) < 20 || d.n[c] * o >= 0) return; side[Math.sign(o)] = (side[Math.sign(o)] || 0) + 1; });
      const k = Object.keys(side).sort((m, n) => side[n] - side[m]), hl = halls.find((h) => h.ax === (v ? 'z' : 'x') && a[c] > h.lo * 100 && a[c] < h.hi * 100 && (h.hi - h.lo) * 100 - w <= 90 && Math.min(hi - 60, h.s1 * 100) - Math.max(lo + 60, h.s0 * 100) > 0.6 * (hi - lo - 120));
      if (!hl && (!k.length || (k.length > 1 && side[k[0]] < 3 * side[k[1]]))) continue;
      const by = Math.round(hl ? hl.mid * 100 - a[c] : +k[0] * (w0 - w) / 2); if (!by) continue;
      pts[i - 1][c] = a[c] + by; pts[i][c] = b[c] + by; if (Math.abs(by) > w / 2 - 10) cut.push({ c: c, v: v, at: a[c], lo: lo, hi: hi, by: by });
    }
    if (pts.some((q, i) => q[0] !== p.pts[i][0] || q[1] !== p.pts[i][1])) ops.push({ op: 'set_path', id: p.id, pts: pts });
    // another way that ended on it follows, when it would be left short
    if (cut.length) this.pathDoc().forEach((q) => { if (q.id === p.id) return; let on = false; const np = q.pts.map((t, i) => { const e = i === 0 || i === q.pts.length - 1, m = e && cut.find((x) => Math.abs(t[x.c] - x.at) < 5 && t[x.v] >= x.lo && t[x.v] <= x.hi); if (!m) return t; on = true; const n = t.slice(); n[m.c] += m.by; return n; }); if (on) ops.push({ op: 'set_path', id: q.id, pts: np, keep: true }); });
    return ops;
  },
  pathAct(a) {
    if (a === 'first') { // nothing stands here, so it is put down at once: in the middle, in a zone in its corner (see yardCorner)
      const c = this.plcScope(), rc = c.kind === 'farm' ? null : this.rectOf(c.kind, c.id), gm = this.geom(this.newRoomShell()); this.dropToast(); this.plc = null;
      const cr = c.kind === 'zone' && rc && yardCorner(rc, gm.fw, gm.fl, this.M().rooms.filter((q) => q.at).map((q) => this.fp(q)));
      this.put({ tool: 'room' }); this.ghostAt = cr || { x: Math.round((rc ? (rc.x0 + rc.x1) / 2 : 0) - gm.fw / 2), z: Math.round((rc ? (rc.z0 + rc.z1) / 2 : 0) - gm.fl / 2) }; this.yardIn = !!cr; this.dropNew(); this.yardIn = false;
    }
    else if (a === 'plcrooms') { this.plcPick = !this.plcPick; if (this.reframe) this.reframe(500, 'fit'); } // (the rooms that can be picked are in view: see scopeFit)
    else if (a === 'plcback') { this.plc = null; this.plcPick = false; if (this.reframe) this.reframe(400); }
    else if (a === 'plcdel') { const c = this.plc; this.plc = null; if (c && c.kind !== 'farm') this.doDelete(c.kind, [c.id]); }
    else if (a === 'draw') { this.plc = null; this.dropToast(); this.pathDraw = { pts: [] }; this.pathSel = ''; this.pathHover = null; }
    else if (a === 'finish') this.pathFinish();
    else if (a === 'cancel') { this.pathDraw = null; this.pathHover = null; }
    else if (a === 'again') { this.pathDraw = null; this.pathSuggest(); }
    else if (a === 'delete') this.pathDelete();
    else if (a === 'unsel') this.pathSel = '';
    else if (a === 'exact') { if (this.exFlip()) setTimeout(() => { const f = this.pathEl && this.pathEl.querySelector('[data-pa-in="w"]'); if (f) f.focus(); }, 60); }
    else if (a === 'plckeep') { const c = this.plc; this.plc = null; if (c && c.kind !== 'farm') { const nm = (this.plcOf(c) || {}).name; if (this.goUp) this.goUp(); this.say('Remove ' + nm + ', keep its rooms'); this.op(c.kind === 'zone' ? { op: 'ungroup', zone: c.id } : { op: 'ungroup', section: c.id }); this.sync('all'); this.showToast(nm + ' is gone, its rooms stay', false, false); } }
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
      if (!Q.moved) { Q.moved = true; this.gdPull = performance.now(); this.pathSel = Q.id; this.pathUiSig = ''; this.pathMk = null; }
      const g = this.pathGround(ev); if (!g) return;
      if (Q.kind === 'move') { const dx = g.x - Q.g0.x, dz = g.z - Q.g0.z; Q.raw = Q.pts = Q.pts0.map((q) => ({ x: q.x + dx, z: q.z + dz })); const F = this.flPartsAll(); if (!Q.pts0.slice(1).some((q, i) => farmCut(Q.pts0[i], q, -0.05, F) >= 0)) Q.pts = this.pathOff(Q.id, Q.raw, this.pathWm(this.pathDoc().find((p) => p.id === Q.id)), F) || Q.raw; }
      else {
        const pts = Q.pts0.slice(), i = Q.i, end = i === 0 || i === pts.length - 1, nb = pts[i - 1] || pts[i + 1];
        const s = this.pathSnap(g, nb, { skip: Q.id, room: end });
        pts[i] = { x: s.x, z: s.z }; Q.raw = pts; Q.pts = this.pathRoundLegs(pts, i, Q);
      }
      this.pathSig = ''; this.dirty = true;
    };
    const off = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up, true); window.removeEventListener('keydown', esc, true); };
    const up = () => { off(); this.pathDrop(); };
    const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); off(); this.pathDrag = null; this.pathSig = ''; this.pathMk = null; this.dirty = true; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up, true); window.addEventListener('keydown', esc, true);
    this.pathSig = ''; this.pathMk = null; this.dirty = true;
  },
  // a point of a way that is dragged: a leg to it that would now run through a room goes round the rooms (one that was drawn through a room stays)
  pathRoundLegs(pts, i, Q) {
    const F = this.flPartsAll(), p0 = this.pathDoc().find((q) => q.id === Q.id), w = this.pathWm(p0), S = this.E.doorSites(this.M());
    const thru = (a, b) => F.some((f) => { let t0 = 0, t1 = 1; ['x', 'z'].forEach((k) => { const lo = f[k + '0'] + 0.05, hi = f[k + '1'] - 0.05, D = b[k] - a[k]; if (Math.abs(D) < 1e-6) { if (a[k] <= lo || a[k] >= hi) t1 = -1; return; } const u = (lo - a[k]) / D, v = (hi - a[k]) / D; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }); return (t1 - t0) * Math.hypot(b.x - a.x, b.z - a.z) > 0.1; });
    const site = (p, end) => { const s = end && S.find((d) => Math.hypot(d.x / 100 - p.x, d.z / 100 - p.z) < 0.35); return { x: p.x, z: p.z, nx: s ? s.nx : 0, nz: s ? s.nz : 0 }; }, n = pts.length - 1;
    const leg = (a, b) => { if (a < 0 || b > n) return []; if (!thru(pts[a], pts[b])) { const e = site(pts[i], i === 0 || i === n), P = e.nx || e.nz ? farmStub([pts[i], pts[a === i ? b : a]], e, F).slice(1, -1) : []; return P; } if (thru(Q.pts0[a], Q.pts0[b])) return []; return farmRound(site(pts[a], a === 0), site(pts[b], b === n), w, F) || []; };
    // (an end that went behind a building: the bends that were right before may only make it double back now. It goes the short way to the next one that does not)
    if ((i === 0 || i === n) && n > 1 && thru(pts[i], pts[i ? n - 1 : 1]) && !thru(Q.pts0[i], Q.pts0[i ? n - 1 : 1])) {
      const L = i ? pts.slice().reverse() : pts, cost = (P) => P.slice(1).reduce((c, b, k) => c + Math.hypot(b.x - P[k].x, b.z - P[k].z) + 4, 0); let best = null;
      for (let j = 1; j <= n; j++) { const w0 = farmRound(site(L[0], true), site(L[j], j === n), w, F); if (!w0) continue; const P = [L[0]].concat(w0, L.slice(j)), c = cost(P); if (!best || c < best.c - 1) best = { c: c, P: P }; }
      if (best) return i ? best.P.reverse() : best.P;
    }
    return pts.slice(0, i).concat(leg(i - 1, i), [pts[i]], leg(i, i + 1), pts.slice(i + 1));
  },
  pathDrop() {
    const D = this.pathDrag; this.pathDrag = null;
    this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true;
    if (!D) return;
    if (!D.moved || !D.pts) { if (D.kind === 'move') { this.pathSel = D.id; this.ovLast = null; if (this.ovPaint) this.ovPaint(); } return; }
    let pts = D.raw || D.pts;
    // a point dropped on its neighbour goes (a path keeps two points)
    if (D.kind !== 'move' && pts.length > 2) { const i = D.i, a = pts[i - 1], b = pts[i + 1], q = pts[i]; if ((a && Math.hypot(a.x - q.x, a.z - q.z) < 0.6) || (b && Math.hypot(b.x - q.x, b.z - q.z) < 0.6)) pts = pts.filter((x, k) => k !== i); else pts = D.pts; }
    else pts = D.pts;
    this.say(D.kind === 'move' ? 'Move a path' : 'Reshape a path', 'path:' + Date.now());
    if (D.kind === 'move' && pts === D.raw) { const dx = Math.round((pts[0].x - D.pts0[0].x) * 100), dz = Math.round((pts[0].z - D.pts0[0].z) * 100); if (dx || dz) this.op({ op: 'set_path', id: D.id, by: { x: dx, z: dz } }); }
    else this.op({ op: 'set_path', id: D.id, pts: farmPlain(pts).map((q) => [Math.round(q.x * 100), Math.round(q.z * 100)]) });
    this.pathSel = D.id; this.pathRefit();
  },
  pathRemovePt(i) {
    const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p || p.pts.length <= 2) return;
    this.say('Reshape a path', 'path:' + Date.now());
    this.op({ op: 'set_path', id: p.id, pts: p.pts.filter((x, k) => k !== i) });
    this.pathMk = null; this.pathSig = ''; this.pathUiSig = ''; this.dirty = true;
  },
  // ----- rooms: drag one and it lifts, it snaps against the next room (walls touch, doors line up) -----
  flHoldStart(d0, c, alive) {
    const u = this.ui();
    if (this.pathDraw || this.plcPick || u.vm !== 'edit' || u.mode === 'intro') return;
    this.flPress = d0;
    d0.holdT = setTimeout(() => {
      if (!alive() || d0.moved) return;
      d0.held = true; c.style.cursor = 'move';
      if (d0.kind === 'room' && d0.roomId) this.flHeld = { rid: d0.roomId, y: 0 };
      this.dirty = true;
    }, 260);
  },
  // a room pressed and dragged at once: it comes along, unless it takes up so much of the view that the farm is what is dragged
  flGrab(d0) {
    const r = !this.plcPick && this.flPress === d0 && d0.roomId ? this.roomById(d0.roomId) : null; if (!r || !r.at) return false;
    const f = this.fp(r), q = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map((p) => this.pathScr(p[0], p[1])), xs = q.map((p) => p.x), zs = q.map((p) => p.y);
    if ((Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) > this.W * this.H * 0.4) return false;
    clearTimeout(d0.holdT); d0.held = true; this.flHeld = { rid: d0.roomId, y: 0 }; return true;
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
  // how near a wall pulls, in cm: twelve pixels of the screen as it is zoomed now, 15 to 60 cm. With the whole farm on the screen up to 1 m, so that
  // a passage of 1 m can still be left (see snapGap)
  flPull(x, z) { const m = this.pathPxM(x / 100, z / 100); return Math.max(15, Math.min(m > 14 ? 60 : 100, 1200 / m)); },
  flRoomSnap(d) {
    this.flSnap = null;
    const ids = d.drag ? d.drag.ids : [], r = ids.length === 1 ? this.roomById(ids[0]) : null, rm = r ? (this.rooms || []).find((x) => x.r === r) : null;
    if (rm) this.flLift(rm);
    if (!this.FLOWMODE || !r || !rm || !r.at) return;
    // the other rooms stand still during a drag: their walls are worked out once, at its first step
    const M = this.M();
    if (!d.flBx || d.flBx.id !== r.id) { const tm = this.tmap(), g = this.E.roomGeom(r, tm); d.flBx = { id: r.id, fw: g.fw, fl: g.fl, others: M.rooms.filter((q) => q !== r && q.at).map((q) => { const gq = this.E.roomGeom(q, tm); return { q: q, f: { x0: q.at.x, z0: q.at.z, x1: q.at.x + gq.fw, z1: q.at.z + gq.fl } }; }) }; }
    const F = { x0: r.at.x, z0: r.at.z, x1: r.at.x + d.flBx.fw, z1: r.at.z + d.flBx.fl }, others = d.flBx.others;
    // pushed against a room it stands wall to wall; left more than half a corridor away, it keeps the gap (see flAlign)
    const SN = 150, tol = this.flPull((F.x0 + F.x1) / 2, (F.z0 + F.z1) / 2), GAP = snapGap(tol), ov = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0), side = (a0, a1, b0, b1) => Math.min(200, 0.4 * Math.min(a1 - a0, b1 - b0));
    let best = null;
    // (a room of the same row counts double: as long along the wall between them and level with it at both ends. It is the one this room belongs to)
    const level = (ax, f) => { const k = ax === 'x' ? 'z' : 'x'; return Math.abs(F[k + '0'] - f[k + '0']) < 80 && Math.abs(F[k + '1'] - f[k + '1']) < 80; };
    const cand = (g, ax, s, o) => { const c = Math.abs(g) * (level(ax, o.f) ? 0.5 : 1); if (Math.abs(g) <= (g * s > 0 ? GAP : SN) && (!best || c < best.c)) best = { g: g, c: c, ax: ax, s: s, q: o.q, f: o.f }; };
    others.forEach((o) => {
      const f = o.f;
      if (ov(F.z0, F.z1, f.z0, f.z1) > side(F.z0, F.z1, f.z0, f.z1)) { cand(f.x0 - F.x1, 'x', 1, o); cand(f.x1 - F.x0, 'x', -1, o); }
      if (ov(F.x0, F.x1, f.x0, f.x1) > side(F.x0, F.x1, f.x0, f.x1)) { cand(f.z0 - F.z1, 'z', 1, o); cand(f.z1 - F.z0, 'z', -1, o); }
    });
    if (!best) { // on open ground it still falls in line: with the walls of a row, and a corridor's width from the room across
      const al = this.flClear(F, others.map((o) => o.f)) || this.flAlign(F, others.map((o) => o.f), tol, tol < 100); if (!al.dx && !al.dz) return;
      r.at = { x: Math.round(r.at.x + al.dx), z: Math.round(r.at.z + al.dz) }; this.placeRoom(rm); this.flLift(rm); this.pathMk = null; this.dirty = true; return;
    }
    let dx = best.ax === 'x' ? best.g : 0, dz = best.ax === 'z' ? best.g : 0, door = null;
    const ds = this.E.doorSites(M, [r.id, best.q.id]), onWall = (s, sg) => (best.ax === 'x' ? Math.abs(s.nx - sg) < 0.1 : Math.abs(s.nz - sg) < 0.1);
    const mine = ds.filter((s) => s.room === r.id && onWall(s, best.s)), theirs = ds.filter((s) => s.room === best.q.id && onWall(s, -best.s));
    let al = null;
    mine.forEach((a) => theirs.forEach((b) => { const dd = best.ax === 'x' ? b.z - a.z : b.x - a.x; if (Math.abs(dd) < Math.max(100, tol * 2) && (!al || Math.abs(dd) < Math.abs(al.dd))) al = { dd: dd, b: b }; }));
    if (al) { if (best.ax === 'x') dz = al.dd; else dx = al.dd; door = { x: al.b.x / 100, z: al.b.z / 100 }; }
    else {
      const e = best.ax === 'x' ? [best.f.z0 - F.z0, best.f.z1 - F.z1] : [best.f.x0 - F.x0, best.f.x1 - F.x1];
      const m = e.filter((v) => Math.abs(v) < tol).sort((p, q) => Math.abs(p) - Math.abs(q))[0];
      if (m != null) { if (best.ax === 'x') dz = m; else dx = m; }
    }
    const hit = (sx, sz) => others.some((o) => F.x0 + sx < o.f.x1 && F.x1 + sx > o.f.x0 && F.z0 + sz < o.f.z1 && F.z1 + sz > o.f.z0);
    if (hit(dx, dz)) { door = null; if (best.ax === 'x') dz = 0; else dx = 0; if (hit(dx, dz)) { const c = this.flClear(F, others.map((o) => o.f)); if (!c) return; dx = c.dx; dz = c.dz; } }
    r.at = { x: Math.round(r.at.x + dx), z: Math.round(r.at.z + dz) };
    this.placeRoom(rm); this.flLift(rm);
    this.flSnap = { room: r.id, other: best.q.id, door: door };
    this.pathMk = null; this.dirty = true;
  },
  // a box F (cm) that stands a little on other rooms: the smallest way off them, wall to wall (null: it stands on none, or too far on one)
  flClear(F, fs) {
    const hit = (dx, dz) => fs.some((f) => F.x0 + dx < f.x1 && F.x1 + dx > f.x0 && F.z0 + dz < f.z1 && F.z1 + dz > f.z0); if (!hit(0, 0)) return null;
    const xs = [0], zs = [0]; fs.forEach((f) => { [f.x0 - F.x1, f.x1 - F.x0].forEach((v) => { if (Math.abs(v) <= 150) xs.push(v); }); [f.z0 - F.z1, f.z1 - F.z0].forEach((v) => { if (Math.abs(v) <= 150) zs.push(v); }); });
    let b = null; xs.forEach((dx) => zs.forEach((dz) => { const c = Math.hypot(dx, dz); if ((!b || c < b.c) && !hit(dx, dz)) b = { dx: dx, dz: dz, c: c }; })); return b;
  },
  // the outline of a new room under the pointer (metres): wall to wall with a room it comes near, else in line with the rooms about
  // it; null when nothing is near (it then goes where the pointer is)
  // Add room, the outline under the pointer when the usual 9 by 24 m does not do: dragged, it is drawn from where the drag began; over a gap
  // between rooms that is too small, it takes the gap. Its walls stop at the rooms around it and at the walkways. (metres; false: the usual one)
  rmHover(g, g0) {
    const TW = 0.25, fs = this.M().rooms.filter((q) => q.at).map((q) => this.fp(q)), E9 = 0.01, inn = (f, p) => p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1, hits = (b, f) => b.x0 < f.x1 - E9 && b.x1 > f.x0 + E9 && b.z0 < f.z1 - E9 && b.z1 > f.z0 + E9;
    // a wall that would stand in another room moves back to it: the way that costs the least ground, never past the point q
    const cut = (b, q, list) => { for (let k = 0; k < 40; k++) { const f = list.find((o) => hits(b, o)); if (!f) return b; const o = []; if (q.x >= f.x1 - E9) o.push({ x0: f.x1 }); if (q.x <= f.x0 + E9) o.push({ x1: f.x0 }); if (q.z >= f.z1 - E9) o.push({ z0: f.z1 }); if (q.z <= f.z0 + E9) o.push({ z1: f.z0 }); if (!o.length) return null; b = o.map((c) => Object.assign({}, b, c)).sort((p, r) => (r.x1 - r.x0) * (r.z1 - r.z0) - (p.x1 - p.x0) * (p.z1 - p.z0))[0]; } return null; };
    const set = (b, min) => { const w = Math.round((b.x1 - b.x0 - 2 * TW) * 100), l = Math.round((b.z1 - b.z0 - 2 * TW) * 100); if (w < min || l < min) return false; this.rmBase = { w: w, l: l }; this.ghostAt = { x: Math.round(b.x0 * 100) / 100, z: Math.round(b.z0 * 100) / 100 }; return true; };
    if (g0) {
      if (Math.abs(g.x - g0.x) < 1.5 || Math.abs(g.z - g0.z) < 1.5 || fs.some((f) => inn(f, g0))) return false;
      const px = this.pathPxM ? this.pathPxM(g.x, g.z) : 20, st = px < 14 ? 1 : 0.5 /* (seen from far off half a metre is less than the hand can do: whole ones) */, R0 = Math.min(0.6, this.flPull(g.x * 100, g.z * 100) / 100) /* (a metre beside a room is a gap somebody means) */, near = (v, a) => { let m = null; fs.forEach((f) => [f[a + '0'], f[a + '1']].forEach((e) => { if (Math.abs(e - v) < R0 && (m == null || Math.abs(e - v) < Math.abs(m - v))) m = e; })); return m; }, B = {};
      ['x', 'z'].forEach((a) => { const s0 = near(g0[a], a), p = s0 == null ? Math.round(g0[a] * 10) / 10 : s0, up = g[a] > g0[a] ? 1 : -1, s1 = near(g[a], a), q = s1 != null && Math.abs(s1 - p) > 2 ? s1 : p + up * (Math.max(2, Math.round((Math.abs(g[a] - p) - 2 * TW) / st) * st) + 2 * TW); B[a + '0'] = Math.min(p, q); B[a + '1'] = Math.max(p, q); });
      const c = cut(B, { x: Math.min(B.x1, Math.max(B.x0, g0.x)), z: Math.min(B.z1, Math.max(B.z0, g0.z)) }, fs); return !!c && set(c, 150);
    }
    const gm = this.geom(this.newRoomShell()), F = { x0: g.x - gm.fw / 2, z0: g.z - gm.fl / 2, x1: g.x + gm.fw / 2, z1: g.z + gm.fl / 2 };
    if (!fs.some((f) => hits(F, f)) || fs.some((f) => inn(f, g)) || this.flGhostSnap(F.x0, F.z0, gm.fw, gm.fl)) return false;
    const s = this.freeShift([], 0, 0, [F]); if (Math.hypot(s.dx, s.dz) < 3) return false;
    const ways = []; this.pathDoc().forEach((p) => { const P = this.pathPts(p), w = this.pathWm(p) / 2; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (Math.abs(a.x - b.x) > 0.3 && Math.abs(a.z - b.z) > 0.3) continue; const o = { x0: Math.min(a.x, b.x) - w, x1: Math.max(a.x, b.x) + w, z0: Math.min(a.z, b.z) - w, z1: Math.max(a.z, b.z) + w }; if (!inn(o, g)) ways.push(o); } });
    const all = fs.concat(ways); let c = cut(F, g, all); if (!c) return false;
    // (cut on one side, it reaches further on the other, up to its usual size)
    [['x', gm.fw], ['z', gm.fl]].forEach(([a, n]) => { [a + '0', a + '1'].forEach((k) => { const more = n - (c[a + '1'] - c[a + '0']); if (more < 0.05) return; const t = Object.assign({}, c); t[k] += k === a + '0' ? -more : more; const q = cut(t, { x: Math.min(c.x1, Math.max(c.x0, g.x)), z: Math.min(c.z1, Math.max(c.z0, g.z)) }, all); if (q && q.x0 <= c.x0 + E9 && q.x1 >= c.x1 - E9 && q.z0 <= c.z0 + E9 && q.z1 >= c.z1 - E9) c = q; }); });
    // (moved back from its neighbours but still as large as usual: nobody has said how large it is to be, so it grows with its pens)
    if (!set(c, 250)) return false; if (Math.abs(c.x1 - c.x0 - gm.fw) < 0.05 && Math.abs(c.z1 - c.z0 - gm.fl) < 0.05) this.rmBase.open = true; return true;
  },
  // the place that is offered for the new room (flSug), or the free end of a row (flEnds), that the pointer is in. hold: near enough to its middle to take it as it stands.
  // Away from the middle the outline follows the pointer, as large as it was offered, so that a gap can be left to the room beside it: on the side it stands against a room it lets go after 75 cm
  flOffer(g) {
    const S = this.flSug && [this.flSug].concat(this.flEnds || []).find((q) => g.x > q.x0 && g.x < q.x1 && g.z > q.z0 && g.z < q.z1); if (!S) return null;
    const fs = this.M().rooms.filter((q) => q.at).map((q) => this.fp(q)), half = (a) => { const c = a === 'x' ? 'z' : 'x', by = fs.some((f) => f[c + '0'] < S[c + '1'] - 0.5 && f[c + '1'] > S[c + '0'] + 0.5 && Math.max(f[a + '0'] - S[a + '1'], S[a + '0'] - f[a + '1']) < 3.5); return Math.min((S[a + '1'] - S[a + '0']) / 6, by ? 0.75 : 1e9); };
    return { S: S, hold: Math.abs(g.x - (S.x0 + S.x1) / 2) <= half('x') && Math.abs(g.z - (S.z0 + S.z1) / 2) <= half('z') };
  },
  // on which side a new room has its main door (0 down, 1 right, 2 up, 3 left): where its neighbour in the row has it, else on the side of the
  // walkway it stands along, else at the bottom; never into a room that stands against it while another side is free
  rmLay() {
    const b = this.rmBase, gm = this.geom(this.newRoomShell()), at = this.ghostAt, F = { x0: at.x, z0: at.z, x1: at.x + gm.fw, z1: at.z + gm.fl }, T = 0.05, ov = (p, q, a) => Math.min(p[a + '1'], q[a + '1']) - Math.max(p[a + '0'], q[a + '0']);
    // how far the next room is on a side: 0 it stands against it, 0.6 to 4.5 m there is a walkway between them
    const rs = this.M().rooms.filter((r) => r.at).map((r) => ({ r: r, f: this.fp(r) })), gap = (f, k) => (k === 0 ? f.z0 - F.z1 : k === 1 ? f.x0 - F.x1 : k === 2 ? F.z0 - f.z1 : F.x0 - f.x1), ds = [0, 1, 2, 3].map((k) => { let m = 99; rs.forEach((q) => { const v = gap(q.f, k); if (v > -T && ov(q.f, F, k % 2 ? 'z' : 'x') > 1) m = Math.min(m, v); }); return m; }), shut = (k) => ds[k] < 0.6, way = (k) => ds[k] >= 0.6 && ds[k] < 4.5;
    let to = this.yardIn ? 0 : null; // (the first room of a zone, in its corner: towards the middle of the zone, where the corridor and the second row go)
    rs.forEach((q) => { if (to != null) return; const k = this.flFacing(q.r), a = k % 2 ? 'z' : 'x', e = k === 0 ? 'z1' : k === 1 ? 'x1' : k === 2 ? 'z0' : 'x0'; if (!shut(k) && (Math.abs(q.f[a + '1'] - F[a + '0']) < T || Math.abs(q.f[a + '0'] - F[a + '1']) < T) && ov(q.f, F, k % 2 ? 'x' : 'z') > 1 && Math.abs(q.f[e] - F[e]) < 1.5) to = k; });
    // (the rooms of a row may have some space between them: its door wall lies in line with theirs)
    if (to == null) { let bd = 6; rs.forEach((q) => { const k = this.flFacing(q.r), a = k % 2 ? 'z' : 'x', e = k === 0 ? 'z1' : k === 1 ? 'x1' : k === 2 ? 'z0' : 'x0', d = Math.max(q.f[a + '0'] - F[a + '1'], F[a + '0'] - q.f[a + '1']); if (!shut(k) && d > 0 && d < bd && Math.abs(q.f[e] - F[e]) < 0.3) { bd = d; to = k; } }); }
    // (a way that runs past within 20 m: the door is on that side)
    if (to == null) { let bd = 20; (this.M().paths || []).forEach((p) => { const pt = this.pathPts(p), hw = this.pathWm(p) / 2; for (let i = 1; i < pt.length; i++) { const a = pt[i - 1], c = pt[i], n = Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.z - a.z))); for (let j = 0; j <= n; j++) { const x = a.x + (c.x - a.x) * j / n, z = a.z + (c.z - a.z) * j / n; [0, 1, 2, 3].forEach((k) => { if (shut(k) || (k % 2 ? z < F.z0 + 0.5 || z > F.z1 - 0.5 : x < F.x0 + 0.5 || x > F.x1 - 0.5)) return; const g = (k === 0 ? z - F.z1 : k === 1 ? x - F.x1 : k === 2 ? F.z0 - z : F.x0 - x) - hw; if (g > -0.3 && g < Math.min(bd, ds[k])) { bd = g; to = k; } }); } } }); }
    // (nothing else to go by: towards the building it stands beside, up to 25 m off, when that is one of its short ends)
    if (to == null && ![0, 1, 2, 3].some(way)) { const w = F.x1 - F.x0, l = F.z1 - F.z0, k = [0, 1, 2, 3].filter((q) => !shut(q) && ds[q] < 25 && (q % 2 ? w >= l * 0.95 : l >= w * 0.95)).sort((p, q) => ds[p] - ds[q])[0]; if (k != null) to = k; }
    if (to == null) to = way(2) && !way(0) ? 2 : !shut(0) ? 0 : [2, 3, 1].filter(way).concat([2, 3, 1].filter((k) => !shut(k)), 0)[0];
    return Object.assign({}, b ? { [b.open ? 'base' : 'size']: { w: b.w, l: b.l } } : {} /* (drawn, or as large as the gap: that is its size) */, to === 2 ? { rot: 180 } : to ? { face: to } : {});
  },
  // Add room, Duplicate a room: the room under the pointer stands in the outline, a click on it opens the box that copies it (the only room there is: at once)
  flCopyStart() {
    const rs = this.M().rooms.filter((q) => q.at); this.hideGhost(); this.ghostAt = null; this.flSug = null; this.flAddBox = null; this.rmCopy = true; this.rmCopyId = ''; this.syncGhost();
    if (rs.length === 1) { this.rmCopyId = rs[0].id; this.flCopyTake(); return; }
    this.reframe(450); this.put({ rev: (this.ui().rev || 0) + 1 }); this.dirty = true;
  },
  flCopyHover(id) {
    if (id === this.rmCopyId && this.ghostOn === !!id) return; const r = id && this.roomById(id); this.rmCopyId = r ? id : '';
    if (!r) { this.ghostAt = null; this.rmBase = null; this.syncGhost(); this.dirty = true; return; }
    const f = this.fp(r); this.rmBase = { w: Math.round((f.x1 - f.x0 - 0.5) * 100), l: Math.round((f.z1 - f.z0 - 0.5) * 100) }; this.ghostAt = { x: f.x0, z: f.z0 }; this.syncGhost();
  },
  flCopyTake() {
    const id = this.rmCopyId; if (!id) return; this.setTool(''); this.goRoom(id);
    setTimeout(() => { if (this.ui().roomId !== id || this.ui().view !== 'room' || !this.FL) return; this.flRoomAct('dup', 'open'); this.flBump(); }, 700);
  },
  // Add room: its outline stands on free ground beside the last room of this level from the start, and that ground is in view
  flAddRoomStart(u) {
    this.flEnds = []; this.rmBase = null; const gm = this.geom(this.newRoomShell()), fs = this.M().rooms.filter((q) => q.at).map((q) => ({ r: q, f: this.fp(q) })), apart = (q) => !u.zoneId && /quarantine|isolation/i.test((this.zoneById(this.zoneOfRoom(q.r)) || {}).name || ''), own0 = fs.filter((q) => (u.secId ? q.r.section === u.secId : !u.zoneId || this.zoneOfRoom(q.r) === u.zoneId)).reverse(), own1 = own0.filter((q) => !apart(q)), own = own1.length ? own1 : own0; // (rooms kept apart from the others are not where the next one goes)
    const free = (p) => !fs.some((q) => p.x < q.f.x1 - 0.01 && p.x + gm.fw > q.f.x0 + 0.01 && p.z < q.f.z1 - 0.01 && p.z + gm.fl > q.f.z0 + 0.01);
    // (not in front of a door, nor on a way that is there)
    const drs = this.pathDoors().map((d) => [d.x + d.nx * 0.8, d.z + d.nz * 0.8]), ways = this.pathDoc().reduce((a, w) => { const t = this.pathPts(w); t.forEach((q, i) => { const b = t[i + 1]; if (!b) return; const n = Math.ceil(Math.hypot(b.x - q.x, b.z - q.z)) || 1; for (let k = 0; k <= n; k++) a.push([q.x + (b.x - q.x) * k / n, q.z + (b.z - q.z) * k / n]); }); return a; }, []);
    const open = (p) => !drs.concat(ways).some((q) => q[0] > p.x && q[0] < p.x + gm.fw && q[1] > p.z && q[1] < p.z + gm.fl);
    const c0 = this.renderer.domElement.getBoundingClientRect(), I0 = this.insets(u), seen = (p) => [[p.x, p.z], [p.x + gm.fw, p.z], [p.x, p.z + gm.fl], [p.x + gm.fw, p.z + gm.fl]].map((q) => this.pathScr(q[0], q[1])).every((q) => q.x > c0.left + I0.l && q.x < c0.right - I0.r && q.y > c0.top + I0.t && q.y < c0.bottom - I0.b);
    // (first choice: the end of a row, as large as its neighbour)
    const zs = this.M().zones.map((z) => this.rectOf('zone', z.id)).filter((r) => r && !r.empty), sees = (b) => [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map((q) => this.pathScr(q[0], q[1])).every((q) => q.x > c0.left + I0.l && q.x < c0.right - I0.r && q.y > c0.top + I0.t && q.y < c0.bottom - I0.b);
    const ends = [], ns = nextSpot(own.slice().reverse().filter((q) => (q.r.rot || 0) % 90 === 0).map((q) => ({ id: q.r.id, f: q.f, k: this.flFacing(q.r), bare: !(q.r.lanes || []).some((l) => (l.runs || []).length) })), fs.map((q) => q.f), drs.concat(ways), sees, (b) => zs.some((r) => (b.x0 + b.x1) / 2 > r.x0 && (b.x0 + b.x1) / 2 < r.x1 && (b.z0 + b.z1) / 2 > r.z0 && (b.z0 + b.z1) / 2 < r.z1), (b, k) => ways.some((p) => { const o = k === 0 ? p[1] - b.z1 : k === 1 ? p[0] - b.x1 : k === 2 ? b.z0 - p[1] : b.x0 - p[0]; return o > -0.3 && o < 5 && (k % 2 ? p[1] > b.z0 && p[1] < b.z1 : p[0] > b.x0 && p[0] < b.x1); }), ends);
    // (every other end of a row does the same when the pointer comes to it: a room there is as large as its neighbour, and not 9 x 24 m)
    this.flEnds = ends.map((b) => ({ x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, at: { x: Math.round(b.x0 * 100) / 100, z: Math.round(b.z0 * 100) / 100 }, base: { w: Math.round((b.x1 - b.x0 - 0.5) * 100), l: Math.round((b.z1 - b.z0 - 0.5) * 100), open: true } }));
    // (open: nobody has said how large it is to be, so it still grows with its pens; a room that is drawn has the size it was drawn)
    if (ns && ns.v >= 20) { this.rmBase = { w: Math.round((ns.x1 - ns.x0 - 0.5) * 100), l: Math.round((ns.z1 - ns.z0 - 0.5) * 100), open: true }; gm.fw = ns.x1 - ns.x0; gm.fl = ns.z1 - ns.z0; }
    const list = ns && ns.v >= 20 ? [{ x: ns.x0, z: ns.z0 }] : []; if (!list.length) own.forEach((q) => { const f = q.f; const top = (q.r.rot || 0) === 180, z = top ? f.z0 : f.z1 - gm.fl; /* in line with the wall its door is in */ [{ x: f.x1, z: z }, { x: f.x0 - gm.fw, z: z }, { x: f.x0, z: f.z1 }, { x: f.x0, z: f.z0 - gm.fl }].forEach((p) => { if (free(p)) list.push(p); }); });
    // (one that is on the screen already comes first: the map stays where it is; of those, one that lies on the ground of a zone as a whole)
    const whole = (p) => zs.some((r) => p.x > r.x0 && p.x + gm.fw < r.x1 && p.z > r.z0 && p.z + gm.fl < r.z1); list.sort((p, q) => (whole(q) ? 1 : 0) - (whole(p) ? 1 : 0));
    const at = list.find((p) => open(p) && seen(p)) || list.find(open) || list.find(seen) || list[0]; if (!at) return;
    this.ghostAt = { x: Math.round(at.x * 100) / 100, z: Math.round(at.z * 100) / 100 }; this.flSug = { x0: at.x, z0: at.z, x1: at.x + gm.fw, z1: at.z + gm.fl, at: this.ghostAt, base: this.rmBase }; this.flAddBox = { x0: at.x - 1, z0: at.z - 1, x1: at.x + gm.fw + 1, z1: at.z + gm.fl + 1 }; this.syncGhost();
    // (a small farm: free ground on every side of what stands there is in view as well, as the next building may go to any of them)
    { const E = fs.reduce((b, q) => ({ x0: Math.min(b.x0, q.f.x0), z0: Math.min(b.z0, q.f.z0), x1: Math.max(b.x1, q.f.x1), z1: Math.max(b.z1, q.f.z1) }), { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }); if (fs.length && !u.zoneId && !u.secId && Math.max(E.x1 - E.x0, E.z1 - E.z0) < 90) { const B = this.flAddBox, m = 14; this.flAddBox = { x0: Math.min(B.x0, E.x0 - m), z0: Math.min(B.z0, E.z0 - m), x1: Math.max(B.x1, E.x1 + m), z1: Math.max(B.z1, E.z1 + m) }; } }
    const c = this.renderer.domElement.getBoundingClientRect(), I = this.insets(u), B = this.flAddBox, P = [[B.x0, B.z0], [B.x1, B.z0], [B.x0, B.z1], [B.x1, B.z1]].map((q) => this.pathScr(q[0], q[1]));
    if (P.some((p) => p.x < c.left + I.l || p.x > c.right - I.r || p.y < c.top + I.t || p.y > c.bottom - I.b)) this.reframe(450);
  },
  // (the ground the outline stands on belongs to what the camera frames while a room is being placed)
  flAddSee(u, sc) {
    const B = u.tool === 'room' && this.FLOWMODE && this.flAddBox; if (!B) return sc;
    const T = this.T, o = this.off, bx = sc.box.clone(), pts = (sc.pts || []).slice(); [[B.x0, B.z0], [B.x1, B.z0], [B.x0, B.z1], [B.x1, B.z1]].forEach((q) => { const p = new T.Vector3(q[0] + o.x, 0, q[1] + o.z); bx.expandByPoint(p); pts.push(p); });
    return { box: bx, pts: pts };
  },
  flGhostSnap(x, z, w, l) {
    const F = { x0: x * 100, z0: z * 100, x1: (x + w) * 100, z1: (z + l) * 100 }, fs = this.M().rooms.filter((q) => q.at).map((q) => { const f = this.fp(q); return { x0: f.x0 * 100, z0: f.z0 * 100, x1: f.x1 * 100, z1: f.z1 * 100 }; });
    if (!fs.length) return null;
    const tol = this.flPull((F.x0 + F.x1) / 2, (F.z0 + F.z1) / 2), GAP = snapGap(tol), AL = Math.max(100, tol * 2), near = (v, s) => Math.abs(v) <= (v * s > 0 ? GAP : 150); // (held over the next room it goes back to its wall, up to 1.5 m)
    const hit = (b) => fs.some((f) => b.x0 < f.x1 - 0.5 && b.x1 > f.x0 + 0.5 && b.z0 < f.z1 - 0.5 && b.z1 > f.z0 + 0.5), mv = (b, dx, dz) => ({ x0: b.x0 + dx, x1: b.x1 + dx, z0: b.z0 + dz, z1: b.z1 + dz }), cs = [];
    fs.forEach((f) => {
      const ox = Math.min(f.x1, F.x1) - Math.max(f.x0, F.x0), oz = Math.min(f.z1, F.z1) - Math.max(f.z0, F.z0), edge = (p, q) => [p, q].sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      if (oz > 200) [f.x0 - F.x1, f.x1 - F.x0].forEach((v, i) => { const e = edge(f.z1 - F.z1, f.z0 - F.z0); if (near(v, i ? -1 : 1)) cs.push([v, Math.abs(e) < AL ? e : 0]); });
      if (ox > 200) [f.z0 - F.z1, f.z1 - F.z0].forEach((v, i) => { const e = edge(f.x0 - F.x0, f.x1 - F.x1); if (near(v, i ? -1 : 1)) cs.push([Math.abs(e) < AL ? e : 0, v]); });
    });
    const ok = cs.map((c) => [c, mv(F, c[0], c[1])]).filter((c) => !hit(c[1])).sort((a, b) => Math.hypot(a[0][0], a[0][1]) - Math.hypot(b[0][0], b[0][1]))[0];
    let b = ok ? ok[1] : null; if (!b) { if (hit(F)) return null; const al = this.flAlign(F, fs, tol); if (!al.dx && !al.dz) return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }; /* (free ground: it stands where it is pointed) */ b = mv(F, al.dx, al.dz); if (hit(b)) return null; }
    return { x: Math.round(b.x0) / 100, z: Math.round(b.z0) / 100 };
  },
  // a box F (cm) on open ground between the boxes fs: how far to move it (at most 1.5 m each way) so that a wall stands in line with
  // a wall of a room nearby, or so that the gap to the room it faces is as wide as the corridors already there (1.5 m when there is none, the middle of 119 corridors measured on real farms), or a whole 1, 2 or 3 m
  flAlign(F, fs, tol, fine) {
    // (fine: a room is dragged and seen from so near, 12 px to a metre or more, that the hand can do 10 cm. A width pulls no further than to the next 10 cm: any corridor can be left, and the line says what it is)
    const T = tol || 150, TC = Math.min(50, T), TW = Math.min(TC, Math.max(12, T * 0.3));
    const out = { dx: 0, dz: 0 }, m = (b) => ({ id: b, x0: b.x0 / 100, x1: b.x1 / 100, z0: b.z0 / 100, z1: b.z1 / 100 }), cor = farmNet.corridors(fs.map(m));
    const near = fs.filter((f) => f.x0 < F.x1 + 1500 && f.x1 > F.x0 - 1500 && f.z0 < F.z1 + 1500 && f.z1 > F.z0 - 1500);
    [['x', 'z', 'dx'], ['z', 'x', 'dz']].forEach(([c, s, k]) => {
      let to = null; const c0 = c + '0', c1 = c + '1', s0 = s + '0', s1 = s + '1', cs = [], gaps = cor.filter((q) => q.ax === s).map((q) => Math.round(q.w * 100)), list = gaps.length ? gaps : [150];
      near.forEach((f) => {
        [f[c0] - F[c0], f[c1] - F[c1]].forEach((v) => { if (Math.abs(v) <= T) cs.push([v, Math.abs(v)]); });
        if (Math.min(f[s1], F[s1]) - Math.max(f[s0], F[s0]) < 100) return;
        const g = f[c0] >= F[c1] ? f[c0] - F[c1] : F[c0] >= f[c1] ? F[c0] - f[c1] : 0, sg = f[c0] >= F[c1] ? 1 : -1; if (g < 60 || g > 600) return;
        if (fine) { const t = gaps.find((w) => Math.abs(g - w) < 5), v = t != null ? t : Math.round(g / 10) * 10; if (!to || g < to.g) to = { g: g, v: (g - v) * sg }; return; }
        list.forEach((w) => { if (Math.abs(g - w) <= TC) cs.push([(g - w) * sg, Math.abs(g - w) + 15]); }); [100, 200, 300].forEach((w) => { if (Math.abs(g - w) <= TW) cs.push([(g - w) * sg, Math.abs(g - w) + 15]); });
      });
      cs.sort((p, q) => p[1] - q[1]); if (cs.length) out[k] = Math.round(cs[0][0]); else if (to) out[k] = Math.round(to.v);
    });
    const hit = (dx, dz) => fs.some((f) => F.x0 + dx < f.x1 && F.x1 + dx > f.x0 && F.z0 + dz < f.z1 && F.z1 + dz > f.z0);
    if (hit(out.dx, out.dz)) { if (!hit(out.dx, 0)) out.dz = 0; else if (!hit(0, out.dz)) out.dx = 0; else out.dx = out.dz = 0; }
    return out;
  },
  // a snapped room may stand wall to wall: the drop keeps it there when it stands on no room
  flSnapOk(rs) {
    if (rs.length !== 1) return false;
    const tm = this.tmap(), box = (q) => { const g = this.E.roomGeom(q, tm); return { x0: q.at.x, z0: q.at.z, x1: q.at.x + g.fw, z1: q.at.z + g.fl }; }, a = box(rs[0]);
    return !this.M().rooms.some((q) => q !== rs[0] && q.at && (() => { const b = box(q); return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0; })());
  },
  // after a drop: the doors work out what is on their other side (part of the same undo step); a new doorway says so
  // a room taken over the corridor its door is on: the door would be at the back there, so the room is turned round to the corridor.
  // old: the doors before the move. Only with one door, and only when a way runs in that corridor
  flTurnToHall(r, old) {
    const S = (old || []).filter((s) => s.room === r.id), s = S[0]; if (!r.at || S.length !== 1 || (s.to && s.to.kind === 'room')) return false;
    const H = this.pathHalls(), f = this.fp(r), k = this.flFacing(r), n = [[0, 1], [1, 0], [0, -1], [-1, 0]][k], c = k % 2 ? 'x' : 'z', ax = k % 2 ? 'z' : 'x', sg = n[k % 2 ? 0 : 1];
    const at = (dir) => H.find((h) => h.ax === ax && Math.abs(dir > 0 ? h.lo - f[c + '1'] : f[c + '0'] - h.hi) < 0.3 && Math.min(h.s1, f[ax + '1']) - Math.max(h.s0, f[ax + '0']) > 0.5 * (f[ax + '1'] - f[ax + '0'])), h = at(-sg); if (!h || at(sg)) return false;
    // (the way in it is the one the door opened on before)
    const on = this.pathDoc().some((p) => { const w = this.pathWm(p) / 2; return this.pathPts(p).some((b, i, P) => { if (!i) return false; const a = P[i - 1]; if (Math.abs(a[c] - b[c]) > 0.1 || a[c] < h.lo - 0.1 || a[c] > h.hi + 0.1) return false; const q = { x: s.x / 100, z: s.z / 100 }; return Math.abs(q[c] - a[c]) < w + 0.8 && q[ax] > Math.min(a[ax], b[ax]) - 1 && q[ax] < Math.max(a[ax], b[ax]) + 1; }); });
    // (or no way at all led to it: then the corridor it now stands on is its way)
    const led = !on && this.pathDoc().some((p) => { const w = this.pathWm(p) / 2 + 1, q = { x: s.x / 100, z: s.z / 100 }; return this.pathPts(p).some((b, i, P) => { if (!i) return false; const a = P[i - 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) < w; }); }); if (!on && led) return false;
    const res = this.op(this.flBare(r) ? { op: 'face_room', room: r.id, to: (k + 2) % 4 } : { op: 'turn_room', room: r.id, by: 180 }); if (res.problems.length) return false; this.sync([r.id]); return true;
  },
  flRoomsDropped(rs, old) {
    this.flSnap = null; this.flHeld = null; this.flPress = null; this.pathSel = ''; /* (a path's card says nothing about the room that was just moved) */
    if (rs && rs.length === 1 && this.flTurnToHall(rs[0], old)) this.showToast(/, /.test(this.plcTold) ? this.plcTold /* (that is long enough for the screen; that it is turned can be seen) */ : this.plcTold ? this.plcTold + ' and turned, with its door on the corridor' : rs[0].name + ' is turned: its door is on the corridor', true);
    this.plcTold = '';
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
    if (t && t.kind === 'path' && this.pathDoc().some((p) => p.id === t.id)) return { kind: 'path', label: this.pathCalled(t.id, roomId), id: t.id, auto: !!t.auto };
    return { kind: 'out', label: 'Outside', auto: !(t && t.kind === 'out') };
  },
  // what it could lead to: the door across the wall (if any), the paths that reach it, the outside
  flDoorOptions(roomId, k) {
    return this.E.doorOptions(this.M(), roomId, k).map((o) => (o.kind === 'room' ? { kind: 'room', label: (this.roomById(o.id) || {}).name || 'Room', roomId: o.id, door: o.door, main: o.main } : o.kind === 'path' ? { kind: 'path', label: this.pathCalled(o.id, roomId), id: o.id } : { kind: 'out', label: 'Outside' }));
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
  // (and at an end that meets another path), so bends of any angle are whole. A leg that crosses an edge aslant is cut square: the piece on the higher ground
  // runs on until its whole width is past the edge, or a corner of it was missing there
  pathPieces(pts, w, others, ow) {
    const M = this.M(), rects = M.sections.map((s) => this.rectOf('sec', s.id)).concat(M.zones.map((z) => this.rectOf('zone', z.id))).filter((r) => r && !r.empty), legs = [], discs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 0.01) continue;
      const ts = [0, 1], sl = []; // (sl: how far past a cut the edge runs on under half the width)
      rects.forEach((r) => {
        [r.x0, r.x1].forEach((x) => { if (Math.abs(dx) > 1e-6) { const t = (x - a.x) / dx, z = a.z + dz * t; if (t > 0 && t < 1 && z >= r.z0 && z <= r.z1) { ts.push(t); sl.push([t, Math.abs(dz / dx)]); } } });
        [r.z0, r.z1].forEach((z) => { if (Math.abs(dz) > 1e-6) { const t = (z - a.z) / dz, x = a.x + dx * t; if (t > 0 && t < 1 && x >= r.x0 && x <= r.x1) { ts.push(t); sl.push([t, Math.abs(dx / dz)]); } } });
      });
      ts.sort((p, q) => p - q);
      const P = []; for (let k = 0; k < ts.length - 1; k++) { const t0 = ts[k], t1 = ts[k + 1], tm = (t0 + t1) / 2; if (t1 - t0 >= 1e-4) P.push({ t0: t0, t1: t1, y: this.pathY(a.x + dx * tm, a.z + dz * tm) }); }
      const past = (t) => sl.reduce((m, q) => (Math.abs(q[0] - t) < 1e-4 ? Math.max(m, q[1]) : m), 0) * w / 2 / L;
      P.forEach((p, k) => {
        const m = P[k - 1], n = P[k + 1], t0 = m && m.y < p.y - 0.001 ? Math.max(0, p.t0 - past(p.t0)) : p.t0, t1 = n && n.y < p.y - 0.001 ? Math.min(1, p.t1 + past(p.t1)) : p.t1, tm = (t0 + t1) / 2;
        legs.push({ x: a.x + dx * tm, z: a.z + dz * tm, len: L * (t1 - t0), ry: -Math.atan2(dz, dx), y: p.y, wd: w });
      });
    }
    // (at an end the disc is no wider than the narrower of the two ways: a wide road that ends on a walkway ends square)
    const onOther = (q) => { let b = 0; (others || []).forEach((o, n) => { for (let i = 0; i < o.length - 1; i++) { const a = o[i], c = o[i + 1], dx = c.x - a.x, dz = c.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); if (Math.hypot(q.x - a.x - dx * t, q.z - a.z - dz * t) < 0.3) b = Math.max(b, ow ? ow[n] : w); } }); return b; };
    pts.forEach((q, i) => { const mid = i > 0 && i < pts.length - 1, d = mid ? w : Math.min(w, onOther(q)); if (d > 0) discs.push({ x: q.x, z: q.z, y: this.pathY(q.x, q.z), wd: d }); });
    return { legs: legs, discs: discs };
  },
  pathUnder() { const M = this.M(); return M.zones.map((z) => ['zone', z.id]).concat(M.sections.map((z) => ['sec', z.id])).map((k) => { const r = this.rectOf(k[0], k[1]); return r && !r.empty ? [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v * 10)) : 0; }); },
  pathCamSig() { const c = this.camera; if (!c) return ''; const e = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14], p[0], p[5], this.W, this.H].map((v) => Math.round(v * 1000)).join(','); },
  // Undo takes the view back too, when the change had moved it and nobody has looked elsewhere since
  histCam() { if (!this.cam) return null; const u = this.ui(); return { c: Object.assign({}, this.tw ? this.tw.to : this.cam), at: [u.vm, u.view, u.roomId, u.zoneId, u.secId].join() }; },
  histLook(k) {
    const u = this.ui(), at = [u.vm, u.view, u.roomId, u.zoneId, u.secId].join(), near = (a, b) => ['tx', 'tz', 'dist', 'yaw', 'pitch'].every((q) => Math.abs((a[q] || 0) - (b[q] || 0)) < 0.02 * (q === 'dist' ? a.dist : 1)), now = this.camTo;
    if (at !== k.at || !now || !k.c || Math.abs(now.yaw - k.c.yaw) > 0.01 || Math.abs(now.pitch - k.c.pitch) > 0.01 || !(this.tw || near(this.cam, now)) || near(now, k.c)) return; this.tweenTo(k.c, 450);
  },
  // a message, and its Undo, belongs to what was just done: with the next change, or in another place, it goes
  toastTick(u) {
    // (a thing is dragged: the message of what was done before it goes, the line about what is in the hand stands there)
    const t = u.toast; if (!t || !this.FLOWMODE) return; if (this.gdPull && this.gdPull > (this.toastAt || 0)) { this.dropToast(); return; } const k = [t.id, this.dv, u.vm, u.view, u.roomId, u.zoneId, u.secId].join();
    if (performance.now() - (this.toastAt || 0) < 900) this.toastK = k; else if (k !== this.toastK) { this.toastK = k; clearTimeout(this.toastT); this.put({ toast: null }); }
  },
  pathsTick(u) {
    if (!this.T || !this.scene || !this.state) return;
    this.toastTick(u);
    if (this.twTick) this.twTick(u); if (this.seatTick) this.seatTick();
    if (this.gdTick) this.gdTick(u);
    // the Paths board opens with the suggestion made (not an undo step)
    if (this.pathWant && this.rooms && this.rooms.length && this.rooms.every((rm) => rm.DR)) {
      this.pathWant = false;
      if (!this.pathDoc().length) { const ps = this.pathSuggestPts(); this.E.applyOps(this.M(), this.pathOps(ps), { mutate: true }); if (this.histReset) this.histReset(); }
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
    { const P = this.flPress; if (P && P.moved && !P.held) this.flPress = null; }
    const inRoom = u.view === 'room', P = this.pathDoc() /* (from inside a room they are seen too, as pale as the other rooms) */, dr = lv ? this.pathDraw : null, D = lv ? this.pathDrag : null, sel = lv ? this.pathSel : '';
    const c = this.renderer && this.renderer.domElement;
    if (c && dr && c.style.cursor !== 'crosshair') c.style.cursor = 'crosshair';
    let hv = null;
    if (dr && this.pathHover) { const l = dr.pts[dr.pts.length - 1]; hv = this.pathToRoad(this.pathHover, l, this.pathSnap(this.pathHover, l));
      // (the way as it will be, bends and all; red when there is a room it cannot go round)
      if (l) { const k = [hv.x, hv.z, hv.from ? hv.from.x + hv.from.z : 0].map((v) => Math.round(v * 20)).join() + ',' + dr.pts.length + ',' + this.dv; if (!this.pathVia || this.pathVia.k !== k) this.pathVia = Object.assign(this.pathLeg(dr, hv, this.pathHover), { k: k }); const v = this.pathVia; hv.via = v.pts.slice(dr.pts.length); hv.from = v.pts[dr.pts.length - 1]; hv.x = v.p.x; hv.z = v.p.z; hv.no = v.no; } }
    this.pathHv = hv;
    const sig = JSON.stringify([Math.round((this.nt || 0) * 20), inRoom, P.length ? this.pathUnder() : 0 /* (a zone's ground laid under a path lifts it) */, P, P.length ? this.M().rooms.map((q) => q.at && [q.at.x, q.at.z, q.rot]) : 0, sel, dr && dr.pts, hv && [Math.round(hv.x * 20), Math.round(hv.z * 20), hv.no], this.pathHot, this.pathWl && this.pathWl.w, D && D.pts && D.pts.map((q) => [Math.round(q.x * 50), Math.round(q.z * 50)])]);
    if (sig !== this.pathSig) {
      this.pathSig = sig;
      const T = this.T;
      if (this.pathRoot) { this.pathRoot.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); this.scene.remove(this.pathRoot); this.pathRoot = null; }
      if (P.length || dr) {
        const root = new T.Group(); this.scene.add(root); this.pathRoot = root;
        // (flat sheets, without sides: the edge of a piece would show as a line where two of them meet)
        const flat = (g) => g.rotateX(-Math.PI / 2).translate(0, 0.025, 0), box = this.pathGeo || (this.pathGeo = flat(new T.PlaneGeometry(1, 1))), disc = this.pathDisc || (this.pathDisc = flat(new T.CircleGeometry(0.5, 28)));
        // pulled toward the camera more than the yard road and the ground decals (they sit 2 to 4 offset steps up), so a path on the road is never under it
        const mat = (c) => new T.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
        const mats = this.pathMats || (this.pathMats = { path: mat('#BFB59B'), hall: Object.assign(mat('#B9B3A1'), { polygonOffsetFactor: -7, polygonOffsetUnits: -7 }), rim: Object.assign(mat('#1F5D3E'), { polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), hot: Object.assign(mat('#6F9C80'), { polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), sel: Object.assign(mat('#C9D6B4'), { polygonOffsetFactor: -9, polygonOffsetUnits: -9 }), draft: Object.assign(mat('#2E7D57'), { polygonOffsetFactor: -10, polygonOffsetUnits: -10 }), bad: Object.assign(mat('#B3382C'), { polygonOffsetFactor: -10, polygonOffsetUnits: -10 }) });
        // by night the ways glow a little: in moonlight they had the colour of the grass, and a farm with its roads looked like one without
        const nk = this.nt || 0; [['path', '#77705C'], ['hall', '#6E6B60'], ['rim', '#1F6B45'], ['hot', '#3E7D5C'], ['sel', '#6F8C6E'], ['draft', '#2E8A5E']].forEach(([k, c]) => mats[k].emissive.set(c).multiplyScalar(nk));
        mats.path.color.set(inRoom ? '#CBC8AC' : '#BFB59B'); mats.hall.color.set(inRoom ? '#CFCDB8' : '#B9B3A1');
        const G = { path: { legs: [], discs: [] }, hall: { legs: [], discs: [] }, rim: { legs: [], discs: [] }, hot: { legs: [], discs: [] }, sel: { legs: [], discs: [] }, draft: { legs: [], discs: [] }, bad: { legs: [], discs: [] } };
        const all = P.map((p) => (D && D.pts && p.id === D.id ? D.pts : this.pathPts(p)));
        // a way between two rows of rooms is a corridor of the building: it looks like a floor, not like a track outside
        const halls = P.length ? this.pathHalls() : [];
        P.forEach((p, i) => { const pc = this.pathPieces(all[i], this.pathWm(p), all.filter((x, k) => k !== i), P.map((x) => this.pathWm(x)).filter((x, k) => k !== i)), k = p.id === sel || (D && D.id === p.id && D.moved) ? 'sel' : this.pathIsHall(all[i], this.pathWm(p), halls) ? 'hall' : 'path'; G[k].legs.push(...pc.legs); G[k].discs.push(...pc.discs);
          // (picked, or under the pointer: a green edge round it, some 3 px wide on the screen)
          if (k === 'sel' || (!dr && p.id === this.pathHot)) { const e = Math.max(0.12, Math.min(0.8, (k === 'sel' ? 3 : 2.2) / this.pathPxM(all[i][0].x, all[i][0].z))) * 2, rm = this.pathPieces(all[i], this.pathWm(p), [], []), q = k === 'sel' ? 'rim' : 'hot', lv = k === 'sel' ? pc : null; void lv; G[q].legs.push(...rm.legs.map((x) => Object.assign({}, x, { wd: x.wd + e, len: x.len + e }))); G[q].discs.push(...rm.discs.map((x) => Object.assign({}, x, { wd: x.wd + e }))); if (q === 'hot') { G.sel.legs.push(...pc.legs); G.sel.discs.push(...pc.discs); } } });
        if (dr && dr.pts.length) {
          const pc = this.pathPieces(dr.pts, this.pathDraftW(dr.pts), all); G.draft.legs.push(...pc.legs); G.draft.discs.push(...pc.discs);
          if (dr.pts.length) G.draft.discs.push({ x: dr.pts[0].x, z: dr.pts[0].z, y: this.pathY(dr.pts[0].x, dr.pts[0].z), wd: this.PATH_W });
          if (hv) { const l = dr.pts[dr.pts.length - 1], rb = this.pathPieces([hv.from || l].concat(hv.via || [], [hv]), this.PATH_W * 0.4, []); G[hv.no ? 'bad' : 'draft'].legs.push(...rb.legs); }
        }
        const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), Pp = new T.Vector3(), S = new T.Vector3();
        Object.keys(G).forEach((k) => {
          [['legs', box], ['discs', disc]].forEach((gg) => {
            const list = G[k][gg[0]]; if (!list.length) return;
            const im = new T.InstancedMesh(gg[1], mats[k], list.length), lift = k === 'sel' ? 0.008 : k === 'rim' || k === 'hot' ? 0.005 : k === 'draft' || k === 'bad' ? 0.01 : k === 'hall' ? 0.003 : 0;
            list.forEach((pc, i) => { E.set(0, pc.ry || 0, 0); Q.setFromEuler(E); Pp.set(pc.x + this.off.x, pc.y + lift + (gg[0] === 'discs' ? 0.001 : 0), pc.z + this.off.z); if (gg[0] === 'legs') S.set(pc.len, 1, pc.wd); else S.set(pc.wd, 1, pc.wd); M4.compose(Pp, Q, S); im.setMatrixAt(i, M4); });
            im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {}; root.add(im);
            if (k === 'sel') { im.renderOrder = 7; im.material.transparent = true; }
            // the picked path and the one being drawn are seen whole: where a wall stands before them they show through it, paler
            if (k === 'rim' || k === 'draft' || k === 'bad') { const th = im.clone(); th.material = k === 'bad' ? (this.pathThruNo || (this.pathThruNo = new T.MeshBasicMaterial({ color: '#D08D85', depthTest: false, depthWrite: false }))) : this.pathThru || (this.pathThru = new T.MeshBasicMaterial({ color: '#7FAF97', depthTest: false, depthWrite: false })); th.instanceMatrix = im.instanceMatrix; th.renderOrder = 5; im.renderOrder = 6; im.material.transparent = true; th.receiveShadow = false; th.frustumCulled = false; th.raycast = () => {}; th.material.transparent = true; th.material.opacity = 1; root.add(th); }
          });
        });
      }
      this.dirty = true;
    }
    this.pathUi(u, lv);
  },
  // (seen from a room: a path by what is at its other end)
  pathCalled(id, rid) {
    const p = this.pathDoc().find((q) => q.id === id); if (!p) return 'A path'; if (this.pathIsHall(this.pathPts(p), this.pathWm(p), this.pathHalls())) return 'The corridor';
    const me = rid && (this.roomById(rid) || {}).name, e = me ? this.pathEnds(p) : '', o = e.indexOf(me + ' to ') === 0 ? e.slice(me.length + 4) : e.slice(-(me || '').length - 4) === ' to ' + me ? e.slice(0, -me.length - 4) : ''; return o && o !== 'a path' ? 'Path to ' + o.replace(/^The /, 'the ') : 'A path';
  },
  // a corridor's new width: its rooms move, and every way that ends on it or at a moved door goes along. One step back
  pathHallSet(p, w, hp, m) {
    const sites = this.pathOld(), id = p.id, c = hp.c === 'x' ? 0 : 1, at = hp.at * 100, by = Math.round(m.by * 100), P = p.pts.map((q) => q.slice()), S = P.filter((q) => Math.abs(q[c] - at) < 5).map((q) => q[1 - c]), lo = Math.min(...S) - 30, hi = Math.max(...S) + 30;
    this.pathHallPut(m.rooms, hp.c, m.d); this.bump(); this.sync(); this.op({ op: 'link_doors' }); this.pathsMoved(sites, id);
    const ops = [{ op: 'set_path', id: id, w: w, pts: P.map((q) => { if (Math.abs(q[c] - at) < 5) q[c] += by; return q; }) }];
    this.pathDoc().forEach((o) => { if (o.id === id || o.auto) return; let on = false; const n = o.pts.length - 1, pts = o.pts.map((q, i) => { if ((i && i !== n) || Math.abs(q[c] - at) > Math.max(20, hp.w0 * 50) || q[1 - c] < lo || q[1 - c] > hi) return q; on = true; const t = q.slice(); t[c] += by; return t; }); if (on) ops.push({ op: 'set_path', id: o.id, pts: pts }); });
    this.op(ops); this.pathToDoors(id); if (this.pathDoc().some((o) => o.auto)) { this.pathSuggest(true); this.pathSel = id; }
    this.pathSig = ''; this.pathUiSig = ''; this.pathMk = null; this.dirty = true;
  },
  pathHalls() { return farmNet.corridors(this.M().rooms.filter((q) => q.at).map((q) => { const f = this.fp(q); return { id: q.id, x0: f.x0, x1: f.x1, z0: f.z0, z1: f.z1 }; })); },
  pathIsHall(pts, w, halls) {
    if (pts.length !== 2) return false; const [a, b] = pts, ax = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z', c = ax === 'x' ? 'z' : 'x'; if (Math.abs(a[c] - b[c]) > 0.1) return false;
    return halls.some((h) => h.ax === ax && Math.abs(a[c] - h.mid) < 0.4 && w > h.w * 0.6 && Math.min(a[ax], b[ax]) > h.s0 - 1.5 && Math.max(a[ax], b[ax]) < h.s1 + 1.5);
  },
  // ----- the overlay: the card of a picked path (side panel), its point handles, the door spots and the hint while drawing -----
  pathUi(u, lv) {
    if (!this.ovEl) return;
    if (this.pathHeld && performance.now() - this.pathHeld < 1500) return; // a button being pressed stays where it is
    if (!this.pathEl || !this.pathEl.isConnected) {
      const el = document.createElement('div'); el.setAttribute('data-paths', '1');
      el.style.cssText = 'position:absolute; inset:0; pointer-events:none; z-index:32; font-family:\'Geist\', system-ui, sans-serif; color:#20291F';
      el.innerHTML = '<div data-pmarks="1" style="position:absolute; inset:0; pointer-events:none"></div><div data-pfirst="1"></div><div data-pcard="1"></div><div data-phint="1"></div>';
      this.ovEl.appendChild(el); this.pathEl = el; this.pathUiSig = ''; this.pathFs = ''; this.pathMk = null;
      el.addEventListener('click', (e) => { const t = e.target.closest('[data-pa]'); if (!t) return; e.stopPropagation(); this.pathAct(t.getAttribute('data-pa')); });
      el.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest('[data-pa]') && !e.target.closest('input')) this.pathHeld = performance.now(); }, true);
      if (!this.pathHeldB) { this.pathHeldB = true; ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { if (this.pathHeld) setTimeout(() => { this.pathHeld = 0; this.dirty = true; }, 0); }, true)); }
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (e.button === 0 && e.target.closest('[data-pw]')) { this.pathWPull(e); return; }
        { const y = e.target.closest('[data-py]'); if (e.button === 0 && y) { this.yardPull(e, +y.getAttribute('data-py')); return; } }
        const h = e.target.closest('[data-ph],[data-pm]'); if (!h || e.button !== 0) return;
        e.preventDefault(); if (this.flFinger) this.flFinger(e);
        const p = this.pathDoc().find((q) => q.id === this.pathSel); if (!p) return;
        const pts = this.pathPts(p);
        // (two quick presses on one point take it out: the handles are drawn anew after the first, so the browser's own double-click never comes)
        { const i = h.hasAttribute('data-ph') ? +h.getAttribute('data-ph') : -1, now = performance.now(), q = this.phTap; if (q && i >= 0 && q.i === i && q.id === p.id && now - q.t < 450) { this.phTap = null; this.pathRemovePt(i); return; } this.phTap = i >= 0 ? { i: i, id: p.id, t: now } : null; }
        if (h.hasAttribute('data-ph')) this.pathPress({ kind: 'point', id: p.id, i: +h.getAttribute('data-ph'), x0: e.clientX, y0: e.clientY, pts0: pts });
        else { const i = +h.getAttribute('data-pm'), a = pts[i], b = pts[i + 1]; pts.splice(i + 1, 0, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); this.pathPress({ kind: 'point', ins: true, id: p.id, i: i + 1, x0: e.clientX, y0: e.clientY, pts0: pts }); }
      });
      // a number is picked whole when its field is tapped, so what is typed takes its place
      el.addEventListener('focusin', (e) => { const t = e.target; if (!t || !t.getAttribute || t.getAttribute('data-pa-in') !== 'w') return; t._fresh = true; t.select(); });
      el.addEventListener('mouseup', (e) => { const t = e.target; if (t && t._fresh) { t._fresh = false; e.preventDefault(); } });
      el.addEventListener('keydown', (e) => { const t = e.target, pk = t && t.getAttribute('data-pa-in'); if (pk && pk.indexOf('plc:') === 0) { if (!((e.metaKey || e.ctrlKey) && /^[zy]$/i.test(e.key))) e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); t._no = true; t.blur(); this.pathUiSig = ''; this.dirty = true; } return; } if (!t || t.getAttribute('data-pa-in') !== 'w') return; if (e.key === 'Enter') { e.preventDefault(); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t.value = String(this.pathWm(this.pathDoc().find((q) => q.id === this.pathSel))); t.blur(); } });
      el.addEventListener('change', (e) => { const t = e.target, pk = t && t.getAttribute('data-pa-in'); if (pk && pk.indexOf('plc:') === 0) { if (!t._no) this.plcSet(pk.slice(4), t.value); return; } if (!t || t.getAttribute('data-pa-in') !== 'w') return; const v = parseFloat(String(t.value).replace(',', '.')); if (isFinite(v) && v > 0) this.pathSetW(v * 100); else this.pathUiSig = ''; this.dirty = true; });
    }
    if (!this.pathKeys) {
      this.pathKeys = true;
      const c = this.renderer && this.renderer.domElement;
      // (a path that comes to lie under a resting pointer, when a zone opens, is not pointed at)
      if (c) c.addEventListener('pointermove', (e) => { if (!e.buttons && !this.pathDraw && this.pathLevel() && (e.movementX || e.movementY || this.pathHot)) { const id = e.pointerType === 'touch' || this.ui().tool ? '' : this.pathAt(e.clientX, e.clientY) || ''; if (id !== (this.pathHot || '')) { this.pathHot = id; if (id) this.setHover(null); this.pathSig = ''; this.dirty = true; } if (id) c.style.cursor = 'grab'; } if (!this.pathDraw || !this.pathOn()) return; this.pathHover = this.pathGround(e); this.dirty = true; });
      window.addEventListener('keydown', (e) => {
        if (!this.pathLevel()) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        if (e.key === 'Escape' && this.yardEsc) { e.preventDefault(); e.stopImmediatePropagation(); this.yardEsc(); return; }
        const dr = this.pathDraw;
        if (e.key === 'Escape' && (this.twPick || this.twAsk) && !this.seatS) { e.preventDefault(); e.stopPropagation(); if (this.twPick) this.twPickEnd(''); else { this.twAsk = null; this.dirty = true; } return; }
        if (e.key === 'Escape' && this.plc) { e.preventDefault(); e.stopPropagation(); this.pathAct(this.plcPick ? 'plcrooms' : 'plcback'); }
        else if (e.key === 'Escape' && (dr || this.pathSel)) { e.preventDefault(); e.stopPropagation(); this.pathAct(dr ? 'cancel' : 'unsel'); }
        else if (e.key === 'Enter' && dr) { e.preventDefault(); e.stopPropagation(); this.pathAct(dr.pts.length >= 2 ? 'finish' : 'cancel'); }
        else if (e.key === 'Backspace' && dr && dr.pts.length) { e.preventDefault(); e.stopPropagation(); dr.pts.pop(); this.pathAct('none'); }
        else if ((e.key === 'Delete' || e.key === 'Backspace') && this.pathSel && !dr) { e.preventDefault(); e.stopPropagation(); this.pathAct('delete'); }
        // (the zone or the section whose card is open, like its red row; not while its rooms are being chosen)
        else if ((e.key === 'Delete' || e.key === 'Backspace') && this.plc && this.plc.kind !== 'farm' && !this.plcPick) { e.preventDefault(); e.stopPropagation(); this.pathAct('plcdel'); }
      }, true);
    }
    const ink = '#20291F', mut = '#6B7566', line = '#E3E6DD', tint = '#F3F4EF', red = '#B3382C', green = '#1F5D3E';
    const P = this.pathDoc(), sel = lv ? P.find((p) => p.id === this.pathSel) : null, dr = lv ? this.pathDraw : null, D = lv ? this.pathDrag : null;
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const ico = (d, s) => '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const btn = (a, inner, o) => '<button type="button" data-pa="' + a + '"' + (o && o.aria ? ' aria-label="' + o.aria + '"' : '') + ' style="pointer-events:auto; display:inline-flex; align-items:center; justify-content:' + ((o && o.just) || 'center') + '; gap:10px; height:' + ((o && o.h) || 44) + 'px; min-width:' + ((o && o.w) || 44) + 'px; ' + (o && o.full ? 'width:100%; ' : '') + 'padding:' + ((o && o.pad) || '0 12px') + '; box-sizing:border-box; border:0; border-radius:12px; background:' + ((o && o.bg) || 'transparent') + '; color:' + ((o && o.color) || ink) + '; font:inherit; font-size:14px; font-weight:' + ((o && o.fw) || 500) + '; cursor:pointer; white-space:nowrap">' + inner + '</button>';
    // ----- the card of the place itself -----
    const pc = this.plcScope(); if (this.plc && (!lv || !pc || pc.kind !== this.plc.kind || pc.id !== this.plc.id || u.tool || !this.plcOf(this.plc))) this.plc = null;
    const plc = this.plc, plo = plc && this.plcOf(plc);
    // ----- nothing here yet: the first step stands in the middle -----
    const M0 = this.M(), none = lv && pc && !u.tool && !dr && !sel && !M0.rooms.some((r) => pc.kind === 'farm' || (pc.kind === 'zone' ? this.zoneOfRoom(r) === pc.id : r.section === pc.id)) && (pc.kind !== 'farm' || !M0.zones.length), fs = none ? 'y' + (plc ? 1 : 0) + Math.round(this.W || 0) : '';
    if (fs !== this.pathFs) {
      this.pathFs = fs; const fe = this.pathEl.querySelector('[data-pfirst]');
      fe.innerHTML = !none ? '' : '<div style="position:absolute; left:0; width:' + Math.round((this.W || 950) - (plc ? 376 : 0)) + 'px; top:50%; display:flex; justify-content:center; transform:translateY(-50%); pointer-events:none"><button type="button" data-pa="first" style="pointer-events:auto; display:inline-flex; align-items:center; gap:10px; height:52px; padding:0 22px 0 18px; border:0; border-radius:14px; background:' + ink + '; color:#fff; font:inherit; font-size:14px; font-weight:600; cursor:pointer; box-shadow:0 8px 22px rgba(17,21,17,.18)">' + ico('M12 5v14 M5 12h14') + 'Add the first room</button></div>';
    }
    if (none) this.yardFirst(u);
    // ----- the card -----
    const len = sel ? this.pathPts(sel).reduce((a, q, i, arr) => a + (i ? Math.hypot(q.x - arr[i - 1].x, q.z - arr[i - 1].z) : 0), 0) : 0;
    if (!plc) this.plcPick = false;
    const csig = JSON.stringify([plc && [plc.kind, plc.id, plc.fresh, plo.name, plo.code, !!this.plcPick, this.dv], !!sel && !dr && !(D && D.moved), sel && sel.id, sel && sel.auto, sel && sel.w, Math.round(len), sel && !dr && !(D && D.moved) ? this.pathEnds(sel) : '', !!(dr && !u.toast), dr && dr.pts.length, dr && this.pathHv && this.pathHv.no, this.exOn, this.pathWl && this.pathWl.w]);
    if (!sel) this.pathBy = '';
    if (csig !== this.pathUiSig) {
      this.pathUiSig = csig;
      const card = this.pathEl.querySelector('[data-pcard]'), hint = this.pathEl.querySelector('[data-phint]');
      if (sel && !dr && !(D && D.moved)) {
        const head = '<div style="padding:14px 14px 6px; display:flex; align-items:center; gap:12px">' + btn('unsel', ico('M15 5l-7 7 7 7'), { aria: 'Back', bg: '#fff' }) + '<span style="min-width:0; flex:1"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">' + (this.pathIsHall(this.pathPts(sel), this.pathWm(sel), this.pathHalls()) ? 'Corridor' : 'Path') + '</span>' + ((t) => (t ? '<span style="display:block; font-size:13px; color:' + mut + '; line-height:18px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">' + esc(t) + '</span>' : ''))([this.pathEnds(sel), sel.auto ? 'suggested' : ''].filter(Boolean).join(' · ').replace(/^s/, 'S')) + '</span></div>';
        const row = (l, r) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 8px 0 14px; gap:8px"><span style="font-size:14px">' + l + '</span>' + r + '</div>';
        const wm = this.pathWm(sel), field = '<input data-pa-in="w" inputmode="decimal" aria-label="Width in metres" value="' + esc(String(wm)) + '" style="width:154px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + '">';
        const body = this.flExact('data-pa="exact"', wm + ' m', [row('Width, m', field)]);
        const del = '<div style="background:#fff; border-radius:14px; overflow:hidden">' + btn('delete', '<span style="display:flex">' + ico('M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', 18) + '</span><span style="flex:1; text-align:left">Delete path</span>', { full: 1, h: 56, pad: '0 14px', just: 'flex-start', color: red }) + '</div>';
        card.innerHTML = '<div style="position:absolute; right:12px; top:84px; max-height:calc(100% - 96px); width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' + head +
          '<div style="flex:0 1 auto; min-height:0; overflow:auto; padding:6px 12px 12px">' + body + '</div><div style="padding:0 12px 12px">' + del + '</div></div>';
        if (this.pathBy !== sel.id) { this.pathBy = sel.id; this.pathBeside(sel); }
      } else if (plc) {
        const word = plc.kind === 'sec' ? 'section' : plc.kind, W = word.charAt(0).toUpperCase() + word.slice(1), av = (x) => esc(x).replace(/'/g, '&#39;');
        const inp = (k, lab, v, w) => '<input data-pa-in="plc:' + k + '" aria-label="' + lab + '" value="' + av(v) + '" autocomplete="off" style="width:' + w + 'px; height:44px; box-sizing:border-box; padding:0 12px; border:1.5px solid ' + line + '; border-radius:12px; font:inherit; font-size:14px; pointer-events:auto">';
        const row = (l, r) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:60px; padding:0 8px 0 14px; gap:8px"><span style="font-size:14px">' + l + '</span>' + r + '</div>', sepr = '<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>';
        const nm = plc.kind === 'farm' ? (plo.name || 'Your farm') : plo.name;
        const inIt = this.plcRooms(plc), pl = inIt.reduce((n, r) => n + this.placesOf(r), 0), sub = inIt.length ? inIt.length + (inIt.length === 1 ? ' room' : ' rooms') + (pl ? ' · ' + this.fmt(pl) + ' places' : '') : '';
        if (this.plcPick) card.innerHTML = '<div style="position:absolute; right:12px; top:84px; width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:14px; display:flex; align-items:center; gap:12px">' + btn('plcrooms', ico('M15 5l-7 7 7 7'), { aria: 'Back', bg: '#fff' }) + '<span style="min-width:0; flex:1"><span style="display:block; font-size:17px; font-weight:600; line-height:22px">Rooms of ' + esc(nm) + ': ' + inIt.length + '</span></span></div>';
        else card.innerHTML = '<div style="position:absolute; right:12px; top:84px; max-height:calc(100% - 96px); width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' +
          '<div style="padding:14px 14px 6px; display:flex; align-items:center; gap:12px">' + btn('plcback', ico('M15 5l-7 7 7 7'), { aria: 'Back', bg: '#fff' }) + '<span style="min-width:0; flex:1"><span style="display:block; font-size:17px; font-weight:600; line-height:22px">' + (plc.fresh && /^(Zone|Section) \d+$/.test(plo.name || '') ? 'New ' + word : W + ' details') + '</span>' + (sub ? '<span style="display:block; font-size:12px; line-height:16px; color:' + mut + '">' + esc(sub) + '</span>' : '') + '</span></div>' +
          '<div style="flex:0 1 auto; min-height:0; overflow:auto; padding:12px 12px 12px"><div style="background:#fff; border-radius:14px; overflow:hidden">' + row('Name', inp('name', W + ' name', nm, 200)) + (plc.kind === 'sec' ? sepr + row('Short code', inp('code', 'Short code, up to 3 letters', plo.code || '', 84)) : '') + '</div>' +
          ((st) => (st.length < 2 ? '' : '<div style="height:12px"></div><div data-plcuse style="background:#fff; border-radius:14px; padding:4px 0">' + st.map((x) => '<div style="display:flex; justify-content:space-between; padding:0 14px; font-size:14px; line-height:36px"><span>' + esc(x.name) + '</span><span style="font-weight:600; font-variant-numeric:tabular-nums">' + this.fmt(x.n) + '</span></div>').join('') + '</div>'))(this.plcUses(inIt)) +
          (plc.kind === 'farm' || !M0.rooms.length ? '' : '<div style="height:12px"></div><div style="background:#fff; border-radius:14px; overflow:hidden">' + btn('plcrooms', '<span style="flex:1; text-align:left">Add or take out rooms</span><span style="font-weight:400; color:' + mut + '">' + inIt.length + '</span><span style="display:flex; color:' + mut + '">' + ico('M9 6l6 6-6 6', 16) + '</span>', { full: 1, h: 52, pad: '0 14px', just: 'flex-start', aria: 'Rooms: ' + inIt.length + ', put rooms in or take them out' }) + '</div>') +
          (plc.kind === 'farm' ? '' : '<div style="height:12px"></div><div style="background:#fff; border-radius:14px; overflow:hidden">' + (inIt.length ? btn('plckeep', '<span style="display:flex">' + ico('M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5', 18) + '</span><span style="flex:1; text-align:left">Remove ' + word + ', keep the rooms</span>', { full: 1, h: 52, pad: '0 14px', just: 'flex-start' }) + sepr : '') + btn('plcdel', '<span style="display:flex">' + ico('M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13', 18) + '</span><span style="flex:1; text-align:left">Delete ' + word + (inIt.length ? ' and ' + inIt.length + (inIt.length === 1 ? ' room' : ' rooms') : '') + '</span>', { full: 1, h: 52, pad: '0 14px', just: 'flex-start', color: red }) + '</div>') + '</div></div>';
        if (plc.focus) { plc.focus = false; const f = card.querySelector('[data-pa-in="plc:name"]'); if (f) setTimeout(() => { if (f.isConnected) { f.focus(); f.select(); } }, 30); }
      } else card.innerHTML = '';
      if (dr && !u.toast) {
        const n = dr.pts.length, no = this.pathHv && this.pathHv.no, say = this.gdLine('click', no ? 'Click another place: there is no way round ' + esc(no) : !n ? 'Click where the path starts' : 'Click where it goes next');
        const hb = (a, t, on) => '<button type="button" data-pa="' + a + '" style="pointer-events:auto; height:44px; padding:0 14px; border:0; border-radius:12px; background:' + (on ? ink : tint) + '; color:' + (on ? '#fff' : ink) + '; font:inherit; font-size:14px; font-weight:500; cursor:pointer; white-space:nowrap">' + t + '</button>';
        const q = this.gdSpot('<div style="padding:6px 6px 6px 14px; border-radius:16px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; align-items:center; gap:6px; white-space:nowrap; pointer-events:none"><span style="margin-right:8px">' + say + '</span>' + (!n ? hb('again', 'Suggest paths') : '') + hb('cancel', 'Cancel') + (n >= 2 ? hb('finish', 'Finish path', 1) : '') + '</div>', 12, sel ? 376 : 12, !!sel); hint.innerHTML = '<div style="position:absolute; ' + q.css + ' display:flex; justify-content:center; pointer-events:none">' + q.html + '</div>';
      } else hint.innerHTML = '';
    }
    // ----- the marks on the map: point handles of the picked path, the door spots and points while drawing, a lined-up doorway -----
    const mk = [];
    if (sel && !dr) {
      const pts = D && D.pts && D.id === sel.id ? D.pts : this.pathPts(sel);
      // (a bend right at an end is under that end's dot: only the end shows, until one looks closer)
      const PS = pts.map((q) => this.pathScr(q.x, q.z)), nP = pts.length - 1, atEnd = (i) => i > 0 && i < nP && [0, nP].some((e) => Math.hypot(PS[i].x - PS[e].x, PS[i].y - PS[e].y) < 24);
      pts.forEach((q, i) => { if (!atEnd(i) || (D && D.id === sel.id && D.i === i)) mk.push({ k: 'pt', i: i, x: q.x, z: q.z }); });
      if (!D || !D.moved) { const q = this.pathWDot(sel, pts); if (q) mk.push({ k: 'wd', i: 0, x: q.x, z: q.z }); }
      if (!D || !D.moved) for (let i = 0; i < pts.length - 1; i++) { const a = this.pathScr(pts[i].x, pts[i].z), b = this.pathScr(pts[i + 1].x, pts[i + 1].z); if (Math.hypot(b.x - a.x, b.y - a.y) > 96) mk.push({ k: 'mid', i: i, x: (pts[i].x + pts[i + 1].x) / 2, z: (pts[i].z + pts[i + 1].z) / 2 }); }
    }
    if (dr) {
      this.pathDoorSpots().forEach((d, i) => mk.push({ k: 'spot', i: i, x: d.sx, z: d.sz }));
      dr.pts.forEach((q, i) => mk.push({ k: 'dot', i: i, x: q.x, z: q.z }));
      if (this.pathHv) mk.push({ k: (this.pathHv.door || this.pathHv.join) && !this.pathHv.no ? 'hovon' : 'hov', i: 0, x: this.pathHv.x, z: this.pathHv.z });
    }
    if (!sel && !dr && !D && !this.flHeld) mk.push.apply(mk, this.yardDots(u));
    if (this.flSnap && this.flSnap.door) mk.push({ k: 'join', i: 0, x: this.flSnap.door.x, z: this.flSnap.door.z });
    const ms = mk.map((m) => m.k + m.i).join(',');
    const box = this.pathEl.querySelector('[data-pmarks]');
    if (ms !== this.pathMk) {
      this.pathMk = ms; this.pathMkCam = '';
      const dot = (s, bg, ring) => '<span style="width:' + s + 'px; height:' + s + 'px; border-radius:50%; box-sizing:border-box; background:' + bg + '; box-shadow:0 0 0 ' + ring + ', 0 1px 3px rgba(17,21,17,.3)"></span>';
      box.innerHTML = mk.map((m) => {
        const hit = m.k === 'pt' || m.k === 'mid' || m.k === 'wd' || m.k === 'yd';
        const inner = m.k === 'wd' ? dot(16, green, '2.5px #fff') : m.k === 'pt' || m.k === 'yd' ? dot(16, '#fff', '2.5px ' + green) : m.k === 'mid' ? dot(12, '#fff', '1.5px ' + green) : m.k === 'spot' ? dot(14, '#2E7D57', '2px #fff') : m.k === 'dot' ? dot(10, green, '2px #fff') : m.k === 'hovon' ? dot(20, '#2E7D57', '3px #fff') : m.k === 'hov' ? dot(14, '#fff', '2px ' + green) : dot(18, '#2E7D57', '3px #fff');
        return '<div ' + (m.k === 'pt' ? 'data-ph="' + m.i + '" aria-label="Point ' + (m.i + 1) + ' of the path"' : m.k === 'mid' ? 'data-pm="' + m.i + '" aria-label="Add a point here"' : m.k === 'wd' ? 'data-pw="1" aria-label="Drag to make the path wider or narrower"' : m.k === 'yd' ? 'data-py="' + m.i + '" aria-label="Drag to make the zone larger or smaller"' : '') + ' data-mk="1" style="position:absolute; left:0; top:0; width:44px; height:44px; margin:-22px 0 0 -22px; display:flex; align-items:center; justify-content:center; pointer-events:' + (hit ? 'auto; cursor:' + (m.k === 'wd' ? (this.pathWCur || 'ns-resize') : m.k === 'yd' ? this.yardCur(m.i) : 'grab') + '; touch-action:none' : 'none') + '; will-change:transform"></div>'.replace('></div>', '>' + inner + '</div>');
      }).join('');
    }
    // they follow the camera and the drag: only moved when either changed
    const cs = this.pathCamSig() + '|' + mk.map((m) => Math.round(m.x * 50) + ':' + Math.round(m.z * 50)).join(',');
    if (cs !== this.pathMkCam) { this.pathMkCam = cs; this.pathMkN = 3; }
    // placed again for a few frames after the view stops, so they settle with the name tags (moved by the board after this)
    if (this.pathMkN > 0) {
      this.pathMkN--;
      const els = box.children, b0 = box.getBoundingClientRect(), W = this.W, Hh = this.H, pq = sel && !dr ? this.pathEl.querySelector('[data-pcard] > div') : null, pr = pq ? pq.getBoundingClientRect() : null;
      // a door spot never sits on a name tag (the door still takes a click there, or a click on its room)
      const tags = dr && this.labels ? [...this.labels.values()].map((L) => L.el && L.el.offsetParent ? L.el.getBoundingClientRect() : null).filter((r) => r && r.width) : [];
      for (let i = 0; i < mk.length && i < els.length; i++) {
        const s = this.pathScr(mk[i].x, mk[i].z), x = s.x - b0.left, y = s.y - b0.top;
        const onTag = mk[i].k === 'spot' && tags.some((r) => s.x > r.left - 10 && s.x < r.right + 10 && s.y > r.top - 10 && s.y < r.bottom + 10);
        const hid = onTag || y < 84 || x < 6 || y > Hh - 6 || x > W - 6 || (pr && s.x > pr.left - 12 && s.x < pr.right + 12 && s.y > pr.top - 12 && s.y < pr.bottom + 12) || (x < 380 && y > Hh - 84);
        els[i].style.display = hid ? 'none' : 'flex';
        els[i].style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      }
    }
  }
});
