const V = require('./v1h.cjs');
(async () => {
  const S = await V.open('W_lay_empty', 'gr'); const { page, close, errs } = S; await page.waitForTimeout(2000);
  console.log(await page.evaluate(() => __flow.flGroups().map((g) => g.name + ': ' + g.items.map((p) => p.name).join(', ')).join('\n')));
  console.log('uses', await page.evaluate(() => ['wtf', 'flatdeck', 'straw'].map((id) => id + '=' + __flow.flEdUseOf(__flow.flPreFor(id))).join(' ')));
  console.log('errors', errs.length); await close();
})();
