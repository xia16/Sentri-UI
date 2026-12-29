// zF27: a zone with a room put down in front of Production Zone 1 (in the middle, to the left, to the right): the road that is drawn lies where the paths are laid to, inside the fence, and suggested paths end on it. 3D, Plan and Farm view. (One part at a time: zF27l and zF27r do the two others)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
(async () => { for (const part of (process.env.PART || 'mid').split(',')) await walk('zF27_' + part, async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit();
  // the road along the front, the drive and the fence as they are drawn, in the metres of the farm, and the road the paths know
  const see = async (w) => { await U.wait(700); const q = await U.peek(() => {
    const f = window.__flow, o = f.off, T = f.T, box = (m) => { const b = new T.Box3().setFromObject(m); return { x0: b.min.x - o.x, x1: b.max.x - o.x, z0: b.min.z - o.z, z1: b.max.z - o.z }; }, rs = f.lsRoot.children.filter((m) => m.material === f.lm.road).map(box), w = f.lsRoot.children.find((m) => m.material === f.lm.wire);
    const along = rs.find((b) => b.z1 - b.z0 < 6), drive = rs.find((b) => b.z1 - b.z0 > 100); w.geometry.computeBoundingBox(); const g = w.geometry.boundingBox, F = { x0: g.min.x - o.x, x1: g.max.x - o.x, z0: g.min.z - o.z, z1: g.max.z - o.z };
    const sug = f.pathDoc().map((p) => p.pts.map((v) => [v[0] / 100, v[1] / 100])); return { along: along, drive: drive, fence: F, road: f.pathRoad(), sug: sug };
  });
    const R = q.road, near = (a, b) => Math.abs(a - b) < 1.2; U.say(w, q.along, q.road, 'fence', q.fence); U.ok(near(q.along.x0, R.x0) && near(q.along.x1, R.x1) && near(q.along.z0, R.z), w + ': the road along the front is drawn where the paths are laid to');
    U.ok(near(q.drive.x0, R.dx0) && near(q.drive.x1, R.dx1), w + ': the drive too'); U.ok(q.along.x0 > q.fence.x0 && q.along.x1 < q.fence.x1, w + ': the road stays inside the fence'); U.ok(q.drive.x0 >= q.along.x0 - 0.1 && q.drive.x1 <= q.along.x1 + 0.1, w + ': the drive meets the road'); await U.shot(w.replace(/\W+/g, '_')); return q; };
  await see('as it was'); const s = await H.st(), z = H.by(s, 'Production Zone 1', 'zones').b, x = { mid: (z[0] + z[2]) / 2 - 15, left: z[0] + 2, right: z[2] - 34 }[part];
  await U.press('Plan', 1500); await U.press('Zoom out', 900); await U.press('Zoom out', 900); await U.press('Add zone', 1200); await U.drag(await H.pt(x, z[3] + 14), await H.pt(x + 32, z[3] + 40), { ms: 2000 }); await U.key('Enter', 700); await U.press('3D', 1800); await see('empty zone');
  await U.press('Add the first room', 2500); await U.key('Enter', 900); await U.press('Add the first lane of pens', 1500); await U.tap('[data-fl="pickt:gest"]', 1500); await U.type('50'); await U.key('Enter', 1500);
  await H.farm(); await see('a room in it'); await U.press('Plan', 1800); await U.press('Fit to the screen', 1500); await see('Plan');
  await U.press('Add path', 1200); await U.press('Suggest paths', 2500); const q = await see('paths'); await U.key('Escape', 600);
  const D = await U.peek(() => { const f = window.__flow, R = f.pathRoad(); return f.pathDoc().map((p) => { const e = [p.pts[0], p.pts[p.pts.length - 1]].map((v) => [v[0] / 100, v[1] / 100]); return e.some((v) => v[0] > R.x0 - 0.1 && v[0] < R.x1 + 0.1 && Math.abs(v[1] - R.z) < 3.5) ? 1 : 0; }).reduce((a, b) => a + b, 0); }); U.ok(D > 0, 'paths that end on the road: ' + D);
  await U.key('Meta+z', 1500); await U.key('Meta+z', 1500); await see('undone'); await U.key('Meta+Shift+z', 1500); await U.key('Meta+Shift+z', 1500); await see('and again');
  await U.press('3D', 2000); await U.press('Done', 3500); await see('Farm view');
}); })();
