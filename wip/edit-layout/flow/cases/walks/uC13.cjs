// C13: several picked rooms dragged together never stay on other rooms. PART: big (Gestation 1 and 2 onto the rooms beside them: no ground, they go back, that is said), small (Nursery 1 and 2 onto Farrowing Room 4: they land beside it, how far is said), near (2 m aside, nothing in the way)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const PART = process.env.PART || 'big';
walk('uC13_' + PART, async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500); const names = PART === 'big' ? ['Gestation 1', 'Gestation 2'] : ['Nursery 1', 'Nursery 2'];
  for (const n of names) { const t = (await U.tags('room')).find((x) => x.text.trim() === n); await U.page.keyboard.down('Shift'); await H.click(t, 500); await U.page.keyboard.up('Shift'); }
  const s0 = await H.st(); U.ok(s0.sel === 2, 'two rooms are picked'); const r = H.by(s0, names[1]).b, at = [(r[0] + r[2]) / 2, r[3] - 5], by = PART === 'big' ? [40, 0] : PART === 'small' ? [-24, 0] : [0, -4], p0 = await H.pt(at[0], at[1]), p1 = await H.pt(at[0] + by[0], at[1] + by[1]);
  await U.page.mouse.move(p0.x, p0.y); await U.page.mouse.down(); await U.wait(200); await U.page.mouse.move((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, { steps: 8 }); await U.page.mouse.move(p1.x, p1.y, { steps: 10 }); await U.wait(400); await U.shot('1held'); await U.page.mouse.up(); await U.wait(1500); await U.shot('2dropped'); const s1 = await H.clear(PART), m = H.by(s1, names[0]).b, m0 = H.by(s0, names[0]).b; U.say(m0, m, s1.toast);
  if (PART === 'big') { U.ok(H.all(s0) === H.all(s1), 'they are where they were'); U.ok(/^No room for them there$/.test(s1.toast), 'it is said: ' + s1.toast); U.ok(s1.past === s0.past, 'and there is no step to undo'); }
  if (PART === 'small') { U.ok(/^Nursery 1 and 2 landed [\d.]+ m from where you dropped them, to stay clear of /.test(s1.toast), 'it is said: ' + s1.toast); await H.undo(s0, s1); }
  if (PART === 'near') { U.ok(Math.abs(m[1] - m0[1] + 4) < 0.6 && !s1.toast, 'four metres back, nothing to say ' + s1.toast); await H.undo(s0, s1); }
  await U.key('Escape', 700); await U.press('Done', 2500); await U.shot('3farm');
});
