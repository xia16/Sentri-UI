// round 34, second pass, Farm view: the pigs of a lane that loses pens, what is set by hand on a device, and the search in a group pen.
//   node --test tests/r34b_viewer.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), imp = (f) => import(pathToFileURL(path.join(DIR, f)).href), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const E = await imp('layout.engine.js'), P = await imp('pigs.module.js');
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '\n' + read('view.devs.js') + '; return { C: Component.prototype, read: vdRead, moved: pensMoved, renamed: pensRenamed };')(function Component() {}, P);
const ok = (doc, ops) => { const r = E.applyOps(doc, [].concat(ops)); assert.deepEqual(r.problems, []); return r.doc; };
const farm = (runs) => ok({ farm: { name: 'T' }, types: [], zones: [], sections: [], rooms: [] }, [{ op: 'add_pen_type', id: 's', name: 'Stall', uses: ['Gestation'], per: 1, w: 65, l: 230 }, { op: 'add_pen_type', id: 't', name: 'Other', uses: ['Gestation'], per: 1, w: 90, l: 230 }, { op: 'add_pen_type', id: 'store', name: 'Store', uses: ['Gestation'], per: 1, w: 65, l: 230, space: true }, { op: 'add_zone', id: 'z', name: 'Z' }, { op: 'add_room', id: 'r', zone: 'z', name: 'R', lanes: [{ runs: runs }, { runs: [{ type: 's', n: 3 }] }] }]);
const lane = (d) => d.rooms[0].lanes[0], from = (d) => lane(d).pigsFrom, op = (o) => Object.assign({ room: 'r', lane: 0 }, o);

