const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'zoom3');
  const { page, shot, st, dump, clickSel, close, errs, box } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  const p = await roomPt('fr2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800);
  for (let i = 1; i <= 5; i++) { await clickSel('[aria-label="Zoom in"]'); await page.waitForTimeout(900); }
  await page.waitForTimeout(1500); await shot('fr2_zoom5');
  // click a pen to select its run
  const pc = await page.evaluate(() => __flow.flPenScreen('A12')); console.log(JSON.stringify(pc)); await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1800); await shot('fr2_run');
  console.log(JSON.stringify(await st()));
  console.log('types', await page.evaluate(() => { const r = __flow.flRoom(); return JSON.stringify(r.lanes.map(l => (l.runs || []).map(u => u.type))); }));
  console.log('errors', errs.length);
  await close();
})();
