// patch helper: require('./pp.cjs')(file, [[old,new],...])
const fs=require('fs');
module.exports=(f,edits)=>{let s=fs.readFileSync(f,'utf8');for(const [a,b,c] of edits){const n=s.split(a).length-1;if(n!==(c||1)){console.error('PATCH FAIL count',n,'for:',a.slice(0,100));process.exit(1);}s=s.split(a).join(b);}fs.writeFileSync(f,s);console.log('patched',f,edits.length);};
