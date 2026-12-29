import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js'; import fs from 'node:fs';
// seat_room: rooms change places, or one goes in between two others of a row
const row = (ws, gap, more) => { const d = E.emptyDoc(); let x = 0; d.rooms = ws.map((w, i) => { const r = { id: 'r' + (i + 1), name: 'Room ' + (i + 1), use: 'Gestation', at: { x: x, z: 0 }, base: { w: w, l: 2000 }, outline: [[0, 0], [w, 0], [w, 2000], [0, 2000]], lanes: [] }; x += w + 50 + gap; return r; }).concat(more || []); return d; };
const box = (d, id) => { const r = d.rooms.find((q) => q.id === id), g = E.roomGeom(r, E.typesMap(d)); return [r.at.x, r.at.z, r.at.x + g.fw, r.at.z + g.fl]; }, order = (d) => d.rooms.slice().sort((a, b) => a.at.x - b.at.x).map((r) => r.id).join(' ');
const go = (d, o) => E.applyOps(d, [Object.assign({ op: 'seat_room' }, o)], { mutate: true });
test('in a row two rooms change places: the row keeps its ends, its gaps and its front line', () => {
  const d = row([900, 1200, 700, 900], 150), e0 = box(d, 'r4')[2], r = go(d, { room: 'r3', with: 'r1' }); assert.deepEqual(r.problems, []); assert.equal(order(d), 'r3 r2 r1 r4'); assert.equal(box(d, 'r3')[0], 0); assert.equal(box(d, 'r4')[2], e0);
  const x = ['r3', 'r2', 'r1', 'r4'].map((i) => box(d, i)); x.slice(1).forEach((b, i) => assert.equal(b[0] - x[i][2], 150)); x.forEach((b) => assert.equal(b[3], x[0][3]));
});
test('dropped between two others the ones after it move up, and dropped beside its own neighbour nothing changes', () => {
  const d = row([900, 1200, 700, 900], 0); assert.deepEqual(go(d, { room: 'r1', by: 'r3', after: true }).problems, []); assert.equal(order(d), 'r2 r3 r1 r4'); assert.equal(box(d, 'r2')[0], 0);
  const e = row([900, 1200, 700], 0), j = JSON.stringify(e), r = go(e, { room: 'r2', by: 'r1', after: true }); assert.equal(r.moved.length, 0); assert.equal(JSON.stringify(e), j);
});
test('a room from the other side of a corridor turns round, stands on the front line there, and the row makes way', () => {
  const o = { id: 'x', name: 'X', use: 'Gestation', at: { x: 400, z: 2250 }, rot: 180, base: { w: 1000, l: 1500 }, outline: [[0, 0], [1000, 0], [1000, 1500], [0, 1500]], lanes: [] }, d = row([900, 900, 900], 0, [structuredClone(o)]), r = go(d, { room: 'x', by: 'r1', after: true }); assert.deepEqual(r.problems, []);
  assert.equal(order(d), 'r1 x r2 r3'); assert.equal(box(d, 'x')[3], box(d, 'r1')[3]); assert.equal(d.rooms[3].rot || 0, 0); assert.equal(box(d, 'r2')[0], box(d, 'x')[2]);
  const q = row([900, 900, 900], 0, [structuredClone(o)]), was = box(q, 'x'), s = go(q, { room: 'x', with: 'r2' }); assert.deepEqual(s.problems, []); assert.equal(q.rooms[1].rot, 180); assert.equal(box(q, 'r2')[1], was[1]); assert.equal(box(q, 'x')[3], box(q, 'r1')[3]); assert.ok(box(q, 'r3')[0] >= box(q, 'x')[2]);
});
test('on whole farms no swap leaves rooms standing on each other, and one that does not fit changes nothing', () => {
  const lap = (d) => { const b = d.rooms.filter((r) => r.at).map((r) => box(d, r.id)); let n = 0; b.forEach((p, i) => b.slice(i + 1).forEach((q) => { if (p[0] < q[2] - 1 && p[2] > q[0] + 1 && p[1] < q[3] - 1 && p[3] > q[1] + 1) n++; })); return n; };
  const F = JSON.parse(fs.readFileSync(new URL('../../cases/farms/two-wings.json', import.meta.url))), ids = F.rooms.map((r) => r.id), n0 = lap(F); let ok = 0, no = 0;
  ids.forEach((a, i) => ids.forEach((b, j) => { if (a === b || (i + j) % 3) return; [{ with: b }, { by: b, after: true }, { by: b }].forEach((o) => { const d = structuredClone(F), r = go(d, Object.assign({ room: a }, o)); if (r.problems.length) { no++; assert.deepEqual(d.rooms.map((q) => q.at), F.rooms.map((q) => q.at)); } else { ok++; assert.equal(lap(d), n0, a + JSON.stringify(o)); } }); }));
  console.log('fits', ok, 'does not', no); assert.ok(ok > no);
});
