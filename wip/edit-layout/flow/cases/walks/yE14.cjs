// E14: a room is turned half round: the drawn path keeps its leg in front of the room that was not touched, and is as it was drawn when the room is turned back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE14', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const far = 7, D = async () => U.peek(() => window.__flow.pathDoorSpots().filter((d) => ['g1', 'g2'].includes(d.rid) && d.main).map((d) => [d.sx, d.sz])), J = async () => JSON.stringify((await H.paths()).map((p) => p.pts));
  await U.farm(); await U.edit(); await U.press('Plan', 1500); const d0 = await D();
  await H.draw([d0[0], [d0[0][0], far], [d0[1][0], far], d0[1]]); await U.key('Escape', 900); await H.home(); const p0 = await J(); await U.shot('1drawn'); U.say(p0);
  const turn = async () => { await U.tag('Gestation 2', 'room', 1800); await U.press('Room details', 900); await U.press('Turn the room', 1300); await H.home(); };
  await turn(); const p1 = (await H.paths())[0], d1 = await D(); await U.shot('2turned'); U.say(JSON.stringify(p1.pts));
  const len = (P) => P.slice(1).reduce((n, q, i) => n + (Math.abs(q[1] - far) < 0.3 && Math.abs(P[i][1] - far) < 0.3 ? Math.abs(q[0] - P[i][0]) : 0), 0);
  U.ok(len(p1.pts) > 5, 'the leg at 7 m is still there: ' + len(p1.pts).toFixed(1) + ' m'); U.ok((await H.inside(p1)) === 0, 'it runs through no room');
  const e = p1.pts[p1.pts.length - 1]; U.ok(Math.hypot(e[0] - d1[1][0], e[1] - d1[1][1]) < 1, 'its end is on the door where that is now ' + JSON.stringify([e, d1]));
  await turn(); await U.shot('3back'); U.ok((await J()) === p0, 'turned back: as it was drawn ' + (await J()));
  await U.key('Meta+z', 1300); await U.key('Meta+z', 1300); U.ok((await J()) === p0, 'undone twice: as it was drawn');
});
