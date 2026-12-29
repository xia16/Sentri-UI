// round 35: every step in an open room shows only the marks it needs (flow.focus.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { focusOf, focusFull, proto } = new Function('Component', src('flow.focus.js') + '\nreturn { focusOf, focusFull, proto: Component.prototype };')(class {});
const G = new Function('Component', src('flow.guide.js') + '\nreturn { guideBox };')(class {});

test('nothing picked: a few numbers, everything that can be dragged or clicked', () => {
  assert.deepEqual(focusOf({}), { pens: 'few', letters: true, doors: true, grips: true, big: true, devices: 'all', quiet: '' });
});
test('a fan or a controller is placed: what hangs on the walls already stays, greyed', () => {
  const f = focusOf({ add: 'dev', serves: 'room', kind: 'fan' }); assert.equal(f.devices, 'walls'); assert.equal(f.quiet, 'fan');
});
test('devices show only where one looks for them: the room at rest, and those of the kind at hand', () => {
  assert.equal(focusOf({ add: 'dev', serves: 'pens', kind: 'camera' }).devices, 'camera');
  // (a device picked: one goes from one to the next to type their codes, so the others stay, greyed)
  ['room', 'spot', 'pens'].forEach((s) => { const f = focusOf({ pk: 'dev', serves: s, kind: 'fan' }); assert.equal(f.devices, 'all'); assert.equal(f.quiet, 'fan'); });
  [{ add: 'dev' }, { add: 'lane' }, { add: 'door' }, { add: 'space' }, { sel: true }, { pick: true }, { pk: 'door' }, { pk: 'walk' }, { pk: 'room' }, { shape: true, pk: 'room' }, { xw: true }, { drag: true }].forEach((s) => assert.equal(focusOf(s).devices, 'none', JSON.stringify(s)));
});
test('pen numbers show only where a pen is chosen', () => {
  [{ add: 'lane' }, { add: 'door' }, { add: 'dev', serves: 'room', kind: 'fan' }, { add: 'dev', serves: 'spot', kind: 'temp' }, { pk: 'dev', serves: 'spot', kind: 'temp' }, { pk: 'room' }, { shape: true, pk: 'room' }, { drag: true }].forEach((s) => assert.equal(focusOf(s).pens, 'none', JSON.stringify(s)));
  assert.equal(focusOf({ add: 'space' }).pens, 'first', 'a + stands at the end of every lane; the pen under the pointer says its own number (round 36)');
  [{ add: 'dev', serves: 'pens', kind: 'water' }, { pk: 'walk' }].forEach((s) => assert.equal(focusOf(s).pens, 'few', JSON.stringify(s)));
  [{ sel: true }, { pick: true }, { xw: true }, { pk: 'dev', serves: 'pens', kind: 'camera' }].forEach((s) => assert.equal(focusOf(s).pens, 'lane', JSON.stringify(s)));
});
test('a door picked: the first number of every lane, for the door decides at which end they start', () => {
  const self = Object.create(proto), f = Object.assign(focusOf({ pk: 'door' }), { lanes: [] }), away = (code) => self.fcAway({ kind: 'pen', roomId: 'r1', pen: { code: code, lane: 0 } }, f, { roomId: 'r1' });
  assert.deepEqual(['A1', 'A2', 'A11', 'B1', 'AB1'].map(away), [false, true, true, false, false]);
});
test('"drag me" only on what this step drags', () => {
  [{}, { sel: true }, { pk: 'door' }, { drag: true }].forEach((s) => assert.equal(focusOf(s).grips, true, JSON.stringify(s)));
  [{ add: 'lane' }, { add: 'dev' }, { add: 'dev', serves: 'pens', kind: 'camera' }, { pk: 'dev', serves: 'pens', kind: 'camera' }, { pk: 'room' }].forEach((s) => assert.equal(focusOf(s).grips, false, JSON.stringify(s)));
});
test('a + for a lane clicked, two ways to choose from: as while the + are there', () => {
  assert.deepEqual(focusOf({ choice: true }), focusOf({ add: 'lane' }));
});
test('what is being added comes before what was picked', () => {
  assert.deepEqual(focusOf({ add: 'door', pk: 'dev', serves: 'pens', kind: 'camera', sel: true }), focusOf({ add: 'door' }));
});
test('a lane is full for a kind when every one of its pens has one', () => {
  const ps = [{ code: 'A1', lane: 0 }, { code: 'A2', lane: 0 }, { code: 'B1', lane: 1 }, { code: 'B2', lane: 1 }];
  assert.deepEqual([...focusFull(ps, [])], []);
  assert.deepEqual([...focusFull(ps, [{ pens: ['A1'] }, { pens: ['A2', 'B1'] }])], [0], 'two that share a lane fill it together');
  assert.deepEqual([...focusFull(ps, [{}, { pens: ['A1', 'A2', 'B1', 'B2'] }])], [0, 1]);
});
test('numbers of a row stand further apart where one only finds the way, and the large pens keep theirs', () => {
  assert.ok(proto.fcGap(focusOf({}), false) > proto.fcGap(focusOf({ sel: true }), false));
  assert.equal(proto.fcGap(focusOf({}), true), 0, 'large pens, at rest'); assert.equal(proto.fcGap(null, false), 0, 'not in an open room: as before'); assert.equal(proto.fcGap(focusOf({ pk: 'door' }), false), 0, 'one number a row: no distance to keep');
});
test('what stays away: the number of the pen under the pointer never does, another room is left alone', () => {
  const u = { roomId: 'r1' }, self = Object.assign(Object.create(proto), {}), pen = (code, lane) => ({ kind: 'pen', roomId: 'r1', fcUp: code === 'B7', pen: { code: code, lane: lane } });
  const lane = Object.assign(focusOf({ sel: true }), { lanes: [0] }), door = focusOf({ add: 'door' });
  assert.equal(self.fcAway(pen('A3', 0), lane, u), false); assert.equal(self.fcAway(pen('B3', 1), lane, u), true); assert.equal(self.fcAway(pen('B7', 1), lane, u), false);
  assert.equal(self.fcAway({ kind: 'lane', roomId: 'r1' }, door, u), true); assert.equal(self.fcAway({ kind: 'door', roomId: 'r1' }, door, u), false); assert.equal(self.fcAway({ kind: 'lane', roomId: 'r2' }, door, u), false);
  const cam = focusOf({ add: 'dev', serves: 'pens', kind: 'camera' }); assert.equal(self.fcAway({ kind: 'device', roomId: 'r1', devKind: 'camera' }, cam, u), false); assert.equal(self.fcAway({ kind: 'device', roomId: 'r1', devKind: 'water' }, cam, u), true);
});
test('an open menu: the line that has no place beside it waits, it does not go up over the room', () => {
  assert.equal(!!G.guideBox(1360, 300, 312, 376, true, true).hide, false, 'space beside the menu: it stays');
  const g = G.guideBox(950, 470, 312, 376, true, true); assert.equal(g.hide, true); assert.equal(g.b, 80);
  assert.equal(!!G.guideBox(950, 470, 312, 376, true, false).hide, false);
});
