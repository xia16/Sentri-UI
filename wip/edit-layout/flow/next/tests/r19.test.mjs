// Round 19: what people who had never seen the editor tripped on
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../layout.engine.js';

const run = (d, ...ops) => { const r = E.applyOps(d, ops, { mutate: true }); assert.deepEqual(r.problems, []); return r; };
const farm = (w, l, sized) => { const d = E.emptyDoc(); run(d, { op: 'add_pen_type', id: 'boar', name: 'Boar pen', uses: ['Boars'], per: 1, w: 300, l: 350 }, { op: 'add_pen_type', id: 'fin', name: 'Finishing pen', uses: ['Finishing'], per: 14, w: 500, l: 600 });
  d.rooms = [Object.assign({ id: 'r', name: 'R', use: 'Boars', at: { x: 0, z: 0 }, base: { w: w, l: l }, lanes: [] }, sized ? { outline: [[0, 0], [w, 0], [w, l], [0, l]] } : {})]; return d; };
// where every pen stands on the farm, whatever it is called
const places = (d) => E.derive(d).room.r.pens.map((p) => { const g = E.roomGeom(d.rooms[0], E.typesMap(d)); return [Math.round(p.u), Math.round(p.v), Math.round(p.su), Math.round(p.sv)].join(); }).sort();

test('the main door goes round the room and no pen moves', () => {
  const d = farm(900, 2400, true); run(d, { op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 5 });
  const was = places(d); assert.equal(was.length, 5);
  for (const at of [['right', 600], ['right', 1100], ['right', 1300], ['right', 2000], ['back', 400], ['left', 2000], ['left', 1300], ['left', 1100], ['left', 300], ['front', 500]]) { run(d, { op: 'move_door', room: 'r', door: 0, wall: at[0], offset: at[1] }); assert.deepEqual(places(d), was, 'door at ' + at.join(' ')); }
});
test('a room that grows does not turn its numbers round because of a door in its side wall', () => {
  const d = farm(900, 2400); run(d, { op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 5 }, { op: 'move_door', room: 'r', door: 'main', wall: 'right', offset: 1300 });
  const first = () => E.derive(d).room.r.pens.find((p) => p.code === 'A1').v, a = first(); run(d, { op: 'set_run', room: 'r', lane: 'A', run: 0, n: 14 }); assert.ok(E.roomGeom(d.rooms[0], E.typesMap(d)).dL > 2700); const far = d.rooms[0].doors[0].far, g = E.roomGeom(d.rooms[0], E.typesMap(d)); assert.equal(g.vflip, far); assert.equal(far, a > 1200 ? true : false);
});
test('sharing out the walkways again gives the same walkways', () => {
  const d = farm(1400, 6000, true); run(d, { op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'fin', n: 12 }, { op: 'fit_walkways', room: 'r' }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'fill_lane', room: 'r', lane: 1, like: 'A' }, { op: 'fit_walkways', room: 'r' });
  const at = () => E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.map((l) => [Math.round(l.x0), Math.round(l.x1)].join()).join(' '), was = at(); assert.equal(was, '0,600 800,1400');
  for (let i = 0; i < 3; i++) { run(d, { op: 'fit_walkways', room: 'r' }); assert.equal(at(), was); }
});

test('a room given a new size keeps the wall it shares with the next room', () => {
  const d = farm(600, 900, true), box = (i) => { const r = d.rooms[i], g = E.roomGeom(r, E.typesMap(d)); return { x0: r.at.x, x1: r.at.x + g.fw, z0: r.at.z, z1: r.at.z + g.fl }; };
  run(d, { op: 'copy_room', room: 'r', times: 2, side: 'east', gap: 0 });
  const end = box(2).x0, was = box(0); assert.equal(Math.round(was.x1), Math.round(box(1).x0));
  run(d, { op: 'set_room_size', room: 'r', w: 400, l: 900, clear: true, push: true }); assert.equal(Math.round(box(0).x1), Math.round(box(1).x0), 'smaller: no gap'); assert.equal(Math.round(box(0).z1), Math.round(was.z1));
  run(d, { op: 'set_room_size', room: 'r', w: 800, l: 900, clear: true, push: true }); assert.equal(Math.round(box(0).x1), Math.round(box(1).x0), 'wider: grows the free way'); assert.equal(box(2).x0, end, 'and no room moves over for it');
});

