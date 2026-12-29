// A wide path that lies half on the ground of a zone is drawn whole: nothing of it is under that ground, in 3D and in Plan
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA15', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), door = (n) => U.peek((n) => { const f = window.__flow, d = f.pathDoors().find((q) => f.roomById(q.rid).name === n); return [d.door.x, d.door.z]; }, n);
  // each piece of the path against the ground under its width: how many places lie lower than the ground
  const low = () => U.peek(() => { const f = window.__flow, p = f.pathDoc()[0], pts = f.pathPts(p), w = f.pathWm(p), G = f.pathPieces(pts, w, [], []); let n = 0, all = 0; G.legs.filter((l) => Math.abs(l.dy) < 0.001).forEach((l) => { for (let i = 0; i < 20; i++) [-0.45, -0.25, 0, 0.25, 0.45].forEach((k) => { const s = (i / 19 - 0.5) * l.len * 0.98, c = Math.cos(l.ry), d = -Math.sin(l.ry), x = l.x + c * s - d * k * w, z = l.z + d * s + c * k * w; all++; if (f.pathY(x, z) > l.y + 0.001) n++; }); }); return [n, all]; });
  const crop = async (n) => { for (const [k, x] of [['L', 14.8], ['R', 131.6]]) { const q = await H.scr(x, 1); await U.page.screenshot({ path: process.env.OUT + '/' + n + k + '.png', clip: { x: Math.max(0, q.x - 170), y: Math.max(0, q.y - 130), width: 340, height: 260 } }); } };
  await U.farm(); await U.edit(); await H.draw([await door('Gestation 1'), await door('Nursery 2')]); await U.press('Exact sizes', 700);
  const wide = async (v) => { await U.tap('[data-pa-in="w"]', 300); await U.key('ControlOrMeta+a', 100); await U.type(v); await U.key('Enter', 1200); };
  for (const v of ['1.2', '3', '5', '10']) { await wide(v); const q = await low(); U.ok(q[0] === 0 && q[1] > 100, v + ' m wide: ' + q[0] + ' of ' + q[1] + ' places lie under the ground'); await U.shot('w' + v); await crop('w' + v); }
  await U.press('Plan', 1500); await crop('plan'); await U.key('Escape', 900); await U.hover({ x: 700, y: 250 }, 500); await U.shot('plan10'); await U.press('3D', 1400); await U.shot('free10');
});
