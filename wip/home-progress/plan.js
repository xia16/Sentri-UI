// Published examples for a local review. The work list exists independently of brief copy.
const scenarios=[
 {id:'morning',time:'07:10',name:'Start of day',note:'Production and room walks'},
 {id:'return',time:'09:05',name:'Mid-morning',note:'Return check in progress'},
 {id:'cover',time:'11:40',name:'Cover for Rosa',note:'Pick up two unfinished rooms'},
 {id:'late',time:'15:30',name:'Afternoon',note:'Repeat heat check and walk'},
 {id:'mixed',time:'07:30',name:'One building',note:'Shared rooms, different roles'},
 {id:'large',time:'07:10',name:'Large farm',note:'101 rooms across three zones'},
 {id:'long',time:'10:10',name:'Long barns',note:'Farrowing in two rounds'},
 {id:'quiet',time:'08:00',name:'Quiet Sunday',note:'Walks and one insight'}
];
const sections={Q:'Quarantine',S:'Service',G:'Gestation',F:'Farrowing',N:'Nursery',B:'Finisher'};
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const workNames={heat:'Heat check',breed:'Breeding',preg:'Pregnancy check',return:'Return check',farrow:'Farrowing',process:'Piglet processing',vac:'Vaccination'};
const category={wrench:'Fix',eye:'Watch',feed:'Feed',note:'Note',dose:'Treatment',ruler:'Measure'};
const namesFor=list=>list.join(' + ');
const orderAt=(code,time)=>code+'-'+time.replace(':','');
function planFor(id){
 const scene={...scenarios.find(s=>s.id===id)};
 const mixed=id==='mixed',quiet=id==='quiet'||mixed,long=id==='long',large=id==='large',cover=id==='cover',late=id==='late';
 const returned=cover||late||id==='return',afterChecks=cover||late;
 const people=quiet&&!mixed?[]:mixed?[
   {name:'Lena',area:'S1 · G1',line:'Joins you for breeding, then walks Gestation 1.'},
   {name:'Rosa',area:'G2 · G3',line:'Takes the checks in Gestation 3 while you walk it.'}
 ]:long?[
   {name:'Rosa',area:'F1–F5',line:'Meet in Farrowing 3 to check the remaining litters.'},
   {name:'Lena',area:'G3 · F15',line:'Walks Gestation 3 and Farrowing 15.'},
   {name:'Tom',area:'Nursery',line:'Covers the nursery. Finishes in Nursery 3.'},
   {name:'Pavel',area:'Finisher',line:'Checks a blocked feeder in Finisher 6.'}
 ]:[
   {name:'Lena',area:'S1–2 · G1, G3',line:returned?'Back with you in Service 1 at 15:30.':'Breeding with you, then scans and return checks.'},
   {name:'Rosa',area:'F2 · F4 · F5',line:cover?'Left early. Farrowing 4 and 5 need cover.':late?'Finished the farrowing rounds.':'Checks litters and walks Farrowing.'},
   {name:'Tom',area:'N1 · N3',line:'Nursery walks and monitoring.'},
   {name:'Pavel',area:'FN2 · FN5',line:'Finisher walks and a feeder repair.'}
 ];
  const barns=[];
  const addBarn=(title,key,stage,codes,owner,yard=0)=>{
    const rooms=codes.map(code=>({id:key+'-'+code,code,name:(sections[code[0]]||'Room')+' '+Number(code.slice(1)),stage,owner,key,locked:code==='N3'}));
    barns.push({title,key,rooms,owner,stage,yard});
  };
  addBarn(quiet?'West barn':'Service & gestation','gest','sage',quiet?['S1','G1','G2','G3']:['S1','S2','G1','G2','G3'],quiet?'You':'Lena');
  if(!quiet){
    addBarn('Farrowing','far','peach',Array.from({length:16},(_,j)=>'F'+(j+1)),'Rosa');
    addBarn('Nursery','nur','blue',['N1','N2','N3','N4','N5','N6','N7','N8'],'Tom');
    addBarn('Quarantine','iso','stone',['Q1','Q2'],'');
    addBarn('Finisher','fin','stone',['B1','B2','B3','B4','B5','B6'],'Pavel');
  }
  if(large) for(let y=1;y<=2;y++){
    const prefix=y===1?'East':'South';
    ['G','F','N','B'].forEach((k,i)=>addBarn(prefix+' '+sections[k].toLowerCase(),prefix+i,['sage','peach','blue','stone'][i],Array.from({length:8},(_,j)=>k+(y*8+j+1+(k==='F'?8:0))),people[i].name,y));
  }
  const rooms=barns.flatMap(b=>b.rooms);
  const room=code=>rooms.find(r=>r.code===code);
  const barn=key=>barns.find(b=>b.key===key);
  const visits=[];

// Each visit may carry several production passes and a separately assigned walk.
  // The list of pen records is deliberately small so each pass can be tried end-to-end.
  const task=(kind,batch,targets,by=['You'])=>({kind,name:workNames[kind],batch,by,targets:targets.split(' '),results:{},done:''});
  const item=(kind,pen,name,detail='',more={})=>({kind,pen,name,detail,...more});
  const walk=(by,...items)=>({by,items,done:''});
  const fault=(pen='B09',name='Drinker not working')=>item('wrench',pen,name,'Reported yesterday by Lena');
  const watch=(pen,name,info)=>item('eye',pen,name,info);
  const feed=(batch,pen,from,to,stage,extent,reason,exceptions='')=>item('feed',pen,'Feed curve change',stage,{batch,extent,from,to,reason,exceptions});
  function visit(code,time,jobs=[],round=null,opts={}){
    const v={code,id:orderAt(code,time),time,at:minutes(time),jobs,walk:round,done:'',...opts};
    v.who=[...new Set([...jobs.flatMap(t=>t.by),...(round?[round.by]:[])])];
    v.title=jobs.length?jobs.map(j=>j.name).join(' & '):'Room walk';
    if(v.done){for(const t of jobs)t.done=v.done;if(round){round.done=v.done;for(const i of round.items)if(i.kind!=='eye')i.resolved=v.done}}
    visits.push(v);return v;
  }
  const pair=['You','Lena'];
  const serviceJobs=()=>[task('heat','B48','A02 A03 A05 A08',pair),task('breed','B48','B02 B05',pair)];
  const serviceWalk=()=>walk('You',fault(),watch('A05','Lame','Left hind · day 3'),watch('B02','Off feed','Left half her feed yesterday'),item('note','B02','Ear tag torn','Check it holds · Marta'),
   feed('B48','B02','3.6','2.4','1–2 days after breeding','Group B48','The newly bred group has reached the next step on its feed curve.','Keep the individual adjustments on A10 and C07.'),
   item('ruler','','Backfat sample','Sample five sows in B48 before the next feed review.',{target:5,values:[]}));
  const gWatch=()=>[watch('C09','Off feed','Since yesterday'),watch('C10','Off feed','This morning'),watch('C11','Off feed','This morning'),watch('A07','Lame','Left hind · day 2'),watch('A02','Thin','Keep the individual feed adjustment')];
  const gWalk=()=>walk('You',feed('B41','C01','2.4','2.6','Day 56 of gestation','C01–C30 · 30 sows','B41 reached day 56 today. The next step on the farm’s gestation curve increases the daily ration.','C05 and C18 have individual adjustments. Keep them in place.'),
    feed('B38','C31','2.6','3.0','Day 85 of gestation','C31–C50 and D01–D18','B38 has reached the late gestation step on its feed curve.','D02 has an individual adjustment.'),
    watch('B20','Thin','Day 1'),watch('B31','Thin','Day 2'),watch('A12','Lame','Right front · day 2'),watch('C09','Off feed','Left all her feed this morning'),watch('D41','Off feed','Day 2'),
    fault('C22'),item('dose','A27','Scheduled treatment','First day of the recorded course.'),item('note','E03','Hoof check','Marta · This week'));
  if(quiet&&!mixed){
    visit('S1','08:00',[],walk('You',watch('A05','Lame','Left hind · day 3')));
    visit('G1','08:30',[],walk('You'));
    visit('G2','09:00',[],walk('You',...gWatch()));
    visit('G3','09:30',[],walk('You',fault('A02','Gate does not close')));
    visit('S1','15:00',[],walk('You',watch('A05','Lame','Left hind · day 3')),{repeat:true});
  }else if(mixed){
    visit('S1','07:30',serviceJobs(),serviceWalk());
    visit('G1','08:30',[task('preg','B45','B01 B02 B03')],walk('Lena',fault('C22')));
    visit('G2','09:00',[],walk('Rosa',...gWatch()));
    visit('G3','09:20',[task('return','B46','A01 A02',['Rosa'])],walk('You',fault('A02','Gate does not close'),watch('B04','Lame','Left front · day 1')));
  }else if(long){
    visit('F1','08:00',[task('farrow','B37','A02 A09',['You','Rosa'])],null,{done:'08:40'});
    visit('F3','10:30',[task('farrow','B37','A02 A09 A17',['You','Rosa']),task('process','B36','B03 B04',['Rosa'])],walk('Rosa',fault('A07','Heat lamp out')));
    visit('F5','10:45',[],walk('You',fault('A02','Gate does not close')));
    visit('F8','11:15',[],walk('You',watch('A03','Off feed','Since yesterday'),watch('A04','Off feed','This morning')));
    visit('G3','11:20',[],walk('Lena'));
    visit('F15','12:00',[],walk('Lena',item('note','','Keep five empty crates ready','For the next group.')));
    visit('F3','14:00',[task('farrow','B37','A02 A09 A17')],null,{repeat:true});
    visit('F16','14:30',[task('process','B36','B01 B02')]);
    visit('N2','10:30',[],walk('Tom'));visit('N3','13:00',[],walk('Tom'));
    visit('B6','11:45',[],walk('Pavel',fault('B03','Feeder blocked')));
  }else{
    visit('S1','07:15',serviceJobs(),serviceWalk(),{when:'After feeding',done:returned?'08:40':''});
    const s2=visit('S2','09:00',[task('return','B46','A01 A02 A03 A07'),task('preg','B45','B06 B11 B12',pair)],
      walk('You',item('dose','A07','Scheduled treatment','Second day of the recorded course.'),watch('A07','Lame','Right front · day 2'),watch('B06','Thin','Day 6 · feed adjustment in place'),fault('B11','Feeder blocked'),item('dose','A12','Scheduled treatment','First day of the recorded course.')),{done:afterChecks?'10:54':''});
    if(id==='return'){s2.jobs[0].results.A01='No return';s2.jobs[0].results.A02='No return'}
    visit('G1','11:00',[task('preg','B45','B01 B02 B03',['Lena']),task('return','B47','A01 A02',['Lena']),task('vac','B38','D03 D04',['Lena'])],gWalk(),{done:afterChecks?'11:12':''});
    visit('G2','11:10',[],walk('You',...gWatch()),{done:afterChecks?'11:18':''});
    visit('G3','11:20',[task('return','B46','A01 A02',['Lena'])],walk('You',fault('A02','Gate does not close'),watch('B04','Lame','Left front · day 1')),{done:afterChecks?'11:35':''});
    visit('S1','15:30',[task('heat','B48','A02 A03',pair),task('breed','B48','A01',pair)],null,{repeat:true});
    visit('S2','15:45',[task('return','B46','A01 A02 A03 A07')],walk('You',watch('A07','Lame','Right front · day 2'),watch('B06','Thin','Day 6 · feed adjustment in place')),{repeat:true});
    visit('G3','15:45',[task('return','B46','A01 A02',['Lena'])],null,{repeat:true});
    visit('F2','08:00',[task('farrow','B37','A02 A09',['Rosa'])],walk('Rosa'),{done:returned?'08:28':''});
    const f4=visit('F4','10:00',[task('process','B36','B01 B02 B03 B04 B05 B06',['Rosa'])],null,{done:late?'10:40':'',needsCover:cover});
    if(cover)f4.jobs[0].results={B01:'Processed',B02:'Processed'};
    visit('F5','12:30',[],walk('Rosa',fault('A07','Heat lamp out'),item('note','','Keep five crates empty','For the incoming group.')),{done:late?'12:52':'',needsCover:cover});
    visit('N1','08:30',[],walk('Tom',watch('A03','Off feed','Since yesterday')),{done:afterChecks?'09:18':''});
    visit('N3','14:30',[],walk('Tom'),{done:late?'14:32':''});
    visit('B2','08:00',[],walk('Pavel',fault('B03','Feeder blocked')),{done:afterChecks?'08:30':''});
    visit('B5','14:30',[],walk('Pavel'),{done:late?'15:10':''});
    if(large){
      visit('G12','12:00',[],walk('You',watch('A02','Thin','Day 3')));
      visit('F28','14:00',[task('farrow','B37','A02 A09',['You','Rosa'])]);
      ['G10','F22','N15','B16','G17','F27','N22','B23'].forEach((c,i)=>visit(c,'14:00',[],walk(room(c).owner)));
    }
  }
  // Illustrative published task instances. Never infer a common scope from
  // two task names, number of pigs in a pen, or the wording in the brief.
  const programs={};
  function link(key,kind,batch,passes,day=0,days=0){
    const series={key,kind,batch,day,days,ended:'',rounds:[]};
    for(const [pass,ids] of Object.entries(passes)){
      const entries=[];
      for(const id of ids){
        const v=visits.find(v=>v.id===id);
        const task=v?.jobs.find(j=>j.kind===kind&&j.batch===batch);
        if(!task)continue;
        task.program=key;task.pass=pass;
        entries.push({id,index:v.jobs.indexOf(task)});
      }
      if(entries.length)series.rounds.push({pass,entries});
    }
    if(series.rounds.length)programs[key]=series;
  }
  if(!quiet&&!long){
    link('watch46','return','B46',{Morning:['S2-0900','G3-1120'],Afternoon:['S2-1545','G3-1545']},3,7);
    link('scan45','preg','B45',{Morning:['S2-0900','G1-1100']},1,3);
    link('heat48','heat','B48',{Morning:['S1-0715'],Afternoon:['S1-1530']});
    link('mate48','breed','B48',{Morning:['S1-0715'],Afternoon:['S1-1530']});
  }
  if(long){
    link('far37','farrow','B37',{Morning:['F1-0800','F3-1030'],Afternoon:['F3-1400']});
    link('proc36','process','B36',{Today:['F3-1030','F16-1430']});
  }
  for(const v of visits)for(const [index,j] of v.jobs.entries())if(!j.program){
    link(v.id+'-'+index,j.kind,j.batch,{[v.at<720?'Morning':'Afternoon']:[v.id]});
  }
  visits.sort((a,b)=>a.at-b.at);
  for(const v of visits){
    const sample=roomSamples[v.code];
    for(const it of v.walk?.items||[])if(it.kind==='feed'){
      const curve=sample?.curves.find(c=>'B'+c.batch===it.batch);
      if(curve){it.targets=curve.at;it.adjustments=curve.ex}
    }
    // A tagged group can have a request for a single sow. A result applies to
    // that animal only, even though the surrounding pen contains other pigs.
    for(const t of v.jobs){
      t.subjects={};
      for(const p of t.targets){
        const record=sample?.pens[p];
        if(record?.tags.length)t.subjects[p]=record.tags[0];
      }
    }
  }
  const headline=mixed?'One barn, shared rounds':quiet?'A quiet Sunday':long?'Farrowing day':cover?'Rosa has gone home':late?'Afternoon rounds':returned?'Morning checks continue':'Breeding day for B48';
  const summary=mixed?'You and Lena start in Service 1. Swap roles in Gestation 1, where Lena takes the walk while you scan.':quiet?'Walk the west barn this morning. Look in on Gestation 2, then return to Service 1 this afternoon.':long?'Rosa is on the west end. Meet her in Farrowing 3 at 10:30.':cover?'Four litters and the walk in Farrowing 5 still need cover.':late?'Meet Lena in Service 1 for the second heat check. At 15:45, repeat the return check and walk in Service 2.':returned?'Start with the return check in Service 2. Lena will join you for scans.':'Start with Lena in Service 1 after feeding. Then walk Service 2 and Gestation 1–3.';
  const rule=quiet?'':'Only Tom enters Nursery 3, last on his route.';
  const bring=quiet&&!mixed||long||returned?[]:[{name:'Repair kit',why:'For the drinker in Service 1.'},...(!mixed?[{name:'Treatment kit',why:'For the two scheduled treatments in Service 2.'}]:[])];
  const briefs=[];
  // This is editorial, independently authored content. No text here creates work.
  function note(code,time,copy,spoken){
    const v=visits.find(x=>x.id===orderAt(code,time));if(!v)throw Error(code+time);
    v.brief=copy;v.spoken=spoken;briefs.push(v);
  }
  const trend='Three sows near the same door are off feed, up from one yesterday. Check the pens on either side.';
  if(!quiet||mixed){
    if(!long)note('S1',mixed?'07:30':'07:15',{batch:'B48',production:'Heat check and breeding',detail:'Start with Lena after feeding.',room:'Bring the repair kit for the drinker in B09.',stock:true},'In Service one, check heat and breed batch forty-eight with Lena after feeding. Take the repair kit for the drinker in B nine. Check the available doses in the cooler.');
    if(mixed){
      note('G1','08:30',{batch:'B45',production:'Pregnancy check',detail:'Lena takes the walk while you scan.'},'At eight thirty, scan batch forty-five in Gestation one while Lena takes the walk.');
      note('G3','09:20',{room:'Take the repair kit to the gate in A02. Rosa is doing the return check.'},'At nine twenty, take the repair kit to the gate in Gestation three while Rosa does the return check.');
    }else if(long){
      note('F3','10:30',{batch:'B37',production:'Farrowing',detail:'Three sows to check with Rosa. She’ll take the litters on side B.'},'At ten thirty, meet Rosa in Farrowing three. Check the three sows in batch thirty-seven. Rosa will take the litters on side B.');
      note('F5','10:45',{room:'Bring tools for the gate latch in A02.'},'Bring tools for the gate latch in Farrowing five.');
      note('F3','14:00',{batch:'B37',production:'Farrowing',detail:'Return to the same three sows.'},'Return to Farrowing three at two for another round.');
      note('F16','14:30',{batch:'B36',production:'Piglet processing',detail:'Two litters on side B.'},'At two thirty, two litters in Farrowing sixteen are ready for processing.');
    }else{
      note('S2','09:00',{batch:'B46',production:'Return check',detail:'Lena joins you for B45 pregnancy checks.',room:'Take the treatment kit for A07 and A12.',roomIcon:'dose'},'At nine, check batch forty-six for returns in Service two. Lena joins you for pregnancy checks on batch forty-five. Bring the treatment kit for two sows.');
      note('G1','11:00',{room:'Two groups move to their next feed step. Check the individual adjustments first.',roomIcon:'feed'},'In Gestation one, two groups move to their next feed step. Check the individual adjustments first.');
      note('G2','11:10',{insight:trend},'On the walk in Gestation two, '+trend);
      note('S1','15:30',{batch:'B48',production:'Afternoon heat check and breeding',detail:'Meet Lena again for the second round.'},'At three thirty, meet Lena in Service one for the second heat check and breeding.');
      if(large){note('G12','12:00',{room:'Start the east zone walk here.',roomIcon:'walk'},'Start the east zone walk at noon in Gestation twelve.');note('F28','14:00',{batch:'B37',production:'Farrowing',detail:'Meet Rosa in the south zone.'},'Meet Rosa in Farrowing twenty-eight in the south zone at two for farrowing.')}
    }
  }else note('G2','09:00',{insight:trend},'On your walk in Gestation two, '+trend);
  briefs.sort((a,b)=>a.at-b.at);
  const chapters=[{key:'team',title:quiet&&!mixed?'Today':'Daily standup',text:(headline+'. '+summary+' '+rule+' '+people.map(p=>p.name+'. '+p.line).join(' ')).trim().replaceAll('B48','batch forty-eight').replaceAll('15:30','three thirty').replaceAll('15:45','three forty-five')}];
  if(bring.length)chapters.push({key:'bring',title:'What to bring',text:bring.map(b=>b.name+'. '+b.why).join(' ')});
  for(const v of briefs.filter(v=>!v.done))chapters.push({key:v.id,title:room(v.code).name,sub:v.when||v.time,text:v.spoken});
  return {programs,scene,quiet,mixed,long,large,cover,returned,late,afterChecks,people,barns,rooms,room,barn,visits,briefs,headline,summary,rule,bring,chapters,
    farm:long?'Meadow Farm':large?'Oakridge Farm':quiet?'Westfield Farm':'Hillside Farm',date:long?'Wednesday, 20 Jan':quiet?'Sunday, 24 Jan':'Wednesday, 16 Dec'};
}
