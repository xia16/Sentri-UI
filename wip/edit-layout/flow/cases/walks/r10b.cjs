const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// a new lane across the back and one by the door, in a nursery that has two lanes
walk('r10b', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 1200); await U.press('Add lane', 1400); await U.shot('spots'); U.say((await U.buttons()).filter((b) => /\[spot|endrow/.test(b)));
  await U.tap('[data-fl="endrow:far"]', 1300); await U.shot('back'); U.say(await U.panel()); await U.press('Add pens'); await U.press('Sick pen'); await U.shot('backpens'); let s = await U.state(); U.say(s.room);
  await U.press('Add lane', 1400); await U.shot('spots2'); await U.tap('[data-fl="endrow:door"]', 1300); await U.press('Add pens'); await U.press('Boar pen'); await U.shot('door'); s = await U.state(); U.say(s.room, U.cost());
  U.ok(s.room.ends.length === 2, 'two rows across'); U.ok(!s.msg, 'no message: ' + s.msg);
});
