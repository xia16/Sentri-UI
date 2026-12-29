// round 45: a new zone keeps off the yard road and says so (4b31); Done with a card open frames the farm anew (4b21); Group into zone takes what was picked (4b22); a deleted zone says what went with it (4b26)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wzones', async (U) => {
  await U.farm(); await U.edit(); const cam = () => U.peek(() => { const f = window.__flow, c = f.tw ? f.tw.to : f.cam, F = f.fitOf, p = f.presetFor(f.ui()); f.fitOf = F; return { d: c.dist / p.dist, x: Math.abs(c.tx - p.tx) }; });
  await U.press('Add zone', 1200); let on = 0, red = 0;
  for (const [x, y] of [[904, 632], [800, 600], [700, 640], [560, 600], [760, 680], [1000, 680], [640, 560], [700, 540]]) { await U.hover({ x, y }, 600); const q = await U.peek(() => { const f = window.__flow, b = f.plcBox, R = f.pathRoad(); return b ? { on: b.z0 < R.z + 4.99 && b.z0 + b.l > R.z + 0.01, no: b.no || '' } : null; }); if (q && q.on && !q.no) on++; if (q && q.no === 'The road') { red++; if (red === 1) await U.shot('0road'); } }
  U.ok(on === 0, 'a new zone never lies on the road: ' + on + ' of 8 did'); U.say('on the road itself: ' + red); await U.hover({ x: 904, y: 632 }, 600); await U.shot('1ghost'); await U.key('Escape', 900);
  await U.press('Plan', 1500); await U.page.keyboard.down('Shift'); { const t = (await U.tags('room')).find((q) => q.text === 'Nursery 2'); await U.at(t.x, t.y, 900); } await U.page.keyboard.up('Shift'); await U.press('Group into zone', 1800); await U.shot('2group');
  const z = await U.peek(() => { const f = window.__flow, M = f.M(), l = M.zones[M.zones.length - 1]; return M.zones.length + ' ' + M.rooms.filter((r) => f.zoneOfRoom(r) === l.id).map((r) => r.name).join(); }); U.ok(z === '3 Nursery 2', 'the zone has the room that was picked: ' + z);
  await U.press('Done', 2500); const c = await cam(); await U.shot('3done'); U.ok(Math.abs(c.d - 1) < 0.03 && c.x < 1, 'Done with the card open: the view is the one of Farm view ' + JSON.stringify(c));
  await U.edit(); await U.press('3D', 1200); if (await U.has('[data-fl="back"]')) await U.peek(() => 0); await U.key('Meta+z', 1500); await U.peek(() => 0);
  for (let i = 0; i < 3 && !(await U.tags('zone')).some((t) => t.text === 'Isolation Zone'); i++) await U.press('Back', 1500);
  await U.tag('Isolation Zone', 'zone', 1500); await U.press('Zone details: name, rooms, delete', 900); await U.key('Escape', 100); const has = await U.peek(() => !!window.__flow.plc); if (!has) await U.press('Zone details: name, rooms, delete', 900); await U.key('Delete', 1500); const t = await U.peek(() => (window.__flow.ui().toast || {}).text || window.__flow.FL.msg); await U.shot('4deleted'); U.ok(/^Isolation Zone and its room deleted/.test(t), 'what went: ' + t);
});
