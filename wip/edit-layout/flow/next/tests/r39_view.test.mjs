// round 39, Farm view: a pig belongs to a pen that stays the same thing, whatever its lane is called and however its pens are counted.
//   node --test tests/r39_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), imp = (f) => import(pathToFileURL(path.join(DIR, f)).href), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const E = await imp('layout.engine.js'), P = await imp('pigs.module.js');
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '\n; return { C: Component.prototype, moved: pensMoved };')(function Component() {}, P);
const ok = (doc, ops) => { const r = E.applyOps(doc, [].concat(ops)); assert.deepEqual(r.problems, []); return r.doc; };
const farm = () => ({ version: 1, name: 'F', types: [{ id: 's', name: 'Stall', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 65, l: 220 }, { id: 't', name: 'Pen', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 100, l: 220 }], zones: [], sections: [],
  rooms: [{ id: 'r', name: 'Room', section: '', at: { x: 0, z: 0 }, lanes: ['A', 'B', 'C', 'D'].map(() => ({ runs: [{ type: 's', n: 4 }, { type: 't', n: 3 }] })) }], paths: [] });
const R = (d) => d.rooms[0], names = (d) => E.rowNames(R(d)), op = (o) => Object.assign({ room: 'r' }, o);
// who lives where, as Farm view finds it: the herd of the first day, then what the lanes remember
const herd = () => { const c = {}; ['A', 'B', 'C', 'D'].forEach((l) => { for (let i = 1; i <= 7; i++) c[l + i] = { kind: 'sow', n: 1, tag: l + i }; }); return c; };
const view = (d) => { const r = R(d), nm = names(d), rows = r.lanes.concat(r.ends || []), c = herd(); V.moved(c, rows.map((l, i) => ({ name: nm[i], from: l.pigsFrom, lane: l.pigsLane }))); const codes = new Set(E.derive(d).room.r.pens.map((p) => p.code)), o = {}; Object.keys(c).forEach((k) => { if (codes.has(k)) o[k] = c[k].tag; }); return o; };
const lanes = (d) => { const o = {}, v = view(d); names(d).forEach((n) => { o[n] = Object.keys(v).filter((k) => k.replace(/\d+$/, '') === n).map((k) => v[k]).join(' '); }); return o; };
const L = (l) => [1, 2, 3, 4, 5, 6, 7].map((i) => l + i).join(' ');

