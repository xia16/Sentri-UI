// C3: what is deleted, or taken back with Undo, leaves one a level up from it, never further out
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC3', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), is = async (t, w) => { const a = await H.at(); U.ok(a === w, t + ': ' + a); }, sure = async () => { const b = (await U.buttons()).find((x) => /^Delete /.test(x) && !/details/.test(x)); if (b) await U.press(b.replace(/ \[.*/, ''), 2300); }, pick = async (n) => { const t = (await U.tags('room')).find((q) => q.text === n); await U.page.keyboard.down('Shift'); await H.click(t, 700); await U.page.keyboard.up('Shift'); };
  await U.farm(); await U.edit(); const PF = 'Production Zone 1 / Farrowing';
  await U.tag('Farrowing', 'sec', 1800); await U.tag('Room 4', 'room', 2500); await U.tap('[data-fl="rsz:open"]', 1000); await U.press('Delete room', 2500); await is('Room 4 deleted from its card', PF); await U.shot('1room'); U.ok(/Room 4 deleted/.test((await H.said()).toast), 'and it is said'); await U.key('Meta+z', 1800); await is('Undo', PF);
  await pick('Room 1'); await pick('Room 2'); await U.key('Delete', 1500); await U.shot('2picked'); await sure(); await is('two picked rooms deleted', PF); await U.shot('2gone'); await U.key('Meta+z', 1800); await is('Undo', PF);
  await H.up(); await U.tag('Gestation', 'sec', 1800); await U.press('Add room', 900); await H.click(await H.farm(30, -48), 2600); await U.shot('3added'); U.say(await H.at()); await U.key('Escape', 800); await U.key('Meta+z', 2300); await is('Undo of a new room', 'Production Zone 1 / Gestation'); await U.shot('3undone');
  await H.up(); await U.tag('Quarantine 1', 'room', 2500); await U.tap('[data-fl="rsz:open"]', 1000); await U.press('Delete room', 2500); await is('a room of a zone, opened from the farm', 'Isolation Zone'); await U.shot('4zone'); await U.key('Meta+z', 1800); await is('Undo', 'Isolation Zone');
  // rooms picked on the whole farm: one stays there
  await H.up(); await pick('Room 1'); await pick('Room 3'); await U.key('Delete', 1500); await sure(); await is('picked on the whole farm', 'farm'); await U.key('Meta+z', 1800);
  // a section out of its zone, and the step before it
  await U.tag('Farrowing', 'sec', 1800); await U.press('Section details: name, code, rooms, delete', 900); await sure(); await U.shot('5sec'); await sure(); await is('a section', 'Production Zone 1'); await U.shot('5secgone'); await U.key('Meta+z', 1800); await is('Undo', 'Production Zone 1');
  // a lane, pens and a space: the room stays open
  await U.tag('Gestation 1', 'room', 2300); await U.tag('B', 'lane', 900); await U.press('Delete lane', 1500); await is('a lane', 'Production Zone 1 / Gestation / Gestation 1'); await U.shot('6lane'); await U.key('Meta+z', 1500); await is('Undo', 'Production Zone 1 / Gestation / Gestation 1');
});
