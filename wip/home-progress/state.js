// Visit state is derived from the assigned work, never from the text in the brief.
// Observation records stay on a pen until the condition changes. Completing a walk
// does not remove observations or silently resolve a repair.
const personal='You', everyone='Everyone';
let P,ui;
const sameWorker=(who,person)=>person===everyone||who.includes(person);
const rightNow=()=>minutes(P.scene.time);
const later=v=>v.repeat&&rightNow()<v.at;
const leftOf=j=>j.targets.filter(p=>!j.results[p]);
const actionable=i=>i.kind!=='eye'&&i.kind!=='note';
const openItems=w=>w?w.items.filter(i=>actionable(i)&&!i.resolved):[];
const closedWalk=w=>!!w?.done&&!openItems(w).length;
const visitBy=id=>P.visits.find(v=>v.id===id);
function scopedVisit(v,person){
 const jobs=v.jobs.filter(j=>!j.cancelled&&sameWorker(j.by,person));
 const walk=v.walk&&sameWorker([v.walk.by],person)?v.walk:null;
 if(!jobs.length&&!walk)return null;
 const completed=jobs.every(j=>j.done)&&(!walk||closedWalk(walk));
 const done=completed?[...jobs.map(t=>t.done),walk?.done].filter(Boolean).sort().at(-1)||P.scene.time:'';
 return {...v,jobs,walk,done,needsCover:v.needsCover&&!done};
}
function schedule(person=ui.filter,code){
 return P.visits.filter(v=>!code||code===v.code).map(v=>scopedVisit(v,person)).filter(Boolean);
}
function roomScope(code){
 return ui.filter!==everyone&&schedule(ui.filter,code).length?ui.filter:everyone;
}
function activeAt(code,person=ui.filter){
 const list=schedule(person,code), done=list.filter(v=>v.done), future=list.filter(v=>!v.done&&later(v));
 const open=list.filter(v=>!v.done&&!later(v)).sort((a,b)=>b.at-a.at),production=open.flatMap(v=>v.jobs.filter(j=>!j.done));
 const walked=open.find(v=>v.walk&&!closedWalk(v.walk));
 return {open,done,production,count:production.length,walk:!!walked,round:walked?.walk,cover:open.some(v=>v.needsCover),next:future[0],later:!!future.length};
}
function currentVisit(code){
 const a=activeAt(code,everyone);
 return visitBy((a.open.find(v=>v.id===ui.visitId)||a.open[0]||a.done.find(v=>v.id===ui.visitId)||a.done.at(-1))?.id);
}
function progressOf(t){
 // Previously finished fixtures have a count but no per-pig history.
 return t.done&&!t.ended&&!Object.keys(t.results).length?t.targets.length:t.targets.filter(p=>!!t.results[p]).length;
}
function productionName(jobs){
 if(!jobs?.length)return 'Room walk';
 const names=jobs.map(t=>t.name);
 if(jobs.length===2&&jobs[0].kind==='heat'&&jobs[1].kind==='breed')return 'Heat check & breeding';
 return names.length===1?names[0]:names[0]+' +'+(names.length-1)+' more';
}
function jobTitle(v){return productionName(v.jobs.filter(t=>!t.done||v.done))}
function scopeName(person=ui.filter){return person==='You'?'My work':person===everyone?'Everyone':person+'’s work'}
function nextVisit(){
 const list=schedule().filter(v=>!v.done&&!later(v)&&!P.room(v.code).locked);
 if(ui.filter===everyone&&P.cover)return list.find(v=>v.needsCover)||list[0];
 return list[0];
}
const pendingCover=()=>P.visits.filter(v=>v.needsCover&&!scopedVisit(v,everyone).done);
function takeOver(v){
 if(!v||P.room(v.code).locked)return;
 let changed=false;
 for(const t of v.jobs)if(!t.done&&!t.by.includes('You')){
   t.by=['You',...t.by.slice(1)];changed=true;
 }
 if(v.walk&&!closedWalk(v.walk)&&v.walk.by!=='You'){v.walk.by='You';changed=true}
 if(changed){v.needsCover=false;v.who=[...new Set([...v.jobs.flatMap(t=>t.by),...(v.walk?[v.walk.by]:[])])];v.taken=true}
 ui.filter='You';ui.overlay='';ui.visitId=v.id;render();announce('Added to my work');
}
function resumeAt(time){
 // A review clock. An unanswered morning round stays visible when the next one falls due.
 if(minutes(time)<=rightNow())return;
 P.scene.time=time;ui.overlay='';ui.page='home';ui.visitId='';
 ui.cam=null;ui.selected='';ui.level=0;ui.panned=false;ui.origin=null;
 player.pause();render();drawSidebar();announce('Review time '+time);
}
function resolveCurrent(v){
 const scope=scopedVisit(v,everyone);
 v.done=scope?.done||'';
 if(v.done)v.needsCover=false;
 if(v.done&&ui.folds)ui.folds[v.id]=true;
}
function nextTime(){
 return P.visits.filter(v=>v.repeat&&later(v)&&scopedVisit(v,everyone)&&!scopedVisit(v,everyone).done).map(v=>v.time).sort()[0];
}
function pendingHere(code){
 return activeAt(code,everyone).open;
}
function walkCounts(w){
 const out={};for(const it of w?.items||[])if(!it.resolved)out[it.kind]=(out[it.kind]||0)+1;return out;
}

function pensFor(it){return it.targets||(it.pen?[it.pen]:[])}
const onPen=(it,p)=>pensFor(it).includes(p);
const examplePen=(code,p)=>roomSamples[code]?.pens[p];
function remainingDoses(id){
 let used=0;
 for(const v of P.visits)for(const t of v.jobs)if(t.kind==='breed'){
   used+=Object.values(t.results).filter(answer=>answer==='Bred · '+id).length;
 }
 return stockExamples.find(d=>d.id===id).left-used;
}
const stockTotal=()=>stockExamples.reduce((n,d)=>n+remainingDoses(d.id),0);
