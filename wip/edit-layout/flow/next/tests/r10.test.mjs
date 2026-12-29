// Round 10: rows across the room are lanes like any other, and the same again is one step
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

function room(extra) {
  const d = E.emptyDoc();
  const res = E.applyOps(d, [{ op: 'add_zone', id: 'z', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'Gestation', code: 'GES', zone: 'z' },
    { op: 'add_pen_type', id: 'gest', name: 'Gestation stall', uses: ['Gestation'], per: 1, w: 65, l: 210 }, { op: 'add_pen_type', id: 'boar', name: 'Boar pen', uses: ['Boars'], per: 1, w: 300, l: 350 },
    Object.assign({ op: 'add_room', id: 'r', name: 'Room 1', section: 's', at: { x: 0, z: 0 }, base: { w: 0, l: 2400 } }, extra || {})], { mutate: true });
  assert.deepEqual(res.problems, []);
  return d;
}
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const why = (d, op) => E.applyOps(d, [op]).problems[0] || '';
const codes = (d, L) => E.derive(d).room.r.pens.filter((p) => p.code.replace(/\d+$/, '') === L).map((p) => p.code);

test('fill_lane: an empty lane takes the groups and walkways of another', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 25 }, { op: 'place_lane', room: 'r', inline: 'A', continue: true, gap: 150 }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 25 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }]);
  const r = run(d, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' });
  assert.deepEqual(r.info, { lane: 1, name: 'B', n: 50 });
  assert.deepEqual(d.rooms[0].lanes[1].runs, d.rooms[0].lanes[0].runs);
  assert.notEqual(d.rooms[0].lanes[1].runs[0], d.rooms[0].lanes[0].runs[0], 'a copy, not the same object');
  assert.equal(codes(d, 'B').length, 50);
  assert.match(why(d, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' }), /already has pens/);
});

test('fill_lane refuses an empty lane as its model, and itself', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }]);
  assert.match(why(d, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' }), /no pens yet/);
  assert.match(why(d, { op: 'fill_lane', room: 'r', lane: 'B', like: 'B' }), /another lane/);
});

test('a lane across the back and one by the door take pens, counts and names like a lane', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 20 }, { op: 'place_lane', room: 'r', end: 'far' }, { op: 'place_lane', room: 'r', end: 'door' }]);
  assert.deepEqual(d.rooms[0].ends.map((e) => [e.name, e.at]), [['B', 'far'], ['C', 'door']]);
  run(d, [{ op: 'add_run', room: 'r', lane: 'B', type: 'boar', n: 2 }, { op: 'set_run', room: 'r', lane: 'B', run: 0, n: 3 }, { op: 'add_run', room: 'r', lane: 'C', type: 'gest', n: 5 }, { op: 'set_lane', room: 'r', lane: 'C', name: 'X' }]);
  assert.deepEqual(codes(d, 'B'), ['B1', 'B2', 'B3']);
  assert.deepEqual(codes(d, 'X'), ['X1', 'X2', 'X3', 'X4', 'X5']);
  run(d, { op: 'remove_end_row', room: 'r', end: 0 });
  assert.deepEqual(d.rooms[0].ends.map((e) => e.name), ['X'], 'the other row keeps its letter');
  assert.equal(codes(d, 'X').length, 5);
});

test('a room in a zone without a section, and one on the farm without a zone', () => {
  const d = room();
  run(d, [{ op: 'add_room', name: 'Office', zone: 'z', at: { x: 6000, z: 0 } }, { op: 'add_room', name: 'Barn', at: { x: 12000, z: 0 } }]);
  const D = E.derive(d), z = D.zones.find((x) => x.id === 'z');
  assert.equal(D.room[d.rooms[1].id].zone, 'z');
  assert.ok(z.hull, 'the zone holds its loose room');
  assert.equal(D.room[d.rooms[2].id].zone, '');
});

