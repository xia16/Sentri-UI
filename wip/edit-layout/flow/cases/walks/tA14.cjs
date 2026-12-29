// The middle of a path held over a room, or against its wall, does not lay the path through rooms; before and behind the rooms it goes where it is put
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA14', async (U) => {
  const P = U.page, H = require('../../tools/farmat.cjs')(U), door = (n) => U.peek((n) => { const f = window.__flow, d = f.pathDoors().find((q) => f.roomById(q.rid).name === n); return [d.door.x, d.door.z]; }, n);
  // how many metres of its middle line lie in a room
  const thru = (pts) => U.peek((pts) => { const F = window.__flow.flPartsAll(); let n = 0; pts.slice(1).forEach((b, i) => { const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), K = Math.ceil(l * 5); for (let k = 0; k < K; k++) { const x = a[0] + (b[0] - a[0]) * (k + 0.5) / K, z = a[1] + (b[1] - a[1]) * (k + 0.5) / K; if (F.some((f) => x > f.x0 + 0.05 && x < f.x1 - 0.05 && z > f.z0 + 0.05 && z < f.z1 - 0.05)) n += l / K; } }); return Math.round(n * 10) / 10; }, pts);
  const now = () => U.peek(() => { const f = window.__flow, D = f.pathDrag; return (D && D.pts ? D.pts.map((q) => [q.x, q.z]) : (f.pathDoc()[0] || { pts: [] }).pts.map((q) => [q[0] / 100, q[1] / 100])); });
  await U.farm(); await U.edit(); if (process.env.PLAN) await U.press('Plan', 1300); await H.draw([await door('Gestation 1'), await door('Nursery 2')]); const p0 = JSON.stringify(await now());
  for (const [n, x, z] of [['Farrowing Room 1', 67.5, -20], ['the Sick room', 50, -6], ['the gap between two rooms', 73.6, -20], ['a front wall', 67.5, 0.3], ['in front', 67.5, 9], ['behind', 67.5, -54]]) {
    const b = await U.locBox(U.A.locator('[data-pm]').first()), a = { x: b.x + b.width / 2, y: b.y + b.height / 2 }, t = await H.scr(x, z);
    await P.mouse.move(a.x, a.y, { steps: 3 }); await P.mouse.down(); await U.wait(200); let worst = 0; for (let i = 1; i <= 20; i++) { await P.mouse.move(a.x + (t.x - a.x) * i / 20, a.y + (t.y - a.y) * i / 20); await U.wait(30); if (i % 4 === 0) worst = Math.max(worst, await thru(await now())); } await U.wait(300); worst = Math.max(worst, await thru(await now())); await U.shot(n.replace(/ /g, '_') + '_held'); await P.mouse.up(); await U.wait(1200);
    const q = await now(), m = await thru(q); U.ok(worst === 0, n + ': held there it never runs through a room (' + worst + ' m)'); U.ok(m === 0, n + ': let go, it runs through none (' + m + ' m) ' + JSON.stringify(q)); if (n === 'in front' || n === 'behind') U.ok(JSON.stringify(q) !== p0, n + ': it goes there'); if (n !== 'the gap between two rooms') await U.shot(n.replace(/ /g, '_'));
    if (JSON.stringify(q) !== p0) await U.key('ControlOrMeta+z', 1000); U.ok(JSON.stringify(await now()) === p0, n + ': Undo'); if (!(await U.peek(() => window.__flow.pathSel))) await H.click(await H.scr(20, JSON.parse(p0)[1][1]), 800);
  }
});
