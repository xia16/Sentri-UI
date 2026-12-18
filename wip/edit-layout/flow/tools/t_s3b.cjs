const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_choice', 's3b');
  await shot('01_choice');
  await page.locator('[data-fl="cont"]').click(); await page.waitForTimeout(1000); await shot('02_continued');
  console.log('after continue', JSON.stringify(await st()));
  // drag stalls onto pending segment
  const a = await box('[data-pre="gest"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 40, a.y + 10, { steps: 5 }); await page.waitForTimeout(500);
  const tg = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.key === 'c3'); if (!t) return null; const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  console.log('cont target', JSON.stringify(tg));
  await page.mouse.move(tg.x, tg.y, { steps: 12 }); await page.waitForTimeout(400); await shot('03_drag_cont');
  await page.mouse.up(); await page.waitForTimeout(900);
  console.log('field', await page.evaluate(() => { const i = document.activeElement; return i.tagName + ' ' + i.value + ' ' + i.selectionStart + '-' + i.selectionEnd; }));
  await page.keyboard.type('8'); await page.waitForTimeout(400); await shot('04_typed8');
  console.log('typed 8', JSON.stringify(await st()));
  await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await shot('05_8_added');
  // gap pill: drag to 150
  const g = await box('[data-gap]'); console.log('pill', await page.locator('[data-gap]').innerText());
  await page.mouse.move(g.x, g.y); await page.mouse.down();
  const dir = await page.evaluate(() => { const L = __flow.flLane(__flow.flGeom(), 3), rm = __flow.flRm(); const sc = __flow.flScale(rm, L.um, L.runs[1].v0); const n = Math.hypot(sc.vx, sc.vy); return { x: sc.vx / n, y: sc.vy / n }; });
  for (let i = 1; i <= 40; i++) { await page.mouse.move(g.x + dir.x * (i), g.y + dir.y * (i)); await page.waitForTimeout(15); }
  { const pb = await box('[data-gap]'); console.log('TRACK mouse', Math.round(g.x + dir.x * 40), Math.round(g.y + dir.y * 40), 'pill', Math.round(pb.x), Math.round(pb.y)); }
  await page.waitForTimeout(300); console.log('mid pill', await page.locator('[data-gap]').innerText()); await shot('06_gap_drag');
  await page.mouse.up(); await page.waitForTimeout(700);
  console.log('after drag', JSON.stringify(await st()));
  // click the pill to type
  const g2 = await box('[data-gap]'); await page.mouse.click(g2.x, g2.y); await page.waitForTimeout(600); await shot('07_gap_edit');
  await page.keyboard.type('150'); await page.keyboard.press('Enter'); await page.waitForTimeout(800); await shot('08_gap_150');
  console.log('final', JSON.stringify(await st()));
  // squeeze under 40 by drag
  const g3 = await box('[data-gap]'); await page.mouse.move(g3.x, g3.y); await page.mouse.down();
  for (let i = 1; i <= 220; i += 4) { await page.mouse.move(g3.x - dir.x * i, g3.y - dir.y * i); await page.waitForTimeout(8); }
  await page.waitForTimeout(300); console.log('squeezed pill', await page.locator('[data-gap]').count() ? await page.locator('[data-gap]').innerText() : 'none'); await shot('09_squeeze');
  await page.mouse.up(); await page.waitForTimeout(800); await shot('10_joined');
  console.log('joined', JSON.stringify(await st()), (await txt()).slice(-50));
  await close();
})();
