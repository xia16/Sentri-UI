// zF32: a space that shares its lane with another one can only change places with it: the line says so. The one that is alone in its lane can be moved, and the line says that
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF32', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), lanes = async () => JSON.stringify((await U.state()).room.lanes);
  await U.farm(); await U.edit(); await U.press('Add room'); await U.at(1010, 760, 2400); await U.type('Group'); await U.key('Enter', 800);
  await U.press('Add the first lane', 1000); await U.press('Add pens', 900); await U.press('Free-access stall'); await U.type('15'); await U.key('Enter', 800);
  await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:right"]', 1000); await U.press('Same as lane A', 900);
  await U.press('Add space', 1200); await U.tap('[data-fl="spot:0:right"]', 1200); await U.type('Lying area'); await U.key('Enter', 1500);
  const away = async () => { await U.page.mouse.move(250, 700); await U.wait(700); }; await away(); let t = await H.text(); U.say(t); U.ok(/Drag the space to move it/.test(t), 'alone in its lane: it can be moved'); await U.shot('alone');
  await U.press('Add space', 1200); await U.tap('[data-fl="stat:1"]', 1200); await U.type('Straw'); await U.key('Enter', 1500);
  await away(); t = await H.text(); U.say(t); U.ok(/Drag the space to change the order, a dot to change its size/.test(t), 'two in a lane: the line speaks of the order'); await U.shot('two');
});
