import test from 'node:test'; import assert from 'node:assert/strict';
const E = await import(new URL('../layout.engine.js', import.meta.url));
const T = [{ id: 'gest', name: 'Stall', w: 65, l: 210, uses: ['gest'], perPen: { gest: 1 } }], room = (id, x, z, zone) => ({ id, name: id, section: '', zone: zone || '', at: { x, z }, rot: 0, lanes: [{ name: 'A', runs: [{ type: 'gest', n: 10 }] }] });
const doc = (zones, rooms) => ({ schema: 'layout/1', types: T, sections: [], zones, rooms }), hull = (d, id) => E.derive(d).zone[id].hull, wh = (h) => [Math.round(h.x1 - h.x0), Math.round(h.z1 - h.z0)];
test('a zone is as large as it was drawn, also once a room stands on it; without a size it lies close round its rooms as before', () => {
  const d = E.applyOps(doc([], []), [{ op: 'add_zone', id: 'z', name: 'Z', at: { x: 0, z: 0 }, size: { w: 4000, h: 2500 } }]).doc; assert.deepEqual(wh(hull(d, 'z')), [4000, 2500]);
  d.rooms.push(room('r', -300, -300, 'z')); assert.deepEqual(wh(hull(d, 'z')), [4000, 2500]);
  d.rooms.push(room('q', 1900, -300, 'z')); assert.ok(wh(hull(d, 'z'))[0] > 4000, 'a room over its edge makes it larger');
  const old = doc([{ id: 'z', name: 'Z', at: { x: 0, z: 0 } }], [room('r', -300, -300, 'z')]); assert.ok(wh(hull(old, 'z'))[0] < 1500);
});
test('one edge of a zone is pulled: only that edge moves, it stops 3 m from the rooms and does not go into another zone', () => {
  const d = doc([{ id: 'z', name: 'Z', at: { x: 0, z: 0 }, size: { w: 4000, h: 2500 } }, { id: 'y', name: 'Y', at: { x: 5000, z: 0 }, size: { w: 2000, h: 2000 } }], [room('r', -300, -300, 'z')]), h0 = hull(d, 'z');
  const a = E.applyOps(d, [{ op: 'set_zone_edge', zone: 'z', side: 'x0', at: -3000 }]); assert.deepEqual(a.problems, []); const h = hull(a.doc, 'z'); assert.equal(h.x0, -3000); ['x1', 'z0', 'z1'].forEach((k) => assert.equal(h[k], h0[k]));
  const b = E.applyOps(d, [{ op: 'set_zone_edge', zone: 'z', side: 'x1', at: -1500 }]), f = E.derive(d).room.r.fp; assert.deepEqual(b.problems, []); if (f) assert.ok(hull(b.doc, 'z').x1 >= f.x1 + 299);
  const c = E.applyOps(d, [{ op: 'set_zone_edge', zone: 'z', side: 'x1', at: 4500 }]); assert.equal(c.problems.length, 1); assert.match(c.problems[0], /Y is in the way/); assert.deepEqual(hull(c.doc, 'z'), h0);
});
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../flow.seat.js', import.meta.url), 'utf8'), nextSpot = new Function(src.slice(src.indexOf('function nextSpot'), src.indexOf('Object.assign(Component.prototype')) + '; return nextSpot;')();
test('the next room goes to the end of a row: as large as its neighbour, door in line, with the space the row has between its rooms', () => {
  const row = [0, 1, 2].map((i) => ({ id: 'f' + i, f: { x0: i * 12, x1: i * 12 + 10, z0: 0, z1: 20 }, k: 0 })), yes = () => true, no = () => false, all = row.map((q) => q.f);
  const a = nextSpot(row, all, [], yes, no, no); assert.deepEqual([a.x0, a.x1, a.z0, a.z1, a.by, a.k], [36, 46, 0, 20, 'f2', 0]);
  const e = []; nextSpot(row, all, [], yes, no, no, e); assert.ok(e.length >= 2 && e.some((q) => q.x0 === 36) && e.some((q) => q.x1 === -2) && e.every((q) => !all.some((r) => q.x0 < r.x1 && q.x1 > r.x0 && q.z0 < r.z1 && q.z1 > r.z0)), 'both ends of the row, none on a room');
  const b = nextSpot(row, all.concat({ x0: 38, x1: 60, z0: 0, z1: 20 }), [], yes, no, no); assert.deepEqual([b.x0, b.x1], [-12, -2]);
  const c = nextSpot(row, all, [[40, 10]], yes, no, no); assert.equal(c.x1, -2, 'not on a way');
  const d = nextSpot(row.concat({ id: 'n', f: { x0: 0, x1: 6, z0: 23, z1: 32 }, k: 2 }), all.concat({ x0: 0, x1: 6, z0: 23, z1: 32 }), [], yes, no, (q, k) => k === 2); assert.deepEqual([d.x0, d.x1, d.z0, d.z1, d.k], [6, 12, 23, 32, 2], 'where a corridor runs past its door');
  assert.equal(nextSpot([row[0]], [{ x0: -99, x1: 99, z0: -9, z1: 99 }], [], yes, no, no), null);
});
test('what the question about the other rooms says: what will happen, and in which rooms', () => {
  const T = new Function('Component', readFileSync(new URL('../flow.twins.js', import.meta.url), 'utf8') + '\nreturn { twinAsk, twinYes };')(class {}), n = (k) => ({ camera: 'Camera', heat: 'Heat lamps' }[k]);
  assert.equal(T.twinAsk({}, 'Room 2, 3 and 4', 'Room 1', n), 'Give Room 2, 3 and 4 the pens of Room 1 too?'); assert.equal(T.twinYes({}, true), 'Change it');
  assert.equal(T.twinAsk({ add: [{ kind: 'camera' }] }, 'Room 2', 'Room 1', n), 'Add the camera in Room 2 too?'); assert.equal(T.twinYes({ add: [{ kind: 'camera' }] }, true), 'Add it there too');
  assert.equal(T.twinAsk({ pens: false, xs: [{ dev: true }] }, 'Room 2', 'Room 1', n), 'Give Room 2 the devices of Room 1 too?');
  assert.equal(T.twinAsk({ make: true, xs: [{ dev: 'keep' }] }, 'Room 2 and 3', 'Room 1', n), 'Give Room 2 and 3 the pens and devices of Room 1 too?'); assert.equal(T.twinYes({ make: true }, false), 'Change them');
});
test('like_room with devices: keep: what hangs in the room and the other room does not have at all stays, for the pens that are still there', () => {
  const d = doc([], [room('r', 0, 0), room('q', 3000, 0)]); d.rooms[0].devices = [{ id: 'h', kind: 'heat', pens: ['A9', 'A10'] }, { id: 'c', kind: 'camera', pens: ['A1'] }]; d.rooms[1].devices = [{ id: 'k', kind: 'camera', pens: ['A1', 'A2'] }]; d.rooms[1].lanes[0].runs[0].n = 9;
  const a = E.applyOps(d, [{ op: 'like_room', room: 'r', from: 'q', devices: 'keep' }]); assert.deepEqual(a.problems, []); const r = a.doc.rooms[0]; assert.deepEqual(r.devices.map((x) => [x.kind, x.pens.join()]), [['camera', 'A1,A2'], ['heat', 'A9']]);
  assert.deepEqual(E.applyOps(d, [{ op: 'like_room', room: 'r', from: 'q' }]).doc.rooms[0].devices.map((x) => x.kind), ['camera']);
});
test('the mark of a device stands on its own pens, and a second one on the same pens steps along them', () => {
  const D = new Function('Component', readFileSync(new URL('../flow.devs.js', import.meta.url), 'utf8') + '\nreturn { dvSeats, dvCount };')(class {}), ps = []; ['A', 'B'].forEach((l, k) => { for (let i = 0; i < 26; i++) ps.push({ code: l + (i + 1), lane: k, u: k * 500 + 200, v: 200 + i * 180 }); });
  const c = (l, a, b) => ps.filter((p) => p.code[0] === l && +p.code.slice(1) >= a && +p.code.slice(1) <= b).map((p) => p.code), s = D.dvSeats([{ id: 'w', pens: c('A', 1, 26) }, { id: 'c1', pens: c('A', 1, 4) }, { id: 'c2', pens: c('A', 12, 15) }, { id: 'all', pens: c('A', 1, 26).concat(c('B', 1, 26)) }], ps);
  assert.deepEqual(s.c1, { u: 200, v: 470 }); assert.deepEqual(s.w, { u: 200, v: 2450 }, 'the water line was there first and keeps its place'); assert.ok(Math.abs(s.w.v - s.c2.v) >= 260 && s.c2.v >= 2180 && s.c2.v <= 2720, 'the camera steps along its own four pens'); assert.equal(s.all, undefined, 'on two lanes it stands between them, as before');
  { const t = D.dvSeats([{ id: 'w', pens: c('A', 1, 26) }, { id: 'one', pens: c('A', 13, 13) }], ps); assert.equal(t.one.v, 2360, 'no place left on its own pen: then the one with many pens moves'); assert.ok(Math.abs(t.w.v - 2360) >= 260); }
  assert.equal(D.dvCount(ps.slice(0, 4)), 'A1–A4 · 4 pens'); assert.equal(D.dvCount(ps.slice(2, 3)), 'A3 · 1 pen');
});
