// Round 37: paths. Two suggested ways never lie side by side, no way leads nowhere, the rooms without a way are named, and a door that a drawn way ran past stays joined to it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { page, farm, E, inside } from './_pathpage.mjs';
const names = farm().rooms.map((r) => r.name), len = (p) => p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - p.pts[i][0], b[1] - p.pts[i][1]), 0);
// parts of two ways that run the same way on top of one another for more than a door's width
const twice = (doc) => {
  const L = [], out = []; (doc.paths || []).forEach((p) => p.pts.slice(1).forEach((b, i) => { const a = p.pts[i], ax = Math.abs(a[1] - b[1]) < 3 ? 0 : Math.abs(a[0] - b[0]) < 3 ? 1 : -1; if (ax >= 0) L.push({ id: p.id, ax, c: (a[1 - ax] + b[1 - ax]) / 2, s0: Math.min(a[ax], b[ax]), s1: Math.max(a[ax], b[ax]), w: p.w || 120 }); }));
  L.forEach((p, i) => L.slice(i + 1).forEach((q) => { if (p.ax === q.ax && p.id !== q.id && Math.abs(p.c - q.c) < (p.w + q.w) / 2 - 6 && Math.min(p.s1, q.s1) - Math.max(p.s0, q.s0) > Math.max(p.w, q.w) * 0.75 + 20) out.push(p.id + ' and ' + q.id); })); return out;
};
const roomy = (seed) => { let v = seed; return () => (v = (v * 1103515245 + 12345) % 2147483648) / 2147483648; };
const own = (rooms, zones) => { const d = JSON.parse(JSON.stringify(farm())); d.rooms = []; d.sections = []; d.zones = zones || []; d.paths = []; const r = E.applyOps(d, rooms.map((q, i) => ({ op: 'add_room', id: 'r' + i, name: q[0], zone: q[1], at: { x: q[2] * 100, z: q[3] * 100 } }))); assert.deepEqual(r.problems, []); const H = page(r.doc); H.P.sample = false; H.P.showToast = (t) => { H.said = t; }; return H; };
const move = (H, n, dx, dz) => { const r = H.doc.rooms.find((q) => q.name === n); return H.rooms([{ op: 'move_room', room: r.id, at: { x: r.at.x + dx * 100, z: r.at.z + dz * 100 } }]); };
const on = (H, n) => { const w = H.doc.paths.map((p) => ({ pts: H.P.pathPts(p), w: H.P.pathWm(p) })), id = H.id(n); return H.E.doorSites(H.doc).some((s) => s.room === id && H.P.pathOnOne({ x: s.x / 100, z: s.z / 100 }, w)); };
const joins = (H) => H.doc.paths.filter((p) => p.join);

