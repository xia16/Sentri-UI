import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:2300,height:1000},deviceScaleFactor:0.4});
const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(pathToFileURL(path.resolve(process.argv[2])).href); await pg.waitForTimeout(3500);
const h=await pg.evaluate(()=>{const r=document.querySelector('.rl1'); const kids=[...r.querySelectorAll('.hd,.board')]; return Math.ceil(Math.max(...kids.map(k=>k.getBoundingClientRect().bottom))-r.getBoundingClientRect().top);});
console.log('content height', h, errs.filter(e=>!/Fetch API/.test(e)).join('|')||'no errors'); await pg.screenshot({path:process.argv[3],fullPage:true}); await b.close();
