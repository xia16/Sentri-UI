// Round 34, third pass, keys3: what was typed is saved before the next click does something, and what is picked is found again after an undo.
//   node --test tests/r34d_keys3.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'flow.ui.js'), 'utf8');
const line = (name) => { const l = src.split('\n').filter((x) => x.startsWith('  ' + name + '(')); assert.equal(l.length, 1, name); return l[0]; };
const O = () => new Function('return {\n' + ['flNowAt', 'flSaveSoon', 'flSaveNow'].map(line).join('\n') + '\n};')();

test('what is picked is found by its name after an undo, and nothing else is picked for it', () => {
  const at = O().flNowAt;
  assert.equal(at(['A', 'B', 'D', 'C'], ['A', 'B', 'C'], 2), -1, 'the copy D is gone: not lane C, which stands there now');
  assert.equal(at(['A', 'B', 'D', 'C'], ['A', 'B', 'C'], 3), 2, 'C moved up');
  assert.equal(at(['B', 'C'], ['A', 'B', 'C'], 0), 1, 'A came back before B');
  assert.equal(at(['A', 'Q', 'C'], ['A', 'B', 'C'], 1), 1, 'only the letter changed');
  assert.equal(at(['back 580', 'left 705'], ['back 580', 'right 330', 'left 705'], 1), 2, 'a door that came back before the picked one');
  assert.equal(at(['back 580', 'left 705'], ['back 580', 'left 600'], 1), 1, 'a door that only moved');
  assert.equal(at(['A'], [], 0), -1, 'the room is gone');
});

test('a typed value is saved a moment later, or at once when something is about to happen, and only one time', async () => {
  const f = O(); let n = 0;
  f.flSaveSoon(() => { n++; }); assert.equal(n, 0); f.flSaveNow(); assert.equal(n, 1); await new Promise((r) => setTimeout(r, 5)); assert.equal(n, 1);
  f.flSaveSoon(() => { n++; }); await new Promise((r) => setTimeout(r, 5)); assert.equal(n, 2);
  f.flLeaving = true; f.flSaveSoon(() => { n++; }); assert.equal(n, 3);
});
