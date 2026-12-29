const V = require('./v1h.cjs');
(async () => {
  const S = await V.open(process.argv[2] || 'W_lay_edcrate', process.argv[3] || 'cr');
  const { page, shot, close, errs } = S;
  await page.waitForTimeout(7000); await shot('01');
  // a closer look: the camera nearer the crate, from the side and from behind
  for (const [i, yaw, pitch, dist] of [[2, 0.9, 0.5, 0.55], [3, -2.4, 0.35, 0.5], [4, 1.57, 0.15, 0.6]]) {
    const ok = await page.evaluate((q) => { const f = __flow, ed = f.FL && f.FL.ed; if (!ed || !f.flE) return false; const c = f.camera, t = f.flE.group.position.clone(); const r = (f.flE.r || 4) * q[3] + 2.6; c.position.set(t.x + Math.sin(q[0]) * Math.cos(q[1]) * r, t.y + Math.sin(q[1]) * r + 0.4, t.z + Math.cos(q[0]) * Math.cos(q[1]) * r); c.lookAt(t.x, t.y + 0.45, t.z); if (f.controls) { f.controls.target.set(t.x, t.y + 0.45, t.z); } f.renderOnce ? f.renderOnce() : f.renderer.render(f.scene, c); return true; }, [yaw, pitch, 0, dist]);
    await page.waitForTimeout(500); await shot('0' + i);
    if (!ok) { console.log('no editor'); break; }
  }
  console.log('errors', errs.length); await close();
})();
