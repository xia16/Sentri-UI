// Round 39, spaces: a walkway across all lanes is one walkway (its pieces carry one number), what the line says about a space across the room
//   node --test tests/r39_spaces.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const TY = [['stall', 'Gestation stall', 'Gestation', 65, 210], ['crate', 'Farrowing crate', 'Farrowing', 180, 250], ['group', 'Group pen', 'Finishing', 300, 500]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops).map((o) => Object.assign({ room: 'b' }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const three = () => { const d = E.emptyDoc(); run(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } })); run(d, [{ op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'stall', n: 20 }, { op: 'place_lane', beside: 0, side: 'right' }, { op: 'add_run', lane: 1, type: 'crate', n: 7 }, { op: 'place_lane', beside: 1, side: 'right' }, { op: 'add_run', lane: 2, type: 'group', n: 5 }]); return d; };
const marks = (d) => d.rooms[0].lanes.map((l) => l.runs.map((u) => u.cross || 0).join()).join(' ');
const C = function () {}; C.prototype = {}; { const s = src('flow.ui.js'), i = s.indexOf('  flGapAlso(g, lane, run) {'), k = s.indexOf('\n  },', i); Object.assign(C.prototype, new Function('return {' + s.slice(i, k) + '\n  } }')()); const a = s.indexOf('  flLane(g, i) {'), b = s.indexOf('\n  },', a); Object.assign(C.prototype, new Function('return {' + s.slice(a, b) + '\n  } }')()); }
const also = (d, lane, r) => new C().flGapAlso(E.roomGeom(d.rooms[0], E.typesMap(d)), lane, r).map((o) => o.lane + ':' + o.run).join(' ');

test('C30: the pieces of a walkway across all lanes carry one number and are one walkway, wherever the pens let them stand', () => {
  const d = three(); run(d, { op: 'split_lane', lane: 0, after: 7, gap: 100, all: true }); assert.equal(marks(d), '0,1 0,1 0,1');
  const v = E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.map((l) => l.runs[1].off); assert.ok(Math.max(...v) - Math.min(...v) > 50, 'they do not meet: ' + v);
  assert.equal(also(d, 0, 1), '1:1 2:1'); assert.equal(also(d, 2, 1), '0:1 1:1');
  // a second one has a number of its own
  run(d, { op: 'split_lane', lane: 0, after: 15, gap: 100, all: true }); assert.equal(marks(d).split(' ')[0], '0,1,2'); assert.equal(also(d, 0, 1).split(' ')[0], '1:1');
});
test('C30: one that goes through one lane only carries no number, and one made lane by lane is one where at least half of it meets', () => {
  const d = three(); run(d, { op: 'split_lane', lane: 0, after: 8, gap: 100 }); assert.equal(marks(d), '0,0 0 0'); assert.equal(also(d, 0, 1), '');
  run(d, { op: 'split_lane', lane: 1, after: 3, gap: 100 }); assert.equal(also(d, 0, 1), '1:1', '5.2 and 5.4 m'); run(d, { op: 'split_lane', lane: 2, after: 2, gap: 100 }); assert.equal(also(d, 0, 1), '1:1', 'one at 6 m is another walkway');
});
test('C30: the number belongs to the walkway: it goes when the pens join, and stays in its place when they change places or one of them becomes a space', () => {
  const d = three(); run(d, { op: 'split_lane', lane: 0, after: 7, gap: 100, all: true }); run(d, { op: 'set_run', lane: 1, run: 1, gap: 150 }); assert.equal(marks(d), '0,1 0,1 0,1');
  run(d, { op: 'add_run', lane: 2, type: 'crate', n: 2, at: 0 }); assert.equal(marks(d).split(' ')[2], '0,0,1'); run(d, { op: 'move_run', lane: 2, run: 0, to: 2 }); assert.equal(marks(d).split(' ')[2], '0,1');
  run(d, [{ op: 'split_run', lane: 0, run: 1, at: 0, type: 'group' }]); assert.equal(marks(d).split(' ')[0], '0,1,0');
  run(d, [{ op: 'set_run', lane: 0, run: 1, gap: 0 }, { op: 'set_run', lane: 1, run: 1, gap: 0 }]); assert.equal(marks(d).split(' ').slice(0, 2).join(' '), '0,0,0 0');
});
const G = new Function('Component', src('flow.guide.js') + '\nreturn { text: guideText };')(class {});
test('a space across the room goes to and from the door only, and the line says so', () => {
  const s = { at: 'room', pick: 'lane', space: true, ring: true, lanes: 2 }; assert.equal(G.text(Object.assign({ across: true }, s))[1], 'Drag the space to or from the door, a dot to change its size'); assert.equal(G.text(s)[1], 'Drag the space to move it, a dot to change its size');
  assert.equal(G.text({ at: 'room', over: 'lane', named: true, across: true, lanes: 2 })[1], 'Drag its name to move it to or from the door'); assert.equal(G.text({ at: 'room', over: 'lane', lanes: 2 })[1], 'Drag the letter to move the lane');
});
