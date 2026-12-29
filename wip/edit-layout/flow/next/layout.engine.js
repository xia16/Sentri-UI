// Layout engine: the farm as a plain document (JSON, centimetres) and every rule that turns it into geometry.
// Pure functions only. No DOM, no three.js. The page draws derive(doc); an agent writes ops.
// See layout.schema.md for the document.

export const USES = ['Gestation', 'Farrowing', 'Nursery', 'Finishing', 'Gilts', 'Boars', 'Sick'];
const TW = 25; // wall thickness
const FRONT = 190; // from the door wall to the first pen
const BACK = 90; // behind the last pen
const AISLE = 120;
const GAP = 30; // between two runs of one lane
const STRIP = 60; // a strip of floor narrower than this is not a walkway anyone uses
const WALK = 40; // a run that starts this far from the one before it starts a new segment of the lane: a walkway, not a join
const EMPTY_DEPTH = 240; // how deep an empty lane or row stands, cm
const EMPTY_LEN = 1800; // how long an empty lane stands, cm
const INLINE_GAP = 120; // the walkway between a lane and the lane that carries on straight after it
const INLINE_EMPTY = 600; // how long an empty lane stands when it carries on after another
const CONT_LEN = 360; // room kept for the next segment of a lane that was told to carry on
const MIRROR = 'mirror-pairs';
const END_GAP = 15; // between the lanes and an end row, and between two end rows, when the row has no gap of its own
const ROW_WALK = 100; // the walkway a new row across the room starts with, between it and the lanes

const clone = (o) => JSON.parse(JSON.stringify(o));
// A to Z, then AA, AB ... : a hall can have more than 26 rows
const letter = (i) => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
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

// 'nursery pen' and 'nursery': pens, nurseries
const manyOf = (s) => (/[bcdfghj-np-tvwxz]y$/i.test(s) ? s.slice(0, -1) + 'ies' : s + 's');
export function typeInfo(t) {
  const nu = nouns(t.uses[0]), low = t.name.toLowerCase();
  return { per: t.perPen[t.uses[0]], u1: nu[0], uN: nu[1], s1: low, s2: manyOf(low) };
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
const outlineSpan = (o) => Math.max(...o.map((p) => p[0])) - Math.min(...o.map((p) => p[0]));
const rectPoly = (u, v, su, sv) => [[u - su / 2, v - sv / 2], [u + su / 2, v - sv / 2], [u + su / 2, v + sv / 2], [u - su / 2, v + sv / 2]];

// ---------- the shape of a room that is not a rectangle ----------
// A corner on top of its neighbour, or on a straight wall, is no corner: it goes. A wall that is moved, and a corner that is dragged,
// takes the walls beside it along, so right angles stay right (a wall that stood askew stays a wall between its two corners).
const flatU = (a, b) => Math.abs(a[1] - b[1]) < 1, flatV = (a, b) => Math.abs(a[0] - b[0]) < 1;
export const squareLine = (pts) => pts.every((p, i) => { const q = pts[(i + 1) % pts.length]; return flatU(p, q) || flatV(p, q); });
export function tidyLine(line) {
  const pts = line.map((p) => [p[0], p[1]]);
  for (let i = 0, k = 0; i < pts.length && pts.length > 3 && k < 400; k++) {
    const n = pts.length, a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const off = l < 1 ? 0 : Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5 || off < 0.6) { pts.splice(i, 1); i = Math.max(0, i - 2); } else i++;
  }
  return pts;
}
// is corner i one that points into the room (the inner corner of an L)?
export function innerCorner(pts, i) { if (!pts[i]) return false; const n = pts.length, a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]; return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * polyArea(pts) < 0; }
// a corner that belongs to a cut-off corner or a notch: it can be deleted, and dragged it takes its two walls along. The others are the room's own corners
export function stepCorner(pts, i) { const n = pts.length; return n > 4 && !!pts[i] && (!squareLine(pts) || innerCorner(pts, i) || innerCorner(pts, (i + 1) % n) || innerCorner(pts, (i + n - 1) % n)); }
const goodLine = (pts, was) => !outlineIssue(pts) && polyArea(pts) * polyArea(was) > 0;
const LEAST = 40; // a step in a wall is that deep at least, cm
// a corner or a wall that comes within r cm of the line of another one catches on it; else it goes by 10 cm
export const catchOn = (v, lines, r) => { const l = lines.filter((x) => Math.abs(x - v) <= r).sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0]; return l != null ? l : Math.round(v / 10) * 10; };
// corner i dragged to [u, v]. One of the room's own corners dragged into the room is cut off there: the room is an L. Else its walls go along. null: that can't be
export function dragCorner(pts, i, to) {
  const n = pts.length, h = (i + n - 1) % n, j = (i + 1) % n, a = pts[h], b = pts[i], c = pts[j], out = pts.map((p) => p.slice());
  if (!stepCorner(pts, i) && squareLine(pts)) {
    const s = flatU(a, b), du = to[0] - b[0], dv = to[1] - b[1], iu = (s ? a : c)[0] - b[0], iv = (s ? c : a)[1] - b[1];
    if (du * iu >= 0 && dv * iv >= 0) {
      if (Math.abs(du) < LEAST || Math.abs(dv) < LEAST) return out;
      const u = b[0] + Math.sign(iu) * Math.min(Math.abs(du), Math.abs(iu)), v = b[1] + Math.sign(iv) * Math.min(Math.abs(dv), Math.abs(iv));
      if (Math.abs(u - b[0] - iu) < 1 || Math.abs(v - b[1] - iv) < 1) return null;
      out.splice(i, 1, ...(s ? [[u, b[1]], [u, v], [b[0], v]] : [[b[0], v], [u, v], [u, b[1]]])); return goodLine(out, pts) ? out : null;
    }
  }
  [[h, a], [j, c]].forEach((q) => { if (flatU(q[1], b)) out[q[0]][1] = to[1]; if (flatV(q[1], b)) out[q[0]][0] = to[0]; });
  // (the room stays as wide and as long as a wall that is pulled in leaves it, 60 cm: its door has to fit)
  out[i] = [to[0], to[1]]; const t = tidyLine(out), span = (l, k) => Math.max(...l.map((p) => p[k])) - Math.min(...l.map((p) => p[k])); return goodLine(t, pts) && [0, 1].every((k) => span(t, k) >= Math.min(60, span(pts, k))) ? t : null;
}
// wall i moved out by cm (in when it is less than 0). null: that can't be
export function moveWall(pts, i, cm) { const e = edgeOf(pts, i), out = pts.map((p) => p.slice()); [i, (i + 1) % pts.length].forEach((k) => { out[k] = [out[k][0] + e.nu * cm, out[k][1] + e.nv * cm]; }); const t = tidyLine(out); return goodLine(t, pts) ? t : null; }
// the part of wall i from a to b (cm along it) moved out by cm, or in when it is less than 0: a notch, or an L when that part ends at a corner
export function cutWall(pts, i, a, b, cm) {
  const e = edgeOf(pts, i), at = (o, d) => [e.a[0] + e.tu * o + e.nu * d, e.a[1] + e.tv * o + e.nv * d], out = pts.map((p) => p.slice()); if (Math.abs(cm) < LEAST) return out;
  out.splice(i + 1, 0, at(a, 0), at(a, cm), at(b, cm), at(b, 0)); const t = tidyLine(out); return goodLine(t, pts) ? t : null;
}
// corner i deleted: the step it belongs to goes. The way that leaves the fewest corners, so that a notch is filled and not run on to the next corner; of those the one that changes the room least.
// (never one that leaves less than half of the room: a corner beside a part that stands out would leave that part alone)
// (and rather a corner that is filled than one that takes more than a quarter of the room away: an L that is cut in deep is a rectangle again)
export function dropCorner(pts, i) {
  const n = pts.length; if (!squareLine(pts)) return n > 3 ? pts.filter((p, k) => k !== i) : null; let best = null; if (n <= 4) return null;
  [(i + n - 1) % n, i].forEach((w) => [(w + n - 1) % n, (w + 1) % n].forEach((k) => { const e = edgeOf(pts, w), f = edgeOf(pts, k), s = f.nu * (k === (w + 1) % n ? e.tu : -e.tu) + f.nv * (k === (w + 1) % n ? e.tv : -e.tv), t = moveWall(pts, k, -s * e.len); if (!t || t.length >= n || Math.abs(polyArea(t)) * 2 < Math.abs(polyArea(pts))) return; const d = Math.abs(polyArea(t) - polyArea(pts)) + (Math.abs(polyArea(t)) * 4 < Math.abs(polyArea(pts)) * 3 ? 1e12 : 0); if (!best || t.length < best.t.length || (t.length === best.t.length && d < best.d - 1)) best = { d: d, t: t }; }));
  return best && best.t;
}
// the room made W wide and L long: its last walls move, a corner that was cut off keeps its place, and goes when nothing is left of it
export function sizeLine(pts, W, L) {
  const b = [0, 1].map((k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))]), top = [b[0][0] + W, b[1][0] + L];
  const t = tidyLine(pts.map((p) => [0, 1].map((k) => (Math.abs(p[k] - b[k][1]) < 1 ? top[k] : Math.min(p[k], top[k]))))); return goodLine(t, pts) ? t : null;
}
// does this piece of floor stick out of the walls? All its corners can lie inside while a notch in the wall sticks into it
export const outOf = (o, q) => !q.every((c) => inPoly(o, c[0], c[1])) || (o.length > 4 && (o.some((c) => inPoly(q, c[0], c[1]) && !onEdge(q, c)) || q.some((c, i) => o.some((d, j) => segCross(c, q[(i + 1) % q.length], d, o[(j + 1) % o.length])))));
// the walls round a piece of floor in a room with a cut-off corner or a notch: the nearest one on each side, cm, v counted from the door end like the lanes
export function wallsRound(room, g, u0, u1, v0, v1) {
  const o = room.outline.map((p) => [p[0], g.vflip ? g.dL - p[1] : p[1]]), lo = (k) => Math.min(...o.map((p) => p[k])), hi = (k) => Math.max(...o.map((p) => p[k])), w = { left: lo(0), right: hi(0), front: lo(1), back: hi(1) };
  o.forEach((a, i) => { const b = o[(i + 1) % o.length], on = (k, x, y) => Math.min(a[k], b[k]) < y - 5 && Math.max(a[k], b[k]) > x + 5;
    if (flatV(a, b) && on(1, v0, v1)) { if (a[0] <= u0 + 1) w.left = Math.max(w.left, a[0]); if (a[0] >= u1 - 1) w.right = Math.min(w.right, a[0]); }
    if (flatU(a, b) && on(0, u0, u1)) { if (a[1] <= v0 + 1) w.front = Math.max(w.front, a[1]); if (a[1] >= v1 - 1) w.back = Math.min(w.back, a[1]); } });
  return w;
}
// the widest piece of floor between v0 and v1, or null
function widestAt(pts, v0, v1) {
  const U = [...new Set(pts.map((p) => p[0]))].sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < U.length; i++) { const a = U[i], b = U[i + 1]; if (outOf(pts, [[a + 1, v0 + 2], [b - 1, v0 + 2], [b - 1, v1 - 2], [a + 1, v1 - 2]])) continue; const l = out[out.length - 1]; if (l && l.right === a) l.right = b; else out.push({ left: a, right: b }); }
  return out.sort((a, b) => b.right - b.left - (a.right - a.left))[0] || null;
}
// the rectangles the shape is made of, or null when a wall stands askew
export function partsOf(pts) {
  if (!squareLine(pts)) return null; const cut = (k) => [...new Set(pts.map((p) => Math.round(p[k])))].sort((a, b) => a - b), U = cut(0), V = cut(1), out = [];
  for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i + 1 < U.length; i++) {
    if (!inPoly(pts, (U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2)) continue;
    const l = out[out.length - 1]; if (l && l[3] === V[j + 1] && l[2] === U[i]) l[2] = U[i + 1]; else out.push([U[i], V[j], U[i + 1], V[j + 1]]);
  }
  for (let i = out.length - 1; i > 0; i--) { const k = out.findIndex((q, m) => m < i && q[0] === out[i][0] && q[2] === out[i][2] && q[3] === out[i][1]); if (k >= 0) { out[k][3] = out[i][3]; out.splice(i, 1); } }
  return out;
}

// ---------- one room ----------
// The walkways round the lanes, in cm: between them, and to the four walls. left and right are the walls' own (missing = wall);
// front is from the door wall to the first pen, back is behind the last one. 0 = the pens stand against that wall.
function aisleOf(room) {
  const a = room.aisle && typeof room.aisle === 'object' ? room.aisle : { wall: room.aisle, between: room.aisle };
  const v = (x, y) => (num(x) ? Math.max(0, x) : y), wall = v(a.wall, AISLE);
  return { wall: wall, between: v(a.between, AISLE), left: v(a.left, wall), right: v(a.right, wall), front: v(a.front, FRONT), back: v(a.back, BACK), setL: num(a.left), setR: num(a.right), setB: num(a.back) };
}
// one wall's walkway written into the room. A room that was given its first size when it was made lets go of it on that side
// the first pens of a row that stands apart from the lanes: they are as deep as they are, and the lanes stay where they stand
function stayApart(d, row) { if (row.apart) row.gap = Math.max(ROW_WALK, round(row.gap + EMPTY_DEPTH - Math.max(...row.runs.map((u) => typeRef(d, u.type).l)))); }
function sideTo(r, side, cm) {
  const a = room0(r.aisle);
  a[side] = Math.max(0, round(cm));
  if (a.kept) { a.kept = Object.assign({}, a.kept); delete a.kept[side]; if (!Object.keys(a.kept).length) delete a.kept; }
  if (a.auto) { a.auto = Object.assign({}, a.auto); delete a.auto[side]; if (!Object.keys(a.auto).length) delete a.auto; }
  r.aisle = a;
  const k = side === 'right' ? 'w' : side === 'back' ? 'l' : '';
  if (k && r.base) { delete r.base[k]; if (!num(r.base.w) && !num(r.base.l)) delete r.base; }
}
// a lane that goes into free floor, or where another one was taken out: the lanes round it stay where they stand (hold: where the next one began), and the
// floor it is put into gives up what the new one takes. Usual walkways where they fit, else the same on both sides, else one that can be walked.
// Too little space for that: nothing is held, and they move over as they always do. first: it has no pens yet
function holdRight(r, ln, tm, first) {
  const x = ln.hold, i = r.lanes.indexOf(ln); if (!num(x) || i < 0) return false;
  if (ln.split) { delete ln.split; delete ln.gap; }
  const g = roomGeom(r, tm), cols = g.lanes.filter((q) => !q.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(g.lanes[i]), L = cols[p - 1], R = cols[p + 1], me = g.lanes[i], by = R ? R.x0 - x : 0; if (!R) return false; if (Math.abs(by) < 1) return true;
  const open = roomOpen(r), own = num(ln.gap) && ln.gapAuto !== ln.gap, usual = aisleOf(r).between, put = (q, cm) => { q.gap = gapVal(Math.max(0, cm)); delete q.gapAuto; };
  if (L) {
    const h = r.lanes[g.rev ? L.i : R.i], w = (g.rev ? me.x0 - L.x1 : R.x0 - me.x1) - by, all = x - L.x1 - (me.x1 - me.x0);
    // (put on the left of the lane after it, with floor for more than one walkway: it stands beside that lane, not beside the one before it)
    if (ln.near && !own && all >= usual + STRIP) { put(ln, g.rev ? usual : all - usual); put(h, g.rev ? all - usual : usual); ln.split = true; return true; }
    if (w >= (open || own ? 40 : STRIP)) { put(h, w); return true; }
    if (first && !own && all < STRIP && makeSpace(r, ln, cols, p, all, usual)) return holdRight(r, ln, tm, true);
    if (own || all < (open ? 2 * STRIP : first ? STRIP : -1e9)) return false;
    // (the pens are deeper than this floor, and the room has more elsewhere: the lanes move over, with their usual walkways)
    if (!first && all < WALK) { const was = [h.gap, h.gapAuto, ln.gap, ln.gapAuto]; delete h.gap; delete h.gapAuto; delete ln.gap; delete ln.gapAuto; if (roomFits(r, tm)) return false; [h.gap, h.gapAuto, ln.gap, ln.gapAuto] = was; ['gap', 'gapAuto'].forEach((k) => { if (h[k] === undefined) delete h[k]; if (ln[k] === undefined) delete ln[k]; }); }
    // (one walkway only: on the side of the lane that has none on its other side)
    const shut = (g.dW - R.x1 < WALK || (cols[p + 2] && cols[p + 2].x0 - R.x1 < WALK)) && (p > 1 ? L.x0 - cols[p - 2].x1 : L.x0) >= WALK, a = all >= 2 * STRIP ? round(all / 2) : shut ? 0 : Math.max(0, all), b = Math.max(0, all) - a;
    put(ln, g.rev ? b : a); put(h, g.rev ? a : b); ln.split = true; return true;
  }
  const a = room0(r.aisle), w = me.x0 - by, h = r.lanes[Math.max(i, R.i)]; if (open || own || w >= STRIP) { if (w < 0) return false; a.left = round(w); r.aisle = a; return true; }
  if (x - (me.x1 - me.x0) < (first ? STRIP : -1e9)) return false;
  sideTo(r, 'left', 0); put(h, x - (me.x1 - me.x0)); return true;
}
// is there floor for all its lanes, with a strip of 60 cm where a width is automatic (the floor behind the last lane is free)
function roomFits(r, tm) {
  if (roomOpen(r) || r.outline.length !== 4) return false; const g = roomGeom(r, tm), W = Math.max(...r.outline.map((p) => p[0])) - Math.min(...r.outline.map((p) => p[0])), au = (r.aisle && r.aisle.auto) || {}, cols = g.lanes.filter((q) => !q.inline).sort((a, b) => a.x0 - b.x0);
  let more = 0; for (let k = 1; k < cols.length; k++) { const q = r.lanes[Math.max(cols[k - 1].i, cols[k].i)], w = cols[k].x0 - cols[k - 1].x1; if (!num(q.gap) || q.gapAuto === q.gap) more += Math.max(0, w - STRIP); }
  if (au.left === (r.aisle || {}).left) more += Math.max(0, aisleOf(r).left || 0); return !cols.length || cols[cols.length - 1].x1 - more <= W;
}
// no floor for it there, but further on a walkway was made wide: the lanes between the two move over into that one
function makeSpace(r, ln, cols, p, all, usual) {
  if (roomOpen(r) || r.outline.length !== 4) return false; const a = aisleOf(r), au = (r.aisle && r.aisle.auto) || {}, given = (q) => num(q.gap) && q.gapAuto !== q.gap, out = [];
  for (let k = 1; k < cols.length; k++) { const q = r.lanes[Math.max(cols[k - 1].i, cols[k].i)]; if (k !== p && k !== p + 1 && given(q)) out.push({ q: q, cm: q.gap, right: k > p }); }
  if (a.setL && au.left !== r.aisle.left) out.push({ side: 'left', cm: a.left }); if (a.setR && au.right !== r.aisle.right) out.push({ side: 'right', cm: a.right, right: true });
  const b = out.sort((x, y) => y.cm - x.cm)[0], by = b ? Math.min(2 * usual - all, b.cm - STRIP) : 0; if (by < 2 * STRIP - all) return false;
  if (b.side) sideTo(r, b.side, b.cm - by); else b.q.gap = round(b.cm - by);
  if (b.right) ln.hold += by; return true;
}
// a room with a set size and all its walkways given: pens that get less deep, or deeper, take the difference from the walkway beside them, on the side
// where the next lane stands, or away from the wall when they stand against it. The other lanes stay, and what stood against a wall stays there.
// (deeper than that walkway can give: the lanes move over when the room has the floor, and pens that stand past the wall are said.
// Did they stand past it before, then what gets free helps them in)
function keepBeside(r, g0, tm) {
  if (roomOpen(r) || r.outline.length !== 4) return; const g = roomGeom(r, tm), span = (k) => Math.max(...r.outline.map((p) => p[k])) - Math.min(...r.outline.map((p) => p[k])), W = span(0), L = span(1);
  if (g0.dW > W + 1 || g.rev !== g0.rev || g.lanes.length !== g0.lanes.length || g.lanes.some((l, i) => l.name !== g0.lanes[i].name || l.root !== g0.lanes[i].root) || g.ends.length !== g0.ends.length) return;
  const own = (q) => q && num(q.gap) && q.gapAuto !== q.gap, give = (q, by) => { if (q.gap + by >= 0 && (by > 0 || q.gap + by >= WALK || !roomFits(r, tm))) q.gap = round(q.gap + by); };
  const cols = (x) => x.lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0), A = cols(g0), B = cols(g), n = B.length, k = B.findIndex((l, i) => l.i === A[i].i && Math.abs(l.x1 - l.x0 - A[i].x1 + A[i].x0) >= 1), by = k < 0 ? 0 : A[k].x1 - A[k].x0 - B[k].x1 + B[k].x0;
  if (k >= 0 && !B.some((l, i) => i !== k && Math.abs(l.x1 - l.x0 - A[i].x1 + A[i].x0) >= 1)) {
    if (k < n - 1) { const q = r.lanes[Math.max(B[k].i, B[k + 1].i)]; if (own(q) && Math.abs(B[k + 1].x0 - A[k + 1].x0 + by) < 1) give(q, by); }
    else if (Math.abs(W - A[k].x1) < 1) { const a = room0(r.aisle), q = k ? r.lanes[Math.max(B[k].i, B[k - 1].i)] : null; if (q ? own(q) : num(a.left) && !(a.auto && a.auto.left === a.left)) { if (q) give(q, by); else if (a.left + by >= 0) sideTo(r, 'left', a.left + by); } }
  }
  const far = (x) => x.ends.filter((e) => e.at === 'far'), E = far(g0), F = far(g), m = F.findIndex((e, i) => Math.abs(e.depth - E[i].depth) >= 1); if (m < 0) return;
  const q = r.ends[F[Math.min(m + 1, F.length - 1)].k]; if (own(q) && (m < F.length - 1 || Math.abs(L - E[m].v0 - E[m].depth) < 1)) give(q, E[m].depth - F[m].depth);
}
const room0 = (a) => (a && typeof a === 'object' ? Object.assign({}, a) : num(a) ? { wall: a, between: a } : {});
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
const DOOR_SIDE = 10; // from a corner
const DOOR_WALL = 60; // the shortest wall that takes one
// a door is as wide as it was given, and never wider than its wall; its middle keeps half of that and a little more from a corner
export const doorWide = (len, w) => Math.max(40, Math.min(num(w) && w > 0 ? w : DOOR_W, len - 2 * DOOR_SIDE));
export const doorEdge = (len, w) => Math.min(len / 2, doorWide(len, w) / 2 + DOOR_SIDE);
// doors that were given no width share a wall that is short of room: they get narrower, down to 60 cm, with 20 cm of wall between them
const DOOR_MIN = 60, DOOR_JAMB = 20, DOOR_PASS = 80; // (DOOR_PASS: between two lanes the main door steps aside to a walkway of at least this)
const leastWide = (x) => (num(x.set) ? x.w : Math.min(x.w, DOOR_MIN));
export const doorFits = (doors, wi, len, off, set, skip) => { const me = leastWide({ w: doorWide(len, set), set: set }); return !doors.some((x, k) => k !== skip && x.wall === wi && Math.abs(x.offset - off) < (leastWide(x) + me) / 2 + DOOR_JAMB); };
function shareWall(L) {
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.wall !== b.wall || !doorClash(a, b)) continue;
    const by = Math.abs(a.offset - b.offset), fa = num(a.set) ? null : leastWide(a), fb = num(b.set) ? null : leastWide(b); if (fa == null && fb == null) continue;
    let left = 2 * (by - (by >= 2 * DOOR_MIN ? DOOR_GAP : DOOR_JAMB)); // what the two can be wide together
    if (fa != null && fb != null) { const m = left / 2, s = a.w < b.w ? a : b, t = s === a ? b : a; s.w = Math.max(leastWide(s), Math.min(s.w, m)); t.w = Math.max(leastWide(t), Math.min(t.w, left - s.w)); } else { const x = fa != null ? a : b, y = x === a ? b : a; x.w = Math.max(leastWide(x), Math.min(x.w, left - y.w)); }
    a.w = Math.round(a.w); b.w = Math.round(b.w);
  }
  return L;
}
export const doorClash = (a, b) => Math.abs(a.offset - b.offset) < (a.w + b.w) / 2 + DOOR_GAP;
const WALL_NAMES = ['front', 'right', 'back', 'left'];
export function edgeOf(cps, i) {
  const n = cps.length, a = cps[i], b = cps[(i + 1) % n];
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1, sg = polyArea(cps) >= 0 ? 1 : -1;
  return { i: i, a: a, len: len, tu: dx / len, tv: dz / len, nu: sg * dz / len, nv: -sg * dx / len };
}
// which side of the room an outward normal looks at
const sideOfNormal = (nu, nv) => (Math.abs(nv) >= Math.abs(nu) ? (nv < 0 ? 'front' : 'back') : (nu > 0 ? 'right' : 'left'));
// what a wall is called on every card: by where the main door is now, also in a room that was built with its door on another side. side: one of the room's own sides, or 'near' and 'far', seen from the end the pens are
// counted from. g: what roomGeom gives
export const wallWord = (g, side) => { const near = g.vflip ? 'back' : 'front'; return side === 'left' || side === 'right' ? side : side === 'far' || (side !== 'near' && side !== near) ? 'back' : g.doors.some((x) => x.main && x.side === near) ? 'door' : 'front'; };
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
// what hangs on a wall does not hang in a doorway: 30 cm beside that door instead, on the other side of it where the wall ends there or the next door is; no place: where it is
export const besideDoor = (doors, wi, len, off) => { const on = (o) => doors.find((x) => x.wall === wi && Math.abs(o - x.offset) < x.w / 2 + 20), d = on(off); if (!d) return off; const s = off < d.offset ? -1 : 1, to = [s, -s].map((k) => d.offset + k * (d.w / 2 + 30)).find((o) => o >= 0 && o <= len && !on(o)); return to == null ? off : to; };
// the doors as derived: where each stands, and which way the pens are counted
function readDoors(room, cps, autoU) {
  let list;
  if (Array.isArray(room.doors) && room.doors.length) list = room.doors.map((d) => { const o = { wall: d.wall, offset: d.offset, main: !!d.main }; if (d.id) o.id = d.id; if (d.to) o.to = d.to; if (d.auto) o.auto = true; if (num(d.w)) o.w = d.w; if (num(d.lim)) o.lim = d.lim; if (d.far != null) o.far = !!d.far; return o; });
  else {
    const u = room.door && num(room.door.offset) ? room.door.offset : autoU;
    const fe = frontEdge(cps, u);
    list = [{ wall: fe.i, offset: fe.off, main: true }];
  }
  let mi = list.findIndex((d) => d.main);
  if (mi < 0) mi = 0;
  const L = shareWall(list.map((d, k) => {
    let wi = wallIndex(room, cps, d.wall);
    if (wi < 0) wi = 0;
    const e = edgeOf(cps, wi);
    let off = num(d.offset) ? d.offset : e.len / 2;
    const dw = num(d.w) ? d.w : d.lim, ed = doorEdge(e.len, dw), end = e.len - ed;
    // (two doors past the end of a wall that got shorter stand side by side there, not on each other)
    const past = off > end ? list.filter((q, j) => j !== k && num(q.offset) && q.offset > end && Math.max(0, wallIndex(room, cps, q.wall)) === wi && (q.offset > off || (q.offset === off && j < k))).length : 0;
    // (and so at its beginning)
    const pre = off < ed ? list.filter((q, j) => j !== k && num(q.offset) && q.offset < ed && Math.max(0, wallIndex(room, cps, q.wall)) === wi && (q.offset < off || (q.offset === off && j < k))).length : 0, step = doorWide(e.len, dw) + DOOR_GAP;
    off = Math.min(end, Math.max(ed, Math.min(off, end) - past * step) + pre * step);
    const x = { i: k, main: k === mi, wall: wi, side: sideOfNormal(e.nu, e.nv), offset: off, w: doorWide(e.len, dw), len: e.len, u: e.a[0] + e.tu * off, v: e.a[1] + e.tv * off, nu: e.nu, nv: e.nv, tu: e.tu, tv: e.tv };
    if (d.id) x.id = d.id; if (d.to) x.to = d.to; if (d.auto) x.auto = true; if (num(d.w)) x.set = d.w; else if (num(d.lim)) x.lim = d.lim; if (d.far != null) x.far = !!d.far;
    return x;
  }));
  // (one that got narrower for the door beside it stands as near to the corner as it was put)
  L.forEach((x, k) => { const want = list[k].offset, ed = x.w / 2 + DOOR_SIDE; if (!num(want) || x.w >= doorWide(x.len, num(list[k].w) ? list[k].w : list[k].lim)) return; const off = Math.min(x.len - ed, Math.max(ed, want)); x.u += x.tu * (off - x.offset); x.v += x.tv * (off - x.offset); x.offset = off; });
  return L;
}

// a door in the front wall that a lane stands in front of steps aside: { u, w }, or null when it stays. It goes to the nearest place that is free
// as wide as the door; a narrower walkway counts as further off, so it is taken where the wide floor is far away.
// (a lane before more than a quarter of the opening is enough to go to a place about as wide; to a much narrower one only when its middle is shut)
function doorAside(x, lanes, doors, W) {
  const ls = lanes.filter((l) => !l.inline).sort((p, q) => p.x0 - q.x0), over = (l, u, w) => Math.min(l.x1, u + w / 2) - Math.max(l.x0, u - w / 2);
  if (!ls.some((l) => over(l, x.u, x.w) > x.w / 4)) return null;
  const gaps = [], out = []; let lo = 0; ls.forEach((l) => { if (l.x0 - lo >= DOOR_PASS) gaps.push([lo, l.x0]); lo = Math.max(lo, l.x1); }); if (W - lo >= DOOR_PASS) gaps.push([lo, W]);
  // (no floor to go to: between two lanes, where there is most between them, it is less in the way than anywhere else)
  if (!gaps.length) { const g = ls.slice(1).map((l, i) => [Math.max(...ls.slice(0, i + 1).map((q) => q.x1)), l.x0]).sort((p, q) => q[1] - q[0] - p[1] + p[0] || Math.abs(p[1] - W / 2) - Math.abs(q[1] - W / 2))[0]; return g ? { u: (g[0] + g[1]) / 2, w: x.w, thin: true } : null; }
  const w0 = num(x.set) ? x.set : DOOR_W, shut = ls.some((l) => x.u > l.x0 - 10 && x.u < l.x1 + 10);
  gaps.forEach((q) => {
    // (beside a side wall the door keeps its distance to the corner)
    const a = q[0] > 0 ? q[0] : 30, b = q[1] < W ? q[1] : W - 30, less = Math.max(0, w0 - (b - a)); if (b - a < DOOR_MIN || (less > w0 / 3 && !shut)) return;
    // (in a usual walkway of 1.2 m it stays as wide as it is, as the doors of the other rooms do)
    const w = num(x.set) || less <= w0 / 3 ? w0 : b - a, u = b - a < w0 + 40 ? (a + b) / 2 : Math.min(Math.max(x.u, a + w / 2 + 10), b - w / 2 - 10);
    out.push({ u: u, w: w, far: Math.abs(u - x.u) + less * 5, on: doors.some((d) => d !== x && d.side === x.side && Math.abs(d.u - u) < (d.w + w) / 2 + 20) });
  });
  const to = out.sort((p, q) => (p.on ? 1 : 0) - (q.on ? 1 : 0) || p.far - q.far)[0] || null;
  // (the only place left is where another door stands: beside that one, as far from it as the walkway goes)
  if (to && to.on) {
    const D = doors.filter((d) => d !== x && d.side === x.side), q = gaps.find((g) => to.u > g[0] && to.u < g[1]), free = (u) => Math.min(...D.map((d) => Math.abs(d.u - u)));
    const u = q && [q[0] + DOOR_MIN / 2 + 10, q[1] - DOOR_MIN / 2 - 10].sort((m, n) => free(n) - free(m))[0]; if (q && free(u) > free(to.u) && free(u) >= DOOR_MIN + DOOR_JAMB) to.u = u;
  }
  return to;
}

