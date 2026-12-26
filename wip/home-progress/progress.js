// Room-preview study. Compare a room list, a next-action layout and a timeline
// on the same farm, with ?variant=visit|focus|timeline. All records are local.
const reviewParams=new URLSearchParams(location.search);
const studies={door:'At the door',visit:'Room summary',focus:'Next action',timeline:'By time'};
let styleId=Object.hasOwn(studies,reviewParams.get('variant'))?reviewParams.get('variant'):'door';
const compareMode=reviewParams.has('compare');
const period=v=>v.at<720?'Morning':'Afternoon';
const program=t=>P.programs[t.program];
const windowDay=t=>program(t).day?'Day '+program(t).day+' of '+program(t).days:'';
const unitFor=t=>['farrow','process'].includes(t.kind)?'litter':t.kind==='vac'?'pig':'sow';
function occurrences(series){
 return series.rounds.map(round=>({...round,rooms:round.entries.map(({id,index})=>{
   const v=visitBy(id);return {v,t:v.jobs[index],r:P.room(v.code),index};
 })}));
}
function coverage(jobs){
 const planned=jobs.reduce((n,t)=>n+t.targets.length,0);
 const recorded=jobs.reduce((n,t)=>n+progressOf(t),0);
 return {planned,recorded,left:planned-recorded,closed:jobs.every(t=>t.done)};
}
function setLaterEligibility(v,t,pen,returned){
 // A sow that has left the batch cannot receive the afternoon check. Keep
 // existing answers intact if a morning record is revisited later in the day.
 for(const laterVisit of P.visits.filter(x=>x.code===v.code&&x.at>v.at)){
   const job=laterVisit.jobs.find(j=>j.program===t.program);
   if(!job||job.results[pen]||(job.done&&!job.noTargets))continue;
   job.planned??=[...job.targets];
   if(!job.planned.includes(pen))continue;
   if(returned)job.targets=job.targets.filter(p=>p!==pen);
   else job.targets=job.planned.filter(p=>job.targets.includes(p)||p===pen);
   job.noTargets=!job.targets.length;
   job.cancelled=job.noTargets;
   job.done=job.cancelled?P.scene.time:'';
   resolveCurrent(laterVisit);
 }
}
const track=(n,total,extra='')=>'<span class="lineMeter '+extra+'" aria-hidden="true"><i style="width:'+(total?100*n/total:0)+'%"></i></span>';
function whoText(people){
 return people.map(n=>'<span aria-label="'+n+'" class="'+(n===ui.filter?'mine':'')+'">'+n+'</span>').join(' + ');
}
const mutedJoin=parts=>parts.filter(Boolean).join('<span class="sep"> · </span>');
function roomProgress(jobs){
 const {planned,recorded}=coverage(jobs);
 const checks=jobs.every(j=>['heat','preg','return'].includes(j.kind));
 return recorded+' of '+planned+(checks?' checks':' actions')+' recorded';
}
function productionRow(v,t,style){
 const n=progressOf(t),all=t.targets.length,after=repeatOf(v,t),day=windowDay(t);
 const people=whoText(t.by),done=!!t.done;
 const caption=t.ended?'Ended · '+n+' of '+all+' recorded':done?
   (after?'Next at '+after.time:'Done at '+t.done):n===all?'Ready to finish':day;
 const taskIcon='<span class="typeIcon type-'+t.kind+'">'+icon(t.kind,21,1.85)+'</span>';
 const full=roundName(v,t)+' · '+t.batch+' · '+(day?day+' · ':'')+jobProgress(t)+' · '+namesFor(t.by)+(after?' · Next at '+after.time:'');
 const stat=done&&!t.ended?'<span class="doneStamp">'+tick()+'</span>':
   '<span class="rowCount">'+n+' <em>/ '+all+'</em>'+track(n,all)+'</span>';
 const info=mutedJoin([t.batch,caption,people]);
 const lead=style==='focus'?'<span class="stampBatch">'+t.batch+'</span>':style==='timeline'?'<span class="timeDot"></span>':taskIcon;
 const copy=style==='focus'?mutedJoin([caption,people]):info;
 const main='<span class="taskNames"><strong>'+t.name+'</strong><small>'+copy+'</small></span>';
 return btn('detail:'+v.jobs.indexOf(t),lead+main+stat+icon('right',17),
  'visitRow isJob jobRow'+(done?' recorded':'')+(t.by.includes(ui.filter)?' highlighted':''),full);
}
function walkBand(v){
 const w=v.walk;if(!w)return '';
 const done=closedWalk(w),prep=prepFor(v),next=repeatOf(v,null);
 const label=w.done&&!done?'Walk follow-up':done?'Walk complete':'Room walk';
 const note=done?next?'Again at '+next.time:'Finished at '+w.done:prep||(!v.jobs.length&&next?'Again at '+next.time:'');
 const categories=Object.entries(walkCounts(w)).sort(([a],[b])=>['dose','wrench','feed','ruler','eye','note'].indexOf(a)-['dose','wrench','feed','ruler','eye','note'].indexOf(b));
 const shown=categories.length>3?categories.slice(0,2):categories;
 const stats=done?tick():!shown.length?'':'<span class="walkIcons">'+shown.map(([k,n])=>'<span title="'+category[k]+'" aria-label="'+category[k]+' '+n+'">'+symbol(k,16)+n+'</span>').join('')+(shown.length<categories.length?'<span class="extraTypes" aria-label="More categories">+'+(categories.length-shown.length)+'</span>':'')+'</span>';
 const subtitle=note?'<small>'+(prep?icon('bag',14):icon('clock',14))+note+'</small>':'';
 const content='<span class="walkMark">'+icon('walk',22)+'</span><span class="walkText"><span><strong>'+label+'</strong> · '+whoText([w.by])+'</span>'+subtitle+'</span>'+
  (stats?'<span class="walkState">'+stats+'</span>':'')+icon('right',16);
 return btn('walkPreview',content,'visitRow isWalk walkBand'+(w.by===ui.filter?' highlighted':'')+(done?' recorded':''),label+' · '+w.by+', view walk details');
}
function walkPreview(){
 const v=currentVisit(ui.selected),r=P.room(v.code),w=v.walk;
 const next=repeatOf(v,null),prep=prepFor(v);
 const groups={};
 for(const it of w.items)if(!it.resolved)(groups[it.kind]??=[]).push(it);
 const rows=['dose','wrench','feed','ruler','eye','note'].filter(kind=>groups[kind]).map(kind=>{
   const items=groups[kind],count=items.length;
   const spots=[...new Set(items.map(i=>i.batch||i.pen).filter(Boolean))];
   const label=kind==='dose'?countText(count,'treatment'):kind==='feed'?countText(count,'feed change'):kind==='eye'?countText(count,'pig')+' to watch':kind==='note'?countText(count,'note'):items[0].name;
   const hint=kind==='eye'?[...new Set(items.map(i=>i.name))].join(' · '):spots.join(' · ');
   return '<div class="walkPreviewItem">'+itemIcon(kind)+row(label,hint)+'</div>';
 }).join('');
 const items=rows||'<p class="walkPlain">'+(w.done?'No items left open.':'No flagged pens on this walk.')+'</p>';
 const again=next?'<p class="walkAgain">'+icon('clock',17)+'Next walk at '+next.time+'</p>':'';
 return sheet('Room walk',(prep?'<p class="walkPrep">'+icon('bag',18)+prep+'</p>':'')+items+again,
   r.name+' · '+(w.done?'Recorded '+w.done:v.time)+' · '+w.by,'walkPreview','<div class="confirmFoot">'+btn('enter','Enter room '+icon('next',18),'primary')+'</div>');
}
function workload(t){
 const left=t.targets.length-progressOf(t);
 const noun=unitFor(t);
 if(t.ended)return progressOf(t)+' of '+t.targets.length+' recorded · Ended';
 if(t.done)return 'Done '+t.done;
 if(!left)return 'Review results';
 const action={preg:'scan',heat:'check',return:'check',process:'process',breed:'breed',vac:'vaccinate',farrow:'check'}[t.kind];
 return countText(left,noun)+(left<t.targets.length?' left':' to '+action);
}
function variantDoor(v,jobs){
 const stat=coverage(jobs);
 const terms=jobs.every(t=>['preg','heat','return'].includes(t.kind))?'check':'action';
 const label=terms+(stat.planned===1?'':'s');

 const progress=stat.recorded+' of '+stat.planned+' '+label+' recorded';
 const heading=jobs.length?'<div class="summaryLine" data-count="'+stat.recorded+' of '+stat.planned+'"><span>'+progress+'</span>'+track(stat.recorded,stat.planned)+'</div>':'';
 const lines=jobs.map(t=>{
   const next=repeatOf(v,t);
   const desc=t.done&&next?(later(next)?'Done · Next at ':'Done · Due again ')+next.time:
    mutedJoin([t.kind==='return'&&!t.done&&windowDay(t),workload(t)]);
   const status=t.done&&!t.ended?'<span class="doneStamp">'+tick()+'</span>':icon(t.kind,21,1.9);
   const name='<span class="titleTask"><strong>'+t.name+'</strong><span>'+t.batch+'</span></span>';
   const people=owners(t.by);
   return btn('detail:'+v.jobs.indexOf(t),'<span class="typeIcon type-'+t.kind+'">'+status+'</span>'+
    '<span class="taskNames">'+name+'<small>'+desc+'</small></span>'+people+icon('right',17),
    'visitRow isJob jobRow'+(t.done?' recorded':'')+(t.by.includes(ui.filter)?' highlighted':''),
    roundName(v,t)+' · '+t.batch+' · '+(windowDay(t)?windowDay(t)+' · ':'')+(t.ended?workload(t):jobProgress(t))+' · '+namesFor(t.by)+(next?' · Next at '+next.time:''));
 }).join('');
 return heading+lines+walkBand(v);
}
function variantVisit(v,jobs){
 const stat=coverage(jobs);
 return (jobs.length?'<div class="summaryLine"><span>'+roomProgress(jobs)+'</span>'+track(stat.recorded,stat.planned)+'</div>':'')+
  jobs.map(t=>productionRow(v,t,'visit')).join('')+walkBand(v);
}
function variantFocus(v,jobs){
 const top=jobs.find(t=>!t.done&&t.by.includes(ui.filter))||jobs.find(t=>!t.done);
 const rest=jobs.filter(t=>t!==top);
 const first=top?btn('detail:'+v.jobs.indexOf(top),'<span class="focusText"><small>'+mutedJoin([top.batch,windowDay(top),whoText(top.by)])+'</small><strong>'+top.name+'</strong><span>'+jobProgress(top)+'</span></span>'+
 '<span class="focusLeft">'+(leftOf(top).length?'<b>'+leftOf(top).length+'</b> left':tick())+'</span>'+icon('right',18),'visitRow isJob spotlight'+(top.by.includes(ui.filter)?' highlighted':'')):'';
 return first+rest.map(t=>productionRow(v,t,'focus')).join('')+walkBand(v);
}
function variantTimeline(v,jobs){
 const time=v.when||v.time,after=activeAt(v.code,everyone).next;
 const foot=after?'<div class="timeFoot">'+icon('clock',15)+after.time+' · '+jobTitle(after)+'</div>':'';
 return '<div class="chron"><span class="chronTime">'+time+'</span><div>'+jobs.map(t=>productionRow(v,t,'timeline')).join('')+walkBand(v)+'</div></div>'+foot;
}
function preview(){
 const r=P.room(ui.selected),a=activeAt(r.code,everyone),v=currentVisit(r.code);
 const done=!a.open.length, jobs=(v?.jobs||[]).filter(t=>!t.cancelled);
 const time=v?(v.when||v.time):'';
 let body='',sub=areaName(r);
 if(r.locked)body='<div class="access">'+icon('lock',18)+'Only Tom can enter Nursery 3.</div>';
 else if(!v||done){
   if(a.done.length)sub=period(v)+' · '+(jobs.some(t=>t.ended)?'Closed ':'Finished ')+a.done.at(-1).done;
   if(a.next){
     body='<div class="resumeLine">'+icon('clock',21)+row((a.next.who.includes('You')?'Return at ':'Scheduled at ')+a.next.time,
      [a.next.jobs.length?jobTitle(a.next):'',a.next.walk?'Room walk':''].filter(Boolean).join(' · '))+owners(a.next.who)+'</div>';
   }else if(a.done.length){
     const ended=jobs.some(t=>t.ended);
     body='<div class="resumeLine">'+(ended?icon('info',20):tick())+(ended?'No more visits today':'Done for today')+'</div>';
   }else body='<p class="clearRoom">No visits planned today</p>';
   if(jobs.length)body+=btn('pastWork',icon('list',17)+period(v)+' results'+icon('right',15),'historyLink');
 }else{
   sub=styleId==='timeline'&&jobs.length?roomProgress(jobs):period(v)+' · '+time;
   if(v.needsCover)body+='<div class="transfer">'+icon('team',17)+'Rosa left early · Needs cover</div>';
   if(ui.visitId===a.next?.id&&a.next)body+='<div class="transfer">'+icon('clock',15)+'Later at '+a.next.time+' · '+jobTitle(a.next)+'</div>';
   body+=({door:variantDoor,visit:variantVisit,focus:variantFocus,timeline:variantTimeline})[styleId](v,jobs);
   // When visits overlap, change the round in the header. Keep its name above the jobs.
   if(a.open.length>1){
     const alt=a.open.find(x=>x.id!==v.id);
     const nextLabel=period(alt)===period(v)?alt.time:period(alt);
     sub=btn('visit:'+alt.id,period(v)+' · '+time+icon('swap',15)+nextLabel,'roundSwitch',
       'Showing '+period(v)+' at '+time+'. Switch to '+period(alt)+' at '+alt.time);
   }
 }
 const title=codeSign(r)+(sub.startsWith('<button')?'<div class="roundStack"><strong>'+r.name+'</strong>'+sub+'</div>':row(r.name,sub))+btn('unpick',icon('close',20),'iconBtn close','Close room preview');
 const entry=r.locked?'':'<div class="entryActions">'+btn('enter','Enter room '+icon('next',19),'primary','Enter '+r.name)+'</div>';
 return '<section class="roomDock briefingDock view-'+styleId+(jobs.length>=3?' busy':'')+'" aria-label="Room preview"><div class="handle" data-go="unpick"><i></i></div><div class="roomHeading">'+title+'</div><div class="previewScroll" tabindex="0">'+body+'</div>'+entry+'</section>';
}
function fitPreview(){
 const dock=$('.briefingDock');if(!dock)return;
 dock.classList.remove('tight','stacked','limited');
 const sc=dock.querySelector('.previewScroll');
 const saved=dock.querySelector('.roomHeading small[data-standard]');
 if(saved)saved.textContent=saved.dataset.standard;
 if(sc.scrollHeight>sc.clientHeight+1)dock.classList.add('tight');
 if(sc.scrollHeight>sc.clientHeight+1)dock.classList.add('stacked');
 if(sc.scrollHeight>sc.clientHeight+1){
   dock.classList.add('limited');
   const caption=dock.querySelector('.roomHeading small'),summary=dock.querySelector('.summaryLine');
   if(caption&&summary?.dataset.count){
     caption.dataset.standard??=caption.textContent;
     caption.textContent=caption.dataset.standard+' · '+summary.dataset.count+' done';
   }
 }
}

