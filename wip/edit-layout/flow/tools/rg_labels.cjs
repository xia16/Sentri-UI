// node rg_labels.cjs <root> <board> <clickText|-> <wait>  -> prints bounding boxes of pen-code labels
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || 'C:/Users/ying_/Documents/Codex/2026-09-08/clo/Sentri-UI/node_modules/playwright');
const [root, board, click, wait] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); }).listen(0, async () => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) console.log('[console]', m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${srv.address().port}/${board}.dc.html`); await page.waitForTimeout(4000);
  if (click && click !== '-') { await page.getByText(click).first().click(); }
  await page.waitForTimeout(+wait || 3000);
  const r = await page.evaluate(() => { const out = []; document.querySelectorAll('*').forEach((e) => { if (e.children.length === 0 && /^(A10|A5|B5|C5|D50|A50|C13|C6)$/.test((e.textContent || '').trim())) { const b = e.getBoundingClientRect(); const p = e.parentElement; out.push(e.textContent.trim() + ' ' + b.x.toFixed(2) + ',' + b.y.toFixed(2) + ' w' + b.width.toFixed(2) + ' tf=' + (p && p.style.transform || '') + ' ' + (e.style.transform || '')); } }); return out; });
  console.log(r.join('\n'));
  const cam = await page.evaluate(() => { const f = window.__flow; if (!f || !f.camera) return 'no __flow'; const c = f.camera; return [c.position.x, c.position.y, c.position.z, c.fov, c.zoom].map((v) => +v.toFixed(5)).join(' '); });
  console.log('cam', cam);
  await browser.close(); srv.close();
});
