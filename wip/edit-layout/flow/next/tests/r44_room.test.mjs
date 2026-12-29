// round 44, room: the rules of rooms in layout.engine.js
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as E from '../layout.engine.js'; import { begin, act } from '../../tools/fuzz.mjs';
const json = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), farm = () => json('./sample_farm.json'), clone = (x) => JSON.parse(JSON.stringify(x));
const go = (d, ...ops) => { const r = E.applyOps(d, ops); assert.deepEqual(r.problems, []); return r; }, room = (d, n) => d.rooms.find((r) => r.name === n || r.id === n);
const box = (d, r) => { const g = E.roomGeom(r, E.typesMap(d)); return { id: r.id, n: r.name, x0: r.at.x, x1: r.at.x + g.fw, z0: r.at.z, z1: r.at.z + g.fl }; }, boxes = (d) => d.rooms.filter((r) => r.at).map((r) => box(d, r));
const over = (a) => { const o = []; a.forEach((p, i) => a.slice(i + 1).forEach((q) => { if (Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > 2 && Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > 2) o.push(p.n + ' x ' + q.n); })); return o; };
const where = (d) => JSON.stringify(d.rooms.map((r) => [r.name, r.at.x, r.at.z]));

// (4a7: 44 of 3850 copies stood on a room and 466 off the row and the corridor. The whole grid was run on all farms; this is a part of it)
test('copies of a room stand in its row or on its corridor, at any distance and either way, and never on another room', () => {
  for (const f of ['./sample_farm.json', '../../cases/farms/l-farm.json']) {
    const d = json(f), a0 = boxes(d), had = over(a0), out = [];
    d.rooms.forEach((r) => {
      const s0 = a0.find((q) => q.id === r.id), S = E.doorSites(d, [r.id]).filter((s) => s.room === r.id), m = S.find((s) => s.main) || S[0], hz = Math.abs(m.nx) > 0.5, A = hz ? ['x0', 'x1'] : ['z0', 'z1'], up = (hz ? m.nx : m.nz) > 0;
      for (const times of f === './sample_farm.json' ? [1, 4] : [3]) for (const gap of [260, 500]) for (const across of [0, 150]) for (const back of [false, true]) for (const pairs of across && times > 1 ? [false, true] : [false]) {
        const o = { op: 'copy_room', room: r.id, times, gap, shove: true, end: true, side: across ? 'east' : hz ? (back ? 'north' : 'south') : back ? 'west' : 'east' }; if (across) Object.assign(o, { across, back, pairs });
        const a = boxes(go(d, o).doc), key = [r.name, times, gap, across, back, pairs].join(); over(a).forEach((k) => { if (had.indexOf(k) < 0) out.push(key + ': ' + k); });
        a.filter((q) => !a0.some((k) => k.id === q.id)).forEach((q) => { if (Math.abs(q[A[0]] - s0[A[0]]) > 2 && !(across && Math.abs(up ? q[A[0]] - s0[A[1]] - across : s0[A[0]] - across - q[A[1]]) < 2)) out.push(key + ': ' + q.n + ' stands off the row and the corridor'); });
      }
    });
    assert.deepEqual(out.slice(0, 5), [], out.length + ' in ' + f);
  }
});
test('a copy in a row stands in line with the room it is a copy of, not with the last room of that name', () => {
  const d = farm(), q = go(d, { op: 'copy_room', room: 'g1', times: 2, gap: 260, shove: true, end: true, side: 'east' }).doc; ['Gestation 4', 'Gestation 5'].forEach((n) => assert.equal(room(q, n).at.z, room(d, 'Gestation 1').at.z, n));
});
test('a room put down where nothing is free within 40 m goes past what stands there, and is not on it', () => {
  const d0 = go(farm(), { op: 'add_room', id: 'hall', name: 'Hall', at: { x: 100000, z: 0 }, outline: [[0, 0], [16000, 0], [16000, 16000], [0, 16000]] }).doc, q = go(d0, { op: 'add_room', id: 'in', name: 'Inside', at: { x: 107500, z: 7000 } }); assert.deepEqual(over(boxes(q.doc)), []); assert.match(q.changes.join('\n'), /Inside moved [\d.]+ m to stay clear/);
});
test('several rooms duplicated at once: nothing that makes way for them, or for the ground of their zone, comes to stand on a copy or on another room', async () => {
  const H = await begin('file:cases/farms/two-wings.json', {}), had = over(boxes(H.doc)); H.P.doDuplicate(['room-1-3', 'room-1-7', 'farrowing-2'], 1, false); assert.deepEqual(over(boxes(H.doc)).filter((k) => had.indexOf(k) < 0), []); assert.equal(H.doc.rooms.length, 21);
});

