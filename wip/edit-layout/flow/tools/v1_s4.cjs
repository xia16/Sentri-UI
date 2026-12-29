const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_lanes4', 's4');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box, txt } = S;
  await clickSel('[data-fl="addlane"]');
  await clickSel('[data-fl="spot:3:in"]');
  await clickSel('[data-fl="newin"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(400); await shot('01_newlane'); await dump('newlane');
  console.log(JSON.stringify(await st()));
  await page.locator('[data-pre="free"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const a = await box('[data-pre="free"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  await shot('02_targets'); await dump('targets');
  const c = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.key === 'l4'); if (!t) return null; const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  console.log('E target', JSON.stringify(c));
  await page.mouse.move(c.x, c.y, { steps: 20 }); await page.waitForTimeout(400); await shot('03_over_E');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('04_popover');
  await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('05_E_filled');
  console.log(JSON.stringify(await st()));
  const labels = await page.evaluate(() => [...__flow.labels.values()].filter(L => L.vis && (L.kind === 'pen' || L.kind === 'lane')).map(L => L.el.textContent).join(','));
  console.log('labels', labels);
  // Undo then redo
  await clickSel('[data-fl="undo"]'); await shot('06_undo'); console.log('undo', JSON.stringify(await st()));
  await clickSel('[data-fl="redo"]'); await shot('07_redo'); console.log('redo', JSON.stringify(await st()));
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
