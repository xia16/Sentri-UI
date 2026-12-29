const fs=require('fs');let f=process.argv[2]+'/ActLayout3JS.dc.html';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`sl = F && F.sel && F.sel.lane === p.lane && (F.sel.run == null || F.sel.run === p.run);`,`sl = F && F.sel && F.sel.lane === p.lane && F.sel.run == null; // only a picked lane is tinted: a picked run is shown by the camera and the outline, so no half of it looks painted`);
fs.writeFileSync(f,s);
f=process.argv[2]+'/flow.deco.js';s=fs.readFileSync(f,'utf8');
rep(`const on = sel && sel.lane === b.lane && (sel.run == null || sel.run === b.run);`,`const on = sel && sel.lane === b.lane && sel.run == null;`);
fs.writeFileSync(f,s);
