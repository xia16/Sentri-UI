import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT;
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);
const { routeFonts } = await import(pathToFileURL(path.join(root, 'scripts/font-route.mjs')).href);
const b = await playwright().chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } }); await routeFonts(ctx, root);
const page = await ctx.newPage(); await page.goto(pathToFileURL(path.resolve(process.argv[2])).href, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
const out = await page.evaluate(() => [...document.querySelectorAll('.rm-kr')].slice(0, 400).map((r) => [r.clientWidth, r.scrollWidth, [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim() + ':' + Math.round(c.getBoundingClientRect().width)).join(' | ')]));
const seen = new Set(); for (const o of out) { const k = o.join(' '); if (!seen.has(k)) { seen.add(k); console.log(k); } }
await b.close();
