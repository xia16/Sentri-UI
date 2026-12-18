const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ed.js', [
  [`    const out = [], kind = this.flEdKind(ed), cm = (v) => Math.round(v);`, `    const out = [], kind = this.flEdKind(ed), cm = (v) => Math.round(v); let barR = null;`],
  [`at = this.flEdBarAt(bp, wBar, 52, ed.sel), lx = at.x, ty = at.y;`, `at = this.flEdBarAt(bp, wBar, 52, ed.sel), lx = at.x, ty = at.y; barR = { x0: lx, x1: lx + wBar, y0: ty, y1: ty + 52 };`],
  // a message never covers the picked part's bar: where they would meet it shows just above the bar
  [`    if (ed.msg) out.push(card('left:' + Math.round((this.W - 376 - 320) / 2 + 130) + 'px; bottom:26px; width:320px; padding:10px 18px; font-size:14px; font-weight:500; text-align:center', esc(ed.msg)));`,
   `    if (ed.msg) { const mx = Math.round((this.W - 376 - 320) / 2 + 130), my = this.H - 26 - 44, hit = barR && barR.x0 < mx + 320 && barR.x1 > mx && barR.y0 < my + 44 && barR.y1 > my;
      out.push(card('left:' + mx + 'px; ' + (hit ? 'top:' + Math.round(Math.max(84, barR.y0 - 10 - 44)) + 'px' : 'bottom:26px') + '; width:320px; padding:10px 18px; font-size:14px; font-weight:500; text-align:center', esc(ed.msg))); }`],
  [`    side += lab('Size') + '<div style="background:#fff; border-radius:14px;`, `    side += lab('Pen size') + '<div style="background:#fff; border-radius:14px;`]
]);
console.log('ok');
