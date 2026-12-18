// round 2 click-through: Edit pen inside the greyed room; save and cancel give the room back as it was
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_spots', 'r3w');
  const { page, shot, clickSel, close, errs } = S;
  const room = () => page.evaluate(() => { const f = __flow, rm = f.flRm(), T = f.T; let grey = 0, noIc = 0, n = 0; rm.g.traverse((o) => { if (!o.material) return; n++; if (o.material === f.flEdGreyM || o.material === f.flEdGreyL) grey++; if (o.isInstancedMesh && !o.instanceColor && o.userData && o.userData.codes) noIc++; });
    let top = rm.g; while (top.parent && top.parent !== f.scene) top = top.parent; let others = 0; f.scene.children.forEach((c) => { if (c !== top && c.visible) others++; });
    return { ed: !!f.FL.ed, ctx: !!(f.flE && f.flE.ctx), pos: [rm.g.position.x, rm.g.position.z].map((v) => +v.toFixed(3)), rotY: +new T.Euler().setFromQuaternion(rm.g.quaternion).y.toFixed(3), roomVis: top.visible && rm.g.visible, grey: grey, meshes: n, othersVisible: others, sel: f.FL.sel }; });
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
  const before = await room(); console.log('0 room', JSON.stringify(before));
  // 1. pen A2, Edit pen: the room stays, greyed, the pen in 3D where it stands
  let p = await page.evaluate(() => __flow.flPenScreen('A2')); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1500);
  { const p2 = await page.evaluate(() => __flow.flPenScreen('A2')); await page.mouse.click(p2.x, p2.y); await page.waitForTimeout(900); await clickSel('[data-fl^="ed:edit:"]'); } await page.waitForTimeout(2300); await shot('01_editor');
  console.log('1 editor', JSON.stringify(await room()));
  // 2. Cancel: the room back, own colours, own place
  await clickSel('[data-fl="ed:cancel"]'); await page.waitForTimeout(1800); await shot('02_cancel');
  const c2 = await room(); console.log('2 cancel', JSON.stringify(c2), 'same place', JSON.stringify(c2.pos) === JSON.stringify(before.pos) && c2.rotY === before.rotY);
  // 3. Edit again, make it wider, Save, Just this pen
  p = await page.evaluate(() => __flow.flPenScreen('A2')); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1500);
  { const p2 = await page.evaluate(() => __flow.flPenScreen('A2')); await page.mouse.click(p2.x, p2.y); await page.waitForTimeout(900); await clickSel('[data-fl^="ed:edit:"]'); } await page.waitForTimeout(2200);
  await S.dump('3 editor');
  const plus = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-fl]')].filter((e) => /plus/.test(e.getAttribute('data-fl'))).map((e) => e.getAttribute('data-fl')); return b; }); console.log('plus buttons', JSON.stringify(plus));
  const nb = () => page.evaluate(() => { const f = __flow, rm = f.flRm(), m = new f.T.Matrix4(), v = new f.T.Vector3(); const o = {}; rm.pens.forEach((q, i) => { if (q.lane === 0 && /^A[1-3]$/.test(q.code)) { rm.im.getMatrixAt(i, m); v.setFromMatrixPosition(m); o[q.code] = [+v.x.toFixed(3), +v.z.toFixed(3)]; } }); return o; }); console.log('lane before', JSON.stringify(await nb())); for (let k = 0; k < 5; k++) await clickSel('[data-fl="ed:w:10"]'); await page.waitForTimeout(900); await shot('03_wider'); console.log('lane wider', JSON.stringify(await nb()));
  await clickSel('[data-fl="ed:save"]'); await page.waitForTimeout(1200); await shot('04_ask');
  const ask = await page.evaluate(() => !!document.querySelector('[data-fl="ed:one"]')); console.log('4 ask shown', ask);
  if (ask) { await clickSel('[data-fl="ed:one"]'); await page.waitForTimeout(2200); }
  await shot('05_saved'); const c5 = await room(); console.log('5 saved', JSON.stringify(c5), 'same place', JSON.stringify(c5.pos) === JSON.stringify(before.pos) && c5.rotY === before.rotY);
  console.log('A2 type now', await page.evaluate(() => { const r = __flow.flRoom(); const pp = __flow.flRm().pens.find((q) => q.code === 'A2'); return pp ? pp.t : 'none'; }));
  console.log('errors', errs.length, errs.slice(0, 3).join(' || '));
  await close();
})();
