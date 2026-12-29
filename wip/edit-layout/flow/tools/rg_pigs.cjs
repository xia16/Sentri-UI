// regression: no pigs anywhere in Edit layout (flow mode); and what the view shows after Done
process.env.OUT = process.env.OUT || require('path').resolve(__dirname, '../../review/flowB/regress/pigs');
const H = require('./h.cjs');
const pigState = (page) => page.evaluate(() => { const f = window.__flow; if (!f) return 'no __flow'; let vis = 0; if (f.scene) f.scene.traverse((o) => { if (/pig/i.test(o.name || '') && o.visible) vis++; }); return { vm: f.ui().vm, view: f.ui().view, room: f.ui().roomId, IP: !!f.IP, pkRoom: f.pkRoom || '', pk: f.pk, pigNamed: vis }; });
const zoomIn = async (page, n) => { for (let i = 0; i < n; i++) { await page.locator('[aria-label="Zoom in"]').first().click({ timeout: 3000 }).catch(() => console.log('no zoom')); await page.waitForTimeout(700); } await page.waitForTimeout(1200); };
(async () => {
  {
    const { page, shot, clickText, close, errs } = await H.open('W_lay_farm', 'p1', { wait: 4000 });
    await clickText('Room 2'); await page.waitForTimeout(2500); await shot('room2'); console.log('room2', JSON.stringify(await pigState(page)));
    await zoomIn(page, 3); await shot('room2_zoom'); console.log('room2 zoom', JSON.stringify(await pigState(page)));
    console.log('errs', errs.length); await close();
  }
  {
    const { page, shot, clickText, close, errs } = await H.open('W_lay_farm', 'p2', { wait: 4000 });
    await clickText('Gestation 1'); await page.waitForTimeout(2500); await zoomIn(page, 3); await shot('g1_zoom'); console.log('g1 zoom', JSON.stringify(await pigState(page)));
    console.log('errs', errs.length); await close();
  }
  {
    const { page, shot, clickText, close, errs } = await H.open('W_lay_farm', 'p3', { wait: 4000 });
    await clickText('Done', true); await page.waitForTimeout(2500); await shot('done_farm'); console.log('done farm', JSON.stringify(await pigState(page)));
    await clickText('Room 2'); await page.waitForTimeout(3000); await shot('done_room2'); console.log('done room2', JSON.stringify(await pigState(page)));
    console.log('errs', errs.length); await close();
  }
  for (const b of ['W_lay_run', 'W_lay_roomcrate', 'W_lay_roomgroup', 'W_lay_edcrate', 'W_lay_edgroup']) {
    const { page, shot, close, errs } = await H.open(b, 'p4_' + b, { wait: 4000 });
    if (b === 'W_lay_run' || b === 'W_lay_roomcrate') { await zoomIn(page, 2); }
    await shot('a'); console.log(b, JSON.stringify(await pigState(page)), 'errs', errs.length); await close();
  }
})();
