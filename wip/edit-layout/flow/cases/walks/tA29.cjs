// A29: a lane that is too long to run the other way says so (it said that the lanes do not fit side by side, with one lane in the room)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K3 || '../../tools/lanes3_lib.cjs');
walk('tA29', async (U) => { await U.farm(); await U.edit(); await K.room(U, [1010, 760]); await U.press('Add the first lane', 1000); await U.press('Group pen', 1300); await K.set(U, 'rn:0', 6); await U.key('Escape', 600);
 await U.press('Add space', 1200); const d = (await K.dots(U, '[data-fl^="stat:"]'))[0]; await U.at(d.x, d.y, 1400); await U.key('Enter', 700); await U.key('Escape', 700); let s = await K.see(U); U.ok(s.lanes[0].runs.slice(-1)[0].space, 'lane A ends in a space: ' + K.str(s.lanes[0])); const was = K.str(s.lanes[0]);
 await U.tag('A', 'lane', 1200); await U.press('Run the lane the other way', 1200).catch(async () => { await U.press('Run the lanes the other way', 1200); }); s = await K.see(U); await U.shot('said'); U.ok(/^Lane A is too long to run the other way/.test(s.msg), 'said: "' + s.msg + '"'); U.ok(K.str(s.lanes[0]) === was, 'nothing changed: ' + K.str(s.lanes[0]));
});
