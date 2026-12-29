const fs=require('fs');let f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
// helper before flGapStart
rep(`  flGapStart(ev, el) {`,`  // the gap handle stands in the free corridor beside its lane (the wider side), level with the moving edge of the gap
  flPillU(g, i) {
    const ln = g.lanes[i], cols = g.lanes.filter((o) => !o.inline && o !== ln);
    const right = Math.min.apply(0, cols.filter((o) => o.x0 >= ln.x1).map((o) => o.x0).concat([g.W])) - ln.x1, left = ln.x0 - Math.max.apply(0, cols.filter((o) => o.x1 <= ln.x0).map((o) => o.x1).concat([0]));
    return right >= left ? ln.x1 + Math.max(40, Math.min(right, 200)) / 2 : ln.x0 - Math.max(40, Math.min(left, 200)) / 2;
  },
  flPillV(edge, gap) { return edge - Math.min(gap / 2, 60); },
  flGapStart(ev, el) {`);
rep(`const ref = cont ? L.end : ru.v0, sc = this.flScale(rm, L.um, ref), nn = Math.hypot(sc.vx, sc.vy) || 1, dir = { x: sc.vx / nn, y: sc.vy / nn };
    const gap0 = cont ? L.cont.gap : (ru.gap != null ? ru.gap : 0), x0 = ev.clientX, y0 = ev.clientY;`,
`const gap0 = cont ? L.cont.gap : (ru.gap != null ? ru.gap : 0), x0 = ev.clientX, y0 = ev.clientY;
    // the handle stays under the pointer: the gap edge is found on the floor from where the pointer is
    const uP = this.flPillU(g, lane), edge0 = cont ? L.end + gap0 : ru.v0, a0 = this.flPillV(edge0, gap0), bb = this.flEl.getBoundingClientRect();
    const A = (v) => this.flScr(rm, uP, v), p0 = A(a0), off = { x: x0 - bb.left - p0.x, y: y0 - bb.top - p0.y };
    const solve = (cx, cy) => { let v = a0; const tx = cx - bb.left - off.x, ty = cy - bb.top - off.y; for (let k = 0; k < 5; k++) { const p = A(v), q = A(v + 100), dx = q.x - p.x, dy = q.y - p.y, n2 = dx * dx + dy * dy || 1; v += ((tx - p.x) * dx + (ty - p.y) * dy) / n2 * 100; } return v - a0; };`);
rep(`const px = (e.clientX - x0) * dir.x + (e.clientY - y0) * dir.y;
      if (!moved && Math.abs(px) < 4 && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      moved = true;
      const cm = Math.max(0, Math.round((gap0 + px) / 10) * 10);`,`if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      moved = true;
      const cm = Math.max(0, Math.round((gap0 + solve(e.clientX, e.clientY)) / 10) * 10);`);
rep(`this.flScr(rm, L.u1 + 90, ru.v0 - (ru.gap || 0) / 2)));`,`this.flScr(rm, this.flPillU(g, i), this.flPillV(ru.v0, ru.gap || 0))));`);
rep(`this.flScr(rm, L.u1 + 90, L.end + L.cont.gap / 2)));`,`this.flScr(rm, this.flPillU(g, i), this.flPillV(L.end + L.cont.gap, L.cont.gap))));`);
fs.writeFileSync(f,s);
