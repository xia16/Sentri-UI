// S2: Add a lane beside A -> drag Farrowing crate -> 12 -> click the run -> Mirrored pairs
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, dragPre, clickText, clickAria, close, errs } = await H.open('W_lay_empty', 's2');
  await clickText('Add lane', true); await clickAria('Place the first lane here');
  await dragPre('crate', 0); await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  await clickText('Add lane', true); await page.waitForTimeout(500); await shot('01_spots');
  const dots = await page.locator('[data-fl^="spot:"]').count(); console.log('spots', dots, await page.locator('[data-fl^="spot:"]').evaluateAll((l) => l.map((e) => e.getAttribute('data-fl'))));
  await page.locator('[data-fl="spot:0:right"]').click(); await page.waitForTimeout(800); await shot('02_laneB');
  await dragPre('crate', 0, '03_drag'); await shot('04_pop'); await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('05_kept');
  console.log(JSON.stringify(await st()));
  const pa = await page.evaluate(() => __flow.flPenScreen('B4')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1500); await shot('06_run_B4');
  await page.getByText('Mirrored pairs', { exact: true }).click(); await page.waitForTimeout(1000); await shot('07_mirrored');
  console.log(JSON.stringify(await page.evaluate(() => __flow.M().rooms.find((r) => r.id === 'g2').lanes.map((l) => (l.runs || []).map((u) => u.pattern || l.pattern)))));
  console.log('errors', errs.length); await close();
})();
