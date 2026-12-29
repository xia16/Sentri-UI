// Farm view, Plan: with one pen open the picture is still from above. And a picture that was turned by hand is the same one again after Plan and 3D
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wPlanpen', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), P = U.page, cam = () => U.peek(() => { const f = window.__l3, c = f.cam; return { plan: !!f.ui().plan, pitch: Math.round(c.pitch * 57.3), yaw: c.yaw, d: c.dist, x: c.tx, z: c.tz, psel: (f.ui().psel || []).join(), panel: f.ovS().panel || '' }; });
  const above = async (w) => { const c = await cam(); U.ok(c.plan && c.pitch >= 89, w + ': from above, ' + c.pitch + ' degrees'); return c; };
  const same = (a, b) => Math.abs(a.d - b.d) < 0.02 * a.d && Math.hypot(a.x - b.x, a.z - b.z) < 0.01 * a.d && Math.cos(a.yaw - b.yaw) > 0.9999 && a.pitch === b.pitch;
  await U.farm(); await V.room('g2'); await U.press('Plan', 1500); await V.pen('B30', 1800); let c = await above('B30 open in Plan'); U.ok(c.psel === 'B30', 'B30 is open'); await U.shot('pen');
  await U.press('3D', 1500); c = await cam(); U.ok(!c.plan && c.pitch < 70 && c.psel === 'B30', '3D with the pen open: ' + c.pitch); await U.press('Plan', 1500); await above('Plan again'); await U.key('Escape', 1500); await above('the pen closed'); await U.press('3D', 1500);
  await V.up(); await V.room('g3'); await U.press('Plan', 1500); await V.pen('A2', 1800); c = await above('a group pen open in Plan'); await U.shot('group'); await U.key('Escape', 1500); await U.press('3D', 1500);
  // turned by hand, moved and zoomed: Plan, 3D
  const hand = async (id, dx, dy) => { await V.up(); if (id) await V.room(id); await U.press('Fit to the screen', 1200); await P.mouse.move(700, 480); await P.mouse.down({ button: 'right' }); for (let i = 1; i <= 10; i++) { await P.mouse.move(700 + dx * i / 10, 480 + dy * i / 10); await U.wait(16); } await P.mouse.up({ button: 'right' }); await U.wait(700); const a = await cam(); await U.press('Plan', 1500); await above(id || 'farm'); await U.press('3D', 1500); const b = await cam(); U.ok(same(a, b), (id || 'the farm') + ' turned by hand by ' + dx + ', Plan, 3D: the same picture, ' + [a.d, b.d, a.x, b.x, a.z, b.z].map((v) => v.toFixed(1))); return a; };
  await hand('g2', 150, 0); await hand('q1', -260, 0); await hand('g3', 90, -60); await hand('', 200, 0);
  await V.room('g1'); await P.mouse.move(800, 500); await P.mouse.wheel(0, -300); await U.wait(900); const a = await cam(); await U.press('Plan', 1500); await U.press('3D', 1500); let b = await cam(); U.ok(same(a, b), 'zoomed in, Plan, 3D: the same picture ' + [a.d, b.d].map((v) => v.toFixed(1)));
  await U.press('Plan', 1500); await U.press('Hide chat', 1500); await U.press('3D', 1500); b = await cam(); U.ok(!b.plan && b.pitch < 70, 'the chat hidden on the way: ' + b.d.toFixed(1)); await U.shot('chat');
  U.ok(!U.errs.length, 'no errors');
});
