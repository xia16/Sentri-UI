// Round 9, room agent: a group moved in its lane (move_run), a growing room moving the rooms in its way (push)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const types = () => [
  { id: 'crate', name: 'Farrowing crate', uses: ['Farrowing'], per: 1, w: 180, l: 270 },
  { id: 'gest', name: 'Gestation stall', uses: ['Gestation'], per: 1, w: 65, l: 210 },
  { id: 'sick', name: 'Sick pen', uses: ['Gestation'], per: 1, w: 240, l: 300 }
];
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
// a section with open rooms (they size themselves), each with lanes A and B of 8 crates, standing in a row 310 cm apart
function farm(n) {
  const d = E.emptyDoc();
  run(d, [{ op: 'add_zone', id: 'z', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'Farrowing', code: 'FAR', zone: 'z' }].concat(types().map((p) => Object.assign({ op: 'add_pen_type' }, p))));
  let x = 0;
  for (let i = 1; i <= n; i++) {
    const id = 'r' + i;
    run(d, { op: 'add_room', id: id, name: 'Room ' + i, section: 's', at: { x: x, z: 0 }, base: { w: 0, l: 2400 } });
    run(d, [{ op: 'place_lane', room: id }, { op: 'add_run', room: id, lane: 'A', type: 'crate', n: 8 }, { op: 'place_lane', room: id, beside: 'A', side: 'right' }, { op: 'add_run', room: id, lane: 'B', type: 'crate', n: 8 }]);
    const f = E.derive(d).room[id].fp; x = f.x1 + 310;
  }
  return d;
}
const fp = (d, id) => E.derive(d).room[id].fp;
const codes = (d, id, L) => E.derive(d).room[id].pens.filter((p) => p.code[0] === L);

test('move_run: a group goes to another place in its lane; the codes follow the new order; gaps stay with their places', () => {
  const d = farm(1);
  run(d, [{ op: 'add_run', room: 'r1', lane: 'A', type: 'sick', n: 2 }, { op: 'add_run', room: 'r1', lane: 'A', type: 'gest', n: 3, gap: 120 }]);
  const lane = () => d.rooms[0].lanes[0].runs.map((u) => u.type + u.n + (u.gap != null ? '/' + u.gap : ''));
  assert.deepEqual(lane(), ['crate8', 'sick2/0', 'gest3/120']);
  const res = run(d, { op: 'move_run', room: 'r1', lane: 'A', run: 2, to: 0 });
  assert.deepEqual(lane(), ['gest3', 'crate8/0', 'sick2/120']);
  assert.deepEqual(res.info, { lane: 0, name: 'A', run: 0 });
  const A = codes(d, 'r1', 'A');
  assert.deepEqual(A.slice(0, 4).map((p) => p.type + ':' + p.code), ['gest:A1', 'gest:A2', 'gest:A3', 'crate:A4']);
  assert.equal(A[A.length - 1].code, 'A13');
  // and back: the same as before
  run(d, { op: 'move_run', room: 'r1', lane: 'A', run: 0, to: 2 });
  assert.deepEqual(lane(), ['crate8', 'sick2/0', 'gest3/120']);
});

test('move_run: two groups of one type that meet join; the moved group is found where it is now', () => {
  const d = farm(1);
  run(d, [{ op: 'add_run', room: 'r1', lane: 'A', type: 'sick', n: 2 }, { op: 'add_run', room: 'r1', lane: 'A', type: 'crate', n: 4 }]);
  assert.equal(d.rooms[0].lanes[0].runs.length, 3);
  const res = run(d, { op: 'move_run', room: 'r1', lane: 'A', run: 1, to: 2 });
  assert.deepEqual(d.rooms[0].lanes[0].runs.map((u) => u.type + u.n), ['crate12', 'sick2']);
  assert.equal(res.info.run, 1);
  const bad = E.applyOps(d, [{ op: 'move_run', room: 'r1', lane: 'A', run: 0, to: 5 }], { mutate: true });
  assert.equal(bad.problems.length, 1);
  assert.ok(E.ENGINE_OPS.includes('move_run'));
});

