// Round 34, second pass, things held in the hand: the corner that was picked may be gone after an undo
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const ELL = [[0, 0], [1000, 0], [1000, 700], [600, 700], [600, 1200], [0, 1200]];
test('a corner that the walls do not have (any more) is no corner of a step, and asking for it throws nothing', () => {
  [6, 7, 9].forEach((i) => { assert.equal(E.stepCorner(ELL, i), false); assert.equal(E.innerCorner(ELL, i), false); });
  assert.equal(E.stepCorner([], 0), false); assert.equal(E.innerCorner([], 0), false);
});
test('those it has are judged as before', () => {
  assert.deepEqual(ELL.map((_, i) => E.innerCorner(ELL, i)), [false, false, false, true, false, false]);
  assert.deepEqual(ELL.map((_, i) => E.stepCorner(ELL, i)), [false, false, true, true, true, false]);
});