test('copies stand wall to wall when the gap is 0, and the rooms beyond move on', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 20 }, { op: 'copy_room', room: 'r', times: 3, side: 'east', gap: 0, shove: true }]);
  const f = d.rooms.map((r) => { const g = E.roomGeom(r, E.typesMap(d)); return [r.at.x, r.at.x + g.fw]; });
  assert.equal(f.length, 4);
  for (let k = 1; k < 4; k++) assert.equal(Math.round(f[k][0]), Math.round(f[k - 1][1]));
});

test('a row across starts a walkway away from the lanes, and that walkway can be set', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 20 }, { op: 'place_lane', room: 'r', end: 'far' }, { op: 'add_run', room: 'r', lane: 'B', type: 'boar', n: 2 }, { op: 'place_lane', room: 'r', end: 'door' }, { op: 'add_run', room: 'r', lane: 'C', type: 'boar', n: 1 }]);
  const g = () => E.roomGeom(d.rooms[0], E.typesMap(d));
  let q = g();
  assert.equal(q.ends[0].v0 - (q.v0 + q.lanes[0].len), 100);
  assert.equal(q.v0 - (q.ends[1].v0 + q.ends[1].depth), 100);
  run(d, { op: 'set_end_row', room: 'r', end: 0, gap: 0 });
  q = g();
  assert.equal(q.ends[0].v0 - (q.v0 + q.lanes[0].len), 0);
  const o = room({ lanes: [{ type: 'gest', n: 10 }], ends: [{ at: 'far', type: 'boar', n: 1 }] }), h = E.roomGeom(o.rooms[0], E.typesMap(o));
  assert.equal(h.ends[0].v0 - (h.v0 + h.lanes[0].len), 15, 'a row from before keeps its place');
});

// ---------- Round 11: the walkway to each wall ----------
const geo = (d) => E.roomGeom(d.rooms[0], E.typesMap(d));
function finisher() {
  const d = room({ base: { w: 900, l: 2400 } });
  run(d, [{ op: 'add_pen_type', id: 'fin', name: 'Finishing', uses: ['Finishing'], per: 25, w: 300, l: 600 }, { op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'fin', n: 10 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' }]);
  return d;
}

test('set_walkway: a finishing barn with its pens against all four walls is as big as its pens and its alley', () => {
  const d = finisher(), w = (lane, side, to) => run(d, { op: 'set_walkway', room: 'r', lane, side, to });
  w('A', 'left', 0); w('A', 'right', 100); w('B', 'right', 0); w('A', 'front', 0); w('B', 'front', 0); w('A', 'back', 0);
  const g = geo(d);
  assert.deepEqual([g.W, g.L], [1300, 3000]);
  assert.deepEqual(g.lanes.map((l) => [l.x0, l.x1]), [[0, 600], [700, 1300]]);
  assert.equal(g.v0, 0);
  assert.equal(E.derive(d).room.r.pens.filter((p) => p.outside || p.overlap).length, 0);
});

test('set_walkway front: one lane starts further in, the others stay', () => {
  const d = finisher();
  run(d, { op: 'set_walkway', room: 'r', lane: 'B', side: 'front', to: 490 });
  let g = geo(d); assert.deepEqual(g.lanes.map((l) => g.v0 + l.voff), [190, 490]);
  run(d, { op: 'set_walkway', room: 'r', lane: 'A', side: 'front', to: 0 });
  g = geo(d); assert.deepEqual(g.lanes.map((l) => g.v0 + l.voff), [0, 490]);
  run(d, { op: 'set_walkway', room: 'r', lane: 'B', side: 'front', to: 0 });
  g = geo(d); assert.deepEqual(g.lanes.map((l) => g.v0 + l.voff), [0, 0]);
  assert.equal(d.rooms[0].lanes[1].start, undefined);
});

test('in a room with a set size the lane moves over, and never through a wall or a lane', () => {
  const d = finisher();
  run(d, { op: 'set_room_size', room: 'r', w: 1600, l: 3400 });
  run(d, { op: 'set_walkway', room: 'r', lane: 'B', side: 'right', to: 0 });
  let g = geo(d); assert.equal(g.lanes[1].x1, 1600); assert.equal(g.lanes[0].x0, 120, 'A stays');
  run(d, { op: 'set_walkway', room: 'r', lane: 'A', side: 'left', to: 0 });
  g = geo(d); assert.deepEqual([g.lanes[0].x0, g.lanes[1].x1], [0, 1600]);
  run(d, { op: 'set_walkway', room: 'r', lane: 'A', side: 'left', to: 2900 });
  g = geo(d); assert.equal(g.lanes[0].x1, g.lanes[1].x0, 'up to the next lane, no further');
  assert.match(why(d, { op: 'set_walkway', room: 'r', lane: 'A', side: 'back', to: 0 }), /set size/);
});

test('a lane on its own can be dragged to a wall', () => {
  const d = room({ base: { w: 900, l: 2400 } });
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 20 }, { op: 'move_lane', room: 'r', lane: 'A', by: -500 }]);
  let g = geo(d); assert.equal(g.lanes[0].x0, 0); assert.equal(g.W, 900);
  run(d, { op: 'move_lane', room: 'r', lane: 'A', by: 5000 });
  g = geo(d); assert.equal(g.lanes[0].x1, 900); assert.equal(g.W, 900);
});

