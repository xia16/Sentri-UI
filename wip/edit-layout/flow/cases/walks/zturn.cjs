// Left over from round 41, class 2: a place that was turned stays turned while a card opens and closes, and through Select and Cancel; Devices leaves the lanes in sight. (round 42)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), E = process.env;
walk('zturn', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), cam = () => U.peek(() => { const c = window.__l3.cam; return [c.tx, c.tz, c.dist, 50 * Math.cos(c.yaw), 50 * Math.sin(c.yaw), 50 * c.pitch]; }), same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 0.6), yaw = (a, b) => Math.hypot(a[3] - b[3], a[4] - b[4]) < 1, w = (a) => a.map((x) => Math.round(x * 10) / 10).join(' ');
  const turn = async (d) => { if (!(await U.has('[data-a="vw:turnLeft"]'))) await U.press('More view', 400); await U.press('Turn ' + d, 1000); };
  const under = () => U.peek(() => { const f = window.__l3, p = document.querySelector('[data-zone="panel"]'), r = p && p.getBoundingClientRect(), o = document.querySelector('canvas').getBoundingClientRect(), rm = f.rooms.find((x) => x.id === f.ui().roomId), v = new f.T.Vector3(); return !r || !r.width ? 0 : rm.pens.filter((q) => { v.set(q.x, f.Y.YF, q.z).applyMatrix4(rm.g.matrixWorld).project(f.camera); const x = o.left + (v.x + 1) / 2 * f.W, y = o.top + (1 - v.y) / 2 * f.H; return x > r.left && x < r.right && y > r.top && y < r.bottom; }).length; });
  await U.farm(); await V.room('fr2'); await turn('left'); await turn('left'); const a = await cam();
  await V.pen('A12', 1500); let c = await cam(); U.ok(yaw(a, c), 'a pen opens and the room stays turned: ' + w(a) + ' / ' + w(c)); await U.shot('pen'); await U.key('Escape', 1600); c = await cam(); U.ok(same(a, c), 'closed, the same picture: ' + w(c));
  await U.press('Select', 1500); await U.shot('select'); await U.press('Cancel', 1500); c = await cam(); U.ok(same(a, c), 'Select and Cancel, the same picture: ' + w(c));
  await U.press('Fit to the screen', 1200); const b = await cam(); await U.press('Devices', 1500); let n = await under(); await U.shot('devices'); U.ok(n === 0, 'Devices covers no pen: ' + n); await U.press('Camera 1', 1500); n = await under(); U.ok(n === 0, 'nor does a camera: ' + n); await U.key('Escape', 900); await U.key('Escape', 1600); c = await cam(); U.ok(same(b, c), 'closed, the same picture: ' + w(b) + ' / ' + w(c));
  await V.up(); await turn('right'); const z = await cam(); await U.press('Pigs', 1500); c = await cam(); U.ok(yaw(z, c), 'Pigs over a turned farm'); await U.shot('farmpigs'); await U.press('Close', 1500); c = await cam(); U.ok(same(z, c), 'closed, the same picture: ' + w(z) + ' / ' + w(c));
  U.ok(!U.errs.length, 'no errors');
}, { vw: +E.VW || 1440, vh: +E.VH || 900 });
