// round 34: where a new zone or section goes (groundAt): it takes in every room it touches that is in none yet, and does not lie over another one
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync(new URL('../flow.paths.js', import.meta.url), 'utf8'), { groundAt } = new Function('Component', s.slice(0, s.indexOf('Object.assign(Component.prototype')) + '\nreturn { groundAt };')();
const B = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 }), R = (id, x0, z0, x1, z1) => ({ id, f: B(x0, z0, x1, z1) }), box = (g) => [g.x0, g.z0, g.x1, g.z1];

test('a room it only touches at a corner comes in whole, with the margin round it', () => {
  const g = groundAt(B(8, 8, 32, 24), [R('a', 0, 0, 10, 20)], [], [], 2, null, { x: 20, z: 16 }); assert.deepEqual(g.ids, ['a']); assert.deepEqual(box(g), [-2, -2, 12, 22]); assert.equal(g.no, '');
});
test('a room that lies between two it takes in comes too', () => {
  const g = groundAt(B(0, 0, 30, 5), [R('a', 0, 0, 10, 20), R('b', 12, 8, 18, 20), R('c', 20, 0, 30, 20)], [], [], 3, { x: 0, z: 0 }); assert.deepEqual(g.ids, ['a', 'b', 'c']); assert.deepEqual(box(g), [-3, -3, 33, 23]);
});
test('a room it does not reach stays out', () => { assert.deepEqual(groundAt(B(11, 0, 35, 16), [R('a', 0, 0, 10, 20)], [], [], 2, null).ids, []); });
test('round its rooms it would lie on another one: it says which', () => {
  const g = groundAt(B(0, 0, 30, 5), [R('a', 0, 0, 10, 20), R('c', 40, 0, 50, 20)], ['a', 'c'], [{ name: 'Nursery', b: B(18, 0, 30, 20), in: B(20, 2, 28, 18) }], 2, { x: 0, z: 0 }); assert.equal(g.no, 'Nursery');
});
test('a room wall to wall with one of another section can still get a section of its own; a zone keeps its margin off the other rooms', () => {
  const L = [R('a', 10, 0, 20, 20)], h = (far) => [{ name: 'Nursery', b: B(-2, -2, 12, 22), in: B(0, 0, 10, 20), far: far }]; assert.equal(groundAt(B(11, 0, 19, 5), L, [], h(false), 2, { x: 11, z: 0 }).no, ''); assert.equal(groundAt(B(11, 0, 19, 5), L, [], h(true), 3, { x: 11, z: 0 }).no, 'Nursery');
});
test('a click close to another one goes beside it, a click on the middle of it says why not', () => {
  const held = [{ name: 'Nursery', b: B(0, 0, 40, 40), in: null }], g = groundAt(B(30, 10, 54, 26), [], [], held, 2, null, { x: 42, z: 18 }); assert.deepEqual(box(g), [40, 10, 64, 26]); assert.equal(g.no, '');
  assert.equal(groundAt(B(8, 12, 32, 28), [], [], held, 2, null, { x: 20, z: 20 }).no, 'Nursery');
});
test('drawn into another one it stops at its edge; begun on it, it says so', () => {
  const held = [{ name: 'Nursery', b: B(0, 0, 40, 40), in: null }]; assert.deepEqual(box(groundAt(B(30, -20, 60, 20), [], [], held, 3, { x: 60, z: -20 })), [40, -20, 60, 20]);
  assert.equal(groundAt(B(30, 10, 60, 20), [], [], held, 3, { x: 30, z: 10 }).no, 'Nursery'); assert.equal(groundAt(B(-4, 10, 60, 20), [], [], held, 3, { x: -4, z: 10 }).no, 'Nursery', 'what is left is too small');
});

// ----- a leg of a path that is drawn (farmLeg, farmStub in flow.net.js)
const { farmLeg, farmStub } = new Function(readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn { farmLeg, farmStub };')();
const P = (x, z) => ({ x, z }), cuts = (L, w, rooms) => { for (let i = 1; i < L.length; i++) for (let t = 0; t <= 1; t += 0.01) { const x = L[i - 1].x + (L[i].x - L[i - 1].x) * t, z = L[i - 1].z + (L[i].z - L[i - 1].z) * t; if (rooms.some((r) => x > r.x0 - w && x < r.x1 + w && z > r.z0 - w && z < r.z1 + w)) return true; } return false; };
test('a leg through a room goes round it, a clear one stays as it was drawn', () => {
  const R = [B(0, 0, 10, 20)], g = farmLeg([P(-3, 10), P(13, 10)], null, null, 1.2, R); assert.ok(g.pts.length >= 2); assert.ok(!cuts([P(-3, 10)].concat(g.pts, [P(13, 10)]), 0.55, R));
  assert.deepEqual(farmLeg([P(-3, -3), P(13, -8)], null, null, 1.2, R).pts, [], 'aslant on free ground');
});
test('from free ground to a door at the other side of its room', () => {
  const R = [B(0, 0, 10, 20)], g = farmLeg([P(5, -3), P(5, 20.05)], null, { nx: 0, nz: 1 }, 1.2, R), l = g.pts[g.pts.length - 1]; assert.ok(!cuts([P(5, -3)].concat(g.pts), 0.55, R)); assert.ok(Math.abs(l.x - 5) < 0.01 && l.z > 20.7, 'straight in: ' + JSON.stringify(l));
});
test('a yard shut in by rooms: no way round, and it says which room is in the way', () => {
  const R = [B(0, 0, 20, 5), B(0, 5, 5, 12), B(15, 5, 20, 12), B(0, 12, 20, 17)], g = farmLeg([P(-4, 8), P(10, 8)], null, null, 1.2, R); assert.equal(g.no, 1); assert.equal(g.pts, undefined);
});
test('a gap that is narrower than the way is still a way, one of half a metre is not', () => {
  const at = (g) => farmLeg([P(5, -3), P(10 + g / 2, 10)], null, null, 1.2, [B(0, 0, 10, 20), B(10 + g, 0, 20 + g, 20)]); assert.ok(at(1).pts); assert.ok(at(1.5).pts); const s = farmLeg([P(5, 25), P(10.05, 10)], null, { nx: 1, nz: 0 }, 1.2, [B(0, 0, 10, 20), B(10.5, 0, 20.5, 20)]); assert.equal(s.no, 1, 'the room right in front of the door is the one in the way, not the door\'s own');
});
test('straight out of the door before it turns; what goes straight out stays', () => {
  const d = { nx: 0, nz: 1 }, R = [B(0, 0, 10, 20)]; assert.deepEqual(farmStub([P(5, 20.05), P(-4, 22)], d, R)[1], P(5, 20.05 + 0.85)); assert.equal(farmStub([P(5, 20.05), P(5.5, 26)], d, R).length, 2);
  const n = farmStub([P(10.05, 5), P(11, 15)], { nx: 1, nz: 0 }, [B(0, 0, 10, 20), B(11, 0, 20, 20)])[1]; assert.ok(Math.abs(n.x - 10.525) < 0.01, 'to the middle of a narrow gap: ' + n.x);
});
