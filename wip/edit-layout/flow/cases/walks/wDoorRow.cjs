// 4a24: a lane or a space across by the door never stands against the wall of the main door: the walkway behind the door comes with it, and goes again with it. (In a room with a set size and with a second door: tests/r44_room.test.mjs)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wDoorRow', async (U) => {
  const g = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(), s = f.flSize(), e = g.ends[0]; return { W: s.W, L: s.L, v0: g.v0, row: e ? e.v0 : null, gap: e ? Math.round(g.v0 - e.v0 - e.depth) : null, doors: g.doors.map((d) => d.side), out: f.Dv().room[r.id].outside, msg: f.FL.msg }; });
  const free = async (t, min) => { const q = await g(); U.ok(q.row >= (min || 180) && q.gap >= 60 && !q.out, t + ': ' + q.row + ' cm behind the door ' + JSON.stringify(q)); return q; };
  await U.farm(); await U.edit(); await U.press('Add room', 900); await U.at(1150, 300, 1200); await U.key('Enter', 2200); await U.press('Add the first lane of pens', 1500); await U.tap('[data-fl="pickt:boar"]', 1500); await U.key('Escape', 900); const g0 = await g();
  await U.press('Add lane', 1300); await U.tap('[data-fl="endrow:door"]', 1500); await U.shot('1row'); await free('a lane across by the door'); await U.tap('[data-fl="pickt:boar"]', 1500); await U.shot('2pens'); await free('with pens in it');
  await U.press('Delete lane', 1500); const g1 = await g(); U.ok(g1.L === g0.L && g1.v0 === g0.v0, 'deleted: as it was ' + JSON.stringify([g0, g1])); await U.shot('3deleted'); await U.press('Undo', 1300); await free('Undo'); await U.press('Redo', 1300); U.ok((await g()).L === g0.L, 'Redo');
  await U.press('Add space', 1300); await U.tap('[data-fl="endrow:door"]', 1800); await U.shot('4space'); await free('a space across by the door'); await U.press('Undo', 1300); U.ok((await g()).L === g0.L, 'Undo of the space');
  await U.press('Undo', 1300); await free('Undo of the deletion'); await U.press('Done', 2500); await U.shot('5done');
});
