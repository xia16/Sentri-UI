// round 45, walls: one wall that is pulled moves only that wall. What stands in the room stays where it stands on the farm.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import * as E from '../layout.engine.js'; import { begin, act } from '../../tools/fuzz.mjs';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), copy = (x) => JSON.parse(JSON.stringify(x)), farm = (f) => { const j = JSON.parse(read(f)); return j.doc || j; };
const { C } = new Function('Component', 'OVH', read('flow.ui.js') + '\nreturn { C: Component.prototype };')(class {}, { K: {} });
const page = (d, r) => Object.assign(Object.create(C), { M: () => d, E, tmap: () => E.typesMap(d), ui: () => ({ roomId: r && r.id, view: 'room' }), roomById: (id) => d.rooms.find((x) => x.id === id), bump() {}, flShare() {} });
const FARMS = ['tests/sample_farm.json'].concat(fs.readdirSync(path.join(DIR, 'farms')).filter((f) => /\.json$/.test(f) && !/ops/.test(f)).map((f) => 'farms/' + f)), SIDES = ['x0', 'x1', 'z0', 'z1'];
// where everything of a room is on the farm, cm: pens, spaces, drawn pens, pillars, devices, doors and walls
const places = (d, id) => {
  const r = d.rooms.find((x) => x.id === id), D = E.derive(d).room[id], g = D.geom, o = {}, at = (k, u, v) => { const p = E.worldAt(r, g, u, v); o[k] = [p.x, p.z]; };
  D.pens.forEach((p) => at('pen ' + p.code, p.u, p.v)); (D.spaces || []).forEach((p, i) => at('space ' + i, p.u, p.v)); (r.pens || []).forEach((p, i) => at('drawn ' + i, ...p.polygon[0])); (r.pillars || []).forEach((p, i) => at('pillar ' + i, p.u, p.v));
  (D.devices || []).forEach((x) => { if (x.at === 'floor') return; at('device ' + x.id + ' ' + x.at, x.u, x.v); }); D.doors.forEach((x, i) => at('door ' + i, x.u, x.v)); return { o, box: E.wallBox(r, g), bad: D.outside + D.overlaps };
};
// pulls wall s of the room by cm (out: more than 0) and says what stands elsewhere
const pull = (d, id, s, cm, ops) => {
  const r = d.rooms.find((x) => x.id === id), me = page(d, r), z = me.flSize(r), w = (s[0] === 'x') !== (Math.round((r.rot || 0) / 90) % 2 !== 0), a = places(d, id), res = me.flRaw([{ op: 'set_room_size', room: id, w: z.W + (w ? cm : 0), l: z.L + (w ? 0 : cm), side: s, clear: true, push: true }].concat(ops || []));
  if (res.problems.length) return { no: res.problems[0] }; const b = places(d, id), bad = [], k = s[0] === 'x' ? 0 : 1, sg = s[1] === '0' ? -1 : 1, on = (p) => Math.abs(p[k] - a.box[s]) < 30;
  Object.keys(a.o).forEach((n) => { const p = a.o[n], q = b.o[n]; if (!q) { bad.push(n + ' is gone'); return; } const want = p.slice(); if (/^door|wall$/.test(n) && on(p)) want[k] += sg * cm; const by = [q[0] - want[0], q[1] - want[1]].map((v) => Math.round(v * 10) / 10); if (by.some((v) => Math.abs(v) > 1)) bad.push(n + ' ' + by); });
  SIDES.forEach((e) => { const by = b.box[e] - a.box[e] - (e === s ? sg * cm : 0); if (Math.abs(by) > 1) bad.push('wall ' + e + ' ' + by); }); return { bad, a, b, res };
};
const say = (l) => l.slice(0, 4).join(', ') + (l.length > 4 ? ' and ' + (l.length - 4) + ' more' : '');
export { places, pull, page, farm, copy, FARMS, SIDES, say, E };

