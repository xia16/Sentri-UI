// Layout engine: the farm as a plain document (JSON, centimetres) and every rule that turns it into geometry.
// Pure functions only. No DOM, no three.js. The page draws derive(doc); an agent writes ops.
// See layout.schema.md for the document.

export const USES = ['Gestation', 'Farrowing', 'Nursery', 'Finishing', 'Gilts', 'Boars', 'Sick'];
const TW = 25; // wall thickness
const FRONT = 190; // from the door wall to the first pen
const BACK = 90; // behind the last pen
const AISLE = 120;
const GAP = 30; // between two runs of one lane
const WALK = 40; // a run that starts this far from the one before it starts a new segment of the lane: a walkway, not a join
const EMPTY_DEPTH = 240; // how deep an empty lane or row stands, cm
const EMPTY_LEN = 1800; // how long an empty lane stands, cm
const INLINE_GAP = 120; // the walkway between a lane and the lane that carries on straight after it
const INLINE_EMPTY = 600; // how long an empty lane stands when it carries on after another
const CONT_LEN = 360; // room kept for the next segment of a lane that was told to carry on
const MIRROR = 'mirror-pairs';
const END_GAP = 15; // between the lanes and an end row, and between two end rows

const clone = (o) => JSON.parse(JSON.stringify(o));
const letter = (i) => String.fromCharCode(65 + i);
const round = (v) => Math.round(v);
const num = (v) => typeof v === 'number' && isFinite(v);

// ---------- pen types ----------
export function typical(use, per) {
  const t = { Gestation: per > 1 ? [300, 500] : [65, 210], Farrowing: [180, 270], Nursery: [150, 240], Finishing: [300, 350], Gilts: [300, 500], Boars: [300, 350], Sick: per >= 8 ? [400, 700] : [250, 400] };
  return t[use] || [200, 300];
}
export function typicalPer(use) { return { Gestation: 1, Farrowing: 1, Nursery: 10, Finishing: 12, Gilts: 10, Boars: 1, Sick: 4 }[use] || 1; }
// a typical floor space per pig (m2): floor area / this, rounded down, is only a starting number for a group pen
export function spaceOf(use) { return { Gestation: 2.5, Sick: 2.5, Gilts: 1.8, Boars: 6, Nursery: 0.35, Finishing: 0.8 }[use] || 2.5; }
export function areaPer(use, w, l) { if (use === 'Farrowing') return 1; return Math.max(1, Math.floor((w * l / 10000) / spaceOf(use))); }
export function nouns(use) {
  return { Gestation: ['sow', 'sows'], Farrowing: ['sow + litter', 'sows + litters'], Nursery: ['piglet', 'piglets'], Gilts: ['gilt', 'gilts'], Boars: ['boar', 'boars'] }[use] || ['pig', 'pigs'];
}
export function heightOf(use) { return { Gestation: 50, Boars: 60, Farrowing: 50, Nursery: 42, Finishing: 45, Gilts: 45, Sick: 45 }[use] || 45; }
export function kit() {
  const T = (id, name, use, per, w, l, color) => ({ id: id, name: name, uses: [use], perPen: { [use]: per }, w: w, l: l, color: color });
  return [
    T('gest', 'Gestation stall', 'Gestation', 1, 65, 210, 0),
    T('boar', 'Boar pen', 'Boars', 1, 300, 350, 1),
    T('crate', 'Farrowing crate', 'Farrowing', 1, 180, 270, 2),
    T('nurs', 'Nursery pen', 'Nursery', 10, 150, 240, 3),
    T('gilt', 'Gilt pen', 'Gilts', 10, 300, 500, 4),
    T('sick', 'Sick pen', 'Sick', 2, 250, 400, 5),
    { id: 'group', name: 'Group pen', uses: ['Gestation', 'Gilts', 'Boars', 'Nursery'], perPen: { Gestation: 6, Gilts: 8, Boars: 2, Nursery: 42 }, w: 300, l: 500, color: 6 }
  ];
}
export function emptyDoc() { return { version: 1, types: [], zones: [], sections: [], rooms: [] }; }
export function usualDoc() { const d = emptyDoc(); d.types = kit(); return d; }

export function typeInfo(t) {
  const nu = nouns(t.uses[0]), low = t.name.toLowerCase();
  return { per: t.perPen[t.uses[0]], u1: nu[0], uN: nu[1], s1: low, s2: low + 's' };
}
const slug = (s) => String(s || 'x').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
export function suggestCode(name) {
  const w = String(name || '').replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return 'NEW';
  if (w.length === 1) return w[0].slice(0, 3).toUpperCase();
  const last = w[w.length - 1];
  // 'Farrowing B' and 'Nursery 2' keep their letter or number; other names take the first three letters
  if (last.length === 1) return (w[0].slice(0, 2) + last).toUpperCase();
  return w[0].slice(0, 3).toUpperCase();
}

