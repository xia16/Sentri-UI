// pen agent: a pair in the editor and in a lane, close up. ROOT=<one dir> OUT=<dir>
const O = require('./one.cjs');
(async () => {
  const S = await O.open('pair'); const { page, shot, errs, app, close } = S; const A = app();
  const wait = (ms) => page.waitForTimeout(ms), ev = (fn, a) => A.evaluate(fn, a);
  await A.getByText('Farm view', { exact: true }).first().click(); await wait(4500);
  await A.getByText('Edit layout', { exact: true }).first().click(); await wait(2000);
  await ev(() => { const f = window.__flow, r = f.M().rooms.find((x) => x.name === 'Quarantine 1'); f.clickRoom(r.id, false); }); await wait(2600);
  await ev(() => { const f = window.__flow; f.FL.sel = null; f.flNpPick(process.argv ? 'grow' : 'grow'); }).catch(() => ev(() => window.__flow.flNpPick('grow'))); await wait(2800);
  await A.locator('[data-fl="ed:pair"]').click(); await wait(1600); await shot('ed');
  await ev(() => { const f = window.__flow, c = f.cam; c.yaw += 0.9; c.pitch = Math.max(0.35, c.pitch - 0.25); c.dist *= 0.7; f.applyCam(); f.dirty = true; }); await wait(1200); await shot('ed_close');
  const i = await ev(() => window.__flow.FL.ed.parts.findIndex((p) => p.kind === 'feeder')); await A.locator('[data-fl="ed:part:' + i + '"]').click(); await wait(800); await shot('ed_feeder');
  await A.locator('[data-fl="ed:back"]').click(); await wait(500);
  const inp = A.locator('[data-fl-in="edname"]'); await inp.click(); await page.keyboard.type('Grow pair'); await A.locator('[data-fl="ed:save"]').click(); await wait(2600);
  const id = await ev(() => window.__flow.M().types.find((x) => x.name === 'Grow pair').id);
  await ev((id) => { const f = window.__flow, r = f.flRoom(); f.flop({ op: 'set_run', room: r.id, lane: 0, run: 0, type: id }, 'Probe'); f.FL.sel = null; f.flBump(); }, id); await wait(2500);
  await ev(() => { const f = window.__flow, rm = f.flRm(), T = f.T, bx = new T.Box3(); rm.g.updateMatrixWorld(true); rm.pens.slice(0, 2).forEach((q) => { [[-1, -1], [1, 1]].forEach((s) => bx.expandByPoint(f.wpos(rm, q.x + s[0] * q.sx / 2, f.Y.YF, q.z + s[1] * q.sz / 2).clone())); }); bx.expandByPoint(new T.Vector3(bx.min.x, f.Y.YF + 1.2, bx.min.z)); const t = f.fitCam(bx, 0.9, 0.62, { l: 110, t: 140, r: 400, b: 120 }); f.tw = null; f.cam = Object.assign({}, t); f.applyCam(); f.dirty = true; }); await wait(3000); await shot('room');
  console.log(await ev(() => window.__flow.flRm().pens.slice(0, 4).map((p) => p.code + ' x' + p.x.toFixed(2) + ' z' + p.z.toFixed(2) + ' m' + (p.mirror ? 1 : 0) + ' front ' + JSON.stringify(p.front) + ' along ' + JSON.stringify(p.along)).join('\n')));
  console.log('errors', errs.length); await close();
})();