// (4a10) Nursery 2 stands against Nursery 1, and one doorway goes through both walls
const joined = () => { const d = farm(), a = box(d, room(d, 'Nursery 1')), n2 = room(d, 'Nursery 2').id; return go(d, { op: 'move_room', room: n2, at: { x: a.x1, z: a.z0 }, exact: true }, { op: 'add_door', room: n2, wall: 'left', offset: 2000 }).doc; };
const doorway = (d) => { const N = ['Nursery 1', 'Nursery 2'].map((n) => room(d, n)), S = E.doorSites(d), bare = S.filter((s) => N.some((r) => r.id === s.room) && !s.main && !(s.to && s.to.kind === 'room') && N.some((r) => { const b = box(d, r), x = s.x + s.nx * 20, z = s.z + s.nz * 20; return r.id !== s.room && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; })); return { joined: S.filter((s) => s.to && s.to.kind === 'room').length, bare: bare.length }; };
test('a doorway stays whole when one of its rooms is turned, moved along the wall, made like another or resized; when they come apart, that is said', () => {
  const d = joined(), a = room(d, 'Nursery 1').id, b = room(d, 'Nursery 2').id, g = E.roomGeom(room(d, b), E.typesMap(d)), size = { op: 'set_room_size', room: b, w: g.W, l: 3000, clear: true, push: true }; assert.deepEqual(doorway(d), { joined: 2, bare: 0 });
  const whole = { 'half round': [{ op: 'turn_room', room: b, by: 180 }], 'the other one half round': [{ op: 'turn_room', room: a, by: 180 }], 'a quarter': [{ op: 'turn_room', room: b, by: 90 }], 'the other quarter': [{ op: 'turn_room', room: b, by: 270 }], 'turned twice': [{ op: 'turn_room', room: b, by: 180 }, { op: 'turn_room', room: b, by: 180 }], 'along the wall': [{ op: 'move_room', room: b, by: { x: 0, z: 700 }, exact: true }], 'the other one along the wall': [{ op: 'move_room', room: a, by: { x: 0, z: -700 }, exact: true }], 'like another': [{ op: 'like_room', room: b, from: 'g2', push: true }], 'like another, doors too': [{ op: 'like_room', room: b, from: room(d, 'Farrowing Room 1').id, push: true, doors: true }], 'shorter by a number': [size], 'its back wall pulled in': [Object.assign({ side: 'z0' }, size)], 'its door wall pulled in': [Object.assign({ side: 'z1' }, size)], 'pulled out': [Object.assign({}, size, { side: 'x0', w: g.W + 300, l: g.L })] };
  Object.keys(whole).forEach((k) => { const q = go(d, ...whole[k]); assert.deepEqual(doorway(q.doc), { joined: 2, bare: 0 }, k); assert.doesNotMatch(q.changes.join('\n'), /no longer share/, k); });
  // nobody touched the door of the other room: it is where it was, and the turned room still has one main door
  const q = go(d, ...whole['half round']).doc, at = (x) => { const s = E.doorSites(x, [a]).find((y) => !y.main); return [Math.round(s.x), Math.round(s.z)]; }; assert.deepEqual(at(q), at(d)); assert.equal(room(q, b).doors.filter((x) => x.main).length, 1); assert.equal(room(q, b).doors.length, 2);
  const apart = { 'dragged away': [{ op: 'move_room', room: b, by: { x: 500, z: 0 }, exact: true }], 'the wall pulled in': [Object.assign({}, size, { side: 'x0', w: g.W - 200, l: g.L })], 'places changed': [{ op: 'seat_room', room: b, with: a }] };
  Object.keys(apart).forEach((k) => { const q = go(d, ...apart[k]); assert.deepEqual(doorway(q.doc), { joined: 0, bare: 0 }, k); assert.match(q.changes.join('\n'), /Nursery 1 and Nursery 2 no longer share a doorway/, k); });
  // (a room that grows with its pens and closes again takes its wall along: that is no doorway any more, and is said as well)
  { const q = go(d, { op: 'remove_lane', room: b, lane: 0, push: true }, { op: 'set_walkway', room: b, lane: 0, side: 'right', to: 0, push: true }), S = E.doorSites(q.doc, [a, b]).filter((s) => s.to && s.to.kind === 'room'); assert.ok(S.length === 0 || (S.length === 2 && Math.hypot(S[0].x - S[1].x, S[0].z - S[1].z) < 62), 'both sides of a doorway are at one place'); }
  // (made like a room that is shorter and put back: the doorway slid along with it, and is where it was again)
  { const w = clone(room(d, b)), q = go(d, { op: 'turn_room', room: b, by: 180 }, { op: 'room_back', room: b, was: w }); assert.deepEqual(room(q.doc, b).doors, w.doors); assert.deepEqual(doorway(q.doc), { joined: 2, bare: 0 });
    const m = go(d, { op: 'move_door', room: b, door: 1, offset: 2600 }).doc, z = go(m, { op: 'room_back', room: b, was: w }).doc; assert.deepEqual(room(z, b).doors, w.doors); assert.deepEqual(room(z, a).doors, room(d, a).doors); }
  // (put back as it was before the doorway: that goes on both sides)
  [a, b].forEach((id) => { const q = go(d, { op: 'room_back', room: id, was: Object.assign({}, clone(room(farm(), id)), { at: clone(room(d, id).at) }) }); assert.deepEqual(doorway(q.doc), { joined: 0, bare: 0 }); assert.match(q.changes.join('\n'), /no longer share a doorway/); });
  assert.doesNotMatch(go(d, { op: 'remove_door', room: b, door: 1 }).changes.join('\n'), /no longer/); assert.doesNotMatch(go(d, { op: 'remove', room: b }).changes.join('\n'), /no longer/);
});
test('a main door that is one side of a doorway slides along its wall with it, and the pens keep their numbers', () => {
  let d = farm(); const a = box(d, room(d, 'Nursery 1')), q = room(d, 'Nursery 2'), b = q.id; d = go(d, { op: 'move_door', room: b, door: 'main', wall: 'left', offset: 1900 }, { op: 'move_room', room: b, at: { x: a.x1, z: a.z0 }, exact: true }, { op: 'join_door', room: b, door: 0 }).doc;
  const pens = (x) => JSON.stringify(E.derive(x).room[b].pens.map((p) => [p.code, p.u, p.v])), k = pens(d); d = go(d, { op: 'move_room', room: b, by: { x: 0, z: 900 }, exact: true }).doc; const S = E.doorSites(d, [b]); assert.equal(S.length, 1); assert.ok(S[0].main && S[0].to && S[0].to.kind === 'room'); assert.equal(pens(d), k);
});

