// round 34, second pass, the farm: a path keeps off a room that comes to stand on it, a zone that grows moves the zone beside it over
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../layout.engine.js';
const { farmOff } = new Function(readFileSync(new URL('../flow.net.js', import.meta.url), 'utf8') + '\nreturn { farmOff };')();
const P = (x, z) => ({ x, z }), B = (x0, z0, x1, z1) => ({ x0, x1, z0, z1 });
const cuts = (L, R) => L.slice(1).some((b, i) => { const a = L[i]; for (let k = 0; k <= 200; k++) { const x = a.x + (b.x - a.x) * k / 200, z = a.z + (b.z - a.z) * k / 200; if (R.some((r) => x > r.x0 + 0.06 && x < r.x1 - 0.06 && z > r.z0 + 0.06 && z < r.z1 - 0.06)) return true; } return false; });

// ----- 5: farmOff
test('a path beside a room that grows over it goes round it, and its ends stay', () => {
  const R = [B(-10, 0, 10, 20)], L = [P(8, -5), P(8, 30)], g = farmOff(L, null, null, 1.2, R); assert.ok(!cuts(g, R)); assert.deepEqual([g[0], g[g.length - 1]], [L[0], L[1]]); assert.ok(g.every((p) => p.x >= 8), 'round the near side');
});
test('one that runs through no room is left alone, also when it runs through one nobody touched', () => {
  assert.equal(farmOff([P(12, -5), P(12, 30)], null, null, 1.2, [B(-10, 0, 10, 20)]), null); assert.equal(farmOff([P(8, -5), P(8, 30)], null, null, 1.2, [B(-10, 0, 10, 20), B(30, 0, 40, 20)], [B(30, 0, 40, 20)]), null);
});
test('bends the room now stands on go, and it does not run on and back again', () => {
  const R = [B(0, 0, 20, 20)], g = farmOff([P(5, 30), P(5, 10), P(-9, 10)], null, null, 1.2, R); assert.ok(!cuts(g, R)); assert.deepEqual([g[0], g[g.length - 1]], [P(5, 30), P(-9, 10)]);
  const h = farmOff([P(15, 30), P(15, -3), P(-9, -3)], null, null, 1.2, R); assert.ok(!cuts(h, R)); h.slice(2).forEach((c, i) => { const a = h[i], b = h[i + 1]; assert.ok((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z) > -0.01, 'no way back along itself: ' + JSON.stringify(h)); });
});
test('an end that is under the room comes out by the nearest wall', () => {
  const R = [B(0, 0, 20, 20)], g = farmOff([P(18, 10), P(18, 40)], null, null, 1.2, R); assert.ok(!cuts(g, R)); assert.deepEqual(g[0], { x: 20.8, z: 10 }); assert.deepEqual(g[g.length - 1], P(18, 40));
});
test('it still goes straight out of a door', () => {
  const R = [B(0, 0, 20, 20), B(0, 23, 20, 40)], g = farmOff([P(10, 20.05), P(10, 50)], { nx: 0, nz: 1 }, null, 1.2, R); assert.ok(!cuts(g, R)); assert.ok(Math.abs(g[1].x - 10) < 0.01 && g[1].z > 20.5 && g[1].z < 23, JSON.stringify(g));
});

// ----- 8: the zone beside one that grows
const pen = { id: 'gp', name: 'Group pen', uses: ['Nursery'], perPen: { Nursery: 10 }, w: 300, l: 240 };
const farm = (more) => E.applyOps(Object.assign(E.emptyDoc(), { types: [pen] }), [{ op: 'add_zone', id: 'z1', name: 'Zone 1' }, { op: 'add_zone', id: 'z2', name: 'Zone 2' },
  { op: 'add_room', id: 'a', name: 'A', zone: 'z1', at: { x: 0, z: 0 } }, { op: 'add_room', id: 'b', name: 'B', zone: 'z2', at: { x: 1700, z: 0 } }, { op: 'add_room', id: 'c', name: 'C', zone: 'z2', at: { x: 3000, z: 0 } }].concat(more || []));
