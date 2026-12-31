// the ways between rooms: flow.net.js alone, on farms drawn by hand
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const farmNet = new Function(fs.readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn farmNet;')();
const row = (n, x, z, w, l, side, gap = 0) => Array.from({ length: n }, (_, i) => { const x0 = x + i * (w + gap), r = { id: side + x + '/' + z + '-' + i, x0, z0: z, x1: x0 + w, z1: z + l }; return { r, d: { id: r.id, room: r.id, x: x0 + w / 2, z: side === 'front' ? r.z1 : r.z0, nx: 0, nz: side === 'front' ? 1 : -1 } }; });
const farm = (...rows) => { const a = rows.flat(); return { rooms: a.map((q) => q.r), doors: a.map((q) => q.d), roads: [{ x0: -10, x1: 80, z: 60 }] }; };
const inside = (net, rooms) => net.some((p) => p.pts.slice(1).some((b, i) => { const a = p.pts[i]; return rooms.some((r) => Math.min(a.x, b.x) < r.x1 - 0.02 && Math.max(a.x, b.x) > r.x0 + 0.02 && Math.min(a.z, b.z) < r.z1 - 0.02 && Math.max(a.z, b.z) > r.z0 + 0.02); }));
const dist = (p, q) => { let m = 1e9; for (let i = 0; i < q.pts.length - 1; i++) { const a = q.pts[i], b = q.pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)); m = Math.min(m, Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz)); } return m; };
const reached = (net, d) => net.some((p) => dist(d, p) <= p.w / 2 + 0.25);
// (two ways that cross are joined too: these ways run along x or along z)
const cross = (p, q) => p.pts.slice(1).some((b, i) => q.pts.slice(1).some((d, j) => { const a = p.pts[i], c = q.pts[j], o = (k) => Math.min(Math.max(a[k], b[k]), Math.max(c[k], d[k])) - Math.max(Math.min(a[k], b[k]), Math.min(c[k], d[k])); return o('x') >= -0.01 && o('z') >= -0.01; }));
const joined = (net) => { const seen = new Set([0]), st = [0]; while (st.length) { const i = st.pop(); net.forEach((q, j) => { if (seen.has(j)) return; const p = net[i]; if (cross(p, q) || p.pts.some((a) => dist(a, q) <= q.w / 2 + 0.1) || q.pts.some((a) => dist(a, p) <= p.w / 2 + 0.1)) { seen.add(j); st.push(j); } }); } return seen.size === net.length; };
const good = (f, net) => { assert.ok(!inside(net, f.rooms), 'no way runs through a room'); f.doors.forEach((d) => assert.ok(reached(net, d), 'door ' + d.id + ' is reached')); assert.ok(joined(net), 'all in one piece'); };
[0.7, 1.2, 1.8, 2.4, 3, 4].forEach((g) => test('a central corridor of ' + g + ' m: one way, wall to wall, end to end', () => {
  const f = farm(row(5, 0, 0, 7.6, 14, 'front', 0.4), row(5, 0, 14 + g, 7.6, 14, 'back', 0.4)), net = farmNet(f), c = net.filter((p) => p.corridor);
  good(f, net); assert.equal(c.length, 1); assert.ok(Math.abs(c[0].w - g) < 0.02); assert.equal(c[0].pts.length, 2); assert.ok(Math.abs(c[0].pts[1].x - c[0].pts[0].x) > 39); assert.ok(net.length <= 3, 'the corridor and the way out, not one per door: ' + net.length);
}));
test('rows of unlike rooms still give one straight corridor', () => { const f = farm(row(5, 0, 0, 7.6, 14, 'front', 0.2), row(3, 0.5, 16.4, 12, 18, 'back', 0.3)), net = farmNet(f); good(f, net); assert.equal(net.filter((p) => p.corridor).length, 1); assert.ok(net.length <= 3); });
test('one row of rooms: a way in front of them that every door joins', () => { const f = farm(row(6, 0, 0, 8, 14, 'front', 1)), net = farmNet(f); good(f, net); assert.equal(net.filter((p) => p.corridor).length, 0); assert.ok(net.length <= 8); });
test('two wings on one corridor either side of an entrance', () => { const f = farm(row(3, 0, 0, 8, 14, 'front'), row(3, 0, 16.4, 8, 14, 'back'), row(3, 30, 0, 8, 14, 'front'), row(3, 30, 16.4, 8, 14, 'back')), net = farmNet(f); good(f, net); assert.ok(net.length <= 6, String(net.length)); });
test('forty rooms are quick', () => { const f = farm(row(10, 0, 0, 7, 12, 'front'), row(10, 0, 14.4, 7, 12, 'back'), row(10, 0, 30, 7, 12, 'front'), row(10, 0, 44.4, 7, 12, 'back')); f.roads[0].z = 70; const t = Date.now(), net = farmNet(f); good(f, net); assert.ok(Date.now() - t < 700, (Date.now() - t) + ' ms'); });
test('a yard between two wings is crossed, not paved: no door opens on it', () => {
  const f = farm(row(3, 0, 0, 8, 14, 'front'), row(3, 0, 16, 8, 14, 'back'), row(2, 28, 0, 6, 14, 'front'), row(2, 28, 16, 6, 14, 'back')), net = farmNet(f), c = net.filter((p) => p.corridor); good(f, net);
  assert.ok(c.every((p) => Math.abs(p.pts[0].z - p.pts[1].z) < 0.01), 'both corridors run the same way'); assert.ok(c.length >= 1 && c.length <= 2);
});
test('no road yet: the corridor alone, without a stub for the first door', () => { const f = farm(row(4, 0, 0, 8, 14, 'front'), row(4, 0, 16.4, 8, 14, 'back')); f.roads = []; const net = farmNet(f); good(f, net); assert.equal(net.length, 1); assert.equal(net[0].w, 2.4); });
test('doors close to the road: a way of their own in front of them and one way out, nothing along the road', () => { const f = farm(row(6, 0, 0, 8, 30, 'front', 1)); f.roads = [{ x0: -10, x1: 80, z: 34 }]; const net = farmNet(f); good(f, net); assert.equal(net.filter((p) => p.pts.some((q) => Math.abs(q.z - 34) < 0.01)).length, 1); assert.ok(!net.some((p) => p.pts.slice(1).some((b, i) => Math.abs(b.z - 34) < 0.01 && Math.abs(p.pts[i].z - 34) < 0.01))); });
test('a passage between two rooms of a row is used, wall to wall, instead of going round the row', () => {
  const f = farm(row(8, 0, 0, 6.6, 18.8, 'back'), row(8, 54.16, 0, 6.6, 18.8, 'back').map((q) => { q.r.id += 'b'; q.d.id += 'b'; q.d.room = q.r.id; return q; }), row(1, 0, 40, 107, 18, 'back').map((q) => { q.r.id += 'g'; q.d.id += 'g'; q.d.room = q.r.id; q.d.x = 50; return q; })), net = farmNet(f), p = net.filter((q) => q.passage);
  good(f, net); assert.equal(p.length, 1); assert.ok(Math.abs(p[0].w - 1.36) < 0.03, 'w ' + p[0].w); assert.ok(Math.abs(p[0].pts[0].x - 53.48) < 0.05);
});
// ----- round 16: whole farms -----
const barn = (id, x0, z0, x1, z1, side, at, free) => ({ r: { id, x0, z0, x1, z1 }, d: Object.assign({ id, room: id, x: side === 'left' ? x0 : side === 'right' ? x1 : at, z: side === 'front' ? z1 : side === 'back' ? z0 : at, nx: side === 'left' ? -1 : side === 'right' ? 1 : 0, nz: side === 'front' ? 1 : side === 'back' ? -1 : 0 }, free ? { free } : {}) });
const long = (p) => p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - p.pts[i].x, b.z - p.pts[i].z), 0);
test('two barns 4 m apart: a passage from door to door, the ground between them is not paved', () => {
  const f = farm([barn('a', 0, 0, 41, 9, 'front', 20)], [barn('b', 0, 13.1, 41, 22, 'back', 20.6)]); f.roads = []; const net = farmNet(f); good(f, net);
  assert.equal(net.filter((p) => p.corridor).length, 0); assert.ok(net.every((p) => p.w === 1.2)); assert.ok(net.reduce((n, p) => n + long(p), 0) < 7);
});
test('a hall 4.4 m wide with rooms along both sides is one corridor, wall to wall', () => { const f = farm(row(4, 0, 0, 7, 14, 'front'), row(3, 0, 18.4, 9, 14, 'back')); f.roads = []; const net = farmNet(f), c = net.filter((p) => p.corridor); good(f, net); assert.equal(c.length, 1); assert.equal(c[0].w, 4.4); });
test('a row of barns across a yard from a corridor: one way along their fronts and one link, not a link per door', () => {
  const f = farm(row(4, 0, 0, 14, 20, 'front'), row(8, 0, 27, 7, 12, 'back')), net = farmNet(f), across = net.filter((p) => p.pts.slice(1).some((b, i) => Math.abs(b.x - p.pts[i].x) < 0.02 && Math.min(b.z, p.pts[i].z) < 21.5 && Math.max(b.z, p.pts[i].z) > 25.5)); good(f, net);
  assert.equal(across.length, 1, 'links over the yard: ' + across.length); assert.ok(net.some((p) => p.pts.slice(1).some((b, i) => Math.abs(b.z - 20.62) < 0.05 && Math.abs(p.pts[i].z - 20.62) < 0.05 && Math.abs(b.x - p.pts[i].x) > 35)), 'one way along the fronts');
});
test('a barn door nobody placed goes where the straight way meets the wall; a placed one stays', () => {
  const block = [row(8, 0, 0, 6, 16, 'back'), row(8, 49.4, 0, 6, 16, 'back').map((q) => { q.r.id += 'b'; q.d.id += 'b'; q.d.room = q.r.id; return q; })], f = farm(...block, [barn('sows', -8, 36, 106, 52, 'back', 104, [-7, 105])]); f.roads = []; const net = farmNet(f), m = net.moved.find((q) => q.id === 'sows');
  assert.ok(m && Math.abs(m.x - 48.7) < 0.1, 'the door comes to the passage between the blocks: ' + JSON.stringify(m)); f.doors.find((d) => d.id === 'sows').x = m.x; good(f, net);
  const g = farm(...block, [barn('sows', -8, 36, 106, 52, 'back', 104)]); g.roads = []; const n2 = farmNet(g); good(g, n2); assert.equal(n2.moved.length, 0);
});
test('rooms in a row keep their doors where they are, all alike', () => { const f = farm(row(6, 0, 0, 8, 14, 'front')); f.doors.forEach((d, i) => { d.free = [i * 8 + 1, i * 8 + 7]; }); const net = farmNet(f); good(f, net); assert.equal(net.moved.length, 0); });
test('working out the ways changes nothing it was given', () => { const f = farm([barn('a', 0, 0, 30, 9, 'front', 2, [1, 29])], [barn('b', 0, 20, 30, 30, 'back', 28, [1, 29])]), was = JSON.stringify(f); farmNet(f); assert.equal(JSON.stringify(f), was); });
test('two rows that look at each other but stand further along share one straight corridor', () => {
  const rooms = [], doors = []; for (let i = 0; i < 5; i++) { rooms.push({ id: 'f' + i, x0: 41.2, z0: -26 + i * 9.5, x1: 62.5, z1: -16.5 + i * 9.5 }); doors.push({ id: 'f' + i, room: 'f' + i, x: 41.15, z: -25 + i * 9.5, nx: -1, nz: 0 }); }
  for (let i = 0; i < 3; i++) { rooms.push({ id: 'n' + i, x0: 30.8, z0: 30 + i * 6.5, x1: 38.8, z1: 36.5 + i * 6.5 }); doors.push({ id: 'n' + i, room: 'n' + i, x: 38.85, z: 33 + i * 6.5, nx: 1, nz: 0 }); }
  const ps = farmNet({ rooms, doors, roads: [{ x0: 0, x1: 70, z: 59 }] }), up = ps.filter((p) => Math.abs(p.pts[0].x - p.pts[p.pts.length - 1].x) < 0.05 && p.w > 2.3);
  assert.equal(up.length, 1); assert.ok(up[0].pts.every((q) => Math.abs(q.x - 40) < 0.05), JSON.stringify(up[0].pts)); assert.ok(ps.length <= 2, ps.length + ' ways: the corridor and the way to the road');
});
test('a door that stands right against the next room has no way out there: no stub is laid into that room', () => {
  const big = barn('a', 0, 0, 26, 12, 'front', 20), small = barn('b', 0, 12, 12, 14.7, 'back', 6), row3 = barn('c', 14, 16, 26, 22, 'back', 20); small.d.z = 11.95; // (as the page gives it: 5 cm out from its wall)
  const f = farm([big], [small], [row3]), net = farmNet(f); assert.ok(!inside(net, f.rooms), 'no way runs through a room'); assert.ok(reached(net, big.d) && reached(net, row3.d)); assert.ok(joined(net), 'all in one piece');
});