// (4a12) a part of the right wall of Gestation 1 is pulled out 6 m: nine rooms move over
test('the rooms that moved over for a part of a wall come back when that part is taken away, in every way', () => {
  const so = (outline) => ({ op: 'set_outline', room: 'g1', outline, clear: true, push: true }), corners = (d) => E.cornersOf(room(d, 'g1'), E.roomGeom(room(d, 'g1'), E.typesMap(d))).map((p) => p.slice()), d0 = farm(), o0 = corners(d0), len = E.edgeOf(o0, 1).len, part = (cm) => E.cutWall(o0, 1, len * 0.3, len * 0.6, cm);
  const base = go(d0, so(o0)).doc, w0 = where(base), out = go(base, so(part(600))), d = out.doc, o = corners(d); assert.match(out.changes.join('\n'), /and 7 more rooms moved over to make room/); assert.equal(room(d, 'g2').at.x - room(base, 'g2').at.x, 600);
  const rect = [[o0[0][0], o0[0][1]], [o0[1][0] + 600, o0[1][1]], [o0[2][0] + 600, o0[2][1]], [o0[3][0], o0[3][1]]], fit = [{ op: 'set_room', room: 'g1', base: null }, { op: 'set_room_size', room: 'g1', w: null, push: true }];
  const ways = { 'the line as it was': [so(o0)], 'its outer wall': [so(E.moveWall(o, 3, -600))], 'step by step': [so(part(300)), so(part(100)), so(o0)], 'further out first': [so(part(900)), so(o0)], 'fit to the pens': fit, 'a rectangle, then fit to the pens': [so(rect)].concat(fit) };
  o.forEach((_, i) => { if (E.stepCorner(o, i) && E.dropCorner(o, i).length === 4) ways['corner ' + i] = [{ op: 'remove', room: 'g1', corner: i }]; }); assert.ok(Object.keys(ways).length > 7);
  Object.keys(ways).forEach((k) => { const q = go(d, ...ways[k]); assert.equal(where(q.doc), w0, k); assert.equal(E.roomGeom(room(q.doc, 'g1'), E.typesMap(q.doc)).W, 1910, k); if (ways[k].length === 1) assert.doesNotMatch(q.changes.join('\n'), /moved over/, k); });
  // half of it taken back: half of the way; a rectangle round the part needs all of it; a room that was moved by hand since stays where it was put
  assert.equal(room(go(d, so(part(300))).doc, 'g2').at.x, room(base, 'g2').at.x + 300); assert.equal(where(go(d, so(rect)).doc), where(d));
  const m = go(d, { op: 'move_room', room: 'g2', by: { x: 0, z: 400 }, exact: true }).doc; assert.equal(room(go(m, so(o0)).doc, 'g2').at.x, room(m, 'g2').at.x); assert.deepEqual(over(boxes(go(m, so(o0)).doc)), []);
});
test('a corner is not deleted when the wall would then stand in the next room, and that is said', () => {
  const E0 = (d) => { const r = E.applyOps(d, [{ op: 'remove', room: 'l', corner: 3 }]); return r; }, L = [[0, 0], [1600, 0], [1600, 800], [800, 800], [800, 1600], [0, 1600]], d0 = go(farm(), { op: 'add_room', id: 'l', name: 'L room', at: { x: 60000, z: 0 }, outline: L }).doc, free = E0(d0); assert.deepEqual(free.problems, []); assert.equal(room(free.doc, 'l').outline.length, 4);
  const b = box(d0, room(d0, 'l')), d = go(d0, { op: 'add_room', id: 'in', name: 'In the corner', at: { x: b.x1 - 700, z: b.z0 + 40 }, size: { w: 500, l: 500 } }, { op: 'move_room', room: 'in', at: { x: b.x1 - 700, z: b.z0 + 40 }, exact: true }).doc, q = E0(d); assert.equal(room(q.doc, 'l').outline.length, 6); assert.match(String(q.problems[0]), /in the way/); assert.equal(where(q.doc), where(d));
});

