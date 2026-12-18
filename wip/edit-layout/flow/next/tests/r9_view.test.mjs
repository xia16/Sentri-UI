// round 9, View: the new pigs, how they fill a pen, which labels show, and that the page carries the View work.
//   node --test tests/r9_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = await import(pathToFileURL(path.join(DIR, 'vendor', 'three.module.min.js')).href);
const P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);

// ---------- V3: the pig ----------
test('every pig the boards ask for exists', () => {
  ['sow-stand', 'sow-sternal', 'sow-side', 'sow-sideB', 'sow-sideT', 'sow-sideTB', 'piglet-suckle', 'piglet-sternal', 'piglet-side', 'piglet-sideB', 'piglet-stand',
    'weaner-stand', 'weaner-sternal', 'weaner-side', 'weaner-sideB', 'weaner-suckle', 'finisher-stand', 'finisher-sternal', 'finisher-side', 'finisher-sideB']
    .forEach((k) => assert.ok(P.KEYS.includes(k), k));
  P.VARIETIES.forEach((v) => assert.ok(P.KEYS.includes(v.key), v.key));
});

test('pigs are their real size', () => {
  const near = (v, want, tol, what) => assert.ok(Math.abs(v - want) <= tol, what + ' ' + v.toFixed(3) + ' not ' + want);
  const [sl, sw, sh] = P.sizeOf(T, 'sow-stand');
  near(sl, 1.68, 0.08, 'sow length'); near(sh, 0.86, 0.06, 'sow height'); near(sw, 0.48, 0.06, 'sow width');
  near(P.sizeOf(T, 'finisher-stand')[0], 1.17, 0.07, 'finisher length');
  near(P.sizeOf(T, 'weaner-stand')[0], 0.63, 0.05, 'weaner length');
  near(P.sizeOf(T, 'piglet-sternal')[0], 0.32, 0.03, 'piglet length');
  // lying, a sow is low; on her side she is wider than she is tall
  assert.ok(P.sizeOf(T, 'sow-sternal')[2] < 0.5);
  const side = P.sizeOf(T, 'sow-side'); assert.ok(side[1] > side[2]);
  assert.equal(P.PIG_SCALE, 1);
});

test('pigs are cheap to draw in numbers', () => {
  // triangles per pig at each detail level: [hi, lo, xs]
  const cap = { 'sow-stand': [900, 260, 130], 'sow-side': [1000, 260, 130], 'finisher-stand': [900, 260, 130], 'weaner-stand': [600, 260, 130], 'piglet-sternal': [260, 160, 80], 'piglet-suckle': [260, 160, 80] };
  Object.keys(cap).forEach((k) => ['hi', 'lo', 'xs'].forEach((lod, i) => {
    const n = P.triCount(T, k, lod);
    assert.ok(n > 20 && n <= cap[k][i], k + ' ' + lod + ' has ' + n + ' triangles');
  }));
  // a full farrowing room up close: 26 sows and 14 piglets each, at the most detail
  const room = 26 * P.triCount(T, 'sow-side', 'hi') + 26 * 14 * P.triCount(T, 'piglet-suckle', 'hi');
  assert.ok(room < 150000, 'a farrowing room of pigs is ' + room + ' triangles');
});

// ---------- V3: filling a pen ----------
const fakeField = () => { const adds = []; return { adds, add: (k, o) => adds.push([k, o]), lamp: () => {}, count: () => adds.length }; };
test('a litter lies at her belly, the heap at the warm spot', () => {
  const f = fakeField(), rng = P.makeRng(7);
  const L = { y: 0, slots: [{ x: 0, z: 0, yaw: P.yawTo(1, 0) }], heat: { x: 0.2, z: 0.7 }, feeds: [], blocks: [], area: { x0: -1.3, x1: 1.3, z0: -0.85, z1: 0.85 } };
  const n = P.penFill(f, rng, L, { kind: 'litter', litter: 12, mode: 'suck' });
  assert.equal(n, 13);
  assert.equal(f.adds.filter((a) => /^sow-side/.test(a[0])).length, 1);
  const pl = f.adds.filter((a) => a[0] === 'piglet-suckle');
  assert.equal(pl.length, 12);
  // the piglets are all on the heat side of her (+z here), within half a metre of her
  pl.forEach((a) => { assert.ok(a[1].z > 0.2 && a[1].z < 0.6, 'piglet at ' + a[1].z); });
  const g = fakeField(); P.penFill(g, P.makeRng(3), L, { kind: 'litter', litter: 10, mode: 'heap' });
  g.adds.filter((a) => /^piglet/.test(a[0])).forEach((a) => assert.ok(Math.hypot(a[1].x - 0.2, a[1].z - 0.7) < 0.35));
});

