// Round 38, rooms: a room that is moved a little is not turned; what counts as in sight when one is zoomed in; a message has an Undo only for a step of its own.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import { page, farm } from './_pathpage.mjs';
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('a room moved within its own side of a gap keeps its door; one taken over it is turned to it', () => {
  const run = (name, dx, dz) => {
    const H = page(farm()), P = H.P, id = H.id(name), ops = []; P.flBare = () => false; P.flFacing = (r) => (((r.rot || 0) / 90) % 4 + 4) % 4; P.roomById = (k) => H.doc.rooms.find((r) => r.id === k);
    const old = P.pathOld(), r = H.doc.rooms.find((q) => q.id === id), at = { x: r.at.x + dx * 100, z: r.at.z + dz * 100 }; r.at = at; P.bump(); P.op = (o) => { ops.push(o); return { problems: [] }; }; return { turned: P.flTurnToHall(r, old), ops };
  };
  [[0, 0.9], [0, 2.5], [0.8, 0.9], [-0.7, 1.2]].forEach((d) => { const q = run('Sick room', d[0], d[1]); assert.equal(q.turned, false, 'Sick room by ' + d.join(', ') + ' m'); assert.deepEqual(q.ops, []); });
  const g = run('Gestation 3', 0, 38.2); assert.equal(g.turned, true, 'Gestation 3 past the Sick room'); assert.equal(g.ops[0].op, 'turn_room'); assert.equal(g.ops[0].by, 180);
});

test('quadMeets: does the piece of ground that is in sight lie on a room', () => {
  const s = src('flow.ui.js'), a = s.indexOf('function quadMeets'), c = vm.createContext({ Math }); vm.runInContext(s.slice(a, s.indexOf('\n}\n', a) + 3) + ';this.f = quadMeets', c); const f = c.f, V = [[0, 0], [20, 4], [16, 20], [-4, 16]], B = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });
  assert.equal(f(V, B(5, 5, 8, 8)), true, 'a room within it'); assert.equal(f(V, B(-90, -90, 90, 90)), true, 'a room it lies in'); assert.equal(f(V, B(15, 10, 60, 12)), true, 'a room across its edge'); assert.equal(f(V, B(8, -50, 10, 60)), true, 'a long room through it, no corner of which is in sight');
  assert.equal(f(V, B(30, 0, 40, 10)), false, 'beside it'); assert.equal(f(V, B(17, 17, 25, 25)), false, 'past a slanting edge: the boxes round them meet, they do not'); assert.equal(f(V, B(-9, -9, -4, -1)), false);
});

test('a message with an Undo asks whether the action made a step', async () => {
  const s = src('ActLayout3JS.dc.html'), m = /\n  ownStep\(none\) \{.*\}\n/.exec(s); assert.ok(m, 'ownStep is there'); const C = new Function('return class { constructor() { this.alive = true; this.stepN = 3; this.actN = 3; this.dirtyDoc = false; } checkpoint() { if (this.dirtyDoc) { this.dirtyDoc = false; this.stepN++; } } ' + m[0] + '}')();
  const ask = async (set) => { const p = new C(); let none = 0; p.ownStep(() => { none++; }); set(p); await null; await null; return none; };
  assert.equal(await ask(() => {}), 1, 'nothing changed: no Undo'); assert.equal(await ask((p) => { p.dirtyDoc = true; }), 0, 'the change comes right after the message: its Undo stays'); assert.equal(await ask((p) => { p.alive = false; }), 0);
  const p = new C(); p.stepN = 4; let none = 0; p.ownStep(() => { none++; }); await null; await null; assert.equal(none, 0, 'the step was made before the message, by the same click');
});
