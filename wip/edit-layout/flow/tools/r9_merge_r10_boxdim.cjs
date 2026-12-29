// round 9 merge agent: a copy of r10_boxdim.cjs. The floating part bar is gone (pen agent, D4/D5): the box's sizes are on its
// part card, stepping by 5 cm (ed:psz:bw,5), typed in edp-bw / edp-bl. Six 10 cm steps are twelve 5 cm steps, four are eight.
// the creep box's size: + and − in 10 cm, a typed length, held to what fits; the model follows; undo steps back
const V = require('./v1h.cjs');
const board = process.argv[2] || 'W_lay_edcrate', tag = process.argv[3] || 'bd', pre = process.argv[4] || '';
(async () => {
  const S = await V.open(board, tag);
  const { page, shot, close, errs, clickSel } = S;
  await page.waitForTimeout(2500);
  if (pre) { await page.evaluate((id) => { const f = __flow; f.flop([{ op: 'place_lane', room: 'g2' }], 'Add lane'); f.flop([{ op: 'add_run', room: 'g2', lane: 'A', type: f.flType(f.flPreFor(id)), n: 2 }], 'Add pens'); f.FL.sel = { lane: 0 }; f.bump(); }, pre); await page.waitForTimeout(1500); for (const k of ['grp:0', 'ed:edit:0']) { await clickSel('[data-fl="' + k + '"]'); await page.waitForTimeout(800); } }
  await page.waitForTimeout(4000);
  let bi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'box'));
  if (bi < 0) { await page.evaluate(() => { const f = __flow, ed = f.FL.ed, lamp = ed.parts.find((p) => p.kind === 'lamp'); const r = f.flEdPlace(ed, { kind: 'box', at: lamp ? lamp.at : 'fr', opt: {} }, -1); f.flEdCommit(r.parts, r.w, r.l, null); }); await page.waitForTimeout(700); bi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'box')); }
  await page.evaluate((i) => __flow.flEdSelect(i), bi); await page.waitForTimeout(600);
  const st = () => page.evaluate(() => { const f = __flow, ed = f.FL.ed, i = ed.parts.findIndex((p) => p.kind === 'box'), p = ed.parts[i], T = f.T, o = f.flEdObj(i), b = o ? new T.Box3().setFromObject(o) : null;
    const vals = [...document.querySelectorAll('[data-fl-in="edp-bw"],[data-fl-in="edp-bl"]')].map((x) => x.value).join('x'), msg = (document.querySelector('[data-fltoast],[data-edmsg]') || {}).textContent || '';
    return 'opt ' + JSON.stringify(p.opt || {}) + ' | rows ' + vals + ' | model ' + (b ? Math.round((b.max.x - b.min.x) * 100) + 'x' + Math.round((b.max.z - b.min.z) * 100) : '-') + (msg ? ' | msg ' + msg.slice(0, 50) : ''); });
  console.log('chips', await page.evaluate(() => [...document.querySelectorAll('[data-fl^="ed:shape:"]')].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' ')), '| row labels', await page.evaluate(() => [...document.querySelectorAll('[data-fl-in="edp-bw"],[data-fl-in="edp-bl"]')].map((x) => (x.closest('[data-row]') || x.closest('div').parentElement).innerText.split('\n')[0]).join(' / ')));
  console.log('start   ', await st()); await shot('1_start');
  for (let k = 0; k < 12; k++) { await clickSel('[data-fl="ed:psz:bw,5"]'); await page.waitForTimeout(250); }
  console.log('width+6 ', await st()); await shot('2_wide');
  const inp = await page.$('[data-fl-in="edp-bl"]'); await inp.click({ clickCount: 3 }); await page.keyboard.type('140'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  console.log('len 140 ', await st()); await shot('3_len140');
  await clickSel('[data-fl="ed:shape:tri"]'); await page.waitForTimeout(800); console.log('triangle', await st(), '| labels', await page.evaluate(() => [...document.querySelectorAll('[data-fl-in="edp-bw"],[data-fl-in="edp-bl"]')].map((x) => (x.closest('[data-row]') || x.closest('div').parentElement).innerText.split('\n')[0]).join(' / '))); await shot('4_tri');
  for (let k = 0; k < 8; k++) { await clickSel('[data-fl="ed:psz:bw,-5"]'); await page.waitForTimeout(250); }
  console.log('width-4 ', await st()); await shot('5_tri_narrow');
  for (let k = 0; k < 3; k++) { await page.keyboard.press('Control+z'); await page.waitForTimeout(350); }
  console.log('undo x3 ', await st());
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
