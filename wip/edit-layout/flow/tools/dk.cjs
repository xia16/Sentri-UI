// drag a tray tile onto the drop target with this key (real mouse); returns after the drop
module.exports = async (page, shot, id, keyRe, name) => {
  await page.locator('[data-pre="' + id + '"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(150);
  const a = await page.locator('[data-pre="' + id + '"]').boundingBox(); const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
  await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move(ax - 30, ay + 5, { steps: 4 }); await page.waitForTimeout(400);
  const tg = await page.evaluate((re) => { const t = __flow.FL.tg.find((x) => new RegExp(re).test(x.key)); if (!t) return null; const bb = __flow.flEl.getBoundingClientRect(); if (t.poly) { const b = __flow.flBBox(t.poly); return { x: (b.x0 + b.x1) / 2 + bb.left, y: (b.y0 + b.y1) / 2 + bb.top, key: t.key }; } return { x: t.x + bb.left, y: t.y + bb.top, key: t.key }; }, keyRe);
  if (!tg) { await page.mouse.up(); throw new Error('no target ' + keyRe); }
  await page.mouse.move(tg.x, tg.y, { steps: 14 }); await page.waitForTimeout(350); if (name) await shot(name);
  await page.mouse.up(); await page.waitForTimeout(700); return tg.key;
};
