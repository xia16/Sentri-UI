// reviewer: explore the merged one screen (farm level, room level)
const O = require('./one.cjs');
(async () => {
  const S = await O.open('x1' + (process.env.DAY ? 'D' : 'N')); const { page, shot, errs, app, close } = S;
  const A = app(); const wait = (ms) => page.waitForTimeout(ms);
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 6000 }); await wait(1200); };
  await clickT('Farm view'); await wait(4500);
  await clickT('Edit layout'); await wait(2500);
  console.log(await A.evaluate(() => { const f = window.__flow; const M = f.M(); return JSON.stringify({ ui: f.ui(), rooms: M.rooms.map((r) => [r.id, r.name, r.zone, r.at, (r.lanes || []).length, (r.doors || []).length]), zones: M.zones.map((z) => [z.id, z.name]), paths: (M.paths || []).length, types: M.types.map((t) => t.id) }); }));
  await shot('01_farm');
  // the More menu
  await clickT('More'); await shot('02_more');
  console.log('more:', await A.evaluate(() => { const m = [...document.querySelectorAll('[data-edmenu] button')].map((b) => b.innerText.replace(/\s+/g, ' ')); return JSON.stringify(m); }));
  await page.keyboard.press('Escape'); await page.mouse.click(700, 860); await wait(600);
  console.log('errors', errs.length, errs.slice(0, 4).join(' | ')); await close();
})();
