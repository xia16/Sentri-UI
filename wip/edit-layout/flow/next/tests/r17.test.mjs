// Round 17: real pens rebuilt by hand. A pen the other way round, a crate on both axes, gate leaves, a shared round feeder, wire mesh
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as E from '../layout.engine.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), HTML = src('ActLayout3JS.dc.html');
const PEN_KIT = (0, eval)(HTML.slice(HTML.indexOf('const PEN_KIT = (function () {'), HTML.indexOf('class Component extends DCLogic')) + ';PEN_KIT');
const T = await import(pathToFileURL(path.join(DIR, 'vendor', 'three.module.min.js')).href), kit = PEN_KIT.PenKit(T);
class Component {}
new Function('Component', 'PEN_KIT', src('flow.ed.js') + '\n' + src('flow.deco.js'))(Component, PEN_KIT);
const ed = (parts, w, l, base) => { const c = Object.create(Component.prototype); c.M = () => ({ types: [] }); return [c, { mode: 'edit', base: base || 'crate', w, l, wallH: 100, parts, uses: ['Farrowing'], floor: { kind: 'slats' }, hist: [], fut: [] }]; };
// how many objects a pen is drawn with, and where they reach
const drawn = (parts, w, l, base, floor) => { const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec(base || 'straw', 1).spec, parts, w, l); if (floor) sp.floor = floor; const g = kit.buildPen(sp, {}).root, b = new T.Box3().setFromObject(g); let n = 0; g.traverse((o) => { if (o.isMesh) n++; }); return { sp, g, n, b }; };

