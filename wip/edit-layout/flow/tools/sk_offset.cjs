// skeptic: the board placed 300 px from the page's left (as in the console, beside its side column): does a part drop on the pen?
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, close, errs } = await H.open('W_lay_edcrate', 'skoff', { vw: 1700, vh: 830, wait: 1500 });
  await page.evaluate(() => { document.body.style.paddingLeft = '300px'; document.body.style.margin = '0'; window.dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(4000);
  const S = () => page.evaluate(() => { const ed = __flow.FL.ed; return ed ? JSON.stringify(ed.parts.map((p) => p.kind + '@' + p.at)) + ' msg ' + (ed.msg || '') : 'no editor'; });
  console.log('0', await S());
  const rect = await page.evaluate(() => { const r = __flow.renderer.domElement.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); console.log('canvas rect', JSON.stringify(rect));
  // target: the back-right corner of the pen (well inside the pen)
  const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.3 * 0.01, 0.1, E.group.position.z - ed.l * 0.3 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
  console.log('target', JSON.stringify(to));
  const t = await box('[data-edpart="mat"]');
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 40, t.y, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 18 }); await page.waitForTimeout(500); await shot('01_mid'); await page.mouse.up(); await page.waitForTimeout(400); await shot('02_drop');
  console.log('after', await S());
  console.log('errors', errs.length); await close();
})();
