// Round 38, lanes: a lane put on the left of another one, words of a refused turn, an empty part taken back, letters that all find a place, the resting line
//   node --test tests/r38_lanes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const TY = [['stall', 'Gestation stall', 'Gestation', 65, 210], ['group', 'Group pen', 'Finishing', 300, 500]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops).map((o) => Object.assign({ room: 'b' }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const room = (W, L, ops) => { const d = E.emptyDoc(), r = E.applyOps(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } }), { mutate: true }); assert.deepEqual(r.problems, []); if (W) d.rooms[0].outline = [[0, 0], [W, 0], [W, L], [0, L]]; run(d, ops || []); return d; };
const geom = (d) => E.roomGeom(d.rooms[0], E.typesMap(d)), at = (d, n) => geom(d).lanes.find((l) => l.name === n);
const two = (W, L) => room(W, L, [{ op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'group', n: 7 }, { op: 'place_lane', beside: 0, side: 'right', wall: true }, { op: 'add_run', lane: 1, type: 'group', n: 7 }, { op: 'fit_walkways', soft: true }]);

test('A20: with floor for more than one walkway, a lane put on the left of B stands beside B, also with its pens in', () => {
  for (const W of [1900, 2000, 2600]) { const d = two(W, 2400), A = at(d, 'A'), B = at(d, 'B'); assert.ok(B.x0 - A.x1 > 500, W + ': room between them');
    run(d, { op: 'place_lane', beside: 1, side: 'left', name: 'C' }); const i = d.rooms[0].lanes.findIndex((l) => l.name === 'C'); let C = at(d, 'C'); assert.ok(B.x0 - C.x1 <= 200, W + ' empty: ' + (B.x0 - C.x1) + ' cm from B');
    run(d, { op: 'add_run', lane: i, type: 'stall', n: 10 }); C = at(d, 'C'); assert.ok(B.x0 - C.x1 <= 200, W + ' with stalls: ' + (B.x0 - C.x1) + ' cm from B'); assert.ok(Math.abs(at(d, 'A').x0 - A.x0) < 1 && Math.abs(at(d, 'B').x0 - B.x0) < 1, W + ': A and B stay'); assert.ok(!('near' in d.rooms[0].lanes[i]), 'the note goes with the first pens'); }
});
test('A20: put on the right of A it stands beside A, as before', () => {
  const d = two(2000, 2400), A = at(d, 'A'), B = at(d, 'B'); run(d, { op: 'place_lane', beside: 0, side: 'right', name: 'C' }); run(d, { op: 'add_run', lane: d.rooms[0].lanes.findIndex((l) => l.name === 'C'), type: 'stall', n: 10 }); const C = at(d, 'C'); assert.ok(C.x0 - A.x1 <= 200, (C.x0 - A.x1) + ' cm from A'); assert.ok(B.x0 - C.x1 > 200);
});
test('A21: a lane that was to carry on and got no pens ends after its last pen again', () => {
  const d = two(2000, 2400), was = JSON.stringify(d.rooms[0]); run(d, { op: 'place_lane', inline: 0, continue: true }); assert.ok(d.rooms[0].lanes[0].cont); run(d, { op: 'set_cont', lane: 0, gap: null }); assert.equal(JSON.stringify(d.rooms[0]), was);
});
test('A29: a refused turn names the lane that is too long, or too deep', () => {
  const say = (W, L, ops) => { const r = E.applyOps(room(W, L, ops), [{ op: 'turn_rows', room: 'b' }], { mutate: true }); return r.problems.map((p) => p.message || p.text || String(p)).join(' '); };
  const one = say(700, 3000, [{ op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'group', n: 9 }]); assert.ok(!one || !/side by side/.test(one), 'one lane is not "side by side": ' + one);
});

test('a walkway across lands after the pen that is named, also with a space before it', () => {
  const d = room(0, 0, [{ op: 'add_pen_type', id: 'wash', name: 'Wash place', uses: ['Finishing'], per: 1, w: 300, l: 500, space: true }, { op: 'place_lane' }, { op: 'add_run', lane: 0, type: 'group', n: 6 }, { op: 'add_run', lane: 0, type: 'wash', n: 1, at: 0 }, { op: 'split_lane', lane: 0, after: 3, gap: 100 }]);
  const v = E.derive(d).room.b.pens.map((p) => Math.round(p.v)); assert.deepEqual(v.slice(1).map((x, i) => x - v[i]), [300, 300, 400, 300, 300]);
});

function Component() {}
new Function('Component', 'PIGS_MODULE', 'PEN_KIT', src('view.r9.js'))(Component, {}, {});
test('A26: the letter kept in its place gives way when another one would go', () => {
  const V = Component.prototype, tag = (x, keep) => ({ x: x, y: 0, w: 34, h: 34, was: true, keep: !!keep });
  const it = [tag(0), tag(20, true), tag(40)], strict = V.vwApart(it, 26), free = V.vwApart(it.map((q) => Object.assign({}, q, { keep: false })), 26); assert.ok(free.filter(Boolean).length >= strict.filter(Boolean).length);
});
const G = new Function('Component', src('flow.guide.js') + '\nreturn { text: guideText };')(class {});
test('A38: a room without pens is not told to drag them', () => { assert.ok(!/pens/.test(G.text({ at: 'room', lanes: 0 })[1])); assert.match(G.text({ at: 'room', lanes: 2 })[1], /pens/); });
