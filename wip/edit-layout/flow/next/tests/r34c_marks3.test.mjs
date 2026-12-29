// round 34, third pass: the marks of the devices keep their place while other things come and go on the map (1)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const D = new Function('Component', src('flow.devs.js') + '\nreturn { dvSettle, dvSeats, dvYield };')(class {});
const at = (x, ways) => [0].concat(ways).map((d) => (d == null ? null : { l: x + d - 15, r: x + d + 15, t: 0, b: 30 }));
const no = () => false, dot = (x) => (r) => r.l < x + 16 && r.r > x - 16;

test('yield: only the covered mark steps aside, to the place nearest to its home, and it is at home again when the dot is gone', () => {
  const ms = [{ id: 'a', at: at(100, [160, 40, -40]) }, { id: 'b', at: at(200, [40, -40]) }], home = { a: 0, b: 1 }, on = D.dvYield(ms, home, home, false, dot(90));
  assert.deepEqual(on, { a: 2, b: 1 }); assert.deepEqual(D.dvYield(ms, home, on, false, no), home);
});
test('yield: the one that gave way does not hop on while its new place is free', () => {
  const ms = [{ id: 'a', at: at(100, [40, -40]) }]; assert.deepEqual(D.dvYield(ms, { a: 0 }, { a: 2 }, false, dot(105)), { a: 2 });
});
test('yield: with no free place near by it stays under the dot, it does not turn up far away', () => {
  const ms = [{ id: 'a', at: at(100, [10, 160]) }]; assert.deepEqual(D.dvYield(ms, { a: 0 }, {}, false, dot(105)), { a: 0 });
});
test('yield: nobody moves while something is dragged', () => {
  const ms = [{ id: 'a', at: at(100, [40, -40]) }]; assert.deepEqual(D.dvYield(ms, { a: 0 }, { a: 1 }, true, dot(140)), { a: 1 });
});
test('settle: in the same view none goes back towards its own place because another one has left', () => {
  const ms = [{ id: 'a', at: at(100, [40, -40]) }]; assert.deepEqual(D.dvSettle(ms, { a: 1 }, false, no, true), { a: 1 }); assert.deepEqual(D.dvSettle(ms, { a: 1 }, false, no), { a: 0 });
});
test('seats: a device that gets other pens looks for a free seat, the ones on those pens stay', () => {
  const ps = []; for (let i = 0; i < 20; i++) ps.push({ code: 'A' + (i + 1), lane: 0, u: 100, v: 100 + i * 200 }); for (let i = 0; i < 20; i++) ps.push({ code: 'B' + (i + 1), lane: 1, u: 700, v: 100 + i * 200 });
  const A = ps.filter((p) => p.lane === 0).map((p) => p.code), all = ps.map((p) => p.code), mem = {}, own = {}, ms = (cam) => [{ id: 'cam', pens: cam }, { id: 'water', pens: A }, { id: 'feed', pens: A }];
  const s0 = D.dvSeats(ms(all), ps, mem, false, own), s1 = D.dvSeats(ms(A), ps, mem, false, own); assert.equal(s0.cam, undefined);
  assert.deepEqual([s1.water, s1.feed], [s0.water, s0.feed], 'they stay'); assert.ok(Math.abs(s1.cam.v - s1.water.v) >= 260 && Math.abs(s1.cam.v - s1.feed.v) >= 260, 'the camera takes a free one');
  const s2 = D.dvSeats([{ id: 'feed', pens: A }, { id: 'cam', pens: A }], ps, mem, false, own); assert.deepEqual([s2.feed, s2.cam], [s1.feed, s1.cam], 'one is deleted: the others stay');
});
