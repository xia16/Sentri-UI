// Round 41: paths, doors, the shape of rooms, rooms made alike
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../layout.engine.js'; import { page, farm, inside } from './_pathpage.mjs';
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const drawn = (H) => JSON.stringify(H.doc.paths.filter((p) => !p.auto).map((p) => p.pts)), turn = (H, by) => H.rooms([{ op: 'turn_room', room: H.id('Gestation 2'), by }]);
test('E13: Delete corner fills a notch and takes away a part that stands out, from any of its own corners', () => {
  const R = [[0, 0], [1000, 0], [1000, 2000], [0, 2000]], area = (p) => Math.abs(E.polyArea(p));
  for (const [cm, a, b] of [[-400, 300, 700], [-100, 250, 750], [200, 300, 700], [-300, 100, 900]]) { const U = E.cutWall(R, 2, a, b, cm); assert.equal(U.length, 8); [3, 4, 5, 6].forEach((i) => { const t = E.dropCorner(U, i); assert.equal(t.length, 4, cm + ' corner ' + i); assert.equal(area(t), area(R)); }); }
  // never less than half of the room: a corner of the room beside a part that stands out
  const O = E.cutWall(R, 2, 0, 400, 300); O.forEach((_, i) => { const t = E.stepCorner(O, i) && E.dropCorner(O, i); if (t) assert.ok(area(t) * 2 >= area(O)); });
});
test('E14: a path goes along with a turned room from the way it was drawn: its other legs stay, it is not wound round the room, and turned back it is as drawn', () => {
  for (const by of [180, 90]) for (const f of [(a, b) => [a, [a[0], 7], [b[0], 7], b], (a, b) => [b, [b[0], 9], [a[0] + 5, 9], [a[0] + 5, 4], [a[0], 4], a], (a, b) => [b, [b[0], 9]]]) {
    const H = page(farm()), a = H.spot('Gestation 1'), b = H.spot('Gestation 2'); assert.ok(H.draw(f(a, b))); const was = drawn(H);
    for (let k = 1; k <= 360 / by; k++) { turn(H, by); const p = H.doc.paths[0]; assert.ok(!inside(H, p)); assert.ok(p.pts.length <= JSON.parse(was)[0].length + 3, 'not wound round: ' + JSON.stringify(p.pts)); if (by === 180 && k === 1 && a[1] < 1 && JSON.parse(was)[0].length > 3) assert.ok(p.pts.some((q, i) => i && p.pts[i - 1][1] === q[1] && q[1] >= 400), 'the leg in front stays'); }
    assert.equal(drawn(H), was); assert.ok(!H.doc.paths[0].led);
  }
});
test('E14: a room put on a path and taken away again leaves it as it was drawn; what was changed by hand since is the drawing', () => {
  const H = page(farm()), a = H.spot('Gestation 1'), b = H.spot('Gestation 2'); H.draw([a, [a[0], 20], [b[0], 20], b]); const was = drawn(H), r = H.id('Quarantine 1'), put = (x, z) => H.rooms([{ op: 'move_room', room: r, at: { x, z } }]);
  put(2000, 1500); assert.notEqual(drawn(H), was); put(6000, 3000); assert.equal(drawn(H), was);
  put(2000, 1500); const id = H.doc.paths[0].id; H.P.op({ op: 'set_path', id, pts: H.doc.paths[0].pts.map((q) => (q[1] > 1000 ? [q[0], 1200] : q)) }); const own = drawn(H); put(6000, 3000); assert.equal(drawn(H), own);
});
test('a path that lies wholly under a room now, with no way round, goes and is named; nothing is said about points', () => {
  const H = page(farm()), said = []; H.P.showToast = (t) => said.push(t); const g = H.P.fp(H.doc.rooms.find((q) => q.name === 'Gestation 1')), x = g.x1 + 1.1, z = g.z1 - 12; H.draw([[x, z], [x, z + 4]]);
  H.rooms([{ op: 'set_room_size', room: H.id('Gestation 1'), w: Math.round((g.x1 - g.x0) * 100) + 160, l: Math.round((g.z1 - g.z0) * 100), clear: true, push: true }]); assert.equal(H.doc.paths.length, 0); assert.deepEqual(said, ['The path under Gestation 1 is gone']); H.undo(); assert.equal(H.doc.paths.length, 1);
});
test('E16: a walkway along a row does not run on beside another path with less than 30 cm between them', () => {
  for (const w of [120, 200, 250, 300, 400]) {
    const H = page(farm()); H.suggest(); const p = H.doc.paths.find((q) => q.pts.some((v, i) => i && v[1] === q.pts[i - 1][1] && Math.min(v[0], q.pts[i - 1][0]) < 2000 && Math.max(v[0], q.pts[i - 1][0]) > 2000)); H.step(() => { H.P.pathSel = p.id; H.P.pathSetW(w); }); H.suggest(); const L = [];
    H.doc.paths.forEach((q) => q.pts.slice(1).forEach((b, i) => { const a = q.pts[i]; if (a[1] === b[1]) L.push({ id: q.id, z: a[1], lo: Math.min(a[0], b[0]), hi: Math.max(a[0], b[0]), w: q.w || 120 }); }));
    L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (a.id !== b.id && Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) > 200) assert.ok(Math.abs(a.z - b.z) > (a.w + b.w) / 2 + 28, w + ': ' + JSON.stringify([a, b])); }));
  }
});
test('E17: a door leads to the path that was chosen while that path reaches it, and to it again when it does so again', () => {
  const d = farm(); run(d, [{ op: 'add_path', id: 'p1', pts: [[400, -3700], [4000, -3700]] }]); const r = d.rooms.find((q) => q.name === 'Gestation 2'); run(d, { op: 'add_door', room: r.id, wall: 'back', offset: 700 }); const k = E.doorSites(d, [r.id]).length - 1; run(d, { op: 'set_door_to', room: r.id, door: k, to: { kind: 'path', id: 'p1' } }); assert.equal(E.doorTo(d, r.id, k).id, 'p1');
  const p = d.paths[0].pts; run(d, { op: 'set_path', id: 'p1', pts: [[400, -5000], [4000, -5000]] }); assert.equal(E.doorTo(d, r.id, k), null); const s = E.doorSites(d, [r.id])[k]; run(d, { op: 'add_path', id: 'p2', pts: [[s.x, s.z], [s.x, s.z - 300]].map((q) => q.map(Math.round)) }); assert.equal(E.doorTo(d, r.id, k).id, 'p2');
  const opt = E.doorOptions(d, r.id, k).filter((q) => q.kind === 'path').map((q) => q.id); assert.ok(opt.indexOf('p2') >= 0); run(d, { op: 'set_path', id: 'p1', pts: p }); assert.equal(E.doorTo(d, r.id, k).id, 'p1');
});
test('E10, E32: a room is the same when only the size it is held at, or devices that stay, make the difference; a real difference is copied', () => {
  const d = farm(), a = d.rooms.find((q) => q.name === 'Farrowing Room 1'), b = d.rooms.find((q) => q.name === 'Farrowing Room 2'), like = (o) => run(d, Object.assign({ op: 'like_room', room: a.id, from: b.id, push: true }, o)).changes;
  assert.deepEqual(like({ devices: 'keep' }), []); const g = E.roomGeom(b, E.typesMap(d)); run(d, { op: 'set_room', room: b.id, base: { w: Math.round(g.W), l: Math.round(g.L) } }); const was = JSON.stringify(a); assert.deepEqual(like({ devices: 'keep' }), []); assert.equal(JSON.stringify(a), was);
  b.devices = (b.devices || []).slice(1); assert.deepEqual(like({ devices: 'keep' }), []); assert.equal(JSON.stringify(a), was); assert.notDeepEqual(like({ devices: true }), []);
  run(d, { op: 'set_room', room: b.id, base: { w: Math.round(g.W), l: Math.round(g.L) + 300 } }); assert.notDeepEqual(like({ devices: 'keep' }), []); assert.equal(Math.round(E.roomGeom(a, E.typesMap(d)).L), Math.round(E.roomGeom(b, E.typesMap(d)).L));
});
