// Round 38, the pen editor: what stands in a pen keeps clear of the rest, and has its own size again when there is room
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), HTML = src('ActLayout3JS.dc.html');
const PEN_KIT = (0, eval)(HTML.slice(HTML.indexOf('const PEN_KIT = (function () {'), HTML.indexOf('class Component extends DCLogic')) + ';PEN_KIT');
const T = await import(pathToFileURL(path.join(DIR, 'vendor', 'three.module.min.js')).href), kit = PEN_KIT.PenKit(T);
class Component {}
new Function('Component', 'PEN_KIT', src('flow.ed.js') + '\n' + src('flow.deco.js'))(Component, PEN_KIT);
const open = (base, parts, w, l) => { const p = PEN_KIT.PRESETS.find((q) => q.id === base), c = Object.create(Component.prototype), said = []; let u = 0; const ed = { mode: 'edit', base, w: w || p.w, l: l || p.l, wallH: 100, parts: (parts || PEN_KIT.partsOfSpec(PEN_KIT.mkSpec(base, 1).spec)).map((q) => Object.assign({ uid: ++u }, q)), uses: ['Gestation'], floor: { kind: 'slats' }, hist: [], fut: [], sel: null, auto: {}, per: 1, orig: '[0,0,0,0,0]' };
  c.M = () => ({ types: [] }); c.FL = { ed }; c.kit2 = kit; c.T = T; c.flEdAfter = () => {}; c.flEdBump = () => {}; c.flEdCardFor = () => {}; c.flEdMsg = (t) => said.push(t); return { c, ed, said }; };
const box = (c, e, p) => c.flEdWallBox(p, e), over = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1;

