// node rep.cjs file startMarker endMarker newTextFile  : replaces [start, end) with the file's text
const fs=require('fs');const [f,a,b,nf]=process.argv.slice(2);let s=fs.readFileSync(f,'utf8');
const i=s.indexOf(a);if(i<0){console.error('start not found');process.exit(1)}const j=s.indexOf(b,i);if(j<0){console.error('end not found');process.exit(1)}
s=s.slice(0,i)+fs.readFileSync(nf,'utf8')+s.slice(j);fs.writeFileSync(f,s);console.log('replaced',j-i,'chars');
