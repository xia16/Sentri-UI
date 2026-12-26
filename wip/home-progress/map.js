// Farm view uses one fixed footprint per room at both zoom levels.
// Each room opens onto a white internal passage. The paths outside are deliberately
// separate and stop at the building, so panning never reveals a route through a room.
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const yardNames=['Main zone','East zone','South zone'];
function siteFor(plan) {
 const blocks=[], rooms=new Map(), sites=[], lanes=[];
 const route=(...points)=>lanes.push(points);
 // Lay out two banks of differently sized rooms along a common passage.
 // A bank is a series of widths, or heights when the spine is vertical.
 function house(key,x,y,vertical,a,b,first,second,order){
   const barn=plan.barn(key),border=4,aisle=6;
   const sum=bank=>bank.reduce((n,v)=>n+v,0);
   const length=sum(first)+2*border,breadth=a+b+2*border+aisle;
   if(sum(first)!==sum(second)||first.length+second.length!==barn.rooms.length)throw Error('Invalid floor plan '+key);
   const block={...barn,x,y,w:vertical?breadth:length,h:vertical?length:breadth};
   blocks.push(block);
   let i=0;
   for(const [side,bank] of [first,second].entries()){
     const across=side?border+a+aisle:border;
     let along=border;
     for(const span of bank){
       const room=barn.rooms[order?order[i]:i],depth=side?b:a;
       i++;
       const box=vertical?{x:x+across,y:y+along,w:depth,h:span,door:side?'left':'right'}:
                          {x:x+along,y:y+across,w:span,h:depth,door:side?'top':'bottom'};
       rooms.set(room.code,{...room,...box,b:block});
       along+=span;
     }
   }
   return vertical?x+border+a+aisle/2:y+border+a+aisle/2;
 }
 const even=(n,w)=>Array(n).fill(w);
 if(plan.quiet){
   const spine=house('gest',0,31,false,100,133,[111,149],[150,110]);
   route([-220,spine],[0,spine]);route([-28,-80],[-28,307],[390,307]);
 }else if(plan.long){
   const f=house('far',0,31,false,55,66,even(8,103),even(8,103));
   const g=house('gest',14,234,false,58,98,[60,65,101],[136,90]);
   const q=house('iso',278,234,false,60,66,[72],[72]);
   const n=house('nur',423,234,false,54,65,[53,53,50,52],[53,53,50,52]);
   const b=house('fin',694,234,true,56,68,[53,64,74],[53,64,74],[0,2,4,1,3,5]);
   route([-48,f],[0,f]); route([-48,-165],[-48,190],[858,190],[858,-140]);
   route([832,f],[858,f]);route([-48,190],[-48,g],[14,g]);
   route([387,n],[423,n]);route([358,q],[387,q]);route([387,190],[387,511]);
   route([b,190],[b,234]);route([b,433],[b,521]);
 }else{
   const f=house('far',0,27,true,46,46,even(8,51),even(8,51));
   const g=house('gest',122,27,false,54,87,[47,47,56],[87,63]);
   const q=house('iso',296,27,false,56,67,[46],[46]);
   const n=house('nur',122,234,true,45,46,even(4,50),even(4,50),[0,2,4,6,1,3,5,7]);
   const b=house('fin',243,234,true,46,47,[47,62,71],[47,62,71],[0,2,4,1,3,5]);
   route([114,-240],[114,462]); route([114,g],[122,g]);
   route([114,198],[383,198]);route([288,198],[288,q],[296,q]);
   route([f,443],[f,462]);route([n,442],[n,462]);route([b,422],[b,462]);
   route([-190,462],[382,462]);route([383,-240],[383,462]);
   if(plan.large){
     const east=house('East0',421,42,false,63,85,[56,57,48,49],[50,52,54,54]);
     const far=house('East1',659,42,true,46,46,even(4,49),even(4,49),[0,2,4,6,1,3,5,7]);
     const nursery=house('East2',421,274,false,51,64,[50,52,54,54],[50,52,54,54]);
     const finish=house('East3',659,308,false,73,50,[56,49,60,54],[56,49,60,54]);
     route([383,east],[421,east]);route([383,nursery],[421,nursery]);
     route([383,224],[649,224],[649,271],[909,271]);
     route([far,246],[far,271]);route([649,271],[649,462]);
     route([649,finish],[659,finish]);route([383,462],[911,462]);
     const south=house('South0',36,532,true,55,76,[65,66,58,65],[65,66,58,65],[0,2,4,6,1,3,5,7]);
     const strip=house('South1',210,532,false,52,51,even(4,92),even(4,92));
     const young=house('South2',210,723,false,49,50,even(4,51),even(4,51));
     const pens=house('South3',448,723,false,53,71,[51,56,56,51],[51,56,56,51]);
     route([197,462],[197,897]);route([197,strip],[210,strip]);
     route([197,671],[435,671],[435,pens],[448,pens]);
     route([197,young],[210,young]);route([south,794],[south,902]);
   }
 }
 for(const id of new Set(blocks.map(b=>b.yard))){
   const zone=blocks.filter(b=>b.yard===id);
   const x=Math.min(...zone.map(b=>b.x)),y=Math.min(...zone.map(b=>b.y))-26;
   sites[id]={x,y,w:Math.max(...zone.map(b=>b.x+b.w))-x,h:Math.max(...zone.map(b=>b.y+b.h))-y};
 }
 return {blocks,rooms,sites,lanes,w:Math.max(...blocks.map(b=>b.x+b.w)),h:Math.max(...blocks.map(b=>b.y+b.h))};
}
const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const rect=b=>'left:calc('+b.x+' * var(--u));top:calc('+b.y+' * var(--u));width:calc('+b.w+' * var(--u));height:calc('+b.h+' * var(--u))';
function scenery(){
 const {w,h,lanes,blocks}=ui.site;
 const roads=lanes.map(line=>'M'+line.map(p=>p.join(' ')).join('L')).join('');
 const stroke=(color,size)=>'<path d="'+roads+'" fill="none" stroke="'+color+'" stroke-width="'+size+'" stroke-linejoin="round"/>';
 // One static landscape in world coordinates. Shrubs stay out of labels, paths and rooms.
 let seed=502;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const wood=P.quiet?[[-4,286],[288,8],[294,213],[201,297],[90,-18]]:P.long?[[3,277],[290,422],[411,227],[640,409],[847,174],[375,328],[672,390]]:
 [[-17,26],[-13,149],[-19,273],[3,448],[193,196],[255,439],[344,431],[363,258],[361,125],[292,-12],[80,-23]];
 if(P.large)wood.push([410,84],[413,271],[480,429],[554,437],[631,424],[781,146],[809,208],[106,820],[367,858],[598,675],[691,530],[621,613],[26,630],[458,482]);
 const farAway=(x,y)=>!blocks.some(b=>x>b.x-11&&x<b.x+b.w+11&&y>b.y-34&&y<b.y+b.h+11)&&
   !lanes.some(line=>line.some(([x1,y1],i)=>{if(!i)return false;const [x2,y2]=line[i-1];return x>Math.min(x1,x2)-13&&x<Math.max(x1,x2)+13&&y>Math.min(y1,y2)-13&&y<Math.max(y1,y2)+13}));
 const tree=(x,y,z)=>farAway(x,y)?'<use href="#canopy" transform="translate('+x+' '+y+') scale('+z+')"/>':'';
 let woods='';
 for(const [x,y] of wood){
   for(let i=0;i<6;i++)woods+=tree(Math.round(x+rand()*24-12),Math.round(y+rand()*28-14),(.44+rand()*.48).toFixed(2));
 }
 for(let i=0;i<22;i++)woods+=tree((i*47)%w,-52-(i%3)*12,.8)+tree((i*41)%w,h+63+(i%3)*9,.68);
 return '<svg class="grounds" style="'+rect({x:-410,y:-500,w:w+820,h:h+1000})+'" viewBox="-410 -500 '+(w+820)+' '+(h+1000)+'" aria-hidden="true">'+
 '<defs><pattern id="fields" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(23)"><rect width="3" height="10" fill="#becdab" opacity=".32"/></pattern>'+
 '<pattern id="grass" width="67" height="54" patternUnits="userSpaceOnUse"><path d="m20 18 1 -2m1 2 1 -1m27 23 1 -1m0 2 2 -1" stroke="#9bb382" opacity=".29" fill="none"/></pattern>'+
 '<g id="canopy"><circle cy="2" r="8.8" fill="#9eaf8b" opacity=".4"/><circle r="8.5" stroke="#a9be91" stroke-width=".7" fill="#c1d2ac"/><ellipse cx="-1" cy="-2" rx="6" ry="5" fill="#d1e0bb"/></g></defs>'+
 '<rect x="-410" y="-500" width="2000" height="2300" fill="url(#fields)"/><rect x="-24" y="-33" rx="28" width="'+(w+50)+'" height="'+(h+77)+'" fill="#e7eddf"/>'+
 '<rect x="-26" y="-36" width="'+(w+54)+'" height="'+(h+81)+'" fill="url(#grass)"/>'+stroke('#d5dfc9',11)+stroke('#fffdf4',8.5)+woods+'</svg>';
}
function mapTag(b){
 const name=b.title.replace(/^East |^South /,'').replace(/^./,c=>c.toUpperCase());
 const title=b.key==='gest'&&!P.quiet?'Service &amp; gestation':name;
 return '<div class="siteLabel" data-block="'+b.key+'"><strong>'+title+'</strong></div>';
}
function cell(r){
 const on=r.code===ui.selected,all=activeAt(r.code,everyone),own=activeAt(r.code);
 const peers=P.people.map(p=>p.name).concat('You').filter(n=>n!==ui.filter&&activeAt(r.code,n).open.length);
 const priority=own.open.length?'duty':own.next?'later':own.done.length?'done':'';
 const state=r.locked?'lock':all.cover?'help':priority||(peers.length?'team':all.next?'later':all.done.length?'done':'idle');
 const indicator=priority==='duty'?'<i class="spot"></i>':priority==='done'?tick():priority==='later'?icon('clock',16,2):'';
 const crew=peers.length?'<span class="peer tone'+personTone(peers[0])+'" title="'+peers.join(', ')+'">'+(peers[0]==='You'?'You':peers[0][0])+(peers.length>1?'+':'')+'</span>':'';
 const symbol=r.locked?icon('lock',15):indicator+crew+(!priority&&!peers.length?(all.next?icon('clock',15):all.done.length?tick():''):'');
 const jobs=all.production, job=jobs[0], w=all.walk;
 const action=r.locked?'Restricted':all.cover?'Needs cover':job?job.name:w?'Room walk':all.next?(own.next?'Back ':all.next.who[0]+' ')+all.next.time:all.done.length?'Done':'';
 const walkOwner=all.open.find(v=>v.walk&&!closedWalk(v.walk))?.walk?.by;
 const role=job&&walkOwner&&!job.by.includes(walkOwner)?'<span class="separateWalk">'+icon('walk',14)+walkOwner+'</span>':'';
 const assignees=[...new Set([...jobs.flatMap(t=>t.by),...all.open.flatMap(x=>x.walk&&!closedWalk(x.walk)?[x.walk.by]:[])])];
 const hint=r.locked?'Tom only':job?namesFor(job.by):assignees.length?namesFor(assignees):'';
 const feature=all.open.some(v=>v.walk&&openItems(v.walk).some(i=>i.kind==='wrench'));
 const caption=r.locked?'restricted':[action,hint].filter(Boolean).join(', ')||'No visits';
 const b=ui.site.rooms.get(r.code);
 const code=P.quiet?r.name:displayCode(r);
 return btn('room:'+r.code,
   '<span class="roomInset"><span class="cellHead"><b>'+code+'</b><span class="badge">'+symbol+'</span></span>'+
   '<span class="cellDetail">'+(action?'<span class="what">'+action+'</span>':'')+(hint?'<small>'+hint+'</small>':'')+
   '</span>'+(!r.locked&&(role||feature)?'<span class="atlasKinds">'+role+(feature?icon('wrench',15):'')+'</span>':'')+'<i class="gate '+b.door+'"></i></span>',
   'mapRoom '+r.stage+' '+state+(on?' picked':'')+(priority?' inScope':''),r.name+', '+caption,'data-status="'+(r.locked?'restricted':priority||state)+'" style="'+rect(b)+'" data-code="'+r.code+'" aria-pressed="'+on+'"');
}
function atlas(){
 const {blocks}=ui.site;
 const ground=blocks.map(b=>'<div class="building '+b.stage+'" style="'+rect(b)+'">'+mapTag(b)+'</div>').join('');
 return '<div class="mapWindow"><div class="camera" tabindex="0" role="region" aria-label="Farm map"><div class="world">'+scenery()+ground+P.rooms.map(cell).join('')+'</div></div><div class="mapTools"></div></div>';
}
// The drawn map fills the phone. The camera's world center corresponds to the
// free space between the floating top controls and the current bottom card.
// offsetTop is stable while a card is animating into place.
function distances(){
 const viewport=$('.camera'),mast=$('.farm .mast'),dock=$('.roomDock,.farm .dock');
 const w=viewport.clientWidth,top=mast?mast.offsetTop+mast.offsetHeight:0;
 const bottom=dock?dock.offsetTop:viewport.clientHeight;
 const site=ui.site,h=Math.max(1,bottom-top);
 // At the widest scale every room still has a usable target. Long farms pan.
 const far=P.quiet?clamp(Math.min((w-34)/site.w,(h-20)/site.h),.96,1.36):
   clamp(Math.min((w-24)/350,(h-24)/443),.99,1.25);
 let near=P.quiet?far:clamp((w-20)/158,2.05,2.6);
 if(ui.selected){
   const r=site.rooms.get(ui.selected);
   near=Math.min(near,(w-18)/r.w,(h-16)/r.h);
 }
 return {w,h,top,bottom,far,near};
}
function constrain(c){
 const {w,h}=distances(),s=c.s;
 function axis(v,size,len){
   const rad=len/(2*s),slop=24/s;
   if(size+slop*2<=2*rad)return size/2;
   return clamp(v,rad-slop,size-rad+slop);
 }
 const target={s,x:axis(c.x,ui.site.w,w),y:axis(c.y,ui.site.h,h)};
 // A rectangular camera clamp alone can strand someone in an empty corner of
 // an L-shaped campus. Keep at least one room within a comfortable tap.
 if(P.large||P.long){
   const rx=Math.max(0,w/2-36)/s,ry=Math.max(0,h/2-36)/s;
   let best=Infinity,found;
   for(const r of ui.site.rooms.values()){
     const p=center(r);
     const x=clamp(target.x,p.x-rx,p.x+rx),y=clamp(target.y,p.y-ry,p.y+ry);
     const distance=(target.x-x)**2+(target.y-y)**2;
     if(!distance)return target;
     if(distance<best){best=distance;found={x,y,s}}
   }
   return found||target;
 }
 return target;
}
function initialCamera(){
 const d=distances(),box=ui.site.sites[0];
 const pt=P.long?{x:(d.w/2-14)/d.far,y:center(box).y}:center(box);
 if(d.h<box.h*d.far+12)pt.y=(d.h/2-8)/d.far;
 if(P.long&&ui.site.rooms.get('F3').x>pt.x+d.w/(2*d.far)-102)pt.x=center(ui.site.rooms.get('F3')).x-25;
 if(!P.quiet&&!P.long&&d.w<350*d.far+4)pt.x=(d.w/2-10)/d.far;
 return constrain({...pt,s:d.far});
}
function focusedCamera(code,keep=false){
 const r=ui.site.rooms.get(code),{w,h,near}=distances(),old=ui.cam,p=center(r);
 // Keep the whole building, if possible. Otherwise leave its neighbouring doors visible.
 if(r.b.w*near<=w-10)p.x=center(r.b).x;
 if((r.b.h+16)*near<=h-10)p.y=center(r.b).y-7;
 if(keep&&ui.level===1&&old){
   const fit=(v,a,b,L)=>b+36>L/near?a+b/2:clamp(v,a+b+18-L/(2*near),a-18+L/(2*near));
   if(r.b.w*near>w-10)p.x=fit(old.x,r.x,r.w,w);
   if((r.b.h+16)*near>h-10)p.y=fit(old.y,r.y,r.h,h);
 }
 return constrain({...p,s:near});
}
function visible(b,c,d){
 // A thin slice of a room is not enough to dismiss the direction indicator.
 const x=(b.x+b.w/2-c.x)*c.s+d.w/2, y=(b.y+b.h/2-c.y)*c.s+d.h/2;
 return x>=18&&y>=18&&x<=d.w-18&&y<=d.h-18;
}
function workCodes(){
 return P.rooms.filter(r=>!r.locked&&activeAt(r.code).open.length).map(r=>r.code);
}
function zoneHere(){
 const c=ui.cam;
 return ui.site.sites.map((b,y)=>({y,d:Math.hypot(Math.max(b.x-c.x,c.x-b.x-b.w,0),Math.max(b.y-c.y,c.y-b.y-b.h,0))})).sort((a,b)=>a.d-b.d)[0].y;
}
// One cue per edge. Its count includes only rooms in the selected person's
// overlay. The nearest member determines the tap destination and bearing.
function outsideGroups(codes,cam,d){
 const groups=new Map(),current=zoneHere();
 for(const code of codes){
   const r=ui.site.rooms.get(code);
   if(visible(r,cam,d))continue;
   const p=center(r),x=(p.x-cam.x)*cam.s,y=(p.y-cam.y)*cam.s;
   const dx=x/(d.w/2-18),dy=y/(d.h/2-18);
   // For a diagonal destination, favor the direction of its farm zone
   // so two separate wings don't collapse into a single misleading cue.
   let side=Math.abs(dx)>Math.abs(dy);
   if(P.large&&r.b.yard!==current&&Math.abs(dx)>1&&Math.abs(dy)>1){
     const z=center(ui.site.sites[r.b.yard]);
     side=Math.abs((z.x-cam.x)/d.w)>Math.abs((z.y-cam.y)/d.h);
   }
   const edge=side?(dx>0?'right':'left'):(dy>0?'bottom':'top');
   const angle=side?(dx>0?0:180):(dy>0?90:270);
   const group=groups.get(edge)||[];
   group.push({code,edge,angle,dist:Math.hypot(x,y),x:x/Math.max(1,Math.abs(dy)),y:y/Math.max(1,Math.abs(dx))});
   groups.set(edge,group);
 }
 return [...groups.values()].map(items=>({n:items.length,...items.sort((a,b)=>a.dist-b.dist)[0]})).sort((a,b)=>a.dist-b.dist);
}
// Place an edge cue near the bearing of its destination. Prefer paths and
// grass to covering another room's code, status or intended tap target.
function edgeAnchor(g,d,selected){
 const atSide=g.edge==='right'||g.edge==='left';
 const width=selected?61:atSide?49:55;
 const fixed=atSide?(g.edge==='right'?d.w-width-3:3):(g.edge==='top'?d.top+2:d.bottom-54);
 const min=atSide?d.top+6:g.edge==='bottom'&&P.large&&!selected?150:59;
 const max=atSide?d.bottom-104:d.w-width-59;
 const target=clamp(Math.round(atSide?d.top+d.h/2+g.y-22:(d.w-width)/2+g.x),min,max);
 if(selected)return atSide?[fixed,target]:[target,fixed];
 const avoid=[],s=ui.cam.s,dx=d.w/2-ui.cam.x*s,dy=d.top+d.h/2-ui.cam.y*s;
 function add(x,y,w,h,weight){
   const [a,b,extent,span]=atSide?[x,y,w,h]:[y,x,h,w];
   if(a+extent<=fixed||a>=fixed+(atSide?width:44))return;
   avoid.push({lo:b-(atSide?44:width),hi:b+span,weight});
 }
 for(const b of ui.site.blocks)add(b.x*s+dx,b.y*s+dy-26,b.w*s,26,110);
 for(const r of ui.site.rooms.values()){
   const x=r.x*s+dx,y=r.y*s+dy,w=r.w*s,h=r.h*s;
   if(x+w<0||x>d.w||y+h<d.top||y>d.bottom)continue;
   const active=ui.mapOpen?.includes(r.code);
   add(x,y,w,h,active?160:28);
   add(x,y,w,Math.min(h,s>1.68&&active?85:25),active?420:120);
   if(active)add(x+w-32,y+h-26,32,26,420);
 }
 let best=target,score=Infinity;
 function candidate(pos){
  let cost=Math.abs(target-pos);
  for(const {lo,hi,weight} of avoid)if(pos>lo&&pos<hi)cost+=weight*Math.min(1,(pos-lo)/12,(hi-pos)/12);
  if(cost<score){score=cost;best=pos}
 }
 candidate(target);
 for(let p=min;p<=max;p+=6)candidate(p);
 candidate(max);
 return atSide?[fixed,best]:[best,fixed];
}
function directionKey(g,d,selected=false){
 const dir={right:'right',left:'left',top:'above',bottom:'below'}[g.edge];
 const target=ui.site.rooms.get(g.code),amount=selected?displayCode(target):g.n;
 const label=selected?'Show '+target.name:g.n+(g.n===1?' room ':' rooms ')+dir+', show '+target.name;
 // Keep the corners clear for zones, the optional scale control and perpendicular cues.
 const [x,y]=edgeAnchor(g,d,selected);
 const pos='left:'+x+'px;top:'+y+'px';
 return btn(selected?'center':'toward:'+g.code,'<span><i style="transform:rotate('+g.angle+'deg)">'+icon('next',17,2.25)+'</i>'+amount+'</span>','tool direction '+g.edge+(selected?' selected':''),label,'style="'+pos+'" title="'+label+'"');
}
function mapTools(){
 const el=$('.mapTools');if(!el||!ui.cam)return;
 const d=distances();
 let html='';
 if(ui.selected){
   const group=outsideGroups([ui.selected],ui.cam,d)[0];
   if(group)html=directionKey(group,d,true);
 }else{
   const open=ui.mapOpen||(ui.mapOpen=workCodes());
   const zone=zoneHere(),position='style="top:'+(d.bottom-54)+'px"';
   const yard=P.large?btn('zones',icon('pin',16)+yardNames[zone]+icon('down',13),'tool yardPick','Farm zones, '+yardNames[zone],position):'';
   const hints=outsideGroups(open,ui.cam,d).map(g=>directionKey(g,d)).join('');
   const z=!P.quiet&&mapMode==='button'?btn('scale',icon(ui.level?'fit':'zoom',21,1.9),'tool scale',ui.level?'Zoom out to overview':'Zoom in for room details',position):'';
   html=yard+hints+z;
 }
 if(el.dataset.key!==html){el.innerHTML=html;el.dataset.key=html}
}
function goToward(code){
 const room=ui.site.rooms.get(code);if(!room)return;
 ui.panned=true;
 const cam=ui.level?focusedCamera(code):constrain({...center(room),s:distances().far});
 glide(cam);announce(P.room(code).name+' in view');
}

