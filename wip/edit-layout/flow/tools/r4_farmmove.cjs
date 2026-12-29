// farm level: a drag on a room pans unless Move rooms is on
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'fm');
  const { page, shot, close, errs } = S;
  const at = () => page.evaluate(() => { const r = __flow.roomById('sick'); return r.at.x + ',' + r.at.z; });
  const pt = () => page.evaluate(() => { const rm = __flow.rooms.find((x) => x.id === 'sick'); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; });
  const drag = async () => { const p = await pt(); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 80, p.y + 30, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(900); };
  const a0 = await at(), c0 = await page.evaluate(() => [__flow.cam.tx, __flow.cam.tz].map((v) => v.toFixed(2)).join(','));
  await drag(); console.log('off: room', a0, '->', await at(), ' cam', c0, '->', await page.evaluate(() => [__flow.cam.tx, __flow.cam.tz].map((v) => v.toFixed(2)).join(',')), 'view', await page.evaluate(() => __flow.ui().view));
  const b = await page.evaluate(() => { const e = [...document.querySelectorAll('button,[role=button]')].find((x) => /Move rooms/.test(x.textContent)); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  console.log('button', JSON.stringify(b)); if (b) { await page.mouse.click(b.x, b.y); await page.waitForTimeout(600); await shot('01_move_on'); }
  const a1 = await at(); await drag(); console.log('on: room', a1, '->', await at());
  console.log('errors', errs.length, errs.slice(0, 2).join(' | '));
  await close();
})();
