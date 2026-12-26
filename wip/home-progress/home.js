const $=s=>document.querySelector(s);
const btn=(action,content,cls='',label='',extra='')=>'<button type="button" class="'+cls+'" data-go="'+action+'" '+(label?'aria-label="'+label+'" ':'')+extra+'>'+content+'</button>';
const row=(a,b)=>'<span class="stack"><strong>'+a+'</strong>'+(b?'<small>'+b+'</small>':'')+'</span>';
const tick=()=>icon('check',16,2.5);
function statusBar(){
  return '<div class="system">'+btn('scenes',P.scene.time+icon('down',13,2.2),'time','Change review scenario')+statusGlyph+'</div>';
}
function sheet(title,content,sub='',cls='',foot=''){
 return '<div class="shade" data-go="dismiss"><section class="sheet '+cls+'" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="grip" data-go="dismiss"></div><div class="sheetTitle"><div><h2>'+title+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+btn('dismiss',icon('close',21),'iconBtn close','Close')+'</div><div class="sheetScroll">'+content+'</div>'+foot+'</section></div>';
}
const displayCode=r=>r.code.startsWith('B')?'FN'+r.code.slice(1):r.code;
const areaName=r=>P.large?yardNames[P.barn(r.key).yard]+' · '+P.barn(r.key).title.replace(/^(East |South )/,'').replace(/^./,c=>c.toUpperCase()):P.barn(r.key).title;
const codeSign=r=>'<span class="locator '+r.stage+'">'+displayCode(r)+'</span>';
function zoneList(){
 return sheet('Farm zones',yardNames.map((name,i)=>{
  const n=workCodes().filter(c=>P.barn(P.room(c).key).yard===i).length;
  return btn('yard:'+i,icon('map',22)+row(name,n?countText(n,'room')+' with work':'No assigned work')+(zoneHere()===i?tick():icon('right',18)),'result');
 }).join(''),scopeName());
}
// Compare three ways of moving from the site plan to a room in the same review.
const mapMode=({browse:'browse',preview:'preview',button:'button'})[new URLSearchParams(location.search).get('variant')]||'preview';
const personTone=n=>['You','Lena','Rosa','Tom','Pavel'].indexOf(n);
function avatar(n,chosen=false){
 return '<span aria-label="'+n+'" title="'+n+'" class="face tone'+personTone(n)+(chosen?' emphasized':'')+'">'+(n==='You'?'You':n[0])+'</span>';
}
function owners(names){
 return '<span class="owners" aria-label="'+namesFor(names)+'">'+names.map(n=>avatar(n,ui.filter===n)).join('')+'</span>';
}
function mapTop(){
 const person=ui.filter;
 const who=P.people.length?'<div class="focusControl">'+(person!=='You'?btn('filter:You','You','myView','Return to my work'):'')+
   btn('people',(person==='You'?icon('person',18)+'My work':avatar(person)+person)+icon('down',15),'focusPick','Highlight work for '+person,'aria-expanded="'+(ui.overlay==='people')+'"')+'</div>':'';
 const id=btn('brief',mark+row(P.farm,'Today’s brief '+icon('right',13)),'farmID','Open today’s brief at '+P.farm);
 return '<header class="mast">'+id+who+'</header>';
}
function filterList(){
 const names=['You',...P.people.map(p=>p.name)];
 return '<div class="shade personShade" data-go="dismiss"><div class="lineup" role="dialog" aria-label="Highlight work by person">'+
   names.map(n=>btn('filter:'+n,(n==='You'?'<span class="face tone0">'+icon('person',17)+'</span>':avatar(n,n===ui.filter))+'<span>'+(n==='You'?'You':n)+'</span>','whoChoice',n,'aria-pressed="'+(n===ui.filter)+'"')).join('')+'</div></div>';
}
function nextPersonal(){
 const list=schedule('You').filter(v=>!v.done&&!P.room(v.code).locked);
 return list.find(v=>!later(v)&&v.jobs.some(t=>!t.done&&progressOf(t)))||list.find(v=>!later(v)&&v.repeat&&v.jobs.some(t=>!t.done))||list.find(v=>!later(v))||list[0];
}
function jobProgress(t,full=true){
 const n=progressOf(t),all=t.targets.length,litters=['process','farrow'].includes(t.kind);
 const unit=litters?'litter':t.kind==='vac'?'pig':'sow';
 const verb=({breed:'bred',heat:'checked',return:'checked',preg:'scanned',vac:'vaccinated',process:'processed',farrow:'checked'})[t.kind];
 if(!n)return countText(all,unit);
 return n+' of '+countText(all,unit)+(full?' '+verb:'');
}
function prepFor(v){
 if(!v?.walk||closedWalk(v.walk))return '';
 const items=openItems(v.walk);
 const fix=items.find(i=>i.kind==='wrench');
 if(fix&&/Drinker|Gate/.test(fix.name))return 'Bring the repair kit';
 if(items.some(i=>i.kind==='dose'))return 'Bring the treatment kit';
 if(fix)return fix.name;
 return '';
}
function dock(){
 const v=nextPersonal(),r=v&&P.room(v.code),paused=player.time>0&&!player.ended;
 const welcome=!ui.seen&&!ui.level&&!P.returned&&!P.long;
 const n=pendingCover().length;
 const invitation=welcome?'<div class="invite">'+btn('brief',icon('wave',20)+row(P.people.length?'Today’s standup':'Today’s brief',P.headline)+icon('right',17),'briefPeek','Read today’s standup')+
 btn('listen',icon('play',13)+stamp(player.duration-(paused?player.time:0)),'standupPlay','Play today’s standup')+'</div>':'';
 const cover=n?ui.filter==='Rosa'?btn('locate:'+pendingCover()[0].code,icon('team',18)+'Show '+P.room(pendingCover()[0].code).name+' · Needs cover'+icon('right',16),'notice'):btn('filter:Rosa',icon('team',18)+'Rosa needs cover in '+countText(n,'room')+icon('right',16),'notice'):'';
 let next='';
 if(v){
  const t=v.jobs.find(j=>!j.done&&progressOf(j)),future=later(v);
  const lead=future?'Back at '+v.time:t?'Resume':'Up next · '+(v.when||v.time);
  const hint=t?jobProgress(t,true):prepFor(v).replace('Bring the repair kit','Bring repair kit').replace('Bring the treatment kit','Bring treatment kit');
  const job=t?t.name:v.jobs.some(j=>!j.done)?jobTitle(v):v.walk?.done?'Walk follow-up':'Room walk';
  const focus=btn('visit:'+v.id,'<span class="stack"><span class="stopWhen">'+lead+'</span><strong>'+r.name+'</strong><small>'+job+(hint?' · <span class="keep">'+hint+'</span>':'')+'</small></span>'+icon('right',22),'nextVisit','Show '+r.name+' on the map, '+job);
  const playing=typeof isStopPlaying==='function'&&isStopPlaying(v);
  next='<div class="stopRow">'+btn('playStop',icon(playing?'pause':'play',19),'playStop',(playing?'Pause':'Listen to')+' this stop')+focus+'</div>';
 }else next='<div class="stopRow finishedStop">'+tick()+row('Done for today','Your assigned visits are complete.')+'</div>';
 return '<div class="dock">'+invitation+cover+next+'</div>';
}
function walkIcons(w){
 const entries=Object.entries(walkCounts(w));
 return entries.length?'<span class="walkIcons">'+entries.map(([k,n])=>'<span title="'+category[k]+'" aria-label="'+category[k]+' '+n+'">'+symbol(k,16)+n+'</span>').join('')+'</span>':'';
}
function roundName(v,t){
 const repeats=P.visits.some(x=>x!==v&&x.code===v.code&&(t?x.jobs.some(j=>j.kind===t.kind&&j.batch===t.batch):x.walk));
 const name=t?t.name:'Room walk';
 return repeats?(v.at<720?'Morning ':'Afternoon ')+name.toLowerCase():name;
}
function repeatOf(v,t){
 return P.visits.find(x=>x!==v&&x.code===v.code&&x.at>v.at&&!x.done&&(t?x.jobs.some(j=>j.program===t.program&&!j.done):x.walk&&!closedWalk(x.walk)));
}
function home(){
 ui.mapOpen=null;
 return '<div class="farm">'+statusBar()+mapTop()+atlas()+(ui.selected?preview():dock())+'</div>';
}
