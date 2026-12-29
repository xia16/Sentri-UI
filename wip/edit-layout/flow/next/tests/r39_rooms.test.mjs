// round 39, rooms: what a room keeps when its walls get a size, what is said about rooms that move over, which rooms are alike, names, and steps in a drag.
//   node --test tests/r39_rooms.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../layout.engine.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), copy = (x) => JSON.parse(JSON.stringify(x)), farm = (f) => { const j = JSON.parse(read(f)); return j.doc || j; };
const { C } = new Function('Component', 'OVH', read('flow.ui.js') + '\nreturn { C: Component.prototype };')(class {}, { K: {} });
const T = new Function('Component', read('flow.twins.js') + '\nreturn { see: twinSee, like: twinLike, ask: twinAsk };')(class {});
// the page around the document d, with room r open, as far as flRaw needs it
const page = (d, r) => Object.assign(Object.create(C), { M: () => d, E, tmap: () => E.typesMap(d), ui: () => ({ roomId: r && r.id, view: 'room' }), roomById: (id) => d.rooms.find((x) => x.id === id), bump() {}, flShare() {} });
const FARMS = ['tests/sample_farm.json'].concat(fs.readdirSync(path.join(DIR, 'farms')).filter((f) => /\.json$/.test(f) && !/ops/.test(f)).map((f) => 'farms/' + f));

