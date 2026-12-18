const V = require('./v1h.cjs');
(async () => {
  const S = await V.open(process.argv[2] || 'W_lay_edgroup', 'gk');
  const { page, shot, clickSel, close, errs } = S;
  await page.waitForTimeout(2500);
  const parts = () => page.evaluate(() => __flow.FL.ed.parts.map((p, i) => i + ':' + p.kind + '@' + p.at + (p.opt ? '/' + (p.opt.type || '') + (p.opt.shared ? '+shared' : '') : '')).join(' '));
  console.log('base', await page.evaluate(() => __flow.FL.ed.base), '|', await parts());
  const pick = async (k, at) => { const i = await page.evaluate((q) => __flow.FL.ed.parts.findIndex((p) => p.kind === q[0] && (!q[1] || p.at === q[1])), [k, at]); if (i < 0) return -1;
    const bp = await page.evaluate((i) => { const f = __flow, E = f.flE, o = f.flEdObj(i); E.group.updateMatrixWorld(true); const q = f.flEdScrBox(new f.T.Box3().setFromObject(o)); for (let fy = 0.9; fy > 0.05; fy -= 0.1) for (let fx = 0.5; fx < 0.96; fx += 0.15) for (const sx of [1, -1]) { const x = (q.x0 + q.x1) / 2 + sx * (fx - 0.5) * (q.x1 - q.x0), y = q.y0 + fy * (q.y1 - q.y0); if (f.flEdPick(x, y) === i) return { x: x, y: y, w: Math.round(q.x1 - q.x0), h: Math.round(q.y1 - q.y0) }; } return { x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2, w: -1 }; }, i);
    console.log("  aim", k, JSON.stringify(bp));
    await page.mouse.click(bp.x, bp.y); await page.waitForTimeout(700); return await page.evaluate(() => __flow.FL.ed.sel); };
  const panel = () => page.evaluate(() => { const b = document.querySelector('[data-fl^="ed:kind:"]'); return b ? b.closest('[data-scroll]').innerText.replace(/\s+/g, ' ').slice(0, 170) : 'no kinds'; });
  console.log('picked feeder ->', await pick('feeder'), '|', await panel()); await shot('01_feeder');
  const ks = await page.evaluate(() => [...document.querySelectorAll('[data-fl^="ed:kind:"]')].map((b) => { const r = b.getBoundingClientRect(); return b.textContent + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }).join(', '));
  console.log('kind buttons', ks);
  for (const t of ['dry', 'spaces', 'drop', 'wetdry']) { await clickSel('[data-fl="ed:kind:' + t + '"]'); await page.waitForTimeout(900); console.log(' kind', t, '->', await parts(), '| share btn', await page.evaluate(() => !!document.querySelector('[data-fl="ed:share"]'))); await shot('02_feeder_' + t); }
  if (await page.evaluate(() => !!document.querySelector('[data-fl="ed:share"]'))) { await clickSel('[data-fl="ed:share"]'); await page.waitForTimeout(900); console.log(' two-sided ->', await parts()); await shot('03_feeder_shared'); }
  console.log('picked drinker ->', await pick('drinker'), '|', await panel());
  for (const t of ['swing', 'nipple']) { await clickSel('[data-fl="ed:kind:' + t + '"]'); await page.waitForTimeout(900); console.log(' kind', t, '->', await parts()); await shot('04_drinker_' + t); }
  await clickSel('[data-fl="ed:undo"]'); await page.waitForTimeout(600); console.log('undo ->', await parts());
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