test('with the main door at the back, left and right stay the sides you see on the plan', () => {
  const d = finisher(); run(d, { op: 'set_room', room: 'r', aLeft: false });
  run(d, [{ op: 'set_walkway', room: 'r', lane: 'B', side: 'left', to: 0 }, { op: 'set_walkway', room: 'r', lane: 'A', side: 'right', to: 0 }]);
  const g = geo(d); assert.equal(g.lanes[1].x0, 0); assert.equal(g.lanes[0].x1, g.W);
});

test('set_pen_size: the pens of one group get their size; the same size is one type, and the stock type stays', () => {
  const d = finisher(), T = () => d.types.map((t) => [t.id, t.w, t.l, !!t.hidden]);
  run(d, { op: 'set_pen_size', room: 'r', lane: 'A', run: 0, w: 245, l: 580 });
  assert.equal(d.types.find((t) => t.id === 'fin').w, 300);
  const id = d.rooms[0].lanes[0].runs[0].type; assert.notEqual(id, 'fin');
  run(d, { op: 'set_pen_size', room: 'r', lane: 'B', run: 0, w: 245, l: 580 });
  assert.equal(d.rooms[0].lanes[1].runs[0].type, id, 'the same copy is used again');
  const n = d.types.length;
  run(d, { op: 'set_pen_size', room: 'r', lane: 'B', run: 0, w: 245, l: 600 });
  assert.equal(d.rooms[0].lanes[0].runs[0].type, id); assert.equal(d.types.length, n + 1);
  run(d, { op: 'set_pen_size', room: 'r', lane: 'B', run: 0, w: 250 });
  assert.equal(d.types.length, n + 1, 'a copy only this group has changes in place');
  run(d, { op: 'set_pen_size', room: 'r', lane: 'B', run: 0, w: 300, l: 600 });
  assert.equal(d.rooms[0].lanes[1].runs[0].type, 'fin', 'back to the stock size is the stock type');
  assert.equal(geo(d).lanes[0].runs[0].w, 245, JSON.stringify(T()));
  assert.match(why(d, { op: 'set_pen_size', room: 'r', lane: 'B', run: 0, w: 5 }), /0.4 to 60 m/);
});

test('turn_room: a quarter at a time on the spot, doors with it, a room in the way moves over', () => {
  const d = room(); run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 20 }]);
  const at = Object.assign({}, d.rooms[0].at), a = E.derive(d).room.r;
  run(d, { op: 'turn_room', room: 'r', by: 180 }); assert.deepEqual(d.rooms[0].at, at); assert.equal(d.rooms[0].rot, 180); assert.equal(E.derive(d).room.r.pens.length, a.pens.length);
  run(d, { op: 'turn_room', room: 'r', by: 180 }); assert.equal(d.rooms[0].rot, 0);
  run(d, { op: 'copy_room', room: 'r', id: 'r2' }); const n = d.rooms.length; assert.equal(n, 2);
  const t = E.applyOps(d, [{ op: 'turn_room', room: 'r' }]);
  if (t.problems.length) assert.match(JSON.stringify(t.problems), /No space to turn/);
  else { const g = (r) => { const G = E.roomGeom(r, E.typesMap(t.doc)); return [r.at.x, r.at.z, r.at.x + G.fw, r.at.z + G.fl]; }, p = g(t.doc.rooms[0]), q = g(t.doc.rooms[1]); assert.ok(p[2] <= q[0] + 1 || q[2] <= p[0] + 1 || p[3] <= q[1] + 1 || q[3] <= p[1] + 1, 'the two rooms stand apart'); }
  assert.match(JSON.stringify(E.applyOps(d, [{ op: 'turn_room', room: 'r', by: 45 }]).problems), /quarters/);
});

