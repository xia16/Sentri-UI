/* Build a compact review board from actual screens of the shipped document. */
const {chromium}=require('./tools/playwright'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
const scenes=[
 ['Room overview','g3','Tap a pen to see its stalls and animals.'],
 ['Stalls and loose pigs','housing','Select a stall or one of the loose pigs.'],
 ['Pig summary','issues','Read the stage and open an issue tag.'],
 ['Group pen','gilts','Heat history appears under each tag during Heat check.','enter','heat'],
 ['Grouped work','doses','One medicine highlights all matching pens.','filter','dose%7CAmoxicillin'],
 ['Feed by batch','feed','Open a batch to see changes and exceptions.','why','b41'],
 ['Active return check','monitor','Open the Watch tag without leaving the check.'],
 ['Recorded outcome','monitor','Return to Room walk to see the remaining issue.','ret','returned']
];
(async()=>{
 const b=await chromium.launch();
 try {
   const url=pathToFileURL(resolve(__dirname,'out/astra/see.html')).href;
   const preview=await b.newPage({viewport:{width:1100,height:880},offline:true});
   await preview.goto(url+'#monitor');
   await preview.evaluate(()=>document.fonts.ready);
   await preview.screenshot({path:'out/desktop.png'});
   const issues=[];
   const phone=await b.newPage({viewport:{width:390,height:892},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'});
   phone.on('pageerror',err=>issues.push(err.message));
   const items=[];
   for (const [title,hash,caption,act,a] of scenes) {
     await phone.goto(url+'#'+hash);
     await phone.waitForTimeout(90);await phone.evaluate(()=>document.fonts.ready);
     const frame=phone.locator('.rm-host');
     if(act)await frame.locator('[data-act="'+act+'"][data-a="'+a+'"]:visible').first().tap();
     await phone.waitForTimeout(120);
     const png=await frame.screenshot();
     items.push('<article><p>'+title+'</p><img src="data:image/png;base64,'+png.toString('base64')+'" alt="'+title+'"><span>'+caption+'</span></article>');
   }
   if(issues.length)throw new Error(issues.join('; '));
   const font=await phone.evaluate(()=>Array.from(document.querySelectorAll('style')).find(e=>e.textContent.includes('@font-face')).textContent);
   const board=await b.newPage({viewport:{width:1472,height:1740},offline:true});
   await board.setContent('<!doctype html><meta charset="utf-8"><style>'+font+'*{box-sizing:border-box}body{font:500 16px/1.4 "Plus Jakarta Sans",sans-serif;color:#223525;background:#f3f5ef;margin:0;padding:36px 42px 38px}header{display:flex;align-items:center;gap:16px;margin:0 0 22px;border-bottom:1px solid #d5ded0;padding-bottom:18px}header strong{font-size:28px;letter-spacing:-.7px}header span{color:#4f604c;margin-left:auto}main{display:grid;grid-template-columns:repeat(4,1fr);gap:25px 30px}p{margin:0 0 10px;font-size:19px;letter-spacing:-.45px;font-weight:650}img{border-radius:26px;border:1px solid #d6e1ce;display:block;width:100%;box-shadow:0 3px 14px #1729160b}article span{display:block;color:#4f604c;font-size:15px;margin-top:10px}</style><header><strong>Sentri &nbsp;·&nbsp; Room walk</strong><span>Astra &nbsp; / &nbsp; Round 13 &nbsp; / &nbsp; Sample rooms</span></header><main>'+items.join('')+'</main>');
   await board.evaluate(()=>document.fonts.ready);
   await board.screenshot({path:'out/astra/screens.png',fullPage:true});
   await board.addStyleTag({content:'body{width:1472px;zoom:.62}'});
   await board.locator('body').screenshot({path:'out/board.png'});
   console.log('Eight review states and desktop captured offline');
 } finally {await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