let glider=0;
function paintCam(cam,tools=true){
 const field=$('.world');if(!field)return;
 const d=distances();
 ui.cam=cam;
 const edge=d.w,dx=Math.round(edge/2-cam.x*cam.s),dy=Math.round(d.top+d.h/2-cam.y*cam.s);
 const zoom=P.quiet||cam.s>1.68;
 field.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
 field.style.setProperty('--u',cam.s+'px');
 field.classList.toggle('closeUp',zoom);
 field.classList.toggle('hasFocus',!!ui.selected);
 // Read all intrinsic widths before writing positions. Hidden headings retain
 // their width so the first frame of a pan has the correct label position.
 const labels=[...field.querySelectorAll('.siteLabel')];
 const widths=labels.map(tag=>tag.scrollWidth);
 labels.forEach((tag,i)=>{
   const b=ui.site.blocks[i],left=b.x*cam.s+dx,width=b.w*cam.s,required=widths[i];
   const base=b.key==='iso'?left+width-required:left;
   const offset=clamp(base,7,edge-7-required)-base;
   const overhang=b.key==='iso'?25:4;
   const y=b.y*cam.s+dy;
   const hide=base+offset<left-overhang||base+offset+required>left+width+overhang||y<d.top+(zoom?29:22)||y>d.bottom-12;
   tag.style.visibility=hide?'hidden':'visible';
   tag.style.transform='translateX('+Math.round(offset)+'px)';
 });
 if(tools)mapTools();
}
function glide(target,previous){
 cancelAnimationFrame(glider);
 const from=previous||ui.cam;
 ui.destination=target;
 if(!from||!motion()){paintCam(target);ui.destination=null;return}
 const start=performance.now();
 function step(now){
   if(!$('.world'))return;
   const t=clamp((now-start)/300,0,1),p=1-(1-t)**3;
   const mix=k=>from[k]+(target[k]-from[k])*p;
   paintCam({x:mix('x'),y:mix('y'),s:mix('s')},t===1);
   if(t<1)glider=requestAnimationFrame(step);else ui.destination=null;
 }
 mapTools();glider=requestAnimationFrame(step);
}
function mountMap(){
 ui.mapOpen=workCodes();
 ui.destination=null;
 const d=distances();
 ui.cam=ui.cam?constrain({...ui.cam,s:ui.level?d.near:d.far}):initialCamera();
 paintCam(ui.cam);
}
function shiftCamera(change){
 const c=ui.cam;
 cancelAnimationFrame(glider);ui.destination=null;ui.cam=constrain({...c,...change});
 paintCam(ui.cam);
}
function showRoom(code,visitId='',direct=false){
 if(!P.room(code))return;
 const b=ui.site.rooms.get(code),src=ui.cam,returning=!!ui.selected;
 const oldCenter=$('.camera')?mapMidpoint():null;
 const small=!ui.level&&!P.quiet&&Math.min(b.w,b.h)*(src?.s||1)<44;
 if(!direct&&!ui.level&&!P.quiet&&(small||mapMode==='browse')){
   ui.level=1;ui.panned=false;ui.zoomFrom=src;render();
   glide(focusedCamera(code),rebase(src,oldCenter));announce('Zoomed in on '+b.b.title);return;
 }
 const routed=ui.page!=='home'||ui.overlay;
 if(!returning)ui.origin={cam:src,level:ui.level,panned:ui.panned};
 if(ui.page==='brief'){player.pause()}
 ui.page='home';ui.overlay='';
 ui.visitId=visitId||activeAt(code).open[0]?.id||'';
 ui.selected=code;ui.panned=false;
 const was=ui.level;
 ui.level=1;render();
 const dest=focusedCamera(code,was&&!routed&&!direct);
 glide(dest,rebase(src,oldCenter));
 if(!returning&&motion())$('.roomDock').animate([{transform:'translateY(22%)',opacity:.65},{transform:'none',opacity:1}],{duration:235,easing:'ease-out'});
 announce(P.room(code).name+' selected');
}
// A taller sheet changes the viewport midpoint. Preserve the screen-space origin of the first frame.
function mapMidpoint(){
 const d=distances();return d.top+d.h/2;
}
function rebase(src,oldCenter){
 return src&&oldCenter!=null?{...src,y:src.y+(mapMidpoint()-oldCenter)/src.s}:src;
}
function clearRoom(out=false){
 const oldCenter=mapMidpoint();
 const origin=ui.origin,src=ui.cam;
 ui.selected='';ui.visitId='';ui.origin=null;
 ui.level=out?0:origin?.level||0;
 ui.panned=!!origin?.panned;
 render();
 const d=distances();
 const target=out&&origin?.level?(origin.panned?origin.cam:ui.zoomFrom||src):origin?.cam||src;
 glide(constrain({...target,s:ui.level?d.near:d.far}),rebase(src,oldCenter));
}
function toggleScale(){
 if(P.quiet&&!ui.selected)return;
 if(ui.selected)return clearRoom();
 const src=ui.cam,oldCenter=mapMidpoint(),d=distances();
 if(ui.level){
   ui.level=0;
   const dest=ui.panned?src:ui.zoomFrom||src;
   render();
   glide(constrain({...dest,s:distances().far}),rebase(src,oldCenter));
 }else{
   ui.zoomFrom=src;ui.level=1;render();
   const next=nextVisit(),area=next&&ui.site.rooms.get(next.code);
   const cam=!ui.panned&&area&&visible(area,src,d)?focusedCamera(next.code):constrain({...src,s:distances().near});
   glide(cam,rebase(src,oldCenter));
 }
}
function goZone(i){
 ui.overlay='';ui.selected='';ui.level=0;ui.origin=null;ui.panned=i!==0;const src=ui.cam;
 render();
 const aim=center(ui.site.sites[i]),d=distances();
 // A wide zone can exceed the display. Include its first relevant room in the frame.
 const first=workCodes().map(c=>ui.site.rooms.get(c)).find(b=>b.b.yard===i);
 if(first){
   const edge=(v,t,width,span)=>clamp(v,t+width+9-span/(2*d.far),t-32+span/(2*d.far));
   aim.x=edge(aim.x,first.x,first.w,d.w);aim.y=edge(aim.y,first.y,first.h,d.h);
 }
 glide(constrain({...aim,s:d.far}),src);
}
function recenter(){
 ui.panned=false;
 const c=ui.selected||nextVisit()?.code;
 if(ui.level&&c)glide(focusedCamera(c));
 else if(c&&!visible(ui.site.rooms.get(c),initialCamera(),distances()))glide(constrain({...center(ui.site.rooms.get(c)),s:distances().far}));
 else glide(initialCamera());
}
let pan=null;
document.addEventListener('pointerdown',e=>{
 const viewport=e.target.closest('.camera');
 if(!viewport||!e.isPrimary||e.button!==0)return;
 cancelAnimationFrame(glider);
 pan={id:e.pointerId,c:ui.cam,wasPanned:ui.panned,x:e.clientX,y:e.clientY,viewport,moved:false};
});
document.addEventListener('pointermove',e=>{
 if(!pan||pan.id!==e.pointerId)return;
 const dx=e.clientX-pan.x,dy=e.clientY-pan.y;
 if(!pan.moved&&Math.hypot(dx,dy)<7)return;
 if(!pan.moved){pan.moved=true;pan.viewport.setPointerCapture(e.pointerId);$('.farm').classList.add('panning')}
 const {c}=pan;
 ui.panned=true;shiftCamera({x:c.x-dx/c.s,y:c.y-dy/c.s});
});
function panEnd(e){
 if(!pan||pan.id!==e.pointerId)return;
 if(pan.moved){
   if(Math.hypot(ui.cam.x-pan.c.x,ui.cam.y-pan.c.y)<3){ui.panned=pan.wasPanned;mapTools()}
   $('.farm')?.classList.remove('panning');suppress=performance.now()+70;
   // Settle an interrupted zoom about the newly explored area.
   const d=distances(),s=ui.level?d.near:d.far;
   if(Math.abs(ui.cam.s-s)>.0001)glide(constrain({...ui.cam,s}));
 }else if(ui.destination)glide(ui.destination);
 pan=null;
}
document.addEventListener('pointerup',panEnd);document.addEventListener('pointercancel',panEnd);
document.addEventListener('keydown',e=>{
 if(!e.target.closest('.camera')||!e.key.startsWith('Arrow'))return;
 e.preventDefault();
 const v=ui.cam,step=78/v.s;ui.panned=true;
 shiftCamera({x:v.x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y:v.y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp'))});
});

// Keyboard traversal uses the same camera and never scrolls the page underneath the map.
document.addEventListener('focusin',e=>{
 const cell=e.target.closest('.mapRoom');
 if(!cell||!cell.matches(':focus-visible')||ui.page!=='home'||!ui.cam)return;
 const room=ui.site.rooms.get(cell.dataset.code);
 if(visible(room,ui.cam,distances()))return;
 ui.panned=true;shiftCamera(center(room));
});
