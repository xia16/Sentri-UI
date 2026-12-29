// skeptic S6: C4 -> Edit pen -> drag the PLACED heat lamp to the other side -> Save -> Only C4 ; C5 -> Apply to all. Checks other rooms unchanged.
const H = require('./h.cjs'); const A = require('./sk_audit.cjs');
(async () => {
  const { page, shot, box, st, close, errs } = await H.open('W_lay_move', 'sk6');
  const lanes = () => page.evaluate(() => { const g = __flow.flGeom(); return g.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.type + 'x' + u.n).join('|')).join('  '); });
  const roomsSig = () => page.evaluate(() => { const r0 = __flow.flRoom().id; return __flow.M().rooms.filter((r) => r.id !== r0).map((r) => JSON.stringify(r)).join('\n'); });
  const otherBefore = await roomsSig();
  console.log('start', await lanes());
  const pc = await page.evaluate(() => __flow.flPenScreen('C4')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1500); await shot('01_C4');
  console.log('audit run toolbar', JSON.stringify(await A.audit(page)));
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1600); await shot('02_editor');
  console.log('audit editor', JSON.stringify(await A.audit(page)));
  const heat = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.filter((p) => /lamp|mat|box|crate/.test(p.kind))));
  console.log('heat0', await heat());
  // find a pickable pixel on the placed lamp (creep group)
  const hi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => /lamp|mat|box/.test(p.kind)));
  const fs = await page.evaluate((i) => { const f = __flow, o = f.flEdObj(i), T = f.T; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const pts = []; for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) pts.push(f.flS(new T.Vector3(X, Y, Z))); const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y)); for (let a = 0; a <= 16; a++) for (let c = 0; c <= 16; c++) { const x = x0 + (x1 - x0) * a / 16 + r.left, y = y0 + (y1 - y0) * c / 16 + r.top; if (f.flEdPick(x, y) === i) return { x: x, y: y, box: [x0, y0, x1, y1] }; } return { x: -1, y: -1, box: [x0, y0, x1, y1] }; }, hi);
  console.log('lamp pick at', JSON.stringify(fs));
  // target: the other side (mirror x), same end
  const tgt = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, p = ed.parts.find((q) => /lamp|mat|box/.test(q.kind)), E = f.flE, T = f.T; const sx = p.at[1] === 'l' ? 1 : -1, sz = p.at[0] === 'b' ? -1 : 1; const v = new T.Vector3(E.group.position.x + sx * ed.w * 0.3 * 0.01, 0.1, E.group.position.z + sz * ed.l * 0.3 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(fs.x, fs.y); await page.mouse.down(); await page.mouse.move(fs.x + 10, fs.y + 3, { steps: 4 }); await page.mouse.move(tgt.x, tgt.y, { steps: 20 }); await page.waitForTimeout(500);
  await shot('03_mid_drag_placed_lamp'); await page.mouse.up(); await page.waitForTimeout(1200); await shot('04_dropped');
  console.log('heat1', await heat(), 'sel', await page.evaluate(() => __flow.FL.ed.sel));
  console.log('audit after drop', JSON.stringify(await A.audit(page)));
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(800); await shot('05_ask');
  console.log('ask', await page.evaluate(() => JSON.stringify(__flow.FL.ed.ask)), 'question cards', await page.getByText('in this run?').count());
  console.log('audit ask', JSON.stringify(await A.audit(page)));
  await page.locator('[data-fl="ed:one"]').click(); await page.waitForTimeout(2000); await shot('06_only_C4');
  console.log('after only C4:', await lanes(), '| undo', await page.evaluate(() => __flow.hist.past.length + ' ' + __flow.hist.past.map((p) => p.label).slice(-2).join(' / ')));
  console.log('other rooms unchanged:', (await roomsSig()) === otherBefore);
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => /copy|hidden/.test(t.id) || t.hidden).map((t) => t.id + (t.hidden ? '(hidden)' : '') + ':' + t.name).join(', ')));
  console.log('still asking?', await page.getByText('in this run?').count());
  console.log('audit split toolbar', JSON.stringify(await A.audit(page)));
  // let go to room zoom: does C4 differ at room zoom?
  await page.mouse.click(620, 760); await page.waitForTimeout(1500); await shot('07_room_after');
  // C5 -> edit -> move the drinker -> apply to all
  const p5 = await page.evaluate(() => __flow.flPenScreen('C5')); await page.mouse.click(p5.x, p5.y); await page.waitForTimeout(1500); await shot('08_C5');
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1600);
  const t2 = await box('[data-edpart="drinker"]');
  const tg2 = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x - ed.w * 0.5 * 0.01, 0.4, E.group.position.z + ed.l * 0.2 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(t2.x, t2.y); await page.mouse.down(); await page.mouse.move(t2.x + 40, t2.y, { steps: 5 }); await page.mouse.move(tg2.x, tg2.y, { steps: 18 }); await page.waitForTimeout(500); await shot('09_drinker_drag'); await page.mouse.up(); await page.waitForTimeout(1200); await shot('10_drinker_placed');
  console.log('parts C5', await page.evaluate(() => JSON.stringify(__flow.FL.ed.parts)));
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(800); await shot('11_ask2');
  console.log('ask2', await page.evaluate(() => JSON.stringify(__flow.FL.ed.ask)));
  await page.locator('[data-fl="ed:all"]').click(); await page.waitForTimeout(2000); await shot('12_all');
  console.log('after all:', await lanes());
  console.log('other rooms unchanged:', (await roomsSig()) === otherBefore);
  // undo once: back to only-C4 state?
  await page.keyboard.press('Control+z'); await page.waitForTimeout(1200); console.log('after undo:', await lanes()); await shot('13_undo');
  console.log('errors', errs.length, errs.slice(0, 5).join(' | '));
  await close();
})();
