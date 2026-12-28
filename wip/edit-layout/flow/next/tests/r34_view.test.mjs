// round 34, View: the devices of a room as the layout has them, their readings, and what a lane is told about them.
//   node --test tests/r34_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const E = await import(pathToFileURL(path.join(DIR, 'layout.engine.js')).href), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '\n' + read('view.devs.js') + '; return { C: Component.prototype, read: vdRead, lane: vdLane, places: vdPlaces, short: vdShort, renamed: pensRenamed };')(function Component() {}, P);
// the sample farm, made by the page's own code
const page = read('ActLayout3JS.dc.html'), a = page.indexOf('  farmData(kind) {'), b = page.indexOf('  // a lane is a row of runs; each run is a pen type and a count', a);
const S = new Function('return new (class {' + page.slice(a, b) + '})()')(); S.E = E; const M = S.farmData('farm'), D = E.derive(M), room = (id) => D.room[id], dev = (id) => room(id.split('-')[0]).devices.find((x) => x.id === id);
const run = (l, n, c) => { const o = {}; for (let i = 1; i <= n; i++) o[l + i] = Object.assign({}, c); return o; };
const app = () => { const c = Object.create(V.C); c.E = E; c.M = () => M; c.Dv = () => D; return c; };

test('the sample farm: every room has its devices in the layout, each on pens that are there', () => {
  assert.deepEqual(M.rooms.map((r) => r.id).sort(), ['fr1', 'fr2', 'fr3', 'fr4', 'g1', 'g2', 'g3', 'n1', 'n2', 'q1', 'sick']);
  M.rooms.forEach((r) => { const has = new Set(room(r.id).pens.map((p) => p.code)); assert.ok(room(r.id).devices.length >= 3, r.id); room(r.id).devices.forEach((d) => { assert.ok(d.pens.every((c) => has.has(c)), d.id); if (d.serves === 'pens') assert.ok(d.pens.length, d.id); if (d.serves !== 'pens') assert.ok(d.at === 'wall' || (d.u > 0 && d.v > 0 && d.u < room(r.id).geom.W && d.v < room(r.id).geom.L), d.id + ' hangs in the room'); }); });
  const ids = M.rooms.flatMap((r) => r.devices.map((d) => d.id)); assert.equal(new Set(ids).size, ids.length); assert.deepEqual(D.problems, []);
  // rooms and pens are what they were
  assert.deepEqual(M.rooms.map((r) => r.id + ' ' + room(r.id).pens.length), ['g1 206', 'g2 200', 'sick 5', 'fr1 52', 'fr2 52', 'fr3 52', 'fr4 52', 'n1 52', 'n2 52', 'q1 6', 'g3 3']);
  // the four farrowing rooms are alike
  const kinds = (id) => room(id).devices.map((d) => d.kind + d.pens.join()).join('|'); ['fr2', 'fr3', 'fr4'].forEach((id) => assert.equal(kinds(id), kinds('fr1')));
});
test('a reading is made from the device and its pigs: stable, and likely for their kind', () => {
  const w = (cells, codes) => V.read({ id: 'w', kind: 'water', pens: codes || Object.keys(cells) }, cells, 'r').n, f = (cells) => V.read({ id: 'f', kind: 'feeder', pens: Object.keys(cells) }, cells, 'r').n;
  [[{ kind: 'litter', litter: 12 }, 15, 20, 5, 7], [{ kind: 'sow' }, 10, 15, 2, 3.2], [{ kind: 'dry' }, 10, 15, 2, 3.5], [{ kind: 'weaners', n: 1 }, 1, 3, 0.3, 1]].forEach(([c, lo, hi, flo, fhi]) => { const cells = run('A', 26, c); assert.ok(w(cells) / 26 > lo && w(cells) / 26 < hi, c.kind + ' water ' + w(cells) / 26); assert.ok(f(cells) / 26 > flo && f(cells) / 26 < fhi, c.kind + ' feed ' + f(cells) / 26); });
  const cells = Object.assign(run('A', 10, { kind: 'sow' }), run('B', 10, { kind: 'sow' })); assert.equal(w(cells), w(cells)); assert.ok(Math.abs(w(cells) - w(cells, Object.keys(cells).slice(0, 10)) - w(cells, Object.keys(cells).slice(10))) < 1e-6, 'the parts add up to the whole');
  assert.equal(V.read({ id: 'w', kind: 'water', pens: ['A1'] }, {}, 'r').text, '0 l', 'an empty pen takes nothing');
  // only the warm ones have their lamp on
  assert.equal(V.read({ id: 'h', kind: 'heat', pens: ['A1', 'A2', 'A3'] }, { A1: { kind: 'litter' }, A2: { kind: 'dry' } }, 'r').text, '1 of 3 on');
  // the two that have something wrong: by the device, so it goes when the device goes
  assert.equal(V.read(dev('g2-feed'), {}, 'g2').text, 'Stopped'); assert.ok(V.read(dev('g2-nh3'), {}, 'g2').high); assert.ok(!V.read(dev('g1-nh3'), {}, 'g1').high);
  M.rooms.forEach((r) => room(r.id).devices.forEach((d) => { const R = V.read(d, {}, r.id); assert.ok(R.text, d.id); if (d.kind === 'temp') assert.ok(R.t >= 21 && R.t <= 23 && R.hum >= 55 && R.hum <= 65); if (d.kind === 'nh3' && d.id !== 'g2-nh3') assert.ok(R.ppm < 8); }));
});
test('a line with one meter has no reading for one of its lanes', () => {
  const A = ['A1', 'A2'], B = ['B1', 'B2'], of = (c) => c.charAt(0);
  assert.deepEqual(V.lane({ kind: 'water', pens: A.concat(B) }, A, of), { pens: A, others: ['B'], metered: true }); assert.deepEqual(V.lane({ kind: 'water', pens: A }, A, of), { pens: A, others: [], metered: true });
  assert.equal(V.lane({ kind: 'water', pens: B }, A, of), null); assert.equal(V.lane({ kind: 'heat', pens: A.concat(B) }, A, of).metered, false, 'lamps are counted one by one');
});
test('lanes in words', () => {
  assert.equal(V.places(['B'], []), 'lane B'); assert.equal(V.places(['B', 'C', 'D'], []), 'lanes B, C and D'); assert.equal(V.places(['A', 'B', 'C'], ['C']), 'lanes A and B and row C'); assert.equal(V.places(['C'], ['C']), 'row C');
  const all = ['A', 'B', 'C', 'D', 'E']; assert.equal(V.short(['A'], [], all), 'Lane A'); assert.equal(V.short(['A', 'B'], [], all), 'Lanes A, B'); assert.equal(V.short(['C', 'D', 'E'], [], all), 'Lanes C–E'); assert.equal(V.short(['A', 'C', 'D'], [], all), 'Lanes A, C, D'); assert.equal(V.short(['E'], ['E'], all), 'Row E');
});
test('the pens of a lane, of a row across the room, and of a lane that goes on behind a walkway', () => {
  const c = app(), r = (id) => M.rooms.find((x) => x.id === id); assert.equal(c.vlPens(r('g1'), 4).length, 6); assert.deepEqual(c.vlPens(r('sick'), 0), ['A1', 'A2']); assert.deepEqual(c.vlPens(r('sick'), 2), ['C1']); assert.equal(c.vdLanes(r('sick'), ['A1', 'C1']), 'lane A and row C');
  assert.deepEqual(c.vdLanes(r('g1'), dev('g1-water-cde').pens, true), 'Lanes C–E');
  // each lane of a room says who shares its line
  const s = V.lane(dev('g1-water-cde'), c.vlPens(r('g1'), 2), c.vdLaneOf(r('g1'))); assert.deepEqual(s.others, ['D', 'E']);
});
test('which end of the room a camera watches', () => { const c = app(), r = M.rooms.find((x) => x.id === 'fr2'); assert.equal(c.vdEnd(r, dev('fr2-cam')), 'Door end'); assert.equal(c.vdEnd(r, dev('fr2-cam2')), 'Far end'); });

test('a lane with another letter keeps its pigs, a pen that is gone does not', () => {
  const sow = (n) => ({ kind: 'sow', tag: 'T' + n }), cell = { note: 'x', A1: sow(1), A2: sow(2), B1: sow(3), B2: sow(4) };
  assert.equal(V.renamed(cell, ['N1', 'N2', 'B1', 'B2']), true); assert.deepEqual(Object.keys(cell).sort(), ['B1', 'B2', 'N1', 'N2', 'note']); assert.equal(cell.N2.tag, 'T2');
  // nothing renamed: a lane made shorter, one added, one removed
  const c2 = { A1: sow(1), A2: sow(2), B1: sow(3) }; assert.equal(V.renamed(c2, ['A1', 'B1', 'C1', 'C2']), false); assert.equal(V.renamed(c2, ['A1']), false); assert.deepEqual(Object.keys(c2), ['A1', 'A2', 'B1']);
  // two at once, in the order of the lanes
  const c3 = { A1: sow(1), B1: sow(2) }; V.renamed(c3, ['X1', 'Y1']); assert.equal(c3.X1.tag, 'T1'); assert.equal(c3.Y1.tag, 'T2');
});
