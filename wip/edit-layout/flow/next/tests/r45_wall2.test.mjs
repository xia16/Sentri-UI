// round 45, "wall": zones, sections, the road and what is said (4b7, 4b22, 4b26, 4b31, 4b8)
import test from 'node:test'; import assert from 'node:assert/strict'; import { begin, act } from '../../tools/fuzz.mjs'; import * as E from '../layout.engine.js';
const id = (H, n) => H.doc.rooms.find((r) => r.name === n).id;
test('several rooms that push others in one step: one line names all that made way (4b7)', async () => {
  const H = await begin('sample', {}), d = H.doc, F = d.rooms.filter((r) => /^Farrowing/.test(r.name)).map((r) => r.id), at = E.placesOf(d);
  const res = E.applyOps(d, [{ op: 'set_pen_size', room: F[1], lane: 0, run: 0, w: 180, l: 900, push: true }].concat(F.filter((x) => x !== F[1]).map((x) => ({ op: 'like_room', room: x, from: F[1], push: true, devices: 'keep' }))), { mutate: true });
  const L = res.changes.filter((c) => /moved over to make room$/.test(c)), on = E.asideNames(d, at); assert.equal(L.length, 1, L.join(' | ')); assert.ok(on.indexOf('Nursery 2') >= 0 && on.indexOf('Farrowing Room 4') >= 0, on.join()); assert.equal(L[0], E.asideSay(on));
  // (made small again they come back, and nobody "moved over")
  const p1 = E.placesOf(d); E.applyOps(d, F.map((x) => ({ op: 'set_pen_size', room: x, lane: 0, run: 0, w: 180, l: 240, push: true })), { mutate: true }); assert.deepEqual(E.asideNames(d, p1), []);
});
test('Group into zone takes the rooms that were picked and no others (4b22)', async () => {
  for (const [pick, ok] of [[['Nursery 2'], true], [['Nursery 1', 'Nursery 2'], true], [['Nursery 1'], false], [['Quarantine 1'], true]]) {
    const H = await begin('sample', {}), P = H.P, Q = pick.map((n) => id(H, n)), z0 = H.doc.zones.map((z) => z.id), s0 = JSON.stringify(H.doc.sections); P.selectRooms(Q); P.doGroupZone(); await H.tick();
    const z = H.doc.zones.find((x) => z0.indexOf(x.id) < 0); assert.equal(!!z, ok, pick.join()); if (z) assert.deepEqual(H.doc.rooms.filter((r) => P.zoneOfRoom(r) === z.id).map((r) => r.id), Q); else assert.equal(JSON.stringify(H.doc.sections), s0);
    if (z) { P.undoStep(); await H.tick(); assert.equal(JSON.stringify(H.doc.sections), s0); assert.deepEqual(H.doc.zones.map((x) => x.id), z0); }
  }
});
test('a zone that is deleted says how many rooms went with it (4b26)', async () => {
  const H = await begin('sample', {}), P = H.P, says = []; const t0 = P.showToast; P.showToast = function (t) { says.push(t); return t0.apply(this, arguments); };
  P.doDelete('zone', ['z2']); await H.tick(); assert.equal(says.pop(), 'Isolation Zone and its room deleted'); P.doDelete('zone', ['z1']); await H.tick(); assert.equal(says.pop(), 'Production Zone 1 and its 10 rooms deleted');
});
test('no path ends at a piece of road that a zone, or a room in no zone, lies on (4b31, 4b8)', async () => {
  for (const loose of [false, true]) {
    const H = await begin('sample', {}), P = H.P, R = P.pathRoad(), r = H.doc.rooms.find((x) => x.name === 'Quarantine 1'); P.pathSuggest(true); assert.ok(H.doc.paths.length);
    if (loose) { P.op({ op: 'ungroup', zone: 'z2' }); P.op({ op: 'ungroup', section: r.section }); } const g = P.fp(r); P.op(loose ? { op: 'move_room', room: r.id, by: { x: Math.round((95 - g.x0) * 100), z: Math.round((R.z - 5 - g.z0) * 100) }, exact: true } : { op: 'move_zone', zone: 'z2', dx: Math.round((95 - g.x0) * 100), dz: Math.round((R.z - 2 - g.z0) * 100) }); P.sync('all'); P.pathSuggest();
    const f = loose ? P.fp(r) : P.rectOf('zone', 'z2'), R1 = P.pathRoad(); assert.ok(f.z0 < R1.z && f.z1 > R1.z + 5 && f.x0 > R1.x0 && f.x1 < R1.x1, JSON.stringify([f, R1])); assert.equal(P.pathRoads().length, 2);
    const all = P.M().paths.map((p) => P.pathPts(p)); assert.ok(all.length); all.forEach((t) => [t[0], t[t.length - 1]].forEach((e) => assert.ok(!(Math.abs(e.z - R1.z) < 1 && e.x > f.x0 && e.x < f.x1), 'ends at the hidden road: ' + JSON.stringify(e)))); assert.ok(all.some((t) => [t[0], t[t.length - 1]].some((e) => Math.abs(e.z - R1.z) < 1)), 'one meets the road');
  }
});
test('a wall that is pulled, or a size that is typed, asks about the size only: the pens and the devices stayed where they are', async () => {
  for (const [k, W, L] of [['x1', 1300, 0], ['x0', 1300, 0], ['z0', 0, 5500], ['z1', 0, 5500]]) {
    const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === 'Farrowing Room 2'); await act(H, ['click', ['k', 'room:' + r.id, ''], false]); assert.ok(P.twIn && P.twIn.twins.length, 'there are rooms like it');
    const s = P.flSize(r); P.flop({ op: 'set_room_size', room: r.id, w: W || s.W, l: L || s.L, side: k, clear: true, push: true }, 'x'); P.twLeave(); const a = P.twAsk; assert.ok(a, k); assert.deepEqual([a.pens, a.size, !!a.still], [false, true, true], k);
  }
});
test('a room that is dragged away and back in one go stands where it stood, and there is no step', async () => {
  for (const nm of ['Sick room', 'Gestation 3', 'Nursery 1']) { const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === nm), c = H.controls().find((q) => q.k === 'k' && q.v === 'room:' + r.id), o = H.at(c.e), p = (x, y) => ({ clientX: o.clientX + x, clientY: o.clientY + y, screenX: o.clientX + x, screenY: o.clientY + y }), cv = P.renderer.domElement, j = P.hjson();
    await H.fire(c.e, 'pointerdown', p(0, 0)); await H.tick(200); for (const k of [0.3, 0.7, 1, 0.5, 0.1, 0]) { await H.fire(cv, 'pointermove', p(150 * k, 90 * k)); await H.tick(40); } await H.fire(cv, 'pointerup', p(0, 0)); await H.tick(); assert.equal(P.hjson(), j, nm); assert.equal(P.hist.past.length, 0, nm); }
});
test('Duplicate room: a copy in a row that goes a little to the side stays in the row, far to the side it is a corridor', async () => {
  for (const nm of ['Nursery 2', 'Gestation 2']) { const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === nm); await act(H, ['click', ['k', 'room:' + r.id, ''], false]); const set = () => { P.FL.pk = { k: 'room', dup: 4, gap: null, across: 0, back: false }; }; set(); const pl = P.flDupPlaces(r), g = P.flDupGhosts(r).slice();
    const at = (i, x, z) => { set(); P.flDupTo(r, pl, i, (g[i].x0 + g[i].x1) / 2 + x, (g[i].z0 + g[i].z1) / 2 + z); return !!P.FL.pk.across; }; g.forEach((q, i) => [[10, 6], [-4, 7], [0, 8], [20, -6]].forEach((v) => assert.equal(at(i, v[0], v[1]), false, nm + ' ' + i + ' ' + v))); assert.ok(at(0, 0, 45)); assert.ok(at(3, 0, 45)); }
});
test('a lane that is put right at a side wall: the door in that wall steps aside to where one can walk, and one with a walkway before it stays', async () => {
  for (const nm of ['Quarantine 1', 'Sick room', 'Nursery 1']) for (const side of ['left', 'right']) for (const to of [0, 100]) {
    const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === nm); await act(H, ['click', ['k', 'room:' + r.id, ''], false]); const g = P.flGeom(); P.flop({ op: 'add_door', room: r.id, wall: side === 'right' ? 1 : 3, offset: Math.round(g.L / 2) }, 'Add door'); const v0 = P.flGeom().doors.find((d) => d.side === side).v, l = P.flGeom().lanes.slice().sort((a, b) => (side === 'right' ? b.x1 - a.x1 : a.x0 - b.x0))[0].name;
    P.flop([{ op: 'place_lane', room: r.id, beside: l, side: side, gap: 100, name: 'Z' }, { op: 'fill_lane', room: r.id, lane: 'Z', like: l }, { op: 'set_walkway', room: r.id, lane: 'Z', side: side, to: to }], 'Add lane'); const g1 = P.flGeom(), d = g1.doors.find((q) => q.side === side), Z = g1.lanes.find((q) => q.name === 'Z'), a = g1.v0 + Z.voff, b = a + Z.runs.reduce((n, u) => Math.max(n, u.off + u.n * u.w), 0), t = nm + ' ' + side + ' ' + to;
    if (to) assert.equal(Math.round(d.v), Math.round(v0), t); else assert.ok(d.v + d.w / 2 <= a || d.v - d.w / 2 >= b || Math.min(a - d.v + d.w / 2, d.v + d.w / 2 - b) > 60, t + ' ' + [d.v, d.w, a, b]);
  }
});
test('a section or a zone that finds no clear ground is what it was, to the last mark', () => {
  const lanes = [{ runs: [{ type: 'gest', n: 6 }] }], d = E.applyOps(E.emptyDoc(), [{ op: 'add_pen_type', id: 'gest', name: 'Stall', uses: ['Gestation'], per: 1, w: 60, l: 220 }]).doc; d.zones = [{ id: 'z', name: 'Z', code: 'Z', meets: ['y'] }, { id: 'y', name: 'Y', code: 'Y', meets: ['z'], at: { x: -90000, z: 0 } }]; d.sections = [{ id: 's', name: 'S', code: 'S', zone: 'z', meets: ['t'] }, { id: 't', name: 'T', code: 'T', zone: 'y', meets: ['s'], at: { x: -90000, z: 0 } }];
  d.rooms = [{ id: 'a', name: 'A', section: 's', at: { x: 0, z: 0 }, lanes: lanes }]; for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) d.rooms.push({ id: 'b' + i + k, name: 'B' + i + k, section: '', zone: '', at: { x: 5000 + i * 30000, z: -70000 + k * 30000 }, lanes: [], outline: [[0, 0], [30000, 0], [30000, 30000], [0, 30000]] });
  for (const o of [{ op: 'move_section', section: 's', dx: 80000, dz: 5000 }, { op: 'move_zone', zone: 'z', dx: 80000, dz: 5000 }]) { const c = JSON.parse(JSON.stringify(d)), j = JSON.stringify(c), res = E.applyOps(c, [o], { mutate: true }); assert.match(res.problems[0] || '', /no clear ground/); assert.equal(JSON.stringify(c), j, o.op); }
});
test('a room that is turned in a row standing wall to wall gets a corridor before its door, and turned back everything stands as it stood', async () => {
  const H = await begin('file:cases/farms/h-farm.json', {}), base = JSON.stringify(H.P.M()), box = (d, x) => E.fpOf(x, E.roomGeom(x, E.typesMap(d)));
  for (const nm of ['Nursery 2', 'Finishing 1', 'Farrowing 4']) for (const by of [90, 270]) { const d = JSON.parse(base), r = d.rooms.find((x) => x.name === nm), t = nm + ' ' + by; const res = E.applyOps(d, [{ op: 'turn_room', room: r.id, by: by }], { mutate: true }); assert.deepEqual(res.problems, [], t); const s = E.doorSites(d, [r.id]).find((q) => q.main);
    d.rooms.filter((x) => x.at && x !== r).forEach((x) => { const b = box(d, x); [10, 60, 110].forEach((m) => { const px = s.x + s.nx * m, pz = s.z + s.nz * m; assert.ok(!(px > b.x0 && px < b.x1 && pz > b.z0 && pz < b.z1), t + ': ' + x.name + ' is before the door'); }); });
    E.applyOps(d, [{ op: 'turn_room', room: r.id, by: 360 - by }], { mutate: true }); const w = JSON.parse(base).rooms; assert.deepEqual(d.rooms.filter((x, i) => x.at && Math.abs(x.at.x - w[i].at.x) + Math.abs(x.at.z - w[i].at.z) > 2).map((x) => x.name), [], t + ' and back'); }
});
test('a drawn path between two rooms goes with them when the path beside it gets wider, straight as it was, and comes back', async () => {
  for (const z of [[-54, 4], [-48, 4], [-50.5, 0.5]]) { const H = await begin('sample', {}), P = H.P, f = (n) => P.fp(H.doc.rooms.find((r) => r.name === n)), a = f('Farrowing Room 1'), b = f('Farrowing Room 2'), c = f('Farrowing Room 3'), x1 = (a.x1 + b.x0) / 2, x2 = (b.x1 + c.x0) / 2;
    for (const l of [[[x1, -54], [x1, 4]], [[x2, z[0]], [x2, z[1]]]]) { await act(H, ['click', ['a', '', 'Add path'], false]); for (const p of l) await act(H, ['map', { at: p }]); await act(H, ['key', 'Enter']); await act(H, ['key', 'Escape']); await act(H, ['key', 'Escape']); }
    const D = P.pathDoc(), i = D[0].id, j0 = JSON.stringify(D[1].pts); for (const w of [500, 800]) { P.pathSel = i; P.pathSetW(w); await H.tick(); const Q = P.pathPts(P.pathDoc()[1]), g = (f('Farrowing Room 2').x1 + f('Farrowing Room 3').x0) / 2; assert.equal(Q.length, 2, z + ' ' + w); Q.forEach((q) => assert.ok(Math.abs(q.x - g) < 0.05, z + ' ' + w + ': ' + q.x + ' ' + g)); }
    P.pathSel = i; P.pathSetW(180); await H.tick(); assert.equal(JSON.stringify(P.pathDoc()[1].pts), j0, z + ' and back'); }
});
test('a loose path that runs beside one room only stays where it was drawn when that room is dragged away', async () => {
  const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === 'Nursery 2'), b = P.fp(r), x = b.x1 + 1.3; await act(H, ['click', ['a', '', 'Add path'], false]); for (const p of [[x, b.z0], [x, b.z1]]) await act(H, ['map', { at: p }]); await act(H, ['key', 'Enter']); await act(H, ['key', 'Escape']); await act(H, ['key', 'Escape']);
  const j = JSON.stringify(P.pathDoc().map((p) => p.pts)), old = P.pathOld(); P.op({ op: 'move_room', room: r.id, by: { x: 0, z: 2000 }, exact: true }); P.pathsMoved(old); assert.equal(P.pathDoc().length, 1); assert.equal(JSON.stringify(P.pathDoc().map((p) => p.pts)), j);
});
test('a zone that is dragged leaves no path through the rooms of another one, nor through rooms in no zone beside it', async () => {
  for (const [x, y] of [[253, 13], [-180, 90], [120, -140]]) { const H = await begin('file:cases/farms/h-farm.json', {}), P = H.P; await act(H, ['pull', ['k', 'zone:zone-1', ''], x, y, null]); const F = H.doc.rooms.filter((r) => r.at).map((r) => [r.name, P.fp(r)]);
    P.pathDoc().forEach((p) => { const T = P.pathPts(p); T.slice(1).forEach((q, i) => { for (let k = 0; k <= 60; k++) { const a = T[i].x + (q.x - T[i].x) * k / 60, c = T[i].z + (q.z - T[i].z) * k / 60, on = F.find((f) => a > f[1].x0 + 0.1 && a < f[1].x1 - 0.1 && c > f[1].z0 + 0.1 && c < f[1].z1 - 0.1); assert.ok(!on, [x, y] + ': a path runs through ' + (on && on[0])); } }); }); }
});
test('the edge of a zone that is pulled towards the yard road stops at the road, as a new zone does (4b31)', async () => {
  const H = await begin('sample', {}), P = H.P; await act(H, ['click', ['a', '', 'Add zone'], false]); await act(H, ['drag', { at: [12, 21] }, { at: [51, 40] }, null]);
  const z = H.doc.zones[H.doc.zones.length - 1], R = P.pathRoad(); await act(H, ['pull', ['py', '2', ''], 0, -300, null]); const b = P.rectOf('zone', z.id); assert.ok(b.z0 >= R.z + 4.99 && b.z0 < R.z + 5.2, 'the edge at ' + b.z0 + ', the road ends at ' + (R.z + 5));
  await act(H, ['pull', ['py', '2', ''], 0, 60, null]); assert.ok(P.rectOf('zone', z.id).z0 > R.z + 6, 'and it can be pulled back');
});
