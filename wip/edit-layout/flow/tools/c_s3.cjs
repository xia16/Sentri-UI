// S3: lane D with a gap: Add lane in line after D -> Continue lane D -> drag stalls -> 8 -> drag the gap to 150.  S4 then: in line after D -> New lane -> fill it
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, dragPre, clickText, clickAria, close, errs } = await H.open('W_lay_lanes4', 's3');
  await shot('01_start');
  await clickText('Add lane', true); await page.waitForTimeout(500); await shot('02_spots');
  const spots = await page.locator('[data-fl^="spot:"]').evaluateAll((l) => l.map((e) => e.getAttribute('data-fl') + '@' + Math.round(e.getBoundingClientRect().x) + ',' + Math.round(e.getBoundingClientRect().y)));
  console.log('spots', JSON.stringify(spots), 'bar:', (await page.locator('[data-flow]').innerText()).replace(/\s+/g, ' ').slice(0, 0));
  await page.locator('[data-fl="spot:3:in"]').click(); await page.waitForTimeout(700); await shot('03_choice');
  await page.locator('[data-fl="cont"]').click(); await page.waitForTimeout(1100); await shot('04_continued');
  const a = await box('[data-pre="gest"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 40, a.y + 10, { steps: 5 }); await page.waitForTimeout(500);
  const tg = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => /^c/.test(x.key)); if (!t) return null; const b = __flow.flBBox(t.poly); const bb = __flow.flEl.getBoundingClientRect(); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top }; });
  console.log('target', JSON.stringify(tg));
  await page.mouse.move(tg.x, tg.y, { steps: 12 }); await page.waitForTimeout(400); await shot('05_drag'); await page.mouse.up(); await page.waitForTimeout(900);
  await page.keyboard.type('8'); await page.waitForTimeout(400); await shot('06_typed'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('07_kept');
  console.log(JSON.stringify(await st()));
  const pill = await page.locator('[data-gap]').first().boundingBox(); console.log('pill', JSON.stringify(pill));
  if (pill) {
    const px = pill.x + pill.width / 2, py = pill.y + pill.height / 2;
    await page.mouse.move(px, py); await page.mouse.down(); await page.mouse.move(px + 18, py + 6, { steps: 6 }); await page.waitForTimeout(300); await shot('08_dragging');
    console.log('label', (await page.locator('[data-gap]').first().innerText()).trim());
    await page.mouse.move(px + 30, py + 10, { steps: 6 }); console.log('label2', (await page.locator('[data-gap]').first().innerText()).trim());
    await page.mouse.up(); await page.waitForTimeout(700); await shot('09_after');
  }
  // type 150
  const p2 = await page.locator('[data-gap]').first().boundingBox();
  await page.mouse.click(p2.x + p2.width / 2, p2.y + p2.height / 2); await page.waitForTimeout(500); await page.keyboard.type('150'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('10_150');
  console.log(JSON.stringify(await page.evaluate(() => { const g = __flow.flGeom(); return g.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.n + (u.gap ? '@' + u.gap : '')).join('|')); })));
  console.log(JSON.stringify(await page.evaluate(() => (__flow.Dv().room.g2.pens || []).filter((p) => p.code[0] === 'D').map((p) => p.code).join(','))));
  console.log('errors', errs.length); await close();
})();
