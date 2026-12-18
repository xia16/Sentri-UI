const O = require('./one.cjs');
(async () => {
  const S = await O.open('one'); const { page, shot, errs, app, close } = S;
  await shot('1_home');
  const A = app();
  const size = () => A.evaluate(() => { const c = document.querySelector('[aria-label="3D model of the farm"]'); const r = c && c.getBoundingClientRect(); const u = window.__flow ? window.__flow.ui() : (document.querySelector('[data-flow]') ? 'flow' : null); return (r ? [Math.round(r.left), Math.round(r.width)].join('+') : 'no canvas') + ' | ' + (u && u.vm ? 'vm ' + u.vm + ' view ' + u.view + ' room ' + u.roomId : u); });
  await A.getByText('Farm view', { exact: true }).first().click(); await page.waitForTimeout(6000); console.log('farm view', await size()); await shot('2_farmview');
  const vis = async (t) => A.getByText(t, { exact: true }).first().isVisible().catch(() => false);
  console.log('Edit layout visible', await vis('Edit layout'));
  if (!(await vis('Edit layout'))) { const m = A.locator('[aria-label^="More view"]'); console.log('more btn', await m.count()); if (await m.count()) { await m.first().click(); await page.waitForTimeout(600); } await shot('3_more'); }
  await A.getByText('Edit layout', { exact: true }).first().click(); await page.waitForTimeout(3000);
  console.log('edit', await size()); await shot('4_edit');
  console.log('errors', errs.length); await close();
})();
