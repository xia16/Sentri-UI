const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's8');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box, txt } = S;
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '') + (p.pos != null ? ':' + p.pos : ''))) + ' size ' + __flow.FL.ed.w + 'x' + __flow.FL.ed.l);
  const floorPt = (fx, fz, y) => page.evaluate(([fx, fz, y]) => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + fx * ed.w * 0.01, y || 0.05, E.group.position.z + fz * ed.l * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [fx, fz, y]);
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  await page.locator('[data-pre="gstalls"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const a = await box('[data-pre="gstalls"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
  const t = await box('[data-tgt]'); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(400); await shot('01_over_lane');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('02_popover'); console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('2'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('03_two');
  console.log(JSON.stringify(await st()));
  const pc = await page.evaluate(() => __flow.flPenScreen('A1')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1600); await shot('04_run'); await dump('run');
  await clickSel('[data-fl="ed:edit"]'); await page.waitForTimeout(1400); await shot('05_editor'); await dump('editor');
  console.log('parts0', await parts());
  const banks = await page.evaluate(() => __flow.FL.ed.parts.filter(p => p.kind === 'stalls').map(p => p.at));
  const other = banks.includes('left') ? 0.46 : -0.46;
  const tile = await box('[data-edpart="stalls"]'); const to = await floorPt(other, 0, 0.05);
  await page.mouse.move(tile.x, tile.y); await page.mouse.down(); await page.mouse.move(tile.x + 30, tile.y, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 20 }); await page.waitForTimeout(500); await shot('06_stalls_mid');
  await page.mouse.up(); await page.waitForTimeout(1000); await shot('07_stalls_placed'); await dump('placed');
  console.log('parts1', await parts());
  // set 6 via the bar
  for (let i = 0; i < 6; i++) { const plus = await page.locator('[data-fl="ed:n:1"], [data-fl="ed:nplus"], [data-fl="ed:n+"]').count(); if (!plus) break; const n = await page.evaluate(() => { const p = __flow.FL.ed.parts[__flow.FL.ed.sel]; return p && p.n; }); if (n >= 6) break; await clickSel('[data-fl="ed:n:1"], [data-fl="ed:nplus"], [data-fl="ed:n+"]'); }
  console.log('parts2', await parts()); await shot('08_six');
  await clickSel('[data-fl="ed:save"]'); await page.waitForTimeout(600); await shot('09_ask'); await dump('ask');
  await clickSel('[data-fl="ed:all"]'); await page.waitForTimeout(1800); await shot('10_all');
  console.log('final', JSON.stringify(await st()));
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => /copy|gstalls/.test(t.id)).map((t) => t.id + (t.hidden ? '(h)' : '') + ' parts=' + JSON.stringify((t.parts || []).map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '')))).join(' ; ')));
  await page.mouse.click(600, 640); await page.waitForTimeout(1500); await shot('11_room');
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