test('suggested ways do not run on beside one another, also after a room is turned or moved', () => {
  { const H = page(farm()); H.suggest(); assert.deepEqual(twice(H.doc), []); }
  names.forEach((n) => { const H = page(farm()); H.suggest(); H.rooms([{ op: 'turn_room', room: H.id(n) }]); assert.deepEqual(twice(H.doc), [], n + ' turned'); });
  const R = roomy(7); for (let k = 0; k < 15; k++) { const H = page(farm()), did = []; for (let i = 0; i < 3; i++) { const n = names[Math.floor(R() * names.length)], x = Math.round((R() - 0.5) * 16), z = Math.round((R() - 0.5) * 16); did.push(n + ' ' + x + ' ' + z); move(H, n, x, z); } H.suggest(); assert.deepEqual(twice(H.doc), [], did.join('; ')); }
});
test('on a farm of one\'s own quarantine gets no way that leads nowhere, and it is named', () => {
  const H = own([['Room 1', 'm', 0, 0], ['Room 2', 'm', 12, 0], ['Room 3', 'm', 24, 0], ['Quarantine 1', 'q', 10, -40]], [{ id: 'm', name: 'Main' }, { id: 'q', name: 'Quarantine' }]);
  H.suggest(); assert.ok(H.doc.paths.length > 0 && H.doc.paths.every((p) => len(p) > 200)); assert.deepEqual(H.P.pathNone(), ['Quarantine 1']); assert.match(H.said, /^1 path added for 3 rooms · No path to Quarantine 1$/);
  // a way to it that is drawn by hand: nothing to say any more
  H.draw([H.spot('Quarantine 1'), H.spot('Room 2')]); H.suggest(); assert.deepEqual(H.P.pathNone(), []); assert.ok(!/No path/.test(H.said), H.said);
});
test('Suggest paths names the rooms without a way: one, two, more, and a farm of one room', () => {
  const H = page(farm()); H.P.showToast = (t) => { H.said = t; }; H.suggest(); assert.deepEqual(H.P.pathNone(), ['Gestation 3']); assert.match(H.said, / added for 10 rooms · No path to Gestation 3$/);
  const A = own([['Room 1', '', 0, 0]]); A.suggest(); assert.equal(A.doc.paths.length, 0); assert.equal(A.said, 'A path joins rooms: there is only one yet');
  const B = own([['Room 1', '', 0, 0], ['Room 2', '', 12, 0]]); B.suggest(); assert.equal(B.said, '1 path added for 2 rooms');
});
test('a door that a drawn way runs past stays joined when its room is moved back or turned, and the piece goes when the room comes back', () => {
  const H = page(farm()); H.draw([[2, 1], [80, 1]]); const was = H.json(); assert.ok(on(H, 'Gestation 1'));
  move(H, 'Gestation 1', 0, -4); assert.equal(joins(H).length, 1); assert.ok(on(H, 'Gestation 1')); assert.ok(len(joins(H)[0]) < 600); const at = H.json();
  H.undo(); assert.equal(H.json(), was, 'one step back takes both'); H.redo(); assert.equal(H.json(), at);
  move(H, 'Gestation 1', 0, -2); assert.equal(joins(H).length, 1); assert.ok(on(H, 'Gestation 1')); move(H, 'Gestation 1', 0, 6); assert.equal(joins(H).length, 0, 'back: the piece is gone'); assert.ok(on(H, 'Gestation 1'));
  H.rooms([{ op: 'turn_room', room: H.id('Gestation 1'), by: 180 }]); assert.equal(joins(H).length, 1); assert.ok(on(H, 'Gestation 1')); assert.ok(!inside(H, joins(H)[0])); H.rooms([{ op: 'turn_room', room: H.id('Gestation 1'), by: 180 }]); assert.equal(joins(H).length, 0);
});
test('the same when the way itself is pulled away, bent or deleted; a piece in the hand is a way like the others', () => {
  const H = page(farm()), p = H.draw([[2, 1], [80, 1]]), row = ['Gestation 1', 'Gestation 2', 'Sick room', 'Farrowing Room 1', 'Farrowing Room 2'].filter((n) => names.indexOf(n) >= 0); assert.ok(row.length >= 3 && row.every((n) => on(H, n)));
  H.pull(p.id, 0, 5); assert.ok(joins(H).length >= 3); row.forEach((n) => assert.ok(on(H, n), n)); H.pull(p.id, 0, -5); assert.equal(joins(H).length, 0);
  H.pull(p.id, 0, 5); const n = joins(H).length; { const j = joins(H)[0]; H.point(j.id, 1, j.pts[0][0] / 100, 9); assert.ok(!H.doc.paths.find((q) => q.id === j.id).join); assert.equal(joins(H).length, n - 1); H.undo(); }
  // a room that is taken away takes its piece along; so does the way
  H.step(() => { H.P.op({ op: 'remove', rooms: [H.id('Gestation 1')] }); H.P.pathFollow(); }); assert.equal(joins(H).length, n - 1); H.del(p.id); assert.equal(H.doc.paths.length, 0);
  // Suggest paths takes the pieces over
  H.undo(); H.undo(); H.suggest(); assert.equal(joins(H).length, 0); row.forEach((m) => assert.ok(on(H, m), m)); assert.deepEqual(twice(H.doc), []);
});
test('whatever is moved, turned and pulled: a door that was on a drawn way is on one, or its room is named', () => {
  const R = roomy(11); for (let k = 0; k < 30; k++) {
    const H = page(farm()); let said = ''; H.P.showToast = (t) => { said = t; }; H.draw(k % 2 ? [[2, 1], [135, 1]] : [[30, 1.2], [112, 1.2]]); const p = H.doc.paths[0]; if (!p) continue;
    for (let i = 0; i < 5; i++) {
      const was = names.filter((n) => on(H, n)), before = H.json(), n = names[Math.floor(R() * names.length)], x = Math.round((R() - 0.5) * 20), z = Math.round((R() - 0.5) * 20), what = Math.floor(R() * 3); said = '';
      if (what === 0) H.rooms([{ op: 'turn_room', room: H.id(n) }]); else if (what === 1 && H.doc.paths.some((q) => q.id === p.id)) H.pull(p.id, 0, z / 2); else move(H, n, x, z);
      const say = k + '.' + i + ' ' + ['turn ' + n, 'pull ' + z / 2, 'move ' + n + ' ' + x + ' ' + z][what]; was.forEach((m) => assert.ok(on(H, m) || said.indexOf('No path to ') === 0, say + ': ' + m + ' came off, ' + said)); joins(H).forEach((q) => assert.ok(!inside(H, q), say + ': a piece runs through a room')); const now = H.json(); H.undo(); assert.equal(H.json(), before); H.redo(); assert.equal(H.json(), now);
    }
  }
});
