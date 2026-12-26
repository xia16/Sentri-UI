const batch=b=>'<span class="batch">'+b+'</span>';
const foldIcon=key=>icon(ui.folds[key]?'down':'up',17);
function part(key,heading,content,cls=''){
 const closed=!!ui.folds[key];
 return '<section class="piece '+cls+(closed?' folded':'')+'" data-part="'+key+'">'+btn('fold:'+key,heading+foldIcon(key),'pieceTop','','aria-expanded="'+(!closed)+'"')+(closed?'':'<div class="pieceBody">'+content+'</div>')+'</section>';
}
function packing(){
 const n=ui.packed.filter(Boolean).length;
 return part('bring',icon('bag',20)+'<strong>Bring</strong><small>'+(n===P.bring.length?tick()+' Packed':n+' of '+P.bring.length+' packed')+'</small>',P.bring.map((obj,i)=>btn('pack:'+i,'<span class="box">'+(ui.packed[i]?tick():'')+'</span>'+row(obj.name,obj.why),'supply '+(ui.packed[i]?'packed':''),(ui.packed[i]?'Unpack ':'Pack ')+obj.name,'aria-pressed="'+!!ui.packed[i]+'"')).join(''),'bring');
}
function insight(key){
 const lines=stockExamples.map(d=>'<div class="stockRow">'+row(d.id+' · '+d.breed,'Boar '+d.boar)+'<b>'+countText(remainingDoses(d.id),'dose')+'</b></div>').join('');
 return sheet(stockTotal()+' semen doses',lines,'Service 1 · Cooler');
}
const stamp=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
const tagged=s=>s.replace(/\bB\d+\b/g,batch);
function standup(){
 const people=P.people.map(p=>btn('filter:'+p.name,
   '<span class="rosterName">'+p.name+'<small>'+p.area+'</small></span><span class="role">'+tagged(p.line)+'</span>'+icon('right',16),'teammate','Show '+p.name+' on the map')).join('');
 const access=P.rule?'<div class="rule">'+icon('lock',18)+'<span>'+P.rule+'</span></div>':'';
 const picked=P.visits.filter(v=>v.taken).map(v=>P.room(v.code).name);
 const update=picked.length?'<div class="planUpdate">'+tick()+'<span>You picked up '+picked.join(' and ')+'.</span></div>':'';
 const who=people?'<div class="byArea"><h3>Who’s where</h3>'+people+'</div>':'';
 return '<div class="standup" data-part="team"><div class="hero"><div class="sky">'+hills()+'</div>'+
 '<div class="letter"><h2>'+tagged(P.headline)+'</h2><p>'+P.summary+'</p>'+update+access+'</div></div>'+who+
 (P.people.length?btn('tab:mine','See my visits'+icon('next',19),'turnPage'):'')+'</div>';
}
function visitPiece(v){
 const r=P.room(v.code),note=v.brief,scope=scopedVisit(v,'You');
 const prod=note.production?'<div class="briefType">Production</div><div class="lineTask">'+batch(note.batch)+'<div class="taskText"><b>'+note.production+'</b><p>'+tagged(note.detail)+'</p>'+(note.stock?btn('info:stock',stockTotal()+' doses in the cooler '+icon('right',16),'stock'):'')+'</div></div>':'';
 const room=note.room?'<div class="briefType">Room task</div><div class="lineTask">'+symbol(note.roomIcon||'wrench',19)+'<div class="taskText">'+note.room+'</div></div>':'';
 const attention=note.insight?'<div class="insightBlock">'+symbol('spark',19)+'<div><strong>Worth a look</strong><p>'+note.insight+'</p></div></div>':'';
 const label=scope?.done?tick()+' Done '+scope.done:v.when||v.time;
 const route=btn('visit:'+v.id,icon('map',17)+'Show on map'+icon('right',16),'toRoom','Show '+r.name+' on map');
 const area=P.large?'<span class="yardNote">'+yardNames[P.barn(r.key).yard]+'</span>':'';
 return part(v.id,'<strong class="visitTitle">'+r.name+area+'</strong><small>'+label+'</small>',prod+room+attention+route,'visit '+r.stage+(scope?.done?' done':''));
}
function myDay(){
 const cover=P.visits.filter(v=>v.taken).map(v=>btn('visit:'+v.id,codeSign(P.room(v.code))+row(P.room(v.code).name,v.done?'Complete':jobTitle(v)+' · Covering')+icon('right',18),'result')).join('');
 return (cover?'<section class="claimed"><h3>Picked up today</h3>'+cover+'</section>':'')+
 ['am','pm'].map((key,i)=>{
   const list=P.briefs.filter(v=>(v.at<720)===(key==='am'));
   if(!list.length)return '';
   const title=icon(i?'sun':'sunrise',20)+'<strong>'+(i?'Afternoon':'Morning')+'</strong>'+foldIcon(key);
   return '<section class="half" data-group="'+key+'">'+btn('fold:'+key,title,'groupLine','','aria-expanded="'+!ui.folds[key]+'"')+
    (ui.folds[key]?'':(!i&&P.bring.length?packing():'')+'<div class="visits">'+list.map(visitPiece).join('')+'</div>')+'</section>';
 }).join('')+btn('myRooms',icon('map',18)+'Back to my map'+icon('next',17),'turnPage');
}
function brief(){
 const mine=ui.tab==='mine',published=P.returned||P.long?'Updated '+scenarios.find(s=>s.id===P.scene.id).time:'Posted 06:45';
 const single=!P.people.length;
 const nav=single?'':'<nav class="briefTabs">'+btn('tab:team',icon('team',17)+'Standup','','','aria-pressed="'+!mine+'"')+
   btn('tab:mine',icon('map',16)+'My visits','','','aria-pressed="'+mine+'"')+'</nav>';
 return '<div class="page brief">'+statusBar()+'<header class="briefHead">'+btn('back',icon('down',21),'iconBtn','Close brief')+
   row('Today’s brief',P.date+' · '+published)+'</header>'+nav+
   '<div id="read" class="read">'+(single?standup()+'<div class="singleBrief">'+P.briefs.map(visitPiece).join('')+'</div>':mine?myDay():standup())+'</div>'+playerBar()+'</div>';
}
function playerBar(){
 const markers=player.starts.slice(1).map(t=>'<i style="left:'+100*t/player.duration+'%"></i>').join('');
 return '<section class="audioPanel" aria-label="Daily brief player"><div class="seeker"><div class="rail"><div id="played"></div>'+markers+'</div>'+
   '<input type="range" id="seek" aria-label="Seek in brief" min="0" step="0.1" max="'+player.duration+'"></div>'+
   '<div class="audioLine">'+btn('chapters',icon('layers',20)+'<span class="stack"><strong id="currentTitle"></strong><small id="audioTime"></small></span>'+icon('up',15),'openChapters','Choose a chapter')+
   btn('previous',icon('prev',20),'skip','Previous chapter')+btn('toggle',icon('play',21),'listen','Play brief')+btn('forward',icon('skip',20),'skip','Next chapter')+'</div></section>';
}
function chapterList(){
 const label=c=>{
   const v=P.visits.find(v=>v.id===c.key);
   return v?(v.when||v.time)+' · '+(v.brief?.insight?'Worth a look':v.brief?.production||'Room task'):c.key==='team'?P.headline:'Before you go';
 };
 const list=P.chapters.map((c,i)=>btn('jump:'+i,
    '<span class="chapterTime">'+stamp(player.starts[i])+'</span>'+row(c.title,label(c))+
    (i===player.index?icon('wave',20):icon('right',16)),'chapter'+(i===player.index?' current':''),'Jump to '+c.title+' at '+stamp(player.starts[i]))).join('');
 return sheet('Brief chapters',list,stamp(player.duration)+' · '+P.chapters.length+' sections','chapters');
}
function followPassage(){
 if(ui.page!=='brief'||player.ended||!ui.follow)return;
 const c=P.chapters[player.index];if(!c)return;
 const v=P.visits.find(v=>v.id===c.key);
 const newTab=c.key==='team'?'team':'mine';
 const key=v?.at>=720?'pm':'am';
 if(ui.tab!==newTab||ui.folds[c.key]||newTab==='mine'&&ui.folds[key]){
   ui.tab=newTab;ui.folds[c.key]=false;if(newTab==='mine')ui.folds[key]=false;
   render();
 }
 const piece=$('[data-part="'+c.key+'"]');
 const sheet=$('#read');
 if(piece&&sheet){
   const y=c.key==='team'||c.key==='bring'?0:sheet.scrollTop+piece.getBoundingClientRect().top-sheet.getBoundingClientRect().top-8;
   sheet.scrollTo({top:y,behavior:motion()?'smooth':'instant'});
 }
}
let lastHeard=-1,scrubbing=false;
function updateAudio(p){
 if(!ui||ui.page!=='brief')return;
 if(p.index!==lastHeard){
   lastHeard=p.index;
   if(!scrubbing)followPassage();
   if(ui.overlay==='chapters'){
     const selected=$('.chapter.current');
     const next=$('[data-go="jump:'+p.index+'"]');
     if(selected&&next&&selected!==next){
       selected.classList.remove('current');next.classList.add('current');
       selected.lastElementChild.outerHTML=icon('right',16);next.lastElementChild.outerHTML=icon('wave',20);
     }
   }
 }
 if(!$('#seek'))return;
 if(!scrubbing)$('#seek').value=p.time;
 const time=scrubbing?Number($('#seek').value):p.time;
 $('#played').style.width=100*time/p.duration+'%';
 const active=p.chapters[scrubbing?Math.max(0,p.starts.findLastIndex(t=>t<=time)):p.index];
 $('#currentTitle').textContent=p.error?'Audio unavailable':p.ended?'Brief finished':active.title;
 $('#audioTime').textContent=stamp(time)+' / '+stamp(p.duration);
 $('#seek').setAttribute('aria-valuetext',stamp(time)+' of '+stamp(p.duration));
 const toggle=$('.audioPanel .listen');
 const label=p.playing?'Pause brief':p.ended?'Replay brief':p.time?'Resume brief':'Play brief';
 if(toggle.getAttribute('aria-label')!==label){
   toggle.setAttribute('aria-label',label);toggle.innerHTML=icon(p.playing?'pause':p.ended?'again':'play',21);
 }
 const current=$('[data-part="'+active.key+'"]');
 const marked=$('.hearing');
 if(marked!==current||p.ended||!p.playing)marked?.classList.remove('hearing');
 if(p.playing&&current)current.classList.add('hearing');
}
const player=new BriefTransport(updateAudio);
document.addEventListener('input',e=>{
 if(e.target.id!=='seek')return;
 scrubbing=true;updateAudio(player);
});
document.addEventListener('change',e=>{
 if(e.target.id!=='seek')return;
 ui.follow=true;scrubbing=false;
 const old=player.index;player.seek(Number(e.target.value));
 if(old===player.index)followPassage();
});
document.addEventListener('pointercancel',e=>{if(e.target.id==='seek'){scrubbing=false;updateAudio(player)}});
