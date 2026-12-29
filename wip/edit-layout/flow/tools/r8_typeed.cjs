const V = require('./v1h.cjs');
(async () => {
  for (const id of (process.argv[2] || 'straw,flatdeck,wtf').split(',')) {
    const S = await V.open('W_lay_empty', 'te_' + id); const { page, shot, clickSel, close, errs } = S;
    await page.waitForTimeout(2000);
    await page.evaluate((id) => { const f = __flow; f.flop([{ op: 'place_lane', room: 'g2' }], 'Add lane'); f.flop([{ op: 'add_run', room: 'g2', lane: 'A', type: f.flType(f.flPreFor(id)), n: 2 }], 'Add pens'); f.FL.sel = { lane: 0 }; f.bump(); }, id);
    await page.waitForTimeout(1500);
    await shot('00'); console.log('keys', await page.evaluate(() => [...document.querySelectorAll('[data-fl]')].map((b) => b.getAttribute('data-fl')).filter((k) => /^(grp|ed|lane|run)/.test(k)).join(' ')));
    for (const k of ['grp:0', 'ed:edit:0']) { await clickSel('[data-fl="' + k + '"]'); await page.waitForTimeout(800); }
    await page.waitForTimeout(2200); await shot('01');
    console.log(id, await page.evaluate(() => __flow.FL.ed ? __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + '/' + (p.opt && p.opt.type)).join(' ') : 'no editor'), '| errors', errs.length);
    await close();
  }
})();
