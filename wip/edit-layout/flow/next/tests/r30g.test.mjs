import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
// the pure parts of flow.names.js, flow.seat.js and flow.twins.js
const load = (f, names) => { const c = vm.createContext({ Component: class {}, Object, Math, JSON }); vm.runInContext(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8') + ';this.out = { ' + names + ' }', c); return c.out; };
test('what stands in a room, in a few words', () => {
  const { nameBrief } = load('flow.names.js', 'nameBrief'), P = (...n) => n.flatMap((k, l) => Array.from({ length: k }, () => ({ lane: l })));
  assert.equal(nameBrief(P(26, 26)), '2 lanes of 26 pens'); assert.equal(nameBrief(P(26, 23)), 'Lanes of 26 and 23 pens'); assert.equal(nameBrief(P(4)), '4 pens'); assert.equal(nameBrief(P(1)), '1 pen'); assert.equal(nameBrief([]), 'No pens yet'); assert.equal(nameBrief(P(9, 8, 7, 6, 5)), '5 lanes, 35 pens'); assert.equal(nameBrief([{ shape: 1 }, { shape: 2 }]), '2 pens');
});
test('a room held over another: its middle to change places, its side or the gap to go in between, open ground nothing', () => {
  const { seatAt } = load('flow.seat.js', 'seatAt'), b = (id, x0, x1) => ({ id: id, ax: 'x', f: { x0: x0, x1: x1, z0: 0, z1: 2000 } }), bs = [b('a', 0, 900), b('b', 1000, 1900), b('c', 2900, 3800)], F = (x) => ({ x0: x - 450, x1: x + 450, z0: 100, z1: 2100 }), at = (x, z = 1000) => { const r = seatAt({ x: x, z: z }, F(x), bs); return r && Object.values(r).join(); };
  assert.equal(at(450), 'a'); assert.equal(at(850), 'a,true'); assert.equal(at(950), 'a,true'); assert.equal(at(1050), 'b,false'); assert.equal(at(1450), 'b');
  assert.equal(at(2400), null, 'a gap it fits in is open ground'); assert.equal(at(450, 2500), null); assert.equal(seatAt({ x: 890, z: 1000 }, { x0: 800, x1: 1700, z0: 0, z1: 2000 }, [bs[0]]), null, 'a metre over a neighbour is a snap, not a swap');
});
test('names and devices said short', () => {
  const { twinNames, twinDevs } = load('flow.twins.js', 'twinNames, twinDevs'), n = (k) => ({ camera: 'Camera', fan: 'Ventilation fan' }[k]);
  assert.equal(twinNames(['Room 2', 'Room 3', 'Room 4']), 'Room 2, 3 and 4'); assert.equal(twinNames(['Boars', 'Gilts']), 'Boars and Gilts'); assert.equal(twinDevs([{ kind: 'camera' }], n), 'camera'); assert.equal(twinDevs([{ kind: 'fan' }, { kind: 'fan' }], n), 'ventilation fans'); assert.equal(twinDevs([{ kind: 'fan' }, { kind: 'camera' }], n), 'devices');
});
test('how far a dragged room stands from the one next to it', () => {
  const { nearRoom } = load('flow.seat.js', 'nearRoom'), b = (id, x0, x1, z0 = 0, z1 = 2000) => ({ id, f: { x0, x1, z0, z1 } }), F = { x0: 1140, x1: 2040, z0: 0, z1: 2000 };
  const n = nearRoom(F, [b('a', 0, 900), b('c', 2500, 3400)]); assert.equal(n.id + n.d, 'a240'); assert.equal(n.p.join(), '900,1000,1140,1000');
  assert.equal(nearRoom(F, [b('a', 0, 1140)]).d, 0); assert.equal(nearRoom(F, [b('a', 0, 900, 3000, 5000)]), null, 'a room that is off to the side is not next to it'); assert.equal(nearRoom(F, []), null);
  assert.equal(nearRoom(F, [b('d', 1200, 2000, 2150, 4000)]).p.join(), '1600,2000,1600,2150');
});
test('the note after Done says what was changed', () => {
  const c = vm.createContext({ Component: class {}, Object, Math, JSON }); ['flow.twins.js', 'flow.names.js'].forEach((f) => vm.runInContext(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), c)); const say = vm.runInContext('savedSay', c);
  const R = (n, x = 0, l = 1) => ({ id: 'r' + n, name: 'Room ' + n, num: n, at: { x, z: 0 }, lanes: l }), a = [R(1), R(2), R(3), R(4), R(5)];
  assert.equal(say(a, a, []), 'Layout saved'); assert.equal(say(a, [R(1), R(2), R(3, 0, 2), R(4, 0, 2), R(5, 90)], []), 'Layout saved · Room 3 and 4 changed', 'a room that only moved over is not named beside one that was changed');
  assert.equal(say(a, [R(1, 5), R(2), R(3), R(4), R(5)], []), 'Layout saved · Room 1 moved'); assert.equal(say(a, a.slice(1), []), 'Layout saved · Room 1 deleted');
  assert.equal(say(a, a.map((r) => ({ ...r, lanes: 9 })), []), 'Layout saved · 5 rooms changed'); assert.equal(say(a, a.concat(R(6), R(7)).map((r) => (r.num === 1 ? { ...r, lanes: 3 } : r)), []), 'Layout saved · Room 6 and 7 added · Room 1 changed'); assert.equal(say(a, a.concat({ id: 'n', name: 'Group', at: {} }), ['Group']), 'Layout saved · Group has no pens yet');
});
