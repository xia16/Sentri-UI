// round 6 as a farmer: Add lane -> it opens to be named -> type a name -> Add pens -> drag a pen type: icon over the panel, the pen itself over the room, glides onto the spot
const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 'r6');
  const { page, shot, st, clickSel, focus, close, errs } = S;
  const panel = () => page.evaluate(() => { const p = [...document.querySelectorAll('[data-flow] [data-rsv]')].find((e) => e.getBoundingClientRect().width > 300 && e.getBoundingClientRect().left > 900); return p ? p.innerText.replace(/\s+/g, ' ').slice(0, 260) : ''; });
  const lanes = async () => (await st()).lanes.join(' / ');
  await clickSel('[data-fl="addlane"]'); await clickSel('[data-fl="spot:first"]'); await page.waitForTimeout(700);
  await shot('01_new_lane'); console.log('P1', await panel()); console.log('focus', JSON.stringify(await focus()));
  await page.keyboard.type('s'); await page.waitForTimeout(150); console.log('typed', await panel());
  await page.keyboard.press('Enter'); await page.waitForTimeout(600); console.log('after enter', await panel(), '|', await lanes());
  await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(500); console.log('P2', await panel());
  // drag the crate tile: over the panel first, then the room, then onto the empty lane
  const tile = await page.evaluate(() => { const e = document.querySelector('[data-pre="crate"]'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + 40, y: b.top + b.height / 2 }; });
  await page.waitForTimeout(200);
  await page.mouse.move(tile.x, tile.y); await page.mouse.down(); await page.mouse.move(tile.x - 30, tile.y + 10, { steps: 6 }); await page.waitForTimeout(600);
  const gstate = () => page.evaluate(() => { const F = __flow.FL, d = F.drag, gh = document.querySelector('[data-ghost]'); return JSON.stringify({ on: d && d.on, scene: d && d.scene, snap: d && d.pose && d.pose.snap, gh3d: !!__flow.flGh, icon: gh ? gh.style.opacity : null, iconImg: gh ? !!(gh.querySelector('[data-gico]').style.backgroundImage) : null, sel: F.sel, tg: F.tg.map((t) => t.key).join(',') }); });
  console.log('over panel', await gstate()); await shot('02_icon_over_panel');
  await page.mouse.move(520, 470, { steps: 12 }); await page.waitForTimeout(500);
  console.log('over room', await gstate()); await shot('03_held_over_room');
  const tg = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => x.poly); if (!t) return null; const xs = t.poly.map((p) => p.x), ys = t.poly.map((p) => p.y), b = __flow.flEl.getBoundingClientRect(); return { x: xs.reduce((a, c) => a + c, 0) / xs.length + b.left, y: ys.reduce((a, c) => a + c, 0) / ys.length + b.top }; });
  await page.mouse.move(tg.x, tg.y, { steps: 12 }); await page.waitForTimeout(700);
  console.log('over lane', await gstate()); await shot('04_snapped');
  await page.mouse.up(); await page.waitForTimeout(900);
  console.log('dropped', await lanes(), '| gh left', await page.evaluate(() => !!__flow.flGh)); await shot('05_dropped'); console.log('P5', await panel());
  await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  // drag a second type to the end of the lane
  await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(500);
  const t2 = await page.evaluate(() => { const e = document.querySelector('[data-pre="sick"]'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + 40, y: b.top + b.height / 2 }; });
  await page.waitForTimeout(200);
  await page.mouse.move(t2.x, t2.y); await page.mouse.down(); await page.mouse.move(t2.x - 30, t2.y, { steps: 5 }); await page.waitForTimeout(300);
  const ring = await page.evaluate(() => { const t = __flow.FL.tg.find((x) => !x.poly && x.at == null) || __flow.FL.tg.find((x) => x.poly); const b = __flow.flEl.getBoundingClientRect(); if (!t) return null; if (t.poly) { const xs = t.poly.map((p) => p.x), ys = t.poly.map((p) => p.y); return { k: t.key, x: xs.reduce((a, c) => a + c, 0) / xs.length + b.left, y: ys.reduce((a, c) => a + c, 0) / ys.length + b.top }; } return { k: t.key, x: t.x + b.left, y: t.y + b.top }; });
  console.log('end target', JSON.stringify(ring));
  await page.mouse.move(ring.x, ring.y, { steps: 14 }); await page.waitForTimeout(700);
  console.log('over end', await gstate()); await shot('06_end_snapped');
  await page.mouse.up(); await page.waitForTimeout(900); console.log('dropped 2', await lanes());
  // a drag let go off any spot: nothing added, the model goes
  await clickSel('[data-fl="pick:open"]'); await page.waitForTimeout(400);
  const t3 = await page.evaluate(() => { const e = document.querySelector('[data-pre="gest"]'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + 40, y: b.top + b.height / 2 }; });
  await page.mouse.move(t3.x, t3.y); await page.mouse.down(); await page.mouse.move(300, 160, { steps: 10 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(600);
  console.log('dropped off', await lanes(), '| gh', await page.evaluate(() => !!__flow.flGh), '| msg', await page.evaluate(() => __flow.FL.msg));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
