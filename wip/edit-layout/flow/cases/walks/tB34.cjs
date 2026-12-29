// B34, B21, B22 with B28, B50: the X on a batch or a task shuts it, Pigs and Devices in the bar open their own card; an empty pen puts a sow's card away; with a group pen open the bar, the chat and Devices name that pen. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB34', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), esc = async () => { await U.key('Escape', 1300); }, clean = (s) => !s.card && !s.pick && !s.batch && s.view === 'room';
  await U.farm(); await V.room('fr2'); let s = await see('room'); U.ok(/^Farrowing Room 2/.test(s.chip), 'B50: the chat says the room by its name, without "room" in front: ' + s.chip);
  const open = async (task) => { await V.pen('A7'); await U.press('Batch 32', 1200); if (task) await U.tap('[data-a="task:post"]', 1200); };
  await open(); await U.press('Close', 1500); s = await see('X on the batch'); await U.shot('1x'); U.ok(clean(s), 'the X on the batch shuts it');
  await open(true); await U.press('Close', 1500); s = await see('X on the task'); U.ok(clean(s), 'the X on the task too');
  await open(true); await V.pen('B8'); await esc(); await U.press('Close', 1500); s = await see('X after a look at B8'); U.ok(clean(s), 'and after a look at another sow');
  await open(); await U.tap('[data-a="pigspanel"]', 1500); s = await see('Pigs over the batch'); await U.shot('2pigs'); U.ok(/^Pigs/.test(s.card) && !s.batch && !s.pick, 'Pigs in the bar opens the Pigs card');
  await U.key('Escape', 1200); await open(true); await U.tap('[data-a="devices"]', 1500); s = await see('Devices over the task'); U.ok(/^Devices/.test(s.card) && !s.batch && !s.pick, 'Devices opens the Devices card'); await esc(); await esc();
  if ((await V.view()) !== 'room') await V.room('fr2');
  // ----- B21: an empty pen
  await V.back('fr2'); await V.up(); await V.room('sick'); await V.pen('A1'); s = await see('sick A1'); U.ok(/A1/.test(s.card), 'the sick sow'); await V.pen('A2'); s = await see('sick A2, empty'); await U.shot('3empty');
  U.ok(!s.card && s.pick === 'A2' && /^Pen A2/.test(s.bar) && /^pen A2/.test(s.chip), 'B21: her card goes, the empty pen is picked'); await V.pen('A1'); s = await see('A1 again'); U.ok(/A1/.test(s.card), 'and A1 opens her card again');
  await U.press('Performance', 900); await V.pen('A2'); s = await see('from Performance to the empty pen'); U.ok(!s.card && s.pick === 'A2', 'from her Performance page too'); await U.key('Escape', 1200); s = await see('Esc'); U.ok(!s.pick && s.view === 'room', 'Esc lets the empty pen go');
  await U.tap('[data-a="pigspanel"]', 1200); await V.pen('A2'); s = await see('Pigs card open, empty pen'); U.ok(s.pick === 'A2' && !/209285/.test(s.card), 'no sow under the empty pen: ' + s.card.slice(0, 60)); await U.shot('3b');
  // ----- B22, B28: a group pen
  await V.back('sick'); await V.up(); await V.room('g3'); await V.pen('A3', 2200); s = await see('g3 A3'); await U.shot('4group'); U.ok(/^Pen A3/.test(s.bar) && /^pen A3 · Gestation 3/.test(s.chip) && /Pen A3/.test(s.card), 'B22: the bar and the chat name the group pen');
  const id = await U.peek(() => window.__l3.gpPeople('g3', 'A3').map((p) => p.id).filter(Boolean)[2]), field = U.A.locator('[data-gpfind]'); if (await field.count()) { await U.tap('[data-gpfind]', 300); await U.type(id.slice(-4)); await U.wait(1400); } else { const pt = await V.scr(await U.peek((id) => { const e = [...document.querySelectorAll('*')].find((x) => !x.children.length && x.textContent.trim() === id && x.getBoundingClientRect().width > 1), b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, id)); await U.at(pt.x, pt.y, 1500); }
  s = await see('one of its pigs'); await U.shot('5pig'); U.ok(/^Pen A3/.test(s.bar) && /^pen A3/.test(s.chip) && s.card.indexOf(id) >= 0, 'and with a pig open');
  await esc(); s = await see('Esc'); U.ok(/^Pen A3/.test(s.bar), 'back to the pen'); await U.tap('[data-a="devices"]', 1500); s = await see('Devices with the pen open'); await U.shot('6dev'); U.ok(/^Devices Pen A3/.test(s.card), 'B28: Devices is of the pen: ' + s.card.slice(0, 40));
  await esc(); s = await see('Esc'); await U.press('Up one level', 1500); s = await see('arrow'); await U.press('Up one level', 1500).catch(() => 0); s = await see('arrow 2');
  U.ok(!U.errs.length, 'no errors');
});
