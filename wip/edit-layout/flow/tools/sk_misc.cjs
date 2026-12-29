// skeptic: Esc steps, drop off the pen, Turn crate, narrow width, Save as a pen type + Enter
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, close, errs } = await H.open('W_lay_edcrate', 'skm', { wait: 4200 });
  const S = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed; if (!ed) return 'editor closed; view ' + f.ui().view + ' sel ' + JSON.stringify(f.FL.sel); return 'sel ' + ed.sel + ' drag ' + !!ed.drag + ' ask ' + !!ed.ask + ' parts ' + JSON.stringify(ed.parts.map((p) => p.kind + '@' + p.at + (p.turn ? '/' + p.turn : ''))) + ' ' + ed.w + 'x' + ed.l + ' hist ' + ed.hist.length; });
  console.log('0', await S());
  // a) Esc during a tray drag
  const t = await box('[data-edpart="mat"]');
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(620, 450, { steps: 12 }); await page.waitForTimeout(400);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500); console.log('a esc during drag', await S()); await shot('01_esc_drag');
  await page.mouse.up(); await page.waitForTimeout(800); console.log('a after up', await S()); await shot('02_after_up');
  // b) drop off the pen
  const t2 = await box('[data-edpart="gate"]');
  await page.mouse.move(t2.x, t2.y); await page.mouse.down(); await page.mouse.move(t2.x + 40, t2.y, { steps: 5 }); await page.mouse.move(900, 760, { steps: 14 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(500);
  await shot('03_drop_off'); console.log('b', await S(), 'msg', await page.evaluate(() => __flow.FL.ed.msg));
  // c) select the crate (click on it) then Turn
  const ci = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'crate'));
  const cp = await page.evaluate((i) => { const f = __flow, o = f.flEdObj(i), T = f.T; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const pts = []; for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) pts.push(f.flS(new T.Vector3(X, Y, Z))); const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y)); for (let a = 0; a <= 20; a++) for (let c = 0; c <= 20; c++) { const x = x0 + (x1 - x0) * a / 20 + r.left, y = y0 + (y1 - y0) * c / 20 + r.top; if (f.flEdPick(x, y) === i) return { x: x, y: y }; } return null; }, ci);
  await page.mouse.click(cp.x, cp.y); await page.waitForTimeout(800); await shot('04_crate_picked'); console.log('c pick', await S());
  await page.locator('[data-fl="ed:turn"]').click(); await page.waitForTimeout(1300); await shot('05_crate_turned'); console.log('c turn', await S());
  // d) Esc: unpick, then Esc again closes the editor?
  await page.keyboard.press('Escape'); await page.waitForTimeout(600); console.log('d esc1', await S());
  // e) narrow width typed: 120
  const w = page.locator('[data-fl-in="edw"]'); await w.click(); await page.keyboard.press('Control+a'); await page.keyboard.type('120'); await page.keyboard.press('Enter'); await page.waitForTimeout(1500); await shot('06_width120'); console.log('e width', await S());
  await page.locator('[data-fl="ed:undo"]').click(); await page.waitForTimeout(600); await page.locator('[data-fl="ed:undo"]').click(); await page.waitForTimeout(1200); console.log('e undo x2', await S()); await shot('07_undone');
  // f) move the lamp (tray) to front-left so there is a change, Save, tick Save as a pen type, type a name, press Enter
  const lt = await box('[data-edpart="lamp"]');
  const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x - ed.w * 0.3 * 0.01, 0.1, E.group.position.z - ed.l * 0.3 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(lt.x, lt.y); await page.mouse.down(); await page.mouse.move(lt.x + 40, lt.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 16 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(1200); console.log('f moved', await S());
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(700);
  await page.locator('[data-fl="ed:as"]').click(); await page.waitForTimeout(600); await shot('08_saveas_ticked');
  console.log('focus', await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-fl-in')));
  await page.keyboard.type('Corner lamp crate'); await page.waitForTimeout(300); await shot('09_named');
  // Esc inside the name: the question goes?
  await page.keyboard.press('Enter'); await page.waitForTimeout(2200); await shot('10_after_enter');
  console.log('g after Enter', await S(), JSON.stringify(await st()));
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => t.mine || /copy|corner/.test(t.id)).map((t) => t.id + (t.hidden ? '(h)' : '') + ':' + t.name).join(', ')), 'newType', await page.evaluate(() => __flow.FL.newType));
  console.log('errors', errs.length, errs.slice(0, 5).join(' | ')); await close();
})();