// ----- rooms with several doors, ways that are there already, lines drawn by hand put straight -----
const TIDY = new Function(fs.readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn farmTidy;')();
const D = (room, k, x, z, nx, nz, more) => Object.assign({ id: room + ':' + k, room, main: k === 0, x, z, nx, nz }, more || {}), total = (net) => net.reduce((n, p) => n + p.pts.slice(1).reduce((m, b, i) => m + Math.hypot(b.x - p.pts[i].x, b.z - p.pts[i].z), 0), 0);
const atWay = (net, d) => net.some((p) => p.pts.slice(1).some((b, i) => { const a = p.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((d.x - a.x) * dx + (d.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(d.x - a.x - dx * t, d.z - a.z - dz * t) <= p.w / 2 + 0.45; }));
const hall = () => { const top = row(5, 0, 0, 8, 14, 'front'), low = row(5, 0, 15.6, 8, 14, 'back'); return { rooms: top.concat(low).map((q) => q.r), doors: top.concat(low).map((q) => Object.assign(q.d, { main: true })) }; };
test('an office at the end of a corridor, with a way out on its far side: no way round the building', () => {
  const f = hall(); f.rooms.push({ id: 'office', x0: 40, z0: 11, x1: 46, z1: 19 }); f.doors.push(D('office', 0, 40, 14.8, -1, 0), D('office', 1, 46, 14.8, 1, 0));
  const net = farmNet(f); assert.ok(atWay(net, f.doors[10]), 'its door on the corridor'); assert.ok(total(net) < 45, 'no loop: ' + total(net));
});
test('a store beside the office with a door outside only: no way out by the office and in again', () => {
  const f = hall(); f.rooms.push({ id: 'office', x0: 40, z0: 11, x1: 46, z1: 19 }, { id: 'boiler', x0: 40, z0: 19, x1: 46, z1: 22 }); f.doors.push(D('office', 0, 40, 14.8, -1, 0), D('office', 1, 46, 14.8, 1, 0), D('boiler', 0, 46, 20.5, 1, 0));
  const net = farmNet(f); assert.ok(total(net) < 45, String(total(net))); assert.ok(!atWay(net, f.doors[12]));
});
test('a door the farmer says leads outside gets no way; a room with no other door gets one', () => {
  const f = hall(); f.doors.push(D(f.rooms[0].id, 1, 4, 0, 0, -1, { out: true })); const a = farmNet(f); assert.ok(!atWay(a, f.doors[10])); assert.ok(total(a) < 45);
  const g = hall(); g.rooms.push({ id: 'store', x0: 50, z0: 12, x1: 56, z1: 18 }); g.doors.push(D('store', 0, 50, 15, -1, 0, { out: true })); assert.ok(atWay(farmNet(g), g.doors[10]));
});
test('rooms joined by a doorway are reached by one of them', () => {
  const f = hall(); f.rooms.push({ id: 'in', x0: 40, z0: 11, x1: 46, z1: 19 }, { id: 'behind', x0: 46, z0: 11, x1: 52, z1: 19 }); f.doors.push(D('in', 0, 40, 14.8, -1, 0), D('behind', 0, 49, 19, 0, 1)); f.links = [['in', 'behind']];
  const net = farmNet(f); assert.ok(total(net) < 45, String(total(net))); assert.ok(!atWay(net, f.doors[11]));
});
test('a corridor drawn by hand is not laid a second time, and the rest joins it', () => {
  const f = hall(); f.have = [{ pts: [{ x: 0, z: 14.8 }, { x: 40, z: 14.8 }], w: 1.6 }]; assert.deepEqual(farmNet(f).length, 0, 'every door is on it');
  f.rooms.push({ id: 'store', x0: 50, z0: 12, x1: 56, z1: 18 }); f.doors.push(D('store', 0, 50, 14.8, -1, 0)); const net = farmNet(f); assert.ok(atWay(net, f.doors[10])); assert.ok(total(net) < 12, 'only the last stretch: ' + total(net));
});
test('a slanting way drawn by hand joins what stands at its ends', () => {
  const a = { id: 'a', x0: 0, z0: 0, x1: 8, z1: 8 }, b = { id: 'b', x0: 40, z0: 20, x1: 48, z1: 28 }, f = { rooms: [a, b], doors: [D('a', 0, 8, 4, 1, 0), D('b', 0, 40, 24, -1, 0)], have: [{ pts: [{ x: 8.9, z: 4 }, { x: 39.1, z: 24 }], w: 3 }] };
  assert.ok(total(farmNet(f)) < 3, String(total(farmNet(f))));
});
test('a door a few metres from a slanting road goes straight to it, not to its end', () => {
  const shed = { id: 'a', x0: 0, z0: 40, x1: 20, z1: 48 }, house = { id: 'b', x0: 0, z0: 70, x1: 20, z1: 78 }, f = { rooms: [shed, house], doors: [D('a', 0, 20, 44, 1, 0), D('b', 0, 20, 74, 1, 0)], have: [{ pts: [{ x: 26, z: 0 }, { x: 34, z: 160 }], w: 3.5 }] }, net = farmNet(f);
  assert.ok(atWay(net, f.doors[0]) && atWay(net, f.doors[1]), JSON.stringify(net)); assert.ok(total(net) < 22, String(total(net))); assert.ok(net.every((p) => p.pts.every((q) => q.z > 40 && q.z < 80)), JSON.stringify(net));
});
test('a line drawn by hand is put straight: a slight slant, a small step, a room it runs under', () => {
  const p = (...q) => q.map(([x, z, hold]) => ({ x, z, hold })), T = (q, w, rooms) => TIDY(q, w, rooms || []).map((v) => [Math.round(v.x * 100) / 100, Math.round(v.z * 100) / 100]);
  assert.deepEqual(T(p([0, 0], [20, 0.7]), 1.2), [[0, 0], [20, 0]]); assert.deepEqual(T(p([0, 0], [20, 0.7, true]), 1.2), [[0, 0.7], [20, 0.7]]);
  assert.deepEqual(T(p([0, 0], [20, 6]), 1.2), [[0, 0], [20, 6]], 'a real slant stays'); assert.deepEqual(T(p([0, 0, true], [20, 0.7, true]), 1.2), [[0, 0], [20, 0.7]], 'two ends that are held stay');
  assert.deepEqual(T(p([0, 0], [10, 0], [10, 0.4], [20, 0.4]), 1.2), [[0, 0], [20, 0]]);
  assert.deepEqual(TIDY([{ x: 0, z: 0, hold: true, door: true }, { x: 2, z: 0 }, { x: 2, z: 0.4 }, { x: 20, z: 0.4, hold: true }], 1.2, []), [{ x: 0, z: 0.4 }, { x: 20, z: 0.4 }], 'an end at a door steps aside');
  assert.deepEqual(T(p([0, 0.3], [20, 0.3]), 1.2, [{ x0: 2, z0: -10, x1: 18, z1: 0 }]), [[0, 0.6], [20, 0.6]], 'along the wall, not under it');
  assert.deepEqual(T(p([0, 0.75], [20, 0.75]), 2.4, [{ x0: 2, z0: -10, x1: 18, z1: 0 }, { x0: 2, z0: 1.5, x1: 18, z1: 12 }]), [[0, 0.75], [20, 0.75]], 'rooms on both sides: it stays in the middle');
});
const KEEP = new Function(fs.readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn farmKeep;')();
test('a suggested way stays when another is drawn beside it, and goes when the drawn one joins the same places or leaves it hanging', () => {
  const L = (w, ...a) => ({ w: w, pts: a.map((q) => ({ x: q[0], z: q[1] })) }), hall = L(1.2, [0, 0], [30, 0]), lane = L(1.2, [30, 0], [30, 20]), doors = [{ room: 'dock', x: 30, z: 20.1 }, { room: 'a', x: 0, z: -0.7 }];
  const road = L(4, [33, 40], [33, 5]); // passes the dock, does not come to the hall
  assert.deepEqual(KEEP([hall, lane], [road], doors, []), [hall, lane]);
  assert.deepEqual(KEEP([hall, lane], [L(1.2, [20, 0], [20, 20], [30, 20])], doors, []), [L(1.2, [0, 0], [20, 0])], 'drawn from the same hall to the same door: the lane goes, and the hall ends where the new way turns off');
  assert.deepEqual(KEEP([lane], [road], doors, []), [], 'its other end hangs');
});
test('an end at the corner of the room it runs along does not hang; the part under a drawn way is cut off', () => {
  const L = (w, ...a) => ({ w: w, pts: a.map((q) => ({ x: q[0], z: q[1] })) }), rooms = [0, 10, 20].map((x) => ({ x0: x, x1: x + 10, z0: -12, z1: 0 })), doors = rooms.map((r, i) => ({ room: 'r' + i, x: r.x0 + 5, z: 0.05 })), front = L(1.2, [0, 0.62], [30, 0.62]);
  assert.deepEqual(KEEP([front], [], doors, [], rooms), [front]);
  const left = KEEP([front], [L(1.2, [0, 0.7], [12, 0.7], [12, 20])], doors, [], rooms); assert.equal(left.length, 1); assert.ok(left[0].pts[0].x > 11 && left[0].pts[0].x < 13.5 && left[0].pts[1].x === 30, JSON.stringify(left));
});
test('the walkway along a row of rooms ends where the way turns off to somewhere else', () => {
  const f = farm(row(5, 0, 0, 8, 14, 'front', 0.2)); f.rooms.push({ id: 'g', x0: 60, z0: 40, x1: 70, z1: 50 }); f.doors.push({ id: 'g', room: 'g', main: true, x: 59.95, z: 45, nx: -1, nz: 0 });
  const net = farmNet(f), a = net.find((p) => p.pts.some((q) => Math.abs(q.x - 4) < 0.1) || p.pts.some((q) => q.x < 5)); assert.ok(a && a.pts.every((q) => Math.abs(q.z - a.pts[0].z) < 0.1), JSON.stringify(net.map((p) => p.pts)));
});
test('the walkway along a row runs from one end of the row to the other', () => {
  const f = farm(row(6, 0, 0, 8, 14, 'front', 1)); f.roads = [{ x0: -10, x1: 80, z: 40 }]; const net = farmNet(f); good(f, net);
  const p = net.find((q) => q.pts.some((a, i) => q.pts[i + 1] && Math.abs(a.z - q.pts[i + 1].z) < 0.02 && Math.abs(a.x - q.pts[i + 1].x) > 30)), xs = p.pts.map((q) => q.x);
  assert.ok(Math.min(...xs) < 0.1 && Math.max(...xs) > 47.9, JSON.stringify(p.pts));
});
const REST = new Function(fs.readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn { farmOnce, farmReach, farmNet, farmTidy };')();
test('a step of less than a metre between two doors goes, a bigger one stays', () => {
  const ways = (by) => [{ pts: [{ x: 0, z: 0 }, { x: 0, z: 4 }, { x: by, z: 4 }, { x: by, z: 9 }], w: 1.2 }], doors = (by) => [{ x: 0, z: 0, nx: 0, nz: 1, w: 1.6, room: 'a' }, { x: by, z: 9, nx: 0, nz: -1, w: 1.6, room: 'b' }];
  const a = ways(0.6); REST.farmNet.unkink(a, [], doors(0.6)); assert.equal(a[0].pts.length, 2, JSON.stringify(a)); assert.ok(a[0].pts[0].x === a[0].pts[1].x);
  const b = ways(1.4); REST.farmNet.unkink(b, [], doors(1.4)); assert.equal(b[0].pts.length, 4);
});
test('no way lies inside another one', () => {
  const drawn = [{ pts: [{ x: 0, z: 0 }, { x: 30, z: 0 }], w: 2 }], twice = { pts: [{ x: 2, z: 0.2 }, { x: 20, z: 0.2 }], w: 1.2 }, own = { pts: [{ x: 5, z: 0 }, { x: 5, z: 9 }], w: 1.2 };
  assert.deepEqual(REST.farmOnce([twice, own], drawn, [{ x: 5, z: 9 }]).map((p) => p === own), [true]);
  const hall = (a, b) => ({ pts: [{ x: a, z: 0 }, { x: b, z: 0 }], w: 3.1 }), halls = [hall(0, 40), hall(1, 40), hall(0, 42), hall(0, 40)]; assert.deepEqual(REST.farmOnce(halls, [], []).map((p) => p === halls[2]), [true], 'the longest of the same ones stays');
});
test('a drawn way that stops just short of another one runs on to it', () => {
  const road = [{ pts: [{ x: 10, z: -20 }, { x: 10, z: 20 }], w: 4 }], end = (x, hold) => REST.farmReach([{ x: 0, z: 0, hold: true }, { x, z: 0, hold }], road)[1].x;
  assert.equal(end(7.5), 10); assert.equal(end(6), 6, 'two metres short is meant'); assert.equal(end(7.5, true), 7.5, 'held on a door'); assert.equal(end(9), 9, 'already on it');
});
test('what is reached by a way that is there needs nothing more; two loose pieces with doors on them are joined', () => {
  const f = farm(row(4, 0, 0, 8, 14, 'front')); f.roads = []; const way = (x0, x1, z) => ({ pts: [{ x: x0, z }, { x: x1, z }], w: 1.2 });
  f.have = [way(0, 32, 14.62)]; assert.deepEqual(farmNet(f).length, 0);
  f.rooms.push({ id: 'far', x0: 60, z0: 0, x1: 70, z1: 14 }); f.doors.push(D('far', 0, 65, 14.05, 0, 1)); f.have.push(way(60, 70, 14.62));
  const net = farmNet(f); assert.equal(net.length, 1, JSON.stringify(net)); const xs = net[0].pts.map((p) => p.x); assert.ok(Math.min(...xs) <= 32.7 && Math.max(...xs) >= 59.3, JSON.stringify(net));
});
test('a corridor that is there is not laid again, also where the two rows stand further along', () => {
  const f = farm(row(3, 0, 0, 8, 14, 'front'), row(3, 30, 16.4, 8, 14, 'back')); f.roads = []; const a = farmNet(f), c = a.find((p) => p.corridor); assert.ok(c); f.have = a.map((p) => ({ pts: p.pts, w: p.w })); assert.equal(farmNet(f).length, 0);
});
// the lines a way covers along x at about this z, joined: the longest run
const along = (net, z, t = 0.6) => { const S = net.flatMap((p) => p.pts.slice(1).map((b, i) => [p.pts[i], b])).filter(([a, b]) => Math.abs(a.z - b.z) < 0.02 && Math.abs(a.z - z) <= t).map(([a, b]) => [Math.min(a.x, b.x), Math.max(a.x, b.x)]).sort((a, b) => a[0] - b[0]); let best = [0, 0], cur = null; S.forEach((s) => { if (cur && s[0] <= cur[1] + 0.8) cur[1] = Math.max(cur[1], s[1]); else cur = s.slice(); if (cur[1] - cur[0] > best[1] - best[0]) best = cur.slice(); }); return best; };
test('the way along a building goes on to the last door of its face, also when two rooms have several doors each', () => {
  const f = farm(row(1, 0, 0, 10, 36, 'front').concat(row(1, 10, 0, 10, 36, 'front'))); f.roads = []; f.rooms.forEach((r) => { f.doors.push(D(r.id, 1, r.x0 + 1, r.z1 + 0.05, 0, 1), D(r.id, 2, r.x1 - 1, r.z1 + 0.05, 0, 1)); });
  const net = farmNet(f), a = along(net, 36.62); good(f, net); assert.ok(a[0] <= 1.7 && a[1] >= 18.3, JSON.stringify(a));
});
test('a row that other rooms of the same wall stand between is one row', () => {
  const f = farm(row(2, 0, 0, 8, 14, 'front').concat(row(2, 26, 0, 8, 14, 'front'))); f.rooms.push({ id: 'plain', x0: 16, z0: 0, x1: 26, z1: 14 }); f.roads = [];
  const net = farmNet(f), a = along(net, 14.62); good(f, net); assert.ok(a[0] <= 4.7 && a[1] >= 37.3, JSON.stringify(a)); assert.equal(net.filter((p) => total([p]) > 1).length, 1, JSON.stringify(net));
});
test('a passage with doors on it is laid also when its rooms are reached another way', () => {
  const R = (id, x0, z0, x1, z1) => ({ id, x0, z0, x1, z1 }), f = { roads: [], rooms: [R('up', 0, 0, 9, 16), R('low', 0, 17, 9, 33)].concat([0, 1, 2, 3].map((i) => R('g' + i, 10.6, i * 8, 18, i * 8 + 8))) };
  f.doors = [D('up', 0, 9.05, 8, 1, 0), D('low', 0, 9.05, 25, 1, 0), D('up', 1, 3, 16.05, 0, 1), D('low', 1, 3, 16.95, 0, -1)].concat([0, 1, 2, 3].map((i) => D('g' + i, 0, 10.55, i * 8 + 4, -1, 0)));
  const net = farmNet(f); good(f, net); const a = along(net, 16.5); assert.ok(a[1] - a[0] > 4, JSON.stringify(net));
});
test('a corridor goes on where one of its rows stands a step further out', () => {
  const f = farm(row(3, 0, 0, 8, 14, 'front').concat(row(3, 0, 16.2, 8, 14, 'back'), row(2, 24, 0.7, 10, 14, 'front').map((q) => { q.r.id += 'n'; q.d.id = q.d.room = q.r.id; return q; }), row(2, 24, 16.2, 10, 14, 'back').map((q) => { q.r.id += 'm'; q.d.id = q.d.room = q.r.id; return q; }))); f.roads = [];
  const net = farmNet(f), a = along(net, 15.2, 0.5); good(f, net); assert.ok(a[0] <= 4.2 && a[1] >= 38.8, JSON.stringify(net));
});
test('a way drawn along a face is the way of that row: none is laid beside it', () => {
  const f = farm(row(1, 0, 0, 10, 36, 'front').concat(row(1, 10, 0, 10, 36, 'front'))); f.roads = []; f.rooms.forEach((r) => { f.doors.push(D(r.id, 1, r.x0 + 1, r.z1 + 0.05, 0, 1), D(r.id, 2, r.x1 - 1, r.z1 + 0.05, 0, 1)); });
  f.rooms.push({ id: 'far', x0: 24, z0: 30, x1: 30, z1: 36 }); f.doors.push(D('far', 0, 27, 36.05, 0, 1)); f.have = [{ pts: [{ x: 0, z: 37.1 }, { x: 19, z: 37.1 }], w: 1.5 }];
  const net = farmNet(f); assert.ok(net.length > 0); assert.ok(net.every((p) => p.pts.slice(1).every((b, i) => { const a = p.pts[i]; return Math.abs(a.z - b.z) > 0.02 || Math.min(Math.max(a.x, b.x), 19) - Math.max(Math.min(a.x, b.x), 0) < 1; })), JSON.stringify(net));
});
test('a way drawn from door to door along a wall lies in front of that wall, not half under the rooms', () => {
  const rooms = [{ x0: 0, x1: 10, z0: 0, z1: 36.5 }, { x0: 10, x1: 20, z0: 0, z1: 36.5 }], end = (x, door) => ({ x, z: 36.55, hold: true, door });
  assert.deepEqual(REST.farmTidy([end(1, true), end(19, true)], 1.2, rooms).map((p) => +p.z.toFixed(2)), [37.1, 37.1]);
  assert.deepEqual(REST.farmTidy([{ x: -5, z: 36.2, hold: true, door: true }, { x: 19, z: 36.2 }], 1.2, rooms).map((p) => +p.z.toFixed(2)), [36.2, 36.2], 'a door in a wall across the way keeps it');
});
test('a corridor drawn along one row: the row across the passage has its own corridor, joined once, and no door goes straight over it', () => {
  // (two rows with a service alley and a corridor side by side between them; a room at the left end narrows the alley)
  const f = farm(row(8, 0, 0, 6.5, 14, 'front').concat(row(8, 0, 17.1, 6.5, 9, 'back'))); f.roads = [];
  f.rooms.push({ id: 'left', x0: -30, x1: -0.5, z0: 0, z1: 14 }, { id: 'low', x0: -30, x1: -0.5, z0: 15.7, z1: 26 }); f.doors.push(D('left', 0, -15, 14.05, 0, 1), D('low', 0, -15, 15.65, 0, -1));
  f.have = [{ pts: [{ x: 0, z: 16.4 }, { x: 52, z: 16.4 }], w: 1.4 }];
  const net = farmNet(f), over = net.filter((p) => p.pts.slice(1).some((b, i) => { const a = p.pts[i]; return Math.abs(a.x - b.x) < 0.02 && Math.abs(a.z - b.z) > 1; }));
  assert.ok(over.length <= 1, JSON.stringify(net)); f.doors.filter((d) => d.z < 15).forEach((d) => assert.ok(reached(net.concat(f.have), d), d.id + JSON.stringify(net)));
});
test('a door anywhere along a gap narrower than a way: the way in is as narrow as the gap from its mouth on, however short the step (a door 1.4 m in got a way on both walls)', () => {
  const on = (net, rooms) => net.flatMap((p) => p.pts.slice(1).flatMap((b, i) => { const a = p.pts[i], v = Math.abs(a.x - b.x) < 0.01, w = p.w / 2, x0 = Math.min(a.x, b.x) - (v ? w : 0), x1 = Math.max(a.x, b.x) + (v ? w : 0), z0 = Math.min(a.z, b.z) - (v ? 0 : w), z1 = Math.max(a.z, b.z) + (v ? 0 : w); return rooms.filter((r) => Math.min(x1, r.x1) - Math.max(x0, r.x0) > 0.06 && Math.min(z1, r.z1) - Math.max(z0, r.z0) > 0.06).map((r) => r.id + ' ' + p.w); }));
  for (const gap of [0.7, 0.8, 1]) for (let z = -3.9; z < 4.5; z += 0.1) {
    const f = { rooms: [{ id: 'long', x0: -5, x1: 3.5, z0: -12, z1: 12.5 }, { id: 'short', x0: 3.5 + gap, x1: 11.8, z0: -4.5, z1: 5 }], doors: [{ id: 'l', room: 'long', x: -0.75, z: -12.05, nx: 0, nz: -1 }, { id: 's', room: 'short', x: 3.45 + gap, z, nx: -1, nz: 0 }], roads: [] }, net = farmNet(f); good(f, net); assert.deepEqual(on(net, f.rooms), [], 'gap ' + gap + ', door at ' + z.toFixed(1) + ' ' + JSON.stringify(net));
  }
});
