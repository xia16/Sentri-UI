// Round 30: the words of "Change them too" and what makes two rooms the same
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as E from '../layout.engine.js';
const T = new Function('Component', fs.readFileSync(new URL('../flow.twins.js', import.meta.url), 'utf8') + '\nreturn { twinNames, twinSee };')(class {});
test('rooms are said short: one name and the numbers, or how many', () => {
  assert.equal(T.twinNames(['Room 2']), 'Room 2'); assert.equal(T.twinNames(['Room 2', 'Room 3', 'Room 4']), 'Room 2, 3 and 4'); assert.equal(T.twinNames(['Barn 1', 'Old barn 2']), 'Barn 1 and Old barn 2');
  assert.equal(T.twinNames(['Farrowing', 'Farrowing 2', 'Farrowing 3']), 'Farrowing, Farrowing 2 and Farrowing 3'); assert.equal(T.twinNames(['A 1', 'A 2', 'A 3', 'A 4', 'A 5']), '5 rooms');
});
test('two rooms are the same when one sees the same: not by their name, their door or a size that was written down', () => {
  const r = E.applyOps(E.emptyDoc(), [{ op: 'add_pen_type', id: 'c', name: 'Crate', uses: ['Farrowing'], per: 1, w: 180, l: 260 }, { op: 'add_room', name: 'A', at: { x: 0, z: 0 }, lanes: [{ runs: [{ type: 'c', n: 6 }] }] }, { op: 'copy_room', room: 'A', times: 2, side: 'east' }]), d = r.doc, see = (i) => T.twinSee(d.rooms[i], E.derive(d).rooms[i]).pens;
  assert.equal(see(0), see(1)); const g = E.roomGeom(d.rooms[1], E.typesMap(d)); d.rooms[1].base = { w: g.W, l: g.L }; d.rooms[1].lanes[0].name = 'A'; assert.equal(see(0), see(1));
  E.applyOps(d, [{ op: 'add_door', room: d.rooms[1].id, wall: 'back' }], { mutate: true }); assert.equal(see(0), see(1)); E.applyOps(d, [{ op: 'set_run', room: d.rooms[2].id, lane: 0, run: 0, n: 7 }], { mutate: true }); assert.notEqual(see(0), see(2));
  E.applyOps(d, [{ op: 'add_device', room: d.rooms[1].id, kind: 'heat', pens: ['A1'] }], { mutate: true }); assert.equal(see(0), see(1), 'a lamp does not make the pens different'); assert.notEqual(T.twinSee(d.rooms[1], E.derive(d).rooms[1]).dev, T.twinSee(d.rooms[0], E.derive(d).rooms[0]).dev);
  assert.equal(T.twinSee({ lanes: [] }, { pens: [] }).pens, '', 'an empty room is like no other');
});
