// a part held off the pen floats under the pointer; the creep box over the pen says what it replaces
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_edcrate', 'off');
  const { page, shot, close, errs } = S;
  await page.waitForTimeout(6000);
  const st = () => page.evaluate(() => { const f = __flow, d = f.FL.ed.drag, G = f.flEdGh, gh = document.querySelector('[data-edghost]'); return JSON.stringify({ goal: d && d.gh3 ? { snap: d.gh3.snap, y: d.gh3.y } : null, held: G ? G.g.visible : null, label: gh ? gh.style.display + ':' + gh.textContent : '-' }); });
  for (const [k, pts] of [['drinker', [[300, 700], [330, 260]]], ['box', [[640, 520]]]]) {
    const tray = await S.box('[data-edpart="' + k + '"]');
    await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 40, tray.y + 6, { steps: 5 });
    let n = 0;
    for (const p of pts) { await page.mouse.move(p[0], p[1], { steps: 12 }); await page.waitForTimeout(700); console.log(k, p.join(','), await st()); await shot(k + '_' + (++n)); }
    await page.keyboard.press('Escape'); await page.mouse.move(tray.x, tray.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(600);
    console.log(' after', await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at).join(' ')), await st());
  }
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