// the doors somebody put there that a lane stands in front of, in the wall where the lanes start or in a side wall, each with the place beside the lanes it could step aside to:
// [{ i, u0, u, offset, w }]. Not one that joins two rooms, nor where that wall has no free floor behind it (pens may stand out past the walls)
export function doorsShut(r, g) {
  if (g.entry !== 'front' && g.entry !== 'back') return [];
  const c = cornersOf(r, g), W = r.outline && r.outline.length ? Math.max(...r.outline.map((p) => p[0])) : g.W - g.ou, len = (x) => { const i = wallIndex(r, c, x.wall), a = c[i], b = c[(i + 1) % c.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
// (a side wall: what stands right at it, along the room)
  const L = r.outline && r.outline.length ? Math.max(...r.outline.map((p) => p[1])) : g.L, V = (q) => Object.assign({}, q, { u: q.v }), runs = (s) => [].concat(...g.lanes.filter((l) => !l.inline && (s === 'left' ? l.x0 : W - l.x1) < DOOR_MIN).map((l) => l.runs.map((q) => { const a = g.v0 + (l.voff || 0) + q.off, b = a + (q.ws ? q.ws.reduce((n, w) => n + w, 0) : q.n * q.w); return g.vflip ? { x0: g.dL - b, x1: g.dL - a } : { x0: a, x1: b }; })));
  return g.doors.filter((x) => (x.side === g.entry || (c.length === 4 && /left|right/.test(x.side))) && !x.auto && (Array.isArray(r.doors) && r.doors.length || r.door && num(r.door.offset)) && !(x.to && x.to.kind === 'room')).map((x) => {
    const s = x.side !== g.entry, q = s ? V(x) : x, t = s ? doorAside(q, runs(x.side), g.doors.map((d) => (d === x ? q : V(d))), L) : doorAside(x, g.lanes, g.doors, W), at = t && round(x.offset + (t.u - q.u) * ((s ? x.tv : x.tu) || 1));
    return t && !t.thin && !t.on && at >= t.w / 2 && at <= len(x) - t.w / 2 ? { i: x.i, u0: x.u, u: s ? x.u : t.u, offset: at, w: t.w } : null;
  }).filter(Boolean);
}

// where a walkway across all lanes cuts each of them: after pen `after` of lane i, and in every other lane between the two pens nearest to that line.
// A lane with no such place within 4 m stays whole. The place in lane i itself comes first
const penLines = (ln) => { const out = []; ln.runs.forEach((ru) => { if (ru.space) return; for (let j = 0; j < ru.n; j++) { const off = ru.offs ? ru.offs[j] : j * ru.w, w = ru.ws ? ru.ws[j] : ru.w; out.push({ pen: ru.i0 + j + 1, v: (ln.voff || 0) + ru.off + off + w }); } }); return out; };
export function splitCuts(gm, i, after) {
  const out = [{ lane: i, after: after }], cut = gm.lanes[i] && penLines(gm.lanes[i]).find((x) => x.pen === after);
  if (cut) gm.lanes.forEach((ln) => { if (ln.i === i || ln.empty) return; const ls = penLines(ln); if (ls.length < 2) return; const q = ls.slice(0, -1).sort((a, b) => Math.abs(a.v - cut.v) - Math.abs(b.v - cut.v))[0]; if (Math.abs(q.v - cut.v) <= 400) out.push({ lane: ln.i, after: q.pen }); });
  return out;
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
  { id: 'climate', name: 'Climate controller', serves: 'room' },
  { id: 'fan', name: 'Ventilation fan', serves: 'room' },
  { id: 'temp', name: 'Temperature and humidity sensor', serves: 'spot' },
  { id: 'nh3', name: 'Ammonia sensor', serves: 'spot' },
  { id: 'feeder', name: 'Feed line', serves: 'pens' },
  { id: 'water', name: 'Water line', serves: 'pens' },
  { id: 'heat', name: 'Heat lamps', serves: 'pens' },
  { id: 'camera', name: 'Camera', serves: 'pens' },
  { id: 'floor', name: 'Moving floor', serves: 'pens' },
  { id: 'scale', name: 'Scale', serves: 'pens' }
];
const deviceKind = (k) => DEVICE_KINDS.find((x) => x.id === k) || null;
// the order of the lanes wherever they are listed: A to Z, then AA. (They are kept in the order they were made)
export const byLetter = (a, b) => a.length - b.length || a.localeCompare(b);
// pen codes said short: A1–A4, B7
export function penRanges(codes) {
  const by = {};
  codes.forEach((c) => { const m = /^([A-Z]+)(\d+)$/.exec(c); if (m) (by[m[1]] = by[m[1]] || []).push(+m[2]); });
  return Object.keys(by).sort(byLetter).map((L) => {
    const ns = by[L].sort((a, b) => a - b), out = [];
    let a = ns[0], b = ns[0];
    ns.slice(1).concat([null]).forEach((n) => { if (n === b + 1) b = n; else { out.push(a === b ? L + a : L + a + '–' + L + b); a = n; b = n; } });
    return out.join(', ');
  }).join(', ');
}
// the id of a new device: no other device of the farm has it. A code is on the label of one real device: it is refused when another device has it already
const newDevId = (d) => { let id = ''; do id = 'dev' + Math.random().toString(36).slice(2, 9); while (d.rooms.some((r) => (r.devices || []).some((x) => x.id === id))); return id; };
// a name or a code as it is read, for telling whether two are the same: capitals, spaces and the wide letters and digits of a Chinese keyboard do not count
export const nameKey = (s) => String(s == null ? '' : s).normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
const codeAt = (rooms, code, but) => { const c = nameKey(code); return rooms.find((r) => (r.devices || []).some((x) => x !== but && x.code && nameKey(x.code) === c)) || null; };
const codeFree = (d, code, but) => { const r = codeAt(d.rooms, code, but); if (r) fail(String(code).trim() + ' is in ' + r.name + ' already'); };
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
  // (bar: the piece that joins the branches, null for one branch: from, to, how far along the room, and the way to the wall beside it. In Farm view the mark of the line stands on it: view.devs.js)
  const bar = ks.length > 1 ? [aisles[ks[0]], aisles[ks[ks.length - 1]], vf, doorLow ? -1 : 1].map((x) => Math.round(x)) : null;
  if (bar) segs.unshift([aisles[ks[0]], vf, aisles[ks[ks.length - 1]], vf]);
  // the device stands in the aisle that serves the most of its pens, beside their middle
  const k0 = ks.slice().sort((x, y) => (beside[y] || []).length - (beside[x] || []).length)[0], nv = beside[k0] || [vf];
  return { segs: segs.map((g) => g.map((x) => Math.round(x))), bar: bar, u: Math.round(aisles[k0]), v: Math.round((Math.min(...nv) + Math.max(...nv)) / 2) };
}
// a place that lies outside, because the room is smaller now: the nearest one in the room, 30 cm from its wall. The layout keeps the old place for when the room is as large again
function backIn(cps, u, v) {
  let best = null; cps.forEach((_, i) => { const e = edgeOf(cps, i), m = Math.min(30, e.len / 2), t = Math.max(m, Math.min(e.len - m, (u - e.a[0]) * e.tu + (v - e.a[1]) * e.tv)); [30, -30].forEach((k) => { const p = [Math.round(e.a[0] + e.tu * t + e.nu * k), Math.round(e.a[1] + e.tv * t + e.nv * k)], d = Math.hypot(p[0] - u, p[1] - v); if (inPoly(cps, p[0], p[1]) && (!best || d < best.d)) best = { d: d, p: p }; }); });
  return best ? best.p : [u, v];
}
// (name: what it is called everywhere, on the map and in every list. Two of a kind in one room have a number, in the order they were put up)
function devicesOf(room, cps, pens, doors, vflip) {
  return (room.devices || []).map((x, i) => {
    const kd = deviceKind(x.kind) || { id: x.kind, name: String(x.kind), serves: 'spot' }, twins = room.devices.filter((q) => q.kind === x.kind);
    let u = num(x.u) ? x.u : 0, v = num(x.v) ? x.v : 0, at = 'room', where = 'In the room', route = null;
    const list = Array.isArray(x.pens) ? x.pens.concat(x.away || []) : (x.pen ? [x.pen] : []);
    if (kd.serves === 'pens') {
      const there = list.filter((c) => pens.some((p) => p.code === c));
      route = routeOf(there, pens, cps);
      if (route) { u = route.u; v = route.v; at = 'floor'; }
      // (none of its pens is there any more: it stands at the end of the lane it was on, and not in a corner of the room)
      else if (!there.length && list.length) { const L = String(list[0]).replace(/\d+$/, ''), q = pens.filter((p) => String(p.code).replace(/\d+$/, '') === L).pop() || pens[pens.length - 1]; if (q) { u = q.u; v = q.v; } }
      // no walkway wide enough for its line: it stands with its pens, never in the room's corner
      else if (there.length) { const ps = pens.filter((p) => there.indexOf(p.code) >= 0); u = Math.round(ps.reduce((q, p) => q + p.u, 0) / ps.length); v = Math.round(ps.reduce((q, p) => q + p.v, 0) / ps.length); }
      where = there.length ? 'Serves ' + penRanges(there) : list.length ? 'Serves no pens now' : 'Serves no pens yet';
      // (a lane it goes to that has no pens at the moment: it is said, and pens put into it are served)
      const lane = (c) => String(c).replace(/\d+$/, ''), rows = rowNames(room), bare = [...new Set(list.map(lane))].filter((k) => rows.indexOf(k) >= 0 && !pens.some((p) => lane(p.code) === k)).sort(byLetter);
      if (bare.length) where += ' · ' + (bare.length > 1 ? 'lanes ' + bare.slice(0, -1).join(', ') + ' and ' + bare[bare.length - 1] + ' are' : 'lane ' + bare[0] + ' is') + ' empty';
    } else if (x.wall != null && cps && cps.length) {
      const wi = wallIndex(room, cps, x.wall);
      if (wi >= 0) { const e = edgeOf(cps, wi), off = besideDoor(doors || [], wi, e.len, num(x.offset) ? Math.min(e.len, Math.max(0, x.offset)) : e.len / 2); u = e.a[0] + e.tu * off; v = e.a[1] + e.tv * off; at = 'wall'; where = 'On the ' + wallWord({ vflip: vflip, doors: doors || [] }, sideOfNormal(e.nu, e.nv)) + ' wall'; }
    } else if (x.pen) {
      const p = pens.find((q) => q.code === x.pen);
      if (p) { u = p.u; v = p.v; } at = 'room';
    }
    if (kd.serves !== 'pens' && at !== 'wall') {
      if (cps && cps.length && !inPoly(cps, u, v)) [u, v] = backIn(cps, u, v);
      let best = null;
      pens.forEach((p) => { const dd = Math.hypot(p.u - u, p.v - v); if (!best || dd < best.d) best = { d: dd, code: p.code }; });
      where = best && best.d < 500 ? 'Hangs near pen ' + best.code : 'Hangs in the room';
    }
    if (kd.serves === 'room') where = 'Serves the room · ' + where.charAt(0).toLowerCase() + where.slice(1);
    return { i: i, id: x.id || 'dev' + i, kind: x.kind, name: kd.name + (twins.length > 1 ? ' ' + (twins.indexOf(x) + 1) : ''), serves: kd.serves, at: at, where: where, u: u, v: v, pen: x.pen || '', pens: list, route: route, code: x.code || '', model: x.model || '' };
  });
}
// where the lanes stand: the main door decides which end pens are counted from and which lane is A
function orientOf(main, aLeft, L) {
  const A = aLeft !== false;
  if (main.side === 'front') return { rev: !A, vflip: false };
  if (main.side === 'back') return { rev: A, vflip: true };
  // a door in a side wall counts from the end it was nearer to when it was put there (far): a room that grows later does not turn its numbers round
  const far = main.far != null ? main.far : main.v > L / 2;
  return { rev: main.side === 'left' ? !A : A, vflip: far };
}
// the main door in a side wall remembers which end it is nearer to: of the room from wall to wall, not of the pens that stand in it so far
function doorEnd(r, tm) { const g = roomGeom(r, tm), k = g.doors.findIndex((x) => x.main), x = g.doors[k]; if (!Array.isArray(r.doors) || !r.doors[k]) return; if (x.side === 'left' || x.side === 'right') r.doors[k].far = x.v > (g.L - (g.ov || 0)) / 2; else delete r.doors[k].far; }

// another door becomes the main one, or it moves to another wall: the pens are counted from it, and nothing in the room moves.
// g0 is the room before. Lanes that would swap sides keep theirs (their letters too); lanes counted from the other end now have
// their groups, their single pens, the walkways at both ends and the lanes across the room listed from there
function standStill(r, g0, tm) {
  let g = roomGeom(r, tm);
  if (g.rev !== g0.rev && (r.lanes || []).length) { if (r.aLeft === false) delete r.aLeft; else r.aLeft = false; g = roomGeom(r, tm); }
  if (g.vflip === g0.vflip || !(r.lanes || []).length) return;
  if (r.lanes.some((l) => l.inline || l.cont)) return;
  r.lanes.forEach((l) => { delete l.start; });
  r.lanes.forEach((l) => {
    const us = l.runs || [], n = us.length, tot = us.reduce((a, u) => a + (tm[u.type] && tm[u.type].space ? 0 : u.n), 0);
    l.runs = us.map((u, j) => { const q = Object.assign({}, us[n - 1 - j]), gp = j > 0 ? us[n - j].gap : undefined; if (gp == null) delete q.gap; else q.gap = gp; return crossAt(q, j > 0 && us[n - j].cross); });
    if (l.pens) { const m = {}; Object.keys(l.pens).forEach((k) => { m[tot + 1 - (+k)] = l.pens[k]; }); l.pens = m; }
    pigsPut(l, pigsList(l, tot).reverse()); // (and the pigs stay in the pen they are in)
  });
  // (a device goes on serving the pens it served, by the number they have now)
  { const nm = rowNames(r), tot = {}; r.lanes.forEach((l, i) => { tot[nm[i]] = l.runs.reduce((a, u) => a + (tm[u.type] && tm[u.type].space ? 0 : u.n), 0); }); (r.devices || []).forEach((x) => { if (Array.isArray(x.pens)) x.pens = x.pens.map((c) => { const m = /^([A-Z]+)(\d+)$/.exec(c); return m && +m[2] <= tot[m[1]] ? m[1] + (tot[m[1]] + 1 - m[2]) : c; }).reverse(); }); }
  const a = Object.assign({}, r.aisle && typeof r.aisle === 'object' ? r.aisle : {}), au = Object.assign({}, a.auto);
  a.front = g0.BACK; a.back = g0.FRONT;
  // (lanes that stopped short of the far wall start that much later when they are counted from there)
  if (!(r.ends || []).length) {
    const rest = g0.lanes.map((ln) => Math.round(g0.dL - g0.v0 - (ln.voff || 0) - ln.len)), lo = Math.max(0, Math.min(...rest)); a.front = lo;
    g0.lanes.forEach((ln, i) => { const l = r.lanes[ln.i]; if ((l.runs || []).length && rest[i] > lo) l.start = rest[i] - lo; });
  }
  const f = au.front; if (au.back != null) au.front = au.back; else delete au.front; if (f != null) au.back = f; else delete au.back;
  if (Object.keys(au).length) a.auto = au; else delete a.auto;
  r.aisle = a;
  (r.ends || []).forEach((e) => { e.at = e.at === 'door' ? 'far' : 'door'; });
}

// the room's frame: u across from the left wall as you walk in, v away from the door wall. Lanes run along v.
export function roomGeom(room, tm, hits, way, back) {
  if (!hits && Array.isArray(room.pillars) && room.pillars.length) {
    let g = roomGeom(room, tm, {});
    for (let k = 0; k < 3; k++) { const h = pillarHits(room, g), g2 = roomGeom(room, tm, h); const same = g2.dL === g.dL; g = g2; if (same) break; }
    return g;
  }
  hits = hits || {}; const rev0 = way == null ? room.aLeft === false : way;
  const al = aisleOf(room);
  const lanesIn = room.lanes || [];
  const endsIn = room.ends || [];
  const n = lanesIn.length;
  // an empty room: the size it was drawn with, else 9 by 24 m
  const bare = { w: room.base && room.base.w > 0 ? room.base.w : 900, l: room.base && room.base.l > 0 ? room.base.l : 2400 };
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
      const o = { k: kk, type: u.type, w: t.w, d: t.l, h: heightOf(t.uses[0]), n: u.n, off: off, i0: nn, ws: ws, offs: offs, span: c - off, gap: gb, walk: gb >= WALK, pattern: u.pattern, phase: u.phase || 0 }; if (o.walk && u.cross) o.cross = u.cross;
      if (t.pair) o.pair = true;
      if (t.share) o.share = t.share;
      if (t.space) o.space = t.name; else nn += u.n;
      return o;
    });
    const R = { dm: dm, len: c, nn: nn, runs: runs, empty: false, cont: null };
    if (!runs.length) { const k = l.kept; R.empty = true; R.dm = k && num(k.d) ? k.d : EMPTY_DEPTH; R.len = l.inline ? INLINE_EMPTY : k && num(k.l) ? k.l : EMPTY_LEN; }
    else if (l.cont) { const cg = num(l.cont.gap) ? l.cont.gap : INLINE_GAP; R.cont = { at: c, gap: cg }; R.len = c + cg + CONT_LEN; }
    return R;
  };
  const dims = lanesIn.map((l, i) => runsOf(l, hits[i]));
  // an empty lane beside lanes with pens is as long as they are: it does not make the room longer
  { const far = Math.max(0, ...dims.filter((x, i) => !x.empty && !(lanesIn[i] && lanesIn[i].inline)).map((x) => x.len)); if (far >= 300) dims.forEach((x, i) => { if (x.empty && !(lanesIn[i] && lanesIn[i].inline)) x.len = Math.min(x.len, far); }); }
  // nor longer than a room that was drawn smaller than an empty lane, or has walls of a size of its own
  const longest = room.base && num(room.base.l) && room.base.l > 0 ? room.base.l : room.outline && room.outline.length ? Math.max(...room.outline.map((p) => p[1])) - Math.min(...room.outline.map((p) => p[1])) : 0;
  if (longest > 0) { const cap = Math.max(200, longest - al.front - al.back); dims.forEach((x, i) => { if (x.empty && !(lanesIn[i] && (lanesIn[i].inline || lanesIn[i].kept))) x.len = Math.min(x.len, cap); }); }
  // (in a small room of a set size the first lane, without pens yet, takes the floor of its walkways as well: it is shown inside the walls)
  if (n === 1 && !endsIn.length && dims[0].empty && room.outline && room.outline.length === 4) { const x = dims[0], w = Math.max(...room.outline.map((p) => p[0])) - Math.min(...room.outline.map((p) => p[0])); x.dm = Math.min(x.dm, w); al.left = Math.min(al.left, w - x.dm); x.len = Math.min(x.len, longest); al.front = Math.min(al.front, longest - x.len); }
  // a lane may carry on straight after another (inline): it stands in the same column, past the walkway
  const idxByName = {};
  names.forEach((nm, i) => { idxByName[nm] = i; });
  const hostOf = lanesIn.map((l, i) => { const h = l && l.inline ? idxByName[l.inline.of] : undefined; return h != null && h !== i && h < n ? h : -1; });
  const rootOf = hostOf.map((h, i) => { let k = i, g = 0; while (hostOf[k] >= 0 && g++ < 8) k = hostOf[k]; return hostOf[k] >= 0 ? i : k; });
  const voffs = new Array(n).fill(null);
  const resolveV = (i, depth) => {
    if (voffs[i] != null) return voffs[i];
    const h = rootOf[i] === i ? -1 : hostOf[i];
    if (h < 0 || depth > 8) { voffs[i] = lanesIn[i] && num(lanesIn[i].start) ? Math.max(0, lanesIn[i].start) : 0; return voffs[i]; }
    const g = num(lanesIn[i].inline.gap) ? Math.max(0, lanesIn[i].inline.gap) : INLINE_GAP;
    voffs[i] = resolveV(h, depth + 1) + dims[h].len + g;
    return voffs[i];
  };
  lanesIn.forEach((_, i) => resolveV(i, 0));
  // (a room that is no rectangle keeps its walls: an empty lane that starts behind a cut-off corner ends at the wall, and what does not fit stands outside)
  const shape = room.outline && room.outline.length > 4 ? [0, 1].map((k) => Math.max(...room.outline.map((p) => p[k]))) : null;
  if (shape) dims.forEach((d, i) => { if (d.empty && voffs[i] > 0) d.len = Math.max(200, Math.min(d.len, shape[1] - al.front - voffs[i])); });
  const colDm = {};
  dims.forEach((d, i) => { if (rootOf[i] === i) colDm[i] = Math.max(colDm[i] || 0, d.dm); });
  dims.forEach((d, i) => { const r0 = rootOf[i]; colDm[r0] = Math.max(colDm[r0] || 0, d.dm); });
  const leaders = dims.map((_, i) => i).filter((i) => rootOf[i] === i);
  const standAt = (rev, shift) => {
    const order = leaders.slice();
    if (rev) order.reverse();
    const lanes = new Array(n);
    let cx = al.left + shift;
    order.forEach((i, k) => { const d = dims[i]; lanes[i] = { i: i, name: names[i], gap: i > 0 ? gapOf(room, al, i) : null, x0: cx, x1: cx + colDm[i], runs: d.runs, len: d.len, n: d.nn, voff: voffs[i], root: i, inline: false, empty: d.empty, cont: d.cont }; cx += colDm[i] + (k < order.length - 1 ? gapOf(room, al, Math.max(i, order[k + 1])) : al.right); });
    dims.forEach((d, i) => { if (rootOf[i] !== i) { const h0 = lanes[rootOf[i]]; lanes[i] = { i: i, name: names[i], gap: null, x0: h0.x0, x1: h0.x1, runs: d.runs, len: d.len, n: d.nn, voff: voffs[i], root: rootOf[i], inline: true, empty: d.empty, cont: d.cont }; } });
    return { lanes: lanes, W: n ? cx : bare.w };
  };
  const wl = standAt(room.aLeft === false, 0).W;
  // end rows: a row of pens across the room, at the far end or by the main door.
  // A pen's w runs along the row (its frontage), its l is how deep it stands.
  const edims = endsIn.map((e, k) => {
    const R = runsOf(e);
    return { k: k, at: e.at === 'door' ? 'door' : 'far', gap: num(e.gap) ? Math.max(0, e.gap) : END_GAP, runs: R.runs, len: R.empty ? Math.max(400, wl - al.left - al.right) : R.len, depth: R.dm, n: R.nn, empty: R.empty };
  });
  const maxLen = Math.max(0, ...dims.map((d, i) => voffs[i] + d.len));
  const doorRows = edims.filter((e) => e.at === 'door'), farRows = edims.filter((e) => e.at === 'far');
  // the lanes start after the clearance by the door and any end row standing there
  let v0 = al.front;
  doorRows.forEach((e) => { e.v0 = v0; v0 += e.depth + e.gap; });
  let vEnd = v0 + maxLen;
  // a row across may run from wall to wall: only one that is short enough keeps the walkways along the side walls
  const endW = Math.max(0, ...edims.map((e) => (n && e.len > wl - al.left - al.right ? e.len : e.len + al.left + al.right)));
  // an end row wider than the lanes widens the room; the lanes then stand in the middle of it
  // (a lane told how far it stands from a wall keeps that)
  const shift = n && endW > wl ? (al.setL ? 0 : al.setR ? endW - wl : (endW - wl) / 2) : 0;
  const stand = (rev) => standAt(rev, shift);
  let st = stand(rev0);
  let W = Math.max(n ? st.W + shift : bare.w, endW);
  // a row at the far end stands behind the lanes it reaches across: a short one tucks in between longer lanes
  { const wNow = room.base && num(room.base.w) ? Math.max(W, room.base.w) : W; let at = null, reg = null;
    // and one that fits wholly beside a longer lane, behind the shorter ones, stands there: [the lane on its left, the one on its right, where the shorter ones end]
    const cols = st.lanes.filter((l) => !l.inline).sort((x, y) => x.x0 - y.x0), endOf = (c) => Math.max(...st.lanes.filter((l) => l.root === c.root).map((l) => l.voff + l.len));
    const regions = []; for (let i = 0; i < cols.length; i++) for (let j = i; j < cols.length; j++) { if (i === 0 && j === cols.length - 1) continue; const A = cols[i - 1], B = cols[j + 1]; regions.push({ l: A ? A.i : -1, r: B ? B.i : -1, w: (B ? B.x0 : wNow) - (A ? A.x1 : 0), v: Math.max(...cols.slice(i, j + 1).map(endOf)) }); }
    farRows.forEach((e, q) => {
      const g0 = n || q > 0 || doorRows.length ? e.gap : 0, room2 = (x) => !e.empty && !endsIn[e.k].past && x.w >= e.len && (at != null ? at : v0 + x.v) + g0 + e.depth <= v0 + maxLen + 5;
      // (a room with a set size and no floor left behind its longest lane: a row without pens goes beside that lane as well, where the floor is widest)
      const top = room.outline && room.outline.length === 4 && regions.length ? Math.max(...room.outline.map((p) => p[1])) - Math.min(...room.outline.map((p) => p[1])) : 0, full = top && v0 + maxLen + g0 + e.depth > top + 5;
      if (full && e.empty) { const F = (q === 0 ? regions : reg ? [reg] : []).filter((x) => x.w >= 240 && (at != null ? at : v0 + x.v) + Math.min(g0, STRIP) + e.depth <= top + 5).sort((x, y) => y.w - x.w)[0]; if (F) { reg = F; e.by = F; e.len = Math.min(e.len, F.w - 40); e.v0 = (at != null ? at : v0 + F.v) + g0; at = e.v0 + e.depth; e.only = true; vEnd = Math.max(vEnd, at); return; } }
      const R = q === 0 ? regions.filter(room2).sort((x, y) => x.v - y.v || y.w - x.w)[0] : reg && room2(reg) ? reg : null;
      if (R) { reg = R; e.by = R; e.only = full; e.v0 = (at != null ? at : v0 + R.v) + g0; at = e.v0 + e.depth; return; }
      if (reg) { at = Math.max(at, v0 + maxLen); reg = null; }
      const a = (wNow - e.len) / 2 + (endsIn[e.k].off || 0), b = a + e.len, m = e.empty ? [] : st.lanes.filter((l) => back || endsIn[e.k].past || (l.x0 < b - 5 && l.x1 > a + 5)).map((l) => l.voff + l.len);
      e.v0 = (at != null ? at : v0 + (m.length ? Math.max(...m) : maxLen)) + (n || q > 0 || doorRows.length ? e.gap : 0); at = e.v0 + e.depth; vEnd = Math.max(vEnd, at);
    }); }
  let L = n || edims.length ? Math.max(vEnd + al.back, al.setB ? 200 : 600) : bare.l;
  // a room made empty keeps its first length however few pens stand in it; it still grows when the pens need more
  if (room.base && num(room.base.l)) L = Math.max(L, room.base.l);
  if (room.base && num(room.base.w)) W = Math.max(W, room.base.w);
  // pens deeper than the room was: one lane against a wall keeps a way along its front, until the room is given a size
  if (n === 1 && !edims.length && !dims[0].empty && room.base && room.base.w > 0 && !al.left && !al.right && !(room.outline && room.outline.length)) W = Math.max(W, st.W + ROW_WALK);
  // pens drawn by hand may stand past the rectangle the lanes make: the room grows to hold them
  (room.pens || []).forEach((p) => p.polygon.forEach((q) => { W = Math.max(W, q[0] + 60); L = Math.max(L, q[1] + BACK); }));
  // an empty room with a set size is that size, not the size a new room starts with
  // (the same with a lane in it that has no pens yet: its place is shown inside the walls)
  if (room.outline && room.outline.length && dims.every((x) => x.empty) && !edims.length && !(room.pens || []).length) { W = Math.max(...room.outline.map((p) => p[0])) - Math.min(0, ...room.outline.map((p) => p[0])); L = Math.max(...room.outline.map((p) => p[1])) - Math.min(0, ...room.outline.map((p) => p[1])); }
  if (shape) { W = Math.min(W, shape[0]); L = Math.min(L, shape[1]); }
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
    if (al.left > 0) cand.push(al.left / 2);
    if (al.right > 0) cand.push(W - al.right / 2);
    const byX = st.lanes.slice().sort((a, b) => a.x0 - b.x0);
    for (let k = 0; k + 1 < byX.length; k++) if (byX[k + 1].x0 - byX[k].x1 >= 80) cand.push((byX[k].x1 + byX[k + 1].x0) / 2);
    // (no walkway was asked for: what is left beside the outer lanes is one)
    if (!cand.length && byX.length) { if (byX[0].x0 >= 80) cand.push(byX[0].x0 / 2); if (W - byX[byX.length - 1].x1 >= 80) cand.push((byX[byX.length - 1].x1 + W) / 2); }
    if (cand.length) autoU = cand.reduce((b, c) => (Math.abs(c - W / 2) < Math.abs(b - W / 2) ? c : b), cand[0]);
  }
  let doors = readDoors(room, cps, Math.min(Math.max(autoU, 110), W - 110));
  // a main door that was only pinned (nobody moved it): once a lane stands in front of it, it opens at the nearest free place
  const own = Array.isArray(room.doors) && room.doors.length, pin = doors.find((x) => x.main && (x.auto || (!own && !(room.door && num(room.door.offset)))) && x.side === 'front');
  if (pin) { const to = doorAside(pin, st.lanes, doors, W); if (to) { const list = doors.map((x) => storeDoor(room, x)); list[pin.i].offset = round(Math.max(0, pin.offset + (to.u - pin.u) * (pin.tu || 1))); /* (where a corner is cut off, on the piece of wall in front of that place) */ if (cps.length > 4) { const fe = frontEdge(cps, to.u); if (fe.i !== pin.wall) { list[pin.i].wall = storeWall(room, fe.i); list[pin.i].offset = round(fe.off); } } if (!num(list[pin.i].w) && to.w < DOOR_W) list[pin.i].lim = round(to.w); doors = readDoors(Object.assign({}, room, { doors: list }), cps, autoU); } }
  const main = doors.find((d) => d.main);
  const o = orientOf(main, room.aLeft, dL);
  // (the lanes are laid from the other side: what a row across finds behind them is another thing there)
  if (o.rev !== rev0) { if (way == null && farRows.length && n) return roomGeom(room, tm, hits, o.rev, back); st = stand(o.rev); }
  // each end row is centred across the room; it is counted from the side lane A is on
  const ends = edims.map((e) => ({ i: n + e.k, k: e.k, name: names[n + e.k], at: e.at, v0: e.v0, depth: e.depth, len: e.len, n: e.n, runs: e.runs, empty: e.empty, u0: (dW - e.len) / 2 }));
  // (one beside a longer lane stands in the middle of the space there)
  edims.forEach((e, k) => { if (!e.by) return; const a = st.lanes[o.rev !== rev0 ? e.by.r : e.by.l], b = st.lanes[o.rev !== rev0 ? e.by.l : e.by.r], lo = a ? a.x1 : 0, hi = b ? b.x0 : dW; ends[k].u0 = Math.round((o.rev ? 2 * dW - lo - hi - e.len : lo + hi - e.len) / 2); if (e.only) ends[k].wide = Math.round(hi - lo); });
  // (where a corner is cut off, in the middle between the walls there: the widest piece of floor as deep as the row)
  if (room.outline && room.outline.length > 4) ends.forEach((e) => { if (edims[e.k].by) return; const w = widestAt(room.outline, o.vflip ? dL - e.v0 - e.depth : e.v0, o.vflip ? dL - e.v0 : e.v0 + e.depth), full = outlineSpan(room.outline); if (!w) return; if (w.right - w.left > full - 1) return; e.wide = Math.round(w.right - w.left); if (w.right - w.left < e.len) { if (!e.empty || w.right - w.left < 240) return; e.len = Math.round(w.right - w.left - 40); } const c = (w.left + w.right) / 2; e.u0 = Math.round((o.rev ? dW - c : c) - e.len / 2); });
  // (moved over to that middle it came to stand on a lane that is longer than the ones it reached across before: then it goes behind all of them)
  if (!back && room.outline && room.outline.length > 4 && ends.some((e) => e.at === 'far' && !e.empty && !edims[e.k].by && st.lanes.some((l) => !l.empty && l.x0 < (o.rev ? dW - e.u0 : e.u0 + e.len) - 5 && l.x1 > (o.rev ? dW - e.u0 - e.len : e.u0) + 5 && v0 + (l.voff || 0) + l.len > e.v0 + 5))) return roomGeom(room, tm, hits, way, true);
  ends.forEach((e) => { if (num(endsIn[e.k].gap)) e.gap = endsIn[e.k].gap; });
  // (off: a wall was pulled and the row stayed where it stood, that far from the middle)
  ends.forEach((e) => { const x = endsIn[e.k].off, top = Math.max(dW, W - ou) - e.len; if (num(x) && top > 0) { const u = o.rev ? dW - e.u0 - e.len : e.u0, v = Math.min(top, Math.max(0, u + x)); e.u0 = o.rev ? dW - v - e.len : v; } });
  // (a rectangle with a set size is as large as its walls and the pens in it. A walkway that asks for more than the walls leave makes it no larger)
  if (room.outline && room.outline.length === 4 && n + edims.length) {
    const u = Math.max(...room.outline.map((p) => p[0]), ...st.lanes.map((l) => l.x1), ...ends.map((e) => (o.rev ? dW - e.u0 : e.u0 + e.len)), ...(room.pens || []).map((p) => Math.max(...p.polygon.map((q) => q[0])))), far = (a, b) => (o.vflip ? dL - a : b);
    const v = Math.max(...room.outline.map((p) => p[1]), ...st.lanes.map((l) => far(v0 + (l.voff || 0), v0 + (l.voff || 0) + l.len)), ...ends.map((e) => far(e.v0, e.v0 + e.depth)), ...(room.pens || []).map((p) => Math.max(...p.polygon.map((q) => q[1]))));
    W = Math.min(W, u + ou); L = Math.min(L, v + ov);
  }
  const ow = W + 2 * TW, ol = L + 2 * TW;
  const odd = quarter(room) % 2 === 1;
  const gmOut = { pillars: (room.pillars || []).map((p, i) => ({ i: i, u: p.u, v: p.v, s: p.s || PILLAR })), W: W, L: L, dW: dW, dL: dL, ou: ou, ov: ov, TW: TW, FRONT: al.front, BACK: al.back, v0: v0, aisle: { wall: al.wall, between: al.between }, lanes: st.lanes, ends: ends, doors: doors, doorX: main.side === 'front' ? main.u : W / 2, vflip: o.vflip, rev: o.rev, entry: main.side, ow: ow, ol: ol, fw: odd ? ol : ow, fl: odd ? ow : ol };
  // which side of its lane a pen keeps to when the lane has deeper ones (1: the far side as x or v runs, -1: the near one)
  // (in a room with a set size the strip along the wall that nobody asked for is no walkway either: pens that stand there do not leave it when deeper ones join them)
  const as = room.aisle && typeof room.aisle === 'object' ? room.aisle : {}, byWall = (ln, s) => !!(room.outline && room.outline.length && as.auto && num(as.auto[s]) && as.auto[s] === as[s] && !(as.kept && num(as.kept[s]))) && !gmOut.lanes.some((x) => (s === 'left' ? x.x0 < ln.x0 - 1 : x.x1 > ln.x1 + 1));
  gmOut.lanes.forEach((ln) => { const f = laneFace(room, gmOut, ln), g = laneGaps(gmOut, ln), back = f > 0 ? g[0] : g[1], front = f > 0 ? g[1] : g[0]; const kp = (room.lanes[ln.i] || {}).keep; ln.hold = kp ? (kp === 'back' ? -f : f) : (back <= 30 && front > 30) || (back <= front && byWall(ln, f > 0 ? 'left' : 'right')) ? -f : f; });
  gmOut.ends.forEach((e) => { const door = e.at === 'door', into = door ? 1 : -1, fl = (endsIn[e.k] || {}).flip ? -into : into, back = door ? e.v0 : L - e.v0 - e.depth; const kp = (endsIn[e.k] || {}).keep; e.hold = kp ? (kp === 'back' ? -fl : fl) : back <= 30 && fl === into ? -fl : fl; });
  return gmOut;
}
const PILLAR = 40; // a pillar's side, cm
// the way a lane's fronts face, 1 to the right and -1 to the left: the wider walkway beside it, unless it was turned
function laneGaps(gm, ln) { const byX = gm.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), k = byX.indexOf(ln.inline ? gm.lanes[ln.root] : ln); return [k > 0 ? ln.x0 - byX[k - 1].x1 : ln.x0, k < byX.length - 1 ? byX[k + 1].x0 - ln.x1 : gm.dW - ln.x1]; }
function laneFace(r, gm, ln) {
  const [left, right] = laneGaps(gm, ln);
  const f = right > left + 1 ? 1 : left > right + 1 ? -1 : ((ln.x0 + ln.x1) / 2 <= gm.dW / 2 ? 1 : -1);
  return (r.lanes[ln.i] || {}).flip ? -f : f;
}
// how the lanes with pens in them face, by letter, seen from the side lane A is on (a room whose lanes swap sides swaps them all)
export function facings(r, tm) { const gm = roomGeom(r, tm), out = {}; gm.lanes.forEach((ln) => { if (((r.lanes[ln.i] || {}).runs || []).length) out[ln.name] = laneFace(r, gm, ln) * (gm.rev ? -1 : 1); }); return out; }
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
// (p: the rectangles of a room that is not one itself, walls included, so that another room may stand in the corner that was cut off. While pens stick out of it, it takes its whole box)
export const fpOf = (room, gm) => {
  const a = room.at || { x: 0, z: 0 }, f = { x0: a.x, z0: a.z, x1: a.x + gm.fw, z1: a.z + gm.fl }, o = room.outline; if (!o || o.length < 5) return f;
  const span = (k) => Math.max(...o.map((p) => p[k])) - Math.min(...o.map((p) => p[k])), P = gm.W > span(0) + 1 || gm.L > span(1) + 1 ? null : partsOf(o); if (!P) return f;
  const q = quarter(room), cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2, turn = (u, v) => { const x = u + gm.ou - gm.W / 2, z = gm.L / 2 - gm.ov - v; return q === 0 ? [x, z] : q === 1 ? [z, -x] : q === 2 ? [-x, -z] : [-z, x]; };
  f.p = P.map((r) => { const m = turn(r[0] - TW, r[1] - TW), n = turn(r[2] + TW, r[3] + TW); return { x0: cx + Math.min(m[0], n[0]), x1: cx + Math.max(m[0], n[0]), z0: cz + Math.min(m[1], n[1]), z1: cz + Math.max(m[1], n[1]) }; }); return f;
};
const overlapBox = (a, b, gap) => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap && (!(a.p || b.p) || (a.p || [a]).some((s) => (b.p || [b]).some((t) => s.x0 < t.x1 + gap && s.x1 > t.x0 - gap && s.z0 < t.z1 + gap && s.z1 > t.z0 - gap)));
const bboxOf = (bs) => { const b = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }; bs.forEach((f) => { b.x0 = Math.min(b.x0, f.x0); b.z0 = Math.min(b.z0, f.z0); b.x1 = Math.max(b.x1, f.x1); b.z1 = Math.max(b.z1, f.z1); }); return b; };
const padBox = (b, p) => ({ x0: b.x0 - p, x1: b.x1 + p, z0: b.z0 - p, z1: b.z1 + p });
const unionBox = (a, b) => ({ x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1) });

