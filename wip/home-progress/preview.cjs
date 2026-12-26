// Capture three real states of the interactive file as a compact review sheet.
const {chromium}=require(process.env.SENTRI_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1326,height:932},reducedMotion:'reduce',offline:true});
    const file=pathToFileURL(resolve('Home.html')).href;
    const images=[];
    const check=['detail:0','startHere','answer:0','continueTask','answer:0','finishTask','endTask','farm'];
    for(const actions of [[],['detail:0'],check]){
      await page.setViewportSize({width:390,height:844});
      await page.goto(file+'?day=return&room=S2');
      for(const act of actions)await page.locator('button[data-go="'+act+'"]:visible').first().click();
      await page.evaluate(()=>document.fonts.ready);
      images.push((await page.screenshot()).toString('base64'));
    }
    await page.setViewportSize({width:1326,height:932});
    await page.setContent('<style>body{display:flex;align-items:center;justify-content:center;gap:34px;background:#e5eae1;margin:0;height:100vh}img{border-radius:31px;box-shadow:0 0 0 1px #2739261c,0 0 0 6px #f8faf6, 0 18px 32px -8px #1c382423}</style>'+images.map(src=>'<img width="390" height="844" src="data:image/png;base64,'+src+'">').join(''));
    await page.screenshot({path:'Preview.png'});
    await page.addStyleTag({content:'body{zoom:.67;width:1326px;height:932px}'});
    await page.locator('body').screenshot({path:'out/proof.png'});
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
