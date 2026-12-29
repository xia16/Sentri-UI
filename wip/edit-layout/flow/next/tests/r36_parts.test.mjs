// round 36: a pen with more pigs than its floor holds (04), the line in the pen editor (19), one stall in the hand (20)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const at = (f) => new URL('../' + f, import.meta.url), src = (f) => fs.readFileSync(at(f), 'utf8'), P = await import(at('pigs.module.js'));
const floor = (w, l, st) => P.penFloor(w, l, st || 0.05, new Uint8Array(Math.round(w / (st || 0.05)) * Math.round(l / (st || 0.05))), 0.12);
const spine = (q, L) => [-0.36, -0.18, 0, 0.18, 0.36].map((s) => [q.x + Math.cos(q.yaw) * L * s, q.z - Math.sin(q.yaw) * L * s]);
// pairs of pigs whose backs are nearer than a body is wide
const through = (l, L) => { const A = l.map((q) => spine(q, L)); let n = 0; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (Math.min(...A[i].flatMap((a) => A[j].map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))) < L * P.WIDE * 0.7) n++; return n; };
const CASES = [[5, 4, 'sow'], [3, 5, 'finisher'], [1.5, 2.4, 'weaner'], [2.4, 2.4, 'gilt'], [3, 3.5, 'boar'], [2, 2, 'sow']];
test('04: any number of pigs in any pen: none through another one, as they live and in line', () => {
  CASES.forEach(([w, l, cls]) => { const L = P.CLASSES[cls], G = floor(w, l), many = Math.ceil(w * l / (L * L * P.WIDE)); [0.4, 0.8, 1, 1.4, 3].forEach((f) => { const n = Math.max(1, Math.round(many * f)), a = P.scatter(P.makeRng(n), G, n, { cls: cls, len: L }), b = P.lineAll(P.makeRng(n), G, a.length, { cls: cls, len: L }).pigs, t = w + ' x ' + l + ' m, ' + n + ' of ' + cls;
    assert.ok(a.length >= Math.min(n, 1), t + ': nobody'); assert.ok(a.length <= n, t); assert.equal(through(a, L), 0, t + ': ' + a.length + ' drawn'); assert.equal(through(b, L), 0, t + ', in line'); assert.ok(b.length >= a.length - 1, t + ': ' + a.length + ' lie, ' + b.length + ' stand in line'); if (f < 0.6) assert.equal(a.length, n, t + ': there is room for all'); }); });
});
test('04: how many are drawn does not change by itself, and more pigs never show as fewer', () => {
  CASES.forEach(([w, l, cls]) => { const L = P.CLASSES[cls], many = Math.ceil(w * l / (L * L * P.WIDE)); let last = 0; for (let n = Math.ceil(many * 0.7); n < many * 3; n += Math.max(1, Math.round(many / 6))) { const c = [1, 2, 3].map((s) => P.scatter(P.makeRng(s * 31), floor(w, l), n, { cls: cls, len: L }).length); assert.equal(new Set(c).size, 1, w + ' x ' + l + ', ' + n + ' of ' + cls + ': ' + c); assert.ok(c[0] >= last, n + ' of ' + cls + ' show ' + c[0] + ', fewer pigs showed ' + last); last = c[0]; } });
});
test('04: a very full pen does not keep one waiting, and fifty like it even less', () => {
  const G = floor(8, 12, 0.055), go = () => { const t = performance.now(); P.scatter(P.makeRng(1), G, 1200, { cls: 'weaner', len: P.CLASSES.weaner }); return performance.now() - t; }, a = go(), b = go(); assert.ok(a < 1500, a + ' ms'); assert.ok(b < a * 1.2 + 20, b + ' ms the second time');
});
// ---------- the line ----------
const guide = new Function('Component', src('flow.guide.js') + '\nreturn { text: guideText, C: Component.prototype };')(class {});
test('19: the pen editor has its line whatever the room was doing when it was opened', () => {
  const st = (F) => guide.C.gdState.call({ FL: F, flRoom: () => ({ lanes: [] }), gdPen: () => ({ at: 'pen', pick: 'start' }) }, { vm: 'edit', view: 'room' });
  [{}, { pick: { lane: 0, at: null } }, { add: true }, { np: 'x' }, { choice: {} }, { msg: 'Lane added' }].forEach((q) => assert.equal(guide.text(st(Object.assign({ ed: {} }, q)))[1], 'Click the pen to start from', JSON.stringify(q)));
  assert.equal(st({ pick: { lane: 0 } }), null, 'in the room the list of pens needs no line');
});
test('20: the line names what is in the hand', () => {
  assert.equal(guide.text({ at: 'pen', pick: 'carry', part: 'stall' })[1], 'Click where the stall goes'); assert.equal(guide.text({ at: 'pen', pick: 'carry' })[1], 'Click where it goes');
});
