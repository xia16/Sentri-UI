const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_move', 's6');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box, txt } = S;
  const lanes = () => page.evaluate(() => __flow.flGeom().lanes.map((l) => l.name + ':' + l.runs.map((u) => u.type + 'x' + u.n).join('|')).join('  '));
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : ''))));
  // find a part's screen point (pickable)
  const partPt = (kind) => page.evaluate((kind) => { const f = __flow, i = f.FL.ed.parts.findIndex((p) => p.kind === kind); if (i < 0) return null; const o = f.flEdObj(i), T = f.T; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const cs = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) cs.push(f.flS(new T.Vector3(x, y, z))); const x0 = Math.min(...cs.map(c => c.x)), x1 = Math.max(...cs.map(c => c.x)), y0 = Math.min(...cs.map(c => c.y)), y1 = Math.max(...cs.map(c => c.y)); for (let a = 0; a <= 14; a++) for (let c = 0; c <= 14; c++) { const x = x0 + (x1 - x0) * a / 14 + r.left, y = y0 + (y1 - y0) * c / 14 + r.top; if (f.flEdPick(x, y) === i) return { i, x, y, box: [x0 + r.left, y0 + r.top, x1 + r.left, y1 + r.top] }; } return { i, x: -1, y: -1 }; }, kind);
  const floorPt = (fx, fz, y) => page.evaluate(([fx, fz, y]) => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + fx * ed.w * 0.01, y || 0.05, E.group.position.z + fz * ed.l * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [fx, fz, y]);
  console.log('start', await lanes());
  const pc = await page.evaluate(() => __flow.flPenScreen('C4')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1600); await shot('01_C4_run'); await dump('run');
  await clickSel('[data-fl="ed:edit"]'); await page.waitForTimeout(1200); await shot('02_editor'); await dump('editor');
  console.log('parts0', await parts());
  const lamp = await partPt('lamp'); console.log('lamp at', JSON.stringify(lamp));
  const ed = await page.evaluate(() => ({ w: __flow.FL.ed.w, l: __flow.FL.ed.l }));
  console.log('ed size', JSON.stringify(ed));
  // other side: mirror x of lamp
  const lampAt = await page.evaluate(() => __flow.FL.ed.parts.find(p => p.kind === 'lamp').at);
  const tx = lampAt[1] === 'l' ? 0.36 : -0.36, tz = lampAt[0] === 'f' ? 0.36 : -0.36;
  const to = await floorPt(tx, tz, 0.1); console.log('to', JSON.stringify(to), 'lampAt', lampAt);
  await page.mouse.move(lamp.x, lamp.y); await page.mouse.down(); await page.mouse.move(lamp.x + 10, lamp.y + 4, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 20 }); await page.waitForTimeout(500); await shot('03_lamp_mid_drag');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('04_lamp_dropped'); await dump('dropped');
  console.log('parts1', await parts());
  await clickSel('[data-fl="ed:save"]'); await page.waitForTimeout(500); await shot('05_ask'); await dump('ask');
  await clickSel('[data-fl="ed:one"]'); await page.waitForTimeout(1800); await shot('06_only_C4');
  console.log('after only C4:', await lanes(), JSON.stringify(await st()));
  await page.mouse.click(600, 610); await page.waitForTimeout(1500); await shot('07_room_after'); console.log('after empty click', JSON.stringify(await st()));
  console.log('types', await page.evaluate(() => __flow.M().types.filter(t => /crate/.test(t.id)).map((t) => t.id + (t.hidden ? '(hidden)' : '') + ':' + t.name).join(', ')));
  // C5 -> Apply to all
  const p5 = await page.evaluate(() => __flow.flPenScreen('C5')); await page.mouse.click(p5.x, p5.y); await page.waitForTimeout(1600); await shot('08_C5_run'); await dump('C5 run');
  await clickSel('[data-fl="ed:edit"]'); await page.waitForTimeout(1200); await shot('09_C5_editor');
  console.log('C5 parts', await parts());
  const dr = await partPt('drinker'); console.log('drinker', JSON.stringify(dr));
  const dAt = await page.evaluate(() => __flow.FL.ed.parts.find(p => p.kind === 'drinker'));
  console.log('drinker part', JSON.stringify(dAt));
  const to2 = await floorPt(0.0, dAt.at === 'front' ? -0.5 : 0.5, 0.3);
  await page.mouse.move(dr.x, dr.y); await page.mouse.down(); await page.mouse.move(dr.x + 10, dr.y + 4, { steps: 4 }); await page.mouse.move(to2.x, to2.y, { steps: 20 }); await page.waitForTimeout(500); await shot('10_drinker_mid');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('11_drinker_dropped');
  console.log('C5 parts after', await parts());
  await clickSel('[data-fl="ed:save"]'); await page.waitForTimeout(500); await shot('12_ask2'); await dump('ask2');
  await clickSel('[data-fl="ed:all"]'); await page.waitForTimeout(1800); await shot('13_all');
  console.log('after apply all:', await lanes(), JSON.stringify(await st()));
  await page.mouse.click(600, 610); await page.waitForTimeout(1500); await shot('14_room_after'); console.log('after empty click', JSON.stringify(await st()));
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
