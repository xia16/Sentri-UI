const V = require('./v1h.cjs');
(async () => {
  const board = process.argv[2] || 'W_lay_roomcrate';
  const S = await V.open(board, 'zoom2_' + board);
  const { page, shot, st, dump, clickSel, close, errs, box } = S;
  await shot('0');
  for (let i = 1; i <= 3; i++) { await clickSel('[aria-label="Zoom in"]'); await page.waitForTimeout(900); }
  await page.waitForTimeout(1500); await shot('zoom3');
  for (let i = 1; i <= 2; i++) { await clickSel('[aria-label="Zoom in"]'); await page.waitForTimeout(900); }
  await page.waitForTimeout(1500); await shot('zoom5');
  console.log('errors', errs.length);
  await close();
})();
