// round 34, third pass: a lane that is deleted gives the ground back that the rooms beside it had made free for it
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const pen = { id: 'gp', name: 'Group pen', uses: ['Nursery'], perPen: { Nursery: 10 }, w: 150, l: 240 };
const farm = () => ({ types: [pen], zones: [], sections: [], paths: [], rooms: ['A', 'B', 'C'].map((n, i) => ({ id: n.toLowerCase(), name: n, section: '', num: i + 1, at: { x: i * 900, z: 0 }, rot: 0, aLeft: true, lanes: [{ runs: [{ type: 'gp', n: 10 }] }, { runs: [{ type: 'gp', n: 10 }] }] })) });
const run = (d, op) => { const r = E.applyOps(d, [Object.assign({ push: true }, op)]); assert.deepEqual(r.problems, []); return r.doc; }, at = (d) => d.rooms.map((r) => r.at.x);

test('a lane is added and its neighbours move over; the lane is deleted, and they stand where they stood', () => {
  const d0 = farm(), a0 = at(d0), d1 = run(run(d0, { op: 'place_lane', room: 'b', beside: 1, side: 'right' }), { op: 'add_run', room: 'b', lane: 2, type: 'gp', n: 10 });
  assert.ok(at(d1)[2] > a0[2] + 200, 'C moved over: ' + at(d1));
  assert.deepEqual(at(run(d1, { op: 'remove_lane', room: 'b', lane: 2 })), a0);
});

test('a room is made wider: a lane at the wall goes along with the wall, one in the middle of the floor stays', () => {
  const stall = { id: 's', name: 'Stall', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 65, l: 210 }, big = { id: 'b', name: 'Big', uses: ['Gestation'], perPen: { Gestation: 12 }, w: 500, l: 600 };
  const d0 = { types: [pen, stall, big], zones: [], sections: [], paths: [], rooms: [{ id: 'r', name: 'R', section: '', num: 1, at: { x: 0, z: 0 }, rot: 0, aLeft: true, aisle: { left: 0, right: 0 }, lanes: [{ runs: [{ type: 'b', n: 4 }] }, { runs: [{ type: 's', n: 30 }] }] }] };
  const geo = (d) => E.roomGeom(d.rooms[0], E.typesMap(d)), wide = (d) => { const r = E.applyOps(d, [{ op: 'set_room_size', room: 'r', w: 2400, l: geo(d).L, clear: true, push: true }, { op: 'fit_walkways', room: 'r' }]); assert.deepEqual(r.problems, []); return geo(r.doc); };
  assert.equal(wide(d0).lanes[1].x1, 2400);
  const d1 = E.applyOps(d0, [{ op: 'add_end_row', room: 'r', at: 'far', type: 'gp', n: 11 }]).doc, g = geo(d1); assert.ok(g.W - g.lanes[1].x1 > 400, 'free floor beside it: ' + g.W + ' ' + g.lanes[1].x1);
  assert.deepEqual(wide(d1).lanes.map((l) => l.x0), g.lanes.map((l) => l.x0));
});
