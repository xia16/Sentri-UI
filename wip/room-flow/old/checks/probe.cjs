const fs=require('fs');
const run=process.argv[2]||String.raw`
let n=0;
for(const id in ROOMS) {
 const R=ROOMS[id], st=initState({room:id});
 for(const action of ['home',...Object.keys(walkLeft(R,st).had).map(k=>'kind:'+k),'kind:asks',...R.tasks.map(t=>'enter:'+t.id)]){
 const z=initState({room:id}); z.w=390;
 if(action!=='home')reduce(z,...action.split(':'));
 try {
 const v=Parts(R,z);
 for(const s of Object.keys(R.plan.at).concat(Object.keys(R.pigs))) {
 const a={...z,open:s};PenCard(R,a);n++;
 }
 } catch(err){console.error(id,action,err.message,err.stack.split('\n')[1]);process.exit(1)}
 }
}
console.log(n,'pen cards');
`;
new Function('DCLogic',fs.readFileSync('./room.js','utf8')+'\n'+run)(class{});