test('C15, D38: a wall that goes out moves no pen sideways in its lane, and no lane to another wall: every room of every farm, each wall, 10 cm to 2 m', () => {
  let n = 0; const bad = [];
  FARMS.forEach((f) => { const d0 = farm(f), D0 = E.derive(d0).room; d0.rooms.forEach((r0) => { if (!r0.at || !D0[r0.id] || !D0[r0.id].pens.length) return; const g0 = E.roomGeom(r0, E.typesMap(d0)), odd = Math.round((r0.rot || 0) / 90) % 2 !== 0;
    [10, 50, 200].forEach((by) => ['w0', 'w1', 'l0', 'l1'].forEach((k) => {
      const d = copy(d0), r = d.rooms.find((q) => q.id === r0.id), me = page(d, r), s = me.flSize(r), w = k[0] === 'w';
      if (me.flRaw({ op: 'set_room_size', room: r.id, w: s.W + (w ? by : 0), l: s.L + (w ? 0 : by), side: (w !== odd ? 'x' : 'z') + k[1], clear: true, push: true }).problems.length) return; n++;
      const g = E.roomGeom(r, E.typesMap(d)), go = {}; E.derive(d).room[r.id].pens.forEach((p) => { const q = D0[r.id].pens.find((x) => x.code === p.code); if (q) (go[p.lane] = go[p.lane] || []).push(p.u - q.u); });
      const pens = Object.values(go).some((l) => Math.max(...l) - Math.min(...l) > 15), lanes = g0.lanes.some((l, i) => { const m = g.lanes[i].x0 - l.x0; return m < -15 || m > (w ? by : 0) + 15; });
      if (pens || lanes) bad.push(f + ' ' + r.name + ' ' + k + ' ' + by + (pens ? ' pens' : ' lanes'));
    })); }); });
  assert.ok(n > 300, n + ' changes'); assert.deepEqual(bad, []);
});
test('C12: rooms are alike by their pens and their size; the question names what is given', () => {
  const p = [{ code: 'A1', type: 't', u: 10, v: 10, su: 5, sv: 5 }], see = (W, o) => T.see({ outline: o, devices: [] }, { pens: p, geom: { W, L: 4000 } });
  assert.ok(T.like(see(900), see(900))); assert.ok(!T.like(see(900), see(1100)), 'the same pens in a wider room'); assert.ok(!T.like(see(900), see(900, [[0, 0], [900, 0], [900, 3000], [700, 4000], [0, 4000]])), 'a corner cut off');
  const q = (a) => T.ask(Object.assign({ xs: [] }, a), 'Room 2 and 3', 'Room 1', (k) => k);
  assert.equal(q({ pens: false, size: true }), 'Give Room 2 and 3 the size of Room 1 too?'); assert.equal(q({ size: true }), 'Give Room 2 and 3 the pens and size of Room 1 too?'); assert.equal(q({}), 'Give Room 2 and 3 the pens of Room 1 too?'); assert.equal(q({ pens: false }), 'Give Room 2 and 3 the devices of Room 1 too?');
});
test('D3: "moved over to make room" is only said when a room stands elsewhere', () => {
  const swap = (ops) => { const d = farm('tests/sample_farm.json'), r = d.rooms.find((x) => x.name === 'Sick room'), at = () => JSON.stringify(d.rooms.map((x) => x.at)), a = at(), res = page(d, r).flRaw(ops(r.id)); return { moved: at() !== a, said: res.changes.some((c) => /moved over to make room$/.test(c)), ok: !res.problems.length }; };
  const wide = (n) => (id) => [{ op: 'set_run', room: id, lane: 0, run: 0, n: n }], a = swap(wide(6)), b = swap((id) => wide(6)(id).concat([{ op: 'set_run', room: id, lane: 0, run: 0, n: 2 }]));
  assert.deepEqual(a, { moved: true, said: true, ok: true }); assert.deepEqual(b, { moved: false, said: false, ok: true });
});
test('C40: a room put back whose name another room has by now keeps the one it has', () => {
  const d = farm('tests/sample_farm.json'), r = d.rooms.find((x) => x.name === 'Gestation 1'), was = copy(r), q = d.rooms.find((x) => x.name === 'Gestation 2'); r.name = 'Barn'; q.name = 'gestation 1';
  const res = E.applyOps(d, [{ op: 'room_back', room: r.id, was: was }], { mutate: true }); assert.deepEqual(res.problems, []); assert.equal(d.rooms.find((x) => x.id === r.id).name, 'Barn');
});
test('C7, C8: pens past a cut-off corner: the walls give way in whole steps of 10 cm', () => {
  const d = farm('tests/sample_farm.json'), r = d.rooms.find((x) => x.name === 'Gestation 1'), me = page(d, r), { W, L } = me.flSize(r), out = () => me.flPast(E.derive(d).room[r.id]);
  assert.deepEqual(me.flRaw({ op: 'set_outline', room: r.id, outline: [[0, 0], [W, 0], [W, L - 700], [W - 450, L - 700], [W - 450, L], [0, L]], clear: true, push: true }).problems, []); me.flRaw(E.roomGeom(r, E.typesMap(d)).lanes.map((l) => ({ op: 'set_walkway', room: r.id, lane: l.i, side: 'front', to: 3000 }))); assert.ok(out() > 0);
  assert.deepEqual(E.applyOps(d, [{ op: 'fit_room', room: r.id, push: true }], { mutate: true }).problems, []); assert.equal(out(), 0); const z = me.flSize(r); assert.deepEqual([(z.W - W) % 10, (z.L - L) % 10], [0, 0], z.W + ' x ' + z.L);
});
test('L3: a drag keeps its step until the hand is a third of a step past the edge', () => {
  const s = (v, w, st) => C.stepAt(v, w, st); assert.equal(s(14.9, 10, 10), 10); assert.equal(s(16, 10, 10), 10); assert.equal(s(18.5, 10, 10), 20); assert.equal(s(14, 20, 10), 20); assert.equal(s(11.5, 20, 10), 10); assert.equal(s(47, 10, 10), 50); assert.equal(s(1.6, 1, 1), 1); assert.equal(s(7, null, 10), 10);
  let w = 100, n = 0; for (let k = 0; k < 40; k++) { const v = s(105 + (k % 2 ? 2 : -2), w, 10); if (v !== w) n++; w = v; } assert.equal(n, 0);
});
