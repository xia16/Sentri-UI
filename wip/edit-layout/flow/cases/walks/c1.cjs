const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// finishing room, 2 rows of 10 pens 3 x 6 m either side of a 1 m alley
walk('c1', async (U) => {
  await U.farm(); await U.edit(); U.zero(); await U.press('Add room'); await U.at(1010, 760, 2400); await U.type('Finish 1'); await U.key('Enter', 500); await U.press('Add the first lane', 1000);
  await U.press('Add pens'); await U.shot('types'); await U.press('Grow-finish pen'); U.say((await U.state()).room, await U.panel()); await U.type('10'); await U.key('Enter', 700); await U.shot('ten');
  await U.press('Edit these 10 pens', 2600); await U.shot('ed'); U.say(await U.buttons()); U.say(U.cost());
  await U.tap('[data-fl-in="edw"]', 300); await U.page.keyboard.press('Meta+a'); await U.type('300'); await U.tap('[data-fl-in="edl"]', 300); await U.page.keyboard.press('Meta+a'); await U.type('600'); await U.key('Enter', 700); await U.shot('ed2'); await U.tap('[data-fl="ed:save"]', 1500); await U.shot('saved'); U.say(await U.buttons(), await U.panel(), (await U.state()).room, U.cost());
});
