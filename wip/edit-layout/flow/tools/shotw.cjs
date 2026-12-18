// node shotw.cjs Board1,Board2 [wait]  -> shots/b/<board>.png and console errors
const H = require('./h.cjs');
(async () => {
  for (const b of process.argv[2].split(',')) {
    const { page, close } = await H.open(b, b);
    const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
    await page.waitForTimeout(+(process.argv[3] || 3500));
    const f = require('path').join(H.OUT, b + '.png'); await page.screenshot({ path: f }); console.log(f, errs.length ? errs.join(' | ') : 'no errors'); await close();
  }
})();
