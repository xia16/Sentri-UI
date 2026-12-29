// the names of the rooms on the farm (flow.names.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../flow.names.js', import.meta.url), 'utf8').split('Object.assign(Component.prototype')[0];
const { nameLayout, nameTwo } = new Function(src + '\nreturn { nameLayout, nameTwo };')();
const sq = (id, x, y, w, h, o) => Object.assign({ id, x: x + w / 2, y: y + h / 2, poly: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], forms: { whole: [90, 22], tag: [40, 22] }, row: '' }, o), O = { W: 800, H: 600 };
const box = (r, n) => { const f = r.forms[n.f]; return { l: n.x - f[0] / 2, r: n.x + f[0] / 2, t: n.y - f[1] / 2, b: n.y + f[1] / 2 }; }, lap = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
test('two lines are as even as the words let them; a number alone never goes below', () => {
  assert.deepEqual(nameTwo('Small room beside service room 3'), ['Small room beside', 'service room 3']); assert.equal(nameTwo('Farrowing 2'), ''); assert.equal(nameTwo('Office'), ''); assert.deepEqual(nameTwo('Dry sow top left'), ['Dry sow', 'top left']);
});
test('a name lies in its room; one bigger than its room stands beside it with a line to it', () => {
  const big = sq('big', 100, 100, 200, 100), small = sq('small', 500, 300, 30, 30), n = nameLayout([big, small], O);
  assert.equal(n.big.p, 'c'); assert.equal(n.big.line, null); assert.notEqual(n.small.p, 'c'); assert.ok(n.small.line); assert.ok(!lap(box(small, n.small), { l: 500, r: 530, t: 300, b: 330 }), 'it does not hide the room');
});
test('no two names lie on each other, and none on a bar or on another room when there is free ground', () => {
  const R = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R.push(sq('r' + i + j, 100 + i * 130, 120 + j * 110, 40, 30)); const bar = { l: 0, r: 800, t: 0, b: 60 }, n = nameLayout(R, Object.assign({ taken: [bar] }, O)), B = R.map((r) => n[r.id] && box(r, n[r.id]));
  assert.ok(B.every(Boolean), 'all are named'); B.forEach((a, i) => { assert.ok(!lap(a, bar)); B.forEach((b, j) => { if (j > i) assert.ok(!lap(a, b), i + ' ' + j); }); R.forEach((r, j) => { if (j !== i) assert.ok(!lap(a, { l: r.poly[0].x, r: r.poly[1].x, t: r.poly[0].y, b: r.poly[2].y }), i + ' on room ' + j); }); });
});
test('a row of narrow rooms: the first says its name whole, the others say it short', () => {
  const R = [1, 2, 3, 4].map((i) => sq('f' + i, 100 + i * 50, 100, 48, 120, { row: 'F' })), n = nameLayout(R, O); assert.equal(n.f1.f, 'whole'); assert.deepEqual(['f2', 'f3', 'f4'].map((k) => n[k] && n[k].f), ['tag', 'tag', 'tag']);
  const wide = [1, 2, 3].map((i) => sq('f' + i, 100 + i * 120, 100, 118, 120, { row: 'F' })), m = nameLayout(wide, O); assert.deepEqual(['f1', 'f2', 'f3'].map((k) => m[k].f), ['whole', 'whole', 'whole'], 'whole ones where they fit');
});
test('a name stays where it was as long as that place is about as good', () => {
  const r = sq('s', 400, 300, 30, 30), n = nameLayout([r], O); const other = ['a', 'b', 'r', 'l'].find((p) => p !== n.s.p); r.was = { f: 'whole', p: other === 'l' ? 'a' : other }; const m = nameLayout([r], O); assert.equal(m.s.p, r.was.p);
});
test('a name stands on the free floor of its room when it fits there, else in the middle', () => {
  const r = sq('r', 100, 100, 300, 200, { free: { x: 330, y: 200 } }), n = nameLayout([r], O); assert.equal(n.r.p, 'f'); assert.equal(n.r.x, 330);
  const t = sq('t', 100, 100, 300, 200, { free: { x: 390, y: 200 } }), m = nameLayout([t], O); assert.equal(m.t.p, 'c', 'it would stand on the wall');
});
test('one row, one way of saying it: when a name of it is said short, only the first is whole', () => {
  // the third room has a wide neighbour of its own below it: whole names fit for some and not for others
  const w = [120, 60, 120, 60, 120, 120]; let x = 60; const R = w.map((v, i) => { const q = sq('w' + (i + 1), x, 200, v - 2, 120, { row: 'W' }); x += v; return q; }), n = nameLayout(R, O), f = R.map((r) => n[r.id].f);
  assert.ok(f.every((k) => k === 'whole') || f.filter((k) => k === 'whole').length === 1, f.join());
});
test('Weaner 3 and Wea 4 do not stand in one row', () => {
  const forms = () => ({ whole: [90, 22], tag: [60, 22], mini: [40, 22] }), w = [100, 50, 100, 50, 100, 100]; let x = 60; const R = w.map((v, i) => { const q = sq('w' + (i + 1), x, 200, v - 2, 120, { row: 'W', forms: forms() }); x += v; return q; }), n = nameLayout(R, O), f = R.slice(1).map((r) => n[r.id].f);
  assert.equal(new Set(f).size, 1, f.join());
});
test('the names of a row of rooms stand at one height where they fit, also when one room has its free floor elsewhere', () => {
  const R = [1, 2, 3, 4].map((i) => sq('f' + i, 100 + i * 120, 100, 118, 120, { row: 'F' })); R[1].free = { x: R[1].x, y: R[1].y + 30 }; R[1].was = { f: 'whole', p: 'd' };
  const n = nameLayout(R, { W: 1000, H: 600 }); assert.equal(new Set(R.map((r) => Math.round(n[r.id].y))).size, 1);
});
