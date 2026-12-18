const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 'gr');
  const { page, shot, st, clickSel, close, errs } = S;
  const info = () => page.evaluate(() => { const f = __flow, r = f.flRoom(), g = f.flGeom(), fp = f.E.derive ? null : null; const chip = document.querySelector('[data-fl="rsz:open"]'); return JSON.stringify({ chip: chip && chip.innerText.trim(), open: f.E.roomOpen(r), at: r.at, W: g.W, L: g.L, base: r.base, lanes: g.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.type + 'x' + u.n).join('|')).join(' ') }); });
  const spots = () => page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot:"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl')).join(','));
  const pens = async () => { await clickSel('[data-fl="pick:open"]'); await page.evaluate(() => document.querySelector('[data-fl="pickt:crate"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(150); await clickSel('[data-fl="pickt:crate"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
  console.log('open', await info());
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await pens();
  console.log('A', await info());
  for (let k = 0; k < 4; k++) {
    await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(300);
    await clickSel('[data-fl="addlane"]'); await page.waitForTimeout(400);
    const sp = await spots(); console.log('spots', sp);
    if (k === 2) await shot('01_spots_past_wall');
    const last = await page.evaluate(() => __flow.flGeom().lanes.length - 1);
    const key = 'spot:' + last + ':right';
    if (sp.split(',').indexOf(key) < 0) { console.log('no right spot'); break; }
    await clickSel('[data-fl="' + key + '"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await pens();
    console.log('lane', k, await info());
  }
  await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(600); await shot('02_grown');
  await clickSel('[data-fl="rsz:open"]'); await page.waitForTimeout(300); await shot('03_size_open'); console.log('popover', await page.evaluate(() => { const c = [...document.querySelectorAll('[data-fl="rsz:w:1"]')][0]; return c ? c.closest('[data-rsv]').innerText.replace(/\s+/g, ' ') : ''; }));
  await clickSel('[data-fl="rsz:open"]'); await page.waitForTimeout(300);
  // in line after lane A: the room grows away from its door
  const z1 = await page.evaluate(() => { const f = __flow, r = f.flRoom(), g = f.flGeom(); return r.at.z + g.L; });
  console.log('add on?', await page.evaluate(() => __flow.FL.add)); if (!(await page.evaluate(() => __flow.FL.add))) await clickSel('[data-fl="addlane"]'); await page.waitForTimeout(400); console.log('spots2', await spots());
  await clickSel('[data-fl="spot:0:in"]'); await page.waitForTimeout(400); await clickSel('[data-fl="newin"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await pens();
  const z1b = await page.evaluate(() => { const f = __flow, r = f.flRoom(), g = f.flGeom(); return r.at.z + g.L; });
  console.log('inline', await info(), 'door wall z', z1, '->', z1b);
  await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(600); await shot('04_longer');
  // undo back to the start
  const n = await page.evaluate(() => __flow.hist.past.length);
  for (let k = 0; k < n; k++) { await page.keyboard.press('Control+z'); await page.waitForTimeout(120); }
  await page.waitForTimeout(500); console.log('undone', n, await info());
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
