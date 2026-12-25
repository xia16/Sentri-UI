const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// a real finishing barn: 2 rows of 10 pens of 2.45 x 5.8 m against the walls, 0.9 m alley
walk('d1', async (U) => {
  const set = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 250); await U.type(v); await U.key('Enter', 500); };
  await U.farm(); await U.edit(); U.zero(); await U.press('Add room'); await U.at(1010, 760, 2400); await U.type('Finish 1'); await U.key('Enter', 500); await U.press('Add the first lane', 1000);
  await U.press('Add pens'); await U.press('Grow-finish pen'); await U.shot('added'); await U.type('10'); await U.key('Enter', 500); await set('pz:l:0', '5.8'); await U.shot('sized'); U.say((await U.state()).room.lanes);
  await set('wk:left', '0'); await set('wk:front', '0'); await set('wk:back', '0');
  await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:right"]', 1000); await U.press('Same as lane A', 900); await set('wk:left', '0.9'); await set('wk:right', '0'); await U.shot('done'); await U.press('Add pens'); await U.shot('list'); const s = await U.state(); U.say(s.room, U.cost());
  U.ok(s.room.w === 1250 && s.room.l === 2450, '12.5 x 24.5 m'); U.ok(!s.msg, 'no message: ' + s.msg);
});
