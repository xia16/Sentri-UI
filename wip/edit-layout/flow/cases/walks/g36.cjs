// fault 36: a lane of a room that was turned half round, or three quarters, is made deeper with its ring: the ring stays under the hand, slowly pulled 45 px, in 3D and in Plan, and one Undo puts all back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require('../../tools/lanes_lib.cjs');
walk('g36', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 1600); const m = U.page.mouse, dp = (s) => s.lanes[1].runs[0][2], turn = async (n) => { await U.tap('[data-fl="rsz:open"]', 800); for (let i = 0; i < n; i++) await U.tap('[data-fl^="rmturn:"]', 1300); await U.key('Escape', 600); };
  const pull = async (name) => {
    await U.tag('B', 'lane', 1200); const s0 = await K.st(U), g = (await K.grips(U)).find((q) => q.k === 'deep'), a = await U.pt(0, 0), b = await U.pt(100, 0), px = Math.hypot(b.x - a.x, b.y - a.y), ux = (a.x - b.x) / px, uy = (a.y - b.y) / px; let off = 0;
    await m.move(g.x, g.y); await U.wait(150); await m.down(); for (let p = 5; p <= 45; p += 5) { await m.move(g.x + ux * p, g.y + uy * p); await U.wait(120); const q = (await K.grips(U)).find((x) => x.k === 'deep'); off = Math.max(off, q ? Math.hypot(q.x - g.x - ux * p, q.y - g.y - uy * p) : 999); }
    await U.shot(name); await m.up(); await U.wait(1100); const s1 = await K.st(U), want = 45 / px * 100, got = dp(s1) - dp(s0); U.ok(off < 12, name + ': the ring stays under the hand: ' + Math.round(off) + ' px off at most'); U.ok(Math.abs(got - want) < 25, name + ': deeper by what the hand moved: ' + Math.round(want) + ' cm, got ' + got); await U.shot(name + '_after');
    await U.tap('[data-fl="undo"]', 1200); const s2 = await K.st(U); U.ok(dp(s2) === dp(s0) && s2.W === s0.W, name + ': one Undo puts it back'); await U.key('Escape', 600);
  };
  await turn(2); await pull('half'); await turn(1); await pull('three_quarters'); await U.press('Plan', 1300); await pull('plan');
});