// Task scope is explicit. Visits are only locations where an occurrence can be done.
function taskScope(){
 const d=ui.detail,v=visitBy(d.id),t=v.jobs[d.index],series=program(t);
 const rounds=occurrences(series);
 const round=rounds.find(x=>x.pass===t.pass);
 const bookings=rounds.flatMap(x=>x.rooms);
 return {v,t,series,round,rounds,bookings,stats:coverage(round.rooms.map(x=>x.t))};
}
function dayTimeline(series){
 if(!series.days)return '';
 // Position in the planned window, never used to infer completed days.
 return '<div class="days"><span>'+Array.from({length:series.days},(_,i)=>
 '<i class="'+(i+1===series.day?'todayMark':i+1<series.day?'earlier':'')+'"></i>').join('')+'</span>Day '+series.day+' of '+series.days+'</div>';
}
const phraseFor=t=>({heat:'checked',return:'checked',preg:'scanned',breed:'bred',vac:'vaccinated',process:'processed',farrow:'checked'})[t.kind];
function roomBreakdown({v,t,r},here){
 const n=progressOf(t),total=t.targets.length;
 const meta=mutedJoin([t.ended?'Ended':t.done?'Done '+t.done:v.when||v.time,namesFor(t.by)]);
 return btn('taskRoom:'+v.id,codeSign(r)+row(r.name,meta)+
   '<span class="rowCount">'+n+' <em>/ '+total+'</em>'+track(n,total)+'</span>'+icon('right',18),
   'taskRoom'+(v.id===here?' isHere':''),'Show '+r.name+' on map, '+n+' of '+total+' '+phraseFor(t));
}
function remainingScope(round,series,stats){
 const open=round.rooms.filter(x=>progressOf(x.t)<x.t.targets.length);
 const scope=open.length===1?' in '+open[0].r.name:' across '+countText(open.length,'room');
 return stats.left+' '+(series.ended?'unrecorded':'remaining')+scope;
}
function taskPage(){
 const {v,t,series,round,rounds,stats,bookings}=taskScope();
 const place=P.room(v.code),allDone=bookings.every(({t})=>!!t.done);

 const others=round.rooms.filter(x=>x.v.id!==v.id&&!x.t.done);
 const due=rounds.filter(x=>x.pass!==round.pass);

 const mainLabel=stats.closed?(series.ended?round.pass+' results':round.pass+' complete'):round.pass==='Today'?'Today':round.pass+' round';
 const head='<header class="taskNav">'+btn('taskBack',icon('left',19)+place.name,'taskReturn','Back to '+place.name)+'<span>'+t.batch+'</span></header>';
 const title='<div class="taskDisplay"><span class="typeIcon type-'+t.kind+'">'+icon(t.kind,26,1.9)+'</span><h1>'+t.name+'</h1></div>';
 const gauge='<section class="checkStats">'+dayTimeline(series)+
   '<div class="currentPass">'+icon(round.pass==='Morning'?'sunrise':'sun',18)+mainLabel+'</div>'+
   '<h2>'+stats.recorded+' of '+stats.planned+' <span>'+unitFor(t)+(stats.planned===1?'':'s')+' '+phraseFor(t)+'</span></h2>'+
   track(stats.recorded,stats.planned)+
   (stats.left?'<p>'+remainingScope(round,series,stats)+'</p>':
   '<p>'+(stats.closed?'All results recorded':'Finish the round in each room')+'</p>')+'</section>';
 const results=round.rooms.some(x=>Object.keys(x.t.results).length)?btn('answered','Results'+icon('right',15),'resultsLink','View recorded results'):'';
 const breakdown='<section class="detailGroup"><div class="detailCaption"><h2>By room</h2>'+results+'</div><div class="roomGroup">'+round.rooms.map(x=>roomBreakdown(x,v.id)).join('')+'</div></section>';
 let times='';
 if(due.some(x=>x.rooms.some(y=>y.v.code===v.code))&&!series.ended){
   times='<section class="detailGroup daySchedule"><h2>Today in '+place.name+'</h2><div class="dayPlan">'+rounds.filter(x=>x.rooms.some(y=>y.v.code===v.code)).map(x=>{
     const local=x.rooms.find(y=>y.v.code===v.code);
     const waiting=later(local.v);
     const label=local.t.noTargets?'No checks due':local.t.done?'Complete':waiting?'Scheduled':progressOf(local.t)?'In progress':local.v.at<=rightNow()?'Due':'Planned';
     const note=local.v.time;
     return '<div class="timeSlot'+(x.pass===t.pass?' currentSlot':'')+'">'+icon(local?.t.done?'check':waiting?'clock':'sunrise',19)+row(x.pass+' · '+note,'')+'<span>'+label+'</span></div>';
   }).join('')+'</div></section>';
 }

 
 const primary=!t.done?btn('startHere',(!ownJob(t)?'Pick up in ':!leftOf(t).length?'Review in ':progressOf(t)?'Resume in ':'Start in ')+place.name+icon('next',20),'primary'):
   others.length?btn('taskRoom:'+others[0].v.id,'View '+others[0].r.name+icon('next',20),'primary'):
   btn('taskBack','Back to '+place.name+icon('next',20),'primary');
 const end=!series.ended&&(!allDone||series.days>series.day)?btn('endReview','End task','reviewEnd',bookings.length>1?'End task across all rooms and rounds':'End task'):'';
 const ended=series.ended?'<div class="endedNote">'+icon('info',18)+'Ended at '+series.ended+' for all rooms. Results saved.</div>':'';
 return '<div class="page taskPage">'+statusBar()+head+'<div class="taskBody">'+title+ended+gauge+breakdown+times+
   '</div><div class="taskFoot">'+primary+end+'</div></div>';
}
function previousSheet(){
 const v=currentVisit(ui.selected);
 const items=v.jobs.filter(t=>!t.cancelled).map(t=>btn('detail:'+v.jobs.indexOf(t),
  '<span class="typeIcon type-'+t.kind+'">'+icon(t.kind,20)+'</span>'+row(t.name+' · '+t.batch,progressOf(t)+' of '+t.targets.length+' recorded'+(t.ended?' · Ended':''))+icon('right',18),'taskRoom')).join('');
 return sheet(period(v)+' results',items,P.room(v.code).name);
}
function answeredSheet(){
 const {round,t}=taskScope();
 const rows=round.rooms.map(({t:j,r})=>{
  const records=Object.entries(j.results).map(([p,answer])=>'<div class="historyRow"><strong>'+p+(j.subjects[p]?' · '+j.subjects[p]:'')+'</strong>'+answer+'</div>').join('');
  return '<section class="answers"><h3>'+r.name+'</h3>'+(records||'<p>'+(j.done&&!j.ended?'Completed earlier. Individual results unavailable.':'No results recorded.')+'</p>')+'</section>';
 }).join('');
 return sheet('Recorded results',rows,t.batch+' · '+t.name+' · '+round.pass);
}
function endReviewSheet(){
 const {t,series,bookings}=taskScope();
 const rooms=[...new Set(bookings.map(x=>x.r.name))];
 const current=coverage(bookings.filter(x=>!later(x.v)&&!x.t.cancelled).map(x=>x.t));
 const laterToday=bookings.filter(x=>later(x.v)&&!x.t.done);
 const extra=series.days-series.day;
 const consequence= current.left?current.left+' '+(current.left===1?'result stays':'results stay')+' unrecorded.':'All current results are saved.';
 const stop=laterToday.length?'The '+laterToday[0].v.time+' round'+(extra?' and the remaining '+countText(extra,'day'):'')+' will be cancelled.':
   extra?'The remaining '+countText(extra,'day')+' will be cancelled.':'This will close the task for everyone assigned.';
 const content='<div class="endDetails"><p>'+t.batch+' · '+rooms.join(' and ')+'</p><strong>'+current.recorded+' of '+current.planned+' recorded today</strong><p>'+consequence+' '+stop+'</p></div><p class="safetyCopy">Saved results, room walks and other tasks will stay in place.</p>';
 return sheet('End '+t.name.toLowerCase()+'?',content,'','endReview','<div class="endFoot">'+
  btn('dismiss','Keep task open','cancelEnd')+btn('endSeries',rooms.length>1?'End for all rooms':'End task','endConfirm')+'</div>');
}
function endSeries(){
 if(ui.overlay!=='endReview'||ui.page!=='task')return;
 const {series,bookings}=taskScope();
 if(series.ended)return;
 series.ended=P.scene.time;
 for(const {v,t} of bookings){
   if(t.done)continue;
   t.ended=true;t.done=P.scene.time;
   t.cancelled=later(v)&&!progressOf(t);
   resolveCurrent(v);
 }
 ui.overlay='';ui.detail.scroll=0;drawSidebar();render();announce('Task ended. Saved records kept.');
}
function studySwitcher(){
 if(!compareMode)return '';
 return '<div class="studyTools">'+btn('design:-1',icon('left',17),'','Previous design')+'<strong>'+studies[styleId]+'</strong>'+btn('design:1',icon('right',17),'','Next design')+'</div>';
}
function swapStudy(step){
 const keys=Object.keys(studies);
 styleId=keys[(keys.indexOf(styleId)+step+keys.length)%keys.length];
 const url=new URL(location.href);url.searchParams.set('variant',styleId);
 try{history.replaceState(null,'',url)}catch{}
 drawSidebar();render();if(ui.selected&&ui.page==='home')paintCam(focusedCamera(ui.selected));
}
document.addEventListener('keydown',e=>{
 if(!compareMode||ui.overlay||ui.page!=='home'||e.target.matches('input,textarea,select,[contenteditable]'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();swapStudy(e.key==='ArrowRight'?1:-1)}
});
function progressAction(action,arg){
 switch(action){
 case 'design':swapStudy(+arg);break;
 case 'detail':{
   const v=currentVisit(ui.selected),t=v?.jobs[Number(arg)];
   if(!t||t.cancelled||P.room(ui.selected).locked)break;
   ui.detail={id:v.id,index:Number(arg),scrolled:$('.previewScroll')?.scrollTop||0};
   ui.visitId=v.id;silenceStop();pageTo('task');break;
 }
 case 'taskRoom':{
   const v=visitBy(arg);if(!v)break;
   if(v.code===ui.selected&&v.id===ui.detail.id)go('taskBack');
   else showRoom(v.code,v.id,true);
   break;
 }
 case 'taskBack':pageTo('home');if($('.previewScroll'))$('.previewScroll').scrollTop=ui.detail?.scrolled||0;break;
 case 'startHere':{
   const {v,t}=taskScope();
   if(t.done||later(v)||P.room(v.code).locked)break;
   ui.selected=v.code;ui.visitId=v.id;
   ui.inside={id:v.id,task:-1,pen:'',near:false,notice:'',kind:'',item:null,undo:null};
   ui.seen=true;
   if(!ownJob(t)){pageTo('entry');openTask(ui.detail.index)}
   else {ui.page='entry';openTask(ui.detail.index)}
   break;
 }
 case 'walkPreview':case 'pastWork':case 'answered':lastFocus=document.activeElement;ui.overlay=action;drawPop();break;
 case 'endReview':ui.detail.scroll=$('.taskBody').scrollTop;lastFocus=document.activeElement;ui.overlay='endReview';drawPop();break;
 case 'endSeries':endSeries();break;
 default:return false;
 }
 return true;
}
