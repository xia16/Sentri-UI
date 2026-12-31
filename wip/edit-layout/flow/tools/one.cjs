// opens the one-screen console (index.html → Main → its tabs) and finds the Farm view inside it
const http = require('http'), fs = require('fs'), path = require('path');
const PW = process.env.PW || 'playwright'; // PW: the folder of a Playwright install; PWEXE: a browser to use in place of its own
const { chromium } = require(PW);
const ROOT = process.env.ROOT, OUT = process.env.OUT;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript', '.css': 'text/css' };
exports.open = async (tag, o) => {
  o = o || {}; fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
  await new Promise((r) => srv.listen(0, r));
  // Scrollbars that take their place, as Windows shows them and a Mac with a mouse: a browser without a window hides them, and cards that were cut by one went unseen for 35 rounds. SB=0: without them, SB=<px>: another width
  const SB = process.env.SB == null || process.env.SB === '' ? 15 : +process.env.SB;
  const browser = await chromium.launch({ executablePath: process.env.PWEXE || undefined, ignoreDefaultArgs: SB ? ['--hide-scrollbars'] : undefined, args: ['--use-angle=' + ({ win32: 'd3d11', darwin: 'metal' }[process.platform] || 'gl'), '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: o.vw || 1440, height: o.vh || 900 } });
  await require('./netcache.cjs').keep(page); const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) { errs.push(m.text().slice(0, 240)); console.log('[console]', m.text().slice(0, 240)); } });
  page.on('pageerror', (e) => { errs.push(e.message); if (errs.length < 4) console.log('[pageerror]', String(e.stack || e.message).replace(/\n\s*/g, ' | ').slice(0, 900)); });
  if (process.env.DAY) await page.addInitScript(() => { window.__l3jsNight = false; });
  if (process.env.DICE) await page.addInitScript(() => { let a = 47; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }); // (the same dice every time: what is added gets the same id, and so the same readings)
  if (process.env.DBG) await page.addInitScript(() => { window.__dbg = true; }); // (View can be looked into as well: window.__l3)
  // (first in the page, so that what the page itself says about its scrollbars goes over it)
  if (SB) await page.addInitScript((w) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.setAttribute('data-test-scrollbars', '1'); s.textContent = '::-webkit-scrollbar{width:' + w + 'px;height:' + w + 'px;background:#fafafa}::-webkit-scrollbar-thumb{background:#c1c1c1;border-radius:8px;border:3px solid #fafafa}'; (document.head || document.documentElement).prepend(s); }); }, SB);
  await page.goto('http://localhost:' + srv.address().port + '/' + (o.page || 'index.html')); await page.waitForTimeout(o.wait || 3000);
  const shot = async (n) => { await page.waitForTimeout(500); const f = path.join(OUT, tag + '_' + n + '.png'); await page.screenshot({ path: f }); console.log('  shot', f); return f; };
  // the frame that holds the Farm view (window.__flow is set once its flow starts)
  const ff = async () => { for (const f of page.frames()) { try { if (await f.evaluate(() => !!window.__flow || !!document.querySelector('[aria-label="3D model of the farm"]'))) return f; } catch (e) {} } return null; };
  const app = () => page.frames().find((f) => /Main\.dc\.html/.test(f.url())) || page.mainFrame();
  return { page, shot, errs, ff, app, close: async () => { await browser.close(); srv.close(); } };
};
