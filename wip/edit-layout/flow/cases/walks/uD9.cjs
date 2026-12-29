// uD9.cjs (D9): the drinkers of a pen that its stalls fill are drawn and can be picked
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uD9', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.tag('A', 'lane', 1200); await U.press('Add pens', 1200); await U.tap('[data-fl="np:open"]', 1500); await U.press('Group pen with stalls', 1500);
  await U.press('Exact sizes', 700); await P.set(U, 'edl', '4'); await P.set(U, 'edw', '2.4'); await U.shot('small');
  const n = await U.peek(() => { const f = window.__flow, ed = f.FL.ed, i = ed.parts.findIndex((p) => p.kind === 'drinker'), q = f.flE.b.fits['p' + i]; if (!q) return 0; const b = new f.T.Box3().setFromObject(q); return b.isEmpty() ? 0 : +(b.max.z - b.min.z).toFixed(2); });
  U.ok(n > 0, 'the drinkers are drawn, over ' + n + ' m');
});