test('a group pen: everyone inside, none on another, some at the feed', () => {
  const area = { x0: 0, x1: 2.2, z0: 0, z1: 1.4 };
  const f = fakeField();
  P.penFill(f, P.makeRng(11), { y: 0, slots: [], feeds: [{ x: 2.15, z: 0.7 }], blocks: [{ x0: 2.0, x1: 2.2, z0: 0.5, z1: 0.9 }], area }, { kind: 'weaners', n: 10 });
  assert.equal(f.adds.length, 10);
  f.adds.forEach((a) => { assert.ok(a[1].x >= area.x0 && a[1].x <= area.x1 && a[1].z >= area.z0 && a[1].z <= area.z1, 'outside the pen'); });
  for (let i = 0; i < f.adds.length; i++) for (let j = i + 1; j < f.adds.length; j++) {
    const a = f.adds[i][1], b = f.adds[j][1];
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.12, 'two weaners on one spot');
  }
  assert.ok(f.adds.some((a) => /stand/.test(a[0]) && a[1].x > 1.4), 'nobody at the feeder');
});

test('a sow in a stall stands in it facing the trough', () => {
  const f = fakeField(), yaw = P.yawTo(0, 1);
  P.penFill(f, P.makeRng(5), { y: 0.1, slots: [{ x: 3, z: 4, yaw: yaw }], feeds: [], blocks: [], area: { x0: 2.7, x1: 3.3, z0: 3, z1: 5 } }, { kind: 'sow' });
  assert.equal(f.adds.length, 1);
  const o = f.adds[0][1];
  assert.ok(Math.abs(o.x - 3) < 0.1 && Math.abs(o.z - 4) < 0.1 && o.y === 0.1);
  if (/stand|sternal/.test(f.adds[0][0])) assert.ok(Math.abs(o.yaw - yaw) < 0.1);
});

// ---------- V1: labels ----------
const src = fs.readFileSync(path.join(DIR, 'view.r9.js'), 'utf8');
function Component() {}
new Function('Component', 'PIGS_MODULE', 'PEN_KIT', src)(Component, P, {});
const C = Component.prototype;
const R = (l, t, w, h) => ({ l, t, r: l + w, b: t + h });

test('labels: the more important one wins, pinned ones always show', () => {
  const keep = C.vwPick([
    { key: 'pen', rank: 7, r: R(100, 100, 30, 16) },
    { key: 'lane', rank: 2, r: R(110, 104, 34, 34) },
    { key: 'flag', rank: 0, pin: true, r: R(105, 100, 18, 18) }
  ], 800, 600);
  assert.ok(keep.has('flag') && !keep.has('lane') && !keep.has('pen'));
  assert.ok(C.vwPick([{ key: 'a', rank: 2, r: R(10, 10, 30, 30) }, { key: 'b', rank: 7, r: R(200, 10, 30, 16) }], 800, 600).size === 2);
});

test('labels: no flicker (a shown label keeps its place, a new one needs room)', () => {
  // 3 px apart: the one already shown stays; a new one would not come in
  const two = (was) => C.vwPick([{ key: 'a', rank: 7, r: R(100, 100, 30, 16), was: true }, { key: 'b', rank: 7, r: R(133, 100, 30, 16), was: was }], 800, 600);
  assert.ok(two(true).has('b'));
  assert.ok(!two(false).has('b'));
});

test('labels: one that does not fit on the board is not shown', () => {
  const keep = C.vwPick([{ key: 'door', rank: 3, edge: true, r: R(-20, 300, 80, 26) }, { key: 'zone', rank: 1, edge: false, r: R(-20, 100, 120, 20) }], 800, 600);
  assert.ok(!keep.has('door') && keep.has('zone'));
});

test('labels: priority order matches the brief (names, lane letters and doors, then pen codes)', () => {
  const u = { roomId: 'g2' }, rk = (o) => C.vwRank(Object.assign({ roomId: 'g2' }, o), u, o.rv !== false);
  assert.ok(rk({ kind: 'room', rv: false }) < rk({ kind: 'lane' }));
  assert.ok(rk({ kind: 'lane' }) < rk({ kind: 'door' }));
  assert.ok(rk({ kind: 'door' }) < rk({ kind: 'pen', pen: { jr: 3 } }));
  assert.ok(rk({ kind: 'pen', pen: { jr: 0 } }) < rk({ kind: 'pen', pen: { jr: 3 } }));
  // a big pen code is not pinned by its look, a hovered one is
  assert.ok(rk({ kind: 'pen', on: true, pen: { jr: 3 } }) > 0);
  assert.equal(rk({ kind: 'pen', hot: true, pen: { jr: 3 } }), 0);
});

test('pen code stride has a little give', () => {
  const c = Object.create(C);
  assert.equal(c.vwStrideOf('k', 30, 27), 1);
  assert.equal(c.vwStrideOf('k', 26, 27), 1);   // just under: keeps 1
  assert.equal(c.vwStrideOf('k', 22, 27), 2);   // clearly under: 2
  assert.equal(c.vwStrideOf('k', 28, 27), 2);   // just over: keeps 2
  assert.equal(c.vwStrideOf('k', 31, 27), 1);
});

