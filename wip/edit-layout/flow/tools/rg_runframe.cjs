// regression: run close-up framing by a real click on a pen (12 crates; 2 lanes of 8; 10+8 stalls with a gap)
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/play');
const H = require('./h.cjs');
(async () => {
  for (const [b, code] of [['W_lay_count', 'A4'], ['W_lay_spots', 'B6'], ['W_lay_gap', 'D14'], ['W_lay_gap', 'C3']]) {
    const { page, shot, st, close, errs } = await H.open(b, 'frame_' + b + '_' + code, { wait: 3500 });
    if (b === 'W_lay_count') { await page.keyboard.press('Enter'); await page.waitForTimeout(900); }
    if (b === 'W_lay_spots') { await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
    const p = await page.evaluate((c) => window.__flow.flPenScreen(c), code); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1800); await shot('a');
    const tb = await page.evaluate(() => { const e = document.querySelector('[data-flow]'); const r = [...e.querySelectorAll('div')].filter((d) => /Same each time|Edit pen/.test(d.textContent || '') && d.children.length > 2).map((d) => d.getBoundingClientRect()).sort((a, b2) => a.width * a.height - b2.width * b2.height)[0]; return r ? { x0: Math.round(r.left), y0: Math.round(r.top), x1: Math.round(r.right), y1: Math.round(r.bottom) } : null; });
    const s = await st(); console.log(b, code, JSON.stringify(s.sel), 'toolbar', JSON.stringify(tb), 'errs', errs.length);
    await close();
  }
})();
