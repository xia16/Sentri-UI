// what a farmer sees zooming into a room with the wheel, and what a picked run looks like
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', process.argv[3] || 'zl');
  const { page, shot, close, errs } = S;
  const rid = process.argv[2] || 'g2';
  console.log('rooms', JSON.stringify(await page.evaluate(() => __flow.rooms.map((r) => r.id + ':' + (r.r.name || '')))));
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  const p = await roomPt(rid); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2000);
  const info = () => page.evaluate(() => { const f = __flow; return { dist: +f.cam.dist.toFixed(1), ppm: +f.ppm().toFixed(1), detail: f.flDt && f.flDt.group ? f.flDt.group.children.length : 0, k: +(f.flDtK || 0).toFixed(2), vis: !!(f.flDt && f.flDt.group && f.flDt.group.visible), fps: f.renderer.info.render.calls }; });
  console.log('entry', JSON.stringify(await info())); await shot('00_entry');
  for (let k = 1; k <= 4; k++) { await page.mouse.move(500, 430); for (let t = 0; t < 4; t++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(60); } await page.waitForTimeout(1400); console.log('zoom' + k, JSON.stringify(await info())); await shot('0' + k + '_zoom'); }
  console.log('errors', errs.length, errs.slice(0, 2).join(' | '));
  await close();
})();
