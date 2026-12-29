// round 36, spaces: a space has the rings of pens, and Add space knows every place
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
class C {}
new Function('Component', src('flow.ui.js') + '\n' + src('flow.focus.js') + '\n' + src('flow.shape.js'))(C);
const { guideText } = new Function('Component', src('flow.guide.js') + '\nreturn { guideText };')(class {});
const TY = [['stall', 'Gestation stall', 65, 210], ['boar', 'Boar pen', 300, 350]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: ['Gestation'], perPen: { Gestation: 1 }, w: t[2], l: t[3] })).concat({ op: 'add_pen_type', id: 'wash', name: 'Wash area', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 240, l: 300, space: true });
const run = (d, ops) => { const r = E.applyOps(d, ops.map((o) => Object.assign({ room: 'b', push: true }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const room = (size, ops) => { const d = E.emptyDoc(); assert.deepEqual(E.applyOps(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } }), { mutate: true }).problems, []); if (size) d.rooms[0].outline = size.length ? size : [[0, 0], [size.w, 0], [size.w, size.l], [0, size.l]]; run(d, ops); return d; };
// the flow on a document, without a screen
let dv = 0; const flow = (d) => Object.assign(new C(), { E: E, dv: ++dv, FL: { sel: null, selN: 0 }, M: () => d, tmap: () => E.typesMap(d), flRoom: () => d.rooms[0], flRm: () => null, Dv: () => E.derive(d), flGeom: () => E.roomGeom(d.rooms[0], E.typesMap(d)) });
const lanes = (d) => E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.map((l) => l.runs.map((q) => (q.space ? '[' + q.w + 'x' + q.d + ']' : q.n)).join('+') || 'empty');
const A = { op: 'place_lane' }, B = { op: 'place_lane', beside: 'A', side: 'right' };

test('a space past the walls of a room with a set size is known, one in it is not', () => {
  const ops = [A, { op: 'add_run', lane: 0, type: 'stall', n: 10 }, { op: 'add_run', lane: 0, type: 'wash', n: 1 }];
  assert.equal(E.derive(room({ w: 700, l: 1300 }, ops)).room.b.spaces[0].outside, undefined);
  const D = E.derive(room({ w: 700, l: 850 }, ops)).room.b; assert.equal(D.spaces[0].outside, true); assert.equal(D.pens.filter((p) => p.outside).length, 0, 'the pens are not counted with it');
});
test('a room with cut-off corners grows for a space as well', () => {
  const line = [[0, 0], [1200, 0], [1200, 400], [700, 400], [700, 850], [0, 850]], d = room(line, [A, { op: 'add_run', lane: 0, type: 'stall', n: 8 }, { op: 'add_run', lane: 0, type: 'wash', n: 1 }]);
  assert.equal(E.derive(d).room.b.spaces[0].outside, true); run(d, [{ op: 'fit_room' }]); assert.equal(E.derive(d).room.b.spaces[0].outside, undefined); assert.ok(d.rooms[0].outline.length > 4, 'the shape stays');
});
test('Add space has a place at the end of every lane: with floor behind it, full, and empty', () => {
  const d = room(null, [A, { op: 'add_run', lane: 0, type: 'stall', n: 30 }, B, { op: 'add_run', lane: 1, type: 'boar', n: 2 }, { op: 'place_lane', beside: 'B', side: 'right' }]), f = flow(d), e = f.flStoreEnds(f.flGeom());
  assert.deepEqual(e.map((s) => s.i), [0, 1, 2]); assert.deepEqual(e.map((s) => s.plus), [false, true, true]); assert.ok(e[1].r[3] - e[1].r[2] > e[1].q[3] - e[1].q[2] + 300, 'what a click takes is all of the free floor, what is lit is the space');
});
test('a lane with another one right behind it has a place at its end as well: that one moves back', () => {
  const d = room(null, [A, { op: 'add_run', lane: 0, type: 'boar', n: 2 }, { op: 'place_lane', end: 'far' }, { op: 'add_run', lane: 1, type: 'boar', n: 2 }]), f = flow(d), g = f.flGeom(), e = f.flStoreEnds(g); assert.deepEqual(e.map((s) => s.i), [0, 1]); assert.ok(e[0].q[3] <= g.ends[0].v0 + 40, 'its mark stands between the two');
  run(d, f.flSpaceOps(g, 0)); const me = E.derive(d).room.b.spaces[0]; assert.ok(f.flGeom().ends[0].v0 >= me.v + me.sv / 2, 'nothing stands in the row');
});
test('what Add space puts there: as deep as the pens before it, in an empty lane as those of the lane beside it', () => {
  const d = room(null, [A, { op: 'add_run', lane: 0, type: 'stall', n: 30 }, B, { op: 'add_run', lane: 1, type: 'boar', n: 2 }, { op: 'place_lane', beside: 'B', side: 'right' }]), f = flow(d);
  [0, 1, 2].forEach((i) => { run(d, f.flSpaceOps(f.flGeom(), i).map((o) => Object.assign({}, o))); f.FL.selN++; }); assert.deepEqual(lanes(d), ['30+[240x210]', '2+[240x350]', '[240x350]']);
});
test('a click beside the lit places goes to the one whose floor it is', () => {
  const f = Object.assign(new C(), { FL: { spots: [{ fl: 'stat:4', q: [0, 100, 0, 100], r: [0, 100, 0, 900] }, { fl: 'spot:0:right', q: [150, 250, 700, 900] }] } }); assert.equal(f.fcSpotNear([110, 800]).fl, 'stat:4'); assert.equal(f.fcSpotNear([140, 800]).fl, 'spot:0:right');
});
test('beside a ring, on the space itself, it is the space that moves; on the ring its size changes', () => {
  // (the ring stands at 30, 30; the middle of the space at 10, 30, its edge at 40)
  const moved = [], runs = [{}, {}], f = Object.assign(new C(), { flSpaceHit: (e) => (e.clientX < 40 ? { lane: 1, run: 2, space: { u: 0, v: 0 } } : null), flPensK: () => ({ i: 1, k: 2, ru: { space: 'Space' }, L: { runs: runs } }), flRm: () => ({}), flScr: () => ({ x: 10, y: 30 }), flEl: { getBoundingClientRect: () => ({ left: 0, top: 0 }) }, flGrpDown: () => { moved.push('group'); return true; }, flLaneDown: (e, s) => { moved.push('lane ' + s.lane); } }), ring = { getBoundingClientRect: () => ({ left: 8, top: 8, width: 44, height: 44 }) }, at = (x, y) => f.flSpaceGrab({ clientX: x, clientY: y, preventDefault() {} }, ring);
  assert.equal(at(30, 34), false); assert.equal(at(25, 30), false); assert.equal(at(12, 30), true); assert.equal(at(18, 30), true, 'nearer to the middle of the space'); assert.equal(at(48, 44), false, 'past the edge of the space the ring still has all its 44 px'); runs.pop(); assert.equal(at(12, 30), true); assert.deepEqual(moved, ['group', 'group', 'lane 1']);
});
test('the line says what a space can do', () => {
  assert.deepEqual(guideText({ at: 'room', pick: 'lane', space: true, ring: true, lanes: 2 }), ['drag', 'Drag the space to move it, a dot to change its size']);
  assert.deepEqual(guideText({ at: 'room', pick: 'lane', space: true, ring: true, fixed: true, lanes: 2 }), ['drag', 'Drag a dot to change the size']);
  assert.match(guideText({ at: 'room', pick: 'lane', space: true, dot: 'wide' })[1], /the space/);
});
test('the list of pens has no space in it, and nothing asks for one there', () => { assert.ok(!/Space, not a pen/.test(src('flow.ui.js'))); assert.ok(!/data-fl="space"/.test(src('flow.ui.js'))); });
test('Remove it takes the space that does not fit, in a room with cut-off corners too, and leaves the pens', () => {
  const line = [[0, 0], [1200, 0], [1200, 400], [700, 400], [700, 850], [0, 850]];
  [{ w: 700, l: 850 }, line].forEach((size) => {
    const d = room(size, [A, { op: 'add_run', lane: 0, type: 'stall', n: 8 }, { op: 'add_run', lane: 0, type: 'wash', n: 1 }]), f = Object.assign(flow(d), { flop: (ops) => { run(d, ops); return { problems: [] }; }, flBump: () => {} }); assert.equal(E.derive(d).room.b.spaces[0].outside, true); f.flKeepFit(); assert.deepEqual(lanes(d), ['8']);
  });
});
