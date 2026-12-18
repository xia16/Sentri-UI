const O = require('./one.cjs');
(async () => {
  const S = await O.open('vrd'); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3500);
  const A = app();
  await A.getByText('Farm view', { exact: true }).first().click(); await page.waitForTimeout(5000);
  await page.mouse.click(936, 440); await page.waitForTimeout(4500);
  console.log(await A.evaluate(() => { const f = window.__l3; if (!f) return 'no l3'; const u = f.ui(); const rm = f.rooms.find((r) => r.id === u.roomId); const T = f.T, v = new T.Vector3(); const b = rm.box; let l = 1e9, r = -1e9, t = 1e9, bb = -1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(f.camera); const sx = (v.x * .5 + .5) * f.W, sy = (-v.y * .5 + .5) * f.H; l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); bb = Math.max(bb, sy); }
    const R = (o) => JSON.stringify(o, (k, x) => typeof x === 'number' ? Math.round(x * 10) / 10 : x);
    return 'W ' + f.W + ' H ' + f.H + ' cc ' + u.cc + ' narrow ' + u.narrow + ' flowOn ' + f.flowOn(u) + ' IP ' + !!f.IP + ' ins ' + R(f.insets(u)) + '\nbox ' + R({ min: b.min, max: b.max }) + '\ncam ' + R(f.cam) + '\npreset ' + R(f.presetFor(u)) + '\nscreen l ' + Math.round(l) + ' r ' + Math.round(r) + ' t ' + Math.round(t) + ' b ' + Math.round(bb) + ' gp ' + !!(f.gpS && f.gpS()) + ' dp ' + !!u.dp; }));
  await close();
})();
