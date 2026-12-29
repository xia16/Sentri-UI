// round 45, look: a turned view, turning by dragging, cards over the map, names, words for walls
import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../layout.engine.js'; import { begin, act } from '../../tools/fuzz.mjs';
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), aim = (P) => (P.tw ? P.tw.to : P.cam);
const click = (H, k, v, t) => act(H, ['click', [k, v, t || ''], false]);
// what the level frames, on the screen: left, right, top, bottom of it, and the free part of the window
const frame = (P) => { P.presetFor(P.ui()); const f = P.fitOf, v = new P.T.Vector3(); P.applyCam(); P.camera.updateMatrixWorld(); P.camera.matrixWorldInverse.copy(P.camera.matrixWorld).invert(); const q = f.pts.map((p) => { v.copy(p).project(P.camera); return [(v.x * 0.5 + 0.5) * P.W, (-v.y * 0.5 + 0.5) * P.H]; }), x = q.map((p) => p[0]), y = q.map((p) => p[1]); return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y), R: f.rect }; };
const within = (P, tol) => { const f = frame(P); return f.l >= f.R.l - tol && f.r <= f.R.r + tol && f.t >= f.R.t - tol && f.b <= f.R.b + tol; };
const orbit = async (H, dx, dy, button) => { const c = H.P.renderer.domElement, p = (k) => ({ clientX: 300 + dx * k, clientY: 640 + dy * k, screenX: 300 + dx * k, screenY: 640 + dy * k, button: button, buttons: button === 2 ? 2 : 1 }); await H.fire(c, 'pointerdown', p(0)); await H.tick(120); for (let i = 1; i <= 10; i++) { await H.fire(c, 'pointermove', p(i / 10)); await H.tick(20); } await H.fire(c, 'pointerup', p(1)); await H.tick(); };

