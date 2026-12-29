// round 34, rooms: a set size that is made bigger is compared by its walls, so that the rooms next to it move over; a room in the offered place grows until it is given a size
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const crate = { id: 'gp', name: 'Group pen', uses: ['Nursery'], perPen: { Nursery: 10 }, w: 300, l: 500 };
const farm = (rooms, zones) => ({ types: [crate], zones: zones || [], sections: [], rooms: rooms, paths: [] });
const lane = (n) => ({ runs: [{ type: 'gp', n: n || 6 }] });
const set = (w, l) => [[0, 0], [w, 0], [w, l], [0, l]];
const fp = (d, n) => { const D = E.derive(d); return D.rooms.find((r) => r.name === n).fp; };
const over = (d) => E.derive(d).problems.filter((p) => /overlap$/.test(p));

// B (8 m) between A and C, wall to wall; a second lane is put in it, and the two need 11.2 m
const row = (rot) => { const d = farm(['A', 'B', 'C'].map((n, i) => ({ id: n.toLowerCase(), name: n, section: '', num: i + 1, at: rot % 180 ? { x: 0, z: i * 850 } : { x: i * 850, z: 0 }, rot: rot, aLeft: true, lanes: [lane()], outline: set(800, 2000) }))), r = E.applyOps(d, [{ op: 'add_lane', room: 'b', runs: lane().runs }]); assert.deepEqual(r.problems, []); return r.doc; };

test('Make the room wider: the rooms next to it move over, in every direction it can stand', () => {
  [0, 90, 180, 270].forEach((rot) => {
    const d = row(rot), D = E.derive(d); assert.ok(D.room.b.outside > 0, 'the second lane stands out: ' + rot);
    const r = E.applyOps(d, [{ op: 'fit_room', room: 'b', push: true }]); assert.deepEqual(r.problems, [], 'turned ' + rot);
    assert.equal(E.derive(r.doc).room.b.outside, 0); assert.deepEqual(over(r.doc), [], 'turned ' + rot); assert.ok(r.changes.some((c) => /^(A|C|A and C) moved over to make room$/.test(c)), r.changes.join(' / '));
  });
});
test('a wall that is pulled out moves the neighbour as far as the wall goes, while a lane still stands out past it', () => {
  const d = row(0), c0 = fp(d, 'C').x0, r = E.applyOps(d, [{ op: 'set_room_size', room: 'b', w: 900, l: 2000, side: 'x1', clear: true, push: true }]);
  assert.deepEqual(r.problems, []); assert.equal(fp(r.doc, 'C').x0 - c0, 100); assert.equal(r.doc.rooms[1].outline[1][0], 900);
});
test('the back wall can be pulled while a lane stands out into the next room', () => {
  const d = row(0), r = E.applyOps(d, [{ op: 'set_room_size', room: 'b', w: 800, l: 2200, side: 'z0', clear: true, push: true }]);
  assert.deepEqual(r.problems, []); assert.equal(fp(r.doc, 'C').x0, fp(d, 'C').x0);
});
test('what really cannot move is named', () => {
  // K stands on the corner of B: it is neither beside it nor behind it
  const d = farm([{ id: 'b', name: 'B', section: '', num: 1, at: { x: 0, z: 0 }, rot: 0, aLeft: true, lanes: [lane()], outline: set(800, 2000) }, { id: 'k', name: 'Sick room', section: '', num: 2, at: { x: 700, z: -1900 }, rot: 0, aLeft: true, lanes: [lane()], outline: set(800, 2000) }]);
  const r = E.applyOps(d, [{ op: 'set_room_size', room: 'b', w: 900, l: 2400, clear: true, push: true }]);
  assert.match(String(r.problems[0].message || r.problems[0]), /^Sick room is in the way: B can’t grow into it$/);
});
test('a room put into the offered place (base) grows with its lanes, one with a size does not', () => {
  const add = (size) => { let r = E.applyOps(farm([]), [Object.assign({ op: 'add_room', id: 'n', name: 'N', at: { x: 0, z: 0 } }, size)]); assert.deepEqual(r.problems, []); r = E.applyOps(r.doc, [{ op: 'add_lane', room: 'n', runs: lane().runs }, { op: 'add_lane', room: 'n', runs: lane().runs }]); return E.derive(r.doc).room.n; };
  const a = add({ base: { w: 740, l: 2080 } }), b = add({ size: { w: 740, l: 2080 } }); assert.equal(a.outside, 0); assert.ok(!a.hasOutline); assert.ok(b.outside > 0 && b.hasOutline);
});
