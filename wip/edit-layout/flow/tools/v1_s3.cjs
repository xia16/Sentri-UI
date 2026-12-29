const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_lanes4', 's3');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box, txt } = S;
  await clickSel('[data-fl="addlane"]');
  await clickSel('[data-fl="spot:3:in"]'); await shot('02_choice'); await dump('choice');
  console.log(JSON.stringify(await st()));
  await clickSel('[data-fl="cont"]'); await shot('03_continued'); await dump('continued');
  console.log(JSON.stringify(await st()));
  // drag Gestation stall onto the pending segment
  await page.locator('[data-pre="gest"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  await shot('04_drag_targets'); await dump('targets');
  const tg = await page.evaluate(() => __flow.FL.tg.map((x) => x.key)); console.log('targets', JSON.stringify(tg));
  const c = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => /^c/.test(x.key)) || __flow.FL.tg[__flow.FL.tg.length-1]; const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { k: t.key, x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  console.log('drop at', JSON.stringify(c));
  await page.mouse.move(c.x, c.y, { steps: 20 }); await page.waitForTimeout(400); await shot('05_over_segment');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('06_popover');
  console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('8'); await page.waitForTimeout(500); await shot('07_typed8');
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('08_added'); await dump('added');
  console.log(JSON.stringify(await st()));
  const labels = await page.evaluate(() => [...__flow.labels.values()].filter(L => L.vis && L.kind === 'pen').map(L => L.el.textContent).join(','));
  console.log('pen labels', labels);
  // gap pill drag (real mouse) along lane direction
  const g = await box('[data-gap]'); console.log('pill', await page.locator('[data-gap]').innerText(), JSON.stringify(g.b));
  const dir = await page.evaluate(() => { const L = __flow.flLane(__flow.flGeom(), 3), rm = __flow.flRm(); const sc = __flow.flScale(rm, L.um, L.runs[1].v0); const n = Math.hypot(sc.vx, sc.vy); return { x: sc.vx / n, y: sc.vy / n, pxcm: n }; });
  console.log('dir', JSON.stringify(dir));
  await page.mouse.move(g.x, g.y); await page.mouse.down();
  for (let i = 1; i <= 30; i++) { await page.mouse.move(g.x + dir.x * i, g.y + dir.y * i); await page.waitForTimeout(15); }
  await page.waitForTimeout(300); console.log('mid pill', await page.locator('[data-gap]').innerText()); await shot('09_gap_drag');
  await page.mouse.up(); await page.waitForTimeout(800); await shot('10_gap_after');
  console.log('after drag', JSON.stringify(await st()), await page.locator('[data-gap]').innerText());
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
