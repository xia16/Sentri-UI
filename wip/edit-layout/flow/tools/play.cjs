// real-mouse scenarios: node play.cjs <scenario,...>   env ROOT PW OUT
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const root = process.env.ROOT, outDir = process.env.OUT; fs.mkdirSync(outDir, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
const S = {};
let page, tag = '';
const shot = async (n) => { await page.waitForTimeout(450); const f = path.join(outDir, tag + '_' + n + '.png'); await page.screenshot({ path: f }); console.log('  shot', n); };
const box = async (sel, nth) => { const b = await page.locator(sel).nth(nth || 0).boundingBox(); if (!b) throw new Error('no box ' + sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
const txt = async () => (await page.locator('[data-flow]').innerText()).replace(/\s+/g, ' ');
const dragPre = async (id, pick, name) => {
  await page.locator('[data-pre="' + id + '"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(150); const a = await box('[data-pre="' + id + '"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 30, a.y + 5, { steps: 4 }); await page.waitForTimeout(500);
  const tg = await page.locator('[data-tgt]').count(); console.log('  targets', tg);
  const t = await box('[data-tgt]', pick == null ? 0 : (pick < 0 ? tg + pick : pick));
  await page.mouse.move(t.x, t.y, { steps: 14 }); await page.waitForTimeout(400); if (name) await shot(name);
  await page.mouse.up(); await page.waitForTimeout(700);
};
const clickText = async (t, o) => { await page.getByText(t, { exact: !!(o && o.exact) }).first().click({ timeout: 4000 }); await page.waitForTimeout(500); };
const clickAria = async (t) => { await page.locator('[aria-label="' + t + '"]').first().click({ timeout: 4000 }); await page.waitForTimeout(600); };
const openBoard = async (start) => { await page.goto(`http://localhost:${srv.address().port}/W_lay_${start}.dc.html`); await page.waitForTimeout(2500); };
const typeN = async (n) => { await page.keyboard.press('Control+a'); await page.keyboard.type(String(n)); await page.waitForTimeout(500); };

S.s1 = async () => {
  await openBoard('empty'); await shot('1_empty');
  await clickText('Add lane', { exact: true }); await shot('2_spot');
  await clickAria('Place the first lane here'); await shot('3_laneA');
  await dragPre('crate', 0, '4_mid_drag'); await shot('5_count_popover');
  await typeN(12); await shot('6_typed_12');
  await page.keyboard.press('Enter'); await page.waitForTimeout(600); await shot('7_confirmed');
  // click the run
  const b = await page.locator('[data-fl="undo"]').boundingBox(); console.log('  undo enabled box', !!b);
};
S.s2 = async () => {
  await openBoard('count'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  await clickText('Add lane', { exact: true }); await shot('1_spots');
  const sp = page.locator('[aria-label^="Add a lane beside lane A"]'); console.log('  beside spots', await sp.count());
  await sp.first().click(); await page.waitForTimeout(800); await shot('2_laneB');
  await dragPre('crate', -1, '3_drag_B'); await typeN(12); await page.keyboard.press('Enter'); await page.waitForTimeout(700); await shot('4_B_12');
  // click a pen of A: find a pen on canvas via projected target: click run by pressing in the canvas
  const pa = await page.evaluate(() => window.__flow.flPenScreen('A3')); console.log('  A3 at', JSON.stringify(pa));
  await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1300); await shot('5_clicked_run');
  console.log('  toolbar:', (await txt()).slice(0, 120));
  const m = page.getByText('Mirrored pairs', { exact: true }); if (await m.count()) { await m.first().click(); await page.waitForTimeout(900); await shot('6_mirrored'); }
};
S.s3 = async () => {
  await openBoard('inline');
  await shot('1_choice');
  await clickText('Continue lane D'); await shot('2_continued');
  await dragPre('gest', -1, '3_drag_continue'); await typeN(8); await page.keyboard.press('Enter'); await page.waitForTimeout(800); await shot('4_8_added');
  const g = page.locator('[data-gap]'); console.log('  gap handles', await g.count());
  if (await g.count()) { const a = await box('[data-gap]', 0); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 12, a.y + 20, { steps: 8 }); await shot('5_gap_drag'); console.log('  label', (await page.locator('[data-gap]').first().innerText())); await page.mouse.up(); await page.waitForTimeout(500); await shot('6_gap_dropped'); }
};
S.s4 = async () => {
  await openBoard('inline');
  await page.locator('[data-fl="newin"]').click(); await page.waitForTimeout(800); await shot('1_new_lane_F'); await dragPre('gest', -1, '2_drag'); await typeN(10); await page.keyboard.press('Enter'); await page.waitForTimeout(700); await shot('3_F_filled');
};
S.s5 = async () => {
  await openBoard('empty');
  await clickText('Add lane', { exact: true }); await clickAria('Place the first lane here');
  await dragPre('gest', 0, '1_gest'); await typeN(10); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  await dragPre('boar', -1, '2_boar'); await typeN(1); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  await dragPre('gest', -1, '3_gest2'); await typeN(10); await page.keyboard.press('Enter'); await page.waitForTimeout(600); await shot('4_three_runs');
  await dragPre('boar', 1, '5_insert_at_join'); await typeN(2); await page.keyboard.press('Enter'); await page.waitForTimeout(600); await shot('6_after_insert');
};
S.s9 = async () => {
  await openBoard('farm'); await shot('1_farm_edit');
  const c = await page.evaluate(() => { const a = [...document.querySelectorAll('canvas')][0].getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; });
  await page.mouse.click(c.x + c.w * 0.31, c.y + c.h * 0.37); await page.waitForTimeout(1800); await shot('2_room_open');
  await page.mouse.click(c.x + c.w * 0.14, c.y + c.h * 0.12); await page.waitForTimeout(1800); await shot('3_other_room');
  await page.mouse.click(740, 600); await page.waitForTimeout(1500); await shot('4_ground_click'); await page.locator('[data-fl="back"]').click().catch(() => {}); await page.waitForTimeout(1500); await shot('5_back_button');
};
S.s9b = async () => {
  await openBoard('count'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); await shot('1_room_with_A');
  const pa = await page.evaluate(() => window.__flow.flPenScreen('A3')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1400); await shot('2_run_close_up');
  await page.locator('[data-fl="back"]').click(); await page.waitForTimeout(1400); await shot('3_back_to_room');
  await page.mouse.click(740, 640); await page.waitForTimeout(1800); await shot('4_ground_click_goes_to_farm');
  await page.mouse.click(740, 640); await page.waitForTimeout(1800); await shot('5_second_click_to_farm');
  console.log('  view after:', await page.evaluate(() => window.__flow.ui().view));
};
S.smove = async () => {
  await openBoard('lane'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const b = await box('[aria-label="Lane B"]:visible'); console.log('  B circle', b.x, b.y);
  await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x + 30, b.y + 14, { steps: 8 }); await shot('1_moving_B');
  await page.mouse.up(); await page.waitForTimeout(900); await shot('2_moved_B');
  await page.locator('[data-fl="undo"]').click(); await page.waitForTimeout(900); await shot('3_undo_move');
};
S.s10b = async () => {
  await openBoard('empty'); await clickText('Add lane', { exact: true }); await clickAria('Place the first lane here');
  await dragPre('gest', 0, '1_drag'); await typeN(40); await shot('2_typed_40'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('3_forty_room_grew');
  const pa = await page.evaluate(() => window.__flow.flPenScreen('A3')); await page.mouse.click(pa.x, pa.y); await page.waitForTimeout(1400); await shot('4_run_selected');
  await page.getByText('Delete', { exact: true }).first().click(); await page.waitForTimeout(1200); await shot('5_run_deleted');
  await clickAria('Undo Delete the pens'); await page.waitForTimeout(1200); await shot('6_undo_delete');
  await page.locator('[data-fl="undo"]').click(); await page.waitForTimeout(900); await shot('7_undo_40');
  await page.locator('[data-fl="redo"]').click(); await page.waitForTimeout(900); await shot('8_redo');
  await page.locator('[data-fl="back"]').click(); await page.waitForTimeout(900); await shot('9_back_1');
  await page.locator('[data-fl="back"]').click(); await page.waitForTimeout(1600); await shot('10_back_2');
  // Esc on the popover removes the run
};
S.s10 = async () => {
  await openBoard('empty'); await clickText('Add lane', { exact: true }); await clickAria('Place the first lane here');
  // drop on nothing
  const a = await box('[data-pre="crate"]'); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 120, a.y - 30, { steps: 6 }); await page.waitForTimeout(400);
  await page.mouse.move(300, 740, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(600); await shot('1_missed');
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  page = await browser.newPage({ viewport: { width: 1360, height: 830 } });
  page.on('console', (m) => { if (m.type() === 'error' && !/attribute d|GL Driver/.test(m.text())) console.log('[console]', m.text().slice(0, 240)); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  for (const n of (process.argv[2] || '').split(',')) { tag = n; console.log('==', n); try { await S[n](); } catch (e) { console.log('  FAIL', e.message.slice(0, 200)); } }
  await browser.close(); srv.close();
})();
