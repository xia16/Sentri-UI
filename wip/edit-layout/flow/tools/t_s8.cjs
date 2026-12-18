// S8: drag "Group pen with stalls" onto a lane -> 2 -> Edit pen -> add a bank of 6 stalls on the other wall -> Apply to both
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, dragPre, close, errs } = await H.open('W_lay_drag', 's8');
  await dragPre('gstalls', 0, '01_drag');
  await page.locator('[data-fl-in="n"]').fill('2'); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('02_two');
  console.log('state', JSON.stringify(await st()));
  const pa = await page.evaluate(() => __flow.flPenScreen('A1')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1500); await shot('03_selected');
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1500); await shot('04_editor');
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '') + (p.pos != null ? ':' + p.pos : ''))) + ' size ' + __flow.FL.ed.w + 'x' + __flow.FL.ed.l);
  console.log('parts0', await parts());
  const t = await box('[data-edpart="stalls"]');
  const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.46 * 0.01, 0.1, E.group.position.z); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 18 }); await page.waitForTimeout(500); await shot('05_mid_drag'); await page.mouse.up(); await page.waitForTimeout(900);
  console.log('after drop', await parts()); await shot('06_placed');
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(700); await shot('07_ask');
  await page.locator('[data-fl="ed:all"]').click(); await page.waitForTimeout(1800); await shot('08_all');
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => /copy/.test(t.id)).map((t) => t.id + (t.hidden ? '(h)' : '') + ' parts=' + JSON.stringify((t.parts || []).map((p) => p.kind + '@' + p.at))).join(' ; ')));
  console.log('final', JSON.stringify(await st()), 'errors', errs.length); await close();
})();
