const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, close } = await H.open('W_lay_farm', 's9b');
  const open = async () => { await page.evaluate(() => __flow.goRoom('fr1')); await page.waitForTimeout(1800); };
  const v = () => page.evaluate(() => __flow.ui().roomId + ' ' + __flow.ui().view + ' sec=' + __flow.ui().secId + ' zone=' + __flow.ui().zoneId);
  await open(); console.log('open', await v()); await shot('00_room');
  await page.mouse.click(8, 560); await page.waitForTimeout(1600); await shot('01_empty_click'); console.log('after empty click (8,560)', await v());
  await open(); await page.locator('[data-fl="back"]').click(); await page.waitForTimeout(1600); console.log('after back', await v());
  await open(); await page.locator('[data-fl="home"]').click(); await page.waitForTimeout(1600); console.log('after home', await v());
  await close();
})();