// ---------- plain geometry ----------
export function polyArea(pts) { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; }
export function inPoly(pts, x, z) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function segCross(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
// shortest distance between two segments in cm: 0 when they cross or touch
export function segDist(a, b, c, d) {
  if (segCross(a, b, c, d)) return 0;
  const ps = (p, q, r) => { const dx = r[0] - q[0], dz = r[1] - q[1], l2 = dx * dx + dz * dz; let t = l2 ? ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - q[0] - t * dx, p[1] - q[1] - t * dz); };
  return Math.min(ps(a, c, d), ps(b, c, d), ps(c, a, b), ps(d, a, b));
}
// two edges that share a corner s run out to p and q: they fold back on each other when p and q lie the same way from s
export function foldsBack(s, p, q) {
  const ax = p[0] - s[0], az = p[1] - s[1], bx = q[0] - s[0], bz = q[1] - s[1];
  const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
  if (!la || !lb) return true;
  return Math.abs(ax * bz - az * bx) / (la * lb) < 0.02 && ax * bx + az * bz > 0;
}
// why an outline [[u, v] in cm] cannot be a pen: '' when it can
export function outlineIssue(pts) {
  const n = pts.length;
  if (n < 3) return 'needs at least 3 corners';
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 5) return 'has two corners on the same spot'; }
  for (let i = 0; i < n; i++) {
    if (foldsBack(pts[(i + 1) % n], pts[i], pts[(i + 2) % n])) return 'folds back on itself';
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segDist(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n]) < 2) return 'crosses itself';
    }
  }
  if (Math.abs(polyArea(pts)) < 1000) return 'is too small';
  return '';
}
// do the insides of two polygons share any floor? touching along an edge does not count
export function polysOverlap(A, B) {
  if (A.some((p) => inPoly(B, p[0], p[1]) && !onEdge(B, p)) || B.some((p) => inPoly(A, p[0], p[1]) && !onEdge(A, p))) return true;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (segCross(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true;
  // identical or nested with all vertices on the other's edge: test a few interior points
  const mid = (P) => { let x = 0, z = 0; P.forEach((p) => { x += p[0]; z += p[1]; }); return [x / P.length, z / P.length]; };
  const ma = mid(A), mb = mid(B);
  return (inPoly(B, ma[0], ma[1]) && inPoly(A, ma[0], ma[1])) || (inPoly(A, mb[0], mb[1]) && inPoly(B, mb[0], mb[1]));
}
function onEdge(P, p) {
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const cr = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (Math.abs(cr) / len < 1.5 && p[0] >= Math.min(a[0], b[0]) - 1.5 && p[0] <= Math.max(a[0], b[0]) + 1.5 && p[1] >= Math.min(a[1], b[1]) - 1.5 && p[1] <= Math.max(a[1], b[1]) + 1.5) return true;
  }
  return false;
}
const rectPoly = (u, v, su, sv) => [[u - su / 2, v - sv / 2], [u + su / 2, v - sv / 2], [u + su / 2, v + sv / 2], [u - su / 2, v + sv / 2]];

// ---------- one room ----------
function aisleOf(room) {
  const a = room.aisle;
  if (a == null) return { wall: AISLE, between: AISLE };
  if (typeof a === 'number') return { wall: a, between: a };
  return { wall: a.wall != null ? a.wall : AISLE, between: a.between != null ? a.between : AISLE };
}
// a lane's name: the letter its pens are numbered with. A lane may be given its own (rowNames keeps them unique);
// the others take the letters by place, skipping any letter a named lane already holds
export function rowNames(room) {
  const rows = (room.lanes || []).concat(room.ends || []);
  const named = new Set(rows.filter((x) => x && x.name).map((x) => x.name)), used = new Set();
  return rows.map((x, i) => {
    if (x && x.name) return x.name;
    let k = i, t = letter(k);
    while (named.has(t) || used.has(t)) t = letter(++k);
    used.add(t);
    return t;
  });
}
// the corridor in front of lane j, between it and lane j - 1: its own width, or the room's
const gapOf = (room, al, j) => { const g = ((room.lanes || [])[j] || {}).gap; return num(g) ? Math.max(0, g) : al.between; };
const quarter = (room) => (((Math.round((room.rot || 0) / 90)) % 4) + 4) % 4;
const WALLS = { south: 0, east: 1, north: 2, west: 3 };
export const wallOfRot = (rot) => ['south', 'east', 'north', 'west'][(((Math.round(rot / 90)) % 4) + 4) % 4];

// ---------- doors ----------
// A room has one or more doors, each on a wall at a distance along it: { wall, offset, main }.
// wall is front, right, back or left (the room's own sides: the front is where lane pens are counted from in a
// plain rectangle), or the number of a wall of a drawn outline. offset is cm along that wall from its first corner.
// Exactly one door is the main door: pens are numbered from it, as the phone's pen map does.
// Old documents have no list: { door: { offset } } is the main door on the front wall.
export const DOOR_W = 160; // the opening
const DOOR_GAP = 40; // between two doors on one wall
const DOOR_EDGE = DOOR_W / 2 + 30; // from a corner
const WALL_NAMES = ['front', 'right', 'back', 'left'];
function edgeOf(cps, i) {
  const n = cps.length, a = cps[i], b = cps[(i + 1) % n];
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1, sg = polyArea(cps) >= 0 ? 1 : -1;
  return { i: i, a: a, len: len, tu: dx / len, tv: dz / len, nu: sg * dz / len, nv: -sg * dx / len };
}
// which side of the room an outward normal looks at
const sideOfNormal = (nu, nv) => (Math.abs(nv) >= Math.abs(nu) ? (nv < 0 ? 'front' : 'back') : (nu > 0 ? 'right' : 'left'));
function wallIndex(room, cps, w) {
  const n = cps.length;
  if (typeof w === 'number') return room.outline && room.outline.length ? Math.max(0, Math.min(n - 1, Math.round(w))) : ((Math.round(w) % 4) + 4) % 4;
  const k = WALL_NAMES.indexOf(w);
  if (k < 0) return -1;
  if (!(room.outline && room.outline.length)) return k;
  let best = -1, bl = -1;
  for (let i = 0; i < n; i++) { const e = edgeOf(cps, i); if (sideOfNormal(e.nu, e.nv) === w && e.len > bl) { bl = e.len; best = i; } }
  return best;
}
// the old front door, found on whichever wall stands frontmost at that distance from the left
function frontEdge(cps, u) {
  let best = -1, bv = 1e9, bo = 0;
  for (let i = 0; i < cps.length; i++) {
    const a = cps[i], b = cps[(i + 1) % cps.length];
    if (Math.abs(b[0] - a[0]) < 5) continue;
    const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
    if (u < lo - 1 || u > hi + 1) continue;
    const t = (u - a[0]) / (b[0] - a[0]), v = a[1] + (b[1] - a[1]) * t;
    if (v < bv) { bv = v; best = i; bo = Math.hypot(u - a[0], v - a[1]); }
  }
  return best < 0 ? { i: 0, off: u } : { i: best, off: bo };
}
// the doors as derived: where each stands, and which way the pens are counted
function readDoors(room, cps, autoU) {
  let list;
  if (Array.isArray(room.doors) && room.doors.length) list = room.doors.map((d) => { const o = { wall: d.wall, offset: d.offset, main: !!d.main }; if (d.id) o.id = d.id; if (d.to) o.to = d.to; return o; });
  else {
    const u = room.door && num(room.door.offset) ? room.door.offset : autoU;
    const fe = frontEdge(cps, u);
    list = [{ wall: fe.i, offset: fe.off, main: true }];
  }
  let mi = list.findIndex((d) => d.main);
  if (mi < 0) mi = 0;
  return list.map((d, k) => {
    let wi = wallIndex(room, cps, d.wall);
    if (wi < 0) wi = 0;
    const e = edgeOf(cps, wi);
    let off = num(d.offset) ? d.offset : e.len / 2;
    off = e.len >= 2 * DOOR_EDGE ? Math.min(e.len - DOOR_EDGE, Math.max(DOOR_EDGE, off)) : e.len / 2;
    const x = { i: k, main: k === mi, wall: wi, side: sideOfNormal(e.nu, e.nv), offset: off, len: e.len, u: e.a[0] + e.tu * off, v: e.a[1] + e.tv * off, nu: e.nu, nv: e.nv, tu: e.tu, tv: e.tv };
    if (d.id) x.id = d.id; if (d.to) x.to = d.to;
    return x;
  });
}

// ---------- devices (a capability preview: nothing reads from them yet) ----------
// A device kind says what it serves:
//   room  the whole room's air (a climate controller, a fan): on a wall or hung anywhere, nothing to point at
//   spot  a reading where it hangs (temperature, ammonia): it is near a pen, never for one
//   pens  some pens (a feeder line, a camera, heat lamps, a moving floor): it lists them, and its line runs on the floor
// A room lists devices: { id, kind, pens: ['A1', ...] } for a pens kind (an old { pen } still reads as one pen),
// { id, kind, wall, offset } on a wall, or { id, kind, u, v } hung in the room. u, v are cm in the room's own frame.
// Any device may carry code (the code on its label that binds it to the real device) and model; nothing reads them yet.
export const DEVICE_KINDS = [
  { id: 'climate', name: 'Climate controller', short: 'Climate', serves: 'room' },
  { id: 'fan', name: 'Ventilation fan', short: 'Fan', serves: 'room' },
  { id: 'temp', name: 'Temperature and humidity sensor', short: 'Temp and humidity', serves: 'spot' },
  { id: 'nh3', name: 'Ammonia sensor', short: 'Ammonia', serves: 'spot' },
  { id: 'feeder', name: 'Feeder', short: 'Feeder', serves: 'pens' },
  { id: 'water', name: 'Water line', short: 'Water', serves: 'pens' },
  { id: 'heat', name: 'Heat lamps', short: 'Heat lamps', serves: 'pens' },
  { id: 'camera', name: 'Camera', short: 'Camera', serves: 'pens' },
  { id: 'floor', name: 'Moving floor', short: 'Moving floor', serves: 'pens' },
  { id: 'scale', name: 'Scale', short: 'Scale', serves: 'pens' }
];
const deviceKind = (k) => DEVICE_KINDS.find((x) => x.id === k) || null;
// pen codes said short: A1–A4, B7
export function penRanges(codes) {
  const by = {};
  codes.forEach((c) => { const m = /^([A-Z]+)(\d+)$/.exec(c); if (m) (by[m[1]] = by[m[1]] || []).push(+m[2]); });
  return Object.keys(by).sort().map((L) => {
    const ns = by[L].sort((a, b) => a - b), out = [];
    let a = ns[0], b = ns[0];
    ns.slice(1).concat([null]).forEach((n) => { if (n === b + 1) b = n; else { out.push(a === b ? L + a : L + a + '–' + L + b); a = n; b = n; } });
    return out.join(', ');
  }).join(', ');
}
// a pens device's line on the floor: it starts in the cross aisle by the door, runs up the aisles the pens face (their troughs' side),
// and sends a short drop to each pen's trough. It stays in the aisles, so it never crosses a pen. Segments are [u1, v1, u2, v2] in cm.
// A pen turned on its own gets its drop from the aisle behind its lane: the line branches there.
export function routeOf(codes, pens, cps) {
  const S = codes.map((c) => pens.find((p) => p.code === c)).filter((p) => p && p.shape == null);
  if (!S.length || !cps || !cps.length) return null;
  const us = cps.map((c) => c[0]), vs = cps.map((c) => c[1]);
  const U0 = Math.min(...us), U1 = Math.max(...us), V0 = Math.min(...vs), V1 = Math.max(...vs);
  const lanes = {};
  pens.filter((p) => p.end == null && p.shape == null && p.lane != null).forEach((p) => {
    const L = lanes[p.lane] || (lanes[p.lane] = { i: p.lane, lo: Infinity, hi: -Infinity, face: 0, first: null, last: null });
    L.lo = Math.min(L.lo, p.u - p.su / 2 - 7); L.hi = Math.max(L.hi, p.u + p.su / 2 + 7);
    L.face += p.front ? p.front[0] : 1;
    if (!L.first || p.j < L.first.j) L.first = p;
    if (!L.last || p.j > L.last.j) L.last = p;
  });
  const LS = Object.values(lanes).sort((x, y) => x.lo - y.lo);
  const all = pens.filter((p) => p.shape == null);
  const doorLow = LS.length ? LS.every((L) => !L.last || L.first.v <= L.last.v) : true;
  const near = doorLow ? Math.min(...all.map((p) => p.v - p.sv / 2)) : Math.max(...all.map((p) => p.v + p.sv / 2));
  const vf = doorLow ? Math.max(V0 + 20, near - 28) : Math.min(V1 - 20, near + 28);
  // the aisles: left of the first lane, between lanes, right of the last; one is there only if it is 40 cm or more
  const n = LS.length, aisles = [];
  for (let k = 0; k <= n; k++) {
    const lo = k === 0 ? U0 : LS[k - 1].hi, hi = k === n ? U1 : LS[k].lo;
    aisles.push(hi - lo >= 40 ? (lo + hi) / 2 : null);
  }
  const segs = [], use = {}, beside = {};
  const mark = (k, v) => { (beside[k] = beside[k] || []).push(v); };
  const take = (k, v) => { use[k] = use[k] == null ? v : (Math.abs(v - vf) > Math.abs(use[k] - vf) ? v : use[k]); };
  // lane pens: from the aisle each pen's trough faces (aisle pos is left of lane pos, pos + 1 right of it)
  S.filter((p) => p.end == null).forEach((p) => {
    const pos = LS.findIndex((L) => L.i === p.lane);
    if (pos < 0) return;
    const pf = p.front && p.front[0] < 0 ? -1 : 1;
    let k = pf > 0 ? pos + 1 : pos, reach = true;
    // no corridor in front of the troughs: the line keeps to the corridor behind, with no drop (a drop there would meet the pen's back)
    if (aisles[k] == null) { k = pf > 0 ? pos : pos + 1; reach = false; }
    if (aisles[k] == null) return;
    take(k, p.v); mark(k, p.v);
    if (reach) segs.push([aisles[k], p.v, p.u + pf * (p.su / 2 - 4), p.v]);
  });
  // row pens (across the room): from the nearest aisle, along the gap in front of the row's troughs, then in
  S.filter((p) => p.end != null).forEach((p) => {
    let k = null;
    aisles.forEach((x, i) => { if (x != null && (k == null || Math.abs(x - p.u) < Math.abs(aisles[k] - p.u))) k = i; });
    if (k == null) return;
    const toward = p.front && p.front[1] < 0 ? -1 : 1, edge = p.v + toward * (p.sv / 2 - 4), gap = p.v + toward * (p.sv / 2 + 8);
    take(k, gap); mark(k, gap);
    if (Math.abs(aisles[k] - p.u) > 1) segs.push([aisles[k], gap, p.u, gap]);
    segs.push([p.u, gap, p.u, edge]);
  });
  const ks = Object.keys(use).map(Number).sort((x, y) => x - y);
  if (!ks.length) return null;
  ks.forEach((k) => { if (Math.abs(use[k] - vf) > 1) segs.unshift([aisles[k], vf, aisles[k], use[k]]); });
  if (ks.length > 1) segs.unshift([aisles[ks[0]], vf, aisles[ks[ks.length - 1]], vf]);
  // the device stands in the aisle that serves the most of its pens, beside their middle
  const k0 = ks.slice().sort((x, y) => (beside[y] || []).length - (beside[x] || []).length)[0], nv = beside[k0] || [vf];
  return { segs: segs.map((g) => g.map((x) => Math.round(x))), u: Math.round(aisles[k0]), v: Math.round((Math.min(...nv) + Math.max(...nv)) / 2) };
}
function devicesOf(room, cps, pens) {
  return (room.devices || []).map((x, i) => {
    const kd = deviceKind(x.kind) || { id: x.kind, name: String(x.kind), short: String(x.kind), serves: 'spot' };
    let u = num(x.u) ? x.u : 0, v = num(x.v) ? x.v : 0, at = 'room', where = 'In the room', route = null;
    const list = Array.isArray(x.pens) ? x.pens.slice() : (x.pen ? [x.pen] : []);
    if (kd.serves === 'pens') {
      const there = list.filter((c) => pens.some((p) => p.code === c));
      route = routeOf(there, pens, cps);
      if (route) { u = route.u; v = route.v; at = 'floor'; }
      where = there.length ? 'Serves ' + penRanges(there) : 'Serves no pens yet';
      if (there.length < list.length) where += ' (' + (list.length - there.length) + ' not there now)';
    } else if (x.wall != null && cps && cps.length) {
      const wi = wallIndex(room, cps, x.wall);
      if (wi >= 0) { const e = edgeOf(cps, wi), off = num(x.offset) ? Math.min(e.len, Math.max(0, x.offset)) : e.len / 2; u = e.a[0] + e.tu * off; v = e.a[1] + e.tv * off; at = 'wall'; where = 'On the ' + sideOfNormal(e.nu, e.nv) + ' wall'; }
    } else if (x.pen) {
      const p = pens.find((q) => q.code === x.pen);
      if (p) { u = p.u; v = p.v; } at = 'room';
    }
    if (kd.serves !== 'pens' && at !== 'wall') {
      let best = null;
      pens.forEach((p) => { const dd = Math.hypot(p.u - u, p.v - v); if (!best || dd < best.d) best = { d: dd, code: p.code }; });
      where = best && best.d < 500 ? 'Hangs near pen ' + best.code : 'Hangs in the room';
    }
    if (kd.serves === 'room') where = 'Serves the room · ' + where.charAt(0).toLowerCase() + where.slice(1);
    return { i: i, id: x.id || 'dev' + i, kind: x.kind, name: kd.name, short: kd.short, serves: kd.serves, at: at, where: where, u: u, v: v, pen: x.pen || '', pens: list, route: route, code: x.code || '', model: x.model || '' };
  });
}
// where the lanes stand: the main door decides which end pens are counted from and which lane is A
function orientOf(main, aLeft, L) {
  const A = aLeft !== false;
  if (main.side === 'front') return { rev: !A, vflip: false };
  if (main.side === 'back') return { rev: A, vflip: true };
  if (main.side === 'left') return { rev: !A, vflip: main.v > L / 2 };
  return { rev: A, vflip: main.v > L / 2 };
}

// the room's frame: u across from the left wall as you walk in, v away from the door wall. Lanes run along v.
export function roomGeom(room, tm, hits) {
  if (!hits && Array.isArray(room.pillars) && room.pillars.length) {
    let g = roomGeom(room, tm, {});
    for (let k = 0; k < 3; k++) { const h = pillarHits(room, g), g2 = roomGeom(room, tm, h); const same = g2.dL === g.dL; g = g2; if (same) break; }
    return g;
  }
  hits = hits || {};
  const al = aisleOf(room);
  const lanesIn = room.lanes || [];
  const endsIn = room.ends || [];
  const n = lanesIn.length;
  const names = rowNames(room);
  const tyOf = (u) => tm[u.type] || { id: u.type, name: '?', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 100, l: 100 };
  // the lanes: how deep each is and what its runs are, before anyone knows which side is A
  // a lane's pens in order from the door: each its own width, a cross alley before any pen that has one, and past any pillar on the lane's line
  const runsOf = (l, block) => {
    let dm = 0, c = 0, nn = 0;
    const over = (l && l.pens) || {}, B = (block || []).slice().sort((a, b) => a[0] - b[0]);
    const runs = l.runs.map((u, kk) => {
      const t = tyOf(u);
      dm = Math.max(dm, t.l);
      const gb = kk > 0 ? (num(u.gap) ? Math.max(0, u.gap) : GAP) : 0;
      c += gb;
      const ws = [], offs = [], off = c;
      for (let j = 0; j < u.n; j++) {
        const ov = over[nn + j + 1] || {}, w = num(ov.w) && ov.w > 0 ? ov.w : t.w;
        if (num(ov.gap) && ov.gap > 0) c += ov.gap;
        for (let q = 0; q < B.length; q++) if (B[q][0] < c + w && B[q][1] > c) c = B[q][1];
        offs.push(c - off); ws.push(w); c += w;
      }
      const o = { k: kk, type: u.type, w: t.w, d: t.l, h: heightOf(t.uses[0]), n: u.n, off: off, i0: nn, ws: ws, offs: offs, span: c - off, gap: gb, walk: gb >= WALK, pattern: u.pattern, phase: u.phase || 0 };
      if (t.pair) o.pair = true;
      nn += u.n;
      return o;
    });
    const R = { dm: dm, len: c, nn: nn, runs: runs, empty: false, cont: null };
    if (!runs.length) { R.empty = true; R.dm = EMPTY_DEPTH; R.len = l.inline ? INLINE_EMPTY : EMPTY_LEN; }
    else if (l.cont) { const cg = num(l.cont.gap) ? l.cont.gap : INLINE_GAP; R.cont = { at: c, gap: cg }; R.len = c + cg + CONT_LEN; }
    return R;
  };
  const dims = lanesIn.map((l, i) => runsOf(l, hits[i]));
  // a lane may carry on straight after another (inline): it stands in the same column, past the walkway
  const idxByName = {};
  names.forEach((nm, i) => { idxByName[nm] = i; });
  const hostOf = lanesIn.map((l, i) => { const h = l && l.inline ? idxByName[l.inline.of] : undefined; return h != null && h !== i && h < n ? h : -1; });
  const rootOf = hostOf.map((h, i) => { let k = i, g = 0; while (hostOf[k] >= 0 && g++ < 8) k = hostOf[k]; return hostOf[k] >= 0 ? i : k; });
  const voffs = new Array(n).fill(null);
  const resolveV = (i, depth) => {
    if (voffs[i] != null) return voffs[i];
    const h = rootOf[i] === i ? -1 : hostOf[i];
    if (h < 0 || depth > 8) { voffs[i] = 0; return 0; }
    const g = num(lanesIn[i].inline.gap) ? Math.max(0, lanesIn[i].inline.gap) : INLINE_GAP;
    voffs[i] = resolveV(h, depth + 1) + dims[h].len + g;
    return voffs[i];
  };
  lanesIn.forEach((_, i) => resolveV(i, 0));
  const colDm = {};
  dims.forEach((d, i) => { if (rootOf[i] === i) colDm[i] = Math.max(colDm[i] || 0, d.dm); });
  dims.forEach((d, i) => { const r0 = rootOf[i]; colDm[r0] = Math.max(colDm[r0] || 0, d.dm); });
  const leaders = dims.map((_, i) => i).filter((i) => rootOf[i] === i);
  const standAt = (rev, shift) => {
    const order = leaders.slice();
    if (rev) order.reverse();
    const lanes = new Array(n);
    let cx = al.wall + shift;
    order.forEach((i, k) => { const d = dims[i]; lanes[i] = { i: i, name: names[i], gap: i > 0 ? gapOf(room, al, i) : null, x0: cx, x1: cx + colDm[i], runs: d.runs, len: d.len, n: d.nn, voff: voffs[i], root: i, inline: false, empty: d.empty, cont: d.cont }; cx += colDm[i] + (k < order.length - 1 ? gapOf(room, al, Math.max(i, order[k + 1])) : al.wall); });
    dims.forEach((d, i) => { if (rootOf[i] !== i) { const h0 = lanes[rootOf[i]]; lanes[i] = { i: i, name: names[i], gap: null, x0: h0.x0, x1: h0.x1, runs: d.runs, len: d.len, n: d.nn, voff: voffs[i], root: rootOf[i], inline: true, empty: d.empty, cont: d.cont }; } });
    return { lanes: lanes, W: n ? cx : 900 };
  };
  const wl = standAt(room.aLeft === false, 0).W;
  // end rows: a row of pens across the room, at the far end or by the main door.
  // A pen's w runs along the row (its frontage), its l is how deep it stands.
  const edims = endsIn.map((e, k) => {
    const R = runsOf(e);
    return { k: k, at: e.at === 'door' ? 'door' : 'far', runs: R.runs, len: R.empty ? Math.max(400, wl - 2 * al.wall) : R.len, depth: R.dm, n: R.nn, empty: R.empty };
  });
  const maxLen = Math.max(0, ...dims.map((d, i) => voffs[i] + d.len));
  const doorRows = edims.filter((e) => e.at === 'door'), farRows = edims.filter((e) => e.at === 'far');
  // the lanes start after the clearance by the door and any end row standing there
  let v0 = FRONT;
  doorRows.forEach((e) => { e.v0 = v0; v0 += e.depth + END_GAP; });
  let vEnd = v0 + maxLen;
  farRows.forEach((e, q) => { e.v0 = vEnd + (n || q > 0 || doorRows.length ? END_GAP : 0); vEnd = e.v0 + e.depth; });
  const endW = Math.max(0, ...edims.map((e) => e.len + 2 * al.wall));
  // an end row wider than the lanes widens the room; the lanes then stand in the middle of it
  const shift = n && endW > wl ? (endW - wl) / 2 : 0;
  const stand = (rev) => standAt(rev, shift);
  let st = stand(room.aLeft === false);
  let W = Math.max(n ? st.W + shift : 900, endW);
  let L = n || edims.length ? Math.max(vEnd + BACK, 600) : 2400;
  // a room made empty keeps its first length however few pens stand in it; it still grows when the pens need more
  if (room.base && num(room.base.l)) L = Math.max(L, room.base.l);
  if (room.base && num(room.base.w)) W = Math.max(W, room.base.w);
  // pens drawn by hand may stand past the rectangle the lanes make: the room grows to hold them
  (room.pens || []).forEach((p) => p.polygon.forEach((q) => { W = Math.max(W, q[0] + 60); L = Math.max(L, q[1] + BACK); }));
  const dW = W, dL = L;
  let ou = 0, ov = 0;
  if (room.outline && room.outline.length) {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    room.outline.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); });
    ou = Math.max(0, -a); ov = Math.max(0, -c);
    W = Math.max(dW, b) + ou; L = Math.max(dL, d) + ov;
  }
  const cps = room.outline && room.outline.length ? room.outline : [[0, 0], [W, 0], [W, L], [0, L]];
  // a door that was never moved opens on the aisle nearest the middle of the front wall
  let autoU = W / 2;
  if (!(Array.isArray(room.doors) && room.doors.length) && !(room.door && num(room.door.offset))) {
    const cand = [];
    if (al.wall > 0) { cand.push(al.wall / 2); cand.push(W - al.wall / 2); }
    const byX = st.lanes.slice().sort((a, b) => a.x0 - b.x0);
    for (let k = 0; k + 1 < byX.length; k++) if (byX[k + 1].x0 - byX[k].x1 >= 80) cand.push((byX[k].x1 + byX[k + 1].x0) / 2);
    if (cand.length) autoU = cand.reduce((b, c) => (Math.abs(c - W / 2) < Math.abs(b - W / 2) ? c : b), cand[0]);
  }
  const doors = readDoors(room, cps, Math.min(Math.max(autoU, 110), W - 110));
  const main = doors.find((d) => d.main);
  const o = orientOf(main, room.aLeft, dL);
  if (o.rev !== (room.aLeft === false)) { st = stand(o.rev); }
  // each end row is centred across the room; it is counted from the side lane A is on
  const ends = edims.map((e) => ({ i: n + e.k, k: e.k, name: names[n + e.k], at: e.at, v0: e.v0, depth: e.depth, len: e.len, n: e.n, runs: e.runs, empty: e.empty, u0: (dW - e.len) / 2 }));
  const ow = W + 2 * TW, ol = L + 2 * TW;
  const odd = quarter(room) % 2 === 1;
  return { pillars: (room.pillars || []).map((p, i) => ({ i: i, u: p.u, v: p.v, s: p.s || PILLAR })), W: W, L: L, dW: dW, dL: dL, ou: ou, ov: ov, TW: TW, FRONT: FRONT, BACK: BACK, v0: v0, aisle: al, lanes: st.lanes, ends: ends, doors: doors, doorX: main.side === 'front' ? main.u : W / 2, vflip: o.vflip, rev: o.rev, entry: main.side, ow: ow, ol: ol, fw: odd ? ol : ow, fl: odd ? ow : ol };
}
const PILLAR = 40; // a pillar's side, cm
function pillarHits(room, g) {
  const out = {};
  (room.pillars || []).forEach((p) => {
    const s = p.s || PILLAR, pv = g.vflip ? g.dL - p.v : p.v;
    g.lanes.forEach((ln) => { if (p.u + s / 2 > ln.x0 && p.u - s / 2 < ln.x1) (out[ln.i] = out[ln.i] || []).push([pv - s / 2 - g.v0 - (ln.voff || 0), pv + s / 2 - g.v0 - (ln.voff || 0)]); });
  });
  return out;
}
export function cornersOf(room, gm) { return room.outline && room.outline.length ? room.outline : [[0, 0], [gm.W, 0], [gm.W, gm.L], [0, gm.L]]; }
export const typesMap = (doc) => { const m = {}; doc.types.forEach((t) => { m[t.id] = t; }); return m; };
const fpOf = (room, gm) => { const a = room.at || { x: 0, z: 0 }; return { x0: a.x, z0: a.z, x1: a.x + gm.fw, z1: a.z + gm.fl }; };
const overlapBox = (a, b, gap) => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;
const bboxOf = (bs) => { const b = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }; bs.forEach((f) => { b.x0 = Math.min(b.x0, f.x0); b.z0 = Math.min(b.z0, f.z0); b.x1 = Math.max(b.x1, f.x1); b.z1 = Math.max(b.z1, f.z1); }); return b; };
const padBox = (b, p) => ({ x0: b.x0 - p, x1: b.x1 + p, z0: b.z0 - p, z1: b.z1 + p });
const unionBox = (a, b) => ({ x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1) });

// ---------- the patches under the rooms ----------
// A section hugs its rooms (+2 m) and a zone hugs its sections (+3 m). One with nothing in it is a placeholder at the
// spot it was put (`at`, the middle, in cm): a section 24 x 16 m, a zone 48 x 32 m.
export const EMPTY_SECTION = { w: 2400, h: 1600 };
export const EMPTY_ZONE = { w: 4800, h: 3200 };
const zoneIdOfRoom = (doc, r) => { const s = r.section ? doc.sections.find((x) => x.id === r.section) : null; return s ? (s.zone || '') : (r.zone || ''); };
function patchBoxes(doc, fps, hints) {
  hints = hints || {};
  const sec = {}, zone = {};
  doc.sections.forEach((s) => {
    const rs = doc.rooms.filter((r) => r.section === s.id && fps[r.id]);
    if (rs.length) { sec[s.id] = { hull: padBox(bboxOf(rs.map((r) => fps[r.id])), 200), empty: false }; return; }
    const h = s.at || hints[s.id];
    const zr = doc.rooms.filter((r) => s.zone && zoneIdOfRoom(doc, r) === s.zone && fps[r.id]);
    const zb = zr.length ? bboxOf(zr.map((r) => fps[r.id])) : null;
    const c = h || (zb ? { x: zb.x1 + EMPTY_SECTION.w / 2 + 500, z: zb.z0 + EMPTY_SECTION.h / 2 } : { x: 0, z: 0 });
    sec[s.id] = { hull: { x0: c.x - EMPTY_SECTION.w / 2, x1: c.x + EMPTY_SECTION.w / 2, z0: c.z - EMPTY_SECTION.h / 2, z1: c.z + EMPTY_SECTION.h / 2 }, empty: true };
  });
  doc.zones.forEach((z) => {
    let b = null;
    const add = (rc) => { b = b ? unionBox(b, rc) : Object.assign({}, rc); };
    doc.sections.forEach((s) => { if (s.zone === z.id) add(sec[s.id].hull); });
    doc.rooms.forEach((r) => { if (!r.section && r.zone === z.id && fps[r.id]) add(fps[r.id]); });
    const c = z.at;
    const yard = c ? { x0: c.x - EMPTY_ZONE.w / 2, x1: c.x + EMPTY_ZONE.w / 2, z0: c.z - EMPTY_ZONE.h / 2, z1: c.z + EMPTY_ZONE.h / 2 } : null;
    const hasRooms = doc.rooms.some((r) => fps[r.id] && zoneIdOfRoom(doc, r) === z.id);
    // sections without rooms yet: the zone keeps the size it was made at until rooms arrive and it hugs them
    if (b) { zone[z.id] = hasRooms || !yard ? { hull: padBox(b, 300), empty: false, bare: false } : { hull: unionBox(yard, padBox(b, 300)), empty: false, bare: true }; return; }
    zone[z.id] = { hull: yard, empty: true, bare: false };
  });
  return { sec: sec, zone: zone };
}
// the footprint of every room and the patches round them, without deriving the pens
// does this room stand on another room?
function roomClash(d, r) {
  const B = boxesOf(d), me = B.fps[r.id];
  return !!me && d.rooms.some((x) => x.id !== r.id && B.fps[x.id] && hitBox(me, B.fps[x.id]));
}
function boxesOf(doc) {
  const tm = typesMap(doc), fps = {};
  doc.rooms.forEach((r) => { if (r.at) fps[r.id] = fpOf(r, roomGeom(r, tm)); });
  return Object.assign({ fps: fps }, patchBoxes(doc, fps, {}));
}

