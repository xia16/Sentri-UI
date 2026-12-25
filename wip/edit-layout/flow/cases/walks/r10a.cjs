const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// a farrowing room of 2 rows x 12 crates from the farm, then 3 more rooms like it
walk('r10a', async (U) => {
  await U.farm(); await U.edit(); await U.shot('farm'); U.zero();
  await U.press('Add room'); await U.shot('place'); await U.at(1010, 760, 2600); await U.shot('new');
  U.say('in', (await U.state()).room, await U.panel());
  await U.type('Farrow 9'); await U.key('Enter', 700); await U.press('Add the first lane', 1200); await U.shot('laneA');
  await U.press('Add pens'); await U.press('Farrowing crate'); U.say('starts with', (await U.state()).room.lanes); await U.type('12'); await U.key('Enter', 900);
  await U.press('Add lane', 1300); await U.shot('spots'); U.say((await U.buttons()).filter((b) => /\[spot|endrow/.test(b)));
  await U.tap('[data-fl="spot:0:right"]', 1200); await U.shot('laneB'); U.say(await U.panel());
  await U.press('Same as lane A', 1200); await U.shot('two'); const s = await U.state(); U.say(s.room, U.cost());
  U.ok(s.room.lanes.length === 2 && s.room.pens === 24, '2 x 12 crates'); U.ok(!s.msg, 'no message: ' + s.msg);
  await U.press('Room details'); await U.press('Duplicate room'); await U.type('3'); await U.key('Enter', 400); await U.shot('dup'); await U.press('Add 3 rooms', 1800); await U.shot('dupdone'); const e = await U.state(); U.say(e.rooms, U.cost());
  U.ok(e.rooms.filter((x) => /^Farrow \d+$/.test(x)).length === 4, 'four rooms');
});
