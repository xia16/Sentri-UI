// skeptic: click the blue piglet drinker in the crate editor: is it a part you can pick, move or remove?
const H = require('./h.cjs');
(async () => {
  const { page, shot, close, errs } = await H.open('W_lay_edcrate', 'skbowl', { wait: 4500 });
  console.log('pick at bowl', await page.evaluate(() => __flow.flEdPick(752, 489)), 'parts', await page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at))));
  await page.mouse.click(752, 489); await page.waitForTimeout(800); await shot('01_click_bowl');
  console.log('sel', await page.evaluate(() => __flow.FL.ed.sel), 'bar', await page.locator('[data-fl="ed:remove"]').count());
  console.log('errors', errs.length); await close();
})();
