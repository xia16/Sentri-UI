const fs=require('fs');let f=process.argv[2]+'/ActLayout3JS.dc.html';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`(fo.type === 'trough' || fo.type === 'liquid')) fo.cap = 110;`,`(fo.type === 'trough' || fo.type === 'liquid')) fo.cap = base.kind === 'farrow' ? 80 : 110;`);
fs.writeFileSync(f,s);
f=process.argv[2]+'/flow.ed.js';s=fs.readFileSync(f,'utf8');
rep(`const half = kind === 'feeder' ? 55 :`,`const half = kind === 'feeder' ? (this.flEdKind(ed) === 'farrow' ? 40 : 55) :`);
fs.writeFileSync(f,s);
