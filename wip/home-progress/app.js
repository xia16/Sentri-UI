const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const announce=text=>{$('#announce').textContent=text};
let lastFocus=null,drag=null,suppress=0;
function chooseScenario(id){
 silenceStop();cancelAnimationFrame(glider);
 P=planFor(id);lastHeard=-1;scrubbing=false;
 const folds={am:P.afterChecks,bring:P.returned};
 for(const v of P.visits)if(v.done)folds[v.id]=true;
 ui={filter:'You',selected:'',page:'home',overlay:'',folds,packed:P.bring.map(()=>P.returned),cam:null,level:0,panned:false,site:siteFor(P),origin:null,tab:'team',follow:false,scroll:{mine:0,team:0}};
 player.load(P.chapters,narration,lengths);
 drawSidebar();render();
}
function timeControls(){
 const time=nextTime();
 return (time?btn('advance:'+time,icon('clock',17)+'Advance to '+time,'advance'):'')+btn('reset',icon('again',16)+'Restart scenario','restart');
}
function drawSidebar(){
 $('#scenes').innerHTML='<div class="reviewBrand">'+mark+'Sentri</div><h1>Room progress</h1><div class="sceneList">'+sceneList(true)+'</div><div class="reviewActions">'+timeControls()+'</div>'+studySwitcher();
}
function sceneList(grouped=false){
 return scenarios.map((s,i)=>(grouped&&[0,4].includes(i)?'<div class="sampleGroup">'+(i===0?'Hillside Farm':'Other layouts')+'</div>':'')+btn('scene:'+s.id,row(s.name,s.note)+(s.id===P.scene.id?tick():''),'scenario',s.name,'aria-pressed="'+(P.scene.id===s.id)+'"')).join('');
}
function render(){
 cancelAnimationFrame(glider);
 $('#screen').innerHTML=({home,brief,entry:roomPage,task:taskPage})[ui.page]();
 if(ui.page==='task')$('.taskBody').scrollTop=ui.detail.scroll||0;
 if(ui.page==='entry'){
   mountFloor();
   for(const sc of document.querySelectorAll('.penRows,.drawerBody')){
     const mask=()=>sc.classList.toggle('hasMore',sc.scrollHeight-sc.scrollTop>sc.clientHeight+4);
     mask();sc.addEventListener('scroll',mask,{passive:true});
   }
 }
 if(ui.page==='home'){
   mountMap();
   const sc=$('.previewScroll');
   if(sc){
     fitPreview();
     const check=()=>sc.classList.toggle('continues',sc.scrollHeight-sc.scrollTop>sc.clientHeight+3);
     sc.addEventListener('scroll',check,{passive:true});check();
   }
 }
 if(ui.page==='brief'){
   $('#read').scrollTop=ui.scroll[ui.tab]||0;
   lastHeard=player.index;updateAudio(player);
 }
 drawPop();
}
function drawPop(){
 const [kind,arg]=ui.overlay.split(':');
 const contents={walkPreview,pastWork:previousSheet,answered:answeredSheet,endReview:endReviewSheet,room:()=>roomSheet(arg),people:filterList,zones:zoneList,chapters:chapterList,info:()=>insight(arg),
   scenes:()=>sheet('Review scenarios',timeControls()+sceneList())};
 $('#pop').innerHTML=contents[kind]?.()||'';
 $('#screen').inert=!!ui.overlay;
 if(kind){
   if(document.activeElement?.matches(':focus-visible')||document.documentElement.classList.contains('usingKeys'))$('#pop .close, #pop .whoChoice[aria-pressed=true]')?.focus({preventScroll:true});
   $('.chapter.current')?.scrollIntoView({block:'nearest'});
 }else if(lastFocus?.isConnected){lastFocus.focus({preventScroll:true});lastFocus=null}
}
function pageTo(page){
 if(ui.page==='brief'&&page!=='brief'){ui.follow=false;player.pause()}
 ui.page=page;ui.overlay='';render();
}
function browsePerson(person){
 if(person!=='You'&&!P.people.some(p=>p.name===person))return;
 const scroll=$('.previewScroll')?.scrollTop;
 ui.filter=person;
 pageTo('home');
 if(scroll&&$('.previewScroll'))$('.previewScroll').scrollTop=scroll;
 announce('Highlighting '+scopeName());
}
function go(action){
 const [what,...args]=action.split(':'),a=args.join(':');
 if($('#read'))ui.scroll[ui.tab]=$('#read').scrollTop;
 if(['room','locate','visit','enter','brief','listen','advance','toggle','reset','scene'].includes(what))silenceStop();
 if(['brief','listen','enter','playStop'].includes(what))ui.seen=true;
 if(progressAction(what,a))return;
 switch(what){
 case 'advance':resumeAt(a);return;
 case 'toward':goToward(a);return;
 case 'myRooms':ui.selected='';browsePerson('You');return;
 case 'reset':case 'scene':chooseScenario(a||P.scene.id);return;
 case 'brief':case 'listen':
   ui.follow=what==='listen';
   if(what==='brief'){ui.tab='team';ui.scroll.team=0}
   pageTo('brief');
   if(what==='listen'){player.play();followPassage()}
   if(motion())$('.brief')?.animate([{transform:'translateY(16%)',opacity:.58},{transform:'none',opacity:1}],{duration:225,easing:'ease-out'});
   return;
 case 'people':case 'scenes':case 'info':case 'chapters':case 'zones':
   if(what!=='chapters'&&player.playing)player.pause();
   lastFocus=document.activeElement;ui.overlay=action;drawPop();return;
 case 'dismiss':ui.overlay='';drawPop();return;
 case 'back':
   if(ui.overlay)return go('dismiss');
   if(ui.page==='task')return go('taskBack');
   if(ui.page==='entry')return roomAction('exitLayer','');
   if(ui.page==='home'){
     if(ui.selected)clearRoom();else if(ui.level)toggleScale();return;
   }
   pageTo('home');return;
 case 'farm':pageTo('home');return;
 case 'playStop':toggleStop(nextPersonal());return;
 case 'filter':browsePerson(a);return;
 case 'room':showRoom(a);return;
 case 'locate':showRoom(a,'',true);return;
 case 'visit':{
   const v=P.visits.find(v=>v.id===a);
   showRoom(v.code,v.id,true);return;
 }
 case 'enter':if(ui.selected&&!P.room(ui.selected).locked)enterRoom();return;
 case 'unpick':clearRoom();return;
 case 'scale':toggleScale();return;
 case 'center':recenter();return;
 case 'yard':goZone(+a);return;
 case 'tab':
   ui.follow=false;ui.tab=a;render();return;
 case 'fold':{
   ui.follow=false;
   const button=$('button[data-go="'+action+'"]'),before=button.getBoundingClientRect().top;
   ui.folds[a]=!ui.folds[a];render();
   const replacement=$('button[data-go="'+action+'"]');
   $('#read').scrollTop+=replacement.getBoundingClientRect().top-before;
   replacement.focus({preventScroll:true});return;
 }
 case 'pack':
   ui.packed[a]=!ui.packed[a];ui.folds.bring=ui.packed.every(Boolean);render();
   $('button[data-go="'+(ui.folds.bring?'fold:bring':action)+'"]').focus({preventScroll:true});
   announce(ui.folds.bring?'Everything packed':P.bring[a].name+(ui.packed[a]?' packed':' unpacked'));return;
 case 'jump':ui.overlay='';drawPop();ui.follow=true;player.jump(+a);followPassage();return;
 case 'previous':ui.follow=true;player.previous();followPassage();return;
 case 'forward':ui.follow=true;player.next();followPassage();return;
 case 'toggle':ui.follow=true;player.toggle();if(player.playing)followPassage();return;
 default: if(ui.page==='entry')roomAction(what,a);
 }
}
document.addEventListener('click',e=>{
 if(performance.now()<suppress&&e.detail){e.preventDefault();return}
 const button=e.target.closest('[data-go]');
 if(!button){if(e.target.closest('.mapWindow')){if(ui.selected)clearRoom();else if(ui.level)toggleScale()}return}
 if(button.classList.contains('shade')&&e.target!==button)return;
 go(button.dataset.go);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();go('back')}
 if(e.key==='Tab'){
   document.documentElement.classList.add('usingKeys');
   const dialog=$('[role="dialog"]');if(!dialog)return;
   const all=dialog.querySelectorAll('button:not([disabled]),input');
   if(!dialog.contains(document.activeElement)||!e.shiftKey&&document.activeElement===all[all.length-1]){e.preventDefault();all[0]?.focus()}
   else if(e.shiftKey&&document.activeElement===all[0]){e.preventDefault();all[all.length-1]?.focus()}
 }
});
document.addEventListener('pointerdown',e=>{
 document.documentElement.classList.remove('usingKeys');
 if(e.target.closest('#read'))ui.follow=false;
 const area=e.target.closest('.dock,.roomHeading,.roomDock .handle,.briefHead,.sheetTitle,.sheet .grip');
 if(!area||!e.isPrimary)return;
 drag={area,y:e.clientY,id:e.pointerId};
});
document.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const {area,y}=drag;drag=null;
 const d=e.clientY-y;
 if(Math.abs(d)<36)return;
 suppress=performance.now()+230;
 if(area.matches('.dock')&&d<0)go('brief');
 else if(d>0&&area.matches('.briefHead,.roomHeading,.roomDock .handle'))go('back');
 else if(d>0&&ui.overlay)go('dismiss');
});
document.addEventListener('pointercancel',()=>{drag=null});
const sceneId=new URLSearchParams(location.search).get('day');
chooseScenario(scenarios.some(s=>s.id===sceneId)?sceneId:'morning');
if(reviewParams.get('room') && P.room(reviewParams.get('room'))){
 showRoom(reviewParams.get('room'),'',true);
 if(reviewParams.has('task'))go('detail:'+reviewParams.get('task'));
}
let sizing;
new ResizeObserver(()=>{
 cancelAnimationFrame(sizing);
 sizing=requestAnimationFrame(()=>{
   if(ui.page!=='home')return;
   if(!ui.panned&&!ui.level)ui.cam=null;
   if(ui.selected)fitPreview();
   mountMap();
   if(ui.selected&&!ui.panned)paintCam(focusedCamera(ui.selected));
 });
}).observe($('#phone'));
