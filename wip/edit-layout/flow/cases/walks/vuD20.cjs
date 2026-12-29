// D20 the More menu of the view is open: one click on any button of the bars does what it says and shuts the menu
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD20', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U); await U.farm(); if (await U.find('Hide chat')) await U.press('Hide chat', 1200);
  const hold = async (n) => { const b = await U.find(n); if (!b) throw new Error('no ' + n); U.clicks++; await U.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await U.wait(150); await U.page.mouse.down(); await U.wait(200); await U.page.mouse.up(); await U.wait(1300); };
  const st = () => U.peek(() => { const f = window.__l3 || window.__flow, u = f.ui(); return { d: +f.cam.dist.toFixed(1), plan: !!u.plan, vm: u.vm }; }), menu = async () => !!(await U.find('Turn left'));
  for (const w of ['farm', 'edit']) {
    if (w === 'edit') await U.edit();
    await hold('More view'); U.ok(await menu(), w + ': the menu is open'); const a = await st(); await hold('Zoom in'); const b = await st(); U.ok(b.d < a.d * 0.9 && !(await menu()), w + ': Zoom in works at the first click, the menu is shut'); await U.shot(w + '_zoom');
    await hold('More view'); await hold('Fit to the screen'); const c = await st(); U.ok(c.d > b.d * 1.1 && !(await menu()), w + ': Fit too');
    await hold('More view'); await hold('Plan'); U.ok((await st()).plan && !(await menu()), w + ': Plan too'); await hold('More view'); await hold('3D'); U.ok(!(await st()).plan, w + ': and 3D');
    // the menu's own ways: Turn keeps it open, More shuts it, Esc shuts it, a double click on More leaves it as it was
    await hold('More view'); await hold('Turn left'); U.ok(await menu(), w + ': Turn left keeps it open'); await hold('More view'); U.ok(!(await menu()), w + ': More shuts it'); await hold('More view'); await U.key('Escape', 700); U.ok(!(await menu()), w + ': Esc shuts it');
    // pressed on a button and let go beside it: only the menu goes
    await hold('More view'); const q = await U.find('Zoom in'), s0 = await st(); await U.page.mouse.move(q.x + 10, q.y + 10); await U.page.mouse.down(); await U.wait(120); await U.page.mouse.move(q.x + 10, q.y - 160); await U.page.mouse.up(); await U.wait(800); U.ok((await st()).d === s0.d && !(await menu()), w + ': let go beside it, only the menu goes');
    await hold('Fit to the screen');
  }
  await U.press('Done', 2500); await V.room('g1');
  await hold('More view'); await hold('Devices'); U.ok(/Devices/.test((await V.txt()).slice(0, 40)), 'Devices opens at the first click'); await U.key('Escape', 900);
  await hold('More view'); await hold('Select'); U.ok((await U.buttons()).some((x) => /^Cancel/.test(x)), 'Select too'); await U.shot('select'); await U.key('Escape', 900);
  await hold('More view'); await hold('Search'); await U.type('g1'); U.ok(await U.peek(() => { const a = document.activeElement; return !!a && a.tagName === 'INPUT' && a.value === 'g1'; }), 'Search too, and one can type at once'); await U.shot('search'); await U.key('Escape', 700); await U.key('Escape', 700); await U.key('Escape', 900);
  await hold('More view'); await hold('Edit layout'); await U.wait(1200); U.ok((await st()).vm === 'edit', 'Edit layout too');
});
