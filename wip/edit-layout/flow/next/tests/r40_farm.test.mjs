// round 40, farm: grounds that meet, rooms with a slanted corner, a path that a room came to stand on, very long names, the direction line of a path
//   node --test tests/r40_farm.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const page = src('ActLayout3JS.dc.html'), farm = () => { const a = page.indexOf('  farmData(kind) {'), b = page.indexOf('  // a lane is a row of runs; each run is a pen type and a count', a), s = new Function('return new (class {' + page.slice(a, b) + '})()')(); s.E = E; return s.farmData('farm'); };
const boxes = (d, k) => { const o = E.derive(d)[k]; return Object.fromEntries(Object.keys(o).map((i) => [i, o[i].hull])); }, over = (a, b) => a.x0 < b.x1 - 1 && a.x1 > b.x0 + 1 && a.z0 < b.z1 - 1 && a.z1 > b.z0 + 1, clash = (o) => { const k = Object.keys(o); return k.some((a, i) => k.slice(i + 1).some((b) => over(o[a], o[b]))); };
test('F1: rooms grouped where they stand get a ground that touches the next one and does not lie on it; moved away, it has its full ground again', () => {
  const zone = farm(), nur = zone.sections.find((q) => q.name === 'Nursery'), at = (d) => JSON.stringify(d.rooms.map((r) => r.at)), was = at(zone), id = run(zone, { op: 'group', sections: [nur.id], as: 'zone' }).made[0]; let b = boxes(zone, 'zone');
  assert.equal(at(zone), was, 'no room moves'); assert.ok(!clash(b)); const other = Object.keys(b).find((k) => k !== id && Math.abs(b[k].x1 - b[id].x0) < 2); assert.ok(other, 'they touch'); const w = b[id].x1 - b[id].x0;
  run(zone, { op: 'move_zone', zone: id, dx: 3000, dz: 0 }); b = boxes(zone, 'zone'); assert.ok(!clash(b) && b[id].x1 - b[id].x0 > w + 50, 'the full ground');
  const sec = farm(), two = sec.rooms.filter((r) => /Room [12]$/.test(r.name)).map((r) => r.id), was2 = at(sec); assert.equal(two.length, 2); run(sec, { op: 'group', rooms: two, as: 'section' }); assert.equal(at(sec), was2); assert.ok(!clash(boxes(sec, 'section')));
});
test('F7: a room with a slanted corner closes round the pens that stand out, and so does one whose wall stands askew', () => {
  for (const o of [[[0, 0], [700, 0], [700, 1300], [500, 1500], [0, 1500]], [[0, 0], [700, 0], [700, 1300], [0, 1500]]]) {
    const d = E.emptyDoc(); run(d, [{ op: 'add_pen_type', id: 'crate', name: 'Crate', uses: ['Farrowing'], per: 1, w: 180, l: 270 }, { op: 'add_room', id: 'r', name: 'Room 1', at: { x: 0, z: 0 }, base: { w: 0, l: 1500 } }, { op: 'place_lane', room: 'r' }, { op: 'set_outline', room: 'r', outline: o }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 12 }]);
    assert.ok(E.derive(d).room.r.outside > 0, 'some pens stand out'); run(d, { op: 'fit_room', room: 'r', push: true }); assert.equal(E.derive(d).room.r.outside, 0);
    if (o.length === 5) { const q = d.rooms[0].outline, sl = q.filter((p, i) => { const b = q[(i + 1) % q.length]; return Math.min(Math.abs(p[0] - b[0]), Math.abs(p[1] - b[1])) > 1; }); assert.ok(sl.length <= 1, 'the walls beside the corner stay straight ' + JSON.stringify(q)); }
  }
});
test('F4: what is left of a path where a room stands on it: the parts outside, each ending half its width before the wall', () => {
  const parts = new Function('Component', src('flow.net.js') + '\nreturn pathParts;')(class {}), R = [{ x0: 10, x1: 20, z0: -5, z1: 5 }], r = (l) => l.map((p) => p.map((q) => [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]));
  const two = parts([{ x: 0, z: 0 }, { x: 40, z: 0 }], 2, R); assert.equal(two.length, 2); assert.ok(two[0][1].x <= 9.1 && two[0][1].x > 8.8 && two[1][0].x >= 20.9 && two[1][0].x < 21.2); assert.equal(parts([{ x: 12, z: 0 }, { x: 18, z: 0 }], 2, R).length, 0, 'nothing is left of one under the room'); assert.deepEqual(r(parts([{ x: 0, z: 8 }, { x: 40, z: 8 }], 2, R)), [[[0, 8], [40, 8]]], 'one beside it stays whole');
  assert.equal(parts([{ x: 0, z: 0 }, { x: 5, z: 0 }, { x: 5, z: 9 }, { x: 15, z: 9 }, { x: 15, z: 0 }], 2, R)[0].length, 5, 'its bends stay');
});
test('F9: a very long name gives way where a room would have none, and stays whole where there is space', () => {
  const { nameLayout, nameCut } = new Function('Component', src('flow.names.js') + '\nreturn { nameLayout, nameCut };')(class {}); assert.equal(nameCut('Gestation 2'), ''); assert.equal(nameCut('Gestation house on the north side 12'), 'Gestation ho… 12');
  const sq = (id, x, w, long) => ({ id, x: x + 15, y: 115, poly: [{ x, y: 100 }, { x: x + 30, y: 100 }, { x: x + 30, y: 130 }, { x, y: 130 }], forms: long ? { whole: [400, 22], two: null, cut: [95, 22], tag: null, mini: null } : { whole: [w, 22], two: null, tag: null, mini: null }, free: null, row: '', pin: false, was: null, low: false });
  const R = [0, 1, 2, 3, 4, 5].map((i) => sq('r' + i, 200 + i * 70, 60, i === 2)), O = { W: 800, H: 230, taken: [{ l: 0, r: 800, t: 0, b: 84 }, { l: 0, r: 800, t: 146, b: 230 }], ways: [], hold: false }, n = nameLayout(R, O); assert.equal(n.r2 && n.r2.f, 'cut'); assert.ok(Object.keys(n).length > 1);
  const free = nameLayout([sq('a', 300, 60, true)], { W: 1000, H: 600, taken: [], ways: [], hold: false }); assert.equal(free.a.f, 'whole');
});
test('F5: the line of a path speaks of a dot only when that dot is in the window', () => {
  const guide = new Function('Component', src('flow.guide.js') + '\nreturn guideText;')(class {}), t = (o) => guide(Object.assign({ at: 'farm', rooms: 2, pick: 'path' }, o))[1];
  assert.ok(!/dot/.test(t({ far: true, pick: '' }))); assert.match(t({ bend: true, wide: true, end: true }), /white dot to bend/); assert.equal(t({ end: true }), 'Drag a dot to move that end of the path'); assert.ok(!/another door/.test(t({ end: true, wide: true })));
});
