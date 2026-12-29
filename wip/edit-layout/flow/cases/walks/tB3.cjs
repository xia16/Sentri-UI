// On a farm without rooms Add path does not offer Suggest paths, which could do nothing there. With the first room it does
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB3', async (U) => {
  const hint = () => U.peek(() => { const e = document.querySelector('[data-phint]'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : [...document.querySelectorAll('button')].filter((b) => /Suggest paths|^Cancel$/.test(b.textContent.trim()) && b.getBoundingClientRect().width > 1).map((b) => b.textContent.trim()).join(' '); });
  await U.farm(); await U.edit(); await U.press('Add path', 1000); U.ok(/Suggest paths/.test(await hint()), 'with rooms it is offered: ' + (await hint())); await U.key('Escape', 500);
  for (const z of ['Production Zone 1', 'Isolation Zone']) { await U.tag(z, 'zone', 1500); await U.tap('[aria-label*="details:" i]', 900); const b = (await U.buttons()).find((x) => /^Delete zone/.test(x)); await U.press(b.replace(/ \[.*$/, ''), 2200); }
  U.ok((await U.peek(() => window.__flow.M().rooms.length)) === 0, 'all is deleted'); await U.press('Add path', 1200); await U.shot('empty'); const h = await hint(); U.ok(!/Suggest paths/.test(h) && /Cancel/.test(h), 'without rooms it is not offered: ' + h); await U.key('Escape', 600);
  await U.key('ControlOrMeta+z', 1200); U.ok((await U.peek(() => window.__flow.M().rooms.length)) > 0, 'Undo brings a zone back'); await U.press('Add path', 1000); U.ok(/Suggest paths/.test(await hint()), 'and it is offered again'); await U.shot('again');
});