// ---------- the patches under the rooms ----------
// A section hugs its rooms (+2 m) and a zone hugs its sections (+3 m). One with nothing in it is a placeholder at the
// spot it was put (`at`, the middle, in cm): a section 24 x 16 m, a zone 48 x 32 m.
export const EMPTY_SECTION = { w: 2400, h: 1600 };
export const EMPTY_ZONE = { w: 4800, h: 3200 };
const groundVal = (s) => { if (!num(s.w) || !num(s.h) || s.w < 100 || s.h < 100) fail('size needs w and h in cm'); return { w: round(s.w), h: round(s.h) }; };
const zoneIdOfRoom = (doc, r) => { const s = r.section ? doc.sections.find((x) => x.id === r.section) : null; return s ? (s.zone || '') : (r.zone || ''); };
function patchBoxes(doc, fps, hints) {
  hints = hints || {};
  const sec = {}, zone = {};
  doc.sections.forEach((s) => {
    const rs = doc.rooms.filter((r) => r.section === s.id && fps[r.id]);
    if (rs.length) { sec[s.id] = { hull: padBox(bboxOf(rs.map((r) => fps[r.id])), 200), empty: false }; return; }
    const h = s.at || hints[s.id], E0 = s.size && num(s.size.w) && num(s.size.h) ? s.size : EMPTY_SECTION;
    const zr = doc.rooms.filter((r) => s.zone && zoneIdOfRoom(doc, r) === s.zone && fps[r.id]);
    const zb = zr.length ? bboxOf(zr.map((r) => fps[r.id])) : null;
    const c = h || (zb ? { x: zb.x1 + EMPTY_SECTION.w / 2 + 500, z: zb.z0 + EMPTY_SECTION.h / 2 } : { x: 0, z: 0 });
    sec[s.id] = { hull: { x0: c.x - E0.w / 2, x1: c.x + E0.w / 2, z0: c.z - E0.h / 2, z1: c.z + E0.h / 2 }, empty: true };
  });
  meetAt(doc, fps, doc.sections, sec, (r) => r.section);
  doc.zones.forEach((z) => {
    let b = null;
    const add = (rc) => { b = b ? unionBox(b, rc) : Object.assign({}, rc); };
    doc.sections.forEach((s) => { if (s.zone === z.id) add(sec[s.id].hull); });
    doc.rooms.forEach((r) => { if (!r.section && r.zone === z.id && fps[r.id]) add(fps[r.id]); });
    const c = z.at;
    // (size: the ground it was given, drawn or pulled. It stays that large with rooms on it; a zone without one lies close round its rooms)
    const e = z.size && num(z.size.w) && num(z.size.h) ? z.size : EMPTY_ZONE, yard = c ? { x0: c.x - e.w / 2, x1: c.x + e.w / 2, z0: c.z - e.h / 2, z1: c.z + e.h / 2 } : null;
    const hasRooms = doc.rooms.some((r) => fps[r.id] && zoneIdOfRoom(doc, r) === z.id);
    // sections without rooms yet: the zone keeps the size it was made at until rooms arrive and it hugs them
    if (b && yard && e === z.size) { zone[z.id] = { hull: unionBox(yard, padBox(b, 300)), empty: false, bare: !hasRooms }; return; }
    if (b) { zone[z.id] = hasRooms || !yard ? { hull: padBox(b, 300), empty: false, bare: false } : { hull: unionBox(yard, padBox(b, 300)), empty: false, bare: true }; return; }
    zone[z.id] = { hull: yard, empty: true, bare: false };
  });
  meetAt(doc, fps, doc.zones, zone, (r) => zoneIdOfRoom(doc, r), sec);
  return { sec: sec, zone: zone };
}
// rooms that were grouped where they stand can be so near to the others that both grounds would lie over each other: there each ends half way between the rooms
// (meets: the ids of those others; 'room:' and its id for a room that was clicked out and is in none). As soon as rooms stand in between each other this does nothing
function meetAt(doc, fps, L, H, of, sec) {
  L.forEach((q) => (q.meets || []).forEach((id) => {
    const at = (i) => { if (i.indexOf('room:') === 0) { const r = doc.rooms.find((x) => 'room:' + x.id === i), b = r && !of(r) && fps[r.id]; return b ? { i: i, r: b, h: Object.assign({}, b) } : null; } const f = doc.rooms.filter((r) => fps[r.id] && of(r) === i).map((r) => fps[r.id]); return f.length && H[i] ? { i: i, r: bboxOf(f), h: H[i].hull } : null; }, a = at(q.id), b = at(id); if (!a || !b || !hitBox(a.h, b.h)) return;
    const gap = (k) => Math.max(b.r[k + '0'] - a.r[k + '1'], a.r[k + '0'] - b.r[k + '1']), k = gap('x') >= gap('z') ? 'x' : 'z', g = gap(k), e = Math.min(g / 2, 200), k0 = k + '0', k1 = k + '1', lo = a.r[k1] <= b.r[k0] ? a : b, hi = lo === a ? b : a; if (g < 0) return;
    const v = round(Math.max(lo.r[k1] + e, Math.min(hi.r[k0] - e, (lo.h[k1] + hi.h[k0]) / 2))), its = (x) => [x.h].concat(sec ? doc.sections.filter((s) => s.zone === x.i).map((s) => sec[s.id].hull) : []);
    // (a section without rooms lies beyond that line: nothing is cut off)
    if (its(lo).some((h) => v - h[k0] < 100) || its(hi).some((h) => h[k1] - v < 100)) return;
    its(lo).forEach((h) => { h[k1] = Math.min(h[k1], v); }); its(hi).forEach((h) => { h[k0] = Math.max(h[k0], v); });
  }));
}
const meetsNow = (d, q, L, H) => { const l = L.filter((x) => x !== q && hitBox(H[q.id].hull, H[x.id].hull)).map((x) => x.id); if (l.length) q.meets = l; };
const meetsNoMore = (d, q) => { d.zones.concat(d.sections).forEach((x) => { if (x === q) delete x.meets; else if (x.meets) x.meets = x.meets.filter((i) => i !== q.id); }); };
// the footprint of every room and the patches round them, without deriving the pens
// does this room stand on another room?
function roomClash(d, r) {
  const B = boxesOf(d), me = B.fps[r.id];
  return !!me && d.rooms.some((x) => x.id !== r.id && B.fps[x.id] && hitBox(me, B.fps[x.id]));
}
// gm: what is in each room, kept from one call to the next while rooms only change place
function boxesOf(doc, gm) {
  // (gps: the boxes the grounds go round. Pens that do not fit into a room with a set size stand out past its walls: they make the ground no larger)
  const tm = typesMap(doc), fps = {}, gps = {};
  doc.rooms.forEach((r) => { if (!r.at) return; const g = gm ? gm[r.id] || (gm[r.id] = roomGeom(r, tm)) : roomGeom(r, tm); fps[r.id] = fpOf(r, g); gps[r.id] = wallBox(r, g); });
  return Object.assign({ fps: fps, gps: gps }, patchBoxes(doc, gps, {}));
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
    const code = (zone ? zone.code + '-' : '') + (sec ? sec.code + '-' : (zone ? '' : suggestCode(String(r.name || '').replace(/\s*\d+$/, '')) + '-')) + (r.num || 1);
    const cps = cornersOf(r, gm);
    // lane pens: one rectangle each, numbered along the lane from the door
    const pens = [], spaces = [];
    // pens are counted from the main door: when that is at the far end, the lanes are laid out from there
    const vf = (v) => (gm.vflip ? gm.dL - v : v);
    // a lane is as deep as its deepest pen. Shallower pens stay against the wall (or the lane) behind them, with a wider walkway in front; with a walkway behind them as well they line up at the front, the trough side (ln.hold)
    // a lane's fronts face the wider corridor beside it (two lanes back to back face away from each other); flip turns them
    const along = gm.vflip ? -1 : 1;
    gm.lanes.forEach((ln) => {
      const L = r.lanes[ln.i] || {}, f = laneFace(r, gm, ln), hd = ln.hold;
      ln.runs.forEach((ru) => {
        for (let j = 0; j < ru.n; j++) {
          if (ru.space) { spaces.push({ name: ru.space, lane: ln.i, run: ru.k, type: ru.type, u: hd > 0 ? ln.x1 - ru.d / 2 : ln.x0 + ru.d / 2, v: vf(gm.v0 + (ln.voff || 0) + ru.off + (ru.offs ? ru.offs[j] : j * ru.w) + ru.w / 2), su: ru.d, sv: ru.w }); continue; }
          const jj = ru.i0 + j, ov = (L.pens || {})[jj + 1] || {}, w = ru.ws ? ru.ws[j] : ru.w, off = ru.offs ? ru.offs[j] : j * ru.w, pf = ov.flip ? -f : f;
          pens.push({ code: ln.name + (jj + 1), lane: ln.i, run: ru.k, j: jj, jr: j, type: ru.type, u: hd > 0 ? ln.x1 - ru.d / 2 : ln.x0 + ru.d / 2, v: vf(gm.v0 + (ln.voff || 0) + ru.off + off + w / 2), su: ru.d - 14, sv: w - Math.min(10, w * 0.16), w: w, front: [pf, 0], along: [0, along], mirror: ru.pair ? pairMirror(j, pf * along) : ru.pattern ? ru.pattern === MIRROR && patMirror(ru, j, pf * along) : L.pattern === MIRROR && jj % 2 === 1, h: ru.h, bad: false, outside: false, overlap: false });
        }
      });
    });
    // end rows: pens side by side across the room, counted from the side lane A is on, lettered after the lanes
    // an end row faces into the room, towards the lanes; flip turns it to face its wall
    gm.ends.forEach((e) => { const E = (r.ends || [])[e.k] || {}; let fv = e.at === 'door' ? 1 : -1; if (E.flip) fv = -fv; const fl = e.hold; fv *= along; e.runs.forEach((ru) => {
      for (let j = 0; j < ru.n; j++) {
        if (ru.space) { const us = e.u0 + ru.off + (ru.offs ? ru.offs[j] : j * ru.w) + ru.w / 2; spaces.push({ name: ru.space, lane: e.i, end: e.k, run: ru.k, type: ru.type, u: gm.rev ? gm.dW - us : us, v: vf(fl > 0 ? e.v0 + e.depth - ru.d / 2 : e.v0 + ru.d / 2), su: ru.w, sv: ru.d }); continue; }
        const jj = ru.i0 + j, ov = (E.pens || {})[jj + 1] || {}, w = ru.ws ? ru.ws[j] : ru.w, ul = e.u0 + ru.off + (ru.offs ? ru.offs[j] : j * ru.w) + w / 2;
        pens.push({ code: e.name + (jj + 1), lane: e.i, end: e.k, run: ru.k, j: jj, jr: j, type: ru.type, w: w, front: [0, ov.flip ? -fv : fv], along: [gm.rev ? -1 : 1, 0], mirror: ru.pair ? pairMirror(j, ((ov.flip ? -fv : fv) > 0 ? -1 : 1) * (gm.rev ? -1 : 1)) : ru.pattern ? ru.pattern === MIRROR && patMirror(ru, j, ((ov.flip ? -fv : fv) > 0 ? -1 : 1) * (gm.rev ? -1 : 1)) : E.pattern === MIRROR && jj % 2 === 1, u: gm.rev ? gm.dW - ul : ul, v: vf(fl > 0 ? e.v0 + e.depth - ru.d / 2 : e.v0 + ru.d / 2), su: w - Math.min(10, w * 0.16), sv: ru.d - 14, h: ru.h, bad: false, outside: false, overlap: false });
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
      pens.forEach((p) => { p.outside = outOf(r.outline, rectPoly(p.u, p.v, p.su, p.sv)); });
      drawn.forEach((p) => { p.outside = outOf(r.outline, p.polygon); });
      // (a space that is no pen as well: it does not count as a pen, but one is told about it)
      spaces.forEach((s) => { if (outOf(r.outline, rectPoly(s.u, s.v, s.su - 14, s.sv - 14))) s.outside = true; });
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
    const d = { id: r.id, name: r.name, code: code, section: r.section || '', zone: zone ? zone.id : '', at: r.at, rot: r.rot || 0, aLeft: r.aLeft !== false, door: { wall: wallOfRot(r.rot || 0), x: gm.doorX, offset: r.door && num(r.door.offset) ? r.door.offset : null }, doors: gm.doors, entry: gm.entry, vflip: gm.vflip, geom: gm, fp: fpOf(r, gm), outline: cps, hasOutline: !!(r.outline && r.outline.length), pens: pens, drawn: drawn, places: places, byType: byType, outside: outN, overlaps: overN, empty: !pens.length && !drawn.length, devices: devicesOf(r, cps, pens.concat(drawn), gm.doors, gm.vflip) };
    if (spaces.length) d.spaces = spaces;
    rooms.push(d); room[r.id] = d;
  });
  // rooms that sit on each other
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) if (overlapBox(rooms[i].fp, rooms[j].fp, 0)) problems.push(rooms[i].name + ' and ' + rooms[j].name + ' overlap');
  // sections hug their rooms (+2 m), zones hug their sections (+3 m)
  const fps = {};
  doc.rooms.forEach((r) => { const q = room[r.id]; if (q) fps[r.id] = r.at ? wallBox(r, q.geom) : q.fp; });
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
  // (none within 40 m: past everything that stands there, on the side that is nearest. Never on another room)
  const b = bboxOf(boxes), a = bboxOf(others), s = [[Math.ceil(a.x1 + gap - b.x0), 0], [Math.floor(a.x0 - gap - b.x1), 0], [0, Math.ceil(a.z1 + gap - b.z0)], [0, Math.floor(a.z0 - gap - b.z1)]].sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; return { dx: s[0], dz: s[1], far: true };
}
// where the room's front-left wall corner stands on the site: kept fixed while the walls are reshaped
export function origin(room, tm) {
  const g = roomGeom(room, tm), f = fpOf(room, g);
  const c = { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }, th = quarter(room) * Math.PI / 2;
  const x = -g.W / 2 + g.ou, z = g.L / 2 - g.ov;
  return { x: c.x + x * Math.cos(th) + z * Math.sin(th), z: c.z - x * Math.sin(th) + z * Math.cos(th) };
}
function keepOrigin(doc, room, fn) {
  const a = origin(room, typesMap(doc));
  fn();
  const b = origin(room, typesMap(doc)); // (read again: a pen type can change on the way)
  room.at.x = round(room.at.x + a.x - b.x); room.at.z = round(room.at.z + a.z - b.z);
}
// The doors of a room with four walls, what hangs on its walls and what stands loose in it, for walls that go elsewhere round them: call it before, and what it gives after. su, sv: how far the first corner
// went from them. all: a door nobody gave a place gets the one it has
function holdThings(r, g0, all) {
  const c0 = cornersOf(r, g0), own = Array.isArray(r.doors) && r.doors.length, hung = (r.devices || []).map((x) => { const i = x.wall == null ? -1 : wallIndex(r, c0, x.wall); if (i < 0) return null; const e = edgeOf(c0, i), o = num(x.offset) ? x.offset : e.len / 2; return [x, e.a[0] + e.tu * o, e.a[1] + e.tv * o, e.nu, e.nv]; });
  const doors = own || all || (r.door && num(r.door.offset)) ? g0.doors.map((q, k) => { const x = storeDoor(r, q), o = own && r.doors[k], by = o && num(o.offset) ? o.offset - q.offset : 0; if (q.main && x.far == null && (q.side === 'left' || q.side === 'right')) x.far = g0.vflip; return [x, q.u + q.tu * by, q.v + q.tv * by, q.nu, q.nv]; }) : [];
  return (line, su, sv) => {
    doors.concat(hung).forEach((q) => { if (!q) return; line.forEach((p, i) => { const e = edgeOf(line, i); if (e.nu * q[3] + e.nv * q[4] < 0.7) return; q[0].wall = storeWall(r, i); q[0].offset = round((q[1] + su - p[0]) * e.tu + (q[2] + sv - p[1]) * e.tv); }); });
    if (doors.length) { r.doors = doors.map((q) => q[0]); delete r.door; } if (!su && !sv) return;
    (r.devices || []).forEach((x, k) => { if (!hung[k] && num(x.u) && num(x.v)) { x.u = round(x.u + su); x.v = round(x.v + sv); } }); (r.pens || []).forEach((q) => { q.polygon = q.polygon.map((p) => [p[0] + su, p[1] + sv]); }); (r.pillars || []).forEach((q) => { q.u += su; q.v += sv; });
  };
}
// a room lets go of the size it was given: the walls come to what stands in it, and that stays where it is on the farm
function standHold(doc, room, fn) {
  const tm = typesMap(doc), spot = (g) => { const l = g.lanes.find((x) => !x.inline); return l && [l.x0, g.vflip ? g.dL - g.v0 - l.voff : g.v0 + l.voff]; }, g0 = roomGeom(room, tm), p = spot(g0); if (!p || !room.at || (room.outline || []).length !== 4) { keepOrigin(doc, room, fn); return; }
  const a = worldAt(room, g0, p[0], p[1]), to = holdThings(room, g0); fn(); let g = roomGeom(room, tm); const q = spot(g); to(cornersOf(room, g), q[0] - p[0], q[1] - p[1]); g = roomGeom(room, tm);
  const b = worldAt(room, g, q[0], q[1]); room.at.x = round(room.at.x + a.x - b.x); room.at.z = round(room.at.z + a.z - b.z);
}
// a new lane, or the first pens in one, where a corner is cut off in front of it: it starts behind the wall there
function startInside(d, r, ln) {
  if (!(r.outline && r.outline.length > 4) || ln.inline || (r.lanes || []).indexOf(ln) < 0) return;
  const g = roomGeom(r, typesMap(d)), q = g.lanes[r.lanes.indexOf(ln)], v0 = g.v0 + q.voff, f = (v) => (g.vflip ? g.dL - v : v), free = (v) => !outOf(r.outline, [[q.x0 + 2, f(v + 2)], [q.x1 - 2, f(v + 2)], [q.x1 - 2, f(v + 40)], [q.x0 + 2, f(v + 40)]]); if (free(v0)) return;
  const at = r.outline.map((p) => f(p[1])).filter((v) => v > v0 && free(v)).sort((a, b) => a - b)[0]; if (at != null) ln.start = round(at + (q.runs.length ? 0 : g.FRONT) - g.v0);
}
// The room gets these walls (null: the rectangle its pens need). What stands in it stays where it is on the farm: the walkways by the first walls take what the
// room is wider or longer there, the ones by the last walls what is left. Its doors stay on their wall, or on the piece of it they are nearest to
function newLine(d, r, line) {
  const tm = typesMap(d), g0 = roomGeom(r, tm), list = g0.doors.map((x) => storeDoor(r, x)), own = Array.isArray(r.doors) && r.doors.length, c0 = cornersOf(r, g0);
  const hung = (r.devices || []).map((x) => { const i = x.wall == null ? -1 : wallIndex(r, c0, x.wall); if (i < 0) return null; const e = edgeOf(c0, i), o = num(x.offset) ? Math.min(e.len, Math.max(0, x.offset)) : e.len / 2; return [e.a[0] + e.tu * o, e.a[1] + e.tv * o, e.nu, e.nv, 40]; });
  if (!own && !(r.door && num(r.door.offset))) list[0].auto = true;
  const pts = line && tidyLine(line); if (pts) { const bad = outlineIssue(pts); if (bad) fail('The line of the walls ' + bad); }
  const spot = (g) => { const l = g.lanes.find((x) => !x.inline), e = (g.ends || [])[0], v = l ? g.v0 + l.voff : e ? e.v0 : null; return v == null ? null : [l ? l.x0 : null, g.vflip ? g.dL - v : v]; };
  const a = r.at && worldAt(r, g0, 0, 0), p0 = spot(g0); let su = 0, sv = 0;
  if (pts) r.outline = pts; else delete r.outline;
  // doors and what hangs on a wall: found again from where they were
  const c1 = pts || cornersOf(r, roomGeom(r, tm)), again = (x, u, v, nu, nv, w, held) => {
    let b = null; c1.forEach((q, i) => { const e = edgeOf(c1, i); if (e.nu * nu + e.nv * nv < 0.7 || e.len < DOOR_WALL) return; const k = u - q[0], m = v - q[1], off = k * e.tu + m * e.tv, h = Math.min(e.len / 2, w / 2), o = Math.min(e.len - h, Math.max(h, off)), far = 10 * Math.max(0, Math.abs(o - off) - 5) + Math.abs(k * e.nu + m * e.nv); if (!b || far < b.far) b = { far: far, i: i, off: held && Math.abs(k * e.nu + m * e.nv) < 5 ? off : o }; });
    if (b) { x.wall = storeWall(r, b.i); x.offset = round(b.off); }
  };
  // (a door is held at the place it was given, not where a lane or a wall that is too short pushed it: the wall back at its old place, it is at its own)
  list.forEach((x, k) => { const q = g0.doors[k], o = own && r.doors[k], by = o && num(o.offset) ? o.offset - q.offset : 0; again(x, q.u + q.tu * by, q.v + q.tv * by, q.nu, q.nv, q.w, true); }); if (own || pts) { r.doors = list; delete r.door; }
  (r.devices || []).forEach((x, k) => { if (hung[k]) again(x, ...hung[k]); });
  if (pts) {
    const lo = [0, 1].map((k) => Math.min(...pts.map((p) => p[k]))), span = [0, 1].map((k) => Math.max(...pts.map((p) => p[k])) - lo[k]), near = g0.vflip ? 'back' : 'front', far = g0.vflip ? 'front' : 'back'; su = -lo[0]; sv = -lo[1]; r.outline = pts.map((p) => [p[0] + su, p[1] + sv]);
    // (a width worked out here is nobody's: fit_walkways may change it)
    const put = (k, by) => { const q = room0(r.aisle), v = aisleOf(r)[k], mine = num(q[k]) && !(q.auto && q.auto[k] === q[k]), n = Math.max(0, round(v + by)); if (Math.abs(v - n) < 1) return; q[k] = n; q.auto = Object.assign({}, q.auto); if (mine) delete q.auto[k]; else q.auto[k] = n; if (!Object.keys(q.auto).length) delete q.auto; r.aisle = q; };
    delete r.base; if (p0 && p0[0] == null) r.base = { w: span[0] };
    if (p0) for (let k = 0; k < 2; k++) {
      let g = roomGeom(r, tm), p = spot(g); if (p[0] != null) put('left', p0[0] + su - p[0]); if (pts.length > 4 && g.vflip) put('front', span[1] - p0[1] - sv - g.dL + p[1]); else put(near, p0[1] + sv - p[1]);
      g = roomGeom(r, tm); if (p[0] != null) put('right', span[0] - g.dW); put(pts.length > 4 ? 'back' : far, span[1] - g.dL);
      p = spot(roomGeom(r, tm)); if (k) { if (p[0] != null) su = round(p[0] - p0[0]); sv = round(p[1] - p0[1]); }
    }
    r.outline = pts.map((p) => [round((p[0] + su) * 10) / 10, round((p[1] + sv) * 10) / 10]);
    if (su || sv) { (r.pens || []).forEach((q) => { q.polygon = q.polygon.map((p) => [p[0] + su, p[1] + sv]); }); (r.pillars || []).forEach((q) => { q.u += su; q.v += sv; }); (r.devices || []).forEach((x) => { if (x.wall == null && num(x.u) && num(x.v)) { x.u = round(x.u + su); x.v = round(x.v + sv); } }); }
  }
  if (a) { const g = roomGeom(r, tm), b = worldAt(r, g, su, sv); r.at.x = round(r.at.x + a.x - b.x); r.at.z = round(r.at.z + a.z - b.z); }
}
// Walls of a rectangle that are pulled, D: { u0, u1, v0, v1 }, cm outward (below 0: in), as the room lies in its own frame. Only those walls move: what stands in the room stays where it is on the farm.
// The walkway along the wall takes what is new there. Pulled in, that walkway goes first, then the lanes go along in front of the wall as far as there is free floor behind them, and only then the other
// walkways get narrower (fit_walkways). What they were before that is remembered (tight): the wall pulled out again, they are as they were
function pullWalls(ctx, r, D) {
  const d = ctx.d, tm = typesMap(d), g0 = roomGeom(r, tm), c0 = cornersOf(r, g0), lo = [0, 1].map((k) => Math.min(...c0.map((p) => p[k]))), span = [0, 1].map((k) => Math.max(...c0.map((p) => p[k])) - lo[k]);
  const su = D.u0 - lo[0], sv = D.v0 - lo[1], W = round(span[0] + D.u0 + D.u1), L = round(span[1] + D.v0 + D.v1), near = g0.vflip ? 'back' : 'front', far = g0.vflip ? 'front' : 'back', a0 = r.at && worldAt(r, g0, 0, 0);
  const spot = (g) => { const l = g.lanes.find((x) => !x.inline), e = (g.ends || [])[0], v = l ? g.v0 + l.voff : e ? e.v0 : null; return v == null ? null : [l ? l.x0 : null, g.vflip ? g.dL - v : v]; }, rowU = (g) => g.ends.map((e) => (g.rev ? g.dW - e.u0 - e.len : e.u0));
  const sig = () => { let h = 7; for (const c of JSON.stringify([r.outline, r.aisle, r.lanes, r.ends])) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }, all = (r.lanes || []).concat(r.ends || []), KEYS = ['gap', 'gapAuto', 'gapOver', 'off', 'keep', 'flip', 'past'], T = r.tight && r.tight.sig === sig() ? r.tight : null; delete r.tight;
  const line = [[0, 0], [W, 0], [W, L], [0, L]], things = holdThings(r, g0, true), at0 = g0.doors.map((q, k) => { const o = Array.isArray(r.doors) && r.doors.length && r.doors[k]; return o && num(o.offset) ? o.offset : q.offset; });
  const p0 = T ? T.at : spot(g0), rows = T ? T.rows : rowU(g0), face = T ? T.face : g0.lanes.map((l) => laneFace(r, g0, l)), hold = T ? T.hold : g0.lanes.concat(g0.ends).map((l) => l.hold);
  const was = T ? T.was : { aisle: r.aisle && clone(r.aisle), w: all.map((l) => KEYS.map((k) => (l[k] == null ? null : l[k]))) };
  if (T) { if (was.aisle) r.aisle = clone(was.aisle); else delete r.aisle; all.forEach((l, i) => KEYS.forEach((k, j) => { if (was.w[i][j] == null) delete l[k]; else l[k] = was.w[i][j]; })); }
  r.outline = line; things(line, su, sv); delete r.base; if (!(r.lanes || []).length && ((r.ends || []).length || (r.pens || []).length)) r.base = Object.assign({ w: W }, p0 ? null : { l: L });
  // (by: 'pull' is a width the wall got by hand: kept, and what it was before is remembered for when the room fits its pens again; else it stays whose it was)
  const put = (k, v, by) => {
    const a = room0(r.aisle), set = (q, x) => { a[q] = Object.assign({}, a[q]); if (x == null) delete a[q][k]; else a[q][k] = x; if (!Object.keys(a[q]).length) delete a[q]; }, mine = num(a[k]) && !(a.auto && a.auto[k] === a[k]); v = Math.max(0, round(v));
    if (by !== 'pull') { a[k] = v; if (!mine) set('auto', v); else if (a.kept && num(a.kept[k])) set('kept', v); r.aisle = a; return; }
    const live = a.pulled && a.pulled[k] && a.kept && a.kept[k] === a[k], b = live ? a.pulled[k] : [num(a[k]) ? a[k] : null, mine ? 0 : num(a[k]) ? 1 : null, a.kept && num(a.kept[k]) ? a.kept[k] : null], usual = b[0] == null ? aisleOf(Object.assign({}, r, { aisle: Object.assign({}, a, { [k]: undefined }) }))[k] : b[0];
    if (v === usual) { if (b[0] == null) delete a[k]; else a[k] = b[0]; set('auto', b[1] ? b[0] : null); set('kept', b[2]); set('pulled', null); } else { a[k] = v; set('auto', null); set('kept', v); set('pulled', b); } r.aisle = a;
  };
  // (a width somebody gave the walkway by the wall that goes out: what is new there is free floor, not part of that walkway)
  [['right', D.u1], [far, D.v1]].forEach((q) => { const a = room0(r.aisle), v = a[q[0]]; if (!(q[1] > 0) || !num(v) || (a.auto && a.auto[q[0]] === v)) return; const to = v > 0 ? 'kept' : 'auto'; a[to] = Object.assign({}, a[to], { [q[0]]: v }); r.aisle = a; });
  // where the first lane stands now, and how much it lacks to its place: that is what goes to the walkway beside it, or what the walkway is short of
  const want = p0 && [p0[0] == null ? null : p0[0] + su, p0[1] + sv], less = [0, 0], go = () => roomGeom(r, tm), k0 = ['left', near], k1 = ['right', far];
  // (floor that got wider beside a longer lane is no reason for a row across to go there: it stays behind all lanes)
  const across = (by) => { (r.ends || []).forEach((e) => { delete e.off; }); if (!rows.length) return; const g = go(), U = rowU(g); U.forEach((u, i) => { const l = g.ends[i].len, o = round(Math.min(Math.max(0, W - l), Math.max(0, rows[i] + su + by)) - u); if (Math.abs(o) >= 1 && l <= W) r.ends[g.ends[i].k].off = o; }); };
  const behind = () => { across(0); if (!less[0] && !less[1]) go().ends.forEach((e, i) => { const o = r.ends[e.k]; if (!o.past && Math.abs(e.v0 - go().v0 - g0.ends[i].v0 + g0.v0) > 1) o.past = true; }); };
  const lay = () => { for (let q = 0; want && q < 3; q++) [0, 1].forEach((k) => { if (k) behind(); if (want[k] == null) return; const by = want[k] - less[k] - spot(go())[k], v = aisleOf(r)[k0[k]] + by; if (Math.abs(by) < 0.5) return; if (v < 0) less[k] += v; put(k0[k], v, 'pull'); }); };
  // (a room of less than 6 m is counted as that long until the walkway behind its pens has a width)
  if (!aisleOf(r).setB && want) { const b = go().dL, a = r.aisle; put('back', aisleOf(r).back); if (go().dL === b) { if (a == null) delete r.aisle; else r.aisle = a; } }
  lay();
  // what is left along the other wall: from the last lane there, or from what stands last along the room
  const end = (k) => { const g = go(), l = g.lanes.map((x) => x.x1); return k ? L - g.dL + aisleOf(r)[far] : l.length ? W - Math.max(...l) : 1e9; };
  let slid = false; if (want) [0, 1].forEach((k) => {
    const pulled = T || (k ? D.v0 < 0 || D.v1 < 0 : D.u0 < 0 || D.u1 < 0), over = k ? go().dL > L + 0.5 : go().dW > W + 0.5; let e = end(k); if (!pulled || want[k] == null || (!over && !less[k])) return;
    const typed = (q) => { const a = room0(r.aisle); return num(a[q]) && a[q] > 0 && !(a.auto && a.auto[q] === a[q]) && !(a.kept && a.kept[q] === a[q]); }, v = aisleOf(r)[k0[k]]; slid = slid || !!less[k];
    if (e < 0 && !less[k] && (D[k ? 'v0' : 'u0'] < 0 || !typed(k0[k])) && v + e >= 0) { put(k0[k], v + e); slid = true; e = end(k); }
    if (e >= -0.5 && !(less[k] && typed(k1[k]))) { if (e < aisleOf(r)[k1[k]]) put(k1[k], Math.max(0, e)); }
    else { if (D[k ? 'v1' : 'u1'] < 0) put(k1[k], 0, 'pull'); slid = 'fit'; }
  });
  if (slid === 'fit') OPS.fit_walkways(ctx, { room: r.id });
  // the way the lanes face, and the side the shallow pens of a lane keep to, are as they were; the rows across go with the lanes
  const g1 = go(); g1.lanes.forEach((l) => { const o = r.lanes[l.i]; if (laneFace(r, g1, l) === face[l.i]) return; if (o.flip) delete o.flip; else o.flip = true; }); const keep = (o, l, f, h) => { if (l.hold !== h) o.keep = h === f ? 'front' : 'back'; };
  { all.forEach((l) => { delete l.keep; }); const g = go(); g.lanes.forEach((l) => keep(r.lanes[l.i], l, laneFace(r, g, l), hold[l.i])); g.ends.forEach((e, i) => keep(r.ends[e.k], e, (e.at === 'door') !== !!r.ends[e.k].flip ? 1 : -1, hold[g.lanes.length + i])); }
  { const p = spot(go()); across(p && p[0] != null && want[0] != null ? p[0] - want[0] : 0); }
  // (nor is the wider wall a reason for the main door nobody placed to go elsewhere)
  if (slid !== 'fit') go().doors.forEach((x, k) => { const o = r.doors[k], to = o.offset + g0.doors[k].offset - at0[k]; if (!o.auto || Math.abs(x.offset - to) < 1) return; o.offset = round(to); delete o.auto; });
  if (slid) { r.tight = { sig: 0, at: want, rows: rows.map((u) => u + su), face: face, hold: hold, was: was }; r.tight.sig = sig(); }
  if (a0) { const b = worldAt(r, go(), su, sv); r.at.x = round(r.at.x + a0.x - b.x); r.at.z = round(r.at.z + a0.z - b.z); }
}
// the walls moved out until these pens [[u0, v0, u1, v1]] stand inside, those that take in the most of them first. null when that does not work
function fitLine(line, pens) {
  // (how much of the pens is not covered by the floor: the floor is cut to each pen, side by side. This works for walls that stand askew as well)
  const cut = (P, k, v, s) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], x = s * (a[k] - v), y = s * (b[k] - v), t = x / (x - y); if (x >= 0) o.push(a); if ((x >= 0) !== (y >= 0)) o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }); return o; };
  const left = (pts) => pens.reduce((n, q) => n + (q[2] - q[0]) * (q[3] - q[1]) - Math.abs(polyArea(cut(cut(cut(cut(pts, 0, q[0], 1), 0, q[2], -1), 1, q[1], 1), 1, q[3], -1))), 0);
  // (a wall goes out along the two beside it, which stay as straight as they were. A corner that was cut off gets smaller by it, and is whole when nothing is left of it)
  const meet = (a, u, b, v) => { const D = u[0] * v[1] - u[1] * v[0], t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / D; return Math.abs(D) > 0.01 ? [a[0] + u[0] * t, a[1] + u[1] * t] : null; };
  const slid = (pts, i, cm) => {
    const n = pts.length, out = pts.slice(), [h, e, j] = [n - 1, 0, 1].map((k) => { const q = edgeOf(pts, (i + k) % n); return { a: q.a, t: [q.tu, q.tv], n: [q.nu, q.nv] }; }), o = [e.a[0] + e.n[0] * cm, e.a[1] + e.n[1] * cm], A = meet(o, e.t, h.a, h.t), B = meet(o, e.t, j.a, j.t), C = meet(h.a, h.t, j.a, j.t);
    if (A && B && (B[0] - A[0]) * e.t[0] + (B[1] - A[1]) * e.t[1] > 1) { out[i] = A; out[(i + 1) % n] = B; } else if (C) { out[i] = C; out.splice((i + 1) % n, 1); } else return null; const t = tidyLine(out); return goodLine(t, pts) ? t : null;
  };
  let pts = line, now = left(pts);
  for (let k = 0; now > 1 && k < 60; k++) {
    let b = null; pts.forEach((p, i) => { const e = edgeOf(pts, i); pens.forEach((q) => { const d = Math.max((q[0] - p[0]) * e.nu, (q[2] - p[0]) * e.nu) + Math.max((q[1] - p[1]) * e.nv, (q[3] - p[1]) * e.nv); if (d < 0.5) return; const t = slid(pts, i, Math.ceil(d / 10) * 10), l = t ? left(t) : now; if (l > now - 1) return; const cost = Math.abs(polyArea(t)) - Math.abs(polyArea(pts)), s = (now - l) / (cost + 1); if (!b || s > b.s) b = { s: s, t: t, l: l }; }); });
    if (!b) return null; pts = b.t; now = b.l;
  }
  return now > 1 ? null : pts;
}
// ---------- a room whose size was not given grows with what is put in it ----------
// A room with an outline keeps the size it was given: its walls never move by themselves. A room without one (open) is at
// least its base size and grows to fit its lanes. It grows away from the wall that stays: the door wall when it gets longer,
// the side away from a lane added on the left or right. Its doors stay where they stand. It never grows into another room.
// the walls of a room with a set size stay where they are on the farm, whatever is done to its lanes, walkways or doors
// A camera or a feed line that served a whole lane serves the whole lane still when pens are added to it or taken away. When the rows are turned round and
// every lane has another length, one that served a part of a lane serves the same part of it (scale)
function penCounts(d, r) { const o = {}, sp = new Set(d.types.filter((t) => t.space).map((t) => t.id)), nm = rowNames(r); (r.lanes || []).concat(r.ends || []).forEach((l, i) => { o[nm[i]] = (l.runs || []).reduce((a, q) => a + (sp.has(q.type) ? 0 : q.n || 0), 0); }); return o; }
// where in a lane an op took pens out or put them in: how many pens stand before that place. ns: the pens of each group before it (a store counts none), by: how many more
// there are now; null when the op does not say. A group gets shorter or longer at its end; from the front, or by one pen out of it, only when the op says so
const PEN_OPS = ['set_run', 'remove_run', 'split_run', 'add_run'];
function penPlace(o, ns, by) {
  const sum = (a) => a.reduce((x, y) => x + y, 0), one = o.op === 'remove' && /(\d+)$/.exec(String(o.pen)); if (one) return one[1] - 1; if (PEN_OPS.indexOf(o.op) < 0) return null;
  const k = o.op === 'add_run' && (o.at == null || o.at === 'end') ? ns.length : o.op === 'add_run' ? o.at : o.run, s = sum(ns.slice(0, k)), c = ns[k] || 0;
  return o.op === 'add_run' || o.front ? s : by < 0 ? (o.at != null ? s + o.at : s + c + by) : s + c;
}
const penNs = (d, row) => { const sp = new Set(d.types.filter((t) => t.space).map((t) => t.id)); return (row.runs || []).map((u) => (sp.has(u.type) ? 0 : u.n || 0)); };
// where the pens of a lane are after an op, for one that serves some of them: l, their numbers before, gives their numbers now. ns: the pens of each group before, M: how many there are now,
// all: the devices of this kind had every pen of the lane between them, so the new ones are for the one beside them. Another kind of pens on the same floor: the same part of that floor
function pensNow(o, l, ns, M, all) {
  const N = ns.reduce((a, x) => a + x, 0), sum = (k) => ns.slice(0, k).reduce((a, x) => a + x, 0), has = new Set(l);
  if (o.op === 'move_run') { const q = ns.map((x, i) => i); q.splice(o.to, 0, q.splice(o.run, 1)[0]); return l.map((n) => { let i = 0; while (i < ns.length - 1 && n > sum(i + 1)) i++; return n - sum(i) + q.slice(0, q.indexOf(i)).reduce((a, x) => a + ns[x], 0); }); }
  if (N === M) return l;
  const swap = o.op === 'set_run' && o.swap && ns[o.run] > 0;
  if (swap || o.op === 'turn_rows' || o.op === 'fill_lane' || (o.op === 'like_room' && all)) {
    const a = swap ? sum(o.run) : 0, c = swap ? ns[o.run] : N, m = c + M - N, s = []; l.forEach((n) => { if (n <= a || n > a + c) { s.push(n > a ? n + m - c : n); return; } const i = n - a, q0 = Math.floor((i - 1) * m / c) + 1; for (let q = q0; q <= Math.max(q0, Math.floor(i * m / c)); q++) s.push(a + q); }); return s;
  }
  const at = penPlace(o, ns, M - N), g = M - N; if (at == null) return l;
  if (g > 0) return l.map((n) => (n > at ? n + g : n)).concat((has.has(at) && has.has(at + 1)) || (all && has.has(at || 1)) ? Array.from({ length: g }, (x, i) => at + 1 + i) : []);
  // (none of them is left: numbers no pen has, so it does not serve the ones that moved up. Taken off at the end of the lane they are remembered, and served again when they are back)
  const left = l.filter((n) => n <= at || n > at - g); return left.length ? left.map((n) => (n > at ? n + g : n)) : l.map((n) => (n > M ? n : n + NO_PEN));
}
const NO_PEN = 1000;
// what the devices of a room serve and how many pens its lanes have: a number of pens that is dragged or typed on changes from there at every step, not from the step before (o.sv0)
export function servesNow(doc, id) { const r = doc.rooms.find((x) => x.id === id), nm = rowNames(r), o = { ns: {}, pens: {} }; rowsOf(r).forEach((row, i) => { o.ns[nm[i]] = penNs(doc, row); }); (r.devices || []).forEach((x) => { if (Array.isArray(x.pens)) o.pens[x.id] = x.pens.concat(x.away || []); }); return o; }
// The one place where a layout is changed takes the pens that are gone out of what a device serves, whichever way they went. A device that has no other pens left, and a lane that is there and empty, are
// remembered in away: for the time of an op they are among its pens again, so they are served once more when they are back
function awayIn(d) { const l = new Set(); d.rooms.forEach((r) => (r.devices || []).forEach((x) => { if (x.away) { x.pens = (x.pens || []).concat(x.away); delete x.away; l.add(r); } })); return l; }
function awayOut(d, rooms) {
  rooms.forEach((r) => {
    const l = (r.devices || []).filter((x) => Array.isArray(x.pens) && (x.pens.length || x.away)); if (!l.length) return; const n = penCounts(d, r), on = new Set((r.pens || []).map((p) => p.code)); Object.keys(n).forEach((k) => { for (let i = 1; i <= n[k]; i++) on.add(k + i); });
    l.forEach((x) => { if (!x.away && x.pens.every((c) => on.has(c))) return; const all = [...new Set(x.pens.concat(x.away || []))], off = all.filter((c) => !on.has(c)); x.pens = all.filter((c) => on.has(c)); if (off.length) x.away = off; else delete x.away; });
  });
}
function keepServing(ctx, o, fn) {
  const d = ctx.d, r = o.room != null && o.op !== 'set_device' && o.op !== 'set_device_pens' ? d.rooms.find((x) => x.id === o.room || x.name === o.room) : null, devs = r && (r.devices || []).filter((x) => Array.isArray(x.pens) && x.pens.length); if (!devs || !devs.length) return fn();
  const b0 = Object.assign({}, servesNow(d, r.id)), num0 = (c) => /^([A-Z]+)(\d+)$/.exec(c); if (o.sv0) { b0.pens = o.sv0.pens; b0.ns = Object.assign({}, b0.ns, o.sv0.ns); }
  const lane0 = typeof o.lane === 'number' ? rowNames(r)[o.lane] : o.lane, was = {}; Object.keys(b0.ns).forEach((k) => { was[k] = b0.ns[k].reduce((a, x) => a + x, 0); }); fn(); if (d.rooms.indexOf(r) < 0) return undefined; const now = penCounts(d, r);
  const on = devs.filter((x) => (r.devices || []).indexOf(x) >= 0), by = on.map((x) => { const q = {}; (b0.pens[x.id] || x.pens).forEach((c) => { const m = num0(c); if (m) (q[m[1]] = q[m[1]] || []).push(+m[2]); }); return q; });
  const full = (l, N) => { const s = new Set(l); for (let n = 1; n <= N; n++) if (!s.has(n)) return false; return N > 0; }, kin = (i, k) => { const ls = on.map((x, j) => (x.kind === on[i].kind && by[j][k]) || []); return full([].concat(...ls), was[k]) && !ls.some((l) => full(l, was[k])); };
  on.forEach((x, i) => {
    const p0 = b0.pens[x.id] || x.pens, out = []; let ch = p0 !== x.pens && (!!o.sv0 || o.op === 'like_room');
    Object.keys(by[i]).forEach((k) => { const l = by[i][k], N = was[k], M = now[k]; if (!N || !M || (N === M && (o.op !== 'move_run' || k !== lane0))) { out.push(...l.map((n) => k + n)); return; } ch = true; out.push(...(full(l, N) ? Array.from({ length: M }, (y, n) => n + 1) : [...new Set(pensNow(o, l, b0.ns[k], M, kin(i, k)))].sort((a, b) => a - b)).map((n) => k + n)); });
    // (the pens of another room: lanes it did not have get what the lanes before had, when the devices of the kind had them all)
    if (o.op === 'like_room') { const old = Object.keys(was).filter((k) => was[k]), k0 = old[0]; if (k0 && old.every((k) => full([].concat(...on.map((y, j) => (y.kind === x.kind && by[j][k]) || [])), was[k]))) Object.keys(now).filter((k) => was[k] == null && now[k]).forEach((k) => { out.push(...[...new Set(pensNow(o, by[i][k0] || [], b0.ns[k0], now[k], true))].sort((a, b) => a - b).map((n) => k + n)); }); }
    if (ch) x.pens = p0.filter((c) => !num0(c)).concat(out);
  });
  // (what the op took away leaves the devices that stay: the pens of a lane that is gone, and the numbers a shorter lane has no longer. Else a new lane with the same letter would be on
  // the line without a word. A lane that is there and empty is remembered: pens put into it are served again, all of them when all were)
  const top = {}; devs.forEach((x) => x.pens.forEach((c) => { const m = /^([A-Z]+)(\d+)$/.exec(c); if (m && +m[2] <= NO_PEN) top[m[1]] = Math.max(top[m[1]] || 0, +m[2]); }));
  devs.forEach((x) => {
    if ((r.devices || []).indexOf(x) < 0) return; const had = x.pens, lane = (c) => String(c).replace(/\d+$/, ''), all = [...new Set(had.map(lane))].filter((k) => was[k] === 0 && now[k] > 0 && had.filter((c) => lane(c) === k).length === top[k]);
    const l = had.filter((c) => { const m = /^([A-Z]+)(\d+)$/.exec(c); return !m || (all.indexOf(m[1]) < 0 && now[m[1]] != null && (!now[m[1]] || +m[2] <= now[m[1]])); }).concat(...all.map((k) => Array.from({ length: now[k] }, (y, i) => k + (i + 1))));
    if (l.length) x.pens = l.length === had.length && l.every((c, i) => c === had[i]) ? had : l;
    // (none of its pens is left: it goes with its lane, or, when the lane is still there, it stands at the end of it)
    else if (!had.some((c) => now[lane(c)] != null)) { r.devices.splice(r.devices.indexOf(x), 1); if (!r.devices.length) delete r.devices; }
    else x.pens = had.filter((c) => now[lane(c)] != null);
  });
  return undefined;
}
// The pigs are kept by the number of their pen in the lane. When a pen goes from between others, or comes between them, the pens after it get another number: the lane
// then remembers which number each of its pens had at first (pigsFrom; 0: a new pen). Nothing is remembered while every pen has its first number.
function pigsList(row, n) { return row.pigsFrom ? row.pigsFrom.slice() : Array.from({ length: n }, (x, i) => i + 1); }
function pigsPut(row, l) { if (l.every((x, i) => x === i + 1)) delete row.pigsFrom; else row.pigsFrom = l; }
// And by the letter their lane had at first (pigsLane): a lane that gets another letter keeps its pigs. A letter whose lane is gone is remembered by the room (pigsGone): a new lane
// that gets it is another lane, without the pigs of the old one ('A+'). was: { row, name, lane: its first letter } of every lane and row before the op.
function keepLanes(r, was) {
  const rows = rowsOf(r), nm = rowNames(r), had = rows.map((row) => was.find((x) => x.row === row));
  // (lanes that were all put down anew, as those of another room: the one with the same letter goes on)
  rows.forEach((row, i) => { if (!had[i]) had[i] = was.find((x) => x.name === nm[i] && had.indexOf(x) < 0 && rows.indexOf(x.row) < 0); });
  const gone = (r.pigsGone || []).concat(was.filter((x) => had.indexOf(x) < 0).map((x) => x.lane)), used = new Set(gone.concat(had.map((x) => x && x.lane)));
  rows.forEach((row, i) => { let f = had[i] ? had[i].lane : nm[i]; if (!had[i]) { while (used.has(f)) f += '+'; used.add(f); } if (f === nm[i]) delete row.pigsLane; else row.pigsLane = f; });
  if (gone.length) r.pigsGone = gone; else delete r.pigsGone;
}
function keepPigs(ctx, o, fn) {
  const d = ctx.d, r = o.room != null ? d.rooms.find((x) => x.id === o.room || x.name === o.room) : null; if (!r || o.op === 'room_back') return fn(); /* (put back as it was, with what its lanes remembered) */
  const ns = (row) => penNs(d, row), sum = (a) => a.reduce((x, y) => x + y, 0), was = rowsOf(r).map((row) => ({ row: row, ns: ns(row) }));
  const nm0 = rowNames(r), was0 = rowsOf(r).map((row, i) => ({ row: row, name: nm0[i], lane: row.pigsLane || nm0[i] }));
  fn(); if (d.rooms.indexOf(r) < 0) return undefined; keepLanes(r, was0);
  rowsOf(r).forEach((row) => {
    const w = was.find((x) => x.row === row), now = sum(ns(row)); if (!w) { delete row.pigsFrom; return; } const n = sum(w.ns), by = now - n;
    // (a group that is moved in its lane takes its numbers along)
    if (!by) { if (o.op === 'move_run' && w.row === rowsOf(r)[rowIndex(r, o.lane)]) { const p = pigsList(row, n), q = w.ns.map((c, i) => p.slice(sum(w.ns.slice(0, i)), sum(w.ns.slice(0, i + 1)))); q.splice(o.to, 0, q.splice(o.run, 1)[0]); pigsPut(row, [].concat(...q)); } return; }
    const at0 = penPlace(o, w.ns, by), at = at0 == null ? Math.min(n, now) : at0 /* (it got shorter or longer at its end) */, l = pigsList(row, n);
    if (by < 0) l.splice(at, -by); else { const next = o.front ? l[at] - by : (at ? l[at - 1] : 0) + 1, free = (x) => x > 0 && l.indexOf(x) < 0; l.splice(at, 0, ...Array.from({ length: by }, (x, i) => (free(next + i) && (o.front || !at || l[at - 1]) ? next + i : 0))); }
    pigsPut(row, l);
  });
  return undefined;
}
const MOVES_ROOM = new Set(['set_room_size', 'fit_room', 'turn_room', 'turn_rows', 'seat_room', 'face_room', 'move_room', 'place_room', 'copy_room', 'remove_room', 'like_room', 'room_back']);
function holding(ctx, o, fn) {
  const r = o.room != null && !MOVES_ROOM.has(o.op) ? ctx.d.rooms.find((x) => x.id === o.room || x.name === o.room) : null;
  if (!r || !r.at || !(r.outline && r.outline.length)) return fn(ctx, o);
  const at = JSON.stringify(r.at), line = JSON.stringify(r.outline), rot = r.rot || 0, a = origin(r, typesMap(ctx.d));
  fn(ctx, o);
  if (ctx.d.rooms.indexOf(r) < 0 || JSON.stringify(r.at) !== at || JSON.stringify(r.outline) !== line || (r.rot || 0) !== rot) return undefined;
  const b = origin(r, typesMap(ctx.d));
  r.at.x = round(r.at.x + a.x - b.x); r.at.z = round(r.at.z + a.z - b.z);
  return undefined;
}
const GROW_OPS = new Set(['add_lane', 'set_lane', 'add_end_row', 'set_end_row', 'remove_end_row', 'place_lane', 'add_run', 'fill_lane', 'set_walkway', 'set_pen_size', 'set_run', 'remove_run', 'split_run', 'split_lane', 'remove_lane', 'set_cont', 'move_lane', 'draw_pen', 'add_pillar', 'set_pillar', 'remove_pillar']);
// (those that can change how deep a lane is)
const DEPTH_OPS = new Set(['add_run', 'fill_lane', 'set_pen_size', 'set_run', 'remove_run']);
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
// the rooms its walls stand on
function wallClash(d, r) { const B = boxesOf(d), me = r.at && wallBox(r, roomGeom(r, typesMap(d))); return me ? d.rooms.filter((x) => x.id !== r.id && B.fps[x.id] && hitBox(me, B.fps[x.id])).map((x) => x.name) : []; }
// a room that grows moves the rooms in its way along, as far as it grew on that side, and they move the ones beyond them:
// the gaps between them stay. All or nothing: when a moved room would then stand on another, nothing moves (null).
// Which of its walls a room holds on to when its size changes, by weight: the wall its door is in (it opens on the walkway there), a wall it
// shares with another room, a wall that is in line with one of a room nearby (a row of rooms that ends flush keeps ending flush)
const SIDES = ['z1', 'x0', 'z0', 'x1']; // front, left, back and right of a room that is not turned
function heldSides(d, r, f0, entry) {
  const tm = typesMap(d), T = 3, on = { x0: 0, x1: 0, z0: 0, z1: 0 }, e = ['front', 'left', 'back', 'right'].indexOf(entry), put = (k, w) => { on[k] = Math.max(on[k], w); };
  // (a quarter turn takes the front wall from the bottom of the farm to its right)
  if (e >= 0) put(SIDES[(e + 4 - quarter(r)) % 4], 3);
  d.rooms.forEach((x) => { if (x === r || !x.at) return; const f = fpOf(x, roomGeom(x, tm)), dz = Math.min(f.z1, f0.z1) - Math.max(f.z0, f0.z0), dx = Math.min(f.x1, f0.x1) - Math.max(f.x0, f0.x0);
    // (a wall it shares with a room it pushed there itself is not held: it would get smaller on its other side and push that room on)
    const own = x.aside && x.aside.by === r.id;
    if (dz > 50 && !own) { if (Math.abs(f.x1 - f0.x0) <= T) put('x0', 2); if (Math.abs(f.x0 - f0.x1) <= T) put('x1', 2); }
    if (dx > 50 && !own) { if (Math.abs(f.z1 - f0.z0) <= T) put('z0', 2); if (Math.abs(f.z0 - f0.z1) <= T) put('z1', 2); }
    if (dz > -600) { if (Math.abs(f.z0 - f0.z0) <= T) put('z0', 1); if (Math.abs(f.z1 - f0.z1) <= T) put('z1', 1); }
    if (dx > -600) { if (Math.abs(f.x0 - f0.x0) <= T) put('x0', 1); if (Math.abs(f.x1 - f0.x1) <= T) put('x1', 1); } });
  // (the only room on the ground of a zone, 3 m from its edges, as the first one is put down: it grows away from those edges, so that the zone stays as it was drawn)
  const z = r.zone && !r.section && d.zones.find((x) => x.id === r.zone), s = z && z.at && z.size;
  if (s && !d.rooms.some((x) => x !== r && zoneIdOfRoom(d, x) === z.id)) [['x0', f0.x0 - z.at.x + s.w / 2], ['x1', z.at.x + s.w / 2 - f0.x1], ['z0', f0.z0 - z.at.z + s.h / 2], ['z1', z.at.z + s.h / 2 - f0.z1]].forEach((q) => { if (Math.abs(q[1] - 300) <= T) put(q[0], 4); });
  return on;
}
// which wall goes when a size is typed, as it lies on the farm: k 0 across the room, 1 along it. A room with a cut-off corner: ''
export function sizeSide(d, r, k) {
  if (!r.at || (r.outline || []).length > 4) return ''; const g = roomGeom(r, typesMap(d)), on = heldSides(d, r, wallBox(r, g), g.entry), q = quarter(r), a = SIDES[((k ? 0 : 1) + 4 - q) % 4], b = SIDES[((k ? 2 : 3) + 4 - q) % 4], lo = a[0] + '0', hi = a[0] + '1';
  return on[lo] || on[hi] ? (on[hi] > on[lo] ? lo : hi) : b;
}
// after a change of size: the room is put back against the wall it holds on to. Gives how far that moved it, or null
function holdWalls(d, r, f0, on, ax) {
  const f1 = wallBox(r, roomGeom(r, typesMap(d))), was = { x: r.at.x, z: r.at.z };
  // (as much on both sides: it grows to the right, or to the bottom of the farm, so two rows across a corridor grow the same way)
  if (ax !== 'z' && (on.x0 || on.x1)) r.at.x = round(r.at.x + (on.x1 > on.x0 ? f0.x1 - f1.x1 : f0.x0 - f1.x0));
  if (ax !== 'x' && (on.z0 || on.z1)) r.at.z = round(r.at.z + (on.z1 > on.z0 ? f0.z1 - f1.z1 : f0.z0 - f1.z0));
  const by = { x: r.at.x - was.x, z: r.at.z - was.z }; return by.x || by.z ? by : null;
}
// Where they stood is kept with them (aside), and when the room gets smaller again they come back: this puts them where they were, for the
// room to push them as far as it still needs. Not when one of them, or the room, was moved, turned or resized by hand since. Gives the size
// the room had then and how to take it back, or null
const asideLive = (x, f) => [f.x0, f.z0, f.x1, f.z1].every((v, i) => Math.abs(v - x.aside.to[i]) <= 2);
// (a zone that was moved over with its rooms remembers it as they do: see zonesAside)
const asides = (d) => d.rooms.concat(d.zones, d.sections);
// (the room grew on without moving them further: they still know where they stood)
function stillAside(d, r, f0, f1) { asides(d).forEach((x) => { if (x.aside && x.aside.by === r.id && asideLive(x, f0)) x.aside.to = [f1.x0, f1.z0, f1.x1, f1.z1]; }); }
let noBack = false, cameBack = false;
function bringBack(d, r, f0) {
  const xs = asides(d).filter((x) => x.at && x.aside && x.aside.by === r.id); if (!xs.length) return null;
  const a0 = xs.map((x) => x.aside).sort((p, q) => (p.from[2] - p.from[0]) * (p.from[3] - p.from[1]) - (q.from[2] - q.from[0]) * (q.from[3] - q.from[1]))[0], same = (p, q) => p.every((v, i) => Math.abs(v - q[i]) <= 2);
  const live = !noBack && same(a0.to, [f0.x0, f0.z0, f0.x1, f0.z1]) && xs.every((x) => same(x.aside.at, [x.at.x, x.at.z]) && same(x.aside.to, a0.to)), was = xs.map((x) => [x, x.aside, x.at.x, x.at.z]);
  xs.forEach((x) => { delete x.aside; }); if (!live) return null;
  // (nor onto the ground of another zone. The one it grew into itself makes way again: see zonesAside)
  const own = zoneIdOfRoom(d, r), on = () => { const Z = boxesOf(d).zone; return xs.filter((x) => d.zones.indexOf(x) >= 0).map((x) => d.zones.filter((q) => q !== x && q.id !== own && hitBox(Z[x.id].hull, Z[q.id].hull)).map((q) => x.id + q.id)).flat(); }, on0 = on();
  const old = d.rooms.filter((x) => x !== r && x.at).map((x) => { const q = was.find((y) => y[0] === x); return [x, x.at.x, x.at.z, q ? q[1].was : [x.at.x, x.at.z]]; }), hit0 = xs.map((x) => clashNames(d, x)), undo = () => { was.forEach((q) => { q[0].aside = q[1]; q[0].at.x = q[2]; q[0].at.z = q[3]; }); };
  was.forEach((q) => { q[0].at.x = q[1].was[0]; q[0].at.z = q[1].was[1]; });
  if (xs.some((x, i) => clashNames(d, x).some((nm) => nm !== r.name && hit0[i].indexOf(nm) < 0)) || on().some((k) => on0.indexOf(k) < 0)) { undo(); xs.forEach((x) => { delete x.aside; }); return null; }
  cameBack = true;
  return { f: { x0: a0.from[0], z0: a0.from[1], x1: a0.from[2], z1: a0.from[3] }, undo: undo, old: old };
}
// a room that got smaller never sends the others further off than they stood just before: pushed anew from their first places, with the gaps they had at first, they could
// end up beyond that (the gaps had been used up while the room grew step by step). Those stay where they were
function noFurther(d, r, B) {
  const far = B.old.filter(([x, ax, az, w]) => Math.hypot(x.at.x - w[0], x.at.z - w[1]) > Math.hypot(ax - w[0], az - w[1]) + 1); if (!far.length) return;
  const now = far.map(([x]) => [x.at.x, x.at.z]), hit = (x) => clashNames(d, x), h0 = far.map(([x]) => hit(x)); far.forEach(([x, ax, az]) => { x.at.x = ax; x.at.z = az; });
  if (far.some(([x], i) => hit(x).some((n) => h0[i].indexOf(n) < 0))) { far.forEach(([x], i) => { x.at.x = now[i][0]; x.at.z = now[i][1]; }); return; }
  far.forEach(([x]) => { if (!x.aside || x.aside.by !== r.id) return; if (x.aside.was[0] === x.at.x && x.aside.was[1] === x.at.z) delete x.aside; else x.aside.at = [x.at.x, x.at.z]; });
}
// other walls for a room, by set(): what had moved over for it comes back, as far as it leaves that room, and what stands in its way now moves over (push). Gives who moved further
// off, or null when something stays in its way: then the room is as it was. walls: measured by its walls, not by the floor its pens take
function otherWalls(d, r, push, walls, set) {
  const box = () => (walls ? wallBox : fpOf)(r, roomGeom(r, typesMap(d))), was = JSON.stringify(r); if (!r.at) { set(); return []; }
  const f0 = box(), w0 = wallBox(r, roomGeom(r, typesMap(d))), hit0 = walls ? [] : clashNames(d, r); set(); const f1 = box(), less = f1.x1 - f1.x0 < f0.x1 - f0.x0 - 1 || f1.z1 - f1.z0 < f0.z1 - f0.z0 - 1, hits = () => clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0);
  let B = push && less ? bringBack(d, r, asides(d).some((x) => x.aside && x.aside.by === r.id && asideLive(x, w0)) ? w0 : f0) : null, p = hits().length && push ? pushAside(d, r, B ? B.f : f0, hit0) : null;
  if (B && hits().length) { B.undo(); B = null; p = hits().length ? pushAside(d, r, f0, hit0) : null; }
  if (hits().length) { const b = JSON.parse(was); Object.keys(r).forEach((k) => { delete r[k]; }); Object.assign(r, b); return null; }
  if (B) { noFurther(d, r, B); p = p && B.old.filter(([x, ax, az, w]) => p.indexOf(x.name) >= 0 && Math.hypot(x.at.x - w[0], x.at.z - w[1]) > Math.hypot(ax - w[0], az - w[1]) + 1).map((q) => q[0].name); } else if (push && !less) stillAside(d, r, f0, f1);
  return p || [];
}
// a lane whose pens are taken out keeps the place they had, for the pens that come instead
function keepPlace(r, g0) {
  (r.lanes || []).forEach((l, i) => { const g = g0.lanes[i]; if ((l.runs || []).length) delete l.kept; else if (g && !g.empty && !l.kept && (r.lanes || []).length === g0.lanes.length && g.name === rowNames(r)[i]) l.kept = { d: round(g.x1 - g.x0), l: round(g.len) }; });
}
// deeper pens beside floor that a deleted lane left over (gapOver) take that floor first, down to a usual walkway: the room grows for the rest only
function overGives(d, r, g0) {
  const ls = r.lanes || []; if (ls.length !== g0.lanes.length || !ls.some((l) => num(l.gap) && l.gapOver === l.gap)) return;
  const cols = (g) => g.lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0), c0 = cols(g0), c1 = cols(roomGeom(r, typesMap(d))), usual = aisleOf(r).between, deep = (l) => l.x1 - l.x0;
  if (c0.length !== c1.length || c0.some((l, k) => l.i !== c1[k].i)) return;
  const more = c1.map((l, k) => Math.max(0, deep(l) - deep(c0[k])));
  for (let k = 1; k < c1.length; k++) { const q = ls[Math.max(c1[k - 1].i, c1[k].i)], by = Math.min(more[k - 1] + more[k], q.gap - usual); if (!num(q.gap) || q.gapOver !== q.gap || by <= 0) continue; q.gap = round(q.gap - by); q.gapOver = q.gap; more[k - 1] = more[k] = 0; }
}
// the box of a room's walls, with their thickness. Pens that stand out past a wall of a set size are not in it, as they are in its floor (fpOf)
export function wallBox(r, g) {
  if (roomOpen(r)) return fpOf(r, g);
  const us = r.outline.map((p) => p[0]), vs = r.outline.map((p) => p[1]), a = worldAt(r, g, Math.min(...us) - g.TW, Math.min(...vs) - g.TW), b = worldAt(r, g, Math.max(...us) + g.TW, Math.max(...vs) + g.TW);
  return { x0: round(Math.min(a.x, b.x)), x1: round(Math.max(a.x, b.x)), z0: round(Math.min(a.z, b.z)), z1: round(Math.max(a.z, b.z)) };
}
// (walls: the room is measured by its walls, before and after, and pens of it that stood out into a neighbour before may go on doing so)
// The grounds of two sections (2 m round their rooms) stay clear of each other as well, where nothing stands in the way of that
// (more: ground the room wants kept clear beside it, the farm's x0, x1, z0, z1, before its door)
function pushAside(d, r, f0, hit0, walls, more) { return pushWave(d, r, f0, hit0, walls, 200, more) || pushWave(d, r, f0, hit0, walls, 0, more); }
function pushWave(d, r, f0, hit0, walls, m, more) {
  const tm = typesMap(d), fp = (x) => fpOf(x, roomGeom(x, tm)), t1 = walls ? wallBox(r, roomGeom(r, tm)) : fp(r), f1 = Object.assign({}, t1, more), E1 = 1;
  const grow = { x1: f1.x1 - f0.x1, x0: f0.x0 - f1.x0, z1: f1.z1 - f0.z1, z0: f0.z0 - f1.z0 };
  const free = d.rooms.filter((x) => x !== r && x.at && hit0.indexOf(x.name) < 0), at0 = new Map();
  const dirOf = (f) => grow.x1 > 0 && f.x0 >= f0.x1 - E1 ? { x: grow.x1, z: 0 } : grow.x0 > 0 && f.x1 <= f0.x0 + E1 ? { x: -grow.x0, z: 0 } : grow.z1 > 0 && f.z0 >= f0.z1 - E1 ? { x: 0, z: grow.z1 } : grow.z0 > 0 && f.z1 <= f0.z0 + E1 ? { x: 0, z: -grow.z0 } : null;
  const back = () => { at0.forEach((a, x) => { x.at.x = a.x; x.at.z = a.z; }); return null; };
  // what x is in the way of (f: where it is, g: where it was), v: where that goes. Rooms of another section whose ground it comes to lie on: that section goes along as a whole, so that its corridors stay
  const way = (x, f, g, v) => { const o = []; free.forEach((y) => { if (at0.has(y)) return; const h = fp(y); if (hitBox(f, h)) o.push({ x: y, v: v || dirOf(h) }); else if (m > 0 && x.section && y.section && x.section !== y.section && hitBox(padBox(f, m), padBox(h, m)) && !hitBox(padBox(g, m), padBox(h, m))) { const q = v || dirOf(h); free.forEach((z) => { if (z.section === y.section && !at0.has(z)) o.push({ x: z, v: q }); }); } }); return o; };
  let wave = way(r, f1, f0, null);
  for (let k = 0; wave.length && k < 60; k++) {
    const next = [];
    for (const w of wave) {
      if (at0.has(w.x)) continue;
      if (!w.v) return back();
      at0.set(w.x, { x: w.x.at.x, z: w.x.at.z }); const g = fp(w.x);
      w.x.at.x = round(w.x.at.x + w.v.x); w.x.at.z = round(w.x.at.z + w.v.z);
      next.push(...way(w.x, fp(w.x), g, w.v));
    }
    wave = next;
  }
  if (wave.length || !at0.size) return back();
  const moved = Array.from(at0.keys());
  if (moved.some((x) => clashNames(d, x).some((nm) => !walls || nm !== r.name)) || (walls ? wallClash(d, r) : clashNames(d, r)).some((nm) => hit0.indexOf(nm) < 0)) return back();
  at0.forEach((a, x) => { const p = x.aside && x.aside.by === r.id && asideLive(x, f0) && x.aside.at[0] === a.x && x.aside.at[1] === a.z ? x.aside : null; x.aside = { by: r.id, was: p ? p.was : [a.x, a.z], at: [x.at.x, x.at.z], from: p ? p.from : [f0.x0, f0.z0, f0.x1, f0.z1], to: [t1.x0, t1.z0, t1.x1, t1.z1] }; });
  return moved.map((x) => x.name);
}
// the main door of a room that was turned has a room right before it: the ground a corridor takes there, or null
function doorShut(d, r) {
  const s = doorSites(d, [r.id]).find((q) => q.main); if (!s) return null; const tm = typesMap(d), f = fpOf(r, roomGeom(r, tm)), k = Math.abs(s.nx) > 0.5 ? 'x' : 'z', o = k === 'x' ? 'z' : 'x', up = (k === 'x' ? s.nx : s.nz) > 0, e = f[k + (up ? 1 : 0)];
  // (a room it has a doorway to stays at its wall)
  const on = d.rooms.filter((x) => x !== r && x.at && !(r.doors || []).some((q) => q.to && q.to.id === x.id)).some((x) => { const h = fpOf(x, roomGeom(x, tm)), gap = up ? h[k + '0'] - e : e - h[k + '1']; return gap > -2 && gap < DOOR_PASS && Math.min(h[o + '1'], s[o] + s.w / 2) - Math.max(h[o + '0'], s[o] - s.w / 2) > s.w / 4 && !doorSites(d, [x.id]).some((q) => doorsFace(s, q)); });
  return on ? { [k + (up ? 1 : 0)]: e + (up ? 260 : -260) } : null;
}
// a room with no pens in it yet makes way itself: it goes to the nearest free ground and the rooms already set up stay where they are.
// Gives what to say, or null when it has pens (then the others are pushed) or finds no ground
function makeWay(d, r) {
  if ((r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length)) return null;
  const f = fpOf(r, roomGeom(r, typesMap(d))), s = freeShift(d, [r], [f], 0); if (s.far || (!s.dx && !s.dz)) return null;
  r.at.x = round(r.at.x + s.dx); r.at.z = round(r.at.z + s.dz);
  if (roomClash(d, r)) { r.at.x = round(r.at.x - s.dx); r.at.z = round(r.at.z - s.dz); return null; }
  return r.name + ' moved ' + (Math.round(Math.hypot(s.dx, s.dz) / 10) / 10) + ' m to stay clear of the next room';
}
// which rooms they were: Farrowing 2 and 3, Farrowing 2 to 8, or the first two and how many more
const namesShort = (p) => {
  const q = p.map((n) => /^(.*\S)\s(\d+)$/.exec(String(n))), all = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  if (p.length > 1 && q.every((m) => m && m[1] === q[0][1])) { const n = q.map((m) => +m[2]).sort((a, b) => a - b); if (n.length > 2 && n.every((v, i) => !i || v === n[i - 1] + 1)) return q[0][1] + ' ' + n[0] + ' to ' + n[n.length - 1]; if (n.length < 6) return q[0][1] + ' ' + all(n.map(String)); }
  return p.length < 4 ? all(p) : p[0] + ', ' + p[1] + ' and ' + (p.length - 2) + ' more rooms';
};
const pushedSay = (p) => namesShort(p) + ' moved over to make room';
export const asideSay = (p) => pushedSay(p);
// where everything stands, and the names of what has made way since (not of what came nearer to its old place): a zone that went as a whole by its own name, not by its rooms
export const placesOf = (d) => new Map(d.rooms.concat(d.zones).filter((x) => x.at).map((x) => [x.id, [x.at.x, x.at.z]]));
export function asideNames(d, at0) {
  const go = (x) => { const p = x.at && x.aside && at0.get(x.id), w = p && x.aside.was; if (!p) return false; const a = [x.at.x - w[0], x.at.z - w[1]], b = [p[0] - w[0], p[1] - w[1]]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 && (a[0] * b[0] + a[1] * b[1] <= 0 || Math.hypot(a[0], a[1]) > Math.hypot(b[0], b[1]) + 1); }, Z = d.zones.filter(go);
  return d.rooms.filter((x) => go(x) && !Z.some((z) => z.id === zoneIdOfRoom(d, x) && z.aside.by === x.aside.by)).concat(Z).map((x) => x.name);
}
// the ground of a zone grows with a room of it. Where it would then lie over the ground of another zone, that zone moves over as a whole, as far as the first one grew
// on that side, and what it would then stand on moves on with it: the gaps stay, as they do between rooms (pushAside). When there is no ground for that the grounds
// lie over each other, as before. fn: the op that changes the room
// (copies of a room, and a new one that is added with push, make the ground of their zone grow in the same way: there is no size to go back to then, so nobody remembers where it stood)
// (a room that takes the place of another one, or goes in beside it: the grounds of both can grow. of: the zone it is about)
function zonesAside(ctx, o, fn, of) {
  const mw = o.op === 'make_way', many = o.op === 'copy_room' && o.rooms, seat = mw || !!many || o.op === 'seat_room'; if (mw) of = zoneRef(ctx.d, o.zone).id; else if (seat && !of) { const ids = (many || [o.room, o.with || o.by]).map((id) => ctx.d.rooms.find((x) => x.id === id || x.name === id)).map((x) => (x && x.at ? zoneIdOfRoom(ctx.d, x) : '')); return ids.filter((z, i) => z && ids.indexOf(z) === i).reduce((f, z) => () => zonesAside(ctx, o, f, z), fn)(); }
  const add = seat || o.op === 'copy_room' || (o.op === 'add_room' && !!o.push), d = ctx.d, r = !seat && (o.push || add || o.op === 'turn_room') && o.room != null && d.zones.length > 1 ? d.rooms.find((x) => x.id === o.room || x.name === o.room) : null, sc = o.op === 'add_room' && o.section ? d.sections.find((x) => x.id === o.section) : null;
  const zid = d.zones.length < 2 ? '' : seat ? of : r ? (r.at ? zoneIdOfRoom(d, r) : '') : o.op === 'add_room' && add ? (sc ? sc.zone : o.zone) || '' : ''; if (!zid) return fn();
  const B0 = boxesOf(d); if (mw && o.from && B0.zone[zid]) B0.zone[zid].hull = o.from; const f0 = r && B0.gps[r.id], n0 = ctx.changes.length, at0 = new Map(d.rooms.map((x) => [x, x.at && { x: x.at.x, z: x.at.z }])), had = asides(d).filter((x) => !add && x.at && x.aside && x.aside.by === r.id).map((x) => [x, x.aside]);
  fn();
  if (r && (d.rooms.indexOf(r) < 0 || !r.at)) return undefined;
  const B1 = boxesOf(d), f1 = r && B1.gps[r.id], h1 = B1.zone[zid] && B1.zone[zid].hull; if (!h1 || !B0.zone[zid] || !B0.zone[zid].hull) return undefined;
  // (the room got smaller, and what it had pushed came back: measured from the size it had before it pushed them)
  const less = !add && (f1.x1 - f1.x0 < f0.x1 - f0.x0 - 1 || f1.z1 - f1.z0 < f0.z1 - f0.z0 - 1), back0 = less && cameBack && had.some(([x, a]) => x.at.x !== a.at[0] || x.at.z !== a.at[1]), base = back0 ? had.map((q) => q[1].from).sort((p, q) => (p[2] - p[0]) * (p[3] - p[1]) - (q[2] - q[0]) * (q[3] - q[1]))[0] : add ? null : [f0.x0, f0.z0, f0.x1, f0.z1];
  const fps = Object.assign({}, B0.fps), gps = Object.assign({}, B0.gps); if (back0) [fps, gps].forEach((L) => { L[r.id] = { x0: base[0], z0: base[1], x1: base[2], z1: base[3] }; had.forEach(([x, a]) => { const f = L[x.id], p = at0.get(x); if (f && p) L[x.id] = { x0: f.x0 + a.was[0] - p.x, x1: f.x1 + a.was[0] - p.x, z0: f.z0 + a.was[1] - p.z, z1: f.z1 + a.was[1] - p.z }; }); });
  const Z0 = seat ? B0.zone : patchBoxes(d, gps, {}).zone, h0 = Z0[zid].hull, grow = { x1: h1.x1 - h0.x1, x0: h0.x0 - h1.x0, z1: h1.z1 - h0.z1, z0: h0.z0 - h1.z0 }, E1 = 1, zs = d.zones.filter((z) => z.id !== zid && Z0[z.id] && Z0[z.id].hull);
  const way = (f) => [grow.x1 > 0 && f.x0 >= h0.x1 - E1 && { x: grow.x1, z: 0 }, grow.x0 > 0 && f.x1 <= h0.x0 + E1 && { x: -grow.x0, z: 0 }, grow.z1 > 0 && f.z0 >= h0.z1 - E1 && { x: 0, z: grow.z1 }, grow.z0 > 0 && f.z1 <= h0.z0 + E1 && { x: 0, z: -grow.z0 }].filter(Boolean).sort((a, b) => Math.abs(a.x + a.z) - Math.abs(b.x + b.z))[0] || null; // (a zone that lies cornerwise goes the shorter way)
  let wave = zs.filter((z) => hitBox(h1, B1.zone[z.id].hull) && !hitBox(h0, Z0[z.id].hull)).map((z) => ({ z: z, v: way(Z0[z.id].hull) })); if (!wave.length) return undefined;
  // (where it stood before the room grew: a room of that zone that the room itself pushed goes no further than the others)
  const home = (x) => { const a = back0 && had.find((q) => q[0] === x); return a ? { x: a[1].was[0], z: a[1].was[1] } : (!seat && at0.get(x)) || { x: x.at.x, z: x.at.z }; };
  const went = new Map(), units = new Set(), back = () => { went.forEach((a, x) => { x.at.x = a.x; x.at.z = a.z; }); }, free = d.rooms.filter((x) => x.at && x !== r && !zoneIdOfRoom(d, x)), own = roomsOnZone(d, zid);
  for (let k = 0; wave.length && k < 60; k++) {
    const next = [];
    for (const w of wave) {
      const u = w.z || w.r; if (units.has(u)) continue; if (!w.v || (o.most && Math.hypot(w.v.x, w.v.z) > o.most) || (o.small && w.z && roomsInZone(d, w.z.id).length > roomsInZone(d, zid).length)) { back(); return undefined; } units.add(u);
      const rs = w.r ? [w.r] : roomsInZone(d, w.z.id).concat(roomsOnZone(d, w.z.id)).concat(d.sections.filter((s) => s.zone === w.z.id), [w.z]);
      rs.forEach((x) => { if (!x.at || went.has(x) || x === r) return; const p = home(x); went.set(x, { x: x.at.x, z: x.at.z }); x.at.x = round(p.x + w.v.x); x.at.z = round(p.z + w.v.z); if (x !== w.z) units.add(x); });
      const B = boxesOf(d), h = w.z ? B.zone[w.z.id].hull : B.fps[w.r.id], g = w.z ? Z0[w.z.id].hull : fps[w.r.id];
      zs.forEach((z) => { if (!units.has(z) && hitBox(h, B.zone[z.id].hull) && !hitBox(g, Z0[z.id].hull)) next.push({ z: z, v: w.v }); });
      free.forEach((x) => { if (!units.has(x) && own.indexOf(x) < 0 && hitBox(h, B.fps[x.id]) && !hitBox(g, fps[x.id])) next.push({ r: x, v: w.v }); });
    }
    wave = next;
  }
  // (the room got smaller: nothing goes further off than it stood just before, see noFurther)
  if (back0) { const L = [...went.keys()].filter((x) => at0.get(x) || had.some((q) => q[0] === x)), was = (x) => { const q = had.find((y) => y[0] === x); return at0.get(x) || { x: q[1].at[0], z: q[1].at[1] }; }; if (L.length === went.size && L.some((x) => { const h = home(x), w = was(x); return Math.hypot(x.at.x - h.x, x.at.z - h.z) > Math.hypot(w.x - h.x, w.z - h.z) + 1; })) L.forEach((x) => { const w = was(x); x.at.x = w.x; x.at.z = w.z; }); }
  // (all of it or nothing: none of them may stand on another room or lie over another zone now)
  const B = boxesOf(d), far = d.rooms.filter((x) => x.at); if (zs.some((z) => units.has(z) && d.zones.some((q) => q !== z && Z0[q.id] && Z0[q.id].hull && hitBox(B.zone[z.id].hull, B.zone[q.id].hull) && !hitBox(Z0[z.id].hull, Z0[q.id].hull))) || far.some((x) => went.has(x) && far.some((q) => q !== x && hitBox(B.fps[x.id], B.fps[q.id]) && !hitBox(fps[x.id], fps[q.id])))) { back(); return undefined; }
  if (add) went.forEach((a, x) => { delete x.aside; }); else went.forEach((a, x) => { const l = x.aside, p = l && l.by === r.id && (asideLive(x, f0) || asideLive(x, f1)) && l.at[0] === a.x && l.at[1] === a.z ? l : null; x.aside = { by: r.id, was: p ? p.was : [a.x, a.z], at: [x.at.x, x.at.z], from: p ? p.from : base.slice(), to: [f1.x0, f1.z0, f1.x1, f1.z1] }; });
  const i = ctx.changes.findIndex((c, k) => k >= n0 && / moved over to make room$/.test(c)), gone = d.rooms.filter((x) => x !== r && !went.has(x) && at0.get(x) && x.at && ((add && !seat) || (r && x.aside && x.aside.by === r.id)) && (x.at.x !== at0.get(x).x || x.at.z !== at0.get(x).z)).map((x) => x.name).concat(free.filter((x) => units.has(x) && !zs.some((z) => units.has(z) && roomsOnZone(d, z.id).indexOf(x) >= 0)).map((x) => x.name), zs.filter((z) => units.has(z)).map((z) => z.name));
  if (i >= 0) ctx.changes[i] = pushedSay(gone); else if (!back0) ctx.changes.push(pushedSay(gone)); // (smaller now: they came nearer)
  return undefined;
}
function growing(ctx, o, fn) {
  const d = ctx.d, r = o.room != null ? d.rooms.find((x) => x.id === o.room) || d.rooms.find((x) => nameKey(x.name) === nameKey(o.room)) : null;
  if (!r || !r.at) return fn(ctx, o);
  // (a room with a set size: pens that do not fit stand out past a wall, and the walls stay where they are on the farm)
  if (!roomOpen(r)) { const g = roomGeom(r, typesMap(d)); keepOrigin(d, r, () => { fn(ctx, o); keepPlace(r, g); if (DEPTH_OPS.has(o.op)) keepBeside(r, g, typesMap(d)); }); return undefined; }
  const was = JSON.stringify(r), nch = ctx.changes.length, info0 = ctx.info, hit0 = clashNames(d, r);
  const left = o.op === 'place_lane' && o.beside != null && o.side === 'left';
  const g0 = roomGeom(r, typesMap(d)), f0 = fpOf(r, g0);
  const keepFront = !g0.vflip, pick = (g) => worldAt(r, g, left ? g.W : 0, keepFront ? 0 : g.L);
  const a = pick(g0), on = o.push ? heldSides(d, r, f0, '') : null;
  fn(ctx, o);
  keepPlace(r, g0); overGives(d, r, g0);
  const g1 = roomGeom(r, typesMap(d));
  const dW = g1.W - g0.W, dL = g1.L - g0.L;
  if (!dW && !dL) return;
  const b = pick(g1);
  r.at.x = round(r.at.x + a.x - b.x); r.at.z = round(r.at.z + a.z - b.z);
  // a door's offset runs along its wall from the wall's first corner: front from the left, right from the front, back from the right, left from the back
  const move = (wall, off) => { const k = typeof wall === 'number' ? ((Math.round(wall) % 4) + 4) % 4 : WALL_NAMES.indexOf(wall || 'front'); return off + (k === 0 ? (left ? dW : 0) : k === 2 ? (left ? 0 : dW) : k === 1 ? (keepFront ? 0 : dL) : k === 3 ? (keepFront ? dL : 0) : 0); };
  if (Array.isArray(r.doors)) r.doors.forEach((x) => { if (num(x.offset)) x.offset = round(move(x.wall, x.offset)); });
  else if (r.door && num(r.door.offset)) r.door.offset = round(move('front', r.door.offset));
  // (across, a wall shared or in line with another room stays where it is, whichever side the lane came on; along, the door wall does)
  const slid = on && dW ? holdWalls(d, r, f0, on, quarter(r) % 2 ? 'z' : 'x') : null;
  const f3 = fpOf(r, g1), less = f3.x1 - f3.x0 < f0.x1 - f0.x0 - 1 || f3.z1 - f3.z0 < f0.z1 - f0.z0 - 1, f2 = o.push && less ? bringBack(d, r, f0) : null;
  let hit = clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0), pushed = null;
  if (o.push && (pushed = pushAside(d, r, f2 ? f2.f : f0, hit0))) { if (f2 && !hit.length) pushed = null; hit = []; if (f2) noFurther(d, r, f2); }
  if (hit.length && f2) f2.undo();
  if (o.push && !less) stillAside(d, r, f0, f3);
  if (hit.length) {
    const back = JSON.parse(was); Object.keys(r).forEach((k) => { delete r[k]; }); Object.assign(r, back);
    ctx.changes.length = nch; ctx.info = info0;
    fail(hit[0] + ' is in the way: ' + r.name + ' can’t grow into it');
  }
  if (slid) ctx.slid = ctx.slid ? { x: ctx.slid.x + slid.x, z: ctx.slid.z + slid.z } : slid;
  ctx.changes.push(r.name + (dW > 0 || dL > 0 ? ' grew to ' : ' is now ') + (g1.W / 100) + ' × ' + (g1.L / 100) + ' m');
  // (it got smaller: they stand nearer to their places than before)
  if (pushed && !f2) ctx.changes.push(pushedSay(pushed));
}

