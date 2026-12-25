import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
import * as OLD from './_old.engine.mjs';

const presets = () => [
  { id: 'crate', name: 'Farrowing crate', uses: ['Farrowing'], per: 1, w: 180, l: 270 },
  { id: 'gest', name: 'Gestation stall', uses: ['Gestation'], per: 1, w: 65, l: 210 },
  { id: 'boar', name: 'Boar pen', uses: ['Boars'], per: 1, w: 300, l: 350 }
];
// an empty room (a section, a room with a first length), the three types
function room(extra) {
  const d = E.emptyDoc();
  const ops = [{ op: 'add_zone', id: 'z', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'Farrowing', code: 'FAR', zone: 'z' }].concat(presets().map((p) => Object.assign({ op: 'add_pen_type' }, p)));
  ops.push(Object.assign({ op: 'add_room', id: 'r', name: 'Room 1', section: 's', at: { x: 0, z: 0 }, base: { w: 0, l: 2400 } }, extra || {}));
  const res = E.applyOps(d, ops, { mutate: true });
  assert.deepEqual(res.problems, []);
  return d;
}
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const pens = (d, id) => E.derive(d).room[id || 'r'].pens;
const codes = (d, L) => pens(d).filter((p) => p.code[0] === L).map((p) => p.code);

test('an empty room is 9 x 24 m and a placed lane is an empty lane with a body', () => {
  const d = room();
  const g = E.roomGeom(d.rooms[0], E.typesMap(d));
  assert.equal(g.L, 2400);
  run(d, { op: 'place_lane', room: 'r' });
  assert.equal(d.rooms[0].lanes.length, 1);
  assert.equal(d.rooms[0].lanes[0].name, 'A');
  assert.deepEqual(d.rooms[0].lanes[0].runs, []);
  const g2 = E.roomGeom(d.rooms[0], E.typesMap(d));
  assert.equal(g2.lanes[0].empty, true);
  assert.equal(g2.lanes[0].x1 - g2.lanes[0].x0, 240);
  assert.equal(g2.L, 2400, 'the room keeps its first length');
  assert.equal(pens(d).length, 0);
});

test('S1: drop 12 crates on lane A: A1 to A12, contiguous', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  const r = run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 12 });
  assert.deepEqual(r.info, { lane: 0, name: 'A', run: 0, n: 12, first: 1 });
  const ps = pens(d).filter((p) => p.code[0] === 'A');
  assert.equal(ps.length, 12);
  assert.equal(ps[0].code, 'A1'); assert.equal(ps[11].code, 'A12');
  for (let i = 1; i < 12; i++) assert.equal(Math.round(ps[i].v - ps[i - 1].v), 180);
  assert.ok(E.roomGeom(d.rooms[0], E.typesMap(d)).L >= 190 + 12 * 180 + 90, 'room long enough');
});

test('beside: a second lane a corridor away, on either side, letters kept', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 4 });
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' });
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'left' });
  const g = E.roomGeom(d.rooms[0], E.typesMap(d));
  const x = (n) => g.lanes.find((l) => l.name === n);
  assert.deepEqual(d.rooms[0].lanes.map((l) => l.name), ['C', 'A', 'B']);
  assert.ok(x('C').x1 < x('A').x0 && x('A').x1 < x('B').x0, 'C, A, B from the left wall');
  assert.equal(Math.round(x('B').x0 - x('A').x1), 120);
  assert.equal(codes(d, 'A').length, 4);
});

test('beside works when lane A is on the right (aLeft false)', () => {
  const d = room({ aLeft: false });
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 2 });
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' });
  const g = E.roomGeom(d.rooms[0], E.typesMap(d));
  const a = g.lanes.find((l) => l.name === 'A'), b = g.lanes.find((l) => l.name === 'B');
  assert.ok(b.x0 > a.x1, 'B is to the right of A on screen');
});

test('S2: mirrored pairs on a run; the same each time puts it back', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 6 });
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, pattern: 'mirror-pairs' });
  assert.deepEqual(pens(d).map((p) => p.mirror), [false, true, false, true, false, true]);
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, pattern: 'same' });
  assert.ok(pens(d).every((p) => !p.mirror));
  assert.equal(d.rooms[0].lanes[0].runs[0].pattern, undefined);
});

