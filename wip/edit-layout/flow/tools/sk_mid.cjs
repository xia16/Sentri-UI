// skeptic: Group pen with stalls: drag a bank to the middle (two rows back to back), and to a corner
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, close, errs } = await H.open('W_lay_edgroup', 'skmid', { wait: 4500 });
  const parts = () => page.evaluate(() => JSON.stringify(__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '') + (p.pos != null ? ':' + p.pos : ''))) + ' ' + __flow.FL.ed.w + 'x' + __flow.FL.ed.l);
  const boxes = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; E.group.updateMatrixWorld(true); const g = E.group.position; return ed.parts.map((p, i) => { const o = f.flEdObj(i); if (!o) return p.kind + ' none'; const b = new T.Box3().setFromObject(o); return p.kind + '@' + p.at + ' x ' + Math.round((b.min.x - g.x) * 100) + '..' + Math.round((b.max.x - g.x) * 100) + ' z ' + Math.round((b.min.z - g.z) * 100) + '..' + Math.round((b.max.z - g.z) * 100); }).join(' | '); });
  const at = (fx, fz) => page.evaluate(([fx, fz]) => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + fx * ed.w * 0.01, 0.1, E.group.position.z + fz * ed.l * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [fx, fz]);
  const drag = async (to, name) => { const t = await box('[data-edpart="stalls"]'); await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 20 }); await page.waitForTimeout(500); await shot(name + '_mid'); await page.mouse.up(); await page.waitForTimeout(1500); await shot(name); };
  await drag(await at(0.05, 0.0), '01_middle'); console.log('middle', await parts()); console.log(await boxes());
  await page.locator('[data-fl="ed:undo"]').click(); await page.waitForTimeout(1000);
  await drag(await at(0.30, -0.45), '02_backcorner'); console.log('back corner', await parts()); console.log(await boxes());
  console.log('errors', errs.length); await close();
})();
