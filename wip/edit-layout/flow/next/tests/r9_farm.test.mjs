// Round 9, farm agent: doors that know their other side (E2), paths you draw and change (E1). Engine only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
import * as BASE from './_r9base.engine.mjs';

const presets = () => [
  { id: 'crate', name: 'Farrowing crate', uses: ['Farrowing'], per: 1, w: 180, l: 270 },
  { id: 'gest', name: 'Gestation stall', uses: ['Gestation'], per: 1, w: 65, l: 210 }
];
// two rooms of one section; b stands where it is told (cm)
function two(bAt, extraA, extraB) {
  const d = E.emptyDoc();
  const ops = [{ op: 'add_zone', id: 'z', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'Farrowing', code: 'FAR', zone: 'z' }].concat(presets().map((p) => Object.assign({ op: 'add_pen_type' }, p)));
  ops.push(Object.assign({ op: 'add_room', id: 'a', name: 'Room 1', section: 's', at: { x: 0, z: 0 }, base: { w: 900, l: 2400 } }, extraA || {}));
  ops.push(Object.assign({ op: 'add_room', id: 'b', name: 'Room 2', section: 's', at: bAt || { x: 3000, z: 0 }, base: { w: 900, l: 2400 } }, extraB || {}));
  const res = E.applyOps(d, ops, { mutate: true });
  assert.deepEqual(res.problems, []);
  return d;
}
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const R = (d, id) => d.rooms.find((r) => r.id === id);
const geo = (d, id) => E.roomGeom(R(d, id), E.typesMap(d));
// room b put wall to wall on a's right (the footprints touch), with a door on each touching wall at the same height
function joined() {
  const d = two({ x: 3000, z: 0 });
  const ga = geo(d, 'a');
  run(d, { op: 'move_room', room: 'b', at: { x: ga.fw, z: 0 }, exact: true });
  run(d, { op: 'move_door', room: 'b', door: 'main' }); // (placed by the farmer: a door nobody placed would become the doorway)
  run(d, [{ op: 'add_door', room: 'a', wall: 'right', offset: 600 }]);
  return d;
}

test('E2-1: an old document without doors or to loads and derives exactly as before', () => {
  ['acres', 'groupgest', 'sketch', 'weaner'].forEach((n) => {
    const doc = JSON.parse(fs.readFileSync(new URL('../farms/' + n + '.json', import.meta.url), 'utf8'));
    // (a door also says how wide it is: 160 cm, as it always was)
    const der = E.derive(JSON.parse(JSON.stringify(doc))); Object.values(der.room).forEach((r) => (r.doors || []).forEach((x) => { assert.equal(x.w, 160); delete x.w; }));
    const a = JSON.stringify(der, (k, v) => (k === 'hold' || k === 'wide' ? undefined : v)), b = JSON.stringify(BASE.derive(JSON.parse(JSON.stringify(doc))));
    assert.equal(a, b, n + ' derives the same');
    // an op that works the links out changes nothing when no two doors face each other
    const d2 = JSON.parse(JSON.stringify(doc)), res = E.applyOps(d2, [{ op: 'link_doors' }], { mutate: true });
    assert.deepEqual(res.problems, []);
    assert.equal(JSON.stringify(d2), JSON.stringify(doc), n + ' is not rewritten');
  });
});

test('E2-2: the same ops give the same document as before when the rooms stand apart', () => {
  const ops = JSON.parse(fs.readFileSync(new URL('../farms/acres.ops.json', import.meta.url), 'utf8'));
  const a = E.applyOps(E.emptyDoc(), ops), b = BASE.applyOps(BASE.emptyDoc(), ops);
  assert.equal(JSON.stringify(a.doc), JSON.stringify(b.doc));
  assert.deepEqual(a.problems, b.problems);
});

test('E2-3: a door added on a wall that stands against another room goes through both: two linked sides, each its own door', () => {
  const d = joined();
  const A = R(d, 'a'), B = R(d, 'b');
  assert.equal(A.doors.length, 2); assert.equal(B.doors.length, 2, 'the other side was added in room 2');
  const da = A.doors[1], db = B.doors.find((x) => !x.main);
  assert.ok(da.id && db.id, 'both sides have ids');
  assert.deepEqual(da.to, { kind: 'room', id: 'b', door: db.id, auto: true });
  assert.deepEqual(db.to, { kind: 'room', id: 'a', door: da.id, auto: true });
  assert.equal(B.doors.find((x) => x.main).to, undefined, 'the main door of room 2 still leads nowhere recorded');
  // the derived doors carry it too
  assert.deepEqual(E.derive(d).room.a.doors[1].to, da.to);
});

