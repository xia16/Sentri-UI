// The room opens into the walk. A production layer can be put on or taken off
// without clearing pen results. Completion belongs to this specific round.
function enterRoom(){
 const v=currentVisit(ui.selected);
 ui.inside={id:v?.id,task:-1,pen:'',near:false,notice:'',kind:'',item:null,undo:null};
 pageTo('entry');
}
const inVisit=()=>visitBy(ui.inside.id);
const inTask=()=>inVisit()?.jobs[ui.inside.task];
const roomItems=()=>[...(inVisit()?.walk?.items||[]),...(P.notes?.[ui.selected]||[])];
const openJob=t=>!t.done;
const ownJob=t=>t.by.includes('You');
const walkForYou=()=>inVisit()?.walk?.by==='You';
const ownLeft=v=>v.jobs.filter(t=>openJob(t)&&ownJob(t));
const itemIcon=(k,dim=false)=>'<span class="categoryIcon '+(dim?'resolved ':'')+'cat-'+k+'">'+symbol(k,20)+'</span>';
function openRoomSheet(key){
 lastFocus=document.activeElement;ui.overlay='room:'+key;drawPop();
}
function roomPage(){
 const state=ui.inside,v=inVisit(),r=P.room(ui.selected),t=inTask(),done=[],marks={};
 if(t){
   t.targets.forEach(p=>{if(t.results[p])done.push(p);else marks[p]=[t.kind]});
 }else{
   for(const item of roomItems())if(!item.resolved){
     const points=item.kind==='feed'&&!state.near?[item.pen]:pensFor(item);
     for(const p of points)if(p)(marks[p]??=[]).push(item.kind);
   }
 }
 const heading=btn('farm',icon('left',22)+r.name,'backFarm','Back to '+r.name+' on the farm map');
 const context=t?btn('chooseTask',t.name+icon('down',15),'roomContext'):btn('allTasks',icon('list',17)+'Work','roomContext','All work in this room');
 const map=floorView({code:r.code,selected:state.pen,near:state.near,mode:t?'production':'walk',marks,done,focus:state.focus});
 state.focus='';
 const body=t?productionCard(v,t):state.pen?penCard(v,state.pen):overviewCard(v,r);
 return '<div class="page inside">'+statusBar()+'<header class="inHeader">'+heading+context+'</header>'+map+'<div class="workDrawer '+(t?'taskDrawer':state.pen?'penDrawer':'walkDrawer')+'"><div class="drawerBody">'+body+'</div></div></div>';
}
function jobLine(v,t){
 const n=t.targets.length-progressOf(t);
 const detail=t.ended?'Ended · '+progressOf(t)+' of '+t.targets.length+' recorded':t.done?'Done · '+t.done:namesFor(t.by)+' · '+(n?jobProgress(t):'Review results');
 return btn('task:'+v.jobs.indexOf(t),itemIcon(t.kind,!!t.done)+row(t.name,detail)+batch(t.batch)+(t.done?tick():icon('right',18)),'startJob','Open '+t.name+' '+t.batch);
}
function walkKeys(w){
 const keys=Object.entries(walkCounts(w));
 return keys.length?'<div class="walkKeys">'+keys.map(([k,n])=>btn('kind:'+k,symbol(k,19)+category[k]+' <b>'+n+'</b>','kindKey','Show '+category[k]+', '+n)).join('')+'</div>':'';
}
function overviewCard(v,r){
 const state=ui.inside,w=v?.walk,assigned=w?.by==='You',next=activeAt(r.code,everyone).next;
 const heading='<h2>'+(w?'Room walk':v?.jobs.length?'Production':'Room walk')+'</h2>';
 const first=v&&ownLeft(v)[0], unowned=v?.jobs.filter(j=>!j.done&&!ownJob(j))||[];
 const other=(w&&!assigned&&!closedWalk(w))||unowned.length;
 const hot=assigned&&!closedWalk(w);
 const title='<div class="walkTitle">'+heading+
 (hot?btn('finishWalk',w.done?'Review remaining':'Finish walk'+icon('check',17),'walkFinish'):w&&closedWalk(w)?'<small class="finished">'+tick()+' '+w.done+'</small>':w?'<small>'+w.by+'</small>':'')+'</div>';
 let work='';
 if(v&&v.jobs.some(t=>!t.cancelled)){
  const active=v.jobs.filter(t=>!t.done);
  const list=active.slice().sort((a,b)=>Number(ownJob(b))-Number(ownJob(a)));
  work=active.length?'<div class="taskListing '+(!w?'onlyTasks':'')+'"><div class="prodHead">'+(w?'Production':v.when||v.time)+' '+'</div>'+
    list.map(t=>jobLine(v,t)).join('')+'</div>':'<div class="upToDate">'+(v.jobs.some(t=>t.ended&&!t.cancelled)?'No more production work':tick()+'Production complete')+'</div>';
 }
 const walk=w?walkKeys(w):'';
 const line=!walk&&!v?.jobs.length&&!w?.done?'<p class="roomLight">'+(w?'No flagged pens on this round.':'No work scheduled in this room.')+'</p>':'';
 const done=v&&scopedVisit(v,everyone).done;
 const nextMsg=done&&next?'<div class="returnLine">'+icon('clock',19)+row('Return at '+next.time,jobTitle(next))+'</div>':'';
 const notice=state.notice&&!done?'<div class="saved">'+tick()+'<span>'+state.notice+'</span></div>':'';
 const takeover=other&&(!first&&!hot||v.needsCover)?btn('askCover',icon('team',19)+(v.needsCover?'Cover for Rosa':'Pick up work here'),'primary claim'):'';
 const exit=done?btn('farm','Back to farm '+icon('next',18),'primary endRoom'):'';
 return notice+title+walk+line+work+nextMsg+takeover+exit;
}
function penItemLine(i){
 const exception=i.adjustments?.[ui.inside.pen];
 const detail=exception?(exception.pct>0?'+':'')+exception.pct+'% · '+exception.why+' · '+exception.days+' days left':i.detail;
 return btn('item:'+roomItems().indexOf(i),itemIcon(i.kind,i.resolved)+row((i.kind==='feed'?i.batch+' · ':i.pen&&i.pen!==ui.inside.pen?i.pen+' · ':'')+i.name,i.resolved?'Recorded · '+i.resolved:detail)+(i.resolved?tick():icon('right',18)),'startJob itemLine');
}
function penCard(v,pen){
 const items=roomItems().filter(i=>onPen(i,pen));
 const sample=examplePen(ui.selected,pen),detail=sample?.n>1?countText(sample.n,'pig'):sample?.tags[0]?'Tag '+sample.tags[0]:'Room walk';
 const jobs=(v?.jobs||[]).filter(t=>!t.cancelled&&t.targets.includes(pen));
 return '<div class="penTop"><h2>'+pen+'</h2><small>'+detail+'</small>'+btn('closePen',icon('close',19),'iconBtn','Close pen')+'</div>'+
 '<div class="penRows">'+items.map(penItemLine).join('')+jobs.map(t=>jobLine(v,t)).join('')+
 (!items.length&&!jobs.length?'<p class="roomLight">No open items here</p>':'')+'</div>'+stepBar(false);
}
function stepBar(inProd){
 const pen=ui.inside.pen, list=inProd?inTask().targets:floorPens(ui.selected);
 const index=list.indexOf(pen);
 return '<div class="stepBar">'+btn('step:-1',icon('down',24),'stepKey','Previous pen',index<=0?'disabled':'')+
 (inProd?btn('leaveTask',icon('close',17)+'Room walk','walkBack'):btn('notePen',icon('note',17)+'Add note','walkBack'))+
 btn('step:1',icon('up',24),'stepKey','Next pen',index===list.length-1?'disabled':'')+'</div>';
}
const choices={
 heat:['Not in heat','In heat'],return:['No return','Returned'],preg:['Open','Pregnant'],breed:['Record mating'],process:['Record processing'],farrow:['No change','Record litter'],vac:['Record vaccination']
};
function productionCard(v,t){
 const s=ui.inside,pen=s.pen,inList=t.targets.includes(pen),result=t.results[pen],left=leftOf(t),i=t.targets.indexOf(pen);
 const items=roomItems().filter(it=>onPen(it,pen)&&!it.resolved);
 const other=items.length?btn('penItems',items.slice(0,3).map(it=>symbol(it.kind,17)).join('')+icon('right',15),'also','Other items in '+pen):'';
 
 const target=t.subjects?.[pen]||examplePen(v.code,pen)?.tags[0];
 const head='<div class="prodTitle"><h2>'+pen+'</h2>'+batch(t.batch)+'<small>'+progressOf(t)+' of '+t.targets.length+'</small>'+other+'</div>';
 const status={heat:'In heat today?',breed:'Ready to breed',preg:'Pregnancy result',return:'Returned to heat?',farrow:'Farrowing check',process:'Piglet processing',vac:'Vaccination'}[t.kind];
 const sub={heat:v.repeat?'Afternoon check':'Morning check',breed:'Select a dose',preg:'Scan result',return:t.pass+' return check',farrow:'Round at '+v.time,process:'Record the work on this litter',vac:'Use the batch record'}[t.kind];
 let action;
 if(!inList)action='<p class="prompt">No '+t.name.toLowerCase()+' here</p>'+btn('continueTask','Back to '+t.name.toLowerCase(),'primary');
 else if(result){
   const undoable=canUndo(v,t,pen);
   action='<div class="resultLine">'+tick()+'<strong>'+result+'</strong>'+(undoable?btn('undoResult','Undo','plain'):'')+'</div>'+
    btn(left.length?'continueTask':'finishTask',left.length?'Next pen '+icon('up',19):'Finish in '+displayCode(P.room(v.code))+' '+tick(),'primary');
 }else{
   action='<div class="question"><h3>'+status+'</h3><small>'+(target?'Sow '+target+' · ':'')+sub+'</small></div>'+
    '<div class="answerKeys">'+choices[t.kind].map((c,k)=>btn('answer:'+k,c,k===choices[t.kind].length-1?'primary':'answerAlt')).join('')+'</div>';
 }
 return head+action+stepBar(true);
}
function canUndo(v,t,p){
 const mate=v.jobs.find(j=>j.kind==='breed'&&j.batch===t.batch&&!j.ended);
 return !t.done&&!(t.kind==='heat'&&t.results[p]==='In heat'&&mate?.results[p]);
}
function openTask(index,pen){
 const s=ui.inside,v=inVisit(),t=v.jobs[index];
 if(!t||t.cancelled)return;
 if(t.done){s.reviewTask=index;return openRoomSheet('summary')}
 if(!ownJob(t)){s.takeIndex=index;return openRoomSheet('cover')}
 s.task=index;s.pen=t.targets.includes(pen)?pen:leftOf(t)[0]||t.targets.at(-1);s.near=true;
 s.notice='';ui.overlay='';render();
}
function leavePass(msg=''){
 Object.assign(ui.inside,{task:-1,pen:'',near:false,notice:msg});ui.overlay='';render();
}
function saveAnswer(answer){
 const t=inTask(),s=ui.inside,p=s.pen,v=inVisit();
 if(!t||!t.targets.includes(p)||t.done||t.results[p])return;
 t.results[p]=answer;
 if(t.kind==='return')setLaterEligibility(v,t,p,answer==='Returned');
 if(t.kind==='heat'&&answer==='In heat'){
   const mate=v.jobs.find(j=>j.kind==='breed'&&j.batch===t.batch&&!j.ended);
   if(mate&&!mate.targets.includes(p)){mate.targets.push(p);mate.done='';(mate.fromHeat??=[]).push(p)}
 }
 ui.overlay='';render();announce(p+' · '+answer);
}
function undoAnswer(){
 const t=inTask(),v=inVisit(),p=ui.inside.pen;
 if(!canUndo(v,t,p))return;
 if(t.kind==='heat'&&t.results[p]==='In heat'){
   const mate=v.jobs.find(j=>j.kind==='breed'&&j.batch===t.batch&&!j.ended);
   if(mate?.fromHeat?.includes(p)){
     mate.targets=mate.targets.filter(k=>k!==p);mate.fromHeat=mate.fromHeat.filter(k=>k!==p);
     if(!leftOf(mate).length)mate.done=P.scene.time;
   }
 }
 delete t.results[p];if(t.kind==='return')setLaterEligibility(v,t,p,false);render();
}
function confirmation(label,caption,action,button,extra=''){
 return sheet(label,'<p class="confirmation">'+caption+'</p>'+extra,'','confirmSheet','<div class="confirmFoot">'+btn(action,button,'primary')+'</div>');
}
function recordSheet(t){
 const p=ui.inside.pen;
 if(t.kind==='breed'){
   const pen=examplePen(ui.selected,p);
   const list=stockExamples.filter(d=>!pen?.excluded?.includes(d.boar)&&remainingDoses(d.id)>0);
   list.sort((a,b)=>(b.id===pen?.dose)-(a.id===pen?.dose));
   return sheet('Record mating','<div class="fieldLabel">Select the dose label</div>'+list.map(d=>btn('doseCode:'+d.id,icon('breed')+row(d.id+' · '+d.breed,(d.id===pen?.dose?'Planned · ':'')+'Boar '+d.boar+' · '+remainingDoses(d.id)+' left')+icon('right',18),'result')).join(''),p+' · '+t.batch);
 }
 if(t.kind==='farrow')return confirmation('Record litter','Crate '+p+' · '+t.batch,'born','Save litter',
   '<div class="fieldPair">'+['Liveborn','Stillborn'].map((name,i)=>'<label>'+name+'<input id="born'+i+'" inputmode="numeric" type="number" min="0" max="99" '+(i?'value="0"':'')+'></label>').join('')+'</div><p class="formError" role="alert"></p>');
 return confirmation(t.kind==='process'?'Record processing':'Record vaccination',p+' · '+t.batch+' · '+(t.kind==='process'?'Confirm the planned processing for this litter is complete.':'Confirm the planned vaccination was given.'),'recorded',t.kind==='process'?'Save processing':'Save vaccination');
}
function detailFor(it){
 const v=inVisit(),key=roomItems().indexOf(it),feed=it.kind==='feed',measure=it.kind==='ruler';
 const sub=feed?it.batch+' · '+it.detail:it.pen?P.room(ui.selected).name+' · '+it.pen:P.room(ui.selected).name;
 let content=feed?'<div class="ration"><div><small>Previous</small><b>'+it.from+' kg</b></div>'+icon('next',22)+'<div><small>New daily ration</small><b>'+it.to+' kg</b></div></div><p class="feedExtent">'+it.extent+'</p><p class="why">'+it.reason+'</p>'+(it.exceptions?'<p class="exceptions">'+it.exceptions+'</p>':''):'<p class="why">'+it.detail+'</p>';
 if(measure){
   content+='<div class="sampleValues">'+it.values.map((e,i)=>btn('removeMeasure:'+i,e.pen+' · '+e.value+' mm '+icon('close',13),'kindKey')).join('')+'</div>';
   if(it.values.length<it.target&&walkForYou())content+='<div class="fieldPair"><label>Pen<select id="samplePen">'+floorPens(v.code).filter(x=>!it.values.some(y=>y.pen===x)).map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Backfat (mm)<input type="number" inputmode="decimal" min="0.1" max="99" step="0.1" id="sampleValue"></label></div><p class="formError" role="alert"></p>';
 }
 if(feed&&it.adjustments){
   const rows=Object.entries(it.adjustments).map(([p,e])=>btn('showPen:'+p,'<strong>'+p+'</strong>'+row((e.pct>0?'+':'')+e.pct+'% · '+e.days+' days left',e.why)+icon('right',16),'result adjustment')).join('');
   if(rows)content=content.replace(/<p class="exceptions">.*?<\/p>/,'<div class="fieldLabel">Individual adjustments</div>'+rows);
 }
 const label={wrench:'Mark fixed',dose:'Record treatment',feed:'Confirm feed change',ruler:'Save measurement'}[it.kind];
 const act=it.resolved?btn('unresolve:'+key,'Undo · Recorded '+it.resolved,'secondary'):label?btn('resolve:'+key,label,'primary'):'';
 const foot=walkForYou()&&act&&actionable(it)?act:'';
 const show=feed?btn('feedGroup:'+key,icon('pin',18)+'View '+countText(pensFor(it).length,'pen'),'plain showPen'):it.pen?btn('showPen:'+it.pen,icon('pin',18)+'Show '+it.pen,'plain showPen'):'';
 return sheet(it.name,content+show,sub,'detailSheet',foot?'<div class="confirmFoot">'+foot+'</div>':'');
}

