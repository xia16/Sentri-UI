// round 34, third pass, Farm view: the devices of the whole farm by kind.
//   node --test tests/r34c_viewdev3.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '\n' + read('view.devs.js') + '; return { C: Component.prototype, of: vdKindsOf, say: vdKindSay, rooms: vdOfRooms };')(function Component() {}, P);
const t = (k, o) => Object.assign({ k: k, kn: k, ic: '' }, o), R = [
  { id: 'a', name: 'Room A', tiles: [t('water', { pens: true }), t('temp'), t('hum'), t('camera'), t('camera')] },
  { id: 'b', name: 'Room B', tiles: [t('temp'), t('hum'), t('feeder', { pens: true, fault: true }), t('feeder', { pens: true })] },
  { id: 'c', name: 'Room C', tiles: [t('nh3', { warn: true })] }];

test('the kinds of all rooms, in the order of a room: how many, and which rooms', () => {
  const g = V.of(R); assert.deepEqual(g.map((x) => x.k), ['temp', 'hum', 'nh3', 'camera', 'feeder', 'water']);
  assert.deepEqual(g.find((x) => x.k === 'temp').rooms.map((r) => r.name), ['Room A', 'Room B']); assert.deepEqual(g.find((x) => x.k === 'camera').rooms.map((r) => r.n), [2]); assert.equal(g.find((x) => x.k === 'feeder').rooms[0].stopped, 1);
  assert.deepEqual(V.of([{ id: 'a', name: 'A', tiles: [] }]), [], 'no devices, no kinds');
});
test('a tile says no number twice, and what is wrong comes first', () => {
  const g = V.of(R), say = (k, all) => { const x = V.say(g.find((q) => q.k === k), all); return [x.state, x.at].filter(Boolean).join(' / '); };
  assert.equal(say('temp', 3), 'In 2 rooms'); assert.equal(say('temp', 2), 'In all rooms'); assert.equal(say('camera', 3), '2 / Room A'); assert.equal(say('water', 3), '1 / Room A'); assert.equal(say('feeder', 3), '1 stopped / 2 in Room B'); assert.equal(say('nh3', 3), '1 high / Room C');
  assert.equal(V.say({ n: 21, stopped: 1, rooms: new Array(10).fill({}) }, 11).at, '21 in 10 rooms'); assert.equal(V.say({ n: 19, rooms: new Array(11).fill({}) }, 11).at, 'In all rooms');
  assert.deepEqual([V.rooms(8, 11), V.rooms(11, 11), V.rooms(2, 2), V.rooms(1, 1)], ['8 of 11 rooms', 'all 11 rooms', 'both rooms', '1 room']);
});
test('where a device is, with the code on its label', () => {
  const w = (d) => V.C.vdWhere(d); assert.equal(w({ kind: 'temp', where: 'Hangs near pen A1', code: 'T-9' }), 'hangs near pen A1 · T-9'); assert.equal(w({ kind: 'camera', where: 'Serves A1–A4', code: 'CAM-0117' }), 'watches A1–A4 · CAM-0117');
  assert.equal(w({ kind: 'fan', where: 'Serves the room · on the back wall', code: '' }), 'on the back wall');
});
