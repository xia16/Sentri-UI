// an old board (not the flow): View of a room up close still draws its rails and the (new) pigs
const O = require('./one.cjs');
(async () => {
  const S = await O.open('x9', { page: process.env.PG || 'W_view.dc.html' }); const { page, shot, errs, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(5000);
  let F = null; for (const f of page.frames()) { try { if (await f.evaluate(() => !!window.__l3)) { F = f; break; } } catch (e) {} }
  if (!F) { console.log('no component'); await close(); return; }
  console.log(await F.evaluate(() => { const c = window.__l3, u = c.ui(); return 'mode ' + u.mode + ' vm ' + u.vm + ' flow ' + c.FLOWMODE + ' IP ' + !!c.IP; }));
  await F.evaluate(() => window.__l3.goRoom('fr2')); await page.waitForTimeout(3500);
  for (let i = 0; i < 3; i++) { await F.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(700); }
  await page.waitForTimeout(1500);
  console.log(await F.evaluate(() => { const c = window.__l3; return 'pk ' + (c.pk || 0).toFixed(2) + ' pigs ' + ((c.rooms.find((r) => r.id === c.pkRoom) || {}).pigCount || 0) + ' kit ' + !!c.vwK + ' tris ' + c.renderer.info.render.triangles; }));
  await shot('fr2_in');
  console.log('errors', errs.length, errs.slice(0, 2).join(' | ')); await close();
})();
