// Round 24: rooms in a row, changed at random: whatever is done to one of them, no room ends up standing on another
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const row = () => {
  const d = E.emptyDoc();
  const r = E.applyOps(d, [{ op: 'add_pen_type', id: 'fin', name: 'Finishing pen', uses: ['Finishing'], per: 12, w: 300, l: 400 }, { op: 'add_pen_type', id: 'nur', name: 'Weaner pen', uses: ['Nursery'], per: 20, w: 200, l: 250 }], { mutate: true });
  assert.deepEqual(r.problems, []);
  d.rooms = [{ id: 'r', name: 'R', use: 'Finishing', at: { x: 0, z: 0 }, base: { w: 650, l: 900 }, lanes: [] }];
  assert.deepEqual(E.applyOps(d, [{ op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'nur', n: 4 }, { op: 'copy_room', room: 'r', times: 4, side: 'east', gap: 0 }], { mutate: true }).problems, []);
  return d;
};
const box = (d, r) => { const g = E.roomGeom(r, E.typesMap(d)); return { x0: r.at.x, z0: r.at.z, x1: r.at.x + g.fw, z1: r.at.z + g.fl }; };
const over = (d) => { const f = d.rooms.map((r) => [r.name, box(d, r)]), out = []; f.forEach((a, i) => f.slice(i + 1).forEach((b) => { const x = Math.min(a[1].x1, b[1].x1) - Math.max(a[1].x0, b[1].x0), z = Math.min(a[1].z1, b[1].z1) - Math.max(a[1].z0, b[1].z0); if (x > 30 && z > 30) out.push(a[0] + ' on ' + b[0] + ' ' + x + ' x ' + z); })); return out; };