const hull = (d, id) => E.derive(d).zones.find((z) => z.id === id).hull, over = (p, q) => p.x0 < q.x1 && p.x1 > q.x0 && p.z0 < q.z1 && p.z1 > q.z0;
test('a zone that grows with its room moves the zone beside it over, whole, and says so', () => {
  const f = farm(); assert.deepEqual(f.problems, []); const d0 = f.doc; assert.ok(!over(hull(d0, 'z1'), hull(d0, 'z2')), 'apart at the start'); const gap = d0.rooms[2].at.x - d0.rooms[1].at.x;
  const lane = (l) => ({ op: 'set_room_size', room: 'a', w: l, l: 2400, clear: true, push: true }), w0 = hull(d0, 'z1').x1 - hull(d0, 'z1').x0 - 600;
  const g = E.applyOps(d0, [lane(w0 + 400)]); assert.deepEqual(g.problems, []); assert.ok(!over(hull(g.doc, 'z1'), hull(g.doc, 'z2')), 'still apart'); assert.ok(g.doc.rooms[1].at.x > 1700); assert.equal(g.doc.rooms[2].at.x - g.doc.rooms[1].at.x, gap, 'its rooms keep their places to each other'); assert.ok(g.changes.includes('Zone 2 moved over to make room'), JSON.stringify(g.changes));
  const g2 = E.applyOps(g.doc, [lane(w0 + 1200)]); assert.ok(!over(hull(g2.doc, 'z1'), hull(g2.doc, 'z2')) && g2.doc.rooms[1].at.x > g.doc.rooms[1].at.x);
});
test('the zone comes back when the room gets smaller again, and a room that grows on keeps it off', () => {
  const lane = { op: 'add_lane', room: 'a', runs: [{ type: 'gp', n: 6 }], push: true }, f = farm([Object.assign({}, lane, { push: false }), Object.assign({}, lane, { push: false })]), d0 = f.doc, x0 = d0.rooms[1].at.x; assert.deepEqual(f.problems, []); assert.ok(!over(hull(d0, 'z1'), hull(d0, 'z2')));
  const g = [0, 1, 2].reduce((l) => l.concat(E.applyOps(l[l.length - 1].doc, [lane])), [f]); g.forEach((q, i) => { assert.deepEqual(q.problems, []); assert.ok(!over(hull(q.doc, 'z1'), hull(q.doc, 'z2')), i + ' lanes more'); }); assert.ok(g[3].doc.rooms[1].at.x > x0 + 300);
  const back = [0, 1, 2].reduce((l) => l.concat(E.applyOps(l[l.length - 1].doc, [{ op: 'remove_lane', room: 'a', lane: 2, push: true }])), [g[3]]); back.forEach((q, i) => { assert.deepEqual(q.problems, []); assert.ok(!over(hull(q.doc, 'z1'), hull(q.doc, 'z2')), i + ' lanes less'); }); assert.equal(back[3].doc.rooms[1].at.x, x0); assert.equal(back[3].doc.rooms[2].at.x, d0.rooms[2].at.x);
});
test('so does a zone that has a size of its own, or one with nothing in it', () => {
  const f = farm([{ op: 'set_zone_edge', zone: 'z2', side: 'x1', at: 6000 }]); assert.deepEqual(f.problems, []); const h = hull(f.doc, 'z2');
  const g = E.applyOps(f.doc, [{ op: 'set_room_size', room: 'a', w: 1500, l: 2400, clear: true, push: true }]), k = hull(g.doc, 'z2'); assert.deepEqual(g.problems, []); assert.ok(!over(hull(g.doc, 'z1'), k)); assert.equal(k.x1 - k.x0, h.x1 - h.x0); assert.ok(k.x0 > h.x0);
});
test('zones that lie clear of it stay, and one that lay over it before is left as it was', () => {
  const f = farm(), g = E.applyOps(f.doc, [{ op: 'set_room_size', room: 'a', w: 960, l: 2400, clear: true, push: true }]); assert.equal(g.doc.rooms[1].at.x, 1700); assert.ok(!g.changes.some((c) => /moved over/.test(c)));
  const s = JSON.parse(JSON.stringify(f.doc)); s.rooms[1].at.x = 1300; assert.ok(over(hull(s, 'z1'), hull(s, 'z2'))); const t = E.applyOps(s, [{ op: 'set_room_size', room: 'a', w: 1000, l: 2400, clear: true, push: true }]); assert.equal(t.doc.rooms[1].at.x, 1300);
});