// ---------- ops ----------
class Problem { constructor(m) { this.problem = m; } }
const fail = (m) => { throw new Problem(m); };

function byRef(list, ref, kind) {
  if (ref == null || ref === '') fail('No ' + kind + ' given');
  const key = nameKey(ref);
  const hit = list.find((x) => x.id === ref) || list.find((x) => nameKey(x.name) === key) || list.find((x) => x.code && nameKey(x.code) === key && kind !== 'room');
  if (!hit) fail(kind[0].toUpperCase() + kind.slice(1) + " '" + ref + "' not found");
  return hit;
}
const roomRef = (d, ref) => byRef(d.rooms, ref, 'room');
const typeRef = (d, ref) => byRef(d.types, ref, 'pen type');
// the parts of a pen type: what is fitted in it and where (feeder, drinker, gate and stall banks on a wall; lamp, mat and creep box in a corner; the crate on the floor)
export const PART_KINDS = ['feeder', 'drinker', 'lamp', 'mat', 'box', 'gate', 'stalls', 'crate', 'area', 'wall', 'thing'];
const PWALLS = ["front", "back", "left", "right"], CORNERS = ['fl', 'fr', 'bl', 'br'];
export const PART_AT = { feeder: PWALLS.concat("middle"), drinker: PWALLS.concat("middle"), gate: PWALLS.concat("middle"), stalls: PWALLS.concat("middle"), lamp: CORNERS.concat('middle'), mat: CORNERS.concat('middle'), box: CORNERS, crate: ['left', 'center', 'right'], area: ['floor'], wall: ['floor'], thing: ['floor'] };
const THING_SHAPES = ['box', 'round', 'basket', 'rail', 'rack', 'slope'], GATE_KINDS = ['bars', 'solid', 'pop', 'open'];
export function normParts(parts, what) {
  if (!Array.isArray(parts)) fail((what || 'The pen') + ': parts must be a list');
  return parts.map((p, i) => {
    if (!p || PART_KINDS.indexOf(p.kind) < 0) fail((what || 'The pen') + ": part " + (i + 1) + " is a '" + (p && p.kind) + "'; parts are " + PART_KINDS.join(', '));
    const at = p.at == null ? PART_AT[p.kind][0] : p.at;
    if (PART_AT[p.kind].indexOf(at) < 0) fail((what || 'The pen') + ': a ' + p.kind + " goes at " + PART_AT[p.kind].join(', ') + ", not '" + at + "'");
    const o = { kind: p.kind, at: at };
    if (p.pos != null) { if (!num(p.pos) || p.pos < 0 || p.pos > 100) fail('A part sits 0 to 100 percent along its wall, not ' + p.pos); o.pos = Math.round(p.pos * 100) / 100; }
    if (p.turn != null && p.turn !== 0) { if (p.kind === 'crate' ? !(p.turn > 0 && p.turn < 360) : !(p.turn > 0 && p.turn < 360 && p.turn % 45 === 0)) fail(p.kind === 'crate' ? 'A crate turns by less than a full circle, not ' + p.turn + ' degrees' : 'A part turns in steps of 45 degrees, not ' + p.turn); o.turn = Math.round(p.turn); }
    if (p.kind === 'stalls') { const n = p.n == null ? 4 : p.n; if (!(n >= 1 && n <= 80) || n !== Math.floor(n)) fail('A bank is 1 to 80 stalls, not ' + n); o.n = n; }
    if (p.opt && typeof p.opt === 'object') o.opt = clone(p.opt);
    // an area of the pen's floor (lying bays, a feeding area, a sorting pen): its middle from the pen's middle, and its size, in cm
    if (p.kind === 'wall') { const q = o.opt || {}; if (!num(q.w) || !num(q.l) || Math.max(q.w, q.l) < 30) fail((what || 'The pen') + ': a wall needs its length, w or l in cm'); }
    // anything else that stands in the pen (a straw rack, a scale, a dummy sow, a ramp): its name, its place and its size
    if (p.kind === 'thing') { const q = o.opt || {}; if (!num(q.w) || !num(q.l) || q.w < 5 || q.l < 5) fail((what || 'The pen') + ': a thing needs a size, w and l in cm'); }
    if (p.kind === 'thing' && o.opt.shape != null && THING_SHAPES.indexOf(o.opt.shape) < 0) fail('A thing is a ' + THING_SHAPES.join(', ') + ", not '" + o.opt.shape + "'");
    if (p.kind === 'gate' && o.opt && o.opt.kind != null && GATE_KINDS.indexOf(o.opt.kind) < 0) fail('A gate is ' + GATE_KINDS.join(', ') + ", not '" + o.opt.kind + "'");
    if (p.kind === 'gate' && o.opt && o.opt.hinge != null && ['left', 'right', 'back', 'front'].indexOf(o.opt.hinge) < 0) fail("A gate hinges at its left, right, back or front end");
    if (p.kind === 'stalls' && o.opt && o.opt.rear != null && ['none', 'flap', 'lock'].indexOf(o.opt.rear) < 0) fail("A stall's rear gate is none, flap or lock");
    if (p.kind === 'stalls' && o.opt && o.opt.trough != null && ['long', 'none'].indexOf(o.opt.trough) < 0) fail("The stalls' trough is long, none, or left out for one each");
    if (p.kind === 'feeder' && o.opt && o.opt.exit != null && ['left', 'right', 'ahead'].indexOf(o.opt.exit) < 0) fail("A station's way out is left, right or ahead");
    if (o.opt && o.opt.slant != null && !(num(o.opt.slant) && Math.abs(o.opt.slant) <= 89)) fail('A part is slanted by less than a quarter turn either way, not ' + o.opt.slant + ' degrees');
    // (floor 'out': a corner that is not part of the pen, for a pen that is not a rectangle)
    if (p.kind === 'area' && o.opt && o.opt.floor != null && ['bed', 'slats', 'mesh', 'solid', 'mat', 'out'].indexOf(o.opt.floor) < 0) fail('An area’s floor is bed, slats, mesh, solid, mat or out');
    if (p.kind === 'area') { const q = o.opt || {}; if (!num(q.w) || !num(q.l) || q.w < 40 || q.l < 40) fail((what || 'The pen') + ': an area needs a size, w and l in cm'); }
    return o;
  });
}
const secRef = (d, ref) => byRef(d.sections, ref, 'section');
const zoneRef = (d, ref) => byRef(d.zones, ref, 'zone');
function uniqueId(list, base) { let id = slug(base), k = 2; while (list.some((x) => x.id === id)) { id = slug(base) + '-' + k; k++; } return id; }
function nextCode(d) { let n = 0; d.zones.forEach((z) => { n = Math.max(n, parseInt(String(z.code).replace(/\D/g, ''), 10) || 0); }); return 'Z' + (n + 1); }
// a room name as a series: Farrowing 4 goes on with 5, Nursery N12 with N13, Barn 1-9 with 1-10, Finishing 7a with 7b, Store a with Store b
const seriesOf = (name) => {
  const s = String(name || '').replace(/[\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]/g, (c) => c.normalize('NFKC')), a = /^(.*?)(\d+)([a-z])$/i.exec(s); if (a) return { base: a[1] + a[2], n: a[3].toLowerCase().charCodeAt(0) - 96, letter: true, up: a[3] !== a[3].toLowerCase() };
  const b = /^(.*\S )([a-z])$/i.exec(s); if (b) return { base: b[1], n: b[2].toLowerCase().charCodeAt(0) - 96, letter: true, up: b[2] !== b[2].toLowerCase() };
  const m = /^(.*?)(\d+)$/.exec(s); return m && m[1].trim() ? { base: m[1], n: +m[2] } : { base: (m ? 'Room' : s.trim() || 'Room') + ' ', n: m ? +m[2] : 1 };
};
const seriesName = (q, n) => (q.letter ? (n > 26 ? null : q.base + String.fromCharCode((q.up ? 64 : 96) + n)) : q.base + n);
// the next k names in the series of a room (or of the last room there), free in its section
// rooms in a row beyond a new one, along al (x or z), that make way for it: moved on by just as much as they stand in its box, those
// close behind them too; open ground of more than 4 m takes the push up. Marks them as moved
function pushOn(ctx, rows, box, al, back, gap) {
  const a0 = al + '0', a1 = al + '1', over = rows.filter((e) => overlapBox(e.f, box, 0)); if (!over.length) return;
  const by = back ? box[a0] - gap - Math.max.apply(null, over.map((e) => e.f[a1])) : box[a1] + gap - Math.min.apply(null, over.map((e) => e.f[a0]));
  let end = back ? Math.min.apply(null, over.map((e) => e.f[a0])) : Math.max.apply(null, over.map((e) => e.f[a1]));
  rows.slice().sort((p, q) => (back ? q.f[a1] - p.f[a1] : p.f[a0] - q.f[a0])).forEach((e) => { if (over.indexOf(e) < 0 && (back ? end - e.f[a1] : e.f[a0] - end) > 400 + Math.abs(by)) return; end = back ? Math.min(end, e.f[a0]) : Math.max(end, e.f[a1]); e.r.at[al] += by; ctx.moved.add(e.r.id); });
}
// a new room (box) that stands on another by a metre at most across its row: that one steps aside by just as much, and what it would
// then stand on goes with it. It is not sent along the row to behind the last new room. fixed: the rooms that stay; only: which boxes may go. When there is no
// ground for that, nothing moves
function stepAside(ctx, box, ax, fixed, only) {
  const d = ctx.d, a0 = ax + '0', a1 = ax + '1', al = ax === 'x' ? 'z' : 'x', stay = new Set(fixed.map((r) => r.id)), hit = footprints(d).filter((e) => e.f && !stay.has(e.r.id) && overlapBox(e.f, box, 0));
  hit.forEach((e) => {
    if (only && !only(e.f)) return;
    const up = e.f[a0] + e.f[a1] > box[a0] + box[a1], by = up ? box[a1] - e.f[a0] : box[a0] - e.f[a1], along = Math.min(e.f[al + '1'], box[al + '1']) - Math.max(e.f[al + '0'], box[al + '0']); if (Math.abs(by) > 100 || Math.abs(by) > along) return;
    const go = new Map([[e.r.id, e.r]]); let ok = true;
    for (let more = true; more && ok;) { more = false; const F = footprints(d).filter((q) => q.f); F.forEach((q) => { if (!go.has(q.r.id)) return; const b = Object.assign({}, q.f); b[a0] += by; b[a1] += by; F.forEach((t) => { if (go.has(t.r.id) || !overlapBox(t.f, b, 0) || overlapBox(t.f, q.f, 0)) return; if (stay.has(t.r.id)) ok = false; else { go.set(t.r.id, t.r); more = true; } }); }); }
    if (ok) go.forEach((r, id) => { r.at[ax] += by; ctx.moved.add(id); });
  });
}
// rooms that were moved along and now stand on others take those along too
function takeAlong(ctx, was, fixed) {
  const d = ctx.d, stay = new Set(fixed.map((r) => r.id)), gone = new Map(); d.rooms.forEach((r) => { const w = was.get(r.id); if (w && r.at && (w.x !== r.at.x || w.z !== r.at.z)) gone.set(r.id, { x: r.at.x - w.x, z: r.at.z - w.z }); });
  for (let more = gone.size > 0, k = 0; more && k < 60; k++) { more = false; const F = footprints(d).filter((q) => q.f); F.forEach((q) => { const by = gone.get(q.r.id); if (!by) return; F.forEach((t) => { if (gone.has(t.r.id) || stay.has(t.r.id) || !overlapBox(t.f, q.f, 0)) return; t.r.at.x += by.x; t.r.at.z += by.z; gone.set(t.r.id, by); ctx.moved.add(t.r.id); more = true; }); }); }
}
// a new room (c, not in the farm yet) stays where it was put, in a row along al: what stands there moves on along the row, to the other end with back, and only when that does not
// clear the ground it goes elsewhere. from: where the room before it in the row ends (null: it is the first of its row, and one that is mostly behind it goes back). fix: the rooms that stay
function makePlace(ctx, c, al, back, gap, from, fix) {
  const d = ctx.d, g = roomGeom(c, typesMap(d)), box = { x0: c.at.x, z0: c.at.z, x1: c.at.x + g.fw, z1: c.at.z + g.fl }, ax = al === 'x' ? 'z' : 'x', a0 = al + '0', a1 = al + '1', x0 = ax + '0', x1 = ax + '1', stay = new Set(fix), was = standing(d);
  const row = () => footprints(d).filter((e) => e.f && !stay.has(e.r) && e.f[x1] > box[x0] && e.f[x0] < box[x1]), on = (e) => overlapBox(e.f, box, 0), mid = (f) => f[a0] + f[a1], late = (e) => (back ? mid(e.f) > mid(box) : mid(e.f) < mid(box));
  stepAside(ctx, box, ax, fix);
  // (and one that ends just past where the opposite row begins goes back by that much: the new room faces the one it was copied from)
  if (from == null) stepAside(ctx, box, al, fix, (f) => (back ? f[a1] > box[a1] + 1 : f[a0] < box[a0] - 1));
  for (let k = 0; k < 4 && (!k || row().some(on)); k++) {
    if (from == null) pushOn(ctx, row().filter((e) => late(e) && (on(e) || (back ? e.f[a0] >= box[a1] - 1 : e.f[a1] <= box[a0] + 1))), box, al, !back, gap);
    const p = from == null ? (back ? box[a1] : box[a0]) : from; pushOn(ctx, row().filter((e) => on(e) || (back ? e.f[a1] <= p + 1 && e.f[a0] < box[a1] : e.f[a0] >= p - 1 && e.f[a1] > box[a0])), box, al, back, gap); takeAlong(ctx, was, fix);
  }
  d.rooms.push(c); if (row().some((e) => e.r !== c && on(e))) placeRoom(ctx, c, c.at, 0);
}
const standing = (d) => new Map(d.rooms.filter((r) => r.at).map((r) => [r.id, { x: r.at.x, z: r.at.z }]));
export function nextRoomNames(d, secId, from, k) {
  const rs = d.rooms.filter((r) => r.section === secId), ref = from || rs[rs.length - 1], out = [];
  let q = seriesOf(ref ? ref.name : 'Room'), max = 0; const same = (p) => nameKey(p.base) === nameKey(q.base) && !!p.letter === !!q.letter;
  // (rooms that are in no section count for every section, and all rooms count for one that is in none: two sections may each have a Room 1)
  d.rooms.filter((r) => !secId || !r.section || r.section === secId).forEach((r) => { const p = seriesOf(r.name); if (same(p)) max = Math.max(max, p.n); });
  for (let n = max + 1; out.length < k; n++) { const nm = seriesName(q, n); if (nm) { out.push(nm); continue; } q = { base: q.base.trim() + ' ' }; n = 0; }
  return out;
}
// 'Zone North', and not 'Zone Zone 2'
export const kindName = (word, name) => (String(name).toLowerCase().indexOf(word.toLowerCase()) >= 0 ? '' : word + ' ') + name;
// this code of a section, or one near it that no other section of its zone has
export function freeCode(d, code, zone, but) {
  const has = (c) => d.sections.some((s) => s.id !== but && (s.zone || '') === (zone || '') && String(s.code).toUpperCase() === c); let c = String(code).toUpperCase();
  for (let n = 2; has(c) && n < 100; n++) c = String(code).toUpperCase().slice(0, 3 - String(n).length) + n; return c;
}
// the other one that has this name (kind 'code': this short code) where it is, for the one with this id. In Farrowing, Farrowing Room 3 is said Room 3 on the map: the two are one name there
export function nameTwin(d, kind, id, name) {
  const f = kind === 'code' ? 'code' : 'name'; if (kind === 'code') kind = 'sec'; const L = kind === 'zone' ? d.zones : kind === 'sec' ? d.sections : d.rooms, me = L.find((x) => x.id === id), zn = (x) => (kind === 'sec' ? x.zone || '' : zoneIdOfRoom(d, x)); if (!me) return null;
  const s = kind === 'room' && me.section && d.sections.find((x) => x.id === me.section), pre = s ? nameKey(s.name) + ' ' : '', low = (x) => { const t = nameKey(x); return pre && t.indexOf(pre) === 0 && /^[a-z].*\d[a-z]?$/.test(t.slice(pre.length)) ? t.slice(pre.length) : t; };
  return L.find((x) => x !== me && low(x[f]) === low(name) && (kind === 'zone' || (kind === 'room' && me.section && x.section ? me.section === x.section : zn(me) === zn(x)))) || null;
}
// a name that is typed: no two rooms of one section have the same one, no two sections of one zone (kind 'code': their short codes), no two zones. Capitals do not count, and a room in no section is held
// against all rooms of its zone. Gives what to say, or ''
export function nameTaken(d, kind, id, name) {
  const f = kind === 'code' ? 'code' : 'name', low = nameKey, me = (kind === 'zone' ? d.zones : kind === 'room' ? d.rooms : d.sections).find((x) => x.id === id), q = me && low(me[f]) !== low(name) ? nameTwin(d, kind, id, name) : null; if (!q) return '';
  if (f === 'code') return q.code + ' is already the code of ' + q.name + '. Give this one another code';
  const w = kind === 'zone' ? null : (kind === 'room' && d.sections.find((x) => x.id === q.section)) || d.zones.find((x) => x.id === (kind === 'sec' ? q.zone || '' : zoneIdOfRoom(d, q))); return q.name + ' is already ' + (w ? 'in ' + w.name : 'on the farm') + '. Give this one another name';
}
// 'New section', and 'New section 2' when there is one
const unusedName = (L, nm) => { const has = (t) => L.some((x) => nameKey(x.name) === nameKey(t)); let t = nm, k = 2; while (has(t)) t = nm + ' ' + k++; return t; };
function nextRoomName(d, secId, from) { return nextRoomNames(d, secId, from, 1)[0]; }
// the size a room with four walls needs for all its pens. Too narrow, it gets the walkways nobody typed at their usual width too, not at what was left of them
export function fitSize(r, tm) {
  const sp = (k) => Math.max(...r.outline.map((p) => p[k])) - Math.min(...r.outline.map((p) => p[k])), g = roomGeom(r, tm); let w = g.dW;
  if (w > sp(0) + 0.5) {
    const q = JSON.parse(JSON.stringify(r)), a = q.aisle || {}, au = a.auto || {}; (q.lanes || []).forEach((l) => { if (num(l.gap) && l.gapAuto === l.gap) { delete l.gap; delete l.gapAuto; } });
    ['left', 'right'].forEach((k) => { if (num(a[k]) && au[k] === a[k]) { delete au[k]; if (a.kept && num(a.kept[k])) a[k] = a.kept[k]; else delete a[k]; } }); w = Math.max(w, roomGeom(q, tm).dW);
  }
  return { W: round(Math.max(sp(0), w)), L: round(Math.max(sp(1), g.dL)), wide: w > g.dW + 0.5 };
}
function nextNum(d, secId) { let n = 0; d.rooms.forEach((r) => { if (r.section === secId) n = Math.max(n, r.num || 0); }); return n + 1; }

