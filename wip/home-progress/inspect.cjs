const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright'),{resolve}=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch();
 try{
 const [w,h,...ids]=process.argv.slice(2);
 const page=await b.newPage({viewport:{width:+w,height:+h},isMobile:w<740,hasTouch:true,reducedMotion:'reduce',offline:true});
 page.setDefaultTimeout(2400);page.on('pageerror',e=>{console.log(e.message,e.stack.slice(0,280));process.exitCode=1});
 const url=pathToFileURL(resolve('Home.html')).href;
 for(const key of ids){
  const [name,day='return',room='S2',variant='visit',...actions]=key.split('/');
  await page.goto(url+'?day='+day+'&variant='+variant+'&room='+room+(name==='compare'?'&compare=1':''));
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(85);
  for(const a of actions)await page.evaluate(action=>go(action),a);
  await page.waitForTimeout(95);
  console.log(name,await page.evaluate(()=>[...document.querySelectorAll('.roomDock,.previewScroll,.taskBody')].map(el=>[el.className,el.clientHeight,el.scrollHeight].join(' ')).join(', ')));
  await (w>740?page:page.locator('#phone')).screenshot({path:'out/'+w+'-'+name+'.png'});
 }
 } finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
