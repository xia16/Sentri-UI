const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's10');
  const { page, shot, st, dump, clickSel, close, errs, box, txt } = S;
  const info = () => page.evaluate(() => { const f = __flow, r = f.flRoom(); return { size: f.flSize(), outline: JSON.stringify(r.outline) }; });
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  // 1. drop on nothing
  await page.locator('[data-pre="gest"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  let a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.mouse.move(500, 700, { steps: 20 }); await page.waitForTimeout(400); await shot('01_over_nothing');
  await page.mouse.up(); await page.waitForTimeout(250); await shot('02_dropped_nothing'); await page.waitForTimeout(900); await shot('03_after_nothing');
  console.log('after nothing', JSON.stringify(await st()), (await txt()).slice(-80));
  // 2. gest, type 40 (holds ~30)
  a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(300);
  const t = await box('[data-tgt]'); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  await shot('04_popover'); console.log('popover txt', (await txt()).match(/How many\?.{0,40}/));
  await page.keyboard.type('40'); await page.waitForTimeout(700); await shot('05_typed40'); console.log('typed40', JSON.stringify(await st()), JSON.stringify(await info()));
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('06_40_kept'); await dump('40 kept');
  console.log('after enter', JSON.stringify(await st()), JSON.stringify(await info()));
  const tx = await txt(); console.log('text', tx.match(/.{0,30}don.t fit.{0,40}/));
  // undo the 40
  await clickSel('[data-fl="undo"]'); await page.waitForTimeout(800); await shot('07_undo40'); console.log('undo40', JSON.stringify(await st()));
  await clickSel('[data-fl="redo"]'); await page.waitForTimeout(800); console.log('redo40', JSON.stringify(await st()));
  // Make the room longer
  const ml = await page.getByText('Make the room longer').count(); console.log('make longer buttons', ml);
  if (ml) { await page.getByText('Make the room longer').first().click(); await page.waitForTimeout(1500); await shot('08_longer'); console.log('longer', JSON.stringify(await st()), JSON.stringify(await info())); await clickSel('[data-fl="undo"]'); await page.waitForTimeout(800); await shot('09_undo_longer'); console.log('undo longer', JSON.stringify(await st()), JSON.stringify(await info())); }
  // 3. delete a run
  const pc = await page.evaluate(() => __flow.flPenScreen('A6')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1500); await shot('10_run');
  await clickSel('[data-fl="delrun"]'); await page.waitForTimeout(1000); await shot('11_deleted'); await dump('deleted'); console.log('deleted', JSON.stringify(await st()), (await txt()).slice(-80));
  await clickSel('[data-fl="undo"]'); await page.waitForTimeout(1000); await shot('12_undo_delete'); console.log('undo delete', JSON.stringify(await st()));
  // 4. Esc on the count popover takes the run out
  a = await box('[data-pre="free"]').catch(() => null);
  await page.locator('[data-pre="free"]').scrollIntoViewIfNeeded(); a = await box('[data-pre="free"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(300);
  const ks = await page.evaluate(() => [...document.querySelectorAll('[data-tgt]')].map(e => e.getAttribute('data-tgt')));
  console.log('tgts', JSON.stringify(ks));
  const t2 = await box('[data-tgt]'); await page.mouse.move(t2.x, t2.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900); await shot('13_popover2');
  await page.keyboard.press('Escape'); await page.waitForTimeout(900); await shot('14_esc'); console.log('esc', JSON.stringify(await st()));
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
