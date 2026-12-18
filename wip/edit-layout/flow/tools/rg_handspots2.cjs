// regression: add-lane spots in hand-sized rooms of several sizes (W_lay_spots, room sized by hand with flop)
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/play');
const H = require('./h.cjs');
const sizes = [[1300, 1500], [1500, 2400], [1600, 3200]];
(async () => {
  for (const [w, l] of sizes) {
    const { page, shot, st, close, errs } = await H.open('W_lay_spots', 'hs3');
    await page.evaluate(([w, l]) => { const f = window.__flow; f.FL.add = false; f.flop([{ op: 'set_room_size', room: 'g2', w: w, l: l }], 'size'); f.reframe(10); }, [w, l]);
    await page.waitForTimeout(1500);
    await page.getByText('Add lane', { exact: true }).first().click(); await page.waitForTimeout(900);
    await shot('hand_' + w + 'x' + l);
    const s = await st(); console.log(w, l, JSON.stringify({ W: s.W, L: s.L, lanes: s.lanes }));
    console.log('spots', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl')))));
    console.log('errs', errs.length); await close();
  }
})();
