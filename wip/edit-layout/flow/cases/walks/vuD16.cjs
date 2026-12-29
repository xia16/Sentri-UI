// D16: every lane shows its letter in Farm view, whichever way the room or the view is turned, also when a warning sign of the first pens would stand on it.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD16', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), want = { g2: 'A B C D', g3: 'A', fr2: 'A B', n1: 'A B', sick: 'A B C' };
  const look = async (rid, what, shot) => { const q = await U.peek((rid) => { const f = window.__l3, box = (L) => (L.kind === 'flag' ? [L.sx - L.w / 2, L.sy - L.h - 7, L.sx + L.w / 2, L.sy - 7] : [L.sx - L.w / 2, L.sy - L.h / 2, L.sx + L.w / 2, L.sy + L.h / 2]), all = [...f.labels.values()].filter((L) => L.vis && L.shown && L.roomId === rid), fl = all.filter((L) => L.kind === 'flag').map(box), ls = all.filter((L) => L.kind === 'lane'), hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; return { l: ls.map((L) => L.text).sort().join(' '), bad: ls.filter((L) => fl.some((b) => hit(box(L), b))).map((L) => L.text) }; }, rid); U.ok(q.l === want[rid] && !q.bad.length, rid + ' ' + what + ': ' + q.l + (q.bad.length ? ', under a sign: ' + q.bad.join() : '')); if (shot) await U.shot(rid + '_' + shot); };
  await U.farm();
  for (const rid of (process.env.R || 'g2,g3').split(',')) { await V.up(); await V.room(rid); await look(rid, 'as it is'); for (let k = 1; k <= 3; k++) { await U.press('More view', 500); await U.press('Turn left', 1500); await U.key('Escape', 500); if ((await V.view()) !== 'room') await V.room(rid); await look(rid, 'turned ' + k, 'turn' + k); } await U.press('Plan', 1500); await look(rid, 'Plan', 'plan'); await U.press('3D', 1500); await U.press('More view', 500); await U.press('Turn left', 1300); await U.key('Escape', 500); }
});
