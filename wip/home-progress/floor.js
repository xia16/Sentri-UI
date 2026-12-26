// Room view uses the lane order and door landmarks from the 20 December mobile study.
// A floor only draws work passed in by the room. It never infers jobs from the brief.
const indoorMap = (() => {
 const codes = (lane,n) => Array.from({length:n},(_,i)=>lane+String(i+1).padStart(2,'0'));
 // Counts progress from the entrance toward the far door. The final row in the
 // group barn runs across the far end, perpendicular to the main aisle.
 function layout(code) {
   const l=(counts,far='Yard',near='Corridor',extra={})=>({counts,far,near,...extra});
   if(code==='S1')return l([15,15,15,9],'Service 2');
   if(code==='S2')return l([14,14],'Gestation 1','Service 1',{empty:['A09']});
   if(code==='G1')return l([50,50,50,50,6],'Yard','Corridor',{size:(i)=>i===4?2.8:1});
   if(code==='G2')return l([10,10],'Yard','Corridor',{end:24,groups:true});
   if(code==='G3')return l([15,22],'Gestation 2','Corridor',{size:(i,j)=>i===0&&j<3?6:i===1&&j>=18?3:1});
   if(code.startsWith('F'))return l([26,26],'Wash room','Corridor',{broad:true});
   if(code.startsWith('N'))return l([26,26],code==='N1'?'Nursery 2':'Yard','Corridor',{broad:true});
   if(code.startsWith('Q'))return l([6],'Loading','Yard',{groups:true});
   return l([12,12],'Yard','Corridor',{broad:true});
 }
 function pens(code){
   const m=layout(code);
   return m.counts.flatMap((n,i)=>codes('ABCDE'[i],n)).concat(codes('C',m.end||0)).filter(p=>!m.empty?.includes(p));
 }
 const names={wrench:'Repair',fix:'Repair',feed:'Feed',eye:'Watch',watch:'Watch',note:'Note',dose:'Treatment',ruler:'Measure',heat:'Heat check',breed:'Breeding',preg:'Pregnancy check',return:'Return check',farrow:'Farrowing',process:'Processing',vaccinate:'Vaccination',vac:'Vaccination',check:'Recorded'};
 const glass=near=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M7 10h6'+(near?'':'M10 7v6')+'"/></svg>';
 const door='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M5 21V3h14v18M2 21h20m-7-9h.5"/></svg>';

 const route = (dir,n) => {
   const where={up:'above',down:'below',left:'to the left',right:'to the right'}[dir];
   return '<button type="button" class="if-arrow" data-way="'+dir+'" aria-label="Show '+n+' more '+(n===1?'pen':'pens')+' with work '+where+'">'+icon(dir,17,2.6)+n+'</button>';
 };
 // A room slot may have a group, a tagged sow or only a pen number. No
 // identifiers are synthesized for secondary rooms without sample records.
 const record=(code,p)=>examplePen(code,p);
 const identity=(sample,p)=>sample?.n>1?countText(sample.n,'pig'):sample?.tags?.[0]||p;
 const completedName={wrench:'Fixed',feed:'Feed adjusted',dose:'Treated',ruler:'Measured'};
 function penState(p){
   const sample=record(view.code,p),job=view.task,items=view.byPen.get(p)||[];
   const open=items.filter(i=>!i.resolved),resolved=items.filter(i=>i.resolved);
   const prior=view.jobs.filter(j=>j.results[p]);
   const result=job?.results[p]||prior.at(-1)?.results[p];
   const done=resolved.at(-1),measurement=view.measured.get(p);
   const watch=open.find(i=>i.kind==='eye'),intake=open.find(i=>i.kind==='feed');
   const inPass=job?.targets.includes(p),exception=intake?.adjustments?.[p];
   const feedLabel=exception?(exception.pct>0?'+':'')+exception.pct+'% · '+exception.days+' d':intake&&intake.from+' → '+intake.to+' kg';
   const status=result||(measurement?measurement+' mm':'')||(done&&completedName[done.kind])||watch?.name||
     (!inPass&&open.some(i=>i.kind==='wrench')?'Repair':
      !inPass&&intake?feedLabel:sample?.fact)||
     (job?.targets.includes(p)?job.name:open[0]?.name||'');
   return {result,status,open,resolved,measurement,name:identity(sample,p)};
 }
 let view, observer, prev;
 function html(data){
   const byPen=new Map(),measured=new Map();
   for(const item of roomItems()){
     if(item.kind==='ruler')for(const reading of item.values||[])measured.set(reading.pen,reading.value);
     for(const p of pensFor(item)){
       if(!byPen.has(p))byPen.set(p,[]);
       byPen.get(p).push(item);
     }
   }
   view={...data,byPen,measured,task:inTask(),jobs:inVisit()?.jobs||[],marks:data.marks||{},done:new Set(data.done||[])};
   const zoom=btn('floorZoom',glass(view.near),'if-zoom',view.near?'See the room overview':'Zoom in on the pen map');
   const found=ui.inside.found;
   const title=found?.pen===data.selected&&found?.tag?'Pig '+found.tag+' · '+found.pen:'Pig or pen';
   const find='<button type="button" class="if-find" aria-label="Find a pig or pen in this room">'+icon('search',19)+'<span>'+title+'</span></button>';
   return '<section class="indoor" aria-label="Pen map"><div class="if-window" tabindex="0" role="region" aria-label="Room floor, pan to move"><div class="if-plan"></div></div><div class="if-tools"><div class="if-guides"></div>'+zoom+find+'</div></section>';
 }
 function build(w,h){
   const {code,near,mode,selected,marks,done}=view, m=layout(code), production=mode==='production';
   const gap=near?8:4, pad=near?12:9, aisle=near?58:Math.round(Math.min(37,w*.077)), wall=near?18:10;
   const n=m.counts.length, pairs=Math.ceil(n/2), inset=near?0:Math.max(0,(w-292)/2)*(n===2&&!m.end?1:0);
   const lane=(w-2*pad-2*inset-pairs*aisle-(pairs-1)*wall)/n;
   const cell=near?Math.floor((w-2*pad-aisle)/2):Math.max(53,Math.floor(lane));
   const side=m.groups&&n===1?Math.round(w*(near?.74:.6)):cell;
   const strip=m.end ? m.end*(near?73:45):0;
   const pairWidth=m.end?Math.max(strip,side*2+aisle):side*2+aisle;
   const widths=Array.from({length:pairs},(_,i)=> n%2&&i===pairs-1 ? side+aisle:pairWidth);
   const width=widths.reduce((a,b)=>a+b,0)+wall*(pairs-1);
   const W=Math.max(w,2*pad+width), x0=Math.round((W-width)/2);
   const rowUnits=m.counts.map((count,i)=>codes('ABCDE'[i],count).map((_,j)=>m.size?.(i,j)||1));
   const longest=Math.max(...rowUnits.map(ns=>ns.reduce((a,b)=>a+b,0)));
   const edge=near?35:29, endH=m.end?(near?108:58):0;
   const natural=(h-edge*2-endH-4)/longest;
   const pitch=near?(m.groups?106:m.broad?83:72):Math.max(m.groups?52:m.broad?43:31,Math.min(m.groups?72:m.broad?52:42,natural));
   const H=Math.max(h,Math.round(pitch*longest)+2*edge+4+endH);
   const bottom=Math.round((H+endH+longest*pitch)/2), top=Math.round(bottom-pitch*longest);
   const box=(x,y,w,h)=>'left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
   const spots=[], parts=[];
   function addPen(p,x,y,bw,bh,sideName){

     const empty=m.empty?.includes(p),selectedPen=p===selected;
     const info=penState(p),keys=[...new Set(marks[p]||[])];
     const open=!!keys.length&&!done.has(p);
     const result=production?view.task?.results[p]:info.result;
     const recorded=!!(result||(!production&&(info.measurement||info.resolved.length)));
     const keysHere=[...new Set(info.open.map(i=>i.kind))];
     const badges=[...(production?keysHere:keys)];
     if(info.measurement&&!result)badges.unshift('ruler');
     const tall=sideName==='end',wide=bw>=116&&bh>=48;
     // Reserve space for the actual status. The pen drawer retains every icon.
     const roomForMarks=Math.max(1,Math.floor((bw-21-Math.min(105,info.status.length*6.1))/22));
     const max=near?(tall?2:wide?Math.min(3,roomForMarks):1):bw>=87&&!tall?2:1;
     const chips=badges.slice(0,Math.max(0,max-Number(recorded)));

     const marker=k=>'<i class="if-mark" data-ink="'+k+'">'+icon(k,near?15:13,2.15)+'</i>';
     const sign=recorded?marker('check'):'';
     const marksHere=chips.map(marker).join('');
     const cls=['if-pen',sideName,code==='G3'&&/^A0[1-3]$/.test(p)?'group-bay':'',empty?'empty':'',open?(production?'due':'marked'):recorded?'recorded':'idle',selectedPen?'here':'',bw<64?'tight':'',wide?'wide':'',near&&info.name!==p?'tagged':'',info.resolved.length?'has-closed':''].join(' ');
     const attrs='style="'+box(x,y,bw,bh)+'" data-pen="'+p+'"'+(empty?'':' aria-pressed="'+!!selectedPen+'"');
     const aria=['Pen '+p,info.name!==p?info.name:'',info.status,open&&production?names[keys[0]]:'',...keysHere.map(k=>names[k]||k)].filter(Boolean).join(', ');
     let content;
     if(near){
       const badge=info.name!==p?'<b class="if-id">'+info.name+'</b>':'';
       const top='<span class="if-idLine">'+badge+'<span class="if-number">'+p+'</span></span>';
       const words=info.status?'<small>'+info.status+'</small>':'';
       const tags=sign+marksHere;
       const bottom='<span class="if-context">'+(tags?'<span class="if-marks">'+tags+'</span>':'')+words+'</span>';
       content='<span class="if-pen-body">'+top+bottom+'</span>';
     }else{
       const mark=production?(recorded?marker('check'):open?marker(keys[0]):''):open?keys.slice(0,max).map(marker).join(''):sign;
       content='<span class="if-pen-body"><b class="if-number">'+p+'</b>'+(mark?'<span class="if-marks">'+mark+'</span>':'')+'</span>';
     }
     parts.push(empty?'<div class="'+cls+'" '+attrs+' aria-label="'+p+', empty">'+p+'</div>':btn('pen:'+p,content,cls,aria,attrs));
     spots.push({p,x:x+bw/2,y:y+bh/2,w:bw,h:bh,open,empty});
   }
   const halls=[];
   let at=x0;
   for(let i=0;i<pairs;i++){
     const a=i*2, one=a+1===n, painted=widths[i], length=one?0:(painted-aisle)/2;
     const cx=Math.round(at+length+aisle/2);
     halls.push(cx);
     parts.push('<i class="if-aisle" style="'+box(cx-aisle/2,top,aisle,bottom-top)+'">'+
       Array.from({length:Math.max(1,Math.round((bottom-top)/(near?190:132)))},()=>icon('up',near?18:14,2.3)).join('')+'</i>');
     for(const j of one?[a]:[a,a+1]){
       const left=!one&&j===a, laneId='ABCDE'[j];
       const full=one?side:length;
       let offset=0;
       rowUnits[j].forEach((units,k)=>{
         const last=bottom-Math.round(pitch*offset);
         offset+=units;
         const y=bottom-Math.round(pitch*offset);
         const bw=full-(m.end?gap:0);
         addPen(laneId+String(k+1).padStart(2,'0'),left?at:cx+aisle/2+(m.end?gap:0),y+gap/2,bw,last-y-gap,left?'left':'right');
       });
     }
     at+=painted+wall;
   }
   if(m.end)codes('C',m.end).forEach((c,i)=>addPen(c,x0+Math.round(i*width/m.end)+1,top-endH-edge+1,Math.floor(width/m.end)-2,endH-2,'end'));
   const way=(name,y,sym,cls)=>'<div class="if-door '+cls+'" style="'+box(x0,y,Math.min(w-16,width),edge)+'"><span>'+sym+name+'</span></div>';
   parts.push(way(m.near,bottom,door,'low'),way(m.far,top-edge,door,'high'));
   return {W,H,spots,halls,positions:new Map(spots.map(s=>[s.p,{x:s.x,y:s.y,h:s.h}])),markup:parts.join(''),overhang:Math.max(0,width-w+16)};
 }
 // The search stays inside the current room and never changes the task or results.
 function findPen(){
   const screen=$('#screen'),panel=$('#pop'),origin=$('.if-find'),code=view.code;
   const available=pens(code).map(p=>({p,sample:record(code,p)}));
   panel.innerHTML='<div class="if-curtain"><section class="if-finder" role="dialog" aria-modal="true" aria-label="Find in '+P.room(code).name+'">'+
      '<div class="if-line"><label>'+icon('search',19)+'<input type="search" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Pig tag or pen" placeholder="Pig tag or pen"></label>'+
      '<button type="button" class="if-cancel">Cancel</button></div><div class="if-hits"></div></section></div>';
   screen.inert=true;
   const curtain=panel.firstElementChild,field=curtain.querySelector('input'),hits=curtain.querySelector('.if-hits');
   let found=[];
   const close=()=>{curtain.remove();screen.inert=false;origin.focus({preventScroll:true})};
   function choose(hit){
     close();ui.inside.found=hit;
     go('pen:'+hit.pen);
     announce((hit.tag?'Pig '+hit.tag+' in ':'')+'Pen '+hit.pen);
   }
   function list(){
     const raw=field.value.toUpperCase().replace(/[\s#-]+/g,'');
     const needle=raw.replace(/^([A-E])(\d)$/,(_,lane,n)=>lane+'0'+n);
     found=[];
     if(raw)for(const {p,sample} of available){
       const tag=sample?.tags.find(t=>t===raw)||sample?.tags.find(t=>t.startsWith(raw));
       if(p.startsWith(needle)||tag)found.push({pen:p,tag:tag||'',sample,exact:p===needle||tag===raw});
     }
     found.sort((a,b)=>Number(b.exact)-Number(a.exact));
     hits.innerHTML=found.length?found.map(({pen,tag,sample},i)=>{
       const text=tag?'Pig '+tag:sample?.n>1?countText(sample.n,'pig'):sample?.tags[0]?'Pig '+sample.tags[0]:'';
       return '<button type="button" data-target="'+i+'"><b>'+pen+'</b><span>'+text+'</span>'+icon('right',18)+'</button>';
     }).join(''):'<p role="status">'+(raw?'No match in ':'Search in ')+P.room(code).name+'</p>';
     hits.scrollTop=0;
   }
   field.addEventListener('input',list);
   curtain.addEventListener('click',e=>{
     e.stopPropagation();const button=e.target.closest('button');
     if(button?.dataset.target!=null)return choose(found[Number(button.dataset.target)]);
     if(e.target===curtain||button?.matches('.if-cancel'))close();
   });
   curtain.addEventListener('keydown',e=>{
     if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
     else if(e.key==='Enter'&&e.target===field&&found.length){e.preventDefault();choose(found[0])}
   });
   list();field.focus();
 }
 function mount(){
   observer?.disconnect();
   const root=document.querySelector('.indoor');
   if(!root||!view)return;
   const viewport=root.querySelector('.if-window'), plane=root.querySelector('.if-plan'), nav=root.querySelector('.if-guides');
   const {code,near,selected,focus,mode}=view, remember=prev?.code===code&&prev.session===ui.inside?prev:null;
   let map,w=0,h=0,targets={},gesture=null,block=false,raf;
   const scroll=(x,y,smooth=false)=>viewport.scrollTo({left:x-w/2,top:y-h/2,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
   function describe(){
     const x=viewport.scrollLeft,y=viewport.scrollTop;
     const prevPen=map.spots.reduce((best,s)=>Math.hypot(s.x-x-w/2,s.y-y-h/2)<Math.hypot(best.x-x-w/2,best.y-y-h/2)?s:best);
     prev={code,session:ui.inside,near,selected,focus,mode,x,y,center:prevPen.p,positions:map.positions};
     const groups={};
     const aisle=map.halls.reduce((a,b)=>Math.abs(a-x-w/2)<Math.abs(b-x-w/2)?a:b)-x;
     nav.style.setProperty('--hall',Math.round(clamp(aisle,91,w-91))+'px');
     // Keep door names and the content of unusually wide or tall pens in view.
     for(const slab of map.doors)slab.style.transform='translateX('+Math.max(0,Math.min(map.overhang,x))+'px)';
     for(const s of map.spots){
       if(s.body){
         const l=Math.max(0,x-s.x+s.w/2),r=Math.max(0,s.x+s.w/2-x-w);
         const t=Math.max(0,y-s.y+s.h/2),b=Math.max(0,s.y+s.h/2-y-h);
         const vis=s.w-l-r;
         s.body.style.width=(Math.min(s.w-20,Math.max(110,vis-20)))+'px';
         s.body.style.left=Math.max(10,Math.min(s.w-120,l+10))+'px';
         const move=Math.max(0,(s.h-s.body.offsetHeight-2)/2);
         s.body.style.transform='translateY('+Math.min(move,Math.max(-move,(t-b)/2))+'px)';
       }
       if(!s.open)continue;
       const xh=s.body?Math.max(0,s.w/2-49):0, yh=s.body?Math.max(0,s.h/2-32):0;
       const dir=s.x+xh<x+10?'left':s.x-xh>x+w-10?'right':s.y+yh<y+10?'up':s.y-yh>y+h-10?'down':'';
       if(dir)(groups[dir]??=[]).push(s);
     }
     targets={};
     const html=['left','up','down','right'].map(dir=>{
       const a=groups[dir];
       if(!a)return '';
       const dist=s=>Math.hypot(s.x-x-w/2,s.y-y-h/2);
       targets[dir]=a.reduce((best,s)=>dist(s)<dist(best)?s:best);
       return route(dir,a.length);
     }).join('');
     if(nav.dataset.guides!==html){nav.dataset.guides=html;nav.innerHTML=html}
     root.classList.toggle('if-compact',Object.keys(groups).length>3&&w<355);
     root.classList.toggle('if-top',y>1);root.classList.toggle('if-bottom',y+h<map.H-1);
   }
   function paint(){
     if(!root.isConnected)return;
     const width=viewport.clientWidth,height=viewport.clientHeight;
     if(!width||!height||w===width&&h===height)return;
     const first=!map,before=map?prev:remember;
     w=width;h=height;map=build(w,h);
     plane.style.width=map.W+'px';plane.style.height=map.H+'px';
     plane.innerHTML=map.markup;
     map.doors=plane.querySelectorAll('.if-door');
     for(const s of map.spots)if(s.w>w*.7||s.h>125){
       s.body=plane.querySelector('[data-pen="'+s.p+'"] .if-pen-body');
       if(s.body){s.body.style.position='absolute';s.body.style.width='calc(100% - 20px)';s.body.style.left='10px'}
     }
     root.classList.toggle('if-near',!!near);
     root.classList.toggle('if-selected',!!selected);
     const wanted=selected||focus||(before?.near!==near?before?.selected||before?.center:null);
     const target=map.spots.find(s=>s.p===wanted);
     if(target){
       const lane=map.halls.reduce((a,b)=>Math.abs(a-target.x)<Math.abs(b-target.x)?a:b);
       scroll(target.w>w*.7||Math.abs(target.x-lane)<w/2-10?lane:target.x,target.y);
     }else if(before&&before.near===near&&before.mode===mode){
       viewport.scrollLeft=before.x;viewport.scrollTop=before.y;
     }else{
       scroll(map.halls[0],map.H);
     }
     describe();
     // Keep the tapped pen anchored through a zoom and show the direction of a step.
     const start=before?.positions.get(wanted);
     if(first&&target&&start&&(before.near!==near||selected&&before.selected!==selected)
         &&!matchMedia('(prefers-reduced-motion: reduce)').matches){
       const dx=start.x-before.x-target.x+viewport.scrollLeft,dy=start.y-before.y-target.y+viewport.scrollTop;
       const scale=before.near===near?1:Math.max(.68,Math.min(1.4,start.h/target.h));
       if(Math.abs(dx)<w&&Math.abs(dy)<h&&(scale!==1||Math.abs(dx)+Math.abs(dy)>1)){
         plane.style.transformOrigin=target.x+'px '+target.y+'px';
         plane.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},{transform:'none'}],
           {duration:scale===1?145:215,easing:'cubic-bezier(.22,.7,.24,1)'});
       }
     }
   }
   root.querySelector('.if-find').addEventListener('click',findPen);
   viewport.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(root.isConnected)describe()})},{passive:true});
   nav.addEventListener('click',e=>{
     const a=targets[e.target.closest('[data-way]')?.dataset.way];
     if(a){e.stopPropagation();const center=map.halls.reduce((b,c)=>Math.abs(b-a.x)<Math.abs(c-a.x)?b:c);scroll(a.w>w*.7||Math.abs(a.x-center)<w/2-10?center:a.x,a.y,true)}
   });
   viewport.addEventListener('pointerdown',e=>{
     if(e.pointerType==='touch'||!e.isPrimary||e.button!==0)return;
     gesture={id:e.pointerId,x:e.clientX,y:e.clientY,l:viewport.scrollLeft,t:viewport.scrollTop};
     block=false;
   });
   viewport.addEventListener('pointermove',e=>{
     if(!gesture||gesture.id!==e.pointerId)return;
     const dx=gesture.x-e.clientX,dy=gesture.y-e.clientY;
     if(!block&&Math.hypot(dx,dy)<6)return;
     if(!block){viewport.setPointerCapture(e.pointerId);viewport.classList.add('if-drag');block=true}
     viewport.scrollLeft=gesture.l+dx;viewport.scrollTop=gesture.t+dy;
   });
   const release=()=>{gesture=null;viewport.classList.remove('if-drag')};
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(ev,release);
   viewport.addEventListener('click',e=>{if(block&&e.detail){e.preventDefault();e.stopPropagation()}block=false},true);
   paint();
   observer=new ResizeObserver(paint);
   observer.observe(viewport);
 }
 return {html,mount,pens};
})();
function floorView(data){return indoorMap.html(data)}
function floorPens(code){return indoorMap.pens(code)}
function mountFloor(){indoorMap.mount()}
