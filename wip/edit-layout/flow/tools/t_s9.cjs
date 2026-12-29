const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, close } = await H.open('W_lay_farm', 's9');
  await shot('01_farm_edit');
  const c = await page.evaluate(() => { const a = [...document.querySelectorAll('canvas')][0].getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; });
  await page.mouse.click(c.x + c.w * 0.53, c.y + c.h * 0.37); await page.waitForTimeout(1800); await shot('02_room_open');
  console.log('room', await page.evaluate(() => __flow.ui().roomId + ' ' + __flow.ui().view));
  // click a grey neighbour: Room 2 (find via screen of its centre)
  const r2 = await page.evaluate(() => { const rm = __flow.rooms.find((x) => x.id === 'fr2'); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; });
  console.log('fr2 centre', JSON.stringify(r2));
  await page.mouse.click(r2.x, r2.y); await page.waitForTimeout(1800); await shot('03_after_grey_click');
  console.log('after grey', await page.evaluate(() => __flow.ui().roomId + ' ' + __flow.ui().view));
  await page.mouse.click(700, 700); await page.waitForTimeout(1500); await shot('04_ground');
  console.log('after ground', await page.evaluate(() => __flow.ui().roomId + ' ' + __flow.ui().view));
  await page.mouse.click(700, 760); await page.waitForTimeout(1500); await shot('05_ground2');
  console.log('after ground2', await page.evaluate(() => __flow.ui().roomId + ' ' + __flow.ui().view + ' ' + __flow.ui().secId + ' ' + __flow.ui().zoneId));
  await close();
})();
