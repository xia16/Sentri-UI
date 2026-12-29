const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's1');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box } = S;
  await clickSel('[data-fl="addlane"]');
  await clickSel('[data-fl="spot:first"]'); await shot('02_laneA'); await dump('laneA');
  console.log(JSON.stringify(await st()));
  // scroll tray with the wheel to show Farrowing crate
  await page.mouse.move(1170, 500); await page.mouse.wheel(0, 300); await page.waitForTimeout(500); await shot('03_tray_scrolled');
  const a = await box('[data-pre="crate"]'); console.log('crate tile', JSON.stringify(a.b));
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  await shot('04_drag_started'); await dump('drag started');
  const t = await box('[data-tgt]'); console.log('tgt', JSON.stringify(t.b));
  await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(400); await shot('05_over_lane');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('06_popover'); await dump('popover');
  console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('12'); await page.waitForTimeout(600); await shot('07_typed12');
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('08_done12'); await dump('after 12');
  console.log(JSON.stringify(await st()));
  console.log('pigs', JSON.stringify(await S.pigs()));
  console.log('errors', errs.length);
  await close();
})();
