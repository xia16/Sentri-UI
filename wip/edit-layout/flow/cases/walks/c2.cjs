const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// 3 rows of 40 stalls with a cross alley halfway through all of them
walk('c2', async (U) => {
  await U.farm(); await U.edit(); U.zero(); await U.press('Add room'); await U.at(1010, 760, 2400); await U.type('Stalls'); await U.key('Enter', 500); await U.press('Add the first lane', 1000);
  await U.press('Add pens'); await U.press('Gestation stall'); await U.type('20'); await U.key('Enter', 700);
  await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:in"]', 900); await U.shot('choice'); U.say(await U.buttons()); await U.press('Continue lane A', 900); await U.shot('cont'); await U.press('Add pens'); await U.press('Gestation stall'); await U.type('20'); await U.key('Enter', 700); U.say((await U.state()).room.lanes, U.cost());
  await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:right"]', 1000); await U.press('Same as lane A', 900); await U.press('Add lane', 1200); await U.tap('[data-fl="spot:1:right"]', 1000); await U.press('Same as lane B', 900); await U.shot('three'); U.say((await U.state()).room, U.cost());
});
