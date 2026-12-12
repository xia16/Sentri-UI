import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:2300,height:1000},deviceScaleFactor:Number(process.argv[4]||1)});
await pg.goto(pathToFileURL(path.resolve(process.argv[2])).href); await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(800);
const sel=process.argv[5]; if (sel) { await pg.locator(sel).screenshot({path:process.argv[3]}); } else await pg.screenshot({ path: process.argv[3], fullPage: true }); await b.close();
