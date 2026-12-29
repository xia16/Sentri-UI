const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 's10c');
  const { page, shot, st, dump, clickSel, close, errs, box, txt } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  const g = await roomPt('g2'); await page.mouse.click(g.x, g.y); await page.waitForTimeout(1800);
  const info = () => page.evaluate(() => __flow.flSize());
  await page.locator('[data-pre="gest"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  let a = await box('[data-pre="gest"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  const ks = await page.evaluate(() => [...document.querySelectorAll('[data-tgt]')].map(e => e.getAttribute('data-tgt'))); console.log('tgts', JSON.stringify(ks));
  await shot('01_targets');
  const t = await box('[data-tgt="e0:end"]'); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  await shot('02_popover'); console.log((await txt()).match(/How many( more)?\?.{0,40}/)[0]);
  await page.keyboard.type('30'); await page.keyboard.press('Enter'); await page.waitForTimeout(1500); await shot('03_30'); console.log('30', JSON.stringify(await st()), JSON.stringify(await info()), (await txt()).match(/\d+ don.t fit/));
  if (await page.getByText('Make the room longer').count()) { await page.getByText('Make the room longer').first().click(); await page.waitForTimeout(2000); await shot('04_longer'); console.log('longer', JSON.stringify(await info())); }
  await clickSel('[data-fl="home"]'); await page.waitForTimeout(2000); await shot('05_farm');
  console.log('errors', errs.length);
  await close();
})();
