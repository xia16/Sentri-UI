const fs = require('fs'); const N = process.argv[2];
let s = fs.readFileSync(N + '/ActLayout3JS.dc.html', 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 90)); s = s.replace(a, b); };
// posts only at the ends of each side, on small feet (was four tall posts a side)
r(`        (c.swing ? [-half, half] : [-half, -35, 35, half]).forEach((z) => cyl(pv, 2.2, H, M.galv, 0, 0, z));`,
  `        [-half, half].forEach((z) => { cyl(pv, 2.4, H, M.galv, 0, 0, z); box(pv, 9, 1.2, 9, M.galv, 0, 0, z); });`);
// the side: a bottom rail at 43 cm with finger bars below it that splay out to the piglets' side, a middle rail and a top rail;
// nothing near the floor, so the piglets can get under to the udder (was four straight rails from 10 cm and thin uprights)
r(`        [10, 28, H * 0.58, H - 3].forEach((y) => tube(gp, [0, y, -half + 2], [0, y, half - 2], y < 30 ? 2.2 : 1.8, M.galv));
        [-70, 0, 70].forEach((z) => cyl(gp, 1, H - 3, M.galv, 0, 0, z)); if (c.swing) [-35, 35, half].forEach((z) => cyl(gp, 2, H, M.galv, 0, 0, z));`,
  `        const yLow = Math.round(H * 0.43);
        [yLow, Math.round(H * 0.64), H - 3].forEach((y, k) => tube(gp, [0, y, -half + 2], [0, y, half - 2], k ? 1.8 : 2.1, M.galv));
        const fg0 = G('finger' + R(yLow), () => new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, yLow, 0), new T.Vector3(0, yLow * 0.47, 0), new T.Vector3(12, yLow * 0.37, 0)), 8, 1.1, 6, false)), fps = [];
        for (let z = -half + 18; z <= half - 26; z += 15) fps.push({ x: 0, y: 0, z: z, ry: s > 0 ? 0 : PI });
        inst(gp, fg0, M.galv, fps);
        if (c.swing) cyl(gp, 2, H, M.galv, 0, 0, half);`);
// the head gate: a rail over the feeder and three uprights (was ten bars, a cell front)
r(`      tube(g, [-cwid, H - 3, half], [cwid, H - 3, half], 1.8, M.galv); tube(g, [-cwid, H * 0.58, half], [cwid, H * 0.58, half], 1.8, M.galv);
      bars(g, -cwid, cwid, H * 0.58, H - 3, half, 10, M.galv, 0.9);
      tube(g, [-cwid, H - 3, -half], [cwid, H - 3, -half], 1.8, M.galv); tube(g, [-cwid, 78, -half], [cwid, 78, -half], 1.8, M.galv);`,
  `      tube(g, [-cwid, H - 3, half], [cwid, H - 3, half], 1.8, M.galv); tube(g, [-cwid, Math.round(H * 0.45), half], [cwid, Math.round(H * 0.45), half], 1.8, M.galv);
      bars(g, -cwid, cwid, Math.round(H * 0.45), H - 3, half, 15, M.galv, 1.2);
      // the rear gate: rump rails from low down to the top, and its latch
      [Math.round(H * 0.25), Math.round(H * 0.5), Math.round(H * 0.75), H - 3].forEach((y) => tube(g, [-cwid, y, -half], [cwid, y, -half], 1.8, M.galv));
      box(g, 7, 9, 3, M.dark, cwid - 7, Math.round(H * 0.6), -half - 2.5);`);
fs.writeFileSync(N + '/ActLayout3JS.dc.html', s); console.log('ok');
