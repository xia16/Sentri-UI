const H = require('./h.cjs');
(async () => {
  const { page, shot, close } = await H.open('W_lay_farm', 'farm');
  const c = await page.evaluate(() => { const a = [...document.querySelectorAll('canvas')][0].getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; });
  await page.mouse.click(c.x + c.w * 0.53, c.y + c.h * 0.37); await page.waitForTimeout(1800); await shot('1_room');
  console.log(JSON.stringify(await page.evaluate(() => ({ view: __flow.ui().view, room: __flow.ui().roomId }))));
  for (let i = 0; i < 4; i++) { await page.locator('[aria-label="Zoom in"]').first().click().catch(() => {}); await page.waitForTimeout(500); }
  await shot('2_zoom');
  await close();
})();
