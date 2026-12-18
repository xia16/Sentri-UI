const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's10x');
  const { page, shot, st, dump, clickSel, close, errs, box, txt } = S;
  const info = () => page.evaluate(() => { const f = __flow; return { size: f.flSize() }; });
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  await page.locator('[data-pre="gest"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  let a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(300);
  const t = await box('[data-tgt]'); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  await page.keyboard.type("400"); await page.waitForTimeout(600); await page.evaluate(() => __flow.reframe(0)); await page.waitForTimeout(1200); await shot('01_typed400'); console.log('typed400', JSON.stringify(await st()), JSON.stringify(await info()), (await txt()).match(/\d+ don.t fit/));
  await page.keyboard.press('Enter'); await page.waitForTimeout(1500); await shot('02_400_kept');
  console.log('kept', JSON.stringify(await st()), JSON.stringify(await info()));
  await page.getByText('Make the room longer').first().click(); await page.waitForTimeout(2000); await shot('03_longer400'); console.log('longer', JSON.stringify(await st()), JSON.stringify(await info()));
  await clickSel('[aria-label="Fit"]').catch(() => {}); await page.waitForTimeout(1500); await shot('04_fit');
  await clickSel('[data-fl="undo"]'); await page.waitForTimeout(1200); await shot('05_undo'); console.log('undo', JSON.stringify(await st()), JSON.stringify(await info()));
  console.log('errors', errs.length, errs.slice(0, 3));
  await close();
})();
