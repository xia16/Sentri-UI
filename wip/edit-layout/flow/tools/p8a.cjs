const fs = require('fs'); const N = process.argv[2];
let s = fs.readFileSync(N + '/flow.ui.js', 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, b); };
// the first count is what fits as the room stands; an open room only grows when the farmer asks for more
r(`    const open = this.E.roomOpen(r), raw = open ? 100 : Math.floor(this.flFit(g, tg.lane, joinAt ? L.end : at0) / pw), fit = Math.max(1, raw);`,
  `    const open = this.E.roomOpen(r), raw = Math.floor(this.flFit(g, tg.lane, joinAt ? L.end : at0) / pw), fit = Math.max(1, raw);`);
fs.writeFileSync(N + '/flow.ui.js', s);
let e = fs.readFileSync(N + '/flow.ed.js', 'utf8');
const k = `    const sg = (wall === 'front' || wall === 'left') ? -1 : 1;`;
if (e.indexOf(k) < 0) throw new Error('sg');
// every wall counts its places the same way as the 3D model: across from -x, along from -z (the kit's own turn of the front and left walls cancels its flip)
e = e.replace(k, `    const sg = 1; // every wall counts its places the way the 3D model draws them: from -x across, from -z along`);
fs.writeFileSync(N + '/flow.ed.js', e);
console.log('ok');
