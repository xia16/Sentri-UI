// skeptic S7: + New pen type -> Farrowing crate -> creep box -> move the placed feeder -> name -> Save -> drag onto a lane -> 6
const H = require('./h.cjs'); const A = require('./sk_audit.cjs');
(async () => {
  const { page, shot, box, st, dragPre, close, errs } = await H.open(process.argv[2] || 'W_lay_roomcrate', 'sk7');
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : ''))) + ' ' + __flow.FL.ed.w + 'x' + __flow.FL.ed.l);
  await page.getByText('New pen type').last().click(); await page.waitForTimeout(1200); await shot('01_picker');
  console.log('audit picker', JSON.stringify(await A.audit(page)));
  await page.locator('[data-fl="np:pick:crate"]').click(); await page.waitForTimeout(1800); await shot('02_editor_new');
  console.log('audit new editor', JSON.stringify(await A.audit(page)));
  console.log('parts0', await parts());
  // Save with no name
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(600); await shot('03_save_noname');
  console.log('err', await page.evaluate(() => __flow.FL.ed.err));
  const corner = (fx, fz) => page.evaluate(([fx, fz]) => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + fx * ed.w * 0.38 * 0.01, 0.1, E.group.position.z + fz * ed.l * 0.38 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [fx, fz]);
  // creep box to the back-right corner (where the crate is not)
  const t = await box('[data-edpart="box"]'); const to = await corner(1, -1);
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 20 }); await page.waitForTimeout(500); await shot('04_box_mid'); await page.mouse.up(); await page.waitForTimeout(1300); await shot('05_box_placed');
  console.log('after box', await parts());
  // the placed feeder: find a pixel on it and drag it to the right wall
  const fi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'feeder'));
  const fs = await page.evaluate((i) => { const f = __flow, o = f.flEdObj(i), T = f.T; if (!o) return { x: -1, y: -1, none: 1 }; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const pts = []; for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) pts.push(f.flS(new T.Vector3(X, Y, Z))); const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y)); for (let a = 0; a <= 16; a++) for (let c = 0; c <= 16; c++) { const x = x0 + (x1 - x0) * a / 16 + r.left, y = y0 + (y1 - y0) * c / 16 + r.top; if (f.flEdPick(x, y) === i) return { x: x, y: y, box: [x0, y0, x1, y1] }; } return { x: -1, y: -1, box: [x0, y0, x1, y1] }; }, fi);
  console.log('feeder idx', fi, 'pick', JSON.stringify(fs));
  // click the feeder first: does a bar show?
  await page.mouse.click(fs.x, fs.y); await page.waitForTimeout(700); await shot('06_feeder_picked');
  const to2 = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.49 * 0.01, 0.2, E.group.position.z + ed.l * 0.15 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(fs.x, fs.y); await page.mouse.down(); await page.mouse.move(fs.x + 12, fs.y + 4, { steps: 4 }); await page.mouse.move(to2.x, to2.y, { steps: 20 }); await page.waitForTimeout(500); await shot('07_feeder_mid'); await page.mouse.up(); await page.waitForTimeout(1300); await shot('08_feeder_moved');
  console.log('after feeder', await parts());
  await page.locator('[data-fl-in="edname"]').click(); await page.keyboard.type('Our crate'); await page.waitForTimeout(300); await shot('09_named');
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(2000); await shot('10_saved_tray');
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => t.mine).map((t) => t.id + ' base=' + t.base + ' parts=' + JSON.stringify(t.parts)).join(';')), 'newType', await page.evaluate(() => __flow.FL.newType));
  console.log('tray top visible: our-crate box', JSON.stringify(await page.locator('[data-pre="our-crate"]').boundingBox()));
  // drag onto the end of lane A
  const tg = await page.locator('[data-tgt]').count(); console.log('targets while not dragging', tg);
  await dragPre('our-crate', 0, '11_drag_to_lane');
  console.log('state', JSON.stringify(await st()));
  await page.keyboard.type('6'); await page.waitForTimeout(900); await shot('12_six');
  await page.keyboard.press('Enter'); await page.waitForTimeout(1500); await shot('13_done');
  console.log('final', JSON.stringify(await st()), 'newType', await page.evaluate(() => __flow.FL.newType));
  // room zoom: does the new type read differently from Farrowing crate?
  await page.mouse.click(620, 780); await page.waitForTimeout(1500); await shot('14_room');
  console.log('errors', errs.length, errs.slice(0, 5).join(' | ')); await close();
})();
