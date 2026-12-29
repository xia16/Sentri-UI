// exploration 2: Edit layout zoomed in (kit models) for a room; View of the same room zoomed in
const O = require('./one.cjs');
(async () => {
  const S = await O.open(process.env.TAG || 'x2'); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  const st = () => A.evaluate(() => { const c = window.__l3; const u = c.ui(); return 'view ' + u.view + ' vm ' + u.vm + ' room ' + u.roomId + ' ppm ' + c.ppm().toFixed(1) + ' dtK ' + (c.flDtK || 0).toFixed(2) + ' calls ' + c.renderer.info.render.calls + ' tris ' + c.renderer.info.render.triangles; });
  const room = process.env.RM || 'fr2';
  await A.evaluate((r) => window.__l3.goRoom(r), room); await page.waitForTimeout(4000);
  console.log('v room', await st()); await shot(room + '_v0');
  for (let i = 0; i < 3; i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(900); }
  console.log('v in', await st()); await shot(room + '_vin');
  await A.evaluate(() => window.__l3.goUp && window.__l3.goUp()); await page.waitForTimeout(3000);
  console.log('farm', await st());
  await A.getByText('Edit layout', { exact: true }).first().click(); await page.waitForTimeout(2500);
  console.log('farm edit', await st()); await shot('farm_e');
  await A.evaluate((r) => window.__l3.goRoom(r), room); await page.waitForTimeout(3500);
  console.log('edit', await st()); await shot(room + '_e0');
  for (let i = 0; i < 3; i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(1200); }
  console.log('ein', await st()); await shot(room + '_ein');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
