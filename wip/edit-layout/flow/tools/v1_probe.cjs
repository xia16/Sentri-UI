const H = require('./h.cjs');
(async () => {
  const { page, shot, txt, st, close, errs } = await H.open(process.argv[2] || 'W_lay_empty', 'probe_' + (process.argv[2] || 'empty'));
  await shot('00');
  console.log(JSON.stringify(await st()));
  console.log((await txt()).slice(0, 600));
  const ar = await page.evaluate(() => [...document.querySelectorAll('[aria-label]')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.getAttribute('aria-label')).join(' | '));
  console.log('aria:', ar);
  const df = await page.evaluate(() => [...document.querySelectorAll('[data-fl],[data-pre]')].filter(e => e.getBoundingClientRect().width > 0).map(e => (e.getAttribute('data-fl') || 'pre:' + e.getAttribute('data-pre'))).join(' | '));
  console.log('data-fl:', df);
  console.log('errors', errs.length);
  await close();
})();
