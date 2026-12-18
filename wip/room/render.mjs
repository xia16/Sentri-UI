// node render.mjs <roundDir> [what]: review images (one per line of a sheet, 1.5x) into <roundDir>/review, single specimens (2x) into <roundDir>/cells.
// what = review | cells | both (default both). Prints page errors.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT;
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);
const { routeFonts } = await import(pathToFileURL(path.join(root, 'scripts/font-route.mjs')).href);
const [dir, what = 'both'] = process.argv.slice(2);
const b = await playwright().chromium.launch();
const errs = [];
async function open(scale) {
  const ctx = await b.newContext({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: scale });
  const missing = new Set(); await routeFonts(ctx, root, missing);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.goto(pathToFileURL(path.resolve(dir, 'all.html')).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
  for (const u of missing) errs.push('font not served: ' + u);
  return { ctx, page };
}
let n = 0, m = 0;
if (what !== 'cells') { const { ctx, page } = await open(1.5); fs.mkdirSync(path.join(dir, 'review'), { recursive: true });
  for (const s of await page.$$('.shot')) { const id = await s.getAttribute('data-shot'); await s.scrollIntoViewIfNeeded(); await s.screenshot({ path: path.join(dir, 'review', id + '.png') }); n++; }
  await ctx.close(); }
if (what !== 'review') { const { ctx, page } = await open(2); fs.mkdirSync(path.join(dir, 'cells'), { recursive: true });
  for (const c of await page.$$('.cell')) { const id = await c.getAttribute('data-id'); const h = await c.$('.rm'); await h.scrollIntoViewIfNeeded(); await h.screenshot({ path: path.join(dir, 'cells', id + '.png') }); m++; }
  await ctx.close(); }
console.log(`${n} review images, ${m} specimen images; page errors: ${errs.length ? '\n' + [...new Set(errs)].join('\n') : 'none'}`);
await b.close();