// ----- 35: what is in the way of a section or a zone that is dragged
test('a section whose zone would come over another zone: that zone is named, while it is dragged and when it lands somewhere else', () => {
  const f = E.applyOps(E.emptyDoc(), [{ op: 'add_zone', id: 'z1', name: 'Zone 1' }, { op: 'add_zone', id: 'z2', name: 'Zone 2' }, { op: 'add_section', id: 's1', name: 'Left', zone: 'z1' }, { op: 'add_section', id: 's2', name: 'Right', zone: 'z1' },
    { op: 'add_room', id: 'a', name: 'A', section: 's1', at: { x: 0, z: 0 } }, { op: 'add_room', id: 'b', name: 'B', section: 's2', at: { x: 2000, z: 0 } }, { op: 'add_room', id: 'c', name: 'C', zone: 'z2', at: { x: 0, z: -3600 } }]); assert.deepEqual(f.problems, []);
  assert.equal(E.groupHit(f.doc, 'sec', 's2', 500, 0, ''), ''); assert.equal(E.groupHit(f.doc, 'sec', 's2', 0, -1500, ''), 'Zone 2', 'on free grass, but the ground of its zone comes over the other one'); assert.equal(E.groupHit(f.doc, 'sec', 's2', -1000, 0, ''), 'Left');
  assert.equal(E.groupHit(f.doc, 'zone', 'z2', 0, 1500, ''), 'Zone 1'); assert.equal(E.groupHit(f.doc, 'zone', 'z2', 0, -1500, ''), '');
  const g = E.applyOps(f.doc, [{ op: 'move_section', section: 's2', dx: 0, dz: -1500 }]); assert.ok(g.changes.some((c) => /^Right landed .* m from where you dropped it, to stay clear of Zone 2$/.test(c)), JSON.stringify(g.changes));
  const h = E.applyOps(f.doc, [{ op: 'move_section', section: 's2', dx: 500, dz: 0 }]); assert.ok(!h.changes.some((c) => /landed/.test(c))); assert.equal(h.doc.rooms[1].at.x, 2500);
});

// ----- 9: a slanted path over the edge of a section
test('the piece of a path on the higher ground runs on until its whole width is past the edge; one that crosses it square is cut there', () => {
  const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), C = new Function('Component', src('flow.net.js') + '\n' + src('flow.paths.js') + '\nreturn Component;')(class {}), c = new C();
  c.Y = { YZ: 0.37, YS: 0.67 }; c.M = () => ({ zones: [{ id: 'z' }], sections: [{ id: 's' }] }); c.rectOf = (k) => (k === 'sec' ? { x0: -20, x1: 20, z0: -20, z1: 0 } : { x0: -40, x1: 40, z0: -40, z1: 40 });
  const up = (g) => g.legs.filter((l) => l.y > 0.6), on = (l, x, z) => { const u = Math.cos(l.ry) * (x - l.x) - Math.sin(l.ry) * (z - l.z), v = Math.sin(l.ry) * (x - l.x) + Math.cos(l.ry) * (z - l.z); return Math.abs(u) <= l.len / 2 + 1e-6 && Math.abs(v) <= l.wd / 2 + 1e-6; };
  for (const [a, b] of [[P(-6, -6), P(6, 6)], [P(6, 6), P(-6, -6)], [P(5, -3), P(-5, 3)]]) {
    const g = c.pathPieces([a, b], 1.2, []), L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
    for (let k = 0; k <= 100; k++) for (const s of [-0.59, 0, 0.59]) { const x = a.x + (b.x - a.x) * k / 100 + nx * s, z = a.z + (b.z - a.z) * k / 100 + nz * s; if (z < -0.001) assert.ok(up(g).some((l) => on(l, x, z)), 'on the section, at ' + [x, z]); assert.ok(g.legs.some((l) => on(l, x, z)), 'no gap at ' + [x, z]); }
  }
  const q = up(c.pathPieces([P(0, -5), P(0, 5)], 1.2, []))[0]; assert.ok(Math.abs(q.len - 5) < 1e-6 && Math.abs(q.z + 2.5) < 1e-6);
});
