// round 43, eyes: names, letters and numbers belong to what they stand on
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function V() {} new Function('Component', 'PIGS_MODULE', 'PEN_KIT', src('view.r9.js'))(V, {}, {});
const tags = (n, dx, dy) => Array.from({ length: n }, (x, i) => ({ x: i * dx, y: i * dy, w: 34, h: 34, was: false, keep: false }));
const clear = (it, to, m) => to.every((a, i) => to.every((b, j) => j <= i || !a || !b || Math.abs(it[i].x + a[0] - it[j].x - b[0]) >= 34 + m - 0.1 || Math.abs(it[i].y + a[1] - it[j].y - b[1]) >= 34 + m / 2 - 0.1));
test('eight letters that nearly touch all stay, a little closer to each other', () => { for (const [dx, dy] of [[-18, 30], [-22, 31], [36, 4], [0, 33]]) { const it = tags(8, dx, dy), to = V.prototype.vwApart(it, 26); assert.ok(to.every(Boolean), dx + ',' + dy + ': ' + to.map((q) => (q ? 1 : 0)).join('')); assert.ok(clear(it, to, 2)); } });
test('letters far too close: some go, those that stay do not touch', () => { const it = tags(6, 6, 6), to = V.prototype.vwApart(it, 26); assert.ok(to.some((q) => !q) && to.filter(Boolean).length > 1); assert.ok(clear(it, to, 1)); });
test('a number that makes way does not land on the next pen of its lane, the walkway beside its own is allowed', () => {
  const body = src('flow.ui.js').match(/  flPenLost\(L, x, y\) \{[\s\S]*?\n  \},/)[0], pens = Array.from({ length: 6 }, (x, i) => ({ code: 'A' + (i + 1), lane: 0, x: 0, z: i * 0.8, sx: 2, sz: 0.76 })), rm = { id: 'r', pens, r: {} };
  const c = Object.assign({ camera: 1, Y: { YF: 0 }, E: { cornersOf: () => [[-400, -200], [400, -200], [400, 600], [-400, 600]] }, flGeom: () => ({}), flRm: () => rm, flScr: (r, u, v) => ({ x: u * 0.3, y: v * 0.3 }), wpos: (r, x, y, z) => ({ x, z, clone() { return this; } }), flS: (p) => ({ x: p.x * 30, y: p.z * 30 }), inPoly: E.inPoly, vwFar: V.prototype.vwFar }, new Function('return {' + body + '}')());
  const L = { roomId: 'r', pen: pens[2] }, y = 1.6 * 30; assert.equal(c.flPenLost(L, 0, y), false, 'its own place'); assert.equal(c.flPenLost(L, 0, y + 24), true, 'on A4'); assert.equal(c.flPenLost(L, 0, y - 48), true, 'on A1'); assert.equal(c.flPenLost(L, 44, y), false, 'in the walkway beside its own pen'); assert.equal(c.flPenLost(L, 44, y + 24), true, 'in the walkway beside A4');
});
