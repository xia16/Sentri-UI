// draw a path in plain view: from Room 2's door out and along, with the rubber line showing; then Esc cancels a second one
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'dr');
  const { page, shot, close, errs } = S;
  const btn = (re) => page.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('button,[role=button]')].find((x) => r.test(x.textContent.trim())); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re.source);
  const click = async (re) => { const b = await btn(re); if (!b) { console.log('NO BUTTON', re.source); return; } await page.mouse.click(b.x, b.y); await page.waitForTimeout(700); };
  await click(/^Paths$/); await page.waitForTimeout(900);
  await click(/^Draw a path$/);
  const pts = await page.evaluate(() => { const f = __flow, d = f.pathDoors().find((x) => /room2|r2/i.test(x.rid)) || f.pathDoors()[5]; const a = d.a; return { rid: d.rid, s: [f.pathScr(a.x, a.z), f.pathScr(a.x, a.z + 4.4), f.pathScr(a.x + 30, a.z + 4.6)] }; });
  console.log('from', pts.rid);
  for (const p of pts.s.slice(0, 2)) { await page.mouse.move(p.x, p.y, { steps: 4 }); await page.mouse.click(p.x, p.y); await page.waitForTimeout(300); }
  await page.mouse.move(pts.s[2].x, pts.s[2].y, { steps: 6 }); await page.waitForTimeout(400);
  console.log('hover', await page.evaluate(() => JSON.stringify([__flow.pathHover, __flow.pathDraw && __flow.pathDraw.pts.length, document.elementFromPoint(700, 560) && document.elementFromPoint(700, 560).tagName, !!__flow.pathKeys])));
  await shot('01_rubber');
  await page.mouse.click(pts.s[2].x, pts.s[2].y); await page.waitForTimeout(300);
  await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  console.log('after enter', await page.evaluate(() => JSON.stringify([__flow.pathDraw, (__flow.M().paths || []).slice(-1)[0]])));
  await shot('02_done');
  await click(/^Draw a path$/); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  console.log('esc', await page.evaluate(() => JSON.stringify([__flow.pathDraw, __flow.pathMode])));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  console.log('esc2', await page.evaluate(() => JSON.stringify([__flow.pathDraw, __flow.pathMode])));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
