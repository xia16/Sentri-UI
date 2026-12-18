// skeptic: Edit pen on a run of one pen (the split A4): Save asks nothing; check what the toolbar and tray show after
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, close, errs } = await H.open('W_lay_edsplit', 'sk1p', { wait: 4500 });
  console.log('start', JSON.stringify(await st()));
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1700); await shot('01_editor');
  console.log('editing type', await page.evaluate(() => __flow.FL.ed.typeId + ' name ' + __flow.FL.ed.name));
  const t = await box('[data-edpart="mat"]');
  const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.3 * 0.01, 0.1, E.group.position.z - ed.l * 0.3 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 16 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(1200); await shot('02_mat');
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(400); console.log('asked?', await page.getByText('in this run?').count()); await page.waitForTimeout(2000); await shot('03_saved');
  console.log('after', JSON.stringify(await st()));
  console.log('hidden types', await page.evaluate(() => __flow.M().types.filter((t) => t.hidden).map((t) => t.id + ':' + t.name).join(', ')));
  console.log('errors', errs.length); await close();
})();
