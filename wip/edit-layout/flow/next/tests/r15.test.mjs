// Farm level: the same room again on both sides of a corridor, and rows that run along the wall the door is in
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

function farm(rot) {
  const d = E.emptyDoc();
  const r = E.applyOps(d, [{ op: 'add_pen_type', id: 'far', name: 'Farrowing crate', uses: ['Farrowing'], per: 1, w: 180, l: 270 },
    { op: 'add_room', id: 'r', name: 'Farrowing 1', at: { x: 0, z: 0 }, base: { w: 800, l: 1500 } }].concat(rot ? [{ op: 'turn_room', room: 'r', by: rot }] : []), { mutate: true });
  assert.deepEqual(r.problems, []); return d;
}
const box = (d, id) => { const r = d.rooms.find((x) => x.id === id), g = E.roomGeom(r, Object.fromEntries(d.types.map((t) => [t.id, t]))); return { x0: r.at.x, z0: r.at.z, x1: r.at.x + g.fw, z1: r.at.z + g.fl }; };
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const copy = (d, o) => { const r = E.applyOps(d, [Object.assign({ op: 'copy_room', room: 'r', gap: 0, shove: true }, o)], { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const main = (d, id) => E.doorSites(d, [id]).find((s) => s.main);

for (const rot of [0, 90, 180, 270]) for (const o of [{}, { pairs: true }, { back: true }, { back: true, pairs: true }]) test('across a corridor: rooms facing ' + rot + '° stand in pairs, every main door on the corridor ' + JSON.stringify(o), () => {
  const d = farm(rot); copy(d, Object.assign({ times: 5, across: 240 }, o));
  assert.deepEqual(d.rooms.map((r) => r.name), [1, 2, 3, 4, 5, 6].map((n) => 'Farrowing ' + n));
  const B = d.rooms.map((r) => box(d, r.id)), ax = rot % 180 ? 'x' : 'z', al = rot % 180 ? 'z' : 'x';
  B.forEach((a, i) => B.forEach((b, j) => { if (j > i) assert.ok(!hit(a, b), i + ' stands on ' + j); }));
  // the corridor: the strip between the two rows, 2.4 m wide, with nothing in it
  const own = (i) => (o.pairs ? i % 2 === 0 : i < 3), near = B.filter((_, i) => own(i)), far = B.filter((_, i) => !own(i)), lo = near[0][ax + '0'] < far[0][ax + '0'] ? near : far, hi = lo === near ? far : near;
  assert.equal(Math.min(...hi.map((b) => b[ax + '0'])) - Math.max(...lo.map((b) => b[ax + '1'])), 240);
  assert.equal(new Set(near.map((b) => b[al + '0'])).size, 3);
  near.forEach((b, i) => { assert.equal(b[al + '0'], far[i][al + '0'], 'the two rows line up'); if (i) assert.ok(o.back ? b[al + '0'] < near[i - 1][al + '0'] : b[al + '0'] > near[i - 1][al + '0'], 'they go on to the ' + (o.back ? 'left' : 'right')); });
  const mid = (Math.max(...lo.map((b) => b[ax + '1'])) + Math.min(...hi.map((b) => b[ax + '0']))) / 2;
  d.rooms.forEach((r) => { const s = main(d, r.id); assert.ok(Math.abs(s[ax] - mid) <= 125 && (mid - s[ax]) * s['n' + ax] > 0, r.name + ' opens on the corridor'); });
});
test('across a corridor: a room already there moves on along the row, and the width has limits', () => {
  const d = farm(0); E.applyOps(d, [{ op: 'add_room', id: 'k', name: 'Office', at: { x: 900, z: 0 }, base: { w: 500, l: 600 } }], { mutate: true });
  copy(d, { times: 3, across: 180 }); const B = d.rooms.map((r) => box(d, r.id)); B.forEach((a, i) => B.forEach((b, j) => { if (j > i) assert.ok(!hit(a, b), d.rooms[i].name + ' stands on ' + d.rooms[j].name); }));
  assert.match(E.applyOps(d, [{ op: 'copy_room', room: 'r', across: 20 }]).problems[0], /corridor/);
});
test('names go on as they were written: N13, 1-10, 7b, and never one that is there', () => {
  const names = (first, k, more) => { const d = farm(0); E.applyOps(d, [{ op: 'rename', room: 'r', name: first }].concat((more || []).map((n, i) => ({ op: 'add_room', id: 'm' + i, name: n, at: { x: 5000 + i * 2000, z: 0 } }))), { mutate: true }); return E.nextRoomNames(d, d.rooms[0].section, d.rooms[0], k); };
  assert.deepEqual(names('Nursery N12', 2), ['Nursery N13', 'Nursery N14']); assert.deepEqual(names('Finishing 1-9', 2), ['Finishing 1-10', 'Finishing 1-11']);
  assert.deepEqual(names('Finishing 7a', 3), ['Finishing 7b', 'Finishing 7c', 'Finishing 7d']); assert.deepEqual(names('Farrowing', 2), ['Farrowing 2', 'Farrowing 3']);
  assert.deepEqual(names('Farrowing 1', 2, ['Farrowing 4']), ['Farrowing 5', 'Farrowing 6']); assert.deepEqual(names('4', 1), ['Room 5']); assert.deepEqual(names('Small store a', 2), ['Small store b', 'Small store c']); assert.deepEqual(names('Nursery C', 1), ['Nursery D']); assert.equal(names('Row z', 1)[0], 'Row 1');
});
test('copies the other way push what stands there further that way', () => {
  for (const [rot, side] of [[0, 'west'], [90, 'north']]) { const d = farm(rot), b0 = box(d, 'r'), al = rot ? 'z' : 'x'; E.applyOps(d, [{ op: 'add_room', id: 'k', name: 'Office', at: { x: 9000, z: 0 }, size: { w: 500, l: 600 } }, { op: 'move_room', room: 'k', exact: true, at: rot ? { x: b0.x0, z: b0.z0 - 1000 } : { x: b0.x0 - 1000, z: b0.z0 + 300 } }], { mutate: true });
    copy(d, { times: 2, side }); const B = d.rooms.map((r) => box(d, r.id)); B.forEach((a, i) => B.forEach((b, j) => { if (j > i) assert.ok(!hit(a, b), d.rooms[i].name + ' stands on ' + d.rooms[j].name); })); assert.deepEqual(box(d, 'r'), b0, 'the room itself stays'); assert.ok(box(d, 'farrowing-3')[al + '0'] < box(d, 'farrowing-2')[al + '0']); assert.ok(box(d, 'k')[al + '1'] <= box(d, 'farrowing-3')[al + '0']); }
});
test('copies push what they stand on only as far as needed, and leave a barn across open ground where it is', () => {
  const d = farm(0), b0 = box(d, 'r'), w = b0.x1 - b0.x0; E.applyOps(d, [{ op: 'add_room', id: 'k', name: 'Office', at: { x: 20000, z: 0 }, size: { w: 500, l: 600 } }, { op: 'move_room', room: 'k', exact: true, at: { x: b0.x1 + w - 20, z: b0.z0 } }, { op: 'add_room', id: 'far', name: 'Barn', at: { x: 9000, z: 0 }, size: { w: 500, l: 600 } }], { mutate: true });
  const k0 = box(d, 'k').x0, f0 = box(d, 'far').x0; copy(d, { times: 1, side: 'east' }); assert.equal(box(d, 'k').x0 - k0, 20); assert.equal(box(d, 'far').x0, f0);
});
test('copies to the south push what stands there further south', () => {
  const d = farm(90); const b0 = box(d, 'r'); E.applyOps(d, [{ op: 'add_room', id: 'k', name: 'Office', at: { x: b0.x0, z: b0.z1 + 50 }, base: { w: 500, l: 600 } }], { mutate: true });
  copy(d, { times: 2, side: 'south' }); const B = d.rooms.map((r) => box(d, r.id)); B.forEach((a, i) => B.forEach((b, j) => { if (j > i) assert.ok(!hit(a, b), d.rooms[i].name + ' stands on ' + d.rooms[j].name); }));
});

test('a room with no pens yet makes way when it is sized or turned; the rooms already set up stay', () => {
  const d = E.usualDoc();
  let r = E.applyOps(d, [{ op: 'add_room', id: 'a', name: 'A', at: { x: 0, z: 0 } }, { op: 'set_room_size', room: 'a', w: 500, l: 1000 }, { op: 'add_room', id: 'b', name: 'B', at: { x: 700, z: 0 } }, { op: 'set_room_size', room: 'b', w: 400, l: 400 }]).doc || d;
  const at = (id) => JSON.stringify(r.rooms.find((x) => x.id === id).at), a0 = at('a');
  const s = E.applyOps(r, [{ op: 'set_room_size', room: 'b', w: 2000, l: 3000, clear: true, push: true }, { op: 'turn_room', room: 'b' }]);
  assert.deepEqual(s.problems || [], []); r = s.doc; assert.equal(at('a'), a0);
});

test('a door that stands against another room opens into it: one doorway, both sides', () => {
  const d = E.usualDoc();
  const r = E.applyOps(d, [{ op: 'add_room', id: 'a', name: 'Office', at: { x: 0, z: 0 } }, { op: 'set_room_size', room: 'a', w: 600, l: 600 }, { op: 'add_room', id: 'b', name: 'Feed room', at: { x: 0, z: 650 } }, { op: 'set_room_size', room: 'b', w: 600, l: 600 }, { op: 'move_room', room: 'a', at: { x: 0, z: 0 } }, { op: 'move_room', room: 'b', at: { x: 0, z: 650 } }]).doc;
  const A = E.doorSites(r, ['a'])[0]; assert.equal(A.nz, 1); assert.equal(A.to, null);
  const s = E.applyOps(r, [{ op: 'move_door', room: 'a', door: 0, offset: 300 }, { op: 'join_door', room: 'a', door: 0 }]);
  assert.deepEqual(s.problems || [], []); assert.match(s.changes.join('|'), /Doorway added between Office and Feed room/);
  assert.equal(E.doorSites(s.doc, ['a'])[0].to.id, 'b'); assert.equal(E.doorSites(s.doc, ['b']).filter((x) => x.to && x.to.id === 'a').length, 1);
  const far = E.applyOps(r, [{ op: 'move_room', room: 'b', at: { x: 3000, z: 3000 } }, { op: 'join_door', room: 'a', door: 0 }]); assert.match(far.problems[0], /No room stands against/);
});
