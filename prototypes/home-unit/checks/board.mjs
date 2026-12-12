// renders the board with the DC runtime: node board.mjs file.dc.html out.png  -> prints the content's real height, the hosts mounted, console errors
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const here=path.dirname(process.argv[1]); const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:1900,height:1200},deviceScaleFactor:0.5});
const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if (m.type()==='error') errs.push(m.text()); });
await pg.goto(pathToFileURL(path.join(here,process.argv[2])).href); await pg.waitForTimeout(3500);
const info = await pg.evaluate(() => { const hosts=[...document.querySelectorAll('.hf-host')]; const rows=[...document.querySelectorAll('.hf-row')]; const last = Math.max(...[...document.querySelectorAll('.hf-host,.hf-row')].map(e=>e.getBoundingClientRect().bottom + scrollY)); return { hosts: hosts.length, mounted: hosts.filter(h=>h.querySelector('.hf')).length, bottom: Math.round(last), w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }; });
console.log(JSON.stringify(info)); console.log(errs.length ? errs.slice(0,5).join(' | ') : 'no errors');
await pg.screenshot({ path: path.join(here, process.argv[3]), fullPage: true }); await b.close();
