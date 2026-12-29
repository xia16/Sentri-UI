// pen agent: experiment - the detail models without the plinth
const O = require('./one.cjs');
(async () => {
  const S = await O.open('exp'); const { page, shot, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  let p = await roomLabel('Gestation 1'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500);
  await A.evaluate(() => { const f = window.__flow, rm = f.flRm(), T = f.T, bx = new T.Box3(); rm.g.updateMatrixWorld(true); rm.pens.filter((q) => /^(D2[5-9]|D30|E5|E6)$/.test(q.code)).forEach((q) => { [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach((s) => bx.expandByPoint(f.wpos(rm, q.x + s[0] * (q.sx / 2 + 0.6), f.Y.YF, q.z + s[1] * (q.sz / 2 + 0.6)).clone())); }); bx.expandByPoint(new T.Vector3(bx.min.x, f.Y.YF + 1.4, bx.min.z)); const t = f.fitCam(bx, 0.9, 0.62, { l: 120, t: 120, r: 420, b: 120 }); f.tw = null; f.cam = Object.assign({}, t); f.applyCam(); f.dirty = true; });
  await page.waitForTimeout(2500); await shot('A');
  await A.evaluate(() => { const f = window.__flow, rm = f.flRm(), T = f.T, d = f.flDt; d.group.position.y = f.Y.YF - 0.02; const mt = new T.Matrix4(), ps = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(); for (let i = 0; i < rm.im.count; i++) { rm.im.getMatrixAt(i, mt); mt.decompose(ps, q, sc); sc.y = 0.04; mt.compose(ps, q, sc); rm.im.setMatrixAt(i, mt); } rm.im.instanceMatrix.needsUpdate = true; f.dirty = true; });
  await page.waitForTimeout(800); await shot('B');
  await close();
})();
