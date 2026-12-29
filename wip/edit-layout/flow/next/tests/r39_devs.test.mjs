// round 39, devices: a device serves only pens that are there, whichever way pens go.
//   node --test tests/r39_devs.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';

const farm = () => JSON.parse(readFileSync(new URL('./sample_farm.json', import.meta.url), 'utf8')), num = (c) => c.replace(/\d+$/, '');
// what is wrong with what the devices of a layout serve: pens that are not there, no pens at all and nothing remembered, or pens remembered that are there, or were in a lane that is gone
const wrong = (d) => { const D = E.derive(d), out = []; d.rooms.forEach((r) => { const on = new Set(D.room[r.id].pens.concat(D.room[r.id].drawn || []).map((p) => p.code)), nm = E.rowNames(r); (r.devices || []).forEach((x) => { if (!Array.isArray(x.pens)) return; const lost = x.pens.filter((c) => !on.has(c)), old = (x.away || []).filter((c) => on.has(c) || nm.indexOf(num(c)) < 0), bare = !x.pens.length && !(x.away || []).length; if (lost.length || old.length || bare) out.push([r.name, x.id, 'serves', lost.slice(0, 4).join(), 'remembers', old.slice(0, 4).join()].join(' ')); }); }); return out; };
// sensors and fans that stand outside the room they are in, by its walls
const outside = (d) => { const D = E.derive(d); return d.rooms.reduce((a, r) => { const q = D.room[r.id], o = r.outline && r.outline.length ? r.outline : [[0, 0], [q.geom.dW, 0], [q.geom.dW, q.geom.dL], [0, q.geom.dL]], far = (x) => Math.min(...o.map((p, i) => { const b = o[(i + 1) % o.length], w = b[0] - p[0], h = b[1] - p[1], t = Math.max(0, Math.min(1, ((x.u - p[0]) * w + (x.v - p[1]) * h) / (w * w + h * h || 1))); return Math.hypot(p[0] + t * w - x.u, p[1] + t * h - x.v); })); return a.concat(q.devices.filter((x) => x.serves !== 'pens' && !E.inPoly(o, x.u, x.v) && far(x) > 6).map((x) => r.name + ' ' + x.id + ' ' + x.u + ',' + x.v)); }, []); };
const dev = (d, id) => { for (const r of d.rooms) { const x = (r.devices || []).find((q) => q.id === id); if (x) return x; } return null; };

