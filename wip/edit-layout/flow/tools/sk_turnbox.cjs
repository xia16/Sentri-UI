// skeptic: model boxes (pen cm) of every part after Turn on the crate, in the 180 pen and at 120 wide
const H = require('./h.cjs');
(async () => {
  const { page, close } = await H.open('W_lay_edcrate', 'sktb', { wait: 4200 });
  const boxes = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed, E = f.flE, T = f.T; E.group.updateMatrixWorld(true); const g = E.group.position; return ed.parts.map((p, i) => { const o = f.flEdObj(i); if (!o) return p.kind + ' (no model)'; const b = new T.Box3().setFromObject(o); return p.kind + '@' + p.at + (p.turn ? '/' + p.turn : '') + ' x ' + Math.round((b.min.x - g.x) * 100) + '..' + Math.round((b.max.x - g.x) * 100) + ' z ' + Math.round((b.min.z - g.z) * 100) + '..' + Math.round((b.max.z - g.z) * 100); }).join(' | ') + '  pen ' + ed.w + 'x' + ed.l; });
  console.log('straight', await boxes());
  await page.evaluate(() => { const f = __flow, i = f.FL.ed.parts.findIndex((p) => p.kind === 'crate'); f.flEdTurn(i); }); await page.waitForTimeout(900);
  console.log('turned  ', await boxes());
  // the crate pieces only (fits.crate children), widest extent
  await page.evaluate(() => { __flow.flEdSize('w', -60); }); await page.waitForTimeout(900);
  console.log('w120 turned', await boxes());
  await page.evaluate(() => { const f = __flow, i = f.FL.ed.parts.findIndex((p) => p.kind === 'crate'); f.flEdTurn(i); }); await page.waitForTimeout(900);
  console.log('w120 straight', await boxes());
  await close();
})();
