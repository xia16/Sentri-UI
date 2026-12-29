// regression: Add lane spots in busier rooms; prints spot dots and min distance between them
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/play');
const H = require('./h.cjs');
(async () => {
  for (const b of ['W_lay_move', 'W_lay_gap', 'W_lay_cont', 'W_lay_roomgroup', 'W_lay_count']) {
    const { page, shot, close, errs } = await H.open(b, 'spots_' + b, { wait: 3500 });
    await page.getByText('Add lane', { exact: true }).first().click(); await page.waitForTimeout(1000); await shot('add');
    const d = await page.evaluate(() => { const ds = [...document.querySelectorAll('[data-fl^="spot"],[data-fl="endrow"]')].map((e) => { const r = e.getBoundingClientRect(); return { k: e.getAttribute('data-fl'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }); let m = 1e9; ds.forEach((a, i) => ds.forEach((c, j) => { if (j > i) m = Math.min(m, Math.hypot(a.x - c.x, a.y - c.y)); })); return { ds, min: Math.round(m) }; });
    console.log(b, JSON.stringify(d), 'errs', errs.length); await close();
  }
})();
