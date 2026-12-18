const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const root = process.env.ROOT, outDir = process.env.OUT; fs.mkdirSync(outDir, { recursive: true });
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); res.end(b); }); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const br = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await br.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const st = () => page.evaluate(() => { const f = window.__flow, r = f.flRoom(); const R = r; const runs = (R.lanes || R.rows || []).map((l) => (l.name || "") + ":" + (l.runs || []).map((u) => u.type + "x" + u.n).join("|")); const pens = (f.Dv().room[r.id].pens || []).length; return { runs, pens, past: f.hist && f.hist.past.map((h) => h.label), future: f.hist && f.hist.future.map((h) => h.label), count: !!f.FL.count, active: document.activeElement && document.activeElement.tagName }; });
  await page.goto(`http://localhost:${srv.address().port}/W_lay_count.dc.html`); await page.waitForTimeout(2800);
  console.log('0 laycount', JSON.stringify(await st()));
  await page.keyboard.press('Enter'); await page.waitForTimeout(600); console.log('1 enter', JSON.stringify(await st()));
  const a = await page.locator('[data-pre="gest"]').boundingBox(); await page.mouse.move(a.x + 50, a.y + 30); await page.mouse.down(); await page.mouse.move(a.x + 20, a.y + 35, { steps: 4 }); await page.waitForTimeout(400);
  const t = await page.locator('[data-tgt]').last().boundingBox(); await page.mouse.move(t.x + 22, t.y + 22, { steps: 12 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(800);
  console.log('2 dropped', JSON.stringify(await st()));
  await page.keyboard.press('Escape'); await page.waitForTimeout(900); console.log('3 esc', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(outDir, 'esc_3_after_esc.png') });
  // second try: focus the input explicitly
  await page.locator('[data-fl="redo"]').click(); await page.waitForTimeout(700); console.log('4 redo', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(outDir, 'esc_4_after_redo.png') });
  await br.close(); srv.close();
})();
