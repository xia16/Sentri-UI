// round 38, zones: names that are taken, free names for what is made, and zones that never come to lie over each other when a room is copied or added
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const E = await import(new URL('../layout.engine.js', import.meta.url)), src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const T = [{ id: 'crate', name: 'Crate', w: 180, l: 240, uses: ['farrow'], perPen: { farrow: 1 } }];
const room = (id, name, x, z, sec, zone) => ({ id: id, name: name, section: sec || '', zone: zone || undefined, at: { x: x, z: z }, rot: 0, lanes: [{ runs: [{ type: 'crate', n: 5 }] }] });
const farm = (rooms, sections, zones) => ({ schema: 'layout/1', types: T, sections: sections || [], zones: zones || [], rooms: rooms });
const two = () => farm([room('a', 'Room 1', 0, 0, 's1'), room('b', 'Room 2', 1500, 0, 's1'), room('c', 'Room 1', 0, 4000, 's2'), room('d', 'Store', 3000, 0, '', 'z1'), room('e', 'Office', 9000, 9000)], [{ id: 's1', name: 'Gestation', zone: 'z1' }, { id: 's2', name: 'Farrowing', zone: 'z1' }], [{ id: 'z1', name: 'North' }, { id: 'z2', name: 'South', at: { x: 20000, z: 0 } }]);
const hull = (d, id) => E.derive(d).zones.find((z) => z.id === id).hull, over = (p, q) => Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > 0.05 && Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > 0.05;
test('a name that is taken in the same section, zone or farm is said, capitals do not count', () => {
  const d = two(), t = (...a) => E.nameTaken(d, ...a);
  assert.equal(t('room', 'b', 'room 1'), 'Room 1 is already in Gestation. Give this one another name'); assert.equal(t('room', 'b', 'Room 3'), ''); assert.equal(t('room', 'c', 'Room 2'), '', 'two sections may each have one');
  assert.equal(t('room', 'a', 'ROOM 1'), '', 'its own name'); assert.equal(t('room', 'd', 'Room 2'), 'Room 2 is already in Gestation. Give this one another name', 'a room in no section, against all of its zone'); assert.equal(t('room', 'b', 'store'), 'Store is already in North. Give this one another name');
  assert.equal(t('room', 'e', 'Room 1'), '', 'in no zone'); assert.equal(t('sec', 's2', ' gestation '), 'Gestation is already in North. Give this one another name'); assert.equal(t('zone', 'z2', 'NORTH'), 'North is already on the farm. Give this one another name');
});
test('rename refuses it and changes nothing; double names that were there stay', () => {
  const d = two(), was = JSON.stringify(d), r = E.applyOps(d, [{ op: 'rename', room: 'b', name: 'ROOM 1' }]); assert.match(r.problems[0], /Room 1 is already in Gestation/); assert.equal(r.doc.rooms[1].name, 'Room 2'); assert.equal(JSON.stringify(d), was);
  assert.match(E.applyOps(d, [{ op: 'rename', section: 's2', name: 'gestation' }]).problems[0], /already in North/); assert.match(E.applyOps(d, [{ op: 'rename', zone: 'z2', name: 'north' }]).problems[0], /already on the farm/);
  d.rooms[1].name = 'Room 1'; const k = E.applyOps(d, [{ op: 'rename', room: 'a', name: 'Dry sows' }]); assert.deepEqual(k.problems, []); assert.deepEqual(k.doc.rooms.slice(0, 2).map((x) => x.name), ['Dry sows', 'Room 1']);
});
test('a zone or section that is made by grouping gets a name nobody has', () => {
  const d = two(); d.zones[1].name = 'new zone'; const r = E.applyOps(d, [{ op: 'group', as: 'zone', sections: ['s2'] }]); assert.deepEqual(r.problems, []); assert.ok(r.doc.zones.some((z) => z.name === 'New zone 2'), r.doc.zones.map((z) => z.name).join());
  d.sections[0].name = 'New section'; const s = E.applyOps(d, [{ op: 'group', rooms: ['d', 'e'] }]); assert.deepEqual(s.problems, []); assert.ok(s.doc.sections.some((x) => x.name === 'New section 2'), s.doc.sections.map((x) => x.name).join());
});
// a zone with one room, and another zone close to it on that side
const beside = (x, z) => farm([room('a', 'A 1', 0, 0, '', 'z1'), room('n', 'B 1', x, z, '', 'z2')], [], [{ id: 'z1', name: 'One' }, { id: 'z2', name: 'Two' }]);
test('copies of a room move the zone next to it over, and nothing is remembered of it', () => {
  [['east', 2400, 0], ['south', 0, 2600]].forEach(([side, x, z]) => {
    const d = beside(x, z); assert.ok(!over(hull(d, 'z1'), hull(d, 'z2')), 'clear at first'); const r = E.applyOps(d, [{ op: 'copy_room', room: 'a', times: 3, side: side, gap: 150 }]); assert.deepEqual(r.problems, []);
    assert.equal(r.doc.rooms.length, 5); assert.ok(!over(hull(r.doc, 'z1'), hull(r.doc, 'z2')), side); assert.ok(r.doc.rooms.every((q) => !q.aside)); assert.ok(r.changes.some((c) => /Two moved over to make room/.test(c)), r.changes.join());
  });
});
test('a room added with push does the same, without push it stands where it was put', () => {
  const d = beside(2400, 0), add = (push) => E.applyOps(d, [Object.assign({ op: 'add_room', name: 'A 2', zone: 'z1', like: 'a', at: { x: 0, z: 3000 } }, push ? { push: true } : {})]); const q = add(true); assert.deepEqual(q.problems, []); assert.ok(!over(hull(q.doc, 'z1'), hull(q.doc, 'z2')));
});
test('the direction line of an empty zone speaks of its dots', () => {
  const t = new Function('Component', src('flow.guide.js') + '\nreturn guideText;')(class {}); assert.equal(t({ at: 'farm', rooms: 11, yard: true })[1], 'Drag a dot to change the size of the zone, its name to move it');
  assert.equal(t({ at: 'farm', rooms: 11, bare: 'sec' })[1], 'Drag the name to move the section'); assert.equal(t({ at: 'farm', rooms: 11, pick: 'section' })[1], 'Drag the name to move the section and its rooms');
});
test('a button comes near a four sided piece of ground, or does not', () => {
  const on = new Function('Component', src('flow.yard.js') + '\nreturn yardOnQuad;')(class {}), q = (x, y) => ({ l: x - 10, r: x + 10, t: y - 5, b: y + 5 }), g = [[0, 0], [100, 50], [60, 120], [-40, 70]];
  assert.ok(on(q(30, 60), g, 0), 'on it'); assert.ok(on(q(-5, 0), g, 0), 'on a corner'); assert.ok(!on(q(90, 0), g, 0), 'beside its slanting edge, inside its box'); assert.ok(on(q(90, 30), g, 6), 'too near'); assert.ok(on({ l: -500, r: 500, t: -500, b: 500 }, g, 0), 'all of it under it'); assert.ok(on(q(30, 60), g.slice().reverse(), 0), 'either way round');
});
test('rooms that change places, or go in beside another, on the sample farm: no zone comes to lie over another one', () => {
  const f = JSON.parse(readFileSync(new URL('sample_farm.json', import.meta.url), 'utf8')), d = f.doc || f, ids = d.rooms.map((r) => r.id).filter((id) => id !== 'q1'), Z = d.zones.map((z) => z.id); let n = 0, said = 0;
  ids.forEach((a) => ids.forEach((b) => { if (a !== b) [{ with: b }, { by: b }, { by: b, after: true }].forEach((o) => { const r = E.applyOps(d, [Object.assign({ op: 'seat_room', room: a }, o)]); if (r.problems.length) return; n++; assert.ok(!over(hull(r.doc, Z[0]), hull(r.doc, Z[1])), a + JSON.stringify(o)); if (r.changes.some((c) => /^Isolation Zone moved over to make room$/.test(c))) said++; }); }));
  assert.ok(n > 100 && said >= 8, n + ' ' + said); const r = E.applyOps(d, [{ op: 'seat_room', room: 'fr1', with: 'g3' }]); assert.deepEqual(r.problems, []); assert.ok(r.doc.rooms.every((q) => !q.aside));
});
test('a room that comes from another zone and goes in between two: the zone beside its new one moves over, measured from the ground it had without the room', () => {
  const d = farm([room('a', 'A 1', 3711, 100, '', 'z1'), room('b', 'A 2', 4674, 100, '', 'z1'), room('c', 'B 1', 0, 3785, '', 'z2'), room('e', 'B 2', 826, 3785, '', 'z2'), room('f', 'B 3', 1918, 3785, '', 'z2'), room('g', 'C 1', 3527, 3445, '', 'z3')], [], [{ id: 'z1', name: 'One' }, { id: 'z2', name: 'Two' }, { id: 'z3', name: 'Three' }]);
  assert.ok(!over(hull(d, 'z2'), hull(d, 'z3')), 'clear at first'); const r = E.applyOps(d, [{ op: 'seat_room', room: 'b', by: 'e' }]); assert.deepEqual(r.problems, []); assert.equal(r.doc.rooms[1].zone, 'z2'); assert.ok(hull(r.doc, 'z2').x1 > hull(d, 'z3').x0, 'it grew that far'); assert.ok(!over(hull(r.doc, 'z2'), hull(r.doc, 'z3'))); assert.ok(!over(hull(r.doc, 'z1'), hull(r.doc, 'z2')));
});
