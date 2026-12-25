// Round 9, the pen agent: real heights, pair types, part sizes, a pen that fits its stalls, stall numbers
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as E from '../layout.engine.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = fs.readFileSync(path.join(DIR, 'ActLayout3JS.dc.html'), 'utf8');
const PEN_KIT = (0, eval)(HTML.slice(HTML.indexOf('const PEN_KIT = (function () {'), HTML.indexOf('class Component extends DCLogic')) + ';PEN_KIT');
const T = await import(pathToFileURL(path.join(DIR, 'vendor', 'three.module.min.js')).href);
// the editor and the room's stall numbers, on a bare prototype (their screen parts are not called here)
class Component {}
const src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
new Function('Component', 'PEN_KIT', src('flow.ed.js') + '\n' + src('flow.deco.js'))(Component, PEN_KIT);
const C = (types) => { const c = Object.create(Component.prototype); c.M = () => ({ types: types || [] }); return c; };

function room() {
  const d = E.emptyDoc();
  const ops = [{ op: 'add_zone', id: 'z', name: 'Z', code: 'Z1' }, { op: 'add_section', id: 's', name: 'Grow', code: 'GRO', zone: 'z' },
    { op: 'add_pen_type', id: 'grow', name: 'Grow pen', uses: ['Finishing'], per: 20, w: 245, l: 425, preset: 'grow' },
    { op: 'add_room', id: 'r', name: 'Room 1', section: 's', at: { x: 0, z: 0 }, base: { w: 0, l: 2400 } }];
  const res = E.applyOps(d, ops, { mutate: true }); assert.deepEqual(res.problems, []); return d;
}
const run = (d, ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, [], JSON.stringify(ops)); return r; };
const bad = (d, ops) => E.applyOps(d, [].concat(ops), { mutate: false }).problems;
const pens = (d) => E.derive(d).room.r.pens;

// ---------- the document ----------
test('a pen type keeps its wall height and whether it is a pair; a wall height is 30 to 250 cm', () => {
  const d = room();
  run(d, { op: 'add_pen_type', id: 'gp', name: 'Grow pair', uses: ['Finishing'], per: 20, w: 245, l: 425, base: 'grow', wallH: 95, pair: true, mine: true });
  const t = d.types.find((x) => x.id === 'gp');
  assert.equal(t.wallH, 95); assert.equal(t.pair, true);
  assert.ok(bad(d, { op: 'add_pen_type', id: 'x', name: 'Too high', uses: ['Finishing'], per: 20, w: 245, l: 425, wallH: 400 }).length);
  assert.ok(bad(d, { op: 'add_pen_type', id: 'y', name: 'Too low', uses: ['Finishing'], per: 20, w: 245, l: 425, wallH: 10 }).length);
  run(d, { op: 'set_pen_type', type: 'gp', wallH: 110 });
  assert.equal(d.types.find((x) => x.id === 'gp').wallH, 110);
  run(d, { op: 'copy_pen_type', type: 'gp', id: 'gp2', hidden: true, wallH: 100 });
  const c = d.types.find((x) => x.id === 'gp2'); assert.equal(c.wallH, 100); assert.equal(c.pair, true);
});

test('a lane of a pair type: every second pen is mirrored, so the two pens of a pair meet at the wall they share', () => {
  const d = room();
  run(d, { op: 'add_pen_type', id: 'gp', name: 'Grow pair', uses: ['Finishing'], per: 20, w: 245, l: 425, base: 'grow', pair: true });
  run(d, { op: 'place_lane', room: 'r' });
  run(d, { op: 'add_run', room: 'r', lane: 'A', type: 'gp', n: 6 });
  const ps = pens(d);
  assert.deepEqual(ps.map((p) => p.code), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']);
  // the first pen of each pair as drawn, the second mirrored onto it: the same as mirrored pairs
  assert.deepEqual(ps.map((p) => !!p.mirror), [false, true, false, true, false, true]);
  // a plain type in the same lane stays as it was
  run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, type: 'grow' });
  assert.ok(pens(d).every((p) => !p.mirror));
});

