// Round 42, after the merge: what the older walks found when all repairs stood together
//   node --test tests/r42_main.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { begin, chain, facts } from '../../tools/fuzz.mjs'; import { derive } from '../layout.engine.js';
const play = async (kind, acts) => { const H = await begin(kind, {}); let S = facts(H); for (const a of acts) { const q = await chain(H, S, a, {}); assert.ok(q.did, 'nothing there for ' + JSON.stringify(a)); assert.deepEqual(q.F, []); S = q.S; } return H; };
const click = (k, v, t) => ['click', [k, v, t || ''], false], type = (k, t) => ['type', ['fl-in', k, ''], t, null], at = (H, id) => derive(H.doc).room[id].geom.lanes.map((l) => [l.x0, l.x1]);
test('a room is made wider and then longer: the lanes stay where they stand', async () => {
  const H0 = await play('sample', [click('k', 'room:fr2')]), was = at(H0, 'fr2'), H = await play('sample', [click('k', 'room:fr2'), click('fl', 'rsz:open'), click('fl', 'exact'), type('rmw', '13'), type('rml', '55')]), g = derive(H.doc).room.fr2.geom;
  assert.deepEqual([g.W, g.L], [1300, 5500]); assert.deepEqual(at(H, 'fr2'), was);
});
test('what stays in a room that is made like another one is said in words that fit: its heat lamps stay, its fan stays', () => {
  const s = readFileSync(new URL('../flow.twins.js', import.meta.url), 'utf8'), i = s.indexOf('  twStay(rs, src) {'), b = s.slice(s.indexOf('{', i), s.indexOf('\n  },', i) + 4), stay = new Function('rs', 'src', b).bind({ flDevName: (k) => ({ heat: 'Heat lamps', fan: 'Fan', cam: 'Camera' })[k] });
  const r = (n, ...k) => ({ name: n, devices: k.map((x) => ({ kind: x })) }), none = { devices: [] };
  assert.equal(stay([r('A', 'heat')], none), ' · its heat lamps stay'); assert.equal(stay([r('A', 'fan')], none), ' · its fan stays'); assert.equal(stay([r('A', 'cam', 'cam')], none), ' · its cameras stay'); assert.equal(stay([r('A', 'heat'), r('B')], none), ' · A keeps its heat lamps');
});
test('a lane without pens is not longer than a room with walls of its own: a feed room made like a farrowing room does not end up on the rooms beside it', async () => {
  const E = await import('../layout.engine.js'), r = { id: 'r', name: 'Feed room', section: '', num: 1, at: { x: 0, z: 0 }, rot: 0, lanes: [{ runs: [] }], doors: [], outline: [[0, 0], [550, 0], [550, 800], [0, 800]] }, g = E.derive({ version: 1, types: [], zones: [], sections: [], rooms: [r] }).room.r.geom;
  assert.ok(g.lanes[0].len <= 800, 'it is ' + g.lanes[0].len);
  await play('file:cases/farms/two-wings.json', [['map', { room: 'room-1-8', f: [0.67, 0.44] }, null], ['pull', ['k', 'door:room-1-8', ''], -41, 19, null], click('fl', 'addspace'), click('fl', 'addlane'), click('fl', 'spot:0:right'), click('fl', 'rsz:open'), click('fl', 'likeroom'), ['map', { room: 'farrowing-3', f: [0.5, 0.5] }]]);
});
