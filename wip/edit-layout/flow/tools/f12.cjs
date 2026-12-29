const fs=require('fs');let f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
const a=s.indexOf(`        const t = [];\n        if (m.left != null)`), b=s.indexOf(`    // a new lane, waiting for pens`);
if(a<0||b<0) throw new Error('mv block');
s=s.slice(0,a)+`        // the distance to each neighbour is read in the gap it measures, level with the middle of the lane
        const vm = L.s + Math.max(0, (L.end - L.s)) / 2;
        [[m.left, L.u0 - (m.left || 0) / 2], [m.right, L.u1 + (m.right || 0) / 2]].forEach((q) => {
          if (q[0] == null) return; const p = this.flScr(rm, q[1], vm);
          out.push(card('left:' + Math.round(p.x - 36) + 'px; top:' + Math.round(p.y - 16) + 'px; width:72px; height:32px; box-sizing:border-box; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:600; border-radius:12px; pointer-events:none; white-space:nowrap', q[0] + ' cm'));
        });
      }
    }
`+s.slice(b);
fs.writeFileSync(f,s);