test('a lane moved by hand moves alone, and stays where it was put when its pens change', () => {
  const d = farm(1400, 3000, true); run(d, { op: 'place_lane', room: 'r' }, { op: 'add_run', room: 'r', lane: 'A', type: 'boar', n: 4 }, { op: 'place_lane', room: 'r', beside: 'A', side: 'right' }, { op: 'add_run', room: 'r', lane: 'B', type: 'boar', n: 4 }, { op: 'fit_walkways', room: 'r' });
  const at = () => E.roomGeom(d.rooms[0], E.typesMap(d)).lanes.map((l) => Math.round(l.x0)), a = at(), w = 350, right = 1400 - a[1] - w;
  run(d, { op: 'move_lane', room: 'r', lane: 'B', by: right > 0 ? right : -100 }); const b = at(); assert.equal(b[0], a[0], 'A stands still'); assert.notEqual(b[1], a[1]);
  run(d, { op: 'set_run', room: 'r', lane: 'B', run: 0, n: 5 }, { op: 'fit_walkways', room: 'r' }); assert.deepEqual(at(), b);
});
test('pens that do not fit stand out past the wall: the room itself stays where it is, whichever way it faces', () => {
  ['south', 'north', 'east', 'west'].forEach((face) => {
    const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
    run([{ op: 'add_pen_type', id: 'p', name: 'P', uses: ['Finishing'], perPen: { Finishing: 10 }, w: 300, l: 500 }, { op: 'add_room', name: 'R', at: { x: 0, z: 0 }, door: { wall: face }, lanes: [{ runs: [{ type: 'p', n: 6 }] }] }]);
    const r = doc.rooms[0]; run({ op: 'set_room_size', room: r.id, w: 1200, l: 2400 });
    const corner = () => { const g = E.roomGeom(r, Object.fromEntries(doc.types.map((t) => [t.id, t]))); return [E.worldAt(r, g, 0, 0), E.worldAt(r, g, 1200, 2400)].map((q) => [Math.round(q.x), Math.round(q.z)]); }, was = JSON.stringify(corner());
    run({ op: 'set_run', room: r.id, lane: 0, run: 0, n: 12 }); assert.equal(JSON.stringify(corner()), was, face + ': too many pens'); run({ op: 'set_run', room: r.id, lane: 0, run: 0, n: 6 }); assert.equal(JSON.stringify(corner()), was, face + ': and back'); run({ op: 'set_pen_size', room: r.id, lane: 0, run: 0, w: 700, l: 500 }); assert.equal(JSON.stringify(corner()), was, face + ': wider pens');
  });
});
test('an empty lane in a small room with a set size does not make the room longer than its walls', () => {
  const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  run({ op: 'add_room', name: 'Sick room', at: { x: 0, z: 0 } }); const r = doc.rooms[0]; run([{ op: 'set_room_size', room: r.id, w: 600, l: 800 }, { op: 'place_lane', room: r.id }]);
  const g = E.roomGeom(r, {}); assert.deepEqual([g.W, g.L], [600, 800]); assert.equal(g.lanes.length, 1);
});

