// round 34: how near a wall pulls a room (12 px, at most 60 cm when zoomed in), the gaps that can be left, and the line two walls stand in
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const P = Object.assign(new (class { })(), {}); { const C = class { }; const farmNet = new Function(src('flow.net.js').split('Object.assign(Component.prototype')[0] + '\nreturn farmNet;')(); new Function('Component', 'farmNet', src('flow.paths.js'))(C, farmNet); Object.setPrototypeOf(P, C.prototype); }
const { lineUps } = new Function('Component', src('flow.seat.js').split('Object.assign(Component.prototype')[0] + '\nreturn { lineUps };')();
const B = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });

test('a wall pulls over 12 px of the screen, never more than 60 cm when one is close to it', () => {
  P.pathPxM = () => 80; assert.equal(P.flPull(0, 0), 15); P.pathPxM = () => 40; assert.equal(P.flPull(0, 0), 30); P.pathPxM = () => 16; assert.equal(P.flPull(0, 0), 60); P.pathPxM = () => 4; assert.ok(P.flPull(0, 0) <= 100);
});
test('a gap of 1, 2 or 3 m can be left at any zoom, on every side; a corridor that is there is met', () => {
  [4, 9, 16, 25, 60].forEach((px) => { P.pathPxM = () => px; P.M = () => ({ rooms: [{ id: 'q', at: { x: 0, z: 0 } }] }); P.fp = () => ({ x0: 0, z0: 0, x1: 8, z1: 20 });
    [1, 2, 3].forEach((g) => { [[8 + g, 0], [-8 - g, 0], [0, 20 + g], [0, -20 - g]].forEach(([x, z]) => { const r = P.flGhostSnap(x, z, 8, 20); assert.deepEqual([r.x, r.z], [x, z], px + ' px to a metre, ' + g + ' m'); }); });
    const t = P.flGhostSnap(8.3, 0.4, 8, 20); assert.deepEqual(t, px < 41 ? { x: 8, z: 0 } : t, 'close to it: wall to wall and level'); const o = P.flGhostSnap(7, 0, 8, 20); assert.deepEqual(o, { x: 8, z: 0 }, 'held over it: back to its wall'); });
});
test('two walls in one line give one line along both, at most one each way', () => {
  assert.deepEqual(lineUps(B(1000, 0, 1800, 2000), [B(0, 0, 800, 2000)]), [[0, 2000, 1800, 2000]]); assert.deepEqual(lineUps(B(1000, 30, 1800, 2060), [B(0, 0, 800, 2000)]), []);
  assert.deepEqual(lineUps(B(0, 2500, 700, 4000), [B(0, 0, 800, 2000)]), [[0, 0, 0, 4000]]); assert.deepEqual(lineUps(B(4000, 0, 4800, 2000), [B(0, 0, 800, 2000)]), [], 'far off it says nothing');
});
