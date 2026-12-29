// the pen editor: Esc while a ring of the pen is held puts the pen back and leaves the editor open; without Esc the ring makes it wider, in one step
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g34e', async (U) => {
  const K = require('../hold_hand.cjs')(U); await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 1900); await U.press('Add lane', 1100); await U.tap('[data-fl^="spot:"]', 1300); await U.tap('[data-fl="np:open"]', 1600); await U.press('Group pen', 1600);
  const st = () => U.peek(() => { const e = window.__flow.FL.ed; return e ? JSON.stringify([e.w, e.l, e.parts, e.hist.length, e.sel]) : 'closed'; }), ring = async (k) => (await K.all('[data-edpull]', 'data-edpull')).find((q) => q.k === k), s0 = await st();
  for (const [k, by] of [['pen:r', [60, 14]], ['pen:b', [30, -50]]]) { const d = await ring(k), mid = await K.hold(d, { x: d.x + by[0], y: d.y + by[1] }, { esc: true, shot: k.slice(4), at: st }); U.ok(mid !== s0, k + ' changes the pen while it is held'); U.ok((await st()) === s0, 'Esc: the pen is as it was, with nothing to undo'); await U.shot(k.slice(4) + '_up'); }
  const d = await ring('pen:r'); await K.hold(d, { x: d.x + 60, y: d.y + 14 }); const n = JSON.parse(await st()), o = JSON.parse(s0); U.ok(n[0] > o[0] && n[3] === o[3] + 1, 'without Esc it is wider: ' + o[0] + ' > ' + n[0]); await U.key('Meta+z', 700); U.ok(JSON.parse(await st())[0] === o[0], 'and one undo brings it back'); U.ok(!U.errs.length, 'no page error');
});
