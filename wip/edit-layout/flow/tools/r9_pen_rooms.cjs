const O = require('./one.cjs');
(async () => {
  const S = await O.open('rooms'); const { page, errs, app, close } = S; const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  console.log(await A.evaluate(() => { const f = window.__flow, m = f.M(); return m.rooms.map((r) => r.id + ' ' + r.name + ' : ' + (r.lanes || []).map((l) => (l.runs || []).map((u) => u.type + 'x' + u.n).join('+')).join(' / ')).join('\n') + '\nTYPES ' + m.types.map((t) => t.id + '(' + (t.preset || t.base || '') + ')' + t.w + 'x' + t.l).join(' '); }));
  await close();
})();
