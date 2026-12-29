import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const E = await import(new URL('../layout.engine.js', import.meta.url)), src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), pure = (f, names) => { const s = src(f); return new Function('Component', s.slice(0, s.indexOf('Object.assign(Component.prototype')) + '\nreturn { ' + names + ' };')(class {}); };
const T = [{ id: 'crate', name: 'Crate', w: 180, l: 240, uses: ['farrow'], perPen: { farrow: 1 } }, { id: 'store', name: 'Store', w: 200, l: 240, space: true, uses: [], perPen: {} }];
test('a room that grew says by how much, and which way as it lies on the farm', () => {
  const { sizeSay } = pure('flow.ui.js', 'sizeSay'); assert.equal(sizeSay([900, 2080], [900, 2260]), '1.8 m longer'); assert.equal(sizeSay([900, 2240], [2240, 900]), '', 'turned'); assert.equal(sizeSay([1910, 2000], [1970, 2000]), '0.6 m wider'); assert.equal(sizeSay([900, 2000], [840, 2180]), '1.8 m longer, 0.6 m narrower'); assert.equal(sizeSay([900, 2000], [902, 2000]), '');
});
test('a copy goes into a gap of the row, or past its last room, never where the way to it is longer first', () => {
  const { dupHoles } = pure('flow.ui.js', 'dupHoles'), R = (id, x0, x1) => ({ id, x0, x1, z0: 0, z1: 20 });
  const h = dupHoles([R('a', 0, 10), R('b', 10, 20), R('c', 20, 30)], 'b', false, 0); assert.deepEqual(h.map((q) => [q.back, q.gap]), [[false, 10], [true, 10]]);
  const g = dupHoles([R('a', 0, 10), R('b', 10, 20), R('c', 32, 42)], 'a', false, 0); assert.deepEqual([g[0].back, g[0].gap], [false, 10], 'the gap between b and c'); assert.equal(g[1].gap, 32, 'and past c');
});
test('a row takes over the pens of another row that was like it, in place of its own', () => {
  const d = { schema: 'layout/1', types: T, sections: [], zones: [], rooms: [{ id: 'r', name: 'R', section: '', zone: '', at: { x: 0, z: 0 }, rot: 0, lanes: [{ runs: [{ type: 'crate', n: 5 }, { type: 'store', n: 1 }] }, { runs: [{ type: 'crate', n: 8 }] }] }] };
  assert.match(E.applyOps(d, [{ op: 'fill_lane', room: 'r', lane: 1, like: 'A' }]).problems[0], /already has pens/);
  const a = E.applyOps(d, [{ op: 'fill_lane', room: 'r', lane: 1, like: 'A', over: true }]); assert.deepEqual(a.problems, []); assert.deepEqual(a.doc.rooms[0].lanes[1].runs.map((u) => [u.type, u.n]), [['crate', 5], ['store', 1]]);
});
test('the map moves on while something is held at the edge of the view, and only at an edge the hand has come to', () => {
  const { edgeRun } = pure('flow.edge.js', 'edgeRun'), I = { t: 72, b: 0, l: 0, r: 0 }, all = { l: true, r: true, t: true, b: true };
  assert.equal(edgeRun(600, 400, 1200, 800, I, all), null); const r = edgeRun(1190, 400, 1200, 800, I, all); assert.ok(r[0] < 0 && r[1] === 0); const b = edgeRun(600, 795, 1200, 800, I, all); assert.ok(b[1] < 0 && b[0] === 0); assert.ok(edgeRun(600, 80, 1200, 800, I, all)[1] > 0, 'under the bar at the top');
  assert.equal(edgeRun(1190, 400, 1200, 800, I, { l: true, t: true, b: true }), null, 'picked up at that edge'); assert.ok(Math.abs(edgeRun(1199, 400, 1200, 800, I, all)[0]) > Math.abs(edgeRun(1160, 400, 1200, 800, I, all)[0]), 'faster further out');
});
test('which rooms moved over is said by name', () => {
  const s = src('layout.engine.js'), i = s.indexOf('const namesShort'), f = new Function(s.slice(i, s.indexOf('const pushedSay')) + '\nreturn namesShort;')();
  assert.equal(f(['Farrowing 3', 'Farrowing 2']), 'Farrowing 2 and 3'); assert.equal(f([2, 3, 4, 5, 6, 7, 8].map((n) => 'Farrowing ' + n)), 'Farrowing 2 to 8'); assert.equal(f(['Office']), 'Office'); assert.equal(f(['Office', 'Store', 'Room 1', 'Room 2']), 'Office, Store and 2 more rooms');
});
test('the devices of a room in few words', () => {
  const s = src('flow.names.js'), i = s.indexOf('const devBrief'), f = new Function(s.slice(i, s.indexOf('// a name on two lines, as even')) + '\nreturn devBrief;')();
  assert.equal(f(['Camera', 'Camera', 'Heat lamps']), '2 cameras, heat lamps'); assert.equal(f(['Camera', 'Fan', 'Scale', 'Water meter']), 'camera, fan, scale, water meter'); assert.equal(f(['Camera', 'Fan', 'Scale', 'Water meter', 'Heat lamps', 'Feed line']), '6 devices'); assert.equal(f([]), '');
});
test('a number of pigs given by hand is asked about once the floor under it is a quarter larger or smaller', () => {
  const { pigsAsk } = pure('flow.ui.js', 'pigsAsk'); assert.equal(pigsAsk(10, 36000, 78000), 22); assert.equal(pigsAsk(10, 36000, 40000), 0, 'a little more floor changes nothing'); assert.equal(pigsAsk(12, 90000, 45000), 6); assert.equal(pigsAsk(1, 100, 40), 0);
});
test('Add space: the space takes the whole gap when that is a small one', () => {
  const { storeLen } = pure('flow.ui.js', 'storeLen'); assert.equal(storeLen(540), 540); assert.equal(storeLen(1800), 240); assert.equal(storeLen(60), 240);
});
test('another kind of pen: as many as stand on the same floor', () => {
  const { swapN } = pure('flow.ui.js', 'swapN'); assert.equal(swapN(3900, 0, 150, 240, 1), 16); assert.equal(swapN(3900, 0, 150, 65, 2), 60); assert.equal(swapN(900, 100, 150, 250, 1), 4, 'a rest too short for one more of the old pens is used'); assert.equal(swapN(200, 0, 200, 600, 1), 1);
});
test('pens are named in the plural, short names keep their capitals', () => {
  const { penWord } = pure('flow.ui.js', 'penWord'); assert.equal(penWord('Nursery pen', 12), '12 nursery pens'); assert.equal(penWord('ESF station pen', 1), '1 ESF station pen'); assert.equal(penWord('Twin crate (China)', 2), '2 twin crates'); assert.equal(penWord('Sick pen, large', 5), '5 sick pens, large');
});
test('a room made like one of another kind is offered the next name of that kind', () => {
  const { twinCall } = pure('flow.twins.js', 'twinCall'), next = () => 'Farrowing Room 5';
  assert.equal(twinCall('Nursery 2', 'Farrowing Room 1', [], next), 'Farrowing Room 5'); assert.equal(twinCall('Farrowing Room 3', 'Farrowing Room 1', [], next), '', 'the same kind'); assert.equal(twinCall('Sick room', 'Farrowing Room 1', [], next), '', 'a name somebody thought of');
});
test('the first pens of a room with a set size: one more when the walkway at the door can give way', () => {
  const { oneMore } = pure('flow.ui.js', 'oneMore'); assert.equal(oneMore(7, 1600, 180), 8, '16 m, crates of 1.8 m'); assert.equal(oneMore(7, 1540, 180), 7, 'less than 1.2 m would be left at the door'); assert.equal(oneMore(0, 300, 600), 0);
});
const room = (id, x, n) => ({ id, name: 'Room ' + id, section: '', zone: '', at: { x, z: 0 }, rot: 0, lanes: [{ runs: [{ type: 'crate', n }] }, { runs: [{ type: 'crate', n }] }] }), farm = (rooms) => ({ schema: 'layout/1', types: T, sections: [], zones: [], rooms });
test('a room goes back to how it was: pens, name, doors, devices and place, in one step', () => {
  const d = farm([Object.assign(room('1', 0, 6), { devices: [{ id: 'v1', kind: 'camera', u: 100, v: 100 }] })]), was = JSON.parse(JSON.stringify(d.rooms[0]));
  const a = E.applyOps(d, [{ op: 'set_run', room: '1', lane: 0, run: 0, n: 3 }, { op: 'set_room', room: '1', name: 'Hall' }, { op: 'turn_room', room: '1', by: 90 }]); assert.deepEqual(a.problems, []);
  const b = E.applyOps(a.doc, [{ op: 'room_back', room: '1', was }]); assert.deepEqual(b.problems, []); assert.equal(b.changes.pop(), 'Room 1 is as it was');
  const r = b.doc.rooms[0]; assert.equal(r.name, 'Room 1'); assert.deepEqual(r.at, was.at); assert.equal(r.rot || 0, 0); assert.equal(E.derive(b.doc).room['1'].pens.length, 12); assert.equal(E.insideOf(r), E.insideOf(was));
  assert.match(E.applyOps(d, [{ op: 'room_back', room: '1' }]).problems[0], /Nobody knows/);
});
test('a room that goes back never ends up on another one, and never takes a name that is in use by now', () => {
  const box = (doc, id) => { const r = doc.rooms.find((q) => q.id === id), g = E.roomGeom(r, E.typesMap(doc)); return { x0: r.at.x, x1: r.at.x + g.fw, z0: r.at.z, z1: r.at.z + g.fl }; }, over = (a, b) => a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.z0 < b.z1 - 1 && b.z0 < a.z1 - 1;
  const d = farm([room('1', 0, 10), room('2', 3000, 4)]), was = JSON.parse(JSON.stringify(d.rooms[0])), full = box(d, '1');
  const a = E.applyOps(d, [{ op: 'set_run', room: '1', lane: 0, run: 0, n: 2 }, { op: 'set_run', room: '1', lane: 1, run: 0, n: 2 }, { op: 'set_room', room: '1', name: 'Old' }, { op: 'set_room', room: '2', name: 'Room 1' }]); assert.deepEqual(a.problems, []);
  // room 2 comes to stand right behind the smaller room 1, on ground room 1 had before
  const s1 = box(a.doc, '1'), s2 = box(a.doc, '2'), m = E.applyOps(a.doc, [{ op: 'move_room', room: '2', at: { x: s1.x0, z: s1.z0 - (s2.z1 - s2.z0) - 20 } }]); assert.deepEqual(m.problems, []); assert.ok(over(full, box(m.doc, '2')) || s1.z0 > full.z0, 'the old ground is taken');
  const b = E.applyOps(m.doc, [{ op: 'room_back', room: '1', was }]);
  assert.deepEqual(b.problems, []); assert.equal(E.derive(b.doc).room['1'].pens.length, 20); assert.ok(!over(box(b.doc, '1'), box(b.doc, '2')), 'they stand beside each other'); assert.deepEqual(b.doc.rooms.map((r) => r.name).sort(), ['Old', 'Room 1']);
});
test('a row put behind another one keeps a way to its gates when it is asked for', () => {
  const d = farm([room('1', 0, 4)]), top = (gap) => { const a = E.applyOps(d, [{ op: 'add_end_row', room: '1', at: 'far', type: 'crate', n: 2 }, Object.assign({ op: 'add_end_row', room: '1', at: 'far', type: 'crate', n: 2 }, gap ? { gap } : {})]); assert.deepEqual(a.problems, []); return E.roomGeom(a.doc.rooms[0], E.typesMap(a.doc)).L; };
  assert.equal(Math.round(top(100) - top(0)), 85, '1 m instead of a wall of 15 cm');
});
test('a new room at the end of a row can be the same as the room beside it', () => {
  const s = src('flow.twins.js'), i = s.indexOf('function twinBeside'), f = new Function(s.slice(i, s.indexOf('Object.assign(Component.prototype', i)) + '\nreturn twinBeside;')(), b = (x, z, w = 6, l = 9.6) => ({ x0: x, z0: z, x1: x + w, z1: z + l });
  const rs = [{ id: 'w4', f: b(0, 0), k: 2, pens: true }, { id: 'w5', f: b(6, 0), k: 2, pens: true }, { id: 'big', f: b(18, 0, 12), k: 2, pens: true }, { id: 'over', f: b(12, -12), k: 0, pens: true }];
  assert.equal(f(b(12, 0), 2, rs), 'w5'); assert.equal(f(b(12, 0, 7), 2, rs), '', 'another size is another room'); assert.equal(f(b(12, 4), 2, rs), '', 'not in line'); assert.equal(f(b(12, 0), 0, rs), '', 'turned the other way');
  assert.equal(f(b(12, 0), 2, rs.map((q) => ({ ...q, pens: false }))), '', 'an empty one is nothing to go by');
  // the same row, turned a quarter each time: the door side goes round, the answer stays
  const turn = (q) => ({ x0: -q.z1, z0: q.x0, x1: -q.z0, z1: q.x1 }); let R = rs.slice(0, 2), N = b(12, 0), k = 2; for (let i = 0; i < 4; i++) { assert.equal(f(N, k, R), 'w5', 'door on side ' + k); R = R.map((q) => ({ ...q, f: turn(q.f), k: (q.k + 1) % 4 })); N = turn(N); k = (k + 1) % 4; }
});
test('a copy never takes the name of a room that is in no section', () => {
  const R = (name, section) => ({ name, section }), d = { rooms: [R('Nursery 1', 'n'), R('Nursery 2', undefined), R('Room 1', 'a'), R('Room 2', 'a'), R('Room 1', 'b')] };
  assert.deepEqual(E.nextRoomNames(d, 'n', d.rooms[0], 2), ['Nursery 3', 'Nursery 4']); assert.deepEqual(E.nextRoomNames(d, undefined, d.rooms[0], 1), ['Nursery 3']);
  assert.deepEqual(E.nextRoomNames(d, 'b', d.rooms[4], 1), ['Room 2'], 'two sections may each have a Room 2');
});
