// round 42, pick: what a device says when no pig, one pig or many live in its pens
//   node --test tests/r42_pick.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const R = new Function('Component', 'PIGS_MODULE', src('view.pens.js') + '\n' + src('view.devs.js') + '; return vdRead;')(function Component() {}, P), pens = ['A1', 'A2', 'A3'], none = { A1: {}, A2: { kind: '' } }, one = { A2: { kind: 'sow' } };

test('F21: a scale over pens without pigs gives no average', () => {
  [none, {}].forEach((c) => { const r = R({ id: 's', kind: 'scale', pens }, c, 'r'); assert.equal(r.text, 'No pigs'); assert.equal(r.pigs, 0); });
  assert.equal(R({ id: 's', kind: 'scale', pens: [] }, one, 'r').text, 'No pigs');
});
test('F21: with one pig or more it reads as before', () => {
  const r = R({ id: 's', kind: 'scale', pens }, one, 'r'); assert.equal(r.text, '215 kg'); assert.equal(r.pigs, 1);
  assert.equal(R({ id: 's', kind: 'scale', pens }, { A1: { kind: 'weaners', n: 9 } }, 'r').text, '11.2 kg');
});
test('what is counted or used is nothing without pigs, and is said so', () => {
  assert.equal(R({ id: 'w', kind: 'water', pens }, none, 'r').text, '0 l'); assert.equal(R({ id: 'f', kind: 'feeder', pens }, none, 'r').text, '0 kg'); assert.equal(R({ id: 'h', kind: 'heat', pens }, none, 'r').text, '0 of 3 on');
});