test('a lane that is called otherwise keeps its pigs, also after another one went', () => {
  let d = ok(farm(), op({ op: 'set_lane', lane: 'B', name: 'K' })); assert.deepEqual(lanes(d), { A: L('A'), K: L('B'), C: L('C'), D: L('D') });
  d = ok(d, op({ op: 'remove_lane', lane: 'A' })); assert.deepEqual(lanes(d), { K: L('B'), C: L('C'), D: L('D') }); assert.deepEqual(R(d).pigsGone, ['A']);
  d = ok(d, [op({ op: 'set_lane', lane: 'K', name: 'A' }), op({ op: 'set_lane', lane: 'C', name: 'B' }), op({ op: 'set_lane', lane: 'D', name: 'C' })]); assert.deepEqual(lanes(d), { A: L('B'), B: L('C'), C: L('D') });
});
test('letters changed round, and back: nothing is remembered any more', () => {
  const to = (a, b) => op({ op: 'set_lane', lane: a, name: b }), d0 = farm(); let d = ok(d0, [to('A', 'X'), to('B', 'A'), to('X', 'B')]); assert.deepEqual(lanes(d), { B: L('A'), A: L('B'), C: L('C'), D: L('D') });
  d = ok(d, [to('A', 'X'), to('B', 'A'), to('X', 'B')]); assert.deepEqual(lanes(d), { A: L('A'), B: L('B'), C: L('C'), D: L('D') }); assert.ok(!R(d).lanes.some((l) => l.pigsLane)); assert.equal(R(d).pigsGone, undefined);
});
test('a new lane with the letter of one that is gone is another lane, without its pigs', () => {
  let d = ok(farm(), op({ op: 'remove_lane', lane: 'A' })); d = ok(d, op({ op: 'place_lane', beside: 'B', side: 'left' })); assert.deepEqual(names(d), ['A', 'B', 'C', 'D']);
  d = ok(d, op({ op: 'fill_lane', lane: 'A', like: 'B' })); assert.deepEqual(lanes(d), { A: '', B: L('B'), C: L('C'), D: L('D') });
  // and once more
  d = ok(d, op({ op: 'remove_lane', lane: 'A' })); d = ok(d, [op({ op: 'place_lane', beside: 'B', side: 'left' }), op({ op: 'fill_lane', lane: 'A', like: 'B' })]); assert.equal(lanes(d).A, ''); assert.equal(new Set(R(d).pigsGone).size, R(d).pigsGone.length);
  // a letter nobody had is just a letter
  d = ok(farm(), op({ op: 'place_lane', beside: 'D', side: 'right' })); assert.equal(R(d).lanes[4].pigsLane, undefined);
});
test('a group that is moved, a pen taken out, the main door on the other side: each pig stays in her own pen', () => {
  let d = ok(farm(), op({ op: 'move_run', lane: 'B', run: 1, to: 0 })); assert.equal(lanes(d).B, 'B5 B6 B7 B1 B2 B3 B4');
  d = ok(d, [op({ op: 'set_lane', lane: 'B', name: 'K' }), { op: 'remove', room: 'r', pen: 'K2' }]); assert.equal(lanes(d).K, 'B5 B7 B1 B2 B3 B4');
  const at = (x) => { const o = {}, v = view(x); E.derive(x).room.r.pens.forEach((p) => { o[v[p.code]] = [Math.round(p.u), Math.round(p.v)].join(); }); return o; };
  const g = E.roomGeom(R(d), E.typesMap(d)), a = at(d), b = ok(d, [op({ op: 'add_door', wall: 'back', offset: 200 }), op({ op: 'set_main_door', door: 1 })]); assert.notDeepEqual(E.derive(b).room.r.pens.map((p) => p.code + p.v), E.derive(d).room.r.pens.map((p) => p.code + p.v), 'the pens are counted from there'); assert.ok(g);
  const c = at(b); Object.keys(a).forEach((k) => { const p = a[k].split(',').map(Number), q = c[k].split(',').map(Number); assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 60, k + ' stood at ' + a[k] + ' and is at ' + c[k]); });
});
test('a copy of a room, and a room made like another one, carry nothing of it along', () => {
  let d = ok(farm(), [op({ op: 'set_lane', lane: 'B', name: 'K' }), op({ op: 'remove_lane', lane: 'A' }), { op: 'remove', room: 'r', pen: 'C1' }]); const n = d.rooms.length; d = ok(d, op({ op: 'copy_room' })); const c = d.rooms[n], bare = (r) => !r.pigsGone && !r.lanes.some((l) => l.pigsLane || l.pigsFrom);
  assert.ok(bare(c)); assert.ok(!bare(R(d))); assert.equal(E.insideOf(c), E.insideOf(R(d)), 'they are alike all the same');
  const e = ok(ok(d, op({ op: 'remove_lane', lane: 'K' })), { op: 'like_room', room: 'r', from: c.id }); assert.equal(lanes(e).K, '', 'lane K is a new one'); assert.equal(lanes(ok(d, { op: 'like_room', room: 'r', from: c.id })).K, L('B'), 'and the one that was there keeps its pigs');
});
test('whatever is done to the lanes, no pig is there twice and none of a lane that is gone comes back', () => {
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  for (let k = 0; k < 40; k++) {
    let d = farm(); const gone = new Set();
    for (let s = 0; s < 14; s++) {
      const nm = names(d), i = rnd(nm.length || 1), row = R(d).lanes[i], w = rnd(7), before = lanes(d); let o = null;
      if (w === 0 && nm.length > 1) o = { op: 'remove_lane', lane: i }; else if (w === 1) o = { op: 'set_lane', lane: i, name: 'ABCDEFGK'[rnd(8)] }; else if (w === 2) o = { op: 'place_lane', beside: nm[i], side: rnd(2) ? 'left' : 'right' };
      else if (w === 3 && row.runs.length) o = { op: 'set_run', lane: i, run: rnd(row.runs.length), n: 1 + rnd(6) }; else if (w === 4 && row.runs.length > 1) o = { op: 'move_run', lane: i, run: 0, to: 1 }; else if (w === 5 && !row.runs.length) o = { op: 'fill_lane', lane: i, like: (nm.find((x, j) => R(d).lanes[j].runs.length) || 'none') }; else if (w === 6 && row.runs.length) o = { op: 'remove', pen: nm[i] + 1 };
      if (!o) continue; const q = E.applyOps(d, [op(o)]); if (q.problems.length) continue; d = q.doc; if (o.op === 'remove_lane') before[nm[i]].split(' ').filter(Boolean).forEach((t) => gone.add(t)); if (o.op === 'remove' && names(d).length < nm.length) before[nm[i]].split(' ').filter(Boolean).forEach((t) => gone.add(t));
      const v = Object.values(view(d)); assert.equal(new Set(v).size, v.length, 'one place for each'); v.forEach((t) => assert.ok(!gone.has(t), t + ' went with her lane and is back after ' + JSON.stringify(o)));
      if (['set_lane', 'place_lane', 'move_run'].indexOf(o.op) >= 0) assert.deepEqual(v.slice().sort(), Object.values(before).join(' ').split(' ').filter(Boolean).sort(), 'nobody is lost by ' + JSON.stringify(o));
    }
  }
});
test('what names a sow by her first pen finds her where she stands today, and not at all when her pen is gone', () => {
  const at = (cell) => Object.assign(Object.create(V.C), { IP: { cell: { g2: cell } } });
  let f = at({ B15: { kind: 'sow' }, D40: { kind: 'sow' }, D41: { kind: 'sow' } }); assert.deepEqual(f.pensNow('g2', ['B15', 'D40', 'D41']), ['B15', 'D40', 'D41']); assert.equal(f.rxStraw(' · '), ' · Keep D40 and D41 on straw');
  // lane A is gone and the letters closed up: B is A, D is C, and D40 stands at another number
  f = at({ A15: { kind: 'sow', was: 'B15' }, C39: { kind: 'sow', was: 'D40' }, B15: { kind: 'sow', was: 'C15' } }); assert.deepEqual(f.pensNow('g2', ['B15', 'D40', 'D41']), ['A15', 'C39']); assert.equal(f.penWas('g2', 'C39'), 'D40'); assert.equal(f.penWas('g2', 'C3'), 'C3'); assert.equal(f.rxStraw(''), 'Keep C39 on straw');
  f = at({ A1: { kind: 'sow' } }); assert.equal(f.rxStraw(' · '), '');
});
