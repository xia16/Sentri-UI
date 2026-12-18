// round 9 merge agent: a copy of r5_paths.cjs for the farm board. The Paths mode is gone (farm agent, E1): Suggest paths is in
// More, any path is picked by a click (its card has Delete path), Add path in the top bar draws one (a click on the last point
// again finishes it), and a room is moved only by press and hold. Same steps otherwise: suggest, pick, delete, draw, a click
// and a quick drag on a room change nothing, undo twice.
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'pa9');
  const { page, shot, close, errs } = S;
  const btn = (re) => page.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('button,[role=button],[data-a]')].find((x) => x.offsetParent && r.test(x.textContent.trim())); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, t: e.textContent.trim() }; }, re.source);
  const click = async (re) => { const b = await btn(re); if (!b) { console.log('NO BUTTON', re.source); return false; } await page.mouse.click(b.x, b.y); await page.waitForTimeout(700); return true; };
  const st = () => page.evaluate(() => { const f = __flow, P = (f.M().paths || []); return { n: P.length, auto: P.filter((p) => p.auto).length, sel: f.pathSel, view: f.ui().view, draw: f.pathDraw ? f.pathDraw.pts.length : null, card: ((document.querySelector('[data-pcard]') || {}).innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) }; });
  await click(/^More$/); await click(/^Suggest paths/); await page.waitForTimeout(1200);
  console.log('suggested', JSON.stringify(await st())); await shot('01_suggested');
  console.log('cross', await page.evaluate(() => { const f = __flow, obs = f.M().rooms.map((r) => f.fp(r)); let bad = 0; (f.M().paths || []).forEach((p) => { for (let i = 0; i < p.pts.length - 1; i++) { const a = { x: p.pts[i][0] / 100, z: p.pts[i][1] / 100 }, b = { x: p.pts[i + 1][0] / 100, z: p.pts[i + 1][1] / 100 }; obs.forEach((r) => { if (Math.min(a.x, b.x) < r.x1 - 0.05 && Math.max(a.x, b.x) > r.x0 + 0.05 && Math.min(a.z, b.z) < r.z1 - 0.05 && Math.max(a.z, b.z) > r.z0 + 0.05) bad++; }); } }); return bad; }));
  // click on the middle of the first path: its card
  const mid = await page.evaluate(() => { const f = __flow, p = f.M().paths[0], i = Math.floor((p.pts.length - 1) / 2), a = p.pts[i], b = p.pts[i + 1]; return f.pathScr((a[0] + b[0]) / 200, (a[1] + b[1]) / 200); });
  const at0 = await page.evaluate(() => JSON.stringify(__flow.M().rooms.map((r) => r.at)));
  await page.mouse.click(mid.x, mid.y); await page.waitForTimeout(700);
  console.log('picked', JSON.stringify(await st())); await shot('02_selected');
  await page.evaluate(() => document.querySelector('[data-pa="delete"]').click()); await page.waitForTimeout(700);
  console.log('deleted', JSON.stringify(await st())); await shot('03_deleted');
  // draw: from a door point out, two legs, a click on the last point again finishes
  await click(/^Add path$/);
  const d = await page.evaluate(() => { const f = __flow, a = f.pathDoorSpots()[0]; return [f.pathScr(a.sx, a.sz), f.pathScr(a.sx - 12, a.sz), f.pathScr(a.sx - 12, a.sz + 9)]; });
  for (const p of d) { await page.mouse.move(p.x, p.y, { steps: 4 }); await page.mouse.click(p.x, p.y); await page.waitForTimeout(350); }
  await page.mouse.move(d[2].x + 60, d[2].y + 40, { steps: 4 }); await page.waitForTimeout(300);
  console.log('drawing', JSON.stringify(await st())); await shot('04_drawing');
  await page.mouse.click(d[2].x, d[2].y); await page.waitForTimeout(700);
  console.log('drawn', JSON.stringify(await st())); await shot('05_drawn');
  console.log('last pts', await page.evaluate(() => JSON.stringify(__flow.M().paths.slice(-1)[0])));
  // a click on the ground lets the path go; a quick drag on a room pans (the room stays)
  const rp = await page.evaluate(() => { const rm = __flow.rooms[0]; const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; });
  await page.mouse.move(rp.x, rp.y); await page.mouse.down(); await page.mouse.move(rp.x + 90, rp.y + 30, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(600);
  console.log('quick drag on a room', JSON.stringify(await st()), 'rooms same', at0 === await page.evaluate(() => JSON.stringify(__flow.M().rooms.map((r) => r.at))));
  // undo twice: the drawn one goes, then the deleted one comes back
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500); console.log('undo1', JSON.stringify(await st()));
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500); console.log('undo2', JSON.stringify(await st()));
  await shot('06_undone');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
