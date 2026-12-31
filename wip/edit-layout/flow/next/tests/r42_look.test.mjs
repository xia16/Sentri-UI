// round 42, the look of Farm view: which number stands where, and what the second click of a double click does
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../view.r9.js', import.meta.url), 'utf8'), keys = readFileSync(new URL('../flow.keys.js', import.meta.url), 'utf8');
// one method of view.r9.js, by its name and the two spaces it is indented by
const take = (n) => { const a = src.search(new RegExp('^  ' + n + '\\(', 'm')); assert.ok(a >= 0, n + ' is there'); const line = src.slice(a, src.indexOf('\n', a)), end = /\},?\s*$/.test(line) ? a + line.length : src.indexOf('\n  }', a) + 4; return src.slice(a, end).replace(/,\s*$/, ''); };
const make = (names, more) => Object.assign(new Function('return {' + names.map(take).join(',\n') + '}')(), more);
test('F13: the stride of the numbers is the same wherever the camera came from', () => {
  const f = make(['vwStrideOf']); const at = (p, tw) => { f.tw = tw; return f.vwStrideOf('a', p, 20); };
  assert.equal(at(4), 5); assert.equal(at(3.7), 5, 'a little closer together: no flicker while the hand zooms'); assert.equal(at(3.7, {}), 10, 'the camera flies: as if seen for the first time');
});
test('F30: numbers of drawn pens and of short runs are kept, before those of long lanes', () => {
  const pens = [{ lane: 0, run: 0, end: 0 }, { lane: 0, run: 0, end: 0 }, { lane: 1, run: 0, end: 0 }, { lane: 1, run: 0, end: 0 }, { lane: 1, run: 0, end: 0 }], rm = { pens: pens }, f = make(['vwFew', 'vwRunN']);
  assert.equal(f.vwFew({ rm: rm, pen: pens[0] }), true); assert.equal(f.vwFew({ rm: rm, pen: pens[2] }), false); assert.equal(f.vwFew({ rm: rm, pen: Object.assign({ shape: 0 }, pens[2]) }), true); assert.equal(f.vwFew({}), false);
});
test('F13: the number of a pen with a warning stands beside the sign, also under the pointer', () => {
  const f = make(['vwSigned', 'vwSignNo'], { IP: { cell: { g: { A1: { flag: { lvl: 'urgent' } }, A2: {} } } } });
  const box = (L) => ({ l: L.sx - L.w / 2, r: L.sx + L.w / 2, t: L.sy - L.h / 2, b: L.sy + L.h / 2 }), sign = { kind: 'flag', vis: true, sx: 100, sy: 100, w: 22, h: 22 }, no = { kind: 'pen', vis: true, roomId: 'g', pen: { code: 'A1' }, sx: 100, sy: 104, w: 28, h: 18 }, two = { kind: 'pen', vis: true, roomId: 'g', pen: { code: 'A2' }, sx: 160, sy: 100, w: 28, h: 18 };
  const run = () => f.vwSignNo([sign, no, two], box, () => false, []), off = () => { const a = box(no), b = box(sign); return a.l >= b.r || a.r <= b.l || a.t >= b.b || a.b <= b.t; };
  run(); assert.ok(off(), 'beside the sign'); assert.deepEqual([two.sx, two.sy], [160, 100], 'a pen without a warning stays');
  const at = [no.sx, no.sy]; no.sx = 100; no.sy = 104; no.hot = true; no.w = 34; run(); assert.deepEqual([no.sx, no.sy], at, 'it does not move away from the pointer');
  // the pen is opened, the view comes nearer: the sign lies somewhere else beside the pen's middle now
  no.sx = 100; no.sy = 104; sign.sx = at[0] + 3; sign.sy = at[1] - 2; run(); assert.ok(off(), 'the sign came to lie where the number stood: it steps aside again');
});
test('the second click on a spot does nothing in Farm view, one elsewhere or while pens are picked counts', () => {
  const O = {}, U = {}, f = make(['vwTwice'], { vOn: () => true, ovOn: () => true, ovS: () => O, ui: () => U }), e = (x) => ({ detail: 1, screenX: x, screenY: 0 });
  assert.equal(f.vwTwice(e(10)), false); assert.equal(f.vwTwice(e(12)), true); assert.equal(f.vwTwice(e(80)), false); O.picking = true; assert.equal(f.vwTwice(e(80)), false); O.picking = false;
  assert.equal(f.vwTwice({ detail: 0, screenX: 80, screenY: 0 }), false, 'the keyboard is no double click'); f.vOn = () => false; assert.equal(f.vwTwice(e(80)), false, 'nothing of this in Edit layout');
});
test('F35: Done twice on one spot does not press what comes to lie under it', () => {
  const m = keys.match(/\/\^\\s\*\((Delete\|[^)]*)\)/); assert.ok(m, 'the guard is there'); assert.ok(m[1].split('|').includes('Done')); assert.ok(m[1].split('|').includes('Edit layout'));
});
