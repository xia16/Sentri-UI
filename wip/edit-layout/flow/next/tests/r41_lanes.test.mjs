// round 41, lanes: walkways in a room with a set size, the letter of a space, and a walkway whose pens are deleted.
//   node --test tests/r41_lanes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../layout.engine.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), farm = () => { const j = JSON.parse(read('tests/sample_farm.json')); return j.doc || j; };
const { C } = new Function('Component', 'OVH', read('flow.ui.js') + '\nreturn { C: Component.prototype };')(class {}, { K: {} });
const page = (d, r) => Object.assign(Object.create(C), { M: () => d, E, tmap: () => E.typesMap(d), ui: () => ({ roomId: r && r.id, view: 'room' }), roomById: (id) => d.rooms.find((x) => x.id === id), bump() {}, flShare() {} });
const open = (name) => { const d = farm(), r = d.rooms.find((x) => x.name === name), me = page(d, r); return { d, r, me, go: (o) => { const q = me.flRaw(Object.assign({ room: r.id }, o)); assert.deepEqual(q.problems, []); return q.info; }, tm: () => E.typesMap(d), type: (re) => d.types.find((t) => re.test(t.name)).id,
  walks: () => { const g = E.roomGeom(r, E.typesMap(d)), L = g.lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0), W = Math.max(...r.outline.map((p) => p[0])); return { left: Math.round(L[0].x0), between: L.slice(1).map((l, i) => Math.round(l.x0 - L[i].x1)), right: Math.round(W - L[L.length - 1].x1), door: Math.round(g.doors.find((x) => x.main).u) }; } }; };
// Gestation 1 with a width that is typed for the first time
const sized = (w) => { const q = open('Gestation 1'), s = q.me.flSize(q.r); q.me.flEnsureBase(q.r.id); q.go({ op: 'set_room_size', w: w || s.W, l: s.L, clear: true, push: true }); return q; };

