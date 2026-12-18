// node size.mjs <roundDir>: measures every plain board page (boards/_plain/*.html) and writes boards/sizes.json as { name: [width, height] }.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT;
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);
const { routeFonts } = await import(pathToFileURL(path.join(root, 'scripts/font-route.mjs')).href);
const dir = path.join(process.argv[2], 'boards'), plain = path.join(dir, '_plain');
const b = await playwright().chromium.launch(); const ctx = await b.newContext({ viewport: { width: 2740, height: 1200 } }); await routeFonts(ctx, root);
const out = {};
for (const f of fs.readdirSync(plain).filter((x) => x.endsWith('.html'))) {
  const page = await ctx.newPage(); await page.goto(pathToFileURL(path.join(plain, f)).href, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const e = document.getElementById('root').getBoundingClientRect(); return [Math.ceil(e.width), Math.ceil(e.height)]; });
  out[f.replace('.html', '')] = r; await page.close();
}
fs.writeFileSync(path.join(dir, 'sizes.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
await b.close();
