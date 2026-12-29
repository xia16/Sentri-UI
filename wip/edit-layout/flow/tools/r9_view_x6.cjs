const O = require('./one.cjs');
(async () => {
  const S = await O.open('x6'); const { page, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  await A.evaluate(() => window.__l3.goRoom('fr2')); await page.waitForTimeout(3500);
  for (let i = 0; i < 3; i++) { await A.evaluate(() => window.__l3.zoomBy(0.6)); await page.waitForTimeout(700); }
  await page.waitForTimeout(1500);
  console.log(await A.evaluate(() => { const c = window.__l3, sb = c.labelsEl.parentNode.getBoundingClientRect(), cb = c.renderer.domElement.getBoundingClientRect(), out = ['W ' + c.W + ' H ' + c.H + ' stage ' + sb.width + 'x' + sb.height + ' canvas ' + cb.width + 'x' + cb.height + ' labelsEl ' + JSON.stringify(c.labelsEl.getBoundingClientRect())]; c.labels.forEach((L) => { if (L.el.style.display === 'none') return; const b = L.el.getBoundingClientRect(); if (b.right - sb.left > sb.width + 1 || b.left < sb.left - 1 || b.top < sb.top - 1 || b.bottom > sb.bottom + 1) out.push(L.key + ' vis ' + L.vis + ' shown ' + L.shown + ' sx ' + Math.round(L.sx) + ' sy ' + Math.round(L.sy) + ' w ' + L.w + ' rect ' + Math.round(b.left - sb.left) + ',' + Math.round(b.top - sb.top) + ' ' + L.el.style.transform + ' disp ' + JSON.stringify(L.el.style.display) + ' op ' + getComputedStyle(L.el).opacity + ' vis ' + getComputedStyle(L.el).visibility); }); return out.join('\n'); }));
  await close();
})();
