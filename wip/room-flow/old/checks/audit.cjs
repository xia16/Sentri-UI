// Touch journeys against the built page. Scenario links are shortcuts to a location only.
// Run with node audit.cjs [width height]. No network required.
const {chromium}=require('./tools/playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const url=pathToFileURL(resolve(__dirname,'out/astra/see.html')).href;
const dims=process.argv[2]?[[+process.argv[2],+process.argv[3]]]:[[320,640],[360,740],[390,844],[412,915]];
async function one(browser,[width,height]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(3000);
 const errs=[];page.on('pageerror',err=>errs.push(err.message));
 const room=page.locator('.rm-host'), q=s=>room.locator(s);
 const state=()=>room.evaluate(h=>h.__st);
 const cam=()=>room.evaluate(h=>{
   const m=h.querySelector('.rm-map'),st=h.__st;
   return [m.scrollLeft,m.scrollTop,h.dataset.level,st.open,st.flip,st.pos];
 });
 const pos=async(sel)=>q(sel).evaluateAll(list=>list.map(el=>{
   const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>Math.round(v));
 }));
 const expectPen=async id=>assert.equal((await state()).open,id);
 let route='',last='',steps=0;
 const visit=async id=>{
   route=id;last='';
   await page.goto(url+'#'+id);await page.evaluate(()=>document.fonts.ready);
   await page.waitForTimeout(85);
 };
 const tap=async(act,arg,scope='')=>{
   last=act+' '+(arg||'');
   const button=q(scope+'[data-act="'+act+'"]'+(arg!=null?'[data-a="'+arg+'"]':'')+':visible').first();
   await button.tap();
   await page.waitForTimeout(155);
   steps++;
   assert.deepEqual(errs,[]);
 };
 const text=()=>q('.rm-pn').innerText();
 const d=ms=>page.waitForTimeout(ms);
 try{
   await visit('monitor');
   const check='[data-act=ret],.rm-rail button';
   const fixed=await pos(check),home=await cam();
   assert.equal(fixed.length,5);
   assert.match(await text(),/Lame/);
   await tap('side','w1');
   assert.match(await q('.rm-ov').innerText(),/Lame/);
   await tap('untag','w1');
   assert.match(await q('.rm-ov').innerText(),/Undo/);
   await tap('untick','w1');
   await tap('sheetX');
   assert.deepEqual(await cam(),home,'Watch changed position');
   assert.deepEqual(await pos(check),fixed);
   await tap('next');
   await expectPen('A13');
   assert.deepEqual(await pos(check),fixed,'answer controls drifted at untagged pig');
   await d(170);await tap('back');
   await expectPen('A12');assert.deepEqual(await pos(check),fixed);
   await tap('ret','returned');
   assert.match(await text(),/Returned to heat/);
   await tap('layers');await tap('walk');
   assert.match(await text(),/Lame/);await expectPen('A12');
   await tap('close');
   const tile=q('.rm-place[data-a=A12]');
   assert.equal(await tile.locator('.rm-token[data-kind=watch]').count(),1);
   assert.equal(await tile.locator('.rm-token').count(),1);
   assert.doesNotMatch(await tile.innerText(),/heat|return/i);
   const free=await cam();
   await tap('enter','ret');
   assert.deepEqual(await cam(),free);
   assert.equal(await q('.rm-place[data-a=A12][data-match]').count(),0);
   await tap('stall','A12');
   assert.match(await text(),/Returned to heat/);
   await tap('undo','ret');
   assert.match(await text(),/In heat/);
   await visit('s2');
   await tap('enter','preg');
   await tap('lookup');await q('[data-lookup]').fill('B06');
   await tap('lookupGo','B06');
   await expectPen('B06');
   await tap('preg','recheck');
   const plus=q('[data-act=pdays][data-a="1"]');
   assert.ok(await plus.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+22,r.top+22))}),'Recheck stepper obscured');
   // The day stepper replaces Recheck under the same finger. Wait for the double-tap guard.
   await d(510);await tap('pdays','1');assert.equal((await state()).rec.B06.preg.days,4);
   await tap('undo','preg');assert.match(await text(),/Not pregnant/);
   await visit('issues');
   assert.match(await text(),/Off feed/); assert.match(await text(),/Ear tag/);
   await tap('side','n1'); await tap('tick','n1');await tap('sheetX');
   assert.match(await text(),/Off feed/);
   await tap('layers');const before=await cam();
   await tap('kind','watch');assert.deepEqual(await cam(),before);
   await tap('layers');await expectPen('B02');
   assert.match(await text(),/Remove tag/);
   await tap('layers');await tap('kind',null, '.layer-footer ');
   await tap('enter','heat');assert.deepEqual(await cam(),before);
   await visit('doses');const base=await cam();
   await tap('filter','dose%7CAmoxicillin');
   assert.deepEqual(await cam(),base);
   assert.deepEqual(await q('.rm-place[data-match]').evaluateAll(els=>els.map(e=>e.dataset.a).sort()),['A01','B01','C01']);
   assert.equal(await q('.rm-rail').count(),0);
   if(await q('.rm-ar:not([hidden])[data-d=up]').count()) {
     await tap('look',null,'.rm-ar[data-d=up]');
     await d(550);
   }
   await expectPen(null);
   await tap('stall','C01');await expectPen('C01');
   assert.equal(await q('.animal-cell[data-match]').count(),1);
   const animal=await q('.animal-cell[data-match]').getAttribute('data-a');
   await tap('stall',animal,'.animal-cell');
   assert.match(await text(),/Amoxicillin/);
   await tap('how'); assert.match(await text(),/Not given/);
   await tap('tick');assert.match(await text(),/Undo/);
   await tap('untick');assert.match(await text(),/Not given/);
   await tap('parentPen');await expectPen('C01');
   await visit('gilts');await expectPen('A01');
   assert.equal(await q('.animal-cell').count(),8);
   assert.equal(await q('.animal-cell:has-text("Gilt 205")').count(),8);
   assert.equal(await q('.animal-cell:has-text("heat")').count(),0);
   await tap('enter','heat');
   assert.match(await q('.rm-inside').innerText(),/prior heat/);
   await tap('stall','A01#1832','.animal-cell');await expectPen('A01#1832');
   await tap('heat','signs');assert.match(await text(),/Signs of heat/);
   await tap('next');await expectPen('A01#2913');
   assert.match(await text(),/No prior heat/);
   await tap('parentPen');await expectPen('A01');
   await tap('close');await expectPen(null);
   await visit('housing');assert.equal(await q('.stall-bank').count(),2);
   await tap('stall','A01#=7','.animal-cell');assert.match(await text(),/empty|no pig/i);
   await tap('parentPen');await tap('stall','A01#3807','.animal-cell');
   await expectPen('A01#3807');
   await visit('feed');const b=await cam();
   assert.equal(await q('[data-act=fed]').count(),0);
   await tap('why','b41');assert.deepEqual(await cam(),b);
   await tap('locateFeed','C05');assert.deepEqual(await cam(),b);
   assert.equal(await q('.rm-place[data-match]').count(),1);
   await d(525);await tap('fed','b41');assert.ok((await state()).fed.b41);
   assert.match(await text(),/Undo/);
   await d(525);await tap('fed','b41');assert.ok(!(await state()).fed.b41);
   assert.equal(await q('.rm-place[data-match]').count(),29);
   await visit('mixed');await tap('side','f1');
   await tap('how');assert.match(await q('.rm-ov').innerText(),/Not yet/);
   await tap('tick','f1');await tap('sheetX');
   assert.doesNotMatch(await text(),/Drinker not working/);
   await tap('enter','heat');await expectPen('B09');
   assert.match(await text(),/In heat/);
   console.log(width+' x '+height+'  '+steps+' taps passed');
 }catch(err){await room.screenshot({path:'out/failed-'+width+'.png'});throw new Error(width+' '+route+' '+last+': '+err.message.slice(0,450)+' '+err.stack.split('\n').find(v=>v.includes('audit.cjs')))}
 finally{await page.close()}
}
(async()=>{const browser=await chromium.launch();try{
 for(const dim of dims)await one(browser,dim);
}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
