const assert=require('node:assert/strict');
const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const url=process.env.HOME_PREVIEW||pathToFileURL(resolve('Home.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:url.startsWith('file:'),reducedMotion:'reduce'});
 const cdp=await p.context().newCDPSession(p);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())});
 p.setDefaultTimeout(3500);
 const q=sel=>p.locator(sel).first(),tap=key=>q('#phone button[data-go="'+key+'"]:visible').tap(),open=async(day,mode='preview')=>{const link=new URL(url);link.searchParams.set('day',day);link.searchParams.set('variant',mode);await p.goto(link.href);await p.evaluate(()=>document.fonts.ready)};
 const status=()=>p.evaluate(()=>({cam:ui.cam,level:ui.level,room:ui.selected,page:ui.page,filter:ui.filter,tab:ui.tab,chapter:player.index,playing:player.playing,time:player.time,ended:player.ended,site:ui.site.rooms.size}));
 const has=async(sel,str)=>{const text=await q(sel).innerText();assert.ok(text.includes(str),sel+' missing '+str+' in '+text)};
 const matches=async expected=>{const state=await status();for(const [key,val] of Object.entries(expected))assert.deepEqual(state[key],val,key+' should be '+JSON.stringify(val)+' got '+JSON.stringify(state[key]))};
 const gesture=async(x,y,x1,y1)=>{
   const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
   await send('touchStart',x,y);await send('touchMove',(x+x1)/2,(y+y1)/2);await send('touchMove',x1,y1);await send('touchEnd');
 };
 await open('morning');await matches({site:37,room:'',level:0,filter:'You'});
 const initial=(await status()).cam;

 const play=async(...keys)=>{for(const key of keys)await tap(key)};
 const absent=async sel=>assert.equal(await p.locator(sel).count(),0,sel);
 const is=async expr=>assert.ok(await p.evaluate(expr),expr);
 const present=async sel=>assert.ok(await p.locator(sel).count(),sel);
 const tapGround=async()=>{
    const point=await p.evaluate(()=>{
      const d=distances(),box=$('.camera').getBoundingClientRect();
      for(let y=d.top+12;y<d.bottom-6;y+=7)for(let x=10;x<d.w-10;x+=7){
        const target=document.elementFromPoint(x+box.left,y+box.top);
        if(target?.closest('.camera')&&!target.closest('[data-go]'))return [x+box.left,y+box.top];
      }
    });
    assert.ok(point,'there is space to dismiss a selection');await p.touchscreen.tap(...point);
 };
 const noClutter='.legend,.mapKey,.workLink,.roomSteps,.alsoHere,.batchSummary,[data-go="otherJobs"],[data-go="search"],[data-go="work"],[data-go^="nearby:"],[data-go="filter:Everyone"]';
 await absent(noClutter);await absent('.scale');
 await present('[data-code=S1] .spot');await present('[data-code=G2] .spot');
 await present('[data-code=S1] .peer');await absent('[data-code=F4] .spot');await present('[data-code=F4] .peer');
 await has('.nextVisit','Service 1');await has('.nextVisit','repair kit');
 await tap('people');await absent(noClutter);await present('.whoChoice[aria-pressed=true]');
 await tap('filter:Rosa');await matches({filter:'Rosa',cam:initial});await has('.nextVisit','Service 1');
 await present('[data-code=F4] .spot');await absent('[data-code=G2] .spot');
 await tap('filter:You');await matches({cam:initial,filter:'You'});
 await tap('room:S1');await matches({level:1,room:'S1'});
 await has('.picked','Heat check');await absent(noClutter);await absent('.scale');
 await has('.roomHeading','Morning');await has('.isJob','Heat check');await tap('detail:0');await has('.taskPage','15:30');await tap('taskBack');
 await has('.roomDock','repair kit');await present('.isJob [aria-label="You"]');await present('.isJob [aria-label="Lena"]');
 await tapGround();await matches({room:'',level:0,cam:initial});
 await play('room:S2','room:G1');await matches({room:'G1'});
 const originalRows=await p.locator('.visitRow').allTextContents(),beforeSwitch=(await status()).cam;
 assert.equal(await p.locator('.isJob').count(),3);await has('.roomDock','Vaccination');await present('.isWalk.highlighted');
 await play('people','filter:Lena');await matches({room:'G1',filter:'Lena',cam:beforeSwitch});
 assert.deepEqual(await p.locator('.visitRow').allTextContents(),originalRows);
 assert.equal(await p.locator('.isJob.highlighted').count(),3);
 await absent('.isWalk.highlighted');await tap('filter:You');await absent(noClutter);
 await play('unpick','room:N3');await absent('[data-go=enter]');await has('.access','Only Tom');
 await play('unpick','room:F1');await has('.roomDock','No visits');await play('enter','pen:A02','notePen');
 await q('#newNote').fill('Front gate <inspect>');await tap('saveNote');await has('.penRows','Front gate <inspect>');await play('farm','unpick');
 console.log('PASS selection, two zoom states, restrictions, team disclosure and pen notes');
 await play('room:S1','enter');await has('.walkDrawer','Watch');await play('task:0');await matches({page:'entry'});
 await has('.prodTitle','A02');await play('answer:1');await is('inVisit().jobs[1].targets.includes("A02")');
 await tap('undoResult');await is('!inVisit().jobs[1].targets.includes("A02")');
 await play('answer:0','continueTask','step:-1');await has('.resultLine','Not in heat');await tap('step:1');await has('.prodTitle','A03');
 await play('answer:0','continueTask','penItems');await has('.sheet','Lame');
 await play('dismiss','answer:0','continueTask','answer:0','finishTask','endTask');await has('.saved','Next at 15:30');
 await tap('task:1');await has('.prodTitle','B02');await play('answer:0','doseCode:JY001','recorded','continueTask','answer:0','doseCode:JY002','recorded','finishTask','endTask');
 await play('farm');await present('[data-code=S1] .spot');assert.equal(await p.locator('.isJob.recorded').count(),2);
 await play('enter','kind:wrench','item:0');await has('.sheet','Drinker not working');
 await tap('resolve:0');await absent('[data-go="kind:wrench"]');await play('allTasks','item:0','unresolve:0');
 await play('finishWalk','endWalk','farm');await has('.roomDock','follow-up');await present('[data-code=S1] .spot');
 await play('enter','kind:wrench','item:0','resolve:0','kind:feed','item:4');
 await has('.sheet','feed curve');await has('.ration','2.4 kg');await play('resolve:4','kind:ruler','item:5');
 await tap('resolve:5');await has('.formError','Enter');
 for(const n of [14,15,16,17,18]){await q('#sampleValue').fill(String(n));await tap('resolve:5')}
 await tap('farm');await has('.roomDock','Return at 15:30');await present('[data-code=S1].later');
 await play('scenes','advance:15:30');await present('[data-code=S1] .spot');await play('room:S1','enter','task:0');await has('.question','Afternoon check');
 console.log('PASS full heat check, undo, mating, fault, feed, measurements, outstanding repairs and afternoon reset');
 await open('return');await has('.nextVisit','Resume');await play('room:S2');await has('.roomDock','2 of 7 checks recorded');await has('.isJob','2 sows left');await tap('detail:0');await has('.taskPage','15:45');await tap('taskBack');await play('enter','task:0');await has('.prodTitle','A03');
 await play('answer:0','continueTask','answer:0','finishTask','endTask','task:1','answer:1','continueTask','answer:1','continueTask','answer:1','finishTask','endTask');
 await play('kind:dose','item:0','resolve:0','kind:dose','item:4','resolve:4','kind:wrench','item:3','resolve:3','finishWalk','endWalk','farm');
 await has('.roomDock','Return at 15:45');await present('[data-code=S2].later');
 await play('scenes','advance:15:30');await present('[data-code=S2].later');
 await play('scenes','advance:15:45');await present('[data-code=S2] .spot');await play('room:S2','enter');await has('.walkDrawer','Watch');
 await open('morning');await play('room:G2','enter','kind:eye');assert.equal(await p.locator('.sheet .itemLine').count(),5);
 await play('dismiss','finishWalk','endWalk','farm');await present('[data-code=G2].done');
 await is('visitBy("G2-1110").walk.items.length===5');await play('unpick','brief','tab:mine');
 await has('.read','Room task');await has('.read','Production');await play('pack:0','pack:1');await has('.bring','Packed');
 await play('fold:bring','pack:0');await has('.bring','1 of 2');await tap('info:stock');await has('.sheet','14 doses');await tap('dismiss');
 await open('quiet');await play('brief');await has('#read','Three sows');await absent('.briefTabs');
 await tap('visit:G2-0900');await has('.roomDock','Room walk');await is('workCodes().length===4');
 console.log('PASS recurring room walk, brief vs whole watch list, quiet day, bring and insight');

 await open('morning');await play('room:G1','enter','kind:feed','item:0');
 await has('.sheet','Day 56');await has('.sheet','Body score 2');await play('feedGroup:0');
 assert.equal(await p.locator('.groupPen').count(),30);await play('showPen:C05');await has('.penRows','+15%');
 await play('item:0','resolve:0','closePen');await has('.walkKeys','Feed');await is('walkCounts(inVisit().walk).feed===1');
 await play('farm','unpick','room:S1','enter','task:0','answer:1','continueTask','chooseTask','task:1');
 await is('inTask().targets.includes("A02")');await play('pen:A02','answer:0','doseCode:JY001','recorded');await is('remainingDoses("JY001")===13');
 await tap('undoResult');await is('remainingDoses("JY001")===14');
 await play('leaveTask','task:0');await has('.prodTitle','A03');await play('answer:1','chooseTask','task:1','pen:A03','answer:0');
 await absent('[data-go="doseCode:JY002"]');await play('dismiss','farm','unpick','brief','tab:mine','visit:S1-1530');
 await has('.roomDock','Later at 15:30');await is('ui.visitId==="S1-1530"');
 console.log('PASS feed groups, exceptions, heat to breeding, stock, task switching and explicit afternoon preview');
 await open('mixed');await present('[data-code=G3] .spot');await present('[data-code=G1] .spot');
 await play('brief','filter:Lena');await present('[data-code=G1] .spot');await absent('[data-code=G3] .spot');
 await play('filter:You','room:G1','enter','task:0');
 await play('answer:1','continueTask','answer:1','continueTask','answer:1','finishTask','endTask','farm');
 await present('[data-code=G1].done .peer');await present('[data-code=G1] .badge svg');
 await present('.isJob.recorded');await present('.isWalk:not(.recorded) [aria-label="Lena"]');
 await play('people','filter:Lena');await present('[data-code=G1] .spot');
 await play('unpick');await has('.nextVisit','Service 1');
 await open('cover');await play('filter:Rosa','room:F4','enter','askCover','take');
 await matches({filter:'You'});await play('task:0');await has('.prodTitle','B03');
 for(let i=0;i<4;i++){await play('answer:0','recorded');if(i!==3)await tap('continueTask')}
 await play('finishTask','endTask','farm','unpick');await has('.notice','1 room');
 await play('filter:Rosa','room:F5','enter','askCover','take','kind:wrench','item:0','resolve:0','finishWalk','endWalk','farm','unpick');await absent('.notice');
 await open('long');await play('room:F3','enter','task:0','answer:1');await q('#born0').fill('9');await play('born');await has('.resultLine','9 live');
 await open('large');await present('.direction');await absent(noClutter);
 const edge=q('.direction'),targetCode=(await edge.getAttribute('data-go')).split(':')[1];
 await edge.tap();assert.ok(await p.evaluate(code=>visible(ui.site.rooms.get(code),ui.cam,distances()),targetCode));
 await play('zones','yard:1');await has('.yardPick','East zone');await absent(noClutter);await tap('room:G9');await has('.roomDock','No visits planned');
 await open('long','button');const start=(await status()).cam;
 await gesture(280,209,65,194);await p.waitForTimeout(130);const pan=await status();assert.ok(pan.cam.x>start.x+150);assert.equal(pan.room,'');
 await tap('scale');await matches({level:1});await tap('scale');await matches({cam:pan.cam});
 console.log('PASS shared room with one worker done, pickup, new litter, zones and touch pan');
 await open('morning','browse');await tap('room:S1');await matches({room:'',level:1});await absent('.roomDock,.scale');
 await tap('room:S1');await matches({room:'S1',level:1});await tapGround();await matches({room:'',level:1});await tapGround();await matches({room:'',level:0});
 await open('morning','button');await tap('scale');const near=(await status()).cam;
 await play('room:S1','unpick');await matches({level:1,cam:near});await tap('scale');await matches({level:0});
 await open('morning');await tap('playStop');await p.waitForFunction(()=>stopPlayer?.time>0.03&&stopPlayer.playing);
 await matches({page:'home',playing:false});await tap('playStop');await is('!stopPlayer.playing');
 await play('people','filter:Rosa','playStop');await is('stopVisitId==="S1-0715"');await tap('brief');await is('!stopPlayer.playing');
 await tap('back');await absent('.invite');await has('.nextVisit','Service 1');
 console.log('PASS browse and manual zoom comparisons, stop-only audio and independent personal destination');
 await open('morning');await tap('listen');await p.waitForFunction(()=>player.time>0.05&&player.playing);
 assert.equal(await p.locator('.listen').count(),1);await tap('toggle');await matches({playing:false});
 await tap('chapters');assert.equal(await p.locator('.chapter').count(),7);await tap('jump:5');await matches({chapter:5,playing:false,tab:'mine'});
 await tap('previous');await matches({chapter:4});await tap('forward');await matches({chapter:5});await tap('toggle');await p.waitForFunction(()=>player.media.currentTime>0);
 await tap('chapters');await tap('jump:2');await matches({chapter:2,playing:true});await has('.hearing','Heat check and breeding');
 await tap('toggle');await matches({playing:false});await q('#seek').tap({position:{x:20,y:19}});await matches({chapter:0,tab:'team',playing:false});
 await tap('toggle');await p.waitForFunction(()=>player.playing);await tap('back');const seconds=(await status()).time;await matches({playing:false});
 await play('brief','toggle');assert.ok((await status()).time>=seconds-.2);await tap('chapters');await tap('jump:6');
 await p.waitForFunction(()=>player.media.readyState>=2);await p.evaluate(()=>{player.media.currentTime=player.media.duration-.25});await p.waitForFunction(()=>player.ended);
 await tap('toggle');await matches({chapter:0,playing:true});await tap('toggle');
 const clips=await p.evaluate(async()=>{
   let count=0;
   for(const s of scenarios){
     const list=planFor(s.id).chapters;
     for(const c of list)if(!narration[c.text]||!lengths[c.text])throw Error('Missing section '+c.key);
   }
   for(const [key,data] of Object.entries(narration)){
     const audio=new Audio();
     await new Promise((ok,bad)=>{audio.onloadeddata=ok;audio.onerror=bad;audio.src=data});
     if(Math.abs(audio.duration-lengths[key])>.12)throw Error('Incorrect duration');
     count++;
   }
   return count;
 });
 console.log('PASS touch pan, time scrub, chapter changes, resume, natural end and '+clips+' audio clips');
 await p.emulateMedia({reducedMotion:'no-preference'});await open('large','button');
 await tap('scale');await p.waitForTimeout(75);await gesture(261,246,120,350);await p.waitForTimeout(420);
 assert.ok(await p.evaluate(()=>Math.abs(ui.cam.s-distances().near)<.001&&ui.selected===''));
 await tap('scale');await p.waitForTimeout(350);await matches({level:0});
 await open('morning');await tap('room:S1');await p.waitForTimeout(350);
 await matches({level:1,room:'S1'});await tap('room:G1');await p.waitForTimeout(350);await matches({level:1,room:'G1'});
 await tap('unpick');await p.waitForTimeout(350);await matches({room:'',level:0,cam:initial});
 await p.setViewportSize({width:664,height:791});await open('morning');await q('#scenes [data-go="scene:large"]').click();await matches({site:101});
 assert.deepEqual(errors,[]);console.log('PASS interrupted animation, sidebar switch and zero external requests or uncaught errors');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
