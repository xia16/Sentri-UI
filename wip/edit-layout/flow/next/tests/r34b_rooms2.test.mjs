// Round 34, second pass, rooms: the box of a room with a set size, the door between two lanes that stand close, doors put by hand, a room made like one whose rows run the other way
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const TY = [['stall', 'Gestation stall', 'Gestation', 65, 210], ['group', 'Group pen', 'Finishing', 300, 500], ['crate', 'Farrowing crate', 'Farrowing', 180, 270]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
const run = (d, ...ops) => { const r = E.applyOps(d, ops.map((o) => Object.assign({ room: 'b' }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const rect = (W, L) => [[0, 0], [W, 0], [W, L], [0, L]];
const room = (W, L, ...ops) => { const d = E.emptyDoc(); run(d, ...TY, { op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } }); d.rooms[0].outline = rect(W, L); if (ops.length) run(d, ...ops); return d; };
const R = (d, id) => d.rooms.find((r) => r.id === (id || 'b')), G = (d, id) => E.roomGeom(R(d, id), E.typesMap(d)), box = (d, id) => E.fpOf(R(d, id), G(d, id));
const lane = (type, n) => ({ op: 'add_lane', runs: [{ type: type, n: n }] });

test('a room with a set size is as large as its walls and the pens in it, not as the walkways its lanes would like', () => {
  for (const rot of [0, 90, 180, 270]) {
    const d = room(1080, 2340, lane('stall', 34), lane('stall', 34)), r = R(d); r.rot = rot; r.aisle = { left: 420, right: 450, between: 120, front: 88, back: 42 }; const g = G(d), f = box(d); assert.ok(g.dW > 1080, 'the walkways ask for ' + g.dW); assert.deepEqual([g.W, g.L], [1080, 2340]); assert.deepEqual(rot % 180 ? [f.z1 - f.z0, f.x1 - f.x0] : [f.x1 - f.x0, f.z1 - f.z0], [1130, 2390]);
    // (pens that stand out past a wall take their floor, the walls do not move with them)
    r.outline = rect(1080, 1500); const h = G(d), w = E.wallBox(r, h); assert.ok(h.L > 1500, 'the pens need ' + h.L); assert.deepEqual(rot % 180 ? [w.z1 - w.z0, w.x1 - w.x0] : [w.x1 - w.x0, w.z1 - w.z0], [1130, 1550]);
  }
});
test('two lanes closer than a doorway: a main door nobody touched stands between them, one put by hand stays', () => {
  const d = room(530, 2400, lane('stall', 20), lane('stall', 20)); R(d).aisle = { left: 0, right: 0, wall: 0, between: 50 }; const l = G(d).lanes, mid = (l[0].x1 + l[1].x0) / 2; assert.ok(l[1].x0 - l[0].x1 < 80);
  R(d).doors = [{ wall: 0, offset: 420, main: true, auto: true }]; assert.equal(Math.round(G(d).doors[0].u), Math.round(mid)); R(d).doors = [{ wall: 0, offset: 420, main: true }]; assert.equal(G(d).doors[0].u, 420);
});
test('doors somebody put there that a lane stands in front of: where they step aside to', () => {
  const d = room(1600, 2400, lane('group', 7), lane('group', 7)), l = G(d).lanes, ask = (...doors) => { R(d).doors = doors; return E.doorsShut(R(d), G(d)); }, mid = l[1].x0 + 200;
  const q = ask({ wall: 0, offset: mid, main: true }); assert.equal(q.length, 1); assert.ok(q[0].u - q[0].w / 2 >= l[0].x1 && q[0].u + q[0].w / 2 <= l[1].x0 || q[0].u - q[0].w / 2 >= l[1].x1, 'beside the lanes: ' + q[0].u);
  assert.deepEqual(ask({ wall: 0, offset: (l[0].x1 + l[1].x0) / 2, main: true }), [], 'in the walkway: it stays'); assert.deepEqual(ask({ wall: 0, offset: mid, main: true, auto: true }), [], 'nobody touched it: that one steps aside by itself');
  const two = ask({ wall: 0, offset: l[1].x1 + 100, main: true }, { wall: 0, offset: l[1].x0 + 60 }); assert.deepEqual(two.map((x) => x.i), [1], 'the second door'); assert.ok(two[0].u < l[1].x0, 'to the walkway where no other door is: ' + two[0].u);
  // (pens stand out past the wall: the free floor beyond them is no place for a door)
  R(d).outline = rect(1180, 2400); R(d).lanes.push({ name: 'C', runs: [{ type: 'group', n: 3 }] }); const o = G(d).lanes, far = ask({ wall: 0, offset: o[1].x0 + 100, main: true }); assert.ok(o[2].x1 > 1180, 'lane C stands out'); assert.ok(far.every((x) => x.u + x.w / 2 <= 1180 && x.offset >= x.w / 2), JSON.stringify(far)); R(d).lanes.pop(); R(d).outline = rect(1600, 2400);
  assert.deepEqual(ask({ wall: 0, offset: mid, main: true, to: { kind: 'room', id: 'x', door: 'y' } }), [], 'a doorway between two rooms stays'); assert.deepEqual(ask({ wall: 1, offset: 900, main: true }), [], 'in a side wall');
});
test('made like a room whose rows run the other way, with the same walls: the walls stay, the rows lie as they do there, the door stays in its wall', () => {
  // (the other room lies three quarters round, its door on the left; the new one is drawn as it lies on the farm)
  const make = (wall, w, l) => { const d = room(810, 550, lane('crate', 3), lane('crate', 3)); R(d).rot = 270; R(d).aisle = { front: 0, back: 0 }; run(d, { op: 'add_room', id: 'n', name: 'New', at: { x: 6000, z: 6000 } }); const n = R(d, 'n'); n.outline = rect(w, l); n.doors = [{ wall: ['front', 'right', 'back', 'left'].indexOf(wall), offset: (wall === 'left' || wall === 'right' ? l : w) / 2, main: true }]; return d; };
  const at = (d) => { const g = G(d, 'n'), x = g.doors[0], p = E.worldAt(R(d, 'n'), g, x.u, x.v); return [Math.round(p.x), Math.round(p.z)]; };
  for (const [wall, rot] of [['left', 270], ['right', 90], ['front', 270], ['back', 270]]) {
    const d = make(wall, 550, 810), b0 = box(d, 'n'), p0 = at(d); run(d, { op: 'like_room', room: 'n', from: 'b', push: true }); const b1 = box(d, 'n'), p1 = at(d); assert.deepEqual(b1, b0, wall + ': the same walls'); assert.equal(R(d, 'n').rot, rot, wall + ': the way it lies'); assert.ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 60, wall + ': the door ' + p0 + ' > ' + p1); assert.equal(E.derive(d).room.n.pens.length, 6);
  }
  // (it lies the other way itself: it keeps that)
  const d = make('front', 810, 550); run(d, { op: 'like_room', room: 'n', from: 'b', push: true }); assert.equal(R(d, 'n').rot || 0, 0); const f = box(d, 'n'); assert.deepEqual([f.x1 - f.x0, f.z1 - f.z0], [860, 600]);
});
test('while a ring changes the size of pens the view does not go along with the room, and the question about the pigs is not lost to the words about the door', () => {
  const s = fs.readFileSync(new URL('../flow.ui.js', import.meta.url), 'utf8'); assert.ok(/res\.slid && !res\.problems\.length && !\/\^\(deep\|wide\)\$\/\.test\(this\.FL\.pull\)/.test(s)); assert.ok(/F\.msg && !\/\^The door moved \/\.test\(F\.msg\)/.test(s));
});
