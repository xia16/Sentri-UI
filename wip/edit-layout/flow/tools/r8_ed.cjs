// the editor: drag a part from the tray to points of the pen; where does the 3D part land against the mouse?
const V = require('./v1h.cjs');
const board = process.argv[2] || 'W_lay_lanes4', path = (process.argv[3] === 'none' ? '' : process.argv[3] || 'lane:2,grp:0,ed:edit:0').split(','), kind = process.argv[4] || 'drinker';
(async () => {
  const S = await V.open(board, 'ed_' + board.slice(6) + '_' + kind);
  const { page, shot, clickSel, close, errs } = S;
  for (const k of path) { if (k) { await clickSel('[data-fl="' + k + '"]'); await page.waitForTimeout(600); } }
  await page.waitForTimeout(2200);
  console.log('ed', await page.evaluate(() => { const ed = __flow.FL.ed; return ed ? JSON.stringify({ base: ed.base, w: ed.w, l: ed.l, rot: +(ed.rot || 0).toFixed(2), yaw: +__flow.cam.yaw.toFixed(2), parts: ed.parts.map((p) => p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : '')).join(' ') }) : 'NO EDITOR'; }));
  const scr = (x, z) => page.evaluate((q) => { const f = __flow, E = f.flE, T = f.T, g = E.group.position; const v = new T.Vector3(g.x + q[0] / 100, 0.06, g.z + q[1] / 100).project(f.camera), r = f.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, [x, z]);
  const W = await page.evaluate(() => __flow.FL.ed.w), L = await page.evaluate(() => __flow.FL.ed.l);
  const tray = await S.box('[data-edpart="' + kind + '"]');
  const pts = process.argv[5] === 'walls' ? { 'left wall, toward back': [-W / 2 + 4, -L / 4], 'left wall, toward front': [-W / 2 + 4, L / 4], 'right wall, toward back': [W / 2 - 4, -L / 4], 'right wall, toward front': [W / 2 - 4, L / 4], 'back wall, left part': [-W / 4, -L / 2 + 4], 'back wall, right part': [W / 4, -L / 2 + 4], 'front wall, left part': [-W / 4, L / 2 - 4], 'front wall, right part': [W / 4, L / 2 - 4] } : { 'left side, near front': [-W / 2 + 4, L / 2 - 50], 'right side, near front': [W / 2 - 4, L / 2 - 50], 'front middle': [0, L / 2 - 6], 'back middle': [0, -L / 2 + 6], 'left side, middle': [-W / 2 + 4, 0] };
  let n = 0;
  for (const nm of Object.keys(pts)) {
    const q = pts[nm], s = await scr(q[0], q[1]);
    await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 30, tray.y + 4, { steps: 4 });
    await page.mouse.move(s.x, s.y, { steps: 14 }); await page.waitForTimeout(450);
    const r = await page.evaluate((kind) => { const f = __flow, ed = f.FL.ed, d = ed.drag, E = f.flE, T = f.T; if (!d || !d.snap) return { snap: null, why: d && d.why }; const i = d.parts.length - 1, o = E.b.fits['p' + i]; let c = null; if (o) { const b = new T.Box3().setFromObject(o), v = new T.Vector3(); b.getCenter(v); c = [Math.round((v.x - E.group.position.x) * 100), Math.round((v.z - E.group.position.z) * 100)]; } return { snap: d.snap, model: c }; }, kind);
    console.log(nm.padEnd(24), 'mouse at', q.map(Math.round).join(','), '->', JSON.stringify(r));
    if (n++ < 2) await shot('0' + n + '_' + nm.replace(/\W+/g, '_'));
    await page.keyboard.press('Escape'); await page.mouse.move(tray.x, tray.y); await page.mouse.up(); await page.waitForTimeout(500);
    await page.evaluate(() => { const ed = __flow.FL.ed; if (ed && ed.parts.length > 9) {} });
    // undo a drop if one landed
    await page.evaluate(() => { const f = __flow; if (f.FL.ed && f.FL.ed.hist && f.FL.ed.hist.length) {} });
  }
  console.log('parts after', await page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.pos != null ? ':' + p.pos : '')).join(' ')));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
