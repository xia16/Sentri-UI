// round 9 room agent: a copy of r10_hov.cjs. There is no list of lanes to pick lane 0 from: its letter in the room picks it.
// resting the pointer on a pen type's row opens a bigger, slowly turning 3D look at it; it follows the row, and goes on leave or press
const V = require('./v1h.cjs');
const board = process.argv[2] || 'W_lay_run', tag = process.argv[3] || 'hv', open = process.argv[4] || 'pick';
(async () => {
  const S = await V.open(board, tag);
  const { page, shot, close, errs, clickSel, st } = S;
  await page.waitForTimeout(3000);
  await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(300);
  const s0 = await st(); if (!s0.sel || s0.sel.run != null) { const q = await page.evaluate(() => { const L = [...__flow.labels.values()].find((x) => x.kind === 'lane' && x.lane === 0 && x.roomId === __flow.ui().roomId); if (!L || !L.el) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); if (q) await page.mouse.click(q.x, q.y); } await page.waitForTimeout(600);
  if (open === 'pick') { await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(600); }
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-hov]')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.getAttribute('data-hov'), x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; }).filter((r) => r.h > 0));
  console.log('rows', rows.length, rows.slice(0, 6).map((r) => r.id).join(' '));
  if (!rows.length) { console.log('errors', errs.length); await close(); return; }
  const card = () => page.evaluate(() => { const c = document.querySelector('[data-hovcard]'), f = __flow, H = f.flHov || {}; if (!c) return 'no card'; const r = c.getBoundingClientRect(); return 'on ' + !!H.on + ' id ' + H.id + ' op ' + c.style.opacity + ' at ' + Math.round(r.left) + ',' + Math.round(r.top) + ' turn ' + (H.a || 0).toFixed(2); });
  const r0 = rows[0], r1 = rows[Math.min(2, rows.length - 1)];
  await page.mouse.move(r0.x, r0.y); await page.waitForTimeout(150); console.log('150ms   ', await card());
  await page.waitForTimeout(700); console.log('850ms   ', await card()); await shot('1_hover');
  await page.waitForTimeout(1500); console.log('+1.5s   ', await card()); await shot('2_turned');
  await page.mouse.move(r1.x, r1.y); await page.waitForTimeout(400); console.log('next row', await card()); await shot('3_next');
  await page.mouse.move(700, 400); await page.waitForTimeout(400); console.log('left    ', await card());
  await page.mouse.move(r0.x, r0.y); await page.waitForTimeout(900); await page.mouse.down(); await page.waitForTimeout(250); console.log('pressed ', await card());
  await page.mouse.move(700, 420, { steps: 8 }); await page.waitForTimeout(400); console.log('dragging', await card()); await page.mouse.up(); await page.waitForTimeout(500);
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
