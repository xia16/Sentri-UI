// Round 39, paths. The end of a drawn path stays at its door in every way a room or a door can move; what is suggested leads somewhere; a path is not laid there and back
import test from 'node:test'; import assert from 'node:assert/strict';
import { page, farm, E, inside } from './_pathpage.mjs';
const room = (H, n) => H.doc.rooms.find((r) => r.name === n), json = (H) => JSON.stringify(H.doc.paths);
const doorAt = (M, q) => { const s = E.doorSites(M).find((d) => Math.hypot(d.x - q[0], d.z - q[1]) < 36); return s ? M.rooms.find((r) => r.id === s.room).name + (s.main ? '' : ' side') : ''; };
const ends = (H, p) => { const P = H.doc.paths.find((q) => q.id === p.id).pts; return [doorAt(H.doc, P[0]), doorAt(H.doc, P[P.length - 1])]; };

test('the end of a drawn path follows its door: rooms moved, turned, larger, moved over by another one, a door on another wall, wider, made the main door, zones and sections moved', () => {
  const G = (H) => room(H, 'Gestation 2'), size = (H, w, l) => { const g = E.roomGeom(G(H), E.typesMap(H.doc)); return { op: 'set_room_size', room: G(H).id, w: Math.round(g.W + w), l: Math.round(g.L + l), push: true, clear: true }; }, by = (H, x, z) => ({ op: 'move_room', room: G(H).id, at: { x: G(H).at.x + x, z: G(H).at.z + z } });
  const ops = { moved: (H) => by(H, -300, 900), 'moved the other way': (H) => by(H, 200, -700), turned: (H) => ({ op: 'turn_room', room: G(H).id, by: 180 }), 'turned a quarter': (H) => ({ op: 'turn_room', room: G(H).id, by: 90 }), wider: (H) => size(H, 500, 0), longer: (H) => size(H, 0, 400), shorter: (H) => size(H, 0, 200),
    'a neighbour wider': (H) => { const r = room(H, 'Gestation 1'), g = E.roomGeom(r, E.typesMap(H.doc)); return { op: 'set_room_size', room: r.id, w: Math.round(g.W + 400), l: Math.round(g.L), push: true, clear: true }; }, 'the door along the wall': (H) => ({ op: 'move_door', room: G(H).id, door: 0, offset: 250 }), 'the door on another wall': (H) => ({ op: 'move_door', room: G(H).id, door: 0, wall: 'right', offset: 900 }),
    'the door wider': (H) => ({ op: 'set_door', room: G(H).id, door: 0, w: 400 }), 'the section moved': (H) => ({ op: 'move_section', section: G(H).section, dx: -200, dz: 600 }), 'the zone moved': (H) => ({ op: 'move_zone', zone: H.doc.zones[0].id, dx: 300, dz: 500 }) };
  Object.keys(ops).forEach((k) => { const H = page(farm()), p = H.draw([H.spot('Gestation 1'), [14.8, 5], [33.7, 5], H.spot('Gestation 2')]); assert.deepEqual(ends(H, p), ['Gestation 1', 'Gestation 2'], 'drawn'); const was = H.json(); H.rooms([ops[k](H)]); assert.deepEqual(ends(H, p), ['Gestation 1', 'Gestation 2'], k); H.doc.paths.forEach((q) => assert.ok(!inside(H, q), k)); const now = H.json(); assert.notEqual(now, was, k); H.undo(); assert.equal(H.json(), was, k + ', Undo'); H.redo(); assert.equal(H.json(), now, k + ', Redo'); });
});
test('two rooms change places and no way leads to the new door of one: the path goes to the door of the room that stands there now, and the message names the other', () => {
  const H = page(farm()), said = []; H.P.showToast = (t) => said.push(t); const p = H.draw([H.spot('Gestation 1'), [14.8, 5], [33.7, 5], H.spot('Gestation 2')]); H.rooms([{ op: 'seat_room', room: H.id('Gestation 2'), with: H.id('Gestation 3') }]);
  assert.deepEqual(ends(H, p), ['Gestation 1', 'Gestation 3']); assert.match(said.join(), /No path to Gestation 2/); H.doc.paths.forEach((q) => assert.ok(!inside(H, q)));
  // two rooms with their doors free: each end goes along with its own room
  const K = page(farm()), q = K.draw([K.spot('Farrowing Room 1'), K.spot('Farrowing Room 2')]); K.rooms([{ op: 'seat_room', room: K.id('Farrowing Room 2'), with: K.id('Farrowing Room 4') }]); assert.deepEqual(ends(K, q), ['Farrowing Room 1', 'Farrowing Room 2']);
});
test('a door is deleted: the path to another door of that room stays at that door, and the path to the deleted one goes to a door near it, or stays as it was drawn', () => {
  const H = page(farm()), id = H.id('Gestation 2'), D = () => E.doorSites(H.doc, [id]); ['back', 'right'].forEach((w) => H.step(() => H.P.op({ op: 'add_door', room: id, wall: w }))); assert.equal(D().length, 3);
  const last = D()[2], k = H.P.pathDoorSpots().filter((s) => s.rid === id)[2], p = H.draw([[k.sx, k.sz], [k.sx, 6], [60, 6]]); assert.equal(doorAt(H.doc, H.doc.paths[0].pts[0]), 'Gestation 2 side'); H.rooms([{ op: 'remove_door', room: id, door: 1 }]);
  const e = H.doc.paths.find((q) => q.id === p.id).pts[0]; assert.ok(Math.hypot(e[0] - last.x, e[1] - last.z) < 36, 'still at the door on the right, which has another number now'); H.rooms([{ op: 'remove_door', room: id, door: 1 }]); assert.deepEqual(ends(H, p), ['Gestation 2', ''], 'that one deleted: it goes round to the main door, which no path led to');
  const K = page(farm()), i2 = K.id('Gestation 2'); K.draw([K.spot('Gestation 1'), K.spot('Gestation 2')]); K.step(() => K.P.op({ op: 'add_door', room: i2, wall: 'back' })); const b = K.P.pathDoorSpots().filter((s) => s.rid === i2)[1], q = K.draw([[b.sx, b.sz], [b.sx, b.sz - 5], [b.sx + 9, b.sz - 5]]), was = JSON.stringify(q.pts); K.rooms([{ op: 'remove_door', room: i2, door: 1 }]); assert.equal(JSON.stringify(K.doc.paths.find((o) => o.id === q.id).pts), was, 'the main door is 35 m away and has its path: this one stays as it was drawn');
});
test('whatever is done to rooms and doors, the end of a drawn path is at its door, or the message names the room that has no path', () => {
  let n = 0; for (let s = 1; s <= 30; s++) {
    let v = s * 7919; const R = () => (v = (v * 1103515245 + 12345) % 2147483648) / 2147483648, H = page(farm()), pick = (l) => l[Math.floor(R() * l.length)]; let said = ''; H.P.showToast = (t) => { said = t; }; for (let i = 0; i < 3; i++) { const D = H.P.pathDoorSpots(), a = pick(D), b = pick(D); if (a.rid !== b.rid) H.draw([[a.sx, a.sz], [b.sx, b.sz]]); }
    for (let k = 0; k < 3; k++) {
      const M = H.doc, r = pick(M.rooms), q = pick(M.rooms.filter((x) => x !== r)), at0 = E.doorSites(M), was = []; M.paths.filter((p) => !p.join).forEach((p) => [0, 1].forEach((i) => { const e = p.pts[i ? p.pts.length - 1 : 0], d = at0.find((x) => Math.hypot(x.x - e[0], x.z - e[1]) < 36); if (d) was.push({ p: p.id, i, room: d.room }); })); said = '';
      const op = pick([{ op: 'move_room', room: r.id, at: { x: r.at.x + Math.round(R() * 2000 - 1000), z: r.at.z + Math.round(R() * 2000 - 1000) } }, { op: 'turn_room', room: r.id, by: pick([90, 180, 270]) }, { op: 'seat_room', room: r.id, with: q.id }, { op: 'seat_room', room: r.id, by: q.id, after: R() > 0.5 }, { op: 'move_door', room: r.id, door: 0, wall: pick(['front', 'left', 'right', 'back']) }]);
      try { H.rooms([op]); } catch (e) { break; } n++; const S = E.doorSites(H.doc); was.forEach((w) => { const P = H.doc.paths.find((p) => p.id === w.p).pts, e = P[w.i ? P.length - 1 : 0]; if (S.some((d) => d.room === w.room && Math.hypot(d.x - e[0], d.z - e[1]) < 36)) return; assert.ok(said.includes(H.doc.rooms.find((x) => x.id === w.room).name) || S.some((d) => Math.hypot(d.x - e[0], d.z - e[1]) < 36), 'seed ' + s + '/' + k + ' ' + JSON.stringify(op) + ' ' + w.p + ' ' + JSON.stringify(P) + ' said: ' + said); });
    }
  }
  assert.ok(n > 60, n + ' changes');
});
test('C16: a middle dot dragged between two rooms lays no leg there and back', () => {
  const H = page(farm()), p = H.draw([H.spot('Gestation 2'), [33.65, 9.05], [79.65, 9.05], H.spot('Farrowing Room 2')]), P = H.P, P0 = P.pathPts(p), pts = P0.slice(0, 2).concat([{ x: 56.98, z: -20.19 }], P0.slice(2)), Q = P.pathRoundLegs(pts, 2, { id: p.id, pts0: P0 });
  for (let i = 1; i < Q.length - 1; i++) { const a = Q[i - 1], b = Q[i], c = Q[i + 1], u = [b.x - a.x, b.z - a.z], w = [c.x - b.x, c.z - b.z]; assert.ok((u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w) || 1) > -0.98, JSON.stringify(Q)); }
});
test('C17, C18: a deleted path takes the suggested ones along that lead to nothing without it; Undo brings them back; Suggest paths counts what is new', () => {
  const H = page(farm()), said = []; H.P.showToast = (t) => said.push(t); const p = H.draw([H.spot('Gestation 1'), [14.8, 2], [33.7, 2], H.spot('Gestation 2')]); H.suggest(); const was = json(H), n = H.doc.paths.length; assert.match(said.pop(), new RegExp('^' + (n - 1) + ' paths added for'));
  const loose = () => { const S = E.doorSites(H.doc), W = H.P.pathRoad(), D = H.P.pathDoc(); return D.filter((q) => q.auto).reduce((l, q) => { const P = H.P.pathPts(q); return l.concat([P[0], P[P.length - 1]].filter((e) => !S.some((s) => Math.hypot(s.x / 100 - e.x, s.z / 100 - e.z) < 1.6) && !D.some((o) => o.id !== q.id && H.P.pathOver(o, e)) && !(W && Math.abs(W.z - e.z) < 3)).map((e) => q.id + ' ' + e.x + ',' + e.z)); }, []); };
  assert.deepEqual(loose(), []); H.del(p.id); assert.deepEqual(loose(), []); const m = /^Path deleted(?:, and (\d+) that ended on it)?$/.exec(said.pop()); assert.ok(m); assert.equal(H.doc.paths.length, n - 1 - (+m[1] || 0)); H.undo(); assert.equal(json(H), was, 'Undo');
  H.redo(); const left = H.doc.paths.length; H.suggest(); const a = /^(\d+) paths? added/.exec(said.pop() || ''); assert.ok(a && +a[1] <= H.doc.paths.length - left + 1, 'only the new ones are counted'); assert.deepEqual(loose(), []);
});