// (4a24) pens against the walls of a new room: its lanes begin at the door wall
const NONE = { op: 'set_room', room: 'n', aisle: { wall: 0, left: 0, right: 0, front: 0, back: 0 } }, FITW = { op: 'fit_walkways', room: 'n', soft: true };
const barn = (o, n, ...more) => go(E.emptyDoc(), { op: 'add_pen_type', id: 'boar', name: 'Boar pen', uses: ['Gestation'], per: 1, w: 300, l: 250 }, Object.assign({ op: 'add_room', id: 'n', name: 'New', at: { x: 0, z: 0 } }, o), { op: 'place_lane', room: 'n' }, NONE, { op: 'add_run', room: 'n', lane: 0, type: 'boar', n }, ...more).doc, geo = (d) => E.roomGeom(room(d, 'n'), E.typesMap(d));
test('a row by the door brings the walkway behind the door with it, and takes it away again', () => {
  const row = { op: 'place_lane', room: 'n', end: 'door', push: true }, pens = { op: 'add_run', room: 'n', lane: 1, type: 'boar', n: 3, push: true }, gone = { op: 'remove_end_row', room: 'n', end: 0, push: true }, base = { base: { w: 900, l: 2400 } };
  const see = (d) => { const g = geo(d), e = g.ends[0]; return [g.L, e.v0, g.v0 - e.v0 - e.depth, E.derive(d).room.n.outside]; }, sized = (l) => ({ size: { w: 900, l } });
  const open = barn(base, 8); assert.deepEqual(see(go(open, row).doc), [2930, 190, 100, 0]); assert.deepEqual(see(go(open, row, pens).doc), [2940, 190, 100, 0]);
  const back = go(open, row, pens, gone).doc; assert.equal(JSON.stringify(room(back, 'n').aisle), JSON.stringify(room(open, 'n').aisle)); assert.equal(geo(back).L, 2400);
  // one short pen, a second door in that wall, and a main door that is in a side wall while that one stays
  assert.deepEqual(see(go(open, row, { op: 'add_pen_type', id: 'sp', name: 'Store', uses: ['Gestation'], per: 1, w: 200, l: 200 }, { op: 'add_run', room: 'n', lane: 1, type: 'sp', n: 1, push: true }).doc)[1], 190);
  assert.equal(see(go(barn(base, 8, { op: 'add_door', room: 'n', wall: 'front', offset: 750 }), row).doc)[1], 190);
  const side = [{ op: 'add_door', room: 'n', wall: 'front', offset: 450 }, { op: 'move_door', room: 'n', door: 0, wall: 'right', offset: 1600 }]; assert.equal(see(go(barn(sized(3200), 7, ...side, FITW), row, FITW).doc)[1], 190);
  assert.equal(see(go(barn(sized(3200), 7, { op: 'move_door', room: 'n', door: 0, wall: 'left', offset: 1600 }, FITW), row, FITW).doc)[1], 0, 'no door in that wall');
  // a set size: what there is, and nothing when there is no floor for it
  const sz = (l) => see(go(barn(sized(l), 8, FITW), row, FITW).doc); assert.deepEqual(sz(3200), [3200, 190, 370, 0]); { const q = sz(2850); assert.equal(q[0], 2850); assert.ok(q[1] >= 100 && q[2] >= 60 && !q[3], q.join()); } assert.equal(sz(2400)[1], 0);
  const w0 = barn(sized(2850), 8, FITW), w1 = go(w0, row, FITW, pens, FITW, gone, FITW).doc; assert.equal(geo(w1).v0, geo(w0).v0); assert.equal(E.derive(w1).room.n.outside, 0);
  // a width that somebody gave stays: before, and after the row goes
  const own = go(barn(base, 8), { op: 'set_walkway', room: 'n', lane: 0, side: 'front', to: 120 }).doc; assert.equal(see(go(own, row).doc)[1], 120); assert.equal(geo(go(open, row, pens, { op: 'set_walkway', room: 'n', lane: 1, side: 'front', to: 250 }, gone).doc).v0, 250);
});

