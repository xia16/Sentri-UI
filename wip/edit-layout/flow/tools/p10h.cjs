const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ed.js', [[`rn = 'Remove ' + (p0.kind === 'box' ? 'box' : p0.kind);`, `rn = 'Remove ' + (p0.kind === 'box' ? 'box' : p0.kind === 'stalls' && (p0.n || 1) === 1 ? 'stall' : p0.kind);`]]);
console.log('ok');
