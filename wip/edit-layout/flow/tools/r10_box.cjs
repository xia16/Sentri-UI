// the creep box: square, long or a triangle; pick it, tap the shape; the model, the room view and undo follow
const V = require('./v1h.cjs');
const board = process.argv[2] || 'W_lay_edcrate', tag = process.argv[3] || 'bx', pre = process.argv[4] || '';
(async () => {
  const S = await V.open(board, tag);
  const { page, shot, close, errs, clickSel } = S;
  await page.waitForTimeout(2500);
  if (pre) { await page.evaluate((id) => { const f = __flow; f.flop([{ op: 'place_lane', room: 'g2' }], 'Add lane'); f.flop([{ op: 'add_run', room: 'g2', lane: 'A', type: f.flType(f.flPreFor(id)), n: 2 }], 'Add pens'); f.FL.sel = { lane: 0 }; f.bump(); }, pre); await page.waitForTimeout(1500); for (const k of ['grp:0', 'ed:edit:0']) { await clickSel('[data-fl="' + k + '"]'); await page.waitForTimeout(800); } }
  await page.waitForTimeout(4000);
  const parts = () => page.evaluate(() => __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.opt && p.opt.shape ? '/' + p.opt.shape : '')).join(' '));
  console.log('start', await parts());
  let bi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'box'));
  if (bi < 0) { // drag one on: it replaces the lamp
    const scr = (x, z) => page.evaluate((q) => { const f = __flow, E = f.flE, T = f.T, g = E.group.position; const v = new T.Vector3(g.x + q[0] / 100, 0.06, g.z + q[1] / 100).project(f.camera), r = f.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, [x, z]);
    const [W, L] = await page.evaluate(() => [__flow.FL.ed.w, __flow.FL.ed.l]), tray = await S.box('[data-edpart="box"]'), s = await scr(W / 2 - 40, L / 2 - 40);
    await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 40, tray.y + 6, { steps: 5 }); await page.mouse.move(s.x, s.y, { steps: 12 }); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(900);
    bi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'box'));
    console.log('dropped', await parts());
  } else { await page.evaluate((i) => { __flow.flEdSelect(i); }, bi); await page.waitForTimeout(600); }
  console.log('chips', await page.evaluate(() => [...document.querySelectorAll('[data-fl^="ed:shape:"]')].map((b) => b.getAttribute('data-fl').slice(9) + (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + ':' + Math.round(b.getBoundingClientRect().height)).join(' ')));
  await shot('1_square');
  const close3 = async (nm) => { await page.evaluate(() => { const f = __flow, ed = f.FL.ed; f.flEdHlClear && f.flEdHlClear(); }); await page.waitForTimeout(300); await shot(nm); };
  for (const s of ['tri']) { await clickSel('[data-fl="ed:shape:' + s + '"]'); await page.waitForTimeout(900); console.log(s.padEnd(5), await parts(), '| box', await page.evaluate(() => { const f = __flow, T = f.T, i = f.FL.ed.parts.findIndex((p) => p.kind === 'box'), o = f.flEdObj(i); if (!o) return 'no model'; const b = new T.Box3().setFromObject(o), g = f.flE.group.position; return [Math.round((b.max.x - b.min.x) * 100), Math.round((b.max.z - b.min.z) * 100)].join('x') + ' cm'; })); await shot('2_' + s); }
  // a closer look at the triangle
  await page.evaluate(() => { const f = __flow, c = f.camera, E = f.flE, ed = f.FL.ed, i = ed.parts.findIndex((p) => p.kind === 'box'), T = f.T, o = f.flEdObj(i); const ctr = new T.Box3().setFromObject(o).getCenter(new T.Vector3()); f.flEdHlClear(); c.position.set(ctr.x - 1.6, ctr.y + 1.5, ctr.z - 1.9); c.lookAt(ctr); f.renderer.render(f.scene, c); });
  await page.waitForTimeout(150); await shot('3_tri_close');
  await page.evaluate(() => { const f = __flow; f.dirty = true; }); await page.waitForTimeout(600);
  // turn it to the other corner, undo, redo
  await clickSel('[data-fl="ed:turn"]').catch(() => console.log('no turn')); await page.waitForTimeout(800); console.log('turned', await parts()); await shot('4_turned');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500); console.log('undo  ', await parts());
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500); console.log('undo  ', await parts());
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
