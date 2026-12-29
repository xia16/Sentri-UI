import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js';
// turn_rows: the lanes of a room run the other way; walls, doors and devices stay where they are on the farm
const mk = (rot, wall, off, runs, W, L) => { const d = E.emptyDoc(), r = E.applyOps(d, [{ op: 'add_pen_type', id: 'st', name: 'Stall', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 65, l: 210 }, { op: 'add_room', id: 'a', name: 'A', at: { x: 0, z: 0 } }, { op: 'set_room', room: 'a', base: { w: W || 2800, l: L || 1700 } }].concat(runs.map((n) => ({ op: 'add_lane', room: 'a', runs: [{ type: 'st', n: n }] })), rot ? [{ op: 'turn_room', room: 'a', by: rot }] : [], [{ op: 'move_door', room: 'a', door: 'main', wall: wall, offset: off }, { op: 'add_device', room: 'a', kind: 'temp', u: 300, v: 900 }]), { mutate: true }); assert.deepEqual(r.problems, []); return d; };
const spot = (d) => { const r = d.rooms[0], D = E.derive(d).room.a, g = E.roomGeom(r, E.typesMap(d)), x = D.devices[0], w = E.worldAt(r, g, x.u, x.v), s = E.doorSites(d)[0]; return [Math.round(w.x), Math.round(w.z), Math.round(s.x), Math.round(s.z), r.at.x, r.at.z, g.fw, g.fl]; };
test('walls, main door and a sensor stay where they are, whichever way the room stands and wherever its door is', () => {
  for (const rot of [0, 90, 180, 270]) for (const [w, o] of [['front', 400], ['front', 2300], ['right', 500], ['back', 700], ['left', 1200]]) {
    const d = mk(rot, w, o, [3]), was = spot(d), r = E.applyOps(d, [{ op: 'turn_rows', room: 'a' }], { mutate: true }); assert.deepEqual(r.problems, [], rot + w + o);
    spot(d).forEach((v, i) => assert.ok(Math.abs(v - was[i]) <= 2, rot + ' ' + w + ' ' + o + ': ' + spot(d) + ' was ' + was));
    const D = E.derive(d).room.a, md = D.doors.find((x) => x.main); assert.ok(md.v <= D.geom.dL / 2 + 1, 'the pens are numbered from the main door on: ' + rot + w + o + ' ' + md.v); assert.ok(D.pens.every((p) => !p.outside));
  }
});
test('a full lane is full the other way too, one with few pens keeps them, and what does not fit side by side is left alone', () => {
  const d = mk(0, 'front', 400, [23, 5]), r = E.applyOps(d, [{ op: 'turn_rows', room: 'a' }], { mutate: true }); assert.deepEqual(r.problems, []);
  const n = d.rooms[0].lanes.map((l) => l.runs[0].n); assert.ok(n[0] >= 36 && n[0] <= 41, String(n)); assert.equal(n[1], 5);
  const e = mk(0, 'front', 400, [5, 5, 5, 5, 5, 5], 2800, 900), j = JSON.stringify(e), q = E.applyOps(e, [{ op: 'turn_rows', room: 'a' }], { mutate: true }); assert.match(q.problems[0], /do not fit side by side/); assert.equal(JSON.stringify(e), j);
});
test('a room drawn with the mouse keeps its door too: its walls are numbered, not named', () => {
  for (const rot of [0, 90, 180, 270]) for (const w of [0, 1, 2, 3]) {
    const d = E.emptyDoc(); d.rooms = [{ id: 'a', name: 'A', use: 'Gestation', at: { x: 300, z: -200 }, rot: rot, outline: [[0, 0], [4150, 0], [4150, 2500], [0, 2500]], doors: [{ wall: w, offset: 700, main: true }], lanes: [{ runs: [], name: 'A' }] }];
    const at = () => { const s = E.doorSites(d)[0]; return [s.x, s.z, s.nx, s.nz].map(Math.round); }, was = at(), r = E.applyOps(d, [{ op: 'turn_rows', room: 'a' }], { mutate: true });
    assert.deepEqual(r.problems, []); at().forEach((v, i) => assert.ok(Math.abs(v - was[i]) <= 2, rot + ' ' + w + ': ' + at() + ' was ' + was));
  }
});
