const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'zoom');
  const { page, shot, st, dump, clickSel, close, errs, box } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  for (const id of ['g2', 'fr2', 'n1', 'sick']) {
    const p = await roomPt(id); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800); await shot(id + '_0');
    for (let i = 1; i <= 3; i++) { await clickSel('[aria-label="Zoom in"]'); await page.waitForTimeout(900); }
    await page.waitForTimeout(1500); await shot(id + '_zoom3');
    // count visible pig-like meshes
    const pg = await page.evaluate(() => { let n = 0; __flow.scene.traverse((o) => { if (o.visible && /pig|sow|animal/i.test(o.name || '')) n++; }); return n; });
    console.log(id, 'pig-named visible', pg, JSON.stringify(await S.pigs()));
    await clickSel('[data-fl="home"]'); await page.waitForTimeout(1500);
  }
  console.log('errors', errs.length);
  await close();
})();
