// The active production controls must survive an overflowing row of Watch tags.
const {chromium}=require('./tools/playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

async function run(browser,width,height) {
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(3000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve('out/astra/see.html')).href+'#s1');
 await page.evaluate(()=>document.fonts.ready);
 const host=page.locator('.rm-host');
 const frame=()=>host.evaluate(h=>{
   const m=h.querySelector('.rm-map'),s=h.__st;
   return [s.view,s.task,s.open,s.sheet,m.scrollLeft,m.scrollTop,...Array.from(h.querySelectorAll('.rm-pn [data-act=heat],.rm-rail button'),el=>{
     const b=el.getBoundingClientRect();
     return [b.x,b.y,b.width,b.height].map(v=>Math.round(v));
   })];
 });
 await host.evaluate(h=>{h.__do('enter','heat');h.__do('stall','A05')});
 await page.waitForTimeout(600);
 const before=await frame();
 assert.deepEqual(before.slice(0,4),['prod','heat','A05',null]);
 assert.ok(before.length>=11);
 for(const tag of ['Thin','Off feed']){
   await host.evaluate(h=>h.__do('record'));
   await page.waitForTimeout(180);
   assert.deepEqual((await frame()).slice(4,6),before.slice(4,6));
   await host.evaluate((h,t)=>h.__do('act','condition|'+t),tag);
   await page.waitForTimeout(190);
   assert.deepEqual(await frame(),before);
   assert.ok(await host.locator('.rm-tt b').evaluate(el=>el.scrollWidth<=el.clientWidth),'save confirmation should fit');
 }
 const row=host.locator('.rm-pn .tag-track');
 assert.ok(await row.evaluate(el=>el.scrollWidth>el.clientWidth));
 const bounds=await row.boundingBox(),x=Math.floor(bounds.x+bounds.width-10),y=Math.floor(bounds.y+bounds.height/2);
 const cdp=await page.context().newCDPSession(page);
 const swipe=(type,offset)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-offset,y}]});
 await swipe('touchStart',0);
 for(let i=1;i<=8;i++){
   await swipe('touchMove',i*24);
   await page.waitForTimeout(24);
 }
 await swipe('touchEnd');
 await page.waitForTimeout(420);
 assert.ok(await row.evaluate(el=>el.scrollLeft>50),'swipe should reveal later tags');
 assert.deepEqual(await frame(),before);
 const tag=row.locator('[data-act=side]').last();
 const label=(await tag.innerText()).split('·')[0].trim();
 await tag.tap();
 await page.waitForTimeout(165);
 assert.equal(await host.evaluate(h=>h.__st.sheet?.t),'side');
 assert.ok((await host.locator('.rm-ov').innerText()).includes(label));
 await host.locator('[data-act=sheetX]:visible').first().tap();
 await page.waitForTimeout(165);
 assert.deepEqual(await frame(),before);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS adding, swiping, opening and closing tags during Heat check at '+width+'×'+height);
}
(async()=>{
 const b=await chromium.launch();
 try { for(const [w,h] of [[320,640],[390,844]])await run(b,w,h); } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
