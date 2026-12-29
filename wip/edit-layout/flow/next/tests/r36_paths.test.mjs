// Round 36, paths. They will be used for the walking order later: a path is data. Here they are read as a net to walk on, from the document alone (_pathnet.mjs, by the rules in layout.schema.md), after
// everything a hand does to rooms and paths on the sample farm (_pathpage.mjs)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
import { page, farm, E, inside } from './_pathpage.mjs'; import { pathNet, netSay } from './_pathnet.mjs';
const NO = ['Gestation 3']; // (its door opens on a gap of 0.6 m, too narrow for a path)
const net = (H) => pathNet(H.doc, E, { road: H.P.pathRoad() }), hand = (H) => H.doc.paths.filter((p) => !p.auto), room = (H, n) => H.doc.rooms.find((r) => r.name === n);
const straight = (p) => p.pts.slice(1).every((b, i) => Math.min(Math.abs(b[0] - p.pts[i][0]), Math.abs(b[1] - p.pts[i][1])) <= 2), back = (p) => p.pts.slice(1, -1).some((b, i) => { const a = p.pts[i], c = p.pts[i + 2], x = b[0] - a[0], z = b[1] - a[1], u = c[0] - b[0], v = c[1] - b[1]; return x * u + z * v < -0.95 * Math.hypot(x, z) * Math.hypot(u, v); });
const joined = (H, road) => { const N = road ? net(H) : pathNet(H.doc, E), o = {}; N.doors.forEach((d) => { o[d.name + ' ' + d.k] = new Set(N.from(d.id)); }); const of = Object.fromEntries(N.doors.map((d) => [d.id, d.name + ' ' + d.k])); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new Set([...v].map((i) => of[i]))])); };
const move = (n, x, z) => (H) => H.rooms([{ op: 'move_room', room: H.id(n), at: { x: room(H, n).at.x + x * 100, z: room(H, n).at.z + z * 100 } }]), one = (op, n, more) => (H) => H.rooms([{ op, room: H.id(n), ...more }]);
// what a hand does to the rooms. own: the rooms whose own door goes somewhere else, gone: a room is taken away (a drawn path that led to it ends where its door was)
const ACTS = [['Nursery 1 moved', move('Nursery 1', 5, 4)], ['Nursery 1 back', move('Nursery 1', 0, -8)], ['Gestation 2 forward', move('Gestation 2', 0, 3)], ['Gestation 1 aside', move('Gestation 1', -6, 2)], ['Farrowing Room 2 back', move('Farrowing Room 2', 0, -5), { own: 'Farrowing Room 2' }], ['Quarantine 1 moved', move('Quarantine 1', 12, 6)], ['Sick room back', move('Sick room', 0, -3)], ['Nursery 2 moved', move('Nursery 2', 10, 5)],
  ['Farrowing Room 2 turned', one('turn_room', 'Farrowing Room 2'), { own: 'Farrowing Room 2' }], ['Nursery 2 turned', one('turn_room', 'Nursery 2')], ['Quarantine 1 turned', one('turn_room', 'Quarantine 1')], ['Gestation 1 turned', one('turn_room', 'Gestation 1')],
  ['a lane more in Nursery 1', one('add_lane', 'Nursery 1', { runs: [{ type: 'nurs', n: 10 }], push: true })], ['a lane more in Farrowing Room 2', one('add_lane', 'Farrowing Room 2', { runs: [{ type: 'crate', n: 26 }], push: true })], ['a copy of Farrowing Room 4', one('copy_room', 'Farrowing Room 4', { n: 1 })],
  ['Farrowing Room 3 deleted', one('remove', 'Farrowing Room 3'), { gone: 1 }], ['Nursery 1 deleted', one('remove', 'Nursery 1'), { gone: 1 }], ['the door of Gestation 1', one('move_door', 'Gestation 1', { door: 0, offset: 500 })], ['the door of Nursery 1 to its side', one('move_door', 'Nursery 1', { door: 0, wall: 'left', offset: 900 })], ['Farrowing moved', (H) => H.rooms([{ op: 'move_section', section: 's-far', dx: 600, dz: 0 }])]];
