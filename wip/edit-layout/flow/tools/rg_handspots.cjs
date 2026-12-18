// regression: add-lane spots in a hand-sized room (W_lay_short; and W_lay_spots made hand-sized)
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/play');
const H = require('./h.cjs');
(async () => {
  {
    const { page, shot, st, clickText, close, errs } = await H.open('W_lay_short', 'hs1');
    await clickText('Add lane', true); await shot('short_add');
    console.log(JSON.stringify(await st()));
    console.log('spots', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl') + ' ' + e.getAttribute('aria-label')))));
    console.log('errs', errs.length); await close();
  }
  {
    const { page, shot, st, clickText, close, errs } = await H.open('W_lay_spots', 'hs2');
    await page.evaluate(() => { const f = window.__flow; f.op({ op: 'set_room_size', room: 'g2', w: 900, l: 2400 }); });
    await page.waitForTimeout(1200); await shot('spots_hand_900');
    console.log(JSON.stringify(await st()));
    console.log('spots', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl') + ' ' + e.getAttribute('aria-label')))));
    await page.evaluate(() => { const f = window.__flow; f.op({ op: 'set_room_size', room: 'g2', w: 1300, l: 1500 }); });
    await page.waitForTimeout(1200); await shot('spots_hand_1300x1500');
    console.log('spots', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl') + ' ' + e.getAttribute('aria-label')))));
    console.log('errs', errs.length); await close();
  }
})();
