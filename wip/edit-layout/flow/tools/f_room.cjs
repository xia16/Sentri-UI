const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'f_room');
  const { page, shot, clickSel, close } = S;
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  const g2 = await roomPt('g2'); await page.mouse.click(g2.x, g2.y); await page.waitForTimeout(1800);
  console.log(JSON.stringify(await page.evaluate(() => { const r = __flow.flRoom(), g = __flow.flGeom(); return { outline: r.outline, W: g.W, L: g.L, lanes: g.lanes.map(l => [l.name, l.x0, l.x1, l.v0, l.empty, l.runs.length]), wall: __flow.flWall(g), v0: g.v0 }; })));
  await clickSel('[data-fl="addlane"]'); await shot('spots'); await S.dump('spots');
  await close();
})();
