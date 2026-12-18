// UI skeptic review: node uiskep.cjs <scenario,...>   env ROOT PW OUT
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const root = process.env.ROOT, outDir = process.env.OUT; fs.mkdirSync(outDir, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
const S = {}; let page, tag = '';
const shot = async (n, w) => { await page.waitForTimeout(w == null ? 500 : w); const f = path.join(outDir, tag + '_' + n + '.png'); await page.screenshot({ path: f }); console.log('  shot', tag + '_' + n); };
const box = async (sel, nth) => { const b = await page.locator(sel).nth(nth || 0).boundingBox(); if (!b) throw new Error('no box ' + sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
const open = async (w) => { await page.goto(`http://localhost:${srv.address().port}/${w}.dc.html`); await page.waitForTimeout(2800); };
const canvasBox = () => page.evaluate(() => { const a = [...document.querySelectorAll('canvas')].sort((p, q) => q.width * q.height - p.width * p.height)[0].getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; });
// DOM audit of the flow overlay: small targets, small text, overlaps between cards and labels
const audit = async (label) => {
  const r = await page.evaluate(() => {
    const fl = document.querySelector('[data-flow]'); if (!fl) return { noflow: true };
    const vis = (e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && b.right > 0 && b.left < innerWidth && b.bottom > 0 && b.top < innerHeight; };
    const R = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
    const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('data-fl') || e.getAttribute('data-pre') || e.getAttribute('data-tgt') || e.getAttribute('data-gap') || e.getAttribute('data-lane') || e.innerText || e.tagName).toString().replace(/\s+/g, ' ').slice(0, 40);
    const tg = [...fl.querySelectorAll('button,input,[data-fl],[data-pre],[data-tgt],[data-gap],[data-lane]')].filter(vis);
    const small = tg.map((e) => ({ n: name(e), r: R(e) })).filter((o) => o.r[2] < 44 || o.r[3] < 44);
    const texts = []; const w = document.createTreeWalker(fl, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) { const s = t.textContent.trim(); if (!s) continue; const p = t.parentElement; if (!vis(p)) continue; const fs = parseFloat(getComputedStyle(p).fontSize); const acted = !!p.closest('button,[data-fl],[data-pre],[data-lane],[data-gap],input'); if (fs < 13 && acted || fs < 11) texts.push({ s: s.slice(0, 40), fs, acted }); }
    // text clipping: elements whose scrollWidth > clientWidth
    const clip = [...fl.querySelectorAll('*')].filter(vis).filter((e) => e.children.length === 0 && e.innerText && (e.scrollWidth > e.clientWidth + 1) && getComputedStyle(e).overflow !== 'visible').map((e) => ({ s: e.innerText.slice(0, 40), sw: e.scrollWidth, cw: e.clientWidth }));
    return { small, texts, clip };
  });
  console.log('  AUDIT', label, JSON.stringify(r));
};
const dragPre = async (id, pick, name, hold) => {
  await page.locator('[data-pre="' + id + '"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); const a = await box('[data-pre="' + id + '"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(500);
  const tg = await page.locator('[data-tgt]').count(); console.log('  targets', tg, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-tgt]')].map((e) => { const b = e.getBoundingClientRect(); return [e.getAttribute('data-tgt'), Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }))));
  const t = await box('[data-tgt]', pick == null ? 0 : (pick < 0 ? tg + pick : pick));
  await page.mouse.move(t.x, t.y, { steps: 14 }); await page.waitForTimeout(400); if (name) await shot(name);
  if (hold) return t; await page.mouse.up(); await page.waitForTimeout(800);
};
S.farm = async () => {
  await open('W_lay_farm'); await shot('0_farm_edit');
  const c = await canvasBox();
  // click Room 2 (farrowing) label area: use its label position
  const lb = await page.getByText('Room 2', { exact: true }).first().boundingBox(); console.log('  room2 label', JSON.stringify(lb));
  await page.mouse.click(lb.x + 40, lb.y + 80); await page.waitForTimeout(2200); await shot('1_room2_open'); await audit('room2');
  // click a grey room: Room 3 is to its right; take a canvas point to the right
  await page.mouse.click(lb.x + 160, lb.y + 60); await page.waitForTimeout(2200); await shot('2_after_click_right');
  console.log('  room now', await page.evaluate(() => { const f = window.__flow; const r = f && f.flRoom && f.flRoom(); return r ? r.name : null; }));
  await page.mouse.click(c.x + 60, c.y + c.h - 120); await page.waitForTimeout(2000); await shot('3_ground1');
  await page.mouse.click(c.x + 60, c.y + c.h - 120); await page.waitForTimeout(2000); await shot('4_ground2');
};
S.zoom = async () => {
  await open('W_lay_count'); await page.keyboard.press('Enter'); await page.waitForTimeout(600); await shot('0_room');
  for (let i = 1; i <= 4; i++) { await page.locator('[aria-label="Zoom in"]').first().click(); await page.waitForTimeout(900); }
  await shot('1_zoom4', 1500);
  for (let i = 1; i <= 3; i++) { await page.locator('[aria-label="Zoom in"]').first().click(); await page.waitForTimeout(900); }
  await shot('2_zoom7', 1500);
};
S.lanepick = async () => {
  await open('W_lay_count'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  const a = await box('[aria-label="Lane A"]:visible'); console.log('  A circle', JSON.stringify(a.b));
  await page.mouse.click(a.x, a.y); await page.waitForTimeout(1000); await shot('1_laneA_picked'); await audit('laneA');
  const rn = page.getByText('Rename', { exact: true }); if (await rn.count()) { await rn.first().click(); await page.waitForTimeout(600); await shot('2_rename'); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await page.mouse.click(a.x, a.y); await page.waitForTimeout(800);
  const tu = page.getByText('Turn', { exact: true }); if (await tu.count()) { await tu.first().click(); await page.waitForTimeout(900); await shot('3_turned'); }
};
S.drag = async () => {
  await open('W_lay_count'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  await dragPre('gest', -1, '1_mid_drag_end');
  await shot('2_popover'); await audit('popover');
  await page.keyboard.press('Escape'); await page.waitForTimeout(800); await shot('3_after_esc');
  // insert at a join: needs two runs
  await dragPre('gest', -1); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  const t = await dragPre('boar', 1, '4_mid_drag_join', true); await page.mouse.up(); await page.waitForTimeout(800); await shot('5_join_popover');
  await page.keyboard.press('Enter'); await page.waitForTimeout(600); await shot('6_three_runs');
  // miss
  const a = await box('[data-pre="crate"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 100, a.y, { steps: 5 }); await page.mouse.move(400, 720, { steps: 10 }); await shot('7_over_nothing'); await page.mouse.up(); await shot('8_missed', 300); await shot('9_missed_later', 2500);
};
S.run = async () => {
  await open('W_lay_count'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  const pa = await page.evaluate(() => window.__flow.flPenScreen('A6')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1800); await shot('1_run_clicked'); await audit('run');
  const m = page.getByText('Mirrored pairs', { exact: true }); await m.first().click(); await page.waitForTimeout(1000); await shot('2_mirrored');
  await page.locator('[data-fl="nplus"]').click(); await page.waitForTimeout(800); await shot('3_plus');
  await page.getByText('Edit pen', { exact: true }).first().click(); await page.waitForTimeout(800); await shot('4_edit_pen');
  const c = await canvasBox(); await page.mouse.click(c.x + 80, c.y + c.h - 140); await page.waitForTimeout(1800); await shot('5_empty_click');
};
S.gap = async () => {
  await open('W_lay_gap');
  const g = await box('[data-gap]', 0); console.log('  gap pill', JSON.stringify(g.b));
  await page.mouse.move(g.x, g.y); await page.mouse.down(); await page.mouse.move(g.x + 40, g.y - 15, { steps: 12 }); await shot('1_mid_gap'); await page.mouse.up(); await shot('2_gap_done', 800);
  await page.mouse.move(g.x + 40, g.y - 15); const g2 = await box('[data-gap]', 0); await page.mouse.move(g2.x, g2.y); await page.mouse.down(); await page.mouse.move(g2.x - 120, g2.y + 40, { steps: 14 }); await shot('3_gap_shrunk'); await page.mouse.up(); await shot('4_gap_shrunk_done', 800);
};
S.tray = async () => {
  await open('W_lay_empty');
  await page.evaluate(() => { const s = document.querySelector('[data-scroll]'); if (s) s.scrollTop = 600; }); await shot('1_tray_mid', 800);
  await page.evaluate(() => { const s = document.querySelector('[data-scroll]'); if (s) s.scrollTop = 99999; }); await shot('2_tray_bottom', 800); await audit('tray');
};
S.short = async () => {
  await open('W_lay_short'); await audit('short');
  await page.getByText('Make the room longer', { exact: true }).first().click(); await page.waitForTimeout(1500); await shot('1_longer');
};
S.plan = async () => {
  await open('W_lay_lane'); await page.getByText('Plan', { exact: true }).first().click(); await page.waitForTimeout(2000); await shot('1_plan_lane');
  await open('W_lay_spots'); await page.getByText('Plan', { exact: true }).first().click(); await page.waitForTimeout(2000); await shot('2_plan_spots');
};
S.audits = async () => {
  for (const w of ['empty', 'drag', 'count', 'spots', 'choice', 'gap', 'run', 'lane', 'short', 'mirror', 'inline']) { await open('W_lay_' + w); await audit(w); }
};
S.many = async () => {
  // fill a room with many lanes to stress letters, labels, spots
  await open('W_lay_choice'); await page.getByText('New lane', { exact: false }).first().click(); await page.waitForTimeout(900);
  await dragPre('crate', -1); await page.keyboard.press('Enter'); await page.waitForTimeout(700); await shot('1_E_crates');
  await page.getByText('Add lane', { exact: true }).first().click(); await page.waitForTimeout(800); await shot('2_spots_with_E');
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  page = await browser.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) console.log('[console]', m.text().slice(0, 240)); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  for (const n of (process.argv[2] || '').split(',')) { tag = n; console.log('==', n); try { await S[n](); } catch (e) { console.log('  FAIL', e.message.slice(0, 300)); } }
  await browser.close(); srv.close();
})();
