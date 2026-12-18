// exploration 4: View of a room zoomed in (the kit models and the new pigs)
const O = require('./one.cjs');
(async () => {
  const S = await O.open(process.env.TAG || 'x4'); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  const st = () => A.evaluate(() => { const c = window.__l3; const u = c.ui(); return 'view ' + u.view + ' vm ' + u.vm + ' room ' + u.roomId + ' ppm ' + c.ppm().toFixed(1) + ' vwK ' + (c.vwK ? c.vwK.k.toFixed(2) : '-') + ' pk ' + (c.pk || 0).toFixed(2) + ' calls ' + c.renderer.info.render.calls + ' tris ' + c.renderer.info.render.triangles; });
  const room = process.env.RM || 'fr2';
  await A.evaluate((r) => window.__l3.goRoom(r), room); await page.waitForTimeout(4000);
  console.log('v room', await st()); await shot(room + '_v0');
  for (let i = 0; i < (+process.env.ZN || 3); i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(900); }
  await page.waitForTimeout(800);
  console.log('v in', await st()); await shot(room + '_vin');
  await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(1200);
  console.log('v in2', await st()); await shot(room + '_vin2');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