test('no device serves a pen that is not there or stands outside its room, over 400 steps of every kind', () => {
  let S = 7; const rnd = () => { S = (S * 1103515245 + 12345) % 2147483648; return S / 2147483648; }, ri = (n) => Math.floor(rnd() * n), pick = (a) => a[ri(a.length)], done = {};
  for (let run = 0; run < 16; run++) {
    let d = farm(); const T = d.types.map((t) => t.id), back = [];
    for (let s = 0; s < 26; s++) {
      const r = pick(d.rooms), L = (r.lanes || []).length, all = (r.lanes || []).concat(r.ends || []), i = ri(Math.max(1, all.length)), nr = all[i] ? (all[i].runs || []).length : 0, k = ri(Math.max(1, nr)), D = E.derive(d).room[r.id], t = pick(T), n = 1 + ri(28), at = { room: r.id, lane: i };
      const o = pick([
        { op: 'set_run', ...at, run: k, n: n }, { op: 'set_run', ...at, run: k, n: n, front: true }, { op: 'set_run', ...at, run: k, type: t }, { op: 'set_run', ...at, run: k, n: n, swap: true }, { op: 'remove_run', ...at, run: k }, { op: 'remove_lane', room: r.id, lane: ri(Math.max(1, L)) }, { op: 'remove_end_row', room: r.id, end: 0 },
        { op: 'add_lane', room: r.id, runs: [{ type: t, n: n }] }, { op: 'add_end_row', room: r.id, at: pick(['door', 'far']), type: t, n: 1 + ri(5) }, { op: 'add_run', ...at, type: t, n: 1 + ri(5), at: pick([0, 'end']) }, { op: 'split_run', ...at, run: k, at: 1 + ri(5), gap: 100 }, { op: 'split_lane', ...at, after: 1 + ri(8), all: rnd() < 0.3 }, { op: 'move_run', ...at, run: k, to: ri(Math.max(1, nr)) },
        { op: 'fill_lane', ...at, like: ri(Math.max(1, L)), over: true }, { op: 'turn_rows', room: r.id }, { op: 'turn_room', room: r.id, by: 90 }, { op: 'set_lane', ...at, name: pick(['A', 'B', 'C', 'X']) }, { op: 'move_door', room: r.id, door: 0, wall: pick(['front', 'back', 'left', 'right']), offset: ri(900) }, { op: 'remove', room: r.id, pen: D.pens.length ? pick(D.pens).code : 'A1' },
        { op: 'like_room', room: r.id, from: pick(d.rooms).id, push: true }, { op: 'like_room', room: r.id, from: pick(d.rooms).id, devices: false, push: true }, { op: 'like_room', room: r.id, from: pick(d.rooms).id, devices: 'keep', push: true }, { op: 'copy_room', room: r.id }, { op: 'set_lanes', room: r.id, lanes: [{ runs: [{ type: t, n: n }] }] }, { op: 'draw_pen', room: r.id, type: t, polygon: [[100, 100], [400, 100], [400, 400], [100, 400]] },
        { op: 'set_pen', room: r.id, pen: D.pens.length ? pick(D.pens).code : 'A1', type: t }, { op: 'add_device', room: r.id, kind: pick(['water', 'camera', 'heat']), pens: D.pens.slice(0, 1 + ri(40)).map((p) => p.code) }, 'undo'
      ]);
      if (o === 'undo') { if (back.length) d = JSON.parse(back.pop()); } else { back.push(JSON.stringify(d)); if (o.op === 'add_device' && !o.pens.length) continue; if (!E.applyOps(d, [o], { mutate: true }).problems.length) done[o.op] = (done[o.op] || 0) + 1; }
      assert.deepEqual(wrong(d), [], JSON.stringify(o)); assert.deepEqual(outside(d), [], JSON.stringify(o)); if (d.rooms.length > 14) break;
    }
  }
  assert.ok(Object.keys(done).length >= 14, Object.keys(done).join(' '));
});
test('fewer pens typed: the camera of the other pens has none, and has them again when they are back; a lane that is deleted takes what is remembered of it along', () => {
  const d = farm(), g2 = d.rooms.find((r) => r.id === 'g2'), cam = g2.devices.find((x) => x.kind === 'camera' && x.pens.indexOf('A1') < 0), had = cam.pens.slice(), ln = 'ABCD', n0 = ln.split('').map((k) => E.derive(d).room.g2.pens.filter((p) => num(p.code) === k).length), run = (o) => assert.deepEqual(E.applyOps(d, [].concat(o), { mutate: true }).problems, []);
  run([0, 1, 2, 3].map((i) => ({ op: 'set_run', room: 'g2', lane: i, run: 0, n: 4 }))); assert.deepEqual(dev(d, cam.id).pens, []); assert.match(E.derive(d).room.g2.devices.find((x) => x.id === cam.id).where, /^Serves no pens now/); assert.deepEqual(wrong(d), []);
  const e = JSON.parse(JSON.stringify(d)); run({ op: 'set_run', room: 'g2', lane: 0, run: 0, n: n0[0] }); assert.deepEqual(dev(d, cam.id).pens, had.filter((c) => num(c) === 'A'));
  E.applyOps(e, [{ op: 'remove_lane', room: 'g2', lane: 1 }], { mutate: true }); assert.ok(!dev(e, cam.id).away.some((c) => num(c) === 'B')); assert.deepEqual(wrong(e), []);
});
test('lane A of the Sick room deleted: the heat lamps warm the pens of lane B only', () => {
  const d = farm(); E.applyOps(d, [{ op: 'remove_lane', room: 'sick', lane: 0 }], { mutate: true }); assert.deepEqual(dev(d, 'sick-heat').pens, ['B1', 'B2']); assert.deepEqual(dev(d, 'sick-heat').away, undefined);
});
// ----- the marks
const D = new Function('Component', readFileSync(new URL('../flow.devs.js', import.meta.url), 'utf8') + '\nreturn { dvSettle, dvYield };')(class {}), R = (x, y) => ({ l: x - 15, r: x + 15, t: y - 15, b: y + 15 }), over = (a, b) => Math.abs(a.l - b.l) < 22 && Math.abs(a.t - b.t) < 22;
test('a mark without a free place takes the nearest one where it can still be read and clicked, and is not left out', () => {
  const ms = [{ id: 'a', at: [R(0, 0), null, R(30, 0)], n: 2 }, { id: 'b', at: [R(4, 0), R(20, 0), R(33, 0), R(90, 0)], n: 2 }], o = D.dvSettle(ms, {}, false, () => false); assert.deepEqual(o, { a: 0, b: 2 });
  assert.deepEqual(D.dvSettle(ms, o, false, () => false, true), o); assert.deepEqual(D.dvSettle(ms, o, true, () => false), o); assert.equal(D.dvSettle(ms, {}, false, () => true).b, -1);
});
test('six marks of one wall that a panel covers half of: none lies on another, none under the panel', () => {
  const panel = (r) => r.r > 100, ms = [0, 1, 2, 3, 4, 5].map((i) => { const x = i * 24, at = [R(x, 0), R(x - 20, 0), R(x + 20, 0)], n = at.length; [36, 72].forEach((y) => [0, -36, 36, -72].forEach((s) => at.push(R(x + s, y)))); return { id: 'f' + i, at: at, n: n }; });
  const o = D.dvSettle(ms, {}, false, panel), put = ms.map((m) => m.at[o[m.id]]); assert.ok(put.every(Boolean), JSON.stringify(o)); put.forEach((p, i) => { assert.ok(p.r - 4 <= 100); put.forEach((q, k) => { if (k > i) assert.ok(!over(p, q), i + ' on ' + k); }); });
});
test('a dot lies on two marks: the one with the fewest places chooses first', () => {
  const now = (r) => r.l < 16 && r.r > -16, ms = [{ id: 'a', at: [R(0, 0), R(95, 0), R(-95, 0)], n: 1 }, { id: 'b', at: [R(6, 0), R(95, 4)], n: 1 }]; assert.deepEqual(D.dvYield(ms, { a: 0, b: 0 }, {}, false, now), { a: 2, b: 1 });
});
// ----- the names
test('two of a kind in one room have a number, one alone has none, in every room', () => {
  const d = farm(), dv = E.derive(d); d.rooms.forEach((r) => { const by = {}; dv.room[r.id].devices.forEach((x) => { (by[x.kind] = by[x.kind] || []).push(x.name); }); Object.keys(by).forEach((k) => { const full = E.DEVICE_KINDS.find((q) => q.id === k).name; assert.deepEqual(by[k], by[k].length === 1 ? [full] : by[k].map((_, i) => full + ' ' + (i + 1))); }); });
  assert.ok(E.DEVICE_KINDS.every((k) => k.short === undefined)); const g = d.rooms[0]; E.applyOps(d, [1, 2].map(() => ({ op: 'add_device', room: g.id, kind: 'scale', at: 'floor', u: 100, v: 100 })), { mutate: true }); const n = E.derive(d).room[g.id].devices.filter((x) => x.kind === 'scale').map((x) => x.name); if (n.length === 2) assert.deepEqual(n, ['Scale 1', 'Scale 2']);
});
test('lanes are listed by letter, whatever order they were made in', () => {
  assert.deepEqual(['D', 'AA', 'B', 'Z', 'A', 'AB'].sort(E.byLetter), ['A', 'B', 'D', 'Z', 'AA', 'AB']); assert.equal(E.penRanges(['AA1', 'D1', 'D2', 'A3', 'B1']), 'A3, B1, D1–D2, AA1');
});
test('a sensor that hangs where a lane was: it comes into the smaller room, and is at its old place when the room is as large again', () => {
  const d = farm(), at = (x) => { const D = E.derive(x).room.fr1, q = D.devices.find((k) => k.kind === 'temp'); return { u: q.u, v: q.v, W: D.geom.dW, L: D.geom.dL }; }, a = at(d); d.rooms.find((r) => r.id === 'fr1').devices.find((x) => x.kind === 'temp').u = 800; const b = at(d); assert.equal(b.u, 800); assert.equal(b.v, a.v);
  const s = JSON.parse(JSON.stringify(d)); E.applyOps(s, [{ op: 'remove_lane', room: 'fr1', lane: 1 }], { mutate: true }); const c = at(s); assert.ok(c.W < 800 && c.u === c.W - 30 && c.v === a.v, JSON.stringify(c)); E.applyOps(s, [{ op: 'add_lane', room: 'fr1', runs: [{ type: 'crate', n: 26 }] }], { mutate: true }); assert.equal(at(s).u, 800);
});
