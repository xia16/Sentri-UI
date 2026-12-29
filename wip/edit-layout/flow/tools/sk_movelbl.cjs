// skeptic: after a real lane move (drag lane B's letter), does the "cm to" label go away?
const H = require('./h.cjs');
(async () => {
  const { page, shot, st, close, errs } = await H.open('W_lay_roomcrate', 'skmv', { wait: 4000 });
  const letter = async (n) => page.evaluate((n) => { const L = [...__flow.labels.values()].find((x) => x.kind === 'lane' && x.lane === n && x.roomId === __flow.ui().roomId); const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, n);
  const lb = await letter(1); await page.mouse.click(lb.x, lb.y); await page.waitForTimeout(900);
  const lb2 = await letter(1); await page.mouse.move(lb2.x, lb2.y); await page.mouse.down();
  for (let i = 1; i <= 30; i++) { await page.mouse.move(lb2.x + i * 0.6, lb2.y + i * 2.2); await page.waitForTimeout(12); }
  await page.waitForTimeout(300); await shot('01_moving'); await page.mouse.up(); await page.waitForTimeout(900); await shot('02_released');
  const pc = await page.evaluate(() => __flow.flPenScreen('A3')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1500); await shot('03_pen_clicked');
  console.log('labels with cm', await page.getByText('cm to').count(), JSON.stringify(await st()));
  console.log('errors', errs.length); await close();
})();
