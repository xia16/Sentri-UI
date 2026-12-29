// round 45: the pen editor, the names of pen types, and typed values
import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js'; import { begin, act } from '../../tools/fuzz.mjs';
const fl = (v) => ['click', ['fl', v, ''], false], k = (v) => ['click', ['k', v, ''], false], part = (v) => ['click', ['edpart', v, ''], false];
const go = async (H, l) => { for (const a of l) assert.ok(await act(H, a), JSON.stringify(a)); };
const line = (H) => { const m = /data-hint="1"[^>]*>([\s\S]*)/.exec(H.html()); return m ? m[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') : ''; };
const edit = async (H, r, lane) => { await go(H, [k('room:' + r), k('lane:' + (lane || 0))]); const c = H.controls().find((q) => /^ed:edit/.test(q.v)); await go(H, [fl(c.v)]); return H.P.FL.ed; };
const fresh = async (kind) => { const H = await begin('sample', {}); await go(H, [k('room:g1'), k('lane:0'), fl('pick:open'), fl('np:open'), fl('np:pick:' + kind)]); return H; };

test('a part held over a refused spot stays in the hand when one clicks there, and goes down with the next click', async () => {
  const H = await begin('sample', {}), ed = await edit(H, 'fr1'), n = ed.parts.length;
  await go(H, [fl('ed:addpart'), part('stalls'), ['map', { ed: [0.5, 0.5] }]]); assert.ok(H.P.FL.ed.drag, 'the stall is still in the hand'); assert.match(line(H), /Click another place: the stall would stand on the crate/); assert.equal(H.P.FL.ed.parts.length, n);
});
test('nothing is refused before anything was pointed at', async () => {
  for (const q of ['wall', 'stalls', 'feeder', 'drinker', 'gate']) { const H = await fresh('esf'); await go(H, [fl('ed:addpart'), part(q)]); assert.ok(H.P.FL.ed.drag); assert.doesNotMatch(line(H), /another place/, q); await go(H, [['map', { ed: [0.5, 0.5] }]]); }
});
const wide = (s) => s.replace(/[!-~]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)).replace(/ /g, '\u3000'), inp = (v, t) => ['type', ['fl-in', v, ''], t];
test('a name or a code that is taken is taken in the wide letters and digits of a Chinese keyboard too', async () => {
  const H = await begin('sample', {}), nm = (o) => H.E.applyOps(H.doc, [Object.assign({ op: 'rename' }, o)]).problems.join(), g2 = H.doc.rooms.find((r) => r.id === 'g2');
  for (const n of [wide('Gestation 1'), 'Gestation \uff11', 'GESTATION\u00a01', ' gestation  1 ']) assert.match(nm({ room: 'g2', name: n }), /Gestation 1 is already in Gestation/, n);
  assert.equal(nm({ room: 'g2', name: 'Gestation \uff12' }), '', 'its own name in other letters'); assert.match(nm({ room: 'fr2', name: wide('Room 1') }), /is already in Farrowing/, 'Room 1 on the map is Farrowing Room 1');
  assert.match(nm({ section: 's-far', name: wide('nursery') }), /Nursery is already/); assert.match(nm({ zone: H.doc.zones[1].id, name: wide(H.doc.zones[0].name) }), /is already/);
  // typed: the code of a device, and it is kept as it stands on the label
  await go(H, [k('room:g2')]); const cams = g2.devices.filter((x) => x.kind === 'camera').map((x) => x.id), code = (i) => (H.doc.rooms.find((r) => r.id === 'g2').devices.find((x) => x.id === cams[i]) || {}).code;
  await go(H, [k('device:' + cams[0]), inp('dvcode', 'CAM1'), k('device:' + cams[1]), inp('dvcode', wide('cam1'))]); assert.equal(code(0), 'CAM1'); assert.ok(!code(1), 'the second camera has ' + code(1)); await go(H, [inp('dvcode', wide('CAM2'))]); assert.equal(code(1), 'CAM2');
  // the name of a new pen type
  await go(H, [k('lane:0'), fl('pick:open'), fl('np:open'), fl('np:pick:gest'), inp('edname', wide('Gestation stall')), fl('ed:save')]); assert.ok(H.P.FL.ed, 'the editor is still open'); assert.equal(H.P.FL.ed.err, 'There is a pen type with that name');
});
test('the copies of a room whose number was typed wide go on from it', () => {
  const d = E.applyOps(E.emptyDoc(), ['Barn \uff13', 'Barn 1'].map((n, i) => ({ op: 'add_room', name: n, at: { x: i * 3000, z: 0 }, lanes: [], base: { w: 900, l: 2400 } }))).doc; assert.deepEqual(E.nextRoomNames(d, '', d.rooms[1], 2), ['Barn 4', 'Barn 5']);
});
test('two kinds of pens that read the same in the list say where they stand', async () => {
  const H = await begin('sample', {}), P = H.P, rows = () => P.flGroups()[0].items.map((p) => p.name + (p.inside ? ', ' + p.inside : '')), more = async (one) => { await edit(H, 'n2', 0); const ed = P.FL.ed; await go(H, [fl('ed:part:' + ed.parts.findIndex((p) => p.kind === 'drinker')), fl('ed:dn:1'), fl('ed:keep'), fl('ed:save')]); };
  await more(); assert.deepEqual(rows(), ['Nursery pen, lane A', 'Nursery pen, lane B']); await go(H, [fl('samego')]); assert.deepEqual(rows(), ['Nursery pen']);
});
const seen = (H) => { const q = JSON.parse(H.P.flEdState(H.P.FL.ed)); return JSON.stringify([q[0].map((p) => [p.uid, p.kind, p.at, p.pos == null ? 50 : p.pos, p.turn || 0, p.n || 1, Object.entries(p.opt || {}).filter((e) => e[1]).sort()]).sort((a, b) => a[0] - b[0]), q[1], q[2], q[7], q[9]]); };
test('four quarter turns give the pen back, every drinker at its place, in four steps', async () => {
  for (const kind of ['fpen', 'tpen', 'gstalls', 'lpen']) {
    const H = await fresh(kind), ed = H.P.FL.ed, s = [seen(H)], dr = () => ed.parts.filter((p) => p.kind === 'drinker').map((p) => (p.pos == null ? 50 : p.pos)).join(), d0 = dr();
    for (let i = 0; i < 4; i++) { await go(H, [fl('ed:quarter')]); s.push(seen(H)); } assert.equal(s[4], s[0], kind); assert.equal(ed.hist.length, 4); assert.notEqual(s[1], s[0]); if (kind === 'fpen') assert.equal(dr(), d0);
    for (let i = 3; i >= 0; i--) { await act(H, ['key', 'z', { metaKey: true }]); assert.equal(seen(H), s[i], kind + ', Undo ' + i); } for (let i = 1; i <= 2; i++) await act(H, ['key', 'z', { metaKey: true, shiftKey: true }]); assert.equal(seen(H), s[2]);
    // turned on after Undo and Redo it still knows where it began; after another change it begins anew
    await go(H, [fl('ed:quarter'), fl('ed:quarter')]); assert.equal(seen(H), s[0], kind + ' after Undo and Redo');
  }
});
test('a part turned once round stands where it stood', async () => {
  for (const [kind, what] of [['fpen', 'stalls'], ['tpen', 'stalls'], ['lpen', 'area'], ['crate', 'crate'], ['esf', 'feeder'], ['crate', 'lamp']]) {
    const H = await begin('sample', {}); await go(H, [k('room:g1'), k('lane:0'), fl('pick:open'), fl('np:open')]); H.P.flNpPick(kind, false); await H.tick(900); const ed = H.P.FL.ed, i = ed.parts.findIndex((p) => p.kind === what); if (i < 0) assert.fail(kind + ' has no ' + what); const u = ed.parts[i].uid, me = () => ed.parts.find((p) => p.uid === u), s = seen(H), way = () => { const p = me(), o = p.opt || {}; return [p.at, p.turn || 0, o.side || 'front', o.w, o.l].join(); }, a = way(); await go(H, [fl('ed:part:' + i)]);
    let n = 0; do { await go(H, [fl('ed:turn')]); n++; } while (n < 9 && way() !== a); assert.ok(n > 1 && n < 9, kind + ' ' + what + ' ' + n); assert.equal(seen(H), s, kind + ', ' + what + ' after ' + n + ' turns');
  }
});
test('a part put in or copied and taken out at once leaves the pen as it was, also when the pen had grown for it', async () => {
  const H = await fresh('custom'), ed = H.P.FL.ed; await go(H, [fl('ed:addpart'), part('stalls'), ['map', { ed: [0.7, 0.6] }]]); assert.equal(ed.parts.filter((p) => p.kind === 'stalls').length, 1); const s = seen(H), w = [ed.w, ed.l].join();
  await go(H, [fl('ed:copy')]); assert.notEqual([ed.w, ed.l].join(), w, 'the pen grew'); const s1 = seen(H); await go(H, [fl('ed:copy')]); const s2 = seen(H); assert.notEqual(s2, s1); await act(H, ['key', 'Delete']); assert.equal(seen(H), s1); const i = ed.parts.length - 1; await go(H, [fl('ed:part:' + i), fl('ed:remove')]); assert.equal(seen(H), s);
  await act(H, ['key', 'z', { metaKey: true }]); assert.equal(seen(H), s1, 'Undo gives the copy back');
});
test('a room turned all the way round stands where it stood', async () => {
  const H = await begin('file:next/farms/sketch.json', {}), r = H.doc.rooms.find((x) => /Sketch/.test(x.name)).id, at = () => { const x = H.doc.rooms.find((q) => q.id === r); return [x.at.x, x.at.z, x.rot || 0].join(); }, a = at(); await go(H, [k('room:' + r), fl('rsz:open')]);
  for (let i = 0; i < 4; i++) { const c = H.controls().find((q) => /^rmturn:/.test(q.v)); await go(H, [fl(c.v)]); if (!i) assert.notEqual(at(), a); } assert.equal(at(), a);
});
test('the first space in a narrow room of a set size leaves its walls where they are', async () => {
  const H = await begin('room:heldout:97,53', {}); await go(H, [['click', ['a', '', 'Add room'], false], ['drag', { at: [64.4, 27.2] }, { at: [-20.4, 12] }, null]]); const r = () => H.doc.rooms[2], b = () => JSON.stringify(H.E.wallBox(r(), H.E.roomGeom(r(), H.P.tmap()))), was = b(); await go(H, [fl('addspace')]); assert.equal(r().lanes.length, 1); assert.equal(b(), was);
});
const undo = ['key', 'z', { metaKey: true }], redo = ['key', 'z', { metaKey: true, shiftKey: true }];
test('after Undo of a change that joined two groups the group that was changed is picked', async () => {
  const H = await begin('sample', {}), pre = (id) => ['click', ['pre', id, ''], false], at = () => [H.P.FL.sel.run, H.P.flRoom().lanes[0].runs.map((u) => u.n).join('+')].join(' of '); await go(H, [k('room:q1'), k('lane:0'), fl('pick:open'), fl('pgrp:Sick pigs'), pre('sick'), fl('swap:1'), pre('group')]);
  assert.equal(at(), '0 of 7'); await act(H, undo); assert.equal(at(), '1 of 6+1'); await act(H, redo); assert.equal(at(), '0 of 7'); await act(H, undo); assert.equal(at(), '1 of 6+1');
});
test('a pen that gets its old size back is one of its neighbours again', async () => {
  for (const way of ['the editor', 'the card']) { const H = await begin('sample', {}), P = H.P, runs = () => P.flRoom().lanes[0].runs.map((u) => u.type + ' ' + u.n).join(), pen = ['map', { pen: 'A3', d: [0, 0] }], w = async (v) => { if (!H.controls().some((q) => q.v === 'edw')) await go(H, [fl('ed:exact')]); await go(H, [['type', ['fl-in', 'edw', ''], v], fl('ed:save')]); };
    await go(H, [k('room:q1'), k('lane:0'), pen, pen, fl('ed:edit:0')]); assert.ok(P.FL.ed.only); await w('4'); assert.equal(runs(), 'group 2,group-pen-copy 1,group 3'); if (way === 'the editor') { await go(H, [fl('ed:edit:1')]); await w('3'); } else await go(H, [fl('exact:group'), ['type', ['fl-in', 'pz:w:1', ''], '3']]);
    assert.equal(runs(), 'group 6', way); await act(H, undo); assert.equal(runs(), 'group 2,group-pen-copy 1,group 3'); assert.equal(P.FL.sel.run, 1); }
});
test('+ on the pigs per pen that passes the number of the pens beside it goes on with the picked pens only', async () => {
  const H = await begin('sample', {}), P = H.P, at = () => P.FL.sel.run + ' of ' + P.flRoom().lanes[0].runs.map((u) => { const t = H.doc.types.find((x) => x.id === u.type); return t.perPen[t.uses[0]] + 'x' + u.n; }).join(' '), pen = ['map', { pen: 'A3', d: [0, 0] }], press = (s) => fl(H.controls().find((q) => q.v.indexOf('ppn:') === 0 && q.v.slice(-1) === s).v);
  await go(H, [k('room:q1'), k('lane:0'), pen, pen, fl('ed:edit:0'), fl('ed:per:-1'), fl('ed:save')]); assert.equal(at(), '1 of 6x2 5x1 6x3'); await go(H, [press('+')]); assert.equal(at(), '0 of 6x6'); await go(H, [press('+')]); assert.equal(at(), '1 of 6x2 7x1 6x3'); await go(H, [press('+')]); assert.equal(at(), '1 of 6x2 8x1 6x3');
  for (const s of ['1 of 6x2 7x1 6x3', '0 of 6x6', '1 of 6x2 5x1 6x3']) { await act(H, undo); assert.equal(at(), s); } await act(H, redo); assert.equal(at(), '0 of 6x6'); await go(H, [press('-')]); assert.equal(at(), '1 of 6x2 5x1 6x3');
});
test('a new room has the size it began with again when its second lane is deleted, and nothing is said of a door that nobody put there', async () => {
  const pre = (id) => ['click', ['pre', id, ''], false], size = (H) => { const g = H.P.flGeom(); return g.W + 'x' + g.L; };
  for (const [more, kind] of [['spot:0:right', 'gest'], ['endrow:door', 'group'], ['duplane']]) { const H = await begin('sample', {}); await go(H, [['click', ['a', '', 'Add room'], false], ['map', { at: [30, 40] }], fl('addlane'), pre('gest')]); const s = size(H); assert.equal(s, '900x2400'); await go(H, more === 'duplane' ? [fl(more)] : [fl('addlane'), fl(more), pre(kind)]); assert.notEqual(size(H), s); await go(H, [fl('dellane')]); assert.equal(size(H), s, more); await act(H, undo); assert.notEqual(size(H), s); }
  for (const way of [pre('gest'), ['carry', ['pre', 'gest', ''], { uv: [0.5, 0.5] }, null]]) { const H = await begin('sample', {}); await go(H, [['click', ['a', '', 'Add room'], false], ['drag', { at: [20, 30] }, { at: [23.5, 33.5] }, null], fl('addlane'), way]); assert.equal(H.P.flRoom().lanes[0].runs.length, 1); assert.deepEqual(H.says(), []); }
});
test('a door that is pulled along its wall or round the corner keeps the suggested path of its room, and a second door put in and deleted changes no path', async () => {
  for (const [id, d] of [['g1', [205, -43]], ['g2', [60, 0]], ['fr1', [205, -43]], ['n1', [60, 0]]]) {
    const H = await begin('sample', {}), P = H.P, ways = () => JSON.stringify(H.doc.paths.map((p) => p.pts)); await go(H, [['click', ['a', '', 'Add path'], false], ['click', ['pa', 'again', ''], false], ['key', 'Escape', {}], k('room:' + id)]); assert.ok(P.pathNone(true).indexOf(id) < 0); const w0 = ways();
    await go(H, [['pull', ['k', 'door:' + id, ''], d[0], d[1], null]]); assert.ok(P.pathNone(true).indexOf(id) < 0, id + ' has no path'); const w1 = ways(); await act(H, undo); assert.equal(ways(), w0); await act(H, redo); assert.equal(ways(), w1);
    if (id === 'fr1') { await go(H, [fl('adddoor'), ['map', { uv: [0, 0.7] }]]); assert.equal(H.doc.rooms.find((r) => r.id === id).doors.length, 2); await go(H, [fl('ddel')]); assert.equal(H.doc.rooms.find((r) => r.id === id).doors.length, 1); assert.equal(ways(), w1); }
  }
});
test('+ and then - give the room back as it was: its walkways, its doors and its place too', async () => {
  for (const id of ['fr3', 'n1', 'q1']) for (const wall of [0, 1]) {
    const H = await begin('sample', {}); await go(H, [k('room:' + id), k('lane:0')]); if (wall) { assert.ok(await act(H, ['drag', { uv: [-0.01, 0.52] }, { uv: [0.25, 0.8] }, null])); await go(H, [k('lane:0')]); }
    const was = H.json(); await go(H, [fl('nplus:0'), fl('nplus:0'), fl('nminus:0')]); assert.notEqual(H.json(), was); await go(H, [fl('nminus:0')]); assert.equal(H.json(), was, id); await go(H, [fl('nplus:0')]); await act(H, undo); assert.equal(H.json(), was);
  }
});
test('a lane, a row or a group of pens that is put in and deleted at once leaves a room with a set size as it was', async () => {
  const pens = (H) => ['click', ['pre', H.controls().find((q) => q.k === 'pre').v, ''], false], shape = (H) => JSON.stringify([H.doc.rooms, H.doc.paths]);
  for (const put of [['duplane'], ['pick:open', 'pens'], ['addlane', 'spot', 'pens'], ['addspace', 'spot']]) {
    const H = await begin('sample', {}); await go(H, [k('room:fr3'), k('lane:0'), ['drag', { uv: [-0.01, 0.52] }, { uv: [/^add/.test(put[0]) ? -0.2 : 0.25, 0.8] }, null]]); if (/^(dup|pick)/.test(put[0])) await go(H, [k('lane:0')]); const was = shape(H);
    for (const a of put) await go(H, [a === 'pens' ? pens(H) : fl(a === 'spot' ? H.controls().find((q) => /^(spot|endrow):/.test(q.v)).v : a)]); const now = shape(H), n = H.P.hist.past.length; assert.notEqual(now, was); await go(H, [fl(put[0] === 'pick:open' ? 'delrun:' + H.P.FL.sel.run : 'dellane')]); assert.equal(shape(H), was, put.join()); assert.match(H.says().join(), /removed/); assert.equal(H.P.hist.past.length, n + 1); await act(H, undo); assert.equal(shape(H), now); await act(H, redo); assert.equal(shape(H), was);
  }
});
test('Esc while a dot of the pens is held lets it go: no pen is added, the lane stays picked and there is no step', async () => {
  for (const [id, dx, dy] of [['fr1', -4, 0], ['q1', 6, 6], ['n1', 0, -8]]) {
    const H = await begin('sample', {}), P = H.P; await go(H, [k('room:' + id), k('lane:0')]); const was = H.json(), n = P.hist.past.length; assert.ok(await act(H, ['pull', ['pull', 'pens', ''], dx, dy, 'Escape'])); assert.equal(H.json(), was); assert.equal(P.hist.past.length, n); assert.equal((P.FL.sel || {}).lane, 0);
    // the click on the same dot is what it was: one pen more
    assert.ok(await act(H, ['pull', ['pull', 'pens', ''], 0, 0, null])); assert.notEqual(H.json(), was); assert.equal(P.hist.past.length, n + 1);
  }
});
test('of three lanes that are alike the one that was picked goes, not the one that came last', async () => {
  const H = await begin('sample', {}), P = H.P, at = () => P.flMidOf(P.M(), P.flRoom().id).map((p) => Math.round(p.x)); await go(H, [['click', ['a', '', 'Add room'], false], ['map', { at: [30, 40] }], fl('addlane'), ['click', ['pre', 'gest', ''], false], fl('duplane'), fl('duplane')]);
  const [a, b, c] = at(); await go(H, [k('lane:1'), fl('dellane')]); assert.deepEqual(at(), [a, c]); await act(H, undo); assert.deepEqual(at(), [a, b, c]); await go(H, [k('lane:2'), fl('dellane')]); assert.deepEqual(at(), [a, b]);
});
test('a number that is typed and then typed back gives the room as it was, with what had given way for it', async () => {
  const type = (f, v) => ['type', ['fl-in', f, ''], v];
  for (const [farm, room, open, f] of [['room:working:57,59', 'barn-1', [k('lane:0'), fl('exact:group')], 'pz:l:0'], ['room:heldout:17,58', 'barn-2', [k('door:barn-2'), fl('exact')], 'drw'], ['sample', 'g2', [k('lane:0'), fl('exact')], 'wk:right']]) {
    const H = await begin(farm, {}), shape = () => JSON.stringify([H.doc.rooms.map((r) => { const g = H.E.roomGeom(r, H.P.tmap()); return [r.at, g.W, g.L, g.v0, g.lanes.map((l) => [l.x0, l.x1, l.n]), g.doors.map((d) => [d.wall, d.offset, d.w])]; }), H.doc.paths]); await go(H, [k('room:' + room), ...open]);
    const s0 = shape(), was = H.controls().find((q) => q.v === f).e.value; await go(H, [type(f, String(Math.round(parseFloat(was) * 13 + 5) / 10))]); assert.notEqual(shape(), s0, f); await go(H, [type(f, was)]); assert.equal(shape(), s0, farm + ' ' + f);
  }
});
test('a lane put between two alike ones goes again, a lane beside a very wide walkway can be deleted, and "removed" is true', async () => {
  const shape = (H) => { const g = H.P.flGeom(); return JSON.stringify([H.P.flRoom().at, g.W, g.L, g.lanes.map((l) => [l.x0, l.x1, l.n])]); };
  { const H = await begin('sample', {}); await go(H, [k('room:fr1')]); const s0 = shape(H); await go(H, [fl('addlane'), fl('spot:0:right'), ['click', ['pre', 'crate', ''], false]]); assert.notEqual(shape(H), s0); await go(H, [fl('dellane')]); assert.equal(shape(H), s0); }
  { const H = await begin('room:heldout:13', {}), n = () => H.P.flRoom().lanes.length; await go(H, [k('room:barn-1'), k('lane:1'), fl('exact'), ['type', ['fl-in', 'wk:right', ''], '24', 'blur']]); const n0 = n(); await go(H, [fl('dellane')]); assert.equal(n(), n0 - 1); assert.match(H.says().join(), /removed/); }
});
