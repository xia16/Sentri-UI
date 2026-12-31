// The Edit layout and Farm view console keeps a tree of walkthroughs: whole jobs that somebody did from pictures only
// (wip/edit-layout/notes/walk-tree.md). A change to the console must say which of these walks look different since, and those
// steps must be walked again before it merges. This test needs no browser: it compares the build in wip/edit-layout/one/ with the
// one the tree was last checked on, and fails while a walk is marked "walk again".
// To make it pass: node wip/edit-layout/flow/tools/tree.cjs check --round N --what "what was changed", then look at every
// step it marks (tree.cjs pictures --marked 1 <folder>) and keep them (tree.cjs keep --marked 1 --by "who"). See wip/edit-layout/HANDOFF.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tool = path.join(root, 'wip/edit-layout/flow/tools/tree.cjs');
const tree = path.join(root, 'wip/edit-layout/flow/cases/ux/tree.json');

test('every walkthrough a change to the console touches was walked again', { skip: !fs.existsSync(tree) && 'no tree of walkthroughs here' }, () => {
  const { gate, load } = createRequire(import.meta.url)(tool);
  const open = gate(load());
  assert.deepEqual(open, [], 'WALK TREE:\n' + open.join('\n'));
});
