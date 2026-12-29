// faults 13, 15: a drawn path that lies on a zone goes along when the zone is moved; a section is moved by its name, also where a path lies under the name
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_farm5_along', async (U) => { const H = require('../../tools/zones_lib.cjs')(U), snap = () => U.peek(() => window.__flow.hjson()), rd = (v) => Math.round(v * 10) / 10;
  await U.farm(); await U.edit(); await H.draw([[6, -42], [56, -42]]); await U.key('Escape', 500); await U.press('Fit to the screen', 900); await H.draw([[59.6, -48], [59.6, 1]]); await U.key('Escape', 500); await U.press('Fit to the screen', 900);
  const j = await snap(), P0 = await H.paths(), G0 = await H.box('Gestation 1');
  for (const [n, dx, dz] of [['east20', 20, -6], ['west8', -8, 0]]) {
    await H.pullTag('Production Zone 1', 'zone', dx, dz); await U.press('Fit to the screen', 900); await U.shot(n); const P = await H.paths(), G = await H.box('Gestation 1'), by = [G.x0 - G0.x0, G.z0 - G0.z0]; U.ok(Math.hypot(...by) > 5, n + ': the zone went ' + by.map(rd));
    P.forEach((p, i) => U.ok(p.pts.length === P0[i].pts.length && p.pts.every((q, k) => Math.hypot(q[0] - P0[i].pts[k][0] - by[0], q[1] - P0[i].pts[k][1] - by[1]) < 0.06), n + ': path ' + (i + 1) + ' went along as it was drawn: ' + JSON.stringify(p.pts))); for (const p of P) U.ok((await H.inside(p)) === 0, n + ': it runs through no room');
    await H.undo(); U.ok((await snap()) === j, 'one Undo puts zone and paths back'); await U.press('Fit to the screen', 900);
  }
  const t = (await U.tags('sec')).find((q) => q.text === 'Gestation'); await U.hover(t, 600); U.say(await H.text()); await H.pullTag('Gestation', 'sec', 0, 9, 'name'); const G = await H.box('Gestation 1'); U.ok(Math.abs(G.z0 - G0.z0 - 9) < 1.1, 'the section moved by its name, over a path: ' + rd(G.z0 - G0.z0) + ' m'); U.ok(JSON.stringify((await H.paths()).find((p) => p.id === P0[1].id).pts) === JSON.stringify(P0[1].pts), 'the path beside it stayed');
});
