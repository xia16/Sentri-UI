// Run against the standalone Home review. No board or network services are needed.
const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',offline:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(2400);await p.goto(pathToFileURL(resolve('Home.html')).href);await p.evaluate(()=>document.fonts.ready);
   const use=key=>p.locator('#phone button[data-go="'+key+'"]:visible').first().tap();
   const open=async code=>p.evaluate(code=>{chooseScenario('morning');showRoom(code,'',true);go('enter')},code);
   const lookup=async term=>{await p.locator('.if-find').tap();await p.locator('.if-finder input').fill(term)};
   const hit=()=>p.locator('.if-hits button').first().tap();
   const value=sel=>p.locator(sel).innerText();
   const current=()=>value('.if-pen.here');
   await open('S1');await use('task:0');
   assert.match(await current(),/4835/);assert.match(await current(),/Weaned 5 d/);
   await use('answer:1');assert.match(await current(),/In heat/);
   await use('continueTask');
   await lookup('4835');await hit();assert.match(await current(),/In heat/);
   assert.equal(await p.evaluate(()=>inTask().kind),'heat');
   await lookup('B9');await hit();assert.match(await current(),/Repair/);
   assert.equal(await p.evaluate(()=>ui.inside.pen),'B09');
   await use('continueTask');assert.equal(await p.evaluate(()=>ui.inside.pen),'A03');
   await use('leaveTask');await use('pen:A02');assert.match(await current(),/In heat/);
   await lookup('B09');await hit();
   await use('item:0');await use('resolve:0');assert.match(await current(),/Fixed/);
   assert.equal(await p.locator('.if-pen.here [data-ink=wrench]').count(),0);
   await use('closePen');await use('floorZoom');
   assert.equal(await p.locator('[data-pen=B09] .if-mark[data-ink=check]').count(),1);
   await use('kind:ruler');await use('item:5');
   await p.locator('#samplePen').selectOption('A11');
   await p.locator('#sampleValue').fill('17');await use('resolve:5');await use('dismiss');
   await lookup('A11');await hit();assert.match(await current(),/17 mm/);
   await open('G2');await lookup('4835');assert.equal(await p.locator('.if-hits button').count(),0);
   await p.keyboard.press('Escape');assert.equal(await p.locator('.if-finder').count(),0);
   await lookup('1106');await hit();assert.match(await current(),/14 pigs/);
   assert.equal(await p.evaluate(()=>ui.inside.pen),'A01');assert.match(await value('.if-find'),/1106/);
   await open('G1');await use('floorZoom');
   const before=await p.evaluate(()=>$('.if-window').scrollLeft);
   await p.locator('.if-arrow[data-way=right]').tap();
   await p.waitForFunction(x=>$('.if-window').scrollLeft>x,before);
   await p.locator('.if-arrow[data-way=up]').tap();
   assert.equal(await p.evaluate(()=>ui.inside.pen),'');
   console.log('PASS room-only tag and pen lookup, recorded and resolved statuses, group tags, directional jumps');
   let states=0;
   for(const [width,height] of [[320,568],[360,740],[390,844],[430,932],[490,660]]){
     await p.setViewportSize({width,height});
     const check=await p.evaluate(()=>{
       const issues=[],test=(ok,msg)=>{if(!ok&&!issues.includes(msg))issues.push(msg)};
       let n=0;
       function bounds(label){
         n++;
         const frame=$('.if-window').getBoundingClientRect();
         test(frame.height>=114,label+' viewport '+frame.height);
         const selected=$('.if-pen.here');
         if(selected){
           const box=selected.getBoundingClientRect();
           test(box.right>=frame.left&&box.left<frame.right&&box.bottom>frame.top&&box.top<frame.bottom,label+' selected out of view');
           const body=selected.querySelector('.if-pen-body').getBoundingClientRect();
           test(body.top>=frame.top-2&&body.bottom<=frame.bottom+2,label+' hidden content');
         }
         const controls=[...document.querySelectorAll('.if-arrow,.if-zoom,.if-find')];
         for(const [i,a] of controls.entries()){
           const box=a.getBoundingClientRect();
           test(box.width>=44&&box.height>=44,label+' small control '+a.className);
           test(box.left>=frame.left-1&&box.right<=frame.right+1,label+' control outside');
           for(const b of controls.slice(i+1)){
             const r=b.getBoundingClientRect();
             test(r.top>=box.bottom||r.bottom<=box.top||r.left>=box.right||r.right<=box.left,label+' controls overlap');
           }
         }
         for(const b of document.querySelectorAll('.if-pen:not(.empty)')){
           const body=b.querySelector('.if-pen-body');
           test(body.scrollHeight<=b.clientHeight+1,label+' content clipped '+b.dataset.pen);
           test(body.scrollWidth<=b.clientWidth+1,label+' contents too wide '+b.dataset.pen);
           if(ui.inside.near){
             const id=body.querySelector('.if-idLine');test(id.scrollWidth<=id.clientWidth+1,label+' tag clipped '+b.dataset.pen);
             const ctx=body.querySelector('.if-context');
             test(ctx.scrollWidth<=ctx.clientWidth+1,label+' context width '+b.dataset.pen);
           }
         }
       }
       chooseScenario('morning');
       for(const code of ['S1','S2','G1','G2','G3','F1','N1','Q1','B1']){
         showRoom(code,'',true);go('enter');bounds(code+' overview');
         const pens=floorPens(code);
         for(const pen of new Set([pens[0],pens.at(-1),...({G2:['C09'],G3:['A02','B22'],S1:['B02'],G1:['C22']}[code]||[])])){
           go('pen:'+pen);bounds(code+' '+pen);
         }
         go('farm');clearRoom();
       }
       return {issues,n};
     });
     states+=check.n;if(check.issues.length)errors.push(width+': '+check.issues.join(' | '));
   }
   assert.deepEqual(errors,[]);
   console.log('PASS '+states+' room states across five phone widths and nine room layouts');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