test('S3: carry on lane D: same name, numbers go on, a 120 cm walkway, dragged to 150', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 10 });
  run(d, { op: 'place_lane', room: 'r', inline: 'A', continue: true });
  assert.equal(d.rooms[0].lanes.length, 1, 'no new lane');
  assert.deepEqual(d.rooms[0].lanes[0].cont, { gap: 120 });
  const g0 = E.roomGeom(d.rooms[0], E.typesMap(d));
  assert.ok(g0.lanes[0].cont && g0.lanes[0].len > 10 * 65 + 120, 'room kept for the next segment');
  const r = run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 8 });
  assert.equal(d.rooms[0].lanes[0].cont, undefined);
  assert.equal(r.info.run, 1, 'the same type does not merge across a walkway');
  assert.equal(r.info.first, 11);
  const ps = pens(d);
  assert.equal(ps.length, 18); assert.equal(ps[17].code, 'A18'); assert.equal(ps[10].code, 'A11');
  assert.equal(Math.round(ps[10].v - ps[9].v), 65 + 120);
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 1, gap: 150 });
  assert.equal(Math.round(pens(d)[10].v - pens(d)[9].v), 65 + 150);
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 1, gap: 0 });
  assert.equal(d.rooms[0].lanes[0].runs.length, 1, 'no walkway: one run again');
  assert.equal(d.rooms[0].lanes[0].runs[0].n, 18);
});

test('S4: a new lane F straight on from lane D, in the same column', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 10 });
  const r = run(d, { op: 'place_lane', room: 'r', inline: 'A' });
  assert.equal(r.info.name, 'B');
  assert.deepEqual(d.rooms[0].lanes[1].inline, { of: 'A', gap: 120 });
  const g = E.roomGeom(d.rooms[0], E.typesMap(d));
  assert.equal(g.lanes[1].x0, g.lanes[0].x0);
  assert.equal(g.lanes[1].voff, g.lanes[0].len + 120);
  run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'gest', n: 5 });
  const ps = pens(d), b1 = ps.find((p) => p.code === 'B1'), a10 = ps.find((p) => p.code === 'A10');
  assert.equal(b1.u, a10.u);
  assert.ok(b1.v > a10.v + 120, 'B1 is past A10 and the walkway');
  assert.equal(Math.round(b1.v - a10.v), 65 + 120);
  assert.throws(() => { const x = E.applyOps(d, [{ op: 'place_lane', room: 'r', inline: 'A' }], { mutate: true }); if (x.problems.length) throw new Error(x.problems[0]); }, /already stands/);
});

test('removing the lane in front takes its in-line lane off its column but keeps its pens', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 3 });
  run(d, { op: 'place_lane', room: 'r', inline: 'A' });
  run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'gest', n: 3 });
  run(d, { op: 'remove', room: 'r', lane: 'A' });
  assert.equal(d.rooms[0].lanes.length, 1);
  assert.equal(d.rooms[0].lanes[0].inline, undefined);
  assert.equal(pens(d).length, 3);
  assert.equal(pens(d)[0].code, 'B1');
});

test('S5: 10 stalls, 1 boar pen, 10 stalls: three runs, contiguous; and an insert at a join', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 10 });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 1 });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 10 });
  const l = d.rooms[0].lanes[0];
  assert.deepEqual(l.runs.map((u) => [u.type, u.n]), [['gest', 10], ['boar', 1], ['gest', 10]]);
  const ps = pens(d);
  assert.equal(ps.length, 21);
  assert.equal(ps[10].type, 'boar');
  assert.equal(ps[11].v - ps[10].v, 300 / 2 + 65 / 2, 'pen centres are half a width apart, no gap');
  // insert at a join: a boar pen between the two runs of a lane of 20 stalls cannot split a run, but can go between two runs
  const e = room();
  run(e, { op: 'place_lane', room: 'r' });
  run(e, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 6 });
  run(e, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 2 });
  run(e, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 1, at: 1 });
  assert.deepEqual(e.rooms[0].lanes[0].runs.map((u) => u.type), ['gest', 'boar', 'crate']);
  run(e, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 2, at: 0 });
  assert.deepEqual(e.rooms[0].lanes[0].runs.map((u) => [u.type, u.n]), [['boar', 2], ['gest', 6], ['boar', 1], ['crate', 2]]);
});

