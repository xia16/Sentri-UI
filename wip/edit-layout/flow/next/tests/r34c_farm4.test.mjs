// round 34, third pass (farm4): the first room of a zone stands in its corner and grows onto the ground of the zone; a corridor of any width can be left
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { yardCorner } = new Function('Component', src('flow.yard.js').split('Object.assign(Component.prototype')[0] + '\nreturn { yardCorner };')();
const P = Object.assign(new (class { })(), {}); { const C = class { }; const farmNet = new Function(src('flow.net.js').split('Object.assign(Component.prototype')[0] + '\nreturn farmNet;')(); new Function('Component', 'farmNet', src('flow.paths.js'))(C, farmNet); Object.setPrototypeOf(P, C.prototype); }
const B = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });

test('the first room stands 3 m from the corner, in the middle the way it does not fit, and not on another room', () => {
  assert.deepEqual(yardCorner(B(10, 20, 59, 75), 9.5, 24.5, []), { x: 13, z: 23 });
  assert.deepEqual(yardCorner(B(0, 0, 49, 26), 9.5, 24.5, []), { x: 3, z: 0.75 }); assert.deepEqual(yardCorner(B(0, 0, 15.5, 30.5), 9.5, 24.5, []), { x: 3, z: 3 });
  assert.equal(yardCorner(B(0, 0, 49, 55), 9.5, 24.5, [B(-5, -5, 4, 10)]), null);
});
test('the only room of a zone, in its corner, grows away from the edges: the zone stays as it was drawn', () => {
  const zone = { id: 'z', name: 'Finishing', code: 'Z1', at: { x: 2450, z: 2750 }, size: { w: 4900, h: 5500 } }, D = () => { const d = E.emptyDoc(); d.zones.push(JSON.parse(JSON.stringify(zone))); const r = E.applyOps(d, [{ op: 'add_room', name: 'Finishing 1', zone: 'z', at: { x: 300, z: 300 } }]); assert.deepEqual(r.problems, []); return r.doc; };
  [[1200, 3000], [1200, 2000]].forEach(([w, l]) => { const r = E.applyOps(D(), [{ op: 'set_room_size', room: 'Finishing 1', w: w, l: l, clear: true, push: true }]), q = r.doc.rooms[0]; assert.deepEqual(r.problems, []); assert.deepEqual([q.at.x, q.at.z], [300, 300], w + ' x ' + l); });
  // (moved off the corner, or with a second room in the zone, it holds on to the wall its door is in, as before)
  const d = D(); d.rooms[0].at = { x: 1500, z: 1500 }; const r = E.applyOps(d, [{ op: 'set_room_size', room: 'Finishing 1', w: 900, l: 2000, clear: true, push: true }]); assert.equal(r.doc.rooms[0].at.z, 1900);
});
test('a room that is dragged and seen from near: a gap to the room across goes to the next 10 cm and no further', () => {
  const up = B(0, 0, 900, 2000), at = (g, tol) => P.flAlign(B(300, 2000 + g, 1700, 4000 + g), [up], tol, tol < 100).dz;
  for (let g = 110; g <= 340; g += 10) [15, 40, 60, 90].forEach((tol) => assert.equal(at(g, tol) || 0, 0, g + ' cm, a wall pulls ' + tol)); assert.equal(at(243, 60), -3); assert.equal(at(247, 60), 3); assert.equal(at(188, 100), 12, 'from far off a whole metre pulls, as before');
});
