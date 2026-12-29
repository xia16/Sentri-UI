// Round 38, paths. An end that looks joined to a door or to another path is joined to it in the document, whatever a hand does to paths and rooms; a point held over a room does not lay the path through it
import test from 'node:test'; import assert from 'node:assert/strict';
import { page, farm, E, inside } from './_pathpage.mjs';
const room = (H, n) => H.doc.rooms.find((r) => r.name === n), W = (p) => p.w || 120, json = (H) => JSON.stringify(H.doc.paths);
const near = (q, a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = x * x + z * z, t = l ? Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * z) / l)) : 0; return Math.hypot(q[0] - a[0] - t * x, q[1] - a[1] - t * z); };
const foot = (q, p) => Math.min(...p.pts.slice(1).map((b, i) => near(q, p.pts[i], b)));
// the ends that look joined and are not: within 85 cm of a door, or on the ground of another path but off its middle line. A suggested path may serve a door it runs past
const short = (H) => { const M = H.doc, S = E.doorSites(M), out = []; M.paths.forEach((p) => [p.pts[0], p.pts[p.pts.length - 1]].forEach((q, i) => {
  const d = S.map((s) => ({ s, d: Math.hypot(s.x - q[0], s.z - q[1]) })).sort((a, b) => a.d - b.d)[0], to = d && p.auto && d.d <= 86 ? E.doorTo(M, d.s.room, d.s.k) : null; if (d && (d.d <= 35 || (to && to.kind === 'path' && to.id === p.id))) return;
  const w = M.paths.filter((o) => o.id !== p.id).map((o) => ({ o, d: foot(q, o) })).sort((a, b) => a.d - b.d)[0]; if (w && w.d <= 3) return;
  if (d && d.d <= 84) out.push(p.id + '/' + i + ' ' + Math.round(d.d) + ' cm from a door of ' + d.s.room); else if (w && w.d <= W(w.o) / 2 - 5) out.push(p.id + '/' + i + ' ' + Math.round(w.d) + ' cm from the line of ' + w.o.id); })); return out; };
const rnd = (seed) => { let v = seed; return () => (v = (v * 1103515245 + 12345) % 2147483648) / 2147483648; };

