// open the farm board, step into a room (argv[4], default g2), then run a page script
const V = require('./v1h.cjs'), fs = require('fs');
(async () => { const S = await V.open(process.argv[2] || 'W_lay_farm', 'ev'); const page = S.page, rid = process.argv[4] || 'g2';
  if (rid !== 'none') { const p = await page.evaluate((id) => { const rm = __flow.rooms.find((x) => x.id === id); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; }, rid);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(2000); } else await page.waitForTimeout(1500);
  const r = await page.evaluate(fs.readFileSync(process.argv[3], 'utf8')); console.log(r); await S.close(); })();
