// for every phone on a page: the height the engine gave the bottom card or drawer, and the height its content needs
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const here=path.dirname(process.argv[1]); const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:1800,height:2400}});
await pg.goto(pathToFileURL(path.join(here,process.argv[2])).href); await pg.waitForTimeout(1500);
const out = await pg.evaluate(() => [...document.querySelectorAll('[data-start]')].map((h) => { const u = h.querySelector('.u') || h, sheet = u.querySelector('.hf-sheet'), hov = u.querySelector('.u-hover');
  const need = (el) => { if (!el) return null; const kids = [...el.children].filter((k) => getComputedStyle(k).position !== 'absolute'); const top = el.getBoundingClientRect().top; let bot = 0; kids.forEach((k) => { bot = Math.max(bot, k.getBoundingClientRect().bottom - top + parseFloat(getComputedStyle(k).marginBottom || 0)); }); return Math.round(bot + parseFloat(getComputedStyle(el).paddingBottom || 0)); };
  const card = sheet && sheet.querySelector('.hf-card'), jh = hov && (hov.querySelector('.jh') || hov), body = hov && hov.querySelector('.jo-body');
  return { start: h.dataset.start, sheet: sheet ? Math.round(sheet.getBoundingClientRect().height) : 0, card: card ? Math.round(card.getBoundingClientRect().height) : 0, hover: hov ? Math.round(hov.getBoundingClientRect().height) : 0, hoverNeed: need(jh), body: body ? [body.clientHeight, body.scrollHeight] : null }; }));
out.forEach((o) => console.log(JSON.stringify(o))); await b.close();
