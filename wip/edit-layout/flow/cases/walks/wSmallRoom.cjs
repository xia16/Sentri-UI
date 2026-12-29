// 4a5: the first lane of a room narrower than 3.6 m, or shorter than 3.9 m, is shown inside the walls, and a pen type is still taken there, clicked or dragged
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wSmallRoom', async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U);
  const look = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(), s = f.flSize(r, g), l = g.lanes[0]; return { W: s.W, L: s.L, lane: l && [l.x0, l.x1, g.v0, g.v0 + l.len], pens: ((f.Dv().room[r.id] || {}).pens || []).length, out: (f.Dv().room[r.id] || {}).outside || 0 }; });
  const inside = async (t) => { const q = await look(); U.ok(q.lane && q.lane[0] >= 0 && q.lane[1] <= q.W + 1 && q.lane[3] <= q.L + 1 && !q.out, t + ' ' + JSON.stringify(q)); return q; };
  await U.farm(); await U.edit(); await U.press('Plan', 1800); await U.press('Add room', 1500); await U.drag(await H.pt(30, -52), await H.pt(33.4, -48.6), { ms: 2800, steps: 24, hold: 200 }); await U.press('Add the first lane of pens', 2500); await U.shot('1lane'); await inside('the first lane');
  await U.press('3D', 2200); await U.shot('2in3d'); await U.press('Gestation stall', 2500); await U.shot('3stalls'); const q = await inside('stalls, by a click'); U.ok(q.pens > 0, 'there are stalls'); await U.press('Undo', 1300); await inside('Undo');
  const at = await U.peek(() => { const f = window.__flow, g = f.flGeom(), l = g.lanes[0], p = f.flWallScr(...f.flFarm((l.x0 + l.x1) / 2, g.v0 + l.len / 2), 0), b = document.querySelector('[data-fl="pickt:gest"], [data-fl^="pickt:"]').getBoundingClientRect(); return { to: p, from: { x: b.x + b.width / 2, y: b.y + b.height / 2 } }; }), fr = await (await U.A.frameElement()).boundingBox(), k = fr.width / (await U.A.evaluate(() => innerWidth)), on = (p) => ({ x: fr.x + p.x * k, y: fr.y + p.y * k });
  await U.drag(on(at.from), on(at.to), { ms: 1500, steps: 20, hold: 200, rest: 500 }); await U.shot('4dragged'); const e = await inside('pens, dragged onto the lane'); U.ok(e.pens > 0, 'the drop was taken');
});
