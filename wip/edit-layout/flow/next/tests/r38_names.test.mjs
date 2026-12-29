// A field and a method of the same name: the field wins, and the method is gone from that moment on. It happened once (a counter called pkUp put away the function that says
// how high the floor of a pen is, and no pig was drawn any more), and no unit test could see it, because it needs both files in one page.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../ActLayout3JS.dc.html', import.meta.url), 'utf8');
test('no field of the page has the name of one of its methods', () => {
  const methods = new Set(); for (const m of page.matchAll(/^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*\{/gm)) methods.add(m[1]);
  ['if', 'for', 'while', 'switch', 'catch', 'function', 'constructor'].forEach((w) => methods.delete(w)); assert.ok(methods.size > 300, 'the methods are found: ' + methods.size); assert.ok(methods.has('pkUp'));
  const hit = new Set(); for (const m of page.matchAll(/\bthis\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) if (methods.has(m[1])) hit.add(m[1]);
  assert.deepEqual([...hit], []);
});
