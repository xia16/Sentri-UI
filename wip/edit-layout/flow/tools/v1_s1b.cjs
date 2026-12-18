const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's1b');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box } = S;
  const info = () => page.evaluate(() => { const f = __flow, r = f.flRoom(), g = f.flGeom(); return { size: f.flSize(), outline: r.outline, base: r.base, gW: g.W, gL: g.L, outside: (g.pens || []).filter(p => p.outside).length, npens: (g.pens || []).length }; });
  console.log('0', JSON.stringify(await info()));
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  console.log('1', JSON.stringify(await info()));
  await page.mouse.move(1170, 500); await page.mouse.wheel(0, 300); await page.waitForTimeout(500);
  const a = await box('[data-pre="crate"]'); const t0 = { x: 560, y: 340 };
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  const t = await box('[data-tgt]'); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  console.log('2', JSON.stringify(await info()));
  await page.keyboard.type('12'); await page.waitForTimeout(600);
  console.log('3', JSON.stringify(await info()));
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
  console.log('4', JSON.stringify(await info()));
  await close();
})();