// ---------- derive: everything the page draws ----------
// opts.hints: { sectionId: {x, z} } where an empty section's placeholder should sit
export function derive(doc, opts) {
  const hints = (opts && opts.hints) || {};
  const tm = typesMap(doc);
  const problems = [];
  const zoneOf = (id) => doc.zones.find((z) => z.id === id) || null;
  const secOf = (id) => doc.sections.find((s) => s.id === id) || null;
  const rooms = [];
  const room = {};
  doc.rooms.forEach((r) => {
    const gm = roomGeom(r, tm);
    const fp = fpOf(r, gm);
    const sec = secOf(r.section), zone = sec ? zoneOf(sec.zone) : (r.zone ? zoneOf(r.zone) : null);
    const code = (zone ? zone.code + '-' : '') + (sec ? sec.code + '-' : (zone ? '' : 'NEW-')) + (r.num || 1);
    const cps = cornersOf(r, gm);
    // lane pens: one rectangle each, numbered along the lane from the door
    const pens = [];
    // pens are counted from the main door: when that is at the far end, the lanes are laid out from there
    const vf = (v) => (gm.vflip ? gm.dL - v : v);
    // a lane is as deep as its deepest pen; shallower pens line up at the lane's front (the trough side), so no pen reaches into a corridor
    // a lane's fronts face the wider corridor beside it (two lanes back to back face away from each other); flip turns them
    const byX = gm.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0);
    const along = gm.vflip ? -1 : 1;
    gm.lanes.forEach((ln) => {
      const L = r.lanes[ln.i] || {}, k = byX.indexOf(ln.inline ? gm.lanes[ln.root] : ln), left = k > 0 ? ln.x0 - byX[k - 1].x1 : ln.x0, right = k < byX.length - 1 ? byX[k + 1].x0 - ln.x1 : gm.dW - ln.x1;
      let f = right > left + 1 ? 1 : left > right + 1 ? -1 : ((ln.x0 + ln.x1) / 2 <= gm.dW / 2 ? 1 : -1);
      if (L.flip) f = -f;
      ln.runs.forEach((ru) => {
        for (let j = 0; j < ru.n; j++) {
          const jj = ru.i0 + j, ov = (L.pens || {})[jj + 1] || {}, w = ru.ws ? ru.ws[j] : ru.w, off = ru.offs ? ru.offs[j] : j * ru.w, pf = ov.flip ? -f : f;
          pens.push({ code: ln.name + (jj + 1), lane: ln.i, run: ru.k, j: jj, jr: j, type: ru.type, u: f > 0 ? ln.x1 - ru.d / 2 : ln.x0 + ru.d / 2, v: vf(gm.v0 + (ln.voff || 0) + ru.off + off + w / 2), su: ru.d - 14, sv: w - Math.min(10, w * 0.16), w: w, front: [pf, 0], along: [0, along], mirror: ru.pair ? pairMirror(j, pf * along) : ru.pattern ? ru.pattern === MIRROR && (j + (ru.phase || 0)) % 2 === 1 : L.pattern === MIRROR && jj % 2 === 1, h: ru.h, bad: false, outside: false, overlap: false });
        }
      });
    });
    // end rows: pens side by side across the room, counted from the side lane A is on, lettered after the lanes
    // an end row faces into the room, towards the lanes; flip turns it to face its wall
    gm.ends.forEach((e) => { const E = (r.ends || [])[e.k] || {}; let fv = e.at === 'door' ? 1 : -1; if (E.flip) fv = -fv; const fl = fv; fv *= along; e.runs.forEach((ru) => {
      for (let j = 0; j < ru.n; j++) {
        const jj = ru.i0 + j, ov = (E.pens || {})[jj + 1] || {}, w = ru.ws ? ru.ws[j] : ru.w, ul = e.u0 + ru.off + (ru.offs ? ru.offs[j] : j * ru.w) + w / 2;
        pens.push({ code: e.name + (jj + 1), lane: e.i, end: e.k, run: ru.k, j: jj, jr: j, type: ru.type, w: w, front: [0, ov.flip ? -fv : fv], along: [gm.rev ? -1 : 1, 0], mirror: ru.pair ? pairMirror(j, ((ov.flip ? -fv : fv) > 0 ? -1 : 1) * (gm.rev ? -1 : 1)) : ru.pattern ? ru.pattern === MIRROR && (j + (ru.phase || 0)) % 2 === 1 : E.pattern === MIRROR && jj % 2 === 1, u: gm.rev ? gm.dW - ul : ul, v: vf(fl > 0 ? e.v0 + e.depth - ru.d / 2 : e.v0 + ru.d / 2), su: w - Math.min(10, w * 0.16), sv: ru.d - 14, h: ru.h, bad: false, outside: false, overlap: false });
      }
    }); });
    // pens drawn by hand: any shape. Drawn at the far end of one lane they carry on that lane's numbers
    const drawn = [];
    const taken = new Set(gm.lanes.concat(gm.ends).map((x) => x.name));
    let free = gm.lanes.length + gm.ends.length;
    const freeName = () => { while (taken.has(letter(free))) free++; const t = letter(free); taken.add(t); free++; return t; };
    const seen = {};
    (r.pens || []).forEach((s, k) => {
      const t = tm[s.type] || { uses: ['Gestation'], perPen: { Gestation: 1 } };
      const us = s.polygon.map((p) => p[0]), vs = s.polygon.map((p) => p[1]);
      const bu0 = Math.min(...us), bu1 = Math.max(...us), bv0 = Math.min(...vs), bvn = gm.vflip ? gm.dL - Math.max(...vs) : bv0;
      const hits = gm.lanes.filter((ln) => bu1 > ln.x0 + 20 && bu0 < ln.x1 - 20 && bvn < gm.v0 + ln.len + 80 && bvn > gm.v0 + ln.len - 40);
      const lane = hits.length === 1 ? hits[0].i : null;
      let pc;
      if (lane != null) { seen[lane] = (seen[lane] || 0) + 1; pc = gm.lanes[lane].name + (gm.lanes[lane].n + seen[lane]); } else { pc = freeName() + '1'; }
      let cu = 0, cv = 0;
      s.polygon.forEach((p) => { cu += p[0]; cv += p[1]; });
      drawn.push({ code: pc, shape: k, type: s.type, polygon: s.polygon, lane: lane, u: cu / s.polygon.length, v: cv / s.polygon.length, su: Math.max(50, bu1 - bu0), sv: Math.max(50, Math.max(...vs) - bv0), area: Math.abs(polyArea(s.polygon)) / 10000, h: heightOf(t.uses[0]), bad: false, outside: false, overlap: false });
    });
    // red flags: a pen outside the walls, or on top of another pen
    if (r.outline && r.outline.length) {
      pens.forEach((p) => { p.outside = !rectPoly(p.u, p.v, p.su, p.sv).every((c) => inPoly(r.outline, c[0], c[1])); });
      drawn.forEach((p) => { p.outside = !p.polygon.every((c) => inPoly(r.outline, c[0], c[1])); });
    }
    drawn.forEach((p, i) => {
      const hitLane = pens.some((q) => polysOverlap(p.polygon, rectPoly(q.u, q.v, q.su, q.sv)));
      const hitDrawn = drawn.some((q, j) => j !== i && polysOverlap(p.polygon, q.polygon));
      if (hitLane || hitDrawn) p.overlap = true;
      if (hitLane) pens.forEach((q) => { if (polysOverlap(p.polygon, rectPoly(q.u, q.v, q.su, q.sv))) q.overlap = true; });
    });
    pens.concat(drawn).forEach((p) => { p.bad = p.outside || p.overlap; });
    const outN = pens.concat(drawn).filter((p) => p.outside).length;
    const overN = pens.concat(drawn).filter((p) => p.overlap && !p.outside).length;
    if (outN) problems.push(r.name + ': ' + outN + (outN === 1 ? ' pen is' : ' pens are') + ' outside the wall');
    if (overN) problems.push(r.name + ': ' + overN + (overN === 1 ? ' pen overlaps' : ' pens overlap') + ' another');
    let places = 0;
    const byType = {};
    pens.concat(drawn).forEach((p) => { const t = tm[p.type]; if (!t) return; places += typeInfo(t).per; byType[p.type] = (byType[p.type] || 0) + 1; });
    const d = { id: r.id, name: r.name, code: code, section: r.section || '', zone: zone ? zone.id : '', at: r.at, rot: r.rot || 0, aLeft: r.aLeft !== false, door: { wall: wallOfRot(r.rot || 0), x: gm.doorX, offset: r.door && num(r.door.offset) ? r.door.offset : null }, doors: gm.doors, entry: gm.entry, vflip: gm.vflip, geom: gm, fp: fpOf(r, gm), outline: cps, hasOutline: !!(r.outline && r.outline.length), pens: pens, drawn: drawn, places: places, byType: byType, outside: outN, overlaps: overN, empty: !pens.length && !drawn.length, devices: devicesOf(r, cps, pens.concat(drawn)) };
    rooms.push(d); room[r.id] = d;
  });
  // rooms that sit on each other
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) if (overlapBox(rooms[i].fp, rooms[j].fp, 0)) problems.push(rooms[i].name + ' and ' + rooms[j].name + ' overlap');
  // sections hug their rooms (+2 m), zones hug their sections (+3 m)
  const fps = {};
  rooms.forEach((r) => { fps[r.id] = r.fp; });
  const PB = patchBoxes(doc, fps, hints);
  const sections = doc.sections.map((s) => ({ id: s.id, name: s.name, code: s.code, zone: s.zone || '', hull: PB.sec[s.id].hull, empty: PB.sec[s.id].empty, rooms: rooms.filter((r) => r.section === s.id).map((r) => r.id) }));
  const zones = doc.zones.map((z) => ({ id: z.id, name: z.name, code: z.code, hull: PB.zone[z.id].hull, empty: PB.zone[z.id].empty, bare: PB.zone[z.id].bare }));
  const by = {};
  let all = 0, multi = false;
  rooms.forEach((rd) => {
    Object.keys(rd.byType).forEach((tid) => {
      const t = tm[tid], n = rd.byType[tid];
      if (t.uses.length > 1) multi = true;
      t.uses.forEach((u) => { by[u] = (by[u] || 0) + n * (t.perPen[u] != null ? t.perPen[u] : typeInfo(t).per); });
      all += n * typeInfo(t).per;
    });
  });
  const totals = { rooms: rooms.length, places: all, byUse: USES.filter((u) => by[u]).map((u) => ({ use: u, n: by[u] })), multi: multi };
  const types = doc.types.map((t, i) => Object.assign({}, t, typeInfo(t), { color: t.color != null ? t.color : i % 8 }));
  const byId = (a) => { const o = {}; a.forEach((x) => { o[x.id] = x; }); return o; };
  return { types: types, type: byId(types), rooms: rooms, room: room, sections: sections, section: byId(sections), zones: zones, zone: byId(zones), totals: totals, problems: problems };
}

// ---------- positions ----------
let OFFS = null;
function offsets() {
  if (!OFFS) { OFFS = []; for (let dx = -40; dx <= 40; dx++) for (let dz = -40; dz <= 40; dz++) OFFS.push([dx * 100, dz * 100, dx * dx + dz * dz]); OFFS.sort((p, q) => p[2] - q[2]); }
  return OFFS;
}
function footprints(doc) { const tm = typesMap(doc); return doc.rooms.map((r) => ({ r: r, f: r.at ? fpOf(r, roomGeom(r, tm)) : null })); }
// nearest whole-metre shift of dx, dz at which the boxes touch no room outside `moving`
function freeShift(doc, moving, boxes, gap) {
  const others = footprints(doc).filter((e) => e.f && moving.indexOf(e.r) < 0).map((e) => e.f);
  for (const o of offsets()) {
    if (boxes.every((b) => { const s = { x0: b.x0 + o[0], z0: b.z0 + o[1], x1: b.x1 + o[0], z1: b.z1 + o[1] }; return !others.some((q) => overlapBox(s, q, gap)); })) return { dx: o[0], dz: o[1] };
  }
  return { dx: 0, dz: 0 };
}
// where the room's front-left wall corner stands on the site: kept fixed while the walls are reshaped
export function origin(room, tm) {
  const g = roomGeom(room, tm), f = fpOf(room, g);
  const c = { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }, th = quarter(room) * Math.PI / 2;
  const x = -g.W / 2 + g.ou, z = g.L / 2 - g.ov;
  return { x: c.x + x * Math.cos(th) + z * Math.sin(th), z: c.z - x * Math.sin(th) + z * Math.cos(th) };
}
function keepOrigin(doc, room, fn) {
  const tm = typesMap(doc);
  const a = origin(room, tm);
  fn();
  const b = origin(room, tm);
  room.at.x = round(room.at.x + a.x - b.x); room.at.z = round(room.at.z + a.z - b.z);
}
// ---------- a room whose size was not given grows with what is put in it ----------
// A room with an outline keeps the size it was given: its walls never move by themselves. A room without one (open) is at
// least its base size and grows to fit its lanes. It grows away from the wall that stays: the door wall when it gets longer,
// the side away from a lane added on the left or right. Its doors stay where they stand. It never grows into another room.
const GROW_OPS = new Set(['add_lane', 'set_lane', 'add_end_row', 'set_end_row', 'remove_end_row', 'place_lane', 'add_run', 'set_run', 'remove_run', 'split_run', 'remove_lane', 'set_cont', 'move_lane', 'draw_pen', 'add_pillar', 'set_pillar', 'remove_pillar']);
export const roomOpen = (room) => !(room && room.outline && room.outline.length);
// a point of the room (u across, v along its outline, cm) on the farm, cm
export function worldAt(room, g, u, v) {
  const f = fpOf(room, g), c = { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }, th = quarter(room) * Math.PI / 2;
  const x = -g.W / 2 + g.ou + u, z = g.L / 2 - g.ov - v;
  return { x: c.x + x * Math.cos(th) + z * Math.sin(th), z: c.z - x * Math.sin(th) + z * Math.cos(th) };
}
// the rooms this one stands on
function clashNames(d, r) {
  const B = boxesOf(d), me = B.fps[r.id];
  return me ? d.rooms.filter((x) => x.id !== r.id && B.fps[x.id] && hitBox(me, B.fps[x.id])).map((x) => x.name) : [];
}
// a room that grows moves the rooms in its way along, as far as it grew on that side, and they move the ones beyond them:
// the gaps between them stay. All or nothing: when a moved room would then stand on another, nothing moves (null).
function pushAside(d, r, f0, hit0) {
  const tm = typesMap(d), fp = (x) => fpOf(x, roomGeom(x, tm)), f1 = fp(r), E1 = 1;
  const grow = { x1: f1.x1 - f0.x1, x0: f0.x0 - f1.x0, z1: f1.z1 - f0.z1, z0: f0.z0 - f1.z0 };
  const free = d.rooms.filter((x) => x !== r && x.at && hit0.indexOf(x.name) < 0), at0 = new Map();
  const dirOf = (f) => grow.x1 > 0 && f.x0 >= f0.x1 - E1 ? { x: grow.x1, z: 0 } : grow.x0 > 0 && f.x1 <= f0.x0 + E1 ? { x: -grow.x0, z: 0 } : grow.z1 > 0 && f.z0 >= f0.z1 - E1 ? { x: 0, z: grow.z1 } : grow.z0 > 0 && f.z1 <= f0.z0 + E1 ? { x: 0, z: -grow.z0 } : null;
  const back = () => { at0.forEach((a, x) => { x.at.x = a.x; x.at.z = a.z; }); return null; };
  let wave = free.filter((x) => hitBox(f1, fp(x))).map((x) => ({ x: x, v: dirOf(fp(x)) }));
  for (let k = 0; wave.length && k < 60; k++) {
    const next = [];
    for (const w of wave) {
      if (at0.has(w.x)) continue;
      if (!w.v) return back();
      at0.set(w.x, { x: w.x.at.x, z: w.x.at.z });
      w.x.at.x = round(w.x.at.x + w.v.x); w.x.at.z = round(w.x.at.z + w.v.z);
      const fw = fp(w.x);
      free.forEach((y) => { if (!at0.has(y) && hitBox(fw, fp(y))) next.push({ x: y, v: w.v }); });
    }
    wave = next;
  }
  if (wave.length || !at0.size) return back();
  const moved = Array.from(at0.keys());
  if (moved.some((x) => clashNames(d, x).length) || clashNames(d, r).some((nm) => hit0.indexOf(nm) < 0)) return back();
  return moved.map((x) => x.name);
}
const pushedSay = (p) => p[0] + (p.length > 1 ? ' and ' + (p.length - 1) + (p.length > 2 ? ' more rooms' : ' more room') : '') + ' moved over to make room';
function growing(ctx, o, fn) {
  const d = ctx.d, r = o.room != null ? d.rooms.find((x) => x.id === o.room) || d.rooms.find((x) => String(x.name).toLowerCase() === String(o.room).toLowerCase()) : null;
  if (!r || !r.at || !roomOpen(r)) return fn(ctx, o);
  const was = JSON.stringify(r), nch = ctx.changes.length, info0 = ctx.info, hit0 = clashNames(d, r);
  const left = o.op === 'place_lane' && o.beside != null && o.side === 'left';
  const g0 = roomGeom(r, typesMap(d)), f0 = fpOf(r, g0);
  const keepFront = !g0.vflip, pick = (g) => worldAt(r, g, left ? g.W : 0, keepFront ? 0 : g.L);
  const a = pick(g0);
  fn(ctx, o);
  const g1 = roomGeom(r, typesMap(d));
  const dW = g1.W - g0.W, dL = g1.L - g0.L;
  if (!dW && !dL) return;
  const b = pick(g1);
  r.at.x = round(r.at.x + a.x - b.x); r.at.z = round(r.at.z + a.z - b.z);
  // a door's offset runs along its wall from the wall's first corner: front from the left, right from the front, back from the right, left from the back
  const move = (wall, off) => { const k = typeof wall === 'number' ? ((Math.round(wall) % 4) + 4) % 4 : WALL_NAMES.indexOf(wall || 'front'); return off + (k === 0 ? (left ? dW : 0) : k === 2 ? (left ? 0 : dW) : k === 1 ? (keepFront ? 0 : dL) : k === 3 ? (keepFront ? dL : 0) : 0); };
  if (Array.isArray(r.doors)) r.doors.forEach((x) => { if (num(x.offset)) x.offset = round(move(x.wall, x.offset)); });
  else if (r.door && num(r.door.offset)) r.door.offset = round(move('front', r.door.offset));
  let hit = clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0), pushed = null;
  if (hit.length && o.push && (pushed = pushAside(d, r, f0, hit0))) hit = [];
  if (hit.length) {
    const back = JSON.parse(was); Object.keys(r).forEach((k) => { delete r[k]; }); Object.assign(r, back);
    ctx.changes.length = nch; ctx.info = info0;
    fail(hit[0] + ' is in the way: ' + r.name + ' can’t grow into it');
  }
  ctx.changes.push(r.name + (dW > 0 || dL > 0 ? ' grew to ' : ' is now ') + (g1.W / 100) + ' × ' + (g1.L / 100) + ' m');
  if (pushed) ctx.changes.push(pushedSay(pushed));
}

// ---------- ops ----------
class Problem { constructor(m) { this.problem = m; } }
const fail = (m) => { throw new Problem(m); };

