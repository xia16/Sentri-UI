// round 42, yard: what a turn of a room pushes away and brings back
//   node --test tests/r42_yard.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const page = src('ActLayout3JS.dc.html'), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a > 0 && b > a, from); return page.slice(a, b); };
const farm = () => { const s = new Function('return new (class {' + cut('  farmData(kind) {', '  // a lane is a row of runs; each run is a pen type and a count') + '})()')(); s.E = E; return s.farmData('farm'); };
const by = (d, n) => d.rooms.find((r) => r.name === n), hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const lie = (d) => { const Z = E.derive(d).zone, o = []; d.zones.forEach((z, i) => d.zones.slice(i + 1).forEach((q) => { if (hit(Z[z.id].hull, Z[q.id].hull)) o.push(z.name + ' on ' + q.name); })); return o.join(); };

test('F33: a room turned half round, or by quarters, never brings a zone back onto the ground of its own zone', () => {
  const d = farm(), r = by(d, 'Farrowing Room 4'), q = by(d, 'Quarantine 1'), z0 = q.at.z; run(d, { op: 'add_run', room: r.id, lane: 0, type: r.lanes[0].runs[0].type, n: 20, push: true }); const z1 = q.at.z; assert.ok(z1 < z0 - 1000, 'Isolation Zone moved over'); assert.equal(lie(d), '');
  const a = JSON.stringify(d); run(d, { op: 'turn_room', room: r.id, by: 180 }); assert.equal(q.at.z, z1); assert.equal(lie(d), ''); run(d, { op: 'turn_room', room: r.id, by: 180 }); assert.equal(JSON.stringify(d), a);
  for (const b of [90, 90, 270, 90]) { run(d, { op: 'turn_room', room: r.id, by: b }); assert.equal(lie(d), '', 'by ' + b); }
});
test('a turn that makes the ground of a zone larger moves the zone beside it, and says so', () => {
  const d = farm(), g = by(d, 'Gestation 3'), res = [0, 1, 2, 3].map(() => { const x = run(d, { op: 'turn_room', room: g.id, by: 90 }); assert.equal(lie(d), ''); return x.changes.join(); }); assert.ok(res.some((t) => /moved over to make room/.test(t)), res.join(' | '));
});
test('what a room pushed away and what else grew since: nothing comes back onto a room or a ground', () => {
  let s = 5; const R = (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return Math.floor(s / 65536) % n; };
  for (let i = 0; i < 60; i++) { const d = farm(), fav = d.rooms[R(d.rooms.length)].id, said = [];
    for (let k = 0; k < 6; k++) { const id = R(3) ? fav : d.rooms[R(d.rooms.length)].id, r = d.rooms.find((x) => x.id === id), w = R(4), op = w < 2 || !r.lanes.length || !r.lanes[0].runs.length ? { op: 'turn_room', room: id, by: [90, 180, 270][R(3)] } : w === 2 ? { op: 'add_run', room: id, lane: R(r.lanes.length), type: r.lanes[0].runs[0].type, n: [1, 5, 20][R(3)], push: true } : { op: 'remove_lane', room: id, lane: 0, push: true };
      const x = E.applyOps(d, [op], { mutate: true }); said.push(r.name + ' ' + op.op + ' ' + (op.by || op.n || '') + ': ' + x.changes.concat(x.problems).join('; ')); assert.equal(lie(d), '', said.join('\n')); } }
});

test('Delete corner fills an L that is cut in deep, and still takes away a small part that stands out', () => {
  const L = (W, H, w, h) => [[0, 0], [W, 0], [W, H - h], [W - w, H - h], [W - w, H], [0, H]], box = (p) => [0, 1].map((k) => Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k]))).join();
  for (const [w, h] of [[700, 1600], [600, 1400], [500, 1000], [300, 600], [800, 1700]]) for (const i of [2, 3, 4]) assert.equal(box(E.dropCorner(L(1000, 2000, w, h), i)), '1000,2000', w + ' x ' + h + ', corner ' + i);
  for (const i of [2, 3]) assert.equal(box(E.dropCorner(L(1300, 2000, 300, 1500), i)), '1000,2000', 'a part 3 m deep and 5 m long goes, corner ' + i);
});

test('a row by the door is deleted: lanes that were dragged away from it stay where they are, others go back to the door', () => {
  for (const [to, stays] of [[0, false], [120, false], [600, true], [1500, true]]) {
    const d = farm(), r = by(d, 'Farrowing Room 2'), v = () => E.roomGeom(r, Object.fromEntries(d.types.map((t) => [t.id, t]))).lanes.map((l) => E.roomGeom(r, Object.fromEntries(d.types.map((t) => [t.id, t]))).v0 + (l.voff || 0)).join(), at0 = v(), type = r.lanes[0].runs[0].type;
    run(d, { op: 'place_lane', room: r.id, end: 'door', name: 'Z' }); run(d, { op: 'add_run', room: r.id, lane: r.lanes.length, type: type, n: 2 }); const at1 = v(); assert.notEqual(at1, at0);
    if (to) [0, 1].forEach((k) => run(d, { op: 'set_walkway', room: r.id, lane: k, side: 'front', to: to })); const at2 = v();
    run(d, { op: 'remove_end_row', room: r.id, end: 0 }); assert.equal(v(), stays ? at2 : at0, 'taken to ' + to + ' cm');
  }
});