test('a lane remembers the first numbers of its pens only when pens go before others', () => {
  const d = farm([{ type: 's', n: 3 }, { type: 't', n: 2 }]);
  assert.equal(from(ok(d, op({ op: 'set_run', run: 1, n: 1 }))), undefined, 'the last pen: no other pen gets another number');
  assert.deepEqual(from(ok(d, op({ op: 'remove_run', run: 0 }))), [4, 5]);
  assert.deepEqual(from(ok(d, op({ op: 'set_run', run: 0, n: 2 }))), [1, 2, 4, 5], 'a group gets shorter at its end');
  assert.deepEqual(from(ok(d, op({ op: 'set_run', run: 0, n: 2, front: true }))), [2, 3, 4, 5], 'or from the front');
  assert.deepEqual(from(ok(d, op({ op: 'set_run', run: 0, n: 2, at: 1 }))), [1, 3, 4, 5], 'or by one pen out of it');
  assert.deepEqual(from(ok(d, { op: 'remove', room: 'r', pen: 'A2' })), [1, 3, 4, 5]);
  assert.deepEqual(from(ok(d, op({ op: 'split_run', run: 0, at: 0, type: 'store' }))), [2, 3, 4, 5], 'a store in the place of a pen');
  assert.equal(from(ok(d, op({ op: 'split_run', run: 0, at: 1, type: 't' }))), undefined, 'another type is no other number');
  assert.equal(ok(d, op({ op: 'remove_run', run: 0 })).rooms[0].lanes[1].pigsFrom, undefined, 'the other lane has nothing to remember');
});
test('pens that come back hold their pigs again, new ones between others hold none', () => {
  const d = farm([{ type: 's', n: 3 }, { type: 't', n: 2 }]), short = ok(d, [op({ op: 'set_run', run: 0, n: 2 }), op({ op: 'set_run', run: 0, n: 1 })]); assert.deepEqual(from(short), [1, 4, 5]);
  assert.equal(from(ok(short, op({ op: 'set_run', run: 0, n: 3 }))), undefined, 'pulled back in the same drag');
  assert.deepEqual(from(ok(d, op({ op: 'set_run', run: 0, n: 5 }))), [1, 2, 3, 0, 0, 4, 5]);
  assert.deepEqual(from(ok(d, op({ op: 'add_run', type: 't', n: 1, at: 0 }))), [0, 1, 2, 3, 4, 5]);
  assert.equal(from(ok(d, op({ op: 'add_run', type: 't', n: 2 }))), undefined, 'at the end nothing moves');
  const front = ok(d, op({ op: 'set_run', run: 0, n: 1, front: true })); assert.equal(from(ok(front, op({ op: 'set_run', run: 0, n: 3, front: true }))), undefined);
});
test('two rooms with the same pens are alike, whatever was taken out before', () => {
  const d = farm([{ type: 's', n: 3 }]), a = d.rooms[0], b = ok(ok(farm([{ type: 's', n: 4 }]), { op: 'remove', room: 'r', pen: 'A1' }), []).rooms[0]; assert.ok(b.lanes[0].pigsFrom); assert.equal(E.insideOf(Object.assign({}, a, { at: b.at })), E.insideOf(b));
});
test('a room made like another one starts afresh, and put back it remembers again', () => {
  const d = ok(ok(farm([{ type: 's', n: 3 }]), [{ op: 'copy_room', room: 'r' }]), { op: 'remove', room: 'r', pen: 'A1' }), was = d.rooms[0], id = d.rooms[1].id; assert.deepEqual(was.lanes[0].pigsFrom, [2, 3]);
  const like = ok(d, { op: 'like_room', room: 'r', from: id }); assert.equal(like.rooms[0].lanes[0].pigsFrom, undefined);
  assert.deepEqual(ok(like, { op: 'room_back', room: 'r', was: was }).rooms[0].lanes[0].pigsFrom, [2, 3]);
});
test('the pigs follow the pens, and stay the same animals', () => {
  const sow = (n) => ({ kind: 'sow', tag: 'T' + n }), cell = { note: 'x', A1: sow(1), A2: sow(2), A3: sow(3), A4: sow(4), B1: sow(9) };
  assert.equal(V.moved(cell, [{ name: 'A', from: [1, 3, 0, 4] }, { name: 'B' }]), true); assert.deepEqual(['A1', 'A2', 'A3', 'A4', 'B1'].map((c) => cell[c] && cell[c].tag), ['T1', 'T3', undefined, 'T4', 'T9']);
  assert.equal(cell.A2.was, 'A3', 'her facts are made from her first pen'); assert.equal(cell.A1.was, undefined); assert.equal(cell.note, 'x'); assert.equal(V.moved(cell, [{ name: 'A' }]), false);
  // a lane that has another letter as well
  const c2 = { A1: sow(1), A2: sow(2) }; V.renamed(c2, ['N1']); V.moved(c2, [{ name: 'N', from: [2] }]); assert.equal(c2.N1.tag, 'T2'); assert.equal(c2.N1.was, 'A2'); assert.equal(c2.N2, undefined);
});
test('a room somebody built, whose pigs are made up: they follow their pens as well', () => {
  const who = (d) => { const c = Object.assign(Object.create(V.C), { E: E, M: () => d, Dv: () => E.derive(d), hs: (t) => { let h = 7; for (const x of t) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h; } }), plan = c.pkPlan({ cell: { r: {} }, room: { r: {} } }, false); return (k) => (plan.cell.r[k] || {}).tag; };
  const d = farm([{ type: 's', n: 6 }]), a = who(d), b = who(ok(d, { op: 'remove', room: 'r', pen: 'A2' })); assert.ok(a('A5')); assert.deepEqual([1, 2, 3, 4, 5].map((i) => b('A' + i)), [1, 3, 4, 5, 6].map((i) => a('A' + i))); assert.equal(b('B1'), a('B1'));
});
test('what is set by hand on a device is what its tile says', () => {
  const r = (d, cells) => V.read(Object.assign({ id: 'd', pens: [] }, d), cells || {}, 'r').text, pens = ['A1', 'A2', 'B1'], cells = { A1: { kind: 'sick' }, A2: { kind: 'dry' } };
  assert.equal(r({ kind: 'fan' }), '60 %'); assert.equal(r({ kind: 'fan', set: { fan: 30, mode: 'manual' } }), '30 %'); assert.equal(r({ kind: 'fan', set: { fan: 0, mode: 'manual' } }), '0 %'); assert.equal(r({ kind: 'fan', set: { fan: 30, mode: 'auto' } }), 'Auto');
  assert.equal(r({ kind: 'floor' }), 'Ran 10:00'); assert.equal(r({ kind: 'floor', set: { ran: true } }), 'Running');
  assert.equal(r({ kind: 'heat', pens }, cells), '1 of 3 on'); assert.equal(r({ kind: 'heat', pens, set: { pens: { A1: 0 } } }, cells), '0 of 3 on'); assert.equal(r({ kind: 'heat', pens, set: { pens: { B1: 50 } } }, cells), '2 of 3 on');
  assert.equal(V.read({ id: 'd', kind: 'heat', pens, set: { pens: { B1: 50 } } }, cells, 'r').most, 0, 'one at 75 %, one at 50 %: no speed holds for most'); assert.equal(V.read({ id: 'd', kind: 'heat', pens }, cells, 'r').most, 75);
});
test('the search in a group pen waits while the number can still be another sow', () => {
  const got = [], find = (ids, t) => { got.length = 0; V.C.gpFind.call({ gpS: () => ({ pigs: ids.map((id) => ({ p: { id: id } })), people: ids.map((id) => ({ id: id })) }), gpPickNo: V.C.gpPickNo, gpPick: (k) => got.push(ids[k]) }, t); return got.join(); }, ids = ['201430', '204308', '208269'];
  assert.equal(find(ids, '430'), '', '201430 or the one whose tag says 4308'); assert.equal(find(ids, '4308'), '204308'); assert.equal(find(ids, '1430'), '201430'); assert.equal(find(ids, '826'), '208269'); assert.equal(find(ids, '208269'), '208269');
});
