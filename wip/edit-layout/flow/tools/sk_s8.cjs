// skeptic S8: empty room -> Add lane -> Group pen with stalls -> 2 -> Edit pen -> bank of 6 on the other wall -> Apply to both
const H = require('./h.cjs'); const A = require('./sk_audit.cjs');
(async () => {
  const { page, shot, box, st, dragPre, clickText, clickAria, close, errs } = await H.open('W_lay_empty', 'sk8');
  await clickText('Add lane', true); await clickAria('Place the first lane here');
  await dragPre('gstalls', 0, '01_drag');
  await page.keyboard.type('2'); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('02_two');
  console.log('state', JSON.stringify(await st()));
  const pa = await page.evaluate(() => __flow.flPenScreen('A1')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1600); await shot('03_selected');
  console.log('toolbar', (await page.locator('[data-flow]').innerText()).replace(/\s+/g, ' ').slice(0, 400));
  await page.locator('[data-fl="ed:edit"]').click(); await page.waitForTimeout(1700); await shot('04_editor');
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '') + (p.pos != null ? ':' + p.pos : ''))) + ' size ' + __flow.FL.ed.w + 'x' + __flow.FL.ed.l);
  console.log('parts0', await parts());
  const boxes = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; E.group.updateMatrixWorld(true); const g = E.group.position; return ed.parts.map((p, i) => { const o = f.flEdObj(i); if (!o) return p.kind + '@' + p.at + ' (no model)'; const b = new T.Box3().setFromObject(o); return p.kind + '@' + p.at + ' x ' + Math.round((b.min.x - g.x) * 100) + '..' + Math.round((b.max.x - g.x) * 100) + ' z ' + Math.round((b.min.z - g.z) * 100) + '..' + Math.round((b.max.z - g.z) * 100); }).join(' | '); });
  console.log('boxes0', await boxes());
  const t = await box('[data-edpart="stalls"]');
  const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.44 * 0.01, 0.1, E.group.position.z + ed.l * 0.05 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 20 }); await page.waitForTimeout(600); await shot('05_mid_drag'); await page.mouse.up(); await page.waitForTimeout(1500);
  console.log('after drop', await parts()); console.log('boxes1', await boxes()); await shot('06_placed');
  console.log('audit placed', JSON.stringify(await A.audit(page)));
  // + on the bank (at the limit?)
  const plus = page.locator('[data-fl="ed:bplus"]'); if (await plus.count()) { await plus.click(); await page.waitForTimeout(900); await shot('07_bank_plus'); console.log('after +', await parts(), 'msg', await page.evaluate(() => __flow.FL.ed.msg)); }
  await page.locator('[data-fl="ed:save"]').click(); await page.waitForTimeout(800); await shot('08_ask');
  console.log('ask text', (await page.getByText('in this run?').first().innerText().catch(() => 'none')), '| buttons', await page.locator('[data-fl="ed:all"]').innerText().catch(() => 'none'));
  await page.locator('[data-fl="ed:all"]').click(); await page.waitForTimeout(2000); await shot('09_all');
  console.log('final', JSON.stringify(await st()));
  console.log('types', await page.evaluate(() => __flow.M().types.filter((t) => t.hidden).map((t) => t.id + ' ' + t.w + 'x' + t.l + ' parts=' + JSON.stringify((t.parts || []).map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '')))).join(' ; ')));
  await page.mouse.click(620, 790); await page.waitForTimeout(1600); await shot('10_room');
  console.log('errors', errs.length, errs.slice(0, 5).join(' | ')); await close();
})();
