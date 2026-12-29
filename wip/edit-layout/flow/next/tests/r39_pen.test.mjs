// r39_pen.test.mjs: round 39, the pen editor: nothing stands in another part or through a wall, whatever is done; names of the list are taken; more stalls, stations and slanted gates
import test from 'node:test'; import assert from 'node:assert/strict';
import { open, PEN_KIT, clashes, run } from './pen_steps.mjs';
const near = (a) => Object.keys(a).filter((k) => a[k] > 4);
test('parts: in no pen of the list one stands in another or in a wall', () => { PEN_KIT.PRESETS.forEach((p) => { const { c, ed } = open(p.id); assert.deepEqual(near(clashes(c, ed)), [], p.id); }); });
test('parts: after hundreds of random steps none stands in another or through a wall', () => {
  const bad = []; let done = 0; PEN_KIT.PRESETS.forEach((p) => { const r = run(p.id, 1, 30); done += r.done; bad.push(...r.bad); });
  assert.deepEqual(bad, []); assert.ok(done > 250, done + ' steps changed a pen');
});
test('D1: a name of the list is taken, in any capitals and with spaces around it', () => {
  const { c } = open('sick'); ['Sick pen', 'sick pen', '  SICK   pen '].forEach((n) => assert.ok(c.flEdNamed(n), n)); assert.ok(!c.flEdNamed('Our sick pen'));
  c.M = () => ({ types: [{ id: 'x', base: 'group', name: 'Smith pen' }, { id: 'y', base: 'group', name: 'Old pen', hidden: true }] }); assert.ok(c.flEdNamed(' smith PEN')); assert.ok(!c.flEdNamed('Old pen'));
});
test('D7: a slanted gate stays inside the pen, typed place first or slant first', () => {
  [['slant', 89, 'pz', 4], ['pz', 4, 'slant', 89]].forEach((q) => { const { c, ed } = open('sick'); ed.parts.push({ kind: 'gate', at: 'middle', opt: { x: 0, z: 0, side: 'front' }, uid: 99 }); ed.sel = ed.parts.length - 1; c.flEdBuild(); const g = () => ed.parts.find((p) => p.uid === 99); [0, 2].forEach((k) => c.flEdPartSize(q[k], q[k + 1])); assert.equal(g().opt.slant, 89); assert.deepEqual(near(clashes(c, ed)), [], q.join(' ')); });
});
test('D8: more stalls make the T-pen longer and leave its area free, fewer give the length back', () => {
  const { c, ed } = open('tpen'), l0 = ed.l, at = () => ed.parts.findIndex((p) => p.kind === 'stalls'), n0 = ed.parts[at()].n; for (let k = 0; k < 4; k++) c.flEdBank(at(), 1);
  assert.equal(ed.parts[at()].n, n0 + 4); assert.ok(ed.l > l0); const a = PEN_KIT.areaParts(ed.parts.find((p) => p.kind === 'area').opt, ed.w, ed.l); c.flEdBankRects(ed.parts[at()], ed.w, ed.l).forEach((r) => assert.ok(Math.min(r.x1, a.x + a.w / 2) - Math.max(r.x0, a.x - a.w / 2) < 3 || Math.min(r.z1, a.z + a.l / 2) - Math.max(r.z0, a.z - a.l / 2) < 3));
  for (let k = 0; k < 4; k++) c.flEdBank(at(), -1); assert.equal(ed.l, l0);
});
test('D10: stations stop where the pen is full and say so', () => {
  const { c, ed, said } = open('esf'); ed.sel = 0; for (let k = 0; k < 14; k++) c.flEdAct('dn', 1); assert.ok(ed.parts[0].opt.n >= 5); assert.match(said.join('\n'), /There is room for \d+ here/); assert.deepEqual(near(clashes(c, ed)), []);
});
test('M5: a choice that is on already makes no step', () => {
  const { c, ed } = open('lid'), at = (k) => { ed.sel = ed.parts.findIndex((p) => p.kind === k); return ed.parts[ed.sel]; }, go = (f, t) => { const n = ed.hist.length; f(); assert.equal(ed.hist.length, n, t); };
  go(() => c.flEdAct('fence', at('area').opt.fence || 'all'), 'fence'); go(() => c.flEdAct('leaves', at('gate') && '1'), 'leaves'); go(() => c.flEdAct('kind', at('feeder').opt.type), 'kind'); go(() => c.flEdAct('side', 'left,' + ed.walls.left), 'walls'); go(() => c.flEdNumSet('edw', String(ed.w / 100)), 'width'); go(() => c.flEdCommit(ed.parts.map((p) => Object.assign({}, p)).reverse(), ed.w, ed.l, 0), 'a part put back');
  const n = ed.hist.length; c.flEdAct('side', 'left,' + (ed.walls.left === 'open' ? 'bars' : 'open')); assert.equal(ed.hist.length, n + 1); c.flEdUndo(); assert.equal(ed.hist.length, n);
});
