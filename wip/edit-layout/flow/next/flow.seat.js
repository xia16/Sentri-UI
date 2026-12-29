// flow.seat.js: a room dragged onto another room (round 30). Held over the middle of a room the two change places, held over its side or over the gap to the
// next one it goes in between, and the others move along. Before one lets go, the map shows where everything will stand, and one line says it.
// Dropped on open ground or beside a room nothing here applies: that is the snapping of flow.paths.js.

// what the pointer is over, in cm: null, or { with: id } | { by: id, after: bool }. bs: the other rooms [{ id, f, ax }] (ax: the way their row runs),
// F: the box of the dragged room as it is held. Pure.
function seatAt(p, F, bs) {
  const over = (f) => Math.min(Math.min(F.x1, f.x1) - Math.max(F.x0, f.x0), Math.min(F.z1, f.z1) - Math.max(F.z0, f.z0)) > 150, o = bs.find((q) => p.x > q.f.x0 && p.x < q.f.x1 && p.z > q.f.z0 && p.z < q.f.z1);
  if (o) { if (!over(o.f)) return null; const a = o.ax, t = (p[a] - o.f[a + '0']) / (o.f[a + '1'] - o.f[a + '0']); return t < 0.25 ? { by: o.id, after: false } : t > 0.75 ? { by: o.id, after: true } : { with: o.id }; }
  // in the gap between two rooms of a row that is too narrow for it
  let b = null; bs.forEach((q) => {
    const a = q.ax, c = a === 'x' ? 'z' : 'x', f = q.f; if (p[c] < f[c + '0'] || p[c] > f[c + '1'] || p[a] < f[a + '1']) return;
    const n = bs.filter((r) => r !== q && p[c] > r.f[c + '0'] && p[c] < r.f[c + '1'] && r.f[a + '0'] >= f[a + '1'] - 1).sort((x, y) => x.f[a + '0'] - y.f[a + '0'])[0], g = n ? n.f[a + '0'] - f[a + '1'] : 0;
    if (n && p[a] <= n.f[a + '0'] && g < F[a + '1'] - F[a + '0'] - 100 && g < 400 && (over(f) || over(n.f)) && (!b || g < b.g)) b = { g: g, by: q.id, after: true };
  });
  return b && { by: b.by, after: b.after };
}
// the room nearest to the box F (cm) that it stands face to face with, at most 40 m away: { id, d, p: the way between them, from wall to wall }, or null. Pure.
function nearRoom(F, bs) {
  let b = null; bs.forEach((q) => ['x', 'z'].forEach((a) => {
    const c = a === 'x' ? 'z' : 'x', f = q.f, lo = Math.max(F[c + '0'], f[c + '0']), hi = Math.min(F[c + '1'], f[c + '1']); if (hi - lo < 100) return;
    const up = f[a + '0'] - F[a + '1'], dn = F[a + '0'] - f[a + '1'], d = Math.max(up, dn), m = (lo + hi) / 2; if (d < -10 || d > 4000 || (b && d >= b.d)) return;
    const s = up > dn ? [F[a + '1'], f[a + '0']] : [f[a + '1'], F[a + '0']]; b = { id: q.id, d: Math.max(0, d), p: a === 'x' ? [s[0], m, s[1], m] : [m, s[0], m, s[1]] };
  })); return b;
}
// where the next room of a farm most likely goes: at the end of a row that is there, as large as the room beside it, its door in the same line, and with the
// space the rooms of that row have between them. rs: the rooms [{ id, f: box in m, k: side of its door (0 down, 1 right, 2 up, 3 left), bare }], all: every box
// that is taken, spots: points that must stay free (in front of doors, on ways), see(box): it is on the screen, on(box): it lies on ground of a zone,
// way(box, k): a way runs past its door. Returns the best { x0, z0, x1, z1, by, k } or null. Pure.
// ends: a list that takes every free end of a row beside a room with pens, for the pointer to go to.
function nextSpot(rs, all, spots, see, on, way, ends) {
  let best = null; rs.forEach((q, n) => {
    const a = q.k % 2 ? 'z' : 'x', c = a === 'x' ? 'z' : 'x', f = q.f, w = f[a + '1'] - f[a + '0'], row = rs.filter((r) => r !== q && r.k === q.k && Math.abs(r.f[c + (q.k === 0 || q.k === 1 ? '1' : '0')] - f[c + (q.k === 0 || q.k === 1 ? '1' : '0')]) < 0.5);
    [1, -1].forEach((d) => {
      // (the space on its other side, to the next room of the row)
      const g = row.map((r) => (d > 0 ? f[a + '0'] - r.f[a + '1'] : r.f[a + '0'] - f[a + '1'])).filter((v) => v > -0.1 && v < 6).sort((x, y) => x - y)[0], gap = Math.max(0, g || 0), b = { by: q.id, k: q.k };
      b[a + '0'] = d > 0 ? f[a + '1'] + gap : f[a + '0'] - gap - w; b[a + '1'] = b[a + '0'] + w; b[c + '0'] = f[c + '0']; b[c + '1'] = f[c + '1'];
      if (all.some((r) => b.x0 < r.x1 - 0.02 && b.x1 > r.x0 + 0.02 && b.z0 < r.z1 - 0.02 && b.z1 > r.z0 + 0.02) || spots.some((s) => s[0] > b.x0 && s[0] < b.x1 && s[1] > b.z0 && s[1] < b.z1)) return;
      const v = (see(b) ? 30 : 0) + (on(b) ? 12 : 0) + (way(b, q.k) ? 20 : 0) + (row.length ? 8 : 0) - (q.bare ? 25 : 0) + (d > 0 ? 2 : 0) + n / rs.length * 3; if (ends && !q.bare) ends.push(b); if (!best || v > best.v) best = Object.assign({}, b, { v: v });
    });
  });
  return best;
}
// a wall of the box F that stands in one line with the same wall of a room near it (up to 15 m off): a line along the two walls, at most one each way.
// all in cm; gives [[x0, z0, x1, z1]]. Pure.
function lineUps(F, fs) {
  const o = []; ['x', 'z'].forEach((a) => {
    const c = a === 'x' ? 'z' : 'x'; let b = null; fs.forEach((f) => {
      const d = Math.max(f[a + '0'] - F[a + '1'], F[a + '0'] - f[a + '1'], 0) + Math.max(f[c + '0'] - F[c + '1'], F[c + '0'] - f[c + '1'], 0); if (d > 1500 || (b && d >= b.d)) return;
      const e = [a + '1', a + '0'].find((k) => Math.abs(F[k] - f[k]) <= 1.5); if (e) b = { d: d, at: F[e], lo: Math.min(F[c + '0'], f[c + '0']), hi: Math.max(F[c + '1'], f[c + '1']) };
    });
    if (b) o.push(a === 'x' ? [b.at, b.lo, b.at, b.hi] : [b.lo, b.at, b.hi, b.at]);
  }); return o;
}
Object.assign(Component.prototype, {
  // a room that is dragged or put down (its box in metres) and stands in line with another one: the line is on the map while it does
  lineUp(f, but) {
    const cm = (q) => ({ x0: q.x0 * 100, z0: q.z0 * 100, x1: q.x1 * 100, z1: q.z1 * 100 }), l = lineUps(cm(f), this.M().rooms.filter((q) => q.at && q.id !== but).map((q) => cm(this.fp(q))));
    this.upL = l.length ? { k: l.map((q) => q.map(Math.round).join()).join('/'), l: l.map((q) => q.map((v) => v / 100)) } : null;
  },
  // '2.4 m from Farrowing Room 4', '' when it stands alone
  nearSay(F, but) {
    const n = nearRoom(F, this.M().rooms.filter((q) => q.at && (but || []).indexOf(q.id) < 0).map((q) => { const f = this.fp(q); return { id: q.id, f: { x0: f.x0 * 100, z0: f.z0 * 100, x1: f.x1 * 100, z1: f.z1 * 100 } }; })); if (!n) return null;
    const nm = this.roomById(n.id).name; return { t: n.d < 5 ? 'against ' + nm : Math.round(n.d / 10) / 10 + ' m from ' + nm, d: n.d, p: n.p };
  },
  // the room a held room lies on by more than a snap or a squeeze puts right (60 cm): it can not be put down there. null when there is none. held: the rooms that are held with it
  seatOn(r, held) {
    const P = this.flParts(r), by = (q) => this.flParts(q).reduce((a, s) => a + P.reduce((b, p) => { const x = Math.min(p.x1, s.x1) - Math.max(p.x0, s.x0), z = Math.min(p.z1, s.z1) - Math.max(p.z0, s.z0); return b + (x > 0.6 && z > 0.6 ? x * z : 0); }, 0), 0);
    return this.M().rooms.filter((q) => q !== r && q.at && !(held && held.indexOf(q.id) >= 0)).map((q) => ({ q: q, by: by(q) })).filter((e) => e.by > 0).sort((a, b) => b.by - a.by).map((e) => e.q)[0] || null;
  },
  // a room dragged over open ground: how far it stands from the room next to it, on the map and in the line
  seatNear(d) {
    // (several rooms: the same line, for all of them)
    const ids = d.drag ? d.drag.ids : []; if (this.FLOWMODE && ids.length > 1 && (d.drag.dx || d.drag.dz)) { let on = null; ids.some((q) => { const r = this.roomById(q); on = r && this.seatOn(r, ids); return on; }); this.seatS = { near: true, k: 'many:' + (on ? on.id : ''), no: true, say: on ? on.name + ' is in the way' : 'Let go to put them here' }; this.upL = null; this.dirty = true; return; }
    const id = d.drag && d.drag.ids.length === 1 ? d.drag.ids[0] : '', r = id && this.roomById(id); if (!this.FLOWMODE || !r || !(d.drag.dx || d.drag.dz)) return;
    const on = this.seatOn(r); if (on) { this.seatS = { near: true, k: 'on:' + on.id, no: true, say: on.name + ' is in the way' }; this.upL = null; this.dirty = true; return; }
    const f = this.fp(r), n = this.nearSay({ x0: f.x0 * 100, z0: f.z0 * 100, x1: f.x1 * 100, z1: f.z1 * 100 }, [id]); this.seatS = { near: true, k: 'near:' + (n ? n.p.map(Math.round).join() : ''), no: true, way: n && n.d >= 30 ? n.p.map((v) => v / 100) : null, say: 'Let go to put it here' + (n ? ', ' + n.t : '') }; this.lineUp(f, id); this.dirty = true;
  },
  // with every step of a drag: true while the room is held over a place it can take
  seatHold(d, g) {
    const id = d.drag && d.drag.ids.length === 1 ? d.drag.ids[0] : '', r = id && this.roomById(id), S = this.seatS; if (!this.FLOWMODE || !r || !g) return this.seatOff();
    if (!d.seat) { const M = this.M(); d.seat = { at: { x: Math.round(d.drag.starts[0].x * 100), z: Math.round(d.drag.starts[0].z * 100) }, bs: M.rooms.filter((q) => q !== r && q.at).map((q) => { const f = this.fp(q); return { id: q.id, f: { x0: f.x0 * 100, z0: f.z0 * 100, x1: f.x1 * 100, z1: f.z1 * 100 }, ax: this.flFacing(q) % 2 ? 'z' : 'x', p: this.flOdd(q) && this.flParts(q) }; }), res: {} }; }
    const f = this.fp(r), to = seatAt({ x: g.x * 100, z: g.z * 100 }, { x0: f.x0 * 100, z0: f.z0 * 100, x1: f.x1 * 100, z1: f.z1 * 100 }, d.seat.bs.filter((q) => !q.p || q.p.some((s) => this.overlaps(s, f, 0)))); /* (a room held in the cut-off corner of another one is beside it) */ if (!to) return this.seatOff();
    const k = JSON.stringify(to); if (S && S.k === k) { this.seatNo(f); return true; }
    // (worked out on a copy of the farm, once for every place)
    if (!d.seat.res[k]) {
      const now = { x: r.at.x, z: r.at.z }; r.at = { x: d.seat.at.x, z: d.seat.at.z }; const op = Object.assign({ op: 'seat_room', room: id }, to), res = this.E.applyOps(this.M(), [op]), tm = this.E.typesMap(res.doc); r.at = now;
      const o = this.roomById(to.with || to.by), box = (q) => { const m = this.E.roomGeom(q, tm); return { x0: q.at.x / 100, z0: q.at.z / 100, x1: (q.at.x + m.fw) / 100, z1: (q.at.z + m.fl) / 100 }; }, L = res.doc.rooms.filter((q) => q.at).map((q) => ({ q: q, b: box(q) })), me = L.find((e) => e.q.id === id);
      // the rooms it will stand between, along the row
      const a = d.seat.bs.find((q) => q.id === o.id).ax, c = a === 'x' ? 'z' : 'x', near = (up) => L.filter((e) => e !== me && Math.min(e.b[c + '1'], me.b[c + '1']) - Math.max(e.b[c + '0'], me.b[c + '0']) > 1 && (up ? e.b[a + '0'] - me.b[a + '1'] : me.b[a + '0'] - e.b[a + '1']) > -0.1 && (up ? e.b[a + '0'] - me.b[a + '1'] : me.b[a + '0'] - e.b[a + '1']) < 4).sort((x, y) => (up ? x.b[a + '0'] - y.b[a + '0'] : y.b[a + '1'] - x.b[a + '1']))[0], n0 = near(false), n1 = near(true);
      const same = !res.problems.length && !res.moved.length;
      // (it goes back because it is held over a room that leaves it no other place: the one it stands on is in the way)
      const on = same && [o].concat([n0, n1].filter(Boolean).map((e) => e.q)).find((q) => q.id !== id && this.overlaps(this.fp(this.roomById(q.id)), f, 0));
      d.seat.res[k] = { hit: on ? on.name + ' is in the way' : '', k: k, id: id, op: op, no: !!res.problems.length, same: same, me: me.b, more: res.problems.length ? [] : L.filter((e) => e !== me && res.moved.indexOf(e.q.id) >= 0).map((e) => e.b), say: res.problems.length ? res.problems[0] : same ? 'Let go to put it back' : to.with ? 'Let go to change places with ' + o.name : n0 && n1 ? 'Let go to put it between ' + twinNames([n0.q.name, n1.q.name]) : 'Let go to put it beside ' + o.name };
    }
    this.seatS = d.seat.res[k]; this.seatNo(f); this.upL = null; this.dirty = true; return true;
  },
  // the label of the room that is held, as for a section or a zone that cannot stand where it is held (f: its box). Just below it on the screen, clear of the outline of its old place
  seatNo(f) {
    const S = this.seatS; if (!S || !S.hit) return; const at = (b) => [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]].map((q) => this.pathScr(q[0], q[1])), h = at(f), X = h.map((p) => p.x), low = Math.max(...h.concat(at(S.me)).map((p) => p.y)), g = this.pathGroundXY((Math.min(...X) + Math.max(...X)) / 2, low + 18);
    if (g) this.label('seatno', 'ghost', S.hit, g.x + this.off.x, 0.4, g.z + this.off.z, {});
  },
  seatOff() { if (this.seatS || this.upL) { this.seatS = null; this.upL = null; this.dirty = true; } return false; },
  // let go: true when the room took a place (or went back, where it does not fit)
  seatDrop(d) {
    const S = this.seatS, r = S && !S.near && this.roomById(S.id); this.seatOff(); if (!r) return false; r.at = { x: d.seat.at.x, z: d.seat.at.z }; if (S.same) { this.sync([r.id]); return true; }
    const o = this.roomById(S.op.with || S.op.by), sec = (q) => (this.secById(q.section) || {}).name || (this.M().zones.find((z) => z.id === q.zone) || {}).name || '', was = sec(r); if (d.drag.hull) this.hull = d.drag.hull; /* (a zone or section whose last room leaves stays where it was) */ const res = this.op(S.op); if (res.problems.length) { this.sync([r.id]); return true; }
    this.refit(); const t = this.plcTake(d.drag.hull), now = sec(r), over = [this.plcSays(t.got.filter((x) => x.r !== r)), this.flTold(res) || t.say].filter(Boolean).map((c) => ' · ' + c).join(''); this.sync();
    if (S.op.with) this.showToast(twinNames([r.name, o.name].sort((x, y) => x.localeCompare(y, undefined, { numeric: true }))) + ' have changed places' + over, true); else if (now !== was || over) this.showToast((now !== was ? r.name + ' is in ' + (now || 'no zone') + ' now' : r.name + ' stands beside ' + o.name + ' now') + over, true); return true;
  },
  seatTick() {
    const S = this.seatS, U = this.upL; if (!S && !U && !this.seatSig) return; if (!this.ovEl || !this.labelsEl) return;
    if (!this.seatEl || !this.seatEl.isConnected) { const el = document.createElement('div'); el.setAttribute('data-seat', '1'); el.style.cssText = 'position:absolute; inset:0; z-index:32; pointer-events:none; font-family:\'Geist\', system-ui, sans-serif; color:#20291F'; el.innerHTML = '<svg style="position:absolute; left:0; top:0; width:100%; height:100%; overflow:visible" aria-hidden="true"></svg><div data-seatline role="status" style="position:absolute; left:312px; right:312px; bottom:12px; display:flex; justify-content:center"></div>'; this.ovEl.parentNode.appendChild(el); this.seatEl = el; }
    const sig = S || U ? (S ? S.k : '') + (U ? 'l' + U.k : '') + this.pathCamSig() : ''; if (sig === this.seatSig) return; this.seatSig = sig; const el = this.seatEl, b0 = el.getBoundingClientRect();
    const poly = (f) => [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map((q) => { const s = this.pathScr(q[0], q[1]); return Math.round(s.x - b0.left) + ',' + Math.round(s.y - b0.top); }).join(' ');
    const way = S && S.way && [[S.way[0], S.way[1]], [S.way[2], S.way[3]]].map((q) => { const s = this.pathScr(q[0], q[1]); return [s.x - b0.left, s.y - b0.top]; }), wn = way && (Math.hypot(way[1][0] - way[0][0], way[1][1] - way[0][1]) || 1), wx = way && (way[0][1] - way[1][1]) / wn * 7, wy = way && (way[1][0] - way[0][0]) / wn * 7, ln = (a, b, w) => '<path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" stroke="#fff" stroke-width="' + (w + 3) + '" stroke-linecap="round"/><path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" stroke="#121815" stroke-width="' + w + '" stroke-linecap="round"/>';
    // (the line two walls stand in lies under the names)
    if (U || this.upEl) {
      if (!this.upEl || !this.upEl.isConnected) { const q = this.upEl = document.createElement('div'); q.setAttribute('data-noreserve', '1'); q.setAttribute('data-inline', '1'); q.style.cssText = 'position:absolute; inset:0; pointer-events:none'; this.labelsEl.parentNode.insertBefore(q, this.labelsEl); }
      const at = (x, z) => { const t = this.flS(new this.T.Vector3(x + this.off.x, this.Y.YF, z + this.off.z)); return [t.x, t.y]; };
      this.upEl.innerHTML = U ? '<svg width="' + this.W + '" height="' + this.H + '" style="position:absolute; left:0; top:0; overflow:visible" aria-hidden="true">' + U.l.map((q) => ln(at(q[0], q[1]), at(q[2], q[3]), 1)).join('') + '</svg>' : '';
    }
    el.querySelector('svg').innerHTML = way ? way.map((q) => ln([q[0] - wx, q[1] - wy], [q[0] + wx, q[1] + wy], 2)).join('') + ln(way[0], way[1], 2) : !S || S.no ? '' : S.more.map((f) => '<polygon points="' + poly(f) + '" fill="none" stroke="#2E7D57" stroke-width="2" stroke-dasharray="7 6" stroke-linejoin="round"/>').join('') + '<polygon points="' + poly(S.me) + '" fill="rgba(46,125,87,.24)" stroke="#2E7D57" stroke-width="3" stroke-linejoin="round"/>';
    const cd = this.gdCard(), at = this.gdSpot(S ? '<div style="min-height:56px; box-sizing:border-box; padding:6px 18px 6px 14px; border-radius:16px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; align-items:center; white-space:nowrap">' + this.gdLine('drag', S.say.replace(/&/g, '&amp;').replace(/</g, '&lt;')) + '</div>' : '', 312, cd || 312, !!cd), sl = el.querySelector('[data-seatline]'); sl.style.cssText = 'position:absolute; display:flex; justify-content:center; ' + at.css; sl.innerHTML = at.html;
  }
});
