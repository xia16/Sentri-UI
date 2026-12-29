const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 's9b');
  const { page, shot, st, dump, clickSel, close, errs, box } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  const g2 = await roomPt('g2'); await page.mouse.click(g2.x, g2.y); await page.waitForTimeout(1800);
  for (const n of ['A1', 'A5', 'B7']) {
    const p = await page.evaluate((n) => __flow.flPenScreen(n), n);
    const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.tagName + ' ' + (e.getAttribute('aria-label') || e.getAttribute('data-fl') || e.className || '').toString().slice(0, 40) + ' txt=' + (e.textContent || '').slice(0, 20)) : null; }, [p.x, p.y]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(1500);
    console.log(n, JSON.stringify(p), 'hit', hit, 'sel', JSON.stringify((await st()).sel));
    await shot('sel_' + n);
    await clickSel('[data-fl="back"]'); await page.waitForTimeout(1200);
    console.log(' after back', JSON.stringify((await st()).sel), await page.evaluate(() => __flow.ui().view));
  }
  await close();
})();
