// S9 replay: farm -> room (others grey) -> grey room -> empty click -> action with Undo/Redo, Back, Home; farm look before and after
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'f9');
  const { page, shot, st, clickSel, close, errs } = S;
  const where = () => page.evaluate(() => { const u = __flow.ui(); return u.view + ' room=' + u.roomId; });
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  await shot('01_farm');
  let p = await roomPt('g2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800); await shot('02_room_greys'); console.log('1', await where());
  p = await roomPt('g1'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800); await shot('03_grey_clicked'); console.log('2 (grey room clicked)', await where());
  await page.mouse.click(70, 760); await page.waitForTimeout(1600); await shot('04_empty_click'); console.log('3 (empty click)', await where());
  p = await roomPt('g2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800);
  const pc = await page.evaluate(() => __flow.flPenScreen('B7')); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1500);
  await clickSel('[data-fl="rundel"]').catch(async () => { await page.getByText('Delete', { exact: true }).first().click(); await page.waitForTimeout(800); });
  await shot('05_deleted'); console.log('deleted', JSON.stringify((await st()).lanes));
  await clickSel('[data-fl="undo"]'); await shot('06_undo'); console.log('undo', JSON.stringify((await st()).lanes));
  await clickSel('[data-fl="redo"]'); await shot('07_redo'); console.log('redo', JSON.stringify((await st()).lanes));
  await clickSel('[data-fl="undo"]');
  await clickSel('[data-fl="back"]'); await page.waitForTimeout(1500); await shot('08_back'); console.log('back', await where());
  p = await roomPt('g2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800);
  await clickSel('[data-fl="home"]'); await page.waitForTimeout(1600); await shot('09_home_farm'); console.log('home', await where());
  console.log('errors', errs.length);
  await close();
})();
