const H = require('./h.cjs');
(async () => {
  const { page, shot, box, txt, st, dragPre, clickText, clickAria, close } = await H.open('W_lay_empty', 's1');
  await shot('01_empty');
  await clickText('Add lane', true); await shot('02_spot');
  await clickAria('Place the first lane here'); await shot('03_laneA');
  await dragPre('crate', 0, '04_mid'); await shot('05_popover');
  console.log(JSON.stringify(await page.evaluate(() => { const i = document.activeElement; return { tag: i.tagName, v: i.value, s: i.selectionStart, e: i.selectionEnd }; })));
  await page.keyboard.type('12'); await page.waitForTimeout(500); await shot('06_typed12');
  console.log(JSON.stringify(await st()));
  await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot('07_kept');
  console.log(JSON.stringify(await st()));
  await close();
})();
