// Round 28: pens of different depth in one lane, a name typed at once, the walls
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const TY = [['fw', 'Farrowing pen', 'Farrowing', 250, 300], ['gi', 'Gilt pen', 'Gilts', 300, 500]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
const barn = (...ops) => { const d = E.emptyDoc(), r = E.applyOps(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn' }, ops), { mutate: true }); assert.deepEqual(r.problems, []); return d; };
const pens = (d) => { const p = E.derive(d).room.b.pens, o = {}; p.forEach((q) => { o[q.code] = q; }); return o; };
const lane = (runs, extra) => Object.assign({ op: 'add_lane', room: 'b', runs: runs }, extra);

test('a deeper pen in a lane that stands against the wall leaves the others where they are', () => {
  const d = barn(lane([{ type: 'fw', n: 6 }])), p0 = pens(d);
  E.applyOps(d, [{ op: 'set_walkway', room: 'b', lane: 'A', side: 'left', to: 0 }], { mutate: true }); const p1 = pens(d);
  const r = E.applyOps(d, [{ op: 'add_run', room: 'b', lane: 'A', type: 'gi', n: 2 }], { mutate: true }); assert.deepEqual(r.problems, []); const p2 = pens(d);
  assert.ok(p0.A1 && p1.A1); assert.equal(p1.A1.u, 150, 'against the wall'); assert.equal(p2.A1.u, 150, 'and it stays there'); assert.equal(p2.A7.u, 250);
});
test('with a walkway behind the lane the pens still line up at the front', () => {
  const d = barn(lane([{ type: 'fw', n: 6 }, { type: 'gi', n: 2 }])); const r = E.applyOps(d, [{ op: 'set_walkway', room: 'b', lane: 'A', side: 'left', to: 90 }, { op: 'set_walkway', room: 'b', lane: 'A', side: 'right', to: 150 }], { mutate: true }); assert.deepEqual(r.problems, []);
  const p = pens(d); assert.equal(p.A1.u + 150, p.A7.u + 250);
});
test('two lanes back to back share their wall, also where a pen is less deep', () => {
  const d = barn(lane([{ type: 'gi', n: 4 }]), lane([{ type: 'fw', n: 4 }, { type: 'gi', n: 2 }])); const r = E.applyOps(d, [{ op: 'set_walkway', room: 'b', lane: 'A', side: 'left', to: 120 }, { op: 'set_walkway', room: 'b', lane: 'B', side: 'left', to: 0 }, { op: 'set_walkway', room: 'b', lane: 'B', side: 'right', to: 120 }], { mutate: true }); assert.deepEqual(r.problems, []);
  const p = pens(d); assert.equal(p.A1.u + 250, p.B1.u - 150);
});
test('the walls only show where a room ends: never higher than its pens', () => {
  const s = fs.readFileSync(new URL('../ActLayout3JS.dc.html', import.meta.url), 'utf8'), m = /WH: ([\d.]+), WC: ([\d.]+)/.exec(s); assert.ok(m); assert.ok(+m[1] <= 0.9 && +m[2] <= +m[1], m[0]);
});
test('the main door nobody moved opens on the walkway beside the only lane, no wider than that walkway', () => {
  const d = barn(lane([{ type: 'gi', n: 2 }]));
  const r = E.applyOps(d, [{ op: 'set_room_size', room: 'b', w: 600, l: 700 }, { op: 'set_room', room: 'b', aisle: { wall: 0, left: 0, right: 0, front: 0, back: 0 } }], { mutate: true }); assert.deepEqual(r.problems, []);
  const b = d.rooms.find((q) => q.id === 'b'); delete b.doors; delete b.door;
  const g = E.roomGeom(b, E.typesMap(d)), m = g.doors.find((x) => x.main), ln = g.lanes[0];
  assert.equal(ln.x0, 0); assert.equal(ln.x1, 500); assert.ok(m.u > ln.x1, 'the door is at ' + m.u); assert.ok(m.w <= 100, 'and ' + m.w + ' wide');
});
test('one lane in a room with a set size: one walkway of 1.5 m, not two strips of 75 cm', () => {
  const d = barn(lane([{ type: 'gi', n: 2 }])); let r = E.applyOps(d, [{ op: 'set_room_size', room: 'b', w: 650, l: 1200 }, { op: 'fit_walkways', room: 'b' }], { mutate: true }); assert.deepEqual(r.problems, []);
  const g = E.roomGeom(d.rooms.find((q) => q.id === 'b'), E.typesMap(d)); assert.equal(g.lanes[0].x0, 0); assert.ok(g.dW - g.lanes[0].x1 >= 145);
});
test('the cards: units are in the labels, and what is not picked has no controls', () => {
  const s = fs.readFileSync(new URL('../flow.ui.js', import.meta.url), 'utf8');
  assert.ok(s.includes("'Walkway before, m'") && s.includes('width, m') && s.includes('Exact sizes')); assert.ok(/const l2 = !on(?: \|\| one != null)? \? ''/.test(s));
});