test('a pen made small and large again in one go has its parts as they were', () => {
  const { c, ed } = open('straw', [{ kind: 'area', at: 'floor', opt: { x: 0, z: -60, w: 280, l: 100 } }, { kind: 'wall', at: 'floor', opt: { x: 40, z: 50, w: 200, l: 5 } }], 300, 400), was = JSON.stringify(ed.parts.map((p) => p.opt));
  c.flEdResize(120, 400); ed.parts.forEach((p) => { assert.ok(p.opt.w <= 120 && Math.abs(p.opt.x) + p.opt.w / 2 <= 61, p.kind + ' ' + JSON.stringify(p.opt)); });
  c.flEdResize(300, 400); assert.equal(JSON.stringify(ed.parts.map((p) => p.opt)), was);
});
test('slats are as deep as the pen lets them, and never the whole pen', () => {
  const { c, ed } = open('straw', [], 150, 80); ed.floor = { kind: 'part', at: 'back', d: 100 }; const d = c.flEdSlatD(ed, 100); assert.ok(d > 0 && d < 80, 'back: ' + d); ed.floor.at = 'left'; assert.equal(c.flEdSlatD(ed, 100), 100);
});
test('two-sided is for the floor and the side walls', () => {
  const { c, ed } = open('nursery'), i = ed.parts.findIndex((p) => p.kind === 'feeder'), depth = (at) => { ed.parts[i] = Object.assign({}, ed.parts[i], { at, opt: { type: 'dry', shared: true } }); return c.flEdSizes0(ed, i).find((r) => r.k === 'w').v; }; assert.equal(depth('right'), 76); assert.equal(depth('back'), 40); assert.equal(depth('front'), 40);
});
test('a feeder that comes to a drinker on its wall sends it aside, and both stay on the wall', () => {
  const { c, ed } = open('straw', [{ kind: 'drinker', at: 'back', pos: 50, opt: { type: 'bowl', n: 1 } }], 300, 300), f = { kind: 'feeder', at: 'back', pos: 50, opt: { type: 'dry', n: 1 } }, ps = c.flEdSettle(ed.parts.concat([f]), 300, 300), e = { base: 'straw', w: 300, l: 300, parts: ps };
  assert.equal(ps[1].pos, 50); assert.equal(ps[0].at, 'back'); assert.ok(!over(box(c, e, ps[0]), box(c, e, ps[1])), 'clear');
});
test('a drinker with no place left on its wall goes to another one', () => {
  const { c, ed } = open('straw', [{ kind: 'drinker', at: 'back', pos: 50, opt: { type: 'bowl', n: 1 } }], 120, 300), ps = c.flEdSettle(ed.parts.concat([{ kind: 'feeder', at: 'back', pos: 50, opt: { type: 'trough', l: 110 } }]), 120, 300);
  assert.notEqual(ps[0].at, 'back');
});
test('what already stood in the way when the pen was opened is not moved', () => {
  const { c, ed } = open('straw', [{ kind: 'drinker', at: 'back', pos: 50, opt: { type: 'bowl', n: 1 } }, { kind: 'gate', at: 'back', pos: 50 }], 300, 300), ps = c.flEdSettle(ed.parts.slice(), 300, 300); assert.equal(ps[0].pos, 50);
});
test('stalls, creep boxes and crates do not stand on each other: twin crates and one at a slant too', () => {
  for (const id of ['twin', 'diag', 'crate']) { const { c, ed } = open(id), r = c.flEdPlace(ed, { kind: 'stalls', at: 'left', n: 1, pos: 50 }, -1); assert.equal(r.parts, null, id); assert.match(r.err, /would stand on the (crate|creep box)/, id); }
  const { c, ed } = open('diag'), r = c.flEdPlace(ed, { kind: 'box', at: 'fl' }, -1); assert.equal(r.err, 'The creep box would stand on the crate');
  const a = c.flEdCrateRects({ base: 'twin', w: 360, l: 220, parts: open('twin').ed.parts }); assert.equal(a.length, 2);
});
test('two gates on a wall that gets shorter go apart, and the pen stops where they no longer fit', () => {
  const { c, ed, said } = open('straw', [{ kind: 'gate', at: 'front', pos: 50, opt: { w: 90 } }, { kind: 'gate', at: 'front', pos: 96, opt: { w: 90 } }], 400, 400), was = JSON.stringify(ed.parts.map((p) => p.pos));
  c.flEdSize('w', -190); assert.equal(ed.w, 210); assert.ok(c.flEdGatesOk(ed.parts, ed.w, ed.l)); assert.equal(said.length, 0);
  c.flEdSize('w', -90); assert.ok(ed.w >= 190 && ed.w <= 210, 'stops at ' + ed.w); assert.ok(c.flEdGatesOk(ed.parts, ed.w, ed.l)); assert.match(said.join(), /^The gates need /);
  c.flEdSize('w', 400 - ed.w); assert.equal(JSON.stringify(ed.parts.map((p) => p.pos)), was, 'wide again they stand where they were');
});
test('a pen with neither stalls nor a crate does not speak of them', () => {
  const { c, said } = open('gilt'); c.flEdSize('l', -440); assert.match(said.join(), /^A pen is at least /);
});
test('drawn: several drinkers without a place keep clear of a gate that comes to their wall', () => {
  const sp = PEN_KIT.specFromParts(PEN_KIT.mkSpec('straw', 1).spec, [{ kind: 'drinker', at: 'back', pos: null, opt: { type: 'bowl', n: 3 } }, { kind: 'gate', at: 'back', pos: 50 }], 400, 400), g = kit.buildPen(sp, {}); g.root.updateMatrixWorld(true);
  const at = []; assert.ok(g.fits.p0, Object.keys(g.fits).join()); g.fits.p0.children.forEach((u) => { const b = new T.Box3().setFromObject(u); if (b.max.x - b.min.x < 40) at.push([Math.round(b.min.x), Math.round(b.max.x)]); });
  assert.ok(at.length >= 3, JSON.stringify(at)); at.forEach((q) => assert.ok(q[1] <= -44 || q[0] >= 44, 'clear of the gate: ' + q));
});
test('ready-made pens: no feeder or drinker of its own place stands before the gate', () => {
  PEN_KIT.PRESETS.forEach((p) => { const { c, ed } = open(p.id); if (c.flEdKind(ed) !== 'group') return; const g = ed.parts.filter((q) => q.kind === 'gate').map((q) => [q.at, box(c, ed, q)]); ed.parts.filter((q) => (q.kind === 'feeder' || q.kind === 'drinker') && q.pos != null && !/drop|esf|swing/.test(q.opt.type)).forEach((q) => g.forEach(([at, b]) => { if (at === q.at) assert.ok(!over(b, box(c, ed, q)), p.id + ': ' + q.kind); })); });
});
