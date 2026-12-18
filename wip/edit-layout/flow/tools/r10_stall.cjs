// stalls go in one at a time: the first drop is one stall; another on the same wall joins the row at the nearer end, the rest stay put
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open(process.argv[2] || 'W_lay_edgrow', 'st');
  const { page, shot, close, errs, clickSel } = S;
  await page.waitForTimeout(6000);
  const banks = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed; return ed.parts.map((p, i) => p.kind === 'stalls' ? { i: i, at: p.at, n: p.n, pos: p.pos, r: (() => { const r = f.flEdBankRect(p, ed.w, ed.l); return [Math.round(r.z0), Math.round(r.z1)]; })() } : null).filter(Boolean); });
  const scr = (x, z) => page.evaluate((q) => { const f = __flow, E = f.flE, T = f.T, g = E.group.position; const v = new T.Vector3(g.x + q[0] / 100, 0.06, g.z + q[1] / 100).project(f.camera), r = f.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, [x, z]);
  const dims = () => page.evaluate(() => [__flow.FL.ed.w, __flow.FL.ed.l]);
  const tray = await S.box('[data-edpart="stalls"]');
  const drop = async (nm, fx, fz) => {
    const [W, L] = await dims(), s = await scr(fx(W), fz(L));
    await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 40, tray.y + 6, { steps: 5 });
    await page.mouse.move(s.x, s.y, { steps: 14 }); await page.waitForTimeout(90); await shot(nm + '_a_glide'); await page.waitForTimeout(700);
    const h = await page.evaluate(() => { const f = __flow, d = f.FL.ed.drag, G = f.flEdGh; return JSON.stringify({ join: d && d.join ? { dir: d.join.dir, x: Math.round(d.join.x), z: Math.round(d.join.z) } : null, held: G ? [G.g.visible, Math.round(G.g.position.x * 100), Math.round(G.g.position.z * 100)] : null, why: d && d.why }); });
    await shot(nm + '_b_held'); await page.mouse.up(); await page.waitForTimeout(800);
    console.log(nm.padEnd(16), 'pen', (await dims()).join('x'), 'held', h, '-> banks', JSON.stringify(await banks()), 'sel', await page.evaluate(() => __flow.FL.ed.sel));
    await shot(nm + '_c_dropped');
  };
  console.log('start', JSON.stringify(await banks()));
  await drop('1_first', (W) => W / 2 - 4, () => 0);
  await drop('2_toward_back', (W) => W / 2 - 4, (L) => -L / 2 + 30);
  await drop('3_toward_front', (W) => W / 2 - 4, (L) => L / 2 - 30);
  await drop('4_other_wall', (W) => -W / 2 + 4, () => 0);
  // + on the picked row
  const plus = await page.$('[data-fl="ed:bplus"]'); if (plus) { await plus.click(); await page.waitForTimeout(600); console.log('plus           ', JSON.stringify(await banks())); await shot('5_plus'); } else console.log('no + button');
  // fill the wall: keep dropping until it says no
  for (let k = 0; k < 6; k++) { const [W, L] = await dims(); const s = await scr(W / 2 - 4, -L / 2 + 20); await page.mouse.move(tray.x, tray.y); await page.mouse.down(); await page.mouse.move(tray.x + 40, tray.y + 6, { steps: 5 }); await page.mouse.move(s.x, s.y, { steps: 10 }); await page.waitForTimeout(500); const why = await page.evaluate(() => __flow.FL.ed.drag && __flow.FL.ed.drag.why); await page.mouse.up(); await page.waitForTimeout(500); const b = await banks(); console.log(' fill', k, 'n', b.map((x) => x.at + ':' + x.n).join(' '), why ? 'why: ' + why : ''); if (why) { await shot('6_full'); break; } }
  // undo goes back one stall
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500); console.log('undo           ', (await banks()).map((x) => x.at + ':' + x.n).join(' '));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
