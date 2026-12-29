// round 36, the developers' second report: 13 (codes and ids of devices), 16 (where the mark of a line stands), 21 (what is said)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as E from '../layout.engine.js';
const T = [{ op: 'add_pen_type', id: 'c', name: 'Crate', uses: ['Farrowing'], per: 1, w: 180, l: 260 }], A = (n) => Array.from({ length: n }, (x, i) => 'A' + (i + 1));
const farm = (...ops) => { const r = E.applyOps(E.emptyDoc(), T.concat([{ op: 'add_room', id: 'a', name: 'F 1', at: { x: 0, z: 0 }, lanes: [{ runs: [{ type: 'c', n: 6 }] }, { runs: [{ type: 'c', n: 6 }] }] }, { op: 'add_room', id: 'b', name: 'F 2', at: { x: 3000, z: 0 }, lanes: [{ runs: [{ type: 'c', n: 6 }] }, { runs: [{ type: 'c', n: 6 }] }] }], ops)); assert.deepEqual(r.problems, []); return r.doc; };
const run = (d, o) => E.applyOps(d, [].concat(o)), room = (d, id) => d.rooms.find((r) => r.id === id), codes = (r) => (r.devices || []).map((x) => x.kind + ':' + (x.code || '')).sort().join(' ');
const twice = (d) => { const a = [].concat(...d.rooms.map((r) => r.devices || [])), two = (l) => l.filter((x, i) => x && l.indexOf(x) !== i); return two(a.map((x) => x.id)).concat(two(a.map((x) => x.code))); };
const dev = (id, kind, x) => Object.assign({ op: 'add_device', room: 'a', id: id, kind: kind }, x), hung = [dev('t', 'temp', { u: 200, v: 300, code: 'TH-1' }), dev('w', 'water', { pens: A(6), code: 'WT-1' }), dev('k', 'camera', { pens: A(3) })];
test('13: a copy of a room has the devices, without their codes and with ids of its own', () => {
  [{ times: 1 }, { times: 3, side: 'east', gap: 0, shove: true }, { times: 3, across: 190, gap: 0 }, { times: 3, across: 190, gap: 0, pairs: true }, { by: { x: 0, z: 4000 }, exact: true }].forEach((o) => {
    const r = run(farm(...hung), Object.assign({ op: 'copy_room', room: 'a' }, o)), d = r.doc; assert.deepEqual(r.problems, []); assert.deepEqual(twice(d), []); assert.equal(codes(room(d, 'a')), 'camera: temp:TH-1 water:WT-1'); assert.ok(r.made.length); r.made.forEach((id) => { assert.equal(codes(room(d, id)), 'camera: temp: water:'); assert.deepEqual(room(d, id).devices[1].pens, A(6)); });
  });
});
test('13: a code is on one device only', () => {
  const d = farm(...hung), n = run(d, { op: 'add_device', room: 'b', id: 'x', kind: 'temp', u: 100, v: 100 }).doc;
  assert.match(run(n, { op: 'set_device', room: 'b', device: 'x', code: ' th-1 ' }).problems[0], /th-1 is in F 1 already/); assert.match(run(n, { op: 'add_device', room: 'b', kind: 'temp', code: 'TH-1' }).problems[0], /already/);
  assert.deepEqual(run(n, { op: 'set_device', room: 'a', device: 't', code: 'TH-1' }).problems, [], 'its own code again'); assert.equal(codes(room(run(n, { op: 'set_device', room: 'a', device: 't', code: '' }).doc, 'a')), 'camera: temp: water:WT-1');
  const two = run(d, { op: 'add_device', room: 'a', id: 't', kind: 'nh3', u: 1, v: 1 }).doc; assert.deepEqual(twice(two), []);
});
test('13: made like another room, it keeps its own codes where the same device stays', () => {
  const like = { op: 'like_room', room: 'b', from: 'a', push: true, devices: 'keep' };
  // the sensor hangs elsewhere, the water line serves fewer pens: they are the same devices
  const d = run(farm(...hung), [{ op: 'add_device', room: 'b', id: 't2', kind: 'temp', u: 500, v: 900, code: 'TH-2' }, { op: 'add_device', room: 'b', id: 'w2', kind: 'water', pens: A(4), code: 'WT-2' }]).doc, r = run(d, like); assert.deepEqual(r.problems, []);
  assert.equal(codes(room(r.doc, 'b')), 'camera: temp:TH-2 water:WT-2'); assert.deepEqual(twice(r.doc), []); assert.ok(room(r.doc, 'b').devices.some((x) => x.id === 't2' && x.u === 200)); assert.ok(room(r.doc, 'b').devices.some((x) => x.id === 'w2' && x.pens.length === 6));
  // two cameras on the same pens are two devices, also when the room had one there
  const k = run(farm(dev('k1', 'camera', { pens: A(6) }), dev('k2', 'camera', { pens: A(6) })), [{ op: 'add_device', room: 'b', id: 'q', kind: 'camera', pens: A(6), code: 'CAM-9' }, like]).doc; assert.deepEqual(twice(k), []); assert.equal(codes(room(k, 'b')), 'camera: camera:CAM-9');
  // of two, the one with a code stays, and each goes to the nearest place
  const m = run(farm(dev('s', 'temp', { u: 100, v: 100 })), [{ op: 'add_device', room: 'b', id: 'n', kind: 'temp', u: 110, v: 100 }, { op: 'add_device', room: 'b', id: 'c', kind: 'temp', u: 600, v: 900, code: 'TH-5' }, like]).doc; assert.equal(codes(room(m, 'b')), 'temp:TH-5');
  const n = run(farm(dev('s', 'temp', { u: 100, v: 100 }), dev('s2', 'temp', { u: 600, v: 900 })), [{ op: 'add_device', room: 'b', id: 'x', kind: 'temp', u: 590, v: 800, code: 'FAR' }, { op: 'add_device', room: 'b', id: 'y', kind: 'temp', u: 120, v: 180, code: 'NEAR' }, like]).doc; assert.deepEqual(room(n, 'b').devices.map((x) => x.code + x.u), ['NEAR100', 'FAR600']);
});
test('13: put back as it was: a code that is in another room by now stays there, one typed since then stays with its device', () => {
  const d = farm(...hung), was = structuredClone(room(d, 'a')), x = run(d, [{ op: 'set_device', room: 'a', device: 't', code: '' }, { op: 'add_device', room: 'b', id: 'x', kind: 'temp', u: 1, v: 1, code: 'TH-1' }, { op: 'set_device', room: 'a', device: 'k', code: 'CAM-1' }]).doc;
  const r = run(x, { op: 'room_back', room: 'a', was: was }); assert.deepEqual(r.problems, []); assert.deepEqual(twice(r.doc), []); assert.equal(codes(room(r.doc, 'a')), 'camera:CAM-1 temp: water:WT-1'); assert.ok(r.changes.some((c) => c === 'TH-1 stays in F 2'));
  // the code went from one device of the room to another one of it
  const y = run(d, [{ op: 'set_device', room: 'a', device: 't', code: '' }, { op: 'set_device', room: 'a', device: 'k', code: 'TH-1' }, { op: 'room_back', room: 'a', was: was }]); assert.deepEqual(twice(y.doc), []);
});
const src = fs.readFileSync(new URL('../flow.devs.js', import.meta.url), 'utf8'), pure = new Function(src.slice(0, src.indexOf('Object.assign(Component.prototype')) + '; return { dvCame };')();
test('13: what is said once', () => {
  const c = pure.dvCame; assert.deepEqual(c([], []), { bare: '', gone: '', less: '' }); assert.equal(c([], [{ id: 'a', code: '' }]).bare, ' · 1 device without a code'); assert.equal(c([{ id: 'a', code: '' }], [{ id: 'a', code: '' }, { id: 'b', code: '' }, { id: 'c', code: '' }, { id: 'd', code: 'X' }]).bare, ' · 2 devices without a code');
  assert.equal(c([{ id: 'a', code: 'K' }], []).gone, ' · K was taken down'); assert.equal(c([{ id: 'a', code: 'K' }, { id: 'b', code: 'L' }, { id: 'c', code: '' }], []).gone, ' · 2 devices with a code were taken down');
});
test('16: a line with branches says which piece joins them, one with a single branch has none', () => {
  const d = (L) => { const r = E.applyOps(E.emptyDoc(), T.concat([{ op: 'add_room', id: 'a', name: 'F 1', at: { x: 0, z: 0 }, lanes: Array.from({ length: L }, () => ({ runs: [{ type: 'c', n: 6 }] })) }, dev('w', 'water', { pens: [].concat(...'ABCD'.slice(0, L).split('').map((l) => A(6).map((c) => l + c.slice(1)))) })])); assert.deepEqual(r.problems, []); return E.derive(r.doc).room.a.devices[0]; };
  const down = (x) => [...new Set(x.route.segs.filter((g) => g[0] === g[2]).map((g) => g[0]))].sort((a, b) => a - b), on = (x) => x.route.segs.some((g) => g[0] === g[2] && g[0] === x.u && x.v > Math.min(g[1], g[3]) && x.v < Math.max(g[1], g[3]));
  // (two lanes that share their aisle have one branch between them)
  [1, 2].forEach((n) => { const x = d(n); assert.equal(down(x).length, 1); assert.equal(x.route.bar, null); assert.ok(on(x), 'its mark is on the line'); });
  [3, 4].forEach((n) => { const x = d(n), b = x.route.bar; assert.deepEqual([b[0], b[2], b[1], b[2]], x.route.segs[0]); const a = down(x); assert.deepEqual([b[0], b[1]], [a[0], a[a.length - 1]]); assert.equal(b[3], -1, 'the main door is at the low end, and so is the piece'); });
});
const vsrc = fs.readFileSync(new URL('../view.devs.js', import.meta.url), 'utf8'), at0 = vsrc.indexOf('function vdBarAt('), barAt = new Function(vsrc.slice(at0, vsrc.indexOf('Object.assign(Component.prototype', at0)) + '; return vdBarAt;')();
test('16: the place on the joining piece', () => {
  const box = (x, y, r) => ({ l: x - r, r: x + r, t: y - r, b: y + r }), at = (t) => box(100 + 200 * t, 50, 15), L = (x, y) => box(x, y || 50, 17);
  assert.deepEqual(barAt(at, [], [], null), { t: 0.5, free: true }); assert.deepEqual(barAt(at, [L(200, 100)], [], null), { t: 0.5, free: true }, 'a letter further away does not matter');
  const q = barAt(at, [L(205)], [], null); assert.ok(q.free && q.t < 0.5 && Math.abs(100 + 200 * q.t - 205) >= 39, 'beside the letter, on the side nearer the middle'); assert.ok(100 + 200 * q.t > 155);
  assert.deepEqual(barAt(at, [100, 130, 160, 200, 240, 270, 300].map((x) => L(x)), [], null), { t: 0.5, free: false }, 'letters all along it: the middle, and they step aside');
  assert.ok(barAt(at, [100, 130, 160, 200, 240, 270, 300].map((x) => L(x)), [L(200)], null).t !== 0.5, 'a sign that does not step aside');
  assert.deepEqual(barAt(at, [], [], 0.45), { t: 0.45, free: true }, 'it does not go to and fro'); assert.equal(barAt(at, [], [], 0.2).t, 0.5); assert.equal(barAt(() => null, [], [], 0.5), null, 'out of sight'); assert.equal(barAt((t) => (t < 0.7 ? null : at(t)), [], [], null).t, 0.7);
});
