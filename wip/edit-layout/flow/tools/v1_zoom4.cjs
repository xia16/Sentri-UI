const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'zoom4');
  const { page, shot, st, dump, clickSel, close, errs, box } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  const p = await roomPt('fr2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800);
  // make an edit and undo it
  await clickSel('[data-fl="addlane"]'); const spot = await page.evaluate(() => { const e = document.querySelector('[data-fl^="spot:"], [data-fl="endrow"]'); return e && e.getAttribute('data-fl'); }); console.log('spot', spot);
  if (spot) { await clickSel('[data-fl="' + spot + '"]'); await shot('fr2_after_add'); await clickSel('[data-fl="undo"]'); }
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(800); await shot('fr2_after_undo');
  for (let i = 1; i <= 3; i++) { await clickSel('[aria-label="Zoom in"]'); await page.waitForTimeout(900); }
  await page.waitForTimeout(1500); await shot('fr2_zoom3_after_edit');
  for (let i = 1; i <= 2; i++) { await clickSel('[aria-label="Zoom in"]'); await page.waitForTimeout(900); }
  await page.waitForTimeout(1500); await shot('fr2_zoom5_after_edit');
  console.log('errors', errs.length);
  await close();
})();
