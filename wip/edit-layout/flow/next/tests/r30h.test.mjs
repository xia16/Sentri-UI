import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js';
// a main door in a side wall: the pens are counted from the end of the ROOM it is nearer to, however few pens stand in the room so far
test('a door in the side wall near the first pens keeps A1 at its end while the lane is still short', () => {
  for (const n of [1, 10, 38]) for (const wall of [1, 3]) for (const near of [true, false]) {
    const L = 2800, d = { schema: 'layout/1', types: [{ id: 'gest', name: 'Gestation stall', w: 65, l: 210, uses: ['gest'], perPen: { gest: 1 } }], sections: [], zones: [], rooms: [{ id: 'r', name: 'R', section: '', at: { x: 0, z: 0 }, rot: 0, outline: [[0, 0], [1700, 0], [1700, L], [0, L]], doors: [{ wall: 0, offset: 800, main: true }], lanes: [{ name: 'A', runs: [{ type: 'gest', n }] }] }] };
    const v = near ? 580 : L - 580, q = E.applyOps(d, [{ op: 'move_door', room: 'r', door: 0, wall, offset: wall === 1 ? v : L - v }]); assert.deepEqual(q.problems, []);
    const r = (q.doc || q.draft || q.d).rooms[0]; assert.equal(r.doors[0].far, !near, n + ' stalls, wall ' + wall);
  }
});
import fs from 'node:fs'; import vm from 'node:vm';
test('a copy goes into a gap of its row that is wide enough, the nearest first; one too narrow is no gap', () => {
  const src = fs.readFileSync(new URL('../flow.ui.js', import.meta.url), 'utf8'), a = src.indexOf('function dupHoles'), c = vm.createContext({ Math }); vm.runInContext(src.slice(a, src.indexOf('\n}\n', a) + 3) + ';this.f = dupHoles', c);
  const R = (id, x0, x1, z0 = 0) => ({ id, x0, x1, z0, z1: z0 + 20 }), out = (...q) => JSON.stringify(c.f(...q).filter((h) => !h.end)); // (the places past the end of the row: r32.test.mjs)
  assert.equal(out([R('a', 0, 9), R('b', 9, 18), R('n', 27, 36)], 'a', false, 0), '[{"back":false,"gap":9}]');
  assert.equal(out([R('a', 0, 9), R('n', 16, 36)], 'a', false, 0), '[]'); assert.equal(out([R('a', 0, 9), R('b', 9, 18)], 'a', false, 0), '[]', 'the end of the row is no gap');
  assert.equal(out([R('x', 0, 9), R('y', 20, 29), R('a', 29, 38), R('c', 60, 70)], 'a', false, 1), '[{"back":false,"gap":1},{"back":true,"gap":10}]');
  assert.equal(out([R('a', 0, 9), R('b', 30, 39), R('far', 9, 20, 40)], 'a', false, 0), '[{"back":false,"gap":0}]', 'a room of another row does not count');
});
const TY = [{ id: 'gest', name: 'Stall', w: 65, l: 210, uses: ['gest'], perPen: { gest: 1 } }, { id: 'grp', name: 'Group', w: 300, l: 300, uses: ['gest'], perPen: { gest: 12 } }];
test('a lane is taken out and another put in its place: the other lanes stand where they stood, from either side and in a room of a set size or not', () => {
  for (const closed of [false, true]) for (const aLeft of [true, false]) for (let del = 0; del < 4; del++) for (const type of ['gest', 'grp']) {
    const r = { id: 'r', name: 'R', section: '', at: { x: 0, z: 0 }, rot: 0, lanes: ['A', 'B', 'C', 'D'].map((n) => ({ name: n, runs: [{ type: 'gest', n: 20 }] })) }; if (!aLeft) r.aLeft = false;
    const d = { schema: 'layout/1', types: TY, sections: [], zones: [], rooms: [r] }, at = (q) => { const g = E.roomGeom(q.rooms[0], E.typesMap(q)), o = {}; q.rooms[0].lanes.forEach((l, i) => { o[l.name] = Math.round(g.lanes[i].x0); }); return o; }, g0 = E.roomGeom(r, E.typesMap(d));
    if (closed) r.outline = [[0, 0], [g0.W + 300, 0], [g0.W + 300, g0.L], [0, g0.L]]; else r.base = { w: g0.W, l: g0.L };
    const was = at(d), nm = r.lanes[del].name, xs = Object.entries(was).sort((a, b) => a[1] - b[1]).map((q) => q[0]), k = xs.indexOf(nm), out = E.applyOps(d, [{ op: 'remove_lane', room: 'r', lane: del }]), a = at(out.doc);
    for (const n of xs) if (n !== nm) assert.equal(a[n], was[n], 'taken out ' + nm + ': ' + n);
    const back = E.applyOps(out.doc, [{ op: 'place_lane', room: 'r', name: 'N', ...(k ? { beside: xs[k - 1], side: 'right' } : { beside: xs[1], side: 'left' }) }, { op: 'add_run', room: 'r', lane: 'N', type, n: 3 }]); assert.deepEqual(back.problems, []); const b = at(back.doc);
    for (const n of xs) if (n !== nm && type === 'gest') assert.equal(b[n], was[n], 'put in for ' + nm + ': ' + n);
    if (type === 'gest') assert.equal(b.N, was[nm]); assert.ok(back.doc.rooms[0].lanes.every((l) => l.hold == null));
    for (const n of xs.slice(0, k)) assert.equal(b[n], was[n], 'nothing on its left moves');
  }
});
