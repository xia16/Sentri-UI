const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('k4', async (U) => {
  await U.farm(); await U.edit(); await U.press('Add zone', 900); await U.shot('ghost'); await U.at(500, 760, 1800); await U.shot('new'); await U.type('Finishing site'); await U.key('Enter', 600); await U.press('Add room', 900); await U.at(500, 480, 2500); await U.shot('room'); U.say((await U.state()).room.name, await U.peek(() => window.__flow.M().zones.map((z) => z.name + ' ' + z.code)));
});
