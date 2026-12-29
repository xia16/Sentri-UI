// round 37, q_view: a mark steps out from under a dot into the walkway, and the name of a ground may stand inside it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const D = new Function('Component', src('flow.devs.js') + '\nreturn { dvYield };')(class {});
const G = new Function('Component', src('flow.names.js') + '\nreturn { groundName };')(class {});
const R = (x, y) => ({ l: x - 15, r: x + 15, t: y - 15, b: y + 15 });
test('a mark with a dot on it steps into the walkway when its lane has no place, and is at home again after', () => {
  const at = [R(0, 0), R(0, -98), R(36, -20)], ms = [{ id: 'a', at: at, n: 2 }], home = { a: 1 }, dots = (r) => [-98, 0].some((y) => r.l < 16 && r.r > -16 && r.t < y + 16 && r.b > y - 16);
  const on = D.dvYield(ms, home, home, false, dots); assert.deepEqual(on, { a: 2 }); assert.deepEqual(D.dvYield(ms, home, on, false, dots), { a: 2 }); assert.deepEqual(D.dvYield(ms, home, on, false, () => false), home);
});
test('a place of its own way within 70 px and one in the walkway within 90 come first; one further off only when there is no other, and then the mark is not left under the thing', () => {
  const one = (ds, n) => D.dvYield([{ id: 'a', at: [R(0, 0)].concat(ds.map((d) => R(d, 0))), n: n }], { a: 0 }, {}, false, (r) => r.l < 5 && r.r > -5).a;
  assert.equal(one([80, 60], 3), 2); assert.equal(one([95, 88], 1), 2); assert.equal(one([80], 2), 1); assert.equal(one([95], 1), 1); assert.equal(one([10], 1), 0);
});
test('the name of a ground keeps to its corner while that is free, else goes to a place that is', () => {
  const s = { w: 60, h: 20, up: 20, x: 10, y: 100, on: true, was: '' }, pts = [{ x: 10, y: 100, e: 2, i: 0 }, { x: 200, y: 100, e: 2, i: 9 }], soft = () => 0;
  assert.deepEqual(G.groundName(s, pts, 2, () => true, soft), { x: 10, y: 100, k: '' });
  const g = G.groundName(s, pts, 2, (r) => r.l > 90, soft); assert.ok(g && g.x > 90); assert.equal(G.groundName(s, pts, 2, () => false, soft), null);
});