test('a room outside any section is coded by its own name, and rooms of a zone count on', () => {
  const d = E.emptyDoc(); run(d, [{ op: 'add_room', id: 'f', name: 'Farrowing 1', at: { x: 0, z: 0 } }, { op: 'add_zone', id: 'z', name: 'North site', code: 'Z1', at: { x: 9000, z: 0 } }, { op: 'add_room', id: 'a', name: 'Barn 1', zone: 'z', at: { x: 9000, z: 0 } }, { op: 'add_room', id: 'b', name: 'Barn 2', zone: 'z', at: { x: 12000, z: 0 } }]);
  const R = E.derive(d).room; assert.equal(R.f.code, 'FAR-1'); assert.equal(R.a.code, 'Z1-1'); assert.equal(R.b.code, 'Z1-2');
});
test('a space in a lane that is no pen: it takes its place, has a name, and the numbers skip it', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 3 }, { op: 'add_pen_type', id: 'space-1', name: 'Store', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 240, l: 350, space: true }, { op: 'add_run', room: 'r', lane: 'A', type: 'space-1', n: 1 }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 2 }]);
  assert.deepEqual(codes(d, 'A'), ['A1', 'A2', 'A3', 'A4', 'A5']);
  const v = E.derive(d), q = v.room.r;
  assert.equal(q.spaces.length, 1); assert.equal(q.spaces[0].name, 'Store'); assert.equal(q.spaces[0].sv, 240);
  assert.equal(Math.round(Math.abs(q.pens[3].v - q.pens[2].v)), 300 + 240, 'the pens after it stand past it');
  assert.equal(v.totals.places, 5, 'it holds no pigs');
  run(d, { op: 'set_pen_size', room: 'r', lane: 'A', run: 1, name: 'Wash area', w: 300 });
  const s = E.derive(d).room.r.spaces[0]; assert.equal(s.name, 'Wash area'); assert.equal(s.sv, 300);
  assert.equal(E.derive(d).room.r.pens.length, 5);
});

test('a room with a set size keeps it: the walkways give way, the ones nobody gave a width first', () => {
  const d = room(), id = 'r';
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 40 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' }, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 'C', like: 'A' }]);
  const go = (ops) => { const q = E.applyOps(d, ops, { mutate: true }); assert.deepEqual(q.problems, []); return E.roomGeom(d.rooms[0], E.typesMap(d)); };
  const g0 = E.roomGeom(d.rooms[0], E.typesMap(d)), W = g0.dW - 60, L = g0.dL - 70;
  let g = go([{ op: 'set_room_size', room: id, w: W, l: L }, { op: 'fit_walkways', room: id }]);
  assert.ok(g.dW <= W + 1 && g.dW > W - 12, 'across ' + g.dW + ' in ' + W); assert.ok(g.dL <= L + 1 && g.dL > L - 12, 'along ' + g.dL + ' in ' + L);
  // too small for the pens alone: nothing moves
  const was = JSON.stringify([d.rooms[0].aisle, d.rooms[0].lanes.map((l) => l.gap)]);
  go([{ op: 'set_room_size', room: id, w: 200, l: 200 }, { op: 'fit_walkways', room: id }]);
  assert.equal(JSON.stringify([d.rooms[0].aisle, d.rooms[0].lanes.map((l) => l.gap)]), was);
});

