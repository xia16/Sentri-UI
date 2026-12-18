// pen agent: measure the world height of the detail models and the editor's pen. ROOT=<one dir> OUT=<dir>
const O = require('./one.cjs');
(async () => {
  const S = await O.open('meas'); const { page, shot, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  let p = await roomLabel('Gestation 2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500);
  await A.evaluate(() => { const f = window.__flow, rm = f.flRm(), T = f.T, bx = new T.Box3(); rm.g.updateMatrixWorld(true); const q = rm.pens.find((x) => x.code === 'D25'); [[-1, -1], [1, 1]].forEach((s) => bx.expandByPoint(f.wpos(rm, q.x + s[0] * 2, f.Y.YF, q.z + s[1] * 2).clone())); const t = f.fitCam(bx, 0.9, 0.62, { l: 120, t: 120, r: 420, b: 120 }); f.tw = null; f.cam = Object.assign({}, t); f.applyCam(); f.dirty = true; });
  await page.waitForTimeout(2500);
  console.log(await A.evaluate(() => { const f = window.__flow, T = f.T, d = f.flDt, rm = f.flRm(); if (!d) return 'no detail'; d.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(d.group); const fy = f.wpos(rm, 0, f.Y.YF, 0).y; return 'detail k ' + f.flDtK.toFixed(2) + ' floorY ' + fy.toFixed(3) + ' top ' + b.max.y.toFixed(3) + ' => ' + ((b.max.y - fy) * 100).toFixed(0) + ' cm above the room floor; tile h ' + rm.pens[0].h; }));
  console.log('errors', errs.length); await close();
})();
