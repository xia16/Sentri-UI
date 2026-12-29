// round 44, the ground of the farm: zones, sections and paths
import test from 'node:test'; import assert from 'node:assert/strict'; import { begin, act } from '../../tools/fuzz.mjs';
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, m + ': ' + a + ' and ' + b);
const gone = async (H, id) => { H.P.goScope('', ''); await H.tick(); H.P.goScope(id, ''); await H.tick(); H.P.plcOpen(true); await H.tick(); await act(H, ['click', ['pa', 'plckeep', '']]); };
test('zones are removed and their rooms stay: the road stays where it was, and Undo leaves the view alone', async () => {
  const H = await begin('sample', {}), P = H.P, r0 = P.siteRoad(), Z = H.doc.zones.map((z) => z.id), big = r0.id; assert.ok(P.pathRoad());
  await gone(H, big); assert.ok(!H.doc.zones.some((z) => z.id === big)); const r1 = P.siteRoad(); near(r1.x, r0.x, 0.5, 'x of the drive'); near(r1.r.z1, r0.r.z1, 0.5, 'front of the ground');
  await gone(H, Z.find((id) => id !== big)); assert.equal(H.doc.zones.length, 0); const r2 = P.siteRoad(); assert.ok(r2); near(r2.x, r0.x, 0.5, 'x, no zone left'); near(r2.r.z1, r0.r.z1, 0.5, 'front, no zone left'); assert.ok(P.pathRoad());
  // the view goes to the farm with the level, and stays there with Undo
  await act(H, ['key', 'f', {}]); await H.tick(2000); const c = Object.assign({}, P.camTo || P.cam), at = [P.ui().zoneId, P.ui().secId].join(); P.undoStep(); await H.tick(2000); assert.equal([P.ui().zoneId, P.ui().secId].join(), at); const d = P.camTo || P.cam; ['tx', 'tz', 'dist'].forEach((k) => near(d[k], c[k], 1, 'view ' + k));
  P.undoStep(); await H.tick(); assert.deepEqual([P.siteRoad().id, P.siteRoad().x], [r0.id, r0.x]);
});
test('what lies behind the eye does not land in the middle of the map: a long path is found where it is seen, a room there covers nothing', async () => {
  const H = await begin('sample', {}), P = H.P, x = 111; P.op({ op: 'add_path', pts: [[x * 100, -9000], [x * 100, 400]], w: 120 }); await H.tick(); const id = H.doc.paths[H.doc.paths.length - 1].id;
  P.tw = null; P.cam = Object.assign({}, P.cam, { tx: x + P.off.x, ty: 0, tz: -86 + P.off.z, dist: 22, yaw: 0.3, pitch: 0.7 }); P.applyCam(); P.camera.updateMatrixWorld(); P.camera.matrixWorldInverse.copy(P.camera.matrixWorld).invert();
  const s = P.pathScr(x, -86); assert.ok(s.x > 100 && s.x < P.W - 100 && s.y > 100 && s.y < P.H - 60, 'in sight ' + JSON.stringify(s)); assert.equal(P.pathAt(s.x, s.y), id); assert.equal(P.pathAt(s.x + 200, s.y), null);
  // the corners of every room are on the screen only when they are in sight: the ground under that place is the corner
  H.doc.rooms.forEach((r) => { const f = P.fp(r); [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].forEach((c) => { const q = P.pathScr(c[0], c[1]); if (q.x < 0 || q.x > P.W || q.y < 0 || q.y > P.H) return; const g = P.pathGroundXY(q.x, q.y); assert.ok(g && Math.hypot(g.x - c[0], g.z - c[1]) < 1, r.name + ' ' + c + ' at ' + JSON.stringify(q)); }); });
});
// the empty grounds (of a section, or of a zone) that lie under a room that is not in them
const under = (H) => { const P = H.P, o = []; [['sec', H.doc.sections], ['zone', H.doc.zones]].forEach(([k, l]) => l.forEach((s) => { const b = P.rectOf(k, s.id); if (b && b.empty) H.doc.rooms.forEach((r) => { const f = P.fp(r); if (Math.min(f.x1, b.x1) - Math.max(f.x0, b.x0) > 0.05 && Math.min(f.z1, b.z1) - Math.max(f.z0, b.z0) > 0.05) o.push(s.name + ' under ' + r.name); }); })); return o; };
test('the ground of a section whose last room leaves does not lie under that room, however far it is dragged, nor under the rooms beside it', async () => {
  for (const by of [8, 10, 12, 14, 16]) {
    const H = await begin('sample', {}), P = H.P, r = H.doc.rooms.find((x) => x.name === 'Quarantine 1'), f = P.fp(r), q = P.rectOf('sec', r.section), w = q.x1 - q.x0; P.op({ op: 'add_section', name: 'Section 5', zone: P.zoneOfRoom(r), at: { x: Math.round((q.x1 + 6) * 100), z: Math.round((q.z0 + q.z1) * 50) }, size: { w: 1200, h: 2400 } }); P.sync('all'); await H.tick(); assert.ok(w > 0);
    const was = r.section, n0 = P.hist.past.length, j0 = P.hjson(); await act(H, ['drag', { room: r.id, f: [0.5, 0.5] }, { at: [(f.x0 + f.x1) / 2 + by, (f.z0 + f.z1) / 2] }, null]); const x = H.doc.rooms.find((t) => t.id === r.id); assert.notEqual(P.fp(x).x0, f.x0); assert.notEqual(x.section, was, by + ' m'); assert.deepEqual(under(H), [], by + ' m');
    assert.equal(P.hist.past.length, n0 + 1); P.undoStep(); await H.tick(); assert.equal(P.hjson(), j0, 'one Undo');
  }
});
test('nor when that room is deleted, or set beside another one', async () => {
  const H = await begin('sample', {}), P = H.P, sick = H.doc.rooms.find((x) => x.name === 'Sick room'); P.op([{ op: 'add_section', name: 'Sick bay', zone: P.zoneOfRoom(sick) }]); const s = H.doc.sections.find((x) => x.name === 'Sick bay'); P.op({ op: 'set_room', room: sick.id, section: s.id }); P.sync('all'); P.checkpoint(); await H.tick(); assert.deepEqual(under(H), []);
  const j = P.hjson(); P.doDelete('room', [sick.id]); await H.tick(); assert.deepEqual(under(H), [], 'deleted'); assert.ok(H.doc.sections.some((x) => x.id === s.id)); P.undoStep(); await H.tick(); assert.equal(P.hjson(), j);
  const nur = H.doc.rooms.find((x) => x.name === 'Nursery 2'); P.say('Move a room'); P.op({ op: 'seat_room', room: sick.id, by: nur.id, side: 'east' }); await H.tick(); assert.deepEqual(under(H), [], 'set beside a room');
});
// ----- a path between two rooms, made wider and narrower -----
const places = (H) => H.doc.rooms.map((r) => { const f = H.P.fp(r); return r.name + ' ' + f.x0.toFixed(2) + ', ' + f.z0.toFixed(2); });
// (what a drag of the dot does, without the mouse: x metres outwards, in twenty steps)
const pull = (P, x) => { const was = P.flEdgePull; let go, end; P.flEdgePull = (ev, s, a, b) => { go = a; end = b; }; P.pathWPull({}); P.flEdgePull = was; for (let i = 1; i <= 20; i++) go((x * i) / 20); end(); };
const lies = (H) => { const P = H.P, o = []; H.doc.paths.forEach((p) => { const w = P.pathWm(p) / 2, L = P.pathPts(p); L.slice(1).forEach((b, i) => { const a = L[i]; H.doc.rooms.forEach((r) => { const f = P.fp(r), up = Math.abs(a.x - b.x) < 0.02, m = up ? w : 0, n = up ? 0 : w; if (Math.min(Math.max(a.x, b.x) + m, f.x1) - Math.max(Math.min(a.x, b.x) - m, f.x0) > 0.05 && Math.min(Math.max(a.z, b.z) + n, f.z1) - Math.max(Math.min(a.z, b.z) - n, f.z0) > 0.05) o.push(p.id + ' over ' + r.name); }); }); }); return o; };
const between = async (a, b) => { const H = await begin('sample', {}), P = H.P, f = (n) => P.fp(H.doc.rooms.find((r) => r.name === n)), x = Math.round((f(a).x1 + f(b).x0) * 50); P.op({ op: 'add_path', pts: [[x, Math.round(f(a).z0 * 100) - 200], [x, Math.round(f(a).z1 * 100) + 200]] }); P.pathSel = H.doc.paths[H.doc.paths.length - 1].id; P.sync('all'); P.checkpoint(); await H.tick(); return H; };
const said = (H) => { const t = (H.P.ui().toast || {}).text || ''; H.P.put({ toast: null }); return t; };
test('a path between two rooms is made wider and narrower, typed or dragged: it lies over no room, the rooms that made way are named and come back, no others move', async () => {
  for (const seq of [['t5', 't2'], ['t20', 't0.6'], ['t9', 't12', 't4', 't1.2'], ['d3', 'd-3'], ['d7', 'd-7'], ['d7', 'd4', 'd-11'], ['d18', 'd-18'], ['t8', 'd4', 't3', 'd-2']]) {
    const H = await between('Farrowing Room 1', 'Farrowing Room 2'), P = H.P, a0 = places(H);
    for (const s of seq) {
      const v = +s.slice(1), w0 = P.pathWm(H.doc.paths[0]), b = places(H), j0 = P.hjson(); said(H); if (s[0] === 't') P.pathSetW(v * 100); else pull(P, v); P.checkpoint(); await H.tick(); const n = seq.join() + ' at ' + s, w = P.pathWm(H.doc.paths[0]), t = said(H), c = places(H); assert.deepEqual(lies(H), [], n);
      if (w > w0) { assert.notDeepEqual(c, b, n); assert.match(t, /moved over to make room/, n); } else assert.equal(t, '', n);
      const j1 = P.hjson(); P.undoStep(); await H.tick(); assert.equal(P.hjson(), j0, n + ', Undo'); P.redoStep(); await H.tick(); assert.equal(P.hjson(), j1, n + ', Redo'); P.pathSel = H.doc.paths[0].id;
    }
    assert.deepEqual(places(H), a0, seq.join());
  }
});
test('two paths are made wide and narrow again in the other order: every room is back; one that was moved by hand in between stays', async () => {
  const H = await between('Farrowing Room 1', 'Farrowing Room 2'), P = H.P, a = P.pathSel, f = (n) => P.fp(H.doc.rooms.find((r) => r.name === n)), x = Math.round((f('Farrowing Room 2').x1 + f('Farrowing Room 3').x0) * 50); P.op({ op: 'add_path', pts: [[x, -5200], [x, 210]] }); const b = H.doc.paths[1].id, a0 = places(H), set = async (id, w) => { P.pathSel = id; P.pathSetW(w * 100); P.checkpoint(); await H.tick(); };
  await set(a, 5); await set(b, 8); await set(a, 1.2); assert.notDeepEqual(places(H), a0); await set(b, 1.2); assert.deepEqual(places(H), a0);
  await set(a, 9); P.op({ op: 'move_room', room: H.doc.rooms.find((r) => r.name === 'Nursery 1').id, by: { x: 0, z: 200 } }); const n = f('Nursery 1').x0; await set(a, 1.2); assert.equal(f('Nursery 1').x0, n); assert.equal(f('Farrowing Room 2').x0.toFixed(2), '74.90');
});
// ----- Suggest paths, pressed again -----
test('Suggest paths pressed again keeps the paths that still serve, and a room\'s first path counts as added, however short', async () => {
  const sug = (H) => { said(H); H.P.pathSuggest(); return said(H); }, auto = (H) => H.doc.paths.filter((p) => p.auto).map((p) => JSON.stringify(p.pts)).sort(), H = await begin('sample', {}), P = H.P; assert.match(sug(H), /^6 paths added for 10 rooms/); P.checkpoint();
  // the long path in front of the farrowing rooms made 2 m wide by hand: the link to the road stays where it is
  const p = H.doc.paths.find((q) => q.pts[0][0] > 13000 && q.pts[0][1] < 200 && q.pts[0][1] === q.pts[1][1]); P.pathSel = p.id; P.pathSetW(200); P.checkpoint(); await H.tick(); const a = auto(H); assert.match(sug(H), /^No new paths · No path to Gestation 3$/); assert.deepEqual(auto(H), a);
  // a short piece brings Gestation 3 its first path
  const G = await begin('sample', {}), Q = G.P, sick = G.doc.rooms.find((r) => r.name === 'Sick room'); sug(G); Q.op({ op: 'add_path', pts: [[4975, 50], [4975, 140], [6000, 140], [6000, -5500], [6755, -5500], [6755, -5000]] }); Q.pathSuggest(true); Q.sync('all'); Q.checkpoint(); await G.tick();
  await act(G, ['drag', { room: sick.id, f: [0.5, 0.5] }, { at: [49.75, -50] }, null]); assert.deepEqual(Q.pathNone(), ['Gestation 3']); const b = auto(G); assert.equal(sug(G), '1 path added'); assert.deepEqual(Q.pathNone(), []); b.forEach((t) => assert.ok(auto(G).indexOf(t) >= 0, t));
});
test('a zone beside the rooms that make way for a path steps aside, is named, and comes back with them; Esc while the dot is held changes nothing', async () => {
  const H = await begin('sample', {}), P = H.P; P.op({ op: 'move_zone', zone: H.doc.zones.find((z) => z.name === 'Isolation Zone').id, dx: 2400, dz: 5000 }); const f = (n) => P.fp(H.doc.rooms.find((r) => r.name === n)), x = Math.round((f('Farrowing Room 1').x1 + f('Farrowing Room 2').x0) * 50); P.op({ op: 'add_path', pts: [[x, -5200], [x, 210]] }); P.sync('all'); P.checkpoint(); await H.tick(); P.pathSel = H.doc.paths[0].id; const a0 = places(H), q0 = f('Quarantine 1').x0;
  for (const w of [12, 15, 1.2]) { said(H); P.pathSetW(w * 100); P.checkpoint(); await H.tick(); assert.deepEqual(P.plcOver(), [], w + ' m'); if (w > 2) assert.ok(f('Quarantine 1').x0 > q0); if (w === 12) assert.match(said(H), /Isolation Zone moved over to make room/); }
  assert.deepEqual(places(H), a0); const j = P.hjson(), was = P.flEdgePull; let go, end; P.flEdgePull = (ev, s, a, b) => { go = a; end = b; }; P.pathWPull({}); P.flEdgePull = was; go(4); go(8); assert.notDeepEqual(places(H), a0); P.yardEsc(); go(9); end(); P.checkpoint(); await H.tick(); assert.equal(P.hjson(), j);
});