test('E20, E21: a lane added to a room with a set size: the strips along the side walls give way before the walkways between the lanes get too narrow for a door', () => {
  [1940, 2000, 2100, 2200, 2300, 2400].forEach((w) => { const q = sized(w), a = q.walks(), lane = q.go({ op: 'place_lane', beside: 'A', side: 'right' }).lane;
    const see = (t) => { const b = q.walks(); assert.ok(Math.min(...b.between) >= 80 || b.left + b.right === 0, w + ' ' + t + JSON.stringify(b)); assert.ok(Math.abs(b.door - a.door) < 500, w + ' the door went from ' + a.door + ' to ' + b.door); };
    see('empty lane'); q.go({ op: 'add_run', lane, type: q.type(/Group pen/), n: 11 }); see('pens'); });
});
test('E20: a strip along the side wall that somebody typed stays', () => {
  const q = sized(1940); q.go({ op: 'set_walkway', lane: 'A', side: 'left', to: 130 }); assert.ok(!q.r.aisle.kept || q.r.aisle.kept.left == null); const lane = q.go({ op: 'place_lane', beside: 'B', side: 'right' }).lane; q.go({ op: 'add_run', lane, type: q.type(/Group pen/), n: 11 }); const b = q.walks(); assert.equal(b.left, 130, JSON.stringify(b)); assert.equal(b.right, 0);
});
test('E20: the same room asked twice gives the same walkways, and a smaller size typed later lets the side strips go first too', () => {
  const q = sized(1940), lane = q.go({ op: 'place_lane', beside: 'A', side: 'right' }).lane; q.go({ op: 'add_run', lane, type: q.type(/Group pen/), n: 11 }); const a = q.walks(); q.go({ op: 'fit_walkways', soft: true }); q.go({ op: 'fit_walkways', soft: true }); assert.deepEqual(q.walks(), a);
  const p = sized(1940), L = p.me.flSize(p.r).L; p.go({ op: 'set_room_size', w: 1600, l: L, clear: true, push: true }); const b = p.walks(); assert.ok(Math.min(...b.between) >= 80 || b.left + b.right === 0, JSON.stringify(b)); p.go({ op: 'set_room_size', w: 2400, l: L, clear: true, push: true }); const c = p.walks(); assert.ok(c.left >= 120 && Math.min(...c.between) >= 120, JSON.stringify(c));
});
test('E18: a space has no letter anybody sees: the first lane beside it is A, the next free letters come in order, and a typed letter is never refused for it', () => {
  const q = open('Gestation 1'), space = (r, lane) => [{ op: 'add_pen_type', id: 'space-9-' + lane, name: 'Wash', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 240, l: 300, space: true }, { op: 'add_run', room: r, lane, type: 'space-9-' + lane, n: 1 }];
  const run = (ops) => { const x = q.me.flRaw(ops); assert.deepEqual(x.problems, []); return x.info; }, names = () => E.rowNames(q.r).join(' ');
  const id = q.r.id, was = JSON.stringify(E.facings(q.r, q.tm())); assert.equal(names(), 'A B C D E');
  run([{ op: 'place_lane', room: id, beside: 'E', side: 'right' }].concat(space(id, 5))); assert.equal(names(), 'A B C D E F'); assert.equal(E.nextLetter(q.d, q.r), 'F'); assert.equal(q.me.flNextName(q.r), 'F');
  const n = run([{ op: 'place_lane', room: id, beside: 'F', side: 'right' }]); assert.equal(n.name, 'F'); assert.equal(names(), 'A B C D E G F'); assert.equal(q.r.lanes[5].runs.length, 1, 'the space is where it was'); assert.equal(q.r.lanes[6].flip, undefined);
  const f = E.facings(q.r, q.tm()); Object.entries(JSON.parse(was)).forEach(([k, v]) => assert.equal(f[k], v, 'lane ' + k + ' faces where it did'));
  run([{ op: 'set_lane', room: id, lane: 6, name: 'G' }]); assert.equal(names(), 'A B C D E F G', 'typed: they swap');
  assert.match(q.me.flRaw([{ op: 'set_lane', room: id, lane: 6, name: 'B' }]).problems[0], /Lane B is already in/);
});
test('E18: the lane that stands after a space, and the pens a device will serve again, go along with the letter', () => {
  const q = open('Gestation 1'), id = q.r.id, run = (ops) => { const x = q.me.flRaw(ops); assert.deepEqual(x.problems, []); return x; };
  run([{ op: 'add_pen_type', id: 'space-9-1', name: 'Wash', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 240, l: 60, space: true }]); q.r.devices = [{ id: 'cam', kind: 'camera', pens: ['B1', 'B2', 'C1'] }];
  run([{ op: 'remove_run', room: id, lane: 'B', run: 0 }]); run([{ op: 'add_run', room: id, lane: 'B', type: 'space-9-1', n: 1 }, { op: 'place_lane', room: id, inline: 'B' }]);
  assert.equal(E.rowNames(q.r).join(' '), 'A F C D E B'); assert.equal(q.r.lanes[5].inline.of, 'F'); run([{ op: 'add_run', room: id, lane: 'B', type: q.type(/Group pen/), n: 2 }]); const v = q.r.devices[0]; assert.deepEqual(v.pens, ['C1']); assert.deepEqual(v.away, ['F1', 'F2']);
  run([{ op: 'place_lane', room: id, inline: 'C' }]); assert.equal(E.rowNames(q.r).join(' '), 'A G C D E B F'); assert.equal(q.r.lanes[5].inline.of, 'G'); assert.equal(q.r.lanes[6].inline.of, 'C');
});
test('E25: pens that go leave the walkway before them where it is', () => {
  const lane = (all) => { const q = open('Gestation 1'); q.go({ op: 'split_lane', lane: 'B', after: 25, gap: 100, all }); q.go({ op: 'add_run', lane: 'B', type: q.type(/Boar/), n: 1 }); return Object.assign(q, { see: (k) => { const l = q.r.lanes['ABCDE'.indexOf(k || 'B')].runs; return l.map((u) => (u.gap >= 40 ? '| ' + (u.cross ? 'all ' : '') : '') + u.n).join(' '); } }); };
  const a = lane(false); assert.equal(a.see(), '25 | 25 1'); a.go({ op: 'remove_run', lane: 'B', run: 1 }); assert.equal(a.see(), '25 | 1'); a.go({ op: 'remove_run', lane: 'B', run: 1 }); assert.equal(a.see(), '25', 'no walkway behind the last pens');
  const b = lane(true); assert.equal(b.see(), '25 | all 25 1'); const c = b.see('C'); b.go({ op: 'remove_run', lane: 'B', run: 1 }); assert.equal(b.see(), '25 | all 1'); assert.equal(b.see('C'), c);
  const d = lane(false); d.go({ op: 'remove_run', lane: 'B', run: 0 }); assert.equal(E.roomGeom(d.r, d.tm()).lanes[1].runs.length, 2); assert.ok(E.roomGeom(d.r, d.tm()).lanes[1].runs[0].off < 1, 'the first pens stand at the start');
  // between two walkways one is left, the one through all lanes first
  const e = lane(true); e.go({ op: 'set_run', lane: 'B', run: 2, gap: 200 }); e.go({ op: 'remove_run', lane: 'B', run: 1 }); assert.equal(e.see(), '25 | all 1');
});
