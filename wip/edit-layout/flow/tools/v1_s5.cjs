const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 's5');
  const { page, shot, st, dump, clickSel, drag, fl, focus, close, errs, box, txt } = S;
  const tgts = () => page.evaluate(() => [...document.querySelectorAll('[data-tgt]')].map((e) => { const b = e.getBoundingClientRect(); const t = (__flow.FL.tg || []).find(q => q.key === e.getAttribute('data-tgt')); let x = b.x + b.width / 2, y = b.y + b.height / 2; if (t && t.poly) { const bb = __flow.flBBox(t.poly), r = __flow.flEl.getBoundingClientRect(); x = (bb.x0 + bb.x1) / 2 + r.left; y = (bb.y0 + bb.y1) / 2 + r.top; } return { k: e.getAttribute('data-tgt'), x, y, w: b.width, h: b.height }; }));
  const startDrag = async (pre) => { await page.locator('[data-pre="' + pre + '"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); const a = await box('[data-pre="' + pre + '"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400); };
  const dropOn = async (key, name) => { const t = (await tgts()).find((x) => x.k === key) || (await tgts()).find((x) => x.k.startsWith(key)); console.log('drop', key, JSON.stringify(t)); await page.mouse.move(t.x, t.y, { steps: 20 }); await page.waitForTimeout(400); if (name) await shot(name); await page.mouse.up(); await page.waitForTimeout(900); };
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]');
  await startDrag('gest'); await dropOn('l0', '01_gest_over'); await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  console.log(JSON.stringify(await st()));
  await startDrag('boar'); await shot('02_boar_targets'); console.log('targets', JSON.stringify((await tgts()).map(t => t.k)));
  const ks = (await tgts()).map(t => t.k); const endk = ks.find(k => /end/.test(k)) || ks.find(k => /^f/.test(k));
  await dropOn(endk, '03_boar_over_end'); await shot('04_boar_popover'); console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('1'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('05_boar_placed');
  console.log(JSON.stringify(await st()));
  await startDrag('gest'); await shot('06_gest2_targets'); const ks2 = (await tgts()).map(t => t.k); console.log('targets', JSON.stringify(ks2));
  const endk2 = ks2.find(k => /end/.test(k)) || ks2.find(k => /^f/.test(k));
  await dropOn(endk2, '07_gest2_over'); await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('08_three_runs');
  console.log(JSON.stringify(await st()));
  const labels = await page.evaluate(() => [...__flow.labels.values()].filter(L => L.vis && (L.kind === 'pen' || L.kind === 'lane')).map(L => L.el.textContent).join(','));
  console.log('labels', labels);
  // click the boar pen
  const pb = await page.evaluate(() => window.__flow.flPenScreen('A11')); await page.mouse.click(pb.x, pb.y); await page.waitForTimeout(1600); await shot('09_boar_run'); await dump('boar run');
  console.log(JSON.stringify(await st()));
  await page.mouse.click(500, 650); await page.waitForTimeout(1400);
  // Insert at a join: drag Sick pen onto the join between run 0 and 1
  await startDrag('sick'); await shot('10_insert_targets'); const ks3 = await tgts(); console.log('targets', JSON.stringify(ks3.map(t => t.k)));
  const join = ks3.find(t => /^j/.test(t.k) || /join/.test(t.k)) ;
  console.log('join', JSON.stringify(join));
  if (join) { await page.mouse.move(join.x, join.y, { steps: 20 }); await page.waitForTimeout(400); await shot('11_over_join'); await page.mouse.up(); await page.waitForTimeout(900); await shot('12_join_popover'); await page.keyboard.type('1'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await shot('13_inserted'); }
  else { await page.mouse.up(); }
  console.log(JSON.stringify(await st()));
  console.log('pigs', JSON.stringify(await S.pigs()), 'errors', errs.length);
  await close();
})();