function byRef(list, ref, kind) {
  if (ref == null || ref === '') fail('No ' + kind + ' given');
  const key = String(ref).toLowerCase();
  const hit = list.find((x) => x.id === ref) || list.find((x) => String(x.name).toLowerCase() === key) || list.find((x) => x.code && String(x.code).toLowerCase() === key && kind !== 'room');
  if (!hit) fail(kind[0].toUpperCase() + kind.slice(1) + " '" + ref + "' not found");
  return hit;
}
const roomRef = (d, ref) => byRef(d.rooms, ref, 'room');
const typeRef = (d, ref) => byRef(d.types, ref, 'pen type');
// the parts of a pen type: what is fitted in it and where (feeder, drinker, gate and stall banks on a wall; lamp, mat and creep box in a corner; the crate on the floor)
export const PART_KINDS = ['feeder', 'drinker', 'lamp', 'mat', 'box', 'gate', 'stalls', 'crate'];
const PWALLS = ["front", "back", "left", "right"], CORNERS = ['fl', 'fr', 'bl', 'br'];
export const PART_AT = { feeder: PWALLS.concat("middle"), drinker: PWALLS.concat("middle"), gate: PWALLS, stalls: PWALLS.concat("middle"), lamp: CORNERS, mat: CORNERS, box: CORNERS, crate: ['left', 'center', 'right'] };
export function normParts(parts, what) {
  if (!Array.isArray(parts)) fail((what || 'The pen') + ': parts must be a list');
  return parts.map((p, i) => {
    if (!p || PART_KINDS.indexOf(p.kind) < 0) fail((what || 'The pen') + ": part " + (i + 1) + " is a '" + (p && p.kind) + "'; parts are " + PART_KINDS.join(', '));
    const at = p.at == null ? PART_AT[p.kind][0] : p.at;
    if (PART_AT[p.kind].indexOf(at) < 0) fail((what || 'The pen') + ': a ' + p.kind + " goes at " + PART_AT[p.kind].join(', ') + ", not '" + at + "'");
    const o = { kind: p.kind, at: at };
    if (p.pos != null) { if (!num(p.pos) || p.pos < 0 || p.pos > 100) fail('A part sits 0 to 100 percent along its wall, not ' + p.pos); o.pos = round(p.pos); }
    if (p.turn != null && p.turn !== 0) { if ([45, 90, 180, 270].indexOf(p.turn) < 0) fail('A part turns 0, 45, 90, 180 or 270 degrees, not ' + p.turn); o.turn = p.turn; }
    if (p.kind === 'stalls') { const n = p.n == null ? 4 : p.n; if (!(n >= 1 && n <= 40) || n !== Math.floor(n)) fail('A bank is 1 to 40 stalls, not ' + n); o.n = n; }
    if (p.opt && typeof p.opt === 'object') o.opt = clone(p.opt);
    return o;
  });
}
const secRef = (d, ref) => byRef(d.sections, ref, 'section');
const zoneRef = (d, ref) => byRef(d.zones, ref, 'zone');
function uniqueId(list, base) { let id = slug(base), k = 2; while (list.some((x) => x.id === id)) { id = slug(base) + '-' + k; k++; } return id; }
function nextCode(d) { let n = 0; d.zones.forEach((z) => { n = Math.max(n, parseInt(String(z.code).replace(/\D/g, ''), 10) || 0); }); return 'Z' + (n + 1); }
function nextRoomName(d, secId, from) {
  const rs = d.rooms.filter((r) => r.section === secId);
  const ref = from || rs[rs.length - 1];
  let base = ref ? ref.name.replace(/\s*\d+$/, '') : 'Room';
  if (!base) base = 'Room';
  let max = 0;
  rs.forEach((r) => { if (r.name.replace(/\s*\d+$/, '') === base) { const m = /(\d+)$/.exec(r.name); if (m) max = Math.max(max, +m[1]); } });
  return base + ' ' + (max + 1);
}
function nextNum(d, secId) { let n = 0; d.rooms.forEach((r) => { if (r.section === secId) n = Math.max(n, r.num || 0); }); return n + 1; }

// two neighbouring runs of one type are one run; the same type further along the lane stays its own run
// (a run that starts a walkway after the one before it, or is mirrored where the one before is not, stays its own run)
const joinable = (p, u) => !!p && p.type === u.type && !(num(u.gap) && u.gap >= WALK) && (p.pattern || '') === (u.pattern || '') && (!u.pattern || ((p.phase || 0) + p.n) % 2 === (u.phase || 0));
function mergeRuns(l) { const out = []; l.runs.forEach((u) => { const p = out[out.length - 1]; if (joinable(p, u)) p.n += u.n; else out.push(u); }); l.runs = out; }

// a list of { type, n } runs; two neighbours of one type are one run
function normRuns(d, runs, what) {
  if (!Array.isArray(runs) || !runs.length) fail(what + ' has no pens: give runs: [{ type, n }]');
  const out = [];
  runs.forEach((u) => {
    const t = typeRef(d, u.type);
    if (!(u.n >= 1) || u.n !== Math.floor(u.n)) fail(what + ": a run needs a whole number of pens, not '" + u.n + "'");
    const last = out[out.length - 1];
    if (last && last.type === t.id) last.n += u.n; else out.push({ type: t.id, n: u.n });
  });
  return out;
}
const endAt = (at) => { if (at == null || at === 'far' || at === 'door') return at || 'far'; fail("a row goes at 'far' or 'door', not '" + at + "'"); };
function normEnds(d, ends) {
  if (!Array.isArray(ends)) fail('ends must be a list');
  return ends.map((e, i) => { const o = { at: endAt(e.at), runs: normRuns(d, e.runs || (e.type ? [{ type: e.type, n: e.n }] : null), 'Row ' + letter(i)) }; if (e.name) o.name = nameVal(e.name); rowLook(e, o); return o; });
}
function normLanes(d, lanes) {
  if (!Array.isArray(lanes)) fail('lanes must be a list');
  return lanes.map((l, i) => {
    let runs = Array.isArray(l) ? l : (l && l.runs ? l.runs : (l && l.type ? [l] : null));
    if (!runs || !runs.length) fail('Lane ' + letter(i) + ' has no pens: give { runs: [{ type, n }] }');
    // a type may come back anywhere in the lane (3 gilt pens, a stall, 1 gilt pen); only two neighbouring runs of one type are one run
    const out = [];
    runs.forEach((u) => {
      const t = typeRef(d, u.type);
      if (!(u.n >= 1) || u.n !== Math.floor(u.n)) fail("Lane " + letter(i) + ": a run needs a whole number of pens, not '" + u.n + "'");
      const last = out[out.length - 1];
      if (last && last.type === t.id) last.n += u.n; else out.push({ type: t.id, n: u.n });
    });
    const o = { runs: out };
    if (l && !Array.isArray(l) && l.gap != null) o.gap = gapVal(l.gap);
    if (l && !Array.isArray(l) && l.name) o.name = nameVal(l.name);
    if (l && !Array.isArray(l)) rowLook(l, o);
    return o;
  });
}
// how a row's pens stand: fronts turned (flip), every other pen mirrored (pattern), single pens that differ (pens), what the corridor in front is for (gapKind)
const PATTERNS = ['same', 'mirror-pairs'], GAP_KINDS = ['feed', 'dung', 'handling'];
function rowLook(l, o) {
  if (l.flip) o.flip = true;
  if (l.pattern && l.pattern !== 'same') { if (PATTERNS.indexOf(l.pattern) < 0) fail("A lane's pattern is 'same' or 'mirror-pairs', not '" + l.pattern + "'"); o.pattern = l.pattern; }
  if (l.gapKind) { if (GAP_KINDS.indexOf(l.gapKind) < 0) fail("A corridor is a feed, dung or handling alley, not '" + l.gapKind + "'"); o.gapKind = l.gapKind; }
  if (l.pens && typeof l.pens === 'object') { const p = {}; Object.keys(l.pens).forEach((k) => { const v = penLook(l.pens[k]); if (v) p[k] = v; }); if (Object.keys(p).length) o.pens = p; }
}
function penLook(v) {
  if (!v) return null;
  const o = {};
  if (v.flip) o.flip = true;
  if (v.w != null) { if (!num(v.w) || v.w < 20 || v.w > 3000) fail("A pen's width is 20 to 3000 cm, not '" + v.w + "'"); o.w = round(v.w); }
  if (v.gap != null && v.gap !== 0) { if (!num(v.gap) || v.gap < 0 || v.gap > 3000) fail("A cross alley is 0 to 3000 cm wide, not '" + v.gap + "'"); o.gap = round(v.gap); }
  return Object.keys(o).length ? o : null;
}
// a corridor is a width in cm, 0 for back to back
function gapVal(g) { if (!num(g) || g < 0 || g > 3000) fail("A corridor is a width from 0 (back to back) to 3000 cm, not '" + g + "'"); return round(g); }
// a lane's name numbers its pens (C1, C2…): one to three letters
function nameVal(t) { const s = String(t == null ? '' : t).trim().toUpperCase(); if (!/^[A-Z]{1,3}$/.test(s)) fail("A lane's name is one to three letters, like C, not '" + t + "'"); return s; }
function normPoly(poly, what) {
  if (!Array.isArray(poly) || poly.length < 3 || !poly.every((p) => Array.isArray(p) && num(p[0]) && num(p[1]))) fail(what + ' needs at least 3 corners as [across, along] in cm');
  return poly.map((p) => [round(p[0] * 10) / 10, round(p[1] * 10) / 10]);
}
function sideOf(side) { if (['east', 'west', 'north', 'south'].indexOf(side) < 0) fail("side must be east, west, north or south, not '" + side + "'"); return side; }
// a box of the given size placed against `ref` on one side: east/west align the door-side edges, north/south align the left edges
function beside(ref, fw, fl, side, gap) {
  if (side === 'east') return { x: ref.x1 + gap, z: ref.z1 - fl };
  if (side === 'west') return { x: ref.x0 - fw - gap, z: ref.z1 - fl };
  if (side === 'north') return { x: ref.x0, z: ref.z0 - fl - gap };
  return { x: ref.x0, z: ref.z1 + gap };
}
function sizeFor(d, room) { return roomGeom(room, typesMap(d)); }

function placeRoom(ctx, room, at, gap, label) {
  const d = ctx.d;
  const g = sizeFor(d, room);
  room.at = { x: round(at.x), z: round(at.z) };
  const box = { x0: room.at.x, z0: room.at.z, x1: room.at.x + g.fw, z1: room.at.z + g.fl };
  const s = freeShift(d, [room], [box], gap);
  if (s.dx || s.dz) {
    room.at.x += s.dx; room.at.z += s.dz;
    ctx.changes.push(room.name + ' moved ' + (Math.round(Math.hypot(s.dx, s.dz) / 10) / 10) + ' m to stay clear of the next room');
  }
}

function defaultAt(d, section) {
  const tm = typesMap(d);
  const mine = d.rooms.filter((r) => r.at && section && r.section === section.id);
  if (mine.length) { const last = mine[mine.length - 1]; const g = roomGeom(last, tm), f = fpOf(last, g); return { x: f.x1 + 260, z: f.z1 - 0 }; }
  const all = d.rooms.filter((r) => r.at);
  if (all.length) { const b = bboxOf(all.map((r) => fpOf(r, roomGeom(r, tm)))); return { x: b.x0, z: b.z1 + 700 }; }
  return { x: 0, z: 0 };
}

function groupSectionOf(d, rooms, name, code, zoneId) {
  const olds = {};
  rooms.forEach((r) => { olds[r.section] = true; });
  const oldIds = Object.keys(olds).filter(Boolean);
  const sorted = rooms.slice().sort((a, b) => a.at.x - b.at.x);
  let nm = name || 'New section';
  if (!name && oldIds.length === 1 && olds[oldIds[0]]) {
    const o = d.sections.find((s) => s.id === oldIds[0]);
    if (o) { const base = o.name.replace(/\s+[A-Z]$/, ''); for (let k = 1; k < 26; k++) { const t = base + ' ' + letter(k); if (!d.sections.some((s) => s.name === t)) { nm = t; break; } } }
  }
  const os = oldIds.length === 1 ? d.sections.find((s) => s.id === oldIds[0]) : null;
  let cd = code || suggestCode(nm);
  // all of one section's rooms grouped again: it keeps its name and code
  if (!name && os && d.rooms.filter((r) => r.section === os.id).length === rooms.length) { nm = os.name; cd = os.code; }
  // the new section sits in the zone that holds most of its rooms (a tie goes to the first room's zone)
  let zone = zoneId;
  if (zone === undefined) {
    const zoneOfRoom = (r) => { const s0 = r.section ? d.sections.find((x) => x.id === r.section) : null; return s0 ? (s0.zone || '') : (r.zone || ''); };
    const count = {}, first = [];
    rooms.forEach((r) => { const z0 = zoneOfRoom(r); if (count[z0] == null) { count[z0] = 0; first.push(z0); } count[z0]++; });
    let best = first[0];
    first.forEach((z0) => { if (count[z0] > count[best]) best = z0; });
    zone = best || null;
  }
  const sec = { id: uniqueId(d.sections, nm), name: nm, code: cd, zone: zone || null };
  d.sections.push(sec);
  sorted.forEach((r, i) => { r.section = sec.id; delete r.zone; r.num = i + 1; });
  oldIds.forEach((id) => { const s = d.sections.find((x) => x.id === id); if (s && s !== sec && !d.rooms.some((r) => r.section === id)) d.sections.splice(d.sections.indexOf(s), 1); });
  return sec;
}

const storeWall = (room, wi) => (room.outline && room.outline.length ? wi : WALL_NAMES[wi % 4]);
const storeDoor = (room, x) => { const o = { wall: storeWall(room, x.wall), offset: round(x.offset), main: x.main }; if (x.id) o.id = x.id; if (x.to) o.to = x.to; return o; };
function doorRef(g, ref) {
  if (ref === 'main') return g.doors.findIndex((x) => x.main);
  if (!num(ref) || ref < 0 || ref >= g.doors.length) fail('No door ' + (ref == null ? '' : "'" + ref + "'") + ' in that room');
  return ref;
}
// every room of a zone: the rooms of its sections, and the ones standing in it without a section
const roomsInZone = (d, zid) => d.rooms.filter((r) => (r.section ? (d.sections.find((s) => s.id === r.section) || {}).zone === zid : r.zone === zid));
// move whole rooms; they never end up on other rooms or other patches: the nearest clear spot is taken and the change says so
function moveGroup(ctx, d, rooms, dx, dz, what, clash) {
  const base = rooms.map((r) => ({ x: r.at.x, z: r.at.z }));
  const at = (sx, sz) => rooms.forEach((r, i) => { r.at = { x: base[i].x + dx + sx, z: base[i].z + dz + sz }; });
  let hit = null, n = 0;
  for (const o of offsets()) {
    if (n++ > 4500) break;
    at(o[0], o[1]);
    if (!clash(boxesOf(d))) { hit = o; break; }
  }
  if (!hit) { rooms.forEach((r, i) => { r.at = { x: base[i].x, z: base[i].z }; }); fail('There is no clear ground for ' + what + ' there'); }
  if (hit[0] || hit[1]) { const m = Math.round(Math.hypot(hit[0], hit[1]) / 10) / 10; ctx.changes.push(what + ' landed ' + m + ' m from where you dropped it, to stay clear of other rooms'); }
  rooms.forEach((r) => ctx.moved.add(r.id));
}
const hitBox = (a, b) => !!a && !!b && a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const centreOf = (h) => ({ x: round((h.x0 + h.x1) / 2), z: round((h.z0 + h.z1) / 2) });

