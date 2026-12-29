const H = require('./h.cjs');
(async () => {
  let { page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_choice', 's4');
  await page.locator('[data-fl="newin"]').click(); await page.waitForTimeout(1000); await shot('01_new_lane_E');
  console.log('after newin', JSON.stringify(await st()));
  const a = await box('[data-pre="gest"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 40, a.y + 10, { steps: 5 }); await page.waitForTimeout(500); await shot('02_drag_targets');
  const tg = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.key === 'l4'); const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  await page.mouse.move(tg.x, tg.y, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(800);
  await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await shot('03_E_filled');
  console.log('s4', JSON.stringify(await st()));
  await close();
  // S5
  ({ page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_empty', 's5'));
  await clickText('Add lane', true); await clickAria('Place the first lane here');
  await dragPre('gest', 0, '01_gest'); await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  // boar: tray scroll test
  const sc0 = await page.evaluate(() => document.querySelector('[data-scroll]').scrollTop);
  await page.locator('[data-pre="boar"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const sc1 = await page.evaluate(() => document.querySelector('[data-scroll]').scrollTop);
  const b = await box('[data-pre="boar"]'); await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x - 40, b.y + 10, { steps: 5 }); await page.waitForTimeout(500);
  const sc2 = await page.evaluate(() => document.querySelector('[data-scroll]').scrollTop); console.log('tray scroll', sc0, sc1, sc2);
  // drop in the empty floor just past the last pen (the free stretch)
  const f = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.key === 'f0'); const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left + 20, y: (b.y0 + b.y1) / 2 + bb.top + 10 }; });
  await page.mouse.move(f.x, f.y, { steps: 10 }); await page.waitForTimeout(300); await shot('02_boar_over_free');
  await page.mouse.up(); await page.waitForTimeout(800); await page.keyboard.type('1'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  await dragPre('gest', -1, '03_gest2'); await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('04_three_runs');
  console.log('s5', JSON.stringify(await st()));
  // insert at join: boar between runs 1,2 (join index)
  const ring = await page.evaluate(() => { const t = __flow.FL.tg; return t.map((x) => x.key); });
  await dragPre('boar', 0, '05_insert_join', { at: null });
  console.log('rings', JSON.stringify(ring));
  await close();
})();