test('two rows against the walls of a room with a set size: the alley between takes what is left', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 6 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' },
    { op: 'set_walkway', room: 'r', lane: 'A', side: 'left', to: 0 }, { op: 'set_walkway', room: 'r', lane: 'B', side: 'right', to: 0 }]);
  const at = () => E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.map((l) => [l.x0, l.x1]);
  const size = (w) => run(d, [{ op: 'set_room_size', room: 'r', w: w, l: 2600 }, { op: 'fit_walkways', room: 'r' }]);
  size(900); assert.deepEqual(at(), [[0, 350], [550, 900]]);
  size(760); assert.deepEqual(at(), [[0, 350], [410, 760]]);
  size(1000); assert.deepEqual(at(), [[0, 350], [650, 1000]]);
});

test('a short row across the back stands beside a lane that runs on, behind the shorter ones', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 36 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'gest', n: 17 },
    { op: 'place_lane', room: 'r', beside: 'B', side: 'right' }, { op: 'add_run', room: 'r', lane: 'C', type: 'gest', n: 15 }, { op: 'place_lane', room: 'r', end: 'far' }, { op: 'add_run', room: 'r', lane: 'D', type: 'gest', n: 8 }]);
  const g = E.roomGeom(d.rooms[0], E.typesMap(d)), A = g.lanes[0], e = g.ends[0];
  assert.ok(e.u0 >= A.x1, 'beside A: ' + e.u0); assert.ok(e.v0 >= g.v0 + 17 * 65 && e.v0 < g.v0 + 36 * 65, 'behind B: ' + e.v0);
  const ps = E.derive(d).room.r.pens; assert.ok(!ps.some((p) => p.overlap || p.outside));
  // a row too long for that space stands behind them all
  run(d, { op: 'set_run', room: 'r', lane: 'D', run: 0, n: 16 });
  const g2 = E.roomGeom(d.rooms[0], E.typesMap(d)); assert.ok(g2.ends[0].v0 >= g2.v0 + 36 * 65);
});

test('a hall can have more than 26 rows: Z is followed by AA', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 5 }]);
  let last = 'A'; for (let k = 1; k < 30; k++) { run(d, { op: 'place_lane', room: 'r', beside: last, side: 'right' }); last = E.roomGeom(d.rooms[0], E.typesMap(d)).lanes[k].name; run(d, { op: 'fill_lane', room: 'r', lane: last, like: 'A' }); }
  assert.equal(last, 'AD'); assert.equal(new Set(E.derive(d).room.r.pens.map((p) => p.code)).size, 150);
});

test('a device that serves pens stays with them when every walkway is too narrow for its line', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 10 }, { op: 'add_device', room: 'r', kind: 'heat', pens: ['A1', 'A2'] },
    { op: 'set_walkway', room: 'r', lane: 'A', side: 'left', to: 0 }, { op: 'set_walkway', room: 'r', lane: 'A', side: 'right', to: 20 }]);
  const v = E.derive(d).room.r, x = v.devices[0], ps = v.pens.filter((p) => x.pens.includes(p.code));
  assert.ok(Math.abs(x.u - ps[0].u) < 200 && x.v > 0, x.u + ',' + x.v);
});

test('an empty room with a typed size is that size', () => {
  const d = room();
  run(d, { op: 'set_room_size', room: 'r', w: 720, l: 1500, clear: true });
  const g = E.roomGeom(d.rooms[0], E.typesMap(d)); assert.equal(g.W, 720); assert.equal(g.L, 1500);
});

test('a main door nobody moved gives way to a lane; one that was moved stays', () => {
  const door = (auto) => { const d = room(); run(d, [{ op: 'set_room_size', room: 'r', w: 1200, l: 2400, clear: true }, { op: 'move_door', room: 'r', door: 'main', offset: 300, auto: auto }, { op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 5 }, { op: 'set_walkway', room: 'r', lane: 'A', side: 'left', to: 200 }]); const g = E.roomGeom(d.rooms[0], E.typesMap(d)); return { u: g.doors[0].u, l: g.lanes[0] }; };
  const a = door(true), b = door(false);
  assert.ok(b.u > b.l.x0 && b.u < b.l.x1, 'the moved door stays where it is: ' + b.u);
  assert.ok(a.u < a.l.x0 || a.u > a.l.x1, 'the pinned door opens on a walkway: ' + a.u + ' ' + a.l.x0 + '-' + a.l.x1);
});

