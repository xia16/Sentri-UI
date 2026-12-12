// a contact sheet of one story's screenshots: node sheet.mjs A 20 [from] [to]
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const here=path.dirname(process.argv[1]); const [st, from, to] = [process.argv[2], +process.argv[3], +process.argv[4]];
const imgs=[]; for (let i=from;i<=to;i++){ const f=`${st}-${String(i).padStart(2,'0')}.png`; if (fs.existsSync(path.join(here,f))) imgs.push(f); }
const html=`<body style="margin:0;background:#dfe2da;display:flex;gap:14px;padding:14px;font:14px system-ui">${imgs.map(f=>`<div><div style="height:22px">${f}</div><img src="${pathToFileURL(path.join(here,f)).href}" width="390"></div>`).join('')}</body>`;
fs.writeFileSync(path.join(here,'_s.html'),html); const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:14+imgs.length*404,height:900}}); await pg.goto(pathToFileURL(path.join(here,'_s.html')).href); await pg.waitForTimeout(400);
await pg.screenshot({path:path.join(here,`sheet-${st}-${from}.png`),fullPage:true}); await b.close(); console.log(imgs.length);
