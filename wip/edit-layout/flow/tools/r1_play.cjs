// round 1 click-through: run panel, lane panel, gap by eye, editor frame
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_spots', 'r1');
  const { page, shot, clickSel, close, errs, box } = S;
  const st = () => page.evaluate(() => { const F = __flow.FL, r = __flow.flRoom(); return { sel: F.sel, tray: !!document.querySelector('[data-fl="addlane"]'), panel: (document.querySelector('[data-fl="selback"]') ? 'sel' : 'tray'), lanes: r.lanes.map((l) => l.name + ':' + (l.runs || []).map((q) => q.n + (q.pattern ? '/' + q.pattern : '') + (q.gap ? '@' + q.gap : '')).join(',')) }; });
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
  // 1. click pen A4: the run panel
  let p = await page.evaluate(() => __flow.flPenScreen('A4')); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1600);
  console.log('1 run', JSON.stringify(await st())); await shot('01_run');
  // 2. + twice, then type 10
  await clickSel('[data-fl="nplus"]'); await clickSel('[data-fl="nplus"]'); await page.waitForTimeout(1200);
  console.log('2 plus', JSON.stringify(await st()));
  const f = await box('[data-fl-in="rn"]'); await page.mouse.click(f.x, f.y); await page.keyboard.type('6'); await page.keyboard.press('Enter'); await page.waitForTimeout(1300);
  console.log('2 typed 6', JSON.stringify(await st()));
  // 3. Mirrored pairs
  await clickSel('[data-fl="pat:mirror-pairs"]'); await page.waitForTimeout(1200); console.log('3 mirror', JSON.stringify(await st())); await shot('03_mirror');
  // 4. Back: the pen types again
  await clickSel('[data-fl="selback"]'); await page.waitForTimeout(1200); console.log('4 back', JSON.stringify(await st())); await shot('04_back');
  // 5. lane B letter: the lane panel, rename to K
  const lb = await page.evaluate(() => { const x = Array.from(__flow.labels.values ? __flow.labels.values() : Object.values(__flow.labels)).find((q) => q.kind === 'lane' && q.roomId === __flow.ui().roomId && q.el && q.el.textContent.trim() === 'B'); const b = x.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.click(lb.x, lb.y); await page.waitForTimeout(1300); console.log('5 lane', JSON.stringify(await st())); await shot('05_lane');
  const nf = await box('[data-fl-in="name"]'); await page.mouse.click(nf.x, nf.y); await page.keyboard.type('K'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
  console.log('5 renamed', JSON.stringify(await st())); await shot('05b_renamed');
  // 6. empty floor: back to the pen types
  await page.mouse.click(560, 640); await page.waitForTimeout(1300); console.log('6 floor', JSON.stringify(await st()));
  // 7. Edit pen from the run panel
  p = await page.evaluate(() => __flow.flPenScreen('A2')); await page.mouse.click(p.x, p.y); await page.waitForTimeout(1500);
  await clickSel('[data-fl="ed:edit"]'); await page.waitForTimeout(2200); await shot('07_editor');
  console.log('7 editor', JSON.stringify(await page.evaluate(() => ({ ed: !!__flow.FL.ed, code: __flow.FL.ed && __flow.FL.ed.code }))));
  console.log('errors', errs.length, errs.slice(0, 3).join(' || '));
  await close();
  // gap: drag the handle by eye
  const G = await V.open('W_lay_gap', 'r1g');
  const g0 = await G.box('[data-gap]'); console.log('gap handle', JSON.stringify(g0), 'text', JSON.stringify(await G.page.evaluate(() => document.querySelector('[data-gap]').textContent)));
  await G.page.mouse.move(g0.x, g0.y); await G.page.mouse.down(); await G.page.mouse.move(g0.x + 30, g0.y - 12, { steps: 8 }); await G.page.waitForTimeout(300); await G.shot('01_dragging');
  console.log('while dragging, text on screen with cm:', JSON.stringify(await G.page.evaluate(() => [...document.querySelectorAll('[data-flow] *')].filter((e) => !e.children.length && / cm\b/.test(e.textContent)).map((e) => e.textContent).slice(0, 5))));
  await G.page.mouse.move(g0.x + 70, g0.y - 28, { steps: 8 }); await G.page.mouse.up(); await G.page.waitForTimeout(900); await G.shot('02_after');
  console.log('gap after', JSON.stringify(await G.page.evaluate(() => __flow.flRoom().lanes[3].runs.map((q) => q.gap || 0))));
  const g1 = await G.box('[data-gap]'); await G.page.mouse.click(g1.x, g1.y); await G.page.waitForTimeout(700);
  console.log('click opens a number box?', await G.page.evaluate(() => !!document.querySelector('[data-fl-in="gapcm"]')));
  console.log('gap errors', G.errs.length);
  await G.close();
})();