test('path ends: whatever is done to paths, doors and rooms, an end that looks joined is joined, and no path runs through a room', () => {
  let n = 0;
  for (let s = 1; s <= 60; s++) {
    const R = rnd(s * 7919), H = page(farm()), did = [], pick = (l) => l[Math.floor(R() * l.length)], v = (a, b) => Math.round((a + R() * (b - a)) * 10) / 10, D = () => H.P.pathDoorSpots(), any = () => pick(H.doc.paths);
    const A = [
      () => { H.suggest(); return 'suggest'; }, () => { const r = pick(H.doc.rooms), x = v(-8, 8), z = v(-8, 8); H.rooms([{ op: 'move_room', room: r.id, at: { x: r.at.x + x * 100, z: r.at.z + z * 100 } }]); return 'move ' + r.name + ' ' + [x, z]; }, () => { const r = pick(H.doc.rooms); H.rooms([{ op: 'turn_room', room: r.id }]); return 'turn ' + r.name; },
      () => { const r = pick(H.doc.rooms); H.step(() => { H.P.op({ op: 'remove', rooms: [r.id] }); H.P.pathFollow(); }); return 'delete ' + r.name; }, () => { const a = pick(D()), b = pick(D()); H.draw([[a.sx, a.sz], [b.sx, b.sz]]); return 'draw ' + a.rid + ' to ' + b.rid; }, () => { const L = [[v(-10, 150), v(-55, 25)], [v(-10, 150), v(-55, 25)]]; H.draw(L); return 'draw ' + JSON.stringify(L); },
      () => { const p = any(), x = v(-6, 6), z = v(-6, 6); H.pull(p.id, x, z); return 'pull ' + p.id + ' ' + [x, z]; }, () => { const p = any(), i = Math.floor(R() * p.pts.length), x = p.pts[i][0] / 100 + v(-5, 5), z = p.pts[i][1] / 100 + v(-5, 5); H.point(p.id, i, x, z); return 'point ' + p.id + '.' + i + ' ' + [x, z]; }, () => { const p = any(); H.del(p.id); return 'delete ' + p.id; },
      () => { const p = any(), w = pick([80, 200, 300, 500]); H.step(() => { H.P.pathSel = p.id; H.P.pathSetW(w); }); return 'width ' + p.id + ' ' + w; }];
    if (s % 2) did.push(A[0]()); else { did.push(A[4]()); did.push(A[5]()); }
    for (let k = 0; k < 6; k++) { if (!H.doc.paths.length) break; const f = pick(A); try { did.push(f()); } catch (e) { if (/No space|two points|setAt|pathsBy/.test(e.message)) break; throw e; } n++; assert.deepEqual(short(H), [], 'seed ' + s + ': ' + did.join('; ')); H.doc.paths.forEach((p) => assert.ok(!inside(H, p), 'seed ' + s + ': ' + did.join('; ') + ': ' + p.id + ' ' + JSON.stringify(p.pts))); }
  }
  assert.ok(n > 200, n + ' changes');
});
test('a path to the door of a room that is deleted stays as it was drawn, and joins the door again when the room is back or another one stands there', () => {
  const H = page(farm()), r = room(H, 'Nursery 1'), at = { x: r.at.x, z: r.at.z }, p = H.draw([H.spot('Gestation 1'), H.spot('Nursery 1')]), was = JSON.stringify(p.pts), d0 = H.json(), door = () => E.doorSites(H.doc, [room(H, 'Nursery 1').id])[0], ends = () => { const q = H.doc.paths.find((o) => o.id === p.id).pts; return [q[0], q[q.length - 1]]; }, gap = () => Math.min(...ends().map((e) => Math.hypot(e[0] - door().x, e[1] - door().z)));
  assert.ok(gap() <= 35); H.step(() => { H.P.op({ op: 'remove', rooms: [r.id] }); H.P.pathFollow(); }); assert.equal(JSON.stringify(H.doc.paths.find((o) => o.id === p.id).pts), was, 'the path stays'); assert.deepEqual(short(H), []);
  H.suggest(); assert.equal(JSON.stringify(H.doc.paths.find((o) => o.id === p.id).pts), was, 'Suggest paths leaves it'); assert.deepEqual(short(H), []); H.doc.paths.forEach((q) => assert.ok(!inside(H, q))); H.undo();
  // another room there, its door 0, 45 or 80 cm beside the place of the old one: the end that is free there goes to its door
  const e0 = H.doc.paths.find((o) => o.id === p.id).pts.slice(-1)[0], d1 = H.json(); [0, 45, 80, -60].forEach((by) => { H.step(() => { H.P.op({ op: 'add_room', name: 'Nursery 1', zone: r.zone || undefined, at: { x: e0[0] - 135 + by, z: at.z }, size: { w: 500, l: 4180 }, door: { wall: 'south' } }); H.P.pathFollow(); }); assert.ok(Math.abs(door().x - e0[0] - by) <= 5, 'its door stands at ' + door().x); assert.ok(gap() <= 35, by + ': ' + Math.round(gap()) + ' cm from the door ' + json(H)); assert.deepEqual(short(H), []); H.doc.paths.forEach((q) => assert.ok(!inside(H, q))); H.undo(); assert.equal(H.json(), d1); });
  H.undo(); assert.equal(H.json(), d0, 'Undo');
});
test('A14: a point of a path dropped in a room, against its wall or in a gap too narrow for it does not lay the path through rooms', () => {
  const H = page(farm()), p = H.draw([H.spot('Gestation 1'), H.spot('Nursery 2')]), i = 1, d0 = json(H); assert.ok(p);
  [[67.5, -20], [50, -6], [73.6, -20], [67.5, 0.3], [115, -30], [125.8, -20], [89, -49.8]].forEach(([x, z]) => { H.point(p.id, i, x, z); H.doc.paths.forEach((q) => assert.ok(!inside(H, q), [x, z] + ' ' + JSON.stringify(q.pts))); H.undo(); assert.equal(json(H), d0); });
  H.point(p.id, i, 20, 9); assert.notEqual(json(H), d0, 'on free ground it goes where it is put');
});
test('A15: a wide path lies on the highest ground under its whole width', () => {
  const H = page(farm()), P = H.P; P.Y = { YS: 0.3, YZ: 0.15 }; H.draw([H.spot('Gestation 1'), H.spot('Nursery 2')]);
  const low = (pts, w) => { const G = P.pathPieces(pts, w, [], []); let n = 0; G.legs.filter((l) => Math.abs(l.dy) < 0.001).forEach((l) => { for (let i = 0; i < 20; i++) [-0.45, -0.2, 0, 0.2, 0.45].forEach((k) => { const s = (i / 19 - 0.5) * l.len * 0.98, c = Math.cos(l.ry), d = -Math.sin(l.ry); if (P.pathY(l.x + c * s - d * k * w, l.z + d * s + c * k * w) > l.y + 0.001) n++; }); }); return n; };
  const pts = P.pathPts(H.doc.paths[0]); [1.2, 3, 5, 10].forEach((w) => assert.equal(low(pts, w), 0, w + ' m wide')); const z = P.rectOf('zone', H.doc.zones[0].id); [1.2, 3, 6].forEach((w) => { assert.equal(low([{ x: z.x0 - 10, z: z.z1 + 1 }, { x: z.x1 + 10, z: z.z1 + 1 }], w), 0, 'beside the zone, ' + w); assert.ok(P.pathPieces([{ x: z.x0 - 10, z: z.z1 + 8 }, { x: z.x1 + 10, z: z.z1 + 8 }], w, [], []).legs.every((l) => Math.abs(l.y - 0.06) < 0.001), 'clear of the zone it lies on the grass'); });
});
test('A16: after a suggested path was deleted, a room that is turned gets a way that leads to the others, and the deleted one stays away', () => {
  const H = page(farm()); H.suggest(); const q = H.doc.paths.find((p) => p.pts.some((t) => t[0] > 13500)); assert.ok(q); H.del(q.id); H.rooms([{ op: 'turn_room', room: H.id('Nursery 2'), by: 180 }]);
  const R = H.P.pathRoad(), ends = (p) => [p.pts[0], p.pts[p.pts.length - 1]], meet = (p, o) => ends(p).some((e) => foot(e, o) <= W(o) / 2) || ends(o).some((e) => foot(e, p) <= W(p) / 2); H.doc.paths.forEach((p) => assert.ok(H.doc.paths.some((o) => o !== p && meet(p, o)) || ends(p).some((e) => e[1] > R.z * 100 - 100), p.id + ' leads to nothing ' + JSON.stringify(p.pts)));
  assert.ok(!H.doc.paths.some((p) => p.pts.some((t) => t[0] > 13700 && t[1] < -2000)), 'the deleted one stays away');
});
test('A17: Suggest paths once more: the same paths, and the message says so, without an Undo', () => {
  const H = page(farm()), said = []; H.P.showToast = (t, a, b) => said.push([t, !b]); H.suggest(); const p = json(H); H.suggest(); assert.equal(json(H), p); assert.match(said[0][0], /^\d+ paths added for \d+ rooms/); assert.equal(said[0][1], true); assert.match(said[1][0], /^No new paths/); assert.equal(said[1][1], false);
  H.rooms([{ op: 'move_room', room: H.id('Nursery 2'), at: { x: room(H, 'Nursery 2').at.x + 600, z: room(H, 'Nursery 2').at.z } }]); H.del(H.doc.paths[0].id); H.suggest(); assert.match(said.pop()[0], /^1 path added/);
});
