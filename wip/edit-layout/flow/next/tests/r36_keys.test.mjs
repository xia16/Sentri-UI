// round 36: one rule for taking back (right button = Esc) and for confirming (Enter = the dark button), flow.keys.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { keyMoved, keyGoOf } = new Function('Component', src('flow.keys.js') + '\nreturn { keyMoved, keyGoOf };')(class {});
const at = (x, y) => ({ x, y, sx: x, sy: y }), ev = (x, y) => ({ clientX: x, clientY: y, screenX: x, screenY: y });

test('a right click may slip 8 px, as a left click may; past that it is a drag', () => {
  assert.equal(keyMoved(at(100, 100), ev(108, 100)), false);
  assert.equal(keyMoved(at(100, 100), ev(107, 107)), true);
  assert.equal(keyMoved(at(100, 100), ev(109, 100)), true);
});
test('the slip is counted on the screen: a page drawn smaller has fewer pixels of its own', () => {
  assert.equal(keyMoved({ x: 50, y: 50, sx: 100, sy: 100 }, { clientX: 55, clientY: 50, screenX: 110, screenY: 100 }), true);
});
const b = (id, o) => Object.assign({ id, dark: true, on: false, seen: true }, o);
test('Enter presses the dark button of the open card or message', () => {
  assert.equal(keyGoOf([b('done'), b('xw:go')]).id, 'xw:go');
  assert.equal(keyGoOf([b('dup:go'), b('done')]).id, 'dup:go');
  assert.equal(keyGoOf([b('vw:modeToggle'), b('go')]).id, 'go');
});
test('it never leaves a place, never begins something new, and never presses what nobody sees', () => {
  assert.equal(keyGoOf([b('done')]), null);
  assert.equal(keyGoOf([b('ed:save')]), null);
  assert.equal(keyGoOf([b('addlane')]), null);
  assert.equal(keyGoOf([b('first')]), null);
  assert.equal(keyGoOf([b('xw:go', { seen: false })]), null);
  assert.equal(keyGoOf([b('back', { dark: false })]), null);
  assert.equal(keyGoOf([]), null);
});
test('a choice that is switched on is dark too, and is not what Enter means', () => {
  assert.equal(keyGoOf([b('xw:go'), b('xw:all', { on: true })]).id, 'xw:go');
});
test('of two cards the one in front', () => { assert.equal(keyGoOf([b('fitroom'), b('ed:all')]).id, 'ed:all'); });
