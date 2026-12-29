// round 41, farm: a zone moves as one piece, a room put back brings its neighbours back, names that are free, the word for a thing before its name
//   node --test tests/r41_farm.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const page = src('ActLayout3JS.dc.html'), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a > 0 && b > a, from); return page.slice(a, b); };
const farm = () => { const s = new Function('return new (class {' + cut('  farmData(kind) {', '  // a lane is a row of runs; each run is a pen type and a count') + '})()')(); s.E = E; return s.farmData('farm'); };
const box = (d, k, id) => E.derive(d)[k][id].hull, by = (d, n) => d.rooms.find((r) => r.name === n);

test('E2: a zone with a size and a room in it lands with its room, and only what lies there is in its way', () => {
  const make = () => { const d = farm(); run(d, [{ op: 'add_zone', id: 'z3', name: 'Zone 3', at: { x: 8500, z: -7600 }, size: { w: 4800, h: 3200 } }, { op: 'add_room', id: 'r', name: 'Room 5', zone: 'z3', at: { x: 6400, z: -8800 } }, { op: 'add_section', id: 'e', name: 'Empty', zone: 'z3', at: { x: 9500, z: -7600 }, size: { w: 1200, h: 1600 } }]); return d; };
  const see = (d) => [box(d, 'zone', 'z3').x0, box(d, 'section', 'e').x0, by(d, 'Room 5').at.x], iso = (d) => box(d, 'zone', d.zones.find((z) => z.name === 'Isolation Zone').id);
  // past Isolation Zone, onto free ground: exactly by as much
  const d = make(), a = see(d), far = iso(d).x1 + 3000 - box(d, 'zone', 'z3').x0, r = run(d, { op: 'move_zone', zone: 'z3', dx: far, dz: 0 }); assert.deepEqual(see(d).map((v, i) => v - a[i]), [far, far, far]); assert.ok(!r.changes.some((c) => /landed/.test(c)), r.changes.join());
  // onto a room of no zone: as a whole beside it, said once
  const q = make(); run(q, { op: 'add_room', id: 'f', name: 'Free', at: { x: 2000, z: -8800 } }); const b = see(q), s = run(q, { op: 'move_zone', zone: 'z3', dx: -5000, dz: 0 }), by1 = see(q).map((v, i) => v - b[i]); assert.ok(by1.every((v) => v === by1[0]), by1.join()); assert.equal(s.changes.filter((c) => /to stay clear of Free/.test(c)).length, 1);
  const z = box(q, 'zone', 'z3'), f = by(q, 'Free').at; assert.ok(z.x0 > f.x || z.x1 <= f.x || z.z0 > f.z || z.z1 <= f.z, 'the free room is not on it');
});
test('E9: a room put back as it was brings back what had moved over for it, also to a size in between', () => {
  const d = farm(), was0 = JSON.stringify(d), n = by(d, 'Nursery 1'), w = JSON.parse(JSON.stringify(n)), at = () => by(d, 'Nursery 2').at.x, x0 = at();
  run(d, { op: 'like_room', room: n.id, from: by(d, 'Gestation 1').id, push: true, devices: 'keep' }); assert.ok(at() > x0 + 500, 'Nursery 2 moved over'); run(d, { op: 'room_back', room: n.id, was: w }); assert.equal(at(), x0); assert.equal(JSON.stringify(d), was0);
  const size = (cm) => run(d, { op: 'set_room_size', room: n.id, w: cm, l: 4000, push: true, clear: true }); size(1200); const x1 = at(), mid = JSON.parse(JSON.stringify(n)); size(1900); assert.ok(at() > x1); run(d, { op: 'room_back', room: n.id, was: mid }); assert.equal(at(), x1);
  // moved by hand since: it stays where it was put
  size(1900); run(d, { op: 'move_room', room: by(d, 'Nursery 2').id, by: { x: 400, z: 0 }, exact: true }); const x2 = at(); run(d, { op: 'room_back', room: n.id, was: mid }); assert.equal(at(), x2);
});
test('E4, E5: the next free number on the whole farm, and no word said twice', () => {
  const f = new Function('return new (class {' + cut('  freeRoomName(n, but) {', '  // a room in the section you are in, where the person clicked') + cut('  kindName(word, name) {', '  doDelete(kind, ids) {') + '})()')(); f.E = E; const M = { rooms: [{ id: 'a', name: 'Nursery 1' }, { id: 'b', name: 'Nursery 2' }, { id: 'c', name: 'Room 5' }] }; f.M = () => M;
  assert.equal(f.freeRoomName('Nursery 1', 'c'), 'Nursery 3'); assert.equal(f.freeRoomName('Nursery 1', 'a'), 'Nursery 1'); assert.equal(f.freeRoomName('Weaners 1', 'c'), 'Weaners 1');
  assert.equal(f.kindName('Section', 'Section 5'), 'Section 5'); assert.equal(f.kindName('Section', 'Weaners'), 'Section Weaners'); assert.equal(f.kindName('Zone', 'Isolation Zone'), 'Isolation Zone'); assert.equal(f.kindName('Zone', 'North'), 'Zone North');
});
test('a room clicked out at the edge: the ground of the zone, and of its section, ends half way to it; an empty section beyond is not cut off', () => {
  const d = farm(), r = by(d, 'Nursery 2'), z = d.zones.find((q) => q.name === 'Production Zone 1'), at = JSON.stringify(d.rooms.map((q) => q.at)); run(d, { op: 'set_room', room: r.id, zone: '' }); const full = box(d, 'zone', z.id).x1; assert.ok(full > r.at.x + 100, 'the full ground lies under it');
  z.meets = ['room:' + r.id]; const h = box(d, 'zone', z.id), n1 = by(d, 'Nursery 1'), s = box(d, 'section', d.sections.find((q) => q.name === 'Nursery').id); assert.ok(h.x1 < r.at.x && h.x1 > n1.at.x + 900 && s.x1 <= h.x1, [h.x1, s.x1, r.at.x].join()); assert.equal(JSON.stringify(d.rooms.map((q) => q.at)), at);
  run(d, { op: 'set_room', room: r.id, zone: z.id }); assert.ok(box(d, 'zone', z.id).x1 > r.at.x + 900, 'in again: under it');
  run(d, [{ op: 'set_room', room: r.id, zone: '' }, { op: 'add_section', id: 'e', name: 'Empty', zone: z.id, at: { x: r.at.x + 4000, z: -2000 }, size: { w: 1200, h: 1600 } }]); const e = box(d, 'section', 'e'); assert.equal(e.x1 - e.x0, 1200);
});
test('E1: the ground of an empty zone counts like any other', () => {
  const l = /\n  plcLies\(f, b\) (\{.*\}),\n/.exec(src('flow.paths.js')), lies = new Function('f', 'b', l[1]), f = { x0: 0, x1: 10, z0: 0, z1: 10 }; assert.equal(lies(f, { x0: 8, x1: 30, z0: 0, z1: 30, empty: true }), 20); assert.equal(lies(f, null), 0); assert.equal(lies(f, { x0: 10, x1: 30, z0: 0, z1: 30 }), 0);
});
test('E1: a room put down on the farm while a neighbour of a room that was made wider still knows its old place: the zone in the way makes room, nothing breaks', () => {
  const d = farm(); run(d, { op: 'set_room_size', room: 'n1', w: 1500, l: 4200, push: true, clear: true }); assert.ok(by(d, 'Nursery 2').aside); const z = d.zones.find((q) => q.name === 'Production Zone 1'), from = E.derive(d).zones.find((q) => q.id === z.id).hull;
  d.rooms.push({ id: 'x', name: 'Room 5', section: '', zone: z.id, num: 1, at: { x: 2700, z: -7500 }, rot: 0, aLeft: true, lanes: [], base: { w: 900, l: 2400 } }); const r = E.applyOps(d, [{ op: 'make_way', zone: z.id, from: from }]); assert.deepEqual(r.changes, ['Isolation Zone moved over to make room']); assert.ok(by(r.doc, 'Nursery 2').aside, 'and the neighbour still knows its old place');
});
