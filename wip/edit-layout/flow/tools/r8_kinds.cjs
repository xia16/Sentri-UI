const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_lanes4', 'kd');
  const { page, shot, clickSel, close, errs } = S;
  for (const k of ['lane:2', 'grp:0', 'ed:edit:0']) { await clickSel('[data-fl="' + k + '"]'); await page.waitForTimeout(600); }
  await page.waitForTimeout(2200);
  const scr = (x, z) => page.evaluate((q) => { const f = __flow, E = f.flE, T = f.T, g = E.group.position; const v = new T.Vector3(g.x + q[0] / 100, 0.06, g.z + q[1] / 100).project(f.camera), r = f.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, [x, z]);
  const tray = await S.box('[data-edpart="drinker"]'), s = await scr(-28, 55);
  await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 30, tray.y + 4, { steps: 4 }); await page.mouse.move(s.x, s.y, { steps: 14 }); await page.waitForTimeout(400); await page.mouse.up(); await page.waitForTimeout(900);
  const panel = () => page.evaluate(() => { const b = document.querySelector('[data-fl^="ed:kind:"]'); return b ? b.closest('[data-scroll]').innerText.replace(/\s+/g, ' ').slice(0, 200) : 'no kinds'; });
  console.log('parts', await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + ':' + p.pos + (p.opt ? '/' + p.opt.type : '')).join(' ')), '| sel', await page.evaluate(() => __flow.FL.ed.sel));
  console.log('panel', await panel()); await shot('01_stall_side_drinker');
  await clickSel('[data-fl="ed:kind:bowl"]'); await page.waitForTimeout(700);
  console.log('after bowl', await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.opt ? '/' + p.opt.type : '')).join(' ')), '| undo', await page.evaluate(() => __flow.FL.ed.hist.length)); await shot('02_stall_bowl');
  await clickSel('[data-fl="ed:save"]'); await page.waitForTimeout(800);
  if (await page.evaluate(() => !!document.querySelector('[data-fl="ed:all"]'))) { await clickSel('[data-fl="ed:all"]'); }
  await page.waitForTimeout(2500); await shot('03_room_after_save');
  console.log('saved type', await page.evaluate(() => { const f = __flow, g = f.flGeom(), L = g.lanes[2]; const t = f.M().types.find((x) => x.id === L.runs[0].type); return t ? JSON.stringify(t.parts) : 'none'; }));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
