// Farmer review B: does a dragged feeder move in the 3D, and where does the data put it?
// Real mouse: press on the placed feeder in the pen, drag to a lit wall strip, release.
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, close, errs } = await H.open('W_lay_drag', 'fb_feeder');
  await page.locator('[data-fl="np:open"]').click(); await page.waitForTimeout(900);
  await page.locator('[data-fl="np:pick:crate"]').click(); await page.waitForTimeout(1600);
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : ''))));
  console.log('parts0', await parts());
  await shot('00_editor');
  const steps = [[505, 560, 862, 420, 'right'], [505, 560, 790, 330, 'back'], [505, 560, 420, 520, 'left']];
  for (const [x0, y0, x1, y1, nm] of steps) {
    // find the feeder on screen fresh each time
    const fi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'feeder'));
    const fs = await page.evaluate((i) => { const f = __flow, o = f.flEdObj(i), T = f.T; if (!o) return null; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const lo = f.flS(new T.Vector3(b.min.x, b.min.y, b.min.z)), hi = f.flS(new T.Vector3(b.max.x, b.max.y, b.max.z)); return { x0: Math.min(lo.x, hi.x) + r.left, x1: Math.max(lo.x, hi.x) + r.left, y0: Math.min(lo.y, hi.y) + r.top, y1: Math.max(lo.y, hi.y) + r.top }; }, fi);
    console.log(nm, 'feeder screen box before', JSON.stringify(fs));
    await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 + 15, y0 - 10, { steps: 5 }); await page.mouse.move(x1, y1, { steps: 20 }); await page.waitForTimeout(400);
    await shot('drag_' + nm); await page.mouse.up(); await page.waitForTimeout(900);
    await page.mouse.click(850, 720); await page.waitForTimeout(500);
    console.log(nm, 'parts after', await parts()); await shot('after_' + nm);
    await page.evaluate(() => { const f = __flow; }); 
  }
  console.log('errors', errs.length); await close();
})();
