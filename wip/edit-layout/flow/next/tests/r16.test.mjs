// Suggest paths on whole farms (flow.paths.js with the real engine, no page): wings as zones, doors nobody placed
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../layout.engine.js';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), OBJ = {};
const NET = new Function(read('flow.net.js') + '\nreturn { farmNet, farmTidy, farmKeep, farmOnce, farmReach, farmRound, farmLeg, farmStub, farmCut, farmBack };')();
new Function('Component', 'farmNet', 'farmTidy', 'farmKeep', 'farmOnce', 'farmReach', 'farmRound', 'farmLeg', 'farmStub', 'farmCut', 'farmBack', 'OVH', read('flow.paths.js'))({ prototype: OBJ }, NET.farmNet, NET.farmTidy, NET.farmKeep, NET.farmOnce, NET.farmReach, NET.farmRound, NET.farmLeg, NET.farmStub, NET.farmCut, NET.farmBack, {});
const page = (ops) => {
  const P = Object.create(OBJ); let doc = E.applyOps({ types: [], zones: [], sections: [], rooms: [], paths: [] }, ops).doc;
  Object.assign(P, { E, M: () => doc, op: (o) => { const r = E.applyOps(doc, [].concat(o)); assert.deepEqual(r.problems, []); doc = r.doc; return r; }, say() {}, flMsg() {}, showToast() {}, Dv: () => E.derive(doc), rectOf: (k, id) => { const z = E.derive(doc).zone[id]; return z && { x0: z.hull.x0 / 100, x1: z.hull.x1 / 100, z0: z.hull.z0 / 100, z1: z.hull.z1 / 100, empty: z.empty }; }, fp: (r) => { const f = E.derive(doc).room[r.id].fp; return { x0: f.x0 / 100, x1: f.x1 / 100, z0: f.z0 / 100, z1: f.z1 / 100 }; }, roomById: (id) => doc.rooms.find((r) => r.id === id) });
  return P;
};
const room = (name, zone, x, z, w, l, wall) => ({ op: 'add_room', name, zone, at: { x: x * 100, z: z * 100 }, size: wall === 'east' || wall === 'west' ? { w: l * 100 - 50, l: w * 100 - 50 } : { w: w * 100 - 50, l: l * 100 - 50 }, door: { wall } });
const row = (name, zone, n, x, z, w, l, wall) => Array.from({ length: n }, (_, i) => room(name + ' ' + (i + 1), zone, x + i * w, z, w, l, wall));
const near = (p, x, z) => p.pts.slice(1).some((b, i) => { const a = p.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) <= (p.w || 120) / 2 + 45; });
const touch = (p, q) => p.pts.some((a) => near(q, a[0], a[1])) || q.pts.some((a) => near(p, a[0], a[1])) || p.pts.slice(1).some((b, i) => q.pts.slice(1).some((d, j) => { const a = p.pts[i], c = q.pts[j]; return Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) >= Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) && Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) >= Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])); }));
const pieces = (ps) => { const left = ps.slice(); let n = 0; while (left.length) { n++; const st = [left.pop()]; while (st.length) { const p = st.pop(); for (let i = left.length - 1; i >= 0; i--) if (touch(p, left[i])) st.push(left.splice(i, 1)[0]); } } return n; };
const reached = (P) => E.doorSites(P.M()).filter((s) => s.main && !(s.to && s.to.kind === 'room')).every((s) => P.M().paths.some((p) => near(p, s.x, s.z)));

