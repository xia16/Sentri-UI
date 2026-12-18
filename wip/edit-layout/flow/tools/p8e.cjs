const fs = require('fs'); const N = process.argv[2];
let s = fs.readFileSync(N + '/flow.ed.js', 'utf8');
const a = `      while (o && o !== E.pen) { if (o.userData && o.userData.fid) { const k = this.flEdIdxOfFid(o.userData.fid); if (k >= 0) return k; } o = o.parent; }
    }
    return -1;
  },`;
if (s.indexOf(a) < 0) throw new Error('miss');
s = s.replace(a, `      while (o && o !== E.pen) { if (o.userData && o.userData.fid) { const k = this.flEdIdxOfFid(o.userData.fid); if (k >= 0) return k; } o = o.parent; }
    }
    // a small part (a bowl, a nipple) is a 44 px target: the nearest one whose screen box, grown to 44 px, holds the tap
    const ed = this.FL.ed; let best = -1, bd = 1e9; E.group.updateMatrixWorld(true);
    ed.parts.forEach((p, i) => { const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; const q = this.flEdScrBox(b), mx = (q.x0 + q.x1) / 2, my = (q.y0 + q.y1) / 2, hw = Math.max(22, (q.x1 - q.x0) / 2), hh = Math.max(22, (q.y1 - q.y0) / 2);
      if (q.x1 - q.x0 > 60 && q.y1 - q.y0 > 60) return; // big parts are hit by their mesh
      if (Math.abs(cx - mx) <= hw && Math.abs(cy - my) <= hh) { const dd = Math.hypot(cx - mx, cy - my); if (dd < bd) { bd = dd; best = i; } } });
    return best;
  },`);
fs.writeFileSync(N + '/flow.ed.js', s); console.log('ok');
