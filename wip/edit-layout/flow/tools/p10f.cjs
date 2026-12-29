const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ed.js', [[`    return { parts: res.parts, w: res.w, l: res.l, dir: dir, x: side ? ac : m, z: side ? m : ac };`, `    return { parts: res.parts, w: res.w, l: res.l, dir: dir, j: j, side: side, x: side ? ac : m, z: side ? m : ac };`]]);
edit('flow.drag3d.js', [[`    if (d.snap && d.join) { d.gh3 = { x: d.join.x / 100, z: d.join.z / 100, y: 0.06, r: turn ? this.flEdWallRy(d.snap.at) - r0 : 0, snap: true, i: -1 }; return; }`,
  `    if (d.snap && d.join) {
      // across the wall the new stall stands where the row's model does (its open rear gates included); along it, at the row's end
      const jn = d.join, fit = E.b ? this.flEdFitOf(E.b, d.parts, jn.j) : null; let x = jn.x / 100, z = jn.z / 100;
      if (fit) { E.group.updateMatrixWorld(true); const c = E.group.worldToLocal(new T.Box3().setFromObject(fit).getCenter(new T.Vector3())); if (jn.side) x = c.x; else z = c.z; }
      d.gh3 = { x: x, z: z, y: 0.06, r: turn ? this.flEdWallRy(d.snap.at) - r0 : 0, snap: true, i: -1 }; return;
    }`]]);
console.log('ok');
