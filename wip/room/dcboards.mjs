// node dcboards.mjs <boardsDir> [outDir]: opens every .dc.html in the canvas runtime (support.js beside it) and says what mounted.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT;
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);
const { routeFonts } = await import(pathToFileURL(path.join(root, 'scripts/font-route.mjs')).href);
const [dir, outDir] = process.argv.slice(2);
if (outDir) fs.mkdirSync(outDir, { recursive: true });
const b = await playwright().chromium.launch();
let bad = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.dc.html')).sort()) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  await routeFonts(ctx, root, new Set());
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });   // opened from disk the runtime cannot fetch its own file; on the canvas it is served over https
  await page.goto(pathToFileURL(path.resolve(dir, f)).href, { waitUntil: 'load' });
  await page.waitForTimeout(4500);
  const r = await page.evaluate(() => ({ hosts: document.querySelectorAll('.rm-host').length, hostsUp: document.querySelectorAll('.rm-host[data-init]').length, parts: document.querySelectorAll('.rm-part').length, partsUp: document.querySelectorAll('.rm-part[data-init]').length,
    empty: [...document.querySelectorAll('.rm-host,.rm-part')].filter((e) => !e.innerHTML.trim()).length, w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  const ok = r.hosts === r.hostsUp && r.parts === r.partsUp && r.empty === 0 && (r.hosts + r.parts) > 0 && !errs.length; if (!ok) bad++;
  if (outDir) await page.screenshot({ path: path.join(outDir, f.replace('.dc.html', '.png')), fullPage: false });
  console.log((ok ? 'ok    ' : 'FAIL  ') + f + '  phones ' + r.hostsUp + '/' + r.hosts + '  parts ' + r.partsUp + '/' + r.parts + '  empty ' + r.empty + '  page ' + r.w + 'x' + r.h + (errs.length ? '  errors: ' + errs.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}
await b.close();
console.log(bad ? bad + ' boards failed' : 'every board mounted in the canvas runtime; page errors: none');
process.exit(bad ? 1 : 0);
