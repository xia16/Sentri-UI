// round 34, dev point 21: a mouse wheel zooms, two fingers slide, a pinch zooms, and none of them changes in the middle of a movement
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../flow.wheel.js', import.meta.url), 'utf8');
const { wheelStep } = new Function(src + '\nreturn {wheelSure, wheelStep};')();

// a series of events: [dx, dy, ms since the one before, wheelDeltaY]. Without the last: three times the pixels the other way, as a trackpad has it
const run = (evs, o = {}, W = {}) => { let t = W.t || 1000; return evs.map(([dx, dy, ms, wd]) => { t += ms; const s = wheelStep(W, { mode: o.mode || 0, dx, dy, wd: wd != null ? wd : -3 * (dy || dx), ctrl: !!o.ctrl, t }); return s.zoom ? 'zoom' : 'slide'; }); };
const all = (r, w) => assert.deepEqual([...new Set(r)], [w]);
const N = 4.000244140625;

test('a mouse on a Mac in Chrome zooms: slow, fast and speeding up', () => {
  all(run([1, 1, 1, 1].map((n) => [0, n * N, 400, -12 * n])), 'zoom');
  all(run([1, 2, 5, 9, 14, 22, 30].map((n) => [0, n * N, 30, -12 * n])), 'zoom');
  all(run([1, 1, 3, 12, 40, 12, 2, 1].map((n) => [0, -n * N, 60, 12 * n])), 'zoom');
});
test('a mouse on Windows and Linux zooms, one notch or many', () => {
  all(run([[0, 100, 500, -120]]), 'zoom'); all(run([[0, -100, 500, 120], [0, -100, 40, 120], [0, -200, 40, 240]]), 'zoom');
  all(run([[0, 120, 500, -120], [0, 120, 300, -120]]), 'zoom'); all(run([[0, 53, 500, -120], [0, 53, 90, -120]]), 'zoom');
});
test('Firefox tells lines: a mouse', () => { all(run([[0, 3, 500, 0], [0, 3, 80, 0], [0, -1, 400, 0]], { mode: 1 }), 'zoom'); });
test('two fingers slide: slowly, with a flick, and while it runs out', () => {
  all(run([1, 1, 2, 3, 2, 1, 1].map((v) => [0, v, 16])), 'slide');
  all(run([2, 9, 31, 74, 120, 142, 131, 108, 84, 60, 41, 27, 16, 9, 5, 3, 2, 1, 1].map((v) => [0, v, 16])), 'slide');
  all(run([[3, 1, 500], [8, 4, 16], [20, 9, 16], [2, 0, 16], [0, 4, 16]]), 'slide');
});
test('a swipe that counts 4, 40 or 100 pixels in one event stays a swipe', () => { all(run([3, 4, 8, 12, 40, 100, 120, 100, 40, 4].map((v) => [0, v, 16])), 'slide'); });
test('a pinch zooms, and what follows it is judged anew', () => {
  const W = {}; all(run([[0, -2, 500, 120], [0, -4, 16, 120], [0, -9, 16, 120]], { ctrl: true }, W), 'zoom');
  all(run([[0, 3, 30], [0, 9, 16], [0, 14, 16]], {}, W), 'slide');
});
test('the mouse after the trackpad and the other way round: decided at the start of each movement', () => {
  const W = {}; all(run([[0, 5, 500], [0, 20, 16], [0, 8, 16]], {}, W), 'slide'); all(run([[0, N, 900, -12], [0, N * 3, 50, -36]], {}, W), 'zoom'); all(run([[1, 6, 900], [0, 22, 16], [0, 100, 16]], {}, W), 'slide'); all(run([[0, 100, 900, -120]], {}, W), 'zoom');
});
test('never a change in the middle: every mix within a movement keeps the first answer', () => {
  const evs = [[0, N, 0, -12], [0, 100, 0, -120], [0, 7, 0], [5, 3, 0], [0, 40, 0], [0, 53, 0, -120]];
  for (let s = 0; s < 400; s++) { const W = {}, r = []; let x = s * 7919 + 13; const n = 3 + s % 9; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; const e = evs[x % evs.length].slice(); e[2] = i ? 16 + x % 200 : 500; r.push(...run([e], {}, W)); } assert.equal(new Set(r).size, 1, 'series ' + s); }
});
test('how far: a notch at least 8%, a quick turn does not run away, in and out alike', () => {
  const W = {}, z = (dy, t, wd) => wheelStep(W, { mode: 0, dx: 0, dy, wd, ctrl: false, t }).zoom;
  const one = z(N, 1000, -12); assert.ok(one > 1.08 && one < 1.09, String(one));
  const near = z(-N, 2000, 12); assert.ok(Math.abs(one * near - 1) < 1e-9);
  const big = z(N * 200, 3000, -2400); assert.ok(big <= Math.exp(0.35) + 1e-9);
  let k = 1; for (let i = 0; i < 30; i++) k *= z(N, 4000 + i * 8, -12); assert.ok(k < 2.2, 'thirty small steps in a quarter of a second: ' + k);
});
test('Shift and the wheel, or a wheel that tilts: sideways', () => { const s = wheelStep({}, { mode: 0, dx: 100, dy: 0, wd: -120, ctrl: false, t: 1000 }); assert.ok(!s.zoom && s.dx === -100 && !s.dy, JSON.stringify(s)); });
