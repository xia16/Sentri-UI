// C11: Enter while the green copy of Duplicate room is in the hand waits; it neither adds the room nor breaks the drag. The same for a wall in the hand
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC11', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), P = U.page, n0 = 13; void n0; await U.farm(); await U.edit(); const rooms = (await H.names()).length; await U.tag('Gestation 1', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Duplicate room', 1500);
  const at = await H.sc(await U.peek(() => { const f = window.__flow, g = f.flDupGhosts(f.flRoom())[0], p = f.pathScr((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2); return { x: p.x, y: p.y }; })); await P.mouse.move(at.x, at.y); await P.mouse.down(); await P.waitForTimeout(200); for (let i = 1; i <= 8; i++) { await P.mouse.move(at.x + i * 5, at.y - i * 2); await P.waitForTimeout(20); }
  await P.keyboard.press('Enter'); await U.wait(500); for (let i = 1; i <= 6; i++) { await P.mouse.move(at.x + 40 + i * 5, at.y - 16); await P.waitForTimeout(30); } await U.shot('1held'); U.ok((await H.names()).length === rooms && /Gestation 1$/.test(await H.at()), 'nothing is added while it is held: ' + (await H.at())); await P.mouse.up(); await U.wait(900); U.ok(!U.errs.length, 'no page error: ' + U.errs.length);
  await U.key('Enter', 2500); await U.shot('2added'); U.ok((await H.names()).length === rooms + 1, 'let go, Enter adds it'); await U.key('Meta+z', 1500); U.ok((await H.names()).length === rooms, 'one Undo');
});