test('a room that gets smaller again lets the rooms it moved over come back, and a lane keeps its place when its pens are taken out', () => {
  const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops).map((o) => Object.assign({ push: true }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  const at = () => doc.rooms.map((r) => r.at.x), size = () => { const g = E.roomGeom(doc.rooms[0], Object.fromEntries(doc.types.map((t) => [t.id, t]))); return [g.W, g.L]; };
  run([{ op: 'add_pen_type', id: 'p', name: 'P', uses: ['Finishing'], perPen: { Finishing: 10 }, w: 150, l: 250 }, { op: 'add_room', name: 'A', at: { x: 0, z: 0 }, aisle: { wall: 0, left: 0, right: 0, front: 0, back: 0 }, lanes: [{ runs: [{ type: 'p', n: 6 }] }, { gap: 100, runs: [{ type: 'p', n: 6 }] }] }, { op: 'add_room', name: 'B', at: { x: 660, z: 0 }, lanes: [{ runs: [{ type: 'p', n: 6 }] }] }]);
  const id = doc.rooms[0].id, was = at(), s0 = size(), pen = (l) => ({ op: 'set_pen_size', room: id, lane: 0, run: 0, w: 150, l: l });
  run({ op: 'remove_run', room: id, lane: 0, run: 0 }); assert.deepEqual(size(), s0, 'the walls stay when the pens go');
  run({ op: 'add_run', room: id, lane: 0, type: 'p', n: 4 }); assert.ok(!doc.rooms[0].lanes[0].kept);
  run(pen(400)); assert.equal(at()[1], was[1] + 150); run(pen(500)); assert.equal(at()[1], was[1] + 250); run(pen(300)); assert.equal(at()[1], was[1] + 50); run(pen(250)); assert.deepEqual(at(), was, 'back where it stood');
  // (not a room that was moved by hand since)
  run(pen(500)); run({ op: 'move_room', room: doc.rooms[1].id, at: { x: 1200, z: 0 } }); run(pen(250)); assert.equal(at()[1], 1200);
});


test('a room that changes size keeps the wall it shares with another room or that is in line with one, whichever way it faces', () => {
  const P = { op: 'add_pen_type', id: 'p', name: 'P', uses: ['Finishing'], perPen: { Finishing: 10 }, w: 300, l: 500 }, lane = { runs: [{ type: 'p', n: 6 }] };
  const mk = () => { const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops).map((o) => Object.assign({ push: true }, o)), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
    const box = (n) => { const r = doc.rooms.find((x) => x.name === n), g = E.roomGeom(r, Object.fromEntries(doc.types.map((t) => [t.id, t]))), q = [[0, 0], [g.W, 0], [g.W, g.L], [0, g.L]].map((c) => E.worldAt(r, g, c[0], c[1])); return { x0: Math.round(Math.min(...q.map((c) => c.x))), x1: Math.round(Math.max(...q.map((c) => c.x))), z0: Math.round(Math.min(...q.map((c) => c.z))), z1: Math.round(Math.max(...q.map((c) => c.z))) }; }; const put = (n, x0, z0) => { const r = doc.rooms.find((x) => x.name === n), b = box(n); r.at.x += x0 - b.x0; r.at.z += z0 - b.z0; }; run(P); return { doc, run, box, put, id: (n) => doc.rooms.find((x) => x.name === n).id }; };
  ['south', 'north'].forEach((face) => {
    // a finished room at its left: the new one grows away from it
    let m = mk(); m.run([{ op: 'add_room', name: 'A', at: { x: 0, z: 0 }, lanes: [lane] }]); const a = m.box('A');
    m.run({ op: 'add_room', name: 'B', at: { x: a.x1, z: 0 }, door: { wall: face }, lanes: [lane] }); m.put('B', a.x1 + 50, a.z0); let b = m.box('B'); // (each has its own wall, 25 cm)
    const res = m.run([{ op: 'place_lane', room: m.id('B'), beside: 0, side: 'right', gap: 100 }, { op: 'add_run', room: m.id('B'), lane: 1, type: 'p', n: 6 }]); assert.deepEqual(m.box('A'), a, face + ': A stays'); assert.equal(m.box('B').x0, a.x1 + 50, face + ': B holds the shared wall'); assert.ok(m.box('B').x1 > b.x1);
    if (face === 'north') assert.ok(res.slid && res.slid.x > 0, 'and says how far it was moved'); else assert.equal(res.slid, null);
    // across a corridor, flush at the left end: it stays flush
    m = mk(); m.run([{ op: 'add_room', name: 'A', at: { x: 0, z: 0 }, lanes: [lane] }]); const c = m.box('A'); m.run({ op: 'add_room', name: 'C', at: { x: 0, z: c.z1 + 200 }, door: { wall: face }, lanes: [lane, lane] }); m.put('C', c.x0, c.z1 + 200); b = m.box('C'); assert.equal(b.x0, c.x0);
    m.run({ op: 'remove_lane', room: m.id('C'), lane: 1 }); assert.equal(m.box('C').x0, c.x0, face + ': flush after a lane went'); assert.ok(m.box('C').x1 < b.x1);
    m.run({ op: 'set_room_size', room: m.id('C'), w: 2000, l: 1500, clear: true }); assert.equal(m.box('C').x0, c.x0, face + ': flush after a size was typed');
    assert.equal(face === 'north' ? m.box('C').z0 : m.box('C').z1, face === 'north' ? b.z0 : b.z1, face + ': the door wall stays');
  });
});
test('an empty room is as large as it was drawn, a lane put in it does not make it longer, and pens fill what there is', () => {
  const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; }, size = () => { const g = E.roomGeom(doc.rooms[0], Object.fromEntries(doc.types.map((t) => [t.id, t]))); return [g.W, g.L]; };
  run([{ op: 'add_pen_type', id: 'p', name: 'P', uses: ['Nursery'], perPen: { Nursery: 10 }, w: 150, l: 240 }, { op: 'add_room', name: 'Office', at: { x: 0, z: 0 }, base: { w: 650, l: 1050 } }]); const id = doc.rooms[0].id;
  assert.deepEqual(size(), [650, 1050]); run({ op: 'place_lane', room: id }); assert.deepEqual(size(), [650, 1050]); run({ op: 'add_run', room: id, lane: 0, type: 'p', n: 5 }); assert.deepEqual(size(), [650, 1050]); run({ op: 'set_run', room: id, lane: 0, run: 0, n: 8 }); assert.ok(size()[1] > 1050);
  // the usual size when nothing was drawn
  run({ op: 'add_room', name: 'R', at: { x: 5000, z: 0 } }); const g = E.roomGeom(doc.rooms[1], {}); assert.deepEqual([g.W, g.L], [900, 2400]);
});
const pen = await (async () => {
  const fs = await import('node:fs'), path = await import('node:path'), { fileURLToPath } = await import('node:url'), DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), H = src('ActLayout3JS.dc.html');
  const KIT = (0, eval)(H.slice(H.indexOf('const PEN_KIT = (function () {'), H.indexOf('class Component extends DCLogic')) + ';PEN_KIT'); class C {} new Function('Component', 'PEN_KIT', src('flow.ed.js') + '\n' + src('flow.deco.js'))(C, KIT);
  return (id) => { const p = KIT.PRESETS.find((q) => q.id === id), c = Object.create(C.prototype), sp = KIT.mkSpec(id, 1).spec, e = { mode: 'edit', base: id, w: p.w, l: p.l, wallH: 100, parts: KIT.partsOfSpec(sp), uses: ['Gestation'], floor: { kind: 'part', at: 'back', d: 200 }, hist: [], fut: [], sel: null, auto: {}, per: 20 }; c.M = () => ({ types: [] }); c.FL = { ed: e }; c.flEdAfter = () => {}; c.flEdCardFor = () => {}; c.flEdMsg = (t) => { if (t !== 'The gate is behind the stalls now' && !/^The pen is [\d.]+ × [\d.]+ m now$/.test(t)) throw new Error(t); }; return [c, e]; }; /* (the gate stays at the front when the pen turns: round 37 says so when stalls come to stand there) */
})();
// (round 38: a drinker that came to the wall of the gate stepped aside there, so its place along the wall may be another one)
const shape = (e) => JSON.stringify([e.w, e.l, e.floor, e.parts.map((p) => [p.kind, p.at, p.pos == null || p.kind === 'drinker' ? null : Math.round(p.pos), p.n || 1, p.opt && Object.keys(p.opt).sort().map((k) => [k, p.opt[k]])]).map((x) => JSON.stringify(x)).sort()]);
test('a pen turned a quarter takes its whole inside along, and four turns bring it back', () => {
  for (const id of ['fpen', 'tpen', 'lpen', 'short', 'gstalls']) {
    const [c, e] = pen(id), was = shape(e), w = e.w, l = e.l; c.flEdTurnPen(); assert.deepEqual([e.w, e.l], [l, w], id); assert.equal(e.floor.at, 'right', id); c.flEdTurnPen(); c.flEdTurnPen(); c.flEdTurnPen(); assert.equal(shape(e), was, id);
  }
});
test('the stalls and the lying area of a turned pen do not stand on each other', () => {
  const [c, e] = pen('tpen');
  for (let k = 0; k < 4; k++) { const a = e.parts.find((p) => p.kind === 'area').opt, ar = { x0: a.x - a.w / 2, x1: a.x + a.w / 2, z0: a.z - a.l / 2, z1: a.z + a.l / 2 }; e.parts.filter((p) => p.kind === 'stalls').forEach((p) => c.flEdBankRects(p, e.w, e.l).forEach((b) => assert.ok(b.x0 >= ar.x1 - 12 || b.x1 <= ar.x0 + 12 || b.z0 >= ar.z1 - 12 || b.z1 <= ar.z0 + 12, 'turn ' + k + ' ' + JSON.stringify([ar, b])))); c.flEdTurnPen(); }
  // the button on the stalls' own card does the same
  const [c2, e2] = pen('tpen'), [c3, e3] = pen('tpen'); c2.flEdTurn(e2.parts.findIndex((p) => p.kind === 'stalls')); c3.flEdTurnPen(); assert.equal(shape(e2), shape(e3));
});
test('the pigs per pen of one group are changed without its size, and the other groups keep theirs', () => {
  const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  run([{ op: 'add_pen_type', id: 'g', name: 'Grow', uses: ['Finishing'], perPen: { Finishing: 14 }, w: 500, l: 600 }, { op: 'add_room', name: 'R', at: { x: 0, z: 0 }, lanes: [{ runs: [{ type: 'g', n: 4 }] }, { runs: [{ type: 'g', n: 4 }] }] }]);
  const R = doc.rooms[0], per = (k) => { const t = doc.types.find((x) => x.id === R.lanes[k].runs[0].type); return [t.perPen.Finishing, t.w, t.l]; };
  run({ op: 'set_pen_size', room: R.id, lane: 0, run: 0, w: 500, l: 600, per: 33 }); assert.deepEqual(per(0), [33, 500, 600]); assert.deepEqual(per(1), [14, 500, 600]);
  run({ op: 'set_pen_size', room: R.id, lane: 0, run: 0, w: 500, l: 600, per: 20 }); assert.deepEqual(per(0), [20, 500, 600]); assert.equal(doc.types.length, 2, 'one copy, changed');
  run({ op: 'set_pen_size', room: R.id, lane: 0, run: 0, w: 500, l: 600, per: 14 }); assert.equal(R.lanes[0].runs[0].type, 'g', 'the same again is the pen it came from');
});
test('a room in a row is turned and turned back: the row stands as it stood', () => {
  const doc = { version: 1, types: [], zones: [], sections: [], rooms: [] }, run = (ops) => { const r = E.applyOps(doc, [].concat(ops), { mutate: true }); assert.deepEqual(r.problems, []); return r; };
  run([{ op: 'add_pen_type', id: 'g', name: 'Grow', uses: ['Finishing'], perPen: { Finishing: 14 }, w: 250, l: 400 }].concat([0, 1, 2, 3, 4].map((k) => ({ op: 'add_room', name: 'R' + k, at: { x: k * 1200, z: 0 }, base: { w: 1200, l: 2000 }, lanes: [{ runs: [{ type: 'g', n: 6 }] }] }))));
  const at = () => doc.rooms.map((r) => [r.at.x, r.at.z]), a0 = at(), R = doc.rooms[2];
  run({ op: 'turn_room', room: R.id, by: 90 }); assert.notDeepEqual(at(), a0, 'the others make way');
  run({ op: 'turn_room', room: R.id, by: 90 }); assert.deepEqual(at(), a0, 'half round: back in the row');
  run({ op: 'turn_room', room: R.id, by: 90 }); run({ op: 'turn_room', room: R.id, by: 90 }); assert.deepEqual(at(), a0, 'all the way round');
});
