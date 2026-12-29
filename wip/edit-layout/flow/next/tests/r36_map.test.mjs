// round 36, map: a zone is held in line with the ground beside it (flow.yard.js), and the name of a zone or section steps aside along the edge of its own area (flow.names.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const Y = new Function('Component', src('flow.yard.js') + '\nreturn { yardEdge, yardNear, yardHold, yardLines };')(class {});
const N = new Function('Component', src('flow.names.js') + '\nreturn { groundName };')(class {});
const zone = (x0, z0, x1, z1, far) => ({ x0, z0, x1, z1, far: far || 60 });

test('an edge is pulled to the nearest line within the pull, and to none beyond it', () => {
  const A = zone(10, 0, 50, 30); assert.equal(Y.yardEdge('x', 10.6, [A], 0.75), -0.6); assert.equal(Y.yardEdge('x', 49.8, [A], 0.75), 0.2); assert.equal(Y.yardEdge('x', 11, [A], 0.75), null); assert.equal(Y.yardEdge('z', 30.5, [A], 0.75), -0.5);
  assert.equal(Y.yardEdge('x', 10.4, [A, zone(10.6, 40, 20, 50)], 0.75), 0.2);
});
test('ground that lies too far off pulls nothing', () => {
  const b = zone(0, 0, 10, 10); assert.equal(Y.yardNear(b, [zone(0, 60, 10, 70), zone(0, 80, 10, 90), zone(20, 0, 30, 10, 15), zone(30, 0, 40, 10, 15)]).length, 2);
});
test('a whole zone is pulled each way by whichever of its two edges is nearer to a line', () => {
  const A = zone(0, 0, 40, 30); assert.deepEqual(Y.yardHold(zone(0.6, 40, 24.6, 64), [A], 0.75), { x: -0.6, z: null });
  assert.deepEqual(Y.yardHold(zone(15.7, 30.3, 39.7, 54.3), [A], 0.75), { x: 0.3, z: -0.3 }); assert.deepEqual(Y.yardHold(zone(5, 40, 29, 64), [A], 0.75), { x: null, z: null });
});
test('the thin line shows only where edges stand in line, one each way, along both', () => {
  const A = zone(0, 0, 40, 30); assert.deepEqual(Y.yardLines(zone(0, 40, 24, 64), [A]), [[0, 0, 0, 64]]); assert.deepEqual(Y.yardLines(zone(0.1, 40, 24.1, 64), [A]), []); assert.equal(Y.yardLines(zone(0, 30, 24, 54), [A]).length, 2);
});

// a zone 300 px wide on the screen, its corner at the bottom left; the name is 100 x 30
const edge = (y, e) => Array.from({ length: 25 }, (_, i) => ({ x: 100 + 300 * i / 24, y: y, e: e, i: i })), pts = edge(400, 2).concat(edge(200, 0)), S = { w: 100, h: 30, up: 10, x: 100, y: 400, on: true, was: '' };
const clear = (list) => (r) => !list.some((q) => r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t), box = (x, y) => ({ l: x, r: x + 100, t: y - 10, b: y + 20 });
test('a name stands at its own corner as long as nothing lies there', () => {
  assert.deepEqual(N.groundName(S, pts, 2, clear([]), () => 0), { x: 100, y: 400, k: '' });
});
test('something lies at the corner: it steps aside along the same edge, no further than needed', () => {
  const at = { l: 60, r: 150, t: 380, b: 430 }, g = N.groundName(S, pts, 2, clear([at]), () => 0); assert.ok(g && clear([at])(box(g.x, g.y)), JSON.stringify(g)); assert.ok(Math.abs(g.y - 400) <= 45 && g.x >= 60 && g.x + 100 <= 410, JSON.stringify(g));
});
test('its whole edge is taken: another edge of its own ground', () => {
  const g = N.groundName(S, pts, 2, clear([{ l: 0, r: 900, t: 340, b: 480 }]), () => 0); assert.ok(g && Math.abs(g.y - 200) <= 25, JSON.stringify(g));
});
test('no place at any of its edges: it goes', () => { assert.equal(N.groundName(S, pts, 2, () => false, () => 0), null); });
test('its corner is out of sight: the edge that is in sight', () => {
  const g = N.groundName(Object.assign({}, S, { x: -500, y: 400, on: false }), edge(200, 0), 2, clear([]), () => 0); assert.ok(g && Math.abs(g.y - 200) <= 25 && g.x >= 0, JSON.stringify(g));
});
test('a place it took is kept while another is only a little nearer', () => {
  const no = clear([{ l: 60, r: 150, t: 380, b: 430 }]), a = N.groundName(S, pts, 2, no, () => 0), b = N.groundName(Object.assign({}, S, { was: a.k, x: 104 }), pts, 2, no, () => 0); assert.equal(b.k, a.k);
});
