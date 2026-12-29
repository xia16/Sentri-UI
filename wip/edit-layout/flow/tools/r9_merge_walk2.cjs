// round 9 merge agent: r9_room_walk2.cjs (one Back, lanes picked by their letter) with the pen agent's part-card step from
// r9_pen_walk2.cjs (sizes step by 5 cm as ed:psz:<k>,<d>; the part card's Save goes back to the pen type card), and the same
// part-card Save after the feeder is dragged in (it opens its own card). The rest is r11_walk2.
// round 9 room agent: a copy of r11_walk2.cjs. The room's top bar has one Back (no Farm button) and there is no list of
// lanes (a lane is picked by its letter in the room), so those steps changed; the rest is as it was.
// the one screen, further: Gestation 2 -> Add lane -> name -> pens -> how many -> edit the pens (a part dragged in 3D) -> Save;
// a farrowing room: a group -> Edit these pens -> creep box Triangle + size -> Save; Done -> View, chat back; a new zone and room
const O = require('./one.cjs');
(async () => {
  const S = await O.open('walk2'); const { page, shot, errs, app, close } = S;
  const A = app();
  const ui = () => A.evaluate(() => { const f = window.__flow; if (!f) return 'no flow'; const u = f.ui(); return 'vm ' + u.vm + ' view ' + u.view + ' room ' + u.roomId + ' sel ' + JSON.stringify(f.FL && f.FL.sel) + (f.FL && f.FL.ed ? ' EDITOR' : ''); });
  const box = async (sel) => { const b = await A.locator(sel).first().boundingBox(); if (!b) throw new Error('no box ' + sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const tap = async (sel, w) => { await A.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await page.waitForTimeout(150); const b = await box(sel); await page.mouse.click(b.x, b.y); await page.waitForTimeout(w || 800); };
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const lanes = () => A.evaluate(() => window.__flow.flGeom().lanes.map((l) => l.name + ':' + l.runs.map((r) => r.type + 'x' + r.n).join('+')).join(' / '));
  const letter = (n) => A.evaluate((n) => { const f = window.__flow, ls = [...f.labels.values()].filter((x) => x.kind === 'lane' && x.roomId === f.ui().roomId && x.el && x.el.style.display !== 'none' && !x.isEnd); const L = n < 0 ? ls.sort((a, b) => b.lane - a.lane)[0] : ls.find((x) => x.lane === n); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, lane: L.lane }; }, n);
  const roomLabel = async (re) => A.evaluate((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2000);
  let p = await roomLabel('Gestation 2'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500); console.log('1', await ui());
  // a lane: Add lane, a spot, its name, Add pens, a pen type, how many
  await tap('[data-fl="addlane"]'); await shot('1_spots');
  const spot = await A.evaluate(() => { const e = [...document.querySelectorAll('[data-fl^="spot:"]')][0]; return e ? e.getAttribute('data-fl') : ''; }); console.log('spot', spot);
  if (spot) { await tap('[data-fl="' + spot + '"]', 900); const nl = A.getByText(/^New lane /).first(); if (await nl.isVisible().catch(() => false)) { await nl.click(); await page.waitForTimeout(900); } await shot('2a_name'); await page.keyboard.press('Enter'); await page.waitForTimeout(700); }
  await shot('2_named'); console.log('2', await ui(), '|', await lanes());
  if (await A.locator('[data-fl="pick:open"]').count()) { await tap('[data-fl="pick:open"]'); await shot('3_pick'); await tap('[data-fl="pickt:gest"]', 900); await page.keyboard.type('12'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); }
  console.log('3', await ui(), '|', await lanes()); await shot('4_pens');
  // hover a pen type row: the turning 3D look
  if (await A.locator('[data-fl="pick:open"]').count()) { await tap('[data-fl="pick:open"]'); const r = await box('[data-hov="group"]').catch(() => null); if (r) { await page.mouse.move(r.x, r.y); await page.waitForTimeout(1400); await shot('5_hover'); console.log('hover', await A.evaluate(() => { const c = document.querySelector('[data-hovcard]'); return c ? c.style.opacity + ' ' + c.getBoundingClientRect().left : 'none'; })); await page.mouse.move(700, 500); } await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  // edit the pens of the new lane's group
  if (await A.locator('[data-fl="selback"]').count()) await tap('[data-fl="selback"]', 900);
  const gi = await letter(-1); console.log('last lane', gi && gi.lane);
  if (gi) { await page.mouse.click(gi.x, gi.y); await page.waitForTimeout(1200); }
  if (await A.locator('[data-fl="grp:0"]').count()) await tap('[data-fl="grp:0"]', 900);
  if (await A.locator('[data-fl="ed:edit:0"]').count()) { await tap('[data-fl="ed:edit:0"]', 3500); }
  console.log('4', await ui()); await shot('6_editor');
  // drag a feeder in, held in 3D
  const fd = await box('[data-edpart="feeder"]').catch(() => null);
  if (fd) { await page.mouse.move(fd.x, fd.y); await page.mouse.down(); await page.mouse.move(fd.x + 40, fd.y, { steps: 4 }); await page.mouse.move(760, 420, { steps: 16 }); await page.waitForTimeout(600); await shot('7_drag'); await page.mouse.up(); await page.waitForTimeout(900); }
  console.log('parts', await A.evaluate(() => (window.__flow.FL.ed ? window.__flow.FL.ed.parts.map((p) => p.kind + '@' + p.at).join(' ') : '-')));
  // the part just dragged in has its own card open (pen agent, D4): its Save goes back to the pen type card, whose Save saves
  if (await A.locator('[data-edcard="part"]').count()) { await tap('[data-fl="ed:save"]', 900); console.log('part card saved first'); }
  if (await A.locator('[data-fl="ed:save"]').count()) { await tap('[data-fl="ed:save"]', 2500); }
  console.log('5', await ui()); await shot('8_saved');
  // up to the farm, a farrowing room, a group, Edit these pens, creep box Triangle and a size
  for (let k = 0; k < 3 && (await A.evaluate(() => window.__flow.ui().view)) === 'room'; k++) await tap('[data-fl="back"]', 1500);
  await page.waitForTimeout(1000); p = await roomLabel('^\\s*Room 1'); console.log('room1 label', JSON.stringify(p));
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500); }
  { const q = await letter(0); if (q) { await page.mouse.click(q.x, q.y); await page.waitForTimeout(1200); } }
  if (await A.locator('[data-fl="grp:0"]').count()) await tap('[data-fl="grp:0"]', 900);
  if (await A.locator('[data-fl="ed:edit:0"]').count()) await tap('[data-fl="ed:edit:0"]', 3500);
  console.log('6', await ui(), '| parts', await A.evaluate(() => (window.__flow.FL.ed ? window.__flow.FL.ed.parts.map((p) => p.kind).join(' ') : '-')));
  await A.evaluate(() => { const f = window.__flow, ed = f.FL.ed; if (!ed || ed.parts.some((p) => p.kind === 'box')) return; const lamp = ed.parts.find((p) => p.kind === 'lamp'); const r = f.flEdPlace(ed, { kind: 'box', at: lamp ? lamp.at : 'fr', opt: {} }, -1); if (r && r.parts) f.flEdCommit(r.parts, r.w, r.l, null); }); await page.waitForTimeout(900);
  const bi = await A.evaluate(() => { const ed = window.__flow.FL.ed; return ed ? ed.parts.findIndex((p) => p.kind === 'box') : -2; }); console.log('box idx', bi);
  if (bi >= 0) { await A.evaluate((i) => window.__flow.flEdSelect(i), bi); await page.waitForTimeout(700); await tap('[data-fl="ed:shape:tri"]', 900); await tap('[data-fl="ed:psz:bl,5"]', 500); await tap('[data-fl="ed:psz:bl,5"]', 700); await shot('9_tri'); console.log('box', await A.evaluate(() => JSON.stringify(window.__flow.FL.ed.parts.find((p) => p.kind === 'box').opt))); }
  if (await A.locator('[data-edcard="part"]').count()) { await tap('[data-fl="ed:save"]', 900); console.log('part card saved, back to', await A.evaluate(() => (document.querySelector('[data-edcard]') || {}).getAttribute && document.querySelector('[data-edcard]').getAttribute('data-edcard'))); }
  if (await A.locator('[data-fl="ed:save"]').count()) { await tap('[data-fl="ed:save"]', 2500); }
  // Done: back to View, the chat comes back
  await tap('[data-fl="done"]', 2500); await page.waitForTimeout(1500);
  console.log('7', await ui(), '| chat shown', await A.evaluate(() => !!document.getElementById('composer') && document.getElementById('composer').getBoundingClientRect().width > 0)); await shot('10_done');
  console.log('errors', errs.length, errs.slice(0, 4).join(' | ')); await close();
})();