// nobody is cut off: every two doors one could walk between before have a way still, no drawn path hangs loose that did not, none runs through a room, none turns back on itself, and what was square is square
const same = (H, was, L0, sq, what, o = {}) => {
  [0, 1].forEach((k) => { const now = joined(H, k); Object.keys(was[k]).forEach((a) => { if (!now[a] || (o.own && a.startsWith(o.own))) return; was[k][a].forEach((b) => { if (now[b] && !(o.own && b.startsWith(o.own))) assert.ok(now[a].has(b), what + ': no way any more from ' + a + ' to ' + b + (k ? '' : ' without the road') + '; ' + JSON.stringify(hand(H))); }); }); });
  const s = netSay(net(H), NO); assert.deepEqual(s.near, [], what + ': an end that all but touches'); if (!o.gone) assert.deepEqual(s.loose.filter((t) => !/a\//.test(t) && !L0.includes(t.split(' ')[0])), [], what + ': a drawn path hangs loose; ' + JSON.stringify(hand(H)));
  hand(H).forEach((p) => { assert.ok(!inside(H, p), what + ': ' + p.id + ' runs through a room ' + JSON.stringify(p.pts)); assert.ok(!back(p), what + ': ' + p.id + ' turns back on itself ' + JSON.stringify(p.pts)); if (sq.has(p.id) && !o.bent) assert.ok(straight(p), what + ': ' + p.id + ' was square ' + JSON.stringify(p.pts)); });
};
const FARMS = {
  'Suggest paths': (H) => { H.suggest(); },
  'door to door': (H) => { const d = H.spot; H.draw([d('Gestation 1'), d('Gestation 2')]); H.draw([d('Gestation 2'), d('Nursery 1')]); H.draw([d('Quarantine 1'), d('Nursery 2')]); H.draw([d('Sick room'), [49.75, 10.6]]); },
  'to a path': (H) => { H.draw([[5, 7], [135, 7]]); ['Gestation 1', 'Farrowing Room 2', 'Nursery 1', 'Nursery 2'].forEach((n) => H.draw([H.spot(n), [H.spot(n)[0], 7]])); H.draw([[60, 7], [60, 10.8]]); H.draw([H.spot('Quarantine 1'), [134.9, 7]]); },
  'drawn ones beside suggested ones': (H) => { H.suggest(); const c = H.doc.paths.find((p) => p.pts.length === 2 && Math.abs(p.pts[0][1] - p.pts[1][1]) < 2); H.draw([[90, 9], [90, c.pts[0][1] / 100]]); H.draw([H.spot('Quarantine 1'), H.spot('Nursery 1')]); },
  'slanted ones': (H) => { H.draw([H.spot('Gestation 1'), [20, 6], [60, 8], H.spot('Farrowing Room 3')]); H.draw([H.spot('Nursery 1'), [100, 5], [60, 8]]); },
};
for (const [name, make] of Object.entries(FARMS)) test('a net to walk on, ' + name + ': it holds after rooms, doors and paths are moved, turned, made larger, copied and deleted, and after Undo and Redo', () => {
  const H = page(farm()); make(H); const was = [joined(H), joined(H, 1)], L0 = netSay(net(H), NO).loose.map((t) => t.split(' ')[0]), sq = new Set(hand(H).filter(straight).map((p) => p.id)), d0 = H.json();
  const go = (what, f, o) => { f(H); same(H, was, L0, sq, what, o); const d1 = H.json(); H.undo(); assert.equal(H.json(), d0, what + ': Undo'); H.redo(); assert.equal(H.json(), d1, what + ': Redo'); H.undo(); };
  ACTS.forEach(([what, f, o]) => go(what, f, o));
  // each drawn path pulled about, and its bends: the doors it ends at stay on it, and the paths that end on it go along (a door it only ran past is joined again by a few steps: r37_q_paths)
  hand(H).forEach((p) => { const at = net(H).ends.filter((e) => e.p === p.id).map((e) => e.door || e.on.map((q) => q.p).join() || (e.road != null ? 'road' : '')), guests = net(H).ends.filter((e) => e.p !== p.id && !e.auto && e.on.some((q) => q.p === p.id)).map((e) => e.p + e.end);
    const check = (what, bent) => { const N = net(H), e = N.ends.filter((q) => q.p === p.id); at.forEach((t, i) => { if (t) assert.ok(e[i].door === t || e[i].on.length || (t === 'road' && e[i].road != null), what + ': end ' + i + ' of ' + p.id + ' was on ' + t + '; ' + JSON.stringify(hand(H))); }); guests.forEach((g) => { const q = N.ends.find((v) => v.p + v.end === g); assert.ok(q.on.length || q.door, what + ': ' + g + ' ended on it'); }); const h = hand(H).find((q) => q.id === p.id); assert.ok(!inside(H, h) && !back(h), what + ' ' + JSON.stringify(h.pts)); if (sq.has(p.id) && !bent) assert.ok(straight(h), what + ' ' + JSON.stringify(h.pts)); };
    [[0, 3], [0, -3], [4, 0], [-4, 0], [2, 3], [0.4, 3], [0, 12], [15, 0], [0, -20], [0, 0.4]].forEach(([x, z]) => { H.pull(p.id, x, z); check(name + ': ' + p.id + ' pulled by ' + x + ', ' + z); H.undo(); assert.equal(H.json(), d0); });
    p.pts.slice(1, -1).forEach((q, i) => { H.point(p.id, i + 1, q[0] / 100 + 2, q[1] / 100 + 3); check(name + ': bend ' + (i + 1) + ' of ' + p.id, true); H.undo(); });
  });
});
test('the net gives a way in metres from any door to any other, the same there and back, never shorter than the straight line', () => {
  const H = page(farm()); H.suggest(); const N = net(H), D = N.doors.filter((d) => !NO.includes(d.name)); assert.ok(D.length >= 10); assert.deepEqual(netSay(N, NO), { apart: [], loose: netSay(N, NO).loose, near: [] });
  D.forEach((a) => D.forEach((b) => { if (a === b) return; const w = N.way(a.id, b.id), v = N.way(b.id, a.id), l = Math.hypot(a.x - b.x, a.z - b.z) / 100; assert.ok(w && v, a.name + ' to ' + b.name); assert.ok(Math.abs(w.m - v.m) < 0.02); assert.ok(w.m >= l - 0.02 && w.m < l * 4 + 60, a.name + ' to ' + b.name + ': ' + w.m + ' m, straight ' + l); }));
  const w = N.way('Gestation 1', 'Nursery 2'); assert.ok(w.m > 116 && w.m < 124, JSON.stringify(w));
});
test('one long afternoon: ten changes in a row, and the net holds', () => {
  const H = page(farm()); H.suggest(); H.draw([H.spot('Quarantine 1'), H.spot('Nursery 1')]); const apart = () => netSay(net(H), NO); [['Nursery 1 moved', move('Nursery 1', 5, 4)], ['pulled', (h) => h.pull(hand(h)[0].id, 6, 0)], ['Gestation 2 forward', move('Gestation 2', 0, 3)], ['a copy', one('copy_room', 'Farrowing Room 4', { n: 1 })], ['turned', one('turn_room', 'Farrowing Room 2')], ['turned back', one('turn_room', 'Farrowing Room 2', { by: 270 })], ['deleted', one('remove', 'Farrowing Room 3')], ['the door', one('move_door', 'Gestation 1', { door: 0, offset: 500 })], ['Nursery 1 again', move('Nursery 1', -5, -4)], ['Quarantine 1', move('Quarantine 1', 4, 3)]].forEach(([w, f]) => { f(H); const s = apart(); assert.deepEqual(s.apart, [], w + JSON.stringify(H.doc.paths)); assert.deepEqual(s.near, [], w); H.undo(); H.redo(); assert.deepEqual(apart(), s, w); });
});
test('a path drawn by hand serves its doors, and the suggested ones still make one net with it: a building does not fall in two', () => {
  const H = page(farm()); H.suggest(); H.draw([H.spot('Quarantine 1'), H.spot('Nursery 1')]); const say = (w) => { const N = pathNet(H.doc, E), a = N.way('Farrowing Room 2', 'Farrowing Room 4'), b = N.way('Gestation 1', 'Nursery 2'); assert.ok(a && a.m < 40, w + ' ' + JSON.stringify(a)); assert.ok(b, w + ', Gestation 1 to Nursery 2'); }; say('drawn');
  one('turn_room', 'Nursery 2')(H); say('turned'); one('remove', 'Farrowing Room 3')(H); say('deleted'); H.undo(); say('Undo'); H.redo(); say('Redo'); move('Nursery 1', 0, 4)(H); say('moved');
});
test('paths and rooms pushed about at random (the same every time): no end that was on a door or on a path comes off it, and no path runs through a room', () => {
  let seed = 11; const R = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = (l) => l[Math.floor(R() * l.length)], names = farm().rooms.map((r) => r.name).filter((n) => !NO.includes(n)), far = () => Math.round((R() - 0.5) * 160) / 10;
  const ends = (H) => new Map(net(H).ends.filter((e) => !e.auto).map((e) => [e.p + '/' + e.end, e.door || e.on.length ? 1 : 0]));
  for (let k = 0; k < 40; k++) {
    const H = page(farm()), log = []; if (R() < 0.5) { H.suggest(); log.push('suggested'); }
    for (let i = 0; i < 6; i++) {
      const was = ends(H), l = hand(H), t = R(), n = pick(names), m = pick(names); if (t < 0.4 && n !== m) { log.push('draw ' + n + ' to ' + m); H.draw([H.spot(n), H.spot(m)]); } else if (t < 0.65 && l.length) { const p = pick(l).id, x = far(), z = far(); log.push('pull ' + p + ' ' + x + ' ' + z); H.pull(p, x, z); } else if (t < 0.9) { const x = far() * 0.7, z = far() * 0.7; log.push('move ' + n + ' ' + x + ' ' + z); move(n, x, z)(H); } else { log.push('turn ' + n); one('turn_room', n)(H); }
      const now = ends(H); was.forEach((v, id) => { if (v && now.has(id)) assert.ok(now.get(id), id + ' came off: ' + log.join('; ')); }); hand(H).forEach((p) => assert.ok(!inside(H, p), p.id + ' runs through a room: ' + log.join('; ')));
    }
  }
});
test('a path that ends at the edge of a wide one still reaches it when that one is made narrow', () => {
  [5.5, 8, 9.5].forEach((z) => { const H = page(farm()), p = H.draw([[20, 8], [100, 8]]), w = (v) => H.step(() => { H.P.pathSel = p.id; H.P.pathSetW(v); }); w(600); H.draw([H.spot('Farrowing Room 2'), [79.65, z]]); H.draw([[60, 20], [60, z]]); const n = () => netSay(net(H), []).loose.filter((t) => /p[23]\/1/.test(t)); assert.deepEqual(n(), []); w(120); assert.deepEqual(n(), [], 'at ' + z); w(60); assert.deepEqual(n(), []); });
});
test('a door is on a path that runs past it with its edge within 70 cm: what the page counts when it draws, and what the document says (doorTo), are the same', () => {
  const H = page(farm()), s = E.doorSites(H.doc).find((q) => q.room === H.id('Farrowing Room 2')), at = (v, w) => E.doorTo(E.applyOps(H.doc, [{ op: 'add_path', w, pts: [[s.x - 900, s.z + v], [s.x + 900, s.z + v]] }]).doc, s.room, s.k); assert.equal(at(125, 120).kind, 'path'); assert.equal(at(135, 120), null); assert.equal(at(260, 400).kind, 'path');
});
test('a path that is dragged: ends on doors stay, an end on another path slides along it, one that is held nowhere moves as a whole; along itself between two doors it does not move', () => {
  const H = page(farm()), a = H.spot('Gestation 1'), b = H.spot('Nursery 1'), L = H.draw([a, [a[0], 7], [b[0], 7], b]), M = H.draw([H.spot('Farrowing Room 2'), [H.spot('Farrowing Room 2')[0], 7]]), get = (id) => H.doc.paths.find((p) => p.id === id).pts; H.pull(L.id, 0.5, -3);
  const n = get(L.id); assert.deepEqual([n[0], n[n.length - 1]], [L.pts[0], L.pts[L.pts.length - 1]]); assert.equal(n[1][1], L.pts[1][1] - 300); assert.equal(n[1][0], n[0][0]); assert.equal(get(M.id)[1][1], n[1][1], 'the path that ended on it goes along'); H.undo();
  H.pull(M.id, 6, 0); const m = get(M.id); assert.deepEqual(m[0], M.pts[0]); assert.deepEqual(m[m.length - 1], [M.pts[1][0] + 600, M.pts[1][1]]); H.undo();
  const F = H.draw([[20, 9], [40, 9]]); H.pull(F.id, 3, 2); assert.deepEqual(get(F.id), F.pts.map((q) => [q[0] + 300, q[1] + 200])); const j = H.json(); H.pull(M.id, 0, 3); assert.equal(H.json(), j, 'along itself, between its door and the path it ends on: it is where it was');
});
test('from a front door to a side door the way goes round the corner, also where two walls are 5 cm apart; where there is none, the room right in front of the door is named', () => {
  const H = page(farm()); H.rooms([{ op: 'add_door', room: H.id('Nursery 2'), wall: 'right', offset: 900 }]); const S = E.doorSites(H.doc).filter((s) => s.room === H.id('Nursery 2')); assert.equal(S.length, 2);
  const p = H.draw([H.spot('Nursery 1'), H.spot('Nursery 2', 1)]), q = H.draw([H.spot('Nursery 2', 0), H.spot('Nursery 2', 1)]); [p, q].forEach((v) => { assert.ok(v && straight(v) && !inside(H, v), JSON.stringify(v)); });
  H.P.pathDraw = { pts: [] }; const at = (n) => { const q = H.spot(n); H.P.pathClick({ clientX: q[0] * 11, clientY: q[1] * 11 }); }; at('Gestation 1'); const g = H.spot('Gestation 3'), G = { x: g[0], z: g[1] }, l0 = H.P.pathDraw.pts[0], leg = H.P.pathLeg(H.P.pathDraw, H.P.pathSnap(G, l0), G); assert.equal(leg.no, 'Sick room'); at('Gestation 3'); assert.equal(hand(H).length, 2); H.P.pathDraw = null;
});
test('the note after Done counts the paths that are new, changed or deleted; suggested ones that were laid anew, and drawn ones that went along with a room, are not named', () => {
  const c = vm.createContext({ Component: class {}, Object, Math, JSON }); ['flow.twins.js', 'flow.names.js'].forEach((f) => vm.runInContext(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), c)); const say = vm.runInContext('savedSay', c), R = [{ id: 'r1', name: 'Room 1', num: 1, at: { x: 0, z: 0 }, lanes: 1 }], R2 = [{ ...R[0], lanes: 2 }], p = (id, auto, x = 0) => ({ id, ...(auto ? { auto: true } : {}), pts: [[x, 0], [100, 0]] });
  assert.equal(say(R, R, [], { a: [], b: [p('p1')] }), 'Layout saved · 1 path added'); assert.equal(say(R, R, [], { a: [], b: [p('p1', 1), p('p2', 1)] }), 'Layout saved · 2 paths added'); assert.equal(say(R, R, [], { a: [p('p1')], b: [p('p1', 0, 5)] }), 'Layout saved · 1 path changed'); assert.equal(say(R, R, [], { a: [p('p1')], b: [] }), 'Layout saved · 1 path deleted');
  assert.equal(say(R, R2, [], { a: [p('p1', 1), p('p2')], b: [p('p7', 1), p('p2', 0, 9)] }), 'Layout saved · Room 1 changed'); assert.equal(say(R, R2, [], { a: [], b: [p('p1')] }), 'Layout saved · Room 1 changed · 1 path added'); assert.equal(say(R, R, [], { a: [p('p1', 1)], b: [p('p9', 1)] }), 'Layout saved');
});
