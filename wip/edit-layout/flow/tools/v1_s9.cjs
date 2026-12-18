const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 's9');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box, txt } = S;
  const where = () => page.evaluate(() => { const u = __flow.ui(); return u.view + ' room=' + u.roomId + ' vm=' + u.vm + ' sec=' + u.secId; });
  const roomPt = (id) => page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); if (!rm) return null; const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, id);
  await shot('01_farm'); await dump('farm'); console.log(await where());
  console.log('rooms', await page.evaluate(() => __flow.rooms.map(r => r.id + ':' + (r.name || '')).join(', ')));
  const g2 = await roomPt('g2'); console.log('g2', JSON.stringify(g2));
  await page.mouse.click(g2.x, g2.y); await page.waitForTimeout(1800); await shot('02_room_g2'); console.log(await where()); await dump('room');
  console.log('pigs in room edit', JSON.stringify(await S.pigs()));
  // click a grey neighbour room
  const others = await page.evaluate(() => __flow.rooms.filter(r => r.id !== __flow.ui().roomId).map(r => r.id));
  let picked = null;
  for (const id of others) { const p = await roomPt(id); if (p && p.x > 30 && p.x < 960 && p.y > 90 && p.y < 760) { picked = { id, ...p }; break; } }
  console.log('grey target', JSON.stringify(picked));
  await page.mouse.click(picked.x, picked.y); await page.waitForTimeout(1800); await shot('03_grey_clicked'); console.log(await where());
  // empty space click -> up to farm
  await page.mouse.click(120, 700); await page.waitForTimeout(1600); await shot('04_empty_click'); console.log(await where());
  // into a room again, make an edit, then Back / Home / Undo / Redo
  const g2b = await roomPt('g2'); await page.mouse.click(g2b.x, g2b.y); await page.waitForTimeout(1800);
  await clickSel('[data-fl="addlane"]'); await shot('05_spots'); await dump('spots');
  const spot = await page.evaluate(() => { const e = document.querySelector('[data-fl^="spot:"], [data-fl="endrow"]'); return e && e.getAttribute('data-fl'); });
  console.log('spot', spot);
  if (spot) { await clickSel('[data-fl="' + spot + '"]'); await shot('06_lane_added'); console.log(JSON.stringify(await st())); }
  await clickSel('[data-fl="undo"]'); await shot('07_undo'); console.log('undo', JSON.stringify(await st()));
  await clickSel('[data-fl="redo"]'); await shot('08_redo'); console.log('redo', JSON.stringify(await st()));
  // select a run then Back
  const pens = await page.evaluate(() => { const g = __flow.flGeom(); return g.lanes.filter(l => l.runs.length).map(l => l.name + '1'); });
  console.log('first pens', JSON.stringify(pens));
  if (pens.length) { const p = await page.evaluate((n) => __flow.flPenScreen(n), pens[0]); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1500); await shot('09_run'); console.log('run', JSON.stringify((await st()).sel)); }
  await clickSel('[data-fl="back"]'); await page.waitForTimeout(1000); await shot('10_back1'); console.log('back1', await where(), JSON.stringify((await st()).sel));
  await clickSel('[data-fl="back"]'); await page.waitForTimeout(1500); await shot('11_back2'); console.log('back2', await where());
  // Home from room
  const g2c = await roomPt('g2'); if (g2c) { await page.mouse.click(g2c.x, g2c.y); await page.waitForTimeout(1800); }
  console.log('reopen', await where());
  await clickSel('[data-fl="home"]'); await page.waitForTimeout(1500); await shot('12_home'); console.log('home', await where()); await dump('home');
  // Done from farm edit
  const done = await page.locator('[data-fl="done"]').count(); console.log('done btn', done);
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
