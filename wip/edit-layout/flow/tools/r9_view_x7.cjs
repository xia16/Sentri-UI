const O = require('./one.cjs');
(async () => {
  const S = await O.open('x7'); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  await A.evaluate(() => window.__l3.goRoom('fr2')); await page.waitForTimeout(3500);
  for (let i = 0; i < 3; i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(700); }
  await page.waitForTimeout(1500);
  const hp = await A.evaluate(() => { const c = window.__l3, rm = c.rooms.find((r) => r.id === 'fr2'), p = rm.pens.find((q) => q.code === 'B11'), v = c.wpos(rm, p.x, c.Y.YF + 0.2, p.z).clone().project(c.camera), b = c.renderer.domElement.getBoundingClientRect(); return { x: b.left + (v.x * 0.5 + 0.5) * b.width, y: b.top + (-v.y * 0.5 + 0.5) * b.height }; });
  await page.mouse.move(hp.x, hp.y); await page.waitForTimeout(800);
  console.log(await A.evaluate(() => { const c = window.__l3, rm = c.rooms.find((r) => r.id === 'fr2'); const f = rm.hlH; return JSON.stringify({ hover: c.hoverPen, vis: f && f.visible, y: f && f.children[0].position.y, YF: c.Y.YF, vwFy: c.vwFy, top: c.vwK && c.vwK.top, lh: c.ui().lh }); }));
  await shot('hover');
  await close();
})();
