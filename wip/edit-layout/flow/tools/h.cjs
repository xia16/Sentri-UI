// harness: const H = require('./h.cjs'); const {page, shot, close} = await H.open('W_lay_empty', 'tag');
const http = require('http'), fs = require('fs'), path = require('path');
const PW = process.env.PW || 'C:/Users/ying_/Documents/Codex/2026-09-08/clo/Sentri-UI/node_modules/playwright';
const { chromium } = require(PW);
const ROOT = process.env.ROOT || path.resolve(__dirname, '../next');
const OUT = process.env.OUT || path.resolve(__dirname, '../shots/b');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
exports.OUT = OUT;
exports.open = async (board, tag, o) => {
  o = o || {}; fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
  await new Promise((r) => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: o.vw || 1360, height: o.vh || 830 }, deviceScaleFactor: o.dsf || 1 });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) { errs.push(m.text().slice(0, 240)); console.log('[console]', m.text().slice(0, 240)); } });
  page.on('pageerror', (e) => { errs.push(e.message); console.log('[pageerror]', e.message); });
  if (o.day || process.env.DAY) await page.addInitScript(() => { window.__l3jsNight = false; });
  await page.goto('http://localhost:' + srv.address().port + '/' + board + '.dc.html'); await page.waitForTimeout(o.wait || 2600);
  const shot = async (n) => { await page.waitForTimeout(o.settle || 500); const f = path.join(OUT, tag + '_' + n + '.png'); await page.screenshot({ path: f }); console.log('  shot', f); return f; };
  const box = async (sel, nth) => { const b = await page.locator(sel).nth(nth || 0).boundingBox(); if (!b) throw new Error('no box ' + sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
  const txt = async () => (await page.locator('[data-flow]').innerText()).replace(/\s+/g, ' ');
  const st = () => page.evaluate(() => { const f = window.__flow; if (!f) return null; const g = f.flGeom && f.flGeom(); const r = f.flRoom && f.flRoom(); return { view: f.ui().view, vm: f.ui().vm, lanes: g ? g.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.type + 'x' + u.n + (u.gap ? '@' + u.gap : '')).join('|')) : null, W: g && g.W, L: g && g.L, past: f.hist && f.hist.past.length, future: f.hist && f.hist.future.length, last: f.hist && f.hist.past.length ? f.hist.past[f.hist.past.length - 1].label : '', sel: f.FL && f.FL.sel, count: f.FL && f.FL.count && f.FL.count.n }; });
  const dragPre = async (id, pick, name, o2) => {
    o2 = o2 || {};
    await page.locator('[data-pre="' + id + '"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(150); const a = await box('[data-pre="' + id + '"]');
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(400);
    let t;
    if (o2.at) t = o2.at; else { const tg = await page.locator('[data-tgt]').count(); t = await box('[data-tgt]', pick == null ? 0 : (pick < 0 ? tg + pick : pick)); }
    await page.mouse.move(t.x, t.y, { steps: 14 }); await page.waitForTimeout(350); if (name) await shot(name);
    await page.mouse.up(); await page.waitForTimeout(700);
  };
  const clickText = async (t, ex) => { await page.getByText(t, { exact: !!ex }).first().click({ timeout: 4000 }); await page.waitForTimeout(500); };
  const clickAria = async (t) => { await page.locator('[aria-label="' + t + '"]').first().click({ timeout: 4000 }); await page.waitForTimeout(600); };
  return { page, shot, box, txt, st, dragPre, clickText, clickAria, errs, close: async () => { await browser.close(); srv.close(); } };
};
