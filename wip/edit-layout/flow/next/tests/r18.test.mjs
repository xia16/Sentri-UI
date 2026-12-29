// Round 18: a door has a width. It fits its wall, keeps to its place, and both sides of a doorway have the same
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const doc = (...rooms) => { const d = E.emptyDoc(); d.rooms = rooms.map((r) => Object.assign({ use: 'Gestation', lanes: [], base: { w: r.w, l: r.l }, outline: [[0, 0], [r.w, 0], [r.w, r.l], [0, r.l]] }, { id: r.id, name: r.id, at: { x: r.x, z: r.z } })); return d; };
const run = (d, ...ops) => { const r = E.applyOps(d, ops, { mutate: true }); assert.deepEqual(r.problems, []); return r; }, bad = (d, op) => E.applyOps(d, [op], { mutate: true }).problems;
const doors = (d, id) => E.roomGeom(d.rooms.find((r) => r.id === id), E.typesMap(d)).doors;

test('a door is 1.6 m wide, and in a short wall as wide as the wall allows', () => {
  const d = doc({ id: 'ramp', w: 100, l: 500, x: 0, z: 0 }, { id: 'hall', w: 900, l: 2400, x: 3000, z: 0 });
  run(d, { op: 'add_door', room: 'ramp', wall: 'back' }, { op: 'add_door', room: 'hall', wall: 'back', offset: 400 });
  const b = doors(d, 'ramp').find((x) => x.side === 'back'); assert.equal(b.offset, b.len / 2); assert.ok(b.w <= b.len - 20 && b.w >= 70, String(b.w));
  assert.equal(doors(d, 'hall').find((x) => x.side === 'back').w, 160);
  assert.equal(d.rooms[1].doors.some((x) => 'w' in x), false, 'a width nobody gave is not stored');
});
test('a typed width is kept, stays in its place, and a narrow door goes nearer to the corner', () => {
  const d = doc({ id: 'hall', w: 900, l: 2400, x: 0, z: 0 });
  run(d, { op: 'add_door', room: 'hall', wall: 'back', offset: 5 }); const k = 1, a = doors(d, 'hall')[k]; assert.equal(a.offset, 90);
  run(d, { op: 'set_door', room: 'hall', door: k, w: 90 }, { op: 'move_door', room: 'hall', door: k, offset: 5 }); const b = doors(d, 'hall')[k]; assert.equal(b.w, 90); assert.equal(b.offset, 55);
  run(d, { op: 'set_door', room: 'hall', door: k, w: 400 }); const c = doors(d, 'hall')[k]; assert.equal(c.w, 400); assert.equal(c.offset, 210, 'a wide one moves off the corner');
  assert.match(bad(d, { op: 'set_door', room: 'hall', door: k, w: 1100 })[0], /wall is/); assert.match(bad(d, { op: 'set_door', room: 'hall', door: k, w: 20 })[0], /0\.6 to 12/);
  run(d, { op: 'copy_room', room: 'hall', n: 1 }); assert.equal(doors(d, d.rooms[1].id)[k].w, 400, 'a copy has the same doors');
});
test('two doors on one wall stand apart by their widths', () => {
  const d = doc({ id: 'hall', w: 900, l: 2400, x: 0, z: 0 });
  run(d, { op: 'add_door', room: 'hall', wall: 'left', offset: 600, w: 90 }, { op: 'add_door', room: 'hall', wall: 'left', offset: 740, w: 90 });
  assert.match(bad(d, { op: 'add_door', room: 'hall', wall: 'left', offset: 790 })[0], /door there already/); assert.match(bad(d, { op: 'set_door', room: 'hall', door: 1, w: 200 })[0], /door there already/);
});
test('both sides of a doorway have one width and stay opposite each other', () => {
  const d = doc({ id: 'a', w: 900, l: 2400, x: 0, z: 0 }, { id: 'b', w: 900, l: 2400, x: 900 + 60, z: 0 });
  run(d, { op: 'move_door', room: 'b', door: 'main' }, { op: 'add_door', room: 'a', wall: 'right', offset: 90 }); const pair = () => E.doorSites(d).filter((s) => !s.main); assert.equal(pair().length, 2, 'the other side is there');
  const i = d.rooms[0].doors.findIndex((x) => !x.main); run(d, { op: 'set_door', room: 'a', door: i, w: 300 });
  const [p, q] = pair(); assert.equal(p.w, 300); assert.equal(q.w, 300); assert.ok(Math.abs(p.z - q.z) < 1, p.z + ' ' + q.z); assert.equal(d.rooms[0].doors[i].to.kind, 'room', 'still a doorway');
});
test('a suggested path that only followed another one stays suggested', () => {
  const d = doc({ id: 'hall', w: 900, l: 2400, x: 0, z: 0 }); run(d, { op: 'add_path', pts: [[0, 3000], [900, 3000]], auto: true }); const id = d.paths[0].id; assert.ok(d.paths[0].auto);
  run(d, { op: 'set_path', id, pts: [[0, 3050], [900, 3050]], keep: true }); assert.ok(d.paths[0].auto); run(d, { op: 'set_path', id, pts: [[0, 3000], [900, 3000]] }); assert.ok(!d.paths[0].auto, 'reshaped by hand it is the farmer\'s');
});
test('a doorway made from next door becomes the only door of a room that had none placed', () => {
  const two = () => doc({ id: 'a', w: 900, l: 2400, x: 0, z: 0 }, { id: 'b', w: 900, l: 2400, x: 900 + 60, z: 0 });
  const d = two(); run(d, { op: 'add_door', room: 'a', wall: 'right', offset: 700 }); const b = doors(d, 'b'); assert.equal(b.length, 1); assert.equal(b[0].side, 'left'); assert.equal(b[0].main, true); assert.equal(d.rooms[1].doors[0].to.id, 'a');
  const f = JSON.parse(JSON.stringify(d)); run(f, { op: 'remove_door', room: 'a', door: 1 }); assert.equal(doors(f, 'b').length, 1); assert.equal(doors(f, 'b')[0].side, 'front', 'deleted again: the door it came with is back');
  run(d, { op: 'add_door', room: 'a', wall: 'right', offset: 1500 }); assert.equal(doors(d, 'b').length, 2, 'the next one is another door');
  const e = two(); run(e, { op: 'move_door', room: 'b', door: 'main', offset: 300 }, { op: 'add_door', room: 'a', wall: 'right', offset: 700 }); assert.equal(doors(e, 'b').length, 2, 'a door somebody placed stays');
});
test('copies that touch another barn by a few centimetres move it aside by those, not along the whole row', () => {
  const S = (w, l) => ({ w: w - 50, l: l - 50 }); let d = E.applyOps({ types: [], zones: [], sections: [], rooms: [], paths: [] }, [{ op: 'add_room', name: 'Fin 1', at: { x: 0, z: 2035 }, size: S(420, 940), door: { wall: 'south' } }, { op: 'add_room', name: 'Barn', at: { x: 1200, z: 220 }, size: S(1250, 1820), door: { wall: 'south' } }, { op: 'add_room', name: 'Next', at: { x: 3065, z: 635 }, size: S(1250, 1265), door: { wall: 'south' } }]).doc;
  const at = (n) => d.rooms.find((r) => r.name === n).at; d = E.applyOps(d, [{ op: 'copy_room', room: d.rooms[0].id, times: 7, side: 'east', gap: 0, shove: true }]).doc;
  assert.equal(at('Barn').x, 1200); assert.ok(Math.abs(at('Barn').z - 215) <= 1, JSON.stringify(at('Barn'))); assert.deepEqual([at('Next').x, at('Next').z], [3065, 635]);
  assert.equal(E.derive(d).problems.filter((p) => /overlap/.test(p)).length, 0); assert.equal(d.rooms.find((r) => r.name === 'Fin 8').at.x, 7 * 420);
});
test('a barn that copies send along the row takes the next one along, and stands on none', () => {
  const S = (w, l) => ({ w: w - 50, l: l - 50 }); let d = E.applyOps({ types: [], zones: [], sections: [], rooms: [], paths: [] }, [{ op: 'add_room', name: 'Fin 1', at: { x: 0, z: 0 }, size: S(600, 900), door: { wall: 'south' } }, { op: 'add_room', name: 'Barn', at: { x: 900, z: 400 }, size: S(800, 1800), door: { wall: 'south' } }, { op: 'add_room', name: 'Low', at: { x: 1900, z: 1200 }, size: S(800, 800), door: { wall: 'south' } }]).doc;
  d = E.applyOps(d, [{ op: 'copy_room', room: d.rooms[0].id, times: 3, side: 'east', gap: 0, shove: true }]).doc; assert.equal(E.derive(d).problems.filter((p) => /overlap/.test(p)).length, 0, JSON.stringify(E.derive(d).problems));
});
test('a door put between others gets as wide as they leave room for, and is wider again when they go', () => {
  const d = doc({ id: 'hall', w: 900, l: 2400, x: 0, z: 0 }); run(d, { op: 'add_door', room: 'hall', wall: 'left', offset: 600 }, { op: 'add_door', room: 'hall', wall: 'left', offset: 720 });
  const w = () => E.doorSites(d).filter((s) => !s.main).map((s) => s.w); assert.deepEqual(w(), [80, 80]); run(d, { op: 'remove_door', room: 'hall', door: 1 }); assert.deepEqual(w(), [160]);
});
test('two small rooms of a metre side by side both open into one hall', () => {
  const room = (name, x, z, w, l, wall) => ({ op: 'add_room', name: name, at: { x: x, z: z }, size: { w: w, l: l }, door: { wall: wall } });
  let m = E.applyOps({ types: [], zones: [], sections: [], rooms: [], paths: [] }, [room('Hall', 0, 228, 177, 269, 'west'), room('A', 60, 0, 60, 178, 'south'), room('B', 170, 0, 60, 178, 'south')]).doc;
  const id = (n) => m.rooms.find((r) => r.name === n).id, hall = id('Hall'), probe = [0, 1, 2, 3].map((w) => ({ w: w, s: E.doorSites(E.applyOps(m, [{ op: 'add_door', room: hall, wall: w, offset: 100 }]).doc, [hall]).pop() })).find((p) => p.s.nz < -0.9);
  ['A', 'B'].forEach((n) => { const p = E.doorSites(m, [id(n)])[0], r = E.applyOps(m, [{ op: 'add_door', room: hall, wall: probe.w, offset: probe.s.offset + (p.x - probe.s.x) * probe.s.tx }]); assert.deepEqual(r.problems, []); m = r.doc; });
  const S = E.doorSites(m, [hall]).filter((s) => s.to && s.to.kind === 'room'); assert.deepEqual(S.map((s) => s.to.id).sort(), [id('A'), id('B')].sort());
  S.forEach((s) => { const o = E.doorSites(m, [s.to.id]).find((q) => q.id === s.to.door); assert.ok(Math.abs(o.x - s.x) < 12, o.x + ' ' + s.x); assert.equal(o.w, s.w); });
});
test('a room that ends just past where the opposite row begins goes back by that much: the copies face the room they were made from', () => {
  const S = (w, l) => ({ w: w - 50, l: l - 50 }); let d = E.applyOps({ types: [], zones: [], sections: [], rooms: [], paths: [] }, [{ op: 'add_room', name: 'Farrowing 1', at: { x: 1195, z: 3460 }, size: S(420, 1580), door: { wall: 'east' } }, { op: 'add_room', name: 'Service', at: { x: 3040, z: 3256 }, size: S(218, 200), door: { wall: 'east' } }, { op: 'add_room', name: 'Store', at: { x: 3040, z: 2956 }, size: S(300, 200), door: { wall: 'east' } }]).doc;
  const at = (n) => d.rooms.find((r) => r.name === n).at, z0 = at('Service').z;
  d = E.applyOps(d, [{ op: 'copy_room', room: d.rooms[0].id, times: 3, across: 190, gap: 0 }]).doc; assert.deepEqual(['Farrowing 3', 'Farrowing 4'].map((n) => at(n).z), [at('Farrowing 1').z, at('Farrowing 2').z]);
  assert.equal(z0 - at('Service').z, 14); assert.equal(at('Store').z, 2956 - 14); assert.equal(E.derive(d).problems.filter((p) => /overlap/.test(p)).length, 0);
});
test('a room put into a gap a few centimetres too narrow stays there, and its neighbours give way by that much', () => {
  const S = (w, l) => ({ w: w - 50, l: l - 50 }), mk = (gap) => E.applyOps({ types: [], zones: [], sections: [], rooms: [], paths: [] }, [{ op: 'add_room', name: 'Office', at: { x: 0, z: 0 }, size: S(889, 2019), door: { wall: 'north' } }, { op: 'add_room', name: 'Farrowing 1', at: { x: 889 + gap, z: 0 }, size: S(1399, 2019), door: { wall: 'north' } }, { op: 'copy_room', room: 'farrowing-1', times: 2, side: 'east', gap: 0 }, { op: 'add_room', name: 'Loading', at: { x: 900, z: 4000 }, size: S(625, 2019), door: { wall: 'north' } }]).doc;
  const at = (d, n) => d.rooms.find((r) => r.name === n).at, put = (d, x) => { const r = E.applyOps(d, [{ op: 'move_room', room: d.rooms.find((q) => q.name === 'Loading').id, at: { x, z: 0 }, squeeze: true }]); assert.deepEqual(r.problems, []); return r.doc; };
  let d = put(mk(619), 889); assert.deepEqual(at(d, 'Loading'), { x: 889, z: 0 }); assert.deepEqual(['Office', 'Farrowing 1', 'Farrowing 2', 'Farrowing 3'].map((n) => at(d, n).x), [0, 1514, 1514 + 1399, 1514 + 2 * 1399]);
  assert.equal(E.derive(d).problems.filter((p) => /overlap/.test(p)).length, 0);
  d = put(mk(300), 889); assert.deepEqual(['Office', 'Farrowing 1', 'Farrowing 2'].map((n) => at(d, n).x), [0, 1189, 1189 + 1399], 'far too narrow: nobody moves'); assert.notEqual(at(d, 'Loading').x, 889); assert.equal(E.derive(d).problems.filter((p) => /overlap/.test(p)).length, 0);
});