// ---------- the pen kit: real heights and part sizes ----------
const kit = PEN_KIT.PenKit(T);
const frameTop = (sp, opts) => {
  const b = kit.buildPen(sp, opts); b.root.updateMatrixWorld(true); let top = 0;
  b.root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    let n = o.userData.fid, p = o.parent; while (!n && p) { n = p.userData && p.userData.fid; p = p.parent; }
    if (n && !/^(crate|stalls|sep|kennels?|pb.*|pg.*)$/.test(n)) return; // walls, stalls and crates (not feed lines, drinkers or lamps)
    const bb = new T.Box3().setFromObject(o); if (isFinite(bb.max.y)) top = Math.max(top, bb.max.y);
  });
  return Math.round(top);
};
test('stalls, crates and pen walls stand at real heights (about 1 m; boar 110 cm; walls at the wall height)', () => {
  const FLOOR = 6;
  for (const id of ['gest', 'free', 'gstalls', 'fstalls', 'crate', 'swing', 'diag', 'ffarrow']) assert.ok(frameTop(PEN_KIT.mkSpec(id, 1).spec) <= 100 + FLOOR + 1, id);
  for (const id of ['grow', 'wtf', 'gilt', 'sick', 'nursery', 'boar', 'straw']) { const sp = PEN_KIT.mkSpec(id, 1).spec; assert.ok(frameTop(sp) <= sp.wallH + FLOOR + 1, id + ' ' + frameTop(sp) + ' over ' + sp.wallH); }
  assert.equal(PEN_KIT.mkSpec('boar', 1).spec.wallH, 110);
  assert.equal(PEN_KIT.mkSpec('straw', 1).spec.wallH, 100);
});
test('the wall height on a pen type sets the walls', () => {
  const t = { id: 'b', name: 'Boar', uses: ['Boars'], w: 300, l: 350, preset: 'boar', wallH: 90 };
  const sp = PEN_KIT.specForType(t); assert.equal(sp.wallH, 90);
  assert.ok(frameTop(sp) <= 90 + 7);
});
test('in a room a tile shrunk for its aisle is still built at the pen type\'s own size', () => {
  const t = { id: 'g', name: 'Grow', uses: ['Finishing'], w: 245, l: 425, preset: 'grow' };
  const sp = PEN_KIT.specForType(t), w0 = sp.w; sp.w = Math.round(w0 - Math.min(10, 0.16 * w0)); sp.l = sp.l - 14;
  const b = kit.buildPen(sp); const bb = new T.Box3().setFromObject(b.root);
  assert.ok(Math.abs((bb.max.x - bb.min.x) - 245) < 8, 'width ' + (bb.max.x - bb.min.x));
});
test('a part\'s own size reaches the model: stall height, trough length', () => {
  const parts = [{ kind: 'stalls', at: 'left', n: 4, opt: { h: 120 } }, { kind: 'feeder', at: 'front', opt: { type: 'trough', n: 1, l: 120 } }];
  const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('gstalls', 1).spec, parts, 520, 300);
  assert.equal(sp.banks[0].sh, 120);
  assert.equal(sp.feeders[0].len, 120);
  const b = kit.buildPen(sp); b.root.updateMatrixWorld(true); const bank = b.fits.p0; assert.ok(bank, 'the bank is tagged');
  const top = new T.Box3().setFromObject(bank).max.y; assert.ok(top >= 120 && top <= 128, 'bank top ' + top);
});

// ---------- the editor: pairs go in by two; a pen fits its stalls ----------
test('flTypeStep: a pair goes into a lane two at a time', () => {
  const c = C([{ id: 'gp', pair: true }, { id: 'grow' }]);
  assert.equal(c.flTypeStep('gp'), 2); assert.equal(c.flTypeStep('grow'), 1); assert.equal(c.flTypeStep('nope'), 1);
  assert.equal(c.flTypeNote('gp'), 'Pair: two pens built together'); assert.equal(c.flTypeNote('grow'), '');
});
test('a pen with a row of stalls fits them along the row; across it never goes below the stalls', () => {
  const c = C();
  const left = [{ kind: 'stalls', at: 'left', n: 6 }];
  const a = c.flEdFitSize(left, 520, 900);
  assert.equal(a.w, 520); assert.equal(a.l, c.flEdNeed(left).l); assert.ok(a.l < 900);
  const b = c.flEdFitSize([{ kind: 'stalls', at: 'left', n: 8 }], 520, a.l);
  assert.equal(b.l - a.l, 130); // two more stalls, two stall widths
  const front = [{ kind: 'stalls', at: 'front', n: 6, opt: { w: 70 } }];
  const f = c.flEdFitSize(front, 999, 600);
  assert.equal(f.w, c.flEdNeed(front).w); assert.ok(f.w >= 6 * 70);
  assert.deepEqual(c.flEdFitAx(front), { w: true, l: false });
});

// ---------- the room: stall numbers ----------
test('stall numbers: 1..X in each pen, from the first-pen end along the feeding side; a second row carries on from the same end', () => {
  const t = { id: 'two', name: 'Two rows', uses: ['Gestation'], w: 400, l: 600, base: 'gstalls', parts: [{ kind: 'stalls', at: 'front', n: 3, pos: 50 }, { kind: 'stalls', at: 'back', n: 3, pos: 50 }] };
  const c = C([t]);
  // a pen whose front faces +x (plan), its lane running along +z from A1
  const pen = { code: 'A1', t: 'two', front: [1, 0], along: [0, -1], x: 0, z: 0, mirror: false };
  const tags = c.flSnBuild({ pens: [pen] });
  assert.deepEqual(tags.map((q) => q.n), [1, 2, 3, 4, 5, 6]);
  const fz = -pen.front[1], fx = pen.front[0], ax = pen.along[0], az = -pen.along[1];
  const fr = (q) => (q.x - pen.x) * fx + (q.z - pen.z) * fz, al = (q) => (q.x - pen.x) * ax + (q.z - pen.z) * az;
  // the first row is the one on the feeding side
  assert.ok(tags.slice(0, 3).every((q) => fr(q) > 0) && tags.slice(3).every((q) => fr(q) < 0));
  // each row runs from the first-pen end
  [tags.slice(0, 3), tags.slice(3)].forEach((r) => { assert.ok(al(r[0]) < al(r[1]) && al(r[1]) < al(r[2])); });
  // a type with no stalls has no numbers
  assert.equal(C([{ id: 'g', name: 'G', uses: ['Finishing'], w: 245, l: 425, preset: 'grow' }]).flSnBuild({ pens: [Object.assign({}, pen, { t: 'g' })] }).length, 0);
});

test('a gate may stand on the pen’s floor, in a wall there', () => {
  const g = E.normParts([{ kind: 'wall', at: 'floor', opt: { w: 400, l: 5, x: 0, z: 0 } }, { kind: 'gate', at: 'middle', opt: { x: 50, z: 0, side: 'front', w: 80 } }], 'Pen');
  assert.equal(g[1].at, 'middle'); assert.equal(g[1].opt.x, 50);
});