// a pen type's wall height in cm (the stall's own height for a stall)
const wallHOf = (v) => { if (!num(v) || v < 30 || v > 250) fail('A wall is 30 to 250 cm high, not ' + v); return round(v); };
// a pair type: two pens built together, the second the mirror of the first, so the wall between them carries the shared parts.
// s is the sign of (pen 1's right-hand side) . (the way the lane counts): when it is negative the first pen is the mirrored one
const pairMirror = (j, s) => (s < 0 ? j % 2 === 0 : j % 2 === 1);
const OPS = {
  add_pen_type(ctx, o) {
    const d = ctx.d;
    if (!o.name || !String(o.name).trim()) fail('A pen type needs a name');
    const uses = o.uses || (o.use ? [o.use] : []);
    if (!uses.length) fail("Pen type '" + o.name + "' needs a Used for: one or more of " + USES.join(', '));
    uses.forEach((u) => { if (USES.indexOf(u) < 0) fail("'" + u + "' is not a use. Use stages only: " + USES.join(', ')); });
    if (!(o.w > 0) || !(o.l > 0)) fail("Pen type '" + o.name + "' needs a size: w and l in cm");
    const perPen = {};
    uses.forEach((u) => { const v = o.perPen && o.perPen[u] != null ? o.perPen[u] : (uses.length === 1 && o.per != null ? o.per : null); if (!(v > 0)) fail("Pen type '" + o.name + "': how many pigs per pen for " + u + '?'); perPen[u] = v; });
    const id = o.id || uniqueId(d.types, o.name);
    if (d.types.some((t) => t.id === id || (!t.hidden && !o.hidden && t.name.toLowerCase() === String(o.name).trim().toLowerCase()))) fail("Pen type '" + String(o.name).trim() + "' already exists");
    const nt = { id: id, name: String(o.name).trim(), uses: uses.slice(), perPen: perPen, w: o.w, l: o.l, color: o.color != null ? o.color : d.types.length % 8 };
    if (o.preset) nt.preset = o.preset;
    if (o.mine) nt.mine = true;
    if (o.hidden) nt.hidden = true;
    if (o.spec) nt.spec = clone(o.spec);
    if (o.base) nt.base = o.base;
    if (o.wallH != null) nt.wallH = wallHOf(o.wallH);
    if (o.pair) nt.pair = true;
    if (o.parts) nt.parts = normParts(o.parts, "Pen type '" + o.name + "'");
    d.types.push(nt);
    ctx.made.push(id);
    ctx.changes.push('Pen type ' + o.name + ' added');
  },
  set_pen_type(ctx, o) {
    const t = typeRef(ctx.d, o.type);
    if (o.name) t.name = String(o.name).trim();
    if (o.uses) { o.uses.forEach((u) => { if (USES.indexOf(u) < 0) fail("'" + u + "' is not a use"); }); t.uses = o.uses.slice(); }
    if (o.perPen) t.perPen = Object.assign({}, o.perPen);
    t.uses.forEach((u) => { if (!(t.perPen[u] > 0)) fail("Pen type '" + t.name + "': how many pigs per pen for " + u + '?'); });
    Object.keys(t.perPen).forEach((u) => { if (t.uses.indexOf(u) < 0) delete t.perPen[u]; });
    if (o.w > 0) t.w = o.w;
    if (o.l > 0) t.l = o.l;
    if (o.base) t.base = o.base;
    if (o.wallH != null) t.wallH = wallHOf(o.wallH);
    if (o.pair !== undefined) { if (o.pair) t.pair = true; else delete t.pair; }
    if (o.parts) t.parts = normParts(o.parts, "Pen type '" + t.name + "'");
    if (o.hidden !== undefined) { if (o.hidden) t.hidden = true; else delete t.hidden; }
    if (o.mine) t.mine = true;
    ctx.rebuildAll = true;
    ctx.changes.push('Pen type ' + t.name + ' changed');
  },
  // a copy of a pen type with changes (its parts, size, name): hidden from the tray unless it is kept as a pen type
  copy_pen_type(ctx, o) {
    const d = ctx.d, t = typeRef(d, o.type), nt = clone(t);
    delete nt.preset; delete nt.hidden;
    nt.base = t.base || t.preset || (t.parts ? undefined : t.id);
    if (!nt.base) delete nt.base;
    nt.from = t.id;
    nt.name = o.name ? String(o.name).trim() : t.name;
    if (!nt.name) fail('A pen type needs a name');
    if (o.hidden) nt.hidden = true; else { nt.mine = true; if (d.types.some((x) => !x.hidden && x.name.toLowerCase() === nt.name.toLowerCase())) fail("Pen type '" + nt.name + "' already exists"); }
    nt.id = o.id || uniqueId(d.types, nt.name + (o.hidden ? ' copy' : ''));
    if (d.types.some((x) => x.id === nt.id)) fail("Pen type id '" + nt.id + "' is taken");
    if (o.w > 0) nt.w = o.w;
    if (o.l > 0) nt.l = o.l;
    if (o.wallH != null) nt.wallH = wallHOf(o.wallH);
    if (o.pair !== undefined) { if (o.pair) nt.pair = true; else delete nt.pair; }
    if (o.uses) { o.uses.forEach((u) => { if (USES.indexOf(u) < 0) fail("'" + u + "' is not a use"); }); nt.uses = o.uses.slice(); }
    if (o.perPen) nt.perPen = Object.assign({}, o.perPen);
    else if (o.per != null && nt.uses.length === 1) nt.perPen = { [nt.uses[0]]: o.per };
    nt.uses.forEach((u) => { if (!(nt.perPen[u] > 0)) fail("Pen type '" + nt.name + "': how many pigs per pen for " + u + '?'); });
    Object.keys(nt.perPen).forEach((u) => { if (nt.uses.indexOf(u) < 0) delete nt.perPen[u]; });
    if (o.parts) nt.parts = normParts(o.parts, "Pen type '" + nt.name + "'");
    d.types.push(nt);
    ctx.made.push(nt.id);
    ctx.info = { type: nt.id, name: nt.name };
    ctx.changes.push(o.hidden ? 'An edited copy of ' + t.name : 'Pen type ' + nt.name + ' added');
  },
  set_farm(ctx, o) {
    if (!o.name || !String(o.name).trim()) fail('A farm needs a name');
    ctx.d.name = String(o.name).trim();
    ctx.changes.push('Farm named ' + ctx.d.name);
  },
  add_zone(ctx, o) {
    const d = ctx.d;
    if (!o.name) fail('A zone needs a name');
    const z = { id: o.id || uniqueId(d.zones, o.name), name: o.name, code: o.code || nextCode(d) };
    if (o.at) { if (!num(o.at.x) || !num(o.at.z)) fail('at needs x and z in cm'); z.at = { x: round(o.at.x), z: round(o.at.z) }; }
    d.zones.push(z);
    ctx.changes.push('Zone ' + o.name + ' added');
  },
  add_section(ctx, o) {
    const d = ctx.d;
    if (!o.name) fail('A section needs a name');
    const z = o.zone ? zoneRef(d, o.zone) : null;
    const sc = { id: o.id || uniqueId(d.sections, o.name), name: o.name, code: o.code || suggestCode(o.name), zone: z ? z.id : null };
    if (o.at) { if (!num(o.at.x) || !num(o.at.z)) fail('at needs x and z in cm'); sc.at = { x: round(o.at.x), z: round(o.at.z) }; }
    d.sections.push(sc);
    ctx.changes.push('Section ' + o.name + ' added');
  },
  add_room(ctx, o) {
    const d = ctx.d;
    const sec = o.section ? secRef(d, o.section) : null;
    const z = !sec && o.zone ? zoneRef(d, o.zone) : null;
    const name = o.name && String(o.name).trim() ? String(o.name).trim() : (sec ? nextRoomName(d, sec.id) : 'Room 1');
    if (d.rooms.some((r) => r.name.toLowerCase() === name.toLowerCase())) fail("Room '" + name + "' already exists");
    const r = { id: o.id || uniqueId(d.rooms, name), name: name, section: sec ? sec.id : '', num: o.num || (sec ? nextNum(d, sec.id) : 1), at: null, rot: 0, aLeft: o.aLeft !== false, lanes: [] };
    if (z) r.zone = z.id;
    if (o.aisle != null) r.aisle = o.aisle;
    if (o.lanes) r.lanes = normLanes(d, o.lanes);
    if (o.ends) r.ends = normEnds(d, o.ends);
    if (o.outline) r.outline = normPoly(o.outline, 'outline');
    else if (o.size && num(o.size.w) && num(o.size.l)) { const W = round(o.size.w), L = round(o.size.l); r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; }
    if (o.pens) r.pens = o.pens.map((p) => ({ type: typeRef(d, p.type).id, polygon: normPoly(p.polygon, 'A drawn pen') }));
    if (o.base && num(o.base.l)) r.base = { w: num(o.base.w) ? round(o.base.w) : 0, l: round(o.base.l) };
    if (o.door) {
      if (o.door.wall != null) { if (!(o.door.wall in WALLS)) fail("door.wall must be north, east, south or west, not '" + o.door.wall + "'"); r.rot = WALLS[o.door.wall] * 90; } else if (num(o.rot)) r.rot = (((Math.round(o.rot / 90)) % 4) + 4) % 4 * 90;
      if (num(o.door.offset)) r.door = { offset: o.door.offset };
    } else if (num(o.rot)) r.rot = (((Math.round(o.rot / 90)) % 4) + 4) % 4 * 90;
    let at;
    if (o.at === 'auto') { d.rooms.push(r); ctx.rebuild.add(r.id); ctx.changes.push('Room ' + name + ' added'); return; }
    if (o.at) { if (!num(o.at.x) || !num(o.at.z)) fail('at needs x and z in cm'); at = o.at; } else if (o.near) {
      const ref = roomRef(d, o.near.room), side = sideOf(o.near.side || 'east'), g = sizeFor(d, r);
      at = beside(fpOf(ref, sizeFor(d, ref)), g.fw, g.fl, side, num(o.near.gap) ? o.near.gap : 260);
    } else at = defaultAt(d, sec);
    d.rooms.push(r);
    placeRoom(ctx, r, at, 0);
    ctx.rebuild.add(r.id);
    ctx.changes.push('Room ' + name + ' added');
  },
  set_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (o.aLeft != null) r.aLeft = !!o.aLeft;
    if (o.aisle !== undefined) { if (o.aisle === null) delete r.aisle; else r.aisle = o.aisle; }
    if (o.name) r.name = o.name;
    if (o.num != null) r.num = o.num;
    if (o.base !== undefined) { if (o.base === null) delete r.base; else r.base = { w: num(o.base.w) ? round(o.base.w) : 0, l: round(o.base.l) }; }
    if (o.section !== undefined) { const s = o.section ? secRef(d, o.section) : null; if (!s) r.section = ''; else if (r.section !== s.id) { r.section = s.id; delete r.zone; r.num = nextNum(d, s.id); } }
    ctx.rebuild.add(r.id);
    ctx.changes.push('Room ' + r.name + ' changed');
  },
  set_lanes(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    r.lanes = normLanes(d, o.lanes);
    ctx.rebuild.add(r.id);
    ctx.changes.push(r.name + ' now has ' + r.lanes.length + (r.lanes.length === 1 ? ' lane' : ' lanes'));
  },
  // a lane at a place: behind lane 'after' (back to back unless a corridor is given) or before lane 'before'; at the end otherwise.
  // Lanes are lettered by place, so the lanes after it move on a letter; a lane with its own name keeps it
  add_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    r.lanes = r.lanes || [];
    const runs = normRuns(d, o.runs || (o.type != null ? [{ type: o.type, n: o.n }] : null), 'The new lane');
    const before = rowNames(r);
    let at = r.lanes.length;
    if (o.after != null) at = laneIndex(r, o.after) + 1; else if (o.before != null) at = laneIndex(r, o.before);
    const ln = { runs: runs };
    if (o.gap != null) ln.gap = gapVal(o.gap); else if (o.after != null) ln.gap = 0;
    if (o.name) { const nm = nameVal(o.name); if (before.indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name); ln.name = nm; }
    r.lanes.splice(at, 0, ln);
    const after = rowNames(r);
    ctx.rebuild.add(r.id);
    const where = o.after != null ? ' behind lane ' + before[at - 1] : o.before != null ? ' in front of lane ' + before[at] : '';
    ctx.changes.push('Lane ' + after[at] + ' added' + where + renameNote(before, after, at, 1));
  },
  // one lane (or end row) by its index or name: its name, and the corridor in front of it (null: the room's)
  set_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const i = rowIndex(r, o.lane), rows = (r.lanes || []).concat(r.ends || []), row = rows[i], names = rowNames(r), was = names[i];
    const said = [];
    if (o.name !== undefined) {
      if (o.name === null || o.name === '') { delete row.name; } else {
        const nm = nameVal(o.name);
        if (names.some((x, k) => x === nm && k !== i)) fail('Lane ' + nm + ' is already in ' + r.name + '. Give this one another name');
        row.name = nm;
      }
      const now = rowNames(r);
      // pens keep their devices: a feed line or camera that served C3 serves the same pen under its new name
      if (now[i] !== was) {
        (r.lanes || []).forEach((l) => { if (l.inline && l.inline.of === was) l.inline.of = now[i]; });
        (r.devices || []).forEach((x) => {
          const mv = (c) => { const m = /^([A-Z]+)(\d+)$/.exec(String(c)); if (!m) return c; const k = names.indexOf(m[1]); return k >= 0 && now[k] !== m[1] ? now[k] + m[2] : c; };
          if (Array.isArray(x.pens)) x.pens = x.pens.map(mv);
          if (x.pen) x.pen = mv(x.pen);
        });
        said.push((i < (r.lanes || []).length ? 'Lane ' : 'Row ') + was + ' is now ' + now[i] + ' · pens ' + now[i] + '1, ' + now[i] + '2…' + renameNote(names, now, i, 0));
      }
    }
    if (o.gap !== undefined) {
      if (i >= (r.lanes || []).length) fail('A row at the end of the room has no corridor of its own');
      if (i === 0) fail('Lane ' + was + ' is the first lane: its side of the room is the wall aisle');
      if (o.gap === null) delete row.gap; else row.gap = gapVal(o.gap);
      const g = gapOf(r, aisleOf(r), i);
      said.push(g === 0 ? 'Lanes ' + names[i - 1] + ' and ' + names[i] + ' back to back' : g + ' cm corridor between lanes ' + names[i - 1] + ' and ' + names[i]);
    }
    if (o.flip !== undefined) {
      if (o.flip) row.flip = true; else delete row.flip;
      said.push((i < (r.lanes || []).length ? 'Lane ' : 'Row ') + names[i] + (o.flip ? ' faces the other way' : ' faces its usual way'));
    }
    if (o.pattern !== undefined) {
      if (!o.pattern || o.pattern === 'same') delete row.pattern; else { if (PATTERNS.indexOf(o.pattern) < 0) fail("A lane's pattern is 'same' or 'mirror-pairs', not '" + o.pattern + "'"); row.pattern = o.pattern; }
      said.push((i < (r.lanes || []).length ? 'Lane ' : 'Row ') + names[i] + (row.pattern ? ': pens in mirrored pairs' : ': every pen the same way'));
    }
    if (o.gapKind !== undefined) {
      if (i >= (r.lanes || []).length || i === 0) fail('Only a corridor between two lanes has a kind');
      if (!o.gapKind) delete row.gapKind; else { if (GAP_KINDS.indexOf(o.gapKind) < 0) fail("A corridor is a feed, dung or handling alley, not '" + o.gapKind + "'"); row.gapKind = o.gapKind; }
      said.push('The corridor between lanes ' + names[i - 1] + ' and ' + names[i] + (row.gapKind ? ' is a ' + row.gapKind + ' alley' : ' has no kind'));
    }
    if (!said.length) fail('set_lane needs a name, gap, flip, pattern or gapKind');
    ctx.rebuild.add(r.id);
    said.forEach((x) => ctx.changes.push(x));
  },
  // one pen that differs from the others in its row: turned the other way, or another width (round a pillar, by a door). null clears
  set_pen(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), m = /^([A-Za-z]+)(\d+)$/.exec(String(o.pen || '').trim());
    if (!m) fail("A pen is its lane's name and number, like C5, not '" + o.pen + "'");
    const i = rowIndex(r, m[1]), row = ((r.lanes || []).concat(r.ends || []))[i], k = +m[2], total = row.runs.reduce((a, u) => a + u.n, 0);
    if (k < 1 || k > total) fail('Pen ' + o.pen + ' not found in ' + r.name);
    const cur = Object.assign({}, (row.pens || {})[k]);
    if (o.flip !== undefined) { if (o.flip) cur.flip = true; else delete cur.flip; }
    if (o.w !== undefined) { if (o.w === null) delete cur.w; else cur.w = penLook({ w: o.w }).w; }
    if (o.gap !== undefined) { if (!o.gap) delete cur.gap; else cur.gap = penLook({ gap: o.gap }).gap; }
    // another pen type for this one pen: its run splits round it (12 stalls, a boar pen, 12 stalls)
    let typed = '';
    if (o.type != null) {
      const t = typeRef(d, o.type), out = [];
      let a = 0;
      row.runs.forEach((u) => { const b = a + u.n; if (k > a && k <= b && u.type !== t.id) { const n1 = k - a - 1, n2 = b - k; if (n1) out.push({ type: u.type, n: n1 }); out.push({ type: t.id, n: 1 }); if (n2) out.push({ type: u.type, n: n2 }); } else out.push({ type: u.type, n: u.n }); a = b; });
      row.runs = normRuns(d, out, 'The row');
      typed = ' is a ' + t.name.toLowerCase();
    }
    row.pens = row.pens || {};
    if (Object.keys(cur).length) row.pens[k] = cur; else delete row.pens[k];
    if (!Object.keys(row.pens).length) delete row.pens;
    ctx.rebuild.add(r.id);
    const nm = rowNames(r)[i] + k;
    if (typed) { ctx.changes.push('Pen ' + nm + typed); return; }
    if (cur.gap && o.gap !== undefined) { ctx.changes.push(cur.gap + ' cm cross alley before pen ' + nm); return; }
    if (o.gap !== undefined && !o.w && o.flip === undefined) { ctx.changes.push('No cross alley before pen ' + nm); return; }
    ctx.changes.push('Pen ' + nm + (cur.w ? ' is ' + cur.w + ' cm wide' : '') + (cur.flip ? (cur.w ? ' and' : '') + ' faces the other way' : '') + (!cur.w && !cur.flip ? ' is like the rest of its row' : ''));
  },
  // a pillar (a post or column) in the room, at u, v in cm. Lane pens on its line move along past it
  add_pillar(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (!num(o.u) || !num(o.v)) fail('A pillar needs u and v in cm');
    const sz = o.size == null ? PILLAR : o.size;
    if (!num(sz) || sz < 10 || sz > 300) fail("A pillar is 10 to 300 cm across, not '" + o.size + "'");
    r.pillars = r.pillars || [];
    r.pillars.push(sz === PILLAR ? { u: round(o.u), v: round(o.v) } : { u: round(o.u), v: round(o.v), s: round(sz) });
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pillar added to ' + r.name);
  },
  set_pillar(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), p = (r.pillars || [])[o.pillar];
    if (!p) fail('Pillar not found in ' + r.name);
    if (num(o.u)) p.u = round(o.u);
    if (num(o.v)) p.v = round(o.v);
    if (o.size != null) { if (!num(o.size) || o.size < 10 || o.size > 300) fail("A pillar is 10 to 300 cm across, not '" + o.size + "'"); if (round(o.size) === PILLAR) delete p.s; else p.s = round(o.size); }
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pillar ' + (o.size != null ? 'is ' + (p.s || PILLAR) + ' cm across' : 'moved'));
  },
  remove_pillar(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (!(r.pillars || [])[o.pillar]) fail('Pillar not found in ' + r.name);
    r.pillars.splice(o.pillar, 1);
    if (!r.pillars.length) delete r.pillars;
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pillar removed');
  },
  // the room's size, in cm: its walls become that rectangle and stay put when lanes come or go. w: null lets the room fit its pens again
  set_room_size(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (o.w === null) { keepOrigin(d, r, () => { delete r.outline; }); ctx.rebuild.add(r.id); ctx.changes.push(r.name + ' fits its pens'); return; }
    if (!num(o.w) || !num(o.l) || o.w < 100 || o.l < 100 || o.w > 30000 || o.l > 30000) fail('A room size is w and l in cm, from 100 to 30000');
    const W = round(o.w), L = round(o.l), was = r.outline, wat = r.at && { x: r.at.x, z: r.at.z }, f0 = r.at ? fpOf(r, roomGeom(r, typesMap(d))) : null;
    keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; });
    let pushed = null;
    if (o.clear && roomClash(d, r) && !(o.push && f0 && (pushed = pushAside(d, r, f0, [])))) { if (was) r.outline = was; else delete r.outline; if (wat) r.at = wat; fail('The room next to it is in the way'); }
    ctx.rebuild.add(r.id);
    ctx.changes.push(r.name + ' is ' + (W / 100) + ' × ' + (L / 100) + ' m');
    if (pushed) ctx.changes.push(pushedSay(pushed));
  },
  add_end_row(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const e = { at: endAt(o.at), runs: normRuns(d, o.runs || (o.type != null ? [{ type: o.type, n: o.n }] : null), 'The row') };
    r.ends = r.ends || [];
    r.ends.push(e);
    ctx.rebuild.add(r.id);
    ctx.changes.push('Row ' + nameAt(r, (r.lanes || []).length + r.ends.length - 1) + ' added to ' + r.name);
  },
  set_end_row(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const k = o.end;
    if (!(r.ends || [])[k]) fail('Row ' + (k == null ? '' : "'" + (typeof k === 'number' ? nameAt(r, (r.lanes || []).length + k) : k) + "' ") + 'not found in ' + r.name);
    if (o.runs) r.ends[k].runs = normRuns(d, o.runs, 'Row ' + nameAt(r, (r.lanes || []).length + k));
    if (o.at != null) r.ends[k].at = endAt(o.at);
    ctx.rebuild.add(r.id);
    ctx.changes.push('Row ' + nameAt(r, (r.lanes || []).length + k) + ' of ' + r.name + ' changed');
  },
  remove_end_row(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const k = o.end;
    if (!(r.ends || [])[k]) fail('Row not found in ' + r.name);
    const L0 = (r.lanes || []).length, before = rowNames(r);
    r.ends.splice(k, 1);
    if (!r.ends.length) delete r.ends;
    ctx.rebuild.add(r.id);
    ctx.changes.push('Row ' + before[L0 + k] + ' removed' + renameNote(before, rowNames(r), L0 + k, -1));
  },
  add_device(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (!deviceKind(o.kind)) fail("A device is one of: " + DEVICE_KINDS.map((x) => x.id).join(', '));
    const x = { id: o.id || 'dev' + Math.random().toString(36).slice(2, 7), kind: o.kind };
    if (deviceKind(o.kind).serves === 'pens') x.pens = (Array.isArray(o.pens) ? o.pens : (o.pen ? [o.pen] : [])).map(String);
    else if (o.pen) x.pen = String(o.pen);
    else if (o.wall != null) { x.wall = o.wall; x.offset = num(o.offset) ? round(o.offset) : undefined; if (x.offset === undefined) delete x.offset; }
    else { x.u = round(num(o.u) ? o.u : 0); x.v = round(num(o.v) ? o.v : 0); }
    if (o.code) x.code = String(o.code).trim();
    if (o.model) x.model = String(o.model).trim();
    r.devices = r.devices || [];
    r.devices.push(x);
    ctx.made.push(x.id);
    ctx.rebuild.add(r.id);
    ctx.changes.push(deviceKind(o.kind).name + ' added to ' + r.name);
  },
  move_device(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), x = (r.devices || []).find((q) => q.id === o.device);
    if (!x) fail('Device not found in ' + r.name);
    delete x.pen; delete x.wall; delete x.offset; delete x.u; delete x.v;
    if (o.pen) x.pen = String(o.pen);
    else if (o.wall != null) { x.wall = o.wall; if (num(o.offset)) x.offset = round(o.offset); }
    else { x.u = round(num(o.u) ? o.u : 0); x.v = round(num(o.v) ? o.v : 0); }
    ctx.rebuild.add(r.id);
    ctx.changes.push(deviceKind(x.kind).name + ' of ' + r.name + ' moved');
  },
  // the code on the device's label binds this spot to the real device; the model says what it is
  set_device(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), x = (r.devices || []).find((q) => q.id === o.device);
    if (!x) fail('Device not found in ' + r.name);
    ['code', 'model'].forEach((k) => { if (o[k] === undefined) return; const v = String(o[k] == null ? '' : o[k]).trim(); if (v) x[k] = v; else delete x[k]; });
    ctx.changes.push(deviceKind(x.kind).name + ' of ' + r.name + (x.code ? ' bound to ' + x.code : ' not bound'));
  },
  set_device_pens(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), x = (r.devices || []).find((q) => q.id === o.device);
    if (!x) fail('Device not found in ' + r.name);
    if ((deviceKind(x.kind) || {}).serves !== 'pens') fail('A ' + (deviceKind(x.kind) || { name: 'device' }).name.toLowerCase() + ' serves the room or a spot, not pens');
    if (!Array.isArray(o.pens)) fail('pens is a list of pen codes');
    delete x.pen;
    x.pens = [...new Set(o.pens.map(String))];
    ctx.rebuild.add(r.id);
    ctx.changes.push(deviceKind(x.kind).name + ' of ' + r.name + ' serves ' + (x.pens.length ? penRanges(x.pens) : 'no pens'));
  },
  remove_device(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), k = (r.devices || []).findIndex((q) => q.id === o.device);
    if (k < 0) fail('Device not found in ' + r.name);
    const kd = deviceKind(r.devices[k].kind);
    r.devices.splice(k, 1);
    if (!r.devices.length) delete r.devices;
    ctx.rebuild.add(r.id);
    ctx.changes.push((kd ? kd.name : 'Device') + ' removed from ' + r.name);
  },
  add_door(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), cps = cornersOf(r, g);
    const wi = wallIndex(r, cps, o.wall == null ? 'right' : o.wall);
    if (wi < 0) fail("wall must be front, right, back or left, not '" + o.wall + "'");
    const e = edgeOf(cps, wi);
    if (e.len < 2 * DOOR_EDGE) fail('That wall is too short for a door');
    const free = (off) => !g.doors.some((x) => x.wall === wi && Math.abs(x.offset - off) < DOOR_W + DOOR_GAP);
    let off = Math.min(e.len - DOOR_EDGE, Math.max(DOOR_EDGE, num(o.offset) ? o.offset : e.len / 2));
    if (!free(off)) {
      if (num(o.offset)) fail('There is a door there already');
      const step = DOOR_W + DOOR_GAP + 20;
      let found = null;
      for (let k = 1; k < 40 && found == null; k++) [e.len / 2 + k * step, e.len / 2 - k * step].forEach((c) => { if (found == null && c >= DOOR_EDGE && c <= e.len - DOOR_EDGE && free(c)) found = c; });
      if (found == null) fail('There is no room for another door on that wall');
      off = found;
    }
    const list = g.doors.map((x) => storeDoor(r, x));
    list.push({ wall: storeWall(r, wi), offset: round(off), main: false });
    r.doors = list; delete r.door;
    ctx.rebuild.add(r.id);
    ctx.changes.push('Door added to ' + r.name);
  },
  move_door(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), cps = cornersOf(r, g);
    const k = doorRef(g, o.door);
    const cur = g.doors[k];
    let wi = cur.wall;
    if (o.wall != null) { wi = wallIndex(r, cps, o.wall); if (wi < 0) fail("wall must be front, right, back or left, not '" + o.wall + "'"); }
    const e = edgeOf(cps, wi);
    if (e.len < 2 * DOOR_EDGE) fail('That wall is too short for a door');
    const off = Math.min(e.len - DOOR_EDGE, Math.max(DOOR_EDGE, num(o.offset) ? o.offset : (wi === cur.wall ? cur.offset : e.len / 2)));
    if (g.doors.some((x, i) => i !== k && x.wall === wi && Math.abs(x.offset - off) < DOOR_W + DOOR_GAP)) fail('There is a door there already');
    const list = g.doors.map((x) => storeDoor(r, x));
    list[k] = { wall: storeWall(r, wi), offset: round(off), main: cur.main };
    r.doors = list; delete r.door;
    ctx.rebuild.add(r.id);
    ctx.changes.push((cur.main ? 'Main door' : 'Door') + ' of ' + r.name + ' moved');
  },
  remove_door(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d));
    const k = doorRef(g, o.door);
    if (g.doors.length < 2) fail('A room needs a door');
    if (g.doors[k].main) fail('Make another door the main door first');
    const list = g.doors.map((x) => storeDoor(r, x));
    list.splice(k, 1);
    r.doors = list; delete r.door;
    ctx.rebuild.add(r.id);
    ctx.changes.push('Door removed from ' + r.name);
  },
  set_main_door(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d));
    const k = doorRef(g, o.door);
    if (g.doors[k].main) fail('That is the main door already');
    const list = g.doors.map((x) => storeDoor(r, x));
    list.forEach((x, i) => { x.main = i === k; });
    r.doors = list; delete r.door;
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pens of ' + r.name + ' are now numbered from the new main door');
  },
  set_outline(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    keepOrigin(d, r, () => { if (o.outline == null) delete r.outline; else r.outline = normPoly(o.outline, 'outline'); });
    ctx.rebuild.add(r.id);
    ctx.changes.push(o.outline == null ? 'Walls of ' + r.name + ' back to a rectangle' : 'Walls of ' + r.name + ' reshaped (' + r.outline.length + ' corners)');
  },
  draw_pen(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const t = typeRef(d, o.type);
    r.pens = r.pens || [];
    r.pens.push({ type: t.id, polygon: normPoly(o.polygon, 'A drawn pen') });
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pen drawn in ' + r.name);
  },
  move_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const tm = typesMap(d);
    let at;
    if (o.at) at = o.at; else if (o.by) at = { x: r.at.x + o.by.x, z: r.at.z + o.by.z }; else if (o.near) {
      const ref = roomRef(d, o.near.room), side = sideOf(o.near.side || 'east'), g = roomGeom(r, tm);
      at = beside(fpOf(ref, roomGeom(ref, tm)), g.fw, g.fl, side, num(o.near.gap) ? o.near.gap : 260);
    } else fail('move_room needs at, by or near');
    if (o.exact) r.at = { x: round(at.x), z: round(at.z) }; else placeRoom(ctx, r, at, 0);
    ctx.moved.add(r.id);
  },
  // ----- paths on the site between rooms: points [x, z] in cm, site coordinates (as a room's at). Suggested ones are marked auto until the farmer keeps or deletes them -----
  add_path(ctx, o) {
    const d = ctx.d, pts = o.pts;
    if (!Array.isArray(pts) || pts.length < 2) fail('A path has two points at least');
    pts.forEach((p) => { if (!Array.isArray(p) || !num(p[0]) || !num(p[1])) fail('A path point is [x, z] in cm'); });
    const clean = []; pts.forEach((p) => { const q = [round(p[0]), round(p[1])], l = clean[clean.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) clean.push(q); });
    if (clean.length < 2) fail('A path has two points at least');
    d.paths = d.paths || [];
    let id = o.id; if (!id) { let k = d.paths.length + 1; while (d.paths.some((p) => p.id === 'p' + k)) k++; id = 'p' + k; }
    if (d.paths.some((p) => p.id === id)) fail('There is a path ' + id + ' already');
    const np = o.auto ? { id: id, pts: clean, auto: true } : { id: id, pts: clean };
    if (o.w != null) { if (!num(o.w) || o.w < 60 || o.w > 600) fail('A path is 0.6 to 6 m wide'); if (round(o.w) !== 120) np.w = round(o.w); }
    d.paths.push(np);
    ctx.info = { id: id }; ctx.site = true;
    ctx.changes.push(o.auto ? 'A path suggested' : 'A path drawn');
  },
  remove_path(ctx, o) {
    const d = ctx.d, i = (d.paths || []).findIndex((p) => p.id === o.id);
    if (i < 0) fail('No path ' + o.id);
    d.paths.splice(i, 1); ctx.site = true; ctx.changes.push('A path deleted');
  },
  // the suggested paths go (the drawn ones stay): before suggesting again
  clear_auto_paths(ctx) {
    const d = ctx.d, n = (d.paths || []).filter((p) => p.auto).length;
    d.paths = (d.paths || []).filter((p) => !p.auto); ctx.site = true;
    ctx.changes.push(n ? n + (n === 1 ? ' suggested path' : ' suggested paths') + ' cleared' : 'No suggested paths');
  },
  move_zone(ctx, o) {
    const d = ctx.d, z = zoneRef(d, o.zone);
    if (!num(o.dx) || !num(o.dz)) fail('move_zone needs dx and dz in cm');
    const dx = round(o.dx), dz = round(o.dz);
    if (!dx && !dz) return;
    const rooms = roomsInZone(d, z.id);
    const own = d.sections.filter((s) => s.zone === z.id);
    const shiftAt = (e, k) => { if (e.at) e.at = { x: e.at.x + k * dx, z: e.at.z + k * dz }; };
    if (rooms.length) {
      moveGroup(ctx, d, rooms, dx, dz, z.name, (B) => {
        const mine = B.zone[z.id] && B.zone[z.id].hull;
        if (d.zones.some((x) => x.id !== z.id && B.zone[x.id] && hitBox(mine, B.zone[x.id].hull))) return true;
        if (d.sections.some((s) => !s.zone && hitBox(mine, B.sec[s.id].hull))) return true;
        return d.rooms.some((r) => !r.section && !r.zone && B.fps[r.id] && hitBox(mine, B.fps[r.id]));
      });
    }
    // a zone or section with nothing in it is a placeholder: it moves with the zone
    own.forEach((e) => shiftAt(e, 1)); shiftAt(z, 1);
    if (!rooms.length) {
      const B = boxesOf(d), mine = B.zone[z.id] && B.zone[z.id].hull;
      if (d.zones.some((x) => x.id !== z.id && B.zone[x.id] && hitBox(mine, B.zone[x.id].hull))) { own.forEach((e) => shiftAt(e, -1)); shiftAt(z, -1); fail('Another zone is in the way there'); }
    }
    ctx.changes.push('Zone ' + z.name + ' moved');
  },
  move_section(ctx, o) {
    const d = ctx.d, s = secRef(d, o.section);
    if (!num(o.dx) || !num(o.dz)) fail('move_section needs dx and dz in cm');
    const dx = round(o.dx), dz = round(o.dz);
    let z = s.zone || '';
    if (o.zone !== undefined) z = o.zone ? zoneRef(d, o.zone).id : '';
    const was = s.zone || '';
    if (!dx && !dz && z === was) return;
    const rooms = d.rooms.filter((r) => r.section === s.id);
    s.zone = z || null;
    try {
      if (rooms.length) {
        moveGroup(ctx, d, rooms, dx, dz, s.name, (B) => {
          const mine = B.sec[s.id].hull;
          if (d.sections.some((x) => x.id !== s.id && hitBox(mine, B.sec[x.id].hull))) return true;
          if (d.rooms.some((r) => !r.section && B.fps[r.id] && hitBox(mine, B.fps[r.id]))) return true;
          const mz = z && B.zone[z] ? B.zone[z].hull : null;
          return !!mz && d.zones.some((x) => x.id !== z && B.zone[x.id] && hitBox(mz, B.zone[x.id].hull));
        });
      } else if (s.at) s.at = { x: s.at.x + dx, z: s.at.z + dz };
      else { const c = centreOf(boxesOf(d).sec[s.id].hull); s.at = { x: c.x + dx, z: c.z + dz }; }
    } catch (e) { s.zone = was || null; throw e; }
    if (z !== was) rooms.forEach((r) => { delete r.zone; });
    const zn = z ? d.zones.find((x) => x.id === z) : null;
    ctx.changes.push('Section ' + s.name + (z !== was ? ' moved to ' + (zn ? zn.name : 'no zone') : ' moved'));
  },
  copy_room(ctx, o) {
    const d = ctx.d, src = roomRef(d, o.room);
    const times = o.times == null ? 1 : o.times;
    if (!(times >= 1) || times !== Math.floor(times)) fail('times must be a whole number of copies');
    const side = sideOf(o.side || 'east'), gap = num(o.gap) ? o.gap : 260;
    const tm = typesMap(d);
    let prev = src;
    const made = [];
    for (let k = 0; k < times; k++) {
      const c = clone(src);
      c.name = nextRoomName(d, src.section, src);
      c.id = uniqueId(d.rooms, c.name);
      c.num = nextNum(d, src.section);
      const g = roomGeom(c, tm), pf = fpOf(prev, roomGeom(prev, tm));
      const at = o.by ? { x: prev.at.x + o.by.x, z: prev.at.z + o.by.z } : beside(pf, g.fw, g.fl, side, gap);
      c.at = { x: round(at.x), z: round(at.z) };
      // neighbours that stand where the copy goes make room: the copy and everything beyond it in that row shift on
      if (o.shove) {
        const box = { x0: c.at.x, z0: c.at.z, x1: c.at.x + g.fw, z1: c.at.z + g.fl };
        const row = footprints(d).filter((e) => e.f && e.r !== c && e.f.z1 > box.z0 && e.f.z0 < box.z1 && e.f.x0 >= box.x0 - 1);
        if (row.some((e) => overlapBox(e.f, box, 0))) { const dx = g.fw + gap; row.forEach((e) => { e.r.at.x += dx; }); }
        d.rooms.push(c);
      } else { d.rooms.push(c); if (!o.exact) placeRoom(ctx, c, c.at, 0); }
      ctx.rebuild.add(c.id);
      made.push(c); prev = c;
    }
    ctx.made = ctx.made.concat(made.map((c) => c.id));
    ctx.changes.push(made.length === 1 ? made[0].name + ' added' : made[0].name + ' to ' + made[made.length - 1].name + ' added');
  },
  rename(ctx, o) {
    const d = ctx.d;
    if (!o.name) fail('rename needs a name');
    if (o.room) { const r = roomRef(d, o.room); r.name = o.name; ctx.rebuild.add(r.id); } else if (o.section) { const s = secRef(d, o.section); s.name = o.name; if (o.code) s.code = String(o.code).toUpperCase().slice(0, 3); } else if (o.zone) { const z = zoneRef(d, o.zone); z.name = o.name; if (o.code) z.code = o.code; } else if (o.type) { typeRef(d, o.type).name = o.name; } else fail('rename needs room, section, zone or type');
    ctx.changes.push('Renamed to ' + o.name);
  },
  group(ctx, o) {
    const d = ctx.d;
    if (o.as === 'zone' || (o.sections && !o.rooms)) {
      const secs = (o.sections || []).map((s) => secRef(d, s));
      if (!secs.length) fail('group into a zone needs sections');
      const old = {};
      const z = { id: o.id || uniqueId(d.zones, o.name || 'New zone'), name: o.name || 'New zone', code: o.code || nextCode(d) };
      secs.forEach((s) => { if (s.zone) old[s.zone] = true; s.zone = z.id; });
      d.zones.push(z);
      Object.keys(old).forEach((id) => { const zz = d.zones.find((x) => x.id === id); if (zz && zz !== z && !d.sections.some((s) => s.zone === id) && !d.rooms.some((r) => !r.section && r.zone === id)) d.zones.splice(d.zones.indexOf(zz), 1); });
      ctx.made = [z.id];
      ctx.changes.push('Zone ' + z.name + ' made from ' + secs.length + (secs.length === 1 ? ' section' : ' sections'));
      return;
    }
    const rooms = (o.rooms || []).map((r) => roomRef(d, r));
    if (!rooms.length) fail('group needs rooms');
    let zoneId;
    if (o.zone) zoneId = zoneRef(d, o.zone).id;
    const s = groupSectionOf(d, rooms, o.name, o.code, zoneId);
    ctx.made = [s.id];
    rooms.forEach((r) => ctx.rebuild.add(r.id));
    ctx.changes.push('Section ' + s.name + ' made from ' + rooms.length + (rooms.length === 1 ? ' room' : ' rooms'));
  },
  ungroup(ctx, o) {
    const d = ctx.d;
    if (o.section) {
      const s = secRef(d, o.section);
      d.rooms.forEach((r) => { if (r.section === s.id) { r.section = ''; if (s.zone) r.zone = s.zone; } });
      d.sections.splice(d.sections.indexOf(s), 1);
      ctx.changes.push('Section ' + s.name + ' ungrouped · the rooms stay');
    } else if (o.zone) {
      const z = zoneRef(d, o.zone);
      d.sections.forEach((s) => { if (s.zone === z.id) s.zone = null; });
      d.rooms.forEach((r) => { if (r.zone === z.id) delete r.zone; });
      d.zones.splice(d.zones.indexOf(z), 1);
      ctx.changes.push('Zone ' + z.name + ' ungrouped · the sections stay');
    } else fail('ungroup needs section or zone');
  },
  remove(ctx, o) {
    const d = ctx.d;
    if (o.pen != null) {
      const r = roomRef(d, o.room);
      const D = derive(d), rd = D.room[r.id];
      const p = rd.pens.find((x) => x.code === o.pen) || rd.drawn.find((x) => x.code === o.pen);
      if (!p) fail("Pen '" + o.pen + "' not found in " + r.name);
      if (p.shape != null) r.pens.splice(p.shape, 1);
      else {
        const l = p.end != null ? r.ends[p.end] : r.lanes[p.lane], total = l.runs.reduce((a, u) => a + u.n, 0);
        l.runs[p.run].n -= 1;
        if (l.runs[p.run].n <= 0) { l.runs.splice(p.run, 1); mergeRuns(l); }
        if (!l.runs.length) { if (p.end != null) OPS.remove_end_row(ctx, { room: r.id, end: p.end }); else removeLane(ctx, r, p.lane); ctx.rebuild.add(r.id); return; }
        ctx.changes.push('Pen ' + o.pen + ' removed' + shiftNote(rowNames(r)[p.lane], p.j + 2, total, 1));
      }
      ctx.rebuild.add(r.id);
      return;
    }
    if (o.corner != null) {
      const r = roomRef(d, o.room), tm = typesMap(d), g = roomGeom(r, tm), cur = cornersOf(r, g);
      if (cur.length <= 3 || o.corner < 0 || o.corner >= cur.length) fail('A room needs at least 3 corners');
      keepOrigin(d, r, () => { r.outline = clone(cur); r.outline.splice(o.corner, 1); });
      ctx.rebuild.add(r.id); ctx.changes.push('Corner removed');
      return;
    }
    if (o.end != null && o.lane == null) { OPS.remove_end_row(ctx, o); return; }
    if (o.lane != null) {
      const r = roomRef(d, o.room);
      if (typeof o.lane !== 'number') o = Object.assign({}, o, { lane: laneIndex(r, o.lane) });
      if (!r.lanes[o.lane]) fail('Lane ' + nameAt(r, o.lane) + ' not found in ' + r.name);
      if (o.run != null) {
        const l = r.lanes[o.lane];
        if (!l.runs[o.run]) fail('Run ' + (o.run + 1) + ' not found in lane ' + nameAt(r, o.lane));
        if (l.runs.length < 2) fail('A lane keeps at least one run. Remove the lane instead');
        const run = l.runs[o.run], total = l.runs.reduce((a, u) => a + u.n, 0);
        let from = 0; for (let j = 0; j <= o.run; j++) from += l.runs[j].n;
        const t = typeRef(d, run.type), I = typeInfo(t);
        l.runs.splice(o.run, 1);
        mergeRuns(l);
        let text = run.n + ' ' + (run.n === 1 ? I.s1 : I.s2) + ' removed from lane ' + nameAt(r, o.lane);
        if (total > from) text += shiftNote(nameAt(r, o.lane), from + 1, total, run.n);
        ctx.changes.push(text);
      } else removeLane(ctx, r, o.lane);
      ctx.rebuild.add(r.id);
      return;
    }
    if (o.type != null) {
      const t = typeRef(d, o.type);
      const rep = o.replaceWith ? typeRef(d, o.replaceWith) : null;
      let used = 0;
      d.rooms.forEach((r) => {
        r.lanes.concat(r.ends || []).forEach((l) => { l.runs.forEach((u) => { if (u.type === t.id) { used++; if (rep) u.type = rep.id; } }); const merged = []; l.runs.forEach((u) => { const p = merged[merged.length - 1]; if (joinable(p, u)) p.n += u.n; else merged.push(u); }); l.runs = merged; });
        (r.pens || []).forEach((p) => { if (p.type === t.id) { used++; if (rep) p.type = rep.id; } });
        if (used) ctx.rebuild.add(r.id);
      });
      if (used && !rep) fail("Pen type '" + t.name + "' is used by " + used + (used === 1 ? ' lane or pen' : ' lanes or pens') + ': say replaceWith');
      d.types.splice(d.types.indexOf(t), 1);
      ctx.changes.push(t.name + ' deleted' + (rep && used ? ' · now ' + rep.name : ''));
      return;
    }
    if (o.section != null) {
      const s = secRef(d, o.section), k = d.rooms.filter((r) => r.section === s.id);
      k.forEach((r) => { d.rooms.splice(d.rooms.indexOf(r), 1); ctx.gone.add(r.id); });
      d.sections.splice(d.sections.indexOf(s), 1);
      ctx.changes.push('Section ' + s.name + (k.length ? ' and its ' + (k.length === 1 ? 'room' : k.length + ' rooms') : '') + ' deleted');
      return;
    }
    if (o.zone != null) { OPS.ungroup(ctx, { zone: o.zone }); return; }
    const refs = o.rooms || (o.room != null ? [o.room] : null);
    if (!refs) fail('remove needs a room, rooms, section, zone, lane, pen, corner or type');
    const rs = refs.map((x) => roomRef(d, x));
    rs.forEach((r) => { d.rooms.splice(d.rooms.indexOf(r), 1); ctx.gone.add(r.id); });
    ctx.changes.push(rs.length === 1 ? rs[0].name + ' deleted' : rs.length + ' rooms deleted');
  },
  // ---------- the joined flow (18 Dec): a lane placed beside, in line or across; pens dragged in as runs, counted, spaced ----------
  // place_lane { room, beside: lane, side: 'left'|'right' } | { inline: lane, gap?, continue? } | { end: 'far'|'door' }, name?
  // 'beside' puts an empty lane a corridor away on that side of the lane (left and right are the room's own: across from the left wall as you walk in).
  // 'inline' with continue: the lane carries on after a walkway (same name, numbers go on); without: a new lane stands straight on from its end
  // 'end' puts an empty row across the room.
  place_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    r.lanes = r.lanes || [];
    if (o.end != null) {
      const at = endAt(o.end);
      pinNames(r);
      const nm = o.name ? nameVal(o.name) : freeName(r);
      if (rowNames(r).indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name);
      r.ends = r.ends || [];
      r.ends.push({ at: at, runs: [], name: nm });
      ctx.info = { lane: r.lanes.length + r.ends.length - 1, name: nm, end: r.ends.length - 1 };
      ctx.rebuild.add(r.id);
      ctx.changes.push('Row ' + nm + ' added');
      return;
    }
    if (o.inline != null) {
      const i = laneIndex(r, o.inline), host = r.lanes[i], hn = rowNames(r)[i];
      if (o.continue) {
        if (!host.runs.length) fail('Lane ' + hn + ' has no pens yet: drag a pen type onto it first');
        if (host.cont) fail('Lane ' + hn + ' already carries on');
        const g = o.gap != null ? gapVal(o.gap) : INLINE_GAP;
        host.cont = { gap: g };
        ctx.info = { lane: i, name: hn, cont: true };
        ctx.rebuild.add(r.id);
        ctx.changes.push('Lane ' + hn + ' carries on after ' + g + ' cm');
        return;
      }
      if (r.lanes.some((l) => l.inline && l.inline.of === hn)) fail('Another lane already stands after lane ' + hn);
      pinNames(r);
      const nm = o.name ? nameVal(o.name) : freeName(r);
      if (rowNames(r).indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name);
      const ln = { runs: [], name: nm, inline: { of: hn, gap: o.gap != null ? gapVal(o.gap) : INLINE_GAP } };
      if (host.flip) ln.flip = true;
      r.lanes.push(ln);
      ctx.info = { lane: r.lanes.length - 1, name: nm };
      ctx.rebuild.add(r.id);
      ctx.changes.push('Lane ' + nm + ' added after lane ' + hn);
      return;
    }
    // beside another lane, or the first lane of an empty room
    pinNames(r);
    const nm = o.name ? nameVal(o.name) : freeName(r);
    if (rowNames(r).indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name);
    const ln = { runs: [], name: nm };
    if (o.beside == null) { if (r.lanes.length) fail('Say which lane the new one goes beside'); r.lanes.push(ln); }
    else {
      const g = roomGeom(r, typesMap(d)), i = laneIndex(r, o.beside), me = g.lanes[i], root = me.inline ? me.root : i;
      const right = o.side !== 'left', later = right === !g.rev;
      const at = later ? root + 1 : root;
      if (o.gap != null) ln.gap = gapVal(o.gap);
      r.lanes.splice(at, 0, ln);
    }
    ctx.info = { lane: r.lanes.indexOf(ln), name: nm };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nm + ' added');
  },
  // a run of a pen type, n pens, into a lane or row: at the end (after the walkway if it was told to carry on), or at a join (at: the place it takes, 0 is first)
  add_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], t = typeRef(d, o.type);
    const n = o.n == null ? 1 : o.n;
    if (!(n >= 1) || n !== Math.floor(n) || n > 500) fail('A run is a whole number of pens, from 1 to 500, not ' + n);
    row.runs = row.runs || [];
    const at = o.at == null || o.at === 'end' ? row.runs.length : o.at;
    if (!(at >= 0 && at <= row.runs.length) || at !== Math.floor(at)) fail('There is no place ' + at + ' in lane ' + nameAt(r, i));
    const run = { type: t.id, n: n };
    if (at === row.runs.length) {
      if (row.cont && row.runs.length) { run.gap = row.cont.gap; delete row.cont; } else if (row.runs.length) run.gap = 0;
    } else {
      if (at > 0) run.gap = 0; else row.runs[0].gap = 0;
    }
    if (o.gap != null && row.runs.length && at > 0) run.gap = gapVal(o.gap);
    const first = penStart(row, at);
    row.runs.splice(at, 0, run);
    mergeRuns(row);
    let k = 0;
    while (k < row.runs.length - 1 && penStart(row, k + 1) <= first) k++;
    ctx.info = { lane: i, name: nameAt(r, i), run: k, n: row.runs[k].n, first: first + 1 };
    ctx.rebuild.add(r.id);
    ctx.changes.push(n + ' ' + (n === 1 ? t.name.toLowerCase() : t.name.toLowerCase() + 's') + ' added to lane ' + nameAt(r, i));
  },
  // one run changed: n pens (0 takes the run out), the gap before it, mirrored pairs or the same each time, another pen type
  set_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], k = o.run, ru = (row.runs || [])[k];
    if (!ru) fail('Run ' + (k + 1) + ' not found in lane ' + nameAt(r, i));
    const nm = nameAt(r, i), said = [];
    if (o.type != null) { ru.type = typeRef(d, o.type).id; said.push('Lane ' + nm + ': another pen type'); }
    if (o.pattern !== undefined) {
      if (!o.pattern || o.pattern === 'same') { delete ru.pattern; said.push('Lane ' + nm + ': every pen the same way'); }
      else { if (PATTERNS.indexOf(o.pattern) < 0) fail("A run's pattern is 'same' or 'mirror-pairs', not '" + o.pattern + "'"); ru.pattern = o.pattern; said.push('Lane ' + nm + ': pens in mirrored pairs'); }
    }
    if (o.gap !== undefined) {
      if (k === 0) fail('The first run of a lane has nothing before it');
      ru.gap = gapVal(o.gap);
      said.push(ru.gap >= WALK ? ru.gap + ' cm between the pens before and after' : 'No walkway there');
    }
    if (o.n !== undefined) {
      if (!(o.n >= 0) || o.n !== Math.floor(o.n) || o.n > 500) fail('A run is a whole number of pens, from 1 to 500, not ' + o.n);
      if (o.n === 0) { row.runs.splice(k, 1); if (!row.runs.length) delete row.cont; said.push('Run taken out of lane ' + nm); }
      else { const was = ru.n; ru.n = o.n; said.push('Lane ' + nm + ' run is now ' + o.n + (o.n > was ? ' (+' + (o.n - was) + ')' : ' (-' + (was - o.n) + ')')); }
    }
    if (!said.length) fail('set_run needs n, gap, pattern or type');
    mergeRuns(row);
    ctx.info = { lane: i, name: nm, run: Math.min(k, Math.max(0, row.runs.length - 1)) };
    ctx.rebuild.add(r.id);
    said.forEach((x) => ctx.changes.push(x));
  },
  remove_run(ctx, o) { OPS.set_run(ctx, { room: o.room, lane: o.lane, run: o.run, n: 0 }); },
  // a run goes to another place in its lane (to: 0 is first). A gap belongs to its place, not to the pens; runs of one type that meet join
  move_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], runs = row.runs || [], k = o.run, nm = nameAt(r, i);
    if (!runs[k]) fail('Run ' + (k + 1) + ' not found in lane ' + nm);
    const to = Number(o.to);
    if (!(to >= 0 && to < runs.length && to === Math.floor(to))) fail('A run moves to a place from 0 to ' + (runs.length - 1) + ' in lane ' + nm);
    if (to === k) { ctx.info = { lane: i, name: nm, run: k }; return; }
    const gaps = runs.map((u) => u.gap), ru = runs.splice(k, 1)[0];
    runs.splice(to, 0, ru);
    runs.forEach((u, j) => { if (j === 0 || gaps[j] == null) delete u.gap; else u.gap = gaps[j]; });
    const out = []; let at = -1;
    runs.forEach((u) => { const p = out[out.length - 1]; if (joinable(p, u)) { p.n += u.n; if (u === ru) at = out.length - 1; } else { out.push(u); if (u === ru) at = out.length - 1; } });
    row.runs = out;
    ctx.info = { lane: i, name: nm, run: at };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nm + ': pens in a new order');
  },
  // a run splits round one pen (or n pens in a row) that gets another pen type: 3 + 1 + 8 for the 4th of 12. 'at' is the first pen's place in the run, 0 is first
  split_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], k = o.run, ru = (row.runs || [])[k], t = typeRef(d, o.type);
    if (!ru) fail('Run ' + (k + 1) + ' not found in lane ' + nameAt(r, i));
    const n = o.n == null ? 1 : o.n, at = o.at == null ? 0 : o.at;
    if (!(n >= 1) || !(at >= 0) || at !== Math.floor(at) || n !== Math.floor(n) || at + n > ru.n) fail('Those pens are not in that run');
    if (ru.type === t.id) fail('Those pens are already ' + t.name.toLowerCase());
    const piece = (type, cnt, from, first) => { const x = { type: type, n: cnt }; if (first && ru.gap != null) x.gap = ru.gap; else if (!first) x.gap = 0; if (ru.pattern) { x.pattern = ru.pattern; const ph = ((ru.phase || 0) + from) % 2; if (ph) x.phase = ph; } return x; };
    const out = [];
    if (at > 0) out.push(piece(ru.type, at, 0, true));
    out.push(piece(t.id, n, at, !out.length));
    if (at + n < ru.n) out.push(piece(ru.type, ru.n - at - n, at + n, false));
    const first = penStart(row, k) + at;
    row.runs.splice.apply(row.runs, [k, 1].concat(out));
    mergeRuns(row);
    let q = 0;
    while (q < row.runs.length - 1 && penStart(row, q + 1) <= first) q++;
    ctx.info = { lane: i, name: nameAt(r, i), run: q, n: row.runs[q].n, first: first + 1 };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pen' + (n > 1 ? 's' : '') + ' ' + nameAt(r, i) + (first + 1) + (n > 1 ? '–' + nameAt(r, i) + (first + n) : '') + ' ' + (n > 1 ? 'are' : 'is') + ' a ' + t.name.toLowerCase());
  },
  // a whole lane taken out (its pens with it); the lanes after it keep their letters
  remove_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = laneIndex(r, o.lane);
    pinNames(r);
    // the lanes beside it stay where they were: the lane after it takes the space the removed one and its corridors held
    { const g = roomGeom(r, typesMap(d)), me = g.lanes[i];
      if (me && !me.inline) { const cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(me), L = cols[p - 1], R = cols[p + 1]; if (L && R) r.lanes[R.i].gap = gapVal(R.x0 - L.x1); } }
    removeLane(ctx, r, i);
    ctx.info = { lane: i };
    ctx.rebuild.add(r.id);
  },
  // the walkway of a lane that was told to carry on but has no pens after it yet (once pens come, it is the run's gap)
  set_cont(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = laneIndex(r, o.lane), row = r.lanes[i];
    if (!row.cont) fail('Lane ' + nameAt(r, i) + ' is not waiting for more pens');
    row.cont.gap = gapVal(o.gap);
    ctx.info = { lane: i, name: nameAt(r, i) };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nameAt(r, i) + ' carries on after ' + row.cont.gap + ' cm');
  },
  // a lane slid across the room: its corridor to the lane on one side grows by 'by' cm, to the other shrinks (neither below 0)
  move_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), i = laneIndex(r, o.lane), me = g.lanes[i], col = me.inline ? g.lanes[me.root] : me;
    const cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(col), L = cols[p - 1], R = cols[p + 1];
    const by = round(Number(o.by));
    if (!num(by)) fail('Say how far to move: by, in cm');
    if (!L && !R) fail('A lane on its own has nothing to move against');
    const gl = L ? col.x0 - L.x1 : null, gr = R ? R.x0 - col.x1 : null;
    let b = by;
    if (L) b = Math.max(b, -gl);
    if (R) b = Math.min(b, gr);
    if (b === 0 && by !== 0) { return; }
    if (L) r.lanes[Math.max(L.i, col.i)].gap = gapVal(gl + b);
    if (R) r.lanes[Math.max(R.i, col.i)].gap = gapVal(gr - b);
    ctx.info = { lane: col.i, left: L ? gl + b : null, right: R ? gr - b : null };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nameAt(r, col.i) + ' moved' + (L ? ' · ' + (gl + b) + ' cm from lane ' + nameAt(r, L.i) : '') + (R ? ' · ' + (gr - b) + ' cm from lane ' + nameAt(r, R.i) : ''));
  },
  // the room made long (and wide) enough for every pen in it: only for a room whose size was set by hand
  fit_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (!(r.outline && r.outline.length === 4)) fail(r.name + ' already grows to fit its pens');
    const g = roomGeom(r, typesMap(d)), xs = r.outline.map((p) => p[0]), zs = r.outline.map((p) => p[1]);
    const W = round(Math.max(Math.max(...xs) - Math.min(...xs), g.dW)), L = round(Math.max(Math.max(...zs) - Math.min(...zs), g.dL));
    const was = r.outline, wat = r.at && { x: r.at.x, z: r.at.z };
    keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; });
    if (roomClash(d, r)) { r.outline = was; if (wat) r.at = wat; fail('The room next to it is in the way'); }
    ctx.rebuild.add(r.id);
    ctx.changes.push(r.name + ' is ' + (W / 100) + ' × ' + (L / 100) + ' m');
  },
  auto_layout(ctx) {
    // first layout of rooms that have no position: rows by section, zones side by side
    const d = ctx.d, tm = typesMap(d);
    let x = 400;
    const placed = [];
    d.zones.forEach((z) => {
      x = 400;
      const mine = [];
      d.sections.filter((s) => s.zone === z.id).forEach((s) => {
        d.rooms.filter((r) => r.section === s.id && !r.at).forEach((r) => { const g = roomGeom(r, tm); r.at = { x: x, z: -round(g.fl / 100) * 100 }; x += g.fw + 260; mine.push(r); ctx.rebuild.add(r.id); });
        x = x - 260 + 700;
      });
      placed.push(mine);
    });
    const loose = d.rooms.filter((r) => !r.at);
    if (loose.length) { let lx = 400; loose.forEach((r) => { const g = roomGeom(r, tm); r.at = { x: lx, z: 1500 }; lx += g.fw + 260; ctx.rebuild.add(r.id); }); }
    const b0 = placed[0] && placed[0].length ? bboxOf(placed[0].map((r) => fpOf(r, roomGeom(r, tm)))) : null;
    placed.forEach((rs, k) => {
      if (k === 0 || !rs.length || !b0) return;
      const b = bboxOf(rs.map((r) => fpOf(r, roomGeom(r, tm))));
      const dx = round((b0.x1 - b.x1 - 400) / 100) * 100, dz = round((b0.z0 - 2000 - b.z1) / 100) * 100;
      rs.forEach((r) => { r.at.x += dx; r.at.z += dz; });
    });
    ctx.changes.push('Rooms laid out');
  }
};
// every lane and row keeps the letter it has now, whatever is added or taken away round it
function pinNames(r) {
  const nm = rowNames(r);
  (r.lanes || []).concat(r.ends || []).forEach((x, i) => { if (!x.name) x.name = nm[i]; });
}
function freeName(r) {
  const used = new Set(rowNames(r));
  for (let k = 0; k < 26; k++) if (!used.has(letter(k))) return letter(k);
  fail('There are no letters left for another lane');
}
const rowsOf = (r) => (r.lanes || []).concat(r.ends || []);
// every run of one row: where its pens start (the number of the first)
function penStart(row, k) { let a = 0; for (let j = 0; j < k; j++) a += row.runs[j].n; return a; }
function shiftNote(Lt, firstOld, lastOld, by) {
  if (lastOld < firstOld) return '';
  if (firstOld === lastOld) return ' · ' + Lt + firstOld + ' is now ' + Lt + (firstOld - by);
  return ' · ' + Lt + firstOld + '–' + Lt + lastOld + ' are now ' + Lt + (firstOld - by) + '–' + Lt + (lastOld - by);
}
function removeLane(ctx, r, i) {
  const before = rowNames(r);
  const kids = r.lanes.some((l) => l.inline);
  if (kids) pinNames(r);
  r.lanes.splice(i, 1);
  r.lanes.forEach((l) => { if (l.inline && l.inline.of === before[i]) delete l.inline; });
  ctx.changes.push('Lane ' + before[i] + ' removed' + renameNote(before, rowNames(r), i, -1));
}
// which lanes took another letter: before[] and after[] are rowNames; a row at index k >= from moved by 'by' places
function renameNote(before, after, from, by) {
  const was = [], now = [];
  for (let k = from; k < before.length; k++) {
    const j = k + by;
    if (by === 0 && k === from) continue;
    if (j >= 0 && j < after.length && after[j] !== before[k]) { was.push(before[k]); now.push(after[j]); }
  }
  if (!was.length) return '';
  if (was.length === 1) return ' · ' + was[0] + ' is now ' + now[0];
  return ' · ' + was[0] + '–' + was[was.length - 1] + ' are now ' + now[0] + '–' + now[now.length - 1];
}
// a lane by its index or its name
function rowIndex(r, ref) {
  const rows = (r.lanes || []).concat(r.ends || []);
  if (typeof ref === 'number') { if (!rows[ref]) fail('Lane ' + (ref + 1) + ' not found in ' + r.name); return ref; }
  const k = rowNames(r).indexOf(String(ref == null ? '' : ref).trim().toUpperCase());
  if (k < 0) fail("Lane '" + ref + "' not found in " + r.name);
  return k;
}
const nameAt = (r, i) => rowNames(r)[i] || letter(i);
function laneIndex(r, ref) { const k = rowIndex(r, ref); if (k >= (r.lanes || []).length) fail('Lane ' + rowNames(r)[k] + ' is a row at the end of the room'); return k; }

