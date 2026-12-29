// fuzz: Add path pressed while Add room (or zone, section) is on: the path is what one draws next
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zfuzz_tools', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const st = () => U.peek(() => { const f = window.__flow; return { tool: f.ui().tool || '', draw: !!f.pathDraw, rooms: f.M().rooms.length }; });
  await U.farm(); await U.edit(); await U.press('Add room', 700); U.say('room', await st()); await U.press('Add path', 900); const a = await st(); U.say('path', a); await U.shot('1path'); U.ok(a.draw && !a.tool, 'after Add room, Add path draws a path');
  await U.press('Add room', 700); const b = await st(); await U.shot('2room'); U.ok(b.tool === 'room' && !b.draw, 'and Add room puts a room in the hand again: ' + JSON.stringify(b)); await U.key('Escape', 700); U.ok(!(await st()).tool, 'Esc puts it down');
});
