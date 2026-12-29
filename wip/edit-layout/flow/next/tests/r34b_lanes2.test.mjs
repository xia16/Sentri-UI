// Round 34, second pass, lanes: a lane takes its depth from the floor it is put into, what stood against a wall stays there, a row across beside a long lane
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const TY = [{ id: 'gest', name: 'Stall', w: 65, l: 210 }, { id: 'nurs', name: 'Nursery', w: 150, l: 140 }, { id: 'deep', name: 'Deep pen', w: 180, l: 300 }, { id: 'wide', name: 'Wide pen', w: 240, l: 480 }].map((t) => Object.assign(t, { uses: ['Gestation'], perPen: { Gestation: 1 } }));
// a room with a set size: its lanes [name, type, pens, the walkway before it (auto: nobody gave it)], counted from the left wall, whichever way the letters run
const room = (W, L, lanes, aisle, turned) => { const ls = lanes.map((l, i) => { const o = { name: l[0], runs: [{ type: l[1], n: l[2] }] }, g = turned ? lanes[i + 1] : l; if (g && g[3] != null) { o.gap = g[3]; if (g[4]) o.gapAuto = g[3]; } return o; }); if (turned) ls.reverse(); if (ls[0]) { delete ls[0].gap; delete ls[0].gapAuto; }
  return { schema: 'layout/1', types: JSON.parse(JSON.stringify(TY)), sections: [], zones: [], rooms: [Object.assign({ id: 'r', name: 'R', section: '', at: { x: 0, z: 0 }, rot: 0, outline: [[0, 0], [W, 0], [W, L], [0, L]], doors: [{ wall: 0, offset: Math.round(W / 2), main: true, auto: true }], lanes: ls, aisle: aisle }, turned ? { aLeft: false } : {})] }; };
const fit = { op: 'fit_walkways', soft: true }, run = (d, ...ops) => { const q = E.applyOps(d, ops.concat(fit).map((o) => Object.assign({ room: 'r' }, o))); assert.deepEqual(q.problems, []); return q.doc; };
const geom = (d) => E.roomGeom(d.rooms[0], E.typesMap(d)), at = (d) => { const o = {}; geom(d).lanes.forEach((l) => { o[l.name] = [Math.round(l.x0), Math.round(l.x1)]; }); return o; };
const same = (a, b, names, say) => names.forEach((n) => assert.deepEqual(a[n], b[n], say + ': lane ' + n + ' stays'));

