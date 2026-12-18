const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const root = process.env.ROOT, outDir = process.env.OUT; fs.mkdirSync(outDir, { recursive: true });
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); res.end(b); }); });
let page; const shot = async (n) => { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(outDir, n + '.png') }); console.log('  shot', n); };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const br = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  page = await br.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) console.log('[console]', m.text().slice(0, 240)); });
  const go = async (w) => { await page.goto(`http://localhost:${srv.address().port}/${w}.dc.html`); await page.waitForTimeout(2800); };
  const zin = async (n) => { for (let i = 0; i < n; i++) { await page.locator('[aria-label="Zoom in"]').first().click(); await page.waitForTimeout(700); } };
  await go('W_lay_farm'); const lb = await page.getByText('Room 2', { exact: true }).first().boundingBox(); await page.mouse.click(lb.x + 40, lb.y + 80); await page.waitForTimeout(2200);
  await zin(3); await shot('v4_1_edit_room2_zoom3'); await zin(2); await shot('v4_2_edit_room2_zoom5');
  await go('W_view'); await page.getByText('Room 2', { exact: true }).first().click(); await page.waitForTimeout(2500);
  await zin(3); await shot('v4_3_view_room2_zoom3'); await zin(2); await shot('v4_4_view_room2_zoom5');
  await br.close(); srv.close();
})();
