// D17: a moving floor one adds has Auto and Manual, Run once now, Pick pens and Run the lane, each floor for itself
process.env.DBG = process.env.DBG || '1'; // (it looks into the page of Farm view)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD17', async (U) => {
  const V = require('../../tools/viewhands.cjs')(U), has = async (t) => !!(await U.find(t));
  await U.farm(); await U.edit(); await U.tag('Quarantine 1', 'room', 1700); await U.press('Add device', 900); await U.tap('[data-fl="devk:floor"]', 900); await U.tap('[data-fl="devlane:0"]', 1100); await U.key('Escape', 700); await U.press('Done', 2600);
  await U.press('Devices', 1100); await U.press('Moving floor', 1100); let t = await V.txt(); await U.shot('auto'); U.ok(/^Moving floor Quarantine 1/.test(t) && /Auto Manual/.test(t) && /Run once now/.test(t) && !/12 of 12|C4|likely next/.test(t), 'Auto: ' + t);
  await U.press('Manual', 900); t = await V.txt(); await U.shot('manual'); U.ok(/Idle/.test(t) && /Pick pens/.test(t) && /Run the lane/.test(t), 'Manual: ' + t); await U.press('Back', 800); await U.press('Moving floor', 900); t = await V.txt(); U.ok(/Idle/.test(t), 'it is still on Manual');
  // the pens are picked on the farm; Cancel does nothing, Run runs
  await U.press('Pick pens', 1600); let b = await V.bar(); await U.shot('pick'); U.ok(/Moving floor · lane A · click pens/.test(b), 'the bar: ' + b); await V.pen('A2', 900); b = await V.bar(); U.ok(/1 pen/.test(b) && /Run 1 pen/.test(b), 'one pen: ' + b); await U.press('Run 1 pen', 1800); t = await V.txt(); await U.shot('ran'); U.ok(/^Moving floor/.test(t) && /Running/.test(t), 'it runs: ' + t);
  await U.press('Auto', 900); t = await V.txt(); U.ok(/Running 12 min/.test(t) && !/Run once now/.test(t), 'on Auto it runs on: ' + t); await U.press('Manual', 900);
  await U.press('Back', 800); t = await V.txt(); U.ok(/Moving floor Running/.test(t), 'the tile says so: ' + t); await U.press('Devices', 700); await V.up();
  // the floor of Gestation 2 has its own switch, and its own page
  await V.room('g2'); await U.press('Devices', 1000); await U.press('Moving floor', 1100); t = await V.txt(); await U.shot('g2'); U.ok(/Watching 12 pens/.test(t) && /Run once now/.test(t), 'Gestation 2 is on Auto: ' + t.slice(0, 80)); await U.press('Manual', 900); t = await V.txt(); U.ok(/Idle/.test(t) && /Pick pens/.test(t), 'and goes to Manual'); await U.press('Auto', 900); t = await V.txt(); U.ok(/Watching 12 pens/.test(t), 'and back');
});
