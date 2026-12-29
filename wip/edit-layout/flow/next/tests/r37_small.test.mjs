// round 37, small points: devices let go of pens that are gone, the lines for the lists, a pig keeps her number, stalls and the gate of a pen.
//   node --test tests/r37_small.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const E = await import(pathToFileURL(path.join(DIR, 'layout.engine.js')).href), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const codes = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => l + (a + i));
const doc = () => ({ version: 1, types: [{ id: 'st', name: 'Stall', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 65, l: 210 }, { id: 'gr', name: 'Group', uses: ['Gestation'], perPen: { Gestation: 6 }, w: 300, l: 210 }], zones: [], sections: [], rooms: [] });
const farm = () => { const d = doc(), run = (ops) => { const r = E.applyOps(d, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  run([{ op: 'add_room', id: 'r', name: 'R', at: { x: 0, z: 0 }, lanes: [{ name: 'A', runs: [{ type: 'st', n: 10 }] }, { name: 'B', runs: [{ type: 'st', n: 10 }] }, { name: 'C', runs: [{ type: 'st', n: 10 }] }] }]);
  run([{ op: 'add_device', room: 'r', id: 'w', kind: 'water', pens: codes('A', 1, 10).concat(codes('B', 1, 10)) }, { op: 'add_device', room: 'r', id: 'f', kind: 'feeder', pens: codes('A', 1, 10) }, { op: 'add_device', room: 'r', id: 'c', kind: 'camera', pens: codes('B', 6, 10).concat(codes('C', 6, 10)) }]);
  return { d, run, where: (id) => { const x = (E.derive(d).room.r.devices || []).find((q) => q.id === id); return x ? x.where : null; } }; };

test('S1: the pens of a deleted lane leave the devices that serve other lanes too, a device of that lane alone goes with it, and a new lane of the same name is not on them', () => {
  const f = farm(); f.run({ op: 'remove_lane', room: 'r', lane: 0 }); assert.equal(f.where('w'), 'Serves B1–B10'); assert.equal(f.where('f'), null); assert.equal(f.where('c'), 'Serves B6–B10, C6–C10');
  f.run([{ op: 'place_lane', room: 'r', beside: 0, side: 'left', name: 'A' }]); const i = f.d.rooms[0].lanes.findIndex((l) => l.name === 'A'); assert.ok(i >= 0); f.run({ op: 'add_run', room: 'r', lane: i, type: 'st', n: 10 }); assert.equal(f.where('w'), 'Serves B1–B10', 'the new lane A is not on the line');
});
test('S1: pens taken out of a lane leave the device; nothing says "not there now"', () => {
  const f = farm(); f.run({ op: 'set_run', room: 'r', lane: 1, run: 0, n: 4 }); assert.equal(f.where('w'), 'Serves A1–A10, B1–B4'); assert.equal(f.where('c'), 'Serves C6–C10');
  assert.ok(!/not there/.test(read('layout.engine.js').replace(/\/\/.*$/gm, '')), 'the words are gone');
});
test('S1: a group deleted, pens made into a space, another kind of pen: the device serves the pens that are there', () => {
  const f = farm(); f.run({ op: 'set_run', room: 'r', lane: 0, run: 0, n: 0 }); assert.ok(!/A\d/.test(f.where('w')), f.where('w'));
  const g = farm(); g.run({ op: 'set_run', room: 'r', lane: 0, run: 0, type: 'gr', n: 2 }); assert.equal(g.where('w'), 'Serves A1–A2, B1–B10');
  // a pen made into a space is no pen any more
  const k = farm(); k.d.types.push({ id: 'sp', name: 'Store', space: true, uses: ['Gestation'], perPen: { Gestation: 1 }, w: 300, l: 210 }); k.run({ op: 'set_run', room: 'r', lane: 0, run: 0, type: 'sp', n: 1 }); assert.ok(!/A\d/.test(k.where('w')), k.where('w')); assert.ok(/B1–B10/.test(k.where('w')));
  // more pens of the kind that is there now do not come back on the line by themselves when they were never on it
  const h = farm(); h.run({ op: 'set_run', room: 'r', lane: 2, run: 0, n: 14 }); assert.equal(h.where('c'), 'Serves B6–B10, C6–C10');
});
const guide = new Function('Component', read('flow.guide.js') + '\nreturn guideText;')(class {});
test('S2: every list that is open in a room has one short line, and each says something else', () => {
  const t = [['dev'], ['swap'], ['pens'], ['pens', true], ['pens', false, true]].map(([l, shut, none]) => guide({ at: 'room', pick: 'list', list: l, shut: !!shut, none: !!none })); t.forEach((x) => assert.ok(x && /^(Click|Drag) /.test(x[1]) && x[1].length <= 72 && !/[.!]$/.test(x[1]), JSON.stringify(x))); assert.equal(new Set(t.map((x) => x[1])).size, 5);
});
const V = new Function('Component', 'PIGS_MODULE', read('view.pens.js') + '; return Component.prototype;')(function Component() {}, P);
const hs = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// rooms of 60 pens with about 12 sows each: enough for numbers that fall on each other
const herd = (codesOf) => { const rooms = Object.keys(codesOf).map((id) => ({ id: id, name: id, pens: codesOf[id].map((c) => ({ code: c, type: 'fi' })) })); return { M: () => ({ rooms: rooms, types: [{ id: 'fi', uses: ['Gestation'], perPen: { Gestation: 12 } }] }), Dv: () => ({ room: Object.fromEntries(rooms.map((r) => [r.id, { pens: r.pens }])) }) }; };
const app = () => Object.assign(Object.create(V), { E: E, hs: hs });
const plan = (a, w) => { Object.assign(a, w); const p = { cell: {}, room: {} }; w.M().rooms.forEach((r) => { p.cell[r.id] = {}; p.room[r.id] = {}; }); a.IP = a.pkPlan(p, false); return a.IP; };
const nums = (a, back) => { const ks = []; Object.keys(a.IP.cell).forEach((r) => Object.keys(a.IP.cell[r]).forEach((k) => ks.push([r, k]))); if (back) ks.reverse(); const o = {}; ks.forEach(([r, k]) => { o[r + k] = a.gpGroupCell(r, k) ? a.gpPeople(r, k).map((q) => q.id).join() : a.IP.cell[r][k].tag; }); return o; };
test('S12: the numbers of the pigs do not hang on which pen is opened first, nor on what was edited in between, and no number is there twice', () => {
  const all = codes('A', 1, 30).concat(codes('B', 1, 30)), W = { x: all, y: all, z: all }, a = app(), b = app(); plan(a, herd(W)); plan(b, herd(W)); const n1 = nums(a, false); assert.deepEqual(nums(b, true), n1); const ids = Object.values(n1).join().split(',').filter(Boolean); assert.ok(ids.length > 1000); assert.equal(new Set(ids).size, ids.length);
  // a room goes, and comes back: the others keep their numbers, and so do its own
  plan(a, herd({ x: all, z: all })); const n2 = nums(a, true); Object.keys(n2).forEach((k) => assert.equal(n2[k], n1[k], k)); plan(a, herd(W)); assert.deepEqual(nums(a, true), n1);
  // a new pen in a room between them does not change a number that was given
  plan(a, herd({ x: all.concat(codes('C', 1, 30)), y: all, z: all })); const n3 = nums(a, false); Object.keys(n1).forEach((k) => assert.equal(n3[k], n1[k], k)); const i3 = Object.values(n3).join().split(',').filter(Boolean); assert.equal(new Set(i3).size, i3.length);
});
test('S6: a short lane goes as far back in a long room as there is floor, past the 30 m a walkway may be wide; a lane alone in its room keeps that limit', () => {
  const d = doc(), run = (ops) => E.applyOps(d, [].concat(ops), { mutate: true }).problems; assert.deepEqual(run({ op: 'add_room', id: 'l', name: 'L', at: { x: 0, z: 0 }, lanes: [{ runs: [{ type: 'st', n: 62 }] }, { runs: [{ type: 'gr', n: 1 }] }] }), []);
  const geom = () => E.roomGeom(d.rooms[0], Object.fromEntries(d.types.map((t) => [t.id, t]))), L0 = geom().L; assert.deepEqual(run({ op: 'set_walkway', room: 'l', lane: 1, side: 'front', to: 3600 }), []); const g = geom(); assert.equal(Math.round(g.v0 + g.lanes[1].voff), 3600); assert.equal(g.L, L0, 'the room keeps its length');
  assert.deepEqual(run({ op: 'add_room', id: 'm', name: 'M', at: { x: 60, z: 0 }, lanes: [{ runs: [{ type: 'gr', n: 1 }] }] }), []); assert.equal(run({ op: 'set_walkway', room: 'm', lane: 0, side: 'front', to: 3600 }).length, 1);
});
