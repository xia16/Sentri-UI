// dragging a part in Edit these pens: is the part held in 3D under the pointer, and does it settle onto the spot?
const V = require('./v1h.cjs');
const board = process.argv[2] || 'W_lay_edgrow', kind = process.argv[3] || 'feeder', tag = process.argv[4] || 'h';
(async () => {
  const S = await V.open(board, tag + '_' + kind);
  const { page, shot, close, errs } = S;
  await page.waitForTimeout(6000);
  const st = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed, d = ed && ed.drag, G = f.flEdGh, gh = document.querySelector('[data-edghost]'); return JSON.stringify({ on: !!(d && d.on), tpl: !!f.flEdGhT, icon: !!(f.flEdGhT && f.flEdGhT.icon), goal: d && d.gh3 ? { snap: d.gh3.snap, y: +d.gh3.y.toFixed(2) } : null, held: G ? { vis: G.g.visible, y: +G.g.position.y.toFixed(2) } : null, snap: d && d.snap ? d.snap.at : null, label: gh ? gh.style.display + ':' + (gh.textContent || '').slice(0, 30) + (gh.querySelector('span[style*="url("]') ? '[pic]' : '') : '-' }); });
  const scr = (x, z) => page.evaluate((q) => { const f = __flow, E = f.flE, T = f.T, g = E.group.position; const v = new T.Vector3(g.x + q[0] / 100, 0.06, g.z + q[1] / 100).project(f.camera), r = f.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, [x, z]);
  const W = await page.evaluate(() => __flow.FL.ed.w), L = await page.evaluate(() => __flow.FL.ed.l);
  console.log('pen', W, 'x', L, await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at).join(' ')));
  const tray = await S.box('[data-edpart="' + kind + '"]');
  await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 40, tray.y + 6, { steps: 5 }); await page.waitForTimeout(500);
  console.log('over the tray  ', await st()); await shot('01_tray');
  const mid = await scr(0, 0); await page.mouse.move(mid.x, mid.y - 10, { steps: 14 }); await page.waitForTimeout(700);
  console.log('over the pen   ', await st()); await shot('02_floor');
  const wl = kind === 'crate' ? await scr(0, 0) : await scr(W / 2 - 4, -L / 5); await page.mouse.move(wl.x, wl.y, { steps: 10 });
  await page.waitForTimeout(90); console.log('reaching spot  ', await st()); await shot('03_glide');
  await page.waitForTimeout(800); console.log('on the spot    ', await st()); await shot('04_spot');
  await page.mouse.up(); await page.waitForTimeout(800);
  console.log('dropped        ', await st(), await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at).join(' ')));
  await shot('05_dropped');
  // pick the dropped part up again (a placed part moves the same way)
  const i = await page.evaluate((k) => { const ps = __flow.FL.ed.parts; for (let n = ps.length - 1; n >= 0; n--) if (ps[n].kind === k) return n; return -1; }, kind);
  const at = await page.evaluate((i) => { const f = __flow, E = f.flE, T = f.T, o = f.flEdObj(i); if (!o) return null; E.group.updateMatrixWorld(true); const c = new T.Box3().setFromObject(o).getCenter(new T.Vector3()); const v = c.clone().project(f.camera), r = f.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, i);
  if (at) {
    await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move(at.x - 60, at.y + 20, { steps: 6 });
    const lf = kind === 'crate' ? await scr(-W / 2 + 70, 0) : await scr(-W / 2 + 4, L / 5); await page.mouse.move((lf.x + at.x) / 2, (lf.y + at.y) / 2 - 40, { steps: 8 }); await page.waitForTimeout(600);
    console.log('moving it      ', await st()); await shot('06_move_held');
    await page.mouse.move(lf.x, lf.y, { steps: 8 }); await page.waitForTimeout(900);
    console.log('move on spot   ', await st()); await shot('07_move_spot');
    await page.mouse.up(); await page.waitForTimeout(700);
    console.log('moved          ', await st(), await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at).join(' ')));
  } else console.log('no model for part', i);
  console.log('meshes left    ', await page.evaluate(() => { const f = __flow; return JSON.stringify({ gh: !!f.flEdGh, tpl: !!f.flEdGhT }); }));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
