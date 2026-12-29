// Interactive farmer driver. Serves ROOT, opens one browser page, and takes commands over HTTP.
// node farmer_drive.cjs   env ROOT PW OUT CPORT
// curl -s localhost:CPORT --data-binary 'open W_lay_empty;shot s1_1'
// Commands (separated by ; or newlines):
//   open <file-without-.dc.html> | click x y | dbl x y | hover x y | down x y | move x y [steps] | up
//   drag x1 y1 x2 y2 [midshotname] | text <visible text> (click on it) | aria <label> | type <s> | key <k>
//   wait ms | shot name | els (list visible buttons/inputs with boxes) | say (visible panel text) | wheel x y dy
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const root = process.env.ROOT, outDir = process.env.OUT; fs.mkdirSync(outDir, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
let page, log = [];
const L = (s) => { log.push(s); };
async function run(line) {
  const [c, ...a] = line.trim().split(/\s+/); const n = a.map(Number);
  if (!c) return;
  if (c === 'open') { await page.goto(`http://localhost:${srv.address().port}/${a[0]}.dc.html`); await page.waitForTimeout(2600); return L('opened ' + a[0]); }
  if (c === 'click') { await page.mouse.click(n[0], n[1]); await page.waitForTimeout(700); return; }
  if (c === 'dbl') { await page.mouse.dblclick(n[0], n[1]); await page.waitForTimeout(700); return; }
  if (c === 'hover') { await page.mouse.move(n[0], n[1], { steps: 6 }); await page.waitForTimeout(400); return; }
  if (c === 'down') { await page.mouse.move(n[0], n[1], { steps: 4 }); await page.mouse.down(); await page.waitForTimeout(150); return; }
  if (c === 'move') { await page.mouse.move(n[0], n[1], { steps: n[2] || 15 }); await page.waitForTimeout(300); return; }
  if (c === 'up') { await page.mouse.up(); await page.waitForTimeout(800); return; }
  if (c === 'drag') { await page.mouse.move(n[0], n[1], { steps: 4 }); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.move((n[0] + n[2]) / 2, (n[1] + n[3]) / 2, { steps: 12 }); await page.mouse.move(n[2], n[3], { steps: 12 }); await page.waitForTimeout(400); if (a[4]) await shot(a[4]); await page.mouse.up(); await page.waitForTimeout(900); return; }
  if (c === 'text') { const t = line.trim().slice(5); try { await page.getByText(t, { exact: true }).first().click({ timeout: 3000 }); } catch (e) { try { await page.getByText(t).first().click({ timeout: 3000 }); } catch (e2) { return L('NO TEXT ' + t); } } await page.waitForTimeout(800); return; }
  if (c === 'aria') { const t = line.trim().slice(5); try { await page.locator('[aria-label="' + t + '"]').first().click({ timeout: 3000 }); } catch (e) { return L('NO ARIA ' + t); } await page.waitForTimeout(800); return; }
  if (c === 'type') { await page.keyboard.type(line.trim().slice(5)); await page.waitForTimeout(500); return; }
  if (c === 'key') { await page.keyboard.press(a[0]); await page.waitForTimeout(600); return; }
  if (c === 'wait') { await page.waitForTimeout(n[0]); return; }
  if (c === 'wheel') { await page.mouse.move(n[0], n[1]); await page.mouse.wheel(0, n[2]); await page.waitForTimeout(700); return; }
  if (c === 'shot') return shot(a[0]);
  if (c === 'focus') { const r = await page.evaluate(() => { const e = document.activeElement; return e ? `${e.tagName} aria=${e.getAttribute('aria-label')} val=${e.value} sel=${e.selectionStart}-${e.selectionEnd}` : 'none'; }); return L('focus ' + r); }
  if (c === 'els') {
    const r = await page.evaluate(() => { const o = []; for (const e of document.querySelectorAll('button,[role=button],input,[aria-label],[onclick]')) { const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue; if (b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue; const t = (e.getAttribute('aria-label') || e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 50); o.push(`${Math.round(b.x + b.width / 2)},${Math.round(b.y + b.height / 2)} ${Math.round(b.width)}x${Math.round(b.height)} ${e.tagName.toLowerCase()} "${t}"${e.disabled ? ' [disabled]' : ''}`); } return o; });
    return L(r.join('\n'));
  }
  if (c === 'say') { const t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n')); return L(t.slice(0, 3000)); }
  L('?? ' + line);
}
async function shot(name) { await page.waitForTimeout(450); const f = path.join(outDir, name + '.png'); await page.screenshot({ path: f }); L('shot ' + f); }
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  page = await browser.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) L('[console] ' + m.text().slice(0, 240)); });
  page.on('pageerror', (e) => L('[pageerror] ' + e.message));
  http.createServer(async (req, res) => {
    let body = ''; req.on('data', (d) => body += d); req.on('end', async () => {
      log = [];
      if (body.trim() === 'quit') { res.end('bye'); await browser.close(); process.exit(0); }
      for (const line of body.split(/;|\n/)) { try { await run(line); } catch (e) { L('ERR ' + line + ' :: ' + e.message.slice(0, 200)); } }
      res.end(log.join('\n') + '\n');
    });
  }).listen(+process.env.CPORT || 7311, () => console.log('ready'));
})();
