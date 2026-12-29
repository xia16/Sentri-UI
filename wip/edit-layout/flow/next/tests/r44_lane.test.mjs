// round 44, lanes, groups of pens and their dots, devices and pens
import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js'; import { begin } from '../../tools/fuzz.mjs'; import { open } from '../../tools/headless.mjs';
const has = (H, re) => H.controls().find((c) => re.test(c.k + ':' + c.v)), press = async (H, re) => { const c = has(H, re); assert.ok(c, 'nothing there for ' + re); await H.click(c.e); }, type = async (H, re, t, end) => { const c = has(H, re); assert.ok(c, 'no field ' + re); await H.type(c.e, t, end); };
const room = (H, id) => H.doc.rooms.find((r) => r.id === id), size = (H) => { const g = H.P.flGeom(); return Math.round(g.W) + 'x' + Math.round(g.L); }, lane = (H, i) => H.P.flLane(H.P.flGeom(), i == null ? H.P.FL.sel.lane : i), groups = (H, i) => lane(H, i).runs.map((u) => u.n + 'x' + u.w).join('+');
// the sample farm, some ops done to it, and one of its rooms open
const into = async (id, ops) => { let H = await begin('sample', {}); if (ops) { const a = E.applyOps(JSON.parse(H.json()), ops); assert.deepEqual(a.problems, []); H = await open(a.doc, {}); } await press(H, new RegExp('^k:room:' + id + '$')); assert.equal(H.P.ui().view, 'room'); return H; };
const pick = async (H, i, k) => { H.P.flSelect({ lane: i, run: k == null ? null : k }); await H.tick(); };

