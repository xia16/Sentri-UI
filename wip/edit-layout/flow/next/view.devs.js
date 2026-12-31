// view.devs.js: the devices of a room, and the card of one lane, in View. Pasted after view.pens.js by tools/r9_view_patch.cjs.
//  - The devices are the ones of the layout document. One that is added in Edit layout is here after Done, one that is deleted is gone, and both sides give the
//    same name and the same pens.
//  - A click on a lane's letter opens the lane: its pens and pigs, who needs a look, and each device that serves it with its reading of today.
//  - A line has one meter. When it serves other lanes too there is no reading for this lane, and the card says so. The line's total is never shown as the lane's.

// SAMPLE NUMBERS, to be replaced by the readings of the real devices. vdRead is the only place where a reading is made: from the device, its pens and who lives
// there, and always the same for the same ones. What it returns is all that the pages, the tiles and the lane's card show.
const VD_DAY = { litter: [17.5, 6], sow: [12.5, 2.6], sows: [12.5, 2.6], dry: [13, 2.8], sick: [10, 1.8], boar: [12, 2.9], gilts: [10, 2.5], weaners: [2, 0.6], growers: [4.5, 1.6], finishers: [7.5, 2.4] };
const VD_KG = { litter: 230, sow: 215, sows: 215, dry: 240, sick: 205, boar: 290, gilts: 128, weaners: 11.2, growers: 46, finishers: 86 };
// two of them have something wrong, so that one can see what that looks like
const VD_WRONG = { 'g2-feed': { stopped: true }, 'g2-nh3': { ppm: 9.4 } };
const vdHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
const vdNum = (n) => (n > 0 && n < 20 ? String(Math.round(n * 10) / 10) : Math.round(n).toLocaleString('en-GB'));
// a pen goes by the code it had at first, so that a new letter for its lane changes nothing in it. Pure.
const vdPenKey = (cells, c) => (cells[c] && cells[c].was) || c;
// how strong the heat lamp over a pen is, in percent, 0 when it is off. own: what was set by hand for its pens. Pure.
const vdLamp = (own, cells, c) => { const k = vdPenKey(cells, c); return own[k] != null ? own[k] : cells[c] && /litter|weaners|sick/.test(cells[c].kind || '') ? 75 : 0; };
// a device ({ id, kind, pens }), the herd of its room (by pen code) and the room's id. Pure.
function vdRead(d, cells, room) {
  const live = (d.pens || []).filter((c) => cells[c] && cells[c].kind), h = vdHash(room + ':' + d.id), bad = VD_WRONG[d.id] || {}, step = (lo, n, by) => Math.round((lo + (h % n) * by) * 10) / 10;
  const day = (k) => live.reduce((a, c) => a + pigsIn(cells[c]) * (VD_DAY[cells[c].kind] || VD_DAY.sow)[k] * (0.92 + (vdHash(room + vdPenKey(cells, c) + k) % 17) / 100), 0), R = { pens: (d.pens || []).length, live: live.length };
  if (d.kind === 'water') { const l = day(0); return Object.assign(R, { n: l, text: vdNum(l) + ' l' }); }
  if (d.kind === 'feeder') { const kg = day(1) * (bad.stopped ? 0.5 : 1); return Object.assign(R, { n: kg, amount: vdNum(kg) + ' kg', stopped: !!bad.stopped, text: bad.stopped ? 'Stopped' : vdNum(kg) + ' kg' }); }
  // (what was set by hand on this device comes first: d.set)
  const set = d.set || {};
  if (d.kind === 'heat') {
    const own = set.pens || {}, lv = (d.pens || []).map((c) => vdLamp(own, cells, c)).filter((x) => x > 0), on = lv.length, off = (d.pens || []).filter((c) => !(vdLamp(own, cells, c) > 0)), most = lv.find((x) => lv.filter((y) => y === x).length * 2 > on) || 0;
    return Object.assign(R, { on: on, most: most, off: off, text: on + ' of ' + R.pens + ' on' });
  }
  if (d.kind === 'temp') { const t = step(21.2, 17, 0.1), hum = 56 + h % 9; return Object.assign(R, { t: t, hum: hum, text: t + ' °C, ' + hum + ' %' }); }
  if (d.kind === 'nh3') { const p = bad.ppm || step(5.2, 19, 0.1); return Object.assign(R, { ppm: p, high: p > 8, text: p + ' ppm' }); }
  if (d.kind === 'scale') { const n = live.reduce((a, c) => a + pigsIn(cells[c]), 0), kg = n ? live.reduce((a, c) => a + pigsIn(cells[c]) * ((d.kg && d.kg(c)) || VD_KG[cells[c].kind] || 200), 0) / n : 0; return Object.assign(R, { pigs: n, n: kg, text: n ? (kg < 100 ? Math.round(kg * 10) / 10 : vdNum(kg)) + ' kg' : 'No pigs' }); }
  return Object.assign(R, { text: { climate: 'Auto, 22 °C', fan: set.mode === 'auto' ? 'Auto' : (set.fan == null ? 60 : set.fan) + ' %', camera: 'Live', floor: set.ran ? 'Running' : 'Ran 10:00' }[d.kind] || 'On' });
}
// what a device says about one lane. pens: the codes of the lane, laneOf: a code's lane. One lamp or one camera is for its own pens; a line has one meter for all.
// { pens: its pens in this lane, others: the other lanes it serves, metered }. null: it does not serve the lane. Pure.
function vdLane(d, pens, laneOf) {
  const mine = (d.pens || []).filter((c) => pens.indexOf(c) >= 0); if (!mine.length) return null;
  const others = []; d.pens.forEach((c) => { const l = laneOf(c); if (pens.indexOf(c) < 0 && others.indexOf(l) < 0) others.push(l); });
  return { pens: mine, others: others, metered: /^(water|feeder|scale)$/.test(d.kind) };
}
// 'lane B', 'lanes B, C and D' (a row across the room is a lane too, as in Edit layout). Pure.
function vdPlaces(names) {
  const n = names.length; return !n ? '' : n < 2 ? 'lane ' + names[0] : 'lanes ' + names.slice(0, -1).join(', ') + ' and ' + names[n - 1];
}
// the same for a tile, which is narrow: 'Lane B', 'Lanes A, B', 'Lanes C–E'. all: every name of the room, in its order. Pure.
function vdShort(names, all) {
  const k = names.map((x) => all.indexOf(x)), run = names.length > 2 && k.every((x, i) => !i || x === k[i - 1] + 1);
  return !names.length ? '' : 'Lane' + (names.length > 1 ? 's ' : ' ') + (run ? names[0] + '–' + names[names.length - 1] : names.join(', '));
}
// the order of a list of devices: the room's air, the cameras, then what serves pens, and of one kind by lane
const VD_ORDER = ['climate', 'fan', 'temp', 'nh3', 'camera', 'feeder', 'water', 'heat', 'floor', 'scale'];
// the kinds of device in some rooms ([{ id, name, tiles }], the tiles as vdTiles gives them), in the order of a room's list: how many of each, and which rooms have it. Pure.
function vdKindsOf(rooms) {
  const by = {}, at = (k) => (k === 'hum' ? VD_ORDER.indexOf('temp') + 0.5 : VD_ORDER.indexOf(k));
  rooms.forEach((r) => r.tiles.forEach((x) => { const g = by[x.k] = by[x.k] || { k: x.k, name: x.kn, ic: x.ic, pens: !!x.pens, n: 0, stopped: 0, high: 0, rooms: [] }; let q = g.rooms[g.rooms.length - 1]; if (!q || q.id !== r.id) { q = { id: r.id, name: r.name, n: 0, stopped: 0, high: 0 }; g.rooms.push(q); } [g, q].forEach((y) => { y.n++; y.stopped += x.fault ? 1 : 0; y.high += x.warn ? 1 : 0; }); }));
  return Object.keys(by).map((k) => by[k]).sort((a, b) => at(a.k) - at(b.k));
}
// what the tile of a kind says: how many and where, no number twice; and when some of them have stopped or are high, that first. all: how many rooms there are. Pure.
function vdKindSay(g, all) {
  const m = g.rooms.length, one = m === 1, at = one ? g.rooms[0].name : m === all ? 'In all rooms' : 'In ' + m + ' rooms', bad = g.stopped ? g.stopped + ' stopped' : g.high ? g.high + ' high' : '', n = g.n === m ? '' : String(g.n);
  if (bad) return { fault: !!g.stopped, warn: !g.stopped, state: bad, at: n ? n + ' in ' + (one ? at : at.slice(3)) : at };
  return { state: n || (one ? '1' : at), at: n || one ? at : '' };
}
// 'both rooms', 'all 11 rooms', '8 of 11 rooms'. Pure.
const vdOfRooms = (m, all) => (all === 1 ? '1 room' : m < all ? m + ' of ' + all + ' rooms' : all === 2 ? 'both rooms' : 'all ' + all + ' rooms');
// where the mark of a line stands on the piece that joins its branches: t from 0 to 1 along it. The free place nearest its middle; where there is none (a small room seen from far away), nearest its middle
// among the places that lie on nothing but letters, for those can step aside. at(t): its rectangle on the screen, null where it can not be seen; letters, rest: the rectangles of the lane letters and of the
// other signs; was: where it stood a moment ago, it stays there while that is about as good, so that it does not go to and fro while the map is turned. Gives { t, free } or null. Pure.
function vdBarAt(at, letters, rest, was) {
  const hits = (r, l) => l.filter((q) => r.l < q.r + 7 && r.r > q.l - 7 && r.t < q.b + 4 && r.b > q.t - 4).length, cost = (t) => { const r = at(t); return r && { t: t, free: !hits(r, letters) && !hits(r, rest), c: hits(r, rest) * 100 + (hits(r, letters) ? 10 : 0) + Math.abs(t - 0.5) }; }; let b = null;
  for (let i = 0; i <= 40; i++) { const q = cost(i / 40); if (q && (!b || q.c < b.c - 1e-9)) b = q; }
  const w = b && was != null && cost(was); if (w && w.c < b.c + 0.12) b = w; return b && { t: b.t, free: b.free };
}
Object.assign(Component.prototype, {
  // ---------- the mark of a line on the map ----------
  // It stands on the line: with one branch beside the middle of its pens, with several on the piece that joins them (in one of the branches it read as the line of that lane, with the others hung on).
  // Edit layout draws no line and has places of its own (flow.devs.js)
  vdLines(u, fn) {
    if (u.view !== 'room' || !this.IP || !this.ovOn(u)) return; const D = this.Dv().room[u.roomId], by = {}; if (!D) return; D.devices.forEach((d) => { if (d.route) by[d.id] = d; });
    this.labels.forEach((L) => { if (L.kind === 'device' && L.roomId === u.roomId && L.rm && !L.rm.dead && by[L.devId]) fn(L, by[L.devId]); });
  },
  vdPos(L, u, v) { return L.pos.set(L.rm.X0 + u * 0.01, this.Y.YF + 0.05, L.rm.Z0 - v * 0.01).applyMatrix4(L.rm.g.matrixWorld); },
  vdStand(u) { this.vdLines(u, (L, d) => { const b = d.route.bar; if (b) this.vdPos(L, (b[0] + b[1]) / 2, b[2]); else this.vdPos(L, d.u, d.v); }); },
  // (after the letters have their places on the screen. No part of the joining piece in sight: it stands in the branch with the most pens)
  vdLineMark(cands, rectOf, under, proj, W, H, u) {
    this.vdLines(u, (L, d) => {
      const b = d.route.bar; if (!b || !L.want) return; if (cands.indexOf(L) < 0) cands.push(L); if (!L.w) L.w = L.h = 30; const seen = (r) => r.l > 2 && r.t > 2 && r.r < W - 2 && r.b < H - 2 && !under(r);
      const at = (t) => { const q = proj(this.vdPos(L, b[0] + (b[1] - b[0]) * t, b[2])); L.sx = q.x; L.sy = q.y; const r = rectOf(L); return q.ok && seen(r) ? r : null; };
      const of = (k) => cands.filter((x) => x !== L && x.vis && k.indexOf(x.kind) >= 0), ls = of(['lane']), q = vdBarAt(at, ls.map(rectOf), of(['door', 'flag', 'device']).map(rectOf), L.vdT); L.vdT = q ? q.t : null; L.vis = true;
      if (!q) { const p = proj(this.vdPos(L, d.u, d.v)); L.sx = p.x; L.sy = p.y; L.vis = p.ok && seen(rectOf(L)); return; } const me = at(q.t); if (q.free) return;
      // (no free place on it: a letter that lies there goes a little nearer to the wall)
      const m = b[0] + (b[1] - b[0]) * q.t, p0 = proj(this.vdPos(L, m, b[2])), p1 = proj(this.vdPos(L, m, b[2] + b[3] * 100)), n = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, hit = (r) => r.l < me.r + 7 && r.r > me.l - 7 && r.t < me.b + 4 && r.b > me.t - 4;
      ls.forEach((x) => { for (let i = 0; i < 12 && hit(rectOf(x)); i++) { x.sx += (p1.x - p0.x) / n * 4; x.sy += (p1.y - p0.y) / n * 4; } }); this.vdPos(L, m, b[2]);
    });
  },
  // ---------- the devices ----------
  // each with those of its pens that are there, and its number among the room's own of that kind
  vdAll(rid) {
    const D = this.Dv().room[rid], n = {}; if (!D) return []; const has = new Set(D.pens.concat(D.drawn || []).map((p) => p.code));
    /* (one whose pens are all gone is not shown: the layout keeps it, and it is back with its lane) */ const l = D.devices.filter((d) => !(d.serves === 'pens' && d.pens.length && !d.pens.some((c) => has.has(c)))).map((d) => { n[d.kind] = (n[d.kind] || 0) + 1; return Object.assign({}, d, { pens: d.pens.filter((c) => has.has(c)), nth: n[d.kind] - 1, set: this.vdWas(rid, d.id), kg: (c) => (pigKind(this.vdCells(rid)[c]).cls === 'weaner' ? this.gpAbout({ roomId: rid, code: c }).w : 0) }); }); l.forEach((d) => { d.of = n[d.kind]; }); return l;
  },
  // what was set by hand on a device, kept with that device: { fan, mode }, { ran } or { pens: { A1: 75 } }. The fan's speed that is not applied yet is fanD, for the open page only
  vdKey() { return this.ui().roomId + ':' + (this.ovS().dev || '').slice(3); },
  vdWas(rid, id) { return (this.ovS().devSet || {})[rid + ':' + id]; },
  vdSet(key, v) { const O = this.ovS(); O.devSet = Object.assign({}, O.devSet, { [key]: Object.assign({}, (O.devSet || {})[key], v) }); },
  vdFan() { const O = this.ovS(), key = this.vdKey(), set = (O.devSet || {})[key], q = O.fanD && O.fanD.key === key ? O.fanD : null, a = q || set || {}; return { fan: a.fan == null ? 60 : a.fan, mode: a.mode || 'manual', saved: !q && !!set, mine: !!set }; },
  // the pens of a room whose heat lamp is off (a pen that no heat lamp of the room serves is not among them)
  vdDark(rid) { const on = new Set(), all = new Set(), cells = this.vdCells(rid); this.vdAll(rid).filter((d) => d.kind === 'heat').forEach((d) => d.pens.forEach((c) => { all.add(c); if (vdLamp((d.set || {}).pens || {}, cells, c) > 0) on.add(c); })); on.forEach((c) => all.delete(c)); return all; },
  vdCells(rid) { return (this.IP && this.IP.cell[rid]) || {}; },
  vdIcon(kind) { const I = OVH.I; return { climate: I.chip, fan: I.fan, temp: I.temp, nh3: I.air, feeder: I.feeder, water: I.water, heat: I.lamp, camera: I.cam, floor: I.floor }[kind] || this.devPaths()[kind] || I.chip; },
  // where it is, in the words of Edit layout, and the code on its label
  vdWhere(d) { const w = d.kind === 'camera' ? d.where.replace(/^Serves/, 'Watches') : d.where.replace(/^Serves the room · /, ''); const t = w.charAt(0).toLowerCase() + w.slice(1); return (this.flEnter ? this.flEnter(t) : t) + (d.code ? ' · ' + d.code : ''); }, // (the room may lie turned on the screen: left and right are those of who comes in by the main door)
  // the lanes of some pens, by name
  vdLaneOf(r) { const D = this.Dv().room[r.id], nm = this.E.rowNames(r), by = {}; D.pens.concat(D.drawn || []).forEach((p) => { const i = p.end == null ? p.lane : r.lanes.length + p.end; by[p.code] = i == null ? '' : nm[i]; }); return (c) => by[c] || ''; },
  vdLanes(r, codes, short) { const of = this.vdLaneOf(r), on = new Set(codes.map(of)), all = this.E.rowNames(r).filter((x, i, a) => a.indexOf(x) === i).sort(this.E.byLetter), l = all.filter((x) => on.has(x)); return short ? vdShort(l, all) : vdPlaces(l); },
  // these pens are only a part of their lanes; and their name then: C1–C12, or how many they are when that is long
  vdPart(r, codes) { const of = this.vdLaneOf(r), on = new Set(codes.map(of)); return !!codes.length && this.Dv().room[r.id].pens.some((p) => on.has(of(p.code)) && codes.indexOf(p.code) < 0); },
  vdOf(r, codes, short) { if (!this.vdPart(r, codes)) return this.vdLanes(r, codes, short); const s = this.penRanges(codes); return s.length > (short ? 14 : 24) ? codes.length + ' pens' : s; },
  // the tiles of the Devices card; for one pen, only what serves it
  vdTiles(r, pen) {
    const cells = this.vdCells(r.id), l = [];
    this.vdAll(r.id).filter((d) => !pen || d.pens.indexOf(pen) >= 0).sort((a, b) => VD_ORDER.indexOf(a.kind) - VD_ORDER.indexOf(b.kind) || a.nth - b.nth).forEach((d) => {
      const R = vdRead(d, cells, r.id), x = { a: 'dv:' + d.id, k: d.kind, kn: this.flDevName(d.kind), ic: this.vdIcon(d.kind), name: d.name, state: R.text, fault: R.stopped, pens: d.serves === 'pens' && d.kind !== 'camera' };
      if (d.kind === 'temp') { const no = d.name.slice(x.kn.length); l.push(Object.assign({}, x, { name: 'Temp' + no, kn: 'Temp', state: R.t + ' °C' }), Object.assign({}, x, { k: 'hum', name: 'Humidity' + no, kn: 'Humidity', ic: OVH.I.drop, state: R.hum + ' %' })); return; }
      if (d.kind === 'climate' && d.of > 1 && d.name.indexOf(x.kn) === 0) x.name = 'Climate' + d.name.slice(x.kn.length); // (Climate controller 2 takes three lines of a tile)
      if (R.high) { x.warn = true; x.at = 'High'; }
      if (x.pens) x.at = this.vdOf(r, d.pens, true) || 'No pens yet';
      if (d.kind === 'camera' && d.of > 1) x.at = this.vdEnd(r, d);
      l.push(x);
    }); return l;
  },
  // which end of the room a camera watches: the pens are counted from the door. One that watches whole lanes is told by their letters, like a feed line
  vdEnd(r, d) {
    if (d.pens.length && !this.vdPart(r, d.pens)) return this.vdLanes(r, d.pens, true);
    const n = (l) => l.map((c) => +(/\d+$/.exec(c) || [0])[0]), all = n(this.Dv().room[r.id].pens.map((p) => p.code)), mid = n(d.pens).reduce((a, b) => a + b, 0) / (d.pens.length || 1) / Math.max(1, ...all); return !d.pens.length ? '' : mid < 0.4 ? 'Door end' : mid > 0.62 ? 'Far end' : 'Middle';
  },
  // ---------- the devices of the farm, a zone or a section ----------
  // (asked for several times in one redraw, and a farm can have 150 rooms: the answer is kept until the layout changes)
  vdKindsIn(rooms) { const d = this.Dv(), k = rooms.map((r) => r.id).join('|'), c = this.vdKc; if (c && c.d === d && c.k === k) return c.v; this.vdKc = { d: d, k: k, v: vdKindsOf(rooms.map((r) => ({ id: r.id, name: r.name, tiles: this.vdTiles(r) }))) }; return this.vdKc.v; },
  // the tiles of a room again, one for each kind: how many there are, and in how many rooms. A kind that was picked is O.kd
  vdKindTiles(rooms) {
    return this.vdKindsIn(rooms).map((g) => Object.assign({ a: 'kd:' + g.k, ic: g.ic, name: g.name, pens: g.pens }, vdKindSay(g, rooms.length)));
  },
  vdKindOn() { const O = this.ovS(); return O.panel === 'devices' && !!O.kd && this.ui().view === 'farm' && this.ovOn(); },
  // the rooms of the picked kind, one row each; a click opens the room
  vdKindPage(O, u) {
    if (!O.kd) return null; const H = OVH, K = H.K, P = this.ovPlace(u), g = this.vdKindsIn(P.rooms).find((x) => x.k === O.kd); if (!g) return null; const N = P.rooms.length, many = g.rooms.some((r) => r.n > 1);
    return H.head(g.name, P.name.replace(/ (\S{1,3})$/, '\u00a0$1') + ' · ' + vdOfRooms(g.rooms.length, N).replace(/ /g, '\u00a0'), 'devback', { close: 'popclose' }) + '<div style="height: 16px;"></div>' + H.card(g.rooms.map((r, i) => H.row(H.t(r.name, { fontWeight: 500, whiteSpace: 'normal' }), (r.stopped ? H.t('Stopped', { color: K.red, fontWeight: 500 }) : r.high ? H.t('High', { color: K.amber, fontWeight: 500 }) : '') + (many ? H.t(String(r.n), { fontWeight: 600 }) : ''), !i, 'kdroom:' + r.id)).join(''), { pad: '0 16px' });
  },
  // these rooms are marked on the map as long as their list is open
  vdKindMark() {
    const O = this.ovS(), g = this.vdKindOn() && this.vdKindsIn(this.ovPlace(this.ui()).rooms).find((x) => x.k === O.kd), l = g ? g.rooms.map((r) => r.id) : [], key = l.join('|');
    if (key === (this.vdKk || '')) return; this.vdKk = key; this.vdKr = new Set(l); (this.rooms || []).forEach((rm) => this.updateSelRoom(rm)); this.dirty = true;
  },
  // into a room of the list: its devices are open, and the one that was looked for is marked when it is the only one of its kind. One level up is the list again
  vdKindIn(rid) { const kind = this.ovS().kd === 'hum' ? 'temp' : this.ovS().kd, l = this.vdAll(rid).filter((d) => d.kind === kind); this.goRoom(rid); this.ovSet({ dev: '', hist: [], devShow: l.length === 1 && kind !== 'camera' ? l[0].id : '', pop: '' }); },
  vdKindRoom(rid) { return !!this.vdKk && this.vdKr.has(rid) && this.vdKindOn(); },
  // ---------- a device's own page ----------
  vdPage(O, E) {
    const id = /^dv:(.*)$/.exec(O.dev || ''), r = E.roomId && this.roomById(E.roomId), d = id && r && this.vdAll(r.id).find((x) => x.id === id[1]); if (!d) return null;
    const H = OVH, K = H.K, R = vdRead(d, this.vdCells(r.id), r.id), sub = r.name + ' · ' + this.vdWhere(d), n = (k) => k + (k === 1 ? ' pen' : ' pens');
    const page = (body) => H.head(d.name, sub, 'devback', { close: 'popclose' }).replace('white-space: nowrap', 'white-space: normal') + body, gap = '<div style="height: 8px;"></div>', first = (h) => '<div style="margin-top: 16px;">' + h + '</div>';
    const trend = (kind, now) => H.card(this.ovTrend(kind, now).replace('padding: 6px 14px 10px;', 'padding: 0;'), { pad: '14px 16px' });
    const facts = (rows) => H.card(rows.map((q, i) => H.row(H.mu(q[0], { fontSize: '14px' }), H.t(q[1], Object.assign({ fontWeight: 600 }, q[2] || {})), !i)).join(''), { pad: '0 16px' });
    const big = (v, s) => first(H.card('<div style="' + H.st({ display: 'flex', alignItems: 'baseline', gap: '8px' }) + '">' + H.t(v, { fontSize: '22px', fontWeight: 600 }) + H.mu(s) + '</div>', { pad: '14px 16px' }));
    if (d.kind === 'temp') return page(first(trend('temp', R.t)) + gap + trend('hum', R.hum));
    if (d.kind === 'nh3') return page(first(trend('nh3', R.ppm)) + H.sec('This sensor') + facts([['Limit', '8 ppm']].concat(R.high ? [['Above it for', '2 h', { color: K.amber }]] : [], [['Reading every', '5 min']])));
    // (the room's own sensor says how warm it is, so that no two cards of a room disagree)
    const air = d.kind === 'climate' && vdRead(this.vdAll(r.id).find((x) => x.kind === 'temp') || Object.assign({}, d, { kind: 'temp' }), {}, r.id);
    if (d.kind === 'climate') return page(H.sec('Now', '', 18) + '<div style="' + H.st({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }) + '">' + H.kpi('Set to', '22', '°C', '', 'Auto') + H.kpi('Room', String(air.t), '°C', '', 'in range') + '</div>' + gap + trend('temp', air.t) + gap + trend('hum', air.hum));
    if (d.kind === 'fan') { const q = this.vdFan(); return OVP2.fan(Object.assign({}, E, { name: d.name, where: this.vdWhere(d), fan: q.fan, fanMode: q.mode, fanSaved: q.saved, fanMine: q.mine })); }
    if (d.kind === 'heat') return OVP2.lamps(Object.assign({}, E, { name: d.name, of: R.pens, on: R.on, most: R.most, off: R.on && R.off.length < 9 ? this.penRanges(R.off) : '', where: this.vdWhere(d) }));
    const set = d.set || {};
    if (d.id === 'g2-floor') return OVP2.floor(Object.assign({}, E, { name: d.name, fmode: set.fmode || E.fmode, ranNow: !!set.ran, where: this.vdWhere(d), part: this.vdPart(r, d.pens) && n(R.pens) }));
    if (d.kind === 'floor') { const hand = set.fmode === 'manual', run = set.ran ? 'Running' : hand ? 'Idle' : 'Auto', btn = (l, a, o) => H.wbtn('', l, a, o); return page(first(H.seg(['Auto', 'Manual'], hand ? 1 : 0, 'fmode')) + big(run, set.ran ? '12 min' : 'ran at 10:00') +
      (R.pens && (hand || !set.ran) ? '<div style="' + H.st({ display: 'flex', gap: '8px', marginTop: '12px' }) + '">' + (hand ? btn('Pick pens', 'pick:floor') + btn(this.vdPart(r, d.pens) ? 'Run ' + n(R.pens) : 'Run the lane', 'floorrun', { dark: true, flex: 1.3 }) : btn('Run once now', 'floorrun')) + '</div>' : '') + H.sec('Today') + facts([['Last run', set.ran ? 'Now' : '10:00'], ['Pens served', String(R.pens)]])); }
    if (d.kind === 'feeder') return page((R.stopped ? first(H.card('<div style="' + H.st({ display: 'flex', alignItems: 'center', gap: '10px' }) + '">' + H.dot(K.red, 10) + H.t('Stopped', { fontSize: '17px', fontWeight: 600, color: K.red }) + '<span style="margin-left: auto;">' + H.mu('since 09:40') + '</span></div><div style="margin-top: 6px;">' + H.mu('Motor fault · the 10:00 feed did not run', { whiteSpace: 'normal' }) + '</div>', { pad: '14px 16px' })) : big(R.amount, 'fed today')) +
      H.sec('Feeds today', R.stopped ? H.mu(R.amount) : '') + facts(R.live ? [['06:00', 'Ran · ' + n(R.live)], R.stopped ? ['10:00', 'Missed', { color: K.red }] : ['10:00', 'Ran · ' + n(R.live)], ['14:00', 'Next']] : [['Pens with pigs', '0']]));
    if (d.kind === 'water') return page(big(R.text, 'used today') + H.sec('This line') + facts([['Pens served', String(R.pens)], ['Pens with pigs', String(R.live)], ['Flow', '1.6 l/min a pen']]));
    if (d.kind === 'scale') return page(big(R.text, R.pigs ? 'a pig on average' : '') + H.sec('Today') + facts((R.pigs ? [['Pigs weighed', String(R.pigs)]] : []).concat([['Pens served', String(R.pens)]])));
    if (d.kind === 'camera') return page('<div data-camslot="1" style="' + H.st({ marginTop: '16px', aspectRatio: '16 / 9', borderRadius: '14px', background: '#0E1411' }) + '"></div>' + H.sec('This camera') + facts([['Recording', 'Always'], ['Kept for', '14 days']]));
    return page(big(R.text, ''));
  },
  vdOpen(id) {
    const O = this.ovS(), u = this.ui(), d = u.view === 'room' && this.vdAll(u.roomId).find((x) => x.id === id); if (!d) return; const cam = d.kind === 'camera';
    if (!cam && u.icam) { this.put({ icam: null }); this.syncCamVis(); }
    this.ovSet({ fanD: null, panel: 'devices', dev: 'dv:' + id, devShow: cam ? '' : id, pop: '' }); if (cam) { this.put({ icam: { kind: 'room', i: d.nth } }); this.syncCamVis(); this.reframe(600); this.vdKeep(); } else this.vlShow(u.roomId, d.serves === 'pens' ? d.pens : null);
  },
  // the picture of an open camera lies in its place in the panel. Its own x goes back to the list, its arrows go to the next camera's page
  vdVideo(r) {
    const O = this.ovS(), q = O.panel === 'devices' && this.ovBody && this.ovBody.querySelector('[data-camslot]'); if (!q || !r.vidStyle || !this.ovOn()) return; const a = q.getBoundingClientRect(), b = this.ovEl.getBoundingClientRect(), u = this.ui();
    r.vidStyle = r.vidStyle.replace(/right: 16px; bottom: [^;]+;/, 'right: ' + Math.round(b.right - a.right) + 'px; top: ' + Math.round(a.top - b.top) + 'px;').replace('width: 360px;', 'width: ' + Math.round(a.width) + 'px;').replace('z-index: 4;', 'z-index: 31;').replace(/animation: [^;]+;?/, '');
    const cams = this.vdAll(u.roomId).filter((d) => d.kind === 'camera'), go = (k) => () => { const n = cams.length, i = u.icam ? u.icam.i || 0 : 0; if (n) this.vdOpen(cams[(i + k + n) % n].id); }; r.camPrev = go(-1); r.camNext = go(1); r.closeCam = () => this.ovAct('devback');
  },
  // where the picture of a camera is taken from: over the end of what it watches, on the side of the nearer wall, looking along it. On the map it is what Edit layout shows: a mark over the middle
  // of the pens it watches (at), and these pens, lane by lane (areas). Nobody entered where it hangs, so no pole and no cone stand there
  vdSpots(rm, X0, Z0, W, L, YF) {
    return this.vdAll(rm.id).filter((d) => d.kind === 'camera').map((d) => {
      const ps = rm.pens.concat(rm.spens || []).filter((p) => d.pens.indexOf(p.code) >= 0), b = ps.length ? { x0: Math.min(...ps.map((p) => p.x - p.sx / 2)), x1: Math.max(...ps.map((p) => p.x + p.sx / 2)), z0: Math.min(...ps.map((p) => p.z - p.sz / 2)), z1: Math.max(...ps.map((p) => p.z + p.sz / 2)) } : { x0: X0, x1: X0 + W, z0: Z0 - L, z1: Z0 };
      const x = (b.x0 + b.x1) / 2, door = (b.z0 + b.z1) / 2 > Z0 - L / 2, z = door ? Math.min(Z0 - 0.4, b.z1 + 0.9) : Math.max(Z0 - L + 0.4, b.z0 - 0.9), reach = Math.min(14, Math.max(2.5, (b.z1 - b.z0) * 0.7 + 0.9));
      const by = {}; ps.forEach((p) => { const q = by[p.lane] || (by[p.lane] = [1e9, -1e9, 1e9, -1e9]); q[0] = Math.min(q[0], p.x - p.sx / 2); q[1] = Math.max(q[1], p.x + p.sx / 2); q[2] = Math.min(q[2], p.z - p.sz / 2); q[3] = Math.max(q[3], p.z + p.sz / 2); });
      return { at: [x, (b.z0 + b.z1) / 2], areas: Object.keys(by).map((k) => by[k]), key: 'cam:' + d.id, i: d.nth, kind: 'room', code: '', name: rm.r.name + ', ' + d.name.toLowerCase(), pos: [x, YF + 2.5, z], tgt: [x, YF + 0.2, z + (door ? -reach : reach)], fov: 78 };
    });
  },
  // ---------- one lane ----------
  // the pens of a lane; one that goes on behind a walkway under the same letter is one lane
  vlPens(r, i) { const nm = this.E.rowNames(r)[i], of = this.vdLaneOf(r), D = this.Dv().room[r.id]; return D.pens.concat(D.drawn || []).map((p) => p.code).filter((c) => of(c) === nm); },
  vlName(r, i) { const t = this.ltr(r, i); return this.rowSpace(r, i) || (/^[A-Z]{1,3}$/.test(t) ? 'Lane ' : '') + t; },
  // the lane's card is open, or lies under what was opened from it
  vlOn() { const O = this.ovS(); return !!O.lane && (O.panel === 'lane' || (O.hist || []).some((h) => h.panel === 'lane')); },
  vlPick(rid, i) {
    const O = this.ovS(), r = this.roomById(rid); if (!r || !this.rowAt(r, i)) return;
    if (O.selecting || O.picking) { this.vlToggle(this.vlPens(r, i)); return; } if (this.tkLive && this.tkLive()) return; this.vlOpen(rid, i);
  },
  // picked for Select, or for a device: these pens come in; when all of them were in, they go out
  vlToggle(codes) {
    const O = this.ovS(), was = O.picked || []; if (O.picking && O.pickPens) codes = codes.filter((c) => O.pickPens.indexOf(c) >= 0); if (!codes.length) return; const all = codes.every((c) => was.indexOf(c) >= 0); O.picked = all ? was.filter((c) => codes.indexOf(c) < 0) : was.concat(codes.filter((c) => was.indexOf(c) < 0));
    this.ovPsel = O.picked.join(','); this.setSel(O.picked.slice()); this.ovPaint();
  },
  vlOpen(rid, i) {
    const O = this.ovS(); if (this.gpS()) this.gpClose(true); if (this.ui().bv) this.closeBatch(); if (this.ui().icam) { this.put({ icam: null }); this.syncCamVis(); }
    Object.assign(O, { panel: 'lane', lane: { rid: rid, i: i, open: false }, hist: [], dev: '', devShow: '', ticks: [], pop: '', her: '' }); if ((this.ui().psel || []).length) { this.ovPsel = ''; this.setSel([]); }
    this.updateSel(this.put({ sel: { kind: 'lane', i: i, run: null }, pen: '', corner: null, lnm: null })); this.ovPaint(); this.vlShow(rid, this.vlPens(this.roomById(rid), i));
  },
  // the card must not lie on the pens it is about (null: any pen of the room): a room that is seen whole is framed beside it, and when one is near, the map moves over by what is covered
  // (judged where the view comes to rest when it is on its way: stopped halfway it stood half turned, and the pens it was going to came to lie under the card)
  vlShow(rid, pens) { this.vdRest(() => this.vlShow1(rid, pens)); },
  vdRest(f) { if (this.rf || !this.camera) return; const now = this.cam, tw = this.tw; if (tw) this.viewLook(tw.to); f(tw ? tw.to : now); if (tw) { this.cam = now; this.applyCam(); } },
  vlShow1(rid, pens) {
    const rm = this.rooms.find((x) => x.id === rid); if (!rm || !this.camera || !rm.pens.length) return; const W = this.W, H = this.H, edge = W - this.insets(this.ui()).r + 10, v = new this.T.Vector3(), codes = pens && new Set(pens); let far = 0, whole = true;
    rm.pens.forEach((p) => { [-1, 1].forEach((s) => { v.set(p.x + s * p.sx / 2, this.Y.YF, p.z).applyMatrix4(rm.g.matrixWorld).project(this.camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, inn = v.z < 1 && x > 0 && x < W && y > 0 && y < H; if (!inn) whole = false; else if (!codes || codes.has(p.code)) far = Math.max(far, x); }); });
    if (far <= edge) return; if (whole) { this.reframe(500, 'card'); this.vdKeep(); return; } const k = (far - edge) / this.ppm(), a = this.cam.yaw, to = Object.assign({}, this.cam, { tx: this.cam.tx + Math.cos(a) * k, tz: this.cam.tz - Math.sin(a) * k }); setTimeout(() => this.tweenTo(to, 400), 0);
  },
  // Pigs or Devices opens over the farm: the farm moves into what the card leaves free, and so does a room. A kind is ticked: when none of its pens is in sight (they lay under the card, or the map was moved) the whole farm is shown
  vkShow(ticked) { const u = this.ui(); if (u.view === 'room' && !ticked) this.vlShow(u.roomId, null); else if (u.view === 'farm') this.vdRest(() => this.vkShow1(ticked)); },
  vkShow1(ticked) {
    const u = this.ui(), W = this.W, H = this.H, I = this.insets(u), v = new this.T.Vector3(), edge = W - I.r + 10, at = (p) => { v.copy(p).project(this.camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }, seen = (q, r) => q.x > 0 && q.x < r && q.y > 0 && q.y < H; let go = false;
    if (!ticked) { const q = this.scopeFit(u).pts.map(at); go = q.every((s) => seen(s, W)) && q.some((s) => s.x > edge); }
    else if (u.vf) { const ps = []; this.rooms.forEach((rm) => { const c = this.vdCells(rm.id); if (this.inScope(rm.r, u)) rm.pens.concat(rm.spens || []).forEach((p) => { if (this.locationMatches(c[p.code], u.vf)) ps.push(at(this.wpos(rm, p.x, this.Y.YF, p.z))); }); }); go = ps.length > 0 && !ps.some((q) => seen(q, edge)); }
    if (go) { this.reframe(500, 'card'); this.vdKeep(); }
  },
  // when the last card is gone the room comes back to the middle, unless someone moved the map by hand since it made room
  // (a card that was closed again before that, by a double click: at once back)
  vdKeep() { clearTimeout(this.vdT); this.vdT = setTimeout(() => { this.vdT = 0; if (!this.renderer) return; this.vdMoved = this.camTo; this.vdFit = this.fitOf; const O = this.ovS(); if (this.ovOn() && !O.panel && !O.selecting && !O.picking) this.vdHome(); }, 120); },
  vdHome() {
    const c = this.vdMoved, u = this.ui(); if (!c || this.gpS() || (u.psel || []).length) return; this.vdMoved = null;
    // (only turned, or seen from above, is not moved)
    const F = this.fitOf; this.fitOf = this.vdFit || F; const still = this.viewStill(this.tw ? this.tw.to : this.cam, c); this.fitOf = F; if (still) setTimeout(() => this.reframe(500, 'card'), 0);
  },
  // Esc arrives twice, at the overlay and at the map: what the overlay has open closes first, and the map stays where it is
  vdEsc() {
    if (!this.ovOn() || (this.gpS && this.gpS())) return false;
    const O = this.ovS(), on = !!(O.pop || O.selecting || O.picking || O.showing || O.panel || (O.ticks && O.ticks.length)), now = performance.now(); if (on) this.ovEscT = now;
    return on || now - (this.ovEscT || 0) < 80;
  },
  // one level up: from a page or a pen that was opened from the lane back to the lane, from the lane to the room. false: no lane is open.
  // (Esc comes twice, from the overlay and from the map: the second one, in the same moment, does nothing)
  vlUp() {
    const O = this.ovS(); if (!this.ovOn() || !this.vlOn() || O.selecting || O.picking || O.showing) return false; const now = performance.now(); if (now - (this.gpEscT || 0) < 80) return true; this.gpEscT = now;
    if (O.panel !== 'lane') { this.vlOpen(O.lane.rid, O.lane.i); return true; } this.vlDrop(); this.ovPaint(); return true;
  },
  vlDrop() { const O = this.ovS(); if (!this.vlOn()) return; if (O.panel === 'lane' || O.dev) O.panel = ''; O.hist = []; O.dev = ''; O.devShow = ''; O.lane = null; const s = this.ui().sel; if (s && s.kind === 'lane') this.updateSel(this.put({ sel: null })); },
  // the black letter and the card go together, whichever of the two another part of the page took away
  vlSync() {
    const O = this.ovS(), u = this.ui(), L = O.lane, r = L && u.view === 'room' && u.roomId === L.rid ? this.roomById(L.rid) : null, on = u.sel && u.sel.kind === 'lane';
    if (L && (!O.panel || !r || !this.rowAt(r, L.i) || (O.panel === 'lane' && ((u.psel || []).length || !(on && u.sel.i === L.i))))) { if (O.panel === 'lane') O.panel = ''; if (this.vlOn()) O.hist = []; O.lane = null; }
    if (on && !(this.vlOn() && !(u.psel || []).length)) setTimeout(() => { const q = this.ui(); if (this.ovOn(q) && q.sel && q.sel.kind === 'lane' && !(this.vlOn() && !(q.psel || []).length)) this.updateSel(this.put({ sel: null })); }, 0);
    if (!O.panel && !O.selecting && !O.picking) this.vdHome();
    // (a camera is open as long as its card is)
    if (u.icam && O.panel !== 'devices') setTimeout(() => { const q = this.ui(); if (this.ovOn(q) && q.icam && this.ovS().panel !== 'devices') this.closeCam(); }, 0);
  },
  // the clicks: k is what was clicked, v the rest of its name. true: done here
  vdAct(k, v) {
    const O = this.ovS(), up = this.vlOn();
    if (k === 'dv') { this.vdOpen(v); return true; }
    if (k === 'kd') { this.ovSet({ kd: v, pop: '' }); return true; }
    if (k === 'kdroom') { this.vdKindIn(v); return true; }
    if (k === 'devback' && this.vdKindOn()) { this.ovSet({ kd: '' }); return true; }
    if (k === 'vldev') { O.hist = [{ panel: 'lane' }]; this.vdOpen(v); return true; }
    if (k === 'vlneed') { O.lane.open = !O.lane.open; this.ovPaint(); return true; }
    if (k === 'vlpen') { this.viewPick(v, false); return true; }
    if (up && (k === 'back' || k === 'devback') && O.hist.length <= 1) return this.vlUp();
    if (up && k === 'close' && O.panel === 'lane') return this.vlUp();
    if (up && ['popclose', 'select', 'pick', 'devices', 'close'].indexOf(k) >= 0) { if (O.panel === 'lane') O.panel = ''; O.hist = []; O.lane = null; }
    // (picking begins anew: the line about the pens that are no longer picked goes, it stood on the letters of the lanes)
    if ((k === 'select' && !O.selecting) || k === 'pick') { const t = this.ui().toast; if (t && t.pick) this.dropToast(); }
    // (the bar for picking pens is as wide as the map: the card it was opened from goes)
    if (k === 'pick' && O.panel === 'devices') O.panel = '';
    return false;
  },
  vlCardHtml() {
    const H = OVH, K = H.K, L = this.ovS().lane, r = L && this.roomById(L.rid); if (!r) return ''; const pens = this.vlPens(r, L.i), cells = this.vdCells(r.id), of = this.vdLaneOf(r), n = {}, sp = this.rowSpace(r, L.i), bare = !!sp || !!(this.rowAt(r, L.i) || { runs: [] }).runs.length && this.rowAt(r, L.i).runs.every((q) => this.flIsSpace(q.type)); let young = 0;
    pens.forEach((c) => { const x = cells[c]; if (!x || !x.kind) return; const w = pigKind(x); n[w.many] = n[w.many] || { n: 0, one: w.one }; n[w.many].n += pigsIn(x); young += x.kind === 'litter' ? x.litter || 0 : 0; });
    const pigs = Object.keys(n).sort((a, b) => n[b].n - n[a].n).map((w) => [n[w].n, n[w].n === 1 ? n[w].one : w]).concat(young ? [[young, 'piglets']] : []), need = pens.filter((c) => cells[c] && cells[c].flag).sort((a, b) => (cells[b].flag.lvl === 'urgent') - (cells[a].flag.lvl === 'urgent')), many = need.reduce((a, c) => a + (cells[c].flag.n || 1), 0);
    const line = 'width: 100%; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 6px 0; border: 0; border-top: 1px solid #EEF0EA; background: transparent; font: inherit; font-size: 13.5px; color: ' + K.ink + '; cursor: pointer; text-align: left;', quiet = (t) => '<span style="font-size: 12.5px; line-height: 17px; color: ' + K.muted + ';">' + H.esc(t).replace(/ (\S{1,3})$/, '&nbsp;$1') + '</span>'; // (no letter alone on a line)
    const flag = (c) => cells[c].flag, look = !need.length ? '' : '<button type="button"' + H.A(need.length === 1 ? 'vlpen:' + need[0] : 'vlneed') + (need.length > 1 ? ' aria-expanded="' + !!L.open + '"' : '') + ' style="' + line + ' margin-top: 8px; font-weight: 600;">' + this.gpDot(flag(need[0]).lvl === 'urgent' ? 'urgent' : 'look') + '<span style="flex: 1;">' + many + (many === 1 ? ' needs' : ' need') + ' a look' + (need.length === 1 ? '<span style="font-weight: 400; color: ' + K.muted + ';"> · ' + H.esc(flag(need[0]).why) + '</span>' : '') + '</span>' + H.icon(need.length > 1 ? (L.open ? 'm6 15 6-6 6 6' : H.I.down) : H.I.chev, 15) + '</button>' +
      (need.length > 1 && L.open ? need.map((c) => '<button type="button"' + H.A('vlpen:' + c) + ' style="' + line + '">' + this.gpDot(flag(c).lvl === 'urgent' ? 'urgent' : 'look') + '<span style="font-weight: 600; min-width: 34px;">' + H.esc(c) + '</span><span style="flex: 1; min-width: 0;">' + H.esc(flag(c).why) + '</span>' + ((flag(c).n || 1) > 1 ? quiet(flag(c).n + ' pigs') : '') + H.icon(H.I.chev, 15) + '</button>').join('') : '');
    // what serves the lane: the lines first, then the rest. A sensor belongs to it only when it hangs over its pens
    const D = this.Dv().room[r.id], own = D.pens.filter((p) => pens.indexOf(p.code) >= 0), over = (d) => d.at !== 'wall' && own.some((p) => Math.abs(p.u - d.u) <= p.su / 2 && Math.abs(p.v - d.v) <= p.sv / 2), rank = ['water', 'feeder', 'heat', 'floor', 'scale', 'camera', 'temp', 'nh3'];
    const devs = this.vdAll(r.id).map((d) => ({ d: d, s: d.serves === 'pens' ? vdLane(d, pens, of) : d.serves === 'spot' && over(d) ? { pens: [], others: [] } : null })).filter((x) => x.s).sort((a, b) => rank.indexOf(a.d.kind) - rank.indexOf(b.d.kind)), no = [['water', 'water'], ['feeder', 'feed']].filter((k) => !devs.some((x) => x.d.kind === k[0])).map((k) => k[1]);
    const rows = devs.map((x, i) => {
      const d = x.d, s = x.s, shared = s.metered && s.others.length, R = vdRead(shared || !s.pens.length || s.metered ? d : Object.assign({}, d, { pens: s.pens }), cells, r.id), part = s.pens.length && s.pens.length < pens.length, hot = R.stopped ? K.red : R.high ? K.amber : '';
      const sub = [part ? this.penRanges(s.pens) : '', shared ? 'No reading for this lane, shared with ' + vdPlaces(s.others.sort(this.E.byLetter)) : '', shared && !R.stopped ? 'Whole line: ' + R.text : ''].filter(Boolean);
      return '<button type="button"' + H.A('vldev:' + d.id) + ' style="' + line + (i ? '' : ' border-top: 0;') + '"><span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;"><span>' + H.esc(d.name) + '</span>' + sub.map(quiet).join('') + '</span>' + (shared && !R.stopped ? '' : '<span style="font-weight: 600; white-space: nowrap;' + (hot ? ' color: ' + hot + ';' : '') + '">' + H.esc(R.text) + (R.high ? ', high' : '') + '</span>') + H.icon(H.I.chev, 15) + '</button>';
    }).join('');
    return H.head(this.vlName(r, L.i), sp ? 'Space, no pens' : bare ? 'Spaces, no pens' : pens.length + (pens.length === 1 ? ' pen' : ' pens'), '') + '<div style="height: 12px;"></div>' + (bare ? '' :
      this.tkBox('<div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 6px;">' + (pigs.length ? pigs.map((p) => '<span style="font-size: 22px; line-height: 26px; font-weight: 600;">' + p[0].toLocaleString('en-GB') + '</span><span style="font-size: 13px; color: ' + K.muted + '; margin-right: 8px;">' + p[1] + '</span>').join('') : '<span style="font-size: 13.5px;">No pigs here</span>') + '</div>' + look) +
      '<div style="height: 12px;"></div>' + this.tkBox((devs.length ? '<div style="font-size: 12.5px; color: ' + K.muted + ';">Today</div>' + rows : '') + (no.length ? '<div style="' + (devs.length ? 'border-top: 1px solid #EEF0EA; padding-top: 10px; margin-top: 4px;' : '') + '">' + quiet('No ' + no.join(' or ') + ' line on this lane') + '</div>' : '')));
  }
});
