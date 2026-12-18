// does picking a group pen in View open it (pigs in rows)?
const O = require('./one.cjs');
(async () => {
  const S = await O.open(process.env.TAG || 'x8'); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  const rid = process.env.RM || 'n1';
  await A.evaluate((r) => window.__l3.goRoom(r), rid); await page.waitForTimeout(3500);
  for (let i = 0; i < (+process.env.ZN || 2); i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(700); }
  await page.waitForTimeout(1500);
  const at = await A.evaluate((rid) => { const c = window.__l3, rm = c.rooms.find((x) => x.id === rid), cell = c.IP.cell[rid] || {}, b = c.renderer.domElement.getBoundingClientRect(); let best = null; rm.pens.forEach((p) => { if (!(cell[p.code] && (cell[p.code].n || 1) > 1)) return; const v = c.wpos(rm, p.x, c.Y.YF + 0.3, p.z).clone().project(c.camera), x = (v.x * 0.5 + 0.5) * b.width, y = (-v.y * 0.5 + 0.5) * b.height, d = Math.hypot(x - b.width / 2, y - b.height * 0.6); if (!best || d < best.d) best = { d, code: p.code, x: b.left + x, y: b.top + y }; }); return best; }, rid);
  console.log('pick', JSON.stringify(at));
  await page.mouse.click(at.x, at.y); await page.waitForTimeout(1800);
  console.log(await A.evaluate(() => { const c = window.__l3, u = c.ui(), g = c.ovS().gp; const rm = c.rooms.find((x) => x.id === u.roomId); return JSON.stringify({ psel: u.psel, gp: g ? g.code : null, pigs: g && g.pigs ? g.pigs.length : 0, rec: rm && rm.penRec ? Object.keys(rm.penRec).filter((k) => rm.penRec[k].pen).length : -1, panel: c.ovS().panel }); }));
  await shot(rid + '_pick');
  console.log('errors', errs.length, errs.slice(0, 2).join(' | ')); await close();
})();