// two neighbouring runs of one type are one run; the same type further along the lane stays its own run
// (a run that starts a walkway after the one before it, or is mirrored where the one before is not, stays its own run)
const joinable = (p, u) => !!p && p.type === u.type && !(num(u.gap) && u.gap >= WALK) && (p.pattern || '') === (u.pattern || '') && (!u.pattern || ((p.phase || 0) + p.n) % 2 === (u.phase || 0));
// (cross: the number of the walkway across that this one is a piece of. It belongs to the walkway, as its width does, and goes with it)
function crossAt(u, c) { if (c && u.gap >= WALK) u.cross = c; else delete u.cross; return u; }
// (at: a pen of the lane, counted from 0. Gives the group it is in afterwards: a group that joins the one before it has that one's place)
function mergeRuns(l, at) { const out = []; l.runs.forEach((u) => { const p = out[out.length - 1]; if (joinable(p, u)) p.n += u.n; else out.push(u); }); l.runs = out; let k = 0; while (k < out.length - 1 && penStart(l, k + 1) <= at) k++; return k; }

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
  return ends.map((e, i) => { const o = { at: endAt(e.at), runs: normRuns(d, e.runs || (e.type ? [{ type: e.type, n: e.n }] : null), 'Row ' + letter(i)) }; if (e.name) o.name = nameVal(e.name); if (e.gap != null) o.gap = gapVal(e.gap); rowLook(e, o); return o; });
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
  if (num(l.start) && l.start > 0) o.start = round(l.start);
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
  let nm = name || unusedName(d.sections, 'New section');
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
  if (!code && !(os && cd === os.code)) cd = freeCode(d, cd, zone);
  const sec = { id: uniqueId(d.sections, nm), name: nm, code: cd, zone: zone || null };
  d.sections.push(sec);
  sorted.forEach((r, i) => { r.section = sec.id; delete r.zone; r.num = i + 1; });
  oldIds.forEach((id) => { const s = d.sections.find((x) => x.id === id); if (s && s !== sec && !d.rooms.some((r) => r.section === id)) d.sections.splice(d.sections.indexOf(s), 1); });
  return sec;
}

const storeWall = (room, wi) => (room.outline && room.outline.length ? wi : WALL_NAMES[wi % 4]);
// (the main door of a room whose doors nobody has written down yet is still the one that steps aside by itself)
const storeDoor = (room, x) => { const o = { wall: storeWall(room, x.wall), offset: round(x.offset), main: x.main }; if (x.id) o.id = x.id; if (x.to) o.to = x.to; if (x.auto || (x.main && !(Array.isArray(room.doors) && room.doors.length) && !(room.door && num(room.door.offset)))) o.auto = true; if (num(x.set)) o.w = x.set; else if (num(x.lim)) o.lim = x.lim; if (x.main && x.far != null && (x.side === 'left' || x.side === 'right')) o.far = x.far; return o; };
function doorRef(g, ref) {
  if (ref === 'main') return g.doors.findIndex((x) => x.main);
  if (!num(ref) || ref < 0 || ref >= g.doors.length) fail('No door ' + (ref == null ? '' : "'" + ref + "'") + ' in that room');
  return ref;
}
// every room of a zone: the rooms of its sections, and the ones standing in it without a section
const roomsInZone = (d, zid) => d.rooms.filter((r) => (r.section ? (d.sections.find((s) => s.id === r.section) || {}).zone === zid : r.zone === zid));
// the rooms in no zone that go along with one: they stand on its ground for the better part, or wall to wall with its rooms and with no other zone's
export function roomsOnZone(d, zid) {
  const B = boxesOf(d), h = B.zone[zid] && B.zone[zid].hull, own = roomsInZone(d, zid), go = own.slice(); if (!h || !own.length) return [];
  const free = d.rooms.filter((r) => r.at && !r.section && !r.zone && B.fps[r.id]), ov = (a, b, k) => Math.min(a[k + '1'], b[k + '1']) - Math.max(a[k + '0'], b[k + '0']), by = (a, b) => { const x = ov(a, b, 'x'), z = ov(a, b, 'z'); return Math.min(x, z) > -20 && Math.max(x, z) > 100; };
  const other = d.rooms.filter((r) => r.at && B.fps[r.id] && own.indexOf(r) < 0 && free.indexOf(r) < 0);
  for (let more = true; more;) { more = false; free.forEach((r) => { if (go.indexOf(r) >= 0) return; const f = B.fps[r.id], on = Math.max(0, ov(f, h, 'x')) * Math.max(0, ov(f, h, 'z')) / ((f.x1 - f.x0) * (f.z1 - f.z0)); if (on >= 0.4 || (go.some((q) => by(f, B.fps[q.id])) && !other.some((q) => by(f, B.fps[q.id])))) { go.push(r); more = true; } }); }
  return go.slice(own.length);
}
const nameIn = (x) => (x ? x.name || 'other rooms' : '');
// what is in the way of a zone (z) that is moved with its rooms, on: the ones that go along in no zone; or of a section (s), in the zone it is in: its name, or ''
const zoneHit = (d, z, on) => { const rest = d.rooms.filter((r) => on.indexOf(r) < 0 && zoneIdOfRoom(d, r) !== z.id); return (B) => {
  const q = on.length && rest.find((x) => B.fps[x.id] && on.some((r) => hitBox(B.fps[r.id], B.fps[x.id]))); if (q) return nameIn(q); const mine = B.zone[z.id] && B.zone[z.id].hull;
  return nameIn(d.zones.find((x) => x.id !== z.id && B.zone[x.id] && hitBox(mine, B.zone[x.id].hull)) || d.sections.find((s) => !s.zone && hitBox(mine, B.sec[s.id].hull)) || rest.find((r) => !r.section && !r.zone && B.fps[r.id] && hitBox(mine, B.fps[r.id]))); }; };
const secHit = (d, s, z) => (B) => {
  const mine = B.sec[s.id].hull, mz = z && B.zone[z] ? B.zone[z].hull : null;
  return nameIn(d.sections.find((x) => x.id !== s.id && hitBox(mine, B.sec[x.id].hull)) || d.rooms.find((r) => !r.section && B.fps[r.id] && hitBox(mine, B.fps[r.id])) || (mz && d.zones.find((x) => x.id !== z && B.zone[x.id] && hitBox(mz, B.zone[x.id].hull))));
};
// the same while it is being dragged: a zone or a section dx, dz further on (cm; zone: the zone a section would come into; gm: as for boxesOf, one object for the whole drag)
export function groupHit(doc, kind, id, dx, dz, zone, gm) {
  const d = clone({ types: doc.types, zones: doc.zones, sections: doc.sections, rooms: doc.rooms }), q = (kind === 'zone' ? d.zones : d.sections).find((x) => x.id === id); if (!q) return '';
  meetsNoMore(d, q); if (kind !== 'zone' && zone) q.zone = zone; const own = kind === 'zone' ? roomsInZone(d, id) : d.rooms.filter((r) => r.section === id);
  const on = kind === 'zone' ? roomsOnZone(d, id) : [], hit = kind === 'zone' ? zoneHit(d, q, on) : secHit(d, q, q.zone || '');
  own.concat(on, kind === 'zone' ? d.sections.filter((s) => s.zone === id) : [], [q]).forEach((x) => { if (x.at) x.at = { x: x.at.x + dx, z: x.at.z + dz }; }); return hit(boxesOf(d, gm));
}
// a step that could not be done leaves the sections and the zones as they were, their marks too
const backOn = (d, fn) => { const L = d.zones.concat(d.sections).map((x) => [x, Object.assign({}, x)]); try { fn(); } catch (e) { L.forEach(([x, w]) => { Object.keys(x).forEach((k) => { delete x[k]; }); Object.assign(x, w); }); throw e; } };
// move whole rooms; they never end up on other rooms or other patches: the nearest clear spot is taken and the change says so, and names what was in the way
function moveGroup(ctx, d, rooms, dx, dz, what, clash) {
  const base = rooms.map((r) => ({ x: r.at.x, z: r.at.z }));
  const at = (sx, sz) => rooms.forEach((r, i) => { r.at = { x: base[i].x + dx + sx, z: base[i].z + dz + sz }; });
  let hit = null, n = 0, no = ''; const gm = {};
  for (const o of offsets()) {
    if (n++ > 4500) break;
    at(o[0], o[1]);
    const c = clash(boxesOf(d, gm)); no = no || c; if (!c) { hit = o; break; }
  }
  if (!hit) { rooms.forEach((r, i) => { r.at = { x: base[i].x, z: base[i].z }; }); fail('There is no clear ground for ' + what + ' there'); }
  if (hit[0] || hit[1]) { const m = Math.round(Math.hypot(hit[0], hit[1]) / 10) / 10; ctx.changes.push(what + ' landed ' + m + ' m from where you dropped it, to stay clear of ' + no); }
  rooms.forEach((r) => ctx.moved.add(r.id));
}
const hitBox = (a, b) => !!a && !!b && overlapBox(a, b, 0);
const centreOf = (h) => ({ x: round((h.x0 + h.x1) / 2), z: round((h.z0 + h.z1) / 2) });

