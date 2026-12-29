// round 9, View: which labels show, and that the page carries the View work.
//   node --test tests/r9_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);

// (V3, the pigs and how they fill a pen: r33.test.mjs)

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
// the build leaves out comment lines, remarks in the form /* (...) */ and indentation
const lean = (t) => t.replace(/\r\n/g, '\n').replace(/ ?\/\* \([^*]*\) \*\/ ?/g, ' ').split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/^\s+/, '')).filter(Boolean).join('\n');
test('the page carries the pig module as it is in pigs.module.js', () => {
  const a = page.indexOf('const PIGS_MODULE = (function () {\n'), b = page.indexOf('\n})();\nconst FARM_DOCS', a);
  assert.ok(a > 0 && b > a);
  const body = lean(fs.readFileSync(path.join(DIR, 'pigs.module.js'), 'utf8').replace(/^export (?=(function|const|let|class) )/gm, ''));
  assert.ok(page.slice(a, b).indexOf(body) > 0, 'PIGS_MODULE differs from pigs.module.js: run tools/r9_view_patch.cjs');
  assert.ok(/return \{[^}]*scatter[^}]*\}/.test(page.slice(b - 600, b + 10)));
});
test('the page carries view.r9.js, view.pens.js, view.devs.js, view.find.js and their hooks', () => {
  const body = lean(fs.readFileSync(path.join(DIR, 'view.r9.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'view.pens.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'view.devs.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'view.find.js'), 'utf8'));
  assert.ok(page.indexOf('// VIEW-R9-BEGIN\n' + body + '\n// VIEW-R9-END\n') > 0, 'run tools/r9_view_patch.cjs');
  assert.ok(page.indexOf('// FLOW-UI-END\n// VIEW-R9-BEGIN') > 0);
  ['this.vwDeclutter(cands, rectOf, u, roomView)', 'this.vwStrideOf(rm.id', 'this.vwFill(rm, { field: field', 'return this.pkPlan(plan, blank);', 'if (this.gpA) { this.gpStep()', 'this.gpKeys(body);', 'this.fdKeys(body);', 'this.fdKeep(true);', 'this.fdSync(u);', 'if (this.vwKitPaint) this.vwKitPaint(rm)', 'this.vwTick(u, dt)']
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
    assert.match(out, /hooks applied 0, already there 6/);
    assert.equal(fs.readFileSync(path.join(tmp, 'ActLayout3JS.dc.html'), 'utf8'), before);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
