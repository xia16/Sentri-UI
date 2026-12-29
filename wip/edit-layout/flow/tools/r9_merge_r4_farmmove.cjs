// round 9 merge agent: a copy of r4_farmmove.cjs. The Move rooms switch is gone (farm agent, E2): a quick drag on a room still
// pans, and a room is moved by pressing and holding it, then dragging. Undo puts it back.
// farm level: a drag on a room pans unless the room is held first
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_farm', 'fm9');
  const { page, shot, close, errs } = S;
  const at = () => page.evaluate(() => { const r = __flow.roomById('sick'); return r.at.x + ',' + r.at.z; });
  const pt = () => page.evaluate(() => { const rm = __flow.rooms.find((x) => x.id === 'sick'); const v = rm.box.getCenter(new __flow.T.Vector3()); v.project(__flow.camera); const b = document.querySelectorAll('canvas')[0].getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * __flow.W + b.left, y: (-v.y * 0.5 + 0.5) * __flow.H + b.top }; });
  const cam = () => page.evaluate(() => [__flow.cam.tx, __flow.cam.tz].map((v) => v.toFixed(2)).join(','));
  const drag = async (hold) => { const p = await pt(); await page.mouse.move(p.x, p.y); await page.mouse.down(); if (hold) await page.waitForTimeout(500); await page.mouse.move(p.x + 80, p.y + 30, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(900); };
  const a0 = await at(), c0 = await cam();
  await drag(false); console.log('quick drag: room', a0, '->', await at(), ' cam', c0, '->', await cam(), 'view', await page.evaluate(() => __flow.ui().view), '| toast', await page.evaluate(() => { const t = __flow.ui().toast; return t ? t.text : ''; }));
  console.log('no Move rooms button', await page.evaluate(() => ![...document.querySelectorAll('button,[role=button]')].some((x) => /Move rooms/.test(x.textContent))));
  const a1 = await at(); await drag(true); const a2 = await at(); console.log('held drag: room', a1, '->', a2, '| moved', a1 !== a2); await shot('01_held_moved');
  await page.evaluate(() => __flow.undoStep()); await page.waitForTimeout(700); console.log('undo: room', await at(), '| back', (await at()) === a1);
  console.log('errors', errs.length, errs.slice(0, 2).join(' | '));
  await close();
})();
