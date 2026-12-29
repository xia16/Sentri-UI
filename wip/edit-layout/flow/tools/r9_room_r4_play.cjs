// round 9 room agent: a copy of r4_play.cjs. The lane card has no 'Add pens here' between groups any more (a group is put
// between others by dragging its handle), there is no list of lanes (a lane is picked by its letter) and Esc closes the
// lane card, so those steps changed.
// round 4 as a farmer: room -> Add lane -> its pens -> how many -> more at the end, between -> a pen opens its group -> back up -> move needs Move
const V = require('./v1h.cjs');
const letter = (page, n) => page.evaluate((n) => { const L = [...__flow.labels.values()].find((x) => x.kind === 'lane' && x.lane === n && x.roomId === __flow.ui().roomId); if (!L || !L.el) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, n);
(async () => {
  const S = await V.open('W_lay_empty', 'p4');
  const { page, shot, st, dump, clickSel, focus, close, errs, box } = S;
  const tap = async (sel) => { await page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await page.waitForTimeout(150); return clickSel(sel); };
  const lanes = async () => (await st()).lanes.join(' / ');
  const panel = () => page.evaluate(() => { const p = [...document.querySelectorAll('[data-flow] [data-rsv]')].find((e) => e.getBoundingClientRect().width > 300 && e.getBoundingClientRect().left > 900); return p ? p.innerText.replace(/\s+/g, ' ').slice(0, 260) : ''; });
  await shot('00_room'); console.log('P0', await panel());
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(400); await shot('01_laneA_pick'); console.log('P1', await panel());
  await tap('[data-fl="pickt:crate"]'); await page.waitForTimeout(700); await shot('02_added'); console.log('P2', await panel()); console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('10'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); console.log('L', await lanes());
  await clickSel('[data-fl="pick:open"]'); await tap('[data-fl="pickt:crate"]'); await page.waitForTimeout(700); console.log('same type at end ->', await lanes()); await shot('03_grew');
  await clickSel('[data-fl="pick:open"]'); await tap('[data-fl="pickt:sick"]'); await page.waitForTimeout(700); console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('2'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); console.log('sick at end ->', await lanes());
  await clickSel('[data-fl="pick:open"]'); console.log('P4', await panel()); await shot('04_between_pick');
  await tap('[data-fl="pickt:diag"]'); await page.waitForTimeout(800); console.log('diag at end ->', await lanes());
  // between: the new group's handle dragged up past the sick pens
  { const g = await page.evaluate(() => { const rows = [...document.querySelectorAll('[data-grip]')]; const e = rows[rows.length - 1]; if (!e) return null; const b = e.getBoundingClientRect(), p = rows[rows.length - 2].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, up: b.top - p.top + 10 }; });
    if (g) { await page.mouse.move(g.x, g.y); await page.mouse.down(); for (let k = 1; k <= 10; k++) { await page.mouse.move(g.x, g.y - g.up * k / 10); await page.waitForTimeout(30); } await page.mouse.up(); await page.waitForTimeout(900); } }
  console.log('diag between ->', await lanes()); await shot('05_between_added');
  await clickSel('[data-fl="nplus:1"]'); await page.waitForTimeout(600); console.log('plus ->', await lanes());
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // Esc closed the lane card (one card, its Back): the lane's letter opens it again
  { const q = await letter(page, 0); if (q) { await page.mouse.click(q.x, q.y); await page.waitForTimeout(900); } }
  await clickSel('[data-fl="grp:0"]'); await page.waitForTimeout(500); await shot('06_group_open'); console.log('P6', await panel());
  const a5 = await page.evaluate(() => __flow.flPenScreen('A14')); await page.mouse.click(a5.x, a5.y); await page.waitForTimeout(700); console.log('click A14 ->', JSON.stringify((await st()).sel)); await shot('07_pen_click_in_lane');
  await clickSel('[data-fl="selback"]'); await page.waitForTimeout(900); await shot('08_room_level'); console.log('P8', await panel());
  const a3 = await page.evaluate(() => __flow.flPenScreen('A3')); await page.mouse.click(a3.x, a3.y); await page.waitForTimeout(900); console.log('click A3 at room ->', JSON.stringify((await st()).sel));
  await clickSel('[data-fl="selback"]'); await page.waitForTimeout(700);
  await clickSel('[data-fl="addlane"]'); await shot('09_spots'); await dump('spots');
  const sp = await page.evaluate(() => { const e = document.querySelector('[data-fl^="spot:0:"]'); return e ? e.getAttribute('data-fl') : ''; });
  if (sp) { await clickSel('[data-fl="' + sp + '"]'); await page.waitForTimeout(600); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(400); console.log('P10', await panel()); await tap('[data-fl="pickt:gest"]'); await page.waitForTimeout(600); await page.keyboard.press('Enter'); await page.waitForTimeout(600); console.log('lane B ->', await lanes()); }
  await clickSel('[data-fl="selback"]'); await page.waitForTimeout(800);
  // a stray drag on a letter at room level moves nothing
  const x0 = await page.evaluate(() => __flow.flGeom().lanes.map((l) => l.x0).join(','));
  let p = await letter(page, 0); if (p) { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 60, p.y + 4, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(800); }
  console.log('stray drag at room level: x0', x0, '->', await page.evaluate(() => __flow.flGeom().lanes.map((l) => l.x0).join(',')), 'sel', JSON.stringify((await st()).sel));
  if (!(await st()).sel) { const q = await letter(page, 0); if (q) { await page.mouse.click(q.x, q.y); } }
  await page.waitForTimeout(700);
  p = await letter(page, 0); if (p) { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 60, p.y + 4, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(800); }
  console.log('drag in lane level without Move: ->', await page.evaluate(() => __flow.flGeom().lanes.map((l) => l.x0).join(',')));
  const mv = await page.evaluate(() => !!document.querySelector('[data-fl="move"]'));
  if (mv) { await clickSel('[data-fl="move"]'); await shot('10_move_on'); p = await letter(page, 0); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x - 50, p.y - 10, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(800); console.log('drag with Move on: ->', await page.evaluate(() => __flow.flGeom().lanes.map((l) => l.x0).join(','))); await shot('11_moved'); await clickSel('[data-fl="move"]'); }
  await clickSel('[data-fl="grp:0"]'); await clickSel('[data-fl="ed:edit:0"]'); await page.waitForTimeout(1500); await shot('12_editor');
  console.log('editor head', await page.evaluate(() => (document.querySelector('[data-flow]').innerText || '').split('\n').slice(0, 3).join(' | ')));
  await clickSel('[data-fl="ed:cancel"]'); await page.waitForTimeout(1500); console.log('after cancel', JSON.stringify((await st()).sel)); await shot('13_back_from_editor');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