// a pen type's wall height in cm (the stall's own height for a stall)
const wallHOf = (v) => { if (!num(v) || v < 30 || v > 250) fail('A wall is 30 to 250 cm high, not ' + v); return round(v); };
// a pen's floor: all slats, slats over a part of it (where, how deep), solid, bedded, or a raised deck
const floorOf = (v) => {
  if (!v || ['slats', 'part', 'mesh', 'solid', 'bed', 'raised'].indexOf(v.kind) < 0) fail("A floor is slats, part, mesh, solid, bed or raised");
  if (v.kind !== 'part') return { kind: v.kind };
  const at = v.at || 'back'; if (['back', 'front', 'ends', 'middle', 'left', 'right'].indexOf(at) < 0) fail("The slats lie at the back, the front, both ends, the middle, the left or the right, not '" + at + "'");
  if (v.d != null && !(num(v.d) && v.d >= 20 && v.d <= 3000)) fail('The slats are 0.2 to 30 m deep');
  return v.d != null ? { kind: 'part', at: at, d: round(v.d) } : { kind: 'part', at: at };
};
// the walls round a pen, a kind for each side: bars, solid or open (none)
const wallsOf = (v) => { const o = {}; ['front', 'back', 'left', 'right'].forEach((k) => { const q = (v || {})[k]; if (['bars', 'solid', 'open'].indexOf(q) < 0) fail('Each side of a pen is bars, solid or open, not ' + q); o[k] = q; }); return o; };
// a pair type: two pens built together, the second the mirror of the first, so the wall between them carries the shared parts.
// s is the sign of (pen 1's right-hand side) . (the way the lane counts): when it is negative the first pen is the mirrored one
const pairMirror = (j, s) => (s < 0 ? j % 2 === 0 : j % 2 === 1);
// pens in pairs of a type whose feeder (or drinker) stands on one side wall ('share'): pen 1 and 2 have it between them, whichever way the
// lane faces, so a lane turned round or copied across the walkway still starts with a whole pair. Without it the first pen is as it was built
const patMirror = (ru, j, s) => { const k = j + (ru.phase || 0); return ru.share ? pairMirror(k, ru.share === 'left' ? -s : s) : k % 2 === 1; };
const shareOf = (t, o) => { if (o.share !== undefined) { if (o.share === 'left' || o.share === 'right') t.share = o.share; else delete t.share; } };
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
    if (d.types.some((t) => t.id === id || (!t.hidden && !o.hidden && nameKey(t.name) === nameKey(o.name)))) fail("Pen type '" + String(o.name).trim() + "' already exists");
    const nt = { id: id, name: String(o.name).trim(), uses: uses.slice(), perPen: perPen, w: o.w, l: o.l, color: o.color != null ? o.color : d.types.length % 8 };
    if (o.preset) nt.preset = o.preset;
    if (o.mine) nt.mine = true;
    if (o.hidden) nt.hidden = true;
    // a space in a lane that is no pen (a store, a wash area, an office): it takes its place, has a name and no number, and holds no pigs
    if (o.space) { nt.space = true; nt.hidden = true; }
    if (o.spec) nt.spec = clone(o.spec);
    if (o.base) nt.base = o.base;
    if (o.wallH != null) nt.wallH = wallHOf(o.wallH);
    if (o.floor) nt.floor = floorOf(o.floor);
    if (o.walls) nt.walls = wallsOf(o.walls);
    if (o.pair) nt.pair = true; shareOf(nt, o);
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
    if (o.floor) t.floor = floorOf(o.floor);
    if (o.walls) t.walls = wallsOf(o.walls);
    if (o.pair !== undefined) { if (o.pair) t.pair = true; else delete t.pair; } shareOf(t, o);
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
    if (o.hidden) nt.hidden = true; else { nt.mine = true; if (d.types.some((x) => !x.hidden && nameKey(x.name) === nameKey(nt.name))) fail("Pen type '" + nt.name + "' already exists"); }
    nt.id = o.id || uniqueId(d.types, nt.name + (o.hidden ? ' copy' : ''));
    if (d.types.some((x) => x.id === nt.id)) fail("Pen type id '" + nt.id + "' is taken");
    if (o.w > 0) nt.w = o.w;
    if (o.l > 0) nt.l = o.l;
    if (o.wallH != null) nt.wallH = wallHOf(o.wallH);
    if (o.floor) nt.floor = floorOf(o.floor);
    if (o.walls) nt.walls = wallsOf(o.walls);
    if (o.pair !== undefined) { if (o.pair) nt.pair = true; else delete nt.pair; } shareOf(nt, o);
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
  // the pens of one run get their own size. A type of that name and make in that size is used again; else a hidden copy is made
  // (or, when this run is the only one that has the copy, the copy itself changes)
  set_pen_size(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], k = o.run || 0, ru = (row.runs || [])[k], nm = nameAt(r, i);
    if (!ru) fail('Run ' + (k + 1) + ' not found in lane ' + nm);
    const t = typeRef(d, ru.type), w = round(Number(o.w != null ? o.w : t.w)), l = round(Number(o.l != null ? o.l : t.l));
    if (!(w >= 40 && w <= 6000 && l >= 40 && l <= 6000)) fail('A pen is from 0.4 to 60 m each way');
    const name = o.name != null ? String(o.name).trim() : t.name; if (!name) fail('It needs a name');
    const sig = (x) => JSON.stringify([x.name, x.parts ? 0 : x.base || x.preset || x.id, x.parts || 0, x.uses, x.uses.map((u) => (x.perPen || {})[u]), x.wallH || 0, !!x.pair, x.floor || 0, x.walls || 0]);
    const uses = (id) => d.rooms.reduce((a, q) => a + rowsOf(q).reduce((b, x) => b + (x.runs || []).filter((u) => u.type === id).length, 0) + (q.pens || []).filter((p) => p.type === id).length, 0);
    const u0 = (t.uses || [])[0], pigs = o.per > 0 && u0 && o.per !== (t.perPen || {})[u0];
    let id = t.id;
    if (w !== t.w || l !== t.l || name !== t.name || pigs) {
      const want = sig(Object.assign({}, t, { name: name }, o.parts ? { parts: normParts(o.parts, 'The pen') } : {}, o.per > 0 ? { perPen: Object.assign({}, t.perPen, { [t.uses[0]]: o.per }) } : {}));
      const same = d.types.find((x) => x.id !== t.id && x.w === w && x.l === l && sig(x) === want);
      if (same) id = same.id;
      else if (t.hidden && uses(t.id) === 1) { t.w = w; t.l = l; t.name = name; if (o.parts) t.parts = normParts(o.parts, 'The pen'); if (o.per > 0) t.perPen[t.uses[0]] = o.per; d.rooms.forEach((q) => { if (rowsOf(q).some((x) => (x.runs || []).some((u) => u.type === t.id))) ctx.rebuild.add(q.id); }); }
      else { OPS.copy_pen_type(ctx, { type: t.id, hidden: true, name: name, w: w, l: l, parts: o.parts || undefined, perPen: o.per > 0 ? Object.assign({}, t.perPen, { [t.uses[0]]: o.per }) : undefined }); id = ctx.info.type; ctx.changes.pop(); }
    }
    ru.type = id;
    ctx.info = { lane: i, name: nm, run: mergeRuns(row, penStart(row, k)), type: id };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nm + ': ' + (t.space ? name : 'pens') + ' of ' + w / 100 + ' × ' + l / 100 + ' m' + (pigs ? ' for ' + o.per + (o.per === 1 ? ' pig' : ' pigs') : ''));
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
    if (o.size) z.size = groundVal(o.size);
    d.zones.push(z);
    ctx.changes.push(kindName('Zone', o.name) + ' added');
  },
  add_section(ctx, o) {
    const d = ctx.d;
    if (!o.name) fail('A section needs a name');
    const z = o.zone ? zoneRef(d, o.zone) : null;
    const sc = { id: o.id || uniqueId(d.sections, o.name), name: o.name, code: o.code || freeCode(d, suggestCode(o.name), z && z.id), zone: z ? z.id : null };
    if (o.at) { if (!num(o.at.x) || !num(o.at.z)) fail('at needs x and z in cm'); sc.at = { x: round(o.at.x), z: round(o.at.z) }; }
    if (o.size) sc.size = groundVal(o.size);
    d.sections.push(sc);
    ctx.changes.push(kindName('Section', o.name) + ' added');
  },
  add_room(ctx, o) {
    const d = ctx.d;
    const sec = o.section ? secRef(d, o.section) : null;
    const z = !sec && o.zone ? zoneRef(d, o.zone) : null;
    const name = o.name && String(o.name).trim() ? String(o.name).trim() : (sec ? nextRoomName(d, sec.id) : 'Room 1');
    if (d.rooms.some((r) => nameKey(r.name) === nameKey(name))) fail("Room '" + name + "' already exists");
    const r = { id: o.id || uniqueId(d.rooms, name), name: name, section: sec ? sec.id : '', num: o.num || (sec ? nextNum(d, sec.id) : 1 + d.rooms.filter((x) => !x.section && (x.zone || '') === (z ? z.id : '')).reduce((a, x) => Math.max(a, x.num || 1), 0)), at: null, rot: 0, aLeft: o.aLeft !== false, lanes: [] };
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
    if (o.at === 'auto') { d.rooms.push(r); ctx.rebuild.add(r.id); ctx.changes.push(kindName('Room', name) + ' added'); return; }
    if (o.at) { if (!num(o.at.x) || !num(o.at.z)) fail('at needs x and z in cm'); at = o.at; } else if (o.near) {
      const ref = roomRef(d, o.near.room), side = sideOf(o.near.side || 'east'), g = sizeFor(d, r);
      at = beside(fpOf(ref, sizeFor(d, ref)), g.fw, g.fl, side, num(o.near.gap) ? o.near.gap : 260);
    } else at = defaultAt(d, sec);
    d.rooms.push(r);
    placeRoom(ctx, r, at, 0);
    ctx.rebuild.add(r.id);
    ctx.changes.push(kindName('Room', name) + ' added');
  },
  set_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (o.aLeft != null) r.aLeft = !!o.aLeft;
    if (o.aisle !== undefined) { if (o.aisle === null) delete r.aisle; else r.aisle = o.aisle; }
    if (o.name) r.name = o.name;
    if (o.num != null) r.num = o.num;
    if (o.base !== undefined) { if (o.base === null) delete r.base; else r.base = { w: num(o.base.w) ? round(o.base.w) : 0, l: round(o.base.l) }; }
    if (o.section !== undefined) { const s = o.section ? secRef(d, o.section) : null; if (!s) r.section = ''; else if (r.section !== s.id) { r.section = s.id; delete r.zone; r.num = nextNum(d, s.id); } }
    // into a zone (out of a section that is not in it), or with '' out of the one it is in
    if (o.zone !== undefined) { const z = o.zone ? zoneRef(d, o.zone) : null, s = d.sections.find((x) => x.id === r.section); if (!z || !s || s.zone !== z.id) { if (s) r.section = ''; if (z) r.zone = z.id; else delete r.zone; } ctx.site = true; }
    ctx.rebuild.add(r.id);
    ctx.changes.push(kindName('Room', r.name) + ' changed');
  },
  // the whole room turned on the spot, a quarter at a time (clockwise): its doors, lanes and devices turn with it. Rooms in the way move over
  turn_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), tm = typesMap(d), by = o.by == null ? 90 : o.by;
    if (!num(by) || by % 90) fail('A room turns by quarters: 90, 180 or 270');
    if (!r.at) fail(r.name + ' has no place on the farm yet');
    const f0 = fpOf(r, roomGeom(r, tm)), was = r.rot || 0, wat = { x: r.at.x, z: r.at.z };
    // (the rooms that moved over for it before come back first: turned there and back, a row stands as it stood)
    // (half round it stands on the same ground: nothing it pushed away has a place to come back to)
    const B = by % 180 ? bringBack(d, r, f0) : null;
    r.rot = (((Math.round((was + by) / 90)) % 4) + 4) % 4 * 90;
    const g = roomGeom(r, tm);
    // (half a centimetre goes up on one turn and down on the next: turned all the way round it stands where it stood)
    const mid = (v) => (r.rot % 180 ? Math.floor(v + 0.5) : Math.ceil(v - 0.5)) + 0; r.at = { x: mid((f0.x0 + f0.x1 - g.fw) / 2), z: mid((f0.z0 + f0.z1 - g.fl) / 2) };
    const way = roomClash(d, r) ? makeWay(d, r) : null; let pushed = null;
    const bad = roomClash(d, r); if (!way) pushed = pushAside(d, r, B ? B.f : f0, []); if (bad && !pushed) { r.rot = was; r.at = wat; if (B) B.undo(); fail('No space to turn ' + r.name + ' here'); }
    // (turned back to where it was, everything stands as it stood)
    const shut = B && !pushed ? null : doorShut(d, r), more = shut && pushAside(d, r, fpOf(r, g), [], false, shut); if (more) pushed = [...new Set((pushed || []).concat(more))];
    ctx.rebuild.add(r.id); ctx.moved.add(r.id);
    ctx.changes.push(r.name + ' turned');
    if (way) ctx.changes.push(way);
    if (pushed) ctx.changes.push(pushedSay(pushed));
  },
  // an empty room gets its main door on another side (to: 0 the lower side of the farm, 1 the right, 2 the upper, 3 the left) and its walls stay
  // where they are. Its lanes will run away from that door, or, when the door is in the long wall of a room on its left or right, along that wall
  face_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), tm = typesMap(d), k = ((Math.round(o.to) % 4) + 4) % 4;
    if (!num(o.to)) fail('to is 0 (down), 1 (right), 2 (up) or 3 (left)');
    if (!r.at) fail(r.name + ' has no place on the farm yet');
    if ((r.lanes || []).length || (r.ends || []).length || (r.pens || []).length || (r.pillars || []).length || (r.outline && r.outline.length && r.outline.length !== 4)) fail(r.name + ' is not empty: turn it instead');
    const g = roomGeom(r, tm), f0 = fpOf(r, g), side = quarter(r) % 2, X = side ? g.L : g.W, Z = side ? g.W : g.L, turn = k % 2 === 0 || X >= Z;
    const rot = turn ? k * 90 : 0, q = (rot / 90) % 2, W = q ? Z : X, L = q ? X : Z;
    r.rot = rot; delete r.door; delete r.doors;
    if (r.outline && r.outline.length) r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; else r.base = { w: W, l: L };
    r.at = { x: round(f0.x0), z: round(f0.z0) };
    // (in the long wall it stands before the first pens)
    if (!turn) { const off = Math.min(L / 2, 95); OPS.move_door(ctx, { room: r.id, door: 'main', wall: k === 1 ? 'right' : 'left', offset: k === 1 ? off : L - off }); }
    ctx.rebuild.add(r.id); ctx.moved.add(r.id);
    ctx.changes.push('The main door of ' + r.name + ' is on another side');
  },
  // a room takes the place of another one, which takes its place (with), or goes in beside another one in its row (by, after). It stands with its main door on
  // the front line of the place it takes and faces the way that place does; a row keeps its gaps, and the rooms behind move along as far as they must
  seat_room(ctx, o) {
    const d = ctx.d, a = roomRef(d, o.room), b = roomRef(d, o.with || o.by), tm = typesMap(d); if (a === b || !a.at || !b.at) fail('A room goes to the place of another room on the farm');
    const keep = d.rooms.map((r) => [r, r.at && { x: r.at.x, z: r.at.z }, r.rot]), was = standing(d), fpt = (r) => fpOf(r, roomGeom(r, tm)), had = new Set(d.rooms.filter((r) => r.at && roomClash(d, r)).map((r) => r.id));
    const face = (r) => { const s = doorSites(d, [r.id]).filter((x) => x.room === r.id), m = s.find((x) => x.main) || s[0]; return !m ? quarter(r) : Math.abs(m.nx) > 0.5 ? (m.nx > 0 ? 1 : 3) : m.nz > 0 ? 0 : 2; };
    const A = (k) => (k % 2 ? 'z' : 'x'), C = (k) => (k % 2 ? 'x' : 'z'), front = (f, k) => f[C(k) + (k < 2 ? '1' : '0')];
    // the rooms that stand in one row with r, side by side along the wall its door is in, less than 4 m apart
    const row = (r, k) => {
      const lo = A(k) + '0', hi = A(k) + '1', c = C(k), F = d.rooms.filter((q) => q.at).map((q) => ({ r: q, f: fpt(q) })), out = [F.find((e) => e.r === r)];
      const on = (p, q) => Math.min(p[c + '1'], q[c + '1']) - Math.max(p[c + '0'], q[c + '0']) > 0.5 * Math.min(p[c + '1'] - p[c + '0'], q[c + '1'] - q[c + '0']), next = (l, up) => F.filter((e) => { const g = up ? e.f[lo] - l[hi] : l[lo] - e.f[hi]; return out.indexOf(e) < 0 && on(e.f, l) && g > -5 && g < 400; }).sort((p, q) => (up ? p.f[lo] - q.f[lo] : q.f[hi] - p.f[hi]))[0];
      for (let n; (n = next(out[out.length - 1].f, true));) out.push(n); for (let n; (n = next(out[0].f, false));) out.unshift(n); return out;
    };
    // r with its low side at p along the row and its door wall on the line v, facing k
    const put = (r, k, p, v) => { const g = roomGeom(r, tm), c = C(k); r.at = { x: 0, z: 0 }; r.at[A(k)] = round(p); r.at[c] = round(k < 2 ? v - (c === 'x' ? g.fw : g.fl) : v); ctx.moved.add(r.id); ctx.rebuild.add(r.id); };
    const wide = (r, k) => { const g = roomGeom(r, tm); return k % 2 ? g.fl : g.fw; }, turn = (r, by) => { if (by % 4) r.rot = ((quarter(r) + by + 8) % 4) * 90; };
    const ka = face(a), kb = face(b), R = row(b, kb), lo = A(kb) + '0', hi = A(kb) + '1', j = R.findIndex((e) => e.r === b), i = R.findIndex((e) => e.r === a);
    if (i >= 0) {
      const L = R.map((e) => e.r), gaps = R.map((e, n) => (R[n + 1] ? R[n + 1].f[lo] - e.f[hi] : 0));
      if (o.with) { L[i] = b; L[j] = a; } else { L.splice(i, 1); L.splice(L.indexOf(b) + (o.after ? 1 : 0), 0, a); }
      const ch = L.map((r, n) => (r !== R[n].r ? n : -1)).filter((n) => n >= 0); if (!ch.length) { ctx.info = { same: true }; return; }
      if (ka !== kb) { turn(a, kb - ka); if (o.with) turn(b, ka - kb); }
      let p = R[ch[0]].f[lo]; for (let n = ch[0]; n <= ch[ch.length - 1]; n++) { put(L[n], kb, p, front(R[n].f, kb)); p += wide(L[n], kb) + gaps[n]; }
    } else {
      const Q = o.with ? row(a, ka) : null; turn(a, kb - ka); if (o.with) turn(b, ka - kb);
      // r on the place of the n-th of a row: those behind it move on when it is wider
      const take = (r, L, n, k) => { const l0 = A(k) + '0', l1 = A(k) + '1', e = L[n], w = wide(r, k), more = w - (e.f[l1] - e.f[l0]); put(r, k, more < 0 && !L[n - 1] && L[n + 1] ? e.f[l1] - w : e.f[l0], front(e.f, k)); if (more > 0) L.slice(n + 1).forEach((q) => { q.r.at[A(k)] += round(more); ctx.moved.add(q.r.id); }); };
      if (o.with) { take(a, R, j, kb); take(b, Q, Q.findIndex((e) => e.r === a), ka); } else {
        const gs = R.slice(1).map((e, n) => Math.max(0, e.f[lo] - R[n].f[hi])), g = gs.length ? Math.min.apply(null, gs) : 0, w = wide(a, kb), prev = o.after ? R[j] : R[j - 1], next = o.after ? R[j + 1] : R[j], p = prev ? prev.f[hi] + g : next.f[lo] - g - w;
        put(a, kb, p, front(R[j].f, kb)); const by = next ? p + w + g - next.f[lo] : 0; if (by > 0) R.slice(R.indexOf(next)).forEach((e) => { e.r.at[A(kb)] += round(by); ctx.moved.add(e.r.id); });
      }
      was.set(a.id, a.at); if (o.with) was.set(b.id, b.at); takeAlong(ctx, was, o.with ? [a, b] : [a]);
    }
    if (d.rooms.some((r) => r.at && !had.has(r.id) && roomClash(d, r))) { keep.forEach((q) => { if (q[1]) q[0].at = q[1]; if (q[2] == null) delete q[0].rot; else q[0].rot = q[2]; }); fail(o.with ? a.name + ' and ' + b.name + ' do not fit in each other\'s place' : 'There is no room for ' + a.name + ' beside ' + b.name); }
    // it belongs where it stands now
    if ((a.section || '') !== (b.section || '') || (a.zone || '') !== (b.zone || '')) {
      const pa = [a.section, a.zone, a.num], pb = [b.section, b.zone, b.num], set = (r, p) => { r.section = p[0] || ''; if (p[1]) r.zone = p[1]; else delete r.zone; r.num = p[2]; }; set(a, pb); if (o.with) set(b, pa); else if (a.section) { a.num = null; a.num = nextNum(d, a.section); } ctx.site = true;
    }
    ctx.changes.push(o.with ? a.name + ' and ' + b.name + ' have changed places' : a.name + ' stands beside ' + b.name + ' now');
  },
  // the rows run the other way, along the room or across it: walls, doors and what hangs on them stay where they are on the farm, and the lanes start at the
  // wall the main door is nearest to. A lane that was full is full again, one that was not keeps its pens as far as they fit
  turn_rows(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), tm = typesMap(d), was = JSON.stringify(r); if (!r.at) fail(r.name + ' has no place on the farm yet');
    if ((r.ends || []).length || (r.pens || []).length || (r.pillars || []).length || (r.outline && r.outline.length && r.outline.length !== 4)) fail('The rows of ' + r.name + ' cannot be turned: ' + ((r.pillars || []).length ? 'it has pillars' : (r.ends || []).length || (r.pens || []).length ? 'it has pens across it too' : 'its walls have corners of their own'));
    // (a room with a set size turns by its walls, also when a pen stands out past one of them)
    const g = roomGeom(r, tm), set = !roomOpen(r), W = set ? Math.max(...r.outline.map((p) => p[0])) : g.W, L = set ? Math.max(...r.outline.map((p) => p[1])) : g.L, f0 = wallBox(r, g), WALLS = ['front', 'right', 'back', 'left'], drs = g.doors.map((x) => storeDoor(r, x)), md = drs.find((x) => x.main) || drs[0];
    const mw = md && (num(md.wall) ? WALLS[md.wall] : md.wall), u0 = !md ? 0 : mw === 'front' ? md.offset : mw === 'back' ? W - md.offset : mw === 'right' ? W : 0, q = W - u0 <= u0 ? 1 : 3; // (the wall on the right becomes the front one, or the wall on the left)
    const wall = (n) => (num(n) ? (n + 4 - q) % 4 : WALLS.indexOf(n) < 0 ? n : WALLS[(WALLS.indexOf(n) + 4 - q) % 4]), free = g.lanes.map((l, i) => { const s = g.v0 + (l.voff || 0), z = l.runs[l.runs.length - 1]; return z && !z.space ? L - g.BACK - (s + z.off + (z.span != null ? z.span : z.n * z.w)) < z.w : false; });
    r.rot = ((quarter(r) + q) % 4) * 90; delete r.door; r.doors = drs.map((x) => Object.assign({}, x, { wall: wall(x.wall) }));
    if (r.outline && r.outline.length) { r.outline = [[0, 0], [L, 0], [L, W], [0, W]]; if (r.base) r.base = { w: r.base.l, l: r.base.w }; } else r.base = { w: L, l: W };
    if (r.aisle && typeof r.aisle === 'object') { r.aisle = Object.assign({}, r.aisle); delete r.aisle.front; delete r.aisle.back; }
    (r.devices || []).forEach((x) => { if (typeof x.wall === 'string') x.wall = wall(x.wall); else if (num(x.wall)) x.wall = (x.wall + 4 - q) % 4; if (num(x.u) && num(x.v)) { const u = x.u, v = x.v; x.u = round(q === 1 ? v : L - v); x.v = round(q === 1 ? W - u : u); } });
    // as many pens as the new length takes, from the last group of the lane on
    r.lanes.forEach((ln, i) => { for (let k = 0; k < 40; k++) {
      const g2 = roomGeom(r, tm), l = g2.lanes[i], z = l && l.runs[l.runs.length - 1], run = z && ln.runs[ln.runs.length - 1]; if (!z || z.space) return;
      const n = Math.floor((W - g2.BACK - (g2.v0 + (l.voff || 0) + z.off)) / z.w + 0.001); if (n < 1 && ln.runs.length > 1) { ln.runs.pop(); continue; } run.n = Math.max(1, free[i] ? n : Math.min(run.n, n)); return;
    } });
    const g3 = roomGeom(r, tm); r.at = { x: round(f0.x0), z: round(f0.z0) };
    if (g3.W > L + 1 || g3.L > W + 1) { Object.keys(r).forEach((k) => delete r[k]); Object.assign(r, JSON.parse(was)); const far = g3.lanes.slice().sort((a, b) => (b.voff || 0) + b.len - (a.voff || 0) - a.len)[0]; fail(g3.L > W + 1 ? 'Lane ' + far.name + ' is too long to run the other way' : g3.lanes.length < 2 ? 'Lane ' + far.name + ' is too deep to run the other way' : 'The lanes of ' + r.name + ' do not fit side by side the other way'); }
    ctx.rebuild.add(r.id); ctx.moved.add(r.id); ctx.changes.push('The rows of ' + r.name + ' run the other way');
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
    if (o.name) ln.name = newName(d, r, o);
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
        if (nm !== was && !freeUp(d, r, nm, was)) fail('Lane ' + nm + ' is already in ' + r.name + '. Give this one another name');
        row.name = nm;
      }
      const now = rowNames(r);
      // pens keep their devices: a feed line or camera that served C3 serves the same pen under its new name
      if (now[i] !== was) {
        followNames(r, names, now);
        said.push((i < (r.lanes || []).length ? 'Lane ' : 'Row ') + was + ' is now ' + now[i] + ' · pens ' + now[i] + '1, ' + now[i] + '2…' + renameNote(names.map((x, k) => (spaceRow(d, rows[k]) ? now[k] : x)), now, i, 0));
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
    if (o.w === null) {
      // (pens that stood out past a wall get their floor now: the rooms next to it make way for that, or it keeps the size it had)
      // (a strip that is only there because the walls stood further out goes with them)
      const line = r.outline, strips = () => ['left', 'right', 'front', 'back'].forEach((k) => { const a = room0(r.aisle), v = a[k], b = a.pulled && a.pulled[k]; if (b && a.kept && a.kept[k] === v) { /* (its wall was pulled by hand: the walkway is again what it was before) */ if (b[0] == null) delete a[k]; else a[k] = b[0]; [['auto', b[1] ? b[0] : null], ['kept', b[2]], ['pulled', null]].forEach((q) => { a[q[0]] = Object.assign({}, a[q[0]]); if (q[1] == null) delete a[q[0]][k]; else a[q[0]][k] = q[1]; if (!Object.keys(a[q[0]]).length) delete a[q[0]]; }); if (Object.keys(a).length) r.aisle = a; else delete r.aisle; return; } if (!a.auto || !num(v) || a.auto[k] !== v) return; delete a[k]; if (a.kept && num(a.kept[k])) a[k] = a.kept[k]; if (aisleOf({ aisle: a, aLeft: r.aLeft })[k] >= v) return; a.auto = Object.assign({}, a.auto); delete a.auto[k]; if (!Object.keys(a.auto).length) delete a.auto; if (Object.keys(a).length) r.aisle = a; else delete r.aisle; });
      const set = () => { if (line && line.length > 4) newLine(d, r, null); if (r.tight) { (r.ends || []).forEach((e) => { delete e.off; }); delete r.tight; } standHold(d, r, () => { delete r.outline; (r.ends || []).forEach((e) => { delete e.off; }); if (line) strips(); }); }; let pushed = [];
      if (!o.push || !line) set(); else if (!(pushed = otherWalls(d, r, true, true, set))) fail('Another room is in the way: ' + r.name + ' can’t grow into it');
      ctx.rebuild.add(r.id); ctx.changes.push(r.name + ' fits its pens'); if (pushed.length) ctx.changes.push(pushedSay(pushed)); return;
    }
    if (!num(o.w) || !num(o.l) || o.w < 60 || o.l < 60 || o.w > 30000 || o.l > 30000) fail('A room size is w and l in cm, from 60 to 30000');
    // (a lane once stood against the right wall, and that is gone, or something else holds the wall further out: the lane beside the free floor does not stand at the wall any more, so it does not go along with it)
    if (!o.side) { delete r.tight; const a = room0(r.aisle), g = num(a.right) && !(r.outline && r.outline.length > 4) ? roomGeom(r, typesMap(d)) : null, far = g && Math.max(...g.lanes.filter((x) => !x.inline).map((x) => x.x1)); if (g && Number.isFinite(far) && g.W - far > a.right + 50) { delete a.right; if (a.kept) { a.kept = Object.assign({}, a.kept); delete a.kept.right; } if (a.auto) { a.auto = Object.assign({}, a.auto); delete a.auto.right; } r.aisle = a; } }
    // (measured by its walls, before and after: a lane that stands out past a wall took the ground of the room next to it already, and that room has to move over for it)
    const all0 = JSON.stringify(r), W = round(o.w), L = round(o.l), was = r.outline, gm0 = r.at ? roomGeom(r, typesMap(d)) : null, f0 = r.at ? wallBox(r, gm0) : null, on = !f0 ? null : o.side ? /* (one wall was pulled, as it lies on the farm: the three others stay) */ { x0: o.side === 'x0' ? 0 : 9, x1: o.side === 'x0' ? 9 : 0, z0: o.side === 'z0' ? 0 : 9, z1: o.side === 'z0' ? 9 : 0 } : o.clear ? heldSides(d, r, f0, gm0.entry) : null;
    // (a room with a cut-off corner keeps that shape: its last walls move)
    // (one wall was pulled: it goes, and nothing else does)
    const pw = o.side && r.at && !(was && was.length > 4) ? (SIDES.indexOf(o.side) + quarter(r)) % 4 : -1, sz = pw < 0 ? null : [0, 1].map((k) => (was ? Math.max(...was.map((p) => p[k])) - Math.min(...was.map((p) => p[k])) : k ? gm0.L : gm0.W));
    if (sz) pullWalls(ctx, r, { u0: pw === 1 ? W - sz[0] : 0, u1: pw === 1 ? 0 : W - sz[0], v0: pw === 0 ? L - sz[1] : 0, v1: pw === 0 ? 0 : L - sz[1] });
    else if (was && was.length > 4) { const s = sizeLine(was, W, L); if (!s) fail(r.name + ' can’t be that small in its shape'); newLine(d, r, s); } else keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; delete r.base; });
    if (on && !sz) ctx.slid = holdWalls(d, r, f0, on);
    let pushed = null;
    // (made smaller: the rooms that had moved over for it come back, as far as it leaves them room)
    const f1 = f0 && o.push ? wallBox(r, roomGeom(r, typesMap(d))) : null, less = f1 && (f1.x1 - f1.x0 < f0.x1 - f0.x0 - 1 || f1.z1 - f1.z0 < f0.z1 - f0.z0 - 1), f2 = less ? bringBack(d, r, f0) : null;
    const way = o.clear && o.push && !f2 && wallClash(d, r).length ? makeWay(d, r) : null; let hit = o.clear ? wallClash(d, r) : [];
    if (hit.length && f2) { if ((pushed = pushAside(d, r, f2.f, [], true))) pushed = null; else f2.undo(); hit = o.clear ? wallClash(d, r) : []; }
    if (!hit.length && !way && !pushed && f1 && o.clear) { pushed = pushAside(d, r, f2 ? f2.f : f0, [], true); if (f2) pushed = null; }
    if (f2 && !hit.length) noFurther(d, r, f2);
    if (hit.length && !(o.push && f0 && (pushed = pushAside(d, r, f0, [], true)))) { { const b = JSON.parse(all0); Object.keys(r).forEach((k) => { delete r[k]; }); Object.assign(r, b); } fail(hit[0] + ' is in the way: ' + r.name + ' can’t grow into it'); }
    if (f1 && !less) stillAside(d, r, f0, f1); // (after the push: what had moved over before still knows where it stood first)
    ctx.rebuild.add(r.id);
    ctx.changes.push(r.name + ' is ' + (W / 100) + ' × ' + (L / 100) + ' m');
    if (way) { ctx.changes.push(way); ctx.moved.add(r.id); }
    if (pushed) ctx.changes.push(pushedSay(pushed));
  },
  add_end_row(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const e = { at: endAt(o.at), runs: normRuns(d, o.runs || (o.type != null ? [{ type: o.type, n: o.n }] : null), 'The row') }; if (o.gap != null) e.gap = gapVal(o.gap);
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
    if (o.gap != null) r.ends[k].gap = gapVal(o.gap);
    ctx.rebuild.add(r.id);
    ctx.changes.push('Row ' + nameAt(r, (r.lanes || []).length + k) + ' of ' + r.name + ' changed');
  },
  remove_end_row(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    const k = o.end;
    if (!(r.ends || [])[k]) fail('Row not found in ' + r.name);
    // an empty room apart, the rows and lanes that stay keep their letters when any of them carries a name
    if (rowsOf(r).some((x) => x.name)) pinNames(r);
    const L0 = (r.lanes || []).length, before = rowNames(r), tm = typesMap(d), g = roomGeom(r, tm);
    // (the row behind it stays where it stands: the floor of this one is free now)
    const nx = r.ends[k].at === 'door' ? null : r.ends.find((x, j) => j > k && x.at !== 'door'), v = nx && g.ends[r.ends.indexOf(nx)].v0;
    const [gone] = r.ends.splice(k, 1);
    // (lanes that somebody took away from the row, 2 m or more, stay where they were put)
    if ((gone.apart || (num(gone.gap) && gone.gap !== gone.gapAuto && gone.gap >= ROW_WALK + 100)) && gone.at === 'door' && L0 && !r.ends.some((x) => x.at === 'door')) sideTo(r, 'front', round(g.v0));
    else if (num(gone.wall0) && L0 && !r.ends.some((x) => x.at === 'door') && r.aisle && r.aisle.auto && r.aisle.auto.front === r.aisle.front) sideTo(r, 'front', gone.wall0);
    if (nx) for (let q = 0; q < 2; q++) { const by = v - roomGeom(r, tm).ends[r.ends.indexOf(nx)].v0; if (Math.abs(by) < 1) break; nx.gap = Math.max(0, round((num(nx.gap) ? nx.gap : END_GAP) + by)); delete nx.gapAuto; }
    if (!r.ends.length) delete r.ends;
    ctx.rebuild.add(r.id);
    ctx.changes.push('Row ' + before[L0 + k] + ' removed' + renameNote(before, rowNames(r), L0 + k, -1));
  },
  add_device(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (!deviceKind(o.kind)) fail("A device is one of: " + DEVICE_KINDS.map((x) => x.id).join(', '));
    if (o.code) codeFree(d, o.code); const x = { id: o.id && !(r.devices || []).some((q) => q.id === o.id) ? o.id : newDevId(d), kind: o.kind };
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
    if (o.code != null && String(o.code).trim()) codeFree(d, o.code, x);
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
    if (e.len < DOOR_WALL) fail('That wall is too short for a door');
    const wd = doorWide(e.len, o.w), ed = doorEdge(e.len, o.w), free = (off) => !g.doors.some((x) => x.wall === wi && doorClash(x, { offset: off, w: wd })), el = num(o.w) ? ed : doorEdge(e.len, DOOR_MIN);
    let off = Math.min(e.len - ed, Math.max(ed, num(o.offset) ? o.offset : e.len / 2));
    if (!free(off)) {
      // (where it was put, it gets as wide as the doors beside it leave room for)
      if (num(o.offset)) { off = Math.min(e.len - el, Math.max(el, o.offset)); if (!doorFits(g.doors, wi, e.len, off, o.w)) fail('There is a door there already'); } else {
      const step = wd + DOOR_GAP + 20;
      let found = null;
      for (let k = 1; k < 40 && found == null; k++) [e.len / 2 + k * step, e.len / 2 - k * step].forEach((c) => { if (found == null && c >= ed && c <= e.len - ed && free(c)) found = c; });
      if (found == null) fail('There is no room for another door on that wall');
      off = found; }
    }
    const list = g.doors.map((x) => storeDoor(r, x));
    list.push(Object.assign({ wall: storeWall(r, wi), offset: round(off), main: false }, num(o.w) ? { w: round(o.w) } : {}));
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
    if (e.len < DOOR_WALL) fail('That wall is too short for a door');
    const w = num(o.w) ? round(o.w) : cur.set, ed = doorEdge(e.len, num(w) ? w : wi === cur.wall ? cur.lim : undefined), off = Math.min(e.len - ed, Math.max(ed, num(o.offset) ? o.offset : (wi === cur.wall ? cur.offset : e.len / 2)));
    if (!doorFits(g.doors, wi, e.len, off, w, k)) fail('There is a door there already');
    const list = g.doors.map((x) => storeDoor(r, x));
    list[k] = { wall: storeWall(r, wi), offset: round(off), main: cur.main };
    if (o.auto) list[k].auto = true; if (num(w)) list[k].w = w; else if (num(cur.lim) && wi === cur.wall) list[k].lim = cur.lim;
    r.doors = list; delete r.door; if (cur.main) { doorEnd(r, typesMap(d)); standStill(r, g, typesMap(d)); }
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
    r.doors = list; delete r.door; doorEnd(r, typesMap(d)); standStill(r, g, typesMap(d));
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pens of ' + r.name + ' are now numbered from the new main door');
  },
  // the walls as they are given, corner by corner. What stands in the room stays where it is on the farm, its doors stay on their walls.
  // clear, push: as for a size: the rooms in its way move over, or nothing changes
  set_outline(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), set = () => newLine(d, r, o.outline == null ? null : normPoly(o.outline, 'outline')); let pushed = [];
    if (!o.clear) set(); else if (!(pushed = otherWalls(d, r, o.push, false, set))) fail('The room next to it is in the way');
    ctx.rebuild.add(r.id);
    ctx.changes.push(o.outline == null ? 'Walls of ' + r.name + ' back to a rectangle' : 'Walls of ' + r.name + ' reshaped (' + r.outline.length + ' corners)');
    if (pushed.length) ctx.changes.push(pushedSay(pushed));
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
    // squeeze: put into a gap that is a little too narrow (up to 50 cm on either side), it stays there and the rooms beside it give way by just
    // that much; where they cannot, it goes to the nearest free spot as ever
    if (o.squeeze) {
      const was = standing(d), had = new Set(ctx.moved); r.at = { x: round(at.x), z: round(at.z) };
      const g = roomGeom(r, tm), box = { x0: r.at.x, z0: r.at.z, x1: r.at.x + g.fw, z1: r.at.z + g.fl }, ov = (f, k) => Math.min(f[k + '1'], box[k + '1']) - Math.max(f[k + '0'], box[k + '0']);
      ['x', 'z'].forEach((k) => stepAside(ctx, box, k, [r], (f) => ov(f, k) <= 50 && ov(f, k) <= ov(f, k === 'x' ? 'z' : 'x')));
      if (footprints(d).some((e) => e.f && e.r !== r && overlapBox(e.f, box, 0))) { d.rooms.forEach((q) => { const w = was.get(q.id); if (w && q !== r) q.at = { x: w.x, z: w.z }; }); ctx.moved = had; placeRoom(ctx, r, at, 0); }
    } else if (o.exact) r.at = { x: round(at.x), z: round(at.z) }; else placeRoom(ctx, r, at, 0);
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
    if (o.w != null) { if (!num(o.w) || o.w < 60 || o.w > 2000) fail('A path is 0.6 to 20 m wide'); if (round(o.w) !== 120) np.w = round(o.w); }
    // (join: a few steps laid by themselves, from a door that came away from a drawn path back to it)
    if (o.join) np.join = true;
    d.paths.push(np);
    ctx.info = { id: id }; ctx.site = true;
    ctx.changes.push(o.auto ? 'A path suggested' : 'A path drawn');
  },
  remove_path(ctx, o) {
    const d = ctx.d, i = (d.paths || []).findIndex((p) => p.id === o.id);
    if (i < 0) fail('No path ' + o.id);
    const p = d.paths.splice(i, 1)[0]; ctx.site = true; ctx.changes.push('A path deleted');
    // (remembered, so that no suggestion lays it again by itself)
    (d.pathsOff = d.pathsOff || []).push({ pts: p.pts });
  },
  // the suggested paths go (the drawn ones stay): before suggesting again. all: the ones the farmer deleted may come back too. joins: only the joining pieces go
  clear_auto_paths(ctx, o) {
    const d = ctx.d, n = (d.paths || []).filter((p) => p.auto).length;
    d.paths = (d.paths || []).filter((p) => (o && o.joins ? !p.join : !p.auto)); ctx.site = true; if (o && o.all) delete d.pathsOff;
    ctx.changes.push(n ? n + (n === 1 ? ' suggested path' : ' suggested paths') + ' cleared' : 'No suggested paths');
  },
  // the ground of a zone has grown (from: its box before, cm): the zones it came to lie on move over as a whole, as they do for a room that grows (zonesAside does it).
  // small: only zones with no more rooms than this one; most: no further than this (cm)
  make_way() {},
  // one edge of a zone's ground put at x or z (cm), the other three stay: never nearer than 3 m to its rooms, never into another zone
  set_zone_edge(ctx, o) {
    const d = ctx.d, z = zoneRef(d, o.zone), s = o.side; if (['x0', 'x1', 'z0', 'z1'].indexOf(s) < 0 || !num(o.at)) fail('set_zone_edge needs side x0, x1, z0 or z1 and at in cm');
    const B = boxesOf(d), h = B.zone[z.id] && B.zone[z.id].hull; if (!h) fail(z.name + ' has no ground yet');
    const was = { at: z.at, size: z.size }, put = (b) => { z.at = { x: round((b.x0 + b.x1) / 2), z: round((b.z0 + b.z1) / 2) }; z.size = { w: round(b.x1 - b.x0), h: round(b.z1 - b.z0) }; }, n = Object.assign({}, h), a = s[0], lo = s[1] === '0';
    n[s] = lo ? Math.min(round(o.at), n[a + '1'] - 600) : Math.max(round(o.at), n[a + '0'] + 600); put(n);
    const h1 = boxesOf(d).zone[z.id].hull; put(h1);
    const B2 = boxesOf(d), hit = d.zones.find((x) => x.id !== z.id && B2.zone[x.id] && hitBox(h1, B2.zone[x.id].hull) && !hitBox(h, B2.zone[x.id].hull));
    if (hit) { ['at', 'size'].forEach((k) => { if (was[k]) z[k] = was[k]; else delete z[k]; }); fail(hit.name + ' is in the way there'); }
    ctx.changes.push(kindName('Zone', z.name) + ' is ' + round((h1.x1 - h1.x0) / 100) + ' × ' + round((h1.z1 - h1.z0) / 100) + ' m');
  },
  move_zone(ctx, o) {
    const d = ctx.d, z = zoneRef(d, o.zone);
    if (!num(o.dx) || !num(o.dz)) fail('move_zone needs dx and dz in cm');
    const dx = round(o.dx), dz = round(o.dz);
    if (!dx && !dz) return;
    backOn(d, () => {
    meetsNoMore(d, z); const rooms = roomsInZone(d, z.id);
    const own = d.sections.filter((s) => s.zone === z.id);
    // (a zone without rooms goes by the same rule as one with rooms: to the nearest clear ground)
    if (!rooms.length) { if (!z.at) z.at = centreOf(boxesOf(d).zone[z.id].hull); moveGroup(ctx, d, own.filter((e) => e.at).concat([z]), dx, dz, z.name, zoneHit(d, z, [])); ctx.changes.push(kindName('Zone', z.name) + ' moved'); return; }
    // (its ground, when it has a place of its own, and its sections without rooms go along step by step: they come down where the rooms do)
    const on = roomsOnZone(d, z.id); moveGroup(ctx, d, rooms.concat(on, own.filter((e) => e.at), z.at ? [z] : []), dx, dz, z.name, zoneHit(d, z, on));
    ctx.changes.push(kindName('Zone', z.name) + ' moved');
    });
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
    backOn(d, () => {
      meetsNoMore(d, s); s.zone = z || null;
      // (one without rooms does not come to lie on another one either)
      if (!rooms.length && !s.at) s.at = centreOf(boxesOf(d).sec[s.id].hull);
      moveGroup(ctx, d, rooms.length ? rooms : [s], dx, dz, s.name, secHit(d, s, z));
    });
    if (z !== was) rooms.forEach((r) => { delete r.zone; });
    const zn = z ? d.zones.find((x) => x.id === z) : null;
    ctx.changes.push(kindName('Section', s.name) + (z !== was ? ' moved to ' + (zn ? zn.name : 'no zone') : ' moved'));
  },
  copy_room(ctx, o) {
    const d = ctx.d, src = roomRef(d, o.room);
    const times = o.times == null ? 1 : o.times;
    if (!(times >= 1) || times !== Math.floor(times)) fail('times must be a whole number of copies');
    const side = sideOf(o.side || 'east'), gap = num(o.gap) ? o.gap : 260;
    const tm = typesMap(d);
    let prev = src;
    const made = [], stood = standing(d);
    // both sides of a corridor: as many rooms on one side as on the other (the odd one beside the room), their main doors on the
    // corridor. o.across is how wide the corridor is; the rows run along the wall the main door is in, to the other end with o.back.
    // The numbers go along the room's own side and then along the other one; with o.pairs they go to and fro over the corridor
    if (o.across != null) {
      if (!num(o.across) || o.across < 60 || o.across > 2000) fail('A corridor is 0.6 to 20 m wide');
      const wd = round(o.across), sg = roomGeom(src, tm), sf = fpOf(src, sg), S = doorSites(d, [src.id]), dr = S.find((s) => s.main) || S[0] || { nx: 0, nz: 1 };
      const ax = Math.abs(dr.nx) > 0.5 ? 'x' : 'z', al = ax === 'x' ? 'z' : 'x', way = (ax === 'x' ? dr.nx : dr.nz) > 0 ? 1 : -1, step = sf[al + '1'] - sf[al + '0'] + gap;
      const list = [], mineN = Math.ceil((times + 1) / 2), sg1 = o.back ? -1 : 1;
      if (o.pairs) for (let k = 1; k <= times; k++) list.push([k % 2 === 1, Math.floor(k / 2)]); else { for (let i = 1; i < mineN; i++) list.push([false, i]); for (let i = 0; i < times + 1 - mineN; i++) list.push([true, i]); }
      const names = nextRoomNames(d, src.section, src, times);
      list.forEach(([opp, i], k) => {
        const c = clone(src);
        c.name = names[k]; c.id = uniqueId(d.rooms, c.name); c.num = nextNum(d, src.section);
        if (opp) c.rot = ((src.rot || 0) + 180) % 360;
        const g = roomGeom(c, tm), size = { x: g.fw, z: g.fl }, at = {}; // what stands there already moves on along the row (makePlace)
        at[al] = sf[al + '0'] + sg1 * i * step; at[ax] = !opp ? src.at[ax] : way > 0 ? sf[ax + '1'] + wd : sf[ax + '0'] - wd - size[ax];
        c.at = { x: round(at.x), z: round(at.z) };
        makePlace(ctx, c, al, !!o.back, gap, i ? at[al] + (o.back ? step : -gap) : null, [src].concat(made));
        ctx.rebuild.add(c.id); made.push(c);
      });
    } else {
    // (o.end: at the end of the row of rooms with its own name, not between two of them, and past what stands beside the last of them. It stands in line with the room it is a copy of)
    const dn = side === 'south' || side === 'north', bk = side === 'north' || side === 'west', al = dn ? 'z' : 'x', ax = dn ? 'x' : 'z'; let last = null;
    if (o.end && src.at) {
      const base = (r) => String(r.name).replace(/\s*\d+[a-z]?$/i, '').toLowerCase();
      const like = footprints(d).filter((e) => e.f && e.r !== src && base(e.r) === base(src)); const like0 = fpOf(src, roomGeom(src, tm)); let f = like0;
      for (let n = 0; n < like.length; n++) { const q = like.find((e) => { const gp = bk ? f[al + '0'] - e.f[al + '1'] : e.f[al + '0'] - f[al + '1'], ov = Math.min(f[ax + '1'], e.f[ax + '1']) - Math.max(f[ax + '0'], e.f[ax + '0']); return gp > -2 && gp <= gap + 160 && ov > (f[ax + '1'] - f[ax + '0']) / 2; }); if (!q) break; prev = q.r; f = q.f; }
      if (prev !== src) { const F = footprints(d).filter((e) => e.f && e.r !== src && e.f[ax + '1'] > like0[ax + '0'] && e.f[ax + '0'] < like0[ax + '1']); last = f[al + (bk ? '0' : '1')]; for (let q = 1; q;) { q = F.find((e) => (bk ? e.f[al + '1'] > last + 1 && e.f[al + '0'] < last - 1 : e.f[al + '0'] < last - 1 && e.f[al + '1'] > last + 1)); if (q) last = q.f[al + (bk ? '0' : '1')]; } }
    }
    for (let k = 0; k < times; k++) {
      const c = clone(src);
      c.name = nextRoomName(d, src.section, src);
      c.id = uniqueId(d.rooms, c.name);
      c.num = nextNum(d, src.section);
      const g = roomGeom(c, tm), pf = fpOf(prev, roomGeom(prev, tm));
      const at = o.by ? { x: prev.at.x + o.by.x, z: prev.at.z + o.by.z } : beside(pf, g.fw, g.fl, side, gap);
      const end = last != null ? last : pf[al + (bk ? '0' : '1')]; if (last != null) { at[ax] = src.at[ax]; at[al] = bk ? last - gap - (dn ? g.fl : g.fw) : last + gap; last = null; }
      c.at = { x: round(at.x), z: round(at.z) };
      // neighbours that stand where the copy goes make room: the copy and everything beyond it in that row shift on
      if (o.shove) {
        makePlace(ctx, c, side === 'south' || side === 'north' ? 'z' : 'x', bk, gap, end, [src].concat(made));
      } else { d.rooms.push(c); if (!o.exact) placeRoom(ctx, c, c.at, 0); }
      ctx.rebuild.add(c.id);
      made.push(c); prev = c;
    }
    }
    ctx.made = ctx.made.concat(made.map((c) => c.id));
    ctx.changes.push(made.length === 1 ? made[0].name + ' added' : made[0].name + ' to ' + made[made.length - 1].name + ' added');
    const on = d.rooms.filter((x) => { const w = x.at && stood.get(x.id); return w && (w.x !== x.at.x || w.z !== x.at.z); }).map((x) => x.name); if (on.length) ctx.changes.push(pushedSay(on));
  },
  rename(ctx, o) {
    const d = ctx.d;
    if (!o.name) fail('rename needs a name');
    { const k = o.room ? 'room' : o.section ? 'sec' : o.zone ? 'zone' : '', x = k && (k === 'room' ? roomRef(d, o.room) : k === 'sec' ? secRef(d, o.section) : zoneRef(d, o.zone)), no = x ? nameTaken(d, k, x.id, o.name) : ''; if (no) fail(no); }
    if (o.room) { const r = roomRef(d, o.room); r.name = o.name; ctx.rebuild.add(r.id); } else if (o.section) { const s = secRef(d, o.section); s.name = o.name; if (o.code) s.code = String(o.code).toUpperCase().slice(0, 3); } else if (o.zone) { const z = zoneRef(d, o.zone); z.name = o.name; if (o.code) z.code = o.code; } else if (o.type) { typeRef(d, o.type).name = o.name; } else fail('rename needs room, section, zone or type');
    ctx.changes.push('Renamed to ' + o.name);
  },
  group(ctx, o) {
    const d = ctx.d;
    if (o.as === 'zone' || (o.sections && !o.rooms)) {
      const secs = (o.sections || []).map((s) => secRef(d, s));
      if (!secs.length) fail('group into a zone needs sections');
      const old = {};
      const zn = o.name || unusedName(d.zones, 'New zone'), z = { id: o.id || uniqueId(d.zones, zn), name: zn, code: o.code || nextCode(d) };
      secs.forEach((s) => { if (s.zone) old[s.zone] = true; s.zone = z.id; });
      d.zones.push(z);
      Object.keys(old).forEach((id) => { const zz = d.zones.find((x) => x.id === id); if (zz && zz !== z && !d.sections.some((s) => s.zone === id) && !d.rooms.some((r) => !r.section && r.zone === id)) d.zones.splice(d.zones.indexOf(zz), 1); });
      meetsNow(d, z, d.zones, boxesOf(d).zone); ctx.made = [z.id];
      ctx.changes.push(kindName('Zone', z.name) + ' made from ' + secs.length + (secs.length === 1 ? ' section' : ' sections'));
      return;
    }
    const rooms = (o.rooms || []).map((r) => roomRef(d, r));
    if (!rooms.length) fail('group needs rooms');
    let zoneId;
    if (o.zone) zoneId = zoneRef(d, o.zone).id;
    const s = groupSectionOf(d, rooms, o.name, o.code, zoneId); meetsNow(d, s, d.sections.filter((x) => (x.zone || '') === (s.zone || '')), boxesOf(d).sec);
    ctx.made = [s.id];
    rooms.forEach((r) => ctx.rebuild.add(r.id));
    ctx.changes.push(kindName('Section', s.name) + ' made from ' + rooms.length + (rooms.length === 1 ? ' room' : ' rooms'));
  },
  ungroup(ctx, o) {
    const d = ctx.d;
    if (o.section) {
      const s = secRef(d, o.section);
      d.rooms.forEach((r) => { if (r.section === s.id) { r.section = ''; if (s.zone) r.zone = s.zone; } });
      d.sections.splice(d.sections.indexOf(s), 1);
      ctx.changes.push(kindName('Section', s.name) + ' ungrouped · the rooms stay');
    } else if (o.zone) {
      const z = zoneRef(d, o.zone);
      d.sections.forEach((s) => { if (s.zone === z.id) s.zone = null; });
      d.rooms.forEach((r) => { if (r.zone === z.id) delete r.zone; });
      d.zones.splice(d.zones.indexOf(z), 1);
      ctx.changes.push(kindName('Zone', z.name) + ' ungrouped · the sections stay');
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
      const left = dropCorner(cur, o.corner); if (!left) fail('The walls of ' + r.name + ' need that corner');
      const pushed = otherWalls(d, r, true, false, () => newLine(d, r, left)); if (!pushed) fail('The room next to it is in the way');
      ctx.rebuild.add(r.id); ctx.changes.push('Corner removed'); if (pushed.length) ctx.changes.push(pushedSay(pushed));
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
      ctx.changes.push(kindName('Section', s.name) + (k.length ? ' and its ' + (k.length === 1 ? 'room' : k.length + ' rooms') : '') + ' deleted');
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
      const nm = newName(d, r, o);
      r.ends = r.ends || [];
      r.ends.push({ at: at, runs: [], name: nm, gap: o.gap != null ? gapVal(o.gap) : ROW_WALK });
      const e = r.ends[r.ends.length - 1]; if (o.gap == null) e.gapAuto = ROW_WALK; // nobody gave it this width yet
      if (o.past && at === 'far') e.past = true; // (it was put behind all lanes: it stays there with its pens, however short it is)
      // (the lanes stand far from the door: it goes right inside the door on the free floor, and they stay where they are. apart: so they do when it is deleted)
      const rest = aisleOf(r).front - FRONT - EMPTY_DEPTH;
      if (at === 'door' && o.gap == null && r.lanes.length && rest >= ROW_WALK && r.ends.filter((x) => x.at === 'door').length === 1) { sideTo(r, 'front', FRONT); e.gap = round(rest); delete e.gapAuto; e.apart = true; }
      // (the lanes begin at the door wall: a row right against it would shut the doors there. It gets the usual walkway behind them, or in a room with a set size what there is.
      // wall0: how much it was, for when the row goes again)
      const g = roomGeom(r, typesMap(d)), was = aisleOf(r).front; if (at === 'door' && was < ROW_WALK && r.ends.filter((x) => x.at === 'door').length === 1 && g.doors.some((x) => x.side === (g.vflip ? 'back' : 'front'))) {
        const vs = roomOpen(r) ? null : r.outline.map((p) => p[1]), left = vs ? Math.max(...vs) - Math.min(...vs) - g.dL + was : FRONT, all = left + (e.gapAuto ? e.gap : 0), f = Math.min(FRONT, Math.max(left, Math.floor(all / 2)));
        if (f >= STRIP) { sideTo(r, 'front', f); r.aisle.auto = Object.assign({}, r.aisle.auto, { front: f }); if (f > left) e.gap = e.gapAuto = all - f; e.wall0 = was; }
      }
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
      const nm = newName(d, r, o);
      const ln = { runs: [], name: nm, inline: { of: rowNames(r)[i], gap: o.gap != null ? gapVal(o.gap) : INLINE_GAP } };
      if (host.flip) ln.flip = true;
      r.lanes.push(ln);
      ctx.info = { lane: r.lanes.length - 1, name: nm };
      ctx.rebuild.add(r.id);
      ctx.changes.push('Lane ' + nm + ' added after lane ' + hn);
      return;
    }
    // beside another lane, or the first lane of an empty room
    const by = o.beside == null ? -1 : laneIndex(r, o.beside), nm = newName(d, r, o); // (by its place: the space it goes beside may have had that letter)
    const ln = { runs: [], name: nm };
    if (o.beside == null) { if (r.lanes.length) fail('Say which lane the new one goes beside'); r.lanes.push(ln); }
    else {
      const g = roomGeom(r, typesMap(d)), i = by, me = g.lanes[i], root = me.inline ? me.root : i;
      const right = o.side !== 'left', later = right === !g.rev, host = r.lanes[root];
      const at = later ? root + 1 : root;
      if (o.gap != null) ln.gap = gapVal(o.gap);
      const cols = g.lanes.filter((q) => !q.inline).sort((a, b) => a.x0 - b.x0), nx = cols[cols.indexOf(g.lanes[root]) + (right ? 1 : 0)];
      r.lanes.splice(at, 0, ln);
      // (where the usual depth of an empty lane leaves no walkway, it stands as deep as the lane it is put beside)
      const pv = cols[cols.indexOf(g.lanes[root]) + (right ? 0 : -1)], W = roomOpen(r) || r.outline.length !== 4 ? 0 : Math.max(...r.outline.map((q) => q[0])) - Math.min(...r.outline.map((q) => q[0])), free = (nx ? nx.x0 : W) - (pv ? pv.x1 : 0), dm = g.lanes[root].x1 - g.lanes[root].x0;
      if (W && !me.empty && dm < EMPTY_DEPTH && free - EMPTY_DEPTH < g.aisle.between) ln.kept = { d: dm };
      if (nx) { ln.hold = nx.x0; if (!right && pv) ln.near = true; if (!holdRight(r, ln, typesMap(d), true)) { delete ln.hold; delete ln.near; } }
      else if (o.wall && !roomOpen(r)) sideTo(r, right ? 'right' : 'left', 0); // against the far wall: the walkway beside the new lane takes the floor between
      else if (W && num(aisleOf(r).right) && aisleOf(r).setR && !(r.aisle.auto && r.aisle.auto.right === r.aisle.right)) {
        // (the walkway along the far wall has a width of its own: the lane takes its depth from that)
        const left = free - (ln.kept ? dm : EMPTY_DEPTH), w = left - (num(ln.gap) ? ln.gap : g.aisle.between), q = r.lanes[Math.max(at, r.lanes.indexOf(host))];
        if (w >= STRIP) sideTo(r, 'right', w); else if (left >= STRIP) { sideTo(r, 'right', 0); if (!num(ln.gap)) { q.gap = gapVal(left); delete q.gapAuto; } }
      }
    }
    startInside(d, r, ln);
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
    const k = mergeRuns(row, first);
    if (num(row.hold)) { holdRight(r, row, typesMap(d)); delete row.hold; delete row.split; delete row.near; }
    if (row.runs.length === 1) { startInside(d, r, row); stayApart(d, row); }
    ctx.info = { lane: i, name: nameAt(r, i), run: k, n: row.runs[k].n, first: first + 1 };
    ctx.rebuild.add(r.id);
    ctx.changes.push(n + ' ' + (n === 1 ? t.name.toLowerCase() : manyOf(t.name.toLowerCase())) + ' added to lane ' + nameAt(r, i));
  },
  // an empty lane takes the pens of another lane of the room: its groups, the walkways between them, mirrored or not
  fill_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], k = rowIndex(r, o.like), src = rowsOf(r)[k];
    if (k === i) fail('Pick another lane to copy');
    if ((row.runs || []).length && !o.over) fail('Lane ' + nameAt(r, i) + ' already has pens'); /* (over: its pens are changed for those) */
    if (!(src.runs || []).length) fail('Lane ' + nameAt(r, k) + ' has no pens yet');
    if (o.over) { delete row.pens; delete row.pattern; }
    row.runs = clone(src.runs);
    if (num(row.hold)) { holdRight(r, row, typesMap(d)); delete row.hold; delete row.split; delete row.near; }
    if (src.pattern) row.pattern = src.pattern;
    if (src.pens) row.pens = clone(src.pens);
    if (num(src.start) && i < (r.lanes || []).length && !row.inline) row.start = src.start;
    startInside(d, r, row); stayApart(d, row);
    delete row.cont;
    const n = row.runs.reduce((a, u) => a + u.n, 0);
    ctx.info = { lane: i, name: nameAt(r, i), n: n };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nameAt(r, i) + ' is the same as lane ' + nameAt(r, k) + ' · ' + n + (n === 1 ? ' pen' : ' pens'));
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
      ru.gap = gapVal(o.gap); crossAt(ru, ru.cross);
      said.push(ru.gap >= WALK ? ru.gap + ' cm between the pens before and after' : 'No walkway there');
    }
    if (o.n !== undefined) {
      if (!(o.n >= 0) || o.n !== Math.floor(o.n) || o.n > 500) fail('A run is a whole number of pens, from 1 to 500, not ' + o.n);
      // (the walkway before pens that go stays where it is, before the ones behind them: a gap belongs to its place. Between two walkways one is left, and one that runs through all lanes first)
      if (o.n === 0) { const nx = k && row.runs[k + 1]; if (nx && ru.gap >= WALK && (ru.cross || (!nx.cross && ru.gap > (nx.gap || 0)))) { nx.gap = ru.gap; crossAt(nx, ru.cross); } row.runs.splice(k, 1); if (!row.runs.length) delete row.cont; said.push('Run taken out of lane ' + nm); }
      else { const was = ru.n; ru.n = o.n; said.push('Lane ' + nm + ' run is now ' + o.n + (o.n > was ? ' (+' + (o.n - was) + ')' : ' (-' + (was - o.n) + ')')); }
    }
    if (!said.length) fail('set_run needs n, gap, pattern or type');
    ctx.info = { lane: i, name: nm, run: mergeRuns(row, penStart(row, Math.min(k, row.runs.length))) };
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
    const gaps = runs.map((u) => u.gap), marks = runs.map((u) => u.cross), ru = runs.splice(k, 1)[0];
    runs.splice(to, 0, ru);
    runs.forEach((u, j) => { if (j === 0 || gaps[j] == null) delete u.gap; else u.gap = gaps[j]; crossAt(u, j && marks[j]); });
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
    const piece = (type, cnt, from, first) => { const x = { type: type, n: cnt }; if (first && ru.gap != null) { x.gap = ru.gap; crossAt(x, ru.cross); } else if (!first) x.gap = 0; if (ru.pattern) { x.pattern = ru.pattern; const ph = ((ru.phase || 0) + from) % 2; if (ph) x.phase = ph; } return x; };
    const out = [];
    if (at > 0) out.push(piece(ru.type, at, 0, true));
    out.push(piece(t.id, n, at, !out.length));
    if (at + n < ru.n) out.push(piece(ru.type, ru.n - at - n, at + n, false));
    const first = penStart(row, k) + at;
    row.runs.splice.apply(row.runs, [k, 1].concat(out));
    const q = mergeRuns(row, first);
    ctx.info = { lane: i, name: nameAt(r, i), run: q, n: row.runs[q].n, first: first + 1 };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Pen' + (n > 1 ? 's' : '') + ' ' + nameAt(r, i) + (first + 1) + (n > 1 ? '–' + nameAt(r, i) + (first + n) : '') + ' ' + (n > 1 ? 'are' : 'is') + ' a ' + t.name.toLowerCase());
  },
  // a walkway across the lanes: this lane's pens part after pen `after`, `gap` cm wide; with `all` every other lane that runs the same way
  // parts at the pen line nearest to it, so one alley crosses the room
  split_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), rows = rowsOf(r), g = roomGeom(r, typesMap(d)), gap = gapVal(o.gap == null ? ROW_WALK : o.gap), n = g.lanes.length;
    if (gap < WALK) fail('A walkway is at least ' + WALK + ' cm wide');
    // (a space between the pens has no number: 'after' counts pens only)
    const tm = typesMap(d), pensOf = (u) => ((tm[u.type] || {}).space ? 0 : u.n), mine = i < n ? penLines(g.lanes[i]) : null, tot = (row) => (row.runs || []).reduce((a, u) => a + pensOf(u), 0);
    if (!(o.after >= 1) || o.after >= (mine ? mine.length : tot(rows[i]))) fail('Lane ' + nameAt(r, i) + ' has no pens on both sides of that');
    const cuts = o.all ? splitCuts(g, i, o.after).slice(1) : [], mark = cuts.length ? 1 + Math.max(0, ...rowsOf(r).flatMap((x) => (x.runs || []).map((u) => u.cross || 0))) : 0;
    const part = (row, after) => {
      let a = 0; const k = row.runs.findIndex((u) => { const m = pensOf(u); if (m && after <= a + m) return true; a += m; return false; }), u = row.runs[k], left = after - a;
      const nx = row.runs[k + 1]; if (left < u.n) { const b = crossAt(Object.assign({}, u, { n: u.n - left, gap: gap }), mark); if (u.pattern) { const ph = ((u.phase || 0) + left) % 2; if (ph) b.phase = ph; else delete b.phase; } u.n = left; row.runs.splice(k + 1, 0, b); } else if (nx) { nx.gap = Math.max(num(nx.gap) ? nx.gap : 0, gap); crossAt(nx, nx.cross || mark); }
    };
    const did = [nameAt(r, i)]; part(rows[i], o.after);
    cuts.forEach((q) => { part(r.lanes[q.lane], q.after); did.push(g.lanes[q.lane].name); });
    ctx.info = { lane: i, name: nameAt(r, i), lanes: did };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Walkway across ' + (did.length > 1 ? did.length + ' lanes' : 'lane ' + did[0]) + ' after ' + nameAt(r, i) + o.after);
  },
  // walkways across go along their lanes, over pens of one kind: at: [{ lane, run: the group behind it, by: pens, + further from the door }]. All pens keep their numbers
  move_gap(ctx, o) {
    const r = roomRef(ctx.d, o.room), rows = rowsOf(r), did = (o.at || []).map((q) => {
      const i = rowIndex(r, q.lane), R = rows[i].runs || [], a = R[q.run - 1], b = R[q.run];
      if (!a || !b || a.type !== b.type || typesMap(ctx.d)[a.type].space || !(b.gap >= 40)) fail('That walkway of lane ' + nameAt(r, i) + ' stays where it is');
      if (q.by !== Math.floor(q.by) || a.n + q.by < 1 || b.n - q.by < 1) fail('There are no pens left on one side of the walkway in lane ' + nameAt(r, i));
      return [a, b, q.by, nameAt(r, i)];
    });
    did.forEach((q) => { q[0].n += q[2]; q[1].n -= q[2]; if (q[1].pattern) { if (((q[1].phase || 0) + Math.abs(q[2])) % 2) q[1].phase = 1; else delete q[1].phase; } });
    ctx.rebuild.add(r.id); ctx.changes.push('Walkway moved in lane ' + did.map((q) => q[3]).join(', '));
  },
  // a whole lane taken out (its pens with it); the lanes after it keep their letters
  remove_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = laneIndex(r, o.lane);
    pinNames(r);
    // the lanes beside it stay where they were: the lane after it takes the space the removed one and its corridors held
    // (counted from the right, the lane after it is the one on its left; with no lane between it and the left wall, the walkway along that wall takes the space)
    const row = r.lanes[i], g0 = roomGeom(r, typesMap(d)), me = g0.lanes[i], own = me && !me.inline && !g0.lanes.some((x) => x.inline && x.root === i), cols = g0.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(me), L = cols[p - 1], R = cols[p + 1], stay = own && R && !L && (r.base || r.outline) ? { ln: r.lanes[R.i], x: R.x0 } : null;
    // (gapOver: that much is floor left over, not a width somebody chose. It gives way first when the room gets narrower)
    if (me && !me.inline && L && R) { const q = r.lanes[g0.rev ? L.i : R.i]; q.gap = gapVal(Math.min(3000, R.x0 - L.x1)); q.gapOver = q.gap; }
    // (a line, a camera or lamps that served only this lane go with it: their mark stood over the pens of another lane)
    const code0 = new RegExp('^' + rowNames(r)[i] + '\\d+$'); removeLane(ctx, r, i); if (r.devices) r.devices = r.devices.filter((x) => !(Array.isArray(x.pens) && x.pens.length && x.pens.every((c) => code0.test(c))));
    // (the walkway along the wall is again what it was before this lane was dragged: the room is as it would be if it had never moved)
    if (own && !R && row.drag) ['right'].concat(L ? [] : ['left']).forEach((k) => { const q = row.drag[k], a = room0(r.aisle); if (!q || a[k] !== q.to) return; if (num(q.was.cm)) a[k] = q.was.cm; else delete a[k]; ['kept', 'auto'].forEach((x) => { if (num(q.was[x])) a[x] = Object.assign({}, a[x], { [k]: q.was[x] }); }); if (Object.keys(a).length) r.aisle = a; else delete r.aisle; });
    if (stay) { const k = r.lanes.indexOf(stay.ln), al = r.aisle, g1 = k >= 0 && roomGeom(r, typesMap(d)), by = g1 ? stay.x - g1.lanes[k].x0 : 0; if (by > 0) { const a = room0(r.aisle); a.left = round((num(a.left) ? a.left : g1.lanes[k].x0) + by); r.aisle = a; const g2 = roomGeom(r, typesMap(d)); if (g2.W > g0.W + 1 || Math.abs(g2.lanes[k].x0 - stay.x) > 2) { if (al === undefined) delete r.aisle; else r.aisle = al; } } }
    ctx.info = { lane: i };
    ctx.rebuild.add(r.id);
  },
  // the walkway of a lane that was told to carry on but has no pens after it yet (once pens come, it is the run's gap)
  set_cont(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = laneIndex(r, o.lane), row = r.lanes[i];
    if (!row.cont) fail('Lane ' + nameAt(r, i) + ' is not waiting for more pens');
    ctx.info = { lane: i, name: nameAt(r, i) };
    ctx.rebuild.add(r.id);
    if (o.gap === null) { delete row.cont; ctx.changes.push('Lane ' + nameAt(r, i) + ' ends after its last pen'); return; }
    row.cont.gap = gapVal(o.gap);
    ctx.changes.push('Lane ' + nameAt(r, i) + ' carries on after ' + row.cont.gap + ' cm');
  },
  // a lane slid across the room: its corridor to the lane on one side grows by 'by' cm, to the other shrinks (neither below 0)
  move_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), i = laneIndex(r, o.lane), me = g.lanes[i], col = me.inline ? g.lanes[me.root] : me;
    const cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(col), L = cols[p - 1], R = cols[p + 1];
    const by = round(Number(o.by));
    if (!num(by)) fail('Say how far to move: by, in cm');
    const wide = roomOpen(r) ? g.W : Math.max(...r.outline.map((q) => q[0]));
    const gl = round(L ? col.x0 - L.x1 : col.x0), gr = round(R ? R.x0 - col.x1 : wide - col.x1);
    // (beside a cut-off corner the wall is nearer than the end of the room)
    const kin = g.lanes.filter((x) => x.root === col.root), wr = roomOpen(r) || r.outline.length < 5 ? null : wallsRound(r, g, col.x0, col.x1, g.v0 + Math.min(...kin.map((x) => x.voff)), g.v0 + Math.max(...kin.map((x) => x.voff + x.len))), wl = wr && !L ? wr.left : 0;
    const b = Math.min(Math.max(by, wl - gl), Math.max(wr && !R ? round(wr.right - col.x1) : gr, wl - gl));
    if (b === 0 && by !== 0) { return; }
    // (along a wall it takes from the walkway there, or gives to it, and the room stays as wide as it is. drag: what that walkway was before, for when the lane goes)
    const ln = r.lanes[col.i], base = r.base && clone(r.base), wall = (k, cm) => { const a = room0(r.aisle), q = ln.drag && ln.drag[k], was = q && q.to === a[k] ? q.was : {}; if (was !== (q && q.was)) { if (num(a[k])) was.cm = a[k]; ['kept', 'auto'].forEach((x) => { if (a[x] && num(a[x][k])) was[x] = a[x][k]; }); } sideTo(r, k, cm); ln.drag = Object.assign({}, ln.drag, { [k]: { was: was, to: r.aisle[k] } }); };
    if (L) r.lanes[Math.max(L.i, col.i)].gap = gapVal(gl + b); else wall('left', gl + b);
    if (R) r.lanes[Math.max(R.i, col.i)].gap = gapVal(gr - b); else wall('right', gr - b);
    if (base) r.base = base;
    ctx.info = { lane: col.i, by: b, left: L ? gl + b : null, right: R ? gr - b : null };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nameAt(r, col.i) + ' moved' + (L ? ' · ' + (gl + b) + ' cm from lane ' + nameAt(r, L.i) : '') + (R ? ' · ' + (gr - b) + ' cm from lane ' + nameAt(r, R.i) : ''));
  },
  // how wide the walkway on one side of a lane is, in cm: side 'left' or 'right' (to the lane or the wall there), 'front' (from the door wall,
  // or from the lane it stands after, to its first pen), 'back' (behind its last pen). 0 = against it. A room that grows to fit changes its size;
  // in a room with a set size the lane moves over instead. A row across the room has 'lanes' (between it and the lanes) and its own wall.
  set_walkway(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), nm = nameAt(r, i), n = (r.lanes || []).length, open = roomOpen(r), g = roomGeom(r, typesMap(d)), me0 = g.lanes[i];
    // (before a lane that stands further back than another one is no walkway but free floor, as long as the room is)
    const to = o.side === 'front' && num(o.to) && o.to > 3000 && o.to <= 30000 && me0 && !me0.inline && g.lanes.some((x) => x.i !== i && !x.inline) ? round(o.to) : gapVal(o.to);
    // a room with a set size: the width just given holds, the other walkways take the difference
    const fit = (hold) => { if (!open && r.outline.length === 4) OPS.fit_walkways(ctx, { room: r.id, hold: hold }); };
    const done = () => { ctx.info = { lane: i, name: nm, side: o.side, to: to }; ctx.rebuild.add(r.id); ctx.changes.push('Lane ' + nm + ': ' + to + ' cm ' + ({ left: 'on its left', right: 'on its right', front: 'before its first pen', back: 'behind its last pen', lanes: 'to the lanes' })[o.side]); };
    if (['left', 'right', 'front', 'back', 'lanes'].indexOf(o.side) < 0) fail("A walkway's side is 'left', 'right', 'front', 'back' or 'lanes', not '" + o.side + "'");
    if (i >= n) {
      const e = r.ends[i - n];
      if (o.side === 'lanes') { e.gap = to; delete e.gapAuto; fit({ end: i - n }); }
      else if (o.side === (e.at === 'door' ? 'front' : 'back')) { sideTo(r, o.side, to); fit({ side: o.side }); }
      else fail('A lane across the room has a walkway to the lanes and one to its wall');
      return done();
    }
    if (o.side === 'lanes') fail('Lane ' + nm + " runs along the room: its sides are 'left', 'right', 'front' and 'back'");
    const me = g.lanes[i], col = me.inline ? g.lanes[me.root] : me;
    if (o.side === 'left' || o.side === 'right') {
      const cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(col), N = cols[o.side === 'left' ? p - 1 : p + 1];
      // (in a room with a set size what stands past it moves along, and the walkways nobody gave a width take the difference: fit_walkways)
      if (open || r.outline.length === 4) { const k = N ? Math.max(N.i, col.i) : -1; if (N) { r.lanes[k].gap = to; delete r.lanes[k].gapAuto; } else sideTo(r, o.side, to); if (!open) OPS.fit_walkways(ctx, { room: r.id, hold: N ? { lane: k } : { side: o.side } }); return done(); }
      const kin = g.lanes.filter((x) => x.root === col.root), wr = wallsRound(r, g, col.x0, col.x1, g.v0 + Math.min(...kin.map((x) => x.voff)), g.v0 + Math.max(...kin.map((x) => x.voff + x.len))), cur = o.side === 'left' ? col.x0 - (N ? N.x1 : wr.left) : (N ? N.x0 : wr.right) - col.x1;
      OPS.move_lane(ctx, { room: r.id, lane: col.i, by: o.side === 'left' ? to - cur : cur - to });
      return;
    }
    if (o.side === 'front') {
      if (me.inline) { r.lanes[i].inline.gap = to; return done(); }
      const doorRow = (r.ends || []).filter((e) => e.at === 'door').pop(), roots = g.lanes.filter((x) => !x.inline), was = doorRow ? (num(doorRow.gap) ? doorRow.gap : END_GAP) : g.FRONT;
      const past = open || r.outline.length < 5 || doorRow ? 0 : wallsRound(r, g, me.x0, me.x1, g.v0 + me.voff, g.v0 + me.voff + 10).front; // (a lane behind a cut-off corner: from the wall there)
      const at = roots.map((x) => (x.i === i ? to + past : was + (x.voff || 0))), lo = Math.min(...at);
      if (doorRow) doorRow.gap = lo; else sideTo(r, 'front', lo);
      roots.forEach((x, k) => { if (at[k] > lo) r.lanes[x.i].start = round(at[k] - lo); else delete r.lanes[x.i].start; });
      fit(doorRow ? { end: r.ends.indexOf(doorRow) } : { side: 'front' });
      return done();
    }
    if (!open) fail(r.name + ' has a set size: what is left behind the last pen follows from it');
    const end = (x) => (x.voff || 0) + x.len, far = Math.max(...g.lanes.map(end));
    sideTo(r, 'back', Math.max(0, to - (far - end(me))));
    done();
  },
  // a room with a set size keeps it, and its walkways give way until the lanes fit. A walkway nobody gave a width is as wide as usual or, when
  // that does not fit, narrower, all by the same share (and wide again once there is space); only when that is not enough the others give too,
  // the one just typed (hold) last. Nothing changes when the pens alone are too big for the room.
  // out: true lets the walkway behind the lanes be used up first (a lane that gets a pen more does not move the others)
  fit_walkways(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), tm = typesMap(d), h = o.hold || {};
    if (!(r.outline && r.outline.length === 4)) return;
    // (kept: the strips along the side walls that stayed a walkway when the walls got a size of their own (flSizeKeeps). Nobody typed them: they hold for as long as
    // the walkways nobody typed keep room for a door with them, and give way first when not. Worked out from that width each time, so that it comes back with the floor)
    const in0 = r.aisle ? JSON.stringify(r.aisle) : '', kp = r.aisle && r.aisle.kept, give = o.give || '', ks = kp ? ['left', 'right', 'front', 'back'].filter((k) => give.indexOf(/^(left|right)$/.test(k) ? 'w' : 'l') < 0 && num(kp[k]) && num(r.aisle[k]) && (r.aisle[k] === kp[k] || (r.aisle.auto && r.aisle.auto[k] === r.aisle[k]))) : [];
    if (ks.length) { const a = room0(r.aisle); a.auto = Object.assign({}, a.auto); ks.forEach((k) => { a[k] = kp[k]; delete a.auto[k]; }); r.aisle = a; }
    const span = (k) => Math.max(...r.outline.map((p) => p[k])) - Math.min(...r.outline.map((p) => p[k])), g0 = roomGeom(r, tm), al = aisleOf(r), a0 = room0(r.aisle), au = a0.auto || {};
    // a width worked out here is remembered next to it (auto, gapAuto): it counts as nobody's for as long as it is still that number
    const side = (k, usual) => { const mine = num(a0[k]) && au[k] !== a0[k]; return { k: k, set: mine, held: h.side === k && h.lane == null, now: a0[k], v: mine ? a0[k] : usual, to: (x, auto) => { const a = room0(r.aisle); a[k] = x; a.auto = Object.assign({}, a.auto); if (auto) a.auto[k] = x; else delete a.auto[k]; r.aisle = a; } }; };
    const gapP = (q, usual, held) => { const mine = num(q.gap) && q.gapAuto !== q.gap; return { gap: true, lane: q, set: mine, held: held, now: q.gap, v: mine ? q.gap : usual, to: (x, auto) => { q.gap = x; if (auto) q.gapAuto = x; else delete q.gapAuto; } }; };
    const across = [side('left', al.wall), side('right', al.wall)].concat(g0.lanes.filter((l) => !l.inline && l.gap != null).map((l) => gapP(r.lanes[l.i], al.between, h.lane === l.i)));
    const along = [side('front', FRONT), side('back', BACK)].concat((r.ends || []).map((e, k) => { if (e.gap != null) return gapP(e, ROW_WALK, h.end === k);
      // (a row nobody gave a walkway stands as near as in a room that grows: giving the room a size alone does not move it)
      const p = gapP(e, END_GAP, h.end === k), to = p.to; p.to = (x, auto) => { to(x, auto); if (auto && x >= END_GAP) { delete e.gap; delete e.gapAuto; } }; return p; }));
    const snap = () => JSON.stringify([r.aisle, (r.lanes || []).map((l) => [l.gap, l.gapAuto]), (r.ends || []).map((e) => [e.gap, e.gapAuto])]), was0 = snap();
    const back = (t) => { const b = JSON.parse(t), put = (q, v) => { if (v[0] == null) delete q.gap; else q.gap = v[0]; if (v[1] == null) delete q.gapAuto; else q.gapAuto = v[1]; }; if (b[0] == null) delete r.aisle; else r.aisle = b[0]; (r.lanes || []).forEach((l, i) => put(l, b[1][i])); (r.ends || []).forEach((e, i) => put(e, b[2][i])); };
    [[across, span(0), 'dW'], [along, span(1), 'dL']].forEach((q) => {
      const need = () => roomGeom(r, tm)[q[2]], fits = () => need() <= q[1] + 0.5, was = snap();
      if (need() - (o.out && q[2] === 'dL' ? al.back : 0) <= q[1] + 0.5 && !q[0].some((p) => !p.set && p.v > 0)) return;
      if (o.out && q[2] === 'dL' && need() - al.back <= q[1] + 0.5) return;
      // (a lane put against the far wall stands against it, and stays there when its pens are less deep: the walkway beside it takes the floor that is left, the other lanes stay where they are)
      const edge = () => {
        if (q[2] !== 'dW' || !across[1].set || a0.right !== 0) return; const c = roomGeom(r, tm).lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0).slice(-2), last = c.length === 2 && q[0].find((p) => p.lane === r.lanes[Math.max(c[0].i, c[1].i)]), by = q[1] - need();
        if (last && !last.set && by > 0.5) last.to(round((num(last.lane.gap) ? last.lane.gap : al.between) + by), true);
      };
      // (soft: a wall was pulled away from the pens and they stayed where they stood. What is added now takes no more of that floor than it needs: the pens stay, or move over as little as it goes)
      // (was: what the pens and walkways took across and along before. As much now, or more and it fits: nothing has to move, so a lane that only gets a name or a pen stays where it is)
      if (o.soft && o.was && give.indexOf(q[2] === 'dW' ? 'w' : 'l') < 0) { const by = need() - o.was[q[2] === 'dW' ? 0 : 1]; if (Math.abs(by) < 0.5) return; if (by > 0 && fits()) { edge(); return; } }
      const far = o.soft && q[0].every((p) => p.set || !num(p.now) || p.now >= p.v - 0.5) ? q[0].filter((p) => !p.set && num(p.now) && p.now > p.v + 0.5) : [];
      if (far.length) {
        const at = (f) => { far.forEach((p) => p.to(Math.floor(p.v + (p.now - p.v) * f), true)); return fits(); };
        if (at(1)) { edge(); return; }
        if (at(0)) { let lo = 0, hi = 1; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (at(m)) lo = m; else hi = m; } at(lo); return; }
        back(was);
      }
      if (q[2] === 'dW') (r.lanes || []).forEach((l) => { const by = need() - q[1]; if (by <= 0.5 || !num(l.gap) || l.gapOver !== l.gap || l.gap <= al.between) return; l.gap = round(Math.max(al.between, l.gap - by)); l.gapOver = l.gap; const p = q[0].find((x) => x.lane === l); if (p) p.v = l.gap; });
      const auto = q[0].filter((p) => !p.set);
      // across the room the strips along the side walls go first: a strip too narrow to walk is no walkway, so the lanes stand against the walls
      // and the walkways between them take what is left (one lane: against the first wall, one walkway beside it)
      // (always worked out from the usual widths, so that the same room gives the same walkways however often it is asked: saving a pen type once
      // turned an alley of 2 m into three strips of 66 cm)
      if (q[2] === 'dW') auto.forEach((p) => p.to(p.v, true));
      if (q[2] === 'dW' && !fits()) {
        const wl = auto.filter((p) => !p.gap), gp = auto.filter((p) => p.gap && p.v > 0), put = (ps, f) => { ps.forEach((p) => p.to(Math.floor(p.v * f), true)); return fits(); }, big = (ps, top) => { let lo = 0, hi = top; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (put(ps, m)) lo = m; else hi = m; } put(ps, lo); };
        const any = q[0].some((p) => p.gap && p.v > 0), wallsOut = () => wl.forEach((p) => p.to(0, true));
        wallsOut();
        if (wl.length && fits()) {
          if (any) { big(wl, 1); if (Math.min(...wl.map((p) => num(r.aisle[p.k]) ? r.aisle[p.k] : p.v)) < STRIP) { wallsOut(); if (gp.length) big(gp, 64); } return; }
          if (wl.length === 2) { big(wl, 1); if (r.aisle.left < 90) { /* (one lane: two strips of 75 cm are no use where one walkway of 1.5 m is) */ wl[0].to(0, true); const t = wl[1]; let lo = 0, hi = 4; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; t.to(Math.floor(t.v * m), true); if (fits()) lo = m; else hi = m; } t.to(Math.floor(t.v * lo), true); } return; }
        }
        else if (wl.length && gp.length && put(gp, 0)) { big(gp, 1); return; }
        back(was);
      }
      // (soft: what was added has to fit in; the widths that were typed stay, and the pens past the wall are said on the screen)
      for (const ps of o.soft ? [auto] : [auto, q[0].filter((p) => p.set && !p.held), q[0].filter((p) => p.set)]) {
        const mid = ps.some((p) => p.gap && p.v > 0), at = (f) => { ps.forEach((p) => p.to(Math.floor(p.v * (f > 1 && mid && !p.gap ? 1 : f)), !p.set)); return fits(); };
        if (ps !== auto) auto.forEach((p) => p.to(0, true));
        // (when somebody gave the walkway along the far wall a width, the open ones take all that is left: pens against both walls, the alley between. One that only kept its usual width does
        // not count: a room made longer and then wider is the same as one made wider and then longer)
        const fill = ps === auto && ps.length && q[0][1].set && ks.indexOf(q[2] === 'dW' ? 'right' : 'back') < 0 && ps.some((p) => p.v > 0); let lo = 0, hi = 1;
        if (ps === auto && at(1)) { if (!fill) return; while (hi < 256 && at(hi)) { lo = hi; hi *= 2; } if (hi === 256) { at(1); return; } /* (lanes without pens: no width is too much for them) */ }
        if (!ps.length || !at(0)) continue;
         for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (at(m)) lo = m; else hi = m; }
        at(lo); return;
      }
      back(was);
    });
    const hw = ks.filter((k) => /^(left|right)$/.test(k)), hl = ks.filter((k) => hw.indexOf(k) < 0), gm = roomGeom(r, tm), tw = hw.length && (gm.dW > span(0) + 0.5 || across.some((p) => p.gap && !p.set && p.lane.gap < Math.min(DOOR_PASS, al.between))), tl = hl.length && gm.dL > span(1) + 0.5;
    if (tw || tl) {
      const a = room0(r.aisle); a.auto = Object.assign({}, a.auto); (tw ? hw : []).concat(tl ? hl : []).forEach((k) => { a.auto[k] = a[k]; }); r.aisle = a; OPS.fit_walkways(ctx, Object.assign({}, o, { give: give + (tw ? 'w' : '') + (tl ? 'l' : '') }));
      /* (what does not fit in any way moves nothing: the strips are as they were too, else the door went after them into the corner) */ const g = roomGeom(r, tm); if ((tw && g.dW > span(0) + 0.5) || (tl && g.dL > span(1) + 0.5)) r.aisle = JSON.parse(in0); return;
    }
    if (snap() !== was0) { ctx.rebuild.add(r.id); ctx.changes.push('The walkways of ' + r.name + ' fit its size'); }
  },
  // the room made long (and wide) enough for every pen in it: only for a room whose size was set by hand
  fit_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (r.outline && r.outline.length > 4) {
      // (the walls that pens stand past move out, the shape stays)
      const D = derive(Object.assign({}, d, { rooms: [Object.assign({}, r, { devices: [] })] })).room[r.id], t = fitLine(r.outline, D.pens.concat(D.drawn, D.spaces || []).map((p) => [p.u - p.su / 2 - 2, p.v - p.sv / 2 - 2, p.u + p.su / 2 + 2, p.v + p.sv / 2 + 2]));
      if (!t) fail('The walls of ' + r.name + ' can’t be moved to fit its pens'); OPS.set_outline(ctx, { room: r.id, outline: t, clear: true, push: o.push }); return;
    }
    if (!(r.outline && r.outline.length === 4)) fail(r.name + ' already grows to fit its pens');
    const q = fitSize(r, typesMap(d)), W = q.W, L = q.L;
    // (with push the rooms in its way move over, as they do for a typed size)
    if (o.push) { OPS.set_room_size(ctx, { room: r.id, w: W, l: L, clear: true, push: true }); if (q.wide) OPS.fit_walkways(ctx, { room: r.id }); return; }
    const was = r.outline, wat = r.at && { x: r.at.x, z: r.at.z };
    keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; });
    const hit = wallClash(d, r); if (hit.length) { r.outline = was; if (wat) r.at = wat; fail(hit[0] + ' is in the way: ' + r.name + ' can’t grow into it'); }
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
// A lane or row that is one space goes by the name of the space, its letter is shown nowhere: a lane that asks for that letter gets it, and the space takes another one
const spaceRow = (d, x) => !!x && (x.runs || []).length === 1 && d.types.some((t) => t.space && t.id === x.runs[0].type);
// the letter the next lane gets: the first one no lane goes by (all: nor a space, for one that is not to change anything else)
export function nextLetter(d, r, all) {
  const rows = rowsOf(r), used = new Set(rowNames(r).filter((x, i) => all || !spaceRow(d, rows[i])));
  for (let k = 0; k < 702; k++) if (!used.has(letter(k))) return letter(k);
  fail('There are no letters left for another lane');
}
// a space that has the letter nm takes the letter to for it, or the first that is free. false: a lane goes by it
function freeUp(d, r, nm, to) {
  const a = rowNames(r), i = a.indexOf(nm); if (i < 0) return true; if (!spaceRow(d, rowsOf(r)[i])) return false;
  let k = 0; while (a.indexOf(letter(k)) >= 0) k++; pinNames(r); rowsOf(r)[i].name = to || letter(k); return true;
}
// what goes by the letters of the lanes goes along when they get others: the lane that stands after another, and the pens a device serves (or served, and will again)
function followNames(r, was, now) {
  const mv = (c) => { const m = /^([A-Z]+)(\d+)$/.exec(String(c)), k = m ? was.indexOf(m[1]) : -1; return k >= 0 && now[k] !== m[1] ? now[k] + m[2] : c; };
  (r.lanes || []).forEach((l) => { const k = l.inline ? was.indexOf(l.inline.of) : -1; if (k >= 0) l.inline.of = now[k]; });
  (r.devices || []).forEach((x) => { ['pens', 'away'].forEach((k) => { if (Array.isArray(x[k])) x[k] = x[k].map(mv); }); if (x.pen) x.pen = mv(x.pen); });
}
// the letter of a new lane, asked for (o.name) or the next one
function newName(d, r, o) {
  pinNames(r); const was = rowNames(r), nm = o.name ? nameVal(o.name) : nextLetter(d, r); if (!freeUp(d, r, nm)) fail('Lane ' + nm + ' is already in ' + r.name);
  followNames(r, was, rowNames(r)); return nm;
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
      out.push({ room: r.id, k: k, main: x.main, id: (src && src.id) || '', to: (src && src.to) || null, x: p.x, z: p.z, nx: n.x, nz: n.z, tx: t.x, tz: t.z, wall: x.wall, offset: x.offset, len: x.len, w: x.w, set: x.set, lim: x.lim });
    });
  });
  return out;
}
// two doors face each other across touching walls: one doorway
const doorsFace = (a, b) => a.room !== b.room && a.nx * b.nx + a.nz * b.nz < -0.98 && Math.abs((b.x - a.x) * a.nx + (b.z - a.z) * a.nz) <= LINK_GAP && Math.abs((b.x - a.x) * a.tx + (b.z - a.z) * a.tz) <= Math.min(LINK_SIDE, Math.max(40, Math.min(a.w || DOOR_W, b.w || DOOR_W) / 2));
const ptSegCm = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
// a path reaches a door when its edge passes within 70 cm of it (the paths that are suggested and drawn go by the same: one that ran past a row of doors at 1.05 m had none of them on it)
const pathReaches = (p, s) => { const lim = Math.max((p.w || 120) / 2 + 70, (s.w || 0) / 2 + 20); for (let i = 0; i < (p.pts || []).length - 1; i++) if (ptSegCm(s.x, s.z, p.pts[i], p.pts[i + 1]) <= lim) return true; return false; };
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
// a doorway stays whole while its two rooms stand wall to wall: the wall that stands at it now gets the opening, for the one that was moved or turned away with its room. That one slides
// there when it is in the same wall, else it is taken out (a main door stays)
function keepDoorways(d, touched, by) {
  const S = doorSites(d), ctx = { d: d, changes: [], rebuild: touched || new Set() }, late = (s) => (by.indexOf(s.room) >= 0 ? 1 : 0);
  S.forEach((s) => { const t = s.to && s.to.kind === 'room' ? s.to : null, o = t && S.find((x) => x.room === t.id && x.id === t.door); if (!t || (o ? s.room > o.room || doorsFace(s, o) : late(s))) return; (o ? [[s, o], [o, s]] : [[s, null]]).sort((p, q) => late(p[0]) - late(q[0]) || !!q[0].main - !!p[0].main).some((p) => throughDoor(ctx, d.rooms.find((r) => r.id === p[0].room), p[0], false, { room: t && p[1] ? p[1].room : t.id, door: p[1] && p[1].id })); });
}
// a room that got smaller or larger with its pens: does one of its doorways stand in one of the two walls only now?
function doorwayOff(d, ids) {
  const at = d.rooms.filter((r) => ids.indexOf(r.id) >= 0 && Array.isArray(r.doors)).map((r) => r.doors.filter((x) => x.to && x.to.kind === 'room').map((x) => [r.id, x.to.id])).flat(2); if (!at.length) return false;
  const S = doorSites(d, at); return S.some((s) => { const o = s.to && s.to.kind === 'room' && S.find((x) => x.room === s.to.id && x.id === s.to.door); return !!o && !doorsFace(s, o); });
}
// every link worked out again: the farmer's choices that still hold stay; doorways are found; the rest go
// by: the rooms that were turned, moved or got another size
function relinkDoors(d, touched, by) {
  const pair = (S) => S.map((s) => { const o = s.to && s.to.kind === 'room' && S.find((x) => x.room === s.to.id && x.id === s.to.door); return o && s.room < o.room && o.to && o.to.id === s.room && o.to.door === s.id ? [s, o] : null; }).filter(Boolean), joined = d.rooms.some((r) => (Array.isArray(r.doors) ? r.doors : []).some((x) => x.to && x.to.kind === 'room')), had = joined ? pair(doorSites(d)) : []; if (joined) keepDoorways(d, touched, by || []);
  const lims = new Map(); d.rooms.forEach((r) => (Array.isArray(r.doors) ? r.doors : []).forEach((x, k) => { if (num(x.lim)) lims.set(r.id + ':' + k, x.lim); delete x.lim; }));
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
  // a doorway without a width of its own is as wide as the narrower side of it leaves room for
  const has = new Map(); S.forEach((a) => { const t = next[key(a)], b = t && t.kind === 'room' && !num(a.set) ? S.find((s) => s.room === t.id && (d.rooms.find((x) => x.id === t.id).doors[s.k] || {}).id === t.door) : null; if (!b || num(b.set)) return; const m = Math.min(a.w, b.w); if (m < doorWide(a.len) || m < doorWide(b.len)) { d.rooms.find((x) => x.id === a.room).doors[a.k].lim = m; has.set(key(a), m); } });
  if (touched) S.forEach((s) => { if (lims.get(key(s)) !== has.get(key(s))) touched.add(s.room); });
  if (had.length) { const nm = (id) => d.rooms.find((x) => x.id === id).name, now = pair(doorSites(d)), on = (l, p) => l.some((q) => q[0].room === p[0].room && q[1].room === p[1].room); had.forEach((p) => { if (!on(now, p)) said.push(nm(p[0].room) + ' and ' + nm(p[1].room) + ' no longer share a doorway'); }); }
  return said;
}
// where a door leads: what it records, or else the path that reaches it (worked out as it is asked: a path being drawn or dragged
// rewrites no room), or null (nothing recorded: the outside)
export function doorTo(doc, roomId, k) {
  const s = doorSites(doc, [roomId])[k];
  if (!s) return null;
  // (a path that was chosen counts while it reaches the door; the choice stays, for when the door comes back)
  if (s.to && !(s.to.kind === 'path' && !(doc.paths || []).some((q) => q.id === s.to.id && pathReaches(q, s)))) return s.to;
  const p = (doc.paths || []).find((q) => pathReaches(q, s));
  return p ? { kind: 'path', id: p.id, auto: true } : null;
}
// the ops after which the links are worked out again (rooms, doors or paths moved, made or taken away)
const LINK_OPS = new Set(['like_room', 'room_back', 'turn_rows', 'seat_room', 'move_room', 'turn_room', 'face_room', 'move_zone', 'move_section', 'copy_room', 'remove', 'add_room', 'set_room', 'set_room_size', 'set_outline', 'fit_room', 'auto_layout', 'group', 'ungroup',
  'add_door', 'join_door', 'move_door', 'set_door', 'remove_door', 'add_path', 'remove_path', 'clear_auto_paths', 'set_path', 'link_doors', 'set_door_to']);