test('the same type dropped after a run joins it', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 6 });
  const r = run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 4 });
  assert.equal(d.rooms[0].lanes[0].runs.length, 1);
  assert.equal(r.info.n, 10);
});

test('set_run: change the count, take the run out, bad numbers explain themselves', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 12 });
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, n: 8 });
  assert.equal(pens(d).length, 8);
  const bad = E.applyOps(d, [{ op: 'set_run', room: 'r', lane: 'A', run: 0, n: 2.5 }], { mutate: true });
  assert.match(bad.problems[0], /whole number/);
  assert.equal(pens(d).length, 8);
  run(d, { op: 'remove_run', room: 'r', lane: 'A', run: 0 });
  assert.equal(pens(d).length, 0);
  assert.equal(d.rooms[0].lanes.length, 1, 'the lane stays, empty');
});

test('move_lane: the corridors on both sides change, never below 0', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 3 });
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' });
  run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 3 });
  run(d, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' });
  const gaps = () => { const g = E.roomGeom(d.rooms[0], E.typesMap(d)); const by = (n) => g.lanes.find((l) => l.name === n); return [Math.round(by('B').x0 - by('A').x1), Math.round(by('C').x0 - by('B').x1)]; };
  assert.deepEqual(gaps(), [120, 120]);
  const r = run(d, { op: 'move_lane', room: 'r', lane: 'B', by: 50 });
  assert.deepEqual(gaps(), [170, 70]);
  assert.equal(r.info.left, 170);
  run(d, { op: 'move_lane', room: 'r', lane: 'B', by: 500 });
  assert.deepEqual(gaps(), [240, 0]);
  run(d, { op: 'move_lane', room: 'r', lane: 'B', by: -500 });
  assert.deepEqual(gaps(), [0, 240]);
  assert.throws(() => { const x = E.applyOps(room(), [{ op: 'move_lane', room: 'r', lane: 'A', by: 10 }], { mutate: true }); if (x.problems.length) throw new Error(x.problems[0]); }, /no lane|not found|nothing to move/i);
});

test('an end row across the back: placed empty, filled by a run', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 2 });
  const r = run(d, { op: 'place_lane', room: 'r', end: 'far' });
  assert.equal(r.info.name, 'B');
  const g = E.roomGeom(d.rooms[0], E.typesMap(d));
  assert.equal(g.ends[0].empty, true);
  run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'gest', n: 4 });
  assert.deepEqual(codes(d, 'B'), ['B1', 'B2', 'B3', 'B4']);
});

test('S10: a room whose size was set by hand: pens past the wall are outside; fit_room makes it longer', () => {
  const d = room();
  run(d, { op: 'set_room_size', room: 'r', w: 700, l: 1500 });
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 12 });
  let rd = E.derive(d).room.r;
  assert.ok(rd.outside > 0, 'some pens do not fit');
  assert.equal(rd.outside, rd.pens.filter((p) => p.outside).length);
  run(d, { op: 'fit_room', room: 'r' });
  rd = E.derive(d).room.r;
  assert.equal(rd.outside, 0);
  const again = E.applyOps(d, [{ op: 'fit_room', room: 'nope' }], { mutate: true });
  assert.equal(again.problems.length, 1);
});

test('an auto-size room grows with its lanes and tells fit_room so', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 40 });
  assert.equal(E.derive(d).room.r.outside, 0);
  assert.ok(E.roomGeom(d.rooms[0], E.typesMap(d)).L > 2400);
  const x = E.applyOps(d, [{ op: 'fit_room', room: 'r' }], { mutate: true });
  assert.match(x.problems[0], /grows to fit/);
});

test('renaming a lane keeps the lanes that stand after it', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 3 });
  run(d, { op: 'place_lane', room: 'r', inline: 'A' });
  run(d, { op: 'set_lane', room: 'r', lane: 'A', name: 'D' });
  assert.equal(d.rooms[0].lanes[1].inline.of, 'D');
  run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'gest', n: 2 });
  assert.equal(pens(d).length, 5);
});

