// Round 34: a room that is not a rectangle. A corner cut off, a notch, a wall moved, and what stands in the room stays where it is
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const TY = [['fw', 'Farrowing pen', 'Farrowing', 200, 250]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
const run = (d, ops, bad) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); if (!bad) assert.deepEqual(r.problems, []); return r; };
const barn = (...ops) => { const d = E.emptyDoc(); run(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } }, ops)); return d; };
const R = (d, id) => d.rooms.find((r) => r.id === (id || 'b')), G = (d, id) => E.roomGeom(R(d, id), E.typesMap(d)), D = (d, id) => E.derive(d).room[id || 'b'];
const world = (d, list) => list.map((p) => { const q = E.worldAt(R(d), G(d), p.u, p.v); return Math.round(q.x) + ',' + Math.round(q.z); });
const RECT = [[0, 0], [1000, 0], [1000, 1200], [0, 1200]], ELL = [[0, 0], [1000, 0], [1000, 700], [600, 700], [600, 1200], [0, 1200]];
const near = (a, b, n) => a.forEach((q, i) => { const [x, z] = q.split(',').map(Number), [y, w] = b[i].split(',').map(Number); assert.ok(Math.abs(x - y) <= 2 && Math.abs(z - w) <= 2, (n || '') + ' ' + i + ': ' + q + ' is now ' + b[i]); });

