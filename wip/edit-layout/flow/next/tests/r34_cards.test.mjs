// Round 34, the cards: which pen types a new lane shows first, which lanes a drag crosses, where a door is held, and the one line for each of them
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const load = (f, names) => new Function('Component', src(f) + '\nreturn {' + names + '}')(class {});
const ui = src('flow.ui.js');
// one named thing out of flow.ui.js: a function or a const, up to the line it ends on
const pure = (names) => new Function(names.map((n) => { const i = ui.search(new RegExp('^(const ' + n + ' = |function ' + n + '\\()', 'm')); assert.ok(i >= 0, n); const ls = ui.slice(i).split('\n'); if (/[;}]$/.test(ls[0]) && !/\{$/.test(ls[0])) return ls[0]; const e = ls.findIndex((l, k) => k > 0 && /^\}/.test(l)); return ls.slice(0, e + 1).join('\n'); }).join('\n') + '\nreturn {' + names.join() + '}')();

test('doors: opposite in the same room and across a corridor, never through another room', () => {
  const { doorsAcross, doorCatch, acrossTo } = pure(['doorsAcross', 'doorCatch', 'acrossTo']);
  // the right wall of room a: x = 1000, from z = 0 to 2000; out is +x
  const w = { room: 'a', k: 1, x: 1000, z: 0, tx: 0, tz: 1, nx: 1, nz: 0 }, fps = [{ id: 'a', x0: 0, x1: 10, z0: 0, z1: 20 }, { id: 'b', x0: 13, x1: 20, z0: 0, z1: 20 }, { id: 'c', x0: 23, x1: 30, z0: 0, z1: 20 }];
  const D = (room, k, x, z, nx, nz) => ({ room, k, x, z, nx, nz }), at = (S, f) => doorsAcross(S, f || fps, w).map((q) => q.o);
  assert.deepEqual(at([D('a', 0, 0, 700, -1, 0)]), [700], 'the door in the wall across the room');
  assert.deepEqual(at([D('b', 0, 1300, 450, -1, 0)]), [450], 'a door over a corridor of 3 m');
  assert.deepEqual(at([D('a', 1, 1000, 300, 1, 0), D('a', 2, 500, 0, 0, -1), D('b', 1, 2000, 450, 1, 0)]), [], 'not itself, not round the corner, not one that looks away');
  assert.deepEqual(at([D('c', 0, 1550, 450, -1, 0)], [fps[0], { id: 'b', x0: 11, x1: 15, z0: 0, z1: 20 }]), [], 'not with a room between');
  assert.deepEqual(at([D('c', 0, 1700, 450, -1, 0)], [fps[0]]), [], 'not over open ground');
  assert.deepEqual(doorCatch([{ o: 700 }, { o: 740 }], 725, 30), { o: 740 }); assert.equal(doorCatch([{ o: 700 }], 731, 30), null);
  assert.deepEqual(acrossTo([[0, 0], [1000, 0], [1000, 2000], [0, 2000]], 500, 0, 0, 1), [500, 2000]); assert.deepEqual(acrossTo([[0, 0], [1000, 0], [1000, 800], [600, 800], [600, 2000], [0, 2000]], 800, 0, 0, 1), [800, 800], 'a room with a corner cut out');
});
test('pen types: the Sick room is no gestation room, and the ones most used come first, once each', () => {
  const { stageOf } = pure(['stageOf']), sick = 'Sick pigs';
  assert.equal(stageOf('Sick room'), sick); assert.notEqual(stageOf('Gestation 1'), sick);
  const { usedMost } = pure(['USE_STAGE', 'usedMost']), T = [{ id: 'a', name: 'Stall', uses: ['Gestation'] }, { id: 'b', name: 'Nursery pen', uses: ['Nursery'] }, { id: 'b2', name: 'Nursery pen', uses: ['Nursery'] }, { id: 'c', name: 'Crate', uses: ['Farrowing'] }, { id: 'd', name: 'Never used', uses: ['Nursery'] }, { id: 's', name: 'Store', space: true }];
  const R = [{ lanes: [{ runs: [{ type: 'a', n: 50 }, { type: 's', n: 1 }] }, { runs: [{ type: 'b', n: 4 }] }], ends: [{ runs: [{ type: 'c', n: 9 }] }] }, { lanes: [{ runs: [{ type: 'b2', n: 6 }] }] }], ids = (l) => l.map((t) => t.id);
  assert.deepEqual(ids(usedMost(R, T, '', 4)), ['a', 'b2', 'c'], 'counted over the farm, a name once, in the size there are most of; a store is no pen'); assert.deepEqual(ids(usedMost(R, T, 'Nursery', 4)), ['b2', 'a', 'c'], 'those for this kind of room first'); assert.deepEqual(ids(usedMost(R, T, '', 2)), ['a', 'b2']); assert.deepEqual(usedMost([], T, '', 4), []);
});
test('devices: a drag from one lane to another takes what lies between, whichever way it goes', () => {
  const { dvCross } = load('flow.devs.js', 'dvCross'), rs = [0, 1, 2].map((i) => ({ k: 'ABC'[i], u0: i * 300, u1: i * 300 + 200, v0: 0, v1: 2000 })), at = (u, v, u2, v2) => dvCross({ u, v }, { u: u2, v: v2 }, rs).join('');
  assert.equal(at(100, 500, 700, 500), 'ABC'); assert.equal(at(700, 1500, 100, 300), 'ABC', 'back, and at a slant'); assert.equal(at(100, 500, 400, 900), 'AB'); assert.equal(at(100, 500, 100, 1500), 'A', 'along one lane'); assert.equal(at(100, 500, 310, 500), 'A', 'a lane it only just touches is left out'); assert.equal(at(100, 2500, 700, 2500), '', 'past the end of the lanes');
});
test('one line for each new state, short, with a verb, no full stop', () => {
  const { guideText } = load('flow.guide.js', 'guideText');
  [{ at: 'pen', pick: 'start' }, { at: 'room', pick: 'devpens', plus: 3 }, { at: 'room', pick: 'devpens', plus: 1, ticks: 2 }, { at: 'room', pick: 'devpens', plus: 1, ends: 2 }].forEach((s) => { const t = guideText(s); assert.ok(t && /^(Click|Drag) /.test(t[1]) && t[1].length <= 72 && !/[.!]$/.test(t[1]), JSON.stringify(t)); });
});