test('push: a lane beside the last one in a room with rooms close by: the room grows and the rooms beyond move over, gaps kept', () => {
  const d = farm(4);
  const g0 = [2, 3, 4].map((i) => fp(d, 'r' + i).x0 - fp(d, 'r' + (i - 1)).x1);
  // as before, without push the room never grows into another
  const before = JSON.stringify(d);
  const no = E.applyOps(d, [{ op: 'place_lane', room: 'r2', beside: 'B', side: 'right' }], { mutate: true });
  assert.match(no.problems[0], /^Room 3 is in the way/);
  assert.equal(JSON.stringify(d), before);
  const w0 = fp(d, 'r2').x1 - fp(d, 'r2').x0, x00 = fp(d, 'r2').x0;
  const res = run(d, { op: 'place_lane', room: 'r2', beside: 'B', side: 'right', push: true });
  const w1 = fp(d, 'r2').x1 - fp(d, 'r2').x0;
  assert.ok(w1 > w0, 'Room 2 grew');
  assert.equal(fp(d, 'r2').x0, x00, 'it grew away from its left wall');
  const g1 = [2, 3, 4].map((i) => fp(d, 'r' + i).x0 - fp(d, 'r' + (i - 1)).x1);
  assert.deepEqual(g1, g0, 'the gaps stay');
  assert.equal(fp(d, 'r1').x0, 0, 'Room 1 stays');
  assert.ok(res.changes.some((c) => /Room 3 and 1 more room moved over/.test(c)), res.changes.join(' | '));
  // pens added to the new lane: it grows a little more, into the gap; nothing is in the way, so nothing moves
  const x3 = fp(d, 'r3').x0;
  run(d, { op: 'add_run', room: 'r2', lane: 'C', type: 'crate', n: 8, push: true });
  assert.equal(fp(d, 'r3').x0, x3);
  assert.ok(fp(d, 'r3').x0 - fp(d, 'r2').x1 > 0);
});

test('push: refused, with nothing moved, when a moved room would stand on another', () => {
  const d = farm(3);
  // a store that already stands on Room 3: pushing Room 3 would leave them on one another
  const f3 = fp(d, 'r3');
  run(d, { op: 'add_room', id: 'x', name: 'Store', section: 's', at: { x: f3.x1 + 2000, z: f3.z0 }, base: { w: 300, l: 400 } });
  d.rooms.find((r) => r.id === 'x').at = { x: f3.x0 + 200, z: f3.z0 + 300 };
  const before = JSON.stringify(d);
  const res = E.applyOps(d, [{ op: 'place_lane', room: 'r2', beside: 'B', side: 'right', push: true }], { mutate: true });
  assert.equal(res.problems.length, 1);
  assert.match(res.problems[0], /is in the way/);
  assert.equal(JSON.stringify(d), before, 'nothing moved');
});

test('push: a chain of rooms off the line of the push moves only where it is in the way', () => {
  const d = farm(3);
  // an office past Room 3, level with it: it is in the way once Room 3 moves, so it moves too; one far below stays
  const f3 = fp(d, 'r3');
  run(d, [{ op: 'add_room', id: 'o', name: 'Office', section: 's', at: { x: f3.x1 + 100, z: f3.z0 + 200 }, base: { w: 400, l: 600 } }, { op: 'add_room', id: 'w', name: 'Wash', section: 's', at: { x: f3.x1 + 100, z: f3.z1 + 2000 }, base: { w: 400, l: 600 } }]);
  const o0 = fp(d, 'o').x0, w0 = fp(d, 'w').x0, x30 = f3.x0;
  run(d, { op: 'place_lane', room: 'r2', beside: 'B', side: 'right', push: true });
  const by = fp(d, 'r3').x0 - x30;
  assert.ok(by > 0);
  assert.equal(fp(d, 'o').x0 - o0, by, 'the office moved as far');
  assert.equal(fp(d, 'w').x0, w0, 'the wash room stays');
});

test('push: set_room_size with clear moves the rooms in its way too; without push it is refused as before', () => {
  const d = farm(3);
  const s = fp(d, 'r2'), W = s.x1 - s.x0, L = s.z1 - s.z0, g0 = fp(d, 'r3').x0 - fp(d, 'r2').x1;
  run(d, { op: 'set_room_size', room: 'r2', w: W, l: L });
  const no = E.applyOps(d, [{ op: 'set_room_size', room: 'r2', w: W + 500, l: L, clear: true }], { mutate: true });
  assert.match(no.problems[0], /in the way/);
  run(d, { op: 'set_room_size', room: 'r2', w: W + 500, l: L, clear: true, push: true });
  const s1 = fp(d, 'r2');
  assert.ok(s1.x1 - s1.x0 >= W + 499);
  assert.ok(!E.derive(d).room.r2.overlaps, 'no room stands on another');
  assert.ok(fp(d, 'r3').x0 - fp(d, 'r2').x1 >= Math.min(g0, 1), 'Room 3 is clear of it');
});