test('4b19: a view that was turned stays turned through every step; only Fit and the buttons for 3D and Plan put it straight', async () => {
  for (const plan of [false, true]) {
    const H = await begin('sample', {}), P = H.P; if (plan) { P.viewFrom(true); await H.tick(1500); }
    const d = async (w, f) => { P.viewSpin(Math.PI / 3); await H.tick(1200); const y = aim(P).yaw; for (const g of f) { await g(); await H.tick(1200); assert.ok(off(aim(P).yaw, y) < 0.02, (plan ? 'Plan' : '3D') + ', ' + w + ': ' + y.toFixed(2) + ' became ' + aim(P).yaw.toFixed(2)); } };
    await d('Add room and Esc', [() => click(H, 'fl', 'addroom').then((x) => x || click(H, 'a', '', 'Add room')), () => H.key('Escape')]);
    await d('a room, Add lane, Esc, a lane, copied, deleted, taken back, up', [() => click(H, 'k', 'room:g2'), () => click(H, 'fl', 'addlane'), () => H.key('Escape'), () => click(H, 'k', 'lane:2'), () => click(H, 'fl', 'duplane'), () => H.key('z', { metaKey: true }), () => H.key('Escape'), () => H.key('Escape')]);
    P.toFit = P.renderVals().fit; P.toFit(); await H.tick(1200); assert.ok(off(aim(P).yaw, plan ? 0 : 0.36) < 0.02, 'Fit puts it straight');
  }
});
test('4b20: turning by dragging goes round the middle of what is seen: a pen and a room stay beside their card', async () => {
  const H = await begin('sample', {}), P = H.P; await click(H, 'k', 'room:g1'); await H.tick(1500); await click(H, 'k', 'lane:1'); await H.tick(1500);
  for (let i = 0; i < 4; i++) { await orbit(H, 180, i % 2 ? 30 : -30, 2); assert.ok(within(P, 26), 'room, drag ' + (i + 1) + ': ' + JSON.stringify(frame(P))); }
  await act(H, ['click', ['fl', 'ed:edit:0', ''], false]); await H.tick(1500); assert.ok(P.FL.ed, 'the pen editor is open');
  for (let i = 0; i < 5; i++) { const y = P.cam.yaw; await orbit(H, 180, 0, 0); assert.ok(off(P.cam.yaw, y) > 0.8, 'it turned'); assert.ok(within(P, 3), 'pen, drag ' + (i + 1) + ': ' + JSON.stringify(frame(P))); }
});
test('4b20: zoomed in, the place in the middle of the free part stays there while the view is turned and tilted', async () => {
  const H = await begin('sample', {}), P = H.P; await click(H, 'k', 'room:g1'); await H.tick(1500); P.zoomBy(0.4); await H.tick(1200); P.panBy(140, -60);
  const mid = () => { P.presetFor(P.ui()); const R = P.fitOf.rect; P.viewLook(P.cam); return P.viewMid({ l: R.l, t: R.t, r: P.W - R.r, b: P.H - R.b }).p.clone(); }, a = mid(); await orbit(H, 220, -40, 2); const b = mid(); assert.ok(a.distanceTo(b) < 0.05, 'moved by ' + a.distanceTo(b).toFixed(2) + ' m');
});
test('4b33: a wall has one word on every card: the wall with the main door is the door wall, wherever that door stands', async () => {
  const H = await begin('sample', {}), P = H.P; await click(H, 'k', 'room:g3'); await H.tick(1500);
  const dev = () => P.Dv().room.g3.devices.find((x) => x.kind === 'climate').where, g = () => P.flGeom(), rm = () => P.M().rooms.find((x) => x.id === 'g3'), at = rm().devices.find((x) => x.kind === 'climate').wall;
  assert.match(dev(), /back wall/);
  P.op([{ op: 'move_door', room: 'g3', door: 'main', wall: at, offset: 600 }]); await H.tick(1200);
  assert.equal(g().doors.find((x) => x.main).side, 'back', 'the main door went to the wall of the device'); assert.match(dev(), /on the door wall/); assert.equal(P.flWallNm(g(), 'near'), 'Door wall'); assert.equal(P.flWallNm(g(), 'back'), 'Door wall'); assert.equal(P.flWallNm(g(), 'front'), 'Back wall');
  assert.equal(P.flWallNm(g(), 'left'), 'Left wall'); assert.equal(P.flWallNm(g(), 'right'), 'Right wall');
});
test('4b6: a drinker on a side without a wall stands on a post of its own, and its card says side, not wall', async () => {
  const { open, PEN_KIT, T } = await import('./pen_steps.mjs'); const low = (c, ed, i) => { const f = c.flE.b.fits['p' + i]; c.flE.b.root.updateMatrixWorld(true); return new T.Box3().setFromObject(f).min.y - (c.flE.b.T0 || 0); };
  let n = 0;
  for (const type of ['bowl', 'nipple']) for (const at of ['left', 'right', 'back', 'front']) {
    const { c, ed } = open('nursery'); ed.parts = ed.parts.filter((p) => p.kind !== 'drinker'); ed.parts.push({ uid: 'dr', kind: 'drinker', at, pos: at === 'front' ? 20 : 70, n: 1, opt: { type } }); const i = ed.parts.length - 1, w = PEN_KIT.wallsOfSpec(c.flEdSpec(ed));
    ed.walls = Object.assign({}, w, { [at]: 'bars' }); c.flEdBuild(); const a = low(c, ed, i); assert.match(c.flEdWhere(ed, ed.parts[i]), / wall$/);
    ed.walls = Object.assign({}, w, { [at]: 'open' }); c.flEdBuild(); const b = low(c, ed, i); assert.ok(b < 0.5 && a > b + 5, type + ' ' + at + ': lowest point with bars ' + a.toFixed(1) + ', without a wall ' + b.toFixed(1)); assert.match(c.flEdWhere(ed, ed.parts[i]), / side$/); n++;
  }
  assert.equal(n, 8);
});
test('a lane across that is made smaller stays behind the lanes: free floor beside a longer lane, or between two, does not take it there', () => {
  const ok = (d, ops) => { const q = E.applyOps(d, ops); assert.deepEqual(q.problems, []); return q.doc; }, v = (d) => Math.round(E.derive(d).room.zz.geom.ends[0].v0), pen = { op: 'add_pen_type', id: 'gp', name: 'Group', uses: ['Gestation'], perPen: { Gestation: 6 }, w: 300, l: 500 };
  for (const lanes of [[8, 8, 3], [8, 3, 8], [3, 8, 8]]) {
    const ops = [pen, { op: 'add_room', id: 'zz', name: 'ZZ', at: { x: 0, z: 0 } }]; lanes.forEach((n, i) => ops.push(i ? { op: 'place_lane', room: 'zz', beside: i - 1, side: 'right' } : { op: 'place_lane', room: 'zz' }, { op: 'add_run', room: 'zz', lane: i, type: 'gp', n }));
    const d = ok(E.emptyDoc(), ops.concat([{ op: 'place_lane', room: 'zz', end: 'far' }, { op: 'add_run', room: 'zz', lane: 3, type: 'gp', n: 4 }])), at = v(d);
    for (const w of [250, 200, 150, 120, 100, 60]) assert.equal(v(ok(d, [{ op: 'set_pen_size', room: 'zz', lane: 3, run: 0, w, l: 500 }])), at, lanes + ', pens of ' + w + ' cm');
    let q = d; for (const n of [3, 2, 1]) { q = ok(q, [{ op: 'set_run', room: 'zz', lane: 3, run: 0, n }]); assert.equal(v(q), at, lanes + ', ' + n + ' pens left'); }
    // (the lanes grow or get shorter: it goes with the longest of them)
    assert.equal(v(ok(q, [{ op: 'set_run', room: 'zz', lane: lanes.indexOf(8), run: 0, n: 10 }])), at + 600);
  }
});
