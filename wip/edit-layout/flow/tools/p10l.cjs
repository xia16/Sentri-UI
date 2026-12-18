const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('ActLayout3JS.dc.html', [
  [`          // the rack hangs on the creep's wall past the box (a long box pushes it along; with no room left there it goes on the other wall)
          let sd = cr0.side === 'left' ? -1 : 1, ze = cr0.end === 'back' ? -1 : 1, d0 = 160;
          if (cr0.kind === 'box' && cr0.shape) { const bl = creepBoxDims(sp, creepAnchor(sp)).bl; d0 = Math.max(160, 3 + bl + 50); if (d0 > L - 45) { sd = -sd; d0 = 160; } }
          rk.rotation.y = -sd * PI / 2; rk.position.set(sd * (W / 2 - 3), 0, ze * (L / 2 - d0)); }`,
   `          // the rack hangs on the creep's wall past the box: a long or triangle box pushes it along (the piglets' bowl then steps past it),
          // and with no room left on that wall it goes on the other one
          let sd = cr0.side === 'left' ? -1 : 1, ze = cr0.end === 'back' ? -1 : 1, d0 = 160, own = false;
          if (cr0.kind === 'box' && cr0.shape) { const bl = creepBoxDims(sp, creepAnchor(sp)).bl; d0 = Math.max(160, 3 + bl + 50); own = true; if (d0 > L - 45) { sd = -sd; d0 = 160; own = false; } }
          rk.rotation.y = -sd * PI / 2; rk.position.set(sd * (W / 2 - 3), 0, ze * (L / 2 - d0));
          if (own) sideZ.push([sd < 0 ? 'left' : 'right', ze * (L / 2 - d0), 40]); }`],
  [`const z0 = bowlT.t.position.z, a0 = creepAnchor(sp), edge = (a0.front ? 1 : -1) * (L / 2 - 3 - a0.cl - 16);`,
   `const z0 = bowlT.t.position.z, a0 = creepAnchor(sp), cl0 = sp.creep && sp.creep.kind === 'box' && sp.creep.shape ? Math.max(a0.cl, creepBoxDims(sp, a0).bl) : a0.cl, edge = (a0.front ? 1 : -1) * (L / 2 - 3 - cl0 - 16);`]
]);
console.log('ok');
