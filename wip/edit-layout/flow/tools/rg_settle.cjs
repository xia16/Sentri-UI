// node rg_settle.cjs <root> <outdir> <board> <click|-> t1,t2,t3   -> screenshots at several times after the click
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || 'C:/Users/ying_/Documents/Codex/2026-09-08/clo/Sentri-UI/node_modules/playwright');
const [root, out, board, click, ts] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); }).listen(0, async () => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) console.log('[console]', m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${srv.address().port}/${board}.dc.html`); await page.waitForTimeout(4000);
  if (click && click !== '-') await page.getByText(click).first().click();
  let t0 = 0;
  for (const t of ts.split(',').map(Number)) { await page.waitForTimeout(t - t0); t0 = t; const f = path.join(out, board + '_' + (click || '').replace(/\W+/g, '') + '_' + t + '.png'); await page.screenshot({ path: f }); console.log('shot', f); }
  await browser.close(); srv.close();
});
