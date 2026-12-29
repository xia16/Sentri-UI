const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('ActLayout3JS.dc.html', [[`if (cr0 && sp.kind === 'farrow' && !sp.crate) { const sd = cr0.side === 'left' ? -1 : 1, zz = (cr0.end === 'back' ? -1 : 1) * (L / 2 - 160); rk.rotation.y = -sd * PI / 2; rk.position.set(sd * (W / 2 - 3), 0, zz); }`,
  `if (cr0 && sp.kind === 'farrow' && !sp.crate) {
          // the rack hangs on the creep's wall past the box (a long box pushes it along; with no room left there it goes on the other wall)
          let sd = cr0.side === 'left' ? -1 : 1, ze = cr0.end === 'back' ? -1 : 1, d0 = 160;
          if (cr0.kind === 'box' && cr0.shape) { const bl = creepBoxDims(sp, creepAnchor(sp)).bl; d0 = Math.max(160, 3 + bl + 50); if (d0 > L - 45) { sd = -sd; d0 = 160; } }
          rk.rotation.y = -sd * PI / 2; rk.position.set(sd * (W / 2 - 3), 0, ze * (L / 2 - d0)); }`]]);
console.log('ok');
