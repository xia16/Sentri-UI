// S6: click C4 -> Edit pen -> drag the heat lamp to the other side -> Save -> Only C4 ; then C5 (now next to it) -> Apply to all
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, close, errs } = await H.open('W_lay_move', 's6');
  const lanes = async () => page.evaluate(() => { const f = __flow, g = f.flGeom(); return g.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.type + 'x' + u.n).join('|')).join('  '); });
  console.log('start', await lanes());
  const pc = await page.evaluate(() => __flow.flPenScreen('C4')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1500); await shot('01_C4_run');
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1400); await shot('02_editor');
  const lampBefore = await page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.filter((p) => /lamp|mat|box/.test(p.kind))));
  // drag the heat lamp from the tray to the other side of the pen (the opposite corner column)
  const tile = await box('[data-edpart="lamp"]');
  const tgt = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, p = ed.parts.find((q) => /lamp|mat|box/.test(q.kind)), E = f.flE; const T = f.T; const W = ed.w, L = ed.l, sx = p.at[1] === 'l' ? 1 : -1, sz = p.at[0] === 'b' ? -1 : 1; const v = new T.Vector3(E.group.position.x + sx * W * 0.3 * 0.01, 0.1, E.group.position.z + sz * L * 0.3 * 0.01); const q = f.flS(v); const r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(tile.x, tile.y); await page.mouse.down(); await page.mouse.move(tile.x + 40, tile.y, { steps: 5 }); await page.mouse.move(tgt.x, tgt.y, { steps: 18 }); await page.waitForTimeout(500);
  await shot('03_mid_drag'); await page.mouse.up(); await page.waitForTimeout(900); await shot('04_dropped');
  console.log('lamp', lampBefore, '->', await page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.filter((p) => /lamp|mat|box/.test(p.kind)))));
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(700); await shot('05_ask');
  await page.locator('[data-fl="ed:one"]').click(); await page.waitForTimeout(1800); await shot('06_only_C4');
  console.log('after only C4:', await lanes(), '| undo steps', await page.evaluate(() => __flow.hist.past.length));
  const types = await page.evaluate(() => __flow.M().types.map((t) => t.id + (t.hidden ? '(hidden)' : '') + ':' + (t.name)).join(', ')); console.log('types', types);
  // C5 next: Apply to all
  const p5 = await page.evaluate(() => __flow.flPenScreen('C5')); await page.mouse.click(p5.x, p5.y); await page.waitForTimeout(1300);
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1400);
  const t2 = await box('[data-edpart="drinker"]');
  const tg2 = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.5 * 0.01, 0.4, E.group.position.z - ed.l * 0.1 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(t2.x, t2.y); await page.mouse.down(); await page.mouse.move(t2.x + 40, t2.y, { steps: 5 }); await page.mouse.move(tg2.x, tg2.y, { steps: 18 }); await page.waitForTimeout(400); await shot('07_C5_drag_drinker'); await page.mouse.up(); await page.waitForTimeout(800);
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(600); await shot('08_ask2');
  const ask = await page.evaluate(() => JSON.stringify(__flow.FL.ed.ask)); console.log('ask', ask);
  await page.locator('[data-fl="ed:all"]').click(); await page.waitForTimeout(1800); await shot('09_all');
  console.log('after apply all:', await lanes());
  console.log('errors', errs.length);
  await close();
})();
