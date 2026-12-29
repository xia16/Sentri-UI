// round 38, the bars: the line at the bottom while rooms are picked, and the steps that are kept over a visit to another page.
//   node --test tests/r38_bars.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const { text, C } = new Function('Component', read('flow.guide.js') + '\nreturn { text: guideText, C: Component.prototype };')(class {});

test('rooms picked on the farm: the line says that they can be dragged, one or all of them', () => {
  const st = (ids) => C.gdState.call({ M: () => ({ rooms: [1, 2, 3] }), yardDots: () => [], plcScope: () => null }, { vm: 'edit', view: 'farm', selKind: ids.length ? 'room' : '', selIds: ids });
  assert.deepEqual(text(st(['a'])), ['drag', 'Drag the room to move it']);
  assert.deepEqual(text(st(['a', 'b'])), ['drag', 'Drag one of the rooms to move them all']);
  assert.deepEqual(text(st([])), ['drag', 'Drag a room to move it, click it to open it']);
  assert.match(text(Object.assign(st(['a', 'b']), { over: 'zonetag' }))[1], /^Drag the name/);
});
test('a visit to another page keeps the steps, also when everything was taken back, and forgets nothing it had', () => {
  const src = read('ActLayout3JS.dc.html'), a = src.indexOf('\n  keepFarm() {'), fn = src.slice(a, src.indexOf('\n  }\n', a) + 4);
  const window = {}, keep = new Function('window', 'return ({' + fn + '}).keepFarm;')(window), me = (o) => Object.assign({ m: { rooms: [] }, applied: 'view', clone: (x) => JSON.parse(JSON.stringify(x)), ui: () => ({}), sample: true }, o);
  keep.call(me({ hist: { past: [], future: [] } })); assert.equal(window.__sentriFarm, undefined, 'nothing was done: nothing is kept');
  const h = { past: [{ label: 'x' }], future: [], cur: 'c' }; keep.call(me({ hist: h, roomsIn: [1], roomsWere: { a: 1 }, pathsIn: [2] })); assert.equal(window.__sentriFarm.hist, h); assert.deepEqual(window.__sentriFarm.was, [[1], { a: 1 }, [2]]);
  keep.call(me({ hist: { past: [], future: [] } })); assert.equal(window.__sentriFarm.hist, h, 'a second visit without a change');
  const back = { past: [], future: [{ label: 'x' }], cur: 'd' }; keep.call(me({ hist: back })); assert.equal(window.__sentriFarm.hist, back, 'what was taken back can still be done again');
});
