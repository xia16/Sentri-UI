const fs=require('fs');const f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,60)); s=s.replace(a,()=>b); }
rep(`const hand = r.outline && r.outline.length, wallW = hand ? Math.max.apply(0, r.outline.map((p) => p[0])) : 1e9, wallL = this.flWall(g);`,
`const hand = true, wallW = (r.outline && r.outline.length) ? Math.max.apply(0, r.outline.map((p) => p[0])) : g.W, wallL = this.flWall(g);`);
fs.writeFileSync(f,s);
