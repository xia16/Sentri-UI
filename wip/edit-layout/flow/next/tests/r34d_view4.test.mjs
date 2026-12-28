// round 34, third pass, view4: what a new letter for a lane changes in the readings (nothing), which heat lamps are off, what a scale says, and the names and counts of a batch.
//   node --test tests/r34d_view4.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '\n' + read('view.devs.js') + '; return { C: Component.prototype, read: vdRead, renamed: pensRenamed, lamp: vdLamp };')(function Component() {}, P);
const run = (l, n, c) => { const o = {}; for (let i = 1; i <= n; i++) o[l + i] = Object.assign({}, c); return o; };
const page = read('ActLayout3JS.dc.html'), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a > 0 && b > a, from); return page.slice(a, b); };
const Batch = new Function('pigsIn', 'return class {' + cut('  bdRooms() {', '  // every pen that holds the batch') + cut('  ovBatchSub(b) {', '  ovBatchHtml(id) {') + cut('  ovTotal(P, t) {', '  ovIsStage(t)') + '}')((c) => (c && c.kind ? Math.max(1, c.n || 1) : 0));

test('a lane with a new letter: the same litres, kilos and lamps', () => {
  const cells = run('B', 8, { kind: 'weaners', n: 9 }), set = { pens: { B3: 0, B4: 0 } }, d = (l, kind) => ({ id: 'x', kind: kind, set: set, pens: Object.keys(cells).filter((c) => c[0] === l) }), was = ['water', 'feeder', 'heat'].map((k) => V.read(d('B', k), cells, 'n1').text);
  assert.equal(was[2], '6 of 8 on'); assert.ok(V.renamed(cells, Object.keys(cells).map((c) => 'Z' + c.slice(1)))); assert.deepEqual(['water', 'feeder', 'heat'].map((k) => V.read(d('Z', k), cells, 'n1').text), was); assert.equal(V.lamp(set.pens, cells, 'Z3'), 0); assert.equal(V.lamp(set.pens, cells, 'Z5'), 75);
});
test('the pens drawn without their light are the ones the card does not count', () => {
  const cells = { A1: { kind: 'litter' }, A2: { kind: 'dry' }, A3: {}, A4: { kind: 'litter' }, A5: { kind: 'dry' }, A6: { kind: 'litter' } }, c = Object.create(V.C), heat = [{ kind: 'heat', pens: ['A1', 'A2', 'A3', 'A4', 'A5'], set: { pens: { A4: 0, A5: 50 } } }];
  c.vdCells = () => cells; c.vdAll = () => heat; assert.deepEqual([...c.vdDark('r')].sort(), ['A2', 'A3', 'A4']); assert.equal(V.read(heat[0], cells, 'r').on, 2);
  c.vdAll = () => [{ kind: 'water', pens: ['A2'] }]; assert.equal(c.vdDark('r').size, 0, 'a room without heat lamps on its list: the models are as they are');
});
test('a scale takes the weight of its pens from the pen', () => {
  const cells = run('A', 2, { kind: 'weaners', n: 10 }); assert.equal(V.read({ kind: 'scale', pens: ['A1', 'A2'], kg: (c) => (c === 'A1' ? 23.8 : 20.4) }, cells, 'r').text, '22.1 kg'); assert.equal(V.read({ kind: 'scale', pens: ['A1'] }, { A1: { kind: 'sow' } }, 'r').text, '215 kg');
});
test('a batch says the present names of its rooms and counts what is there', () => {
  const b = new Batch(), names = { fr4: 'Farrowing Room 4', n1: 'Nursery 2', n2: 'Nursery 1' }; let cells = run('A', 26, { kind: 'dry' }); b.roomById = (id) => (names[id] ? { name: names[id] } : null); b.bvMembers = () => Object.keys(cells).map((c) => ({ code: c, cell: cells[c] }));
  assert.equal(b.ovBatchSub(b.batchData()[33]), 'Moving into Farrowing Room 4 · 26 of 48 sows'); assert.equal(b.ovTotal([{ n: 26 }], b.batchData()[33].tasks[0]), 48); assert.equal(b.ovTotal([{ n: 25 }, { n: 3 }], b.batchData()[32].tasks[0]), 28);
  assert.equal(b.batchData(), b.batchData(), 'made once'); names.fr4 = 'Crate house'; assert.equal(b.batchData()[33].tasks[0].title, 'Move into Crate house'); assert.equal(b.batchData()[33].sched[2].t, 'Move into Crate house'); assert.equal(b.ovBatchSub(b.batchData()[33]), 'Moving into Crate house · 26 of 48 sows');
  // (two rooms that changed names with each other; one that is gone keeps the name it had)
  assert.equal(b.bdName('Wean, to Nursery 1'), 'Wean, to Nursery 2'); assert.equal(b.bdName('Wean, to Nursery 2'), 'Wean, to Nursery 1'); assert.equal(b.bdName('Move to Gestation 2'), 'Move to Gestation 2');
  cells = run('A', 1, { kind: 'litter', litter: 11 }); assert.equal(b.ovBatchSub(b.batchData()[32]), 'Lactating, day 9 · 1 sow, 11 piglets'); cells = run('A', 2, { kind: 'weaners', n: 9 }); assert.equal(b.ovBatchSub(b.batchData()[31]), 'Nursery, day 24 · 18 weaners');
});
