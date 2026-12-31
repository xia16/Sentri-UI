// round 36, View: search. What fits what was typed, in which order, and that it knows the farm and the pigs as they are now.
//   node --test tests/r36_search.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const E = await import(pathToFileURL(path.join(DIR, 'layout.engine.js')).href), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const V = new Function('Component', 'PIGS_MODULE', 'OVH', read('view.pens.js') + '\n' + read('view.devs.js') + '\n' + read('view.find.js') + '; return { C: Component.prototype, ask: fdAsk, short: fdShort, find: fdSearch, fit: fdFit };')(function Component() {}, P, { I: {} });
const page = read('ActLayout3JS.dc.html'), a = page.indexOf('  farmData(kind) {'), b = page.indexOf('  // a lane is a row of runs; each run is a pen type and a count', a);
const S = new Function('return new (class {' + page.slice(a, b) + '})()')(); S.E = E; const M0 = S.farmData('farm');
const hs = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const NAMES = { climate: 'Climate', fan: 'Fan', temp: 'Temp and humidity', nh3: 'Ammonia', feeder: 'Feed line', water: 'Water line', heat: 'Heat lamps', camera: 'Camera', floor: 'Moving floor', scale: 'Scale' };
// a farm that is laid out as M says, with these pigs in it
const app = (M, cell) => {
  const c = Object.create(V.C), D = E.derive(M), IP = { cell: cell || {}, room: {} }; return Object.assign(c, { E: E, hs: hs, IP: IP, M: () => M, Dv: () => D, ovS: () => (c.O || (c.O = {})), flDevName: (k) => NAMES[k] || k,
    zoneById: (id) => M.zones.find((z) => z.id === id) || null, secById: (id) => M.sections.find((s) => s.id === id) || null, zoneOfRoom: (r) => { const s = M.sections.find((q) => q.id === r.section); return s ? s.zone || '' : r.zone || ''; },
    ltr: (r, i) => E.rowNames(r)[i], isEndRow: (r, i) => i >= r.lanes.length, rowSpace: (r, i) => { const l = r.lanes.concat(r.ends || [])[i], t = l && l.runs && l.runs.length === 1 && M.types.find((x) => x.id === l.runs[0].type); return t && t.space ? t.name : ''; }, gpAbout: () => ({ w: 10 }) });
};
const CELLS = { g2: { B14: { kind: 'sow', tag: '204239' }, B15: { kind: 'sow', tag: '201604' }, A1: { kind: 'sow', tag: '208604' } }, fr2: { B11: { kind: 'litter', tag: '203160', litter: 12 } }, g1: { E1: { kind: 'boar', tag: 'B501' }, E2: { kind: 'boar', tag: 'B504' } }, q1: { A1: { kind: 'gilts', n: 4 } } };
const A = app(M0, CELLS), all = A.fdItems(), f = (q, here) => { const r = V.find(all, q, here); return { n: r.n, l: r.list.map((x) => x.name + ' | ' + x.sub), r: r.list }; };
const G2 = { rid: 'g2', sec: 's-gest', zone: 'z1' };

