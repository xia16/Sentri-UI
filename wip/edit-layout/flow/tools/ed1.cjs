// usage: node ed1.cjs file <<< JSON [[old,new,(count)]]  -- exact replace with assertion
const fs=require('fs');const f=process.argv[2];let s=fs.readFileSync(f,'utf8');
const edits=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
for(const [a,b,c] of edits){const n=s.split(a).length-1;if(n!==(c||1)){console.error('count',n,'expected',c||1,'for',a.slice(0,80));process.exit(1);}s=s.split(a).join(b);}
fs.writeFileSync(f,s);console.log('ok',edits.length);
