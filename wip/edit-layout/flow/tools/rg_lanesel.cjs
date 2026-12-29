// regression: is the selected lane / run visible? (gestation lanes in W_lay_gap, crate lanes in W_lay_spots, group-with-stalls in W_lay_roomgroup)
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/play');
const H = require('./h.cjs');
const letter = (page, n) => page.evaluate((n) => { const L = [...__flow.labels.values()].find((x) => x.kind === 'lane' && x.lane === n && x.roomId === __flow.ui().roomId); const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, n);
(async () => {
  for (const [b, n] of [['W_lay_gap', 1], ['W_lay_roomgroup', 1]]) {
    const { page, shot, st, close, errs } = await H.open(b, 'sel_' + b, { wait: 3500 });
    const p = await letter(page, n); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1200); await shot('lane'); console.log(b, JSON.stringify((await st()).sel), 'errs', errs.length);
    await close();
  }
})();
