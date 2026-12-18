// pen agent: look at pens in a room up close (heights). ROOT=<one dir> OUT=<dir> node tools/r9_pen_look.cjs [room re] [codes,...]
const O = require('./one.cjs');
(async () => {
  const S = await O.open('look'); const { page, shot, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  const room = process.argv[2] || 'Gestation 2', sets = (process.argv[3] || 'D25,D26,D27,D28,D29,D30;E6').split(';');
  let p = await roomLabel(room); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500);
  for (let k = 0; k < sets.length; k++) {
    const codes = sets[k].split(',');
    const info = await A.evaluate((codes) => { const f = window.__flow, rm = f.flRm(), T = f.T, bx = new T.Box3(); rm.g.updateMatrixWorld(true);
      const ps = rm.pens.filter((q) => codes.indexOf(q.code) >= 0); ps.forEach((q) => { [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach((s) => bx.expandByPoint(f.wpos(rm, q.x + s[0] * (q.sx / 2 + 0.6), f.Y.YF, q.z + s[1] * (q.sz / 2 + 0.6)).clone())); }); bx.expandByPoint(new T.Vector3(bx.min.x, f.Y.YF + 1.4, bx.min.z));
      const t = f.fitCam(bx, 0.9, 0.62, { l: 120, t: 120, r: 420, b: 120 }); f.tw = null; f.cam = Object.assign({}, t); f.applyCam(); f.dirty = true;
      return ps.map((q) => q.code + ' ' + q.t + ' ' + q.sx.toFixed(2) + 'x' + q.sz.toFixed(2)).join(' | ') + ' ppm ' + f.ppm().toFixed(1); }, codes);
    console.log('set', k, info); await page.waitForTimeout(2200); await shot((process.env.TAG || '') + 'set' + k);
  }
  console.log('errors', errs.length); await close();
})();
