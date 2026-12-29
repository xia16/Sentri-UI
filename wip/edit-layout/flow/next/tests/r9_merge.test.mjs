// Round 9, merge agent: where the room, pen and farm agents' engine changes meet (push x doorways, pair types x move_run,
// pair runs x old documents).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
import * as BASE from './_r9base.engine.mjs';

const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const types = () => [
  { id: 'crate', name: 'Farrowing crate', uses: ['Farrowing'], per: 1, w: 180, l: 270 },
  { id: 'sick', name: 'Sick pen', uses: ['Farrowing'], per: 1, w: 240, l: 300 }
];
// rooms 1 and 2 in a row 310 cm apart (lanes A and B of 8 crates each); room 3 wall to wall behind room 2, with a doorway
function rooms() {
  const d = E.emptyDoc();
  run(d, [{ op: 'add_zone', id: 'z', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'Farrowing', code: 'FAR', zone: 'z' }].concat(types().map((p) => Object.assign({ op: 'add_pen_type' }, p))));
  let x = 0;
  for (let i = 1; i <= 2; i++) {
    const id = 'r' + i;
    run(d, { op: 'add_room', id: id, name: 'Room ' + i, section: 's', at: { x: x, z: 0 }, base: { w: 0, l: 2400 } });
    run(d, [{ op: 'place_lane', room: id }, { op: 'add_run', room: id, lane: 'A', type: 'crate', n: 8 }, { op: 'place_lane', room: id, beside: 'A', side: 'right' }, { op: 'add_run', room: id, lane: 'B', type: 'crate', n: 8 }]);
    x = E.derive(d).room[id].fp.x1 + 310;
  }
  const f2 = E.derive(d).room.r2.fp, m2 = E.doorSites(d, ['r2'])[0];
  run(d, { op: 'add_room', id: 'r3', name: 'Room 3', section: 's', at: { x: f2.x0, z: f2.z1 + 2000 }, base: { w: 900, l: 1200 } });
  run(d, { op: 'move_room', room: 'r3', at: { x: f2.x0, z: f2.z1 }, exact: true });
  run(d, { op: 'add_door', room: 'r3', wall: 'back', offset: m2.offset });
  return d;
}

// (round 44: a room that is pushed along the wall of its neighbour keeps the doorway, as one that is dragged along it does; only rooms that no longer stand wall to wall there lose it)
test('M2: a push along the wall of a neighbour keeps their doorway whole, a push away from it takes it apart (both sides)', () => {
  const d = rooms();
  assert.equal(E.doorSites(d, ['r2'])[0].to.id, 'r3', 'Room 2 and Room 3 share a doorway');
  const res = run(d, { op: 'place_lane', room: 'r1', beside: 'B', side: 'right', push: true });
  assert.ok(res.changes.some((c) => / moved over to make room$/.test(c)), 'Room 2 was pushed');
  const two = E.doorSites(d, ['r2'])[0], three = E.doorSites(d, ['r3']).pop(); assert.equal(two.to.id, 'r3'); assert.equal(three.to.id, 'r2');
  assert.ok(Math.abs(two.x - three.x) < 2 && Math.abs(two.z - three.z) < 2, 'the two sides are one opening');
  const far = run(d, { op: 'set_room_size', room: 'r1', w: E.roomGeom(d.rooms.find((r) => r.id === 'r1'), E.typesMap(d)).W + 900, l: 2400, side: 'x1', clear: true, push: true });
  assert.ok(far.changes.some((c) => / moved over to make room$/.test(c)), 'Room 2 was pushed on, past the end of Room 3');
  assert.equal(E.doorSites(d, ['r2'])[0].to, null, 'Room 2 no longer says it leads to Room 3');
  assert.equal(E.doorSites(d, ['r3']).pop().to, null, 'nor Room 3 to Room 2');
  assert.deepEqual(E.doorOptions(d, 'r2', 0), [{ kind: 'out' }]);
});

test('M2: a push that keeps rooms wall to wall keeps their doorway', () => {
  const d = rooms();
  // room 3 goes beside room 2 on its far side instead, so a push moves both
  const f2 = E.derive(d).room.r2.fp;
  run(d, { op: 'remove', room: 'r3' });
  run(d, { op: 'add_room', id: 'r4', name: 'Room 4', section: 's', at: { x: f2.x1 + 3000, z: 0 }, base: { w: 900, l: 2400 } });
  run(d, { op: 'move_room', room: 'r4', at: { x: f2.x1, z: 0 }, exact: true });
  run(d, { op: 'add_door', room: 'r2', wall: 'right', offset: 600 });
  const k = E.doorSites(d, ['r2']).length - 1;
  assert.equal(E.doorSites(d, ['r2'])[k].to.id, 'r4');
  run(d, { op: 'place_lane', room: 'r1', beside: 'B', side: 'right', push: true });
  assert.equal(E.doorSites(d, ['r2'])[k].to.id, 'r4', 'still one doorway after both moved over');
});

test('M1: runs of a plain type carry no pair flag (old documents derive as before); a pair run does', () => {
  ['acres', 'groupgest', 'sketch', 'weaner'].forEach((n) => {
    const doc = JSON.parse(fs.readFileSync(new URL('../farms/' + n + '.json', import.meta.url), 'utf8'));
    const der = E.derive(doc); Object.values(der.room).forEach((r) => (r.doors || []).forEach((x) => { assert.equal(x.w, 160); delete x.w; })); // (a door says how wide it is: 160 cm, as it always was)
    assert.equal(JSON.stringify(der, (k, v) => (k === 'hold' || k === 'wide' ? undefined : v)), JSON.stringify(BASE.derive(doc)), n); // (a lane also says which side its shallower pens keep to, a row across how wide the room is there when that is less than all)
  });
  const d = rooms();
  run(d, { op: 'add_pen_type', id: 'pr', name: 'Pair pen', uses: ['Farrowing'], per: 1, w: 200, l: 270, pair: true });
  run(d, { op: 'add_run', room: 'r1', lane: 'A', type: 'pr', n: 4 });
  const runs = E.roomGeom(d.rooms.find((r) => r.id === 'r1'), E.typesMap(d)).lanes[0].runs;
  assert.equal(runs[0].pair, undefined);
  assert.equal(runs[1].pair, true);
});

test('pair type x move_run: the pair run moved to the front keeps its pens mirrored in pairs from its first pen', () => {
  const d = rooms();
  run(d, { op: 'add_pen_type', id: 'pr', name: 'Pair pen', uses: ['Farrowing'], per: 1, w: 200, l: 270, pair: true });
  run(d, { op: 'add_run', room: 'r1', lane: 'A', type: 'pr', n: 4 });
  const mir = () => E.derive(d).room.r1.pens.filter((p) => p.code[0] === 'A' && p.type === 'pr').map((p) => p.mirror);
  const before = mir();
  run(d, { op: 'move_run', room: 'r1', lane: 'A', run: 1, to: 0 });
  const pens = E.derive(d).room.r1.pens.filter((p) => p.code[0] === 'A');
  assert.deepEqual(pens.slice(0, 4).map((p) => p.type), ['pr', 'pr', 'pr', 'pr'], 'A1-A4 are the pair pens now');
  assert.deepEqual(mir(), before, 'mirrored the same way, pair by pair');
  assert.notEqual(before[0], before[1], 'the two pens of a pair are mirror images');
});
