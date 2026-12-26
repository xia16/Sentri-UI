// Run from the prototype directory. One geometry check for every road segment,
// then exercise map navigation at a short, standard and tall phone width.
const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch(),errors=[];
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const url=pathToFileURL(resolve('Home.html')).href;
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.evaluate(()=>document.fonts.ready);
 const geo=await page.evaluate(()=>{
   let roadSegments=0,buildings=0,rooms=0;
   function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
   function check(ok,msg){if(!ok)throw Error(msg)}
   for(const scene of scenarios){
     const p=planFor(scene.id),site=siteFor(p);
     check(site.rooms.size===p.rooms.length,'missing room '+scene.id);
     for(const b of site.blocks){
       buildings++;
       check(!site.blocks.some(c=>c!==b&&hit(b,c)),'buildings overlap '+b.key);
     }
     for(const r of site.rooms.values()){
       rooms++;
       const b=r.b;
       check(r.x>=b.x&&r.y>=b.y&&r.x+r.w<=b.x+b.w&&r.y+r.h<=b.y+b.h,'room outside building '+r.code);
       check(![...site.rooms.values()].some(t=>t!==r&&hit(t,r)),'overlapping room '+r.code);
     }
     for(const line of site.lanes){
       for(let i=1;i<line.length;i++){
         const [x,y]=line[i-1],[u,v]=line[i];
         check(x===u||y===v,'diagonal');
         const track={x:Math.min(x,u)-(x===u?5.5:0),y:Math.min(y,v)-(y===v?5.5:0),w:Math.abs(u-x)||11,h:Math.abs(v-y)||11};
         roadSegments++;
         for(const r of site.rooms.values())check(!hit(track,r),scene.id+' road over room '+r.code);
       }
     }
   }
   return {roadSegments,buildings,rooms};
 });
 console.log('Map footprints and path clearance',geo);
 let checks=0;
 for(const [width,height] of [[320,568],[360,740],[390,844],[430,932],[490,700]]){
   await page.setViewportSize({width,height});
   const results=await page.evaluate(()=>{
     const issues=new Set(),test=(ok,msg)=>{if(!ok)issues.add(msg)};
     let n=0;
     function details(label){
       n++;
       const bar=$('.mapTools');
       test(bar.scrollWidth<=bar.clientWidth+1,'toolbar overflow '+label+' '+(bar.scrollWidth-bar.clientWidth));
       const d=distances(),box=$('.camera').getBoundingClientRect();
       const buttons=[...document.querySelectorAll('.mapTools button')];
       for(const button of buttons){
         const b=button.getBoundingClientRect();
         test(b.width>=44&&b.height>=44,'touch '+button.className);
         test(b.top>=box.top+d.top-1&&b.bottom<=box.top+d.bottom+1&&b.left>=box.left&&b.right<=box.right,'obscured button '+label);
         for(const other of buttons){
           if(button===other)continue;
           const o=other.getBoundingClientRect();
           test(b.right<=o.left||b.left>=o.right||b.bottom<=o.top||b.top>=o.bottom,'controls overlap '+label);
         }
         if(button.classList.contains('direction')){
           test(b.top<=box.top+d.top+4||b.bottom>=box.top+d.bottom-12||b.right>=box.right-4||b.left<=box.left+4,'indicator off edge '+label);
         }
       }
       if(!ui.selected){
         const groups=outsideGroups(workCodes(),ui.cam,d);
         test(groups.length===document.querySelectorAll('.direction').length,'lost direction '+label);
         test(groups.reduce((sum,g)=>sum+g.n,0)===workCodes().filter(c=>!visible(ui.site.rooms.get(c),ui.cam,d)).length,'miscounted direction '+label);
       }
       test(!$('.workLink,.legend,.roomSteps'),'redundant navigation '+label);
       for(const cell of document.querySelectorAll('.roomInset')){
         const box=cell.getBoundingClientRect(),c=cell.parentElement.dataset.code;
         const d=cell.querySelector('.cellDetail'),head=cell.querySelector('.cellHead');
         test(head.scrollWidth<=head.clientWidth+1,'header overflow '+c+' '+label);
         const keys=cell.querySelector('.atlasKinds');
         if(keys?.offsetHeight){
           const k=keys.getBoundingClientRect();
           test(k.bottom<box.bottom&&k.right<box.right&&k.top>=d.getBoundingClientRect().bottom-1,'category overlap '+c+' '+label);
         }
         if(d.offsetHeight){
           test(d.getBoundingClientRect().bottom<=box.bottom-1,'clipped '+c+' '+label);
           test(d.scrollWidth<=d.clientWidth+1,'text overflow '+c+' '+label);
         }
       }
     }
     for(const id of ['morning','return','cover','late','mixed','large','long','quiet']){
       chooseScenario(id);details(id);
       for(const r of ui.site.rooms.values()){
         const b=$('[data-code="'+r.code+'"]').getBoundingClientRect();
         test(b.width>=44&&b.height>=44,'small target '+id+' '+r.code);
         const a=activeAt(r.code);
         if(!r.locked){
           const badge=$('[data-code="'+r.code+'"] .badge');
           test(!!badge.querySelector('.spot')===!!a.open.length,'work marker '+id+' '+r.code);
           if(a.next&&!a.open.length)test(badge.querySelector('svg'),'missing return clock '+id+' '+r.code);
           if(a.done.length&&!a.open.length&&!a.next)test(badge.querySelector('svg'),'missing completion '+id+' '+r.code);
         }
       }
       if(!P.quiet){
         const origin=$('.world').style.transform;
         for(const person of P.people){
           browsePerson(person.name);
           test($('.world').style.transform===origin,'camera moved on switch '+id+' '+person.name);
         }
         details(id+' coworker');
         browsePerson('You');
         toggleScale();details(id+' detail');
         toggleScale();
       }
       if(P.large||P.long){
         for(const [x,y] of [[0,0],[0,1000],[1000,0],[1000,1000],[641,672]]){
           const d=distances(),check=constrain({x,y,s:d.near});
           test([...ui.site.rooms.values()].some(r=>visible(r,check,d)),'lost in empty yard');
         }
       }
       if(P.large){
         for(let zone=0;zone<3;zone++){
           goZone(zone);test(zoneHere()===zone,'zone '+zone+' not centred');details('zone '+zone);
           const groups=outsideGroups(workCodes(),ui.cam,distances());
           test(groups.reduce((sum,g)=>sum+g.n,0)===workCodes().filter(c=>!visible(ui.site.rooms.get(c),ui.cam,distances())).length,'miscounted direction');
           for(const g of groups){goToward(g.code);test(visible(ui.site.rooms.get(g.code),ui.cam,distances()),'unreachable '+g.code)}
         }
       }
       const sample=new Set([...P.visits.map(v=>v.code),P.rooms.at(-1).code,...ui.site.blocks.map(b=>b.rooms[0].code)]);
       for(const code of sample){
         const saved={...ui.cam};showRoom(code,'',true);n++;
         const b=$('.picked').getBoundingClientRect(),v=$('.camera').getBoundingClientRect(),d=distances();
         test(b.left>=v.left-1&&b.right<=v.right+1&&b.top>=v.top+d.top-1&&b.bottom<=v.top+d.bottom+1,'framing '+id+' '+code);
         test(!$('.scale'),'double exit');
         clearRoom();
         test(Math.abs(ui.cam.x-saved.x)<1&&Math.abs(ui.cam.y-saved.y)<1,'lost origin '+id+' '+code);
       }
     }
     return {issues:[...issues],n};
   });
   if(results.issues.length)errors.push(width+' '+results.issues.join(' | '));checks+=results.n;
 }
 await page.setViewportSize({width:320,height:568});
 await page.evaluate(()=>chooseScenario('return'));
 if(await page.evaluate(()=>typeof resumeAt==='function')){
   assert.equal(await page.locator('[data-code=S1][data-status=later]').count(),1);
   await page.evaluate(()=>go('advance:15:30'));
   assert.equal(await page.locator('[data-code=S1] .spot').count(),1);
   await page.evaluate(()=>go('advance:15:45'));
   assert.equal(await page.locator('[data-code=S2] .spot').count(),1);
   console.log('Morning return clock, repeated heat check and an overlapping afternoon walk passed');
 }
 console.log(checks+' checks for map controls, detail text, selections and zoom origins');
 // Replay all three navigation alternatives with touch input, including the
 // comparison that has no drawer on its first tap. This is deliberately not a
 // programmatic call to showRoom – it also tests hit targets under the overlays.
 const tap=key=>page.locator('#phone button[data-go="'+key+'"]').first().tap({timeout:2200});
 const camera=()=>page.evaluate(()=>[ui.cam.x,ui.cam.y,ui.cam.s]);
 for(const mode of ['preview','button','browse']){
   await page.goto(url+'?day=large&variant='+mode);
   await page.evaluate(()=>document.fonts.ready);
   for(const [width,height] of [[320,568],[390,844],[430,932]]){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>chooseScenario('large'));
     const before=await camera();
     await tap('room:S1');
     if(mode==='browse'){
       assert.equal(await page.locator('.roomDock').count(),0);
       assert.equal(await page.locator('.closeUp').count(),1);
       await tap('room:S1');
     }
     assert.equal(await page.locator('.roomDock').count(),1);
     assert.equal(await page.locator('.picked').getAttribute('data-code'),'S1');
     await tap('room:S2');
     assert.equal(await page.locator('.picked').getAttribute('data-code'),'S2');
     await tap('unpick');
     if(mode==='button')await tap('scale');
     if(mode!=='preview'){
       assert.equal(await page.locator('.closeUp').count(),1);
       const point=await page.evaluate(()=>{
         const d=distances();
         for(let y=d.top+14;y<d.bottom-14;y+=10)for(let x=17;x<d.w-17;x+=10){
           const el=document.elementFromPoint(x,y);
           if(!el.closest('button')&&el.closest('.mapWindow'))return {x,y};
         }
       });
       assert(point,'no space to tap out of zoom');
       await page.touchscreen.tap(point.x,point.y);
     }
     assert.equal(await page.locator('.closeUp').count(),0);
     assert.deepEqual(await camera(),before);
     const first=page.locator('.direction').first();
     const code=(await first.getAttribute('data-go')).split(':')[1];
     await first.tap();
     assert(await page.evaluate(code=>visible(ui.site.rooms.get(code),ui.cam,distances()),code));
     await tap('zones');await tap('yard:2');
     assert.equal(await page.evaluate(()=>zoneHere()),2);
     await page.evaluate(()=>chooseScenario('long'));
     const [initialX]=await camera();
     const session=await page.context().newCDPSession(page);
     const send=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
     await send('touchStart',245,212);await send('touchMove',156,212);
     await send('touchMove',51,214);await send('touchEnd');
     const [afterX]=await camera();assert(afterX>initialX);
     assert.equal(await page.locator('.roomDock').count(),0);
     await session.detach();
     await page.waitForFunction(()=>performance.now()>=suppress);
   }
   console.log('Touch navigation at three phone sizes passed ('+mode+')');
 }
 assert.equal(errors.length,0,errors.join('\n'));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
