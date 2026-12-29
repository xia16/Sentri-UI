// other ways in, near the edge between the two zones: after each no zone lies over another one, no room on another, every room is in the zone it stands on; one Undo takes it back.
// PART: one (Nursery 2 toward Isolation Zone), back (Quarantine 1 toward Production Zone 1), two (one of each zone), dup (Cmd+D on Nursery 2), sec (the section Nursery toward it), group (rooms of two zones into a section), turn (Nursery 1 by its card), like (a new room there is made like Gestation 1, twice as wide)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const PART = process.env.PART || 'one';
walk('uZways_' + PART, async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500);
  const name = async (n, k) => (await U.tags(k || 'room')).find((x) => x.text.trim() === n), pick = async (n) => { const t = await name(n); await U.page.keyboard.down('Shift'); await H.click(t, 500); await U.page.keyboard.up('Shift'); };
  const move = async (n, dx, dz, k) => { const t = await name(n, k), a = await H.pt(100, -40), b = await H.pt(100 + dx, -40 + dz); await U.drag(t, { x: t.x + b.x - a.x, y: t.y + b.y - a.y }, { hold: 300, steps: 20 }); await U.wait(1300); };
  let s0 = await H.st();
  if (PART === 'one') await move('Nursery 2', 0, -22); if (PART === 'back') await move('Quarantine 1', -2, 13); if (PART === 'sec') await move('Nursery', 0, -20, 'sec');
  if (PART === 'two') { await U.press('Zoom out', 1800); await pick('Nursery 2'); await pick('Quarantine 1'); await move('Nursery 2', -20, -20); }
  if (PART === 'dup') { await pick('Nursery 2'); await U.key('Meta+d', 2500); }
  if (PART === 'group') { await U.press('Zoom out', 1800); await pick('Nursery 2'); await pick('Quarantine 1'); await U.press('Group into section', 2000); }
  if (PART === 'turn') { await U.tag('Nursery 1', 'room'); await U.tap('[data-fl="rsz:open"]', 800); await U.press('Turn the room', 1600); }
  if (PART === 'like') { await U.press('Add room', 1000); await H.click(await H.pt(112, -78), 2600); await U.shot('0added'); await H.clear('added'); s0 = await H.st(); if (!JSON.stringify(await U.buttons()).includes('like another room')) await U.tap('[data-fl="rsz:open"]', 800); await U.press('Make this like another room', 1800); await U.shot('0like'); await H.click(await name('Gestation 1'), 2500); }
  await U.shot('1after'); let s1 = await H.st(); U.say('said', s1.toast || s1.msg, s1.at); await H.farm(); await U.shot('2farm'); s1 = await H.clear(PART); if (PART === 'group') U.ok(H.all(s1) === H.all(s0) && s1.past === s0.past, 'nothing changed'); else await H.undo(s0, s1);
});
