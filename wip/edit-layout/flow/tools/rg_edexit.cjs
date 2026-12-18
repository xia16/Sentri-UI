// regression: open the pen editor from a run, leave it (Cancel; Esc), and check the room comes back as it was
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/edexit');
const H = require('./h.cjs');
const vis = (page) => page.evaluate(() => { const f = window.__flow; let n = 0, v = 0; f.scene.children.forEach((c) => { n++; if (c.visible) v++; }); const labs = [...f.labels.values()].filter((L) => L.vis).length; return { children: n, visible: v, labels: labs, ui: f.ui().vm + '/' + f.ui().view, ed: !!(f.FL && f.FL.ed), sel: f.FL && f.FL.sel, past: f.hist && f.hist.past.length }; });
(async () => {
  for (const how of ['cancel', 'esc', 'back']) {
    const { page, shot, close, errs, clickText } = await H.open('W_lay_run', 'ed_' + how, { wait: 4000 });
    await shot('0_before'); const a = await vis(page); console.log(how, 'before', JSON.stringify(a));
    await clickText('Edit pen', true); await page.waitForTimeout(1800); await shot('1_editor'); console.log(how, 'editor', JSON.stringify(await vis(page)));
    if (how === 'cancel') await clickText('Cancel', true);
    if (how === 'esc') await page.keyboard.press('Escape');
    if (how === 'back') { const b = page.locator('[aria-label="Back"]'); if (await b.count()) await b.first().click(); else console.log('no Back in editor'); }
    await page.waitForTimeout(2200); await shot('2_after'); const c = await vis(page); console.log(how, 'after', JSON.stringify(c), 'errs', errs.length);
    await close();
  }
})();
