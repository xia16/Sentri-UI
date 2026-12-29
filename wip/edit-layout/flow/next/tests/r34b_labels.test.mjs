// round 34, second pass: the marks of the devices (10, 62) and the line at the bottom (38)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const D = new Function('Component', src('flow.devs.js') + '\nreturn { dvSettle, dvSeats };')(class {});
const G = new Function('Component', src('flow.guide.js') + '\nreturn { guideBox };')(class {});

const at = (x, ways) => [0].concat(ways).map((d) => (d == null ? null : { l: x + d - 15, r: x + d + 15, t: 0, b: 30 }));
const no = () => false, dot = (x) => (r, more) => r.l < x + 20 + more && r.r > x - 20 - more;

test('marks: one steps aside, and keeps that place when the dot moves a little', () => {
  const ms = [{ id: 'a', at: at(100, [40, -40]) }], one = D.dvSettle(ms, {}, false, dot(95));
  assert.deepEqual(one, { a: 1 }, 'away from the dot');
  assert.deepEqual(D.dvSettle(ms, { a: 2 }, false, dot(105)), { a: 2 }, 'the other side is free as well: it stays where it is');
  assert.deepEqual(D.dvSettle(ms, one, false, no), { a: 0 }, 'the dot gone, it goes home');
});
test('marks: while something is dragged nobody moves, whatever comes near', () => {
  const ms = [{ id: 'a', at: at(100, [40, -40]) }, { id: 'b', at: at(110, [40, -40]) }];
  assert.deepEqual(D.dvSettle(ms, { a: 0, b: 1 }, true, dot(100)), { a: 0, b: 1 });
  assert.deepEqual(D.dvSettle(ms, { a: -1 }, true, no), { a: -1, b: 0 }, 'one that was left out does not come up in the drag, a new one stands on its own place');
});
test('marks: without a free place near by one is left out, the picked one never', () => {
  const ms = (pin) => [{ id: 'a', pin: pin, at: at(100, [10, null]) }];
  assert.deepEqual(D.dvSettle(ms(false), {}, false, dot(105)), { a: -1 }); assert.deepEqual(D.dvSettle(ms(true), {}, false, dot(105)), { a: 0 });
});
test('marks: before one is left out all of them choose again', () => {
  const ms = [{ id: 'a', at: at(100, []) }, { id: 'b', at: at(100, [40, 80]) }];
  assert.deepEqual(D.dvSettle(ms, { b: 0 }, false, no), { a: 0, b: 1 });
});
test('marks on pens: held, each stays on the pen it stood on although another comes near', () => {
  const ps = []; ['A', 'B'].forEach((l, k) => { for (let i = 0; i < 9; i++) ps.push({ code: l + (i + 1), lane: k, u: 100 + k * 400, v: 100 + i * 200 }); }); const ms = ['A', 'B'].map((l) => ({ id: l, pens: ps.filter((p) => p.code[0] === l).map((p) => p.code) })), mem = {};
  const a = D.dvSeats(ms, ps, mem); assert.equal(a.A.v, a.B.v); assert.deepEqual(mem, { A: '', B: '' });
  const near = ps.map((p) => (p.lane ? Object.assign({}, p, { u: 300 }) : p)); assert.equal(D.dvSeats(ms, near, Object.assign({}, mem), true).B.v, a.B.v, 'in the drag'); assert.notEqual(D.dvSeats(ms, near, {}).B.v, a.B.v, 'let go');
});
test('the line at the bottom: between the zoom buttons and the card, beside the buttons, or above them', () => {
  const g = G.guideBox;
  assert.deepEqual(g(1360, 300, 312, 376, true), { l: 312, r: 376, b: 12 }, 'enough space: in the middle, as before');
  assert.deepEqual(g(950, 470, 312, 312, false), { l: 338, r: null, b: 12 }, 'the chat is open, no card: beside the buttons');
  const up = g(950, 470, 312, 376, true); assert.equal(up.b, 80); assert.ok(up.l >= 12 && up.l + 470 <= 950 - 376, 'a card: above the buttons, and it ends before the card');
  assert.equal(g(950, 700, 312, 376, true).wrap, true, 'too long for that as well: two rows');
  assert.deepEqual(g(950, 400, 12, 376, true, false, true), { l: 12, r: 376, b: 12 }, 'the pen editor has no such buttons');
});
