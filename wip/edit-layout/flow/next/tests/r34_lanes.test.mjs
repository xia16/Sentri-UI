// Round 34, lanes: letters that step apart, the door nobody moved, two places for a new lane, the walkway across all lanes, the direction lines of the grips
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
import * as P from '../pigs.module.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const TY = [['stall', 'Gestation stall', 'Gestation', 65, 210], ['group', 'Group pen', 'Finishing', 300, 500]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
// a room with a set size (as a room that was drawn), its main door where it stands by itself or, held there, as the flow does before each change
const room = (W, L, ops) => { const d = E.emptyDoc(), r = E.applyOps(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } }), { mutate: true }); assert.deepEqual(r.problems, []); d.rooms[0].outline = [[0, 0], [W, 0], [W, L], [0, L]]; run(d, ops || []); return d; };
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops).map((o) => Object.assign({ room: 'b' }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const geom = (d) => E.roomGeom(d.rooms[0], E.typesMap(d)), main = (d) => geom(d).doors.find((x) => x.main), fit = { op: 'fit_walkways', soft: true };
const shut = (d) => { const g = geom(d), x = g.doors.find((q) => q.main); return Math.max(0, ...g.lanes.map((l) => Math.min(l.x1, x.u + x.w / 2) - Math.max(l.x0, x.u - x.w / 2))); };

function Component() {}
new Function('Component', 'PIGS_MODULE', 'PEN_KIT', src('view.r9.js'))(Component, P, {});
const V = Component.prototype, tags = (...xs) => xs.map((x) => (typeof x === 'number' ? { x: x, y: 0, w: 40, h: 40, was: true } : Object.assign({ y: 0, w: 40, h: 40, was: true }, x)));
const clear = (it, to) => { const p = it.map((q, i) => to[i] && [q.x + to[i][0], q.y + to[i][1]]); return p.every((a, i) => p.every((b, j) => j <= i || !a || !b || Math.abs(a[0] - b[0]) >= 40 || Math.abs(a[1] - b[1]) >= 40)); };

test('letters with room between them stay where they are', () => { assert.deepEqual(V.vwApart(tags(0, 60, 120), 26), [[0, 0], [0, 0], [0, 0]]); });
test('two letters that touch step apart, all of them stay, the one in hand does not give way', () => {
  const it = tags(0, 60, { x: 90, keep: true }, 200), to = V.vwApart(it, 26); assert.ok(to.every(Boolean)); assert.ok(clear(it, to)); assert.deepEqual(to[2], [0, 0]); assert.deepEqual(to[3], [0, 0]);
});
test('with no room at all some go, never the one in hand', () => {
  for (let k = 0; k < 5; k++) { const it = tags(0, 8, 16, 24, 32).map((q, i) => Object.assign(q, { keep: i === k })), to = V.vwApart(it, 26); assert.ok(to[k], 'letter ' + k + ' stays'); assert.ok(to.filter(Boolean).length < 5 && clear(it, to)); }
});
test('the first lane of a drawn room does not stand in front of its main door', () => {
  for (const W of [700, 900, 1200, 1600]) for (const type of ['stall', 'group']) { const d = room(W, 2400, [{ op: 'place_lane' }]); assert.ok(shut(d) <= 40, W + ' empty lane: ' + shut(d)); run(d, [{ op: 'add_run', lane: 0, type: type, n: 4 }, fit]); assert.ok(shut(d) <= 40, W + ' ' + type + ': ' + shut(d)); }
});
test('the held door stays while a lane leaves it free, and goes to the nearest free place when one closes it', () => {
  const d = room(1910, 3530, [0, 0, 0, 0].map((x, i) => (i ? { op: 'place_lane', beside: 'ABC'[i - 1], side: 'right', gap: 120 } : { op: 'place_lane' }))); [0, 1, 2, 3].forEach((i) => run(d, { op: 'add_run', lane: i, type: 'stall', n: 50 }));
  const g = geom(d), D = g.lanes[3], C = g.lanes[2]; run(d, { op: 'move_door', door: 'main', offset: Math.round((C.x1 + D.x0) / 2), auto: true }); const u0 = main(d).u; assert.ok(shut(d) <= 40);
  run(d, { op: 'move_lane', lane: 3, by: 40 }); assert.equal(main(d).u, u0, 'the lane moved away: the door stays'); run(d, { op: 'move_lane', lane: 3, by: -120 }); assert.ok(shut(d) <= 40, 'closed: it stepped aside'); const u1 = main(d).u, D1 = geom(d).lanes[3]; assert.ok(u1 > D1.x1 && u1 < D1.x1 + 120, 'just past the lane: ' + u1);
  run(d, { op: 'move_lane', lane: 3, by: 80 }); assert.equal(main(d).u, u0, 'and it comes back with the lane');
});
test('a door the farmer placed is never moved by a lane', () => { const d = room(900, 2400); run(d, [{ op: 'move_door', door: 'main', offset: 240 }, { op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'stall', n: 4 }]); assert.equal(main(d).u, 240); });
test('a lane can be put beside the last one or against the far wall, and stands there when it has pens', () => {
  const base = () => room(1600, 2400, [{ op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'group', n: 8 }, fit]), a = base(), b = base(), A = geom(a).lanes[0];
  run(a, [{ op: 'place_lane', beside: 'A', side: 'right', gap: 120 }, fit]); run(b, [{ op: 'place_lane', beside: 'A', side: 'right', wall: true }, fit]); assert.equal(geom(a).lanes[1].x0, A.x1 + 120); assert.equal(geom(b).lanes[1].x1, 1600); assert.equal(geom(b).lanes[0].x0, A.x0, 'lane A stays');
  [a, b].forEach((d) => run(d, [{ op: 'add_run', lane: 1, type: 'group', n: 8 }, fit])); assert.equal(geom(a).lanes[1].x0, A.x1 + 120); assert.equal(geom(b).lanes[1].x1, 1600); assert.equal(E.rowNames(b.rooms[0]).join(''), 'AB');
});
test('a walkway across all lanes: each lane is cut where splitCuts says, also between pens of another size', () => {
  const d = room(1600, 3530, [{ op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'stall', n: 50 }, { op: 'place_lane', beside: 'A', side: 'right', gap: 120 }, { op: 'add_run', lane: 1, type: 'group', n: 6 }, { op: 'place_lane', beside: 'B', side: 'right', gap: 120 }, { op: 'add_run', lane: 2, type: 'stall', n: 5 }]);
  const cuts = E.splitCuts(geom(d), 0, 17); assert.deepEqual(cuts, [{ lane: 0, after: 17 }, { lane: 1, after: 4 }]); /* 17 x 65 cm = 11.05 m: after the fourth pen of 3 m; lane C ends at 3.25 m */
  run(d, { op: 'split_lane', lane: 0, after: 17, gap: 100, all: true }); assert.deepEqual(d.rooms[0].lanes.map((l) => l.runs.map((u) => u.n)), [[17, 33], [4, 2], [5]]);
});
test('the direction names the two pens a walkway goes between, and says what the rings and the + do', () => {
  const guide = new Function('Component', src('flow.guide.js') + '\nreturn guideText;')(class {}), t = (s) => guide(Object.assign({ at: 'room', lanes: 2 }, s))[1];
  assert.equal(t({ pick: 'across', two: ['C17', 'C18'] }), 'Click to put it between C17 and C18'); assert.equal(t({ pick: 'lane', dots: true, ring: true }), 'Drag a ring to change the size, the + for more pens'); assert.equal(t({ pick: 'lane', dots: true, ring: true, far: true }), 'Drag a ring to change the size', 'the + is out of sight'); assert.ok(!/dot/.test(t({ pick: 'lane', dots: true }) + t({ pick: 'lane', dots: true, many: true })));
});
