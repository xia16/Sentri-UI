// flow.devs.js: devices in the room that is edited (round 30).
//   - A device on pens (camera, feed line, water, scale, heat lamps) goes on the pens one drags along, or on a whole lane with a click anywhere on it (round 31).
//     Its mark stands on those pens, never over the ones across the walkway: only a device on several lanes stands between them. Picked, the pens it serves are lit and a dot stands at both
//     ends of them: pulled, it serves fewer pens or more. Dragged, it takes as many pens as it has along to where it goes.
//   - No mark of a device is hidden by another mark: it steps aside. A mark that is not there says the device is not there.
// The lane letters step aside from a dot for the same reason.

// the pens of one lane a device serves, in the order they stand: { ps: all pens of the lane, lo, hi, whole: no pen between them left out }, or null. Pure.
function dvSpan(pens, codes, lane) {
  const ps = pens.filter((p) => p.lane === lane && p.shape == null).sort((a, b) => a.v - b.v || a.u - b.u), on = ps.map((p, i) => (codes.indexOf(p.code) >= 0 ? i : -1)).filter((i) => i >= 0);
  return on.length ? { ps: ps, lo: on[0], hi: on[on.length - 1], n: on.length, whole: on.length === on[on.length - 1] - on[0] + 1 } : null;
}
// n pens of the lane with the pen nearest to v in their middle, whole at the ends of the lane. Pure.
function dvWindow(ps, n, v) {
  if (n >= ps.length) return ps.slice();
  let k = 0; ps.forEach((p, i) => { if (Math.abs(p.v - v) < Math.abs(ps[k].v - v)) k = i; });
  const a = Math.max(0, Math.min(ps.length - n, k - Math.floor((n - 1) / 2))); return ps.slice(a, a + n);
}
// where the marks of the devices on pens stand: on their own pens, in the middle of them, a step along when another mark stands there. The ones with few pens
// first: they have the least room to step aside. ms: [{ id, pens: codes }], ps: the pens of the room. Returns { id: { u, v } }, only for those on one lane. Pure.
// mem: which pen each mark stood on ('' for the middle of its pens), written here; hold: they stay there, whatever comes near.
// own: the pens each one had, written here: a mark whose pens are the same keeps its seat, and the one that got other pens looks for a free one.
function dvSeats(ms, ps, mem, hold, own) {
  // (in the order they were hung: a new one never moves the others, unless there is no place left for it on its own pens)
  const same = (m) => !!(own && mem && mem[m.id] != null && own[m.id] === m.pens.join()), lay = (few, keep) => { const out = {}, put = [], at = {}; let bad = false;
  ms.slice().sort((a, b) => (keep ? (same(a) ? 0 : 1) - (same(b) ? 0 : 1) : 0)).map((m) => { const on = ps.filter((p) => p.lane != null && p.shape == null && m.pens.indexOf(p.code) >= 0).sort((a, b) => a.v - b.v || a.u - b.u); return { id: m.id, pens: m.pens, on: on, one: on.length > 0 && on.every((p) => p.lane === on[0].lane) }; }).filter((m) => m.one).sort((a, b) => (few ? a.on.length - b.on.length : 0)).forEach((m) => {
    const a = m.on[0], z = m.on[m.on.length - 1], mid = { u: (a.u + z.u) / 2, v: (a.v + z.v) / 2 }, far = (p) => Math.hypot(p.u - mid.u, p.v - mid.v);
    const old = hold && mem && mem[m.id] != null ? (mem[m.id] === '' ? mid : m.on.find((p) => p.code === mem[m.id])) : null;
    const room = (p) => put.every((q) => Math.hypot(p.u - q.u, p.v - q.v) >= 260), was = keep && same(m) ? (mem[m.id] === '' ? mid : m.on.find((p) => p.code === mem[m.id])) : null;
    const s0 = old || (was && room(was) ? was : null) || [mid].concat(m.on.slice().sort((p, q) => far(p) - far(q))).find(room), s = s0 || mid; if (!s0) bad = true; out[m.id] = { u: Math.round(s.u), v: Math.round(s.v) }; at[m.id] = s === mid ? '' : s.code; put.push(s);
  });
  return { out: out, at: at, bad: bad }; };
  let a = lay(false, true); if (a.bad) { const b = lay(true, false); if (!b.bad || !ms.some(same)) a = b; }
  if (mem) Object.assign(mem, a.at); if (own && !hold) ms.forEach((m) => { own[m.id] = m.pens.join(); }); return a.out;
}
// where each mark of a device stands: 0 is its own place, the others are the places near by it may step to, -1 is nowhere (it is left out). Pure.
// ms: [{ id, at: [its rectangle on each place, null where it may not stand], pin: it always shows }], the ones that choose first in front; was: { id: the place it had }; hold: something is dragged, nobody
// moves; taken(rect, more): something that is no mark lies there (more: that many px of air as well). A mark keeps its place while that is free, and goes back towards its own place as soon as there is space.
// Before one is left out they all choose again. still: the view is the same, so none goes back towards its own place.
// Then those without a place come as close to the others as they can be read and clicked, and take the places from n on as well: every device has its mark.
const dvThin = (r) => ({ l: r.l + 4, r: r.r - 4, t: r.t + 4, b: r.b - 4 });
function dvSettle(ms, was, hold, taken, still) {
  const out = dvSettle0(ms, was, hold, taken, still); if (hold) return out; const put = ms.filter((m) => out[m.id] >= 0).map((m) => ({ id: m.id, r: dvThin(m.at[out[m.id]] || m.at[0]) }));
  const tight = (id, r) => { if (!r) return false; const a = dvThin(r); return !taken(a, 0) && !put.some((q) => q.id !== id && a.l < q.r.r + 5 && a.r > q.r.l - 5 && a.t < q.r.b + 5 && a.b > q.r.t - 5); };
  ms.forEach((m) => { if (!m.n || !(out[m.id] < 0 || (m.pin && !out[m.id] && !tight(m.id, m.at[0])))) return; const w = still && was[m.id] > 0 && tight(m.id, m.at[was[m.id]]) ? was[m.id] : m.at.findIndex((r) => tight(m.id, r)); if (w < 0) return; out[m.id] = w; const p = put.find((q) => q.id === m.id); if (p) p.r = dvThin(m.at[w]); else put.push({ id: m.id, r: dvThin(m.at[w]) }); });
  return out;
}
function dvSettle0(ms, was, hold, taken, still) {
  const out = {}, put = [], touch = (a, b, m) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;
  const free = (id, r, more) => !!r && !taken(r, more || 0) && !put.some((q) => q.id !== id && touch(r, q.r, 5 + (more || 0))), set = (m, i) => { out[m.id] = i; if (i >= 0) put.push({ id: m.id, r: m.at[i] || m.at[0] }); };
  if (hold) { ms.forEach((m) => set(m, was[m.id] != null ? was[m.id] : 0)); return out; }
  ms.forEach((m) => { const i = was[m.id]; if (i >= 0 && free(m.id, m.at[i])) set(m, i); });
  ms.forEach((m) => { if (out[m.id] != null) return; const i = m.at.findIndex((r, k) => !(m.n && k >= m.n) && free(m.id, r)); set(m, i < 0 && m.pin ? 0 : i); });
  if (!still) ms.forEach((m) => { const i = out[m.id]; if (!(i > 0)) return; const j = m.at.findIndex((r, k) => k < i && free(m.id, r, 2)); if (j >= 0) { out[m.id] = j; put.find((q) => q.id === m.id).r = m.at[j]; } });
  const lost = (o) => ms.filter((m) => o[m.id] < 0).length, n = lost(out); if (n && Object.keys(was).length) { const all = dvSettle0(ms, {}, false, taken); if (lost(all) < n) return all; }
  return out;
}
// the same when something passing lies on the map: a +, a tick, the dots of what is picked. home: the place of each mark without them. Only a mark whose home is covered gives way, to the free
// place nearest to its home, and all others stay; without one near by it stays under the thing rather than turn up somewhere else. Once the thing is gone it is at home again. was: where each stood a moment ago, now(rect): something lies there now. n: the places from there on are the steps into the walkway, a little further off. Pure.
function dvYield(ms, home, was, hold, now) {
  const out = {}, put = [], touch = (a, b) => a.l < b.r + 5 && a.r > b.l - 5 && a.t < b.b + 5 && a.b > b.t - 5, free = (r) => !!r && !now(r) && !put.some((q) => touch(r, q)), set = (m, i) => { out[m.id] = i; if (i >= 0) put.push(m.at[i] || m.at[0]); };
  if (hold) { ms.forEach((m) => set(m, was[m.id] != null ? was[m.id] : home[m.id])); return out; }
  ms.forEach((m) => { const i = home[m.id]; if (i < 0 || (m.at[i] && !now(m.at[i]))) set(m, i); });
  // (none free near by: as close to the others as it can still be read and clicked, then further off. Those with the fewest such places choose first; only when there is none at all it stays under the thing)
  const tight = (r) => { if (!r) return false; const a = dvThin(r); return !now(a) && !put.some((q) => { const b = dvThin(q); return a.l < b.r + 5 && a.r > b.l - 5 && a.t < b.b + 5 && a.b > b.t - 5; }); }, late = [];
  ms.forEach((m) => {
    if (out[m.id] != null) return; const h = m.at[home[m.id]] || m.at[0], far = (r) => Math.hypot(r.l - h.l, r.t - h.t), w = was[m.id], near = (i) => far(m.at[i]) <= (m.n && i >= m.n ? 90 : 70);
    if (w >= 0 && free(m.at[w]) && near(w)) { set(m, w); return; }
    const pens = (i) => (m.on && i >= m.on ? 1 : 0), l = m.at.map((r, i) => i).filter((i) => m.at[i]).sort((a, b) => pens(a) - pens(b) || far(m.at[a]) - far(m.at[b])), i = l.find((k) => near(k) && free(m.at[k])); if (i != null || !m.n) set(m, i != null ? i : home[m.id]); else late.push({ m: m, l: l, w: w });
  });
  late.map((q) => Object.assign(q, { k: q.l.filter((i) => tight(q.m.at[i])).length })).sort((a, b) => a.k - b.k).forEach((q) => { const i = q.w >= 0 && tight(q.m.at[q.w]) ? q.w : q.l.find((k) => tight(q.m.at[k])); set(q.m, i != null ? i : home[q.m.id]); });
  return out;
}
// the lanes a straight line across the floor runs over, those it only grazes left out. a, b: { u, v }, rs: [{ k, u0, u1, v0, v1 }], all in cm. Pure.
function dvCross(a, b, rs) {
  return rs.filter((q) => {
    let t0 = 0, t1 = 1;
    for (const x of [[a.u, b.u - a.u, q.u0, q.u1], [a.v, b.v - a.v, q.v0, q.v1]]) {
      const e = Math.min(60, (x[3] - x[2]) / 4), lo = x[2] + e, hi = x[3] - e; if (Math.abs(x[1]) < 1e-6) { if (x[0] < lo || x[0] > hi) return false; continue; }
      const p = (lo - x[0]) / x[1], n = (hi - x[0]) / x[1]; t0 = Math.max(t0, Math.min(p, n)); t1 = Math.min(t1, Math.max(p, n));
    }
    return t0 <= t1;
  }).map((q) => q.k);
}
// where the letters of the lanes stand: they are read as a set, so they take a step together, never one by one. ways: the steps they may take, their own places first; at(w): the place of
// each after that step; bad(i, p, w): how much is wrong with letter i there, 0 for nothing. The first step at which nothing is wrong, else the one with the least. Pure.
function dvRow(ways, at, bad) {
  let best = null, cost = 1e9; for (const w of ways) { const ps = at(w), c = ps.reduce((q, p, i) => q + (p ? bad(i, p, w) : 1000), 0); if (c < cost - 0.01) { cost = c; best = ps; } if (!c) break; }
  return best;
}
// letters { x, y, w, h } of one row that touch step apart along the row, as little as it takes: [x, y, true] for each; with false at their own places when one would have to go more than 'far' px. Pure.
function dvSpread(its, far) {
  const a = its[0], z = its[its.length - 1], m = Math.hypot(z.x - a.x, z.y - a.y); if (its.length < 2 || m < 1) return its.map((q) => [q.x, q.y, its.length < 2]);
  const dx = (z.x - a.x) / m, dy = (z.y - a.y) / m, t = its.map((q) => (q.x - a.x) * dx + (q.y - a.y) * dy), o = its.map((q, i) => i).sort((i, k) => t[i] - t[k]), up = [], dn = [];
  const gap = (i, k) => Math.min(Math.abs(dx) > 0.05 ? ((its[i].w + its[k].w) / 2 + 5) / Math.abs(dx) : 1e9, Math.abs(dy) > 0.05 ? ((its[i].h + its[k].h) / 2 + 1) / Math.abs(dy) : 1e9);
  o.forEach((i, n) => { up[i] = n ? Math.max(t[i], up[o[n - 1]] + gap(o[n - 1], i)) : t[i]; }); for (let n = o.length - 1; n >= 0; n--) { const i = o[n]; dn[i] = n < o.length - 1 ? Math.min(t[i], dn[o[n + 1]] - gap(i, o[n + 1])) : t[i]; }
  const s = t.map((v, i) => (up[i] + dn[i]) / 2 - v), ok = s.every((v) => Math.abs(v) <= far); return its.map((q, i) => (ok ? [q.x + dx * s[i], q.y + dy * s[i], true] : [q.x, q.y, false]));
}
// how many pens, and which: 'A1–A4 · 4 pens', 'A3 · 1 pen'. Pure.
function dvCount(ps) { return ps[0].code + (ps.length > 1 ? '–' + ps[ps.length - 1].code : '') + ' · ' + ps.length + (ps.length === 1 ? ' pen' : ' pens'); }
// what is said once after devices came to rooms along with a layout. was, now: [{ id, code }] of these rooms, before and after. bare: the new ones that have no code yet, gone: the ones
// with a code that are not there any more. less: all that are not there any more. '' when there is nothing to say. Pure.
function dvCame(was, now) {
  const old = new Set(was.map((x) => x.id)), on = new Set(now.map((x) => x.id)), n = now.filter((x) => !old.has(x.id) && !x.code).length, g = was.filter((x) => x.code && !on.has(x.id)), k = was.filter((x) => !on.has(x.id)).length;
  return { bare: n ? ' · ' + n + (n === 1 ? ' device' : ' devices') + ' without a code' : '', gone: !g.length ? '' : ' · ' + (g.length === 1 ? g[0].code + ' was' : g.length + ' devices with a code were') + ' taken down', less: k ? ' · ' + k + (k === 1 ? ' device was' : ' devices were') + ' taken down' : '' };
}
Object.assign(Component.prototype, {
  dvOfRooms(ids) { return [].concat(...this.M().rooms.filter((r) => ids.indexOf(r.id) >= 0).map((r) => (r.devices || []).map((x) => ({ id: x.id, code: x.code || '' })))); },
  dvOf(id) { const r = this.flRoom(), dv = r && this.Dv().room[r.id]; return (dv && (dv.devices || []).find((x) => x.id === id)) || null; },
  dvSeatsOf(dv) { const ms = dv.devices.filter((x) => x.serves === 'pens').map((x) => ({ id: x.id, pens: x.pens })); return ms.length ? dvSeats(ms, dv.pens, this.dvSeat || (this.dvSeat = {}), !!this.gdDown, this.dvOwn || (this.dvOwn = {})) : {}; },
  // a device that belongs to pens hangs at its lane
  flDevPens(id) { const d = this.dvOf(id); return !!d && d.serves === 'pens'; },
  dvPicked() { const F = this.FL, d = F && F.pk && F.pk.k === 'dev' ? this.dvOf(F.pk.id) : null; return d && d.serves === 'pens' ? d : null; },
  // the pens a device serves, in the order they stand in the room and not in the order they were clicked
  dvOrder(codes) { const at = {}; this.Dv().room[this.flRoom().id].pens.forEach((p, i) => { at[p.code] = i; }); return codes.slice().sort((a, b) => (at[a] == null ? 1e6 : at[a]) - (at[b] == null ? 1e6 : at[b])); },
  // the floor each lane with pens takes up (cm in the room)
  dvRects() {
    const g = this.flGeom(), out = []; this.flRows(g).forEach((q, k) => {
      const L = this.flLane(g, k); if (!L || !L.runs || !L.runs.some((x) => !x.space && x.n)) return;
      const a = this.flUV(g, L, L.u0, L.s), z = this.flUV(g, L, L.u1, L.end); out.push({ k: k, nm: L.ln.name, u0: Math.min(a[0], z[0]), u1: Math.max(a[0], z[0]), v0: Math.min(a[1], z[1]), v1: Math.max(a[1], z[1]) });
    }); return out;
  },
  // the lane under the pointer, else the nearest one: { k, v: how far along the room, s: how far from the pointer (cm) }
  dvLaneAt(e) {
    const rm = this.flRm(), uv = rm && this.uvAt(e, rm); if (!uv) return null;
    const u = uv[0] * 100, v = uv[1] * 100, d = (a, lo, hi) => Math.max(0, lo - a, a - hi); let b = null;
    this.dvRects().forEach((q) => { const s = Math.hypot(d(u, q.u0, q.u1), d(v, q.v0, q.v1)); if (!b || s < b.s) b = { k: q.k, s: s, u: u, v: v, nm: q.nm }; });
    return b;
  },
  // Add device, a device for pens: a click on the lane is as good as one on its +
  dvClick(e) { const F = this.FL; if (F.add !== 'dev' || !F.addDev || this.devServes(F.addDev) !== 'pens') return false; const q = this.dvLaneAt(e); if (!q || q.s > 60) return false; this.flAddDevLane(q.k); return true; },
  // the lane whose letter is under the pointer: a press on it is a press on the lane (its letter stands further from the pens than the floor that counts for them)
  dvLetter(e) { const u = this.ui(), L = [...this.labels.values()].find((x) => x.kind === 'lane' && x.roomId === u.roomId && x.el && x.el.contains(e.target)); return L ? L.lane : null; },
  // the floor in front of the lane whose letter is at the pointer, as if it had been clicked there: { e, g }
  dvLetterFloor(e) {
    const u = this.ui(), rm = this.flRm(), g = this.flGeom(), l = [...this.labels.values()].find((x) => { if (x.kind !== 'lane' || x.roomId !== u.roomId || !x.shown || !x.el) return false; const b = x.el.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; }), L = l && g && rm && this.flLane(g, l.lane); if (!L) return null;
    const c = this.E.cornersOf(rm.r, g), q = [60, 30, -30].map((k) => this.flUV(g, L, (L.u0 + L.u1) / 2, L.s - k)).find((p) => this.E.inPoly(c, p[0], p[1])); if (!q) return null;
    const w = this.flFarm(q[0], q[1]), s = this.flWallScr(w[0], w[1], this.Y.WC); return { e: { clientX: s.x, clientY: s.y, target: this.renderer.domElement, button: 0 }, g: { x: w[0], z: w[1] } };
  },
  // a lane without pens (a space, an empty lane) takes no device: the press on its letter does nothing, and the step goes on
  dvLetterNo(e) { if (this.dvLetter(e) == null || this.devServes(this.FL.addDev) !== 'pens') return false; document.addEventListener('pointerup', () => { this.flNoPick = performance.now(); }, { capture: true, once: true }); e.preventDefault(); e.stopPropagation(); return true; },
  // the card of a device on pens is open: a click in the room is about that device. A lane it does not serve comes to it, as with its +, and so does a pen it does not serve in a lane it
  // serves in part; on what it serves, and on the floor between, the card stays. Where no dots stand to choose the pens (pens of the lane lie between, or it is a lane across) the last pen of a row it serves
  // is taken off by a click: a pen that was clicked by mistake goes the way it came. (The lane's own card comes by its letter, or after Esc)
  dvTap(e, hit) {
    const F = this.FL, r = this.flRoom(), d = !F.add && r ? this.dvPicked() : null; if (!d) return false; this.dvMark(e);
    const all = this.Dv().room[r.id].pens.filter((p) => p.shape == null), h = this.flPenHit(e) || (hit && hit.pen && hit.pen.shape == null ? hit.pen : null), q = h ? null : this.dvLaneAt(e), k = h ? h.lane : q && q.s <= 0 ? q.k : null, ps = all.filter((p) => k != null && p.lane === k);
    const s = h ? dvSpan(all, d.pens, h.lane) : null, i = s ? s.ps.findIndex((p) => p.code === h.code) : -1, on = (j) => !!s.ps[j] && d.pens.indexOf(s.ps[j].code) >= 0, off = i >= 0 && s.n > 1 && on(i) && !(on(i - 1) && on(i + 1)) && (!s.whole || (s.n < s.ps.length && this.flLane(this.flGeom(), h.lane).row));
    if (ps.length && !ps.some((p) => d.pens.indexOf(p.code) >= 0)) this.flDevLane(k);
    else if (off) this.flop({ op: 'set_device_pens', room: r.id, device: d.id, pens: d.pens.filter((c) => c !== h.code) }, 'Choose the pens of ' + this.flDevThe(d));
    else if (h && d.pens.indexOf(h.code) < 0 && ps.some((p) => p.code === h.code)) this.flop({ op: 'set_device_pens', room: r.id, device: d.id, pens: this.dvOrder(d.pens.concat(h.code)) }, 'Choose the pens of ' + this.flDevThe(d));
    else this.flBump();
    return true;
  },
  // the second click of a double click is not one of its own: the first one opened a card, and by then another mark, a tick or a button of the card lies under the pointer
  dvMark(e) { this.dvT = { t: performance.now(), x: e.clientX, y: e.clientY }; },
  dvAgain(e) { const q = this.dvT; return !!q && performance.now() - q.t < 650 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 24; },
  dvTwice(e) {
    this.dvNo = false; const F = this.FL, t = e.target; if (e.button !== 0 || !F || !(F.pk && F.pk.k === 'dev') || !this.dvAgain(e) || !t.closest || t.closest('[data-pull]')) return false;
    const L = [...this.labels.values()].find((x) => x.kind === 'device' && x.el && x.el.contains(t)); if (L && L.devId === F.pk.id) return false;
    this.dvNo = true; document.addEventListener('pointerup', () => setTimeout(() => { this.dvNo = false; }, 40), { capture: true, once: true }); this.flNoPick = performance.now() + 400; e.preventDefault(); e.stopPropagation(); return true;
  },
  // pressed on a pen and pulled along its lane it takes just those pens, pulled over other lanes all pens of the lanes it runs over; let go where it was pressed it takes the whole lane.
  // k: the lane whose + was pressed. Also for the device whose card is open: its + and its ticks on the map, and (tap) the pens themselves
  dvPaint(e, k, tap) {
    const F = this.FL, r = this.flRoom(), d = F.add ? null : this.dvPicked(); if (!r || e.button !== 0 || !(d ? k != null : F.add === 'dev' && F.addDev && this.devServes(F.addDev) === 'pens')) return false; const q = this.dvLaneAt(e); if (!q || (k == null && q.s > 60)) return false; if (k == null) k = q.k;
    const all = this.Dv().room[r.id].pens.filter((p) => p.shape == null), ps = all.filter((p) => p.lane === k).sort((a, b) => a.v - b.v || a.u - b.u), rs = this.dvRects(), nm = (i) => rs.find((x) => x.k === i).nm; if (!ps.length) return false;
    const at = (w) => { let b = 0, d = 1e9; ps.forEach((p, i) => { const x = Math.hypot(p.u - w.u, p.v - w.v); if (x < d) { d = x; b = i; } }); return b; }, i0 = at(q), x0 = e.clientX, y0 = e.clientY; let moved = false, on = null;
    // (in front of a lane, where its letter stands, is as good as on it)
    const inn = (w, i) => { const x = rs.find((z) => z.k === i), m = (a, lo, hi) => { const e = Math.min(61, (hi - lo) / 4 + 1); return Math.max(lo + e, Math.min(hi - e, a)); }; return !x || (w !== q && (w.u < x.u0 || w.u > x.u1)) ? w : { u: m(w.u, x.u0, x.u1), v: m(w.v, x.v0, x.v1) }; };
    e.preventDefault(); e.stopPropagation(); this.stopOrbit(); this.tw = null;
    const mv = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; if (!moved) { moved = true; this.flFinger(e); this.shield('grabbing'); }
      const w = this.dvLaneAt(ev); if (!w) return; const i = at(w), ks = dvCross(inn(q, k), inn(w, w.k), rs).filter((x) => x !== k).concat([k]).sort((a, b) => a - b), many = ks.length > 1; on = many ? all.filter((p) => ks.indexOf(p.lane) >= 0) : ps.slice(Math.min(i0, i), Math.max(i0, i) + 1);
      const bb = this.flEl.getBoundingClientRect(); F.dvDraft = { bands: many ? ks.map((x) => on.filter((p) => p.lane === x)) : [on], t: many ? 'Lanes ' + ks.map(nm).sort(this.E.byLetter).join(', ') + ' · ' + on.length + ' pens' : dvCount(on), x: ev.clientX - bb.left, y: ev.clientY - bb.top }; this.flBump();
    };
    const up = (ev) => {
      document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); this.unshield(); F.dvDraft = null; this.flLaneT = performance.now(); this.flNoPick = performance.now();
      const now = d && !F.add && this.dvPicked(); if (ev.type === 'pointercancel' || (d ? !now || now.id !== d.id : F.add !== 'dev')) { this.flBump(); return; }
      if (!d) { this.flAddDevLane(k, moved && on ? on.map((p) => p.code) : null); this.dvMark(ev); return; }
      if (!moved && tap) { this.dvTap(e); return; }
      if (!moved || !on) return; // (just clicked: the click of the mark itself does it)
      const add = on.map((p) => p.code).filter((c) => now.pens.indexOf(c) < 0); if (add.length) this.flop({ op: 'set_device_pens', room: r.id, device: d.id, pens: this.dvOrder(now.pens.concat(add)) }, 'Choose the pens of ' + this.flDevThe(d)); else this.flBump();
    };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true); return true;
  },
  // a few words in black at a point of the map: beside the hand while pens are chosen, over a mark the pointer is on
  // (it lies over the map only for the moment, so the marks under it do not go for it: nmBars)
  dvTag(x, y, t) { return '<div aria-hidden="true" data-noreserve="1" style="position:absolute; left:' + Math.round(x) + 'px; top:' + Math.round(y) + 'px; transform:translate(-50%, -100%); pointer-events:none; z-index:8; background:#121815; color:#fff; border-radius:9px; padding:6px 10px; font-size:13px; font-weight:600; line-height:16px; white-space:nowrap">' + String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>'; },
  // a mark: pressed and dragged it moves (along a wall, in the room, or to other pens); just clicked it opens its card
  flDevDown(L, ev) {
    if (ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    const F = this.FL, r = this.flRoom(), rm = this.flRm();  if (!r || !rm || !L.devId || F.ed) return; this.flFinger(ev);
    this.dvHand = '';
    const id = L.devId, kind = L.devKind, x0 = ev.clientX, y0 = ev.clientY, n = (this.flDvN = (this.flDvN || 0) + 1), free = this.devServes(kind) !== 'pens', d0 = this.dvOf(id), nm = d0 ? this.flDevThe(d0) : 'the device'; let moved = false, last = '', full = true, cnt = 0;
    if (!free) { const d = this.dvOf(id), ps = this.Dv().room[r.id].pens, ks = [...new Set(ps.filter((p) => d && d.pens.indexOf(p.code) >= 0).map((p) => p.lane))], s = ks.length === 1 ? dvSpan(ps, d.pens, ks[0]) : null; full = !s || s.n === s.ps.length; cnt = s ? s.n : 0; }
    const mv = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      if (!moved) { moved = true; if (F.msgUndo) { F.msg = ''; F.msgUndo = false; } this.dvHand = id; F.pull = 'dev'; this.shield('grabbing'); this.stopOrbit(); this.tw = null; }
      if (!free) {
        const q = this.dvLaneAt(e); if (!q) return; const all = this.Dv().room[r.id].pens.filter((p) => p.lane === q.k && p.shape == null).sort((a, b) => a.v - b.v || a.u - b.u), ps = (full ? all : dvWindow(all, cnt, q.v)).map((p) => p.code), key = ps.join(); if (!ps.length || key === last) return; last = key;
        const d = this.dvOf(id); if (!d || (d.pens.length === ps.length && ps.every((c) => d.pens.indexOf(c) >= 0))) return;
        this.say('Move ' + nm, 'fl:dev:' + id + ':' + n); this.flRaw({ op: 'set_device_pens', room: r.id, device: id, pens: ps }); this.sync([r.id]); this.dirty = true; this.flBump(); return;
      }
      const spot = this.deviceSpotAt(e, rm, kind, (r.devices || []).find((x) => x.id === id)); if (!spot || spot.pens) return;
      const key = JSON.stringify(spot); if (key === last) return; last = key;
      this.say('Move ' + nm, 'fl:dev:' + id + ':' + n); this.flRaw(Object.assign({ op: 'move_device', room: r.id, device: id }, spot)); this.sync([r.id]); this.dirty = true;
    };
    const up = (e) => {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      this.dvHand = ''; if (!moved && e.type === 'pointercancel') return; if (moved) F.pull = ''; else this.dvMark(ev); this.unshield(); this.flLaneT = performance.now();
      if (!(F.pk && F.pk.k === 'dev' && F.pk.id === id)) this.flPick({ k: 'dev', id: id }); else this.flBump();
    };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
  },
  // the card of a device on pens is open: every lane it does not serve yet keeps its +, and each it serves has a tick when there is more than one (one lane stays at least)
  dvMore(rm, inView, onTag, dot, tick, out) {
    const F = this.FL, d = this.dvPicked(); F.dvPlus = 0; F.dvTick = 0; if (!d || F.add || F.pull || F.dvDraft || F.drag) return;
    const dv = this.Dv().room[this.flRoom().id], seat = this.dvSeatsOf(dv), on = new Set(dv.pens.filter((p) => d.pens.indexOf(p.code) >= 0).map((p) => p.lane)), ls = [...this.labels.values()], devs = dv.devices.map((x) => { const s = seat[x.id] || x, L = ls.find((q) => q.devId === x.id && q.roomId === rm.r.id && q.hm); return L ? { x: L.hm[0], y: L.hm[1] } : this.flScr(rm, s.u, s.v, 0.6); }), ltrs = ls.filter((L) => L.kind === 'lane' && L.vis && L.roomId === rm.r.id && L.w); // (where they are at home on the screen; and the letters, by which the lanes are held)
    const ends = [], done = [], bands = this.dvRects().map((q) => ({ k: q.k, p: this.flPoly(rm, q.u0, q.u1, q.v0, q.v1).map((c) => [c.x, c.y]) })); this.dvRects().forEach((q) => { const s = on.has(q.k) && dvSpan(dv.pens, d.pens, q.k); if (s) [[s.lo, -1], [s.hi, 1]].forEach((x) => { const p = s.ps[x[0]]; ends.push(this.flScr(rm, p.u, p.v + x[1] * p.sv / 2)); }); }); // (where the dots stand)
    this.dvRects().forEach((q) => {
      const has = on.has(q.k); if (has && on.size < 2) return; const s = dvSpan(dv.pens, has ? d.pens : dv.pens.map((p) => p.code), q.k); if (!s) return;
      // near the middle of its pens, clear of the marks of the devices and of the dots at the ends, and where it can be seen; the number of a pen gives way
      const a = this.flScr(rm, s.ps[s.lo].u, s.ps[s.lo].v), b = this.flScr(rm, s.ps[s.hi].u, s.ps[s.hi].v), len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(len / 8)), more = has ? 14 : 0; let best = null, cost = 1e9;
      const nx = len < 1 ? 1 : -(b.y - a.y) / len, ny = len < 1 ? 0 : (b.x - a.x) / len;
      for (const w of [0, 24, -24, 40, -40]) for (let i = -more; i <= n + more; i++) {
        const t = i / n, p = { x: a.x + (b.x - a.x) * t + nx * w, y: a.y + (b.y - a.y) * t + ny * w }, near = (o, r) => Math.hypot(o.x - p.x, o.y - p.y) < r; if ((i < 0 || i > n) && len < 1) continue;
        // (past the first pen stands the letter of the lane: rather past the last one)
        const c = Math.abs(t - 0.5) * len + (w ? 100 + Math.abs(w) + (bands.some((o) => o.k !== q.k && this.inPoly(o.p, p.x, p.y)) ? 600 : 0) : 0) + (i < 0 ? 60 : 0) + (onTag(p) ? 30 : 0) + (inView(p.x, p.y, 44, 44) ? 0 : 2000) + (devs.some((o) => Math.abs(o.x - p.x) < 44 && Math.abs(o.y - p.y) < 44) ? 400 : 0) + (ltrs.some((o) => Math.abs(o.sx - p.x) < o.w / 2 + 20 && Math.abs(o.sy - p.y) < o.h / 2 + 20) ? 300 : 0) + (has && ends.some((o) => near(o, 34)) ? 900 : 0) + (done.some((o) => near(o, 40)) ? 500 : 0); if (c < cost) { cost = c; best = p; }
      }
      if (!best) return; done.push(best); F[has ? 'dvTick' : 'dvPlus']++;
      const h = dot(best.x, best.y, 'data-lanemark="' + q.k + '" data-fl="dvlane:' + q.k + (has ? ':off' : '') + '"', (has ? 'Take lane ' + q.nm + ' off' : 'Add lane ' + q.nm).replace(/[&<"]/g, '')); out.push(has ? tick(h) : h);
    });
  },
  // the picked device: what it serves is lit, with a dot at both ends in each lane (a row across the room, or pens with others in between: lit only)
  dvDraw(rm, g, pts, inView, sv, out) {
    const F = this.FL, d = this.dvPicked(), w = F.dvDraft; F.dvDots = 0;
    if (w) { w.bands.forEach((ps) => { const bx = [Math.min.apply(null, ps.map((p) => p.u - p.su / 2)), Math.max.apply(null, ps.map((p) => p.u + p.su / 2)), Math.min.apply(null, ps.map((p) => p.v - p.sv / 2)), Math.max.apply(null, ps.map((p) => p.v + p.sv / 2))]; sv.push('<polygon points="' + pts(this.flPoly(rm, bx[0], bx[1], bx[2], bx[3])) + '" fill="rgba(46,125,87,.28)" stroke="#1F5D3E" stroke-width="2.5" stroke-linejoin="round"/>'); }); out.push(this.dvTag(w.x, w.y - 18, w.t)); return; }
    { const o = !F.add && !F.ed && !F.pull && !F.drag && F.dvOver && !(F.pk && F.pk.k === 'dev' && F.pk.id === F.dvOver) && this.dvOf(F.dvOver), L = o && [...this.labels.values()].find((x) => x.devId === o.id && x.roomId === rm.r.id); if (L && L.vis) out.push(this.dvTag(L.sx, [...this.labels.values()].some((x) => x !== L && x.kind === 'device' && x.vis && x.roomId === rm.r.id && Math.abs(x.sx - L.sx) < 90 && x.sy < L.sy - 4 && x.sy > L.sy - 62) ? L.sy + 50 : L.sy - 22, o.name + (o.serves === 'pens' ? (o.pens.length ? ' · ' + this.penRanges(o.pens) : '') : o.serves === 'spot' && /near pen/.test(o.where) ? ' · near ' + /pen (\S+)$/.exec(o.where)[1] : '') + (o.code ? ' · ' + o.code : ''))); }
    if (!d || F.ed || F.add) return; const r = this.flRoom(), pens = this.Dv().room[r.id].pens;
    this.flLiftY = 0.5 * Math.min(1, this.flDtK || 0);
    this.flRows(g).forEach((ln, k) => {
      const s = dvSpan(pens, d.pens, k); if (!s) return; const L = this.flLane(g, k), box = (ps) => [Math.min.apply(null, ps.map((p) => p.u - p.su / 2)), Math.max.apply(null, ps.map((p) => p.u + p.su / 2)), Math.min.apply(null, ps.map((p) => p.v - p.sv / 2)), Math.max.apply(null, ps.map((p) => p.v + p.sv / 2))];
      let a = -1; for (let i = s.lo; i <= s.hi + 1; i++) { const on = i <= s.hi && d.pens.indexOf(s.ps[i].code) >= 0; if (on && a < 0) a = i; if (!on && a >= 0) { const b = box(s.ps.slice(a, i)); sv.push('<polygon points="' + pts(this.flPoly(rm, b[0], b[1], b[2], b[3])) + '" fill="rgba(46,125,87,.2)" stroke="#1F5D3E" stroke-width="2.5" stroke-linejoin="round"/>'); a = -1; } }
      if (L.row || !s.whole || s.ps.length < 2) return;
      const at = (t, v) => this.flScr(rm, L.u0 + (L.u1 - L.u0) * t, v), v0 = s.ps[s.lo].v - s.ps[s.lo].sv / 2, v1 = s.ps[s.hi].v + s.ps[s.hi].sv / 2, a0 = at(0.5, v0), a1 = at(0.5, v1), near = Math.hypot(a0.x - a1.x, a0.y - a1.y) < 46;
      [['lo', v0, near ? 0.1 : 0.5], ['hi', v1, near ? 0.9 : 0.5]].forEach((q) => { const p = at(q[2], q[1]), p1 = at(q[2], q[1] + 100); if (!inView(p.x, p.y, 44, 44)) return; F.dvDots++; if (F.pull === 'dev:' + k + ':' + q[0]) out.push(this.dvTag(p.x, p.y - 24, dvCount(s.ps.slice(s.lo, s.hi + 1)))); out.push(this.flGripH('data-pull="dev:' + k + ':' + q[0] + '"', p, { x: p1.x - p.x, y: p1.y - p.y }, F.pull === 'dev:' + k + ':' + q[0], 'Drag to the ' + (q[0] === 'lo' ? 'first' : 'last') + ' pen it ' + (d.kind === 'camera' ? 'watches' : 'serves'))); });
    });
    this.flLiftY = 0;
  },
  dvStart(ev, q) {
    const F = this.FL, r = this.flRoom(), rm = this.flRm(), d = this.dvPicked(), k = +q.split(':')[1], lo = q.split(':')[2] === 'lo', s = d && dvSpan(this.Dv().room[r.id].pens, d.pens, k); if (!s) return;
    const L = this.flLane(this.flGeom(), k), T = this.T, p0 = s.ps[lo ? s.lo : s.hi], v0 = p0.v + (lo ? -1 : 1) * p0.sv / 2, um = (L.u0 + L.u1) / 2, a = this.flPt(rm, um, v0, 0.5).clone(), b = this.flPt(rm, um, v0 + 100, 0.5).clone(), bb = this.flEl.getBoundingClientRect(), rest = d.pens.filter((c) => !s.ps.some((p) => p.code === c)), key = 'fl:dvr:' + Date.now(); let last = lo ? s.lo : s.hi;
    this.flEdgePull(ev, (x) => { const p = this.flS(new T.Vector3(a.x + (b.x - a.x) * x, a.y, a.z + (b.z - a.z) * x)); return { x: p.x + bb.left, y: p.y + bb.top }; }, (x) => {
      const v = v0 + x * 100; let i = lo ? s.ps.findIndex((p) => p.v >= v) : s.ps.length - 1 - s.ps.slice().reverse().findIndex((p) => p.v <= v); if (lo && (i < 0 || i > s.hi)) i = s.hi; if (!lo && (i >= s.ps.length || i < s.lo)) i = s.lo; if (i === last) return; last = i; F.pull = q;
      this.flop({ op: 'set_device_pens', room: r.id, device: d.id, pens: rest.concat(s.ps.slice(lo ? i : s.lo, (lo ? s.hi : i) + 1).map((p) => p.code)) }, 'Choose the pens of ' + this.flDevThe(d), key); this.flBump();
    }, () => { F.pull = ''; this.flBump(); return true; });
  },
  // (which marks stay away at which step: flow.focus.js)
  // the places near by a mark may step to, as [px across, px down], its own first. It stays at its device: one on a wall goes a short way along that wall (or a step into the room), one on the pens of
  // a lane along those pens, a line along several lanes along its pens, one that hangs somewhere a step any way. null: past the walls, or past its pens
  dvWays(L, rm, cps) {
    const p = L.local, S = (x, z) => this.flS(this.wpos(rm, x, p.y, z).clone()), o = S(p.x, p.z), D = this.Dv().room[rm.id], d = (D.devices || []).find((q) => q.id === L.devId) || {}, P = [p.x - rm.X0, rm.Z0 - p.z], wall = d.at === 'wall'; let A = [0, 1], B = [1, 0];
    if (wall) { let b = null; cps.forEach((a, i) => { const c = cps[(i + 1) % cps.length], n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = [(c[0] - a[0]) / n, (c[1] - a[1]) / n], w = (P[0] - a[0]) * t[0] + (P[1] - a[1]) * t[1], q = Math.hypot(P[0] - a[0] - t[0] * Math.max(0, Math.min(n, w)), P[1] - a[1] - t[1] * Math.max(0, Math.min(n, w))); if (!b || q < b.q) b = { q: q, t: t }; }); A = b.t; B = [-A[1], A[0]]; if (!this.inPoly(cps, P[0] + B[0] * 0.2, P[1] + B[1] * 0.2)) B = [A[1], -A[0]]; }
    // (px a metre along each of the two ways)
    const px = (q) => { const e = S(p.x + q[0], p.z - q[1]); return [e.x - o.x, e.y - o.y]; }, a = px(A), b = px(B), la = Math.hypot(a[0], a[1]) || 1, lb = Math.hypot(b[0], b[1]) || 1, pens = d.serves === 'pens' ? D.pens.filter((q) => d.pens.indexOf(q.code) >= 0) : [], v0 = Math.min(...pens.map((q) => (q.v - q.sv / 2) / 100)), v1 = Math.max(...pens.map((q) => (q.v + q.sv / 2) / 100));
    const ok = (s, t) => { const u = P[0] + A[0] * s / la + B[0] * t / lb, v = P[1] + A[1] * s / la + B[1] * t / lb; if (pens.length && (v < v0 || v > v1)) return false; return this.inPoly(cps, u + (wall ? B[0] * 0.2 : 0), v + (wall ? B[1] * 0.2 : 0)); }, both = (l) => l.reduce((r, s) => r.concat([[s, 0], [-s, 0]]), []);
    const ways = wall ? both([16, 24, 32, 42]).concat([[0, 20], [18, 20], [-18, 20], [0, 32], [26, 28], [-26, 28]], both([52]), [[40, 20], [-40, 20], [52, 20], [-52, 20], [40, 32], [-40, 32]], both([66, 80])) : L.dvOn ? both([16, 24, 32, 42, 54]).concat([[0, 20], [0, -20]], both([76, 98, 124, 152, 182])) : pens.length ? [[16, 0], [-16, 0], [0, 16], [0, -16], [24, 0], [-24, 0], [0, 24], [0, -24]].concat(both([32, 42, 56, 76, 98, 124, 152, 182])) : [[16, 0], [-16, 0], [0, 16], [0, -16], [24, 0], [-24, 0], [0, 24], [0, -24], [32, 0], [-32, 0], [0, 32], [0, -32], [24, 24], [-24, 24], [24, -24], [-24, -24], [40, 0], [-40, 0], [0, 40], [0, -40]];
    // (more: places a step into the walkway, only for a mark that a dot of what is picked lies on: along the lane there may be no space between the dot and the next mark)
    const at = (w) => (ok(w[0], w[1]) ? [a[0] / la * w[0] + b[0] / lb * w[1], a[1] / la * w[0] + b[1] / lb * w[1]] : null), out = [[0, 0]].concat(ways.map(at)); out.n = out.length; const more = out.concat([[0, 36], [0, -36], [20, 36], [-20, 36], [20, -36], [-20, -36], [0, 48], [0, -48]].map(at)); more.n = out.n;
    // (and when there is none of those either: one on a wall a step out of it, any other all round where it hangs, always in the room. on: the places from there on lie over pens, they come last)
    const inn = (s, t, last) => { const u = P[0] + A[0] * s / la + B[0] * t / lb, v = P[1] + A[1] * s / la + B[1] * t / lb; return this.inPoly(cps, u, v) && D.pens.some((q) => Math.abs(q.u / 100 - u) < q.su / 200 + 0.15 && Math.abs(q.v / 100 - v) < q.sv / 200 + 0.15) === last; }, px2 = (s, t) => [a[0] / la * s + b[0] / lb * t, a[1] / la * s + b[1] / lb * t];
    if (wall) [0, 16, -16, 30, -30, 44, -44, 60, -60, 80, -80].forEach((s) => [-14, -22].forEach((t) => { more.push(this.inPoly(cps, P[0] + A[0] * s / la + B[0] * 0.2, P[1] + A[1] * s / la + B[1] * 0.2) ? px2(s, t) : null); }));
    [false, true].forEach((last) => { if (last) more.on = more.length; [30, 44, 60, 78, 96].forEach((d) => { for (let i = 0; i < 12; i++) { const s = Math.cos(i * Math.PI / 6) * d, t = Math.sin(i * Math.PI / 6) * d; more.push(inn(s, t, last) ? px2(s, t) : null); } }); }); return more;
  },
  // the marks of this room's devices, and its lane letters, step aside before anything is hidden: first along their lane, then across it
  // panel(rect): a card or a bar lies there. What lies on the floor for a while (under, but no panel) moves only the marks it covers, and they go back when it is gone (dvYield)
  dvAside(cands, rectOf, under, onDot, panel, pans, onSeen) {
    const u = this.ui(), rm = this.flRm && this.flRm(); if (u.view !== 'room' || !rm || !this.flowOn(u)) return;
    const a = this.flScr(rm, 0, 0), b = this.flScr(rm, 0, 100), n = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = (b.x - a.x) / n, y = (b.y - a.y) / n, own = (L) => L.vis && L.roomId === u.roomId, seen = (L) => { const q = rectOf(L), m = L.kind === 'lane' ? 0 : (q.r - q.l - 30) / 2; return { l: q.l + m, r: q.r - m, t: q.t + m, b: q.b - m }; };
    const ways = []; [16, 24, 32].forEach((s) => ways.push([-y * s, x * s], [y * s, -x * s], [x * s, y * s], [-x * s, -y * s])); [40, 56, 76, 114, 152].forEach((s) => ways.push([x * s, y * s], [-x * s, -y * s], [-y * s, x * s], [y * s, -x * s])); const lway = [18, 28, 40, 56].map((s) => [-x * s, -y * s]).concat(ways), busy = [], hit = (q, m) => busy.some((o) => q.l < o.r + 5 + m && q.r > o.l - 5 - m && q.t < o.b + 5 + m && q.b > o.t - 5 - m);
    // (with a lane across the room by the door: how far behind the first pen of the other lanes it ends. Their letters stay on this side of it. few: one small space or a few pens there keep none of them back, they stand past the wall then)
    const g = this.flGeom(), byDoor = (g.ends || []).filter((q) => q.at === 'door' && !q.empty), few = byDoor.length > 0 && byDoor.every((q) => q.len <= g.dW / 2), rowV = few ? -1 : Math.max(-1, ...byDoor.map((q) => q.v0 + q.depth)), free = rowV < 0 ? 1e9 : (g.v0 - rowV) * n / 100, back = (L) => { const ln = rowV >= 0 && L.kind === 'lane' && !L.isEnd && g.lanes[L.lane]; if (!ln || ln.inline) return -1e9; const e = this.flScr(rm, (ln.x0 + ln.x1) / 2, g.v0); return (e.x - L.sx) * x + (e.y - L.sy) * y; };
    // (the name of a space is long: it steps aside to where it hides no pens, if there is such a place)
    const long = (L) => !!L.text && L.text.length > 3, pens = !cands.some((L) => own(L) && L.kind === 'lane' && long(L)) ? [] : ((g) => this.flRows(g).map((ln) => (ln.empty ? null : this.flLane(g, ln.i))).filter((l) => l && l.runs.some((u) => !u.space)).map((l) => this.flBand(rm, g, l, l.s, l.end, 0).map((c) => [c.x, c.y])))(this.flGeom());
    const over = (L) => { const q = seen(L); return pens.some((b) => [0, 0.25, 0.5, 0.75, 1].some((k) => [q.t, q.b].some((v) => this.inPoly(b, q.l + (q.r - q.l) * k, v)))); };
    const cx = this.flScr(rm, 100, 0), cn = Math.hypot(cx.x - a.x, cx.y - a.y) || 1, beside = []; [44, 52, 60, 68, 78, 90, 104, 120].forEach((s) => [-s, s].forEach((t) => beside.push([(cx.x - a.x) / cn * t, (cx.y - a.y) / cn * t, 1])));
    // (and it stays at the space: first the free place nearest to it inside the walls)
    const ring = [], walls = !cands.some((L) => own(L) && L.kind === 'lane' && long(L)) ? [] : this.E.cornersOf(rm.r, g).map((c) => { const p = this.flScr(rm, c[0], c[1]); return [p.x, p.y]; }), inn = (q) => [[q.l, q.t], [q.r, q.t], [q.r, q.b], [q.l, q.b]].every((c) => this.inPoly(walls, c[0], c[1])); if (walls.length) for (let d = 14; d < 98; d += 6) for (let k = 0; k < 24; k++) ring.push([Math.cos(k * Math.PI / 12) * d, Math.sin(k * Math.PI / 12) * d, 1, 1]);
    // (nor on the numbers of the first pens: a hand's width away from them is enough)
    const nums = cands.filter((L) => own(L) && L.kind === 'pen' && L.pen && L.pen.shape == null && L.pen.jr === 0 && !L.pen.run && L.pen.end == null && L.w).map(rectOf), onNum = (q) => nums.some((o) => q.l < o.r + 6 && q.r > o.l - 6 && q.t < o.b + 6 && q.b > o.t - 6);
    const put = (L, on) => { const ox = L.sx, oy = L.sy; let ok = !hit(seen(L), 0) && !under(seen(L)); if (ok && L.isEnd && onNum(seen(L)) && ![6, 10, 14, 18].some((s) => { L.sx = ox - x * s; L.sy = oy - y * s; const q = seen(L); return !hit(q, 0) && !under(q) && !onNum(q); })) { L.sx = ox; L.sy = oy; } if (!ok && on(L)) for (const w of (long(L) ? ring.concat(L.isEnd ? beside : []).concat(lway.map((w) => [w[0], w[1], 1])) : []).concat(lway)) { L.sx = ox + w[0]; L.sy = oy + w[1]; if (back(L) > free) continue; if (!hit(seen(L), 0) && !under(seen(L)) && !(w[2] && over(L)) && (!w[3] || inn(seen(L)))) { ok = true; break; } } if (!ok) { L.sx = ox; L.sy = oy; } busy.push(seen(L)); return ok; };
    // the letters of the lanes that begin at one line: one row, before the first pens. When a mark lies on one of them the whole row takes a step: over the walkway, else onto its own first
    // pens, else over the wall; letters that touch step apart along the row. Then a lane across the room: its letter stays by its own pens
    const lts = cands.filter((L) => own(L) && L.kind === 'lane'), short = (L) => !!L.text && L.text.length < 4, row = lts.filter((L) => { const ln = !L.isEnd && g.lanes[L.lane]; return ln && !ln.inline && !(ln.voff > 0) && short(L); }), ends = lts.filter((L) => L.isEnd && short(L)), done = [];
    const calm = lts.map(seen); lts.forEach((L) => { L.ltOk = false; }); // (calm: where they stand without marks; ltOk: its place is found, vwLetters leaves it)
    if (row.length || ends.length) {
      const Q = this.flRows(g).map((ln, i) => ({ i: i, L: this.flLane(g, i) })).filter((q) => q.L && !q.L.ln.empty).map((q) => { const b = this.flBand(rm, g, q.L, q.L.s, q.L.end, 0); return { i: q.i, row: q.L.row, b: b.map((c) => [c.x, c.y]) }; });
      const box = (L, p) => { const q = rectOf(L); return { l: q.l + p[0] - L.sx, r: q.r + p[0] - L.sx, t: q.t + p[1] - L.sy, b: q.b + p[1] - L.sy }; }, on = (q, r) => { let c = 0; for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) if (this.inPoly(q.b, r.l + 4 + (r.r - r.l - 8) * i / 4, r.t + 4 + (r.b - r.t - 8) * k / 4)) c++; return c / 25; };
      const off = lts.map((L) => panel(seen(L))), bad = (L, p, w) => { if (off[lts.indexOf(L)]) return 0; const r = box(L, p); return (onSeen(r) || r.l < 4 || r.t < 4 || r.r > this.W - 4 || r.b > this.H - 4 ? 100 : under(r) ? 4 : 0) + (busy.some((o) => r.l < o.r + 7 && r.r > o.l - 7 && r.t < o.b + 4 && r.b > o.t - 4) ? 60 : 0) + Q.reduce((c, q) => { if (q.i === L.lane) return c; const k = on(q, r); return c + (q.row ? (k > 0.04) * 80 : (k > 0.27) * 24) + k; }, 0) + w[2]; };
      if (row.length) {
        const F = (L, s) => { const ln = g.lanes[L.lane], um = (ln.x0 + ln.x1) / 2, p = this.flScr(rm, um, g.v0), q = this.flScr(rm, um, g.v0 + s * 100 / n); return [q.x - p.x, q.y - p.y]; }, dist = (L) => { const ln = g.lanes[L.lane], e = this.flScr(rm, (ln.x0 + ln.x1) / 2, g.v0); return (e.x - L.sx) * x + (e.y - L.sy) * y; };
        // (clear of the first pen, over the wall if need be: where the lanes run across the letters covered the first two or three stalls)
        let s0 = 0; row.forEach((L) => { const ln = g.lanes[L.lane], at = dist(L); if (ln.empty) return; const e = this.flScr(rm, (ln.x0 + ln.x1) / 2, g.v0), p1 = cands.find((q) => q.kind === 'pen' && q.roomId === u.roomId && q.pen && q.pen.lane === L.lane && q.pen.shape == null && q.pen.jr === 0 && q.pen.run === 0), half = p1 && p1.sx != null ? Math.max(0, (p1.sx - e.x) * x + (p1.sy - e.y) * y) : 99, need = Math.min(free / 2, L.w / 2 * Math.abs(x) + L.h / 2 * Math.abs(y) + 2 + Math.max(0, Math.min(16, (p1 && p1.w || 30) / 2 * Math.abs(x) + 6 - half))); if (at > 0 && at < need) s0 = Math.max(s0, need - at); });
        // (a walkway by the door that they would cover from side to side is left free: they stand past the wall)
        const d0 = Math.max(...row.map(dist)), wall = g.v0 * n / 100, e0 = this.flScr(rm, 100, 0), cw = Math.hypot(e0.x - a.x, e0.y - a.y) || 1, nx = (a.y - e0.y) / cw, ny = (e0.x - a.x) / cw, hh = Math.max(...row.map((L) => L.w / 2 * Math.abs(nx) + L.h / 2 * Math.abs(ny))) / Math.max(0.2, Math.abs(nx * x + ny * y)), sl = Math.max(0.2, Math.abs(nx * x + ny * y)), up = nx * x + ny * y < 0 ? 1 : -1, w0 = this.flPt(rm, 0, 0).clone(), w1 = this.flPt(rm, 100, 0).clone(), hung = (L) => { const p = L.local && this.wpos(rm, L.local.x, L.local.y, L.local.z); return !!p && Math.abs((p.x - w0.x) * (w1.z - w0.z) - (p.z - w0.z) * (w1.x - w0.x)) / (Math.hypot(w1.x - w0.x, w1.z - w0.z) || 1) < 0.4; },
          // (what hangs on that wall has its place on it: they stand clear of its mark, which went onto the first pens for them)
          clear = Math.max(0, ...cands.filter((L) => own(L) && L.kind === 'device' && hung(L)).map((L) => (((L.sx - a.x) * nx + (L.sy - a.y) * ny) * up + 15 * (Math.abs(nx) + Math.abs(ny)) + 5.5) / sl)), past = rowV < 0 && wall > 8 && (few || 2 * hh + 14 > wall) ? wall + hh + Math.min(0.2 * n + 35, Math.max(0.2 * n + 9, clear)) : 0;
        const ways = [0, 18, 28, 40, 56, 72, 90, -18, -28, -40, -56, -72, -90, -110].concat(past ? [0, 16, 32, 48].map((a) => past + a - d0 - s0) : []).map((s) => { const k = d0 + s0 + s; return [-s0 - s, 0, (!s ? 0 : Math.abs(s) / 100) + (past && k < past - 1 && k > -hh ? 2 : 0) + (!s ? 0 : s < 0 ? (k < 12 ? 3 : 0) : k > free ? 50 : k > wall && !past ? 4 : 0)]; }).sort((p, q) => p[2] - q[2]);
        // (past the wall the arrow of a door stays to be seen between them: those on either side of it make way a little)
        const gates = past ? cands.filter((L) => own(L) && L.kind === 'door' && ((L.sx - a.x) * nx + (L.sy - a.y) * ny) * (nx * x + ny * y) < 0).map((L) => [L.sx + x * n, L.sy + y * n]) : [], along = (p, q) => (p[0] - q[0]) * ny - (p[1] - q[1]) * nx;
        const aside = (ps) => { gates.forEach((q) => { const by = [0, 0]; ps.forEach((p, i) => { const d = along(p, q), k = d < 0 ? 0 : 1; if (Math.abs((p[0] - q[0]) * nx + (p[1] - q[1]) * ny) < 28) by[k] = Math.max(by[k], row[i].w / 2 * Math.abs(ny) + row[i].h / 2 * Math.abs(nx) + 10 - Math.abs(d)); }); ps.forEach((p) => { const d = along(p, q) < 0 ? -Math.min(16, by[0]) : Math.min(16, by[1]); p[0] += ny * d; p[1] -= nx * d; }); }); return ps; };
        const its = (w) => row.map((L) => { const d = F(L, w[0]); return { x: L.sx + d[0], y: L.sy + d[1], w: L.w, h: L.h }; }), at = (w) => aside(dvSpread(its(w), row.length > 8 ? 14 : 60)); // (a hall with very many rows: vwLetters leaves some out instead)
        at(ways[0]).forEach((p, i) => { calm[lts.indexOf(row[i])] = box(row[i], p); }); dvRow(ways, at, (i, p, w) => bad(row[i], p, w)).forEach((p, i) => { row[i].sx = p[0]; row[i].sy = p[1]; row[i].ltOk = p[2]; done.push(row[i]); }); row.forEach((L) => busy.push(seen(L)));
      }
      ends.forEach((L) => { const R = this.flLane(g, L.lane), a = this.flSpot(rm, g, R, R.um, R.s), b = this.flSpot(rm, g, R, R.um, Math.max(R.end, R.s + 100)), m = Math.hypot(b.x - a.x, b.y - a.y) || 1, X = (b.x - a.x) / m, Y = (b.y - a.y) / m, p1 = cands.find((q) => q.kind === 'pen' && q.roomId === u.roomId && q.pen && q.pen.lane === L.lane && q.pen.shape == null && q.pen.jr === 0 && q.pen.run === 0);
        // (it keeps clear of the number of its first pen, over the wall if need be)
        let sh = 0; if (p1 && p1.w) { const k = (p1.sx - L.sx) * X + (p1.sy - L.sy) * Y, need = (L.w + p1.w) / 2 * Math.abs(X) + (L.h + p1.h) / 2 * Math.abs(Y) + 6; if (k > 0 && k < need) sh = Math.min(40, need - k); }
        const ways = [[-sh, 0, 0]].concat(...[0, -14, 14, -28, 28, -42, 42, -56, 56].map((a) => [0, -8, -14, 24, -24, 36, -36, 48, -48, 60, -60, 72, -72].map((c) => [a, c, 0.1 + Math.hypot(a, c) / 100]))).sort((a, b) => a[2] - b[2]), p = dvRow(ways, (w) => [[L.sx + X * w[0] + x * w[1], L.sy + Y * w[0] + y * w[1]]], (i, p, w) => bad(L, p, w) + (onNum(box(L, p)) ? 2 : 0)); L.sx = p[0][0]; L.sy = p[0][1]; L.ltOk = true; busy.push(seen(L)); done.push(L); });
    }
    lts.filter((L) => done.indexOf(L) < 0).forEach((L) => put(L, (q) => long(q) || onDot(seen(q))));
    // (a lane that begins beyond the edge of the map, under a bar or a card: its letter stands where the lane comes into sight)
    const flat = pans.filter((q) => q.b - q.t < 120), top = Math.max(0, ...flat.filter((q) => q.t < 40).map((q) => q.b)), low = Math.min(this.H, ...flat.filter((q) => q.b > this.H - 40).map((q) => q.t)), out = (q) => q.l < 4 || q.r > this.W - 4 || q.t < top + 2 || q.b > low - 2 || panel(q);
    lts.forEach((L) => {
      const z = seen(L), R = short(L) && this.flLane(g, L.lane); if (!out(z)) return; if (!R) { L.vis = L.sy > -30 && L.sy < this.H + 30; return; } L.vis = false; const i = busy.findIndex((q) => q.l === z.l && q.t === z.t); if (i >= 0) busy.splice(i, 1);
      for (let v = R.s; v <= Math.max(R.end, R.s + 100); v += 1200 / n) for (const c of [0, -0.3, 0.3]) { const p = this.flSpot(rm, g, R, R.um + (R.u1 - R.u0) * c, v); L.sx = p.x; L.sy = p.y; const q = seen(L); if (out(q) || under(q) || hit(q, 0)) continue; L.vis = L.ltOk = true; busy.push(q); calm[lts.indexOf(L)] = q; return; }
    });
    // (the picked one first, then those that hang at one spot, then those on pens of one lane: a line along several lanes can stand anywhere on them)
    const pk = this.FL && this.FL.pk && this.FL.pk.k === 'dev' ? this.FL.pk.id : '', first = (L) => (L.devId === pk ? 0 : L.dvOn ? 2 : this.devServes(L.devKind) === 'pens' ? 3 : 1);
    // (each remembers its place in this view of the room, also when one comes back to it; another view: it goes back towards its own place where there is space. While the pointer is down, whatever is
    // dragged, none looks for another. The one in the hand is under the hand, and where it is let go it is the one that gives way)
    const key = u.roomId + (u.plan ? ':plan' : ''), sig = this.pathCamSig(), k = key + '|' + sig, old = this.dvWas && this.dvWas.key === key ? this.dvWas : null, mem = this.dvHomes || (this.dvHomes = new Map()), still = !!(old && old.sig === sig) || mem.has(k), hold = !!(old && this.gdDown), hand = this.dvHand || '', cps = this.cornersOf(rm.r), more = (q, m) => (m ? { l: q.l - m, r: q.r + m, t: q.t - m, b: q.b + m } : q);
    // (of a dot only what is seen of it counts: a mark beside it can still be clicked)
    const fl = this.flEl, bb = fl && fl.getBoundingClientRect(), marks = [...(fl ? fl.querySelectorAll('[data-lanemark],[data-rsv]:not([data-panel])') : [])].map((el) => { const b = el.getBoundingClientRect(), m = el.hasAttribute('data-pull') || el.hasAttribute('data-gap') ? 6 : 0; return { l: b.left - bb.left + m, r: b.right - bb.left - m, t: b.top - bb.top + m, b: b.bottom - bb.top - m }; }), mark = (r) => marks.some((o) => r.l < o.r && r.r > o.l && r.t < o.b && r.b > o.t);
    const home = Object.assign({}, old && old.sig === sig ? old.home : mem.get(k) || (old ? old.home : {})), was = old ? old.at : {}, base = Object.assign({}, old ? old.base : {}); if (hand) { this.dvLast = hand; was[hand] = home[hand] = 0; }
    const on = (r) => calm.some((o) => r.l < o.r + 5 && r.r > o.l - 5 && r.t < o.b + 5 && r.b > o.t - 5), ms = cands.filter((L) => own(L) && L.kind === 'device').sort((p, q) => first(p) - first(q)).map((L) => {
      const ox = L.sx, oy = L.sy, r = seen(L), ways = this.dvWays(L, rm, cps), at = ways.map((w) => w && { l: r.l + w[0], r: r.r + w[0], t: r.t + w[1], b: r.b + w[1] }), p = L.local, b = base[L.devId];
      // (it hangs somewhere else now: what it remembers was for the other place)
      if (!hold && b && L.devId !== hand && (b[2] !== !!L.dvOn || Math.hypot(b[0] - p.x, b[1] - p.z) > 2.5)) { delete home[L.devId]; delete was[L.devId]; } if (!hold || !b) base[L.devId] = [p.x, p.z, !!L.dvOn];
      return { id: L.devId, L: L, ox: ox, oy: oy, ways: ways, pin: L.devId === pk, off: panel(at[home[L.devId]] || r), at: at, n: ways.n, on: ways.on };
    });
    ms.forEach((m) => { if (m.off) m.L.vis = false; }); // (a card lies over its place: it does not come out beside the card)
    const list = ms.filter((m) => !m.off), rank = (m) => (m.id === this.dvLast ? 9 : m.L.dvOn ? 2 : this.devServes(m.L.devKind) === 'pens' ? 3 : 1), at0 = dvSettle(list.slice().sort((p, q) => rank(p) - rank(q)), home, hold, (q, m) => on(more(q, m)) || panel(more(q, m)), still), to = dvYield(list, at0, was, hold, (q) => hit(q, 0) || panel(q) || mark(q));
    list.forEach((m) => { const L = m.L, i = to[m.id]; if (i == null) return; if (i < 0) { L.vis = false; return; } const w = m.ways[i] || (hold ? m.ways[0] : [0, 0]); L.sx = m.ox + w[0]; L.sy = m.oy + w[1]; L.dvPin = true; });
    list.forEach((m) => { const w = m.ways[at0[m.id]] || [0, 0]; m.L.hm = [m.ox + w[0], m.oy + w[1]]; }); Object.assign(home, at0); if (!this.tw && !hold) { mem.delete(k); mem.set(k, home); if (mem.size > 40) mem.delete(mem.keys().next().value); }
    this.dvWas = { key: key, sig: sig, home: home, base: base, at: Object.assign({}, was, to) };
  }
});