test('two wings on one corridor, each a zone: one corridor between them and one net', () => {
  const P = page([{ op: 'add_zone', name: 'Sow wing' }, { op: 'add_zone', name: 'Pig wing' }, ...row('Farrowing', 'Sow wing', 5, 0, 0, 7.6, 14, 'south'), ...row('Nursery', 'Pig wing', 5, 0, 16.4, 7.6, 14, 'north')]);
  P.pathSuggest(false); const ps = P.M().paths, c = ps.filter((p) => (p.w || 120) === 240); assert.equal(c.length, 1, 'the corridor'); assert.ok(reached(P)); assert.equal(pieces(ps), 1);
});
test('two wings end to end, each a zone, are joined; quarantine 60 m off is not', () => {
  const P = page([{ op: 'add_zone', name: 'East' }, { op: 'add_zone', name: 'West' }, { op: 'add_zone', name: 'Quarantine' }, ...row('Farrowing', 'West', 4, 0, 0, 8, 14, 'south'), ...row('Nursery', 'East', 4, 36, 0, 8, 14, 'south'), room('Quarantine 1', 'Quarantine', 130, 0, 12, 10, 'south')]);
  P.pathSuggest(false); const ps = P.M().paths; assert.deepEqual(P.pathNone(), ['Quarantine 1']); // (round 37: with no road there is nothing for it to go to, and no steps out into the grass are laid)
  const over = ps.filter((p) => p.pts.some((q) => q[0] < 3200) && p.pts.some((q) => q[0] > 3600)); assert.equal(over.length, 1, 'one way from wing to wing');
  assert.ok(!ps.some((p) => p.pts.some((q) => q[0] > 13000)), 'quarantine has no way to the wings');
  P.sample = true; P.pathSuggest(false); assert.deepEqual(P.pathNone(), []); assert.ok(reached(P)); assert.ok(!P.M().paths.some((p) => p.pts.some((q) => q[0] < 6000 && q[1] < 2600) && p.pts.some((q) => q[0] > 13000)), 'quarantine is reached from the road, not from the wings');
});
test('a barn door nobody placed comes to the way, and stays free to follow; a placed one stays put', () => {
  const ops = [...row('Farrowing', undefined, 4, 0, 0, 8, 14, 'south').map((o) => { delete o.zone; return o; }), Object.assign(room('Sows', undefined, -6, 28, 60, 16, 'north'), { zone: undefined })];
  const P = page(ops); P.pathSuggest(false); const s = () => E.doorSites(P.M()).find((q) => q.room === P.M().rooms[4].id); const x = s().x; assert.ok(x > 0 && x < 3200, 'the door faces the row: ' + x); assert.ok(reached(P)); assert.ok(P.pathDoorFree(P.M().rooms[4]));
  P.op({ op: 'move_door', room: P.M().rooms[4].id, door: 0, offset: 400 }); const y = s().x; assert.ok(!P.pathDoorFree(P.M().rooms[4])); P.pathSuggest(false); assert.equal(s().x, y); assert.ok(reached(P));
});
test('a room with pens keeps its door: its pens are counted from it', () => {
  const P = page([{ op: 'add_pen_type', id: 'st', name: 'Stall', uses: ['Gestation'], per: 1, w: 65, l: 220 }, ...row('Farrowing', undefined, 4, 0, 0, 8, 14, 'south').map((o) => { delete o.zone; return o; }), Object.assign(room('Sows', undefined, -6, 28, 60, 16, 'north'), { zone: undefined, lanes: [{ type: 'st', n: 20 }] })]), x = E.doorSites(P.M()).find((q) => q.room === P.M().rooms[4].id).x;
  P.pathSuggest(false); assert.equal(E.doorSites(P.M()).find((q) => q.room === P.M().rooms[4].id).x, x); assert.ok(reached(P));
});
test('a corridor made narrower or wider keeps to the wall its doors are in', () => {
  const P = page([...row('Farrowing', undefined, 5, 0, 0, 7.6, 14, 'south').map((o) => { delete o.zone; return o; })]); P.pathSuggest(false);
  const long = () => P.M().paths.slice().sort((a, b) => Math.hypot(b.pts[1][0] - b.pts[0][0], b.pts[1][1] - b.pts[0][1]) - Math.hypot(a.pts[1][0] - a.pts[0][0], a.pts[1][1] - a.pts[0][1])).find((p) => p.pts.slice(1).some((b, i) => Math.abs(b[1] - p.pts[i][1]) < 2 && Math.abs(b[0] - p.pts[i][0]) > 2000));
  const edge = () => { const p = long(), k = p.pts.slice(1).findIndex((b, i) => Math.abs(b[0] - p.pts[i][0]) > 2000); return p.pts[k][1] - (p.w || 120) / 2; }, id = long().id, e0 = edge();
  P.pathSel = id; for (const w of [300, 80, 160]) { P.pathSetW(w); assert.equal(P.M().paths.find((p) => p.id === id).w, w); assert.ok(Math.abs(edge() - e0) <= 1, w + ': the door side stays at ' + e0 + ', is ' + edge()); assert.ok(reached(P), 'every door still opens on it at ' + w); }
});
test('a corridor between two rows changes about its middle', () => {
  const P = page([...row('Farrowing', undefined, 5, 0, 0, 7.6, 14, 'south'), ...row('Nursery', undefined, 5, 0, 16.4, 7.6, 14, 'north')].map((o) => { delete o.zone; return o; })); P.pathSuggest(false);
  const c = P.M().paths.find((p) => p.w === 240), z = c.pts[0][1]; P.pathSel = c.id; P.pathSetW(200); const d = P.M().paths.find((p) => p.id === c.id); assert.equal(d.w, 200); assert.equal(d.pts[0][1], z);
});
test('a line drawn straight across a gap runs from wall to wall; along the gap it keeps to the middle', () => {
  const P = page([room('Weaner', undefined, 0, 0, 19, 27, 'east'), room('Platform', undefined, 23.8, 4, 9, 9, 'south')].map((o) => { delete o.zone; return o; }));
  Object.assign(P, { pathScr: (x, z) => ({ x: x * 18, y: z * 18 }), pathPxM: () => 18, pathGround: (e) => ({ x: e.clientX / 18, z: e.clientY / 18 }), pathAct(a) { if (a === 'finish') this.pathFinish(); }, PATH_W: 1.2 });
  const click = (x, z) => P.pathClick({ clientX: x * 18, clientY: z * 18 });
  P.pathDraw = { pts: [] }; click(19.1, 5.5); click(23.7, 5.6); P.pathFinish(); let p = P.M().paths.slice(-1)[0]; assert.ok(p, 'a path is drawn');
  assert.ok(p.pts[0][0] < 1920 && p.pts[1][0] > 2370, 'from wall to wall: ' + JSON.stringify(p.pts)); assert.equal(p.pts[0][1], p.pts[1][1]);
  P.pathDraw = { pts: [] }; click(21, 5); click(21.9, 12); P.pathFinish(); p = P.M().paths.slice(-1)[0]; assert.equal(p.pts[0][0], p.pts[1][0], 'down the middle: ' + JSON.stringify(p.pts)); assert.ok(Math.abs(p.pts[0][0] - 2140) < 15);
});
test('quarantine reaches the road without passing the doors of a barn that is not its own', () => {
  const P = page([{ op: 'add_zone', name: 'Sow wing' }, { op: 'add_zone', name: 'Quarantine' }, ...row('Farrowing', 'Sow wing', 5, 0, 0, 7.6, 14, 'south'), ...row('Finishing', undefined, 4, 70, 0, 8, 14, 'south').map((o) => { delete o.zone; return o; }), room('Quarantine 1', 'Quarantine', 126, -30, 12, 9, 'south')]);
  P.sample = true; P.pathSuggest(false); assert.ok(reached(P)); const q = P.M().paths.filter((p) => p.pts.some((t) => t[0] > 11000)); assert.ok(q.length);
  const fin = E.doorSites(P.M()).filter((d) => /finishing/i.test(P.M().rooms.find((r) => r.id === d.room).name)); q.forEach((p) => fin.forEach((d) => assert.ok(!near(p, d.x, d.z), 'not past ' + d.room)));
});
test('a line that starts on another path and ends at a door comes out straight: the start slides along its path', () => {
  const P = page([room('Platform', undefined, 60, 0, 9, 9, 'west'), room('Weaner', undefined, 0, 40, 12, 12, 'south')].map((o) => { delete o.zone; return o; }));
  Object.assign(P, { pathScr: (x, z) => ({ x: x * 18, y: z * 18 }), pathPxM: () => 18, pathGround: (e) => ({ x: e.clientX / 18, z: e.clientY / 18 }), pathAct(a) { if (a === 'finish') this.pathFinish(); }, PATH_W: 1.2 });
  const click = (x, z) => P.pathClick({ clientX: x * 18, clientY: z * 18 }), d = E.doorSites(P.M())[0];
  P.op({ op: 'add_path', pts: [[1500, -3000], [1500, 3000]] });
  P.pathDraw = { pts: [] }; click(15.1, d.z / 100 + 2.6); click(d.x / 100 + 0.2, d.z / 100); let p = P.M().paths.slice(-1)[0];
  assert.equal(P.M().paths.length, 2); assert.equal(p.pts.length, 2); assert.equal(p.pts[0][1], p.pts[1][1], 'straight: ' + JSON.stringify(p.pts)); assert.equal(p.pts[0][0], 1500, 'still on its path');
  // the other way round: from the door to the path
  P.op({ op: 'remove_path', id: p.id }); P.pathDraw = { pts: [] }; click(d.x / 100 + 0.2, d.z / 100); click(15.2, d.z / 100 + 2.4); p = P.M().paths.slice(-1)[0]; assert.equal(p.pts[0][1], p.pts[1][1], 'straight: ' + JSON.stringify(p.pts));
});
const drawing = (P) => { Object.assign(P, { pathScr: (x, z) => ({ x: x * 18, y: z * 18 }), pathPxM: () => 18, pathGround: (e) => ({ x: e.clientX / 18, z: e.clientY / 18 }), pathAct(a) { if (a === 'finish') this.pathFinish(); }, PATH_W: 1.2 }); return (x, z) => P.pathClick({ clientX: x * 18, clientY: z * 18 }); };
test('a line that starts at the end of another path lies where it is pointed: the start slides along that path', () => {
  const P = page([room('Platform', undefined, 60, 0, 9, 9, 'west')].map((o) => { delete o.zone; return o; })), click = drawing(P);
  P.op({ op: 'add_path', pts: [[1500, -3000], [1500, 3000]], w: 300 });
  P.pathDraw = { pts: [] }; click(15.1, -29.7); click(40, -29.2); P.pathFinish(); let p = P.M().paths.slice(-1)[0]; assert.deepEqual(p.pts, [[1500, -2920], [4000, -2920]]);
  P.pathDraw = { pts: [] }; click(15.1, -10); click(40, -10); P.pathFinish(); p = P.M().paths.slice(-1)[0]; assert.deepEqual(p.pts, [[1500, -1000], [4000, -1000]]);
});
test('a line out of a corridor lies where it is pointed, not level with the corridor\'s end; one that is meant to slant stays slanting', () => {
  const P = page([...row('Left', undefined, 1, 0, 0, 14, 40, 'east'), ...row('Right', undefined, 1, 17, 0, 14, 40, 'west')].map((o) => { delete o.zone; return o; })), click = drawing(P);
  P.pathDraw = { pts: [] }; click(15.4, 0.8); click(40, -1.2 + 2.1); P.pathFinish(); let p = P.M().paths.slice(-1)[0]; assert.equal(p.pts[0][1], p.pts[p.pts.length - 1][1], JSON.stringify(p.pts)); assert.ok(Math.abs(p.pts[0][1] - 90) < 12, 'level with the pointer: ' + JSON.stringify(p.pts));
  P.pathDraw = { pts: [] }; click(60, 0); click(62, 14); click(65.7, 35.6); P.pathFinish(); p = P.M().paths.slice(-1)[0]; assert.ok(p.pts[p.pts.length - 1][0] > 6500, 'it slants: ' + JSON.stringify(p.pts));
});
test('a line from one gap to another further on keeps its start: only a line inside one gap runs from wall to wall', () => {
  const P = page([room('A', undefined, 0, 0, 30, 12, 'south'), room('B', undefined, 0, 14, 30, 12, 'north'), room('C', undefined, 0, 29, 30, 12, 'north')].map((o) => { delete o.zone; return o; })), click = drawing(P);
  P.pathDraw = { pts: [] }; click(31, 13.2); click(31, 27.6); P.pathFinish(); const p = P.M().paths.slice(-1)[0]; assert.ok(p.pts[0][1] < 1400 && p.pts[p.pts.length - 1][1] > 2650, JSON.stringify(p.pts));
});
test('drawing a path moves none of the suggested ones, and lays no second link', () => {
  const P = page([...row('Up', undefined, 5, 0, 0, 9, 14, 'south'), ...row('Low', undefined, 6, 0, 24, 7, 12, 'north')]); P.pathSuggest(false);
  const autos = () => P.pathDoc().filter((p) => p.auto).map((p) => JSON.stringify(p.pts)), was = autos(), up = P.fp(P.M().rooms[0]).z1, low = P.fp(P.M().rooms[5]).z0;
  const links = () => P.pathDoc().filter((p) => p.pts.slice(1).some((b, i) => { const a = p.pts[i]; return Math.abs(a[0] - b[0]) < 5 && Math.min(a[1], b[1]) < up * 100 + 200 && Math.max(a[1], b[1]) > low * 100 - 200; })).length;
  assert.equal(links(), 1); const rows = was.filter((p) => { const q = JSON.parse(p); return q.every((v) => v[1] === q[0][1]); }); assert.ok(rows.length >= 2, String(rows.length));
  P.op({ op: 'add_path', pts: [[1500, Math.round(up * 100) + 62], [1500, Math.round(low * 100) - 62]] }); P.pathRefit();
  assert.equal(links(), 1, 'the drawn link takes the place of the suggested one'); rows.forEach((p) => assert.ok(autos().includes(p), 'stays: ' + p));
  P.op({ op: 'add_path', pts: [[4200, 1000], [6000, 1000]] }); const b4 = autos(); P.pathRefit(); assert.deepEqual(autos(), b4, 'a path somewhere else changes nothing');
});
test('in a wide gap a line lies at the side when it is pointed there, in a corridor it runs down the middle', () => {
  const wide = page([...row('Left', undefined, 1, 0, 0, 14, 40, 'east'), ...row('Right', undefined, 1, 19, 0, 14, 40, 'west')].map((o) => { delete o.zone; return o; })), a = drawing(wide);
  wide.pathDraw = { pts: [] }; a(15.1, 5); a(15.1, 30); wide.pathFinish(); let p = wide.M().paths.slice(-1)[0]; assert.ok(p.pts.every((q) => Math.abs(q[0] - 1510) < 12), 'along the side: ' + JSON.stringify(p.pts));
  wide.pathDraw = { pts: [] }; a(16.9, 5); a(16.9, 30); wide.pathFinish(); p = wide.M().paths.slice(-1)[0]; assert.ok(p.pts.every((q) => Math.abs(q[0] - 1650) < 12), 'nearly the middle is the middle: ' + JSON.stringify(p.pts));
  const cor = page([...row('Left', undefined, 1, 0, 0, 14, 40, 'east'), ...row('Right', undefined, 1, 17, 0, 14, 40, 'west')].map((o) => { delete o.zone; return o; })), b = drawing(cor);
  cor.pathDraw = { pts: [] }; b(14.9, 5); b(14.9, 30); cor.pathFinish(); p = cor.M().paths.slice(-1)[0]; assert.ok(p.pts.every((q) => Math.abs(q[0] - 1550) < 12), 'a corridor: ' + JSON.stringify(p.pts));
});
test('a short gap: a click at each end gives two points', () => {
  const P = page([room('Feed kitchen', undefined, 0, 0, 1.1, 3, 'south'), room('Boiler', undefined, 0, 4, 1.1, 3, 'north')].map((o) => { delete o.zone; return o; })), click = drawing(P), h = P.pathHalls();
  assert.ok(h.length, 'there is a gap between them'); const H = h[0], z = (H.lo + H.hi) / 2; P.pathDraw = { pts: [] }; click(H.s1 + 0.05, z); click(H.s0 - 0.8, z); const n = P.pathDraw ? P.pathDraw.pts.map((q) => q.x) : P.M().paths.slice(-1)[0].pts.map((q) => q[0] / 100); assert.equal(n.length, 2, JSON.stringify(n)); assert.ok(Math.abs(n[1] - H.s0) < 0.9, JSON.stringify([n, H.s0, H.s1]));
});
test('a dragged room goes to the row it belongs to, not to a nearer wall beside it', () => {
  const P = page([room('Farrowing 1', undefined, 5.3, 0, 16, 4.2, 'east'), room('Farrowing 2', undefined, 5.3, 4.8, 16, 6.9, 'east'), room('Wash place', undefined, 0, 3, 4.8, 9, 'south')].map((o) => { delete o.zone; return o; })), M = P.M(), r = M.rooms[1];
  Object.assign(P, { FLOWMODE: true, rooms: M.rooms.map((q) => ({ id: q.id, r: q })), tmap: () => ({}), pathPxM: () => 18, placeRoom() {}, flLift() {} });
  // (60 cm under the first of its row, 50 cm from the wash place)
  P.flRoomSnap({ drag: { ids: [r.id] } }); const a = P.fp(M.rooms[0]), b = P.fp(r); assert.ok(Math.abs(b.x0 - a.x0) < 0.02, 'in line with its row: ' + b.x0 + ' ' + a.x0); assert.ok(Math.abs(b.z0 - a.z1) < 0.02, 'wall to wall with it: ' + b.z0 + ' ' + a.z1);
});
test('the width of a corridor changes about its middle, also with doors along one side only', () => {
  const P = page([...row('Farrowing', undefined, 1, 0, 0, 14, 40, 'east'), room('Office', undefined, 16.2, 0, 6, 12, 'east'), room('Lobby', undefined, 16.2, 12, 6, 28, 'east')].map((o) => { delete o.zone; return o; })), click = drawing(P);
  const f = P.M().rooms.map((q) => P.fp(q)), lo = Math.max(...f.filter((q) => q.x0 < 1).map((q) => q.x1)), hi = Math.min(...f.filter((q) => q.x0 > 10).map((q) => q.x0)), mid = (lo + hi) / 2;
  P.pathDraw = { pts: [] }; click(mid, 1); click(mid, 39); P.pathFinish(); const id = P.M().paths.slice(-1)[0].id;
  for (const w of [Math.round((hi - lo) * 100), 134]) { P.pathSel = id; P.pathSetW(w); const p = P.M().paths.find((q) => q.id === id); assert.equal(p.w, w); assert.ok(p.pts.every((q) => Math.abs(q[0] / 100 - mid) < 0.03), w + ': ' + JSON.stringify(p.pts) + ' middle ' + mid); }
  P.pathSel = id; P.pathSetW(Math.round((hi - lo) * 100)); P.pathSel = id; P.pathSetW(90); assert.ok(Math.abs(P.M().paths.find((q) => q.id === id).pts[0][0] / 100 - 0.45 - lo) < 0.05, 'much narrower than the corridor: it stays at the doors');
});
test('a lane along the ends of barns, made as wide as a road, steps off them; a way that ended on it still reaches it', () => {
  const P = page([room('Barn 1', undefined, 0, 0, 60, 15, 'west'), room('Barn 2', undefined, 0, 20, 60, 15, 'west'), room('Barn 3', undefined, 0, 40, 60, 15, 'west')].map((o) => { delete o.zone; return o; })), click = drawing(P), x1 = Math.max(...P.M().rooms.map((q) => P.fp(q).x1));
  P.pathDraw = { pts: [] }; click(x1 + 2.5, 0); click(x1 + 2.5, 55); P.pathFinish(); const id = P.M().paths.slice(-1)[0].id;
  P.pathDraw = { pts: [] }; click(x1 + 30, 25); click(x1 + 2.5, 25); P.pathFinish(); const side = P.M().paths.slice(-1)[0].id;
  P.pathSel = id; P.pathSetW(730); const p = P.M().paths.find((q) => q.id === id), q = P.M().paths.find((o) => o.id === side); assert.ok(p.pts.every((a) => a[0] / 100 - 3.65 > x1 - 0.03), 'beside the barns: ' + JSON.stringify(p.pts) + ' wall ' + x1);
  assert.ok(q.pts.some((a) => Math.abs(a[0] - p.pts[0][0]) <= 365), 'the side way ends on the lane: ' + JSON.stringify([q.pts, p.pts]));
});
test('a deleted way stays away, but doors still get their few steps to a lane drawn beside where it lay', () => {
  const P = page([room('Barn', undefined, 0, 0, 40, 15, 'west'), room('Kitchen', undefined, -42, 0, 12, 15, 'east')].map((o) => { delete o.zone; return o; })), click = drawing(P); P.showToast = () => {}; P.pathSuggest(false);
  const wayTo = (n) => E.doorSites(P.M()).filter((s) => s.room === P.M().rooms[n].id).every((s) => P.M().paths.some((p) => near(p, s.x, s.z)));
  assert.ok(wayTo(0) && wayTo(1), 'one way from door to door'); while (P.M().paths.some((p) => p.auto)) { P.pathSel = P.M().paths.find((p) => p.auto).id; P.pathDelete(); }
  P.pathSuggest(true); assert.equal(P.M().paths.length, 0, 'deleted: it does not come back by itself');
  P.pathDraw = { pts: [] }; click(-5, -4); click(-5, 30); P.pathFinish(); P.pathSuggest(true, true);
  assert.ok(wayTo(0), 'the barn beside the lane has its steps: ' + JSON.stringify(P.M().paths)); assert.ok(!P.M().paths.some((p) => p.auto && Math.abs(p.pts[0][0] - p.pts[p.pts.length - 1][0]) > 1200), 'the long one stays away');
  const n = P.M().paths.length, st = P.M().paths.find((p) => p.auto); P.pathSel = st.id; P.pathDelete(); P.pathSuggest(true, true); assert.equal(P.M().paths.length, n - 1, 'deleted steps stay away too');
});
test('the way along a row deleted: the steps from its doors to it do not stay behind', () => {
  const P = page([1, 2, 3, 4].map((i) => room('Barn ' + i, undefined, 0, (i - 1) * 8, 20, 8, 'west')).concat(room('Store', undefined, -30, 4, 8, 8, 'east')).map((o) => { delete o.zone; return o; })); P.showToast = () => {}; P.pathSuggest(false);
  const len = (p) => p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - p.pts[i][0], b[1] - p.pts[i][1]), 0); for (let k = 0; k < 9; k++) { const p = P.M().paths.find((q) => q.auto && len(q) > 300); if (!p) break; P.pathSel = p.id; P.pathDelete(); }
  P.pathSuggest(true); assert.deepEqual(P.M().paths.filter((p) => len(p) < 300).map((p) => p.pts), []);
});
test('from a door, a point 13 px beside the first click is the next point, not the same one', () => {
  const P = page([room('Shed', undefined, 0, 0, 80, 21, 'west')].map((o) => { delete o.zone; return o; })); P.showToast = () => {}; const S = 3.2; drawing(P); Object.assign(P, { pathScr: (x, z) => ({ x: x * S, y: z * S }), pathPxM: () => S, pathGround: (e) => ({ x: e.clientX / S, z: e.clientY / S }) });
  const d = E.doorSites(P.M())[0], z = d.z / 100, at = (x, y) => P.pathClick({ clientX: x * S, clientY: y * S }); P.pathDraw = { pts: [] }; at(0, z - 0.3); at(-4.2, z - 0.3); assert.equal(P.pathDraw.pts.length, 2); at(-4.2, 60); P.pathFinish();
  const p = P.M().paths.filter((q) => !q.auto)[0]; assert.ok(p.pts.some((q) => Math.abs(q[0] + 420) < 30 && q[1] > 5900) && p.pts.length === 3, JSON.stringify(p.pts));
});
test('by night a way stands out from the grass: its colour glows, by day it does not', () => {
  const s = read('flow.paths.js'), m = s.match(/const nk = this\.nt \|\| 0; (.*)\n/); assert.ok(m); const mats = {}; ['path', 'hall', 'rim', 'hot', 'sel', 'draft'].forEach((k) => { mats[k] = { emissive: { set(c) { this.c = c; return this; }, multiplyScalar(v) { this.v = v; } } }; });
  new Function('nk', 'mats', m[1])(1, mats); assert.ok(Object.values(mats).every((q) => q.emissive.v === 1 && /^#/.test(q.emissive.c))); new Function('nk', 'mats', m[1])(0, mats); assert.ok(Object.values(mats).every((q) => q.emissive.v === 0));
  assert.match(s, /JSON\.stringify\(\[Math\.round\(\(this\.nt \|\| 0\) \* 20\)/, 'the ways are drawn again when day turns to night');
});
test('a long road that runs eight metres aside slants, a start pointed beside the door it goes to stays there', () => {
  let P = page([room('Far', undefined, 100, 100, 20, 9, 'south')].map((o) => { delete o.zone; return o; })), click = drawing(P); Object.assign(P, { pathScr: (x, z) => ({ x: x * 2.6, y: z * 2.6 }), pathPxM: () => 2.6, pathGround: (e) => ({ x: e.clientX / 2.6, z: e.clientY / 2.6 }) }); click = (x, z) => P.pathClick({ clientX: x * 2.6, clientY: z * 2.6 });
  P.pathDraw = { pts: [] }; click(30, 0); click(38.6, 175); P.pathFinish(); let p = P.M().paths.slice(-1)[0].pts; assert.ok(p[1][0] - p[0][0] > 800, 'it slants: ' + JSON.stringify(p));
  P.pathDraw = { pts: [] }; click(60, 0); click(62, 175); P.pathFinish(); p = P.M().paths.slice(-1)[0].pts; assert.equal(p[0][0], p[1][0], 'a few pixels aside is meant level');
  P = page([room('Shed', undefined, 0, 20, 20, 9, 'north')].map((o) => { delete o.zone; return o; })); drawing(P); P.pathPxM = () => 33; P.pathScr = (x, z) => ({ x: x * 33, y: z * 33 }); P.pathGround = (e) => ({ x: e.clientX / 33, z: e.clientY / 33 }); click = (x, z) => P.pathClick({ clientX: x * 33, clientY: z * 33 });
  const d = P.pathDoorSpots()[0]; P.pathDraw = { pts: [] }; click(d.x - 1.15, d.z - 12); click(d.x, d.z); p = P.M().paths.filter((q) => !q.auto).slice(-1)[0].pts; assert.ok(Math.abs(p[0][0] / 100 - (d.x - 1.15)) < 0.1, 'the start stays where it was pointed: ' + JSON.stringify(p));
});
test('a line that goes off across the end of a corridor starts where it was pointed, not a metre further in', () => {
  const P = page([room('A', undefined, 0, 10, 14, 30, 'east'), room('B', undefined, 17, 10, 14, 30, 'west'), room('C', undefined, 34, 4, 9, 9, 'west')].map((o) => { delete o.zone; return o; })), click = drawing(P), h = P.pathHalls().find((q) => q.ax === 'z'), d = P.pathDoorSpots().find((q) => q.x > 30 && q.z < 13);
  assert.ok(h && d, JSON.stringify([h, d])); P.pathDraw = { pts: [] }; click(h.mid, h.s0 - 1); assert.ok(Math.abs(P.pathDraw.pts[0].z - h.s0) < 0.05, 'pointed at the end of the corridor: it takes the end'); const z = h.s0 - 1; click(30, z); P.pathFinish(); const p = P.M().paths.filter((q) => !q.auto).slice(-1)[0].pts; assert.ok(Math.abs(p[0][1] / 100 - z) < 0.15 && p[0][1] === p[p.length - 1][1], JSON.stringify(p));
});
test('a farmer who deletes the long way and draws other ones does not get it back along another line', () => {
  const P = page([room('A', undefined, 0, 0, 12, 9, 'south'), room('B', undefined, 60, 0, 12, 9, 'south'), room('C', undefined, 0, 40, 12, 9, 'north'), room('D', undefined, 60, 40, 12, 9, 'north')].map((o) => { delete o.zone; return o; })), len = (p) => p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - p.pts[i][0], b[1] - p.pts[i][1]), 0), auto = () => P.M().paths.filter((p) => p.auto); P.showToast = () => {};
  P.pathSuggest(); for (let k = 0; k < 20 && auto().some((p) => len(p) > 1200); k++) { P.pathSel = auto().filter((p) => len(p) > 1200)[0].id; P.pathDelete(); }
  P.op({ op: 'add_path', auto: true, pts: [[600, 960], [600, 1200]] }); const had = auto().length;
  P.op({ op: 'add_path', pts: [[610, 960], [640, 3940]], w: 120 }); P.pathRefit(); assert.ok(!auto().some((p) => len(p) > 1200), 'after drawing: ' + JSON.stringify(auto().map((p) => p.pts)) + had);
  const b = P.M().rooms.find((q) => q.name === 'B'); P.op({ op: 'move_room', room: b.id, at: { x: b.at.x + 300, z: b.at.z } }); P.pathSuggest(true); assert.ok(auto().some((p) => p.pts.some((q) => q[0] > 6000 && q[1] < 1500)), 'the room that moved gets its way: ' + JSON.stringify(auto().map((p) => p.pts)));
});
test('a way over a passage to a door on its far side goes to that wall, one that ends in the passage stays in its middle', () => {
  const mk = () => { const P = page([room('A', undefined, 0, 0, 14, 40, 'east'), room('B', undefined, 17, 0, 14, 40, 'west'), room('C', undefined, 40, 10, 9, 20, 'west')].map((o) => { delete o.zone; return o; })); return [P, drawing(P), P.pathHalls().find((q) => q.ax === 'z')]; };
  let [P, click, h] = mk(); const cx = h.mid; P.pathDraw = { pts: [] }; click(h.lo + 0.2, -4); click(h.lo + 0.2, 15); P.pathFinish(); let p = P.M().paths.slice(-1)[0].pts; assert.ok(Math.abs(p[1][0] / 100 - cx) < 0.05, 'along the passage: its middle ' + JSON.stringify(p));
  [P, click, h] = mk(); const pts = [{ x: 50, z: 5 }, { x: h.mid, z: 5, at: { x: h.lo + 0.1, z: 5 }, hl: h }]; P.pathToWall(pts); assert.ok(Math.abs(pts[1].x - h.lo - 0.05) < 0.01, 'to the far wall');
  const mid = [{ x: 50, z: 5 }, { x: h.mid, z: 5, at: { x: h.mid + 0.4, z: 5 }, hl: h }]; P.pathToWall(mid); assert.equal(mid[1].x, h.mid, 'pointed in the passage: it ends there');
});
test('when a suggested lane is deleted, the piece that hung on it in front of a door goes on to that door', () => {
  const P = page([room('A', undefined, 0, 0, 20, 9, 'south'), room('B', undefined, -17.3, 15, 20, 9, 'north')].map((o) => { delete o.zone; return o; })); P.showToast = () => {}; const D = P.pathDoorSpots(), a = D.find((d) => d.z < 12), b = D.find((d) => d.z > 12);
  P.op([{ op: 'clear_auto_paths' }, { op: 'add_path', auto: true, pts: [[Math.round(a.x * 100), Math.round(a.z * 100)], [Math.round(a.x * 100), Math.round(a.z * 100) + 85], [Math.round(a.x * 100) - 3000, Math.round(a.z * 100) + 85]] }, { op: 'add_path', auto: true, pts: [[Math.round(b.x * 100) + 40, Math.round(b.z * 100)], [Math.round(b.x * 100) + 40, Math.round(a.z * 100) + 85]] }]);
  P.pathSel = P.M().paths[0].id; P.pathDelete(); const p = P.M().paths; assert.equal(p.length, 1); assert.ok(p[0].auto, 'still a suggested one'); assert.ok(Math.abs(p[0].pts[1][1] / 100 - a.z) < 0.02, JSON.stringify([p[0].pts, a]));
});
test('a race pointed aslant from door to door stays aslant; one pointed straight runs straight and turns in at the door', () => {
  const mk = () => { const P = page([room('A', undefined, 0, 0, 20, 9, 'south'), room('B', undefined, -15.4, 21, 20, 9, 'north')].map((o) => { delete o.zone; return o; })); drawing(P); P.pathPxM = () => 33; P.pathScr = (x, z) => ({ x: x * 33, y: z * 33 }); P.pathGround = (e) => ({ x: e.clientX / 33, z: e.clientY / 33 }); return P; };
  const P = mk(), click = (x, z) => P.pathClick({ clientX: x * 33, clientY: z * 33 }), D = P.pathDoorSpots(), a = D.find((d) => d.z < 12), b = D.find((d) => d.z > 12); assert.ok(Math.abs(a.x - b.x) > 1.5 && Math.abs(a.x - b.x) < 2.1, JSON.stringify([a.x, b.x]));
  P.pathDraw = { pts: [] }; click(a.x, a.z); click(b.x, b.z); const p = P.M().paths.filter((q) => !q.auto).slice(-1)[0].pts; assert.equal(p.length, 2, JSON.stringify(p));
});
test('a way made wider that now stands before a door runs on to it', () => {
  const P = page([room('A', undefined, 0, 0, 20, 9, 'south')].map((o) => { delete o.zone; return o; })); P.showToast = () => {}; const d = P.pathDoorSpots()[0];
  P.op({ op: 'add_path', pts: [[Math.round(d.x * 100) + 135, Math.round(d.z * 100) + 90], [Math.round(d.x * 100) + 135, Math.round(d.z * 100) + 700]] }); P.pathSel = P.M().paths[0].id; P.pathSetW(360); assert.ok(Math.abs(P.M().paths[0].pts[0][1] / 100 - d.z) < 0.02, JSON.stringify(P.M().paths[0].pts));
});
test('door to door in two clicks goes round the rooms, not under their front walls', () => {
  // three rooms side by side with their doors in front, the middle one standing half a metre further out
  const P = page([room('A', undefined, 0, 0, 9, 20, 'south'), room('B', undefined, 12, 0.5, 9, 20, 'south'), room('C', undefined, 24, 0, 9, 20, 'south')].map((o) => { delete o.zone; return o; })); drawing(P); P.pathPxM = () => 33; P.pathScr = (x, z) => ({ x: x * 33, y: z * 33 }); P.pathGround = (e) => ({ x: e.clientX / 33, z: e.clientY / 33 });
  const D = P.pathDoorSpots(), of = (id) => D.find((d) => d.rid === P.M().rooms.find((r) => r.name === id).id), a = of('A'), c = of('C'); P.pathDraw = { pts: [] }; [a, c].forEach((d) => P.pathClick({ clientX: d.x * 33, clientY: d.z * 33 }));
  const p = P.M().paths.filter((q) => !q.auto).slice(-1)[0], F = P.M().rooms.map((r) => P.fp(r)); assert.ok(p.pts.length === 4, JSON.stringify(p.pts));
  p.pts.slice(1).forEach((q, i) => { const o = p.pts[i], x0 = Math.min(o[0], q[0]) / 100, x1 = Math.max(o[0], q[0]) / 100, z = Math.min(o[1], q[1]) / 100; if (o[1] === q[1]) F.forEach((f) => assert.ok(x1 <= f.x0 || x0 >= f.x1 || z - 0.6 >= f.z1 - 0.01, 'the whole width is outside: ' + z + ' ' + f.z1)); });
  assert.equal(P.pathEnds(p), 'A to C');
});
test('a straight line that is free stays straight, and one with a room in it goes round with the fewest bends', () => {
  const R = NET.farmRound, box = { x0: -5, x1: 5, z0: 10, z1: 20 };
  assert.deepEqual(R({ x: 0, z: 0, nx: 0, nz: 1 }, { x: 0, z: 9.95, nx: 0, nz: -1 }, 1.2, [box]), []);
  const w = R({ x: 0, z: 0, nx: 0, nz: 1 }, { x: 0, z: 30, nx: 0, nz: -1 }, 1.2, [box]); assert.equal(w.length, 4, JSON.stringify(w)); assert.ok(w.every((q) => Math.abs(q.x) < 6), JSON.stringify(w));
  assert.equal(R({ x: 0, z: 15, nx: 0, nz: 1 }, { x: 0, z: 30, nx: 0, nz: -1 }, 1.2, [box, { x0: -40, x1: 40, z0: 20.5, z1: 22 }, { x0: -40, x1: 40, z0: 8, z1: 9.5 }, { x0: -40, x1: -5.5, z0: 9, z1: 21 }, { x0: 5.5, x1: 40, z0: 9, z1: 21 }]), null, 'no way round: null');
});

test('a room made a metre wider or added at the end does not send the way to the road round the other side, nor the road itself', () => {
  const P = page([{ op: 'add_zone', name: 'Sow wing', id: 's' }, { op: 'add_zone', name: 'Pig wing', id: 'p' }].concat(row('Gestation', 'Sow wing', 3, 0, 0, 12, 20, 'south'), row('Farrowing', 'Pig wing', 3, 41, 0, 12, 20, 'south')));
  P.sample = true; P.pathSuggest(); const road0 = P.siteRoad(), out = () => { const r = P.pathRoad(); return P.M().paths.map((p) => p.pts.find((q) => Math.abs(q[1] / 100 - r.z) < 1)).filter(Boolean).map((q) => q[0]); }, a = out(); assert.equal(a.length, 1);
  P.op([{ op: 'set_room_size', room: P.M().rooms[2].id, w: 1250, l: 1950 }]); P.pathSuggest(true); assert.ok(out().length === 1 && Math.abs(out()[0] - a[0]) < 200, a + ' ' + out());
  P.op([4, 5, 6].map((i) => room('Farrowing ' + i, 'Pig wing', 41 + (i - 1) * 12, 0, 12, 20, 'south'))); P.pathSuggest(true); assert.equal(P.siteRoad().x, road0.x); assert.ok(out().length === 1 && Math.abs(out()[0] - a[0]) < 200, a + ' ' + out());
});

test('on a farm without a road two barns 25 m apart are joined by one way, quarantine is not', () => {
  const zones = (far) => page([{ op: 'add_zone', name: 'Sow barn' }, { op: 'add_zone', name: far }, ...row('Farrowing', 'Sow barn', 4, 0, 0, 8, 14, 'south'), ...row('Finishing', far, 3, 57, 0, 8, 14, 'south')]);
  const a = zones('Pig barn'); a.pathSuggest(false); assert.ok(reached(a)); assert.equal(pieces(a.M().paths), 1);
  const b = zones('Quarantine'); b.pathSuggest(false); assert.ok(reached(b)); assert.equal(pieces(b.M().paths), 2);
});
