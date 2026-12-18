// quick look (room agent): one screen -> Farm view -> Edit layout -> a room; screenshots of what is there
const O = require('./one.cjs');
(async () => {
  const S = await O.open(process.env.TAG || 'look'); const { page, shot, errs, app, close } = S;
  const A = app();
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  await shot('0_farm');
  let p = await roomLabel(process.env.ROOM || 'Farrowing Room 2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500);
  await shot('1_room');
  const steps = (process.env.STEPS || '').split('||').filter(Boolean);
  for (const s of steps) {
    if (s.startsWith('jsf:')) { console.log(s, await A.evaluate(require('fs').readFileSync(s.slice(4), 'utf8'))); await page.waitForTimeout(1200); }
    else if (s.startsWith('js:')) { console.log(s, await A.evaluate(s.slice(3))); await page.waitForTimeout(1200); }
    else if (s.startsWith('tap:')) { const b = await A.locator(s.slice(4)).first().boundingBox(); if (b) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1200); } else console.log('no', s); }
    else if (s.startsWith('xy:')) { const [x, y] = s.slice(3).split(':').map(Number); await page.mouse.click(x, y); await page.waitForTimeout(1500); }
    else if (s.startsWith('shot:')) await shot(s.slice(5));
    else if (s.startsWith('pen:')) { const q = await A.evaluate((c) => window.__flow.flPenScreen(c), s.slice(4)); if (q) { await page.mouse.click(q.x, q.y); await page.waitForTimeout(1500); } else console.log('no pen', s); }
    else if (s.startsWith('key:')) { await page.keyboard.press(s.slice(4)); await page.waitForTimeout(1200); }
    else if (s.startsWith('type:')) { await page.keyboard.type(s.slice(5)); await page.waitForTimeout(600); }
    else if (s.startsWith('room:')) { const q = await roomLabel(s.slice(5)); if (q) { await page.mouse.click(q.x, q.y); await page.waitForTimeout(2500); } else console.log('no room', s); }
    else if (s.startsWith('drag:')) { const [x0, y0, x1, y1] = s.slice(5).split(':').map(Number); await page.mouse.move(x0, y0); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12); await page.waitForTimeout(40); } await page.mouse.up(); await page.waitForTimeout(1400); }
    else if (s.startsWith('dragsel:')) { const [sel, dx, dy] = s.slice(8).split('::'); const b = await A.locator(sel).first().boundingBox(); if (!b) { console.log('no', s); continue; } const x0 = b.x + b.width / 2, y0 = b.y + b.height / 2; await page.mouse.move(x0, y0); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x0 + (+dx) * k / 12, y0 + (+dy) * k / 12); await page.waitForTimeout(40); } await page.mouse.up(); await page.waitForTimeout(1400); }
    else if (s.startsWith('mv:')) { const [x, y] = s.slice(3).split(':').map(Number); await page.mouse.move(x - 30, y - 10); await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(700); }
    else if (s.startsWith('pdrag:')) { const [c0, c1, hold] = s.slice(6).split(':'); const a = await A.evaluate((c) => window.__flow.flPenScreen(c), c0), q = await A.evaluate((c) => window.__flow.flPenScreen(c), c1); if (!a || !q) { console.log('no pens', s); continue; } await page.mouse.move(a.x, a.y); await page.mouse.down(); for (let k = 1; k <= 16; k++) { await page.mouse.move(a.x + (q.x - a.x) * k / 16, a.y + (q.y - a.y) * k / 16); await page.waitForTimeout(40); } if (hold) { await shot(hold); } await page.mouse.up(); await page.waitForTimeout(1400); }
    else if (s.startsWith('wait:')) await page.waitForTimeout(+s.slice(5));
  }
  console.log('errors', errs.length, errs.slice(0, 4).join(' | ')); await close();
})();
