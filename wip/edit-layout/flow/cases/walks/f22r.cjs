// a lane gets another letter in Edit layout: in Farm view the same pigs stand in it, the room and the lane's card count as many as before
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f22r', async (U) => {
  const pigs = () => U.peek(() => { const f = window.__l3 || window.__flow, c = f.IP && f.IP.cell.g3, R = f.IP && f.IP.room.g3; return c ? { n: Object.keys(c).filter((k) => c[k] && c[k].kind).reduce((a, k) => a + (c[k].n || 1), 0), ks: Object.keys(c).filter((k) => k !== 'note').join(' '), d: R.detail } : null; });
  await U.farm(); const p0 = await pigs(); U.say(p0); await U.edit(); await U.tag('Gestation 3', 'room', 1600); await U.tag('A', 'lane', 1000); await U.tap('[data-fl-in="name"]', 300); await U.key('Meta+a', 80); await U.type('N'); await U.key('Enter', 800); await U.shot('named');
  await U.press('Done', 1800); const p1 = await pigs(); U.say(p1); await U.shot('view'); U.ok(p1 && p0.n === p1.n && /^N1( N\d)*$/.test(p1.ks), 'the ' + p0.n + ' sows of lane A are in lane N: ' + p1.n); U.ok(p0.d === p1.d, 'the room says the same: ' + p1.d);
});