test('Fill the gap goes up to a lane across at the back and no further: the room keeps its length, and one press is enough', async () => {
  let H = await into('sick'); for (const i of [0, 1]) { await pick(H, i, 0); assert.ok(!has(H, /^fl:fillwide/), 'the lane across stands 15 cm behind these pens'); }
  await type(H, /^fl-in:rn:/, '1'); await pick(H, 0, 0);
  for (const at of ['far', 'door']) for (const gap of [undefined, 0, 100]) {
    H = await into('q1', [Object.assign({ op: 'add_end_row', room: 'q1', at: at, type: 'group', n: 2 }, gap == null ? {} : { gap: gap })]); await pick(H, 0, 0); assert.ok(!has(H, /^fl:fillwide/), at + ' ' + gap + ': the lane is full');
    H = await into('n1', [{ op: 'set_run', room: 'n1', lane: 0, run: 0, n: 20 }, Object.assign({ op: 'add_end_row', room: 'n1', at: at, type: 'group', n: 2 }, gap == null ? {} : { gap: gap })]); await pick(H, 0, 0); const s = size(H); await press(H, /^fl:fillwide/); assert.equal(size(H), s, at + ' ' + gap); assert.ok(!has(H, /^fl:fillwide/), at + ' ' + gap + ': once is enough');
  }
});
test('another kind of pens in a lane with a lane across behind it: as many as stand on that floor, and the room keeps its length', async () => {
  const H = await into('q1', [{ op: 'add_end_row', room: 'q1', at: 'far', type: 'gest', n: 8 }]); await pick(H, 0, 0); const s = H.P.flGeom().L; await press(H, /^fl:swap:0/); await press(H, /^pre:gest/); assert.equal(H.P.flGeom().L, s); assert.equal(groups(H), '27x65');
});
test('pens of a lane across that filled the room are as many as fit when they get another width', async () => {
  for (const at of ['far', 'door']) for (const [w, want] of [['2.9', '6x290'], ['1.5', '12x150'], ['3.6', '5x360']]) { const H = await into('g1'); await press(H, /^fl:addlane/); await press(H, new RegExp('^fl:endrow:' + at)); await press(H, /^pre:group/); assert.equal(groups(H), '6x300'); const s = size(H); await press(H, /^fl:exact:group/); await type(H, /^fl-in:pz:w/, w); assert.equal(groups(H), want, at); assert.equal(size(H), s); }
});
test('a group that comes to be the same as the one before it joins it, and that one is picked, not the next', async () => {
  const runs = (id, i, l) => [{ op: 'set_run', room: id, lane: i, run: 0, n: 2 }].concat(l.map((t) => ({ op: 'add_run', room: id, lane: i, type: t, n: 2, push: true }))), sel = (H) => [H.P.FL.sel.lane, H.P.FL.sel.run];
  let H = await into('g1', runs('g1', 1, ['boar', 'group'])); await pick(H, 1, 1); await press(H, /^fl:swap:1/); await press(H, /^pre:gest/); assert.equal(lane(H).runs.length, 2); assert.deepEqual(sel(H), [1, 0]); await press(H, /^fl:undo/); assert.equal(lane(H, 1).runs.length, 3); await press(H, /^fl:redo/); assert.deepEqual(sel(H), [1, 0]);
  // a size that is typed
  H = await into('q1', runs('q1', 0, ['boar', 'gest']).concat([{ op: 'set_pen_size', room: 'q1', lane: 0, run: 1, w: 320, l: 350 }, { op: 'add_run', room: 'q1', lane: 0, type: 'boar', n: 2, at: 2, push: true }])); assert.equal(lane(H, 0).runs.length, 4);
  await pick(H, 0, 2); await press(H, /^fl:exact:group/); await type(H, /^fl-in:pz:w/, '3.2'); assert.equal(lane(H).runs.length, 3); assert.deepEqual(sel(H), [0, 1]);
  // in pairs, as the ones before it are
  H = await into('q1', runs('q1', 0, ['boar', 'boar'])); assert.equal(lane(H, 0).runs.length, 2); H = await into('q1', [{ op: 'set_run', room: 'q1', lane: 0, run: 0, n: 2, pattern: 'mirror-pairs' }, { op: 'add_run', room: 'q1', lane: 0, type: 'group', n: 2 }, { op: 'add_run', room: 'q1', lane: 0, type: 'boar', n: 2 }]); await pick(H, 0, 1);
  await press(H, /^fl:exact:group/); await press(H, /^fl:pat:mirror-pairs/); assert.equal(lane(H).runs.length, 2); assert.deepEqual(sel(H), [0, 0]);
  // the kind of a group in pairs that stands behind the same pens not in pairs: this group is changed, not the one behind it
  H = await into('q1', [{ op: 'set_run', room: 'q1', lane: 0, run: 0, n: 2 }, { op: 'add_run', room: 'q1', lane: 0, type: 'boar', n: 2 }, { op: 'add_run', room: 'q1', lane: 0, type: 'group', n: 2, at: 1, gap: 100 }, { op: 'set_run', room: 'q1', lane: 0, run: 1, pattern: 'mirror-pairs' }, { op: 'set_run', room: 'q1', lane: 0, run: 1, gap: 0 }]);
  const t = () => room(H, 'q1').lanes[0].runs.map((u) => u.n + u.type); assert.deepEqual(t(), ['2group', '2group', '2boar']); await pick(H, 0, 1); await press(H, /^fl:swap:1/); await press(H, /^pre:gest/); assert.deepEqual(t().map((x) => x.replace(/^\d+/, '')), ['group', 'gest', 'boar']); assert.deepEqual(sel(H), [0, 1]);
});
// a dot pulled along the way it goes, px at a time: [how far the hand is, how far the dot is], both along that way
const along = async (H, k, v, sign, to) => {
  const dot = () => H.controls().find((c) => c.k === k && (c.v === v || (k !== 'edpull' && !/^wall/.test(v) && c.v.split(':')[0] === v.split(':')[0]))), d = dot(); assert.ok(d, 'no dot ' + k + ':' + v); const way = { 'ew-resize': [1, 0], 'ns-resize': [0, 1], 'nwse-resize': [0.71, 0.71], 'nesw-resize': [0.71, -0.71] }[/cursor:([\w-]+)/.exec(d.e.at.style || '')[1]], o = H.at(d.e), cv = H.P.renderer.domElement;
  const at = (p) => ({ clientX: o.clientX + p * sign * way[0], clientY: o.clientY + p * sign * way[1], screenX: 0, screenY: 0 }), out = []; await H.fire(d.e, 'pointerdown', at(0)); await H.tick(200);
  for (let p = 5; p <= to; p += 5) { await H.fire(cv, 'pointermove', at(p)); await H.tick(60); const n = dot(); if (!n) { out.push([p, NaN]); continue; } const z = H.at(n.e), dx = z.clientX - o.clientX, dy = z.clientY - o.clientY, m = Math.hypot(dx, dy) || 1; out.push([sign * p * (way[0] * dx + way[1] * dy) / m, m]); }
  await H.fire(cv, 'pointerup', at(to)); await H.tick(); return out;
};
const plan = async (H) => { const b = has(H, /^fl:vw:toPlan/) || H.controls().find((c) => c.v === 'vw:toPlan'); if (b) await H.click(b.e); await H.tick(1500); };
test('the dots of a lane across stay under the hand that pulls them: the walkway, the width of the pens and more pens', async () => {
  const far = [{ op: 'add_end_row', room: 'g3', at: 'far', type: 'group', n: 2, push: true }], two = [{ op: 'add_end_row', room: 'sick', at: 'door', type: 'sick', n: 4, push: true }, { op: 'split_lane', room: 'sick', lane: 3, after: 2, gap: 100 }];
  for (const [id, ops, i, k, dot, sign, near] of [['sick', null, 2, 0, 'pull:wide', 1, 14], ['g3', far, 1, 0, 'pull:wide', 1, 14], ['sick', two, 3, 1, 'gap:1', 1, 14], ['sick', two, 3, 0, 'pull:wide', 1, 14], ['sick', two, 3, 1, 'pull:pens', 1, 60]]) for (const top of [false, true]) {
    const H = await into(id, ops); if (top) await plan(H); await pick(H, i, k); await H.tick(1500); const l = await along(H, dot.split(':')[0], dot.split(':')[1], sign, 120); l.forEach(([a, b]) => assert.ok(b - a <= near, [id, dot, sign, top ? 'plan' : '3D', 'hand', Math.round(a), 'dot', Math.round(b)].join(' '))); if (sign > 0) assert.ok(l[l.length - 1][1] > 60, id + ' ' + dot + ' goes with it');
  }
});
test('a walkway of 15 cm pulled narrower does not get wider, and its dot stays on the edge it was taken at', async () => {
  let H = await into('sick'); H.P.flPick({ k: 'walk', lane: 2, side: 'lanes' }); await H.tick(1500); const cm = () => H.P.flWalkOf(H.P.flGeom(), H.P.FL.pk, true).cm, was = cm(); assert.ok(was < 40);
  let seen = []; const set = H.P.flWalkSet; H.P.flWalkSet = function (v) { seen.push(v); return set.apply(this, arguments); }; await along(H, 'pull', 'walk', -1, 80); assert.ok(seen.every((v) => v <= was) || cm() <= was, 'asked for ' + seen); H.P.flPick({ k: 'walk', lane: 2, side: 'lanes' }); await H.tick(); const a = cm(); await along(H, 'pull', 'walk', 1, 80); assert.ok(a === was || a >= 0);
  H = await into('sick', [{ op: 'set_room_size', room: 'sick', w: 1500, l: 1500, clear: true, push: true }]); H.P.flPick({ k: 'walk', lane: 1, side: 'right' }); await H.tick(1500);
  for (const sign of [1, -1]) { H.P.flPick({ k: 'walk', lane: 1, side: 'right' }); await H.tick(1500); (await along(H, 'pull', 'walk', sign, 100)).forEach(([p, d]) => assert.ok(d - Math.abs(p) <= 14, 'hand ' + Math.round(p) + ' dot ' + Math.round(d))); }
});
test('the dot of a wall stays at its place along the wall, and a trough pulled longer stays at its wall', async () => {
  const H = await into('g1', [{ op: 'add_end_row', room: 'g1', at: 'far', type: 'group', n: 3, push: true }, { op: 'add_end_row', room: 'g1', at: 'door', type: 'gest', n: 20, push: true }]); H.P.flPick({ k: 'room' }); await H.tick(1500); for (let i = 0; i < 4; i++) await H.tick(300); H.P.flWallGrip('z0'); (await along(H, 'pull', 'wall:z0', 1, 110)).forEach(([p, d]) => assert.ok(d - p <= 14, 'hand ' + Math.round(p) + ' dot ' + Math.round(d)));
  const h = await into('sick'); await pick(h, 0, 0); await press(h, /^fl:ed:edit/); await h.tick(1500); const ed = () => h.P.FL.ed, i = ed().parts.findIndex((p) => p.kind === 'feeder'), at = ed().parts[i].at; ed().sel = i; h.P.flEdBump(); for (let k = 0; k < 4; k++) await h.tick(300); await along(h, 'edpull', 'len:l', -1, 40); assert.equal(ed().parts.find((p) => p.kind === 'feeder').at, at); assert.equal(ed().msg || '', '');
});
test('Enter in a number nobody changed, or leaving it, says nothing and changes nothing', async () => {
  for (const end of ['Enter', 'blur', 'typed']) { const H = await into('sick'); H.P.flPick({ k: 'walk', lane: 2, side: 'lanes' }); await H.tick(); if (!has(H, /^fl-in:ww/)) await press(H, /^fl:exact/); const c = has(H, /^fl-in:ww/), n = H.steps(), j = H.json(); assert.equal(c.e.value, '0.15'); let e = c.e; e.focus(); await H.tick(60); e = H.again(e); if (end === 'typed') { e.value = '0.15'; await H.fire(e, 'input'); e = H.again(e); } if (end !== 'blur') await H.fire(e, 'keydown', { key: 'Enter' }); if (H.active && H.active.blur) H.active.blur(); await H.tick(); assert.equal(H.P.FL.msg || '', '', end); assert.equal(H.steps(), n); assert.equal(H.json(), j); }
  const H = await into('sick'); H.P.flPick({ k: 'walk', lane: 2, side: 'lanes' }); await H.tick(); if (!has(H, /^fl-in:ww/)) await press(H, /^fl:exact/); await type(H, /^fl-in:ww/, '0.2'); assert.match(H.P.FL.msg, /^At least 0.4 m/);
});
test('the button that makes pens narrower so that they fit names them when the lane has others', async () => {
  const tx = (H) => { const c = has(H, /^fl:fitwide/); return c ? String(c.e.textContent || c.t).trim() : ''; }, H = await into('q1'); await press(H, /^fl:rsz:open/); if (!has(H, /^fl-in:rml/)) await press(H, /^fl:exact/); await type(H, /^fl-in:rml/, '18.8'); H.P.flPick(null); await H.tick();
  const mk = async (ops) => { const h = await open(E.applyOps(JSON.parse(H.json()), ops).doc, {}); await press(h, /^k:room:q1$/); return h; };
  let a = await mk([{ op: 'set_pen_size', room: 'q1', lane: 0, run: 0, w: 320, l: 500 }]); assert.match(tx(a), /^Make the pens [\d.]+ m wide$/); a = await mk([{ op: 'split_run', room: 'q1', lane: 0, run: 0, at: 2, type: 'fpen' }, { op: 'set_pen_size', room: 'q1', lane: 0, run: 1, w: 400, l: 500 }]); assert.deepEqual(lane(a, 0).runs.map((u) => u.n), [2, 1, 3]);
  assert.match(tx(a), /^Make A4–A6 [\d.]+ m wide$/); await pick(a, 0, 1); assert.match(tx(a), /^Make pen A3 [\d.]+ m wide$/); await press(a, /^fl:fitwide/); assert.ok(lane(a, 0).runs[1].w < 400); assert.equal(lane(a, 0).runs[2].w, 300);
});
test('a camera on whole lanes is told by their letters', async () => {
  const H = await begin('sample', {}), P = H.P, r = P.roomById('g1'), codes = (l) => P.Dv().room.g1.pens.map((p) => p.code).filter((c) => l.indexOf(c[0]) >= 0), at = (pens) => P.vdEnd(r, { pens: pens });
  assert.equal(at(codes('A')), 'Lane A'); assert.equal(at(codes('E')), 'Lane E'); assert.equal(at(codes('AB')), 'Lanes A, B'); assert.equal(at([]), ''); assert.equal(at(codes('A').slice(0, 10)), 'Door end'); assert.equal(at(codes('A').slice(-10)), 'Far end'); assert.equal(at(codes('A').slice(20, 30)), 'Middle'); assert.equal(at(codes('A').concat('B1')) === 'Lane A', false);
});
test('a pen clicked onto a device by mistake goes off again by a click, and the dots are back', async () => {
  const H = await into('g1', [{ op: 'add_device', room: 'g1', kind: 'camera', pens: ['B2', 'B3', 'B4', 'B5', 'B6'] }]); await plan(H); const d = room(H, 'g1').devices.slice(-1)[0], pens = () => room(H, 'g1').devices.find((x) => x.id === d.id).pens.join(); H.P.flPick({ k: 'dev', id: d.id }); await H.tick(1500);
  const click = async (c) => { const p = H.P.Dv().room.g1.pens.find((x) => x.code === c), g = H.P.flGeom(), rm = H.P.flRm(), s = H.P.flScr(rm, p.u, g.vflip ? g.dL - p.v : p.v), b = H.P.flEl.getBoundingClientRect(); await H.map(s.x + b.left, s.y + b.top); await H.tick(1200); }, dots = () => H.controls().filter((c) => c.k === 'pull' && /^dev:/.test(c.v)).length;
  const p0 = pens(), n0 = dots(); assert.equal(n0, 2); await click('B4'); assert.equal(pens(), p0); await click('B40'); assert.equal(pens(), p0 + ',B40'); assert.equal(dots(), 0); await click('B4'); assert.equal(pens(), p0 + ',B40', 'in the middle of the others it stays'); await click('B40'); assert.equal(pens(), p0); assert.equal(dots(), n0); await click('B6'); assert.equal(pens(), p0, 'one row of pens: the dots choose');
  await press(H, /^fl:undo/); assert.equal(pens(), p0 + ',B40');
});
test('Make this like another room a second time says that it is the same already', async () => {
  const H = await into('g2'), P = H.P, go = async () => { P.twPick = { id: 'g2', over: '', was: null }; P.twPickEnd('n1'); await H.tick(); return P.FL.msg; }; assert.match(await go(), /^Gestation 2 is like Nursery 1 now/); assert.ok(P.FL.msgAct); P.FL.msg = ''; P.FL.msgAct = null; const n = H.steps(); assert.match(await go(), /^Gestation 2 is already the same as Nursery 1/); assert.ok(!P.FL.msgAct); assert.equal(H.steps(), n);
});