test('a room with a set size whose pens stand out past the wall: when it grows again, the next rooms make way', () => {
  const d = row(), id = d.rooms[1].id, go = (...ops) => { const r = E.applyOps(d, ops.map((o) => Object.assign({ room: id, push: true }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  go({ op: 'set_room_size', w: 650, l: 900, clear: true }); go({ op: 'add_run', lane: 'A', type: 'fin', n: 6 }); go({ op: 'place_lane', beside: 'A', side: 'right' }); go({ op: 'add_run', lane: 'B', type: 'fin', n: 4 });
  const next = d.rooms[2].at.x; assert.ok(E.roomGeom(d.rooms[1], E.typesMap(d)).W > 900, 'its pens stand out past the wall');
  const r = go({ op: 'set_room', base: { w: 650, l: 900 } }, { op: 'set_room_size', w: null });
  assert.ok(r.changes.some((c) => /moved over to make room/.test(c)), JSON.stringify(r.changes)); assert.deepEqual(over(d), []); assert.ok(d.rooms[2].at.x > next + 200);
});

test('no room ends up standing on another, whatever is done to one of them', () => {
  let seed = 0; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = (a) => a[Math.floor(rnd() * a.length)];
  const start = JSON.stringify(row());
  for (let s = 1; s <= 250; s++) {
    seed = s * 7919; let d = JSON.parse(start); const id = pick(d.rooms).id, log = [];
    for (let k = 0; k < 12; k++) {
      const r = d.rooms.find((x) => x.id === id), g = E.roomGeom(r, E.typesMap(d)), l = g.lanes.length ? pick(g.lanes) : null, lane = l ? l.name : 'A', run = l && l.runs.length ? Math.floor(rnd() * l.runs.length) : 0;
      const ops = pick([
        () => [{ op: 'set_run', lane, run, n: 1 + Math.floor(rnd() * 14) }], () => [{ op: 'place_lane', beside: lane, side: pick(['left', 'right']) }], () => [{ op: 'place_lane', end: pick(['far', 'door']) }], () => [{ op: 'remove_lane', lane }],
        () => [{ op: 'add_run', lane, type: pick(['fin', 'nur']), n: 1 + Math.floor(rnd() * 8) }], () => [{ op: 'set_walkway', lane, side: pick(['left', 'right', 'front', 'back']), to: pick([0, 80, 120, 300, 600]) }],
        () => [{ op: 'set_room_size', w: pick([600, 800, 1200]), l: pick([600, 900, 2000]), clear: true }], () => (r.outline ? [{ op: 'set_room', base: { w: 650, l: 900 } }, { op: 'set_room_size', w: null }] : [{ op: 'fit_walkways' }]), () => [{ op: 'fit_room' }],
        () => [{ op: 'turn_room', by: pick([90, 180, 270]) }], () => [{ op: 'set_room', aLeft: rnd() < 0.5 }], () => [{ op: 'set_pen_size', lane, run, w: pick([120, 200, 300]), l: pick([180, 250, 400]) }], () => [{ op: 'move_lane', lane, by: pick([-300, -100, 50, 200, 400]) }],
        () => [{ op: 'move_door', door: 'main', wall: pick(['front', 'right', 'back', 'left']), offset: Math.floor(rnd() * 600) }]])().map((o) => Object.assign({ room: id, push: true }, o));
      const was = JSON.stringify(d), res = E.applyOps(d, ops, { mutate: true });
      if (res.problems.length) { d = JSON.parse(was); continue; }
      log.push(ops); if (!d.rooms.find((x) => x.id === id).outline) assert.deepEqual(over(d), [], 'chain ' + s + ': ' + JSON.stringify(log));
    }
  }
});

test('a copy of a room in the middle of a row goes to the end of that row, and nothing else moves', () => {
  const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  run([{ op: 'add_pen_type', id: 'c', name: 'Crate', uses: ['Farrowing'], perPen: { Farrowing: 1 }, w: 180, l: 250 }].concat([1, 2, 3, 4].map((k) => ({ op: 'add_room', name: 'Farrowing ' + k, at: { x: k * 1000, z: 0 }, base: { w: 950, l: 2000 }, lanes: [{ runs: [{ type: 'c', n: 8 }] }] }))));
  run({ op: 'add_room', name: 'Nursery 1', at: { x: 0, z: 0 }, base: { w: 950, l: 2000 }, lanes: [{ runs: [{ type: 'c', n: 8 }] }] });
  const at = () => doc.rooms.slice(0, 5).map((r) => [r.at.x, r.at.z]), a0 = at();
  run({ op: 'copy_room', room: doc.rooms[1].id, times: 2, side: 'east', gap: 50, shove: true, end: true });
  assert.deepEqual(at(), a0); assert.deepEqual(doc.rooms.slice(5).map((r) => r.name), ['Farrowing 5', 'Farrowing 6']); assert.ok(doc.rooms[5].at.x > doc.rooms[3].at.x + 900 && doc.rooms[6].at.x > doc.rooms[5].at.x + 900); assert.equal(doc.rooms[5].at.z, 0);
});

test('the walls of a room with a set size stay where they are when its pens do not fit', () => {
  const d = row(), r = d.rooms[0], own = r.id;
  assert.deepEqual(E.applyOps(d, [{ op: 'set_room_size', room: own, w: 900, l: 1200 }], { mutate: true }).problems, []);
  const at = () => { const o = E.origin(r, E.typesMap(d)); return [Math.round(o.x), Math.round(o.z)]; }, was = at();
  [[{ op: 'set_run', room: own, lane: 'A', run: 0, n: 7, push: true }, { op: 'fit_walkways', room: own, soft: true }],
    [{ op: 'split_lane', room: own, lane: 'A', after: 2, gap: 150 }, { op: 'fit_walkways', room: own, soft: true }],
    [{ op: 'set_pen_size', room: own, lane: 'A', run: 0, w: 200, l: 500 }, { op: 'fit_walkways', room: own, soft: true }],
    [{ op: 'place_lane', room: own, end: 'door' }, { op: 'fit_walkways', room: own }]].forEach((ops) => { E.applyOps(d, ops, { mutate: true }); assert.deepEqual(at(), was, ops[0].op); });
});

test('an empty room gets its main door on another side and its walls stay', () => {
  [null, { w: 900, l: 600 }, { w: 900, l: 2400 }].forEach((size) => {
    const d = E.emptyDoc();
    assert.deepEqual(E.applyOps(d, [{ op: 'add_room', name: 'New', at: { x: 300, z: -200 }, ...(size ? { size } : { base: { w: 900, l: 600 } }) }], { mutate: true }).problems, []);
    const r = d.rooms[0], box = () => { const g = E.roomGeom(r, E.typesMap(d)); return [r.at.x, r.at.z, r.at.x + g.fw, r.at.z + g.fl]; }, was = box();
    [1, 2, 3, 0, 3, 1].forEach((to) => {
      assert.deepEqual(E.applyOps(d, [{ op: 'face_room', room: r.id, to }], { mutate: true }).problems, []);
      assert.deepEqual(box(), was, 'to ' + to);
      const s = E.doorSites(d, [r.id])[0], n = [[0, 1], [1, 0], [0, -1], [-1, 0]][to];
      assert.deepEqual([Math.round(s.nx) + 0, Math.round(s.nz) + 0], n, 'the door faces ' + to);
    });
  });
});
