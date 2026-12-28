// Round 30: what is one thing to a farmer is one step: rooms that are alike change together
import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js';
const T = [{ op: 'add_pen_type', id: 'crate', name: 'Farrowing crate', uses: ['Farrowing'], per: 1, w: 180, l: 260 }, { op: 'add_pen_type', id: 'deck', name: 'Weaner pen', uses: ['Nursery'], per: 20, w: 250, l: 300 }];
const farm = (...ops) => { const r = E.applyOps(E.emptyDoc(), T.concat([{ op: 'add_room', name: 'F 1', at: { x: 0, z: 0 }, lanes: [{ runs: [{ type: 'crate', n: 6 }] }, { runs: [{ type: 'crate', n: 6 }] }] }, { op: 'copy_room', room: 'F 1', times: 3, side: 'east', gap: 0 }], ops)); assert.deepEqual(r.problems, []); return r.doc; };
const run = (d, ...ops) => { const r = E.applyOps(d, ops); return Object.assign(r, { D: E.derive(r.doc), by: (n) => r.doc.rooms.find((x) => x.name === n) }); };
const box = (D, id) => D.room[id].fp;

test('like_room: the pens and the size of another room, with its own name, place and direction', () => {
  const d = farm({ op: 'add_room', name: 'N 1', at: { x: 0, z: 4000 }, rot: 180, lanes: [{ runs: [{ type: 'deck', n: 4 }] }] }), n = d.rooms.find((x) => x.name === 'N 1'), keep = { id: n.id, name: n.name, rot: n.rot };
  const r = run(d, { op: 'like_room', room: 'N 1', from: 'F 2', push: true }); assert.deepEqual(r.problems, []);
  const q = r.by('N 1'); assert.deepEqual({ id: q.id, name: q.name, rot: q.rot }, keep); assert.equal(r.D.room[q.id].places, 12); assert.equal(E.insideOf(q), E.insideOf(r.by('F 2'))); assert.ok(r.D.room[q.id].overlaps === 0);
});
test('like_room: a row of rooms that grow stays a row, nothing stands on anything', () => {
  const d = farm(), a = run(d, { op: 'set_run', room: 'F 1', lane: 0, run: 0, n: 7, push: true }, { op: 'add_lane', room: 'F 1', after: 1, runs: [{ type: 'crate', n: 6 }], push: true }); assert.deepEqual(a.problems, []);
  const r = run(a.doc, ...['F 2', 'F 3', 'F 4'].map((n) => ({ op: 'like_room', room: n, from: 'F 1', push: true }))); assert.deepEqual(r.problems, []);
  const f = ['F 1', 'F 2', 'F 3', 'F 4'].map((n) => box(r.D, r.by(n).id)); f.forEach((b, i) => { assert.equal(b.x1 - b.x0, f[0].x1 - f[0].x0); assert.equal(b.z1 - b.z0, f[0].z1 - f[0].z0); if (i) { assert.equal(b.x0, f[i - 1].x1, 'F ' + (i + 1) + ' stands against the one before'); assert.equal(b.z1, f[0].z1); } });
});
test('like_room: a label belongs to one device, and a device both rooms have keeps its own', () => {
  const d = farm({ op: 'add_device', room: 'F 1', kind: 'camera', pens: ['A1', 'A2'], code: 'CAM-1' }, { op: 'add_device', room: 'F 1', kind: 'temp', u: 300, v: 400, code: 'T-1' }, { op: 'add_device', room: 'F 2', kind: 'camera', pens: ['A1', 'A2'], code: 'CAM-2' });
  const r = run(d, { op: 'like_room', room: 'F 2', from: 'F 1' }, { op: 'like_room', room: 'F 3', from: 'F 1' }); assert.deepEqual(r.problems, []);
  assert.deepEqual(r.by('F 2').devices.map((x) => [x.kind, x.code]), [['camera', 'CAM-2'], ['temp', undefined]]); assert.deepEqual(r.by('F 3').devices.map((x) => x.code), [undefined, undefined]);
  const ids = r.doc.rooms.flatMap((x) => (x.devices || []).map((q) => q.id)); assert.equal(new Set(ids).size, ids.length);
});
test('like_room: doors stay unless they are asked for, and nothing changes for a room that is alike or when there is no ground', () => {
  const d = farm({ op: 'add_door', room: 'F 1', wall: 'back' }), n = (r, x) => (r.by(x).doors || []).length;
  const a = run(d, { op: 'like_room', room: 'F 2', from: 'F 1' }); assert.equal(n(a, 'F 2'), (d.rooms[1].doors || []).length); assert.deepEqual(a.changes, []);
  const b = run(d, { op: 'like_room', room: 'F 2', from: 'F 1', doors: true }); assert.equal(n(b, 'F 2'), n(b, 'F 1')); assert.deepEqual(b.problems, []);
  assert.equal(run(d, { op: 'like_room', room: 'F 1', from: 'F 1' }).problems.length, 1);
  const big = farm({ op: 'add_room', name: 'N 1', at: { x: 0, z: 6000 }, lanes: [{ runs: [{ type: 'deck', n: 9 }] }] }, { op: 'add_room', name: 'X', at: { x: 0, z: -1450 }, lanes: [{ runs: [{ type: 'crate', n: 6 }] }, { runs: [{ type: 'crate', n: 6 }] }] }, { op: 'copy_room', room: 'X', times: 3, side: 'east', gap: 0 }), c = run(big, { op: 'like_room', room: 'F 2', from: 'N 1' }); assert.equal(c.problems.length, 1); assert.deepEqual(c.doc.rooms, big.rooms);
});
test('like_room, devices: false: the pens change, the devices of the room stay', () => {
  const d = farm({ op: 'add_device', room: 'F 2', kind: 'heat', pens: ['A1', 'A2'], code: 'H-1' }, { op: 'set_run', room: 'F 1', lane: 0, run: 0, n: 7 }), r = run(d, { op: 'like_room', room: 'F 2', from: 'F 1', devices: false }); assert.deepEqual(r.problems, []);
  assert.deepEqual(r.by('F 2').devices.map((x) => x.code), ['H-1']); assert.equal(r.D.room[r.by('F 2').id].places, 13); assert.deepEqual(run(r.doc, { op: 'like_room', room: 'F 2', from: 'F 1', devices: false }).changes, []);
});
