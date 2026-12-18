// after a press the hover look stays shut while the pointer rests (the panel redraws under it); moving on opens it again
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_run', 'hq'); const { page, shot, close, errs, clickSel, st } = S;
  await page.waitForTimeout(3000);
  await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(300);
  const s0 = await st(); if (!s0.sel || s0.sel.run != null) await clickSel('[data-fl="lane:0"]').catch(() => {}); await page.waitForTimeout(600);
  const on = () => page.evaluate(() => { const H = __flow.flHov || {}; return !!H.on; });
  await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(600);
  const r = await page.evaluate(() => { const e = document.querySelector('[data-fl="pickt:sick"]'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + 60, y: b.top + b.height / 2 }; });
  await page.mouse.move(r.x, r.y); await page.waitForTimeout(900); console.log('rest on row  ', await on());
  await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(1400); console.log('after press  ', await on()); await shot('1_after_press');
  await page.keyboard.type('2'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); console.log('after count  ', await on());
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-hov]')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left + 60, y: b.top + b.height / 2, h: b.height }; }).filter((b) => { const e = document.elementFromPoint(b.x, b.y); return e && e.closest('[data-hov]'); }).filter((b) => b.h > 0 && (() => { const e = document.elementFromPoint(b.x, b.y); return e && e.closest('[data-hov]'); })()));
  await page.evaluate(() => { const f = __flow, o1 = f.flHovAt.bind(f), o2 = f.flHovShow.bind(f); window.__hl = []; f.flHovAt = (t) => { window.__hl.push('at ' + (t ? t.getAttribute('data-hov') : 'null') + ' q' + !!(f.flHov || {}).quiet); return o1(t); }; f.flHovShow = (id, t) => { window.__hl.push('show ' + id + ' drag ' + !!(f.FL.drag || (f.FL.ed && f.FL.ed.drag)) + ' pre ' + !!f.flHovPre(id)); return o2(id, t); }; });
  console.log('rows', JSON.stringify(rows.slice(0, 3)), 'at', await page.evaluate((r) => { const e = document.elementFromPoint(r.x, r.y); const h = e && e.closest('[data-hov]'); return (e ? e.tagName : '-') + ' hov ' + (h ? h.getAttribute('data-hov') : '-'); }, rows[0] || { x: 0, y: 0 }));
  if (rows.length) { await page.mouse.move(rows[0].x, rows[0].y + 3, { steps: 6 }); await page.waitForTimeout(900); console.log('moved to row ', await on(), await page.evaluate(() => window.__hl.join(' | '))); }
  console.log('errors', errs.length); await close();
})();