test('every old document gives the same pens as before', () => {
  const files = fs.readdirSync(new URL('../farms/', import.meta.url)).filter((f) => f.endsWith('.json') && !f.endsWith('.ops.json'));
  assert.ok(files.length >= 4);
  const same = (doc, what) => {
    const a = OLD.derive(JSON.parse(JSON.stringify(doc))), b = E.derive(JSON.parse(JSON.stringify(doc)));
    a.rooms.forEach((ra, i) => {
      const rb = b.rooms[i];
      const pick = (ps) => ps.map((p) => [p.code, p.type, Math.round(p.u * 10), Math.round(p.v * 10), Math.round(p.su * 10), Math.round(p.sv * 10), p.mirror, p.front.join(','), p.bad]);
      assert.deepEqual(pick(rb.pens), pick(ra.pens), what + ' ' + ra.name);
      assert.equal(rb.geom.W, ra.geom.W); assert.equal(rb.geom.L, ra.geom.L);
    });
    assert.deepEqual(b.problems, a.problems);
  };
  files.forEach((f) => same(JSON.parse(fs.readFileSync(new URL('../farms/' + f, import.meta.url), 'utf8')), f));
  // a room of the page's own sample farm, with the rows round's differing pens
  const d = E.emptyDoc(); d.types = E.kit();
  E.applyOps(d, [{ op: 'add_zone', id: 'z1', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'S', code: 'S', zone: 'z1' },
    { op: 'add_room', id: 'g', name: 'G', section: 's', at: { x: 0, z: 0 }, lanes: [{ runs: [{ type: 'gest', n: 12 }, { type: 'group', n: 3 }] }, { runs: [{ type: 'crate', n: 5 }, { type: 'boar', n: 1 }, { type: 'crate', n: 5 }], pattern: 'mirror-pairs' }] },
    { op: 'set_pen', room: 'g', pen: 'B3', flip: true }, { op: 'add_pillar', room: 'g', u: 300, v: 700 }], { mutate: true });
  same(d, 'sample');
});

test('add_pen_type keeps the preset, mine and hidden flags', () => {
  const d = room();
  run(d, { op: 'add_pen_type', id: 'ours', name: 'Our crate', uses: ['Farrowing'], per: 1, w: 190, l: 270, preset: 'crate', mine: true });
  const t = d.types.find((x) => x.id === 'ours');
  assert.equal(t.preset, 'crate'); assert.equal(t.mine, true);
});

test('remove_lane takes a lane out with its pens and keeps the other letters', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 4 });
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' });
  run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 3 });
  run(d, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' });
  run(d, { op: 'add_run', room: 'r', lane: 'C', type: 'crate', n: 2 });
  run(d, { op: 'remove_lane', room: 'r', lane: 1 });
  assert.equal(d.rooms[0].lanes.length, 2);
  assert.deepEqual(E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.map((l) => l.name), ['A', 'C']);
  assert.equal(codes(d, 'C').length, 2);
  const bad = E.applyOps(d, [{ op: 'remove_lane', room: 'r', lane: 7 }]);
  assert.equal(bad.problems.length, 1);
  assert.ok(!/Unknown op/.test(bad.problems[0]));
});

test('set_cont changes the walkway of a lane that waits for more pens', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 10 });
  run(d, { op: 'place_lane', room: 'r', inline: 'A', continue: true });
  assert.equal(E.roomGeom(d.rooms[0], E.typesMap(d)).lanes[0].cont.gap, 120);
  run(d, { op: 'set_cont', room: 'r', lane: 'A', gap: 150 });
  assert.equal(E.roomGeom(d.rooms[0], E.typesMap(d)).lanes[0].cont.gap, 150);
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 5 });
  assert.equal(d.rooms[0].lanes[0].runs[1].gap, 150);
  const bad = E.applyOps(d, [{ op: 'set_cont', room: 'r', lane: 'A', gap: 100 }]);
  assert.equal(bad.problems.length, 1);
});

test('a gap squeezed under a walkway joins the runs; set_run gap 0 on release is one clean join', () => {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 5 });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 5, gap: 120 });
  assert.equal(d.rooms[0].lanes[0].runs.length, 2);
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 1, gap: 40 });
  assert.equal(d.rooms[0].lanes[0].runs.length, 2);
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 1, gap: 0 });
  assert.equal(d.rooms[0].lanes[0].runs.length, 1);
  assert.equal(d.rooms[0].lanes[0].runs[0].n, 10);
});

// ---------- part B: pen types with parts, an edited copy, a run split round one pen ----------
const crateParts = () => [
  { kind: 'crate', at: 'left' }, { kind: 'feeder', at: 'front', pos: 50 }, { kind: 'drinker', at: 'front' },
  { kind: 'lamp', at: 'fr' }
];
function twelve() {
  const d = room();
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 12 });
  return d;
}

