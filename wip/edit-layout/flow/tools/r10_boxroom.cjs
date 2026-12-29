// a triangle creep box saved for the whole group: the room shows it far off and close up
const V = require('./v1h.cjs');
const board = process.argv[2] || 'W_lay_edcrate', tag = process.argv[3] || 'br', shape = process.argv[4] || 'tri';
(async () => {
  const S = await V.open(board, tag);
  const { page, shot, close, errs, clickSel } = S;
  await page.waitForTimeout(6000);
  const parts = () => page.evaluate(() => __flow.FL.ed ? __flow.FL.ed.parts.map((p) => p.kind + '@' + p.at + (p.opt && p.opt.shape ? '/' + p.opt.shape : '')).join(' ') : 'no editor');
  let bi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'box'));
  if (bi < 0) { // swap the lamp for a box through the editor's own rules
    await page.evaluate(() => { const f = __flow, ed = f.FL.ed, lamp = ed.parts.find((p) => p.kind === 'lamp'); const r = f.flEdPlace(ed, { kind: 'box', at: lamp ? lamp.at : 'fr', opt: {} }, -1); f.flEdCommit(r.parts, r.w, r.l, null); });
    await page.waitForTimeout(700); bi = await page.evaluate(() => __flow.FL.ed.parts.findIndex((p) => p.kind === 'box'));
  }
  await page.evaluate((i) => __flow.flEdSelect(i), bi); await page.waitForTimeout(500);
  console.log('chips on one line', await page.evaluate(() => { const ys = [...document.querySelectorAll('[data-fl^="ed:shape:"]')].map((b) => Math.round(b.getBoundingClientRect().top)); return ys.length + ' chips, rows ' + new Set(ys).size; }));
  await clickSel('[data-fl="ed:shape:' + shape + '"]'); await page.waitForTimeout(800); console.log('editor', await parts()); await shot('1_editor');
  await clickSel('[data-fl="ed:save"]'); await page.waitForTimeout(900);
  for (const k of ['ed:all']) { const b = await page.$('[data-fl="' + k + '"]'); if (b) { await b.click(); await page.waitForTimeout(900); console.log('applied to', k); } }
  await page.waitForTimeout(2500); console.log('after save', await page.evaluate(() => { const f = __flow, ts = f.M().types.filter((t) => t.parts && t.parts.some((p) => p.kind === 'box')); return ts.map((t) => t.name + ': ' + t.parts.filter((p) => p.kind === 'box').map((p) => p.at + '/' + ((p.opt && p.opt.shape) || 'sq')).join(',')).join(' | ') || 'no type with a box'; }), 'editor open', await page.evaluate(() => !!__flow.FL.ed));
  await shot('2_room'); console.log('models in room', await page.evaluate(() => (__flow.flDtK || 0).toFixed(2))); await page.mouse.move(640, 430); for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(250); } await page.waitForTimeout(2200); console.log('far: models', await page.evaluate(() => (__flow.flDtK || 0).toFixed(2))); await shot('2b_far'); for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(250); } await page.waitForTimeout(1500);
  await page.mouse.move(640, 430); for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(250); } await page.waitForTimeout(2200); await shot('3_close');
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
