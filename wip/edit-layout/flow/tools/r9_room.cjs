const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_roomcrate', 'rc'); const { page, shot, close, errs } = S;
  await page.waitForTimeout(6000); await shot('01');
  await page.mouse.move(600, 420); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(250); } await page.waitForTimeout(1800); await shot('02_closer');
  console.log('errors', errs.length); await close();
})();