test('split_lane: one alley across every lane, at the same place, and the lanes stay lanes', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 60 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' }, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' }, { op: 'add_run', room: 'r', lane: 'C', type: 'boar', n: 12 }]);
  const res = run(d, { op: 'split_lane', room: 'r', lane: 'A', after: 30, gap: 100, all: true });
  assert.deepEqual(res.info.lanes, ['A', 'B', 'C']);
  assert.deepEqual(d.rooms[0].lanes.map((l) => l.runs.map((u) => [u.n, u.gap || 0])), [[[30, 0], [30, 100]], [[30, 0], [30, 100]], [[6, 0], [6, 100]]]);
  assert.equal(codes(d, 'B').length, 60); assert.equal(codes(d, 'B')[30], 'B31');
  assert.match(why(d, { op: 'split_lane', room: 'r', lane: 'A', after: 60, gap: 100 }), /both sides/);
  run(d, { op: 'split_lane', room: 'r', lane: 'A', after: 10, gap: 100 });
  assert.deepEqual(d.rooms[0].lanes[0].runs.map((u) => u.n), [10, 20, 30]); assert.equal(d.rooms[0].lanes[1].runs.length, 2);
});

test('a narrow room: lanes go against the walls and the alley keeps its width', () => {
  const two = (w) => { const d = room(); run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 4 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 'B', like: 'A' }, { op: 'set_room_size', room: 'r', w: w, l: 2000, clear: true }, { op: 'fit_walkways', room: 'r' }]); const g = E.roomGeom(d.rooms[0], E.typesMap(d)); return [g.lanes[0].x0, g.lanes[1].x0 - g.lanes[0].x1, g.W - g.lanes[1].x1].map(Math.round); };
  const a = two(880); assert.deepEqual([a[0], a[2]], [0, 0]); assert.ok(Math.abs(a[1] - 180) <= 1, String(a)); // 2 x 3.5 m of pens in 8.8 m
  const c = two(740); assert.deepEqual([c[0], c[2]], [0, 0]); assert.ok(Math.abs(c[1] - 40) <= 1, String(c));
  const b = two(980); assert.ok(b[0] >= 60 && Math.abs(b[0] - b[2]) <= 2 && b[1] === 120, String(b));
});

test('one lane in a narrow room stands against a wall, with one walkway', () => {
  const d = room(); run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 4 }, { op: 'set_room_size', room: 'r', w: 450, l: 2000, clear: true }, { op: 'fit_walkways', room: 'r' }]);
  const g = E.roomGeom(d.rooms[0], E.typesMap(d)); assert.equal(Math.round(g.lanes[0].x0), 0); assert.ok(g.W - g.lanes[0].x1 >= 98, String(g.W - g.lanes[0].x1));
});

test('the main door moves to another wall and nothing in the room moves: pens are only counted from it', () => {
  const d = room();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 1 }, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 20 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'gest', n: 25 }, { op: 'set_walkway', room: 'r', lane: 'A', side: 'front', to: 200 }]);
  const at = () => { const q = E.derive(d).room.r; return q.pens.map((p) => { assert.ok(Number.isFinite(p.u) && Number.isFinite(p.v)); return [p.type, Math.round(p.u), Math.round(p.v)].join(); }).sort(); }, first = () => E.derive(d).room.r.pens.find((p) => p.code === 'A1');
  const was = at(), t0 = first().type; assert.equal(t0, 'boar');
  run(d, { op: 'move_door', room: 'r', door: 'main', wall: 'right', offset: 600 }); assert.deepEqual(at(), was, 'to the side wall');
  run(d, { op: 'move_door', room: 'r', door: 'main', wall: 'back', offset: 300 }); assert.deepEqual(at(), was, 'to the far wall');
  assert.equal(first().type, 'gest', 'counted from the door');
  run(d, { op: 'move_door', room: 'r', door: 'main', wall: 'front', offset: 300 }); assert.deepEqual(at(), was, 'and back'); assert.equal(first().type, 'boar');
});
