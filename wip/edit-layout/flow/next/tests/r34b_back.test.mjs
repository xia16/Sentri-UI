// round 34, second pass: rooms that moved over for a room come back when a number is typed that makes it smaller again; what served only a deleted lane goes with it
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const crate = { id: 'gp', name: 'Group pen', uses: ['Nursery'], perPen: { Nursery: 10 }, w: 300, l: 500 };
const lane = (n) => ({ runs: [{ type: 'gp', n: n || 6 }] }), set = (w, l) => [[0, 0], [w, 0], [w, l], [0, l]];
const farm = () => ({ types: [crate], zones: [], sections: [], paths: [], rooms: ['A', 'B', 'C'].map((n, i) => ({ id: n.toLowerCase(), name: n, section: '', num: i + 1, at: { x: i * 850, z: 0 }, rot: 0, aLeft: true, lanes: [lane()], outline: set(800, 2000) })) });
const at = (d) => d.rooms.map((r) => r.at.x), size = (d, w, l, more) => { const r = E.applyOps(d, [Object.assign({ op: 'set_room_size', room: 'b', w: w, l: l || 2000, clear: true, push: true }, more)]); assert.deepEqual(r.problems, []); return r; };
const over = (d) => E.derive(d).problems.filter((p) => /overlap$/.test(p));

