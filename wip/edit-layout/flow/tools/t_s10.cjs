const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_empty', 's10');
  await clickText('Add lane', true); await clickAria('Place the first lane here');
  // drop on nothing
  const a = await box('[data-pre="crate"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 200, a.y + 100, { steps: 6 }); await page.mouse.move(500, 700, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500); await shot('01_drop_nothing');
  console.log('after nothing', JSON.stringify(await st()), (await txt()).slice(-60));
  // gestation 12 in A
  await dragPre('crate', 0); await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  // drag gest to end of A, then Esc
  console.log('before', JSON.stringify(await st()));
  await dragPre('gest', -1, '02_drop_end'); await shot('03_popover_gest');
  console.log('popover', JSON.stringify(await st()));
  await page.keyboard.press('Escape'); await page.waitForTimeout(900); await shot('04_after_esc');
  console.log('after esc', JSON.stringify(await st()));
  // type 200 big
  await dragPre('gest', -1); await page.keyboard.type('400'); await page.waitForTimeout(500); await shot('05_typed400');
  console.log('typed400', JSON.stringify(await st()), (await txt()).slice(-80));
  // click elsewhere (floor outside room) to confirm
  await page.mouse.click(300, 760); await page.waitForTimeout(1300); await shot('06_click_elsewhere');
  console.log('after click elsewhere', JSON.stringify(await st()));
  // delete run: click pen A3
  const pa = await page.evaluate(() => window.__flow.flPenScreen('A3')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1300);
  await page.locator('[data-fl="delrun"]').click(); await page.waitForTimeout(900); await shot('07_deleted');
  console.log('deleted', JSON.stringify(await st()));
  await page.locator('[data-fl="undo"]').first().click(); await page.waitForTimeout(900); await shot('08_undone');
  console.log('undone', JSON.stringify(await st()));
  await close();
})();
