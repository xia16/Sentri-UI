// node shot.mjs page.html out.png [width] [height]
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const here=path.dirname(process.argv[1]); const [,, file, out, w, h, clip, dsf] = process.argv;
const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:+(w||1800),height:+(h||960)},deviceScaleFactor:+(dsf||1)});
const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
await pg.goto(pathToFileURL(path.join(here,file)).href); await pg.waitForTimeout(1800);
const c = clip && clip !== '-' ? clip.split(',').map(Number) : null; await pg.screenshot(c ? {path:path.join(here,out),clip:{x:c[0],y:c[1],width:c[2],height:c[3]}} : {path:path.join(here,out),fullPage:true}); console.log(errs.length?errs.join('\n'):'no errors'); await b.close();
