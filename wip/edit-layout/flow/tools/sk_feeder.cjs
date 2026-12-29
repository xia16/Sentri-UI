// skeptic: where does a moved feeder draw? New pen type from a preset, drag the placed feeder to the right wall (real mouse), report model boxes in pen cm
const H = require('./h.cjs');
(async () => {
  const pre = process.argv[2] || 'crate';
  const { page, shot, box, close, errs } = await H.open('W_lay_roomcrate', 'skfe_' + pre, { dsf: 1 });
  await page.getByText('New pen type').last().click(); await page.waitForTimeout(1200);
  await page.locator('[data-fl="np:pick:' + pre + '"]').click(); await page.waitForTimeout(1800);
  const boxes = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; E.group.updateMatrixWorld(true); const g = E.group.position; return ed.parts.map((p, i) => { const o = f.flEdObj(i); if (!o) return p.kind + '@' + p.at + ' (no model)'; const b = new T.Box3().setFromObject(o); return p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : '') + ' x ' + Math.round((b.min.x - g.x) * 100) + '..' + Math.round((b.max.x - g.x) * 100) + ' z ' + Math.round((b.min.z - g.z) * 100) + '..' + Math.round((b.max.z - g.z) * 100); }).join(' | ') + '  pen ' + ed.w + 'x' + ed.l; });
  console.log('before', await boxes());
  await shot('01_before');
  const fi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'feeder'));
  const fs = await page.evaluate((i) => { const f = __flow, o = f.flEdObj(i), T = f.T; if (!o) return null; f.flE.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), r = f.renderer.domElement.getBoundingClientRect(); const pts = []; for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) pts.push(f.flS(new T.Vector3(X, Y, Z))); const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y)); for (let a = 0; a <= 20; a++) for (let c = 0; c <= 20; c++) { const x = x0 + (x1 - x0) * a / 20 + r.left, y = y0 + (y1 - y0) * c / 20 + r.top; if (f.flEdPick(x, y) === i) return { x: x, y: y }; } return null; }, fi);
  console.log('feeder', fi, JSON.stringify(fs));
  if (fs) {
    const to = await page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; const v = new T.Vector3(E.group.position.x + ed.w * 0.49 * 0.01, 0.2, E.group.position.z + ed.l * 0.15 * 0.01); const q = f.flS(v), r = f.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; });
    await page.mouse.move(fs.x, fs.y); await page.mouse.down(); await page.mouse.move(fs.x + 12, fs.y + 4, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 20 }); await page.waitForTimeout(500); await shot('02_mid'); await page.mouse.up(); await page.waitForTimeout(1500);
    console.log('after', await boxes());
    await page.mouse.click(300, 760); await page.waitForTimeout(800); await shot('03_after_desel');
  }
  console.log('errors', errs.length); await close();
})();
