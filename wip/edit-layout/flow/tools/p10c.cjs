const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.drag3d.js', [
  [`    const E = this.flE, ed = this.FL.ed, T = this.T, tp = this.flEdGhT; d.gh3 = null;`, `    const E = this.flE, ed = this.FL.ed, T = this.T, tp = this.flEdGhT; d.gh3 = null; this.dirty = true;`]
]);
console.log('ok');
