// plain View: Farm view, click Farrowing room 1 (no edit) - how is the room framed at 950 wide?
const O = require('./one.cjs');
(async () => {
  const S = await O.open('vr'); const { page, shot, errs, app, close } = S; const A = app();
  await A.getByText('Farm view', { exact: true }).first().click(); await page.waitForTimeout(5000);
  await page.mouse.click(936, 440); await page.waitForTimeout(4500); await shot('room_view');
  console.log('head', await A.evaluate(() => { const h = [...document.querySelectorAll('div')].find((d) => /Farrowing Room 1/.test(d.textContent || '') && d.children.length < 4); return h ? h.textContent.slice(0, 60) : '-'; }));
  console.log('errors', errs.length); await close();
})();
