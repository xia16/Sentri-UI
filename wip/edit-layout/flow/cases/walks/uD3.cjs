// D3: other pens in a lane, no room stands elsewhere after it: the message is about the pens, not about rooms that moved over
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD3', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), at = () => U.peek(() => JSON.stringify(window.__flow.M().rooms.map((r) => [r.name, r.at.x, r.at.z])));
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 2300); const a = await at(); await U.tag('A', 'lane', 1000); await U.press('Change', 1000); await U.press('Nursery', 900).catch(() => {}); await U.press('Nursery pen', 1500); const s = await H.said(); await U.shot('1changed'); U.ok((await at()) === a, 'no room moved'); U.ok(!/moved over/.test(s.msg) && /pen/.test(s.msg), 'it says: ' + s.msg + (s.msgUndo ? ' [Undo]' : '')); await U.key('Escape', 500); await U.key('Meta+z', 1000); U.ok(!(await H.past()), 'one Undo');
}, { vw: 1280, vh: 720 });
