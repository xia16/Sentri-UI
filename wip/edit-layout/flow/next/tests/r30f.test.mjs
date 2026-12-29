import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js';
// a device keeps serving what it served
const mk = (n) => { const d = E.emptyDoc(); E.applyOps(d, [{ op: 'add_pen_type', id: 'st', name: 'Stall', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 65, l: 210 }, { op: 'add_room', id: 'a', name: 'A', at: { x: 0, z: 0 } }, { op: 'set_lanes', room: 'a', lanes: [{ runs: [{ type: 'st', n: n }] }, { runs: [{ type: 'st', n: n }] }] }], { mutate: true }); return d; };
const codes = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => l + (a + i));
test('a camera on a whole lane watches the whole lane still after pens are added or taken away; one on a part keeps its pens', () => {
  const d = mk(20); E.applyOps(d, [{ op: 'add_device', room: 'a', kind: 'camera', id: 'all', pens: codes('A', 1, 20) }, { op: 'add_device', room: 'a', kind: 'camera', id: 'part', pens: codes('A', 5, 9) }, { op: 'add_device', room: 'a', kind: 'camera', id: 'b', pens: codes('B', 1, 20) }], { mutate: true });
  const pens = (id) => d.rooms[0].devices.find((x) => x.id === id).pens, set = (n) => { const r = E.applyOps(d, [{ op: 'set_run', room: 'a', lane: 0, run: 0, n: n }], { mutate: true }); assert.deepEqual(r.problems, []); };
  set(24); assert.deepEqual(pens('all'), codes('A', 1, 24)); assert.deepEqual(pens('part'), codes('A', 5, 9)); assert.deepEqual(pens('b'), codes('B', 1, 20)); set(12); assert.deepEqual(pens('all'), codes('A', 1, 12));
});
test('when the rows are turned a device on the first half of a lane is on the first half of it again', () => {
  const d = mk(40); d.rooms[0].base = { w: 1400, l: 2800 }; d.rooms[0].outline = [[0, 0], [1400, 0], [1400, 2800], [0, 2800]]; E.applyOps(d, [{ op: 'add_device', room: 'a', kind: 'camera', id: 'h', pens: codes('A', 1, 20) }], { mutate: true });
  const r = E.applyOps(d, [{ op: 'turn_rows', room: 'a' }], { mutate: true }); assert.deepEqual(r.problems, []); const n = d.rooms[0].lanes[0].runs[0].n, p = d.rooms[0].devices[0].pens; assert.ok(n < 25); assert.equal(p[0], 'A1'); assert.ok(Math.abs(p.length - n / 2) <= 1, n + ' ' + p);
});
test('a device whose pens are all gone stands at the end of its lane, not in a corner of the room', () => {
  const d = mk(20); E.applyOps(d, [{ op: 'add_device', room: 'a', kind: 'camera', id: 'x', pens: codes('B', 15, 20) }, { op: 'set_run', room: 'a', lane: 1, run: 0, n: 10 }], { mutate: true });
  const D = E.derive(d).room.a, x = D.devices[0], q = D.pens.find((p) => p.code === 'B10'); assert.deepEqual([x.u, x.v], [q.u, q.v]);
});
