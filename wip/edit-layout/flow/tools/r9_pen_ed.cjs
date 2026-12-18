// pen agent: open the editor on a lane's group. ROOT=<one dir> OUT=<dir> node tools/r9_pen_ed.cjs "<room re>" lane run [tag]
const O = require('./one.cjs');
(async () => {
  const S = await O.open('ed'); const { page, shot, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  const args = process.argv.slice(2);
  let p = await roomLabel(args[0] || 'Gestation 1'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500);
  await A.evaluate((a) => { const f = window.__flow; f.FL.sel = { lane: +a[1], run: +a[2] }; f.flEdEditPen(true); }, args);
  await page.waitForTimeout(3500); await shot((args[3] || 'x'));
  console.log(await A.evaluate(() => { const f = window.__flow, E = f.flE; if (!E || !E.pen) return 'no pen'; const b = new f.T.Box3().setFromObject(E.pen); return 'pen box h ' + (b.max.y * 100).toFixed(0) + ' cm; parts ' + f.FL.ed.parts.map((q) => q.kind + '@' + q.at).join(' '); }));
  console.log('errors', errs.length); await close();
})();