test('E2-4: two doors that face across touching walls link by themselves when the room is moved there; moving away unlinks both', () => {
  const d = two({ x: 3000, z: 0 });
  // offsets run round the room: 600 cm up the right wall of one faces 1800 cm along the left wall of the other (24 m walls)
  run(d, [{ op: 'add_door', room: 'a', wall: 'right', offset: 600 }, { op: 'add_door', room: 'b', wall: 'left', offset: 1800 }]);
  assert.equal(R(d, 'a').doors[1].to, undefined, 'apart: no doorway');
  const ga = geo(d, 'a');
  const res = run(d, { op: 'move_room', room: 'b', at: { x: ga.fw, z: 0 }, exact: true });
  const da = R(d, 'a').doors[1], db = R(d, 'b').doors[1];
  assert.equal(da.to && da.to.kind, 'room'); assert.equal(da.to.id, 'b'); assert.equal(db.to.id, 'a'); assert.equal(db.to.door, da.id);
  assert.ok(res.changes.some((c) => /share a doorway/.test(c)), res.changes.join(' | '));
  assert.equal(E.applyOps(d, [{ op: 'link_doors' }]).changes.length, 0, 'said once');
  run(d, { op: 'move_room', room: 'b', at: { x: ga.fw + 500, z: 0 }, exact: true });
  assert.equal(R(d, 'a').doors[1].to, undefined); assert.equal(R(d, 'b').doors[1].to, undefined);
});

test('E2-5: moving one side of a doorway slides the other; another wall is refused; it stops where a wall ends', () => {
  const d = joined();
  const k = 1, before = E.doorSites(d).filter((s) => !s.main);
  run(d, { op: 'move_door', room: 'a', door: k, offset: 900 });
  const after = E.doorSites(d).filter((s) => !s.main);
  assert.equal(after.length, 2);
  assert.ok(Math.abs(after[0].z - after[1].z) < 2 && Math.abs(after[0].x - after[1].x) < 60, 'the two sides still face: ' + JSON.stringify(after.map((s) => [s.x, s.z])));
  assert.ok(Math.abs(after[0].z - before[0].z) > 200, 'they moved');
  assert.equal(R(d, 'a').doors[1].to.kind, 'room', 'still linked'); assert.ok(R(d, 'a').doors[1].id, 'the id stays');
  const r = E.applyOps(d, [{ op: 'move_door', room: 'a', door: k, wall: 'back', offset: 300 }], { mutate: true });
  assert.equal(r.problems.length, 1); assert.match(r.problems[0], /slides along this wall only/);
  run(d, { op: 'move_door', room: 'b', door: R(d, 'b').doors.findIndex((x) => !x.main), offset: 99999 });
  const s2 = E.doorSites(d).filter((s) => !s.main);
  s2.forEach((s) => assert.ok(s.offset <= s.len - s.w / 2 - 10 + 1 && s.offset >= s.w / 2 + 10 - 1, 'inside its wall'));
  assert.ok(Math.abs(s2[0].z - s2[1].z) < 2, 'still facing at the end of the wall');
});

test('E2-6: deleting one side of a doorway deletes the other; the other room\'s main door is refused', () => {
  const d = joined();
  run(d, { op: 'remove_door', room: 'b', door: R(d, 'b').doors.findIndex((x) => !x.main) });
  assert.equal(R(d, 'a').doors.length, 1); assert.equal(R(d, 'b').doors.length, 1);
  // a doorway onto room 2's main door: room 1's side cannot go alone
  const d2 = joined(), kb = R(d2, 'b').doors.findIndex((x) => !x.main);
  run(d2, { op: 'set_main_door', room: 'b', door: kb });
  const r = E.applyOps(d2, [{ op: 'remove_door', room: 'a', door: 1 }], { mutate: true });
  assert.equal(r.problems.length, 1); assert.match(r.problems[0], /main door of Room 2/);
  assert.equal(R(d2, 'a').doors.length, 2);
});

test('E2-7: removing a room takes the link off its neighbour; a copy starts unlinked', () => {
  const d = joined();
  const c = E.applyOps(d, [{ op: 'copy_room', room: 'a' }]);
  assert.deepEqual(c.problems, []);
  const copy = c.doc.rooms.find((r) => r.id !== 'a' && r.id !== 'b');
  assert.ok(copy); assert.ok((copy.doors || []).every((x) => !x.to || x.to.id !== 'b'), 'the copy is not a side of the doorway');
  assert.equal(R(c.doc, 'b').doors.find((x) => !x.main).to.id, 'a', 'room 2 still leads into room 1');
  run(d, { op: 'remove', rooms: ['b'] });
  assert.equal(R(d, 'a').doors[1].to, undefined);
});

