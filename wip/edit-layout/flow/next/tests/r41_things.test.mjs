import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';
import { open, kit, T, outlines, clashes } from './pen_steps.mjs';
const farm = () => JSON.parse(fs.readFileSync(new URL('../farms/acres.json', import.meta.url), 'utf8'));
const run = (d, ops) => { const q = E.applyOps(d, ops); assert.deepEqual(q.problems, []); return q.doc; };
const at = (d) => { const r = d.rooms.find((x) => x.id === 'zz'), g = E.roomGeom(r, E.typesMap(d)); return { r, g, L: g.L, lanes: g.v0, row: g.ends.find((e) => e.at === 'door') }; };
const room = (sized, front) => {
  const d = farm(); d.rooms.push(Object.assign({ id: 'zz', name: 'Test', at: { x: 9000, z: 9000 }, lanes: [], aisle: { front: front } }, sized ? { outline: [[0, 0], [1000, 0], [1000, 2000], [0, 2000]] } : { base: { w: 900, l: 2400 } }));
  const sp = (id, l) => ({ op: 'add_pen_type', id: id, name: id, uses: ['Gestation'], perPen: { Gestation: 1 }, w: 240, l: l, space: true });
  return run(d, [sp('feed', 240), sp('wash', 300), sp('deep', 1500), { op: 'place_lane', room: 'zz' }, { op: 'add_run', room: 'zz', lane: 0, type: 'feed', n: 1 }]);
};
for (const sized of [false, true]) test('E28: a row by the door stands right inside it and the lanes far from it stay, room ' + (sized ? 'with a set size' : 'that grows'), () => {
  const d0 = room(sized, 1600), a = at(d0); assert.equal(a.lanes, 1600);
  const e = at(run(d0, [{ op: 'place_lane', room: 'zz', end: 'door' }])); assert.equal(e.row.v0, 190); assert.equal(e.lanes, 1600, 'also while it is empty');
  const d1 = run(d0, [{ op: 'place_lane', room: 'zz', end: 'door' }, { op: 'add_run', room: 'zz', lane: 1, type: 'wash', n: 1 }].concat(sized ? [{ op: 'fit_walkways', room: 'zz', soft: true }] : [])), b = at(d1);
  assert.equal(b.row.v0, 190); assert.equal(b.lanes, 1600); assert.equal(b.L, a.L, 'the room keeps its length');
  const c = at(run(d1, [{ op: 'remove_end_row', room: 'zz', end: 0 }])); assert.equal(c.lanes, 1600, 'deleted again, they still stand there'); assert.equal(c.L, a.L);
});
test('E28: with the usual walkway at the door the lanes move back for the row, and forward again', () => {
  const d0 = room(false, 190), d1 = run(d0, [{ op: 'place_lane', room: 'zz', end: 'door' }, { op: 'add_run', room: 'zz', lane: 1, type: 'wash', n: 1 }]), b = at(d1);
  assert.equal(b.row.v0, 190); assert.equal(b.lanes, 190 + 300 + 100); assert.equal(at(run(d1, [{ op: 'remove_end_row', room: 'zz', end: 0 }])).lanes, 190);
});
test('E28: pens deeper than the free floor push the lanes back by what is missing only', () => {
  const b = at(run(room(false, 1600), [{ op: 'place_lane', room: 'zz', end: 'door' }, { op: 'add_run', room: 'zz', lane: 1, type: 'deep', n: 1 }]));
  assert.equal(b.row.v0, 190); assert.equal(b.lanes, 190 + 1500 + 100);
});
// ----- the pen editor: what is reckoned is what is drawn -----
const E4 = (ed, parts) => ({ base: ed.base, w: ed.w, l: ed.l, parts: parts || ed.parts });
const span = (us) => { const v = [].concat(...us.map((u) => u.h || u.q)); return { x0: Math.min(...v.map((q) => q[0])), x1: Math.max(...v.map((q) => q[0])), z0: Math.min(...v.map((q) => q[1])), z1: Math.max(...v.map((q) => q[1])) }; };
const tall = (c, ed, i) => { const b = kit.buildPen(c.flEdSpec(ed)); b.root.updateMatrixWorld(true); const x = new T.Box3().setFromObject(b.fits['p' + i]); return [x.min.y, x.max.y]; };
test('twin crate: the trough and the nipple of both sows count', () => {
  const { c, ed } = open('twin'), L = c.flEdLines(E4(ed)); [0, 1].forEach((i) => { const s = span(L[i]); assert.ok(s.x0 < -70 && s.x1 > 120, JSON.stringify(s)); });
  const meets = (x) => { const g = { kind: 'thing', at: 'floor', opt: { w: 20, l: 20, h: 60, x, z: 90 }, uid: 50 }, q = c.flEdLines(E4(ed, ed.parts.concat([g]))), n = q.length - 1; return [0, 1].map((i) => q[i].some((a) => q[n].some((b) => c.flEdDeep(a.q, b.q) > 3))); };
  assert.deepEqual(meets(105), meets(-105)); assert.equal(meets(105)[0], true); assert.deepEqual(meets(0), [false, false]);
  // their sizes on the card are those of the drawing, and both take a new one
  const rw = (i) => Object.fromEntries(c.flEdSizes(ed, i).map((r) => [r.k, r.v])), s0 = () => { const u = c.flEdLines(E4(ed))[0], a = span(u.slice(0, u.length / 2)), b = span(u.slice(u.length / 2)); return [a.x1 - a.x0, b.x1 - b.x0].map(Math.round); };
  assert.equal(rw(0).l, 46); assert.deepEqual(s0(), [46, 46]); ed.sel = 0; c.flEdPartSize('l', 30); assert.equal(rw(0).l, 30); assert.deepEqual(s0(), [30, 30]); assert.deepEqual(c.flEdKinds(ed, ed.parts[0]).map((q) => q[0]), ['trough', 'liquid']);
  // a second trough on that wall is one trough, not one for each sow
  const two = c.flEdLines(E4(ed, ed.parts.concat([{ kind: 'drinker', at: 'front', pos: 50, opt: { type: 'nipple' }, uid: 51 }]))).pop(); assert.ok(span(two).x1 - span(two).x0 < 40);
});
test('a wall, a fence and anything else are reckoned as high as they are drawn, on straw and on a step too', () => {
  for (const base of ['custom', 'sick', 'straw', 'flatdeck', 'nursery']) for (const wallH of [0, 60, 130]) for (const up of [0, 40, 120]) { const { c, ed } = open(base); if (wallH) ed.wallH = wallH;
    ed.parts = [{ kind: 'area', at: 'floor', opt: { w: 100, l: 100, x: -20, z: -20, fence: 'all', floor: 'solid', ...(up ? { up } : {}) }, uid: 1 }, { kind: 'wall', at: 'floor', opt: { w: 60, l: 5, x: 40, z: ed.l / 2 - 40 }, uid: 2 }, { kind: 'thing', at: 'floor', opt: { w: 30, l: 30, h: 50, x: -40, z: ed.l / 2 - 40 }, uid: 3 }];
    const L = c.flEdLines(E4(ed)); [0, 1, 2].forEach((i) => { const r = tall(c, ed, i), hi = Math.max(...L[i].map((u) => u.b)), lo = Math.min(...L[i].map((u) => u.a)); assert.ok(Math.abs(hi - r[1]) < 0.6, [base, wallH, up, i, hi, r[1]].join()); if (i || up <= 60) assert.ok(Math.abs(lo - r[0]) < 0.6, [base, wallH, up, i, lo, r[0]].join()); }); }
});
test('the walls typed higher stop under the drinker that hangs above an inner wall', () => {
  const { c, ed, said } = open('custom'); ed.wallH = 40; ed.parts = [{ kind: 'drinker', at: 'left', pos: 50, opt: { type: 'bowl', h: 75 }, uid: 1 }, { kind: 'wall', at: 'floor', opt: { w: 200, l: 5, x: -ed.w / 2 + 100, z: 0 }, uid: 2 }];
  c.flEdWallSet(120); assert.ok(ed.wallH > 50 && ed.wallH < 70, String(ed.wallH)); assert.match(said.join(), /There is room for [\d.]+ m here/); assert.deepEqual(clashes(c, ed), {}); const h = ed.wallH, n = ed.hist.length; c.flEdWallSet(120); assert.equal(ed.wallH, h); assert.equal(ed.hist.length, n);
  c.flEdWallSet(45); assert.equal(ed.wallH, 45); c.flEdUndo(); assert.equal(ed.wallH, h); ed.parts = ed.parts.slice(0, 1); c.flEdWallSet(120); assert.equal(ed.wallH, 120);
});
test('the numbers on the card are those of the drawing', () => {
  const look = (part, more) => { const { c, ed, said } = open('custom'); ed.parts = [Object.assign({ uid: 1 }, part)].concat(more || []); c.flEdAfter(); const row = (k) => (c.flEdSizes(ed, 0).concat(c.flEdPlaceRows(ed, 0)).find((r) => r.k === k) || {}).v, s = span(outlines(c, ed)[0].u); ed.sel = 0; return { c, ed, said, row, z: s.z0 + ed.l / 2, m: (s.z0 + s.z1) / 2 + ed.l / 2, l: s.z1 - s.z0, w: s.x1 - s.x0 }; }, near = (a, b, t) => assert.ok(Math.abs(a - b) <= t, a + ' ' + b);
  // several drop feeders hang spread over the wall: there is no one place to give
  const d = look({ kind: 'feeder', at: 'left', pos: 80, opt: { type: 'drop', n: 3 } }); assert.equal(d.row('pz'), undefined); assert.ok(look({ kind: 'feeder', at: 'left', pos: 80, opt: { type: 'drop', n: 1 } }).row('pz') > 0);
  // a drinker that stepped aside for a trough
  for (const pos of [30, 45, 50, 60]) for (const n of [1, 2]) { const a = look({ kind: 'drinker', at: 'left', pos, opt: { type: 'nipple', n } }, [{ kind: 'feeder', at: 'left', pos: 50, opt: { type: 'trough', n: 1 }, uid: 9 }]); near(a.row('pz'), a.m, 2); }
  for (const n of [2, 3]) { const a = look({ kind: 'drinker', at: 'left', pos: 80, opt: { type: 'tank', n } }); near(a.row('pz'), a.z, 2); }
  // a two-sided trough
  for (const type of ['trough', 'liquid']) for (const w of [0, 24, 41]) { const a = look({ kind: 'feeder', at: 'left', pos: 50, opt: Object.assign({ type, n: 1, shared: true }, w ? { w } : {}) }); near(a.row('w'), a.w, 1); a.c.flEdPartSize('w', 71); near(a.row('w'), 71, 1); assert.equal(a.ed.parts[0].opt.w, 34); near(span(outlines(a.c, a.ed)[0].u).x1 - span(outlines(a.c, a.ed)[0].u).x0, 71, 1); assert.equal(look({ kind: 'feeder', at: 'left', pos: 50, opt: { type, n: 1, w: 34 } }).row('w'), 34); }
  // a trough with dividers is as long as its places, and as long as it was typed
  for (const n of [1, 2, 5]) for (const l of [0, 200]) { const a = look({ kind: 'feeder', at: 'left', pos: 50, opt: Object.assign({ type: 'spaces', n }, l ? { l } : {}) }); near(a.row('l'), a.l, 3); }
});
