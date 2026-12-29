// suggested paths follow a moved room; one undo puts the room and its paths back
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'fo');
  const { page, shot, close, errs } = S;
  const btn = (re) => page.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('button,[role=button]')].find((x) => r.test(x.textContent.trim())); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re.source);
  const click = async (re) => { const b = await btn(re); if (!b) { console.log('NO BUTTON', re.source); return; } await page.mouse.click(b.x, b.y); await page.waitForTimeout(700); };
  const sig = () => page.evaluate(() => JSON.stringify({ at: __flow.roomById('sick').at, p: (__flow.M().paths || []).map((p) => p.pts.length + ':' + p.pts[0]).join(' ') }));
  await click(/^Paths$/); await page.waitForTimeout(800); await click(/^Done with paths$/);
  const s0 = await sig();
  await click(/^Move rooms$/);
  const pt = await page.evaluate(() => { const rm = __flow.rooms.find((x) => x.id === 'sick'); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; });
  await page.mouse.move(pt.x, pt.y); await page.mouse.down(); await page.mouse.move(pt.x + 70, pt.y - 60, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(1000);
  const s1 = await sig(); await shot('01_moved');
  console.log('moved', s0 !== s1, s1.slice(0, 90));
  const cross = await page.evaluate(() => { const f = __flow, obs = f.M().rooms.map((r) => f.fp(r)); let bad = 0; (f.M().paths || []).forEach((p) => { for (let i = 0; i < p.pts.length - 1; i++) { const a = { x: p.pts[i][0] / 100, z: p.pts[i][1] / 100 }, b = { x: p.pts[i + 1][0] / 100, z: p.pts[i + 1][1] / 100 }; obs.forEach((r) => { if (Math.min(a.x, b.x) < r.x1 - 0.05 && Math.max(a.x, b.x) > r.x0 + 0.05 && Math.min(a.z, b.z) < r.z1 - 0.05 && Math.max(a.z, b.z) > r.z0 + 0.05) bad++; }); } }); return bad; });
  console.log('cross after move', cross);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(700);
  console.log('undo back', (await sig()) === s0, await page.evaluate(() => __flow.hist.past.slice(-1).map((e) => e.label).join()));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
