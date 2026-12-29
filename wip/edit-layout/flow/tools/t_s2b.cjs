const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_count', 's2b');
  await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  await clickText('Add lane', true); await page.waitForTimeout(700); await shot('01_spots');
  const sp = page.locator('[aria-label^="Add a lane beside lane A"]'); console.log('beside spots', await sp.count());
  await sp.first().click(); await page.waitForTimeout(1000); await shot('02_laneB_hint');
  const cam0 = await page.evaluate(() => JSON.stringify(__flow.cam));
  // start a drag; camera must not move when it starts
  const a = await box('[data-pre="crate"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 40, a.y + 10, { steps: 5 }); await page.waitForTimeout(700);
  const cam1 = await page.evaluate(() => JSON.stringify(__flow.cam)); console.log('camera moved at drag start:', cam0 !== cam1);
  // drop in the middle of lane B's body (not on its ring)
  const tg = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.key === 'l1'); const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  await page.mouse.move(tg.x, tg.y, { steps: 12 }); await page.waitForTimeout(400); await shot('03_drag_over_B');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('04_count');
  console.log('after drop', JSON.stringify(await st()));
  await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await shot('05_B12');
  // click lane A's letter
  const la = await page.evaluate(() => { const L = [...__flow.labels.values()].find((x) => x.kind === 'lane' && x.lane === 0 && x.roomId === __flow.ui().roomId); const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.click(la.x, la.y); await page.waitForTimeout(900); await shot('06_laneA_clicked');
  console.log('sel', JSON.stringify(await st()));
  await page.locator('[data-fl="rename"]').click(); await page.waitForTimeout(400); await page.keyboard.type('x1'); await shot('07_rename'); await page.keyboard.press('Enter'); await page.waitForTimeout(800); await shot('08_renamed');
  console.log('renamed', JSON.stringify(await st()));
  await page.locator('[data-fl="turn"]').click().catch(() => console.log('no turn')); await page.waitForTimeout(800); await shot('09_turn');
  await close();
})();