// ---------- what is on the other side of a door (round 9) ----------
// A door may say where it leads: to { kind: 'room', id, door } is a doorway into another room (that room's door 'door' says
// the same back), { kind: 'path', id } opens onto a path, { kind: 'out' } onto the yard. auto: true marks a doorway that was
// filled in by itself; the farmer's own choice has no auto and stays while it can still be true. A door with nothing recorded
// opens onto the path that reaches it, if one does (doorTo works it out when asked), else the outside. A door's id (d1, d2 ...)
// names it inside its room; it is given the first time the door is linked to another room.
const LINK_GAP = 40, LINK_SIDE = DOOR_W / 2;
const dirAt = (room, g, du, dv) => { const a = worldAt(room, g, 0, 0), b = worldAt(room, g, du, dv); return { x: b.x - a.x, z: b.z - a.z }; };
// every door on the site: the middle of its opening on the outside face of the wall, the way out (n) and along the wall (t), site cm
export function doorSites(doc, ids) {
  const tm = typesMap(doc), out = [];
  doc.rooms.forEach((r) => {
    if (!r.at || (ids && ids.indexOf(r.id) < 0)) return;
    const g = roomGeom(r, tm), own = Array.isArray(r.doors) && r.doors.length ? r.doors : null;
    g.doors.forEach((x, k) => {
      const p = worldAt(r, g, x.u + x.nu * TW, x.v + x.nv * TW), n = dirAt(r, g, x.nu, x.nv), t = dirAt(r, g, x.tu, x.tv), src = own ? own[k] : null;
      out.push({ room: r.id, k: k, main: x.main, id: (src && src.id) || '', to: (src && src.to) || null, x: p.x, z: p.z, nx: n.x, nz: n.z, tx: t.x, tz: t.z, wall: x.wall, offset: x.offset, len: x.len });
    });
  });
  return out;
}
// two doors face each other across touching walls: one doorway
const doorsFace = (a, b) => a.room !== b.room && a.nx * b.nx + a.nz * b.nz < -0.98 && Math.abs((b.x - a.x) * a.nx + (b.z - a.z) * a.nz) <= LINK_GAP && Math.abs((b.x - a.x) * a.tx + (b.z - a.z) * a.tz) <= LINK_SIDE;
const ptSegCm = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
// a path reaches a door when it passes within a metre of it (or half its width and 40 cm)
const pathReaches = (p, s) => { const lim = Math.max(100, (p.w || 120) / 2 + 40); for (let i = 0; i < (p.pts || []).length - 1; i++) if (ptSegCm(s.x, s.z, p.pts[i], p.pts[i + 1]) <= lim) return true; return false; };
// what a door could lead to: the door across the wall, the paths that reach it, the outside
export function doorOptions(doc, roomId, k) {
  const S = doorSites(doc), me = S.find((s) => s.room === roomId && s.k === k);
  if (!me) return [];
  const out = [];
  S.forEach((s) => { if (doorsFace(me, s)) out.push({ kind: 'room', id: s.room, door: s.k, main: s.main }); });
  (doc.paths || []).forEach((p) => { if (pathReaches(p, me)) out.push({ kind: 'path', id: p.id }); });
  out.push({ kind: 'out' });
  return out;
}
// the room's own list of doors, written out (an old room only says door: { offset }); with ids when asked
function ownDoors(d, r, ids) {
  if (!(Array.isArray(r.doors) && r.doors.length)) { r.doors = roomGeom(r, typesMap(d)).doors.map((x) => storeDoor(r, x)); delete r.door; }
  if (ids) { const used = new Set(r.doors.map((x) => x.id).filter(Boolean)); let n = 1; r.doors.forEach((x) => { if (x.id) return; while (used.has('d' + n)) n++; x.id = 'd' + n; used.add(x.id); }); }
  return r.doors;
}
const sameTo = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
function writeTo(d, rid, k, to) {
  const r = d.rooms.find((x) => x.id === rid);
  if (!r) return;
  const cur = Array.isArray(r.doors) && r.doors[k] ? r.doors[k].to : null;
  if (sameTo(cur, to)) return;
  const L = ownDoors(d, r, false);
  if (!L[k]) return;
  if (to) L[k].to = to; else delete L[k].to;
}
// every link worked out again: the farmer's choices that still hold stay; doorways are found; the rest go
function relinkDoors(d) {
  const S = doorSites(d), paths = d.paths || [], key = (s) => s.room + ':' + s.k, said = [];
  const byId = (rid, did) => (did ? S.find((s) => s.room === rid && s.id === did) || null : null);
  const holds = (s, t) => {
    if (t.kind === 'room') { const o = byId(t.id, t.door); return !!o && doorsFace(s, o) && !!o.to && o.to.kind === 'room' && o.to.id === s.room && o.to.door === s.id; }
    if (t.kind === 'path') return paths.some((p) => p.id === t.id);
    return t.kind === 'out';
  };
  const next = {}, fixed = {};
  S.forEach((s) => { const t = s.to; if (t && !t.auto && holds(s, t)) { fixed[key(s)] = true; next[key(s)] = t; } else next[key(s)] = null; });
  const pairs = [];
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], b = S[j];
    if (fixed[key(a)] || fixed[key(b)] || next[key(a)] || next[key(b)] || !doorsFace(a, b)) continue;
    next[key(a)] = next[key(b)] = 'pair'; pairs.push([a, b]);
  }
  pairs.forEach((ab) => {
    const a = ab[0], b = ab[1], ra = d.rooms.find((x) => x.id === a.room), rb = d.rooms.find((x) => x.id === b.room);
    const ia = ownDoors(d, ra, true)[a.k].id, ib = ownDoors(d, rb, true)[b.k].id;
    next[key(a)] = { kind: 'room', id: b.room, door: ib, auto: true }; next[key(b)] = { kind: 'room', id: a.room, door: ia, auto: true };
    if (!(a.to && a.to.kind === 'room' && a.to.id === b.room)) said.push(ra.name + ' and ' + rb.name + ' share a doorway');
  });
  S.forEach((s) => writeTo(d, s.room, s.k, next[key(s)]));
  return said;
}
// where a door leads: what it records, or else the path that reaches it (worked out as it is asked: a path being drawn or dragged
// rewrites no room), or null (nothing recorded: the outside)
export function doorTo(doc, roomId, k) {
  const s = doorSites(doc, [roomId])[k];
  if (!s) return null;
  if (s.to) return s.to;
  const p = (doc.paths || []).find((q) => pathReaches(q, s));
  return p ? { kind: 'path', id: p.id, auto: true } : null;
}
// the ops after which the links are worked out again (rooms, doors or paths moved, made or taken away)
const LINK_OPS = new Set(['move_room', 'move_zone', 'move_section', 'copy_room', 'remove', 'add_room', 'set_room', 'set_room_size', 'set_outline', 'fit_room', 'auto_layout', 'group', 'ungroup',
  'add_door', 'move_door', 'remove_door', 'add_path', 'remove_path', 'clear_auto_paths', 'set_path', 'link_doors', 'set_door_to']);