test('a wall that is pulled out moves only that wall: every room of every farm, all four walls, 10 cm to 5 m', () => {
  let n = 0; const bad = [];
  FARMS.forEach((f) => { const d0 = farm(f), D0 = E.derive(d0).room; d0.rooms.forEach((r0) => { if (!r0.at || (r0.outline || []).length > 4) return; [10, 90, 500].forEach((cm) => SIDES.forEach((s) => { const d = copy(d0), p = pull(d, r0.id, s, cm); if (p.no) return; n++; if (p.bad.length) bad.push(f + ' ' + r0.name + ' ' + s + ' ' + cm + ': ' + say(p.bad)); })); }); });
  assert.ok(n > 300, n + ' pulls'); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' of ' + n);
});
// a room with everything in it: rows across, a store, a lane that starts later, a pillar, a drawn pen, devices on each wall and loose ones, a door in each wall
const T = [{ id: 'crate', name: 'Crate', uses: ['Farrowing'], perPen: { Farrowing: 1 }, w: 180, l: 240 }, { id: 'gp', name: 'Group pen', uses: ['Nursery'], perPen: { Nursery: 10 }, w: 300, l: 400 }, { id: 'st', name: 'Store', uses: ['Nursery'], perPen: { Nursery: 1 }, w: 200, l: 150, space: true }];
const kinds = {
  'two lanes': { lanes: [{ runs: [{ type: 'crate', n: 6 }] }, { runs: [{ type: 'crate', n: 5 }, { type: 'crate', n: 2, gap: 100 }], start: 60 }] },
  'one lane, one store': { lanes: [{ runs: [{ type: 'gp', n: 3 }, { type: 'st', n: 1 }, { type: 'gp', n: 2 }] }] },
  'against both walls': { aisle: { wall: 120, between: 160, left: 0, right: 0 }, lanes: [{ runs: [{ type: 'gp', n: 4 }] }, { runs: [{ type: 'gp', n: 2 }, { type: 'st', n: 2 }] }] },
  'typed walkways': { aisle: { wall: 120, between: 160, left: 200, right: 170, front: 260, back: 140 }, lanes: [{ runs: [{ type: 'gp', n: 4 }] }, { gap: 0, runs: [{ type: 'crate', n: 5 }] }, { gap: 240, runs: [{ type: 'crate', n: 3 }] }] },
  'rows across': { aisle: { wall: 120, between: 160 }, lanes: [{ runs: [{ type: 'crate', n: 5 }] }, { runs: [{ type: 'crate', n: 3 }] }], ends: [{ at: 'far', gap: 120, runs: [{ type: 'crate', n: 3 }] }, { at: 'door', gap: 90, runs: [{ type: 'gp', n: 2 }] }] },
  'a wide row': { aisle: { wall: 120, between: 160 }, lanes: [{ runs: [{ type: 'crate', n: 5 }] }], ends: [{ at: 'far', gap: 120, runs: [{ type: 'crate', n: 6 }] }] },
  'only a row': { lanes: [], ends: [{ at: 'far', runs: [{ type: 'crate', n: 4 }] }] },
  'a lane that carries on': { lanes: [{ runs: [{ type: 'crate', n: 3 }] }, { runs: [{ type: 'gp', n: 2 }], inline: { of: 'A', gap: 150 } }, { runs: [{ type: 'crate', n: 4 }] }] },
  empty: { lanes: [], base: { w: 900, l: 1500 } },
};
const rooms = (each) => { for (const [nm, k] of Object.entries(kinds)) for (const rot of [0, 90, 180, 270]) for (const aLeft of [true, false]) for (const main of ['front', 'back', 'left', 'right']) for (const size of [null, [80, 130]]) {
  const r = Object.assign({ id: 'r', name: 'R', section: '', num: 1, at: { x: 0, z: 0 }, rot, aLeft }, copy(k)), d = { types: copy(T), zones: [], sections: [], rooms: [r], paths: [] }, g = E.roomGeom(r, E.typesMap(d)), W = g.W + (size ? size[0] : 0), L = g.L + (size ? size[1] : 0);
  if (size) r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; r.doors = ['front', 'right', 'back', 'left'].map((w, i) => Object.assign({ wall: size ? i : w, offset: [W * 0.7, L * 0.6, W * 0.35, L * 0.25][i] | 0 }, w === main ? { main: true } : {})); if (main === 'left' || main === 'right') r.doors.find((x) => x.main).far = rot > 90;
  r.pillars = [{ u: 60, v: L - 70 }]; r.devices = ['front', 'right', 'back', 'left'].map((w, i) => ({ id: 'w' + i, kind: 'fan', wall: size ? i : w, offset: 150 + 40 * i })).concat([{ id: 'loose', kind: 'temp', u: W / 2 | 0, v: L / 2 | 0 }]);
  each(d, nm + ', turned ' + rot + (aLeft ? '' : ', mirrored') + ', main door ' + main + (size ? ', set size' : ''));
} };
test('one wall pulled out: any kind of room, turned, mirrored, the main door in any wall, open or with a set size', () => {
  let n = 0; const bad = []; rooms((d0, nm) => SIDES.forEach((s) => [10, 370].forEach((cm) => { const d = copy(d0), p = pull(d, 'r', s, cm); assert.ok(!p.no, nm + ' ' + p.no); n++; if (p.bad.length) bad.push(nm + ' ' + s + ' ' + cm + ': ' + say(p.bad)); })));
  assert.ok(n > 4000, n + ' pulls'); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' of ' + n);
});
test('the same wall pulled in, as far as its walkway goes, and back out: nothing moves, and the room is what it was', () => {
  let n = 0; const bad = []; rooms((d0, nm) => SIDES.forEach((s) => {
    const free = (d) => { const g = places(d, 'r'), k = s[0] === 'x' ? 0 : 1, D = E.derive(d).room.r, r = d.rooms[0]; let m = 1e9; D.pens.concat(D.spaces || []).forEach((p) => [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach((c) => { const q = E.worldAt(r, D.geom, p.u + c[0] * p.su / 2, p.v + c[1] * p.sv / 2), v = [q.x, q.z][k]; m = Math.min(m, Math.abs(v - g.box[s]) - 25); })); return m; };
    const d = copy(d0), m = Math.min(300, Math.floor((free(d) - 12) / 10) * 10); if (m < 10) return; const p = pull(d, 'r', s, -m); if (p.no) { bad.push(nm + ' ' + s + ' ' + p.no); return; } n++;
    const things = p.bad.filter((x) => /^(pen|space|wall)/.test(x)); if (things.length) { bad.push(nm + ' ' + s + ' -' + m + ': ' + say(things)); return; } const q = pull(d, 'r', s, m); if (q.no) { bad.push(nm + ' ' + s + ' back: ' + q.no); return; }
    const a = p.a.o, b = q.b.o, off = Object.keys(a).filter((k) => /^(pen|space|door|pillar|device)/.test(k) && Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]) > 1); if (off.length) bad.push(nm + ' ' + s + ' back ' + m + ': ' + say(off));
  }));
  assert.ok(n > 1000, n + ' pulls'); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' of ' + n);
});
test('a wall pulled in past its walkway pushes the lanes, first into the free floor behind them; pulled out again, in one step or in many, everything is where it was', () => {
  let n = 0, tight = 0, i = 0; const bad = []; rooms((d0, nm) => { if (/across|row|empty/.test(nm) || i++ % 7) return; SIDES.forEach((s) => {
    const d = copy(d0), a = places(d, 'r'); let cm = 0; for (; cm < 400; cm += 40) { const e = copy(d), p = pull(e, 'r', s, -40); if (p.no || p.b.bad > a.bad) break; d.rooms = e.rooms; } if (!cm) return; if (d.rooms[0].tight) tight++; n++;
    const one = copy(d), many = copy(d); pull(one, 'r', s, cm); for (let k = 0; k < cm; k += 40) pull(many, 'r', s, 40);
    [one, many].forEach((e, i) => { const b = places(e, 'r').o, off = Object.keys(a.o).filter((k) => /^(pen|space|door|device)/.test(k) && Math.hypot(a.o[k][0] - b[k][0], a.o[k][1] - b[k][1]) > 1); if (off.length) bad.push(nm + ' ' + s + ' ' + cm + (i ? ' in steps' : '') + ': ' + say(off)); if (e.rooms[0].tight) bad.push(nm + ' ' + s + ' still tight'); });
  }); });
  assert.ok(n > 70 && tight > 30, n + ' rooms, ' + tight + ' tight'); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' of ' + n);
});
test('Fit to the pens after a wall was pulled out: the walls come back to the pens, on whichever side, and the rooms that had moved over come back too', () => {
  const bad = []; let n = 0;
  FARMS.forEach((f) => { const d0 = farm(f); d0.rooms.forEach((r0) => { if (!r0.at || r0.outline || !E.derive(d0).room[r0.id].pens.length) return; SIDES.forEach((s) => { const d = copy(d0), r = d.rooms.find((x) => x.id === r0.id), me = page(d, r), at0 = d.rooms.map((x) => [x.at && x.at.x, x.at && x.at.z]), a = places(d, r.id); if (pull(d, r.id, s, 500).no) return; n++;
    assert.deepEqual(me.flRaw(me.flFitOps(r)).problems, []); const b = places(d, r.id), off = Object.keys(a.o).filter((k) => Math.hypot(a.o[k][0] - b.o[k][0], a.o[k][1] - b.o[k][1]) > 1); if (off.length) bad.push(f + ' ' + r.name + ' ' + s + ': ' + say(off)); if (SIDES.some((e) => Math.abs(a.box[e] - b.box[e]) > 1)) bad.push(f + ' ' + r.name + ' ' + s + ' walls ' + JSON.stringify([a.box, b.box])); d.rooms.forEach((x, i) => { if (x.at && Math.hypot(x.at.x - at0[i][0], x.at.z - at0[i][1]) > 1) bad.push(f + ' ' + r.name + ' ' + s + ': ' + x.name + ' stays ' + [x.at.x - at0[i][0], x.at.z - at0[i][1]]); }); }); }); });
  assert.ok(n > 40, n + ' rooms'); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' of ' + n);
});
test('a lane that was dragged, then the wall beside it: only the wall goes (4b27); typed, the wall that goes is the only thing that goes', () => {
  const d = farm('tests/sample_farm.json'), id = d.rooms.find((x) => x.name === 'Gestation 2').id, r = () => d.rooms.find((x) => x.id === id), me = page(d, r());
  assert.deepEqual(me.flRaw({ op: 'move_lane', room: id, lane: 3, by: -20 }).problems, []); assert.deepEqual(me.flRaw({ op: 'set_walkway', room: id, lane: 2, side: 'left', to: 0 }).problems, []); assert.deepEqual(pull(d, id, 'x1', 400).bad, []);
  for (const nm of ['Farrowing Room 1', 'Farrowing Room 4', 'Nursery 2', 'Gestation 1']) for (const k of [0, 1]) for (const cm of [200, -60]) { const e = farm('tests/sample_farm.json'), q = e.rooms.find((x) => x.name === nm), s = E.sizeSide(e, q, k); assert.match(s, /^[xz][01]$/); assert.deepEqual(pull(e, q.id, s, cm).bad, [], nm + ' ' + s + ' ' + cm); }
});
test('a path that was drawn to a door goes along with the wall that door is in, and stays joined to it when another wall is pulled', async () => {
  const H = await begin('sample', {}), site = () => { const s = E.doorSites(H.doc).find((q) => q.room === 'n1'); return [s.x / 100, s.z / 100]; }, [x, z] = site();
  for (const a of [['click', ['a', '', 'Add path'], false], ['map', { at: [x, z + 0.3] }], ['map', { at: [x, z + 6] }], ['map', { at: [x + 14, z + 6] }], ['key', 'Enter'], ['key', 'Escape'], ['key', 'Escape'], ['click', ['k', 'room:n1', ''], false], ['click', ['fl', 'rsz:open', ''], false]]) assert.ok(await act(H, a));
  const near = (t) => { const p = H.P.pathPts(H.doc.paths[0]), s = site(); assert.ok(Math.min(...[p[0], p[p.length - 1]].map((q) => Math.hypot(q.x - s[0], q.z - s[1]))) < 0.15, t + ' ' + JSON.stringify([p, s])); return s; };
  near('drawn'); const go = { z1: [0, 60], x0: [-60, 0], x1: [60, 0], z0: [0, -60] }; for (const s in go) { const a = near(s); assert.ok(await act(H, ['pull', ['pull', 'wall:' + s, ''], ...go[s], null])); const b = near(s + ' pulled'); if (s === 'z1') assert.ok(b[1] > a[1] + 1); else assert.deepEqual(b, a, s); }
});
test('a dot that is pulled away and back to where it began leaves no step in Undo and nothing else', async () => {
  for (const [nm, l, k, v, dx, dy] of [['Sick room', 'Lane C', 'pull', 'wide', 60, 0], ['Sick room', 'Lane C', 'pull', 'deep', 0, -60], ['Nursery 1', '', 'pull', 'wall:x0', -60, 0], ['Nursery 1', 'Lane A', 'pull', 'deep', -60, 0], ['Nursery 1', 'Lane A', 'pull', 'pens', 0, -60]]) {
    const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === nm); await act(H, ['click', ['k', 'room:' + r.id, ''], false]); if (l) { const c = H.controls().find((q) => q.k === 'k' && /^lane/.test(q.v) && (q.t === l.slice(5) || q.t.indexOf(l) === 0)); await act(H, ['click', [c.k, c.v, ''], false]); } else await act(H, ['click', ['fl', 'rsz:open', ''], false]);
    const c = H.controls().find((q) => q.k === k && q.v === v), t = nm + ' ' + v; assert.ok(c, t); const o = H.at(c.e), p = (q) => ({ clientX: o.clientX + dx * q, clientY: o.clientY + dy * q, screenX: o.clientX + dx * q, screenY: o.clientY + dy * q }), cv = P.renderer.domElement, n0 = P.hist.past.length, j0 = P.hjson(); let far = '';
    await H.fire(c.e, 'pointerdown', p(0)); await H.tick(200); for (const q of [0.3, 0.7, 1, 0.6, 0.2, 0]) { await H.fire(cv, 'pointermove', p(q)); await H.tick(40); if (q === 1) far = P.hjson(); } await H.fire(cv, 'pointerup', p(0)); await H.tick(); assert.notEqual(far, j0, t); assert.equal(P.hjson(), j0, t); assert.equal(P.hist.past.length, n0, t); assert.equal(P.FL.msg || '', '', t);
  }
});
