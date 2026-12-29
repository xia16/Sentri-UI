const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('a2', async (U) => { await U.farm(); await U.shot('farm'); await U.edit(); await U.shot('edit'); 
  await U.tag('Room 2', 'room', 1300); await U.shot('room'); await U.press('Add device', 900); await U.shot('dev'); await U.key('Escape', 900); await U.press('Add door', 900); await U.shot('door'); await U.key('Escape', 900); await U.press('Add lane', 900); await U.shot('lane'); await U.key('Escape', 900);
  await U.tap('[data-fl="rmopen"], [data-fl="room"]', 900).catch(() => 0); await U.shot('details'); });
