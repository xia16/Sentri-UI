const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const root = process.env.ROOT, outDir = process.env.OUT; fs.mkdirSync(outDir, { recursive: true });
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); res.end(b); }); });
let page; const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(outDir, n + '.png') }); console.log('  shot', n); };
const sel = () => page.evaluate(() => JSON.stringify({ sel: window.__flow.FL.sel, add: window.__flow.FL.add, choice: !!window.__flow.FL.choice, lanes: (window.__flow.flRoom().lanes || []).map((l) => l.name + ':' + (l.runs || []).map((u) => u.type + 'x' + u.n).join('|')) }));
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const br = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  page = await br.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) console.log('[console]', m.text().slice(0, 240)); });
  const go = async (w) => { await page.goto(`http://localhost:${srv.address().port}/${w}.dc.html`); await page.waitForTimeout(2800); };
  // 1. lane letter click
  await go('W_lay_spots'); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  console.log('before', await sel());
  const a = await page.locator('[aria-label="Lane A"]:visible').first().boundingBox(); console.log('A box', JSON.stringify(a));
  await page.mouse.click(a.x + a.width / 2, a.y + a.height / 2); await page.waitForTimeout(900); console.log('after mouse click', await sel()); await shot('v_1_laneA_click');
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up(); await page.waitForTimeout(900); console.log('after slow click', await sel());
  await page.locator('[aria-label="Lane A"]:visible').first().click(); await page.waitForTimeout(900); console.log('after locator click', await sel()); await shot('v_2_laneA_locator');
  // 2. spot beside B on the wall: click it
  await page.getByText('Add lane', { exact: true }).first().click(); await page.waitForTimeout(700);
  const sp = page.locator('[aria-label^="Add a lane beside lane B"]'); console.log('beside B spots', await sp.count());
  if (await sp.count()) { await sp.first().click(); await page.waitForTimeout(1200); console.log('after beside-B', await sel()); await shot('v_3_lane_beside_B_on_wall'); }
  // 3. in-line New lane via the real button, then drag onto it
  await go('W_lay_inline'); await page.locator('[data-fl="newin"]').click(); await page.waitForTimeout(1000); console.log('after newin', await sel()); await shot('v_4_new_lane_E');
  const pre = await page.locator('[data-pre="crate"]').boundingBox(); await page.mouse.move(pre.x + 60, pre.y + 30); await page.mouse.down(); await page.mouse.move(pre.x + 20, pre.y + 35, { steps: 4 }); await page.waitForTimeout(400);
  console.log('targets', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-tgt]')].map((e) => { const b = e.getBoundingClientRect(); return [e.getAttribute('data-tgt'), Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }))));
  const t = await page.locator('[data-tgt]').last().boundingBox(); await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 12 }); await shot('v_5_drag_over_E'); await page.mouse.up(); await page.waitForTimeout(900); await shot('v_6_E_count');
  await page.keyboard.press('Enter'); await page.waitForTimeout(800); await shot('v_7_E_filled'); console.log('E filled', await sel());
  await br.close(); srv.close();
})();
