const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's10d');
  const { page, shot, st, dump, clickSel, close, errs, box, txt } = S;
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  await page.locator('[data-pre="gest"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  let a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(300);
  const t = await box('[data-tgt]'); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  await page.keyboard.type('8'); await page.waitForTimeout(500); await shot('01_typed8');
  await page.mouse.click(600, 640); await page.waitForTimeout(1500); await shot('02_clicked_away'); console.log('away', JSON.stringify(await st()));
  // second drop same type at end -> merge check in small room
  a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(300);
  console.log('tgts', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-tgt]')].map(e => e.getAttribute('data-tgt')))));
  const t2 = await box('[data-tgt="e0:end"]'); await page.mouse.move(t2.x, t2.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  await shot('03_same_type_end'); console.log((await txt()).match(/How many( more)?\?.{0,40}/)[0], JSON.stringify(await st()));
  await page.keyboard.type('2'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('04_typed2'); console.log('typed 2', JSON.stringify(await st()));
  console.log('errors', errs.length);
  await close();
})();
