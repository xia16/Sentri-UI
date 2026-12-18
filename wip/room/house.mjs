// node house.mjs <roundDir>: the repo's own legibility, spacing and colour audits (scripts/check-*.mjs) on every standalone phone page at 390 x 844.
// Findings are grouped; the last lines are totals. Read-only on the repo.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const repo = process.env.SENTRI_ROOT, dir = process.argv[2];
const imp = (f) => import(pathToFileURL(path.join(repo, 'scripts', f)).href);
const { pwPath } = await imp('playwright-path.mjs');
const { auditLegibilityPage, failing } = await imp('check-legibility.mjs');
const { auditSpacingPage } = await imp('check-spacing.mjs');
const { auditColourPage, classify } = await imp('check-colours.mjs');
const { routeFonts } = await imp('font-route.mjs');
const { chromium } = createRequire(import.meta.url)(pwPath);
const browser = await chromium.launch();
const files = fs.readdirSync(path.join(dir, 'solo')).filter((f) => f.endsWith('.html') && !/^O[1256]\.html$/.test(f)).sort();
const AREA = new Set(['#dcebd3', '#285a35', '#f7dfe0', '#8a2f3a', '#efe6d3', '#6a5124', '#dde7ee', '#2f4f66']);   // the four area tints ruled on 15 Dec; on the canvas, not yet tokens on main
const groups = new Map(); let bad = 0, crashed = 0;
const add = (kind, key, id) => { const k = kind + '  ' + key; const g = groups.get(k) || []; g.push(id); groups.set(k, g); };
for (const f of files) {
  const id = f.replace('.html', '');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await routeFonts(ctx, repo);
  const page = await ctx.newPage();
  try {
    await page.goto(pathToFileURL(path.resolve(dir, 'solo', f)).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(350);
    const spacing = await auditSpacingPage(page);
    const colour = classify(await auditColourPage(page));
    const { audit } = await auditLegibilityPage(page);
    const fail = failing(audit) || spacing.length || colour.strays.some((s) => !AREA.has(s.hex)) || colour.defects.length; if (fail) bad++;
    for (const o of audit.small) add('small   ', o.px + 'px ' + o.sel + ' "' + o.text + '"', id);
    for (const o of audit.c45) add('contrast', o.ratio + ':1 (<4.5) ' + o.px + 'px ' + o.sel + ' "' + o.text + '"', id);
    for (const o of audit.c7) add('contrast', o.ratio + ':1 (<7 at 16px+) ' + o.px + 'px ' + o.sel + ' "' + o.text + '"', id);
    for (const o of audit.taps) add('tap     ', o.size + ' ' + o.sel + ' "' + o.text + '"', id);
    for (const d of spacing) add('spacing ', d.check + ': ' + d.detail, id);
    for (const s of colour.strays) add(AREA.has(s.hex) ? 'area    ' : 'stray   ', s.hex + ' near ' + s.near + ' (dE ' + s.de + ')', id);
    for (const d of colour.defects) add('role    ', d.rule + ': ' + d.sel + ' - ' + d.detail, id);
  } catch (e) { crashed++; add('crash   ', String(e.message).split('\n')[0], id); }
  await ctx.close();
}
await browser.close();
const rows = [...groups.entries()].sort();
for (const [k, ids] of rows) console.log(`${k}  [${ids.slice(0, 4).join(' ')}${ids.length > 4 ? ' +' + (ids.length - 4) : ''}]`);
const count = (p) => rows.filter(([k]) => k.startsWith(p)).reduce((n, [, ids]) => n + ids.length, 0);
console.log(`\nhouse audit: ${files.length} phones, ${bad} with findings, ${crashed} crashed`);
for (const p of ['small', 'contrast', 'tap', 'spacing', 'stray', 'role', 'area']) console.log(`${p.padEnd(8)} ${count(p)}`);
process.exit(bad || crashed ? 1 : 0);
