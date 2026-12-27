// node tools/walk.cjs <page.html> <out.png> <flows.json> : plays flows by taps on the shipped page and puts the phones side by side
const {chromium}=require('./playwright'),{resolve}=require('path'),{pathToFileURL}=require('url'),fs=require('fs');
(async()=>{const [,,file,out,flows,W='390',H='844']=process.argv;const b=await chromium.launch();const F=JSON.parse(fs.readFileSync(flows));const shots=[];
 for(const f of F){const p=await b.newPage({viewport:{width:+W,height:+H+48},hasTouch:true,isMobile:true,deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(2500);
  await p.goto(pathToFileURL(resolve(file)).href+'#'+f.room);await p.waitForTimeout(500);
  const snap=async cap=>{const h=await p.$('.rm-host');shots.push({cap,png:(await h.screenshot()).toString('base64')})};
  if(!f.quiet)await snap(f.name+' · 0');let i=0;
  for(const s of f.steps||[]){i++;const quiet=s.startsWith('~'),q=quiet?s.slice(1):s;try{
    if(q.startsWith('fill:'))await p.fill('.rm-host input',q.slice(5));
    else if(q.startsWith('wait:'))await p.waitForTimeout(+q.slice(5));
    else if(q.startsWith('hold:')){const e=p.locator('.rm-host [data-hold]').first(),bx=await e.boundingBox();await p.mouse.move(bx.x+40,bx.y+20);await p.mouse.down();await p.waitForTimeout(1100);await p.mouse.up();}
    else{const [act,...r]=q.split(':'),a=r.join(':');const l=p.locator('.rm-host [data-act="'+act+'"]'+(a?'[data-a="'+a+'"]':'')+':visible').first();await l.tap();}
    await p.waitForTimeout(700);if(!quiet)await snap(f.name+' · '+i+' '+q);}catch(e){await snap(f.name+' · '+i+' FAILED '+q);console.log('FAIL',f.name,q,e.message.split('\n')[0]);break;}}
  if(errs.length)console.log('ERR',f.name,errs);await p.close();}
 const cols=Math.min(+(process.env.COLS||5),shots.length),pg=await b.newPage({viewport:{width:cols*(+W+18)+18,height:900}});
 await pg.setContent('<body style="margin:0;padding:18px;background:#c9cfc4;display:grid;grid-template-columns:repeat('+cols+','+W+'px);gap:18px;font:500 15px sans-serif">'+shots.map(s=>'<figure style="margin:0"><figcaption style="height:22px;overflow:hidden">'+s.cap.replace(/</g,'')+'</figcaption><img style="display:block;width:'+W+'px" src="data:image/png;base64,'+s.png+'"></figure>').join(''));
 await pg.waitForTimeout(300);await (await pg.$('body')).screenshot({path:out});console.log(shots.length,'phones',out);await b.close();})();