// ---------- the page ----------
const page = fs.readFileSync(path.join(DIR, 'ActLayout3JS.dc.html'), 'utf8').replace(/\r\n/g, '\n');
const findTools = () => { let d = DIR; for (let i = 0; i < 6; i++) { const f = path.join(d, 'tools', 'r9_view_patch.cjs'); if (fs.existsSync(f)) return f; d = path.dirname(d); } return null; };
test('the page carries the pig module as it is in pigs.module.js', () => {
  const a = page.indexOf('const PIGS_MODULE = (function () {\n'), b = page.indexOf('\n})();\nconst FARM_DOCS', a);
  assert.ok(a > 0 && b > a);
  const block = page.slice(a, b);
  const body = fs.readFileSync(path.join(DIR, 'pigs.module.js'), 'utf8').replace(/\r\n/g, '\n').replace(/^export (?=(function|const|let|class) )/gm, '').replace(/\s+$/, '');
  assert.ok(block.indexOf(body) > 0, 'PIGS_MODULE differs from pigs.module.js: run tools/r9_view_patch.cjs');
  assert.ok(/return \{[^}]*penFill[^}]*\}/.test(page.slice(b - 600, b + 10)));
});
test('the page carries view.r9.js and its hooks', () => {
  const body = fs.readFileSync(path.join(DIR, 'view.r9.js'), 'utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  assert.ok(page.indexOf('// VIEW-R9-BEGIN\n' + body + '\n// VIEW-R9-END\n') > 0, 'run tools/r9_view_patch.cjs');
  assert.ok(page.indexOf('// FLOW-UI-END\n// VIEW-R9-BEGIN') > 0);
  ['this.vwDeclutter(cands, rectOf, u, roomView)', 'this.vwStrideOf(rm.id', 'this.pcl = this.vwNear()', 'const kitDone = !!(this.vwFill', 'if (!kitDone) gm.ends.forEach', 'rec.dy ?', 'if (this.vwKitPaint) this.vwKitPaint(rm)', 'this.vwTick(u, dt)', '0.046 + (this.vwFy || 0)', '0.05 + (this.vwFy || 0)']
    .forEach((h) => assert.equal(page.split(h).length - 1, 1, 'hook ' + h));
});
test('the patch never applies twice', { skip: !findTools() && 'tools/r9_view_patch.cjs not found' }, () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r9v-'));
  try {
    fs.copyFileSync(path.join(DIR, 'ActLayout3JS.dc.html'), path.join(tmp, 'ActLayout3JS.dc.html'));
    fs.copyFileSync(path.join(DIR, 'pigs.module.js'), path.join(tmp, 'pigs.module.js'));
    fs.copyFileSync(path.join(DIR, 'view.r9.js'), path.join(tmp, 'view.r9.js'));
    fs.writeFileSync(path.join(tmp, 'flow.ui.js'), '');
    const before = fs.readFileSync(path.join(tmp, 'ActLayout3JS.dc.html'), 'utf8');
    const out = execFileSync(process.execPath, [findTools(), tmp], { encoding: 'utf8' });
    assert.match(out, /hooks applied 0, already there 10/);
    assert.equal(fs.readFileSync(path.join(tmp, 'ActLayout3JS.dc.html'), 'utf8'), before);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('the pig field builds one copy per pig, each can be moved (a group pen opened lines its pigs up)', () => {
  const stubCtx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, set fillStyle(v) {} };
  globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => stubCtx }) };
  const kit = P.pigKit(T), f = kit.field();
  f.add('sow-stand', { x: 1, y: 0, z: 2, yaw: 0 }); f.add('weaner-sternal', { x: 0, y: 0, z: 0, yaw: 1 }); f.add('weaner-sternal', { x: 0.5, y: 0, z: 0, yaw: 1 });
  f.lamp(0, 0.6, 0, true, 0);
  const g = f.build();
  ['hi', 'lo', 'xs'].forEach((lod) => assert.equal(g[lod].children.reduce((n, m) => n + m.count, 0), 3));
  const im = g.hi.children.find((m) => m.count === 2);
  assert.ok(im.userData.items && im.userData.place);
  const o = im.userData.items[1], mt = new T.Matrix4(), v = new T.Vector3();
  im.userData.place(1, Object.assign({}, o, { x: 4, z: 5 }));
  im.getMatrixAt(1, mt); v.setFromMatrixPosition(mt);
  assert.ok(Math.abs(v.x - 4) < 1e-6 && Math.abs(v.z - 5) < 1e-6);
  assert.ok(g.base.children.some((m) => m.userData.place), 'the shadows move with them');
});
