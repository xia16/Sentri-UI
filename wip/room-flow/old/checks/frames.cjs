const {chromium}=require('./tools/playwright'),path=require('path'), fs=require('fs');
(async()=>{
 const browser=await chromium.launch();
 try {
 const protocols = {
  day:'s1',double:'s1 stall:B02', pig:'s1 stall:B09',heat:'s1 enter:heat stall:B09',fault:'s1 stall:B09 side:f1',
  note:'s1 kind:note stall:B02',wait:'s1 kind:fault stall:B09 how:f1|Not%20yet', fix:'s1 kind:fault stall:B09',schedule:'s1 enter:heat stall:A06',
  tags:'g1 enter:ret stall:A12',resolved:'g1 enter:ret stall:A12 ret:returned',map:'g1 enter:ret stall:A12 ret:returned close exit',
  prep:'s2 enter:preg stall:B12',preg:'s2 enter:preg stall:B05', layer:'g1 enter:ret stall:A12 layers',
  vac:'n1 enter:vac stall:A02',breed:'s1 enter:breed stall:A01',proc:'f1 enter:proc stall:A02', watch:'g1 kind:watch',feed:'g1 kind:feed',dose:'sk kind:dose',
  group:'q1 stall:A01',gilt:'q1 enter:heat stall:A01',single:'q1 enter:heat stall:A01 stall:A01#1832',
  inside:'g3 stall:A01',stalls:'g3',sick:'sk kind:dose stall:C01',turn:'s1 stall:A15 next',q5:'q1 stall:A05',q6:'q1 stall:A06',
  calm:'s1 stall:A01',one:'s1 stall:B02 side:w4', side:'g1 enter:ret stall:A12 side:w1', doseone:'s2 kind:dose stall:A07',
  deck:'g1', notes:'s1 kind:note',asks:'s1 kind:asks',sample:'g1 kind:asks req', record:'s1 stall:A05 record'
 };
 const W=+process.argv[2]||390,H=+process.argv[3]||844;
 const page=await browser.newPage({viewport:{width:W,height:H},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(2500);
 page.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
 await page.goto('file://'+path.resolve('out/astra/see.html'));
 await page.evaluate(()=>document.fonts.ready);
 for (const name of process.argv.slice(4)){
  const [id,...steps]=(protocols[name]||name).split(' ');
  const r=page.locator('.rm-host');
  await page.evaluate(({id,steps})=>{
   show(id); const host=document.querySelector('.rm-host');
   steps.forEach(k=>{let [t,...values]=k.split(':'); host.__do(t,values.length?decodeURIComponent(values.join(':')):undefined)});
  },{id,steps});
  await page.waitForTimeout(75);
  await r.screenshot({path:'out/'+W+'-'+name+'.png'});
 }
 }finally{await browser.close()}
})().catch(e=>{console.log(e.message);process.exitCode=1})
