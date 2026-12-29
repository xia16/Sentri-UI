// round 38, devices: what a device serves goes with the pens themselves, not with their old numbers.
//   node --test tests/r38_devs.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const codes = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => l + (a + i));
const types = () => [{ id: 'st', name: 'Stall', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 65, l: 210 }, { id: 'gr', name: 'Group', uses: ['Gestation'], perPen: { Gestation: 6 }, w: 300, l: 210 }, { id: 'sp', name: 'Store', space: true, uses: ['Gestation'], perPen: { Gestation: 1 }, w: 100, l: 210 }];
const farm = (lanes, devs) => {
  const d = { version: 1, types: types(), zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  run([{ op: 'add_room', id: 'r', name: 'R', at: { x: 0, z: 0 }, lanes: lanes }]); run(Object.keys(devs).map((id) => ({ op: 'add_device', room: 'r', id: id, kind: /^[a-z]+/.exec(id)[0], pens: devs[id] })));
  const of = (id) => { const x = (E.derive(d).room.r.devices || []).find((q) => q.id === id), on = new Set(E.derive(d).room.r.pens.map((p) => p.code)); return x ? E.penRanges(x.pens.filter((c) => on.has(c))) : null; };
  // where the pens it serves stand on the farm
  const at = (id) => { const r = d.rooms[0], g = E.roomGeom(r, E.typesMap(d)), D = E.derive(d).room.r; return D.devices.find((q) => q.id === id).pens.map((c) => D.pens.find((p) => p.code === c)).filter(Boolean).map((p) => { const w = E.worldAt(r, g, p.u, p.v); return Math.round(w.x) + ',' + Math.round(w.z); }).sort().join(' '); };
  return { d, run, of, at };
};
const A = (n, m) => [{ name: 'A', runs: [{ type: 'st', n: n }].concat(m ? [{ type: 'gr', n: m, gap: 100 }] : []) }];

test('another kind of pen on the same floor: two cameras that had the lane between them still have all of it', () => {
  const two = { camera1: codes('A', 1, 13), camera2: codes('A', 14, 26), water: codes('A', 1, 26) };
  [[31, 'A1–A15', 'A16–A31'], [13, 'A1–A7', 'A7–A13'], [15, 'A1–A7', 'A8–A15']].forEach(([n, a, b]) => { const f = farm(A(26), two); f.run([{ op: 'set_run', room: 'r', lane: 0, run: 0, pattern: 'same', n: n, swap: true }, { op: 'set_run', room: 'r', lane: 0, run: 0, type: 'gr' }]); assert.deepEqual([f.of('camera1'), f.of('camera2'), f.of('water')], [a, b, 'A1–A' + n]); });
  const g = farm(A(10, 4), { camera1: codes('A', 1, 5), camera2: codes('A', 6, 10), camera3: codes('A', 11, 14) }); g.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 12, swap: true }); assert.deepEqual([g.of('camera1'), g.of('camera2'), g.of('camera3')], ['A1–A6', 'A7–A12', 'A13–A16']);
  const h = farm(A(26).concat({ name: 'B', runs: [{ type: 'gr', n: 5 }] }), two); h.run({ op: 'fill_lane', room: 'r', lane: 0, like: 1, over: true }); assert.deepEqual([h.of('camera1'), h.of('camera2')], ['A1–A3', 'A3–A5']);
});
test('pens added where the devices of a kind had the lane between them go to the one beside them; a device that had a part alone keeps its part', () => {
  const f = farm(A(26), { camera1: codes('A', 1, 13), camera2: codes('A', 14, 26), feeder: codes('A', 1, 12), scale: codes('A', 15, 26) });
  f.run({ op: 'add_run', room: 'r', lane: 0, type: 'gr', n: 5 }); assert.deepEqual(['camera1', 'camera2', 'feeder', 'scale'].map(f.of), ['A1–A13', 'A14–A31', 'A1–A12', 'A15–A26']);
  f.run({ op: 'add_run', room: 'r', lane: 0, type: 'gr', n: 2, at: 0 }); assert.deepEqual(['camera1', 'camera2', 'feeder'].map(f.of), ['A1–A15', 'A16–A33', 'A3–A14']);
  const g = farm(A(10), { camera1: codes('A', 1, 10), camera2: codes('A', 6, 10) }); g.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 12 }); assert.deepEqual(['camera1', 'camera2'].map(g.of), ['A1–A12', 'A6–A10']);
});
test('its pens taken out at the front: it does not serve the ones that moved up', () => {
  const f = farm(A(20), { camera1: codes('A', 1, 5), camera2: codes('A', 3, 9) }), was = f.at('camera2'); f.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 15, front: true }); assert.equal(f.of('camera1'), ''); assert.equal(f.of('camera2'), 'A1–A4'); assert.ok(was.indexOf(f.at('camera2').split(' ')[0]) >= 0);
  f.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 30 }); assert.equal(f.of('camera1'), '', 'nor new ones later'); const D = E.derive(f.d).room.r.devices[0]; assert.equal(D.where, 'Serves no pens now');
  const g = farm(A(6, 4), { camera1: codes('A', 1, 6), camera2: codes('A', 7, 10) }); g.run({ op: 'remove_run', room: 'r', lane: 0, run: 0 }); assert.deepEqual(['camera1', 'camera2'].map(g.of), ['', 'A1–A4']);
});
test('groups in another order, another main door: the same pens, wherever they are counted from', () => {
  const f = farm(A(10, 3), { camera1: codes('A', 1, 5), camera2: codes('A', 11, 13) }); f.run({ op: 'move_run', room: 'r', lane: 0, run: 1, to: 0 }); assert.deepEqual(['camera1', 'camera2'].map(f.of), ['A4–A8', 'A1–A3']);
  const g = farm([{ name: 'A', runs: [{ type: 'st', n: 10 }, { type: 'sp', n: 1 }, { type: 'gr', n: 3 }] }, { name: 'B', runs: [{ type: 'st', n: 20 }] }], { camera1: codes('A', 1, 5), camera2: codes('A', 11, 13).concat(codes('B', 1, 4)), water: codes('A', 1, 13) }), was = ['camera1', 'camera2', 'water'].map(g.at);
  g.run([{ op: 'add_door', room: 'r', wall: 'back', offset: 300 }, { op: 'set_main_door', room: 'r', door: 1 }]); assert.deepEqual(['camera1', 'camera2', 'water'].map(g.at), was); assert.equal(g.of('camera1'), 'A9–A13');
  g.run({ op: 'set_main_door', room: 'r', door: 0 }); assert.equal(g.of('camera1'), 'A1–A5'); assert.deepEqual(['camera1', 'camera2', 'water'].map(g.at), was);
});
test('a number that is dragged down and up again is one step: the devices have what they had', () => {
  const f = farm(A(50).concat({ name: 'B', runs: [{ type: 'st', n: 50 }] }), { camera1: codes('A', 1, 25).concat(codes('B', 1, 25)), camera2: codes('A', 26, 50).concat(codes('B', 26, 50)) }), sv0 = E.servesNow(f.d, 'r'), set = (n) => f.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: n, sv0: sv0 });
  set(10); assert.equal(f.of('camera1'), 'A1–A10, B1–B25'); assert.equal(f.of('camera2'), 'B26–B50'); set(50); assert.equal(f.of('camera1'), 'A1–A25, B1–B25'); assert.equal(f.of('camera2'), 'A26–A50, B26–B50'); set(60); assert.equal(f.of('camera2'), 'A26–A60, B26–B50');
});
test('a lane served in part is not served whole because of pens it no longer has', () => {
  const f = farm(A(20), { camera: codes('A', 11, 20) }); f.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 5 }); assert.equal(f.of('camera'), ''); f.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 6 }); assert.equal(f.of('camera'), '');
});
test('a room gets the pens of another one: the cameras that saw all of it see all of it', () => {
  const f = farm(A(26).concat({ name: 'B', runs: [{ type: 'st', n: 26 }] }), { camera1: codes('A', 1, 13).concat(codes('B', 1, 13)), camera2: codes('A', 14, 26).concat(codes('B', 14, 26)), heat: codes('A', 1, 26) });
  f.run([{ op: 'add_room', id: 'q', name: 'Q', at: { x: 5000, z: 0 }, lanes: ['A', 'B', 'C'].map((n) => ({ name: n, runs: [{ type: 'st', n: 31 }] })) }, { op: 'like_room', room: 'r', from: 'q', devices: 'keep' }]);
  assert.deepEqual(['camera1', 'camera2', 'heat'].map(f.of), ['A1–A15, B1–B15, C1–C15', 'A16–A31, B16–B31, C16–C31', 'A1–A31']);
});
test('what hangs on a wall stands beside a door, not in its opening', () => {
  const ds = [{ wall: 0, offset: 500, w: 160 }, { wall: 0, offset: 650, w: 100 }, { wall: 1, offset: 300, w: 100 }], at = (off, wi, len) => E.besideDoor(ds, wi || 0, len || 1000, off);
  assert.deepEqual([at(300), at(400), at(401), at(499), at(500), at(640), at(720), at(800)], [300, 400, 390, 390, 730, 730, 720, 800].map((x, i) => (i === 4 ? 390 : x)), 'the nearer side; the other one where the next door is');
  assert.equal(at(330, 1, 350), 220, 'the wall ends there: the other side'); assert.equal(E.besideDoor([{ wall: 0, offset: 100, w: 180 }], 0, 200, 90), 90, 'no wall left beside the door: where it was put');
});
test('A41: a door put where a fan hangs: the fan stands beside it, and is back where it was when the door has gone', () => {
  const f = farm([{ name: 'A', runs: [{ type: 'st', n: 26 }] }], {}); f.run({ op: 'add_device', room: 'r', id: 'fan', kind: 'fan', wall: 'left', offset: 900 });
  const place = () => { const x = E.derive(f.d).room.r.devices.find((q) => q.id === 'fan'); return [x.at, Math.round(x.u), Math.round(x.v)]; }, was = place(), gap = () => { const D = E.derive(f.d).room.r, x = D.devices.find((q) => q.id === 'fan'); return Math.min(...D.geom.doors.map((d) => Math.hypot(d.u - x.u, d.v - x.v) - d.w / 2)); };
  f.run({ op: 'add_door', room: 'r', wall: 'left', offset: 910 }); assert.ok(gap() >= 29, 'beside the door: ' + gap()); assert.notDeepEqual(place(), was);
  f.run({ op: 'remove_door', room: 'r', door: 1 }); assert.deepEqual(place(), was);
});
