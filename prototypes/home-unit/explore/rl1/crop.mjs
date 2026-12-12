import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const [file,out,...names]=process.argv.slice(2);
const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:2300,height:1000},deviceScaleFactor:1});
await pg.goto(pathToFileURL(path.resolve(file)).href); await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(800);
// lay the chosen phones side by side in a strip
await pg.evaluate((names)=>{ const strip=document.createElement('div'); strip.style.cssText='display:flex;gap:20px;padding:20px;background:#eceee8;width:max-content';
  for(const n of names){ const p=document.querySelector(`.phone[data-name="${n}"]`).cloneNode(true); strip.appendChild(p);} document.body.innerHTML=''; document.body.appendChild(strip); strip.id='strip'; }, names);
await pg.locator('#strip').screenshot({path:out}); await b.close();