test('a corner dragged into the room is cut off there: an L in one drag, from any corner', () => {
  assert.deepEqual(E.dragCorner(RECT, 2, [600, 700]), ELL);
  for (let i = 0; i < 4; i++) { const t = E.dragCorner(RECT, i, [[300, 300], [700, 300], [700, 900], [300, 900]][i]); assert.equal(t.length, 6); assert.ok(E.squareLine(t)); assert.equal(E.polyArea(t), 1200000 - 90000); assert.equal(t.filter((p, k) => E.innerCorner(t, k)).length, 1); }
  assert.deepEqual(E.dragCorner(RECT, 2, [980, 700]), RECT, 'less than 40 cm is no step');
  assert.equal(E.dragCorner(RECT, 2, [-50, 700]), null, 'not past the wall across from it');
  assert.deepEqual(E.dragCorner(RECT, 2, [1100, 1300]), [[0, 0], [1100, 0], [1100, 1300], [0, 1300]], 'dragged out, the room is larger');
});
test('the corners of a step take their walls along, and go when they are dragged onto their neighbour', () => {
  assert.deepEqual(E.dragCorner(ELL, 3, [500, 800]), [[0, 0], [1000, 0], [1000, 800], [500, 800], [500, 1200], [0, 1200]]);
  assert.deepEqual(E.dragCorner(ELL, 3, [1000, 1200]), RECT, 'back in the corner it came from');
  assert.deepEqual(E.dragCorner(ELL, 2, [1000, 1200]), RECT); assert.deepEqual(E.dragCorner(ELL, 0, [200, 200]).length, 8, 'the other corners can be cut off as well');
  assert.deepEqual(E.moveWall(ELL, 2, 500), RECT, 'the wall of the step pushed out to the end wall'); assert.equal(E.moveWall(ELL, 0, -900), null, 'a wall does not go past the one across from it');
});
test('a wall gets a notch, a part that stands out, or an L when that part ends at a corner', () => {
  assert.deepEqual(E.cutWall(RECT, 2, 300, 700, -400), [[0, 0], [1000, 0], [1000, 1200], [700, 1200], [700, 800], [300, 800], [300, 1200], [0, 1200]]);
  assert.equal(E.cutWall(RECT, 2, 300, 700, 200).length, 8); assert.deepEqual(E.cutWall(RECT, 2, 0, 400, -500), ELL); assert.equal(E.cutWall(RECT, 2, 300, 700, -1300), null);
});
test('Delete corner takes the step away that the corner belongs to', () => {
  [2, 3, 4].forEach((i) => assert.deepEqual(E.dropCorner(ELL, i), RECT)); assert.equal(E.stepCorner(ELL, 0), false); assert.equal(E.stepCorner(ELL, 3), true); assert.equal(E.stepCorner(RECT, 1), false);
  const U = E.cutWall(RECT, 2, 300, 700, -400); [3, 4, 5, 6].forEach((i) => { const t = E.dropCorner(U, i); assert.ok(t.length < 8 && E.squareLine(t)); });
  const O = E.cutWall(RECT, 2, 300, 700, 200); assert.ok(E.dropCorner(O, 4).length < 8);
});
for (const rot of [0, 90, 180, 270]) for (const door of ['front', 'back', 'right', 'left']) test('turned ' + rot + ', main door ' + door + ': the pens and the doors stay where they stand when a corner is cut off and when a wall moves', () => {
  const d = barn({ op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 3 }] }, { op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 3 }] }, { op: 'set_room_size', room: 'b', w: 1000, l: 1200 }); if (rot) run(d, { op: 'turn_room', room: 'b', by: rot }); run(d, { op: 'move_door', room: 'b', door: 'main', wall: door, offset: 300 }); run(d, { op: 'add_device', room: 'b', kind: 'fan', wall: 'left', offset: 200 });
  const p0 = world(d, D(d).pens), q0 = world(d, G(d).doors), codes = D(d).pens.map((p) => p.code), v0 = world(d, D(d).devices);
  const c = G(d).vflip || door === 'back' ? [1, [700, 500]] : [2, [700, 1000]], cut = E.dragCorner(R(d).outline, c[0], [700, c[0] === 1 ? 200 : 1000]);
  run(d, { op: 'set_outline', room: 'b', outline: cut }); assert.equal(R(d).outline.length, 6);
  near(p0, world(d, D(d).pens), 'pen'); near(q0, world(d, G(d).doors), 'door'); near(v0, world(d, D(d).devices), 'fan'); assert.deepEqual(D(d).pens.map((p) => p.code), codes, 'the same numbers'); assert.equal(G(d).entry, door);
  // each wall, out by 1 m: only that wall moves
  R(d).outline.forEach((_, i) => { const e = JSON.parse(JSON.stringify(d)), t = E.moveWall(R(e).outline, i, 100); run(e, { op: 'set_outline', room: 'b', outline: t }); near(p0, world(e, D(e).pens), 'wall ' + i + ', pen'); const o = R(e).outline; assert.ok(Math.abs(Math.min(...o.map((p) => p[0]))) < 1 && Math.abs(Math.min(...o.map((p) => p[1]))) < 1, 'its corner is 0, 0 again: ' + JSON.stringify(o)); const g = G(e); assert.ok(g.W <= Math.max(...o.map((p) => p[0])) + 1 && g.L <= Math.max(...o.map((p) => p[1])) + 1, 'no larger than its walls'); });
});
test('a size keeps the shape: only the last walls move', () => {
  const d = barn({ op: 'set_outline', room: 'b', outline: ELL }); run(d, { op: 'set_room_size', room: 'b', w: 1200, l: 1300 }); assert.deepEqual(R(d).outline, [[0, 0], [1200, 0], [1200, 700], [600, 700], [600, 1300], [0, 1300]]);
  run(d, { op: 'set_room_size', room: 'b', w: 500, l: 1300 }); assert.deepEqual(R(d).outline, [[0, 0], [500, 0], [500, 1300], [0, 1300]], 'narrower than what is left beside the step: a rectangle');
});
test('pens in the cut-off corner are reported, also when all their corners lie inside, and the room can be made to fit them', () => {
  const d = barn({ op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 4 }] }, { op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 4 }] }, { op: 'set_room_size', room: 'b', w: 1000, l: 1100 }); assert.equal(D(d).outside, 0);
  const P = D(d).pens.find((p) => p.code === 'B4'), e = JSON.parse(JSON.stringify(d)); run(d, { op: 'set_outline', room: 'b', outline: E.dragCorner(R(d).outline, 2, [P.u, P.v]) }); assert.equal(D(d).outside, 1); assert.ok(D(d).pens.find((p) => p.code === 'B4').outside);
  run(d, { op: 'fit_room', room: 'b', push: true }); assert.equal(D(d).outside, 0); assert.ok(R(d).outline.length >= 4);
  run(e, { op: 'set_outline', room: 'b', outline: E.cutWall(R(e).outline, 1, P.v - 45, P.v + 45, -(1000 - P.u)) }); assert.equal(D(e).outside, 1, 'a narrow notch in the side of a pen');
});
test('a room may stand in the corner that was cut off, not on the rest of it', () => {
  for (const rot of [0, 90, 180, 270]) {
    const d = barn({ op: 'set_outline', room: 'b', outline: ELL }, { op: 'add_room', id: 's', name: 'Store', at: { x: 5000, z: 5000 } }, { op: 'set_room_size', room: 's', w: 200, l: 200 }); if (rot) run(d, { op: 'turn_room', room: 'b', by: rot });
    const g = G(d), put = (u, v) => { const q = E.worldAt(R(d), g, u, v), k = G(d, 's'); run(d, { op: 'move_room', room: 's', at: { x: q.x - k.fw / 2, z: q.z - k.fl / 2 }, exact: true }); return E.derive(d).problems.filter((x) => /overlap/.test(x)).length; };
    assert.equal(put(840, 980), 0, 'in the corner, turned ' + rot); assert.equal(put(300, 900), 1); assert.equal(put(800, 300), 1); assert.equal(put(620, 980), 1, 'over the wall');
  }
});
test('a copy keeps the shape, and a room made like it gets the shape and keeps its own doors on its walls', () => {
  const d = barn({ op: 'set_room_size', room: 'b', w: 1000, l: 1200 }, { op: 'copy_room', room: 'b' }), id = d.rooms[1].id; run(d, { op: 'set_outline', room: 'b', outline: ELL });
  run(d, { op: 'copy_room', room: 'b' }); assert.deepEqual(d.rooms[2].outline, ELL);
  run(d, { op: 'move_door', room: id, door: 'main', wall: 'back', offset: 800 }); const g0 = G(d, id).doors[0]; run(d, { op: 'like_room', room: id, from: 'b', push: true }); assert.deepEqual(R(d, id).outline, ELL); const g1 = G(d, id).doors[0]; assert.equal(g1.side, 'back'); assert.equal(Math.round(g1.v), 1200); assert.ok(Math.abs(g1.u - g0.u) < 2, 'the same place: ' + g0.u + ' ' + g1.u);
});
test('made like a room with a cut-off corner, a main door that nobody has moved stands by the walkway between the lanes, as in a rectangle', () => {
  const two = [0, 1].map(() => ({ op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 2 }] })), back = (x, z) => ({ op: 'add_room', id: x, name: x, at: { x: z, z: 1000 } });
  const d = barn(...two, { op: 'set_outline', room: 'b', outline: ELL }, back('c', 4000), back('e', 6000), { op: 'turn_room', room: 'e', by: 180 }), u = G(d).doors[0].u;
  ['c', 'e'].forEach((id) => { run(d, { op: 'like_room', room: id, from: 'b', push: true }); const m = G(d, id).doors[0]; assert.equal(m.u, u); assert.equal(m.side, 'front'); assert.equal(D(d, id).outside, 0); });
});
test('a main door that nobody has moved goes to the walkway, also when that is behind another piece of the front wall', () => {
  const d = barn({ op: 'set_outline', room: 'b', outline: [[0, 150], [280, 150], [280, 0], [670, 0], [670, 930], [0, 930]] }), q = R(d); q.doors = [{ wall: 0, offset: 140, main: true, auto: true }]; q.aisle = { wall: 0, front: 0 };
  run(d, { op: 'add_pen_type', id: 'gp', name: 'Group pen', uses: ['Finishing'], per: 6, w: 300, l: 500 }); run(d, { op: 'place_lane', room: 'b' }); run(d, { op: 'add_run', room: 'b', lane: 0, type: 'gp', n: 2 });
  const m = G(d).doors[0], l = G(d).lanes[0]; assert.equal(D(d).outside, 0); assert.ok(m.u > l.x1, 'beside the pens: ' + m.u); assert.equal(m.v, 0); assert.equal(m.side, 'front');
});
test('the real rooms that are not rectangles: every wall can be moved and no pen moves', () => {
  let n = 0; for (const f of ['rooms.working.json', 'rooms.heldout.json']) { const j = JSON.parse(fs.readFileSync(new URL('../../cases/' + f, import.meta.url), 'utf8')); JSON.stringify(j, (k, v) => { if (v && Array.isArray(v.outline) && v.outline.length > 4) { n++; const o = v.outline.map((p) => p.slice()); assert.ok(E.squareLine(o)); assert.ok(E.partsOf(o).reduce((a, q) => a + (q[2] - q[0]) * (q[3] - q[1]), 0) === Math.abs(E.polyArea(o))); const d = barn({ op: 'set_outline', room: 'b', outline: o }); o.forEach((_, i) => { [60, -20].forEach((cm) => { const t = E.moveWall(o, i, cm); assert.ok(t, k + ' wall ' + i); run(JSON.parse(JSON.stringify(d)), { op: 'set_outline', room: 'b', outline: t }); }); if (E.stepCorner(o, i)) assert.ok(E.dropCorner(o, i)); }); } return v; }); }
  assert.ok(n >= 5, n + ' rooms');
});
test('a lane added behind a cut-off corner starts at the wall there, and nothing else moves', () => {
  ['front', 'back'].forEach((door) => {
    const d = barn({ op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 5 }] }, { op: 'set_outline', room: 'b', outline: door === 'front' ? [[0, 500], [500, 500], [500, 0], [1000, 0], [1000, 1500], [0, 1500]].map((p) => [1000 - p[0], p[1]]).reverse() : [[0, 0], [1000, 0], [1000, 1000], [500, 1000], [500, 1500], [0, 1500]] });
    run(d, { op: 'move_door', room: 'b', door: 'main', wall: R(d).outline.findIndex((p, i) => { const q = R(d).outline[(i + 1) % 6]; return p[1] === q[1] && p[1] === (door === 'front' ? 0 : 1500); }), offset: 250 });
    const p0 = world(d, D(d).pens); assert.equal(D(d).outside, 0, door); run(d, { op: 'place_lane', room: 'b', beside: 'A', side: G(d).rev ? 'left' : 'right' }); near(p0, world(d, D(d).pens), door);
    const g = G(d), ln = g.lanes.find((x) => x.empty); assert.equal(g.dW, 1000); assert.equal(g.dL, 1500); assert.ok(g.v0 + ln.voff >= 500 && g.v0 + ln.voff + ln.len <= 1500, JSON.stringify([g.v0, ln.voff, ln.len]));
  });
});
test('the first pens of a lane that was wide enough of the wall before start behind the cut-off corner', () => {
  const d = barn({ op: 'set_outline', room: 'b', outline: [[0, 150], [300, 150], [300, 0], [1000, 0], [1000, 1200], [0, 1200]] }, { op: 'place_lane', room: 'b' }, { op: 'set_room', room: 'b', aisle: { wall: 0, left: 0, right: 0, front: 0, back: 0 } });
  run(d, { op: 'add_run', room: 'b', lane: 0, type: 'fw', n: 5 }); assert.equal(D(d).outside, 0); assert.equal(G(d).lanes[0].voff, 150);
});
test('a row across the back stands between the walls of the part it is in, also when that part is less than half the room', () => {
  const d = barn({ op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 3 }] }, { op: 'add_end_row', room: 'b', at: 'far', type: 'fw', n: 3 }, { op: 'set_room_size', room: 'b', w: 1850, l: 1485 });
  run(d, { op: 'set_outline', room: 'b', outline: [[0, 0], [1850, 0], [1850, 760], [800, 760], [800, 1485], [0, 1485]] });
  const e = G(d).ends[0]; assert.equal(e.u0 + e.len / 2, 400); assert.equal(D(d).outside, 0);
});
