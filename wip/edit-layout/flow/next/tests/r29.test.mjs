// Round 29: one way of working for every component. A place and a size are dragged on the map, the numbers are tucked away, one line says what to drag or click
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../layout.engine.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const TY = [['fw', 'Farrowing pen', 'Farrowing', 250, 300]].map((t) => ({ op: 'add_pen_type', id: t[0], name: t[1], uses: [t[2]], per: 1, w: t[3], l: t[4] }));
const barn = (...ops) => { const d = E.emptyDoc(), r = E.applyOps(d, TY.concat({ op: 'add_room', id: 'b', name: 'Barn', at: { x: 1000, z: 1000 } }, ops), { mutate: true }); assert.deepEqual(r.problems, []); return d; };
const at = (d) => { const r = d.rooms[0], g = E.roomGeom(r, E.typesMap(d)); return { x0: r.at.x, z0: r.at.z, x1: r.at.x + g.fw, z1: r.at.z + g.fl }; };
const guide = new Function('Component', src('flow.guide.js') + '\nreturn guideText;')(class {});

test('a wall that is pulled moves alone: the opposite wall stays where it is', () => {
  for (const [side, w, l] of [['x0', 1600, 0], ['x1', 1600, 0], ['z0', 0, 2600], ['z1', 0, 2600]]) {
    const d = barn({ op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 6 }] }), a = at(d), g0 = E.roomGeom(d.rooms[0], E.typesMap(d)), W = g0.dW, L = g0.dL;
    const r = E.applyOps(d, [{ op: 'set_room_size', room: 'b', w: w || W, l: l || L, side: side }], { mutate: true }); assert.deepEqual(r.problems, []); const b = at(d);
    ['x0', 'x1', 'z0', 'z1'].forEach((k) => { if (k === side) assert.notEqual(b[k], a[k], side + ' moves'); else assert.equal(b[k], a[k], side + ': ' + k + ' stays'); });
  }
});
test('the direction line: always one short line that starts with Drag or Click', () => {
  const S = [];
  for (const over of ['', 'path', 'zonetag', 'sectag']) for (const pick of ['', 'path', 'zone', 'section']) S.push({ at: 'farm', rooms: 3, over, pick });
  for (const over of ['', 'wall', 'door', 'lane', 'device', 'walk', 'pen']) for (const pick of ['', 'room', 'door', 'walk', 'dev', 'lane', 'copy', 'across']) for (const many of [false, true]) S.push({ at: 'room', lanes: 2, over, pick, many });
  for (const pick of ['', 'part', 'add', 'carry', 'slats']) for (const dots of [false, true]) S.push({ at: 'pen', pick, dots, parts: 3 });
  S.push({ at: 'farm', rooms: 3, choose: true, name: 'Sow wing' });
  S.forEach((s) => { const t = guide(s); assert.ok(t && /^(Drag|Click) /.test(t[1]), JSON.stringify(s) + ' -> ' + t); assert.equal(t[0], t[1].split(' ')[0].toLowerCase()); assert.ok(t[1].length <= 72, t[1]); assert.ok(!/[.!]$/.test(t[1]), t[1]); });
  assert.equal(guide({ at: 'room', lanes: 1, pick: 'lane', none: true })[1], 'Click a pen type, or drag it onto the lane', 'a new lane has no pens yet'); assert.equal(guide({ at: 'room', lanes: 2, pick: 'lane', none: true, over: 'lane' })[1], 'Drag the letter to move the lane');
  assert.deepEqual(guide({ at: 'farm', rooms: 0 }), ['click', 'Click the button to add the first room']); assert.deepEqual(guide({ at: 'farm', rooms: 0, zones: 2 }), ['click', 'Click a zone to open it']); assert.equal(guide({ at: 'pen', pick: 'none' }), '');
});
test('no card asks for a place with arrows, and exact sizes are one closed row everywhere', () => {
  const ui = src('flow.ui.js'), ed = src('flow.ed.js'), pa = src('flow.paths.js');
  ['dwall:', 'rsz:fix', "'dup:back'", "'dup:on'", 'xw:n:', "'wall:left'"].forEach((k) => assert.ok(!ui.includes("btn('" + k) && !ui.includes("[" + k) , k)); assert.ok(!ed.includes("btn('ed:wall:"));
  assert.ok(/exact\(/.test(ui) && /flExact\('data-fl="ed:exact"'/.test(ed) && /flExact\(/.test(pa));
  assert.ok(!/Add another like it|'Remove ' \+/.test(ui + ed), 'the same two words everywhere: Duplicate, Delete');
});
test('in the pen: a part can be pulled by dots, a slanted one and a drinker can not', () => {
  const C = class {}; new Function('Component', 'FL_LOOSE', 'FL_PENMAX', src('flow.ed.js').match(/  flEdDots\(ed\) \{[\s\S]*?\n  \},/)[0].replace(/^  flEdDots\(ed\) \{/, 'Component.prototype.flEdDots = function (ed) {').replace(/\},$/, '};'))(C, (p) => ['area', 'wall', 'thing'].includes(p.kind), 6000);
  const c = Object.assign(new C(), { flEdSlatD: (e) => e.floor.d || 100, flEdDrawn: () => [], flEdKind: () => 'group', flEdFitAx: () => ({}), flEdSpan: () => ({ only: 'z', z0: -100, z1: 100 }), flEdSizes: () => [{ k: 'l' }, { k: 'w' }] }), ed = (sel, parts, o) => Object.assign({ w: 300, l: 500, sel, parts }, o), id = (e) => c.flEdDots(e).map((q) => q.id).join(' ');
  assert.equal(id(ed(null, [])), 'pen:l pen:r pen:b pen:f'); assert.equal(id(ed(0, [{ kind: 'area', opt: { x: 0, z: 0, w: 100, l: 100 } }])), 'box:l box:r box:b box:f');
  assert.equal(id(ed(0, [{ kind: 'area', opt: { slant: 30 } }])), ''); assert.equal(id(ed(0, [{ kind: 'drinker', at: 'left' }])), ''); assert.equal(id(ed(0, [{ kind: 'feeder', at: 'left', opt: { type: 'dry' } }])), 'len:b len:f');
  assert.equal(id(ed(0, [{ kind: 'wall', opt: { w: 5, l: 200 } }])), 'box:b box:f', 'a wall is pulled at its ends'); assert.equal(id(ed(null, [], { card: { floor: true }, floor: { kind: 'part', at: 'back', d: 120 } })), 'slat:b'); assert.equal(id(ed(null, [], { tray: true })), '');
});
test('every dot says what it does, in one line that starts with Drag', () => {
  ['wall', 'walk', 'pens', 'deep', 'wide', 'pen', 'slat', 'size', 'pathw', 'pathend', 'pathbend'].forEach((k) => ['farm', 'room', 'pen'].forEach((at) => { const t = guide({ at, dot: k, rooms: 2, lanes: 2, parts: 2, pick: 'lane' }); assert.ok(t && t[0] === 'drag' && /^Drag the (dot|ring|\+|wall) /.test(t[1]) && t[1].length <= 72, k + ' ' + t); }));
  assert.deepEqual(guide({ at: 'farm', rooms: 2, pick: 'path' })[1], 'Drag a dot to move that end of the path', 'a short path has no dot to bend it');
  assert.equal(guide({ at: 'room', lanes: 1, pick: 'devpens', ends: true, dev: 'camera' })[1], 'Drag the dots to the pens it watches'); assert.match(guide({ at: 'room', lanes: 2, pick: 'devpens' })[1], /to other pens/);
});
const farm = () => {
  const P = new Function('Component', src('flow.net.js') + '\n' + src('flow.paths.js') + '\nreturn Component;')(class {}), c = new P();
  const d = E.emptyDoc(), r = E.applyOps(d, TY.concat([{ op: 'add_room', id: 'a', name: 'A', at: { x: 0, z: 0 } }, { op: 'add_lane', room: 'a', runs: [{ type: 'fw', n: 4 }] }, { op: 'add_room', id: 'b', name: 'B', at: { x: 0, z: -3000 } }, { op: 'add_lane', room: 'b', runs: [{ type: 'fw', n: 4 }] }]), { mutate: true }); assert.deepEqual(r.problems, []);
  Object.assign(c, { E, M: () => d, roomById: (id) => d.rooms.find((x) => x.id === id), op: (o) => E.applyOps(d, [].concat(o), { mutate: true }), fp: (q) => { const g = E.roomGeom(q, E.typesMap(d)); return { x0: q.at.x / 100, z0: q.at.z / 100, x1: (q.at.x + g.fw) / 100, z1: (q.at.z + g.fl) / 100 }; } });
  return { c, d, site: (id) => E.doorSites(d).find((s) => s.room === id) };
};
test('a drawn path goes along with the door it ends at when the room is moved, and stays square', () => {
  for (const by of [[1500, 0], [-2500, 300], [0, -900]]) {
    const { c, d, site } = farm(), a = site('a'), b = site('b'), mz = Math.round(b.z + 300), pts = [[Math.round(a.x), Math.round(a.z) + 5], [Math.round(a.x), Math.round(a.z) + 300], [Math.round(a.x) + 1400, Math.round(a.z) + 300], [Math.round(a.x) + 1400, mz], [Math.round(b.x), mz], [Math.round(b.x), Math.round(b.z) + 5]];
    assert.deepEqual(E.applyOps(d, [{ op: 'add_path', id: 'p', pts }], { mutate: true }).problems, []); const was = E.doorSites(d);
    const q = d.rooms[1]; q.at = { x: q.at.x + by[0], z: q.at.z + by[1] }; c.pathsMoved(was);
    const n = site('b'), P = d.paths[0].pts, e = P[P.length - 1]; assert.ok(Math.hypot(e[0] - n.x, e[1] - n.z) < 30, by + ' the end is at the door: ' + e + ' / ' + [n.x, n.z]); assert.deepEqual(P[0], pts[0], 'the other end stays');
    P.slice(1).forEach((v, i) => assert.ok(Math.min(Math.abs(v[0] - P[i][0]), Math.abs(v[1] - P[i][1])) < 31, by + ' square: ' + JSON.stringify(P)));
  }
});
test('a path between two rooms that move together moves with them; one that was suggested is left to the suggestions', () => {
  const { c, d, site } = farm(), a = site('a'), b = site('b'), pts = [[Math.round(a.x), Math.round(a.z)], [Math.round(a.x) + 1400, Math.round(a.z)], [Math.round(a.x) + 1400, Math.round(b.z)], [Math.round(b.x), Math.round(b.z)]]; E.applyOps(d, [{ op: 'add_path', id: 'p', pts }], { mutate: true });
  const was = E.doorSites(d); d.rooms.forEach((q) => { q.at = { x: q.at.x + 700, z: q.at.z - 200 }; }); c.pathsMoved(was); assert.deepEqual(d.paths[0].pts, pts.map((q) => [q[0] + 700, q[1] - 200]));
  d.paths[0].auto = true; const w2 = E.doorSites(d), p0 = JSON.stringify(d.paths); d.rooms[0].at.x += 500; c.pathsMoved(w2); assert.equal(JSON.stringify(d.paths), p0);
});
test('a corridor made wider: the rooms on one side give way and keep their distances, the other side stays; a path in the open moves nobody', () => {
  const P = new Function('Component', src('flow.net.js') + '\n' + src('flow.paths.js') + '\nreturn Component;')(class {}), c = new P(), R = [['a', 0, 0], ['b', 1000, 0], ['c', 0, 1000], ['d', 1000, 1000], ['e', 0, 2100], ['far', 0, 6000]], w = 900, l = 800;
  const d = { rooms: R.map((q) => ({ id: q[0], at: { x: q[1], z: q[2] } })), paths: [{ id: 'p', w: 200, pts: [[0, 900], [1900, 900]] }, { id: 'o', w: 120, pts: [[0, 4000], [1900, 4000]] }] };
  Object.assign(c, { M: () => d, pathDoc: () => d.paths, fp: (q) => ({ x0: q.at.x / 100, z0: q.at.z / 100, x1: (q.at.x + w) / 100, z1: (q.at.z + l) / 100 }) });
  const at = (side, m, pulled) => { const h = c.pathHall(d.paths[0], side).to(m, pulled); return { ids: h.rooms.map((q) => q.id).sort().join(''), d: +h.d.toFixed(2), by: +h.by.toFixed(2) }; };
  assert.deepEqual(at(1, 3), { ids: 'cde', d: 1, by: 0.5 }, 'the room behind goes along, the far one stays'); assert.deepEqual(at(-1, 3), { ids: 'ab', d: -1, by: -0.5 });
  assert.deepEqual(at(1, 1.2, true), { ids: 'cde', d: -0.8, by: -0.4 }, 'its edge pulled in: they come in'); assert.deepEqual(at(1, 1.2), { ids: '', d: 0, by: 0 }, 'a smaller number: only the way'); assert.deepEqual(at(1, 2), { ids: '', d: 0, by: 0 });
  assert.equal(c.pathHall(d.paths[1], 1), null);
  d.paths[0].w = 100; assert.deepEqual(at(1, 1.8), { ids: '', d: 0, by: 0 }, 'a way that does not fill the corridor grows in it first'); assert.equal(at(1, 3).ids, 'cde');
});
test('an area made wider takes the inner wall along its side with it; a wall that stands free, or an area that is only moved, does not', () => {
  const C = class {}; new Function('Component', src('flow.ed.js').match(/  flEdWallsWith\(ed, parts, w, l, i\) \{[\s\S]*?\n  \},/)[0].replace(/^  flEdWallsWith\(ed, parts, w, l, i\) \{/, 'Component.prototype.go = function (ed, parts, w, l, i) {').replace(/,$/, ';'))(C);
  const c = new C(), area = (w, l, x, z) => ({ kind: 'area', uid: 1, opt: { w, l, x, z } }), wall = (w, l, x, z) => ({ kind: 'wall', uid: 2, opt: { w, l, x, z } }), go = (a, b, q) => c.go({ w: 600, l: 600, parts: [a, q] }, [b, q], 600, 600, 0)[1].opt;
  assert.deepEqual(go(area(200, 250, -200, -175), area(300, 250, -150, -175), wall(5, 250, -100, -175)), { w: 5, l: 250, x: 0, z: -175 });
  assert.deepEqual(go(area(200, 250, -200, -175), area(200, 300, -200, -150), wall(5, 250, -100, -175)), { w: 5, l: 300, x: -100, z: -150 }, 'longer: as long as the side');
  assert.deepEqual(go(area(200, 250, -200, -175), area(200, 300, -200, -150), wall(5, 120, -100, -240)), { w: 5, l: 120, x: -100, z: -240 }, 'a short piece keeps its length');
  assert.equal(go(area(200, 250, -200, -175), area(300, 250, -150, -175), wall(5, 250, 80, -175)).x, 80); assert.equal(go(area(200, 250, -200, -175), area(200, 250, -150, -175), wall(5, 250, -100, -175)).x, -100);
});
test('pens that stand along the wall stay there when deeper pens join their lane', () => {
  const us = (aisle, size) => { const d = barn(...[size && { op: 'set_room_size', room: 'b', w: 1000, l: 3000 }, { op: 'place_lane', room: 'b' }, { op: 'add_pen_type', id: 'deep', name: 'Group pen', uses: ['Gestation'], per: 12, w: 500, l: 600 }, { op: 'add_run', room: 'b', lane: 0, type: 'fw', n: 4 }].filter(Boolean)); if (aisle) d.rooms[0].aisle = aisle;
    const u = () => { const p = E.derive(d).room.b.pens.find((x) => x.code === 'A1'); return p.u - p.su / 2; }, a = u(), r = E.applyOps(d, [{ op: 'add_run', room: 'b', lane: 0, type: 'deep', n: 2 }], { mutate: true }); assert.deepEqual(r.problems, []); return [a, u()]; };
  const mine = { left: 120, right: 120, front: 190, back: 90, wall: 120 }, own = Object.assign({ auto: { left: 120, right: 120, front: 190, back: 90 } }, mine);
  const s = us(own, true); assert.equal(s[1], s[0], 'nobody asked for the strip along the wall: the pens do not leave it');
  const t = us(mine, true); assert.ok(t[1] > t[0] + 200, 'a walkway somebody made behind the pens: they line up at the front, along the troughs');
});
test('a pen number steps aside along its own pen only', () => {
  const P = new Function('Component', 'const X = {' + src('flow.ui.js').match(/  flPenAside\(L\) \{[\s\S]*?\n  \},/)[0] + '}; return X;')(class {}), c = Object.assign({ camera: 1, Y: { YF: 0 }, flRm: () => ({ id: 'r' }), wpos: (rm, x, y, z) => ({ x, z, clone() { return this; } }), flS: (p) => ({ x: p.x * 40, y: p.z * 40 }) }, P);
  const pen = { x: 3, z: 5, sx: 2.6, sz: 1.7, front: [1, 0] }, q = c.flPenAside({ roomId: 'r', pen }); assert.ok(q.length > 10); q.forEach((d) => { assert.ok(Math.abs(d[0]) < 2.6 * 20 && Math.abs(d[1]) < 1.7 * 20, d.join()); });
  assert.equal(c.flPenAside({ roomId: 'other', pen }), null);
});
