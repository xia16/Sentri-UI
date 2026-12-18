// between groups, release over the panel, Esc mid-drag; held model vs placed pens (size, turn)
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_run', 'd2');
  const { page, shot, st, clickSel, close, errs } = S;
  const lanes = async () => (await st()).lanes.join(' / ');
  console.log('start', await lanes(), JSON.stringify((await st()).sel));
  await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(300);
  const s0 = await st(); if (!s0.sel || s0.sel.run != null) { await clickSel('[data-fl="lane:0"]').catch(() => {}); }
  await page.waitForTimeout(500);
  await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(400);
  const grab = async (id) => { const t = await page.evaluate((id) => { const e = document.querySelector('[data-pre="' + id + '"]'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + 40, y: b.top + b.height / 2 }; }, id); await page.waitForTimeout(150); await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x - 30, t.y + 4, { steps: 5 }); await page.waitForTimeout(300); return t; };
  const g = () => page.evaluate(() => { const F = __flow.FL, d = F.drag, G = __flow.flGh; return JSON.stringify({ on: !!(d && d.on), scene: d && d.scene, snap: d && d.pose && d.pose.snap, gh: !!G, pos: G ? [G.g.position.x, G.g.position.y, G.g.position.z].map((v) => +v.toFixed(2)) : null, rot: G ? +G.g.rotation.y.toFixed(2) : null, tg: F.tg.map((t) => t.key).join(',') }); });
  // the lane's pens: their turn and size, to compare with the held one
  console.log('placed', await page.evaluate(() => { const rm = __flow.flRm(), sel = __flow.FL.sel; const ps = rm.pens.filter((p) => p.lane === (sel ? sel.lane : 0)); const p = ps[0]; return JSON.stringify({ n: ps.length, t: p.t, front: p.front, rot: +Math.atan2(p.front[0], -p.front[1]).toFixed(2), sx: +p.sx.toFixed(2), sz: +p.sz.toFixed(2) }); }));
  const t0 = await grab('gest');
  const join = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => !x.poly && x.at != null); if (!t) return null; const b = __flow.flEl.getBoundingClientRect(); return { k: t.key, x: t.x + b.left, y: t.y + b.top }; });
  console.log('join target', JSON.stringify(join));
  if (join) { await page.mouse.move(join.x, join.y, { steps: 14 }); await page.waitForTimeout(700); console.log('over join', await g()); await shot('01_join'); const before = await lanes(); await page.mouse.up(); await page.waitForTimeout(900); console.log('join drop', before, '->', await lanes()); }
  else { await page.mouse.up(); }
  await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  // release over the panel: nothing added
  await clickSel('[data-fl="pick:open"]').catch(() => {}); await page.waitForTimeout(400);
  const b1 = await lanes(); const t1 = await grab('gest'); await page.mouse.move(t1.x - 60, t1.y + 40, { steps: 6 }); await page.waitForTimeout(300); console.log('over panel', await g()); await page.mouse.up(); await page.waitForTimeout(600);
  console.log('release over panel', b1, '->', await lanes(), '| msg', await page.evaluate(() => __flow.FL.msg), '| gh', await page.evaluate(() => !!__flow.flGh));
  await page.keyboard.press('Enter'); await page.waitForTimeout(300); await clickSel('[data-fl="pick:open"]').catch(() => {}); await page.waitForTimeout(400);
  // Esc mid-drag
  const b2 = await lanes(); const t2 = await grab('gest'); await page.mouse.move(520, 470, { steps: 10 }); await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); console.log('after esc (still holding)', await g());
  const ring = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => !x.poly) ; if (!t) return null; const b = __flow.flEl.getBoundingClientRect(); return { x: t.x + b.left, y: t.y + b.top }; });
  if (ring) await page.mouse.move(ring.x, ring.y, { steps: 8 });
  await page.mouse.up(); await page.waitForTimeout(700);
  console.log('esc then release on a spot', b2, '->', await lanes(), '| gh', await page.evaluate(() => !!__flow.flGh), '| view', JSON.stringify((await st()).sel));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
