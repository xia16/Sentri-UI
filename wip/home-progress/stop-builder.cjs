// Run from this directory: node stop-builder.cjs | python3 -I audio.py > out/stop.json
// Collect every phrase for the sample plans. Include changing assignments,
// partially completed work, results review and late follow-up actions.
const fs=require('node:fs'),vm=require('node:vm');
const source=['sample','plan','state','stop'].map(file=>fs.readFileSync(file+'.js','utf8')).join('\n');
function collect(){
  const phrases=new Set();
  const read=v=>stopParts(v).forEach(p=>phrases.add(p));
  for(const scene of scenarios){
    P=planFor(scene.id);
    for(const original of P.visits){
      if(P.room(original.code).locked)continue;
      const v=structuredClone(original);
      v.done='';
      for(const j of v.jobs){j.done='';j.results={}}
      if(v.walk){
        v.walk.done='';
        for(const it of v.walk.items)delete it.resolved;
        read({...v,jobs:[]});
        v.walk.done='11:00';read({...v,jobs:[]});
        v.walk.done='';
      }
      read(v);
      const mine=scopedVisit(v,'You');
      if(mine)read(mine);
      v.needsCover=false;v.taken=true;
      for(const t of v.jobs){
        for(const by of [t.by,['You']])read({...v,jobs:[{...t,by}]});
        const targets=t.kind==='breed'?t.targets.concat(v.jobs.find(j=>j.kind==='heat')?.targets||[]):t.targets;
        const job={...t,targets,results:{}};
        for(const p of targets){job.results[p]='Recorded';read({...v,jobs:[job]})}
        if(!t.by.includes('You'))t.by=['You'];
      }
      read(v);
    }
  }
  return [...phrases].sort();
}
const lines=vm.runInNewContext(source+'\n('+collect.toString()+')()', {structuredClone});
process.stdout.write(JSON.stringify(lines,null,1));
