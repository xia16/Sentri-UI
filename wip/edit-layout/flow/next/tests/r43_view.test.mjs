// round 43, Farm view: the pens that are picked stay picked over Edit layout, a space is one thing by its name and by its floor, and the tiles of two climate controllers
//   node --test tests/r43_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const C = new Function('Component', 'PIGS_MODULE', 'PEN_KIT', 'OVH', ['view.pens.js', 'view.devs.js', 'view.find.js', 'view.r9.js'].map(src).join('\n') + '; return Component.prototype;')(function Component() {}, P, {}, { I: {} });
// a page with one room: its pens of today, and which pen each of them was at first
const page = (codes, was, more) => Object.assign(Object.create(C), { said: [], back: [], pkAt: { r: was || {} }, O: { selecting: true, picked: [] }, u: { view: 'room', roomId: 'r' }, ui() { return this.u; }, ovS() { return this.O; }, ovOn: () => true, Dv: () => ({ room: { r: { pens: codes.map((code) => ({ code })), devices: [] } } }), vdAll: () => [], ovLostSay(w) { this.said.push(w.O.picked); }, ovPickBack(w) { this.back.push(w.O.picked); } }, more);
const pick = (p, l, o) => { p.O = Object.assign({ selecting: true, picked: l }, o); return p.ovPicks(); };

test('picked pens are found again under the number they have now', () => {
  const p = page(['A1', 'A2', 'A3', 'B1']), w = pick(p, ['A2', 'B1']); p.pkAt.r = { A1: 'A2', A2: 'A3', C1: 'B1' }; p.Dv = () => ({ room: { r: { pens: ['A1', 'A2', 'C1'].map((code) => ({ code })), devices: [] } } });
  p.ovPicksOn(w); assert.deepEqual(p.back, [['A1', 'C1']]); assert.deepEqual(p.said, []);
});
test('one that is gone is not picked, a new pen under its number neither; none left: nothing', () => {
  const p = page(['A1', 'A2', 'A3']), w = pick(p, ['A2', 'A3']); p.pkAt.r = { A2: 'A2+' }; p.ovPicksOn(w); assert.deepEqual(p.back, [['A3']]);
  const q = page(['A1', 'A2']), v = pick(q, ['A2']); q.pkAt.r = { A2: 'A2+' }; q.ovPicksOn(v); assert.deepEqual([q.back, q.said], [[], []]);
});
test('done in another place: that they are no longer picked is said, for more than one', () => {
  const p = page(['A1', 'A2', 'A3']), w = pick(p, ['A2', 'A3']), one = pick(p, ['A2']); p.u = { view: 'farm', roomId: '' }; p.ovPicksOn(one); assert.deepEqual(p.said, []); p.ovPicksOn(w); assert.deepEqual([p.back, p.said], [[], [['A2', 'A3']]]);
});
test('picked for a device: only its pens, and nothing when it is gone. A device that was picked for before does not count for Select', () => {
  const dev = { vdAll: () => [{ id: 'd', pens: ['A1', 'A2'] }] }, p = page(['A1', 'A2', 'A3'], {}, dev), w = pick(p, ['A2', 'A3'], { selecting: false, picking: true, pickDev: 'd' }); p.ovPicksOn(w); assert.deepEqual(p.back, [['A2']]);
  const q = page(['A1', 'A2']); q.ovPicksOn(pick(q, ['A1'], { selecting: false, picking: true, pickDev: 'd' })); assert.deepEqual(q.back, []); q.ovPicksOn(pick(q, ['A1'], { pickDev: 'd' })); assert.deepEqual(q.back, [['A1']]);
});
test('the floor of a space with a lane to itself is that lane, one that stands between pens is none', () => {
  const p = page(['A1'], {}, { IP: {}, rooms: [{ id: 'r', r: {} }], vwSpaceAt: (rm, x) => (x < 1 ? { lane: 2 } : x < 2 ? { lane: 0 } : null), rowSpace: (r, i) => (i === 2 ? 'Feed store' : '') }), at = (x) => p.vwSpaceLane(p.u, x == null ? null : { x, z: 0 });
  assert.deepEqual([at(0.5), at(1.5), at(3), at(null)], [2, -1, -1, -1]); p.u = { view: 'farm' }; assert.equal(at(0.5), -1);
});
test('two climate controllers have short names on their tiles, one alone and one with a name of its own keep theirs', () => {
  const names = (l) => page(['A1'], {}, { vdAll: () => l.map((name, i) => ({ id: 'c' + i, kind: 'climate', name, nth: i, of: l.length, pens: [], serves: 'room' })), flDevName: () => 'Climate controller', vdIcon: () => '', vdCells: () => ({}) }).vdTiles({ id: 'r' }).map((x) => x.name);
  assert.deepEqual(names(['Climate controller 1', 'Climate controller 2']), ['Climate 1', 'Climate 2']); assert.deepEqual(names(['Climate controller']), ['Climate controller']); assert.deepEqual(names(['North fan', 'Climate controller 2']), ['North fan', 'Climate 2']);
});
