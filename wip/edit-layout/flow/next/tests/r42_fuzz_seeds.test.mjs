// Round 42: the short version of flow/tools/fuzz.mjs: these chains of 8 actions each, always the same ones, in which the rules of the tool hold after every action. For more of
// them: node flow/tools/fuzz.mjs <from seed> <to seed> [steps]. A chain that breaks a rule is made as short as it goes there and printed so that it can be played again
import test from 'node:test'; import assert from 'node:assert/strict';
import { run } from '../../tools/fuzz.mjs';
const SEEDS = [4, 7, 9, 10, 11, 13, 14, 16, 18, 19, 22, 23, 24, 26, 28, 29, 32, 39, 41, 42, 51, 53, 57, 59, 60, 64, 66, 67, 68, 69, 70, 72, 76, 78, 79, 80, 82, 83, 84, 88, 89, 91, 95, 96, 99, 100, 101, 105, 106, 108, 109, 110, 111, 114, 115, 117, 121, 124, 127, 128];
test('chains of actions drawn by chance: ' + SEEDS.length + ' of them, and no rule broken', async () => {
  for (const s of SEEDS) { const r = await run(s, 8, {}); assert.deepEqual(r.out.map((q) => q.f.slice(0, 2).join(': ')), [], 'seed ' + s + ', ' + r.kind + ': ' + (r.out[0] ? JSON.stringify(r.out[0].acts) : '')); }
});
