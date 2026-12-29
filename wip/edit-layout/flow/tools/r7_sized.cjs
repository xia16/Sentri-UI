const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_sized', 'sz');
  const { page, shot, clickSel, close, errs } = S;
  const info = () => page.evaluate(() => { const f = __flow, r = f.flRoom(), g = f.flGeom(); const chip = document.querySelector('[data-fl="rsz:open"]'); return JSON.stringify({ chip: chip && chip.innerText.trim(), open: f.E.roomOpen(r), at: r.at, W: g.W, L: g.L, lanes: g.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.type + 'x' + u.n).join('|')).join(' '), out: f.Dv().room[r.id].pens.filter((p) => p.outside).length }); });
  const spots = () => page.evaluate(() => [...document.querySelectorAll('[data-fl^="spot:"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl')).join(','));
  const pens = async () => { await clickSel('[data-fl="pick:open"]'); await page.evaluate(() => document.querySelector('[data-fl="pickt:crate"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(150); await clickSel('[data-fl="pickt:crate"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
  const add = async () => { await clickSel('[data-fl="selback"]').catch(() => {}); await page.waitForTimeout(300); if (!(await page.evaluate(() => __flow.FL.add))) await clickSel('[data-fl="addlane"]'); await page.waitForTimeout(400); };
  console.log('open', await info());
  await clickSel('[data-fl="rsz:open"]'); console.log('popover', await page.evaluate(() => document.querySelector('[data-fl="rsz:w:1"]').closest('[data-rsv]').innerText.replace(/\s+/g, ' '))); await shot('01_size_given'); await clickSel('[data-fl="rsz:open"]');
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await pens();
  for (let k = 0; k < 4; k++) {
    await add(); const sp = await spots(); console.log('spots', sp || '(none)');
    const last = await page.evaluate(() => __flow.flGeom().lanes.length - 1), key = 'spot:' + last + ':right';
    if (sp.split(',').indexOf(key) < 0) { console.log('full card', await page.evaluate(() => { const b = document.querySelector('[data-fl="wider"]'); return b ? b.closest('div').innerText.replace(/\s+/g, ' ') : [...document.querySelectorAll('span')].filter((s) => /No room/.test(s.textContent)).map((s) => s.parentElement.innerText).join('|'); })); break; }
    await clickSel('[data-fl="' + key + '"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await pens();
    console.log('lane', k, await info());
  }
  await shot('02_full');
  // 16 more crates on lane A: they stand past the wall, the wall stays
  // let it grow
  await clickSel('[data-fl="rsz:open"]'); await clickSel('[data-fl="rsz:grow"]'); await page.waitForTimeout(400);
  console.log('after Let it grow', await info(), '| popover', await page.evaluate(() => { const e = document.querySelector('[data-fl="rsz:w:1"]'); return e ? e.closest('[data-rsv]').innerText.replace(/\s+/g, ' ') : 'closed'; }));
  await clickSel('[data-fl="rsz:open"]').catch(() => {}); await page.waitForTimeout(200);
  if (await page.evaluate(() => !!document.querySelector('[data-fl="rsz:w:1"]'))) await clickSel('[data-fl="rsz:open"]');
  await add(); console.log('spots after grow', await spots()); await shot('03_open_again');
  // give the size again with +
  await clickSel('[data-fl="selback"]').catch(() => {}); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await clickSel('[data-fl="rsz:open"]'); await clickSel('[data-fl="rsz:w:1"]'); await page.waitForTimeout(400);
  console.log('after +', await info(), '| popover', await page.evaluate(() => document.querySelector('[data-fl="rsz:w:1"]').closest('[data-rsv]').innerText.replace(/\s+/g, ' ')));
  await shot('04_given_again');
  console.log('undo label', await page.evaluate(() => __flow.hist.past.slice(-3).map((x) => x.label).join(' / ')));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
