const fs=require('fs');let f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`const ln = g.lanes[i], cols = g.lanes.filter((o) => !o.inline && o !== ln);
    const right = Math.min.apply(0, cols.filter((o) => o.x0 >= ln.x1).map((o) => o.x0).concat([g.W])) - ln.x1, left = ln.x0 - Math.max.apply(0, cols.filter((o) => o.x1 <= ln.x0).map((o) => o.x1).concat([0]));
    return right >= left ? ln.x1 + Math.max(40, Math.min(right, 200)) / 2 : ln.x0 - Math.max(40, Math.min(left, 200)) / 2;`,
`const ln = g.lanes[i], cols = g.lanes.filter((o) => !o.inline && o !== ln), rl = cols.filter((o) => o.x0 >= ln.x1), ll = cols.filter((o) => o.x1 <= ln.x0);
    // a corridor between two lanes beats the one against a wall (a wall's top edge would run under the handle)
    const right = Math.min.apply(0, rl.map((o) => o.x0).concat([g.W])) - ln.x1, left = ln.x0 - Math.max.apply(0, ll.map((o) => o.x1).concat([0]));
    const rs = right - (rl.length ? 0 : 70), ls = left - (ll.length ? 0 : 70);
    return rs >= ls ? ln.x1 + Math.max(40, Math.min(right, 200)) / 2 : ln.x0 - Math.max(40, Math.min(left, 200)) / 2;`);
fs.writeFileSync(f,s);
