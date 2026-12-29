// round 38, B8: a copy of a free row in a full pen stands behind the first with a way between them; the pen grows by that much and says so
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('tB8', async (U) => { const box = async (n) => { const d = (await H.drawn(U)).filter((p) => p.k === 'stalls').map((p) => p.box); const e = await H.ed(U); U.say(n, e.w, e.l, e.msg, d); await U.shot(n); return { e, d }; };
  await H.open(U); await H.add(U, 'stalls', 0, 0); const a = await box('one'); await U.press('Duplicate', 1200); let b = await box('two'); const gap = Math.max(b.d[0][0] - b.d[1][2], b.d[1][0] - b.d[0][2], b.d[0][1] - b.d[1][3], b.d[1][1] - b.d[0][3]), out = b.d.filter((q) => q[1] < -b.e.l / 2 - 4 || q[3] > b.e.l / 2 + 4);
  U.ok(gap >= 60 && gap <= 110, 'way between the two: ' + gap + ' cm'); U.ok(b.e.l + b.e.w <= a.e.l + a.e.w + 320, 'the pen grew by the row and the way: ' + [a.e.w, a.e.l] + ' to ' + [b.e.w, b.e.l]); U.ok(/larger|grew|now/i.test(b.e.msg || ''), 'and it says so: ' + b.e.msg); U.ok(!out.length, 'both in the pen');
  await U.press('Duplicate', 1200); b = await box('three'); U.ok(b.d.length === 3, 'a third one'); for (let i = 0; i < 2; i++) await U.key('Meta+z', 800); b = await box('undone'); U.ok(b.e.w === a.e.w && b.e.l === a.e.l && b.d.length === 1, 'Undo goes back');
});