test('a room typed wider and then back again: its neighbours stand where they stood', () => {
  const d = farm(), a = size(d, 1200).doc, b = size(a, 800); assert.notDeepEqual(at(a), at(d)); assert.deepEqual(at(b.doc), at(d)); assert.ok(!b.changes.some((c) => /moved over/.test(c)), b.changes.join(' / '));
});
test('made only a little smaller, they come back as far as there is room', () => {
  const d = farm(), a = size(d, 1200).doc, b = size(a, 1000).doc; assert.deepEqual(over(b), []); assert.ok(at(b)[2] - at(d)[2] < at(a)[2] - at(d)[2]); assert.deepEqual(at(size(b, 800).doc), at(d));
});
test('wider in two steps, the second one behind only: they still know where they stood', () => {
  const d = farm(), a = size(size(d, 1200).doc, 1200, 2300).doc; assert.deepEqual(at(size(a, 800, 2000).doc), at(d));
});
test('one that was moved by hand since stays where it is', () => {
  const d = farm(), a = size(d, 1200).doc; a.rooms[2].at.x += 300; const b = size(a, 800).doc; assert.equal(at(b)[2], at(a)[2]);
});
test('a line that served only the deleted lane goes with it, one that serves others too stays', () => {
  const d = farm(); d.rooms[0].lanes = [lane(), lane()]; d.rooms[0].devices = [{ id: 'f', kind: 'feeder', pens: ['B1', 'B2'] }, { id: 'w', kind: 'water', pens: ['A1', 'B1'] }, { id: 't', kind: 'temp', u: 100, v: 100 }];
  const r = E.applyOps(d, [{ op: 'remove_lane', room: 'a', lane: 'B' }]); assert.deepEqual(r.problems, []); assert.deepEqual(r.doc.rooms[0].devices.map((x) => x.id), ['w', 't']);
});
test('a lane is deleted and the room typed narrower: the floor it left gives way, not the other walkways', () => {
  const d = farm(); d.rooms = [d.rooms[1]]; delete d.rooms[0].outline; d.rooms[0].lanes = [lane(), lane(), lane(), lane()];
  const w0 = E.roomGeom(d.rooms[0], E.typesMap(d)), a = E.applyOps(d, [{ op: 'set_room', room: 'b', base: { w: w0.W, l: w0.L } }, { op: 'remove_lane', room: 'b', lane: 'B' }]); assert.deepEqual(a.problems, []);
  const r = E.applyOps(a.doc, [{ op: 'set_room_size', room: 'b', w: w0.W - 500, l: w0.L, clear: true }, { op: 'fit_walkways', room: 'b' }]); assert.deepEqual(r.problems, []);
  const g = E.roomGeom(r.doc.rooms[0], E.typesMap(r.doc)), L = g.lanes, ways = [L[0].x0, L[1].x0 - L[0].x1, L[2].x0 - L[1].x1, g.W - L[2].x1], was = [w0.lanes[0].x0, 0, w0.lanes[3].x0 - w0.lanes[2].x1, w0.W - w0.lanes[3].x1];
  assert.equal(L.length, 3); [0, 2, 3].forEach((k) => assert.ok(Math.abs(ways[k] - was[k]) < 2, 'walkway ' + k + ': ' + was[k] + ' > ' + ways[k])); assert.ok(ways[1] >= 100, ways[1]); assert.equal(E.derive(r.doc).room.b.outside, 0);
});
test('deeper pens take the floor that a deleted lane left beside them; the room and the other lanes stay', () => {
  const d = farm(); d.types.push({ id: 'big', name: 'Big pen', uses: ['Nursery'], perPen: { Nursery: 12 }, w: 300, l: 900 }); d.rooms = [d.rooms[1]]; delete d.rooms[0].outline; d.rooms[0].lanes = [lane(), lane(), lane()];
  const a = E.applyOps(d, [{ op: 'remove_lane', room: 'b', lane: 'B' }]).doc, g0 = E.roomGeom(a.rooms[0], E.typesMap(a)), r = E.applyOps(a, [{ op: 'set_run', room: 'b', lane: 0, run: 0, type: 'big', push: true }]); assert.deepEqual(r.problems, []);
  const g = E.roomGeom(r.doc.rooms[0], E.typesMap(r.doc)); assert.equal(g.lanes[0].x1 - g.lanes[0].x0, 900); assert.equal(g.W, g0.W); assert.ok(Math.abs(g.lanes[1].x0 - g0.lanes[1].x0) < 1);
  const w = E.applyOps(r.doc, [{ op: 'set_pen_size', room: 'b', lane: 0, run: 0, w: 300, l: 1400, push: true }]); assert.deepEqual(w.problems, []); const g2 = E.roomGeom(w.doc.rooms[0], E.typesMap(w.doc)); assert.ok(g2.lanes[1].x0 - g2.lanes[0].x1 >= 100, 'a walkway is left'); assert.ok(g2.W > g.W);
});
test('a pen goes from a lane that a device serves in part: it goes on serving the same pens', () => {
  const d = farm(); d.rooms = [d.rooms[0]]; delete d.rooms[0].outline; d.rooms[0].lanes = [lane(20)]; const pens = (a, b) => Array.from({ length: b - a + 1 }, (x, i) => 'A' + (a + i));
  d.rooms[0].devices = [{ id: 'm', kind: 'floor', pens: pens(1, 12) }, { id: 'n', kind: 'camera', pens: pens(13, 16) }, { id: 'w', kind: 'water', pens: pens(1, 20) }];
  const of = (x) => x.doc.rooms[0].devices.map((q) => [q.pens[0], q.pens[q.pens.length - 1], q.pens.length].join(' '));
  const a = E.applyOps(d, [{ op: 'set_run', room: 'a', lane: 0, run: 0, n: 19, at: 4 }]); assert.deepEqual(a.problems, []); assert.deepEqual(of(a), ['A1 A11 11', 'A12 A15 4', 'A1 A19 19']);
  const b = E.applyOps(d, [{ op: 'set_run', room: 'a', lane: 0, run: 0, n: 22, front: true }]); assert.deepEqual(b.problems, []); assert.deepEqual(of(b), ['A3 A14 12', 'A15 A18 4', 'A1 A22 22']);
  const c = E.applyOps(d, [{ op: 'set_run', room: 'a', lane: 0, run: 0, n: 25 }]); assert.deepEqual(of(c), ['A1 A12 12', 'A13 A16 4', 'A1 A25 25']);
});
test('a room that grew by itself is given its own width: the space at the door and the row across stay as they were', () => {
  const d = farm(); d.rooms = [d.rooms[0]]; const r = d.rooms[0]; delete r.outline; r.lanes = [lane(2), lane(2)]; r.ends = [{ at: 'far', runs: [{ type: 'gp', n: 2 }] }];
  const g = (x) => E.roomGeom(x.rooms[0], E.typesMap(x)), a = g(d), set = E.applyOps(d, [{ op: 'set_room_size', room: 'a', w: 2 * a.W, l: a.L, clear: true, push: true }, { op: 'fit_walkways', room: 'a' }]); assert.deepEqual(set.problems, []);
  const b = g(set.doc); assert.equal(b.ends[0].v0, a.ends[0].v0); assert.equal(b.FRONT, a.FRONT); assert.equal(set.doc.rooms[0].ends[0].gap, undefined);
  const s = E.applyOps(set.doc, [{ op: 'set_room_size', room: 'a', w: 2 * a.W, l: a.L - 60, clear: true, push: true }, { op: 'fit_walkways', room: 'a' }]).doc; assert.ok(g(s).L <= a.L - 59, 'made shorter, the walkways give way');
});