const OPS0 = { move_door: OPS.move_door, remove_door: OPS.remove_door, add_door: OPS.add_door, copy_room: OPS.copy_room };
// a doorway moves as one: the other side slides with it, along the same wall only, and stops where either wall ends
OPS.move_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), raw = Array.isArray(r.doors) ? r.doors[k] : null;
  const keep = raw ? { id: raw.id, to: raw.to } : {}, to = keep.to && keep.to.kind === 'room' ? keep.to : null;
  const restore = (rr, kk, kp) => { const nd = rr.doors && rr.doors[kk]; if (!nd) return; if (kp.id) nd.id = kp.id; if (kp.to) nd.to = kp.to; };
  const rb = to ? d.rooms.find((x) => x.id === to.id) : null, B = rb ? doorSites(d, [rb.id]).find((s) => s.id === to.door) : null;
  if (!B) { OPS0.move_door(ctx, o); restore(r, k, keep); return; }
  const A = doorSites(d, [r.id])[k];
  if (o.wall != null && wallIndex(r, cornersOf(r, g), o.wall) !== g.doors[k].wall) fail('This doorway joins ' + rb.name + ': it slides along this wall only');
  const sg = A.tx * B.tx + A.tz * B.tz < 0 ? -1 : 1;
  let dl = (num(o.offset) ? o.offset : A.offset) - A.offset;
  const lo = Math.max(DOOR_EDGE - A.offset, sg > 0 ? DOOR_EDGE - B.offset : B.offset - (B.len - DOOR_EDGE));
  const hi = Math.min(A.len - DOOR_EDGE - A.offset, sg > 0 ? B.len - DOOR_EDGE - B.offset : B.offset - DOOR_EDGE);
  dl = Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), dl));
  const gb = roomGeom(rb, typesMap(d)), ob = B.offset + sg * dl;
  if (gb.doors.some((x, i) => i !== B.k && x.wall === B.wall && Math.abs(x.offset - ob) < DOOR_W + DOOR_GAP)) fail('There is a door in the way in ' + rb.name);
  const rawB = rb.doors[B.k], keepB = { id: rawB.id, to: rawB.to };
  OPS0.move_door(ctx, { room: r.id, door: k, offset: A.offset + dl }); restore(r, k, keep);
  OPS0.move_door(ctx, { room: rb.id, door: B.k, offset: ob }); restore(rb, B.k, keepB);
  ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway between ' + r.name + ' and ' + rb.name + ' moved');
};
// a doorway goes as one: both sides come out, unless the other side is its room's main door
OPS.remove_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), raw = Array.isArray(r.doors) ? r.doors[k] : null;
  const to = raw && raw.to && raw.to.kind === 'room' ? raw.to : null, rb = to ? d.rooms.find((x) => x.id === to.id) : null;
  const B = rb ? doorSites(d, [rb.id]).find((s) => s.id === to.door) : null;
  if (B && B.main && !g.doors[k].main) fail('This doorway is the main door of ' + rb.name + ': make another door its main door first');
  OPS0.remove_door(ctx, o);
  if (B) { OPS0.remove_door(ctx, { room: rb.id, door: B.k }); ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway between ' + r.name + ' and ' + rb.name + ' removed'); }
};
// a door put on a wall that stands against another room's wall goes through both: the other side is added too
OPS.add_door = function (ctx, o) {
  OPS0.add_door(ctx, o);
  const d = ctx.d, r = roomRef(d, o.room), tm = typesMap(d), A = doorSites(d, [r.id]).pop();
  if (!A) return;
  for (const q of d.rooms) {
    if (q === r || !q.at) continue;
    const gq = roomGeom(q, tm), cps = cornersOf(q, gq);
    for (let wi = 0; wi < cps.length; wi++) {
      const e = edgeOf(cps, wi), n = dirAt(q, gq, e.nu, e.nv), t = dirAt(q, gq, e.tu, e.tv), a = worldAt(q, gq, e.a[0] + e.nu * TW, e.a[1] + e.nv * TW);
      if (A.nx * n.x + A.nz * n.z > -0.98) continue;
      const dx = A.x - a.x, dz = A.z - a.z;
      if (Math.abs(dx * n.x + dz * n.z) > LINK_GAP) continue;
      const off = dx * t.x + dz * t.z;
      if (off < DOOR_EDGE || off > e.len - DOOR_EDGE) continue;
      try { OPS0.add_door(ctx, { room: q.id, wall: storeWall(q, wi), offset: round(off) }); ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway added between ' + r.name + ' and ' + q.name); } catch (err) { if (!(err instanceof Problem)) throw err; }
      return;
    }
  }
};
// a copy of a room starts with doors that lead nowhere yet
OPS.copy_room = function (ctx, o) {
  const before = new Set(ctx.d.rooms.map((r) => r.id));
  OPS0.copy_room(ctx, o);
  ctx.d.rooms.forEach((r) => { if (!before.has(r.id) && Array.isArray(r.doors)) r.doors.forEach((x) => { delete x.to; }); });
};
// the farmer says where a door leads. One side of a doorway set to something else unlinks the other side too.
OPS.set_door_to = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), t = o.to == null ? null : o.to;
  const S = doorSites(d), me = S.find((s) => s.room === r.id && s.k === k);
  const partner = (s) => (s && s.to && s.to.kind === 'room' ? S.find((x) => x.room === s.to.id && x.id && x.id === s.to.door) || null : null);
  const unlink = (s) => { const p = partner(s); if (p && p.to && p.to.kind === 'room' && p.to.id === s.room) writeTo(d, p.room, p.k, null); };
  if (t != null && ['room', 'path', 'out'].indexOf(t.kind) < 0) fail("A door leads to a room, a path or out");
  if (t && t.kind === 'room') {
    const q = roomRef(d, t.room != null ? t.room : t.id), od = S.find((s) => s.room === q.id && (s.k === t.door || (s.id && s.id === t.door)));
    if (!od || !doorsFace(me, od)) fail('That door is not across the wall from this one');
    unlink(me); unlink(od);
    const ia = ownDoors(d, r, true)[k].id, ib = ownDoors(d, q, true)[od.k].id;
    writeTo(d, r.id, k, { kind: 'room', id: q.id, door: ib }); writeTo(d, q.id, od.k, { kind: 'room', id: r.id, door: ia });
    ctx.changes.push('Door of ' + r.name + ' leads to ' + q.name);
  } else if (t && t.kind === 'path') {
    if (!(d.paths || []).some((p) => p.id === t.id)) fail('No path ' + t.id);
    unlink(me); writeTo(d, r.id, k, { kind: 'path', id: t.id });
    ctx.changes.push('Door of ' + r.name + ' opens onto a path');
  } else if (t) {
    unlink(me); writeTo(d, r.id, k, { kind: 'out' });
    ctx.changes.push('Door of ' + r.name + ' leads outside');
  } else {
    if (me && me.to && me.to.kind === 'room' && !me.to.auto) unlink(me);
    writeTo(d, r.id, k, null);
    ctx.changes.push('Door of ' + r.name + ' is worked out from what is beside it');
  }
  ctx.site = true;
};
OPS.link_doors = function (ctx) { ctx.site = true; };
// a path changed by the farmer: its points (reshaped), all of them moved (by), its width; a suggested path that changes becomes theirs
OPS.set_path = function (ctx, o) {
  const d = ctx.d, p = (d.paths || []).find((x) => x.id === o.id);
  if (!p) fail('No path ' + o.id);
  let pts = p.pts;
  if (o.pts != null) {
    if (!Array.isArray(o.pts) || o.pts.length < 2) fail('A path has two points at least');
    o.pts.forEach((q) => { if (!Array.isArray(q) || !num(q[0]) || !num(q[1])) fail('A path point is [x, z] in cm'); });
    pts = []; o.pts.forEach((q) => { const v = [round(q[0]), round(q[1])], l = pts[pts.length - 1]; if (!l || l[0] !== v[0] || l[1] !== v[1]) pts.push(v); });
    if (pts.length < 2) fail('A path has two points at least');
  }
  if (o.by != null) { if (!num(o.by.x) || !num(o.by.z)) fail('Say how far to move the path: by { x, z } in cm'); pts = pts.map((q) => [round(q[0] + o.by.x), round(q[1] + o.by.z)]); }
  let w = p.w;
  if (o.w !== undefined) { if (o.w === null) w = undefined; else { if (!num(o.w) || o.w < 60 || o.w > 600) fail('A path is 0.6 to 6 m wide'); w = round(o.w); } }
  p.pts = pts;
  if (w == null || w === 120) delete p.w; else p.w = w;
  delete p.auto;
  ctx.info = { id: p.id }; ctx.site = true;
  ctx.changes.push('Path changed');
};