test('a lane put into a wide walkway takes its depth from that walkway: the other lanes stay where they stand', () => {
  for (const turned of [false, true]) for (const wide of [290, 330, 390, 450, 700]) for (const type of ['gest', 'nurs']) {
    const W = 120 + 210 + 120 + 210 + wide + 210, d = room(W, 1260, [['A', 'gest', 17], ['C', 'gest', 17, 120, true], ['B', 'gest', 17, wide]], { left: 120, auto: { left: 120 }, right: 0, front: 105, back: 50 }, turned), was = at(d), say = wide + ' cm, ' + type + (turned ? ', turned' : '');
    assert.equal(geom(d).dW, W);
    for (const to of [{ beside: 'C', side: 'right' }, { beside: 'B', side: 'left' }]) {
      const e = run(d, Object.assign({ op: 'place_lane', name: 'D' }, to)), a = at(e); same(a, was, ['A', 'B', 'C'], say + ', empty'); assert.ok(a.D[0] >= a.C[1] && a.D[1] <= a.B[0], say);
      const f = run(e, { op: 'add_run', lane: 'D', type: type, n: 6 }), b = at(f); same(b, was, ['A', 'B', 'C'], say); assert.ok(Math.max(b.D[0] - b.C[1], b.B[0] - b.D[1]) >= 60, say + ': there is a walkway beside it'); assert.ok([b.D[0] - b.C[1], b.B[0] - b.D[1]].every((x) => x === 0 || x >= 40), say + ': no strip that is no walkway'); assert.ok(f.rooms[0].lanes.every((l) => l.hold == null && l.split == null));
      same(at(run(f, { op: 'remove_lane', lane: E.rowNames(f.rooms[0]).indexOf('D') })), was, ['A', 'B', 'C'], say + ', taken out again');
    }
  }
});
test('between two lanes that stand close, the lanes next to it move over into the walkway that was made wide', () => {
  for (const turned of [false, true]) { const d = room(1260, 1260, [['A', 'gest', 17], ['C', 'gest', 17, 120, true], ['B', 'gest', 17, 390]], { left: 120, auto: { left: 120 }, right: 0, front: 105, back: 50 }, turned), was = at(d), a = at(run(d, { op: 'place_lane', name: 'D', beside: 'A', side: 'right' }, { op: 'fill_lane', lane: 'D', like: 'A' })); same(a, was, ['A', 'B'], 'turned ' + turned); assert.deepEqual([a.D[0], a.C[0]], [450, 780]); }
});
test('a second lane goes into a small room when there is floor for it, on either side, as deep as the first', () => {
  for (const left of [true, false]) { const d = room(400, 550, [['A', 'nurs', 3]], left ? { wall: 0, left: 0, right: 260, front: 0, back: 0 } : { wall: 0, left: 260, right: 0, front: 0, back: 0 }), was = at(d), e = run(d, { op: 'place_lane', name: 'B', beside: 'A', side: left ? 'right' : 'left' }); assert.ok(geom(e).dW <= 400, 'it fits: ' + geom(e).dW); same(at(e), was, ['A'], 'left ' + left);
    const f = run(e, { op: 'fill_lane', lane: 'B', like: 'A' }), b = at(f); same(b, was, ['A'], 'filled'); assert.deepEqual(b.B, left ? [260, 400] : [0, 140], 'against the other wall, the walkway between'); }
});
test('pens that get less deep, or deeper, stay against their wall and the other lanes stay: the walkway beside them takes the difference', () => {
  const size = (d, lane, l) => run(d, { op: 'set_pen_size', lane: lane, run: 0, l: l });
  for (const right of [true, false]) { const d = room(400, 550, [['A', 'gest', 3]], right ? { wall: 0, left: 190, right: 0 } : { wall: 0, left: 0, right: 190 }), a = at(size(d, 'A', 140)); assert.deepEqual(a.A, right ? [260, 400] : [0, 140]); assert.deepEqual(at(size(size(d, 'A', 140), 'A', 210)), at(d), 'and back'); assert.deepEqual(at(size(size(d, 'A', 500), 'A', 210)), at(d), 'typed too deep, and back'); }
  for (const turned of [false, true]) { const d = room(1000, 1260, [['A', 'gest', 9], ['B', 'gest', 9, 180], ['C', 'gest', 9, 190]], { left: 0, right: 0, front: 105, back: 50 }, turned), was = at(d); assert.equal(geom(d).dW, 1000);
    for (const n of ['A', 'B', 'C']) { const e = size(d, n, 150), a = at(e); same(a, was, ['A', 'B', 'C'].filter((x) => x !== n), n + ' less deep'); assert.equal(n === 'C' ? a.C[1] : a[n][0], n === 'C' ? 1000 : was[n][0], n + ' keeps its side'); assert.deepEqual(at(size(e, n, 210)), was, n + ' as deep as before'); } }
});
test('pens deeper than the floor they are put into: the lanes move over when the room has more floor, each with a walkway', () => {
  const d = room(2550, 1500, [['A', 'gest', 9], ['B', 'deep', 7, 320], ['C', 'gest', 9, 120, true]], { left: 0, right: 1190, auto: { right: 1190 }, front: 105, back: 50 }), e = run(d, { op: 'place_lane', name: 'D', beside: 'A', side: 'right' }), f = run(e, { op: 'add_run', lane: 'D', type: 'wide', n: 3 }), g = geom(f), c = g.lanes.slice().sort((x, y) => x.x0 - y.x0); assert.ok(g.dW <= 2550);
  assert.equal(c.map((l) => l.name).join(''), 'ADBC'); c.slice(1).forEach((l, k) => assert.ok(l.x0 - c[k].x1 >= 60, 'a walkway before ' + l.name + ': ' + (l.x0 - c[k].x1)));
});
test('pens made so deep that nobody could walk beside them: the next lane moves over when there is floor behind it', () => {
  const d = room(900, 1260, [['A', 'gest', 9, null], ['B', 'gest', 9, 200]], { left: 0, right: 280, front: 105, back: 50 }), size = (l) => at(run(d, { op: 'set_pen_size', lane: 'A', run: 0, l: l })); assert.deepEqual(size(310), { A: [0, 310], B: [410, 620] }); assert.deepEqual(size(390), { A: [0, 390], B: [590, 800] });
});
test('pens stand past the wall and are made less deep: the lanes behind them come in', () => {
  const d = room(900, 1260, [['A', 'gest', 9, null], ['B', 'gest', 9, 200], ['C', 'gest', 9, 190]], { left: 0, right: 0, front: 105, back: 50 }), was = geom(d).dW, e = run(d, { op: 'set_pen_size', lane: 'A', run: 0, l: 100 }); assert.equal(was, 1020); assert.ok(geom(e).dW <= 910, 'needs ' + geom(e).dW);
});
test('a row across is deleted: the others stand where they stood', () => {
  const d = room(1080, 2340, [['A', 'deep', 13], ['B', 'gest', 14, 120], ['C', 'gest', 10, 90]], { wall: 0, left: 0, right: 150, front: 0, back: 0 }); d.rooms[0].ends = ['D', 'E', 'F'].map((n) => ({ at: 'far', name: n, gap: 266, gapAuto: 266, runs: [{ type: 'gest', n: 10 }] }));
  const rows = (x) => { const o = {}; geom(x).ends.forEach((e) => { o[e.name] = [e.v0, e.u0]; }); return o; }, was = rows(d); ['D', 'E', 'F'].forEach((n, k) => { const r = rows(E.applyOps(d, [{ op: 'remove_end_row', room: 'r', end: k }]).doc); Object.keys(r).forEach((m) => assert.ok(Math.abs(r[m][0] - was[m][0]) <= 8 && r[m][1] === was[m][1], n + ' deleted, ' + m + ' stays: ' + was[m] + ' -> ' + r[m])); assert.equal(Object.keys(r).length, 2); });
});
test('a row across goes beside a lane that is as long as the room, and takes as many pens as fit there', () => {
  const d = room(1080, 2340, [['A', 'deep', 13], ['B', 'gest', 14, 120], ['C', 'gest', 10, 90]], { wall: 0, left: 0, right: 150, front: 0, back: 0 }), e = geom(run(d, { op: 'place_lane', end: 'far', name: 'D' })).ends[0]; assert.equal(e.wide, 780); assert.ok(e.v0 >= 14 * 65 && e.v0 + e.depth <= 2345 && e.u0 >= 300 && e.u0 + e.len <= 1080, JSON.stringify(e));
  const f = geom(run(d, { op: 'place_lane', end: 'far', name: 'D' }, { op: 'add_run', lane: 'D', type: 'gest', n: 12 })).ends[0]; assert.equal(f.wide, 780); assert.ok(f.v0 + f.depth <= 2345 && f.u0 >= 300 && f.u0 + f.len <= 1080, JSON.stringify(f));
  const free = room(1080, 2900, [['A', 'deep', 13], ['B', 'gest', 14, 120]], { wall: 0, left: 0, right: 0, front: 0, back: 0 }); assert.equal(geom(run(free, { op: 'place_lane', end: 'far', name: 'D' })).ends[0].wide, undefined, 'with floor behind the longest lane it goes there, as before');
});
test('more than one of a name that ends in y', () => {
  const src = fs.readFileSync(new URL('../flow.ui.js', import.meta.url), 'utf8'), line = src.split('\n').find((l) => l.startsWith('function penWord')), penWord = new Function(line + '\nreturn penWord;')();
  assert.equal(penWord('Flat-deck nursery', 9), '9 flat-deck nurseries'); assert.equal(penWord('Flat-deck nursery', 1), '1 flat-deck nursery'); assert.equal(penWord('Nursery pen', 14), '14 nursery pens'); assert.equal(penWord('Lying bay', 2), '2 lying bays'); assert.equal(E.typeInfo({ name: 'Flat-deck nursery', uses: ['Nursery'], perPen: { Nursery: 25 } }).s2, 'flat-deck nurseries');
});
