// pen agent: the name field of a new pen type: empty, focus, typing, a long name
const O = require('./one.cjs');
(async () => {
  const S = await O.open('name'); const { page, shot, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  let p = await roomLabel('Gestation 1'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500);
  await A.evaluate(() => { const f = window.__flow; f.FL.sel = { lane: 0, run: null }; f.flBump(); f.flNpOpen(); }); await page.waitForTimeout(1500); await shot('0_picker');
  await A.evaluate(() => { window.__flow.flNpPick(process && 0 || 'gstalls'); }).catch(async () => { await A.evaluate(() => window.__flow.flNpPick('gstalls')); });
  await page.waitForTimeout(3500); await shot('1_empty');
  const inp = A.locator('[data-fl-in="edname"]');
  if (await inp.count()) { const b = await inp.boundingBox(); await page.mouse.click(b.x + 20, b.y + b.height / 2); await page.waitForTimeout(500); await shot('2_focus'); await page.keyboard.type('Our stall pen', { delay: 30 }); await page.waitForTimeout(500); await shot('3_typed'); await page.keyboard.type(' for twelve big sows in the old barn', { delay: 10 }); await page.waitForTimeout(500); await shot('4_long'); await page.mouse.click(700, 500); await page.waitForTimeout(600); await shot('5_blur'); }
  console.log('errors', errs.length); await close();
})();
