const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_edgrow', 'dbg');
  const { page, close, errs } = S;
  await page.waitForTimeout(6000);
  const out = await page.evaluate(() => {
    const f = __flow, ed = f.FL.ed, res = [];
    // a right-wall row of 5, then ask where a 6th goes for points along the right wall
    const r = f.flEdPlace(ed, { kind: 'stalls', at: 'right', pos: 50, n: 5, opt: { lock: false } }, -1); ed.parts = r.parts; ed.w = r.w; ed.l = r.l;
    const W = ed.w, L = ed.l, bx = f.flEdBoxes(ed, -1);
    [-L / 2 + 20, -L / 2 + 60, 0, L / 2 - 20].forEach((z) => { const s = f.flEdSnap('stalls', W / 2 - 4, z, ed, -1, bx); const j = s && !s.full ? f.flEdJoin(ed, s, { x: W / 2 - 4, z: z }) : null; res.push({ z: Math.round(z), snap: s, join: j ? (j.err || { dir: j.dir, n: j.parts.find((p) => p.kind === 'stalls').n }) : null }); });
    return { W: W, L: L, rect: f.flEdBankRect(ed.parts.find((p) => p.kind === 'stalls'), W, L), res: res };
  });
  console.log(JSON.stringify(out, null, 0));
  console.log('errors', errs.length); await close();
})();
