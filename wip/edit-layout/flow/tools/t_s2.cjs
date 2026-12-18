const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_count', 's2');
  await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  // pen A3 click => run toolbar, zoom
  const pa = await page.evaluate(() => window.__flow.flPenScreen('A3')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1500); await shot('01_run_clicked');
  console.log('cam', JSON.stringify(await page.evaluate(() => ({ d: __flow.cam.dist, detail: __flow.flDt && __flow.flDt.key }))));
  // stepper: click minus 4 times in the same spot
  const m = await box('[data-fl="nminus"]'); 
  for (let i = 0; i < 4; i++) { await page.mouse.click(m.x, m.y); await page.waitForTimeout(350); }
  console.log('after 4 minus', JSON.stringify(await st()));
  await shot('02_minus4');
  // typed field
  await page.locator('[data-fl-in="rn"]').click(); await page.keyboard.type('9'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  console.log('typed 9', JSON.stringify(await st()));
  await shot('03_typed9');
  const m2 = await box('[data-fl="mirror-pairs"]').catch(() => null);
  await page.getByText('Mirrored pairs', { exact: true }).click(); await page.waitForTimeout(1000); await shot('04_mirror');
  await page.getByText('Same each time', { exact: true }).click(); await page.waitForTimeout(800); await shot('05_same');
  console.log('undo stack', JSON.stringify(await st()));
  await close();
})();