// a lane across behind the lanes stays there when its pens get narrower or fewer: free floor beside a longer lane that it fits on now, metres nearer the door, does not take it out of the hand
['set_run', 'set_pen_size'].forEach((k) => { const op = OPS[k]; OPS[k] = (ctx, o) => {
  const r = roomRef(ctx.d, o.room), e = rowsOf(r)[rowIndex(r, o.lane)], q = (r.ends || []).indexOf(e), at = () => roomGeom(r, typesMap(ctx.d)).ends[q].v0, v = q >= 0 && e.at !== 'door' && !e.past && (e.runs || []).length ? at() : null;
  op(ctx, o); if (v != null && e.runs.length && at() < v - 5) e.past = true;
}; });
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
  const ea = doorEdge(A.len, num(A.set) ? A.set : A.lim), eb = doorEdge(B.len, num(B.set) ? B.set : B.lim), lo = Math.max(ea - A.offset, sg > 0 ? eb - B.offset : B.offset - (B.len - eb));
  const hi = Math.min(A.len - ea - A.offset, sg > 0 ? B.len - eb - B.offset : B.offset - eb);
  dl = Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), dl));
  const gb = roomGeom(rb, typesMap(d)), ob = B.offset + sg * dl;
  if (!doorFits(gb.doors, B.wall, B.len, ob, B.set, B.k)) fail('There is a door in the way in ' + rb.name);
  const rawB = rb.doors[B.k], keepB = { id: rawB.id, to: rawB.to };
  OPS0.move_door(ctx, { room: r.id, door: k, offset: A.offset + dl }); restore(r, k, keep);
  OPS0.move_door(ctx, { room: rb.id, door: B.k, offset: ob }); restore(rb, B.k, keepB);
  ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway between ' + r.name + ' and ' + rb.name + ' moved');
};
// how wide a door is, 60 cm to 12 m; the other side of a doorway gets the same width. It stays where it is as far as the wall allows
OPS.set_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), D = g.doors[k], raw = Array.isArray(r.doors) ? r.doors[k] : null;
  if (!num(o.w) || o.w < 60 || o.w > 1200) fail('A door is 0.6 to 12 m wide');
  if (o.w > D.len) fail('That wall is ' + String(round(D.len) / 100) + ' m long');
  const keep = raw ? { id: raw.id, to: raw.to } : {}, to = keep.to && keep.to.kind === 'room' ? keep.to : null, rb = to ? d.rooms.find((x) => x.id === to.id) : null, B = rb ? doorSites(d, [rb.id]).find((s) => s.id === to.door) : null;
  const one = (room, i, kp, at) => { OPS0.move_door(ctx, { room: room.id, door: i, offset: at, w: o.w }); const nd = room.doors[i]; if (kp.id) nd.id = kp.id; if (kp.to) nd.to = kp.to; ctx.changes.pop(); };
  if (B && o.w > B.len) fail('The wall of ' + rb.name + ' is ' + String(round(B.len) / 100) + ' m long');
  one(r, k, keep, D.offset);
  if (B) {
    // (both sides have to stand in one place: what a corner moves on one side moves the other)
    const A = doorSites(d, [r.id])[k], sg = A.tx * B.tx + A.tz * B.tz < 0 ? -1 : 1, rawB = rb.doors[B.k], kb = { id: rawB.id, to: rawB.to };
    one(rb, B.k, kb, B.offset + sg * (A.offset - D.offset));
    const B1 = doorSites(d, [rb.id])[B.k], back = sg * (B1.offset - B.offset); if (Math.abs(back - (A.offset - D.offset)) > 0.5) one(r, k, keep, D.offset + back);
  }
  ctx.changes.push('Door of ' + r.name + ': ' + String(round(o.w) / 100) + ' m wide');
};
// a doorway goes as one: both sides come out, unless the other side is its room's main door
OPS.remove_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), raw = Array.isArray(r.doors) ? r.doors[k] : null;
  const to = raw && raw.to && raw.to.kind === 'room' ? raw.to : null, rb = to ? d.rooms.find((x) => x.id === to.id) : null;
  const B = rb ? doorSites(d, [rb.id]).find((s) => s.id === to.door) : null;
  // (the only door of a room without pens: that room has the door it came with again)
  const again = B && B.main && rb.doors.length === 1 && !hasPens(rb);
  if (B && B.main && !again && !g.doors[k].main) fail('This doorway is the main door of ' + rb.name + ': make another door its main door first');
  OPS0.remove_door(ctx, o);
  if (B) { if (again) { delete rb.doors; ctx.rebuild.add(rb.id); ctx.changes.push(''); } else OPS0.remove_door(ctx, { room: rb.id, door: B.k }); ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway between ' + r.name + ' and ' + rb.name + ' removed'); }
};
const hasPens = (r) => (r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length) || !!(r.pens || []).length;
// nobody has placed a door in this room yet, and no pens are numbered from the one it has
const doorUnset = (r) => !(r.door && num(r.door.offset)) && (!Array.isArray(r.doors) || (r.doors.length === 1 && !!r.doors[0].auto)) && !hasPens(r);
// a door put on a wall that stands against another room's wall goes through both: the other side is added too
// (to: only through the wall of this room, where its door that was the other side of the doorway goes)
const throughDoor = function (ctx, r, A, own, to) {
  const d = ctx.d, tm = typesMap(d);
  if (!A) return false;
  for (const q of d.rooms) {
    if (q === r || !q.at || (to && q.id !== to.room)) continue;
    const gq = roomGeom(q, tm), cps = cornersOf(q, gq);
    for (let wi = 0; wi < cps.length; wi++) {
      const e = edgeOf(cps, wi), n = dirAt(q, gq, e.nu, e.nv), t = dirAt(q, gq, e.tu, e.tv), a = worldAt(q, gq, e.a[0] + e.nu * TW, e.a[1] + e.nv * TW);
      if (A.nx * n.x + A.nz * n.z > -0.98) continue;
      const dx = A.x - a.x, dz = A.z - a.z;
      if (Math.abs(dx * n.x + dz * n.z) > LINK_GAP) continue;
      const off = dx * t.x + dz * t.z;
      const ed = doorEdge(e.len, A.set); if (e.len < DOOR_WALL || off < ed - 1 || off > e.len - ed + 1) continue;
      const at = Object.assign({ room: q.id, wall: storeWall(q, wi), offset: round(off) }, num(A.set) ? { w: A.set } : {});
      // (a room whose only door is the one it came with, and that has no pens to number from it: that door becomes this one)
      if (to) {
        const k = (q.doors || []).findIndex((x) => x.id && x.id === to.door), old = q.doors && q.doors[k];
        if (old && gq.doors[k].wall === wi) { if (!doorFits(gq.doors, wi, e.len, at.offset, A.set, k)) return false; old.offset = at.offset; delete old.auto; delete old.lim; ctx.rebuild.add(q.id); return true; }
        try { OPS0.add_door(ctx, at); } catch (err) { if (!(err instanceof Problem)) throw err; return false; }
        if (old && !gq.doors[k].main) { q.doors[q.doors.length - 1].id = old.id; if (old.to) q.doors[q.doors.length - 1].to = old.to; q.doors.splice(k, 1); } return true;
      }
      try { if (own && doorUnset(q)) OPS0.move_door(ctx, Object.assign({ door: 0 }, at)); else OPS0.add_door(ctx, at); ctx.changes.pop(); ctx.changes.push('Doorway added between ' + r.name + ' and ' + q.name); } catch (err) { if (!(err instanceof Problem)) throw err; return false; }
      return true;
    }
  }
  return false;
};
OPS.add_door = function (ctx, o) {
  OPS0.add_door(ctx, o);
  const r = roomRef(ctx.d, o.room), n = ctx.changes.length;
  if (throughDoor(ctx, r, doorSites(ctx.d, [r.id]).pop(), true)) ctx.changes.splice(n - 1, 1);
};
// a door that is there already and stands against another room's wall goes through it: the other side is added
OPS.join_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), A = doorSites(d, [r.id])[doorRef(roomGeom(r, typesMap(d)), o.door)];
  if (A && A.to && A.to.kind === 'room') return;
  if (!throughDoor(ctx, r, A)) fail('No room stands against that door of ' + r.name);
};
// a copy of a room starts with doors that lead nowhere yet, and with devices that are not connected yet: the code and the id belong to the real ones in the room it
// was copied from (with both, one stopped feed line stood on the farm twice)
OPS.copy_room = function (ctx, o) {
  const before = new Set(ctx.d.rooms.map((r) => r.id));
  (o.rooms || [o.room]).forEach((id) => OPS0.copy_room(ctx, Object.assign({}, o, { room: id }))); // (rooms: several at once. The ground of their zone grows once, for all of them)
  ctx.d.rooms.forEach((r) => { if (before.has(r.id)) return; if (Array.isArray(r.doors)) r.doors.forEach((x) => { delete x.to; }); (r.devices || []).forEach((x) => { delete x.code; x.id = newDevId(ctx.d); }); delete r.pigsGone; rowsOf(r).forEach((l) => { delete l.pigsFrom; delete l.pigsLane; }); });
};
// What is in a room as it is in another one: its lanes, rows and pillars, its size and its devices. The room keeps its name, its place, the way it
// lies and its doors (with o.doors: it gets those of the other room as well, for two rooms that had the same ones). A device both have keeps the label it
// has here; a label is never copied, it belongs to one real device (devices: false leaves all of them as they are, devices: 'keep' also keeps the ones
// of a kind the other room does not have at all: nothing that hangs there is taken down without a word). The rooms in its way move over,
// as for every change of size.
const OWN_KEYS = new Set(['id', 'name', 'num', 'code', 'section', 'zone', 'at', 'rot', 'door', 'doors', 'aside', 'devices', 'pigsGone']);
// which of the devices that hang in a room (own) is meant by each one of a list (as they hang in another room): the one in the same place, else the nearest of its kind,
// those with a code first. Each only once. Gives for every one of the list the own device, or null.
const devPairs = (own, list) => {
  const left = own.slice(), out = list.map(() => null), take = (i, x) => { out[i] = x; left.splice(left.indexOf(x), 1); };
  list.forEach((y, i) => { const x = left.find((q) => devKey(q) === devKey(y)); if (x) take(i, x); });
  const far = (a, b) => { if (a.pens && b.pens) return 1 - a.pens.filter((c) => b.pens.indexOf(c) >= 0).length / Math.max(1, a.pens.length, b.pens.length); if (a.wall != null && a.wall === b.wall) return Math.abs((a.offset || 0) - (b.offset || 0)); return num(a.u) && num(b.u) ? Math.hypot(a.u - b.u, a.v - b.v) : 1e5; };
  for (;;) { let b = null; left.forEach((x) => list.forEach((y, i) => { if (out[i] || x.kind !== y.kind) return; const f = (x.code ? 0 : 1e6) + far(x, y); if (!b || f < b.f) b = { f: f, i: i, x: x }; })); if (!b) return out; take(b.i, b.x); }
};
const devKey = (x) => JSON.stringify([x.kind, x.pens || x.pen || null, x.wall == null ? null : x.wall, x.offset == null ? null : x.offset, x.u == null ? null : x.u, x.v == null ? null : x.v]);
export const insideOf = (r) => { const o = {}; Object.keys(r).filter((k) => !OWN_KEYS.has(k)).sort().forEach((k) => { o[k] = r[k]; }); return JSON.stringify([o, (r.devices || []).map(devKey).sort()], (k, v) => (k === 'pigsFrom' || k === 'pigsLane' ? undefined : v)); };
export const doorsOf = (r) => JSON.stringify([r.door || null, (r.doors || []).map((x) => { const y = Object.assign({}, x); delete y.id; delete y.to; return y; })]);
OPS.like_room = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), s = roomRef(d, o.from);
  if (r === s) fail('That is the same room');
  // (the size a room is held at is no difference while both show the same one, and neither are the devices that stay)
  const tm = typesMap(d), a0 = roomGeom(r, tm), b0 = roomGeom(s, tm), kinds0 = (s.devices || []).map((x) => x.kind), me = Object.assign({}, r, Math.abs(a0.W - b0.W) < 1 && Math.abs(a0.L - b0.L) < 1 ? { base: s.base } : {}, o.devices === false ? { devices: s.devices } : o.devices === 'keep' ? { devices: (r.devices || []).filter((x) => kinds0.indexOf(x.kind) >= 0) } : {});
  if (insideOf(me) === insideOf(s) && (!o.doors || doorsOf(r) === doorsOf(s))) return;
  const was = JSON.stringify(r), g0 = r.at ? roomGeom(r, tm) : null, f0 = g0 && fpOf(r, g0), hit0 = f0 ? clashNames(d, r) : [], on = f0 && heldSides(d, r, f0, g0.entry);
  // (the rows of the other room run the other way, seen from its door, and its walls lie on the farm as the walls of this one do: this room takes the way it
  // lies too, half round where its door is on the opposite side. With its own way it would come out a quarter turned, across the rooms beside it. Its doors and
  // what hangs in it stay where they are on the farm)
  const gs = roomGeom(s, tm), w0 = f0 ? f0.x1 - f0.x0 : 0, l0 = f0 ? f0.z1 - f0.z0 : 0, line4 = !((r.outline || []).length > 4 || (s.outline || []).length > 4), by = !f0 || !line4 || (quarter(r) + quarter(s)) % 2 === 0 || Math.abs(gs.fw - w0) + Math.abs(gs.fl - l0) + 100 > Math.abs(gs.fl - w0) + Math.abs(gs.fw - l0) ? 0 : (() => {
    const q0 = quarter(r), q1 = quarter(s), qd = (q0 + WALL_NAMES.indexOf(g0.entry) + 4 - WALL_NAMES.indexOf(gs.entry)) % 4; return ((qd % 2 === q1 % 2 ? qd : q1) + 4 - q0) % 4;
  })();
  const turned = () => {
    const wall = (i) => (i + 4 - by) % 4, c = cornersOf(r, g0), list = g0.doors.map((x) => storeDoor(r, x)), own = Array.isArray(r.doors) && r.doors.length, set = own || (r.door && num(r.door.offset)), of = (n) => (num(n) ? wall(n) : WALL_NAMES.indexOf(n) < 0 ? n : WALL_NAMES[wall(WALL_NAMES.indexOf(n))]);
    r.rot = ((quarter(r) + by) % 4) * 90; delete r.door; r.doors = list.map((x, k) => Object.assign({}, x, { wall: WALL_NAMES[wall(wallIndex(r, c, g0.doors[k].wall))] }, set ? {} : { auto: true }));
    (r.devices || []).forEach((x) => { if (x.wall != null) x.wall = of(x.wall); if (num(x.u) && num(x.v)) { const u = x.u, v = x.v; x.u = round(by === 1 ? v : g0.L - v); x.v = round(by === 1 ? g0.W - u : u); } });
  };
  const put = () => {
    if (by) turned();
    // (another shape: its own doors stay on their walls, or on the piece of them that is left. A main door nobody has moved finds its place by the new walkways)
    if (!o.doors && ((r.outline || []).length > 4 || (s.outline || []).length > 4)) {
      const own = (r.doors || []).length ? r.doors.some((x) => !x.auto) : !!(r.door && num(r.door.offset)), side = roomGeom(r, tm).entry;
      if (own) { const q = clone(r); newLine(d, q, s.outline ? clone(s.outline) : null); r.doors = q.doors; delete r.door; } else { delete r.doors; if (side === 'front') delete r.door; else r.door = { wall: side }; }
    }
    Object.keys(r).forEach((k) => { if (!OWN_KEYS.has(k)) delete r[k]; });
    Object.keys(s).forEach((k) => { if (!OWN_KEYS.has(k)) r[k] = clone(s[k]); });
    if (o.doors) { delete r.door; if (s.door) r.door = clone(s.door); const to = (r.doors || []).map((x) => ({ k: JSON.stringify([x.wall, x.offset]), id: x.id, to: x.to })); delete r.doors; if (s.doors) r.doors = s.doors.map((x) => { const y = clone(x), w = to.find((q) => q.k === JSON.stringify([x.wall, x.offset])); delete y.id; delete y.to; if (w && w.id) y.id = w.id; if (w && w.to) y.to = w.to; return y; }); }
    if (o.devices === false) return;
    const own = devPairs(r.devices || [], s.devices || []), list = (s.devices || []).map((x, i) => { const y = clone(x), m = own[i]; delete y.code; y.id = m ? m.id : newDevId(d); if (m) ['code', 'model'].forEach((k) => { if (m[k]) y[k] = m[k]; }); return y; });
    if (o.devices === 'keep') { const codes = derive(Object.assign({}, d, { rooms: [Object.assign({}, r, { devices: [] })] })).room[r.id].pens.map((p) => p.code), kinds = list.map((y) => y.kind); (r.devices || []).forEach((x) => { if (kinds.indexOf(x.kind) >= 0) return; if (x.pens && !x.pens.some((c) => codes.some((q) => q.replace(/\d+$/, '') === c.replace(/\d+$/, '')))) return; list.push(x); }); }
    if (list.length) r.devices = list; else delete r.devices;
  };
  if (!f0) put(); else {
    if (by) { put(); r.at = { x: round(f0.x0), z: round(f0.z0) }; } else keepOrigin(d, r, put);
    holdWalls(d, r, f0, on);
    const back = (nm) => { const b = JSON.parse(was); Object.keys(r).forEach((k) => { delete r[k]; }); Object.assign(r, b); fail(nm + ' is in the way: ' + r.name + ' can’t get the size of ' + s.name); };
    const hit = clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0);
    if (hit.length) { const pushed = o.push ? pushAside(d, r, f0, hit0) : null; if (!pushed) back(hit[0]); ctx.changes.push(pushedSay(pushed)); }
  }
  ctx.rebuild.add(r.id);
  ctx.changes.push(r.name + ' is like ' + s.name);
};
// a room as it was before (o.was: the whole room as it stood then): its pens, size, doors, devices, name and place. When something stands on
// that place by now it moves aside, or the room stays where it is; it keeps the section it is in when the old one is gone.
OPS.room_back = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), w = o.was ? clone(o.was) : null; if (!w || w.id !== r.id) fail('Nobody knows how ' + r.name + ' was');
  const tm = typesMap(d); if ((w.lanes || []).concat(w.ends || []).some((l) => (l.runs || []).some((u) => u.type && !tm[u.type]))) fail('A pen type of ' + w.name + ' is gone');
  if (w.section && !(d.sections || []).some((s) => s.id === w.section)) { if (r.section) w.section = r.section; else delete w.section; }
  const now = clone(r), hit0 = r.at ? clashNames(d, r) : [], z0 = zonesLie(d), f0 = r.at ? fpOf(r, roomGeom(r, tm)) : null, set = (q) => { Object.keys(r).forEach((k) => { delete r[k]; }); Object.assign(r, clone(q)); };
  if (nameTaken(d, 'room', r.id, w.name)) w.name = now.name;
  // (a code that was typed since then stays with its device, and one that is in another room by now stays there)
  const others = d.rooms.filter((x) => x !== r), old = w.devices || [], typed = old.map((x) => (now.devices || []).find((y) => y.id === x.id && y.code)), used = typed.filter(Boolean).map((y) => y.code);
  old.forEach((x, i) => { if (typed[i]) { x.code = typed[i].code; return; } if (!x.code) return; const t = codeAt(others, x.code); if (t) ctx.changes.push(x.code + ' stays in ' + t.name); if (t || used.indexOf(x.code) >= 0) delete x.code; });
  // (the rooms that had moved over for it come back, as when it is made smaller by hand. A size that was typed pushed them by the walls: walls)
  const w0 = f0 && wallBox(r, roomGeom(r, tm)), walls = !!w0 && asides(d).some((x) => x.aside && x.aside.by === r.id && asideLive(x, w0)), B = f0 ? bringBack(d, r, walls ? w0 : f0) : null; set(w); const hits = () => (r.at ? clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0) : []);
  if (B && hits().length) { pushAside(d, r, B.f, hit0, walls); if (hits().length) B.undo(); }
  // (its zone moved over since then: on the old place the grounds of two zones would lie on each other)
  const lie = () => !!r.at && zonesLie(d).some((k) => z0.indexOf(k) < 0);
  if (hits().length || lie()) {
    // (at the corner of its place now where it has room, else as far as it pushes the others aside)
    set(Object.assign({}, w, { at: now.at, rot: now.rot })); if (now.rot == null) delete r.rot;
    const f1 = f0 && fpOf(r, roomGeom(r, tm)), c = f1 ? [[0, 0], [f0.x1 - f1.x1, 0], [0, f0.z1 - f1.z1], [f0.x1 - f1.x1, f0.z1 - f1.z1]] : [], put = (q) => { r.at = { x: round(now.at.x + q[0]), z: round(now.at.z + q[1]) }; };
    if (c.length && !c.some((q) => { put(q); return !hits().length && !lie(); })) put(c[0]);
    const h = hits(); if (h.length) { const p = f0 ? pushAside(d, r, f0, hit0) : null; if (!p) { set(now); fail(h[0] + ' is in the way: ' + r.name + ' can’t get its old size'); } ctx.changes.push(pushedSay(p)); } }
  // (a doorway it did not have then goes in the other room as well: its door would open on the wall)
  (Array.isArray(now.doors) ? now.doors : []).forEach((x) => {
    if (!x.to || x.to.kind !== 'room' || (r.doors || []).some((y) => y.id === x.id && y.to && y.to.kind === 'room' && y.to.id === x.to.id)) return;
    const q = d.rooms.find((y) => y.id === x.to.id), k = q ? (q.doors || []).findIndex((y) => y.id === x.to.door && y.to && y.to.id === r.id) : -1; if (k < 0) return;
    if (q.doors[k].main) delete q.doors[k].to; else q.doors.splice(k, 1); ctx.rebuild.add(q.id); ctx.changes.push(r.name + ' and ' + q.name + ' no longer share a doorway');
  });
  ctx.rebuild.add(r.id); ctx.site = true;
  ctx.changes.push(r.name + ' is as it was');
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
  if (o.w !== undefined) { if (o.w === null) w = undefined; else { if (!num(o.w) || o.w < 60 || o.w > 2000) fail('A path is 0.6 to 20 m wide'); w = round(o.w); } }
  p.pts = pts;
  if (w == null || w === 120) delete p.w; else p.w = w;
  if (!o.keep) { delete p.auto; delete p.join; } // (keep: it only followed another path, so a suggested one is still suggested)
  ctx.info = { id: p.id }; ctx.site = true;
  ctx.changes.push('Path changed');
};