test('the first lane of a small room, without pens yet, is shown inside its walls', () => {
  const lane = (w, l) => { const d = go(E.emptyDoc(), { op: 'add_room', id: 'n', name: 'N', at: { x: 0, z: 0 }, size: { w, l } }, { op: 'place_lane', room: 'n' }).doc, g = geo(d), x = g.lanes[0]; return [x.x0, x.x1, g.v0, g.v0 + x.len, g.W, g.L]; };
  assert.deepEqual(lane(300, 400), [60, 300, 190, 390, 300, 400]); assert.deepEqual(lane(340, 400), [100, 340, 190, 390, 340, 400]); assert.deepEqual(lane(200, 400), [0, 200, 190, 390, 200, 400]); assert.deepEqual(lane(300, 300), [60, 300, 100, 300, 300, 300]); assert.deepEqual(lane(120, 150), [0, 120, 0, 150, 120, 150]);
  assert.deepEqual(lane(360, 400), [120, 360, 190, 390, 360, 400]); assert.deepEqual(lane(900, 2400), [120, 360, 190, 1990, 900, 2400]);
});

// (4a30) one rule: a room that is edited stays as wide as it was when it was opened, whether the lane that is deleted was ever moved or not
test('a lane that was dragged and is then deleted leaves the room as it would be if it had never moved', async () => {
  const H = await begin('sample', {}), P = H.P, json0 = JSON.stringify(H.doc); await act(H, ['click', ['k', 'room:g1', ''], false]);
  const run = (name, ...steps) => {
    P.m = JSON.parse(json0); P.bump(); P.checkpoint(); const id = room(P.m, name).id; P.ui().roomId = id; P.FL.based = ''; P.FL.sel = null; const last = () => P.flGeom().lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0).pop(), w0 = P.flGeom().W, see = () => { const g = P.flGeom(), r = P.roomById(id); return JSON.stringify([g.W, g.lanes.map((l) => [l.name, l.x0, l.x1]), r.aisle || null, r.at]); };
    steps.forEach((s) => { if (s === 'del') P.flDelLane(last().i); else if (s === 'space') P.flPlaceSpace({ beside: last().name, side: 'right' }, 'Add a space'); else if (s === 'size') P.flop({ op: 'set_room_size', room: id, w: P.flGeom().W + 100, l: P.flGeom().L }, 'Size'); else if (typeof s === 'number') { const x = last().x0; P.flop({ op: 'move_lane', room: id, lane: last().i, by: s }, 'Move a lane'); assert.notEqual(last().x0, x); } else P.flop(Object.assign({ room: id, lane: last().i }, s), 'Walkway'); P.checkpoint(); /* (each a step of its own, as with the mouse) */ }); return { see: see(), W: P.flGeom().W, w0 };
  };
  for (const [name, pre] of [['Gestation 1', []], ['Gestation 1', ['space']], ['Gestation 1', ['size']], ['Nursery 1', []], ['Farrowing Room 2', ['size', 'space']]]) {
    const still = run(name, ...pre, 'del'); for (const by of [[-50], [-60, 20], [-50, 50]]) assert.equal((run(name, ...pre, ...by, 'del')).see, still.see, [name, ...pre, ...by].join()); if (!pre.length || pre.join() === 'space') assert.equal(still.W, still.w0, name + ' stays as wide as it was');
  }
  assert.equal((run('Gestation 1', 'space', -120, 'del')).W, 1910);
  // a strip that somebody typed is what comes back, and one that was typed after the drag stays
  const two = { op: 'set_walkway', side: 'right', to: 200 }; assert.equal((run('Gestation 1', two, 'space', -120, 'del')).see, (run('Gestation 1', two)).see); assert.equal(JSON.parse((run('Gestation 1', -110, two, 'del')).see)[2].right, 200);
});
