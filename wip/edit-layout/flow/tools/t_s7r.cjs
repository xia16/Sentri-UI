// S7: + New pen type -> from Farrowing crate -> add a creep box, move the feeder -> name it -> Save -> drag it onto a lane -> 6
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, dragPre, close, errs } = await H.open("W_lay_drag", "s7r");
  const proj = (js) => page.evaluate(js);
  await page.locator('[data-fl="np:open"]').click(); await page.waitForTimeout(900); await shot('01_picker');
  await page.locator('[data-fl="np:pick:crate"]').click(); await page.waitForTimeout(1600); await shot('02_editor_new');
  // creep box: drag to the front-right corner
  const corner = (fx, fz) => page.evaluate(([fx, fz]) => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + fx * ed.w * 0.38 * 0.01, 0.1, E.group.position.z + fz * ed.l * 0.38 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [fx, fz]);
  const dragTile = async (kind, to, name) => { const t = await box('[data-edpart="' + kind + '"]'); await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 18 }); await page.waitForTimeout(450); if (name) await shot(name); await page.mouse.up(); await page.waitForTimeout(800); };
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : ''))));
  console.log('parts0', await parts());
  await dragTile('box', await corner(1, 1), '03_box_drag'); console.log('after box', await parts()); await shot('04_box_placed');
  // move the feeder: press on the placed feeder (model) and drag to the right wall
  const fi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'feeder'));
  const fs = await page.evaluate((i) => { const f = __flow, o = f.flEdObj(i), T = f.T; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const lo = f.flS(new T.Vector3(b.min.x, b.min.y, b.min.z)), hi = f.flS(new T.Vector3(b.max.x, b.max.y, b.max.z)); const x0 = Math.min(lo.x, hi.x), x1 = Math.max(lo.x, hi.x), y0 = Math.min(lo.y, hi.y), y1 = Math.max(lo.y, hi.y); for (let a = 0; a <= 12; a++) for (let c = 0; c <= 12; c++) { const x = x0 + (x1 - x0) * a / 12 + r.left, y = y0 + (y1 - y0) * c / 12 + r.top; if (f.flEdPick(x, y) === i) return { x: x, y: y }; } return { x: -1, y: -1 }; }, fi);
  const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.49 * 0.01, 0.2, E.group.position.z - ed.l * 0.1 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(fs.x, fs.y); await page.mouse.down(); await page.mouse.move(fs.x + 12, fs.y + 4, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 18 }); await page.waitForTimeout(400); await shot('05_feeder_drag'); await page.mouse.up(); await page.waitForTimeout(800);
  console.log('after feeder', await parts()); await shot('06_feeder_moved');
  await page.locator('[data-fl-in="edname"]').click(); await page.keyboard.type('Our crate'); await page.waitForTimeout(300); await shot('07_named');
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(1800); await shot('08_saved_tray');
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => t.mine).map((t) => t.id + ' base=' + t.base + ' parts=' + (t.parts || []).length).join(';')), 'new', await page.evaluate(() => __flow.FL.newType));
  // drag it onto a lane
  await dragPre('our-crate', 0, '09_drag_to_lane');
  console.log('state', JSON.stringify(await st()));
  await page.keyboard.press('Control+a').catch(() => {});
  await page.locator('[data-fl-in="n"]').fill('6').catch(async () => { await page.keyboard.type('6'); }); await page.waitForTimeout(900); await shot('10_six');
  await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('11_done');
  console.log('final', JSON.stringify(await st()), 'newType', await page.evaluate(() => __flow.FL.newType)); console.log('errors', errs.length); await close();
})();
