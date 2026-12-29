// round 39, bars: a single letter behind the word for its kind, and a finger on a row of a list
//   node --test tests/r39_bars.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const E = await import(pathToFileURL(path.join(DIR, 'layout.engine.js')).href), P = await import(pathToFileURL(path.join(DIR, 'pigs.module.js')).href);
const V = new Function('Component', 'PIGS_MODULE', 'OVH', read('view.pens.js') + '\n' + read('view.devs.js') + '\n' + read('view.find.js') + '; return { C: Component.prototype, find: fdSearch };')(function Component() {}, P, { I: {} });
const page = read('ActLayout3JS.dc.html'), a = page.indexOf('  farmData(kind) {'), b = page.indexOf('  // a lane is a row of runs; each run is a pen type and a count', a);
const S = new Function('return new (class {' + page.slice(a, b) + '})()')(); S.E = E; const M = S.farmData('farm'), D = E.derive(M), IP = { cell: {}, room: {} };
const hs = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }, c = Object.create(V.C);
Object.assign(c, { E: E, hs: hs, IP: IP, M: () => M, Dv: () => D, ovS: () => (c.O || (c.O = {})), flDevName: (k) => ({ camera: 'Camera', fan: 'Fan', feeder: 'Feed line', water: 'Water line', climate: 'Climate', nh3: 'Ammonia' })[k] || k,
  zoneById: (id) => M.zones.find((z) => z.id === id) || null, secById: (id) => M.sections.find((s) => s.id === id) || null, zoneOfRoom: (r) => { const s = M.sections.find((q) => q.id === r.section); return s ? s.zone || '' : r.zone || ''; },
  ltr: (r, i) => E.rowNames(r)[i], isEndRow: (r, i) => i >= r.lanes.length, rowSpace: (r, i) => { const l = r.lanes.concat(r.ends || [])[i], t = l && l.runs && l.runs.length === 1 && M.types.find((x) => x.id === l.runs[0].type); return t && t.space ? t.name : ''; }, gpAbout: () => ({ w: 10 }) });
const all = c.fdItems(), f = (q, here) => V.find(all, q, here);

