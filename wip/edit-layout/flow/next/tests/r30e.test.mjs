import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js'; import fs from 'node:fs';
const F = () => JSON.parse(fs.readFileSync(new URL('../../cases/farms/two-wings.json', import.meta.url)));
test('a zone that is moved takes along the rooms in no zone that stand on it or against its rooms, and no others', () => {
  const d = F(), z = d.zones[0], was = Object.fromEntries(d.rooms.map((r) => [r.name, r.at.x])), r = E.applyOps(d, [{ op: 'move_zone', zone: z.id, dx: -1000, dz: 0 }], { mutate: true }); assert.deepEqual(r.problems, []);
  d.rooms.forEach((q) => assert.equal(q.at.x - was[q.name], /Farrowing|Nursery/.test(q.name) ? 0 : -1000, q.name));
});
