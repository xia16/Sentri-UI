const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 'dbg');
  const { page, st, clickSel, close, errs, dump } = S;
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  console.log('focus1', JSON.stringify(await S.focus()));
  await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  console.log('focus2', JSON.stringify(await S.focus()), JSON.stringify(await st()));
  await dump('after');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