test('D23: a letter that no lane, room, pen or device has finds nothing', () => {
  ['lane z', 'lane p', 'Lane Z', 'lanes z', 'row z', 'gestation 1 lane z', 'room z', 'pen z', 'pen p', 'gestation 1 pen z', 'section z', 'camera z', 'fan z', 'device z', 'pig z'].forEach((q) => assert.equal(f(q).n, 0, q));
});
test('D23: what is there is found as before', () => {
  const l = (q) => f(q).list; assert.ok(l('lane b').length && l('lane b').every((x) => x.name === 'Lane B')); assert.equal(f('gestation 1 lane b').n, 1); assert.ok(f('b').n > 0); assert.ok(f('zone').n >= 2); assert.ok(f('z').list.every((x) => x.k === 'zone')); assert.ok(f('zone p').n > 0); assert.equal(f('z1far2').list[0].name, 'Farrowing Room 2'); assert.ok(f('z1').list.some((x) => x.name === 'Gestation 1'));
  assert.ok(l('room g').every((x) => /^Gestation/.test(x.name)) && l('room g').length); assert.ok(l('pen b').every((x) => /^Pen B/.test(x.name)) && f('pen b').n > 50); assert.ok(f('lane ge').n > 5, 'a lane by the begun name of its section'); assert.ok(f('camera g').n > 0, 'a camera by the begun name of its place'); assert.ok(f('camera').n > 0); assert.ok(f('production').n > 0); assert.ok(f('lane b gestation').n > 0);
});
test('D28: up or down a finger scrolls the list, sideways it takes the row; a mouse takes it either way', () => {
  const src = read('flow.ui.js'), i = src.indexOf('function flSwipe('), go = new Function(src.slice(i, src.indexOf('\n', i)) + '; return flSwipe;')(), d = { x0: 100, y0: 100 }, e = (dx, dy, t) => ({ pointerType: t || 'touch', clientX: 100 + dx, clientY: 100 + dy });
  assert.equal(go(e(2, -30), d), true); assert.equal(go(e(-5, 40), d), true); assert.equal(go(e(-30, 12), d), false); assert.equal(go(e(0, 40, 'mouse'), d), false); assert.equal(go(e(0, 40, 'pen'), d), false);
});
const { nameLayout } = new Function(read('flow.names.js').split('Object.assign(Component.prototype')[0] + '; return { nameLayout };')();
test('beside D12: the names of two rooms do not stand on the room of the other', () => {
  // the farm in Plan, zoomed out twice, with a long name in Gestation 1: id, outline, middle, width of the name on one line and on two
  const R = [["g2", [540.9, 560.05, 540.91, 447.18, 541.26, 447.1, 588.11, 447.1, 588.11, 559.69, 587.88, 560.05], 564.39, 503.61, 81, 0], ["sick", [596.08, 562.1, 596.08, 522.85, 596.29, 522.58, 634.34, 522.58, 634.34, 561.73, 634.23, 562.1], 615.15, 542.47, 72, 44], ["fr1", [656.3, 561.0, 656.3, 403.04, 686.25, 403.04, 686.25, 561.0], 671.28, 482.02, 55, 0], ["fr2", [694.41, 403.07, 694.45, 403.04, 724.4, 403.04, 724.4, 561.0, 694.45, 561.0, 694.41, 560.63], 709.42, 482.02, 58, 0], ["fr3", [732.46, 403.07, 732.6, 403.04, 762.55, 403.04, 762.55, 561.0, 732.6, 561.0, 732.46, 560.63], 747.57, 482.02, 58, 0], ["fr4", [770.51, 403.07, 770.74, 403.04, 800.69, 403.04, 800.7, 561.0, 770.75, 561.0, 770.52, 560.63], 785.72, 482.02, 58, 0], ["n1", [822.4, 428.23, 850.39, 428.23, 850.82, 428.26, 850.83, 561.63, 822.77, 561.63, 822.41, 561.26], 836.8, 494.94, 68, 0], ["n2", [858.57, 428.23, 886.56, 428.23, 887.08, 428.26, 887.09, 561.63, 859.03, 561.63, 858.58, 561.26], 873.06, 494.94, 70, 0], ["q1", [848.81, 274.14, 849.24, 273.78, 874.14, 273.78, 874.15, 340.93, 873.66, 341.12, 848.81, 341.12], 861.69, 307.36, 86, 0], ["g3", [596.08, 521.02, 596.08, 447.18, 596.29, 447.1, 635.66, 447.1, 635.66, 520.75, 635.55, 521.02], 615.82, 484.1, 81, 0], ["g1", [470.91, 560.05, 470.92, 447.18, 471.44, 447.1, 533.08, 447.1, 533.07, 559.69, 532.71, 560.05], 501.81, 503.61, 218, 121]].map((q) => ({ id: q[0], x: q[2], y: q[3], poly: q[1].flatMap((v, i) => (i % 2 ? [] : [{ x: v, y: q[1][i + 1] }])), forms: { whole: [q[4], 22], two: q[5] ? [q[5], 34] : null, tag: null, mini: null }, row: '' }));
  const taken = [[461.88, 561.63, 629.88, 593.63], [839.47, 340.89, 982.47, 372.89], [469.31, 421.88, 563.31, 445.88], [654.44, 377.8, 750.44, 401.8], [820.68, 402.98, 904.68, 426.98], [847.12, 248.72, 949.12, 272.72], [9, 9, 1349, 75], [9, 759, 328.81, 821], [512.8, 759, 845.19, 821]].map((q) => ({ l: q[0], t: q[1], r: q[2], b: q[3] })), n = nameLayout(R, { W: 1358, H: 830, taken }), on = (a, b) => { const p = R.find((r) => r.id === b).poly, x = p.map((c) => c.x), y = p.map((c) => c.y); return n[a].x > Math.min(...x) && n[a].x < Math.max(...x) && n[a].y > Math.min(...y) && n[a].y < Math.max(...y); };
  assert.ok(R.every((r) => n[r.id]), 'all are named'); assert.ok(!(on('g3', 'sick') && on('sick', 'g3')), 'not swapped'); assert.ok(on('g3', 'g3') && on('sick', 'sick'), 'each on its own room');
});
