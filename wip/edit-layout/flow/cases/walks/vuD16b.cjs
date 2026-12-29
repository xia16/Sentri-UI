// D16, as it was found: Gestation 3 is turned once in Edit layout; its only lane keeps its letter in Farm view, in 3D, in Plan, in Select, without the chat, in a smaller window; and the letter can be clicked.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD16b', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), R = process.env.R || 'g3', want = R === 'g3' ? 'A' : 'A B C D';
  const look = async (what) => { const q = await U.peek((rid) => { const f = window.__l3, box = (L) => (L.kind === 'flag' ? [L.sx - L.w / 2, L.sy - L.h - 7, L.sx + L.w / 2, L.sy - 7] : [L.sx - L.w / 2, L.sy - L.h / 2, L.sx + L.w / 2, L.sy + L.h / 2]), all = [...f.labels.values()].filter((L) => L.vis && L.shown && L.roomId === rid), fl = all.filter((L) => L.kind === 'flag').map(box), ls = all.filter((L) => L.kind === 'lane'), hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; return { l: ls.map((L) => L.text).sort().join(' '), bad: ls.filter((L) => fl.some((b) => hit(box(L), b))).map((L) => L.text).join() }; }, R); U.ok(q.l === want && !q.bad, what + ': ' + q.l + (q.bad ? ', under a sign: ' + q.bad : '')); };
  await U.farm(); await V.room(R); await U.edit(); await U.tap('[data-fl="rsz:open"]', 1200); await U.tap('[data-fl^="rmturn:"]', 1600); await U.press('Done', 3000); await look('turned'); await U.shot('1');
  await U.press('Select', 1500); await look('Select'); await U.shot('2_select'); await U.tag('A', 'lane', 1000); const n = await U.peek(() => (window.__l3.ui().psel || []).length); U.ok(n > 2, 'the letter picks its pens: ' + n); await U.press('Cancel', 900).catch(() => 0); await U.press('Clear', 500).catch(() => 0);
  await U.press('Plan', 1500); await look('Plan'); await U.press('3D', 1500); await U.press('Fit to the screen', 1300); await look('Fit'); await U.page.setViewportSize({ width: 1280, height: 720 }); await U.wait(1500); await U.press('Fit to the screen', 1300); await look('1280 x 720'); await U.shot('3_small');
  await U.press('Up one level', 1500); await V.room(R); await look('gone and back');
});
