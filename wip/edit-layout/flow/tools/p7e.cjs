const fs = require('fs'); const N = process.argv[2];
let s = fs.readFileSync(N + '/flow.ui.js', 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, b); };
r(`        acc.push(q); dots.push(p);`, `        acc.push(q); dots.push(p); qs.push(q);`);
r(`      const acc = [], dots = [];`, `      const acc = [], dots = [], qs = [];`);
r(`      if (acc.length > g.lanes.length + 1 && !F.choice) out.push(card(`, `      // spots past the walls of an open room are framed too: the view takes them in once
      const past = qs.filter((q) => q[0] < 0 || q[1] > g.W || q[2] < 0 || q[3] > wallL), pk = past.length ? JSON.stringify(past.map((q) => q.map(Math.round))) : '';
      if (pk !== (F.addKey || '')) { F.addKey = pk; F.addQ = past.length ? past : null; if (past.length) this.reframe(500); }
      if (acc.length > g.lanes.length + 1 && !F.choice) out.push(card(`);
fs.writeFileSync(N + '/flow.ui.js', s);
let a = fs.readFileSync(N + '/ActLayout3JS.dc.html', 'utf8');
const k = `        (rm.DR || []).forEach((x) => { const q = this.wpos(rm, x.px + x.nx * (rm.gm.TW + 3.6), this.Y.YF, x.pz + x.nz * (rm.gm.TW + 3.6)); bx.expandByPoint(q); });
        return this.fitCam(bx,`;
if (a.indexOf(k) < 0) throw new Error('preset');
a = a.replace(k, `        (rm.DR || []).forEach((x) => { const q = this.wpos(rm, x.px + x.nx * (rm.gm.TW + 3.6), this.Y.YF, x.pz + x.nz * (rm.gm.TW + 3.6)); bx.expandByPoint(q); });
        // Add lane in a room that grows: the spots past its walls are in view too
        if (this.FL && this.FL.add && this.FL.addQ && this.flowOn(u)) this.FL.addQ.forEach((q) => [[q[0], q[2]], [q[1], q[2]], [q[0], q[3]], [q[1], q[3]]].forEach((p) => bx.expandByPoint(this.flPt(rm, p[0], p[1], 0))));
        return this.fitCam(bx,`);
fs.writeFileSync(N + '/ActLayout3JS.dc.html', a);
console.log('ok');
