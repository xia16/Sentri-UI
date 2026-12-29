// usage: node patch.cjs <file> <patchfile.js>  (patchfile exports array of [old,new])
const fs=require('fs');const f=process.argv[2];let s=fs.readFileSync(f,'utf8');
const P=require(require('path').resolve(process.argv[3]));
for(const [a,b] of P){const i=s.indexOf(a);if(i<0){console.error('NOT FOUND:',a.slice(0,80));process.exit(1);}if(s.indexOf(a,i+1)>=0){console.error('AMBIGUOUS:',a.slice(0,80));process.exit(1);}s=s.slice(0,i)+b+s.slice(i+a.length);}
fs.writeFileSync(f,s);console.log('patched',P.length);
