// round 43: in a room with a set size that is full already one more lane of pens does not throw the main door into the corner
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wDoorFull', async (U) => {
  const door = () => U.peek(() => { const g = window.__flow.flGeom(), m = g.doors.find((x) => x.main); return { at: Math.round(m.offset), w: Math.round(m.w), left: Math.round(g.lanes[0].x0), n: g.lanes.length }; });
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 800); await U.exact('[data-fl-in="rmw"]'); const w = await U.peek(() => document.querySelector('[data-fl-in="rmw"]').value);
  await U.tap('[data-fl-in="rmw"]', 300); await U.key('ControlOrMeta+a', 80); await U.type(String(+w - 0.1)); await U.key('Enter', 1200); await U.tap('[data-fl="selback"]', 900); const a = await door(); U.say(a);
  await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:right"]', 1500); const b = await door(); await U.shot('lane'); if (await U.has('[data-fl="like"]')) await U.tap('[data-fl="like"]', 1500); else await U.tap('[data-fl^="like:"],[data-fl^="pickt:"]', 1500); const c = await door(); await U.shot('pens'); U.say(b, c, (await U.state()).msg);
  U.ok(c.n === 3 && c.at > 200 && c.at < 900 && c.w >= 150, 'the main door: ' + a.at + ' -> ' + b.at + ' -> ' + c.at + ' cm along the wall, ' + c.w + ' wide'); await U.key('ControlOrMeta+z', 900); await U.key('ControlOrMeta+z', 900); const d = await door(); U.ok(d.at === a.at && d.n === 2, 'after Undo it is back: ' + d.at);
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
