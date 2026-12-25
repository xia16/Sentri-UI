const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// the same three rows, device and lane spots in a room that has a back row; a sized room's spots
walk('r10d', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 1200); await U.press('Add lane', 1300); await U.shot('sick'); U.say((await U.buttons()).filter((b) => /\[spot|endrow/.test(b))); await U.key('Escape', 500);
  await U.tag('C', 'lane', 900); await U.shot('pic');
});