test('B1: a pen type keeps its parts as data; wrong parts are explained', () => {
  const d = room();
  run(d, { op: 'add_pen_type', id: 'ours', name: 'Our crate', uses: ['Farrowing'], per: 1, w: 180, l: 270, base: 'crate', parts: crateParts().concat([{ kind: 'stalls', at: 'left', n: 6, pos: 50 }]) });
  const t = d.types.find((x) => x.id === 'ours');
  assert.equal(t.base, 'crate');
  assert.equal(t.parts.length, 5);
  assert.deepEqual(t.parts[4], { kind: 'stalls', at: 'left', pos: 50, n: 6 });
  const bad = E.applyOps(d, [{ op: 'set_pen_type', type: 'ours', parts: [{ kind: 'toaster' }] }]);
  assert.equal(bad.problems.length, 1);
  assert.match(bad.problems[0], /toaster/);
  const bad2 = E.applyOps(d, [{ op: 'set_pen_type', type: 'ours', parts: [{ kind: 'lamp', at: 'front' }] }]);
  assert.match(bad2.problems[0], /lamp goes at fl, fr, bl, br/);
  const bad3 = E.applyOps(d, [{ op: 'set_pen_type', type: 'ours', parts: [{ kind: 'stalls', at: 'left', n: 0 }] }]);
  assert.match(bad3.problems[0], /1 to 80/);
  const ok = run(d, { op: 'set_pen_type', type: 'ours', parts: [{ kind: 'gate', at: 'back', pos: 30, turn: 90 }], w: 200 });
  assert.deepEqual(d.types.find((x) => x.id === 'ours').parts, [{ kind: 'gate', at: 'back', pos: 30, turn: 90 }]);
  assert.equal(d.types.find((x) => x.id === 'ours').w, 200);
});

test('B2: copy_pen_type makes an edited copy and leaves the original alone; a hidden copy may share the name', () => {
  const d = twelve();
  const before = JSON.stringify(d.types.find((x) => x.id === 'crate'));
  const r1 = run(d, { op: 'copy_pen_type', type: 'crate', id: 'crate-c4', hidden: true, parts: crateParts() });
  assert.equal(r1.info.type, 'crate-c4');
  const c = d.types.find((x) => x.id === 'crate-c4');
  assert.equal(c.hidden, true);
  assert.equal(c.name, 'Farrowing crate');
  assert.equal(c.from, 'crate');
  assert.equal(c.w, 180);
  assert.equal(c.preset, undefined);
  assert.equal(JSON.stringify(d.types.find((x) => x.id === 'crate')), before, 'the original is unchanged');
  // a kept copy needs a new name
  const bad = E.applyOps(d, [{ op: 'copy_pen_type', type: 'crate', id: 'x1', name: 'Farrowing crate' }]);
  assert.match(bad.problems[0], /already exists/);
  const r2 = run(d, { op: 'copy_pen_type', type: 'crate', id: 'ours', name: 'Our crate', parts: crateParts(), w: 190 });
  const k = d.types.find((x) => x.id === 'ours');
  assert.equal(k.hidden, undefined);
  assert.equal(k.mine, true);
  assert.equal(k.w, 190);
});

test('B3: split_run makes 3 + 1 + 8 round the 4th pen, numbers go on, other runs and rooms keep the type', () => {
  const d = twelve();
  run(d, [{ op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 5 }]);
  const res = run(d, [{ op: 'copy_pen_type', type: 'crate', id: 'c4', hidden: true, parts: crateParts() }, { op: 'split_run', room: 'r', lane: 'A', run: 0, at: 3, type: 'c4' }]);
  const runs = d.rooms[0].lanes[0].runs;
  assert.deepEqual(runs.map((u) => u.type + ':' + u.n), ['crate:3', 'c4:1', 'crate:8']);
  assert.deepEqual(res.info, { lane: 0, name: 'A', run: 1, n: 1, first: 4 });
  assert.equal(codes(d, 'A').length, 12);
  assert.equal(codes(d, 'A')[11], 'A12');
  const ps = pens(d).filter((p) => p.code[0] === 'A');
  assert.equal(ps[3].type, 'c4');
  assert.equal(ps[2].type, 'crate');
  assert.equal(ps[4].type, 'crate');
  assert.deepEqual(d.rooms[0].lanes[1].runs.map((u) => u.type + ':' + u.n), ['crate:5'], 'lane B keeps the original type');
  assert.equal(d.types.find((x) => x.id === 'crate').parts, undefined);
});

