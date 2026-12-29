// S4: in line after D -> New lane -> fill it.  S5: an odd pen in the middle: 10 stalls, 1 boar pen, 10 stalls by three drags (and an insert at a join)
const H = require('./h.cjs');
(async () => {
  const { page, shot, box, st, dragPre, clickText, clickAria, close, errs } = await H.open('W_lay_lanes4', 's45');
  await clickText('Add lane', true); await page.waitForTimeout(400);
  await page.locator('[data-fl="spot:3:in"]').click(); await page.waitForTimeout(600); await shot('01_choice');
  await page.locator('[data-fl="newin"]').click(); await page.waitForTimeout(1100); await shot('02_laneE');
  await require('./dk.cjs')(page, shot, 'gest', '^l4$', '03_drag'); await page.keyboard.type('8'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await shot('04_E_filled');
  console.log('S4', JSON.stringify(await page.evaluate(() => __flow.flGeom().lanes.map((l) => l.name + ':' + l.runs.map((u) => u.n).join('|') + (l.inline ? ' inline of ' + l.inline.of : '')))));
  console.log('codes', await page.evaluate(() => __flow.Dv().room.g2.pens.filter((p) => p.code[0] === 'E').map((p) => p.code).join(',')));
  await close();
  // S5 on a fresh empty lane
  const b = await H.open('W_lay_drag', 's45b');
  await b.dragPre('gest', 0); await b.page.keyboard.type('10'); await b.page.keyboard.press('Enter'); await b.page.waitForTimeout(900);
  await b.dragPre('boar', -1); await b.page.keyboard.type('1'); await b.page.keyboard.press('Enter'); await b.page.waitForTimeout(900);
  await b.dragPre('gest', -1); await b.page.keyboard.type('10'); await b.page.keyboard.press('Enter'); await b.page.waitForTimeout(1000); await b.shot('05_three_runs');
  console.log('S5', JSON.stringify(await b.st()));
  // insert at a join: drag boar onto the join between runs
  await b.shot('05b_before_join');
  const k = await require('./dk.cjs')(b.page, b.shot, 'boar', '^e0:1', '06_join'); console.log('join target', k); await b.page.keyboard.type('1'); await b.page.keyboard.press('Enter'); await b.page.waitForTimeout(900); await b.shot('07_inserted'); console.log('S5b', JSON.stringify(await b.st()));
  console.log('errors', b.errs.length, errs.length); await b.close();
  console.log('errors', b.errs.length, errs.length); await b.close();
})();
