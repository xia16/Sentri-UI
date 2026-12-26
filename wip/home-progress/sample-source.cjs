// Optional refresh of example identities from the mobile team's 20 Dec Room study.
// Run only with a trusted local Room study. The built review needs only sample.js.
const fs=require('node:fs');
const file=process.argv[2];
if(!file)throw new Error('Supply the path to the 20 December Room study room.js');
const js=fs.readFileSync(file,'utf8').split('\nconst ROOMS = ')[0];
const {examples,icons,doses}=new Function('DCLogic',js+';return {examples:[mkService1(),mkService2(),mkGestation1(),mkBarn(),mkMixed(),mkFarrowing(),mkNursery(),mkQuarantine()],icons:IC,doses:DOSES}')(class {});
const stock=doses.filter(d=>d.use>=0), samples={};
for(const r of examples){
 const code=r.id==='gb'?'G2':r.id.toUpperCase(),pens={};
 for(const [id,pig] of Object.entries(r.pigs)){
   const pos=id.split('#')[0];
   const pen=pens[pos]??={n:0,tags:[]};pen.n+=pig.n||1;
   if(pig.tag)pen.tags.push(pig.tag.slice(-4));
   if(pig.batch)pen.batch=pig.batch;
   if(pig.kin)pen.excluded=pig.kin;
   if(pig.plan||pig.was)pen.dose=pig.plan||pig.was;
   if(pig.facts)pen.fact=pig.facts;
 }
 samples[code]={pens,curves:(r.feed||[]).map(c=>({batch:c.batch,at:c.at,ex:c.ex}))};
}
const svg={heat:icons.Heat,breed:icons.Tube,preg:icons.Preg,return:icons.Return,feed:icons.Feed,farrow:icons.Pig,wrench:icons.Tool};
fs.writeFileSync('sample.js','// Compact sample records and glyphs from the December 20 Room study.\n'+
 'const roomSamples='+JSON.stringify(samples)+';\nconst stockExamples='+JSON.stringify(stock)+';\nconst roomGlyphs='+JSON.stringify(svg)+';\n');