test('B4: split_run at the first or last pen makes two runs; same type or a pen outside is refused', () => {
  const d = twelve();
  run(d, [{ op: 'copy_pen_type', type: 'crate', id: 'c1', hidden: true, parts: crateParts() }]);
  run(d, { op: 'split_run', room: 'r', lane: 'A', run: 0, at: 0, type: 'c1' });
  assert.deepEqual(d.rooms[0].lanes[0].runs.map((u) => u.type + ':' + u.n), ['c1:1', 'crate:11']);
  run(d, { op: 'split_run', room: 'r', lane: 'A', run: 1, at: 10, type: 'c1' });
  assert.deepEqual(d.rooms[0].lanes[0].runs.map((u) => u.type + ':' + u.n), ['c1:1', 'crate:10', 'c1:1']);
  assert.match(E.applyOps(d, [{ op: 'split_run', room: 'r', lane: 'A', run: 1, at: 3, type: 'crate' }]).problems[0], /already/);
  assert.match(E.applyOps(d, [{ op: 'split_run', room: 'r', lane: 'A', run: 1, at: 10, type: 'c1' }]).problems[0], /not in that run/);
  // putting the pen back merges the run again
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, type: 'crate' });
  assert.deepEqual(d.rooms[0].lanes[0].runs.map((u) => u.type + ':' + u.n), ['crate:11', 'c1:1']);
});

test('B5: a mirrored run keeps its pairs when it is split (the tail knows where the pairs start)', () => {
  const d = twelve();
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, pattern: 'mirror-pairs' });
  const before = pens(d).filter((p) => p.code[0] === 'A').map((p) => !!p.mirror);
  run(d, [{ op: 'copy_pen_type', type: 'crate', id: 'c3', hidden: true, parts: crateParts() }, { op: 'split_run', room: 'r', lane: 'A', run: 0, at: 2, type: 'c3' }]);
  const after = pens(d).filter((p) => p.code[0] === 'A').map((p) => !!p.mirror);
  assert.deepEqual(after, before, 'every pen is mirrored as before');
  const runs = d.rooms[0].lanes[0].runs;
  assert.equal(runs[2].phase, 1);
  assert.equal(runs[1].phase, undefined);
});

test('B6: apply to the whole run: a copy for the run, others using the original are untouched; undo is one step', () => {
  const d = twelve();
  run(d, [{ op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 5 }]);
  run(d, [{ op: 'copy_pen_type', type: 'crate', id: 'ac', hidden: true, parts: crateParts() }, { op: 'set_run', room: 'r', lane: 'A', run: 0, type: 'ac' }]);
  assert.deepEqual(d.rooms[0].lanes[0].runs.map((u) => u.type), ['ac']);
  assert.deepEqual(d.rooms[0].lanes[1].runs.map((u) => u.type), ['crate']);
  assert.equal(d.types.find((x) => x.id === 'crate').parts, undefined);
});

test('B7: old documents and farms still load: no part fields needed', () => {
  for (const f of ['acres', 'groupgest', 'sketch', 'weaner']) {
    const doc = JSON.parse(fs.readFileSync(new URL('../farms/' + f + '.json', import.meta.url), 'utf8'));
    const g = E.derive(doc);
    assert.ok(g.problems.length >= 0);
    assert.ok(doc.types.every((t) => t.parts === undefined));
  }
});