function roomSheet(key){
 const s=ui.inside,v=inVisit(),t=inTask(),w=v?.walk,r=P.room(ui.selected);
 const group=items=>items.length?items.map(penItemLine).join(''):'<p class="roomLight">Nothing open here.</p>';
 switch(key){
 case 'list':case 'tasks':{
   const work=v?.jobs.filter(t=>!t.cancelled).map(t=>jobLine(v,t)).join('')||'';
   const prod=work?'<h3 class="listTitle">Production</h3>'+work:'';
   const lines=roomItems().filter(it=>!it.resolved),closed=roomItems().filter(it=>it.resolved);
   const family=w||lines.length?'<h3 class="listTitle">Room walk'+(w?' · '+w.by:'')+'</h3>'+group(lines)+(closed.length?'<h3 class="listTitle">Recorded</h3>'+group(closed):''):'';
   const extra=v&&((w&&!walkForYou()&&!closedWalk(w))||v.jobs.some(j=>!ownJob(j)&&!j.done));
   const cover=extra?btn('askCover',icon('team',18)+'Pick up work here','secondary'):'';
   return sheet(r.name,prod+cover+family+(!work&&!family?'<p class="roomLight">No work scheduled here.</p>':'')+(t?btn('leaveTask',icon('walk',18)+'Return to the walk','secondary'):''));
 }
 case 'feedGroup':{
   const item=roomItems()[s.item];
   const group=pensFor(item).map(p=>btn('showPen:'+p,p,'groupPen'+(item.adjustments?.[p]?' adjusted':''))).join('');
   return sheet(item.batch+' · Feed change','<div class="groupPens">'+group+'</div>',item.extent);
 }
 case 'kind':return sheet(category[s.kind],group(roomItems().filter(i=>i.kind===s.kind&&!i.resolved)),r.name);
 case 'penItems':return sheet('Also at '+s.pen,group(roomItems().filter(i=>onPen(i,s.pen)&&!i.resolved)),r.name);
 case 'item':return detailFor(roomItems()[s.item]);
 case 'note':return sheet('Add a pen note','<label class="noteBox">'+r.name+' · '+s.pen+'<textarea maxlength="180" rows="3" placeholder="What should the next person know?" id="newNote"></textarea></label><p class="formError" role="alert"></p>','','','<div class="confirmFoot">'+btn('saveNote','Save note','primary')+'</div>');
 case 'confirmWalk':{
   const left=openItems(w),text=left.length?countText(left.length,'item')+' will stay open until resolved.':w.items.some(i=>i.kind==='eye')?'Watch items stay on the pens for the next round.':'Record this round as complete.';
   return confirmation('Finish this walk?',text,'endWalk','Finish walk',left.map(penItemLine).join(''));
 }
 case 'remaining':return sheet('Still open',group(openItems(w)),r.name);
 case 'cover':{
   const index=s.takeIndex,job=v.jobs[index];
   const items=job?[job.name]:[...v.jobs.filter(j=>!ownJob(j)&&!j.done).map(j=>j.name),...(w&&!walkForYou()&&!closedWalk(w)?['Room walk']:[])];
   return confirmation('Pick up this work?',items.join(' · ')+' in '+r.name+'. Existing results will stay in place.','take','Add to my work');
 }
 case 'summary':{
   const job=v.jobs[s.reviewTask];
   return sheet(job.name,Object.entries(job.results).map(([p,m])=>'<div class="historyRow"><strong>'+p+'</strong>'+m+'</div>').join('')||(job.ended?'<p class="roomLight">No checks recorded.</p>':'<p class="roomLight">Completed earlier today.</p>'),job.batch+(job.ended?' · Ended at ':' · Complete at ')+job.done);
 }
 case 'record':return recordSheet(t);
 case 'dose':{
   const planned=examplePen(ui.selected,s.pen)?.dose;
   return confirmation('Confirm mating',s.pen+' · '+t.batch+' · '+s.dose+(planned&&planned!==s.dose?' replaces the planned dose '+planned+'.':''),'recorded','Save mating');
 }
 case 'doneTask':{
   const counts={};Object.values(t.results).forEach(a=>counts[a]=(counts[a]||0)+1);
   const next=repeatOf(v,t);
   return confirmation('Finish in '+r.name+'?',t.name+' · '+t.batch+' · '+Object.entries(counts).map(([k,n])=>n+' '+k.toLowerCase()).join(' · ')+(next?'. Next at '+next.time+'.':''),'endTask','Finish in '+displayCode(r));
 }
 }
}
function roomAction(action,a){
 const s=ui.inside,v=inVisit(),w=v?.walk,t=inTask(),pen=s.pen;
 const done=()=>{ui.overlay='';render()};
 const error=msg=>{const el=$('.formError');if(el)el.textContent=msg};
 switch(action){
 case 'exitLayer':if(t)return leavePass();if(pen){s.pen='';return done()}if(s.near){s.near=false;return done()}return pageTo('home');
 case 'allTasks':case 'chooseTask':return openRoomSheet('list');
 case 'floorZoom':s.near=!s.near;return done();
 case 'showPen':case 'pen':
   if(t&&action==='showPen'){s.task=-1}
   s.pen=a;s.near=true;s.notice='';return done();
 case 'closePen':s.focus=pen;s.pen='';return done();
 case 'step':{
   const pens=t?t.targets:floorPens(ui.selected),pos=pens.indexOf(pen);
   if(pens[pos+Number(a)]){s.pen=pens[pos+Number(a)];s.near=true;done()}return;
 }
 case 'notePen':openRoomSheet('note');$('#newNote')?.focus();return;
 case 'saveNote':{
   const msg=$('#newNote').value.trim();
   if(!msg)return error('Write a note before saving.');
   const content=msg.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
   const it={kind:'note',pen,name:'Pen note',detail:content};
   if(w)w.items.push(it);
   else{(P.notes??={});(P.notes[ui.selected]??=[]).push(it)}
   return done();
 }
 case 'take':{
   if(s.takeIndex>=0){
     const job=v.jobs[s.takeIndex];job.by=['You'];v.taken=true;v.needsCover=false;
     ui.filter='You';ui.overlay='';return openTask(s.takeIndex);
   }
   takeOver(v);s.notice='Added to my work';return done();
 }
 case 'askCover':s.takeIndex=-1;return openRoomSheet('cover');
 case 'feedGroup':s.item=+a;return openRoomSheet('feedGroup');
 case 'kind':s.kind=a;return openRoomSheet('kind');
 case 'item':s.item=Number(a);return openRoomSheet('item');
 case 'penItems':return openRoomSheet('penItems');
 case 'finishWalk':if(!w||!walkForYou())return;return openRoomSheet(w.done?'remaining':'confirmWalk');
 case 'endWalk':if(w&&walkForYou()){w.done=P.scene.time;resolveCurrent(v);leavePass(openItems(w).length?'Walk recorded · Follow-up needed':'Walk complete')}return;
 case 'removeMeasure':{
   if(!walkForYou())return;
   const it=w.items[s.item];it.values.splice(Number(a),1);delete it.resolved;resolveCurrent(v);drawPop();return;
 }
 case 'resolve':case 'unresolve':{
   if(!walkForYou())return;
   const it=w.items[Number(a)];if(!it||!actionable(it))return;
   if(action==='unresolve'){delete it.resolved;if(it.values)it.values.pop();s.notice='Reopened';resolveCurrent(v);return done()}
   if(it.kind==='ruler'){
     const value=Number($('#sampleValue').value);
     if(!Number.isFinite(value)||value<=0||value>99)return error('Enter a measurement in millimetres.');
     it.values.push({pen:$('#samplePen').value,value});
     if(it.values.length<it.target){drawPop();return}
   }
   it.resolved=P.scene.time;s.notice=it.kind==='wrench'?'Repair recorded':it.name+' recorded';
   resolveCurrent(v);return done();
 }
 case 'task':return openTask(Number(a),pen);
 case 'leaveTask':return leavePass();
 case 'answer':{
   if(!t||!t.targets.includes(pen)||t.results[pen])return;
   if(['breed','process','vac'].includes(t.kind)||t.kind==='farrow'&&+a===1)return openRoomSheet('record');
   return saveAnswer(choices[t.kind][Number(a)]);
 }
 case 'doseCode':s.dose=a;return openRoomSheet('dose');
 case 'recorded':return saveAnswer(t.kind==='breed'?'Bred · '+s.dose:t.kind==='process'?'Processed':'Vaccinated');
 case 'born':{
   const n=[0,1].map(i=>$('#born'+i).value);
   if(n.some(x=>!/^\d{1,2}$/.test(x))||n.reduce((a,b)=>a+(+b),0)<1)return error('Enter the number born in each field.');
   return saveAnswer(n[0]+' live · '+n[1]+' stillborn');
 }
 case 'undoResult':return undoAnswer();
 case 'continueTask':{
   const left=leftOf(t),order=t.targets;
   s.pen=left.find(p=>order.indexOf(p)>order.indexOf(pen))||left[0]||order.at(-1);s.near=true;return done();
 }
 case 'finishTask':if(!leftOf(t).length)return openRoomSheet('doneTask');return;
 case 'endTask':if(!leftOf(t).length){
   t.done=P.scene.time;resolveCurrent(v);
   const next=repeatOf(v,t);
   return leavePass(t.name+' done here'+(next?' · Next at '+next.time:''));
 }return;
 }
}