// applyOps(doc, ops) -> { doc, changes, problems, rebuild, moved, gone, made }
// Each op is checked before it changes anything; one that cannot apply is skipped and reported in plain words.
// opts.mutate edits the document in place (the page does this so it can keep what it drew).
export function applyOps(doc, ops, opts) {
  const at0 = (ops || []).length > 1 && placesOf(doc), res = applyOpsRaw(doc, ops, opts), way = (c) => / moved over to make room$/.test(c);
  // (several rooms made way for several steps: one line names them all)
  if (at0 && res.changes.filter(way).length > 1) { const l = asideNames(res.doc, at0), i = res.changes.findIndex(way); if (l.length && !ops.some((o) => o && /^(copy|add)_room$/.test(o.op))) res.changes = res.changes.filter((c, k) => k === i || !way(c)).map((c) => (way(c) ? pushedSay(l) : c)); }
  if ((ops || []).some((o) => o && LINK_OPS.has(o.op)) || res.changes.some(way) || doorwayOff(res.doc, res.rebuild)) { const touched = new Set(res.rebuild); try { const by = (ops || []).map((o) => (o.op === 'room_back' ? /* (its doorways are where it had them: the other room follows) */ ((res.doc.rooms.find((r) => r.id === o.room) || {}).doors || []).map((x) => x.to && x.to.id) : [o.room, o.with, o.rooms])).flat(2), said = relinkDoors(res.doc, touched, res.doc.rooms.filter((r) => by.indexOf(r.id) >= 0 || by.indexOf(r.name) >= 0).map((r) => r.id)); if (!res.changes.some((c) => /^Doorway added between/.test(c))) said.forEach((c) => res.changes.push(c)); } catch (e) { if (e instanceof Problem) res.problems.push(e.problem); else throw e; } res.rebuild = Array.from(touched); }
  return res;
}
// the grounds of zones that lie on each other, as pairs of ids
const zonesLie = (d) => { const Z = boxesOf(d).zone, l = d.zones.filter((z) => Z[z.id] && Z[z.id].hull); return l.map((z, i) => l.slice(i + 1).filter((q) => hitBox(Z[z.id].hull, Z[q.id].hull)).map((q) => z.id + ' ' + q.id)).flat(); };
const putBack = (d, was) => ['rooms', 'zones', 'sections'].forEach((k, i) => { const old = d[k].slice(); d[k].length = 0; was[i].forEach((q) => { const x = old.find((y) => y.id === q.id) || {}; Object.keys(x).forEach((j) => { delete x[j]; }); d[k].push(Object.assign(x, q)); }); });
function applyOpsRaw(doc, ops, opts) {
  const d = opts && opts.mutate ? doc : clone(doc);
  const ctx = { d: d, changes: [], problems: [], rebuild: new Set(), moved: new Set(), gone: new Set(), made: [], rebuildAll: false, info: null };
  (ops || []).forEach((o, i) => {
    const fn = o && OPS[o.op];
    if (!fn) { ctx.problems.push(o && o.op ? "Unknown op '" + o.op + "'" : 'Op ' + (i + 1) + ' has no name'); return; }
    const had = awayIn(d);
    // (a size given or taken away counts as growing too: the wall by the door stays where it is, so a room keeps its place on a corridor)
    const go = () => { try { keepPigs(ctx, o, () => keepServing(ctx, o, () => zonesAside(ctx, o, () => (GROW_OPS.has(o.op) || (o.op === 'set_room' && o.base !== undefined && o.aLeft == null) ? growing(ctx, o, fn) : holding(ctx, o, fn))))); } catch (e) { if (e instanceof Problem) ctx.problems.push(e.problem); else throw e; } };
    // (what a room had pushed away and that came back would lie on the ground of a zone: it stays where it is instead)
    const was = d.zones.length > 1 && asides(d).some((x) => x.aside) ? JSON.stringify([d.rooms, d.zones, d.sections]) : '', on0 = was ? zonesLie(d) : [], n = ctx.changes.length, m = ctx.problems.length; cameBack = false; go();
    if (was && cameBack && zonesLie(d).some((k) => on0.indexOf(k) < 0)) {
      const again = (b) => { putBack(d, JSON.parse(was)); ctx.changes.length = n; ctx.problems.length = m; cameBack = false; noBack = b; try { go(); } finally { noBack = false; } };
      again(true); if (ctx.problems.length > m || zonesLie(d).some((k) => on0.indexOf(k) < 0)) again(false);
    }
    awayOut(d, o.room == null || ctx.rebuildAll ? d.rooms : d.rooms.filter((r) => had.has(r) || ctx.rebuild.has(r.id) || r.id === o.room || r.name === o.room));
  });
  return { doc: d, changes: ctx.changes, problems: ctx.problems, rebuild: Array.from(ctx.rebuild), rebuildAll: ctx.rebuildAll, moved: Array.from(ctx.moved), gone: Array.from(ctx.gone), made: ctx.made, info: ctx.info, slid: ctx.slid || null };
}

export const ENGINE_OPS = Object.keys(OPS);
