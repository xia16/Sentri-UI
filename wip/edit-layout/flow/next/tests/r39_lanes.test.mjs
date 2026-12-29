// Round 39, lanes: the letters of the lanes as one row, pens of one name counted together, pigs that go along when a group is moved in its lane or the main door turns the numbers round
//   node --test tests/r39_lanes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { dvRow, dvSpread } = new Function('Component', src('flow.devs.js') + '; return { dvRow, dvSpread };')(function Component() {});
const runsSay = new Function(/function runsSay\([^\n]*/.exec(src('flow.ui.js'))[0] + '; return runsSay;')();

test('L4: the pens of one name are counted together, in the order they first come', () => {
  const nm = (t) => ({ a: 'Gestation stall', a2: 'Gestation stall', b: 'Boar pen' })[t];
  assert.equal(runsSay([{ type: 'a', n: 41 }, { type: 'a', n: 9 }], nm), '50 × Gestation stall');
  assert.equal(runsSay([{ type: 'a', n: 8 }, { type: 'b', n: 1 }, { type: 'a2', n: 42 }], nm), '50 × Gestation stall, 1 × Boar pen');
  assert.equal(runsSay([], nm), '');
});
test('the letters of the lanes take a step together: the first at which none is in the way, else the least bad one', () => {
  const xs = [0, 50, 100], at = (w) => xs.map((x) => [x, w[0]]), ways = [[0], [18], [40], [-28]], go = (bad) => dvRow(ways, at, bad).map((p) => p[1]);
  assert.deepEqual(go(() => 0), [0, 0, 0], 'nothing in the way: they stay');
  assert.deepEqual(go((i, p) => (i === 1 && p[1] < 20 && p[1] > -20 ? 100 : 0)), [40, 40, 40], 'a dot on the one in the middle moves all of them');
  assert.deepEqual(go((i, p, w) => (w[0] >= 0 ? 100 : 3)), [-28, -28, -28], 'the least bad place');
  assert.deepEqual(go(() => 100), [0, 0, 0], 'none is better: they stay');
});
const ok = (doc, ops) => { const r = E.applyOps(doc, [].concat(ops)); assert.deepEqual(r.problems, []); return r.doc; };
const farm = (runs, door) => ok({ farm: { name: 'T' }, types: [], zones: [], sections: [], rooms: [] }, [{ op: 'add_pen_type', id: 's', name: 'Stall', uses: ['Gestation'], per: 1, w: 65, l: 230 }, { op: 'add_pen_type', id: 't', name: 'Other', uses: ['Gestation'], per: 1, w: 90, l: 230 }, { op: 'add_pen_type', id: 'store', name: 'Store', uses: ['Gestation'], per: 1, w: 65, l: 230, space: true }, { op: 'add_zone', id: 'z', name: 'Z' }, { op: 'add_room', id: 'r', zone: 'z', name: 'R', lanes: [{ runs: runs }, { runs: [{ type: 's', n: 4 }] }] }]);
const from = (d, k) => d.rooms[0].lanes[k || 0].pigsFrom, mv = (run, to) => ({ op: 'move_run', room: 'r', lane: 0, run: run, to: to });
test('L7: a group that is moved in its lane takes its pigs along', () => {
  const d = farm([{ type: 's', n: 3 }, { type: 'store', n: 1 }, { type: 't', n: 2 }]);
  assert.deepEqual(from(ok(d, mv(2, 0))), [4, 5, 1, 2, 3], 'the last group first'); assert.equal(from(ok(d, mv(2, 0)), 1), undefined, 'the other lane has nothing to remember');
  assert.deepEqual(from(ok(d, mv(0, 2))), [4, 5, 1, 2, 3]); assert.equal(from(ok(d, mv(1, 0))), undefined, 'only the space moved: no pen has another number');
  assert.equal(from(ok(ok(d, mv(2, 0)), mv(0, 2))), undefined, 'and back');
  const short = ok(d, { op: 'remove', room: 'r', pen: 'A2' }); assert.deepEqual(from(ok(short, mv(2, 0))), [4, 5, 1, 3], 'after a pen went');
});
test('L7: the main door on the other wall turns the numbers round, the pigs stay in their pens', () => {
  const d = farm([{ type: 's', n: 3 }, { type: 't', n: 2 }]), code = (q) => { const v = E.derive(q).room.r; return v.pens; }, at = (q, c) => { const p = code(q).find((x) => x.code === c), r = q.rooms[0], w = E.worldAt(r, E.roomGeom(r, E.typesMap(q)), p.u, p.v); return [Math.round(w.x), Math.round(w.z)]; };
  const g = E.roomGeom(d.rooms[0], E.typesMap(d)), n = ok(d, { op: 'move_door', room: 'r', door: 0, wall: 'back', offset: g.W / 2 });
  if (E.roomGeom(n.rooms[0], E.typesMap(n)).vflip === g.vflip) assert.fail('the door did not turn the numbers');
  assert.deepEqual(from(n), [5, 4, 3, 2, 1]); assert.deepEqual(from(n, 1), [4, 3, 2, 1]); assert.deepEqual(at(n, 'A1'), at(d, 'A5'), 'A1 is the pen that was A5');
  const b = ok(n, { op: 'move_door', room: 'r', door: 0, wall: 'front', offset: g.W / 2 }); assert.equal(from(b), undefined, 'back again');
});

test('letters that touch step apart along their row, never out of it, and no farther than they may', () => {
  const its = (step, dy) => [0, 1, 2, 3].map((i) => ({ x: 100 + i * step, y: 50 + i * dy, w: 46, h: 30 })), far = dvSpread(its(80, 0), 60);
  assert.deepEqual(far.map((p) => p[0]), [100, 180, 260, 340]);
  for (const [step, dy] of [[40, 0], [40, 12], [-40, 12], [10, 26], [0, 20]]) { const p = dvSpread(its(step, dy), 60);
    for (let i = 1; i < 4; i++) { const x = Math.abs(p[i][0] - p[i - 1][0]), y = Math.abs(p[i][1] - p[i - 1][1]); assert.ok(x >= 50.9 || y >= 30.9, step + ',' + dy + ': ' + x + ' ' + y); }
    const c = p.map((q) => (q[0] - 100) * dy - (q[1] - 50) * step); assert.ok(c.every((v) => Math.abs(v) < 0.01), 'on the line'); assert.ok(p.every((q) => q[2])); }
  assert.ok(dvSpread(its(5, 0), 60).every((q) => !q[2])); assert.deepEqual(dvSpread(its(5, 0).slice(0, 1), 60), [[100, 50, true]]);
});
