// exploration: View in the one screen, room level zoomed out and in; then Edit layout Gestation 2 zoomed out
const O = require('./one.cjs');
(async () => {
  const S = await O.open(process.env.TAG || 'x'); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  const st = () => A.evaluate(() => { const c = window.__l3; const u = c.ui(); return 'view ' + u.view + ' vm ' + u.vm + ' room ' + u.roomId + ' ppm ' + c.ppm().toFixed(1) + ' pk ' + c.pkRoom + ' labels ' + [...c.labels.values()].filter((L) => L.shown).map((L) => L.kind).reduce((a, k) => { a[k] = (a[k] || 0) + 1; return a; }, {}) && JSON.stringify([...c.labels.values()].filter((L) => L.shown).map((L) => L.kind).reduce((a, k) => { a[k] = (a[k] || 0) + 1; return a; }, {})); });
  const room = process.env.RM || 'g2';
  await A.evaluate((r) => window.__l3.goRoom(r), room); await page.waitForTimeout(4000);
  console.log('room', await st()); await shot(room + '_v0');
  for (let i = 0; i < 2; i++) { await A.evaluate(() => window.__l3.zoomBy(1.5)); await page.waitForTimeout(1200); }
  console.log('out', await st()); await shot(room + '_vout');
  for (let i = 0; i < 2; i++) { await A.evaluate(() => window.__l3.zoomBy(1.5)); await page.waitForTimeout(1200); }
  console.log('out2', await st()); await shot(room + '_vout2');
  for (let i = 0; i < 7; i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(900); }
  console.log('in', await st()); await shot(room + '_vin');
  await A.evaluate(() => window.__l3.goUp && window.__l3.goUp()); await page.waitForTimeout(3000);
  await A.getByText('Edit layout', { exact: true }).first().click(); await page.waitForTimeout(2500);
  await A.evaluate((r) => window.__l3.goRoom(r), room); await page.waitForTimeout(3500);
  console.log('edit', await st()); await shot(room + '_e0');
  for (let i = 0; i < 2; i++) { await A.evaluate(() => window.__l3.zoomBy(1.5)); await page.waitForTimeout(1200); }
  console.log('eout', await st()); await shot(room + '_eout');
  for (let i = 0; i < 2; i++) { await A.evaluate(() => window.__l3.zoomBy(1.5)); await page.waitForTimeout(1200); }
  console.log('eout2', await st()); await shot(room + '_eout2');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
