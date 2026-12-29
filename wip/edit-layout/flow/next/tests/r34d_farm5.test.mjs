// round 34, third pass: a dead end that a moved door leaves behind (farmBack)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { farmBack, farmPlain } = new Function(readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn { farmBack, farmPlain };')(), P = (l) => l.map(([x, z]) => ({ x, z })), L = (p) => p.map((q) => [q.x, q.z]);

test('the way runs to the old corner and straight back over itself: it turns the corner once', () => {
  assert.deepEqual(L(farmBack(P([[125.35, -69.65], [125.35, 1], [120.05, 1], [132.05, 1], [132.05, 0.35]]))), [[125.35, -69.65], [125.35, 1], [132.05, 1], [132.05, 0.35]]);
});
test('a way with corners only stays as it is, also one that turns back beside itself', () => {
  const w = [[0, 0], [10, 0], [10, 1.2], [2, 1.2]]; assert.deepEqual(L(farmBack(P(w))), w);
});
test('there and back to the same place: the whole detour goes', () => { assert.deepEqual(L(farmBack(P([[0, 0], [5, 0], [5, 8], [5, 0], [9, 0]]))), [[0, 0], [9, 0]]); });
test('a dead end shorter than the one asked for does not count', () => {
  const w = P([[0, 0], [5, 0], [5, 0.2], [5, -0.65]]); assert.equal(farmBack(w, 0.5).length, 4); assert.equal(farmBack(w).length, 3);
});
test('two points stay two points', () => { assert.equal(farmBack(P([[0, 0], [5, 0]])).length, 2); assert.equal(farmPlain(P([[0, 0], [5, 0]])).length, 2); });
