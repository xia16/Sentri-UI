const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'wider');
  const { page, shot, clickSel, close, st } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  await shot('00_farm');
  const g2 = await roomPt('g2'); await page.mouse.click(g2.x, g2.y); await page.waitForTimeout(1800);
  await clickSel('[data-fl="addlane"]'); await shot('01_nospot');
  await clickSel('[data-fl="wider"]'); await shot('02_after_wider'); console.log(JSON.stringify(await st()));
  console.log(await S.txt().then(t=>t.slice(-200)));
  await clickSel('[data-fl="back"]'); await page.waitForTimeout(1500); await shot('03_farm_after');
  await close();
})();