test('left and right swapped twice is the pen as it was', () => {
  const parts = [{ kind: 'feeder', at: 'left', pos: 30, opt: { type: 'dry', shared: true } }, { kind: 'gate', at: 'front', pos: 20, opt: { w: 80 } }, { kind: 'area', at: 'middle', opt: { x: -120, z: 60, w: 200, l: 150, side: 'left', fence: 'open' } },
    { kind: 'wall', at: 'middle', opt: { x: 40, z: 0, l: 200, slant: 30 } }, { kind: 'stalls', at: 'back', n: 8, pos: 0 }, { kind: 'lamp', at: 'fl' }], copy = JSON.stringify(parts), once = PEN_KIT.mirrorParts(parts);
  assert.equal(JSON.stringify(parts), copy, 'the pen itself is not touched');
  assert.equal(once[0].at, 'right'); assert.equal(once[0].pos, 30, 'a place along a side wall stays'); assert.equal(once[1].pos, 80); assert.equal(once[2].opt.x, 120); assert.equal(once[2].opt.side, 'right'); assert.equal(once[3].opt.slant, -30); assert.equal(once[4].pos, 100); assert.equal(once[5].at, 'fr');
  assert.deepEqual(PEN_KIT.mirrorParts(once), parts);
});
test('a pen with nothing on one side only offers no swap', () => {
  const [c, a] = ed([{ kind: 'feeder', at: 'front', pos: 50, opt: { type: 'trough' } }], 300, 400, 'straw'); assert.equal(c.flEdLopsided(a), false);
  const [, b] = ed([{ kind: 'feeder', at: 'front', pos: 30, opt: { type: 'trough' } }], 300, 400, 'straw'); assert.equal(c.flEdLopsided(b), true);
});
test('a crate keeps a place of its own both ways, turned or not', () => {
  const [c, e] = ed([{ kind: 'crate', at: 'center', opt: { x: 30, z: 20 } }], 300, 300);
  assert.deepEqual(c.flEdCrateAt(e, e.parts[0]), { x: 30, z: 20 }); e.parts[0].turn = 90; const q = c.flEdCrateAt(e, e.parts[0]); assert.ok(Math.abs(q.x - 30) <= 1 && Math.abs(q.z - 20) <= 1, JSON.stringify(q));
});
test('a wide gate has one leaf or two, as the farmer says', () => {
  const g = (leaves) => PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, [{ kind: 'gate', at: 'front', pos: 50, opt: Object.assign({ w: 300 }, leaves ? { leaves } : {}) }], 400, 500);
  assert.equal(g(1).gates[0].leaves, 1); const a = drawn([{ kind: 'gate', at: 'front', pos: 50, opt: { w: 300, leaves: 1 } }], 400, 500).n, b = drawn([{ kind: 'gate', at: 'front', pos: 50, opt: { w: 300 } }], 400, 500).n; assert.ok(a < b, 'one leaf is drawn with fewer parts: ' + a + ', ' + b);
});
test('a round feeder shared through the wall is drawn once', () => {
  const p = (shared) => drawn([{ kind: 'feeder', at: 'right', pos: 50, opt: Object.assign({ type: 'tube' }, shared ? { shared } : {}) }], 400, 500); assert.equal(p(true).n, p(false).n);
});
test('wire mesh is a floor for a pen and for an area', () => {
  const d = E.emptyDoc(), t = (id, x) => Object.assign({ op: 'add_pen_type', id, name: 'Pen ' + id, uses: ['Nursery'], per: 20, w: 200, l: 300, base: 'grow', wallH: 80 }, x);
  const r = E.applyOps(d, [t('a', { floor: { kind: 'mesh' }, parts: [] }), t('b', { floor: { kind: 'solid' }, parts: [{ kind: 'area', at: 'floor', opt: { x: 0, z: 0, w: 100, l: 100, floor: 'mesh', fence: 'none' } }] })], { mutate: true });
  assert.deepEqual(r.problems, []); assert.equal(d.types[0].floor.kind, 'mesh'); assert.equal(d.types[1].parts[0].opt.floor, 'mesh'); assert.match(E.applyOps(d, [t('c', { floor: { kind: 'glass' }, parts: [] })]).problems[0], /floor/);
});
test('dark slats under a crate only where the farmer has slats', () => {
  const own = (floor) => { const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('crate', 1).spec, [{ kind: 'crate', at: 'left' }], 180, 270); PEN_KIT.floorOn(sp, floor); return sp; };
  const usual = PEN_KIT.floorOfSpec(PEN_KIT.mkSpec('crate', 1).spec); assert.ok(!own(usual).floorOwn, 'the usual floor of a crate is not the farmer\'s own'); assert.equal(own({ kind: 'solid' }).floorOwn, true); assert.equal(own({ kind: 'part', at: 'back', d: 60 }).floorOwn, true);
  const cast = (floor) => { let z0 = 1e9, z1 = -1e9, n = 0; const cm = kit.M && kit.M.cast; kit.buildPen(own(floor), {}).root.traverse((o) => { if (o.isInstancedMesh && cm && o.material === cm) { const m = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); z0 = Math.min(z0, m.elements[14]); z1 = Math.max(z1, m.elements[14]); n++; } } }); return { n, z0, z1, known: !!cm }; };
  const solid = cast({ kind: 'solid' }), part = cast({ kind: 'part', at: 'back', d: 60 }); if (solid.known) { assert.equal(solid.n, 0); assert.ok(part.n > 0 && part.z1 <= -135 + 62, JSON.stringify(part)); }
});
test('a row of stalls that ends free has a partition at both ends', () => {
  const reach = (at) => { const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, [{ kind: 'stalls', at, n: 4, pos: 50, opt: { w: 65, l: 200 } }], 700, 800); const g = kit.buildPen(sp, {}).root, xs = new Set(); g.updateMatrixWorld(true); const h = at === 'left' || at === 'right';
    g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry) { const b = new T.Box3().setFromObject(o), len = h ? b.max.x - b.min.x : b.max.z - b.min.z, thin = h ? b.max.z - b.min.z : b.max.x - b.min.x; if (Math.abs(len - 200) < 6 && thin < 5) xs.add(Math.round((h ? (b.min.z + b.max.z) : (b.min.x + b.max.x)) / 2)); } }); return xs.size; };
  ['back', 'left', 'right', 'front'].forEach((at) => assert.equal(reach(at), 5, at + ': 4 stalls have 5 partitions, drawn ' + reach(at)));
});
test('a gate let go at the wall of the pen stays in that wall', () => {
  const [c, e] = ed([{ kind: 'wall', at: 'middle', opt: { x: 0, z: 150, w: 6, l: 200 } }], 400, 500, 'straw');
  const q = c.flEdSnap('gate', 10, 246, e, -1); assert.equal(q && q.at, 'front', JSON.stringify(q));
});
test('a feeder in the wall between two pens is one feeder in the room', () => {
  const sp = () => { const q = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, [{ kind: 'feeder', at: 'right', pos: 50, opt: { type: 'dry', shared: true, l: 100, n: 3 } }], 300, 500); q.own = { w: 300, l: 500 }; q.w = 290; q.l = 486; return q; };
  const reach = (o) => { const g = kit.buildPen(sp(), o).root, b = new T.Box3().setFromObject(g); return Math.round(b.max.x); };
  assert.ok(reach({}) <= 153, 'alone it stands in the pen: ' + reach({})); assert.ok(reach({ wall: 'whole' }) > 180, 'whole: a trough on the other side too'); const h = reach({ wall: 'half' }); assert.ok(h > 155 && h < 175, 'half: only the hopper in the wall reaches over it ' + h);
});
test('a dry hopper has as many places as the farmer says', () => {
  const n = (pl) => drawn([{ kind: 'feeder', at: 'back', pos: 50, opt: Object.assign({ type: 'dry', l: 100 }, pl ? { n: pl } : {}) }], 300, 500).n; assert.equal(n(6) - n(1), 5); assert.equal(n(4), n(0));
});
test('a trough out on the floor has its middle where it was typed', () => {
  [['trough', 30], ['trough', 60], ['liquid', 28], ['esf', 353]].forEach(([type, d]) => { const opt = { type, x: 40, z: -30, side: 'front', l: type === 'esf' ? 353 : 120 }; if (type === 'trough') opt.w = d; if (type === 'esf') opt.w = 60;
    const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, [{ kind: 'feeder', at: 'middle', opt }], 800, 900), f = kit.buildPen(sp, {}).fits.p0, b = new T.Box3().setFromObject(f), z = (b.min.z + b.max.z) / 2; if (type === 'esf') { assert.ok(b.max.z - b.min.z > 340, 'as long as it is'); return; } assert.ok(Math.abs(z + 30) <= 2, type + ' ' + d + ': ' + z); });
});
test('a gate goes into a slanted wall and lies along it', () => {
  const [c, e] = ed([{ kind: 'wall', at: 'floor', opt: { x: 0, z: 0, w: 300, l: 6, slant: 30 } }], 500, 600, 'straw'), a = 30 * Math.PI / 180, x = 60 * Math.cos(a), z = -60 * Math.sin(a);
  const q = c.flEdSnap('gate', x + 8 * Math.sin(a), z + 8 * Math.cos(a), e, -1); assert.equal(q.at, 'middle', JSON.stringify(q)); assert.equal(q.opt.slant, 30); assert.ok(Math.hypot(q.opt.x - x, q.opt.z - z) <= 2, JSON.stringify(q.opt));
});
test('a small area laid on a big one lies on its floor', () => {
  const top = (parts) => { const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, parts, 500, 600); sp.floor = 'plain'; const f = kit.buildPen(sp, {}).fits; return Object.keys(f).filter((k) => /^p/.test(k)).map((k) => new T.Box3().setFromObject(f[k]).max.y); };
  const A = (w, floor) => ({ kind: 'area', at: 'floor', opt: { x: 0, z: 0, w, l: w, fence: 'none', floor } });
  const y = top([A(100, 'slats'), A(400, 'solid')]); assert.ok(y[0] > y[1] + 1, JSON.stringify(y)); const b = top([A(400, 'bed'), A(100, 'solid')]); assert.ok(b[1] > b[0], JSON.stringify(b));
});
test('a water trough has a length and a width, at a wall and on the floor', () => {
  const size = (part) => { const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, [part], 500, 600), b = new T.Box3().setFromObject(kit.buildPen(sp, {}).fits.p0); return [b.max.x - b.min.x, b.max.z - b.min.z, (b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2].map(Math.round); };
  const w = size({ kind: 'drinker', at: 'back', pos: 50, opt: { type: 'tank', l: 122, w: 58 } }); assert.equal(w[0], 122); assert.ok(Math.abs(w[1] - 58) <= 1, w.join()); assert.ok(w[3] - 29 >= -300, w.join());
  const f = size({ kind: 'drinker', at: 'middle', opt: { type: 'tank', l: 122, w: 58, x: 40, z: -60, side: 'left' } }); assert.ok(Math.abs(f[1] - 122) <= 1 && Math.abs(f[2] - 40) <= 1 && Math.abs(f[3] + 60) <= 1, f.join());
});
test('a feeding station keeps its typed place and never stands through a wall', () => {
  for (const side of ['back', 'front', 'left', 'right']) for (const exit of ['left', 'ahead']) {
    const o = { type: 'esf', x: 0, z: 0, side, exit, n: 1 }, [c, e] = ed([{ kind: 'feeder', at: 'middle', opt: o }], 800, 800, 'straw'), sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, e.parts, 800, 800), b = new T.Box3().setFromObject(kit.buildPen(sp, {}).fits.p0), r = c.flEdStationRect(o);
    assert.ok(r.x0 >= b.min.x - 3 && r.x1 <= b.max.x + 3 && r.z0 >= b.min.z - 3 && r.z1 <= b.max.z + 3, side + exit + JSON.stringify(r));
    if (exit === 'ahead') { const v = side === 'back' || side === 'front', far = side === 'back' ? b.max.x - r.x1 : side === 'front' ? r.x0 - b.min.x : side === 'left' ? r.z0 - b.min.z : b.max.z - r.z1; assert.ok(Math.abs(far) <= 2, side + ' feeder ' + far + v); }
    const q = c.flEdStationIn(Object.assign({}, o, { x: -390, z: 390 }), 800, 800), k = c.flEdStationRect(q); assert.ok(Math.abs(k.x0 + 397) <= 1 && Math.abs(k.z1 - 397) <= 1, JSON.stringify(k));
  }
});
test('two rows of stalls beside each other on one wall need the depth of one', () => {
  const row = (n, pos) => ({ kind: 'stalls', at: 'front', n, pos, opt: { l: 230, w: 60 } }), [c] = ed([], 1500, 730, 'straw');
  const one = c.flEdNeed([row(12, 0)]), two = c.flEdNeed([row(6, 0), row(6, 100)]); assert.equal(two.l, one.l); assert.ok(two.w - one.w <= 6 && two.w > c.flEdNeed([row(6, 0)]).w, JSON.stringify([one, two]));
});
test('no wall between two cut-outs beside each other', () => {
  const O = (x, z, w, l) => ({ kind: 'area', at: 'floor', opt: { x, z, w, l, floor: 'out', fence: 'none' } });
  const both = drawn([O(150, -150, 200, 100), O(150, -250, 200, 100)], 500, 600).n, one = drawn([O(150, -200, 200, 200)], 500, 600).n; assert.ok(both <= one + 6, both + ' ' + one);
});
test('a gate dropped beside the end of an inner wall stands in line with it', () => {
  const [c, e] = ed([{ kind: 'wall', at: 'floor', opt: { x: -100, z: 0, w: 200, l: 6 } }], 500, 600, 'straw'), q = c.flEdSnap('gate', 45, 12, e, -1); assert.equal(q.at, 'middle'); assert.equal(q.opt.z, 0); assert.ok(q.opt.x >= 40 && q.opt.x <= 60, JSON.stringify(q.opt));
});
test('pens deeper than a new room keep a way along their front', () => {
  const room = { id: 'r', name: 'R', at: { x: 0, z: 0 }, base: { w: 900, l: 2400 }, aisle: { wall: 0, left: 0, right: 0, front: 0, back: 0 }, lanes: [{ runs: [{ type: 't', n: 1 }] }] }, tm = (l) => ({ t: { id: 't', name: 'T', w: 800, l, uses: ['Gestation'] } });
  const W = (l, r) => E.roomGeom(Object.assign({}, room, r), tm(l)).W; assert.equal(W(600), 900); assert.equal(W(1010), 1110); assert.equal(W(1010, { outline: [[0, 0], [1010, 0], [1010, 2400], [0, 2400]] }), 1010, 'a size that was set stays');
});
test('one can go out one step further than Fit, on every farm: a big one from further off, and never to where a farm is a patch in the grass', () => {
  const m = HTML.match(/\n  maxDist\(\) \{\n([\s\S]*?)\n  \}\n/), g = HTML.match(/\n  groundDist\(c\) \{ (.*) \}\n/); assert.ok(m && g, 'maxDist and groundDist are in the page'); const f = new Function(m[1]), ground = new Function('c', g[1]);
  const page = (dist, FL) => { let asked = 0; const p = { W: 1200, H: 800, dv: 1, siteBox: {}, FL, flE: FL && FL.ed ? {} : null, Y: { YS: 0 }, ui: () => ({ view: 'room', roomId: 'g1', zoneId: 'z' }), insets: () => ({}), groundDist: ground, presetFor: (u) => { asked++; p.asked = asked; p.u = u; return { dist, ty: 0, pitch: 0.7 }; } }; return p; };
  const p = page(200), d = f.call(p); assert.ok(d >= 200 * 1.4 - 1 && d < 200 * 1.5, 'one step after Fit: ' + d); assert.equal(p.u.view, 'farm', 'measured on the farm, also with a room open'); assert.equal(p.u.zoneId, ''); f.call(p); assert.equal(p.asked, 1, 'counted once for a farm and a size of the map'); p.siteBox = {}; f.call(p); assert.equal(p.asked, 2, 'and again when the farm has changed');
  assert.ok(f.call(page(745)) > 745 * 1.4, 'a farm of 450 m: past its own Fit as well'); assert.ok(f.call(page(40)) >= 150, 'an empty farm: ground to put a room on'); assert.ok(f.call(page(8, { ed: { w: 240, l: 60 } })) < 15, 'the pen editor: of the pen'); assert.ok(!/Math\.min\(700, /.test(HTML), 'no fixed limit is left');
});
test('Fit shows a road drawn past the last building, and the one being drawn; a suggested way does not move the view', () => {
  const m = HTML.match(/\n  siteAll\(\) \{\n([\s\S]*?)\n  \}\n/); assert.ok(m, 'siteAll is in the page'); const f = new Function(m[1]);
  class V { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }
  class B { constructor(a, b) { this.min = a; this.max = b; } clone() { return new B({ ...this.min }, { ...this.max }); } expandByPoint(v) { ['x', 'y', 'z'].forEach((k) => { this.min[k] = Math.min(this.min[k], v[k]); this.max[k] = Math.max(this.max[k], v[k]); }); } }
  const on = (paths, pathDraw) => f.call({ T: { Vector3: V }, off: { x: -10, z: 0 }, siteBox: new B({ x: -10, y: 0, z: 0 }, { x: 40, y: 3, z: 60 }), sitePts: [new V(0, 0, 0)], M: () => ({ paths }), pathDraw });
  const road = { pts: [[1000, 3000], [1000, 20000]], w: 600 };
  assert.equal(on([road]).box.max.z, 203); assert.equal(on([road]).box.max.x, 40); assert.equal(on([Object.assign({ auto: true }, road)]).box.max.z, 60); assert.equal(on([], { pts: [{ x: 0, z: -30 }] }).box.min.z, -30.6); assert.equal(on([]).pts.length, 1);
});
test('no two methods of the page have the same name: the later one would quietly take the place of the first', () => {
  // (read from the files that are pasted in: the build drops their indentation)
  const dir = new URL('..', import.meta.url), src = fs.readdirSync(dir).filter((f) => /^flow\..*\.js$/.test(f)).map((f) => fs.readFileSync(new URL(f, dir), 'utf8')).join('\n');
  const seen = {}, twice = []; (src.match(/^  (?:async )?[A-Za-z_]\w*\([^)]*\) \{/gm) || []).forEach((l) => { const n = l.trim().replace(/^async /, '').split('(')[0]; if (['if', 'for', 'while', 'switch', 'constructor'].includes(n)) return; if (seen[n]) twice.push(n); seen[n] = 1; }); assert.deepEqual(twice, []); assert.ok(Object.keys(seen).length > 100);
});