// ---------- round C (after the walks) ----------
test('C1: a room never grows onto the room beside it (set_room_size with clear, fit_room)', () => {
  const d = room();
  run(d, { op: 'set_room_size', room: 'r', w: 900, l: 2400 });
  const g = E.roomGeom(d.rooms[0], E.typesMap(d));
  run(d, { op: 'add_room', id: 'r2', name: 'Room 2', section: 's', at: { x: d.rooms[0].at.x + g.fw + 60, z: d.rooms[0].at.z }, base: { w: 0, l: 2400 } });
  const before = JSON.stringify(d.rooms[0].outline);
  const bad = E.applyOps(d, [{ op: 'set_room_size', room: 'r', w: 1500, l: 2400, clear: true }], { mutate: true });
  assert.equal(bad.problems.length, 1);
  assert.match(bad.problems[0], /in the way/);
  assert.equal(JSON.stringify(d.rooms[0].outline), before, 'the room is as it was');
  run(d, { op: 'set_room_size', room: 'r', w: 930, l: 2400, clear: true });
  // pens past the wall: fit_room would make the room longer, which also needs clear ground (here it is free along the room)
  run(d, { op: 'set_room_size', room: 'r', w: 900, l: 2400 });
  run(d, { op: 'place_lane', room: 'r' }); run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gest', n: 60 });
  run(d, { op: 'fit_room', room: 'r' });
  assert.ok(d.rooms[0].outline[2][1] >= 2400);
});

test('C2: remove_lane keeps the lanes after it where they were', () => {
  const d = room();
  run(d, { op: 'set_room_size', room: 'r', w: 1500, l: 2400 });
  run(d, { op: 'place_lane', room: 'r' }); run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 3 });
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }); run(d, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 3 });
  run(d, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' }); run(d, { op: 'add_run', room: 'r', lane: 'C', type: 'crate', n: 3 });
  run(d, { op: 'move_lane', room: 'r', lane: 'B', by: 100 });
  const gx = (name) => E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.find((l) => l.name === name);
  const cx0 = gx('C').x0;
  run(d, { op: 'remove_lane', room: 'r', lane: 1 });
  assert.equal(gx('C').x0, cx0, 'C did not jump across to A');
  assert.ok(gx('C').x0 - gx('A').x1 > 0);
});

// ----- paths between rooms -----
test('P1: paths: add (auto and drawn), remove, clear the suggested ones; bad points are refused', () => {
  const d = { rooms: [], zones: [], sections: [], types: [] };
  let r = E.applyOps(d, [{ op: 'add_path', pts: [[0, 0], [500, 0], [500, 0], [500, 800]], auto: true }, { op: 'add_path', pts: [[100, 100], [100, 900]] }], { mutate: true });
  assert.deepEqual(r.problems, []);
  assert.equal(d.paths.length, 2);
  assert.deepEqual(d.paths[0], { id: 'p1', pts: [[0, 0], [500, 0], [500, 800]], auto: true });
  assert.equal(d.paths[1].auto, undefined);
  r = E.applyOps(d, [{ op: 'add_path', pts: [[1, 1]] }, { op: 'add_path', pts: [[0, 0], ['x', 2]] }], { mutate: true });
  assert.equal(r.problems.length, 2);
  r = E.applyOps(d, [{ op: 'clear_auto_paths' }], { mutate: true });
  assert.deepEqual(d.paths.map((p) => p.id), ['p2']);
  r = E.applyOps(d, [{ op: 'remove_path', id: 'p2' }, { op: 'remove_path', id: 'p9' }], { mutate: true });
  assert.equal(d.paths.length, 0); assert.equal(r.problems.length, 1);
});

// ---------- a room whose size was not given grows; a given size stays ----------
const geo = (d, id) => E.roomGeom(d.rooms.find((r) => r.id === (id || 'r')), E.typesMap(d));
const at = (d, u, v, id) => { const r = d.rooms.find((x) => x.id === (id || 'r')); return E.worldAt(r, geo(d, id), u, v); };
const laneX = (d, nm) => { const g = geo(d), ln = g.lanes.find((l) => l.name === nm); return at(d, ln.x0, 0).x; };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1, msg + ': ' + a + ' vs ' + b);
const openRoom = () => { const d = room({ base: { w: 900, l: 2400 } }); return d; };

test('G1: an open room grows to the right for a lane beside on the right; its left wall stays', () => {
  const d = openRoom();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 8 }]);
  const w0 = geo(d).W, left0 = at(d, 0, 0).x;
  ['A', 'B', 'C'].forEach((nm) => run(d, [{ op: 'place_lane', room: 'r', beside: nm, side: 'right' }, { op: 'add_run', room: 'r', lane: String.fromCharCode(nm.charCodeAt(0) + 1), type: 'crate', n: 8 }]));
  assert.ok(geo(d).W > w0, 'it grew: ' + geo(d).W);
  near(at(d, 0, 0).x, left0, 'the left wall stays');
  assert.equal(pens(d).filter((p) => p.outside).length, 0);
  assert.ok(E.applyOps(d, []).problems.length === 0);
});

