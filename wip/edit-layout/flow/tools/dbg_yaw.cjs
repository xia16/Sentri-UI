const H = require('./h.cjs');
(async () => {
  const { page, close } = await H.open('W_lay_move', 'yaw');
  const r = await page.evaluate(() => { const f = __flow, rm = f.flRm(); return { camyaw: f.cam.yaw, rot: rm.r.rot, pens: ['A1', 'B1', 'C4'].map((c) => { const p = rm.pens.find((q) => q.code === c); return [c, p.front, p.mirror, Math.atan2(p.front[0], -p.front[1])]; }) }; });
  console.log(JSON.stringify(r)); await close();
})();
