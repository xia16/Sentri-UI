const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('ActLayout3JS.dc.html', [[`        flat(1.6, M.pad, 0);
        box(g, 3, bh, bl, M.pvc`, `        flat(1.6, M.pad, 0, -2.5);
        box(g, 3, bh, bl, M.pvc`]]);
edit('flow.ed.js', [[`'" style="pointer-events:auto; height:44px; padding:0 14px 0 10px; display:inline-flex; align-items:center; gap:8px; border-radius:22px;`, `'" style="pointer-events:auto; height:44px; padding:0 12px 0 9px; display:inline-flex; align-items:center; gap:6px; border-radius:22px;`],
  [`side += lab('Creep box') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + kc + '</div>';`, `side += lab('Creep box') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:6px">' + kc + '</div>';`]]);
console.log('ok');