test('E2-8: the farmer says where a door leads: outside, a path, the room across; null works it out again', () => {
  const d = joined();
  run(d, { op: 'set_door_to', room: 'a', door: 1, to: { kind: 'out' } });
  assert.deepEqual(R(d, 'a').doors[1].to, { kind: 'out' });
  assert.equal(R(d, 'b').doors.find((x) => !x.main).to, undefined, 'the other side is unlinked too');
  run(d, { op: 'link_doors' });
  assert.deepEqual(R(d, 'a').doors[1].to, { kind: 'out' }, 'the choice stays');
  run(d, { op: 'set_door_to', room: 'a', door: 1, to: { kind: 'room', room: 'b', door: R(d, 'b').doors.findIndex((x) => !x.main) } });
  const da = R(d, 'a').doors[1], db = R(d, 'b').doors.find((x) => !x.main);
  assert.deepEqual(da.to, { kind: 'room', id: 'b', door: db.id }); assert.deepEqual(db.to, { kind: 'room', id: 'a', door: da.id });
  const bad = E.applyOps(d, [{ op: 'set_door_to', room: 'a', door: 0, to: { kind: 'room', room: 'b', door: 0 } }], { mutate: true });
  assert.match(bad.problems[0], /not across the wall/);
  run(d, { op: 'set_door_to', room: 'a', door: 1, to: null });
  assert.equal(R(d, 'a').doors[1].to.auto, true, 'worked out again: the doorway');
  // a path to a door
  run(d, { op: 'add_path', pts: [[-500, 0], [-500, 3000]] });
  const pid = d.paths[0].id;
  run(d, { op: 'set_door_to', room: 'a', door: 0, to: { kind: 'path', id: pid } });
  assert.deepEqual(R(d, 'a').doors[0].to, { kind: 'path', id: pid });
  run(d, { op: 'remove_path', id: pid });
  assert.equal(R(d, 'a').doors[0].to, undefined, 'the path went: the link goes');
});

test('E2-9: doorTo: a door with nothing recorded opens onto the path that reaches it, else nothing (the outside); no room is rewritten', () => {
  const d = two({ x: 3000, z: 0 });
  const s = E.doorSites(d, ['a'])[0];
  assert.equal(E.doorTo(d, 'a', 0), null);
  const before = JSON.stringify(d.rooms);
  run(d, { op: 'add_path', pts: [[Math.round(s.x), Math.round(s.z)], [Math.round(s.x + s.nx * 600), Math.round(s.z + s.nz * 600)]] });
  assert.deepEqual(E.doorTo(d, 'a', 0), { kind: 'path', id: d.paths[0].id, auto: true });
  assert.equal(JSON.stringify(d.rooms), before, 'drawing a path rewrites no room');
  const opt = E.doorOptions(d, 'a', 0).map((o) => o.kind);
  assert.deepEqual(opt, ['path', 'out']);
});

test('E1-1: set_path reshapes, moves and widens a path; a suggested one becomes the farmer\'s; bad input is refused', () => {
  const d = E.emptyDoc();
  run(d, { op: 'add_path', auto: true, pts: [[0, 0], [500, 0], [500, 800]] });
  run(d, { op: 'set_path', id: 'p1', by: { x: 100, z: -50 } });
  assert.deepEqual(d.paths[0], { id: 'p1', pts: [[100, -50], [600, -50], [600, 750]] });
  run(d, { op: 'set_path', id: 'p1', pts: [[0, 0], [0, 0], [300, 0]], w: 200 });
  assert.deepEqual(d.paths[0], { id: 'p1', pts: [[0, 0], [300, 0]], w: 200 });
  run(d, { op: 'set_path', id: 'p1', w: 120 });
  assert.equal(d.paths[0].w, undefined, 'the default width is not stored');
  const r = E.applyOps(d, [{ op: 'set_path', id: 'p1', pts: [[0, 0]] }, { op: 'set_path', id: 'p1', w: 20 }, { op: 'set_path', id: 'p9', w: 200 }, { op: 'add_path', pts: [[0, 0], [1, 1]], w: 9000 }], { mutate: true });
  assert.equal(r.problems.length, 4);
  run(d, { op: 'add_path', pts: [[0, 0], [0, 900]], w: 250 });
  assert.equal(d.paths[1].w, 250);
});

test('E1-2: link and path ops stay quick on a big farm (no heavy work per drag step)', () => {
  const doc = JSON.parse(fs.readFileSync(new URL('../farms/acres.json', import.meta.url), 'utf8'));
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) E.applyOps(doc, [{ op: 'move_door', room: doc.rooms[0].id, door: 0, offset: 300 + i * 10 }]);
  const ms = (performance.now() - t0) / 20;
  assert.ok(ms < 40, 'a door step takes ' + ms.toFixed(1) + ' ms');
});
