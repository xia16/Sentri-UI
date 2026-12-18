// a room in View, then Edit layout and Done: is the room framed the same after the chat comes back?
const O = require('./one.cjs');
(async () => {
  const S = await O.open('done'); const { page, shot, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const info = () => A.evaluate(() => { const f = window.__flow; if (!f) return 'no flow yet'; const u = f.ui(); const c = f.cam || {}; return 'vm ' + u.vm + ' view ' + u.view + ' room ' + u.roomId + ' W ' + f.W + ' orbit ' + !!f.orbitOn + ' cam ' + JSON.stringify(c, (k, v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v).slice(0, 160); });
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2500);
  let p = await roomLabel('^\\s*Room 1'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(3500); console.log('b', await info()); await shot('b_edit');
  await A.locator('[data-fl="done"]').first().click(); await page.waitForTimeout(1500); console.log('c', await info()); await shot('c_done');
  await page.waitForTimeout(4000); console.log('d', await info()); await shot('d_later');
  console.log('errors', errs.length); await close();
})();