test('what was typed is read in more than one way', () => {
  assert.deepEqual(V.ask('B14'), [['b14']]); assert.deepEqual(V.ask(' g2  b14 '), [['g2', 'b14']]); assert.deepEqual(V.ask('B 14'), [['b', '14'], ['b14']]); assert.ok(V.ask('G2B14').some((t) => t.join() === 'g2,b14')); assert.ok(V.ask('gestation2 b14').some((t) => t.join() === 'gestation,2,b14'));
  assert.deepEqual(V.ask('\uff22\uff11\uff14'), [['b14']], 'full-width letters, as a Chinese keyboard gives them'); assert.deepEqual(V.ask('  '), []); assert.deepEqual(V.ask('-'), []);
  assert.deepEqual(V.short('Farrowing Room 2'), ['fr2', 'f2', 'farrowingroom2']); assert.deepEqual(V.short('Gestation 2'), ['g2', 'gestation2']); assert.deepEqual(V.short('Nursery'), []);
});
test('pens: by number, with the room written in several ways', () => {
  assert.equal(f('B14').n, 8); assert.ok(f('b14').l.every((x) => /^Pen B14 \| /.test(x)));
  ['G2 B14', 'Gestation 2 B14', 'B14 gestation 2', 'gest 2 b14', 'G2B14', 'g2-b14', 'gestation 2, b 14', 'pen b14 g2'].forEach((q) => assert.deepEqual(f(q).l, ['Pen B14 | Gestation 2'], q));
  assert.deepEqual(f('FR2 A7').l, ['Pen A7 | Farrowing Room 2']); assert.equal(f('G2 B99').n, 0);
  assert.equal(f('B14', G2).l[0], 'Pen B14 | Gestation 2', 'the room one is in comes first'); assert.ok(f('B1', G2).l.every((x) => /Gestation 2$/.test(x))); assert.equal(f('B1', G2).l[0], 'Pen B1 | Gestation 2');
  assert.equal(f('B14', { sec: 's-nur', zone: 'z1' }).l[0], 'Pen B14 | Nursery 1', 'and the section one looks at'); assert.ok(f('14').l.some((x) => /^Pen A14/.test(x)));
});
test('places: the section before its rooms, a room of that very number before the longer ones', () => {
  assert.deepEqual(f('gestation').l.slice(0, 4), ['Gestation | Section \u00b7 Production Zone 1', 'Gestation 1 | Room \u00b7 Gestation', 'Gestation 2 | Room \u00b7 Gestation', 'Gestation 3 | Room \u00b7 Gestation']);
  assert.equal(f('Gestation 2').l[0], 'Gestation 2 | Room \u00b7 Gestation'); assert.equal(f('Gestation 2').n, 1); assert.equal(f('gestation 1', G2).l[0], 'Gestation 1 | Room \u00b7 Gestation'); assert.equal(f('G2').l[0], 'Gestation 2 | Room \u00b7 Gestation'); assert.equal(f('Isolation').l[0], 'Isolation Zone | Zone'); assert.equal(f('sick').l[0], 'Sick room | Room \u00b7 Gestation');
  assert.equal(f('lane b', G2).l[0], 'Lane B | Gestation 2'); assert.equal(f('b', G2).l[0], 'Lane B | Gestation 2'); assert.deepEqual(f('g1 lane e').l.length, 1);
});
test('pigs: the whole number, the last digits, some digits; a boar by his ID', () => {
  assert.deepEqual(f('201604').l, ['201604 | Sow \u00b7 B15 \u00b7 Gestation 2']);
  assert.equal(f('604').n, 2); assert.equal(f('160').l[0], '203160 | Sow \u00b7 B11 \u00b7 Farrowing Room 2', 'the last digits before digits in the middle'); assert.equal(f('160').l[1], '201604 | Sow \u00b7 B15 \u00b7 Gestation 2'); assert.equal(f('160', G2).l[0], '203160 | Sow \u00b7 B11 \u00b7 Farrowing Room 2');
  assert.deepEqual(f('B501').l, ['B501 | Boar \u00b7 E1 \u00b7 Gestation 1']); assert.equal(f('501').l[0], 'B501 | Boar \u00b7 E1 \u00b7 Gestation 1'); assert.deepEqual(f('sow 201604').l, ['201604 | Sow \u00b7 B15 \u00b7 Gestation 2']); assert.deepEqual(f('boars').l.length, 2);
  // the gilts of a pen: the numbers they have when the pen is opened
  const who = A.gpPeople('q1', 'A1').filter((p) => p.id); assert.equal(who.length, 4); who.forEach((p) => assert.deepEqual(f(p.id).l, [p.id + ' | Gilt \u00b7 A1 \u00b7 Quarantine 1']));
});
test('pigs: by what is the matter with them, one in a stall and one of a group', () => {
  const B = app(M0, { g2: { B14: { kind: 'sow', tag: '204239', flag: { lvl: 'urgent', why: 'Lame, day 2', n: 1 } }, B15: { kind: 'sow', tag: '201604' } }, g3: { A2: { kind: 'sows', n: 6, flag: { lvl: 'urgent', why: 'Lame', n: 1 } } } }), l = B.fdItems(), g = (q) => V.find(l, q, {}).list.map((x) => x.name + ' | ' + x.sub), who = B.gpPeople('g3', 'A2').find((p) => p.st);
  assert.deepEqual(g('lame'), ['204239 | Lame, day 2 \u00b7 B14 \u00b7 Gestation 2', who.id + ' | Lame \u00b7 A2 \u00b7 Gestation 3']); assert.deepEqual(g('lame g3').length, 1); assert.deepEqual(g('day 2').filter((x) => /^204239/.test(x)), [], 'the day is no name for her');
});
test('devices: by kind and by code', () => {
  assert.deepEqual(f('FD-11872').r.map((x) => x.id), ['g2-feed']); ['11872', 'fd 11872', 'fd11872', '872'].forEach((q) => assert.equal(f(q).r[0].id, 'g2-feed', q)); assert.ok(f('feeder', G2).r.slice(0, 5).every((x) => x.rid === 'g2' && x.k === 'dev')); assert.equal(f('nh3 g2').r[0].id, 'g2-nh3'); assert.deepEqual(f('camera 2 g2').r.map((x) => x.id), ['g2-cam2']); assert.deepEqual(f('gestation 2 camera 1').r.map((x) => x.id), ['g2-cam']); assert.ok(f('camera 2').r.every((x) => x.name === 'Camera 2')); assert.deepEqual(f('temperature n1').r.map((x) => x.id), ['n1-temp']); assert.equal(f('zone 1 g2').l[0], 'Gestation 2 | Room \u00b7 Gestation'); assert.ok(f('cameras').n > 8);
});
test('eight at most, and how many more there are; nothing found is nothing', () => { const r = f('feed'); assert.equal(r.l.length, 8); assert.ok(r.n > 8); assert.deepEqual(f('xyz9'), { n: 0, l: [], r: [] }); assert.equal(f('').n, 0); });
test('it knows the farm as it is now: a new name, a lane that is gone, pigs without an ID', () => {
  const M = E.applyOps(M0, [{ op: 'rename', room: 'g2', name: 'Dry sows' }, { op: 'remove', room: 'g1', lane: 4 }]).doc, B = app(M, {}), l = B.fdItems(), g = (q) => V.find(l, q, {});
  assert.equal(g('dry sows').list[0].name, 'Dry sows'); assert.equal(g('gestation 2').n, 0); assert.equal(g('dry b14').list[0].sub, 'Dry sows'); assert.equal(g('g1 e1').n, 0); assert.equal(g('201604').n, 0);
  assert.equal(B.fdItems(), l, 'the same list while nothing changes'); B.IP = { cell: {}, room: {} }; assert.notEqual(B.fdItems(), l);
});
test('two rooms of one name say in which section they are', () => {
  let d = E.emptyDoc(); d = E.applyOps(d, [{ op: 'add_section', name: 'North' }, { op: 'add_section', name: 'South' }, { op: 'add_room', name: 'Room 1', section: 'North', at: { x: 0, z: 0 } }]).doc; d.rooms.push(Object.assign(JSON.parse(JSON.stringify(d.rooms[0])), { id: 'x2', section: d.sections[1].id, at: { x: 9000, z: 0 } })); d.rooms.forEach((r) => { r.lanes = [{ runs: [{ type: (d.types[0] || {}).id, n: 3 }] }]; });
  const l = app(d, {}).fdItems(), r = V.find(l, 'lane a', {}).list.map((x) => x.sub); assert.deepEqual(r, ['Room 1, North', 'Room 1, South']);
});
test('fast on a large farm', () => {
  const cell = {}; for (let r = 0; r < 40; r++) { cell['r' + r] = {}; } const M = JSON.parse(JSON.stringify(M0)); const g1 = M.rooms.find((r) => r.id === 'g1'); for (let r = 0; r < 40; r++) { M.rooms.push(Object.assign(JSON.parse(JSON.stringify(g1)), { id: 'r' + r, name: 'Hall ' + r, at: { x: 100000 + r * 9000, z: 0 }, devices: [] })); for (let i = 1; i <= 50; i++) ['A', 'B', 'C', 'D'].forEach((q, k) => { cell['r' + r][q + i] = { kind: 'sow', tag: String(300000 + r * 1000 + k * 50 + i) }; }); }
  const B = app(M, cell); B.Dv(); let t = performance.now(); const l = B.fdItems(), made = performance.now() - t; assert.ok(l.filter((x) => x.k === 'pig').length >= 8000); t = performance.now(); ['2', '20', 'b', 'b1', 'b14', 'hall 3 b14', '014', 'sow'].forEach((q) => V.find(l, q, {})); const each = (performance.now() - t) / 8; assert.ok(made < 600 && each < 60, 'made in ' + Math.round(made) + ' ms, ' + Math.round(each) + ' ms for each key');
  console.log('8,000 sows: made in ' + Math.round(made) + ' ms, ' + Math.round(each) + ' ms for each key');
});
