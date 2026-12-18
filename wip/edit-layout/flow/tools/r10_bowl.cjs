const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 'bw'); const { page, shot, close, errs, clickSel } = S;
  await page.waitForTimeout(2500);
  await page.evaluate(() => { const f = __flow; f.flop([{ op: 'place_lane', room: 'g2' }], 'Add lane'); f.flop([{ op: 'add_run', room: 'g2', lane: 'A', type: f.flType(f.flPreFor('ffarrow')), n: 2 }], 'Add pens'); f.FL.sel = { lane: 0 }; f.bump(); });
  await page.waitForTimeout(1500); for (const k of ['grp:0', 'ed:edit:0']) { await clickSel('[data-fl="' + k + '"]'); await page.waitForTimeout(800); } await page.waitForTimeout(3500);
  for (const sh of ['sq', 'long', 'tri']) {
    const r = await page.evaluate((sh) => { const f = __flow, ed = f.FL.ed, T = f.T, i = ed.parts.findIndex((p) => p.kind === 'box'); const parts = ed.parts.map((p) => Object.assign({}, p)); const o = Object.assign({}, parts[i].opt || {}); if (sh === 'sq') delete o.shape; else o.shape = sh; parts[i].opt = o; f.flEdCommit(parts, ed.w, ed.l, i); f.flEdBuild();
      const E = f.flE, fit = E.b.fits, g = E.group; g.updateMatrixWorld(true); const cm = (o) => { if (!o) return null; const b = new T.Box3().setFromObject(o), gp = g.position; return { x: [Math.round((b.min.x - gp.x) * 100), Math.round((b.max.x - gp.x) * 100)], z: [Math.round((b.min.z - gp.z) * 100), Math.round((b.max.z - gp.z) * 100)] }; };
      let rack = null; E.b.root.traverse((o) => { if (!rack && o.isMesh && o.material && o.material.color && o.material.color.getHexString && /strawDk/.test(o.material.name || '')) rack = o; });
      return { L: ed.l, bowl: cm(fit.creepBowl), box: cm(fit.creep) }; }, sh);
    console.log(sh.padEnd(5), JSON.stringify(r));
  }
  console.log('errors', errs.length); await close();
})();