// applyOps(doc, ops) -> { doc, changes, problems, rebuild, moved, gone, made }
// Each op is checked before it changes anything; one that cannot apply is skipped and reported in plain words.
// opts.mutate edits the document in place (the page does this so it can keep what it drew).
export function applyOps(doc, ops, opts) {
  const res = applyOpsRaw(doc, ops, opts);
  if ((ops || []).some((o) => o && LINK_OPS.has(o.op)) || res.changes.some((c) => / moved over to make room$/.test(c))) { try { const said = relinkDoors(res.doc); if (!res.changes.some((c) => /^Doorway added between/.test(c))) said.forEach((c) => res.changes.push(c)); } catch (e) { if (e instanceof Problem) res.problems.push(e.problem); else throw e; } }
  return res;
}
function applyOpsRaw(doc, ops, opts) {
  const d = opts && opts.mutate ? doc : clone(doc);
  const ctx = { d: d, changes: [], problems: [], rebuild: new Set(), moved: new Set(), gone: new Set(), made: [], rebuildAll: false, info: null };
  (ops || []).forEach((o, i) => {
    const fn = o && OPS[o.op];
    if (!fn) { ctx.problems.push(o && o.op ? "Unknown op '" + o.op + "'" : 'Op ' + (i + 1) + ' has no name'); return; }
    const snap = opts && opts.mutate ? null : null;
    void snap;
    try { if (GROW_OPS.has(o.op)) growing(ctx, o, fn); else fn(ctx, o); } catch (e) { if (e instanceof Problem) ctx.problems.push(e.problem); else throw e; }
  });
  return { doc: d, changes: ctx.changes, problems: ctx.problems, rebuild: Array.from(ctx.rebuild), rebuildAll: ctx.rebuildAll, moved: Array.from(ctx.moved), gone: Array.from(ctx.gone), made: ctx.made, info: ctx.info };
}

export const ENGINE_OPS = Object.keys(OPS);
