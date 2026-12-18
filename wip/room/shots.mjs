// node shots.mjs <page.html> <outDir> [ids,comma]: one PNG per phone at 2x; prints page errors
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { playwright } = await import(pathToFileURL(path.join(process.env.SENTRI_ROOT, 'scripts/playwright-path.mjs')).href);
const [pg, out, only] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await playwright().chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 2 });
const { routeFonts } = await import(pathToFileURL(path.join(process.env.SENTRI_ROOT, 'scripts/font-route.mjs')).href);
await routeFonts(ctx, process.env.SENTRI_ROOT);
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await page.goto(pathToFileURL(path.resolve(pg)).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(700);
const cells = await page.$$('.cell');
let n = 0;
for (const c of cells) {
  const id = await c.getAttribute('data-id');
  if (only && !only.split(',').includes(id)) continue;
  const h = await c.$('.rm-host');
  await h.scrollIntoViewIfNeeded();
  await h.screenshot({ path: path.join(out, id + '.png') });
  n++;
}
console.log(n + ' shots; page errors: ' + (errs.length ? '\n' + errs.join('\n') : 'none'));
await b.close();
