// skeptic: orbit the editor camera with a real left-drag on empty floor; near walls should ghost, far walls stay
const H = require('./h.cjs');
(async () => {
  const { page, shot, close, errs } = await H.open(process.argv[2] || 'W_lay_edcrate', 'skorb_' + (process.argv[2] || 'crate'), { wait: 4500 });
  await page.mouse.move(900, 740); await page.mouse.down(); await page.mouse.move(560, 700, { steps: 30 }); await page.mouse.up(); await page.waitForTimeout(900); await shot('01_orbit');
  await page.mouse.move(400, 700); await page.mouse.down(); await page.mouse.move(400, 560, { steps: 20 }); await page.mouse.up(); await page.waitForTimeout(900); await shot('02_low');
  console.log('cam', await page.evaluate(() => JSON.stringify({ yaw: __flow.cam.yaw, pitch: __flow.cam.pitch, sel: __flow.FL.ed && __flow.FL.ed.sel })));
  console.log('errors', errs.length); await close();
})();
