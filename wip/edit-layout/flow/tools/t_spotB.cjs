const H = require('./h.cjs');
(async () => {
  const { page, shot, close } = await H.open('W_lay_spots', 'spotB');
  const w0 = await page.evaluate(() => { const g = __flow.flGeom(); return [g.W, g.lanes.length]; });
  const dots = await page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot:"]')].map((b) => b.getAttribute('data-fl')));
  console.log('before', w0, dots);
  const k = dots.find((d) => /^spot:1:/.test(d)); const b = await page.locator('[data-fl="' + k + '"]').first().boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1500); await shot('after_' + k.replace(/:/g, '_'));
  console.log('after', k, await page.evaluate(() => { const g = __flow.flGeom(); return [g.W, g.lanes.length, g.lanes.map((l) => l.name)]; }));
  await close();
})();
