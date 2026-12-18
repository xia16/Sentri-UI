const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's2');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box } = S;
  const dragTo = async (pre, tgtSel, mid) => {
    await page.locator('[data-pre="' + pre + '"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
    const a = await box('[data-pre="' + pre + '"]');
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
    if (mid) { await shot(mid + '_a'); await dump(mid); }
    const t = await box(tgtSel); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(400); if (mid) await shot(mid + '_b');
    await page.mouse.up(); await page.waitForTimeout(900);
  };
  // S1 replay
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  await dragTo('crate', '[data-tgt]'); await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000);
  // S2
  await clickSel('[data-fl="addlane"]'); await shot('01_spots'); await dump('spots');
  await clickSel('[data-fl="spot:0:right"]'); await shot('02_laneB'); await dump('laneB');
  console.log(JSON.stringify(await st()));
  // drag crate: target should be lane B (empty lane body)
  await page.locator('[data-pre="crate"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const a = await box('[data-pre="crate"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  await shot('03_drag_targets'); await dump('targets');
  const tB = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.key === 'l1'); const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  await page.mouse.move(tB.x, tB.y, { steps: 20 }); await page.waitForTimeout(400); await shot('04_over_B');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('05_popover');
  console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('06_B12');
  console.log(JSON.stringify(await st()));
  const pb = await page.evaluate(() => window.__flow.flPenScreen('B4')); console.log('B4 at', JSON.stringify(pb));
  await page.mouse.click(pb.x, pb.y); await page.waitForTimeout(1600); await shot('07_run'); await dump('run');
  console.log(JSON.stringify(await st()));
  await page.getByText('Mirrored pairs', { exact: true }).click(); await page.waitForTimeout(1400); await shot('08_mirrored');
  console.log(JSON.stringify(await st()));
  const pat = await page.evaluate(() => JSON.stringify(__flow.flRoom().lanes.map(l => (l.runs||[]).map(r => r.pattern || l.pattern || 'same'))));
  console.log('patterns', pat);
  // zoom in on a pair to see mirroring
  // click empty floor (zoom back out)
  await page.mouse.click(520, 625); await page.waitForTimeout(1500); await shot('10_empty_click');
  console.log(JSON.stringify(await st()));
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
