const V = require('./v1h.cjs');
(async () => {
  for (const [id, n] of [['wtf', 5], ['flatdeck', 6], ['straw', 2]]) {
    const S = await V.open('W_lay_empty', 'ty_' + id);
    const { page, shot, close, errs } = S;
    await page.waitForTimeout(2200);
    const out = await page.evaluate((q) => {
      const f = __flow, pre = f.flPreFor(q[0]); if (!pre.spec) return q[0] + ' missing';
      f.flop([{ op: 'place_lane', room: 'g2' }], 'Add lane');
      const t = f.flType(pre), ln = f.flGeom().lanes[0].name;
      f.flop([{ op: 'add_run', room: 'g2', lane: ln, type: t, n: q[1] }], 'Add pens');
      const g = f.flGeom(), L = g.lanes[0];
      return q[0] + ' lane ' + ln + ' runs ' + JSON.stringify(L.runs.map((r) => r.n)) + ' room ' + g.W / 100 + 'x' + g.L / 100;
    }, [id, n]);
    console.log(out);
    await page.evaluate(() => { const f = __flow; f.FL.sel = { lane: 0 }; f.flBump ? f.flBump() : f.bump(); });
    await page.waitForTimeout(2600); await shot('01');
    console.log('  errors', errs.length, errs.slice(0, 2).join(' | '));
    await close();
  }
})();
