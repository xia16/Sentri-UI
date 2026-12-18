const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, close } = await H.open('W_lay_move', 'lane');
  await shot('00_held_move');
  const letter = async (n) => page.evaluate((n) => { const L = [...__flow.labels.values()].find((x) => x.kind === 'lane' && x.lane === n && x.roomId === __flow.ui().roomId); const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, n);
  const lb = await letter(1);
  await page.mouse.click(lb.x, lb.y); await page.waitForTimeout(900); await shot('01_B_selected'); console.log('sel', JSON.stringify((await st()).sel));
  const lb2 = await letter(1);
  await page.mouse.move(lb2.x, lb2.y); await page.mouse.down();
  for (let i = 1; i <= 40; i++) { await page.mouse.move(lb2.x + i * 2.5, lb2.y + i * 0.5); await page.waitForTimeout(12); }
  await page.waitForTimeout(300); await shot('02_moving'); console.log('mv', JSON.stringify(await page.evaluate(() => __flow.FL.mv)));
  await page.mouse.up(); await page.waitForTimeout(800); await shot('03_moved'); console.log('moved', JSON.stringify(await st()));
  const lb3 = await letter(1); await page.mouse.click(lb3.x, lb3.y); await page.waitForTimeout(800);
  await page.locator('[data-fl="dellane"]').click(); await page.waitForTimeout(1000); await shot('04_lane_deleted'); console.log('deleted', JSON.stringify(await st()), (await txt()).slice(-60));
  await page.locator('[data-fl="undo"]').last().click(); await page.waitForTimeout(1000); await shot('05_undone'); console.log('undone', JSON.stringify(await st()));
  await close();
})();
