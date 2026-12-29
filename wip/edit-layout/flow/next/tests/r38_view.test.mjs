// round 38, Farm view: what a pick of pens is called, who lives in a pen that was made for several kinds, the piglets in a room's tag, which pigs a kind hides, and the way back over cards.
//   node --test tests/r38_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href), E = await import(pathToFileURL(path.join(DIR, 'layout.engine.js')).href);
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '; return { C: Component.prototype, kind: pigKind, n: pigsIn };')(function Component() {}, P);
const page = read('ActLayout3JS.dc.html'), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a > 0 && b > a, from); return page.slice(a, b); };
const Pick = new Function('pigsIn', 'pigKind', 'return class {' + cut('  pickTarget() {', '  // what a pig is waiting on') + '}')(V.n, V.kind);

test('a pick is counted in animals, growers in pens, and sows with boars are pigs', () => {
  const say = (cell, codes) => { const a = new Pick(), rm = { id: 'r', pens: [] }; Object.assign(a, { rooms: [rm], IP: { cell: { r: cell } }, ui: () => ({ roomId: 'r', psel: codes }), penByCode: (r, c) => ({ code: c }), pigInfo: (r, p) => { const c = cell[p.code]; return c ? { code: p.code, kind: c.kind, batch: c.batch, tag: c.tag } : { code: p.code, empty: true }; } }); return a.pickTarget().short; };
  const sow = (b, n) => ({ kind: 'sow', batch: b, n: n }), boar = { kind: 'boar' }, wean = { kind: 'weaners', n: 12, batch: 30 };
  assert.equal(say({ A1: sow(34) }, ['A1']), '1 sow · Batch 34'); assert.equal(say({ A1: sow(null, 20), A2: sow(null, 19) }, ['A1', 'A2']), '39 sows');
  assert.equal(say({ A1: sow(34), E1: boar }, ['A1', 'E1']), '2 pigs'); assert.equal(say({ E1: boar, E2: boar }, ['E1', 'E2']), '2 boars'); assert.equal(say({ A1: wean, A2: wean }, ['A1', 'A2']), '2 pens · Batch 30');
  assert.equal(say({ A1: { kind: 'finishers', n: 20 }, A2: { kind: 'finishers', n: 21 } }, ['A1', 'A2']), '2 pens'); assert.equal(say({ A1: sow(32) }, ['A1', 'A2']), '1 sow · Batch 32', 'an empty pen beside her counts nobody');
});
const farm = (r, types) => Object.assign(Object.create(V.C), { E: E, M: () => ({ rooms: [r], types: types }), Dv: () => ({ room: { [r.id]: { pens: r.pens } } }), hs: (t) => { let h = 7; for (const x of t) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h; } });
test('gilts stay gilts when their pens hold one pig, and a new pen goes by its first use', () => {
  const t = { id: 'gr', uses: ['Gestation', 'Gilts', 'Boars'], perPen: { Gestation: 1, Gilts: 4, Boars: 1 } }, r = { id: 'q', name: 'Q', pens: ['A1', 'A2'].map((c) => ({ code: c, type: 'gr' })) }, g = (tag) => ({ kind: 'gilts', n: 4, tag: tag });
  const plan = { cell: { q: { A1: g('201001'), A2: g('201002') } }, room: { q: {} } }; farm(r, [t]).pkPlan(plan, false); assert.deepEqual(['A1', 'A2'].map((c) => plan.cell.q[c].kind + plan.cell.q[c].n), ['gilts4', 'gilts4']);
  const p2 = { cell: { q: {} }, room: { q: {} } }; farm(r, [t]).pkPlan(p2, false); assert.ok(Object.values(p2.cell.q).every((c) => c.kind === 'sow'));
});
test('the piglets stay in the tag of a room whose pens were changed, and out of the number of pigs', () => {
  const t = { id: 'cr', uses: ['Farrowing'], perPen: { Farrowing: 1 } }, r = { id: 'f', name: 'F', pens: ['A1', 'A2'].map((c) => ({ code: c, type: 'cr' })) }, q = (tag, l) => ({ kind: 'litter', tag: tag, litter: l });
  const plan = { cell: { f: { A1: q('1', 12), A2: q('2', 11), A3: q('3', 10) } }, room: { f: { detail: '3 sows, 33 piglets' } } }; farm(r, [t]).pkPlan(plan, false); const R = plan.room.f; assert.equal(R.detail, '2 sows, 23 piglets'); assert.equal(R.short, '2 sows'); assert.equal(R.pigs, 2);
});
test('a kind that is picked hides the pigs of the other pens, but not of the pen that is open', () => {
  const o = { a: {}, b: {}, c: {} }, now = {}, mesh = { userData: { items: [o.a, o.b, o.c], place: (i, q) => { now['abc'[i]] = q.s !== 0; } } }, rm = { id: 'r', pg: { userData: {} }, penRec: { A1: { adds: [[0, o.a]] }, A2: { adds: [[0, o.b]] }, E1: { adds: [[0, o.c]] } } }, u = { vf: null, vm: 'view' };
  const c = Object.assign(Object.create(V.C), { rooms: [rm], pkRoom: 'r', IP: {}, ui: () => u, vdCells: () => ({ A1: 'sow', A2: 'sow', E1: 'boar' }), locationMatches: (k, f) => k === f.id, gpMeshes: () => [mesh], gpS: () => null });
  c.vfPigs(); assert.deepEqual(now, {}, 'nothing picked, nothing done'); u.vf = { kind: 'stage', id: 'boar' }; c.vfPigs(); assert.deepEqual(now, { a: false, b: false, c: true }); u.vf = null; c.vfPigs(); assert.deepEqual(now, { a: true, b: true, c: true });
  u.vf = { kind: 'stage', id: 'sow' }; c.gpS = () => ({ roomId: 'r', code: 'A2' }); c.vfPigs(); assert.deepEqual(now, { a: true, b: false, c: false }, 'the pen that is open shows its own pigs, not these');
});
