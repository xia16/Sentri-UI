const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const url=pathToFileURL(resolve('Home.html')).href;
 let tested=0,issues=[];
 page.on('pageerror',e=>issues.push(e.message));
 await page.goto(url);await page.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[320,568],[345,667],[360,740],[375,812],[390,844],[412,915],[430,932],[490,660],[540,700],[600,790],[664,791],[770,690],[1280,920]]){
   await page.setViewportSize({width,height});
   const result=await page.evaluate(async()=>{
     const errors=[],record=(msg)=>{if(!errors.includes(msg))errors.push(msg)};
     let count=0;
     function common(where){
       count++;
       const phone=$('#phone').getBoundingClientRect();
       for(const el of document.querySelectorAll('.mast,.identity strong,.mapTools,.nextVisit,.dock,.roomDock,.entryActions,.roomHeading,.read,.sheetScroll,.sheetTitle,.audioPanel,.briefHead,.teammate,.turnPage,.chapter,.inHeader,.backFarm,.penTop,.walkKeys,.stepBar,.workDrawer,.drawerBody,.prodTitle,.startJob,.sheet,.confirmFoot,.penRows,.briefTabs,.answerKeys,.inHeader,.legend')){
         const b=el.getBoundingClientRect();
         if(!b.width)continue;
         if(b.right>phone.right+1||b.left<phone.left-1||el.scrollWidth>el.clientWidth+2)record(where+' overflow '+el.className+' '+(el.scrollWidth-el.clientWidth));
         if(el.matches('.workDrawer,.entryActions')&&b.bottom>phone.bottom+1)record(where+' bottom');
         if(el.matches('.identity strong')&&b.height>31)record('name wraps '+where);
       }
     }
     for(const s of scenarios){
       chooseScenario(s.id);common(s.id);
       const site=ui.site;
       if(site.rooms.size!==P.rooms.length)record('room mismatch');
       for(const b of site.blocks){
         const other=site.blocks.find(c=>c!==b&&b.x<c.x+c.w&&b.x+b.w>c.x&&b.y<c.y+c.h&&b.y+b.h>c.y);
         if(other)record('building overlap '+b.key);
       }
       if(!P.quiet){
         ui.filter='You';render();toggleScale();common(s.id+' near');
         for(const cell of document.querySelectorAll('.roomInset')){
           const room=cell.parentElement.dataset.code;
           const txt=cell.querySelector('.cellDetail').innerText.replace(/\n/g,' ');
           const bottom=cell.querySelector('.cellDetail').getBoundingClientRect().bottom;
           if(bottom>cell.getBoundingClientRect().bottom-2||cell.scrollWidth>cell.clientWidth+1)
             record(room+' detail clip '+Math.round(bottom-cell.getBoundingClientRect().bottom)+' '+txt);
         }
         toggleScale();
       }
       for(const code of [...new Set(P.visits.map(v=>v.code)),P.rooms.at(-1).code]){
         const cam=ui.cam;
         showRoom(code,'',true);common(s.id+' selected');
         const v=$('.camera').getBoundingClientRect(),r=$('.picked').getBoundingClientRect();
         if(r.left<v.left-1||r.right>v.right+1||r.top<v.top-1||r.bottom>v.bottom+1)record('framing '+s.id+' '+code+' '+[r.x,r.y-v.y,v.width-r.width,v.height-r.height].map(Math.round));
         const body=$('.previewScroll');if(body.scrollHeight>body.clientHeight+1&&body.clientHeight<52)record('scroll area '+body.clientHeight);
         clearRoom();
         if(Math.abs(cam.x-ui.cam.x)>1||Math.abs(cam.y-ui.cam.y)>1)record('lost origin '+s.id);
       }
       if(P.large){for(const n of ['You','Lena','Rosa','Pavel','Tom']){browsePerson(n);goZone(1);common('person '+n)}}
       go('brief');common('brief');if(P.people.length){go('tab:mine');common('visits')}
       go('chapters');common('chapters');go('dismiss');go('back');
       if(['morning','mixed','long','cover','quiet'].includes(s.id)){
         for(const code of [...new Set(P.visits.map(v=>v.code))].filter(c=>['S1','S2','G1','G2','G3','F3','F4','F5','F16'].includes(c))){
           showRoom(code,'',true);go('enter');common('entered '+code);
           const v=inVisit();go('allTasks');common('all work '+code);go('dismiss');
           for(const t of v.jobs)for(const pen of t.targets)if(!floorPens(code).includes(pen))record('job out of room '+code+pen);
           for(const it of v.walk?.items||[]){
             if(it.pen&&!floorPens(code).includes(it.pen))record('walk out of room '+code+it.pen);
           }
           go('pen:'+floorPens(code)[0]);common('pen '+code);go('closePen');
           for(const t of v.jobs.filter(t=>!t.done&&ownJob(t))){
             go('task:'+v.jobs.indexOf(t));common('task '+t.name);
             const box=$('.if-window').getBoundingClientRect(),hot=$('.if-pen.here')?.getBoundingClientRect();
             if(!hot||hot.top>box.bottom||hot.bottom<box.top||hot.left>box.right||hot.right<box.left)record('hidden task target '+code+t.name);
             go('leaveTask');
           }
           go('farm');clearRoom();
         }
       }
     }
     return {errors,count};
   });
   tested+=result.count;
   if(result.errors.length)issues.push(width+' '+result.errors.join(' | '));
 }
 console.log(tested+' states, '+issues.length+' problem groups');
 if(issues.length){console.log(issues.join('\n'));process.exitCode=1}
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
