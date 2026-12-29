// round 40, room: a walkway across the lanes goes along them (move_gap), and the doors of a reshaped room keep their places
//   node --test tests/r40_room.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
const page = fs.readFileSync(new URL('../ActLayout3JS.dc.html', import.meta.url), 'utf8'), a0 = page.indexOf('  farmData(kind) {'), b0 = page.indexOf('  // a lane is a row of runs; each run is a pen type and a count', a0);
const S = new Function('return new (class {' + page.slice(a0, b0) + '})()')(); S.E = E;
const farm = () => S.farmData('farm'), room = (d, id) => d.rooms.find((r) => r.id === id), ns = (d, k = 4) => room(d, 'g1').lanes.slice(0, k).map((l) => l.runs.map((u) => u.n).join('|')).join(' '), codes = (d) => E.derive(d).room.g1.pens.map((p) => p.code).join();
const cut = () => { const b = E.applyOps(farm(), [{ op: 'split_lane', room: 'g1', lane: 1, after: 20, all: true }]); assert.deepEqual(b.problems, []); return b.doc; }, at = (by, l = [0, 1, 2, 3]) => [{ op: 'move_gap', room: 'g1', at: l.map((i) => ({ lane: i, run: 1, by: by })) }];
test('a walkway across goes along its lanes, and the pens and the devices keep their numbers', () => {
  const d = cut(); assert.equal(ns(d), '20|30 20|30 20|30 20|30'); const a = E.applyOps(d, at(5)); assert.deepEqual(a.problems, []); assert.equal(ns(a.doc), '25|25 25|25 25|25 25|25'); assert.equal(codes(a.doc), codes(d));
  assert.deepEqual(room(a.doc, 'g1').lanes.map((l) => l.runs.map((u) => [u.gap, u.cross])), room(d, 'g1').lanes.map((l) => l.runs.map((u) => [u.gap, u.cross]))); assert.deepEqual(E.derive(a.doc).room.g1.devices.map((x) => (x.pens || []).join()), E.derive(d).room.g1.devices.map((x) => (x.pens || []).join()));
  assert.equal(ns(E.applyOps(a.doc, at(-5)).doc), ns(d));
});
test('it keeps a pen on both sides, whole pens only, and no lane moves when one can not', () => { const d = cut(); [30, -20, 1.5].forEach((by) => { const a = E.applyOps(d, [{ op: 'move_gap', room: 'g1', at: [{ lane: 0, run: 1, by: 1 }, { lane: 1, run: 1, by: by }] }]); assert.equal(a.problems.length, 1); assert.equal(ns(a.doc || d), ns(d)); }); });
test('between two kinds of pens, or where there is no walkway, nothing moves', () => { const d = cut(), q = E.applyOps(d, [{ op: 'set_run', room: 'g1', lane: 0, run: 1, type: room(d, 'g1').lanes[4].runs[0].type }]); assert.deepEqual(q.problems, []); assert.equal(E.applyOps(q.doc, at(1, [0])).problems.length, 1); assert.equal(E.applyOps(farm(), at(1, [0])).problems.length, 1); });
// the wall on the left of a room with a step in it, pulled by cm
const step = (nm) => { const d = farm(), r = d.rooms.find((x) => x.name === nm), g = E.roomGeom(r, E.typesMap(d)), W = Math.round(g.W), L = Math.round(g.L), v = Math.round(L * 0.6), u = Math.round(W * 0.9); const a = E.applyOps(d, [{ op: 'move_door', room: r.id, door: 'main', offset: Math.round(g.doors[0].offset), auto: true }, { op: 'set_outline', room: r.id, outline: [[0, 0], [W, 0], [W, v], [u, v], [u, L], [0, L]] }]); assert.deepEqual(a.problems, []); return { d: a.doc, id: r.id }; };
const pull = (q, by) => { const r = room(q.d, q.id), lo = Math.min(...r.outline.map((p) => p[0])), a = E.applyOps(q.d, [{ op: 'set_outline', room: q.id, outline: r.outline.map((p) => [p[0] === lo ? p[0] - by : p[0], p[1]]) }]); assert.deepEqual(a.problems, []); return { d: a.doc, id: q.id }; };
const door = (q) => { const r = room(q.d, q.id), x = E.roomGeom(r, E.typesMap(q.d)).doors[0]; return Math.round(r.at.x + x.u); };
for (const nm of ['Gestation 3', 'Sick room']) test(nm + ', reshaped: a wall goes out and in and back, and the main door is at its old place', () => {
  const q = step(nm), at0 = door(q); let k = q; for (const by of [300, -300, -120, 120, 60, -60]) { k = pull(k, by); const w = room(k.d, k.id).outline, W = Math.max(...w.map((p) => p[0])) - Math.min(...w.map((p) => p[0])), w0 = room(q.d, q.id).outline, W0 = Math.max(...w0.map((p) => p[0])) - Math.min(...w0.map((p) => p[0])); if (Math.abs(W - W0) < 1) assert.ok(Math.abs(door(k) - at0) <= 1, 'after ' + by + ': ' + at0 + ' ' + door(k)); }
});
