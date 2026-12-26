// Cross-visit cases that cannot be represented by a single phone screenshot.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('url'),{resolve}=require('path');
(async()=>{
 const browser=await chromium.launch();
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(3000);
 const load=async(day='return',code='S2')=>{
  await p.goto(pathToFileURL(resolve('Home.html')).href+'?day='+day+'&room='+code);
  await p.evaluate(()=>document.fonts.ready);
 };
 const tap=async(...keys)=>{for(const key of keys)await p.locator('#phone button[data-go="'+key+'"]:visible').first().tap()};
 const text=async s=>(await p.locator(s).innerText()).replace(/\s+/g,' ');
 await load();await tap('walkPreview');
 assert.match(await text('.walkPreview'),/A07 · A12/);await tap('dismiss','detail:0','answered');
 assert.match(await text('.answers:first-child'),/A01/);
 await tap('dismiss','taskRoom:G3-1120','detail:0');
 assert.match(await text('.checkStats'),/2 of 6/);
 assert.match(await text('.taskFoot'),/Pick up in Gestation 3/);
 await tap('startHere');
 assert.match(await text('.sheet'),/Pick up/);
 await tap('take');
 assert.equal(await p.evaluate(()=>inTask().subjects[ui.inside.pen]),'1293');
 await tap('answer:0','farm','detail:0');
 assert.match(await text('.checkStats'),/3 of 6/);
 await tap('taskRoom:S2-0900','detail:0','startHere','answer:1');
 const next=()=>p.evaluate(()=>visitBy('S2-1545').jobs[0].targets);
 assert.deepEqual(await next(),['A01','A02','A07']);
 await tap('undoResult');
 assert.deepEqual(await next(),['A01','A02','A03','A07']);
 await tap('answer:1','continueTask','answer:1','finishTask','endTask','farm');
 assert.equal((await next()).length,2);
 console.log('PASS grouped walk, review, transfer, distinct subjects, return eligibility and Undo');
 await load();await tap('scenes','advance:15:30','scenes','advance:15:45','room:S2');
 assert.match(await text('.roomHeading'),/Afternoon/);
 await tap('visit:S2-0900');
 assert.match(await text('.roomHeading'),/Morning/);
 assert.match(await text('.isJob:first-of-type'),/2 sows left/);
 await tap('visit:S2-1545','detail:0');
 assert.match(await text('.checkStats'),/0 of 6/);
 await tap('taskBack','walkPreview','dismiss');
 await load('late');await tap('pastWork','detail:0');
 assert.match(await text('.checkStats'),/6 of 6/);
 await tap('taskBack','pastWork','dismiss');
 await load();await tap('detail:0','endReview','endSeries','taskBack','scenes','advance:15:30','scenes','advance:15:45','room:S2');
 assert.equal(await p.locator('.jobRow').count(),0);
 assert.ok(await p.locator('.isWalk').isVisible());
 console.log('PASS overlap switch, completed morning, scheduled return, cancellation preserves the afternoon walk');
 const findings=[];let tested=0;
 for(const [width,height] of [[320,568],[345,667],[360,740],[375,812],[390,844],[412,915],[430,932]]){
  await p.setViewportSize({width,height});
  const result=await p.evaluate(()=>{
    const issues=[];let n=0;
    for(const [scene,room] of [['morning','S1'],['return','S2'],['morning','G1'],['late','S2'],['mixed','G1'],['quiet','G2'],['cover','F4'],['long','F3'],['large','G9'],['morning','N3']]){
      chooseScenario(scene);showRoom(room,'',true);
      const audit=()=>{
        n++;
        for(const el of document.querySelectorAll('.previewScroll,.jobRow,.taskNames,.taskRoom,.walkBand,.taskFoot,.taskNav,.roomHeading,.endFoot,.days,.checkStats,.taskDisplay,.timeSlot,.sheetTitle,.titleTask')){
          if(el.scrollWidth>el.clientWidth+2||el.matches('.previewScroll')&&el.scrollHeight>el.clientHeight+2)issues.push([scene,room,el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
        }
      };
      audit();
      for(const item of document.querySelectorAll('.jobRow')){
        go(item.dataset.go);audit();
        if(document.querySelector('.reviewEnd')){go('endReview');audit();go('dismiss')}
        go('taskBack');audit();
      }
      if(document.querySelector('.isWalk')){go('walkPreview');audit();go('dismiss')}
    }
    return {issues,n};
  });
  tested+=result.n;
  if(result.issues.length)findings.push([width,result.issues]);
 }
 console.log(tested+' room, task, walk and review screens',JSON.stringify(findings).slice(0,500));
 assert.equal(findings.length,0);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message,err.stack.split('\n').filter(l=>l.includes('scope-check.cjs')));process.exitCode=1})