test('G2: a lane added on the left grows the room to the left: the lanes there stay where they stand', () => {
  const d = openRoom();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 8 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 8 }]);
  run(d, [{ op: 'place_lane', room: 'r', beside: 'B', side: 'right' }, { op: 'add_run', room: 'r', lane: 'C', type: 'crate', n: 8 }]);
  const g0 = geo(d), right0 = at(d, g0.W, 0).x, a0 = laneX(d, 'A');
  const res = run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'left' });
  const g1 = geo(d);
  assert.ok(g1.W > g0.W, 'it grew');
  near(at(d, g1.W, 0).x, right0, 'the right wall stays');
  near(laneX(d, 'A'), a0, 'lane A stays');
  assert.ok(res.changes.some((c) => /grew to/.test(c)), res.changes.join(' | '));
});

test('G3: more pens than the length grow the room away from its door; the door wall stays', () => {
  const d = openRoom();
  run(d, { op: 'place_lane', room: 'r' });
  const front0 = at(d, 0, 0).z;
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 16 });
  assert.ok(geo(d).L > 2400, 'longer: ' + geo(d).L);
  near(at(d, 0, 0).z, front0, 'the door wall stays');
  assert.equal(pens(d).filter((p) => p.outside).length, 0);
});

test('G4: a pinned door stays where it stands when the room grows to the left', () => {
  const d = openRoom();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 8 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 8 }, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' }, { op: 'add_run', room: 'r', lane: 'C', type: 'crate', n: 8 }]);
  run(d, { op: 'move_door', room: 'r', door: 'main', offset: 300 });
  const dd = geo(d).doors.find((x) => x.main), p0 = at(d, dd.offset, 0);
  run(d, { op: 'place_lane', room: 'r', beside: 'A', side: 'left' });
  const d1 = geo(d).doors.find((x) => x.main), p1 = at(d, d1.offset, 0);
  near(p1.x, p0.x, 'door x'); near(p1.z, p0.z, 'door z');
});

test('G5: an open room never grows into another room: the step is refused and nothing changes', () => {
  const d = openRoom();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 8 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'crate', n: 8 }, { op: 'place_lane', room: 'r', beside: 'B', side: 'right' }, { op: 'add_run', room: 'r', lane: 'C', type: 'crate', n: 8 }]);
  const g = geo(d), fp = E.derive(d).room.r;
  void fp;
  const x1 = d.rooms[0].at.x + g.W + 2 * g.TW;
  run(d, { op: 'add_room', id: 'n', name: 'Next room', section: 's', at: { x: x1 + 50, z: d.rooms[0].at.z }, base: { w: 0, l: 2400 } });
  const before = JSON.stringify(d);
  const res = E.applyOps(d, [{ op: 'place_lane', room: 'r', beside: 'C', side: 'right' }], { mutate: true });
  assert.equal(res.problems.length, 1);
  assert.match(res.problems[0], /^Next room is in the way/);
  assert.equal(JSON.stringify(d), before, 'nothing changed');
});

test('G6: a room whose size was given keeps its walls; pens past them are outside', () => {
  const d = room();
  run(d, { op: 'set_room_size', room: 'r', w: 900, l: 2400 });
  // (where its walls stand on the farm: the box round the room takes in the pens that stand out, so its corner may differ)
  const wall = () => { const r = d.rooms[0], g = geo(d); return JSON.stringify([E.worldAt(r, g, 0, 0), E.worldAt(r, g, 900, 2400)].map((q) => [Math.round(q.x), Math.round(q.z)])); }, at0 = wall();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 16 }]);
  assert.equal(wall(), at0, 'it did not move');
  const xs = d.rooms[0].outline.map((p) => p[1]);
  assert.equal(Math.max.apply(0, xs), 2400, 'its walls are as given');
  assert.ok(pens(d).some((p) => p.outside), 'the pens past the wall are outside');
});

test('G7: an open room shrinks back when lanes go, never below its drawn size', () => {
  const d = openRoom();
  run(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'crate', n: 16 }]);
  assert.ok(geo(d).L > 2400);
  run(d, { op: 'remove_lane', room: 'r', lane: 0 });
  assert.equal(geo(d).L, 2400);
  assert.equal(geo(d).W, 900);
});
