const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ed.js', [
  [`    // a small part (a bowl, a nipple) is a 44 px target: the nearest one whose screen box, grown to 44 px, holds the tap
    const ed = this.FL.ed; let best = -1, bd = 1e9; E.group.updateMatrixWorld(true);`,
   `    const ed = this.FL.ed; let best = -1, bd = 1e9; E.group.updateMatrixWorld(true);
    // a bank of stalls or a crate is mostly floor between its bars: a press on the floor inside it picks it
    const pt = this.flEdPt(cx, cy), g = E.group.position;
    if (pt) ed.parts.forEach((p, i) => { if (best >= 0 || (p.kind !== 'stalls' && p.kind !== 'crate')) return; const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return;
      if (pt.x >= (b.min.x - g.x) * 100 && pt.x <= (b.max.x - g.x) * 100 && pt.z >= (b.min.z - g.z) * 100 && pt.z <= (b.max.z - g.z) * 100) best = i; });
    if (best >= 0) return best;
    // a small part (a bowl, a nipple) is a 44 px target: the nearest one whose screen box, grown to 44 px, holds the tap`]
]);
console.log('ok');
